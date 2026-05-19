import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, test } from "bun:test";
import { buildBackgroundArgs, buildPromptArgs, removeJobFolder } from "../src/lib/claude-spawn";
import { readJobState } from "../src/lib/jobs-parser";

describe("claude-spawn", () => {
  test("starts a prompt without worktree flags", () => {
    expect(buildPromptArgs("hello")).toEqual(["hello"]);
  });

  test("background jobs use non-interactive persistent sessions", () => {
    expect(buildBackgroundArgs("00000000-0000-4000-8000-000000000000", "hello", "hello")).toEqual([
      "--print",
      "--session-id",
      "00000000-0000-4000-8000-000000000000",
      "--name",
      "hello",
      "hello",
    ]);
  });

  test("removes a native job folder for controlled kill", async () => {
    const root = await mkdtemp(join(tmpdir(), "agents-ui-kill-"));
    const statePath = await writeJob(root, "abc123");
    const job = await readJobState(statePath);

    await removeJobFolder(job);
    const exists = existsSync(join(root, "abc123"));
    await rm(root, { recursive: true, force: true });

    expect(exists).toBe(false);
  });
});

const writeJob = async (root: string, id: string) => {
  const jobDir = join(root, id);
  const statePath = join(jobDir, "state.json");
  await mkdir(jobDir, { recursive: true });
  await writeFile(statePath, JSON.stringify(jobState()), "utf8");
  return statePath;
};

const jobState = () => ({
  state: "idle",
  detail: "Done",
  tempo: "normal",
  inFlight: false,
  intent: "intent",
  sessionId: "session-abc123",
  daemonShort: "abc123",
  cwd: "/tmp/project",
  createdAt: "2026-05-18T09:00:00.000Z",
  updatedAt: "2026-05-18T10:00:00.000Z",
  template: "default",
  backend: "claude",
  name: "job",
});
