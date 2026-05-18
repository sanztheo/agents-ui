import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, test } from "bun:test";
import { watchJobs } from "../src/lib/jobs-watcher";
import type { NativeJob } from "../src/types";

describe("jobs-watcher", () => {
  test("emits snapshots when native state files change", async () => {
    const root = await mkdtemp(join(tmpdir(), "agents-ui-watcher-"));
    const snapshots: NativeJob[][] = [];
    const watcher = await watchJobs(root, (jobs) => snapshots.push(jobs));

    await writeJob(root, "abc123", jobState("working"));
    await waitFor(() => lastSnapshot(snapshots).length === 1);
    await writeJob(root, "abc123", jobState("blocked"));
    await waitFor(() => lastSnapshot(snapshots)[0]?.state === "blocked");

    await watcher.close();
    await rm(root, { recursive: true, force: true });

    expect(lastSnapshot(snapshots)[0]?.id).toBe("abc123");
  });
});

const lastSnapshot = (snapshots: NativeJob[][]) => snapshots.at(-1) ?? [];

const waitFor = async (condition: () => boolean) => {
  const startedAt = Date.now();
  while (!condition()) {
    if (Date.now() - startedAt > 2_000) throw new Error("Timed out");
    await Bun.sleep(25);
  }
};

const writeJob = async (root: string, id: string, state: unknown) => {
  const jobDir = join(root, id);
  await mkdir(jobDir, { recursive: true });
  await writeFile(join(jobDir, "state.json"), JSON.stringify(state), "utf8");
};

const jobState = (state: "blocked" | "working" | "idle") => ({
  state,
  detail: `${state} detail`,
  tempo: "normal",
  inFlight: false,
  intent: "intent",
  sessionId: "session-abc123",
  daemonShort: "abc123",
  cwd: "/tmp/project",
  createdAt: "2026-05-18T09:00:00.000Z",
  updatedAt: new Date().toISOString(),
  template: "default",
  backend: "claude",
  name: "job",
});
