import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { describe, expect, test } from "bun:test";
import {
  getActiveCompletion,
  getCommandCompletions,
  getFileCompletions,
  replaceActiveCompletion,
} from "../src/lib/completion";

describe("completion", () => {
  test("suggests files with fuzzy matching and absolute insertion values", async () => {
    const root = await makeTempRoot();
    await writeFile(join(root, ".gitignore"), "ignored.txt\n", "utf8");
    await writeFile(join(root, "auth-service.ts"), "", "utf8");
    await writeFile(join(root, "ignored.txt"), "", "utf8");

    const completions = await getFileCompletions("auth", root);
    await rm(root, { recursive: true, force: true });

    expect(completions[0]?.label).toBe("auth-service.ts");
    expect(completions[0]?.value).toBe(resolve(root, "auth-service.ts"));
    expect(completions.some((item) => item.label === "ignored.txt")).toBe(false);
  });

  test("suggests meta commands, skills, and native commands", async () => {
    const root = await makeTempRoot();
    const claudeDir = join(root, ".home-claude");
    await mkdir(join(root, ".claude", "skills", "local-skill"), { recursive: true });
    await mkdir(join(claudeDir, "skills", "home-skill"), { recursive: true });
    await mkdir(join(claudeDir, "commands"), { recursive: true });
    await writeFile(join(root, ".claude", "skills", "local-skill", "SKILL.md"), "", "utf8");
    await writeFile(join(claudeDir, "skills", "home-skill", "SKILL.md"), "", "utf8");
    await writeFile(join(claudeDir, "commands", "review.md"), "", "utf8");

    const completions = await getCommandCompletions("sta", { cwd: root, claudeDir });
    const all = await getCommandCompletions("", { cwd: root, claudeDir });
    await rm(root, { recursive: true, force: true });

    expect(completions[0]?.value).toBe("/status");
    expect(all.map((item) => item.value)).toContain("/local-skill");
    expect(all.map((item) => item.value)).toContain("/home-skill");
    expect(all.map((item) => item.value)).toContain("/review");
  });

  test("detects and replaces active completion token", () => {
    expect(getActiveCompletion("open @auth")?.query).toBe("auth");
    expect(replaceActiveCompletion("open @auth", "/tmp/auth.ts")).toBe("open /tmp/auth.ts");
  });
});

const makeTempRoot = () => mkdtemp(join(tmpdir(), "agents-ui-completion-"));
