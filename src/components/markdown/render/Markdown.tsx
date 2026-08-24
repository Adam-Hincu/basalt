import { space } from "@/constants/tokens";
import { parseMarkdown } from "../parse";
import { mdLinkTint } from "../shared";
import { mdComponents } from "./registry";
import { TaskControllerContext, renderBlocks } from "./walk";
import { VStack } from "@expo/ui/swift-ui";
import { frame, textSelection } from "@expo/ui/swift-ui/modifiers";
import { useMemo, useState, type ReactNode } from "react";

export type MarkdownProps = {
  source: string;
  /** Skip the document ScrollView when embedding inside another screen. */
  embedded?: boolean;
  onTaskChange?: (id: string, checked: boolean) => void;
};

export function Markdown({
  source,
  embedded = false,
  onTaskChange,
}: MarkdownProps) {
  const root = useMemo(() => parseMarkdown(source), [source]);
  const [tasks, setTasks] = useState<Record<string, boolean>>({});
  const [taskSource, setTaskSource] = useState(source);

  if (source !== taskSource) {
    setTaskSource(source);
    setTasks({});
  }

  const controller = useMemo(
    () => ({
      checked: (id: string, fallback: boolean) => tasks[id] ?? fallback,
      toggle: (id: string, fallback: boolean) => {
        const next = !(tasks[id] ?? fallback);
        setTasks((current) => ({ ...current, [id]: next }));
        onTaskChange?.(id, next);
      },
    }),
    [onTaskChange, tasks],
  );

  const body = renderBlocks(root.children);

  return (
    <TaskControllerContext.Provider value={controller}>
      {embedded ? (
        <VStack
          alignment="leading"
          spacing={space.lg}
          modifiers={[
            frame({ maxWidth: Infinity, alignment: "leading" }),
            textSelection(true),
            mdLinkTint,
          ]}
        >
          {body}
        </VStack>
      ) : (
        <mdComponents.root>{body}</mdComponents.root>
      )}
    </TaskControllerContext.Provider>
  );
}

export function renderMarkdown(source: string): ReactNode {
  return <Markdown source={source} />;
}
