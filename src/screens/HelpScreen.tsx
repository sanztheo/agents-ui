import { Box, Text } from "ink";

export const HelpScreen = () => (
  <Box flexDirection="column">
    <Text bold color="cyan">Help</Text>
    <Text>/status  Status Claude local</Text>
    <Text>/mcp     Serveurs MCP</Text>
    <Text>/agents  Agents locaux</Text>
    <Text>/help    Aide</Text>
    <Text>Enter    Ouvrir session selectionnee ou envoyer prompt</Text>
    <Text>Ctrl+X   Supprimer une session apres confirmation</Text>
    <Text>Esc      Retour dashboard</Text>
  </Box>
);
