import type { Dirent } from "node:fs";
import { readdir as readDir, readFile as readText } from "node:fs/promises";
import { homedir } from "node:os";
import { basename, join, relative, resolve, sep } from "node:path";
import { execa } from "execa";
import fuzzysort from "fuzzysort";
import ignore from "ignore";

export type CompletionKind = "file" | "command";

export type CompletionItem = {
  kind: CompletionKind;
  label: string;
  value: string;
  description: string;
};

export type CompletionContext = {
  cwd: string;
  claudeDir?: string;
};

const metaCommands: CompletionItem[] = [
  { kind: "command", label: "/status", value: "/status", description: "Status" },
  { kind: "command", label: "/mcp", value: "/mcp", description: "MCP servers" },
  { kind: "command", label: "/agents", value: "/agents", description: "Agents" },
  { kind: "command", label: "/help", value: "/help", description: "Help" },
];

export const getFileCompletions = async (query: string, cwd: string) => {
  const files = await listProjectFiles(cwd);
  const items = files.map((file) => fileCompletion(cwd, file));
  return fuzzyItems(query, items);
};

export const getCommandCompletions = async (query: string, context: CompletionContext) => {
  const commands = [...metaCommands, ...(await readNativeCommands(context))];
  return fuzzyItems(query, uniqueByValue(commands));
};

export const getActiveCompletion = (value: string) => {
  const match = value.match(/(?:^|\s)([@/][^\s]*)$/);
  if (match === null) return null;
  const token = match[1] ?? "";
  return { trigger: token[0], query: token.slice(1), token };
};

export const replaceActiveCompletion = (value: string, replacement: string) =>
  value.replace(/(?:^|\s)([@/][^\s]*)$/, (match) =>
    match.startsWith(" ") ? ` ${replacement}` : replacement,
  );

export const isMetaCommand = (value: string) =>
  metaCommands.some((command) => command.value === value.trim().split(/\s+/)[0]);

export const listProjectFiles = async (cwd: string): Promise<string[]> => {
  const gitFiles = await listGitFiles(cwd);
  if (gitFiles.length > 0) return gitFiles;
  return walkFiles(cwd, await loadIgnore(cwd));
};

const listGitFiles = async (cwd: string): Promise<string[]> => {
  const result = await execa("git", ["ls-files"], { cwd, reject: false });
  if (result.exitCode !== 0) return [];
  return result.stdout.split("\n").filter(Boolean);
};

const walkFiles = async (
  cwd: string,
  ignores: ReturnType<typeof ignore>,
  dir = cwd,
): Promise<string[]> => {
  const entries = await safeReadDir(dir);
  const nested = await Promise.all(entries.map((entry) => walkEntry(cwd, dir, entry, ignores)));
  return nested.flat();
};

const walkEntry = async (
  cwd: string,
  dir: string,
  entry: Dirent,
  ignores: ReturnType<typeof ignore>,
): Promise<string[]> => {
  const fullPath = join(dir, entry.name);
  const relPath = toPosixPath(relative(cwd, fullPath));
  if (ignores.ignores(relPath)) return [];
  if (entry.isDirectory()) return walkFiles(cwd, ignores, fullPath);
  return [relPath];
};

const loadIgnore = async (cwd: string) => {
  const ignores = ignore().add([".git", "node_modules"]);
  const content = await safeReadText(join(cwd, ".gitignore"));
  return content === null ? ignores : ignores.add(content);
};

const readNativeCommands = async (context: CompletionContext) => [
  ...(await readProjectSkills(context.cwd)),
  ...(await readClaudeSkills(context.claudeDir ?? join(homedir(), ".claude"))),
  ...(await readCommands(context.claudeDir ?? join(homedir(), ".claude"))),
];

const readProjectSkills = async (cwd: string) => readSkills(join(cwd, ".claude", "skills"));

const readClaudeSkills = async (claudeDir: string) => readSkills(join(claudeDir, "skills"));

const readSkills = async (skillsDir: string) => {
  const entries = await safeReadDir(skillsDir);
  const dirs = entries.filter((entry) => entry.isDirectory());
  const checks = await Promise.all(dirs.map((entry) => hasSkillFile(skillsDir, entry.name)));
  return dirs.filter((_, index) => checks[index]).map((entry) => commandItem(entry.name, "Skill"));
};

const readCommands = async (claudeDir: string) => {
  const entries = await safeReadDir(join(claudeDir, "commands"));
  return entries.filter((entry) => entry.isFile()).map((entry) => commandItem(basename(entry.name, ".md"), "Command"));
};

const commandItem = (name: string, description: string): CompletionItem => ({
  kind: "command",
  label: `/${name}`,
  value: `/${name}`,
  description,
});

const hasSkillFile = async (skillsDir: string, name: string) =>
  (await safeReadText(join(skillsDir, name, "SKILL.md"))) !== null;

const fileCompletion = (cwd: string, file: string): CompletionItem => ({
  kind: "file",
  label: file,
  value: resolve(cwd, file),
  description: "File",
});

const fuzzyItems = (query: string, items: CompletionItem[]) => {
  if (query.length === 0) return items.slice(0, 10);
  return fuzzysort.go(query, items, { key: "label", limit: 10 }).map((result) => result.obj);
};

const uniqueByValue = (items: CompletionItem[]) =>
  [...new Map(items.map((item) => [item.value, item])).values()];

const safeReadDir = async (dir: string) => {
  try {
    return await readDir(dir, { withFileTypes: true });
  } catch {
    return [];
  }
};

const safeReadText = async (path: string) => {
  try {
    return await readText(path, "utf8");
  } catch {
    return null;
  }
};

const toPosixPath = (path: string) => path.split(sep).join("/");
