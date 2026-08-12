# Rebanta Brain — Live Demo UI

A client-facing chat interface that talks to the real engine live. Clients see the copilot
experience: they ask, the brain streams its answer in real time — answering from the workspace's
own compiled knowledge.

## Run it

```bash
cd web
node server.mjs
```

Then open **http://localhost:3456**

That's it. The server starts the engine headless on startup and bridges the chat UI to it.

## How it works

- `server.mjs` — starts the engine (`opencode serve`) and proxies sessions, prompts, and the live
  event stream to the browser. One command, everything wired.
- `app/` — the chat UI: conversation sidebar, streaming replies, live status.

## Develop

Run the engine server and the Vite dev server (HMR) together:

```bash
npm run dev
```

The dev UI is served at **http://localhost:5173** (API proxied to `:3456`).

## Notes

- First reply on a fresh boot takes a few seconds (the engine warms up the model).
- Conversations persist; the sidebar lists prior sessions.
- Ports: UI on `3456`, engine on `4200`. Override with `PORT` and `OPENCODE_PORT` env vars.
