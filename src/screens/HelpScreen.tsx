import { Box, Text } from "ink";

export const HelpScreen = () => (
  <Box flexDirection="column">
    <Text bold color="cyan">Help</Text>
    <Text>/status  Status Claude local</Text>
    <Text>/mcp     Serveurs MCP</Text>
    <Text>/agents  Agents locaux</Text>
    <Text>/help    Aide</Text>
    <Text>?        Ouvrir ou fermer cette aide</Text>
    <Text>Enter    Ouvrir session selectionnee ou lancer claude prompt</Text>
    <Text>/bg      A lancer dans Claude pour backgrouder une session foreground</Text>
    <Text>Tab      Inserer la completion selectionnee</Text>
    <Text>Ctrl+X   Supprimer une session apres confirmation</Text>
    <Text>Esc      Retour dashboard</Text>
  </Box>
);
