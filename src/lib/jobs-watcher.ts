import chokidar, { type FSWatcher } from "chokidar";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { readJobs } from "./jobs-parser";
import type { NativeJob } from "../types";

export type JobsSnapshotHandler = (jobs: NativeJob[]) => void;

export type JobsWatcher = {
  close: () => Promise<void>;
  refresh: () => Promise<void>;
};

export const watchJobs = async (
  jobsRoot: string,
  onSnapshot: JobsSnapshotHandler,
): Promise<JobsWatcher> => {
  await mkdir(jobsRoot, { recursive: true });
  const watcher = chokidar.watch(jobsRoot, {
    depth: 2,
    ignoreInitial: true,
    persistent: true,
  });
  const refresh = () => emitSnapshot(jobsRoot, onSnapshot);

  bindWatcher(watcher, refresh);
  await waitForReady(watcher);
  await refresh();

  return {
    close: () => watcher.close(),
    refresh,
  };
};

const bindWatcher = (watcher: FSWatcher, refresh: () => Promise<void>) => {
  const queue = (path: string) => {
    if (isStatePath(path)) {
      void refresh();
    }
  };

  watcher.on("add", queue);
  watcher.on("change", queue);
  watcher.on("unlink", queue);
};

const emitSnapshot = async (jobsRoot: string, onSnapshot: JobsSnapshotHandler) => {
  onSnapshot(await readJobs(jobsRoot));
};

const isStatePath = (path: string) => path.endsWith(join("state.json"));

const waitForReady = (watcher: FSWatcher) =>
  new Promise<void>((resolve, reject) => {
    watcher.once("ready", resolve);
    watcher.once("error", reject);
  });
