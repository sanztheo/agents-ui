import { Box, Text } from "ink";

export const HelpScreen = () => (
  <Box flexDirection="column">
    <Text bold color="cyan">Help</Text>
    <Text>/status  Status Claude local</Text>
    <Text>/mcp     Serveurs MCP</Text>
    <Text>/agents  Agents locaux</Text>
    <Text>/help    Aide</Text>
    <Text>?        Ouvrir ou fermer cette aide</Text>
    <Text>Enter    Creer une tache ou ouvrir la session selectionnee</Text>
    <Text>Retour   Quitter Claude pour revenir au dashboard apres resume</Text>
    <Text>Tab      Inserer la completion selectionnee</Text>
    <Text>Ctrl+X   Supprimer une session apres confirmation</Text>
    <Text>Esc      Retour dashboard</Text>
  </Box>
);
