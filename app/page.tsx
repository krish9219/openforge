"use client";

import { useEffect, useState } from "react";
import { FileTree } from "@/components/FileTree";
import { Editor } from "@/components/Editor";
import { Chat } from "@/components/Chat";

interface TreeNode {
  path: string;
  name: string;
  type: "file" | "dir";
  children?: TreeNode[];
}

export default function App() {
  const [tree, setTree] = useState<TreeNode | null>(null);
  const [openPath, setOpenPath] = useState<string | null>(null);
  const [content, setContent] = useState<string>("");
  const [dirty, setDirty] = useState(false);
  const [status, setStatus] = useState<string>("");

  async function refreshTree() {
    const r = await fetch("/api/files");
    setTree(await r.json());
  }

  useEffect(() => {
    refreshTree();
  }, []);

  async function openFile(path: string) {
    if (dirty && !confirm("You have unsaved changes. Discard?")) return;
    const r = await fetch(`/api/files?path=${encodeURIComponent(path)}`);
    if (!r.ok) {
      setStatus(`error: ${await r.text()}`);
      return;
    }
    setOpenPath(path);
    setContent(await r.text());
    setDirty(false);
    setStatus("");
  }

  async function save() {
    if (!openPath) return;
    setStatus("saving…");
    const r = await fetch(`/api/files?path=${encodeURIComponent(openPath)}`, {
      method: "PUT",
      body: content,
    });
    if (r.ok) {
      setDirty(false);
      setStatus("saved");
      setTimeout(() => setStatus(""), 1200);
    } else {
      setStatus(`save failed: ${(await r.json()).error}`);
    }
  }

  return (
    <div className="grid h-screen" style={{ gridTemplateColumns: "260px 1fr 380px" }}>
      <aside className="overflow-auto border-r border-line bg-panel p-3">
        <div className="mb-2 flex items-center justify-between text-xs uppercase text-muted">
          <span>files</span>
          <button onClick={refreshTree} className="hover:text-white">↻</button>
        </div>
        {tree && <FileTree node={tree} onOpen={openFile} openPath={openPath} />}
      </aside>

      <section className="flex flex-col">
        <header className="flex items-center justify-between border-b border-line bg-panel px-4 py-2 text-sm">
          <div className="flex items-center gap-3">
            <span className="text-muted">{openPath ?? "no file open"}</span>
            {dirty && <span className="text-amber-400">●</span>}
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs text-muted">{status}</span>
            <button
              onClick={save}
              disabled={!openPath || !dirty}
              className="rounded-md bg-accent px-3 py-1 text-xs font-medium text-white disabled:opacity-40"
            >
              Save (⌘S)
            </button>
          </div>
        </header>
        <div className="min-h-0 flex-1">
          <Editor
            value={content}
            path={openPath}
            onChange={(v) => {
              setContent(v);
              setDirty(true);
            }}
            onSave={save}
          />
        </div>
      </section>

      <aside className="flex min-h-0 flex-col border-l border-line bg-panel">
        <Chat onApplied={refreshTree} currentPath={openPath} />
      </aside>
    </div>
  );
}
