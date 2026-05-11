"use client";

import { useRef, useState } from "react";

type Msg = { role: "user" | "assistant"; content: string };

interface Event {
  type: "text" | "tool_call" | "tool_result" | "error" | "done";
  text?: string;
  name?: string;
  arguments?: Record<string, unknown>;
  result?: string;
  message?: string;
}

export function Chat({ onApplied, currentPath }: { onApplied: () => void; currentPath: string | null }) {
  const [history, setHistory] = useState<Msg[]>([]);
  const [events, setEvents] = useState<Event[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);

  async function send() {
    const text = input.trim();
    if (!text || busy) return;
    setInput("");
    const next = [...history, { role: "user" as const, content: text }];
    setHistory(next);
    setEvents([]);
    setBusy(true);

    let buf = "";
    let assistantText = "";
    let wroteFile = false;
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: next }),
      });
      if (!res.ok || !res.body) throw new Error(`http ${res.status}`);
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        const lines = buf.split("\n");
        buf = lines.pop() ?? "";
        for (const line of lines) {
          if (!line.trim()) continue;
          const event = JSON.parse(line) as Event;
          setEvents((e) => [...e, event]);
          if (event.type === "text" && event.text) assistantText += event.text + "\n";
          if (event.type === "tool_call" && event.name === "write_file") wroteFile = true;
        }
      }
    } catch (e: unknown) {
      setEvents((evs) => [...evs, { type: "error", message: (e as Error).message }]);
    } finally {
      setBusy(false);
      setHistory((h) => [...h, { role: "assistant", content: assistantText.trim() || "(no response)" }]);
      if (wroteFile) onApplied();
      setTimeout(() => listRef.current?.scrollTo({ top: 1e9 }), 50);
    }
  }

  return (
    <>
      <div className="border-b border-line px-4 py-2 text-xs uppercase text-muted">
        chat {currentPath && <span className="text-zinc-400">— context: {currentPath}</span>}
      </div>
      <div ref={listRef} className="flex-1 space-y-3 overflow-auto p-3 text-sm">
        {history.length === 0 && (
          <div className="rounded border border-line p-3 text-muted">
            Ask the assistant to read or change files in your workspace. Try:
            <div className="mt-2 space-y-1 text-xs">
              <div className="text-zinc-400">"List the files."</div>
              <div className="text-zinc-400">"Rewrite hello.py to greet by name from argv."</div>
              <div className="text-zinc-400">"Add a docstring to every function in src/."</div>
            </div>
          </div>
        )}
        {history.map((m, i) => (
          <div key={i} className={m.role === "user" ? "text-right" : ""}>
            <div
              className={
                "inline-block max-w-[88%] whitespace-pre-wrap rounded-lg px-3 py-2 " +
                (m.role === "user" ? "bg-accent/30 text-white" : "bg-line text-zinc-100")
              }
            >
              {m.content}
            </div>
          </div>
        ))}
        {events.length > 0 && (
          <div className="space-y-1 rounded border border-line p-2 text-xs">
            {events.map((ev, i) => (
              <div key={i} className="font-mono">
                {ev.type === "text" && <span className="text-zinc-200">{ev.text}</span>}
                {ev.type === "tool_call" && (
                  <span className="text-accent">→ {ev.name}({JSON.stringify(ev.arguments)})</span>
                )}
                {ev.type === "tool_result" && (
                  <span className="text-emerald-400">← {ev.result?.slice(0, 200)}{(ev.result?.length ?? 0) > 200 ? "…" : ""}</span>
                )}
                {ev.type === "error" && <span className="text-red-400">! {ev.message}</span>}
              </div>
            ))}
          </div>
        )}
      </div>
      <div className="border-t border-line p-3">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            send();
          }}
          className="flex gap-2"
        >
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={busy}
            placeholder="ask the assistant…"
            className="flex-1 rounded-md border border-line bg-ink px-3 py-2 text-sm placeholder:text-muted focus:border-accent focus:outline-none"
          />
          <button
            type="submit"
            disabled={busy || !input.trim()}
            className="rounded-md bg-accent px-3 py-2 text-xs font-medium text-white disabled:opacity-40"
          >
            {busy ? "…" : "Send"}
          </button>
        </form>
      </div>
    </>
  );
}
