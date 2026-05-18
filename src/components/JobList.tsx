import { Box, Text, useInput } from "ink";
import { formatDistanceToNow } from "date-fns";
import { useMemo, useState } from "react";
import { groupJobs } from "../lib/jobs-parser";
import type { JobGroup, NativeJob } from "../types";

type JobListProps = {
  disabled?: boolean;
  jobs: NativeJob[];
  onSubmit?: (job: NativeJob) => void;
  onKill?: (job: NativeJob) => void;
};

export const JobList = ({ disabled = false, jobs, onSubmit, onKill }: JobListProps) => {
  const groups = useMemo(() => groupJobs(jobs), [jobs]);
  const flatJobs = useMemo(() => groups.flatMap((group) => group.jobs), [groups]);
  const [selectedIndex, setSelectedIndex] = useState(0);

  useInput((input, key) => {
    if (disabled) return;
    if (key.upArrow) setSelectedIndex((index) => previousIndex(index, flatJobs.length));
    if (key.downArrow) setSelectedIndex((index) => nextIndex(index, flatJobs.length));
    if (key.return) submitSelected(flatJobs, selectedIndex, onSubmit);
    if (input === "\u0018" || (key.ctrl && input === "x")) {
      submitSelected(flatJobs, selectedIndex, onKill);
    }
  });

  if (jobs.length === 0) {
    return <Text color="gray">Aucune session Claude native.</Text>;
  }

  return (
    <Box flexDirection="column">
      {groups.map((group) => (
        <JobGroupView
          group={group}
          key={group.id}
          selectedId={flatJobs[selectedIndex]?.id}
        />
      ))}
    </Box>
  );
};

const JobGroupView = ({ group, selectedId }: { group: JobGroup; selectedId?: string }) => (
  <Box flexDirection="column" marginBottom={1}>
    <Text bold color={groupColor(group.id)}>
      {group.title}
    </Text>
    {group.jobs.length === 0 ? <Text color="gray">  aucun</Text> : null}
    {group.jobs.map((job) => (
      <JobRow isSelected={job.id === selectedId} job={job} key={job.id} />
    ))}
  </Box>
);

const JobRow = ({ job, isSelected }: { job: NativeJob; isSelected: boolean }) => (
  <Text color={isSelected ? "cyan" : rowColor(job.state)}>
    {isSelected ? "> " : "  "}
    {jobLine(job)}
  </Text>
);

const jobLine = (job: NativeJob) =>
  `${job.name || job.id} · ${job.detail || job.intent || "sans detail"} · ${age(job)}`;

const age = (job: NativeJob) => {
  const timestamp = Date.parse(job.updatedAt || job.createdAt);
  return Number.isNaN(timestamp) ? "date inconnue" : formatDistanceToNow(timestamp, { addSuffix: true });
};

const previousIndex = (index: number, total: number) =>
  total === 0 ? 0 : (index + total - 1) % total;

const nextIndex = (index: number, total: number) =>
  total === 0 ? 0 : (index + 1) % total;

const submitSelected = (
  jobs: NativeJob[],
  selectedIndex: number,
  handler?: (job: NativeJob) => void,
) => {
  const job = jobs[selectedIndex];
  if (job !== undefined) handler?.(job);
};

const groupColor = (groupId: JobGroup["id"]) => {
  if (groupId === "needs-input") return "yellow";
  if (groupId === "working") return "white";
  return "gray";
};

const rowColor = (state: NativeJob["state"]) => {
  if (state === "blocked") return "yellow";
  if (state === "working") return "white";
  return "gray";
};
