import { Box, Text, useInput } from "ink";
import TextInput from "ink-text-input";
import { useEffect, useMemo, useState } from "react";
import {
  getActiveCompletion,
  getCommandCompletions,
  getFileCompletions,
  isMetaCommand,
  replaceActiveCompletion,
  type CompletionItem,
} from "../lib/completion";

type RichPromptInputProps = {
  cwd: string;
  focus?: boolean;
  onDraftChange?: (value: string) => void;
  onMetaCommand: (command: string) => void;
  onPrompt: (prompt: string) => void;
  placeholder?: string;
  width?: number;
};

export const RichPromptInput = ({
  cwd,
  focus = true,
  onDraftChange,
  onMetaCommand,
  onPrompt,
  placeholder = "",
  width = 80,
}: RichPromptInputProps) => {
  const [value, setValue] = useState("");
  const [items, setItems] = useState<CompletionItem[]>([]);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const active = useMemo(() => getActiveCompletion(value), [value]);

  useCompletionItems(cwd, active, setItems, setSelectedIndex);
  useDraft(value, onDraftChange);
  useControlKeyCleanup(focus, setValue);
  useCompletionKeys(focus, items, setSelectedIndex, () => {
    insertSelection(items, selectedIndex, setValue);
  });

  return (
    <Box flexDirection="column">
      <CompletionDropdown items={items} selectedIndex={selectedIndex} />
      <Divider width={width} />
      <Box minHeight={1}>
        <Text color="green">{"> "}</Text>
        <TextInput
          focus={focus}
          placeholder={placeholder}
          value={value}
          onChange={setValue}
          onSubmit={submit}
        />
      </Box>
    </Box>
  );

  function submit(submitted: string) {
    if (shouldSubmitSelection(submitted, items[selectedIndex])) {
      return submitValue(items[selectedIndex]?.value ?? submitted, onMetaCommand, onPrompt, setValue);
    }

    if (shouldInsert(submitted, items[selectedIndex])) {
      return insertSelection(items, selectedIndex, setValue);
    }

    return submitValue(submitted, onMetaCommand, onPrompt, setValue);
  }
};

const Divider = ({ width }: { width: number }) => (
  <Text color="gray">{"─".repeat(Math.max(1, width))}</Text>
);

const CompletionDropdown = ({
  items,
  selectedIndex,
}: {
  items: CompletionItem[];
  selectedIndex: number;
}) => {
  if (items.length === 0) return null;

  return (
    <Box flexDirection="column" marginLeft={2}>
      {items.map((item, index) => (
        <Text color={index === selectedIndex ? "cyan" : "gray"} key={item.value}>
          {index === selectedIndex ? "> " : "  "}
          {item.label} <Text color="gray">{item.description}</Text>
        </Text>
      ))}
    </Box>
  );
};

const useCompletionItems = (
  cwd: string,
  active: ReturnType<typeof getActiveCompletion>,
  setItems: (items: CompletionItem[]) => void,
  setSelectedIndex: (index: number) => void,
) => {
  useEffect(() => {
    let cancelled = false;
    void loadItems(cwd, active).then((nextItems) => {
      if (cancelled) return;
      setItems(nextItems);
      setSelectedIndex(0);
    });

    return () => {
      cancelled = true;
    };
  }, [active, cwd, setItems, setSelectedIndex]);
};

const useDraft = (value: string, onDraftChange?: (value: string) => void) => {
  useEffect(() => {
    onDraftChange?.(value);
  }, [onDraftChange, value]);
};

const useCompletionKeys = (
  focus: boolean,
  items: CompletionItem[],
  setSelectedIndex: (updater: (index: number) => number) => void,
  onPick: () => void,
) => {
  useInput((_input, key) => {
    if (items.length === 0) return;
    if (key.upArrow) setSelectedIndex((index) => previousIndex(index, items.length));
    if (key.downArrow) setSelectedIndex((index) => nextIndex(index, items.length));
    if (key.tab) onPick();
  }, { isActive: focus });
};

const useControlKeyCleanup = (focus: boolean, setValue: (updater: (value: string) => string) => void) => {
  useInput((input, key) => {
    if (!key.ctrl || input !== "x") return;
    setTimeout(() => setValue((value) => removeTrailingControlText(value, input)), 0);
  }, { isActive: focus });
};

const loadItems = async (cwd: string, active: ReturnType<typeof getActiveCompletion>) => {
  if (active?.trigger === "@") return getFileCompletions(active.query, cwd);
  if (active?.trigger === "/") return getCommandCompletions(active.query, { cwd });
  return [];
};

const insertSelection = (
  items: CompletionItem[],
  selectedIndex: number,
  setValue: (updater: (value: string) => string) => void,
) => {
  const selected = items[selectedIndex];
  if (selected !== undefined) setValue((value) => replaceActiveCompletion(value, selected.value));
};

const shouldInsert = (submitted: string, selected?: CompletionItem) =>
  selected !== undefined && submitted.trim() !== selected.value;

const shouldSubmitSelection = (submitted: string, selected?: CompletionItem) =>
  selected?.kind === "command" && submitted.trim() !== selected.value;

const submitValue = (
  submitted: string,
  onMetaCommand: (command: string) => void,
  onPrompt: (prompt: string) => void,
  setValue: (value: string) => void,
) => {
  const trimmed = submitted.trim();
  if (trimmed.length === 0) return;
  setValue("");
  if (isMetaCommand(trimmed)) return onMetaCommand(trimmed.split(/\s+/)[0] ?? trimmed);
  return onPrompt(trimmed);
};

const previousIndex = (index: number, total: number) => (index + total - 1) % total;

const nextIndex = (index: number, total: number) => (index + 1) % total;

const removeTrailingControlText = (value: string, input: string) =>
  value.endsWith(input) ? value.slice(0, -input.length) : value;
