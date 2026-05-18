import { Box, Text, useInput } from "ink";
import { useEffect, useState } from "react";
import { getAgents, type AgentInfo } from "../lib/meta-info";

export const AgentsScreen = () => {
  const [agents, setAgents] = useState<AgentInfo[] | null>(null);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [opened, setOpened] = useState<AgentInfo | null>(null);

  useEffect(() => {
    void getAgents().then(setAgents);
  }, []);

  useInput((_input, key) => {
    if (agents === null) return;
    if (opened !== null && key.escape) return setOpened(null);
    if (opened !== null) return;
    if (key.upArrow) setSelectedIndex((index) => previousIndex(index, agents.length));
    if (key.downArrow) setSelectedIndex((index) => nextIndex(index, agents.length));
    if (key.return) setOpened(agents[selectedIndex] ?? null);
  });

  if (agents === null) return <Text color="gray">Chargement agents...</Text>;
  if (opened !== null) return <AgentDetail agent={opened} />;

  return (
    <Box flexDirection="column">
      <Text bold color="cyan">Agents</Text>
      {agents.length === 0 ? <Text color="gray">Aucun agent local.</Text> : null}
      {agents.map((agent, index) => (
        <Text color={index === selectedIndex ? "cyan" : "white"} key={agent.path}>
          {index === selectedIndex ? "> " : "  "}
          {agent.name} - {agent.description || "sans description"}
        </Text>
      ))}
    </Box>
  );
};

const AgentDetail = ({ agent }: { agent: AgentInfo }) => (
  <Box flexDirection="column">
    <Text bold color="cyan">{agent.name}</Text>
    <Text color="gray">{agent.path}</Text>
    <Text>{agent.content}</Text>
  </Box>
);

const previousIndex = (index: number, total: number) =>
  total === 0 ? 0 : (index + total - 1) % total;

const nextIndex = (index: number, total: number) =>
  total === 0 ? 0 : (index + 1) % total;
