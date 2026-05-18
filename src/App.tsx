import { Box, Text, useInput } from "ink";
import { useEffect, useState } from "react";
import { JobList } from "./components/JobList";
import { RichPromptInput } from "./components/RichPromptInput";
import { removeJobFolder } from "./lib/claude-spawn";
import { getJobsRoot } from "./lib/paths";
import { watchJobs, type JobsWatcher } from "./lib/jobs-watcher";
import type { NativeJob } from "./types";

export type DashboardAction =
  | { type: "exit" }
  | { type: "resume"; sessionId: string; label: string }
  | { type: "prompt"; prompt: string; label: string };

type AppProps = {
  initialNotice?: string | null;
  onAction: (action: DashboardAction) => void;
};

export const App = ({ initialNotice = null, onAction }: AppProps) => {
  const [jobs, setJobs] = useState<NativeJob[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [notice, setNotice] = useState<string | null>(initialNotice);
  const [pendingKill, setPendingKill] = useState<NativeJob | null>(null);
  const [busy, setBusy] = useState(false);

  useInput((input) => {
    if (pendingKill !== null) return handleKillAnswer(input);
    if (input === "q" && draft.length === 0) onAction({ type: "exit" });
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

  return (
    <Box flexDirection="column">
      <Text bold color="cyan">
        agents-ui
      </Text>
      {error === null ? (
        <JobList
          disabled={isListDisabled(draft, busy, pendingKill)}
          jobs={jobs}
          onKill={setPendingKill}
          onSubmit={handleResume}
        />
      ) : (
        <Text color="red">{error}</Text>
      )}
      {notice === null ? null : <Text color="yellow">{notice}</Text>}
      {pendingKill === null ? null : <KillPrompt job={pendingKill} />}
      <RichPromptInput
        cwd={process.cwd()}
        focus={!busy && pendingKill === null}
        onDraftChange={setDraft}
        onMetaCommand={(command) => setNotice(`Commande locale: ${command}`)}
        onPrompt={handlePrompt}
      />
      <Text color="gray">haut/bas selection - tab completer - q quitter</Text>
    </Box>
  );

  function handleResume(job: NativeJob) {
    onAction({
      type: "resume",
      sessionId: job.sessionId,
      label: `Resume ${job.name || job.id}`,
    });
  }

  function handlePrompt(prompt: string) {
    onAction({ type: "prompt", prompt, label: "Nouvelle session" });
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

const KillPrompt = ({ job }: { job: NativeJob }) => (
  <Text color="red">Supprimer {job.name || job.id} ? y/n</Text>
);

const isListDisabled = (draft: string, busy: boolean, pendingKill: NativeJob | null) =>
  draft.length > 0 || busy || pendingKill !== null;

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
