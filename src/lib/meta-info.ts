import { readdir, readFile } from "node:fs/promises";
import { basename, join } from "node:path";
import { execa } from "execa";
import { asRecord, getString, keysOfRecord, readJson } from "./json";
import { getClaudeDir } from "./paths";

export type StatusInfo = {
  version: string;
  sessionId: string;
  cwd: string;
  loginMethod: string;
  organization: string;
  model: string;
  mcpServers: string[];
  settingSources: string[];
  stats: string[];
};

export type McpServerInfo = {
  name: string;
  status: "connected" | "need auth" | "pending" | "failed";
  source: string;
};

export type AgentInfo = {
  name: string;
  description: string;
  path: string;
  content: string;
};

export const getStatusInfo = async (cwd: string): Promise<StatusInfo> => {
  const claudeDir = getClaudeDir();
  const settings = await readSettings(claudeDir);
  const daemon = asRecord(await readJson(join(claudeDir, "daemon.status.json")));
  const stats = asRecord(await readJson(join(claudeDir, "stats-cache.json")));

  return {
    version: await readClaudeVersion(),
    sessionId: getString(daemon, "sessionId") || getString(daemon, "session_id"),
    cwd,
    loginMethod: getString(settings, "loginMethod") || getString(settings, "login_method"),
    organization: getString(settings, "organization") || getString(settings, "orgName"),
    model: getString(settings, "model") || getString(settings, "defaultModel"),
    mcpServers: keysOfRecord(settings["mcpServers"]),
    settingSources: await settingSources(claudeDir),
    stats: statsLines(stats),
  };
};

export const getMcpServers = async (): Promise<McpServerInfo[]> => {
  const claudeDir = getClaudeDir();
  const settings = await readSettings(claudeDir);
  const authCache = asRecord(await readJson(join(claudeDir, "mcp-needs-auth-cache.json")));
  return keysOfRecord(settings["mcpServers"]).map((name) => serverInfo(name, authCache));
};

export const getAgents = async (): Promise<AgentInfo[]> => {
  const agentsDir = join(getClaudeDir(), "agents");
  const entries = await safeReadDir(agentsDir);
  const agents = await Promise.all(entries.filter(isMarkdown).map((entry) => readAgent(agentsDir, entry.name)));
  return agents.sort((left, right) => left.name.localeCompare(right.name));
};

const readSettings = async (claudeDir: string) => ({
  ...asRecord(await readJson(join(claudeDir, ".claude.json"))),
  ...asRecord(await readJson(join(claudeDir, "settings.json"))),
  ...asRecord(await readJson(join(claudeDir, "settings.local.json"))),
});

const readClaudeVersion = async () => {
  try {
    const result = await execa("claude", ["--version"], { reject: false });
    return result.stdout || result.stderr || "unknown";
  } catch {
    return "unknown";
  }
};

const settingSources = async (claudeDir: string) => {
  const names = [".claude.json", "settings.json", "settings.local.json", "remote-settings.json"];
  const existing = await Promise.all(names.map((name) => hasFile(join(claudeDir, name))));
  return names.filter((_, index) => existing[index]);
};

const statsLines = (stats: Record<string, unknown>) =>
  Object.entries(stats)
    .slice(0, 6)
    .map(([key, value]) => `${key}: ${formatValue(value)}`);

const serverInfo = (name: string, authCache: Record<string, unknown>): McpServerInfo => {
  const authState = asRecord(authCache[name]);
  return {
    name,
    status: serverStatus(authState),
    source: "settings",
  };
};

const serverStatus = (authState: Record<string, unknown>): McpServerInfo["status"] => {
  if (authState["failed"] === true || typeof authState["error"] === "string") return "failed";
  if (authState["pending"] === true) return "pending";
  if (Object.keys(authState).length > 0) return "need auth";
  return "connected";
};

const readAgent = async (agentsDir: string, fileName: string): Promise<AgentInfo> => {
  const path = join(agentsDir, fileName);
  const content = await readFile(path, "utf8");
  const frontmatter = parseFrontmatter(content);
  return {
    name: frontmatter.name || basename(fileName, ".md"),
    description: frontmatter.description,
    path,
    content,
  };
};

const parseFrontmatter = (content: string) => {
  const match = content.match(/^---\n([\s\S]*?)\n---/);
  if (match === null) return { name: "", description: "" };
  const lines = match[1] ?? "";
  const record = Object.fromEntries(lines.split("\n").map(frontmatterLine).filter(isPair));
  return { name: record["name"] ?? "", description: record["description"] ?? "" };
};

const frontmatterLine = (line: string): [string, string] | null => {
  const index = line.indexOf(":");
  if (index === -1) return null;
  return [line.slice(0, index).trim(), line.slice(index + 1).trim()];
};

const isPair = (value: [string, string] | null): value is [string, string] => value !== null;

const isMarkdown = (entry: Awaited<ReturnType<typeof safeReadDir>>[number]) =>
  entry.isFile() && entry.name.endsWith(".md");

const safeReadDir = async (dir: string) => {
  try {
    return await readdir(dir, { withFileTypes: true });
  } catch {
    return [];
  }
};

const hasFile = async (path: string) => {
  try {
    await readFile(path, "utf8");
    return true;
  } catch {
    return false;
  }
};

const formatValue = (value: unknown) => {
  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }

  return JSON.stringify(value);
};
