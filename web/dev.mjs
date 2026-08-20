import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL(".", import.meta.url));
const APP = fileURLToPath(new URL("./app", import.meta.url));
const PORT = Number(process.env.PORT || 3456);

const server = spawn("node", ["server.mjs"], { cwd: ROOT, stdio: "inherit" });

async function waitForBackend(timeoutMs = 120_000) {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    try {
      const res = await fetch(`http://127.0.0.1:${PORT}/api/health`);
      if (res.ok) return;
    } catch { /* backend not up yet */ }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`Backend did not become healthy within ${timeoutMs / 1000}s`);
}

let vite = null;
waitForBackend()
  .then(() => {
    vite = spawn("node", ["node_modules/vite/bin/vite.js"], { cwd: APP, stdio: "inherit" });
    vite.on("exit", close);
  })
  .catch((err) => {
    console.error(`\n  ${err.message}`);
    close();
  });

let closing = false;
const close = () => {
  if (closing) return;
  closing = true;
  const procs = [server, vite].filter(Boolean);
  for (const c of procs) {
    try { c.kill("SIGTERM"); } catch { }
  }
  setTimeout(() => process.exit(0), 800);
};

for (const sig of ["SIGINT", "SIGTERM"]) process.on(sig, close);
server.on("exit", close);