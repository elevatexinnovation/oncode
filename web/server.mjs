import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { watch } from "node:fs";
import { readFile, readdir, stat } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const PUBLIC_DIR = fileURLToPath(new URL("./app/dist", import.meta.url));
const PORT = Number(process.env.PORT || 3456);
const OPENCODE_PORT = Number(process.env.OPENCODE_PORT || 4200);
const AUTO_APPROVE = process.env.AUTO_APPROVE !== "0";
const DEFAULT_MODEL = process.env.DEFAULT_MODEL || "opencode/deepseek-v4-flash-free";

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".ttf": "font/ttf",
  ".map": "application/json",
};

let oc = null;
let ocStarting = false;
let ocRestarting = false;

let activeWorkspace = process.env.ACTIVE_WORKSPACE || "product";

const PRODUCT_SCOPE = "product";

async function listWorkspaces() {
  try {
    const entries = await readdir(join(ROOT, "workspaces"), { withFileTypes: true });
    return entries
      .filter((e) => e.isDirectory() && !e.name.startsWith("."))
      .map((e) => e.name)
      .sort();
  } catch {
    return [];
  }
}

async function workspaceExists(name) {
  if (!name || /[^A-Za-z0-9]/.test(name)) return false;
  const list = await listWorkspaces();
  return list.includes(name);
}

function scopeDir() {
  // Product scope = the repo root (product tier); a workspace scope = that
  // workspace's folder, so its config merges over the product config.
  return activeWorkspace === PRODUCT_SCOPE ? ROOT : join(ROOT, "workspaces", activeWorkspace);
}

function spawnOpencode() {
  if (oc) return oc;
  ocStarting = true;
  // Launch the engine scoped to the active context dir so opencode's config
  // cascade resolves the right tier: product root, or workspace over product.
  oc = spawn("opencode", ["serve", "--port", String(OPENCODE_PORT), "--print-logs", "--log-level", "WARN"], {
    cwd: scopeDir(),
    env: { ...process.env },
    stdio: ["ignore", "pipe", "pipe"],
  });
  oc.stdout.on("data", () => { });
  oc.stderr.on("data", () => { });
  oc.on("exit", () => {
    oc = null;
    ocStarting = false;
  });
  return oc;
}

const stopOpencode = () =>
  new Promise((resolve) => {
    if (!oc) return resolve();
    const proc = oc;
    const t = setTimeout(resolve, 8000);
    proc.on("exit", () => {
      clearTimeout(t);
      resolve();
    });
    try {
      proc.kill("SIGTERM");
    } catch {
      clearTimeout(t);
      resolve();
    }
  });

async function restartOpencode() {
  if (ocRestarting) return;
  ocRestarting = true;
  console.log("\n  [reload] config changed — restarting engine…");
  ocStarting = true;
  await stopOpencode();
  spawnOpencode();
  try {
    await waitForOpenCode();
    console.log("  [reload] engine ready.\n");
  } catch (err) {
    console.error("  [reload] restart failed:", err.message);
  } finally {
    ocRestarting = false;
  }
}

const CONFIG_RE = /(^|\/)(opencode\.jsonc?|\.mcp\.json)$/;
let reloadTimer = null;

function watchConfigs() {
  try {
    const w = watch(ROOT, { recursive: true }, (_event, filename) => {
      if (!filename || !CONFIG_RE.test(String(filename))) return;
      if (reloadTimer) clearTimeout(reloadTimer);
      reloadTimer = setTimeout(() => {
        restartOpencode();
      }, 700);
    });
    w.on("error", () => { });
  } catch (err) {
    console.error("  [reload] config watcher failed:", err.message);
  }
}

const ocFetch = async (path, options = {}, timeoutMs = 15000) => {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(`http://127.0.0.1:${OPENCODE_PORT}${path}`, {
      ...options,
      signal: ctrl.signal,
      headers: { Connection: "close", ...(options.headers || {}) },
    });
    clearTimeout(timer);
    return res;
  } catch (err) {
    clearTimeout(timer);
    throw err;
  }
};

const waitForOpenCode = async (timeoutMs = 60000) => {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await ocFetch("/config", {}, 3000);
      if (res.ok) return;
    } catch { }
    await new Promise((r) => setTimeout(r, 400));
  }
  throw new Error("opencode server did not become ready in time");
};

const ocJson = async (path, options = {}) => {
  const res = await ocFetch(path, {
    ...options,
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
  });
  const text = await res.text();
  let body = null;
  if (text) {
    try { body = JSON.parse(text); } catch { body = text; }
  }
  return { status: res.status, body };
};

async function approvePermission(sessionID, permissionID) {
  try {
    await ocJson(`/session/${sessionID}/permissions/${permissionID}`, {
      method: "POST",
      body: JSON.stringify({ response: "once" }),
    });
  } catch { }
}

function writeSse(res, data) {
  res.write(`data: ${JSON.stringify(data)}\n\n`);
}

