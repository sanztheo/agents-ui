#!/usr/bin/env bun
import { render, type Instance } from "ink";
import { App, type DashboardAction } from "../src/App";
import { resumeClaudeSession, startClaudeWork } from "../src/lib/claude-spawn";

type ClaudeDashboardAction = Exclude<DashboardAction, { type: "exit" }>;

async function renderDashboard(initialNotice: string | null) {
  let instance: Instance | null = null;
  const action = new Promise<DashboardAction>((resolve) => {
    instance = render(<App initialNotice={initialNotice} onAction={resolve} />, {
      alternateScreen: true,
    });
  });
  const result = await action;
  await unmountDashboard(instance);
  return result;
}

async function unmountDashboard(instance: Instance | null) {
  if (instance === null) return;
  instance.unmount();
  await instance.waitUntilExit();
  instance.cleanup();
}

async function runAction(action: ClaudeDashboardAction) {
  try {
    const result = await runClaudeAction(action);
    return `${action.label} terminee (${result.exitCode})`;
  } catch (error) {
    return errorMessage(error);
  }
}

function runClaudeAction(action: ClaudeDashboardAction) {
  if (action.type === "resume") return resumeClaudeSession(action.sessionId);
  return startClaudeWork(action.prompt);
}

const errorMessage = (error: unknown) =>
  error instanceof Error ? error.message : "Erreur inconnue";

let notice: string | null = null;

while (true) {
  const action = await renderDashboard(notice);
  if (action.type === "exit") break;
  notice = await runAction(action);
}
