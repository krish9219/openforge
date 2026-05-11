"use client";

import MonacoEditor from "@monaco-editor/react";
import { useEffect, useRef } from "react";

const EXT_TO_LANG: Record<string, string> = {
  ts: "typescript", tsx: "typescript", js: "javascript", jsx: "javascript",
  py: "python", rb: "ruby", go: "go", rs: "rust", java: "java",
  json: "json", md: "markdown", html: "html", css: "css", scss: "scss",
  yml: "yaml", yaml: "yaml", sh: "shell", sql: "sql",
};

export function Editor({
  value,
  path,
  onChange,
  onSave,
}: {
  value: string;
  path: string | null;
  onChange: (v: string) => void;
  onSave: () => void;
}) {
  const ext = path?.split(".").pop()?.toLowerCase() ?? "";
  const lang = EXT_TO_LANG[ext] ?? "plaintext";
  const onSaveRef = useRef(onSave);
  useEffect(() => {
    onSaveRef.current = onSave;
  }, [onSave]);

  return (
    <MonacoEditor
      value={value}
      language={lang}
      theme="vs-dark"
      onChange={(v) => onChange(v ?? "")}
      options={{
        minimap: { enabled: false },
        fontSize: 14,
        scrollBeyondLastLine: false,
        wordWrap: "on",
        renderWhitespace: "selection",
        smoothScrolling: true,
      }}
      onMount={(editor, monaco) => {
        editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyS, () => onSaveRef.current());
      }}
    />
  );
}
