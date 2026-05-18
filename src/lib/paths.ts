import { homedir } from "node:os";
import { join } from "node:path";

export const getClaudeDir = () => join(homedir(), ".claude");

export const getJobsRoot = () => join(getClaudeDir(), "jobs");
