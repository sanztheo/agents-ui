import { mkdir, rm, writeFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { dirname, join, resolve } from "node:path";
import { execa } from "execa";
import type { NativeJob } from "../types";
import { getJobsRoot } from "./paths";

export type ClaudeRunResult = {
  exitCode: number;
  failed: boolean;
};

export const resumeClaudeSession = async (sessionId: string) =>
  runClaude(buildResumeArgs(sessionId));

export const startClaudeWork = async (prompt: string, cwd: string) => {
  const job = createPendingJob(prompt, cwd);
  await writeJob(job);
  await launchBackgroundRunner(job, prompt);
  return job;
};

export const buildResumeArgs = (sessionId: string) => ["--resume", sessionId];

export const buildPromptArgs = (prompt: string) => [prompt];

export const buildBackgroundArgs = (sessionId: string, name: string, prompt: string) => [
  "--print",
  "--session-id",
  sessionId,
  "--name",
  name,
  prompt,
];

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

const createPendingJob = (prompt: string, cwd: string): NativeJob => {
  const sessionId = randomUUID();
  const id = sessionId.slice(0, 8);
  const now = new Date().toISOString();

  return {
    id,
    state: "working",
    detail: "Starting",
    tempo: "normal",
    inFlight: true,
    intent: prompt,
    sessionId,
    daemonShort: id,
    cwd,
    createdAt: now,
    updatedAt: now,
    template: "default",
    backend: "claude",
    name: promptName(prompt),
    path: join(getJobsRoot(), id, "state.json"),
  };
};

const writeJob = async (job: NativeJob) => {
  await mkdir(dirname(job.path), { recursive: true });
  await writeFile(job.path, JSON.stringify(jobState(job), null, 2), "utf8");
  await writeFile(join(dirname(job.path), "timeline.jsonl"), timelineLine(job, "Queued", ""), "utf8");
};

const launchBackgroundRunner = async (job: NativeJob, prompt: string) => {
  const runner = resolve(import.meta.dirname, "../../bin/agents-ui-runner.ts");
  const child = execa("bun", ["run", runner, dirname(job.path), job.sessionId, job.cwd, prompt], {
    cleanup: false,
    detached: true,
    stdio: "ignore",
  });
  child.catch(() => undefined);
  child.unref();
};

const jobState = (job: NativeJob) => ({
  state: job.state,
  detail: job.detail,
  tempo: job.tempo,
  inFlight: job.inFlight,
  intent: job.intent,
  sessionId: job.sessionId,
  daemonShort: job.daemonShort,
  cwd: job.cwd,
  createdAt: job.createdAt,
  updatedAt: job.updatedAt,
  template: job.template,
  backend: job.backend,
  name: job.name,
});

const timelineLine = (job: NativeJob, detail: string, text: string) =>
  `${JSON.stringify({ at: job.updatedAt, state: job.state, detail, text })}\n`;

const promptName = (prompt: string) => {
  const trimmed = prompt.replace(/\s+/g, " ").trim();
  return trimmed.length > 48 ? `${trimmed.slice(0, 45)}...` : trimmed;
};
