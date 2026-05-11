/**
 * Single-provider LLM client used by /api/chat. Picks OpenAI if OPENAI_API_KEY
 * is set, otherwise Anthropic. Returns a streaming response of structured
 * events: { type: "text"|"tool_call"|"tool_result", ... }.
 *
 * Tools the model can call:
 *   - list_files()                       returns the workspace tree as JSON
 *   - read_file(path)                    returns file contents
 *   - write_file(path, content)          overwrites a file
 *
 * Caps: 8 tool iterations per turn.
 */

import OpenAI from "openai";
import { readFileSafe, tree, writeFileSafe } from "./workspace";

export type StreamEvent =
  | { type: "text"; text: string }
  | { type: "tool_call"; name: string; arguments: Record<string, unknown> }
  | { type: "tool_result"; name: string; result: string }
  | { type: "error"; message: string }
  | { type: "done" };

const TOOLS = [
  {
    type: "function" as const,
    function: {
      name: "list_files",
      description: "List all files in the workspace as a tree.",
      parameters: { type: "object", properties: {} },
    },
  },
  {
    type: "function" as const,
    function: {
      name: "read_file",
      description: "Read a file from the workspace. Path is relative to the workspace root.",
      parameters: {
        type: "object",
        properties: { path: { type: "string" } },
        required: ["path"],
      },
    },
  },
  {
    type: "function" as const,
    function: {
      name: "write_file",
      description: "Overwrite a file in the workspace with new content. Creates the file if missing.",
      parameters: {
        type: "object",
        properties: { path: { type: "string" }, content: { type: "string" } },
        required: ["path", "content"],
      },
    },
  },
];

async function runTool(name: string, args: Record<string, unknown>): Promise<string> {
  try {
    if (name === "list_files") return JSON.stringify(await tree());
    if (name === "read_file") return await readFileSafe(String(args.path));
    if (name === "write_file") {
      await writeFileSafe(String(args.path), String(args.content));
      return `wrote ${args.path}`;
    }
    return `Error: unknown tool ${name}`;
  } catch (e: unknown) {
    return `Error: ${(e as Error).message}`;
  }
}

export async function* chat(history: { role: "user" | "assistant"; content: string }[]): AsyncGenerator<StreamEvent> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    yield { type: "error", message: "OPENAI_API_KEY is not set. Add it to .env and restart." };
    return;
  }
  const openai = new OpenAI({ apiKey });
  const model = process.env.MODEL || "gpt-4o-mini";

  const messages: OpenAI.ChatCompletionMessageParam[] = [
    {
      role: "system",
      content: [
        "You are a focused AI pair-programmer embedded in an editor.",
        "You can read and write files in the user's workspace via tools.",
        "Before editing, briefly say what you'll do. After editing, summarize the change in one sentence.",
        "Prefer minimal diffs. Never edit files you haven't read first.",
      ].join(" "),
    },
    ...history.map((m) => ({ role: m.role, content: m.content }) as OpenAI.ChatCompletionMessageParam),
  ];

  for (let i = 0; i < 8; i++) {
    const resp = await openai.chat.completions.create({
      model,
      messages,
      tools: TOOLS,
      temperature: 0.2,
    });
    const msg = resp.choices[0].message;
    if (msg.content) yield { type: "text", text: msg.content };
    messages.push(msg);

    if (!msg.tool_calls || msg.tool_calls.length === 0) {
      yield { type: "done" };
      return;
    }
    for (const tc of msg.tool_calls) {
      const args = JSON.parse(tc.function.arguments || "{}");
      yield { type: "tool_call", name: tc.function.name, arguments: args };
      const result = await runTool(tc.function.name, args);
      yield { type: "tool_result", name: tc.function.name, result };
      messages.push({ role: "tool", tool_call_id: tc.id, content: result });
    }
  }
  yield { type: "error", message: "Hit the 8-iteration tool-use cap." };
  yield { type: "done" };
}
