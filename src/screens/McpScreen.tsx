import { Box, Text } from "ink";
import { useEffect, useState } from "react";
import { getMcpServers, type McpServerInfo } from "../lib/meta-info";

export const McpScreen = () => {
  const [servers, setServers] = useState<McpServerInfo[] | null>(null);

  useEffect(() => {
    void getMcpServers().then(setServers);
  }, []);

  if (servers === null) return <Text color="gray">Chargement MCP...</Text>;

  return (
    <Box flexDirection="column">
      <Text bold color="cyan">MCP</Text>
      {servers.length === 0 ? <Text color="gray">Aucun serveur MCP configure.</Text> : null}
      {servers.map((server) => (
        <Text color={statusColor(server.status)} key={server.name}>
          {server.name} - {server.status} - {server.source}
        </Text>
      ))}
    </Box>
  );
};

const statusColor = (status: McpServerInfo["status"]) => {
  if (status === "connected") return "green";
  if (status === "need auth") return "yellow";
  if (status === "failed") return "red";
  return "gray";
};
