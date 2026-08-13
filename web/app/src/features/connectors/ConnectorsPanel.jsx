import { useState } from "react"
import { HardDrive, Mail, Database, Globe, Check, AlertCircle, Trash2, ArrowLeft, Plus, Plug } from "lucide-react"
import { Modal, Button, Field, Spinner, Notice } from "../../shared/ui"

const TYPE_ICON = { drive: HardDrive, gmail: Mail, database: Database, openapi: Globe }
const SINGLETONS = ["google-drive", "gmail", "database"]

function EnvChecklist({ envVarsNeeded = [], envVarsSet = [], setupCommand }) {
  if (!envVarsNeeded.length && !setupCommand) return null
  return (
    <div
      className="mt-3 rounded-[var(--radius-sm)] px-3 py-2.5 text-[11.5px]"
      style={{ background: "var(--bg-page)", border: "1px solid var(--line-hairline)" }}
    >
      {envVarsNeeded.length > 0 && (
        <>
          <p className="mb-1.5" style={{ color: "var(--text-muted)" }}>
            Add to your <code style={{ fontFamily: "var(--font-mono)" }}>.env</code>:
          </p>
          <ul className="space-y-1">
            {envVarsNeeded.map((v) => {
              const set = envVarsSet.includes(v)
              return (
                <li
                  key={v}
                  className="flex items-center gap-1.5"
                  style={{ fontFamily: "var(--font-mono)", color: set ? "var(--ok)" : "var(--text-muted)" }}
                >
                  {set ? <Check className="h-3 w-3" /> : <AlertCircle className="h-3 w-3" />}
                  {v}
                </li>
              )
            })}
          </ul>
        </>
      )}
      {setupCommand && (
        <p className="mt-2 leading-relaxed" style={{ color: "var(--text-muted)" }}>
          Then run once in a terminal:{" "}
          <code
            className="rounded px-1 py-0.5"
            style={{ fontFamily: "var(--font-mono)", background: "var(--bg-raised)", color: "var(--text-body)" }}
          >
            {setupCommand}
          </code>
        </p>
      )}
    </div>
  )
}

export function ConnectorsPanel({
  open, onClose, activeWorkspace, connectors, catalog, loading,
  onConnectDrive, onConnectGmail, onConnectDatabase,
  onInspectOpenApi, onCreateOpenApi, onRemove,
}) {
  const [view, setView] = useState("grid")
  const [busyKey, setBusyKey] = useState(null)
  const [error, setError] = useState(null)
  const [result, setResult] = useState(null)
  const [db, setDb] = useState({ database: "", host: "", port: "", username: "" })
  const [apiUrl, setApiUrl] = useState("")
  const [spec, setSpec] = useState(null)
  const [picked, setPicked] = useState(new Set())
  const [apiName, setApiName] = useState("")
  const [apiKeyVar, setApiKeyVar] = useState("")
  const [confirmRemove, setConfirmRemove] = useState(null)

  const blocked = !activeWorkspace || activeWorkspace === "product"

  const reset = () => {
    setView("grid"); setError(null); setResult(null); setConfirmRemove(null)
    setDb({ database: "", host: "", port: "", username: "" })
    setApiUrl(""); setSpec(null); setPicked(new Set()); setApiName(""); setApiKeyVar("")
  }

  const close = () => { reset(); onClose() }

  const find = (name) => connectors.find((c) => c.name === name)
  const custom = connectors.filter((c) => !SINGLETONS.includes(c.name))

  const run = async (key, fn) => {
    setBusyKey(key); setError(null)
    try { setResult({ key, ...(await fn()) }) }
    catch (e) { setError(String(e.message || e)) }
    finally { setBusyKey(null) }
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
        apiKeyVar: apiKeyVar.trim() || undefined,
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
    try { await onRemove(name); setConfirmRemove(null); setResult(null) }
    catch (e) { setError(String(e.message || e)) }
    finally { setBusyKey(null) }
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

            const Icon = TYPE_ICON[entry.type] || Globe
            const existing = find(entry.name)
            const busy = busyKey === entry.type || busyKey === `rm-${entry.name}`

            return (
              <div
                key={entry.type}
                className="rounded-[var(--radius-md)] p-3.5"
                style={{ background: "var(--bg-page)", border: "1px solid var(--line-hairline)" }}
              >
                <div className="flex items-start gap-3">
                  <Icon className="h-4 w-4 shrink-0" style={{ color: existing ? "var(--accent-text)" : "var(--text-faint)" }} />
                  <div className="min-w-0 flex-1">
                    <p className="text-[13.5px] font-medium" style={{ color: "var(--text-strong)" }}>{entry.label}</p>
                    <p className="text-[11.5px] leading-relaxed" style={{ color: "var(--text-muted)" }}>
                      {entry.description}
                    </p>
                  </div>
                </div>

                <div className="mt-3">
                  {existing ? (
                    <Button
                      variant={confirmRemove === entry.name ? "danger" : "secondary"}
                      size="sm"
                      className="w-full"
                      disabled={busy}
                      onClick={() => remove(entry.name)}
                    >
                      {busy ? <Spinner /> : <Trash2 className="h-3 w-3" />}
                      {confirmRemove === entry.name ? "Confirm remove" : "Connected · Remove"}
                    </Button>
                  ) : (
                    <Button
                      variant="secondary"
                      size="sm"
                      className="w-full"
                      disabled={busy}
                      onClick={() =>
                        entry.type === "database"
                          ? (reset(), setView("database"))
                          : run(entry.type, entry.type === "drive" ? onConnectDrive : onConnectGmail)
                      }
                    >
                      {busy && <Spinner />} Connect
                    </Button>
                  )}
                </div>

                {result?.key === entry.type && <EnvChecklist {...result} />}
              </div>
            )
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
                    <Globe className="h-3.5 w-3.5" style={{ color: c.status === "connected" ? "var(--accent-text)" : "var(--text-faint)" }} />
                    {c.name}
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
        <Field label="Username" hint="Optional" value={db.username} onChange={(v) => setDb((f) => ({ ...f, username: v }))} placeholder="postgres" />
        <p className="text-[11.5px] leading-relaxed" style={{ color: "var(--text-faint)" }}>
          The password is never entered here or written to disk — it stays in your <code style={{ fontFamily: "var(--font-mono)" }}>.env</code>.
        </p>
        <Button className="w-full" disabled={!db.database.trim() || busyKey === "database"} onClick={() => run("database", () => onConnectDatabase(db))}>
          {busyKey === "database" && <Spinner />} Connect database
        </Button>
        {result?.key === "database" && (
          <>
            <EnvChecklist {...result} />
            <Button variant="ghost" className="w-full" onClick={() => setView("grid")}>Done</Button>
          </>
        )}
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
        <Field label="API key variable" hint="Optional — referenced from .env, never stored here" value={apiKeyVar} onChange={setApiKeyVar} placeholder="MYAPI_API_KEY" />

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
