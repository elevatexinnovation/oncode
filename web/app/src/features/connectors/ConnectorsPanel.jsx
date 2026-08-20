import { useState } from "react"
import { HardDrive, Mail, Database, Globe, Trash2, ArrowLeft, Plus, Plug, Loader2 } from "lucide-react"
import { Modal, Button, Field, Spinner, Notice } from "../../shared/ui"

const TYPE_ICON = { drive: HardDrive, gmail: Mail, database: Database, openapi: Globe }
const SINGLETONS = ["google-drive", "gmail", "database"]

// Maps every connector state to the label, dot, and what to show on the card.
// Keeping this in one place means the grid and the agent context share the
// same vocabulary — and the UI can't accidentally show "Connected" when the
// engine has the tools bound but the user hasn't signed in yet.
const STATE = {
  "not-configured": {
    label: "Not connected",
    dot: "⚪",
    tone: "var(--text-faint)",
  },
  "needs-signin": {
    label: "Needs sign-in",
    dot: "🟠",
    tone: "var(--warn, #b45309)",
  },
  "authenticated": {
    label: "Reconnecting…",
    dot: "🟡",
    tone: "var(--text-muted)",
  },
  "active": {
    label: "Active",
    dot: "🟢",
    tone: "var(--ok)",
  },
  "error": {
    label: "Error",
    dot: "🔴",
    tone: "var(--danger)",
  },
  "expired": {
    label: "Sign-in timed out",
    dot: "🔴",
    tone: "var(--danger)",
  },
}

