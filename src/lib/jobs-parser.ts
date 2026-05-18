import { readdir, readFile } from "node:fs/promises";
import { basename, join } from "node:path";
import { z } from "zod";
import type { JobGroup, NativeJob, NativeJobState } from "../types";

const nativeJobStateSchema = z.enum(["blocked", "working", "idle"]);

const nativeJobSchema = z
  .object({
    state: nativeJobStateSchema,
    detail: z.string(),
    tempo: z.string(),
    inFlight: z.boolean(),
    intent: z.string(),
    sessionId: z.string(),
    daemonShort: z.string(),
    cwd: z.string(),
    createdAt: z.string(),
    updatedAt: z.string(),
    template: z.string(),
    backend: z.string(),
    name: z.string(),
  })
  .passthrough();

export const parseJobState = (input: unknown, id: string, path: string): NativeJob => {
  const parsed = nativeJobSchema.parse(input);

  return {
    id,
    path,
    state: parsed.state,
    detail: parsed.detail,
    tempo: parsed.tempo,
    inFlight: parsed.inFlight,
    intent: parsed.intent,
    sessionId: parsed.sessionId,
    daemonShort: parsed.daemonShort,
    cwd: parsed.cwd,
    createdAt: parsed.createdAt,
    updatedAt: parsed.updatedAt,
    template: parsed.template,
    backend: parsed.backend,
    name: parsed.name,
  };
};

export const readJobState = async (path: string): Promise<NativeJob> => {
  const json = await readFile(path, "utf8");
  return parseJobState(JSON.parse(json) as unknown, basename(join(path, "..")), path);
};

export const readJobs = async (jobsRoot: string): Promise<NativeJob[]> => {
  const entries = await readJobDirs(jobsRoot);
  const jobs = await Promise.all(entries.map((id) => readJob(jobsRoot, id)));
  return jobs.filter((job) => job !== null).sort(sortJobs);
};

export const groupJobs = (jobs: NativeJob[]): JobGroup[] => [
  { id: "needs-input", title: "Needs input", jobs: byState(jobs, "blocked") },
  { id: "working", title: "Working", jobs: byState(jobs, "working") },
  { id: "completed", title: "Completed", jobs: byState(jobs, "idle") },
];

const byState = (jobs: NativeJob[], state: NativeJobState) =>
  jobs.filter((job) => job.state === state);

const readJobDirs = async (jobsRoot: string) => {
  try {
    const entries = await readdir(jobsRoot, { withFileTypes: true });
    return entries.filter((entry) => entry.isDirectory()).map((entry) => entry.name);
  } catch (error) {
    if (isNotFound(error)) {
      return [];
    }

    throw error;
  }
};

const readJob = async (jobsRoot: string, id: string) => {
  try {
    return await readJobState(join(jobsRoot, id, "state.json"));
  } catch {
    return null;
  }
};

const sortJobs = (left: NativeJob, right: NativeJob) =>
  Date.parse(right.updatedAt) - Date.parse(left.updatedAt);

const isNotFound = (error: unknown) =>
  error instanceof Error && "code" in error && error.code === "ENOENT";