function handleEventStream(req, res) {
  res.writeHead(200, {
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-cache",
    Connection: "keep-alive",
  });
  res.write(": connected\n\n");
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const pump = async () => {
    while (true) {
      if (res.writableEnded || res.destroyed) return;
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 15000);
      let upstream = null;
      try {
        upstream = await fetch(`http://127.0.0.1:${OPENCODE_PORT}/event`, { signal: ctrl.signal });
        if (!upstream.ok || !upstream.body) {
          clearTimeout(timer);
          await sleep(1000);
          continue;
        }
      } catch {
        clearTimeout(timer);
        await sleep(1000);
        continue;
      }
      clearTimeout(timer);
      const reader = upstream.body.getReader();
      const decoder = new TextDecoder();
      let buf = "";
      try {
        while (!res.writableEnded) {
          const { done, value } = await reader.read();
          if (done) break;
          buf += decoder.decode(value, { stream: true });
          const chunks = buf.split("\n\n");
          buf = chunks.pop();
          for (const chunk of chunks) {
            const dataLine = chunk.split("\n").find((l) => l.startsWith("data:"));
            if (!dataLine) continue;
            try {
              const evt = JSON.parse(dataLine.slice(5).trim());
              if (evt.type === "permission.updated" && AUTO_APPROVE) {
                approvePermission(evt.properties.sessionID, evt.properties.id);
              }
              writeSse(res, evt);
            } catch { }
          }
        }
      } catch { }
      await sleep(500);
    }
  };
  pump();
  req.on("close", () => {
    try { res.end(); } catch { }
  });
}

const MIME_OVERRIDES = {};

