export type NativeJobState = "blocked" | "working" | "idle";

export type JobGroupId = "needs-input" | "working" | "completed";

export type NativeJob = {
  id: string;
  state: NativeJobState;
  detail: string;
  tempo: string;
  inFlight: boolean;
  intent: string;
  sessionId: string;
  daemonShort: string;
  cwd: string;
  createdAt: string;
  updatedAt: string;
  template: string;
  backend: string;
  name: string;
  path: string;
};

export type JobGroup = {
  id: JobGroupId;
  title: string;
  jobs: NativeJob[];
};
