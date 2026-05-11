# openforge

> *A minimal, self-hosted, browser-based AI pair-programmer for any folder.*

Point openforge at a folder. Get a three-pane editor in your browser: file tree, Monaco editor, AI chat. The chat can read your files, write changes, and ask follow-ups. No SaaS account, no per-seat pricing, no telemetry. You own the OS, you own the code, you own the API key.

## Quick start

```bash
git clone https://github.com/krish9219/openforge
cd openforge
cp .env.example .env        # add OPENAI_API_KEY, optionally set WORKSPACE_DIR
npm install
npm run dev
# open http://localhost:3000
```

The included `workspace/` folder has a `hello.py` file so you can try the AI immediately. Replace it with your own project by editing `WORKSPACE_DIR` in `.env`.

## What you get

- **Three-pane UI** — file tree on the left, Monaco editor in the middle, AI chat on the right.
- **Real file ops** — clicking a file opens it; ⌘S saves it; AI edits write to disk.
- **Tool-using chat** — the assistant can `list_files`, `read_file`, `write_file`. It explains what it's about to do before doing it.
- **Sandboxed** — every file access is resolved against `WORKSPACE_DIR` and rejected if it tries to escape via `..`. Path-traversal attempts surface as visible errors.
- **Multi-language editor** — Monaco gives you syntax highlighting for TS, Python, Go, Rust, Java, JSON, Markdown, and more.
- **Streaming responses** — text and tool calls stream in as the model produces them. No spinner-of-doom.

## How it works

```
browser (Monaco + React)
    │   ⇅ HTTP
Next.js API routes
    ├── /api/files    GET tree | GET file | PUT file
    └── /api/chat     POST messages -> NDJSON stream of events
                      ↓
                  agent loop (lib/llm.ts)
                  ├── list_files()        -> workspace tree as JSON
                  ├── read_file(path)     -> file content
                  └── write_file(path, c) -> overwrites file
```

Every tool call is sandboxed by `lib/workspace.ts::safe(path)`, which resolves the input against `WORKSPACE_DIR` and rejects anything that escapes. Tool iterations are capped at 8 per turn to prevent loops.

## What this is NOT

I want to be specific about scope, because "open-source Cursor" sets expectations openforge does not meet:

- **No inline ghost-text completion** (the Tab-to-accept thing). The chat panel proposes edits; you don't get autocomplete while typing.
- **No semantic codebase indexing.** The AI sees only what it explicitly reads via `read_file`. It does not embed your repo.
- **No multi-cursor / extensions / debugger.** This is Monaco with a chat sidebar, not VS Code.
- **One project at a time.** `WORKSPACE_DIR` is global, set at startup.

If you want autocomplete-grade integration today, look at **Continue.dev** (VS Code/JetBrains extension) or **Aider** (terminal). openforge is for people who want a browser-based editor they can self-host on a server and reach from any device.

## Configuration

| Env var | Default | Notes |
|---|---|---|
| `WORKSPACE_DIR` | `./workspace` | The folder the editor and AI can touch. Use an absolute path on a server. |
| `OPENAI_API_KEY` | required | Until I add Anthropic support to the chat route, OpenAI is mandatory. |
| `MODEL` | `gpt-4o-mini` | Any chat-completions model that supports tools. |

## Security notes

- The path sandbox is the only thing standing between an LLM hallucination and your filesystem. **Read [`lib/workspace.ts`](lib/workspace.ts) before pointing this at anything important.**
- There is no authentication. Run on `localhost`, behind a VPN, or behind HTTP basic auth at the proxy.
- The `/api/chat` route accepts arbitrary message history. Don't expose this publicly without rate-limiting.

## Tests

```bash
npm test
```

Tests cover the path sandbox, tree listing, and file read/write. They run without an API key.

## License

MIT — see [LICENSE](LICENSE).
