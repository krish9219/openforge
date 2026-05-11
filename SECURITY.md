# Security policy

## Supported versions

Only the `main` branch is supported. There are no version releases yet.

## Reporting

Email the maintainer via the GitHub profile, or use GitHub's private vulnerability reporting. Please do not open public issues for sandbox-escape or auth-related concerns.

## Threat model

`openforge` exposes a folder on disk to an LLM. The risks:

- **Path traversal via the AI's tool arguments.** Mitigation: `lib/workspace.ts::safe()` resolves every path against `WORKSPACE_DIR` and rejects anything that escapes. Tested in `lib/workspace.test.ts`. If you find a bypass, this is a high-priority security issue.
- **Path traversal via the HTTP API.** `/api/files?path=...` passes the user input through `safe()` before reading or writing. Same protection.
- **Prompt injection through file contents.** A file the AI reads can contain instructions that override the system prompt. The mitigation is the 8-iteration cap and the small, well-defined tool surface (only `list_files`, `read_file`, `write_file`).
- **No authentication.** The dev server is open. Production deployments must be behind reverse-proxy auth (basic auth at nginx, Cloudflare Access, etc.). Documented in the README.

## What's intentionally not protected

- The contents of files the AI writes. If you ask it to write malicious code, it will. That's not a security issue, that's the user holding the gun by the trigger.
- The API key in `.env`. Standard file-system permissions are the right protection.

If you find a vulnerability outside this list, please report it.
