import { rm } from "node:fs/promises";
import { dirname } from "node:path";
import { execa } from "execa";
import type { NativeJob } from "../types";

export type ClaudeRunResult = {
  exitCode: number;
  failed: boolean;
};

export const resumeClaudeSession = async (sessionId: string) =>
  runClaude(buildResumeArgs(sessionId));

export const startClaudeWork = async (prompt: string) => runClaude(buildPromptArgs(prompt));

export const buildResumeArgs = (sessionId: string) => ["--resume", sessionId];

export const buildPromptArgs = (prompt: string) => [prompt];

export const removeJobFolder = async (job: NativeJob) => {
  await rm(dirname(job.path), { recursive: true, force: true });
};

const runClaude = async (args: string[]): Promise<ClaudeRunResult> =>
  withTerminalHandover(async () => {
    const result = await execa("claude", args, { stdio: "inherit", reject: false });
    return { exitCode: result.exitCode ?? 1, failed: result.failed };
  });

const withTerminalHandover = async <T>(run: () => Promise<T>) => {
  const rawMode = process.stdin.isTTY ? process.stdin.isRaw : false;
  restoreTerminal();
  if (process.stdin.isTTY) process.stdin.setRawMode(false);

  try {
    return await run();
  } finally {
    restoreTerminal();
    if (process.stdin.isTTY) process.stdin.setRawMode(rawMode);
  }
};

const restoreTerminal = () => {
  process.stdout.write("\x1b[0m\x1b[<u\x1b[?25h\x1b[?2004l\x1b[?2026l\x1b[?1049l\x1b[?1047l\x1b[?47l");
};
