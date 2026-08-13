import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { watch } from "node:fs";
import { readFile, readdir, stat, writeFile, appendFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const PUBLIC_DIR = fileURLToPath(new URL("./app/dist", import.meta.url));
const PORT = Number(process.env.PORT || 3456);
const OPENCODE_PORT = Number(process.env.OPENCODE_PORT || 4200);
const AUTO_APPROVE = process.env.AUTO_APPROVE !== "0";
// Demo answer quality is the pitch. Set DEFAULT_MODEL in .env (see .env.example)
// once an Anthropic credential is configured; the free fallback keeps the demo
// running rather than failing closed when none is present.
const FALLBACK_MODEL = "opencode/deepseek-v4-flash-free";
const DEFAULT_MODEL = process.env.DEFAULT_MODEL || FALLBACK_MODEL;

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

// ── Connectors ────────────────────────────────────────────────────────────
// Connectors are workspace-scoped only: every write here lands in that
// workspace's own opencode.json, never the product-tier root. Mirrors the
// chat-driven Capability Provisioning flow in AGENTS.md (non-secret values as
// literals, secrets always ${VAR} -> .env, never written to disk).

const CONNECTOR_CATALOG = [
  { type: "drive", name: "google-drive", label: "Google Drive", description: "Pull files from Drive into raw/ sources.", authKind: "oauth-file" },
  { type: "gmail", name: "gmail", label: "Gmail", description: "Read and search email as a source.", authKind: "oauth-cli" },
  { type: "database", name: "database", label: "Database", description: "Connect a Postgres database for profiling and analytics.", authKind: "form" },
  { type: "openapi", name: null, label: "Custom API", description: "Connect any OpenAPI-described service.", authKind: "wizard" },
];

function workspaceDir(name) {
  return join(ROOT, "workspaces", name);
}

function workspaceOpencodePath(name) {
  return join(workspaceDir(name), "opencode.json");
}

function isConnectedStatus(v) {
  if (typeof v === "string") return v === "connected";
  return v?.status === "connected";
}

async function readMcpConfig(path) {
  try {
    const raw = await readFile(path, "utf8");
    const json = JSON.parse(raw);
    if (!json.$schema) json.$schema = "https://opencode.ai/config.json";
    if (!json.mcp || typeof json.mcp !== "object") json.mcp = {};
    return json;
  } catch {
    return { $schema: "https://opencode.ai/config.json", mcp: {} };
  }
}

async function writeMcpConfig(path, config) {
  await writeFile(path, `${JSON.stringify(config, null, 2)}\n`, "utf8");
}

async function upsertConnector(workspaceName, serverName, serverConfig) {
  const path = workspaceOpencodePath(workspaceName);
  const config = await readMcpConfig(path);
  config.mcp[serverName] = serverConfig;
  await writeMcpConfig(path, config);
}

async function removeConnectorConfig(workspaceName, serverName) {
  const path = workspaceOpencodePath(workspaceName);
  const config = await readMcpConfig(path);
  delete config.mcp[serverName];
  await writeMcpConfig(path, config);
}

// Never reads or reports values, only which var NAMES already exist in .env —
// secrets stay off the wire entirely.
async function envKeyStatus(names) {
  let text = "";
  try {
    text = await readFile(join(ROOT, ".env"), "utf8");
  } catch {}
  const present = new Set();
  for (const line of text.split(/\r?\n/)) {
    const m = line.match(/^([A-Za-z_][A-Za-z0-9_]*)=/);
    if (m) present.add(m[1]);
  }
  return { envVarsNeeded: names, envVarsSet: names.filter((n) => present.has(n)) };
}

async function appendWorkspaceLog(workspaceName, line) {
  const path = join(workspaceDir(workspaceName), "_log.md");
  try {
    await stat(path);
    const today = new Date().toISOString().slice(0, 10);
    await appendFile(path, `\n- ${today} — ${line}\n`, "utf8");
  } catch {}
}

async function detectPythonInterpreter(workspaceName) {
  const candidates = [
    join(workspaceDir(workspaceName), ".venv", "bin", "python"),
    join(ROOT, ".venv", "bin", "python"),
  ];
  for (const c of candidates) {
    try {
      await stat(c);
      return c;
    } catch {}
  }
  return "python3";
}

// Embeds an arbitrary string as a safe, quote-escaped Python string literal —
// JSON string escaping is a valid subset of Python's, so this can't break out
// of the surrounding quotes no matter what a user types in a connector form.
function pyStr(value) {
  return JSON.stringify(String(value ?? ""));
}

function slugify(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-+|-+$)/g, "");
}

