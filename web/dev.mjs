import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL(".", import.meta.url));
const APP = fileURLToPath(new URL("./app", import.meta.url));

const server = spawn("node", ["server.mjs"], { cwd: ROOT, stdio: "inherit" });
const vite = spawn("node", ["node_modules/vite/bin/vite.js"], { cwd: APP, stdio: "inherit" });

let closing = false;
const close = () => {
  if (closing) return;
  closing = true;
  for (const c of [server, vite]) {
    try { c.kill("SIGTERM"); } catch { }
  }
  setTimeout(() => process.exit(0), 800);
};

for (const sig of ["SIGINT", "SIGTERM"]) process.on(sig, close);
server.on("exit", close);
vite.on("exit", close);