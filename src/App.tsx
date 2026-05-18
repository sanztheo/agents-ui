import { Box, Text, useApp, useInput } from "ink";
import { useEffect, useState } from "react";
import { JobList } from "./components/JobList";
import { RichPromptInput } from "./components/RichPromptInput";
import { getJobsRoot } from "./lib/paths";
import { watchJobs, type JobsWatcher } from "./lib/jobs-watcher";
import type { NativeJob } from "./types";

export const App = () => {
  const { exit } = useApp();
  const [jobs, setJobs] = useState<NativeJob[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [notice, setNotice] = useState<string | null>(null);

  useInput((input) => {
    if (input === "q" && draft.length === 0) exit();
  });

  useEffect(() => {
    let current: JobsWatcher | null = null;
    void startWatcher(setJobs, setError).then((watcher) => {
      current = watcher;
    });

    return () => {
      void current?.close();
    };
  }, []);

  return (
    <Box flexDirection="column">
      <Text bold color="cyan">
        agents-ui
      </Text>
      {error === null ? <JobList disabled={draft.length > 0} jobs={jobs} /> : <Text color="red">{error}</Text>}
      {notice === null ? null : <Text color="yellow">{notice}</Text>}
      <RichPromptInput
        cwd={process.cwd()}
        onDraftChange={setDraft}
        onMetaCommand={(command) => setNotice(`Commande locale: ${command}`)}
        onPrompt={(prompt) => setNotice(`Prompt pret: ${prompt}`)}
      />
      <Text color="gray">haut/bas selection - tab completer - q quitter</Text>
    </Box>
  );
};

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
