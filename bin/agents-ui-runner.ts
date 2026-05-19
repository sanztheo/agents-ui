#!/usr/bin/env bun
import { appendFile, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { execa } from "execa";
import { buildBackgroundArgs } from "../src/lib/claude-spawn";

const [jobDir, sessionId, cwd, prompt] = process.argv.slice(2);

if (jobDir === undefined || sessionId === undefined || cwd === undefined || prompt === undefined) {
  process.exit(1);
}

await updateJob(jobDir, { state: "working", detail: "Working", inFlight: true });
await appendTimeline(jobDir, "working", "Working", prompt);

const result = await execa("claude", buildBackgroundArgs(sessionId, promptName(prompt), prompt), {
  all: true,
  cwd,
  reject: false,
});

const state = result.exitCode === 0 ? "idle" : "blocked";
const detail = result.exitCode === 0 ? "Completed" : `Exited ${result.exitCode ?? 1}`;

await appendTimeline(jobDir, state, detail, result.all ?? "");
await updateJob(jobDir, { state, detail, inFlight: false });

async function updateJob(
  jobDir: string,
  patch: { state: string; detail: string; inFlight: boolean },
) {
  const path = join(jobDir, "state.json");
  const state = JSON.parse(await readFile(path, "utf8")) as Record<string, unknown>;
  const next = { ...state, ...patch, updatedAt: new Date().toISOString() };
  await writeFile(path, JSON.stringify(next, null, 2), "utf8");
}

async function appendTimeline(jobDir: string, state: string, detail: string, text: string) {
  const event = { at: new Date().toISOString(), state, detail, text };
  await appendFile(join(jobDir, "timeline.jsonl"), `${JSON.stringify(event)}\n`, "utf8");
}

function promptName(prompt: string) {
  const trimmed = prompt.replace(/\s+/g, " ").trim();
  return trimmed.length > 48 ? `${trimmed.slice(0, 45)}...` : trimmed;
}
