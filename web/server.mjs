import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { watch, readFileSync } from "node:fs";
import { readFile, readdir, stat, writeFile, appendFile, mkdir, rm } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const PUBLIC_DIR = fileURLToPath(new URL("./app/dist", import.meta.url));
const PORT = Number(process.env.PORT || 3456);
const OPENCODE_PORT = Number(process.env.OPENCODE_PORT || 4200);
const AUTO_APPROVE = process.env.AUTO_APPROVE !== "0";
// Demo answer quality is the pitch. Set DEFAULT_MODEL in your shell (export
// DEFAULT_MODEL=...) once an Anthropic credential is configured; the free
// fallback keeps the demo running rather than failing closed when none is present.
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
  { type: "drive", name: "google-drive", label: "Google Drive", description: "Pull files from Drive into raw/ sources.", authKind: "oauth-cli" },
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

// ── Per-workspace secrets ─────────────────────────────────────────────────
// A secret typed into the Connectors panel is written here — one 0600 file per
// workspace, gitignored — and referenced from that workspace's opencode.json as
// ${VAR}. It is never inlined into a config file or a generated script, so no
// world-readable file ever holds a password or API key. The file is loaded into
// the engine's environment at spawn, which is what makes those ${VAR} refs
// resolve; switching workspace restarts the engine, so each workspace's engine
// sees only its own secrets.
function workspaceSecretsPath(name) {
  return join(workspaceDir(name), ".secrets.env");
}

function readWorkspaceSecretsSync(name) {
  if (!name || name === PRODUCT_SCOPE) return {};
  try {
    const out = {};
    for (const line of readFileSync(workspaceSecretsPath(name), "utf8").split(/\r?\n/)) {
      const m = line.match(/^([A-Za-z_][A-Za-z0-9_]*)=([\s\S]*)$/);
      if (m) out[m[1]] = m[2];
    }
    return out;
  } catch {
    return {};
  }
}

async function writeWorkspaceSecrets(workspaceName, entries) {
  const merged = { ...readWorkspaceSecretsSync(workspaceName), ...entries };
  const body = Object.entries(merged)
    .filter(([, v]) => v !== undefined && v !== null && String(v) !== "")
    // Newlines would corrupt the KEY=value format; no credential needs them.
    .map(([k, v]) => `${k}=${String(v).replace(/[\r\n]+/g, " ")}`)
    .join("\n");
  await writeFile(workspaceSecretsPath(workspaceName), body ? `${body}\n` : "", { mode: 0o600 });
}

// Drops connector-owned secrets from the workspace secrets file. Used on
// connector delete so no orphaned credential survives the connector that
// referenced it.
async function removeWorkspaceSecrets(workspaceName, keys) {
  const merged = { ...readWorkspaceSecretsSync(workspaceName) };
  for (const k of keys) delete merged[k];
  const body = Object.entries(merged)
    .filter(([, v]) => v !== undefined && v !== null && String(v) !== "")
    .map(([k, v]) => `${k}=${String(v).replace(/[\r\n]+/g, " ")}`)
    .join("\n");
  await writeFile(workspaceSecretsPath(workspaceName), body ? `${body}\n` : "", { mode: 0o600 });
}

async function appendWorkspaceLog(workspaceName, line) {
  const path = join(workspaceDir(workspaceName), "_log.md");
  try {
    await stat(path);
    const today = new Date().toISOString().slice(0, 10);
    await appendFile(path, `\n- ${today} — ${line}\n`, "utf8");
  } catch {}
}

