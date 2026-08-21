import { resolveListKind, type MdBlock, type MdInline, type MdList } from "../ast";
import {
  blocksToPlain,
  inlinesToMarkdown,
  inlinesToPlain,
} from "../parse";
import { mdComponents } from "./registry";
import { createContext, useContext, type ReactNode } from "react";

type TaskController = {
  checked: (id: string, fallback: boolean) => boolean;
  toggle: (id: string, fallback: boolean) => void;
};

export const TaskControllerContext = createContext<TaskController | null>(null);

export function renderBlocks(blocks: readonly MdBlock[], path = ""): ReactNode {
  return blocks.map((block, index) => {
    const id = path ? `${path}.${index}` : String(index);
    return <BlockNode key={id} node={block} path={id} />;
  });
}

function BlockNode({ node, path }: { node: MdBlock; path: string }) {
  switch (node.type) {
    case "heading":
      return (
        <mdComponents.heading depth={node.depth}>
          {inlinesToMarkdown(node.children)}
        </mdComponents.heading>
      );
    case "paragraph": {
      const image = loneImage(node.children);
      if (image) {
        return (
          <mdComponents.image
            url={image.url}
            alt={image.alt}
            title={image.title}
            caption={image.title ?? undefined}
          />
        );
      }

      return (
        <mdComponents.paragraph>
          {inlinesToMarkdown(node.children)}
        </mdComponents.paragraph>
      );
    }
    case "thematicBreak":
      return <mdComponents.thematicBreak />;
    case "blockquote":
      return (
        <mdComponents.blockquote>
          {renderBlocks(node.children, path)}
        </mdComponents.blockquote>
      );
    case "list":
      return <ListNode node={node} path={path} />;
    case "code":
      return (
        <mdComponents.code
          language={node.lang ?? undefined}
          value={node.value}
        />
      );
    case "footnoteDefinition":
      return (
        <mdComponents.footnoteDefinition marker={footnoteMarker(node.identifier)}>
          {blocksToPlain(node.children)}
        </mdComponents.footnoteDefinition>
      );
    case "table":
      return <TableNode node={node} />;
    case "html":
      return null;
  }
}

function ListNode({ node, path }: { node: MdList; path: string }) {
  const kind = resolveListKind(node);

  if (kind === "task") {
    return (
      <mdComponents.taskList>
        {node.children.map((item, index) => {
          const id = `${path}.${index}`;
          return (
            <TaskNode
              key={id}
              id={id}
              label={blocksToPlain(item.children)}
              fallback={item.checked === true}
            />
          );
        })}
      </mdComponents.taskList>
    );
  }

  if (kind === "numbered") {
    return (
      <mdComponents.numberedList start={node.start ?? 1}>
        {node.children.map((item, index) => (
          <mdComponents.numberedItem key={`${path}.${index}`}>
            {renderBlocks(item.children, `${path}.${index}`)}
          </mdComponents.numberedItem>
        ))}
      </mdComponents.numberedList>
    );
  }

  return (
    <mdComponents.bulletList>
      {node.children.map((item, index) => (
        <mdComponents.bulletItem key={`${path}.${index}`}>
          {renderBlocks(item.children, `${path}.${index}`)}
        </mdComponents.bulletItem>
      ))}
    </mdComponents.bulletList>
  );
}

function TaskNode({
  id,
  label,
  fallback,
}: {
  id: string;
  label: string;
  fallback: boolean;
}) {
  const tasks = useContext(TaskControllerContext);
  const isOn = tasks?.checked(id, fallback) ?? fallback;

  return (
    <mdComponents.taskItem
      label={label}
      isOn={isOn}
      onIsOnChange={() => tasks?.toggle(id, fallback)}
    />
  );
}

function TableNode({
  node,
}: {
  node: Extract<MdBlock, { type: "table" }>;
}) {
  const [header, ...body] = node.children;
  if (!header) {
    return null;
  }

  const columns = header.children.map((cell, index) => {
    const title = inlinesToPlain(cell.children);
    const values = body.map((row) => inlinesToPlain(row.children[index]?.children ?? []));
    return {
      title,
      align: node.align[index] ?? undefined,
      numeric: values.length > 0 && values.every(isNumericCell),
    };
  });

  return (
    <mdComponents.table
      columns={columns}
      rows={body.map((row) =>
        columns.map((_, index) => inlinesToPlain(row.children[index]?.children ?? [])),
      )}
    />
  );
}

function loneImage(children: readonly MdInline[]) {
  const content = children.filter(
    (child) => !(child.type === "text" && child.value.trim() === ""),
  );
  const image = content[0];
  return content.length === 1 && image?.type === "image" ? image : null;
}

function footnoteMarker(identifier: string): string {
  return /^\d+$/.test(identifier) ? `${identifier}.` : identifier;
}

function isNumericCell(value: string): boolean {
  return /^[+-]?(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d+)?%?$/.test(value.trim());
}
