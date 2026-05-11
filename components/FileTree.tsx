"use client";

import { useState } from "react";

interface TreeNode {
  path: string;
  name: string;
  type: "file" | "dir";
  children?: TreeNode[];
}

export function FileTree({
  node,
  onOpen,
  openPath,
  depth = 0,
}: {
  node: TreeNode;
  onOpen: (p: string) => void;
  openPath: string | null;
  depth?: number;
}) {
  const [collapsed, setCollapsed] = useState<boolean>(depth >= 2);
  if (node.type === "file") {
    const active = openPath === node.path;
    return (
      <button
        onClick={() => onOpen(node.path)}
        className={
          "block w-full truncate rounded px-2 py-1 text-left text-sm " +
          (active ? "bg-accent/30 text-white" : "text-zinc-300 hover:bg-line")
        }
        style={{ paddingLeft: 8 + depth * 12 }}
      >
        {node.name}
      </button>
    );
  }
  return (
    <div>
      {depth > 0 && (
        <button
          onClick={() => setCollapsed((c) => !c)}
          className="block w-full px-2 py-1 text-left text-xs uppercase text-muted hover:text-white"
          style={{ paddingLeft: 8 + (depth - 1) * 12 }}
        >
          {collapsed ? "▸" : "▾"} {node.name}
        </button>
      )}
      {!collapsed &&
        node.children?.map((c) => (
          <FileTree key={c.path} node={c} onOpen={onOpen} openPath={openPath} depth={depth + 1} />
        ))}
    </div>
  );
}
