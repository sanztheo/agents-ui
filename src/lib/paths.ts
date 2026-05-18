import { homedir } from "node:os";
import { join } from "node:path";

export const getClaudeDir = () => join(process.env["HOME"] ?? homedir(), ".claude");

export const getJobsRoot = () => join(getClaudeDir(), "jobs");
