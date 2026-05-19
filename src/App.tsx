import { Box, Text, useInput, useStdout } from "ink";
import { useEffect, useState } from "react";
import { JobList } from "./components/JobList";
import { RichPromptInput } from "./components/RichPromptInput";
import { removeJobFolder, startClaudeWork } from "./lib/claude-spawn";
import { getStatusInfo, type StatusInfo } from "./lib/meta-info";
import { getJobsRoot } from "./lib/paths";
import { watchJobs, type JobsWatcher } from "./lib/jobs-watcher";
import { AgentsScreen } from "./screens/AgentsScreen";
import { HelpScreen } from "./screens/HelpScreen";
import { McpScreen } from "./screens/McpScreen";
import { StatusScreen } from "./screens/StatusScreen";
import type { NativeJob } from "./types";

export type DashboardAction =
  | { type: "exit" }
  | { type: "resume"; sessionId: string; label: string };

type AppProps = {
  initialNotice?: string | null;
  onAction: (action: DashboardAction) => void;
};

type Screen = "dashboard" | "status" | "mcp" | "agents" | "help";

export const App = ({ initialNotice = null, onAction }: AppProps) => {
  const { stdout } = useStdout();
  const width = terminalWidth(stdout);
  const height = terminalHeight(stdout);
  const [jobs, setJobs] = useState<NativeJob[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [notice, setNotice] = useState<string | null>(initialNotice);
  const [pendingKill, setPendingKill] = useState<NativeJob | null>(null);
  const [busy, setBusy] = useState(false);
  const [screen, setScreen] = useState<Screen>("dashboard");
  const [statusInfo, setStatusInfo] = useState<StatusInfo | null>(null);

  useInput((input, key) => {
    if (screen !== "dashboard" && key.escape) return setScreen("dashboard");
    if (screen === "help" && input === "?") return setScreen("dashboard");
    if (pendingKill !== null) return handleKillAnswer(input);
    if (input === "?" && screen === "dashboard") return setScreen("help");
    if (input === "q" && draft.length === 0 && screen === "dashboard") onAction({ type: "exit" });
  });

  useEffect(() => {
    let current: JobsWatcher | null = null;
    let closed = false;
    void startWatcher(setJobs, setError).then((watcher) => {
      if (closed) {
        void watcher?.close();
        return;
      }

      current = watcher;
    });

    return () => {
      closed = true;
      void current?.close();
    };
  }, []);

  useEffect(() => {
    void getStatusInfo(process.cwd()).then(setStatusInfo).catch(() => setStatusInfo(null));
  }, []);

  if (screen !== "dashboard") return <ScreenFrame screen={screen} />;

  return (
    <Box flexDirection="column" height={height} backgroundColor="#111827">
      <DashboardHeader jobs={jobs} statusInfo={statusInfo} />
      <Box flexDirection="column" flexGrow={1} paddingX={2} paddingY={1}>
        {error === null ? (
          <DashboardBody
            disabled={isListDisabled(draft, busy, pendingKill)}
            jobs={jobs}
            onKill={setPendingKill}
            onSubmit={handleResume}
          />
        ) : (
          <Text color="red">{error}</Text>
        )}
      </Box>
      <StatusLine notice={notice} pendingKill={pendingKill} />
      <RichPromptInput
        cwd={process.cwd()}
        focus={!busy && pendingKill === null}
        onDraftChange={setDraft}
        onMetaCommand={handleMetaCommand}
        onPrompt={handlePrompt}
        placeholder="start a task in the background"
        width={width}
      />
      <Divider width={width} />
      <Legend />
    </Box>
  );

  function handleResume(job: NativeJob) {
    onAction({
      type: "resume",
      sessionId: job.sessionId,
      label: `Resume ${job.name || job.id}`,
    });
  }

  async function handlePrompt(prompt: string) {
    await runAppAction("Creation session", async () => {
      const job = await startClaudeWork(prompt, process.cwd());
      setJobs((currentJobs) => upsertJob(currentJobs, job));
      setNotice(`Session creee: ${job.name}`);
    });
  }

  function handleMetaCommand(command: string) {
    const nextScreen = metaScreen(command);
    if (nextScreen === null) return setNotice(`Commande inconnue: ${command}`);
    setScreen(nextScreen);
  }

  async function handleKillAnswer(input: string) {
    if (input === "n" || input === "\u001b") return setPendingKill(null);
    if (input !== "y" || pendingKill === null) return;
    await runKill(pendingKill);
  }

  async function runKill(job: NativeJob) {
    setPendingKill(null);
    await runAppAction(`Suppression ${job.name || job.id}`, async () => {
      await removeJobFolder(job);
      setNotice(`Suppression ${job.name || job.id} terminee`);
    });
  }

  async function runAppAction(label: string, action: () => Promise<void>) {
    setBusy(true);
    setNotice(`${label}...`);
    try {
      await action();
    } catch (error) {
      setNotice(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }
};

const DashboardHeader = ({
  jobs,
  statusInfo,
}: {
  jobs: NativeJob[];
  statusInfo: StatusInfo | null;
}) => (
  <Box paddingX={2} paddingY={1}>
    <Logo />
    <Box flexDirection="column" marginLeft={2}>
      <Text bold>Claude Code {versionLabel(statusInfo)}</Text>
      <Text color="gray">{modelLabel(statusInfo)} · {process.cwd()}</Text>
      <Text color="gray">{countsLine(jobs)}</Text>
    </Box>
  </Box>
);

const Logo = () => (
  <Box flexDirection="column">
    <Text color="#f97316"> █████ </Text>
    <Text color="#f97316"> █ █ █ </Text>
    <Text color="#f97316">  █ █  </Text>
  </Box>
);

const DashboardBody = ({
  disabled,
  jobs,
  onKill,
  onSubmit,
}: {
  disabled: boolean;
  jobs: NativeJob[];
  onKill: (job: NativeJob) => void;
  onSubmit: (job: NativeJob) => void;
}) => {
  if (jobs.length > 0) {
    return <JobList disabled={disabled} jobs={jobs} onKill={onKill} onSubmit={onSubmit} />;
  }

  return <EmptyState />;
};

const EmptyState = () => (
  <Box flexDirection="column" marginTop={2}>
    <Text color="gray">Type a task below to start a background session.</Text>
    <Text color="gray">It keeps running even after you close this terminal.</Text>
    <Box marginTop={1}>
      <Text color="gray">Try: paste a PR URL · investigate why auth is flaky · address review comments</Text>
    </Box>
  </Box>
);

const StatusLine = ({
  notice,
  pendingKill,
}: {
  notice: string | null;
  pendingKill: NativeJob | null;
}) => (
  <Box flexDirection="column" paddingX={2}>
    {notice === null ? null : <Text color="yellow">{notice}</Text>}
    {pendingKill === null ? null : <KillPrompt job={pendingKill} />}
  </Box>
);

const Legend = () => (
  <Box paddingX={2}>
    <Text color="gray">? for shortcuts · enter open/send · tab complete · ctrl+x delete · q quit</Text>
  </Box>
);

const Divider = ({ width }: { width: number }) => (
  <Text color="gray">{"─".repeat(Math.max(1, width))}</Text>
);

const ScreenFrame = ({ screen }: { screen: Screen }) => (
  <Box flexDirection="column">
    {screen === "status" ? <StatusScreen cwd={process.cwd()} /> : null}
    {screen === "mcp" ? <McpScreen /> : null}
    {screen === "agents" ? <AgentsScreen /> : null}
    {screen === "help" ? <HelpScreen /> : null}
    <Text color="gray">Esc retour dashboard</Text>
  </Box>
);

const metaScreen = (command: string): Screen | null => {
  if (command === "/status") return "status";
  if (command === "/mcp") return "mcp";
  if (command === "/agents") return "agents";
  if (command === "/help") return "help";
  return null;
};

const KillPrompt = ({ job }: { job: NativeJob }) => (
  <Text color="red">Supprimer {job.name || job.id} ? y/n</Text>
);

const isListDisabled = (draft: string, busy: boolean, pendingKill: NativeJob | null) =>
  draft.length > 0 || busy || pendingKill !== null;

const terminalWidth = (stdout: NodeJS.WriteStream) => Math.max(stdout.columns ?? 80, 40);

const terminalHeight = (stdout: NodeJS.WriteStream) => Math.max(stdout.rows ?? 24, 16);

const versionLabel = (statusInfo: StatusInfo | null) => {
  if (statusInfo === null || statusInfo.version === "unknown") return "";
  return statusInfo.version.replace(/^(\d)/, "v$1");
};

const modelLabel = (statusInfo: StatusInfo | null) =>
  statusInfo?.model ? statusInfo.model : "Default model";

const countsLine = (jobs: NativeJob[]) =>
  `${countState(jobs, "blocked")} awaiting input · ${countState(jobs, "working")} working · ${countState(jobs, "idle")} completed`;

const countState = (jobs: NativeJob[], state: NativeJob["state"]) =>
  jobs.filter((job) => job.state === state).length;

const upsertJob = (jobs: NativeJob[], job: NativeJob) => [
  job,
  ...jobs.filter((currentJob) => currentJob.id !== job.id),
];

const startWatcher = async (
  setJobs: (jobs: NativeJob[]) => void,
  setError: (error: string | null) => void,
) => {
  try {
    return await watchJobs(getJobsRoot(), setJobs);
  } catch (error) {
    setError(errorMessage(error));
    return null;
  }
};

const errorMessage = (error: unknown) =>
  error instanceof Error ? error.message : "Erreur inconnue";