// Adds a row to the workspace's raw/_index.md coverage ledger. The ledger
// follows the engine contract: every source gets a row, nothing is silently
// skipped. Uploaded files land as "uploaded" until the agent compiles them.
async function appendRawLedgerRow(workspaceName, row) {
  const path = join(workspaceDir(workspaceName), "raw", "_index.md");
  try {
    const existing = await readFile(path, "utf8");
    const today = new Date().toISOString().slice(0, 10);
    const newRow = `| \`${row.name}\` | ${row.type} | uploaded | — |\n`;
    if (existing.includes("| Source | Type | Status |")) {
      await writeFile(path, existing.replace(/(\n\| Source \| Type \| Status \|.*\n\|[-| ]+\|\n)/, `$1${newRow}`));
    } else {
      const ledger = `\n## Coverage Ledger\n\n| Source | Type | Status | Compiled into |\n|---|---|---|---|\n${newRow}`;
      await writeFile(path, existing.replace(/\n## Pages\n/, `\n${ledger}\n## Pages\n`));
    }
    const stamped = (await readFile(path, "utf8")).replace(/^updated:.*$/m, `updated: ${today}`);
    await writeFile(path, stamped);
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

// ── Provider credentials (engine auth.json) ──────────────────────────────────
// The engine reads its credential store once at startup (XDG_DATA_HOME takes
// precedence over ~/.local/share). The UI writes a new key here through the
// same path `opencode auth login` would use, then restarts the engine so the
// next /session/prompt_async call sees it. The file is mode 0600 — the engine
// itself sets that on first write, and we keep it.
function providerAuthPath() {
  const xdg = process.env.XDG_DATA_HOME;
  if (xdg) return join(xdg, "opencode", "auth.json");
  return join(process.env.HOME || "/tmp", ".local", "share", "opencode", "auth.json");
}

async function readProviderAuth() {
  try {
    return JSON.parse(await readFile(providerAuthPath(), "utf8"));
  } catch {
    return {};
  }
}

async function writeProviderAuth(json) {
  await writeFile(providerAuthPath(), `${JSON.stringify(json, null, 2)}\n`, { mode: 0o600 });
}

// Curated list of providers the UI exposes for credential management. The
// OpenCode Zen gateway is the recommended path: one key unlocks every
// opencode/* model (Claude, GPT, Gemini, Grok, etc.). The direct providers
// only matter if a user wants to bypass the gateway.
const KNOWN_PROVIDERS = [
  { id: "opencode", name: "OpenCode Zen", hint: "Covers Claude, GPT, Gemini, Grok, Kimi, and more through one key.", recommended: true },
  { id: "anthropic", name: "Anthropic", hint: "Direct access to Claude models." },
  { id: "openai", name: "OpenAI", hint: "Direct access to GPT models." },
  { id: "google", name: "Google AI", hint: "Direct access to Gemini models." },
  { id: "mistral", name: "Mistral", hint: "Direct access to Mistral models." },
  { id: "minimax", name: "MiniMax", hint: "Direct access to MiniMax models (e.g. MiniMax-M3)." },
  { id: "groq", name: "Groq", hint: "Fast inference for open models." },
];

function slugify(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-+|-+$)/g, "");
}

// Fetches and validates an OpenAPI document. The generated connector runs
// FastMCP.from_openapi(), which only accepts OpenAPI 3.x — a Swagger 2.0 spec
// or an unreachable URL would otherwise write a broken connector that the
// engine reports as a cryptic "Connection closed" at startup. Fail here with
// the actual reason so the user sees it in the UI before anything is written.
async function fetchOpenApiSpec(specUrl) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 15000);
  let specRes;
  try {
    specRes = await fetch(specUrl, { signal: ctrl.signal });
  } catch (err) {
    clearTimeout(timer);
    throw new Error(`couldn't fetch that spec: ${err.message}`);
  }
  clearTimeout(timer);
  if (!specRes.ok) {
    throw new Error(`couldn't fetch that spec: HTTP ${specRes.status} ${specRes.statusText}`);
  }
  const raw = await specRes.text();
  let spec;
  // OpenAPI documents are served as JSON *or* YAML. Try JSON first, then
  // fall back to YAML — rejecting a valid YAML spec because it isn't JSON
  // would block perfectly good connectors (many Django/DRF backends serve
  // their schema as YAML). Return the format so the generated client knows
  // how to parse the spec at run time too.
  try {
    spec = JSON.parse(raw);
    return { spec, format: "json" };
  } catch { /* not JSON — try YAML below */ }
  let YAML;
  try {
    YAML = await import("yaml");
  } catch {
    throw new Error("that spec isn't JSON and the YAML parser isn't available");
  }
  try {
    spec = YAML.parse(raw);
  } catch {
    throw new Error("that URL isn't valid JSON or YAML — OpenAPI specs must be served as JSON or YAML");
  }
  if (!spec || typeof spec !== "object") {
    throw new Error("that URL doesn't look like an OpenAPI spec (empty document)");
  }
  if (spec.swagger && String(spec.swagger).startsWith("2")) {
    throw new Error("that spec is Swagger 2.0 — only OpenAPI 3.x specs are supported");
  }
  if (!spec.openapi || !String(spec.openapi).startsWith("3")) {
    throw new Error("that URL doesn't look like an OpenAPI 3.x spec (missing the `openapi` field)");
  }
  return { spec, format: "yaml" };
}

// Tracks OAuth flows in flight so we can detect completion, kill orphans on
// restart, and prevent a second flow from clobbering a first. Keyed by
// `${workspaceName}:${pkg}`. A flow spawns the child, captures the consent URL,
// and watches for the token file to appear — at which point it kills the
// child, broadcasts the new state, and triggers an engine reload so the tools
// bind on the next session.
const activeOAuthFlows = new Map();
const OAUTH_HARD_TIMEOUT_MS = 10 * 60 * 1000;

function killOAuthFlow(key) {
  const flow = activeOAuthFlows.get(key);
  if (!flow) return;
  if (flow.watcher) clearInterval(flow.watcher);
  if (flow.child && !flow.child.killed) {
    try { flow.child.kill("SIGTERM"); } catch { /* already gone */ }
  }
  activeOAuthFlows.delete(key);
}

async function fileMtimeOrZero(path) {
  try { return (await stat(path)).mtimeMs; } catch { return 0; }
}

