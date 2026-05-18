#!/usr/bin/env bun
import { Box, Text, render, useApp, useInput } from "ink";

const App = () => {
  const { exit } = useApp();

  useInput((input) => {
    if (input === "q") {
      exit();
    }
  });

  return (
    <Box flexDirection="column">
      <Text bold color="cyan">
        agents-ui
      </Text>
      <Text color="gray">q pour quitter</Text>
    </Box>
  );
};

render(<App />);
