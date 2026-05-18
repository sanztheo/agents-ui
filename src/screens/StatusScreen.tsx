import { Box, Text } from "ink";
import { useEffect, useState } from "react";
import { getStatusInfo, type StatusInfo } from "../lib/meta-info";

export const StatusScreen = ({ cwd }: { cwd: string }) => {
  const [info, setInfo] = useState<StatusInfo | null>(null);

  useEffect(() => {
    void getStatusInfo(cwd).then(setInfo);
  }, [cwd]);

  if (info === null) return <Text color="gray">Chargement status...</Text>;

  return (
    <Box flexDirection="column">
      <Text bold color="cyan">Status</Text>
      <Section title="Settings" lines={[`Version: ${info.version}`, `Model: ${fallback(info.model)}`]} />
      <Section title="Status" lines={[`Session ID: ${fallback(info.sessionId)}`, `Cwd: ${info.cwd}`]} />
      <Section
        title="Config"
        lines={[
          `Login method: ${fallback(info.loginMethod)}`,
          `Organization: ${fallback(info.organization)}`,
          `Setting sources: ${joinList(info.settingSources)}`,
        ]}
      />
      <Section title="MCP servers" lines={[joinList(info.mcpServers)]} />
      <Section title="Stats" lines={info.stats.length > 0 ? info.stats : ["aucune stats"]} />
    </Box>
  );
};

const Section = ({ title, lines }: { title: string; lines: string[] }) => (
  <Box flexDirection="column" marginTop={1}>
    <Text bold>{title}</Text>
    {lines.map((line) => <Text key={line}>  {line}</Text>)}
  </Box>
);

const joinList = (items: string[]) => (items.length === 0 ? "aucun" : items.join(", "));

const fallback = (value: string) => value || "inconnu";