// Runs an interactive OAuth login for a connector package (Gmail, Drive) and
// captures the authorization URL the package prints before it waits on the
// loopback callback. The child keeps running in the background to complete the
// flow; the token is stored by the package at the scoped path passed via
// extraEnv (the workspace's own .google dir), never in the repo or .env.
// Resolves to the auth URL, or null if the flow couldn't start. Side-effects:
// registers the in-flight flow so completion can trigger an engine reload.
function startOAuthFlow(workspaceName, pkg, args, extraEnv = {}) {
  const key = `${workspaceName}:${pkg}`;
  const { tokensPath } = googleAuthConfig(pkg, workspaceName);

  // Kill any in-flight flow for this connector — re-clicking Connect mid-flow
  // would otherwise leave two child processes racing on the same token file.
  killOAuthFlow(key);

  const spawnedAt = Date.now();
  const child = spawn("npx", args, {
    cwd: workspaceDir(workspaceName),
    env: { ...process.env, ...extraEnv },
    stdio: ["ignore", "pipe", "pipe"],
  });

  const authUrl = new Promise((resolve) => {
    let output = "";
    const onData = (buf) => {
      output += buf.toString();
      // Match only a consent URL. Taking the first URL in the output sent users
      // to whatever npx happened to print first — a deprecation notice or a
      // docs link — instead of the sign-in page.
      const m = output.match(/https?:\/\/\S*(?:accounts\.google\.com|\/o\/oauth2|oauth|authorize|consent)\S*/i);
      if (m) {
        clearTimeout(timer);
        child.stdout.off("data", onData);
        child.stderr.off("data", onData);
        resolve(m[0].replace(/[)\].,'"]+$/, ""));
      }
    };
    const timer = setTimeout(() => {
      child.stdout.off("data", onData);
      child.stderr.off("data", onData);
      try { child.kill("SIGTERM"); } catch { /* already gone */ }
      resolve(null);
    }, 30000);
    child.stdout.on("data", onData);
    child.stderr.on("data", onData);
  });

  // Watch for token file to appear — that's the moment auth actually completed.
  // Token file mtime must be strictly after spawn, otherwise we'd pick up a
  // pre-existing token on a no-op re-auth and pretend it just happened.
  const flow = { child, tokensPath, spawnedAt, watcher: null };
  activeOAuthFlows.set(key, flow);

  const onDone = async () => {
    if (activeOAuthFlows.get(key) !== flow) return; // superseded
    const mtime = await fileMtimeOrZero(tokensPath);
    if (mtime >= spawnedAt) {
      killOAuthFlow(key);
      broadcast({ type: "connector.status", workspace: workspaceName, name: pkg, status: "authenticated" });
      await restartOpencode();
      broadcast({ type: "connector.status", workspace: workspaceName, name: pkg, status: "active" });
    }
  };

  const watcher = setInterval(() => {
    if (Date.now() - spawnedAt > OAUTH_HARD_TIMEOUT_MS) {
      // 10-minute ceiling — by this point the user has navigated away or the
      // MCP auth server is wedged. Either way, leaving the child running leaks
      // the OAuth callback listener on localhost:3000.
      killOAuthFlow(key);
      broadcast({ type: "connector.status", workspace: workspaceName, name: pkg, status: "expired" });
      return;
    }
    onDone();
  }, 1000);
  flow.watcher = watcher;

  // Also catch natural exits — the MCP auth process exits after writing tokens,
  // so we don't have to wait for the next poll tick to learn OAuth is done.
  child.on("exit", () => {
    setTimeout(onDone, 200); // tiny grace — some MCP servers flush after exit
  });

  return authUrl;
}

// Per-workspace Google OAuth: keys + tokens live under the workspace's own
// .google dir, so workspaces never share a Google account or sign-in. The env
// object is used both by the auth flow (to write tokens there) and the
// connector config (so the running server reads the same scoped paths).
function googleAuthConfig(pkg, workspaceName) {
  const base = join(workspaceDir(workspaceName), ".google", pkg === "drive" ? "drive" : "gmail");
  const keysPath = join(base, "gcp-oauth.keys.json");
  const tokensPath = join(base, pkg === "drive" ? "tokens.json" : "credentials.json");
  const env = pkg === "drive"
    ? { GOOGLE_DRIVE_OAUTH_CREDENTIALS: keysPath, GOOGLE_DRIVE_MCP_TOKEN_PATH: tokensPath }
    : { GMAIL_OAUTH_PATH: keysPath, GMAIL_CREDENTIALS_PATH: tokensPath };
  return { dir: base, keysPath, tokensPath, env };
}

// Real-time connector state machine. The fundamental fix: the UI used to flip
// "Connected" the moment a connector was added to opencode.json, regardless of
// whether OAuth had completed or the engine actually had the tools bound. This
// engine inspects the actual evidence on disk and in the live engine so the UI
// and the agent can rely on a single truth.
async function testPostgresConnection(resolved, database) {
  // Use psql with a short connect timeout so the UI can fail fast and surface
  // a real error to the user instead of waiting on a black box. A temp
  // PGPASSWORD via env keeps the secret out of argv and the process table.
  const env = { ...process.env, PGPASSWORD: resolved.password };
  const args = [
    "-h", resolved.host,
    "-p", String(resolved.port),
    "-U", resolved.user,
    "-d", database,
    "-w", // never prompt — fail closed if trust auth is missing
    "-c", "SELECT 1",
    "--set", "ON_ERROR_STOP=1",
  ];
  return new Promise((resolve) => {
    const child = spawn("psql", args, { env, stdio: ["ignore", "pipe", "pipe"] });
    let stderr = "";
    const timer = setTimeout(() => {
      try { child.kill("SIGTERM"); } catch { /* already gone */ }
      resolve({ ok: false, error: "connection timed out" });
    }, 8000);
    child.stderr.on("data", (b) => { stderr += b.toString(); });
    child.on("exit", (code) => {
      clearTimeout(timer);
      if (code === 0) return resolve({ ok: true });
      // psql prints the actual reason ("password authentication failed for
      // user …", "FATAL: database \"x\" does not exist") — surface it verbatim.
      const msg = stderr.trim().split("\n").pop() || `psql exited ${code}`;
      resolve({ ok: false, error: msg });
    });
    child.on("error", (err) => {
      clearTimeout(timer);
      resolve({ ok: false, error: err.message });
    });
  });
}


async function connectorStatus(workspaceName) {
  const config = await readMcpConfig(workspaceOpencodePath(workspaceName));
  let liveMcp = {};
  try {
    const r = await ocJson("/mcp");
    liveMcp = r.body || {};
  } catch { /* engine not up yet — treat as no live bindings */ }

  const entries = [];
  for (const [name, cfg] of Object.entries(config.mcp || {})) {
    let state = "configured";
    let hasAuth = false;
    let lastError = null;

    // Google connectors: tokens file is the proof of completed OAuth.
    if (name === "google-drive" || name === "gmail") {
      const pkg = name === "google-drive" ? "drive" : "gmail";
      const { tokensPath } = googleAuthConfig(pkg, workspaceName);
      const mtime = await fileMtimeOrZero(tokensPath);
      // Treat any existing token file as authenticated — its freshness is the
      // MCP server's problem, not ours.
      hasAuth = mtime > 0;
    } else if (name === "database") {
      // Postgres: the MCP server's own connection state is the truth.
      hasAuth = true;
    } else {
      // Custom OpenAPI: the generated server file existing means it's ready.
      const scriptPath = join(workspaceDir(workspaceName), `${name}-mcp-server.py`);
      hasAuth = (await fileMtimeOrZero(scriptPath)) > 0;
    }

    const live = liveMcp[name];
    const liveConnected = live && (typeof live === "string" ? live === "connected" : live.status === "connected");
    const liveError = live && (typeof live === "object" ? live.status === "error" || live.error : false);

    if (!hasAuth) {
      state = "needs-signin";
    } else if (liveConnected) {
      state = "active";
    } else if (liveError) {
      state = "error";
      lastError = typeof live === "object" ? live.error || live.message || "MCP error" : "MCP error";
    } else {
      // Authenticated but the engine hasn't bound the tools yet — usually
      // because the engine is still loading or the watcher hasn't restarted
      // it. The watcher will fire restartOpencode shortly.
      state = "authenticated";
    }

    entries.push({
      name,
      command: cfg.command,
      state,
      hasAuth,
      lastError,
    });
  }
  return entries;
}

// Renders the connector board as a plain-text block the agent can read on
// every turn. This is the single source of truth the agent reasons from —
// pointers into the filesystem are deliberately omitted so the agent never
// tries to read .google/* or whatever the package happens to write.
function renderConnectorBoard(workspaceName, entries) {
  if (!entries.length) {
    return `- (no connectors configured in this workspace)`;
  }
  return entries
    .map((e) => {
      const dot = {
        active: "🟢",
        authenticated: "🟡",
        "needs-signin": "🟠",
        error: "🔴",
        configured: "⚪",
      }[e.state] || "⚪";
      const label = {
        active: "active",
        authenticated: "authenticated (engine reload pending)",
        "needs-signin": "needs sign-in (open Connectors panel to finish)",
        error: `error: ${e.lastError || "MCP not responding"}`,
        configured: "configured",
      }[e.state] || e.state;
      return `- ${dot} ${e.name}: ${label}`;
    })
    .join("\n");
}

async function writeGoogleKeys(pkg, workspaceName, clientId, clientSecret) {
  const { dir, keysPath } = googleAuthConfig(pkg, workspaceName);
  await mkdir(dir, { recursive: true });
  const keys = {
    installed: {
      client_id: clientId,
      client_secret: clientSecret,
      auth_uri: "https://accounts.google.com/o/oauth2/auth",
      token_uri: "https://oauth2.googleapis.com/token",
      redirect_uris: ["http://localhost:3000/oauth2callback", "http://127.0.0.1:3000/oauth2callback"],
    },
  };
  await writeFile(keysPath, `${JSON.stringify(keys, null, 2)}\n`, { mode: 0o600 });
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
    // The active workspace's secrets are injected here, which is what lets its
    // opencode.json reference them as ${VAR} instead of holding the values.
    env: { ...process.env, ...readWorkspaceSecretsSync(activeWorkspace) },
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
        workspacesTimer = setTimeout(async () => {
          // If the active workspace was deleted, the engine is now running with
          // a cwd that no longer exists — every config lookup under it silently
          // resolves to nothing. Fall back to the product tier and restart.
          if (activeWorkspace !== PRODUCT_SCOPE && !(await workspaceExists(activeWorkspace))) {
            console.log(`\n  [scope] workspace '${activeWorkspace}' is gone — falling back to product.`);
            activeWorkspace = PRODUCT_SCOPE;
            restartOpencode();
          }
          broadcast({ type: "workspaces.changed" });
        }, 400);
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
      const entries = await connectorStatus(activeWorkspace);
      res.writeHead(200, { "Content-Type": "application/json" });
      return res.end(JSON.stringify({ workspace: activeWorkspace, connectors: entries, catalog: CONNECTOR_CATALOG }));
    }

    // /api/connectors/board — the live state the UI polls. Mirrors the agent
    // context block so the UI and the agent can't drift apart.
    if (path === "/api/connectors/board" && req.method === "GET") {
      if (!requireWorkspaceScope(res)) return;
      const entries = await connectorStatus(activeWorkspace);
      const board = renderConnectorBoard(activeWorkspace, entries);
      res.writeHead(200, { "Content-Type": "application/json" });
      return res.end(JSON.stringify({ workspace: activeWorkspace, entries, board }));
    }

    if (path === "/api/connectors/drive" && req.method === "POST") {
      if (!requireWorkspaceScope(res)) return;
      const chunks = [];
      for await (const c of req) chunks.push(c);
      const body = JSON.parse(Buffer.concat(chunks).toString() || "{}");
      const clientId = String(body.clientId || "").trim();
      const clientSecret = String(body.clientSecret || "").trim();
      if (!clientId || !clientSecret) {
        res.writeHead(400, { "Content-Type": "application/json" });
        return res.end(JSON.stringify({ error: "Google client ID and secret are required" }));
      }
      await writeGoogleKeys("drive", activeWorkspace, clientId, clientSecret);
      const driveCfg = googleAuthConfig("drive", activeWorkspace);
      await upsertConnector(activeWorkspace, "google-drive", {
        type: "local",
        command: ["npx", "-y", "@piotr-agier/google-drive-mcp"],
        environment: driveCfg.env,
      });
      await appendWorkspaceLog(activeWorkspace, "**Connector added (Connectors panel):** Google Drive (`google-drive`).");
      const authUrl = await startOAuthFlow(activeWorkspace, "drive", ["-y", "@piotr-agier/google-drive-mcp", "auth"], driveCfg.env);
      res.writeHead(200, { "Content-Type": "application/json" });
      return res.end(JSON.stringify({
        ok: true,
        name: "google-drive",
        authUrl,
        setupHint: "Sign in with your Google account in the opened login page to finish.",
      }));
    }

    if (path === "/api/connectors/gmail" && req.method === "POST") {
      if (!requireWorkspaceScope(res)) return;
      const chunks = [];
      for await (const c of req) chunks.push(c);
      const body = JSON.parse(Buffer.concat(chunks).toString() || "{}");
      const clientId = String(body.clientId || "").trim();
      const clientSecret = String(body.clientSecret || "").trim();
      if (!clientId || !clientSecret) {
        res.writeHead(400, { "Content-Type": "application/json" });
        return res.end(JSON.stringify({ error: "Google client ID and secret are required" }));
      }
      await writeGoogleKeys("gmail", activeWorkspace, clientId, clientSecret);
      const gmailCfg = googleAuthConfig("gmail", activeWorkspace);
      await upsertConnector(activeWorkspace, "gmail", {
        type: "local",
        command: ["npx", "-y", "@gongrzhe/server-gmail-autoauth-mcp"],
        environment: gmailCfg.env,
      });
      await appendWorkspaceLog(activeWorkspace, "**Connector added (Connectors panel):** Gmail (`gmail`).");
      const authUrl = await startOAuthFlow(activeWorkspace, "gmail", ["-y", "@gongrzhe/server-gmail-autoauth-mcp", "auth"], gmailCfg.env);
      res.writeHead(200, { "Content-Type": "application/json" });
      return res.end(JSON.stringify({
        ok: true,
        name: "gmail",
        authUrl,
        setupHint: "Sign in with your Google account in the opened login page to finish.",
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
      const password = String(body.password || "");

      // Resolve the actual values the engine will use. The form allows
      // fallback to ${PG_*} env vars (shared at the product tier) — so a test
      // has to walk the same path, reading from the workspace's secrets first
      // and then process.env, in the same order the engine will.
      const shared = process.env;
      const workspaceSecrets = readWorkspaceSecretsSync(activeWorkspace);
      const resolved = {
        host: host || workspaceSecrets.PG_HOST || shared.PG_HOST,
        port: port || workspaceSecrets.PG_PORT || shared.PG_PORT || "5432",
        user: username || workspaceSecrets.PG_USER || shared.PG_USER,
        password: password || workspaceSecrets.PG_PASSWORD || shared.PG_PASSWORD,
      };
      if (!resolved.host || !resolved.user || !resolved.password) {
        res.writeHead(400, { "Content-Type": "application/json" });
        return res.end(JSON.stringify({
          error: "host, username, and password are required (or set PG_HOST / PG_USER / PG_PASSWORD in the environment)",
        }));
      }

      // Probe the connection in the backend before writing any config. The
      // user clicking "Connect" shouldn't ship a broken setup to the engine.
      const probe = await testPostgresConnection(resolved, database);
      if (!probe.ok) {
        res.writeHead(400, { "Content-Type": "application/json" });
        return res.end(JSON.stringify({ error: `couldn't connect: ${probe.error}` }));
      }

      // The password goes to the workspace's 0600 secrets file; the config only
      // ever holds a reference. Host/port/user/database are not secrets, so
      // they stay literal — falling back to the shared {env:PG_*} when left
      // blank (opencode interpolates {env:VAR} from the engine's environment,
      // which is loaded from the workspace's secrets file at spawn).
      if (password) await writeWorkspaceSecrets(activeWorkspace, { PG_PASSWORD: password });
      const env = {
        PG_HOST: host || "{env:PG_HOST}",
        PG_PORT: port || "{env:PG_PORT}",
        PG_USER: username || "{env:PG_USER}",
        PG_PASSWORD: "{env:PG_PASSWORD}",
        PG_DATABASE: database,
      };
      await upsertConnector(activeWorkspace, "database", {
        type: "local",
        command: ["npx", "-y", "mcp-postgres-server"],
        environment: env,
      });
      await appendWorkspaceLog(activeWorkspace, `**Connector added (Connectors panel):** Database \`${database}\`.`);
      // Force a reload so the engine picks up the new server immediately,
      // without waiting for the next user message.
      restartOpencode();
      res.writeHead(200, { "Content-Type": "application/json" });
      return res.end(JSON.stringify({ ok: true, name: "database", state: "active" }));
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
        const { spec, format } = await fetchOpenApiSpec(specUrl);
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
        // No servers declared — fall back to the spec's own origin instead of
        // a dead localhost, so the generated client points at the real API.
        if (!baseUrl) {
          try {
            baseUrl = new URL(specUrl).origin;
          } catch {}
        }
        res.writeHead(200, { "Content-Type": "application/json" });
        return res.end(JSON.stringify({
          title: spec.info?.title || "API",
          specUrl,
          baseUrl,
          format,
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
      const apiKey = body.apiKey && String(body.apiKey).trim() ? String(body.apiKey).trim() : null;
      // Validate the spec before writing anything — a broken spec would otherwise
      // produce a connector that fails at engine startup with a cryptic
      // "Connection closed". Fail here with the real reason instead.
      let spec;
      let specFormat = "json";
      try {
        ({ spec, format: specFormat } = await fetchOpenApiSpec(specUrl));
      } catch (err) {
        res.writeHead(400, { "Content-Type": "application/json" });
        return res.end(JSON.stringify({ error: err.message }));
      }
      const knownKeys = new Set();
      for (const [p, methods] of Object.entries(spec.paths || {})) {
        for (const method of Object.keys(methods || {})) {
          if (!["get", "post", "put", "patch", "delete"].includes(method.toLowerCase())) continue;
          knownKeys.add(`${method.toUpperCase()} ${p}`);
        }
      }
      const unknown = selected.filter((s) => !knownKeys.has(s));
      if (unknown.length > 0) {
        res.writeHead(400, { "Content-Type": "application/json" });
        return res.end(JSON.stringify({ error: `these endpoints don't exist in the spec: ${unknown.join(", ")}` }));
      }
      const pythonPath = await detectPythonInterpreter(activeWorkspace);
      const scriptRelPath = `${slug}-mcp-server.py`;
      const scriptPath = join(workspaceDir(activeWorkspace), scriptRelPath);
      const includedLines = selected.map((s) => `    ${pyStr(s)},`).join("\n");
      // The key is stored as a workspace secret and read from the environment at
      // run time. Baking the value into the script would put a live credential
      // in a world-readable file — and the previous `f"Bearer {apiKeyHeader}"`
      // referenced a JavaScript variable, so Python raised NameError on import.
      const keyVar = apiKey ? `${slug.toUpperCase().replace(/-/g, "_")}_API_KEY` : null;
      if (apiKey) await writeWorkspaceSecrets(activeWorkspace, { [keyVar]: apiKey });
      const clientArgs = keyVar
        ? `base_url=BASE_URL, timeout=30, headers={"Authorization": f"Bearer {API_KEY}"}`
        : `base_url=BASE_URL, timeout=30`;
      const script = `${keyVar ? "import os\n" : ""}import httpx
from fastmcp import FastMCP
from fastmcp.server.providers.openapi import MCPType

SPEC_URL = ${pyStr(specUrl)}
BASE_URL = ${pyStr(baseUrl || "http://127.0.0.1:8000")}
${keyVar ? `API_KEY = os.environ.get(${pyStr(keyVar)}, "")\n` : ""}INCLUDED = {
${includedLines}
}

# Specs are served as JSON or YAML depending on the backend. Fetch once,
# follow redirects (some backends 301 to a trailing-slash URL), and parse
# either format.
resp = httpx.get(SPEC_URL, follow_redirects=True)
raw = resp.text
try:
    spec = resp.json()
except Exception:
    import yaml
    spec = yaml.safe_load(raw)
if not isinstance(spec, dict) or "openapi" not in spec:
    raise RuntimeError(f"spec at {SPEC_URL} did not parse as OpenAPI (HTTP {resp.status_code})")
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
      await upsertConnector(activeWorkspace, slug, {
        type: "local",
        command: [pythonPath, scriptRelPath],
        // A reference, not the value — resolved from the engine's environment,
        // which is loaded from the workspace's 0600 secrets file at spawn.
        // opencode interpolates {env:VAR}, not ${VAR}.
        ...(keyVar ? { environment: { [keyVar]: `{env:${keyVar}}` } } : {}),
      });
      await appendWorkspaceLog(
        activeWorkspace,
        `**Connector added (Connectors panel):** Custom API "${name}" (\`${slug}\`), ${selected.length} endpoint(s).`,
      );
      // Force a reload so the engine tries to bind the new server immediately.
      // The config watcher would do this eventually, but kicking it now lets
      // the UI show "active" on the next poll instead of "configured" indefinitely.
      restartOpencode();
      res.writeHead(200, { "Content-Type": "application/json" });
      return res.end(JSON.stringify({ ok: true, name: slug, configured: true }));
    }

    const connDelMatch = path.match(/^\/api\/connectors\/([^/]+)$/);
    if (connDelMatch && req.method === "DELETE") {
      if (!requireWorkspaceScope(res)) return;
      const name = decodeURIComponent(connDelMatch[1]);
      // Drive/Gmail OAuth flows hold a child process off the workspace's
      // .google dir — kill it too so the loopback listener on :3000 is freed.
      if (name === "google-drive") {
        killOAuthFlow(`${activeWorkspace}:drive`);
        await rm(googleAuthConfig("drive", activeWorkspace).dir, { recursive: true, force: true });
      }
      if (name === "gmail") {
        killOAuthFlow(`${activeWorkspace}:gmail`);
        await rm(googleAuthConfig("gmail", activeWorkspace).dir, { recursive: true, force: true });
      }
      if (name === "database") {
        // The DB connector owns the PG_* secrets it asked for; drop the password
        // so no orphaned credential survives the connector that referenced it.
        await removeWorkspaceSecrets(activeWorkspace, ["PG_PASSWORD"]);
      } else if (name !== "google-drive" && name !== "gmail") {
        // Custom OpenAPI connector — remove its generated server script and the
        // API key secret written for it, keyed by the same slug the create
        // handler used.
        await rm(join(workspaceDir(activeWorkspace), `${name}-mcp-server.py`), { force: true });
        await removeWorkspaceSecrets(activeWorkspace, [`${name.toUpperCase().replace(/-/g, "_")}_API_KEY`]);
      }
      await removeConnectorConfig(activeWorkspace, name);
      await appendWorkspaceLog(activeWorkspace, `**Connector removed (Connectors panel):** \`${name}\`.`);
      res.writeHead(200, { "Content-Type": "application/json" });
      return res.end(JSON.stringify({ ok: true }));
    }

    // Re-trigger the OAuth flow for an already-configured Google connector
    // using the stored keys. Used by the UI's "Sign in" button when the user
    // closed the consent page before completing it.
    const signinMatch = path.match(/^\/api\/connectors\/(drive|gmail)\/signin$/);
    if (signinMatch && req.method === "POST") {
      if (!requireWorkspaceScope(res)) return;
      const pkg = signinMatch[1];
      const { keysPath, tokensPath } = googleAuthConfig(pkg, activeWorkspace);
      try { await stat(keysPath); }
      catch {
        res.writeHead(400, { "Content-Type": "application/json" });
        return res.end(JSON.stringify({ error: "connector not configured — add credentials first" }));
      }
      const mtime = await fileMtimeOrZero(tokensPath);
      if (mtime > 0) {
        res.writeHead(200, { "Content-Type": "application/json" });
        return res.end(JSON.stringify({ ok: true, name: pkg, alreadyAuthenticated: true }));
      }
      const cfg = googleAuthConfig(pkg, activeWorkspace);
      const args = pkg === "drive"
        ? ["-y", "@piotr-agier/google-drive-mcp", "auth"]
        : ["-y", "@gongrzhe/server-gmail-autoauth-mcp", "auth"];
      const authUrl = await startOAuthFlow(activeWorkspace, pkg, args, cfg.env);
      res.writeHead(200, { "Content-Type": "application/json" });
      return res.end(JSON.stringify({ ok: true, name: pkg, authUrl }));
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
          // Zero-cost models are the free tier. The engine reports cost where it
          // knows it; fall back to a "-free" suffix in the id when it doesn't.
          const c = m.cost;
          const free = c
            ? c.input === 0 && c.output === 0
            : /(^|[-/])[a-z0-9.-]*free/i.test(m.id);
          models.push({ id: `${provider.id}/${m.id}`, label: m.name || `${provider.id}/${m.id}`, free });
        }
      }
      res.writeHead(status || 200, { "Content-Type": "application/json" });
      return res.end(JSON.stringify(models));
    }

    if (path === "/api/providers/auth" && req.method === "GET") {
      const auth = await readProviderAuth();
      const home = process.env.HOME || "";
      const providers = KNOWN_PROVIDERS.map((p) => ({
        ...p,
        connected: Boolean(auth[p.id]?.key),
      }));
      res.writeHead(200, { "Content-Type": "application/json" });
      return res.end(JSON.stringify({
        providers,
        authPath: providerAuthPath().replace(home, "~"),
      }));
    }

    if (path === "/api/providers/auth" && req.method === "POST") {
      const chunks = [];
      for await (const c of req) chunks.push(c);
      const body = JSON.parse(Buffer.concat(chunks).toString() || "{}");
      const provider = String(body.provider || "").trim();
      const key = String(body.key || "").trim();
      if (!provider || !key) {
        res.writeHead(400, { "Content-Type": "application/json" });
        return res.end(JSON.stringify({ error: "provider and key are required" }));
      }
      if (!/^[a-z0-9._-]+$/i.test(provider)) {
        res.writeHead(400, { "Content-Type": "application/json" });
        return res.end(JSON.stringify({ error: "invalid provider id" }));
      }
      const auth = await readProviderAuth();
      auth[provider] = { type: "api", key };
      await writeProviderAuth(auth);
      restartOpencode();
      res.writeHead(202, { "Content-Type": "application/json" });
      return res.end(JSON.stringify({ ok: true, restarting: true }));
    }

    const authDelMatch = path.match(/^\/api\/providers\/auth\/([^/]+)$/);
    if (authDelMatch && req.method === "DELETE") {
      const provider = decodeURIComponent(authDelMatch[1]);
      const auth = await readProviderAuth();
      if (auth[provider]) {
        delete auth[provider];
        await writeProviderAuth(auth);
        restartOpencode();
      }
      res.writeHead(200, { "Content-Type": "application/json" });
      return res.end(JSON.stringify({ ok: true }));
    }

    // Upload source files into the active workspace's raw/ dir. The file is
    // always saved (it's provenance); compilation into knowledge is a separate,
    // agent-driven step that only runs when the user attaches an instruction.
    if (path === "/api/sources/upload" && req.method === "POST") {
      if (!requireWorkspaceScope(res)) return;
      const chunks = [];
      for await (const c of req) chunks.push(c);
      let body = {};
      try { body = JSON.parse(Buffer.concat(chunks).toString() || "{}"); } catch { /* empty body */ }
      const files = Array.isArray(body.files) ? body.files : [];
      if (files.length === 0) {
        res.writeHead(400, { "Content-Type": "application/json" });
        return res.end(JSON.stringify({ error: "no files given" }));
      }
      const rawDir = join(workspaceDir(activeWorkspace), "raw");
      const saved = [];
      const typeByExt = {
        ".pdf": "document", ".docx": "document", ".doc": "document",
        ".txt": "document", ".md": "document", ".rtf": "document",
        ".csv": "tabular", ".xlsx": "tabular", ".json": "tabular",
      };
      for (const f of files) {
        const orig = String(f.name || "source").split("/").pop();
        const safe = orig.replace(/[^A-Za-z0-9._-]/g, "_");
        const dest = join(rawDir, safe);
        const data = Buffer.from(String(f.data || ""), "base64");
        await writeFile(dest, data, { mode: 0o644 });
        const row = {
          name: safe,
          type: typeByExt[extname(safe).toLowerCase()] || "document",
          size: data.length,
        };
        saved.push(row);
        await appendRawLedgerRow(activeWorkspace, row);
        await appendWorkspaceLog(
          activeWorkspace,
          `**Source uploaded (UI):** \`${safe}\` (${(data.length / 1024).toFixed(1)} KB).`,
        );
      }
      res.writeHead(200, { "Content-Type": "application/json" });
      return res.end(JSON.stringify({ ok: true, files: saved }));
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
      // Split on the FIRST slash only. Model ids routinely contain more —
      // `cloudflare-workers-ai/@cf/qwen/qwq-32b` is one id, not four — and a
      // plain split() truncated the model to "@cf" for over half the catalogue.
      const sep = modelId.indexOf("/");
      const providerID = sep > 0 ? modelId.slice(0, sep) : "";
      const modelID = sep > 0 ? modelId.slice(sep + 1) : "";

      // Prepend the live connector board so the agent reads state from the
      // same source the UI shows. Without this, the agent falls back to
      // reading files to figure out what's connected — which is exactly the
      // source of the "I said not connected when it was" trust break.
      let promptText = text;
      if (activeWorkspace !== PRODUCT_SCOPE) {
        try {
          const entries = await connectorStatus(activeWorkspace);
          // Only prepend the board when there are connectors — an empty board
          // would otherwise be baked into every stored user message.
          if (entries.length) {
            const board = renderConnectorBoard(activeWorkspace, entries);
            promptText = `[LIVE CONNECTOR BOARD — read from here, never from files]\n${board}\n\n[USER PROMPT]\n${text}`;
          }
        } catch { /* if status fails, send the prompt as-is — never block the user */ }
      }

      const payload = {
        parts: [{ type: "text", text: promptText }],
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
        console.log("    reflect the product. Before a client demo, export DEFAULT_MODEL in your shell.");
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