// Workspace isolation. opencode groups sessions by *project* (the git root), so
// every workspace under this repo — and any other directory sharing that root —
// resolves to one project and its session APIs return them all. A session
// belongs to the active tier only if it lives in that tier's directory: the
// product tier owns the repo root exactly, a workspace owns its own subtree.
function sessionInScope(directory) {
  const dir = scopeDir().replace(/\/$/, "");
  const d = (directory || "").replace(/\/$/, "");
  if (!d) return false;
  if (activeWorkspace === PRODUCT_SCOPE) return d === dir;
  return d === dir || d.startsWith(`${dir}/`);
}

function requireWorkspaceScope(res) {
  if (activeWorkspace === PRODUCT_SCOPE) {
    res.writeHead(400, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ error: "switch to a workspace to add connectors" }));
    return false;
  }
  return true;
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
const WORKSPACE_RE = /^workspaces[/\\]/;
let reloadTimer = null;
let workspacesTimer = null;

// Open SSE connections, so server-side changes can be pushed to the UI instead
// of the UI polling for them.
const sseClients = new Set();

function broadcast(evt) {
  for (const res of sseClients) {
    try { writeSse(res, evt); } catch { /* client went away; its own close handler cleans up */ }
  }
}

function watchConfigs() {
  try {
    const w = watch(ROOT, { recursive: true }, (_event, filename) => {
      const name = String(filename || "");
      if (!name) return;

      // A workspace is created by the agent writing files, not through this
      // server, so the UI has no other way to learn about it. Debounced because
      // scaffolding writes many files in a burst.
      if (WORKSPACE_RE.test(name)) {
        if (workspacesTimer) clearTimeout(workspacesTimer);
        workspacesTimer = setTimeout(() => broadcast({ type: "workspaces.changed" }), 400);
      }

      if (!CONFIG_RE.test(name)) return;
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
  sseClients.add(res);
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
              // Isolation applies to the live stream too: without this, a
              // session created in another scope arrives as session.created
              // and lands in the sidebar, undoing the filter on /api/sessions.
              if (evt.type === "session.created" || evt.type === "session.updated") {
                if (!sessionInScope(evt.properties?.info?.directory)) continue;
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
    sseClients.delete(res);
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
      return res.end(JSON.stringify({ ok, engine: "trinetra-brain", workspace: activeWorkspace }));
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

    if (path === "/api/connectors" && req.method === "GET") {
      if (!requireWorkspaceScope(res)) return;
      const config = await readMcpConfig(workspaceOpencodePath(activeWorkspace));
      let liveMcp = {};
      try {
        const r = await ocJson("/mcp");
        liveMcp = r.body || {};
      } catch {}
      const connectors = Object.entries(config.mcp || {}).map(([name, cfg]) => ({
        name,
        command: cfg.command,
        status: liveMcp[name] ? (isConnectedStatus(liveMcp[name]) ? "connected" : "error") : "configured",
      }));
      res.writeHead(200, { "Content-Type": "application/json" });
      return res.end(JSON.stringify({ workspace: activeWorkspace, connectors, catalog: CONNECTOR_CATALOG }));
    }

    if (path === "/api/connectors/drive" && req.method === "POST") {
      if (!requireWorkspaceScope(res)) return;
      await upsertConnector(activeWorkspace, "google-drive", {
        type: "local",
        command: ["npx", "-y", "@piotr-agier/google-drive-mcp"],
        env: { GOOGLE_DRIVE_OAUTH_CREDENTIALS: "${GOOGLE_DRIVE_OAUTH_CREDENTIALS}" },
      });
      await appendWorkspaceLog(activeWorkspace, "**Connector added (Connectors panel):** Google Drive (`google-drive`).");
      const envStatus = await envKeyStatus(["GOOGLE_DRIVE_OAUTH_CREDENTIALS"]);
      res.writeHead(200, { "Content-Type": "application/json" });
      return res.end(JSON.stringify({ ok: true, name: "google-drive", ...envStatus }));
    }

    if (path === "/api/connectors/gmail" && req.method === "POST") {
      if (!requireWorkspaceScope(res)) return;
      await upsertConnector(activeWorkspace, "gmail", {
        type: "local",
        command: ["npx", "-y", "@gongrzhe/server-gmail-autoauth-mcp"],
        env: { GMAIL_OAUTH_PATH: "${GMAIL_OAUTH_PATH}" },
      });
      await appendWorkspaceLog(activeWorkspace, "**Connector added (Connectors panel):** Gmail (`gmail`).");
      const envStatus = await envKeyStatus(["GMAIL_OAUTH_PATH"]);
      res.writeHead(200, { "Content-Type": "application/json" });
      return res.end(JSON.stringify({
        ok: true,
        name: "gmail",
        ...envStatus,
        setupCommand: "npx @gongrzhe/server-gmail-autoauth-mcp auth",
      }));
    }

    if (path === "/api/connectors/database" && req.method === "POST") {
      if (!requireWorkspaceScope(res)) return;
      const chunks = [];
      for await (const c of req) chunks.push(c);
      const body = JSON.parse(Buffer.concat(chunks).toString() || "{}");
      const database = String(body.database || "").trim();
      if (!database) {
        res.writeHead(400, { "Content-Type": "application/json" });
        return res.end(JSON.stringify({ error: "database name is required" }));
      }
      const host = String(body.host || "").trim();
      const port = String(body.port || "").trim();
      const username = String(body.username || "").trim();
      await upsertConnector(activeWorkspace, "database", {
        type: "local",
        command: ["npx", "-y", "mcp-postgres-server"],
        env: {
          PG_HOST: host || "${PG_HOST}",
          PG_PORT: port || "${PG_PORT}",
          PG_USER: username || "${PG_USER}",
          PG_PASSWORD: "${PG_PASSWORD}",
          PG_DATABASE: database,
        },
      });
      await appendWorkspaceLog(activeWorkspace, `**Connector added (Connectors panel):** Database \`${database}\`.`);
      const envStatus = await envKeyStatus(["PG_HOST", "PG_PORT", "PG_USER", "PG_PASSWORD"]);
      res.writeHead(200, { "Content-Type": "application/json" });
      return res.end(JSON.stringify({ ok: true, name: "database", ...envStatus }));
    }

    if (path === "/api/connectors/openapi/inspect" && req.method === "POST") {
      if (!requireWorkspaceScope(res)) return;
      const chunks = [];
      for await (const c of req) chunks.push(c);
      const body = JSON.parse(Buffer.concat(chunks).toString() || "{}");
      const specUrl = String(body.url || "").trim();
      if (!specUrl) {
        res.writeHead(400, { "Content-Type": "application/json" });
        return res.end(JSON.stringify({ error: "missing spec url" }));
      }
      try {
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), 15000);
        const specRes = await fetch(specUrl, { signal: ctrl.signal });
        clearTimeout(timer);
        const spec = await specRes.json();
        const groups = new Map();
        for (const [p, methods] of Object.entries(spec.paths || {})) {
          for (const [method, def] of Object.entries(methods || {})) {
            if (!["get", "post", "put", "patch", "delete"].includes(method.toLowerCase())) continue;
            const tag = (def.tags && def.tags[0]) || "default";
            if (!groups.has(tag)) groups.set(tag, []);
            groups.get(tag).push({
              key: `${method.toUpperCase()} ${p}`,
              method: method.toUpperCase(),
              path: p,
              summary: def.summary || def.operationId || `${method.toUpperCase()} ${p}`,
            });
          }
        }
        let baseUrl = (spec.servers && spec.servers[0] && spec.servers[0].url) || "";
        // OpenAPI specs commonly declare a server URL relative to the spec's
        // own host (e.g. "/api/v3") — resolve it to an absolute URL against
        // the spec URL's origin so the generated client actually has
        // somewhere to send requests.
        if (baseUrl && !/^https?:\/\//i.test(baseUrl)) {
          try {
            baseUrl = new URL(baseUrl, specUrl).toString().replace(/\/$/, "");
          } catch {}
        }
        res.writeHead(200, { "Content-Type": "application/json" });
        return res.end(JSON.stringify({
          title: spec.info?.title || "API",
          specUrl,
          baseUrl,
          groups: Array.from(groups.entries()).map(([tag, endpoints]) => ({ tag, endpoints })),
        }));
      } catch (err) {
        res.writeHead(502, { "Content-Type": "application/json" });
        return res.end(JSON.stringify({ error: `couldn't fetch or parse that spec: ${err.message}` }));
      }
    }

    if (path === "/api/connectors/openapi/create" && req.method === "POST") {
      if (!requireWorkspaceScope(res)) return;
      const chunks = [];
      for await (const c of req) chunks.push(c);
      const body = JSON.parse(Buffer.concat(chunks).toString() || "{}");
      const { name, baseUrl, specUrl, selected } = body;
      const slug = slugify(name);
      if (!slug || !specUrl || !Array.isArray(selected) || selected.length === 0) {
        res.writeHead(400, { "Content-Type": "application/json" });
        return res.end(JSON.stringify({ error: "a name, spec url, and at least one endpoint are required" }));
      }
      const apiKeyVar = body.apiKeyVar && /^[A-Za-z_][A-Za-z0-9_]*$/.test(body.apiKeyVar) ? body.apiKeyVar : null;
      const pythonPath = await detectPythonInterpreter(activeWorkspace);
      const scriptRelPath = `${slug}-mcp-server.py`;
      const scriptPath = join(workspaceDir(activeWorkspace), scriptRelPath);
      const includedLines = selected.map((s) => `    ${pyStr(s)},`).join("\n");
      const clientArgs = apiKeyVar
        ? `base_url=BASE_URL, timeout=30, headers={"Authorization": f"Bearer {os.environ.get('${apiKeyVar}', '')}"}`
        : `base_url=BASE_URL, timeout=30`;
      const script = `import os
import httpx
from fastmcp import FastMCP
from fastmcp.server.providers.openapi import MCPType

SPEC_URL = ${pyStr(specUrl)}
BASE_URL = os.environ.get("${slug.toUpperCase().replace(/-/g, "_")}_API_URL", ${pyStr(baseUrl || "http://127.0.0.1:8000")})
INCLUDED = {
${includedLines}
}

spec = httpx.get(SPEC_URL).json()
client = httpx.AsyncClient(${clientArgs})

def route_filter(route, mcp_type):
    key = f"{route.method.upper()} {route.path}"
    return None if key in INCLUDED else MCPType.EXCLUDE

mcp = FastMCP.from_openapi(
    openapi_spec=spec,
    client=client,
    name=${pyStr(`${name} MCP`)},
    route_map_fn=route_filter,
)

if __name__ == "__main__":
    mcp.run(transport="stdio")
`;
      await writeFile(scriptPath, script, "utf8");
      const mcpEnv = apiKeyVar ? { [apiKeyVar]: `\${${apiKeyVar}}` } : undefined;
      await upsertConnector(activeWorkspace, slug, {
        type: "local",
        command: [pythonPath, scriptRelPath],
        ...(mcpEnv ? { env: mcpEnv } : {}),
      });
      await appendWorkspaceLog(
        activeWorkspace,
        `**Connector added (Connectors panel):** Custom API "${name}" (\`${slug}\`), ${selected.length} endpoint(s).`,
      );
      res.writeHead(200, { "Content-Type": "application/json" });
      return res.end(JSON.stringify({ ok: true, name: slug, envVarsNeeded: apiKeyVar ? [apiKeyVar] : [] }));
    }

    const connDelMatch = path.match(/^\/api\/connectors\/([^/]+)$/);
    if (connDelMatch && req.method === "DELETE") {
      if (!requireWorkspaceScope(res)) return;
      const name = decodeURIComponent(connDelMatch[1]);
      await removeConnectorConfig(activeWorkspace, name);
      await appendWorkspaceLog(activeWorkspace, `**Connector removed (Connectors panel):** \`${name}\`.`);
      res.writeHead(200, { "Content-Type": "application/json" });
      return res.end(JSON.stringify({ ok: true }));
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
      // See sessionInScope() — the same rule guards the live event stream.
      const scoped = Array.isArray(body) ? body.filter((s) => sessionInScope(s?.directory)) : body;
      res.writeHead(status, { "Content-Type": "application/json" });
      return res.end(JSON.stringify(scoped));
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
      console.log(`\n  Trinetra demo running at http://localhost:${PORT}`);
      console.log(`  Model: ${DEFAULT_MODEL}`);
      if (DEFAULT_MODEL === FALLBACK_MODEL) {
        console.log("  ⚠ Running on the free fallback model — answer quality will not");
        console.log("    reflect the product. Before a client demo, set DEFAULT_MODEL");
        console.log("    in .env (see .env.example).");
      }
      console.log("");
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