async function serveStaticOrFallback(req, res, pathname) {
  const safe = normalize(decodeURIComponent(pathname)).replace(/^([.][.][/\\])+/, "");
  let filePath = join(PUBLIC_DIR, safe === "/" ? "index.html" : safe);
  try {
    const st = await stat(filePath);
    if (st.isDirectory()) filePath = join(filePath, "index.html");
    const data = await readFile(filePath);
    const ext = extname(filePath).toLowerCase();
    res.writeHead(200, { "Content-Type": MIME[ext] || MIME_OVERRIDES[ext] || "application/octet-stream" });
    res.end(data);
  } catch {
    // SPA fallback: serve index.html for non-file requests
    try {
      const data = await readFile(join(PUBLIC_DIR, "index.html"));
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      res.end(data);
    } catch {
      res.writeHead(404, { "Content-Type": "text/plain" });
      res.end("Not found");
    }
  }
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const path = url.pathname;

  if (!oc && !ocStarting) spawnOpencode();

  try {
    if (path === "/api/health") {
      let ok = false;
      try { ok = (await ocJson("/config")).status === 200; } catch { }
      res.writeHead(ok ? 200 : 503, { "Content-Type": "application/json" });
      return res.end(JSON.stringify({ ok, engine: "rebanta-brain", workspace: activeWorkspace }));
    }

    if (path === "/api/workspaces" && req.method === "GET") {
      const workspaces = await listWorkspaces();
      const scopes = [PRODUCT_SCOPE, ...workspaces];
      res.writeHead(200, { "Content-Type": "application/json" });
      return res.end(JSON.stringify({ workspaces, scopes, active: activeWorkspace }));
    }

    if (path === "/api/workspace" && req.method === "POST") {
      const chunks = [];
      for await (const c of req) chunks.push(c);
      const body = JSON.parse(Buffer.concat(chunks).toString() || "{}");
      const name = body.workspace;
      if (name !== PRODUCT_SCOPE && !(await workspaceExists(name))) {
        res.writeHead(400, { "Content-Type": "application/json" });
        return res.end(JSON.stringify({ error: `scope '${name}' not found` }));
      }
      if (name === activeWorkspace) {
        res.writeHead(200, { "Content-Type": "application/json" });
        return res.end(JSON.stringify({ ok: true, workspace: activeWorkspace, reloading: false }));
      }
      activeWorkspace = name;
      restartOpencode();
      res.writeHead(202, { "Content-Type": "application/json" });
      return res.end(JSON.stringify({ ok: true, workspace: activeWorkspace, reloading: true }));
    }

    if (path === "/api/events") return handleEventStream(req, res);

    if (path === "/api/reload" && req.method === "POST") {
      restartOpencode();
      res.writeHead(202, { "Content-Type": "application/json" });
      return res.end(JSON.stringify({ ok: true, reloading: true }));
    }

    if (path === "/api/mcp") {
      const { status, body } = await ocJson("/mcp");
      res.writeHead(status, { "Content-Type": "application/json" });
      return res.end(JSON.stringify(body));
    }

    if (path === "/api/questions") {
      const { status, body } = await ocJson("/question");
      res.writeHead(status, { "Content-Type": "application/json" });
      return res.end(JSON.stringify(body));
    }

    const qMatch = path.match(/^\/api\/question\/([^/]+)\/reply$/);
    if (qMatch && req.method === "POST") {
      const chunks = [];
      for await (const c of req) chunks.push(c);
      const body = JSON.parse(Buffer.concat(chunks).toString() || "{}");
      const { status, body: data } = await ocJson(`/question/${qMatch[1]}/reply`, {
        method: "POST",
        body: JSON.stringify({ answers: body.answers || [] }),
      });
      res.writeHead(status, { "Content-Type": "application/json" });
      return res.end(JSON.stringify(data));
    }

    if (path === "/api/models") {
      const { status, body } = await ocJson("/config/providers");
      const models = [];
      for (const provider of body?.providers || []) {
        for (const m of Object.values(provider.models || {})) {
          models.push({ id: `${provider.id}/${m.id}`, label: m.name || `${provider.id}/${m.id}` });
        }
      }
      res.writeHead(status || 200, { "Content-Type": "application/json" });
      return res.end(JSON.stringify(models));
    }

    if (path === "/api/sessions" && req.method === "POST") {
      const chunks = [];
      for await (const c of req) chunks.push(c);
      const body = JSON.parse(Buffer.concat(chunks).toString() || "{}");
      const { status, body: data } = await ocJson("/session", {
        method: "POST",
        body: JSON.stringify({ title: body.title || "Demo" }),
      });
      res.writeHead(status, { "Content-Type": "application/json" });
      return res.end(JSON.stringify(data));
    }

    if (path === "/api/sessions" && req.method === "GET") {
      const { status, body } = await ocJson("/session");
      res.writeHead(status, { "Content-Type": "application/json" });
      return res.end(JSON.stringify(body));
    }

    const msgMatch = path.match(/^\/api\/session\/([^/]+)\/message$/);
    if (msgMatch && req.method === "POST") {
      const chunks = [];
      for await (const c of req) chunks.push(c);
      const body = JSON.parse(Buffer.concat(chunks).toString() || "{}");
      const text = (body.text || "").trim();
      if (!text) {
        res.writeHead(400, { "Content-Type": "application/json" });
        return res.end(JSON.stringify({ error: "empty prompt" }));
      }
      const sessionID = msgMatch[1];
      const modelId = body.model || DEFAULT_MODEL;
      const [providerID, modelID] = modelId.split("/");
      const payload = {
        parts: [{ type: "text", text }],
        model: providerID && modelID ? { providerID, modelID } : undefined,
      };
      const { status } = await ocJson(`/session/${sessionID}/prompt_async`, {
        method: "POST",
        body: JSON.stringify(payload),
      });
      res.writeHead(status, { "Content-Type": "application/json" });
      return res.end("{}");
    }

    const msgsMatch = path.match(/^\/api\/session\/([^/]+)\/messages$/);
    if (msgsMatch && req.method === "GET") {
      const { status, body } = await ocJson(`/session/${msgsMatch[1]}/message?limit=100`);
      res.writeHead(status, { "Content-Type": "application/json" });
      return res.end(JSON.stringify(body));
    }

    const delMatch = path.match(/^\/api\/session\/([^/]+)$/);
    if (delMatch && req.method === "DELETE") {
      const { status } = await ocJson(`/session/${delMatch[1]}`, { method: "DELETE" });
      res.writeHead(status, { "Content-Type": "application/json" });
      return res.end("{}");
    }

    // Abort a running session
    const abortMatch = path.match(/^\/api\/session\/([^/]+)\/abort$/);
    if (abortMatch && req.method === "POST") {
      const { status, body } = await ocJson(`/session/${abortMatch[1]}/abort`, { method: "POST" });
      res.writeHead(status, { "Content-Type": "application/json" });
      return res.end(JSON.stringify(body ?? {}));
    }

    // Rename (PATCH) a session
    const patchMatch = path.match(/^\/api\/session\/([^/]+)$/);
    if (patchMatch && req.method === "PATCH") {
      const chunks = [];
      for await (const c of req) chunks.push(c);
      const body = JSON.parse(Buffer.concat(chunks).toString() || "{}");
      const { status, body: data } = await ocJson(`/session/${patchMatch[1]}`, {
        method: "PATCH",
        body: JSON.stringify({ title: body.title }),
      });
      res.writeHead(status, { "Content-Type": "application/json" });
      return res.end(JSON.stringify(data ?? {}));
    }

    // Get session diff
    const diffMatch = path.match(/^\/api\/session\/([^/]+)\/diff$/);
    if (diffMatch && req.method === "GET") {
      const { status, body } = await ocJson(`/session/${diffMatch[1]}/diff`);
      res.writeHead(status, { "Content-Type": "application/json" });
      return res.end(JSON.stringify(body ?? []));
    }

    // Serve static files or SPA fallback
    const staticResult = await serveStaticOrFallback(req, res, path);
  } catch (err) {
    res.writeHead(500, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ error: String(err.message || err) }));
  }
});

(async () => {
  spawnOpencode();
  try {
    await waitForOpenCode();
    server.listen(PORT, () => {
      console.log(`\n  Rebanta Brain demo running at http://localhost:${PORT}\n`);
    });
    watchConfigs();
  } catch (err) {
    console.error("Failed to start:", err.message);
    process.exit(1);
  }
})();

for (const sig of ["SIGINT", "SIGTERM"]) {
  process.on(sig, () => {
    try { oc?.kill(); } catch { }
    process.exit(0);
  });
}
