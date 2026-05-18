import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, test } from "bun:test";
import { groupJobs, parseJobState, readJobs } from "../src/lib/jobs-parser";

describe("jobs-parser", () => {
  test("parses native state.json with required fields", () => {
    const job = parseJobState(jobState("blocked"), "abc123", "/tmp/state.json");

    expect(job.id).toBe("abc123");
    expect(job.state).toBe("blocked");
    expect(job.sessionId).toBe("session-abc123");
  });

  test("rejects invalid native state.json fields", () => {
    const invalidState = { ...jobState("blocked"), inFlight: "false" };

    expect(() => parseJobState(invalidState, "abc123", "/tmp/state.json")).toThrow();
  });

  test("reads and sorts jobs from native folders", async () => {
    const root = await makeTempRoot();
    await writeJob(root, "old", jobState("idle", "2026-05-17T10:00:00.000Z"));
    await writeJob(root, "new", jobState("working", "2026-05-18T10:00:00.000Z"));

    const jobs = await readJobs(root);
    await rm(root, { recursive: true, force: true });

    expect(jobs.map((job) => job.id)).toEqual(["new", "old"]);
  });

  test("groups native states like claude agents", () => {
    const groups = groupJobs([
      parseJobState(jobState("blocked"), "blocked", "/tmp/blocked/state.json"),
      parseJobState(jobState("working"), "working", "/tmp/working/state.json"),
      parseJobState(jobState("idle"), "idle", "/tmp/idle/state.json"),
    ]);

    expect(groups.map((group) => group.jobs.length)).toEqual([1, 1, 1]);
  });
});

const makeTempRoot = () => mkdtemp(join(tmpdir(), "agents-ui-parser-"));

const writeJob = async (root: string, id: string, state: unknown) => {
  const jobDir = join(root, id);
  await mkdir(jobDir, { recursive: true });
  await writeFile(join(jobDir, "state.json"), JSON.stringify(state), "utf8");
};

const jobState = (state: "blocked" | "working" | "idle", updatedAt = "2026-05-18T10:00:00.000Z") => ({
  state,
  detail: "detail",
  tempo: "normal",
  inFlight: false,
  intent: "intent",
  sessionId: "session-abc123",
  daemonShort: "abc123",
  cwd: "/tmp/project",
  createdAt: "2026-05-18T09:00:00.000Z",
  updatedAt,
  template: "default",
  backend: "claude",
  name: "job",
});