export function ConnectorsPanel({
  open, onClose, activeWorkspace, connectors, catalog, loading,
  onConnectDrive, onConnectGmail, onSignInGoogle, onConnectDatabase,
  onInspectOpenApi, onCreateOpenApi, onRemove,
}) {
  const [view, setView] = useState("grid")
  const [busyKey, setBusyKey] = useState(null)
  const [error, setError] = useState(null)
  const [db, setDb] = useState({ database: "", host: "", port: "", username: "", password: "" })
  const [apiUrl, setApiUrl] = useState("")
  const [spec, setSpec] = useState(null)
  const [picked, setPicked] = useState(new Set())
  const [apiName, setApiName] = useState("")
  
  const [google, setGoogle] = useState({ drive: { clientId: "", clientSecret: "" }, gmail: { clientId: "", clientSecret: "" } })
  const [confirmRemove, setConfirmRemove] = useState(null)

  const blocked = !activeWorkspace || activeWorkspace === "product"

  const reset = () => {
    setView("grid"); setError(null); setConfirmRemove(null)
    setDb({ database: "", host: "", port: "", username: "", password: "" })
    setApiUrl(""); setSpec(null); setPicked(new Set()); setApiName("")
    setGoogle({ drive: { clientId: "", clientSecret: "" }, gmail: { clientId: "", clientSecret: "" } })
  }

  const close = () => { reset(); onClose() }

  const find = (name) => connectors.find((c) => c.name === name)
  const custom = connectors.filter((c) => !SINGLETONS.includes(c.name))

  const run = async (key, fn) => {
    setBusyKey(key); setError(null)
    try {
      const res = await fn()
      // Auto-open the consent URL in a new tab the moment the backend returns
      // it. The user signs in, the watcher detects tokens.json, the engine
      // reloads, and the card flips to "Active" without the user touching
      // anything else.
      if (res?.authUrl) {
        try { window.open(res.authUrl, "_blank", "noopener,noreferrer") } catch { /* popup blocked; rare */ }
      }
      return res
    } catch (e) {
      setError(String(e.message || e))
      throw e
    } finally {
      setBusyKey(null)
    }
  }

  const fetchSpec = async () => {
    if (!apiUrl.trim()) return
    setBusyKey("inspect"); setError(null)
    try {
      const data = await onInspectOpenApi(apiUrl.trim())
      setSpec(data); setApiName(data.title || ""); setPicked(new Set()); setView("api-2")
    } catch (e) { setError(String(e.message || e)) }
    finally { setBusyKey(null) }
  }

  const allKeys = spec ? spec.groups.flatMap((g) => g.endpoints.map((e) => e.key)) : []
  const allPicked = allKeys.length > 0 && allKeys.every((k) => picked.has(k))

  const createApi = async () => {
    if (!apiName.trim() || picked.size === 0) return
    setBusyKey("create"); setError(null)
    try {
      await onCreateOpenApi({
        name: apiName.trim(),
        baseUrl: spec.baseUrl,
        specUrl: spec.specUrl,
        selected: Array.from(picked),
      })
      reset()
    } catch (e) { setError(String(e.message || e)) }
    finally { setBusyKey(null) }
  }

  const remove = async (name) => {
    if (confirmRemove !== name) {
      setConfirmRemove(name)
      setTimeout(() => setConfirmRemove((c) => (c === name ? null : c)), 2500)
      return
    }
    setBusyKey(`rm-${name}`); setError(null)
    try { await onRemove(name); setConfirmRemove(null) }
    catch (e) { setError(String(e.message || e)) }
    finally { setBusyKey(null) }
  }

  // Card body for a singleton connector (Drive, Gmail, Postgres). The state
  // determines everything below the header — there's no separate "form" or
  // "result" view leaking through.
  function singletonCard(entry) {
    const existing = find(entry.name)
    const state = existing?.state || "not-configured"
    const stateMeta = STATE[state] || STATE["not-configured"]
    const busy = busyKey === entry.type || busyKey === `rm-${entry.name}` || busyKey === entry.name
    const isGoogle = entry.type === "drive" || entry.type === "gmail"
    const pkg = entry.type === "drive" ? "drive" : "gmail"
    const CardIcon = TYPE_ICON[entry.type] || Globe

    return (
      <div
        key={entry.type}
        className="rounded-[var(--radius-md)] p-3.5"
        style={{ background: "var(--bg-page)", border: "1px solid var(--line-hairline)" }}
      >
        <div className="flex items-start gap-3">
          <CardIcon className="h-4 w-4 shrink-0" style={{ color: state === "active" ? "var(--accent-text)" : "var(--text-faint)" }} />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <p className="text-[13.5px] font-medium" style={{ color: "var(--text-strong)" }}>{entry.label}</p>
              <span className="inline-flex items-center gap-1 text-[10.5px] font-medium" style={{ color: stateMeta.tone }}>
                <span>{stateMeta.dot}</span>
                <span>{stateMeta.label}</span>
              </span>
            </div>
            <p className="mt-0.5 text-[11.5px] leading-relaxed" style={{ color: "var(--text-muted)" }}>
              {entry.description}
            </p>
            {state === "error" && existing?.lastError && (
              <p className="mt-1 text-[11px]" style={{ color: "var(--danger)" }}>{existing.lastError}</p>
            )}
          </div>
        </div>

        <div className="mt-3">
          {/* ACTIVE — show remove */}
          {state === "active" && (
            <Button
              variant={confirmRemove === entry.name ? "danger" : "secondary"}
              size="sm"
              className="w-full"
              disabled={busy}
              onClick={() => remove(entry.name)}
            >
              {busy ? <Spinner /> : <Trash2 className="h-3 w-3" />}
              {confirmRemove === entry.name ? "Confirm remove" : "Active · Remove"}
            </Button>
          )}

          {/* CONNECTING (authenticated, engine reload pending) — show spinner */}
          {state === "authenticated" && (
            <Button variant="secondary" size="sm" className="w-full" disabled>
              <Loader2 className="h-3 w-3 animate-spin" /> Connecting…
            </Button>
          )}

          {/* NEEDS SIGN-IN — Google: one-click re-auth (no re-typing credentials).
              Postgres: nothing to show here other than the error message — the
              user has to re-submit the form to retry. */}
          {state === "needs-signin" && isGoogle && (
            <Button
              variant="primary"
              size="sm"
              className="w-full"
              disabled={busy}
              onClick={() => run(entry.name, () => onSignInGoogle(pkg))}
            >
              {busy ? <Spinner /> : null} Sign in with Google
            </Button>
          )}
          {state === "needs-signin" && entry.type === "database" && (
            <Button
              variant="secondary" size="sm" className="w-full"
              onClick={() => { reset(); setView("database") }}
            >
              Re-enter database details
            </Button>
          )}

          {/* EXPIRED — same UX as needs-signin, but the form has to be re-submitted
              because the server side already cleaned up the in-flight flow. */}
          {state === "expired" && isGoogle && (
            <p className="text-[11px]" style={{ color: "var(--text-muted)" }}>
              Sign-in timed out. Re-enter your Google credentials to try again.
            </p>
          )}

          {/* ERROR — for non-Google connectors, give the user a way to retry */}
          {state === "error" && entry.type === "database" && (
            <Button
              variant="secondary" size="sm" className="w-full"
              onClick={() => { reset(); setView("database") }}
            >
              Re-enter database details
            </Button>
          )}

          {/* NOT CONFIGURED — show the form */}
          {state === "not-configured" && isGoogle && (
            <div className="space-y-2">
              <Field
                label="Google client ID"
                value={google[entry.type].clientId}
                onChange={(v) => setGoogle((f) => ({ ...f, [entry.type]: { ...f[entry.type], clientId: v } }))}
                placeholder="1234….apps.googleusercontent.com"
              />
              <Field
                label="Client secret"
                type="password"
                value={google[entry.type].clientSecret}
                onChange={(v) => setGoogle((f) => ({ ...f, [entry.type]: { ...f[entry.type], clientSecret: v } }))}
                placeholder="••••••••"
              />
              <Button
                variant="primary"
                size="sm"
                className="w-full"
                disabled={!google[entry.type].clientId.trim() || !google[entry.type].clientSecret.trim() || busy}
                onClick={() => run(entry.type, () =>
                  entry.type === "drive"
                    ? onConnectDrive(google.drive.clientId.trim(), google.drive.clientSecret.trim())
                    : onConnectGmail(google.gmail.clientId.trim(), google.gmail.clientSecret.trim())
                )}
              >
                {busy ? <Spinner /> : null} Connect
              </Button>
            </div>
          )}
          {state === "not-configured" && entry.type === "database" && (
            <Button
              variant="primary" size="sm" className="w-full"
              onClick={() => { reset(); setView("database") }}
            >
              Connect database
            </Button>
          )}
        </div>
      </div>
    )
  }

  // Rendered by direct call, not as <Component/>, so typing in a field doesn't
  // remount the subtree and steal focus.
  function grid() {
    return (
      <div className="space-y-5">
        {loading && connectors.length === 0 && (
          <p className="text-[12px]" style={{ color: "var(--text-faint)" }}>Loading…</p>
        )}

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {catalog.map((entry) => {
            if (entry.type === "openapi") {
              return (
                <button
                  key="openapi"
                  onClick={() => { reset(); setView("api-1") }}
                  className="flex items-center gap-3 rounded-[var(--radius-md)] p-3.5 text-left transition-colors"
                  style={{ border: "1px dashed var(--line-strong)", color: "var(--text-body)" }}
                  onMouseEnter={(e) => (e.currentTarget.style.background = "var(--bg-hover)")}
                  onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
                >
                  <Plus className="h-4 w-4 shrink-0" style={{ color: "var(--text-faint)" }} />
                  <span className="min-w-0">
                    <span className="block text-[13.5px] font-medium" style={{ color: "var(--text-strong)" }}>
                      {entry.label}
                    </span>
                    <span className="block text-[11.5px]" style={{ color: "var(--text-muted)" }}>
                      {entry.description}
                    </span>
                  </span>
                </button>
              )
            }

            return singletonCard(entry)
          })}
        </div>

        {custom.length > 0 && (
          <div>
            <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.09em]" style={{ color: "var(--text-faint)" }}>
              Custom APIs
            </p>
            <div className="space-y-1.5">
              {custom.map((c) => (
                <div
                  key={c.name}
                  className="flex items-center justify-between rounded-[var(--radius-sm)] px-3 py-2"
                  style={{ background: "var(--bg-page)", border: "1px solid var(--line-hairline)" }}
                >
                  <span className="flex items-center gap-2 text-[12.5px]" style={{ color: "var(--text-body)" }}>
                    <Globe className="h-3.5 w-3.5" style={{ color: c.state === "active" ? "var(--accent-text)" : "var(--text-faint)" }} />
                    {c.name}
                    <span className="text-[10.5px]" style={{ color: STATE[c.state]?.tone || "var(--text-faint)" }}>
                      {STATE[c.state]?.label || c.state}
                    </span>
                  </span>
                  <button
                    onClick={() => remove(c.name)}
                    aria-label={`Remove ${c.name}`}
                    title={confirmRemove === c.name ? "Click again to confirm" : "Remove"}
                    className="rounded-[var(--radius-xs)] p-1"
                    style={{ color: confirmRemove === c.name ? "var(--danger)" : "var(--text-faint)" }}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    )
  }

  function databaseForm() {
    return (
      <div className="space-y-3">
        <Field label="Database name" value={db.database} onChange={(v) => setDb((f) => ({ ...f, database: v }))} placeholder="acme_prod" />
        <div className="grid grid-cols-2 gap-3">
          <Field label="Host" hint="Optional" value={db.host} onChange={(v) => setDb((f) => ({ ...f, host: v }))} placeholder="127.0.0.1" />
          <Field label="Port" hint="Optional" value={db.port} onChange={(v) => setDb((f) => ({ ...f, port: v }))} placeholder="5433" />
        </div>
        <Field label="Username" value={db.username} onChange={(v) => setDb((f) => ({ ...f, username: v }))} placeholder="postgres" />
        <Field label="Password" type="password" value={db.password} onChange={(v) => setDb((f) => ({ ...f, password: v }))} placeholder="••••••••" />
        <p className="text-[11.5px] leading-relaxed" style={{ color: "var(--text-faint)" }}>
          The connection is tested in the backend before anything is saved — no manual setup.
        </p>
        <Button className="w-full" disabled={!db.database.trim() || !db.username.trim() || busyKey === "database"} onClick={() => run("database", () => onConnectDatabase(db))}>
          {busyKey === "database" && <Spinner />} Connect database
        </Button>
      </div>
    )
  }

  function apiStep1() {
    return (
      <div className="space-y-3">
        <Field label="OpenAPI spec URL" value={apiUrl} onChange={setApiUrl} placeholder="https://api.example.com/openapi.json" />
        <Button className="w-full" disabled={!apiUrl.trim() || busyKey === "inspect"} onClick={fetchSpec}>
          {busyKey === "inspect" && <Spinner />} Fetch endpoints
        </Button>
      </div>
    )
  }

  function apiStep2() {
    return (
      <div className="space-y-4">
        <Field label="Connector name" value={apiName} onChange={setApiName} placeholder={spec?.title || "My API"} />

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <span className="text-[12px] font-medium" style={{ color: "var(--text-body)" }}>Endpoints</span>
            <button
              onClick={() => setPicked(allPicked ? new Set() : new Set(allKeys))}
              className="text-[11.5px]"
              style={{ color: "var(--accent-text)" }}
            >
              {allPicked ? "Clear all" : "Select all"}
            </button>
          </div>
          <div
            className="max-h-60 space-y-3 overflow-y-auto rounded-[var(--radius-sm)] p-2"
            style={{ background: "var(--bg-page)", border: "1px solid var(--line-hairline)" }}
          >
            {(spec?.groups || []).map((g) => (
              <div key={g.tag}>
                <p className="mb-1 px-1 text-[10px] font-semibold uppercase tracking-[0.09em]" style={{ color: "var(--text-faint)" }}>
                  {g.tag}
                </p>
                {g.endpoints.map((e) => (
                  <label
                    key={e.key}
                    className="flex cursor-pointer items-center gap-2 rounded-[var(--radius-xs)] px-1.5 py-1 text-[12px]"
                    style={{ color: "var(--text-body)" }}
                  >
                    <input
                      type="checkbox"
                      checked={picked.has(e.key)}
                      onChange={() =>
                        setPicked((prev) => {
                          const next = new Set(prev)
                          if (next.has(e.key)) next.delete(e.key); else next.add(e.key)
                          return next
                        })
                      }
                    />
                    <span style={{ fontFamily: "var(--font-mono)", color: "var(--text-faint)" }}>{e.method}</span>
                    <span className="truncate">{e.path}</span>
                  </label>
                ))}
              </div>
            ))}
          </div>
        </div>

        <Button className="w-full" disabled={!apiName.trim() || picked.size === 0 || busyKey === "create"} onClick={createApi}>
          {busyKey === "create" && <Spinner />} Create connector ({picked.size})
        </Button>
      </div>
    )
  }

  const views = { grid, database: databaseForm, "api-1": apiStep1, "api-2": apiStep2 }

  return (
    <Modal
      open={open}
      onClose={close}
      title="Connectors"
      subtitle={blocked ? "No workspace selected" : activeWorkspace}
      lead={
        view === "grid" ? (
          <span
            className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--radius-sm)]"
            style={{ background: "var(--accent-wash)", color: "var(--accent-text)" }}
          >
            <Plug className="h-4 w-4" />
          </span>
        ) : (
          <button
            onClick={() => setView(view === "api-2" ? "api-1" : "grid")}
            aria-label="Back"
            className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--radius-sm)]"
            style={{ background: "var(--bg-raised)", color: "var(--text-muted)" }}
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
        )
      }
    >
      {blocked ? (
        <p className="py-12 text-center text-[13.5px]" style={{ color: "var(--text-muted)" }}>
          Switch to a workspace to add connectors.
        </p>
      ) : (
        views[view]()
      )}

      {!blocked && error && <div className="mt-4"><Notice>{error}</Notice></div>}
    </Modal>
  )
}
