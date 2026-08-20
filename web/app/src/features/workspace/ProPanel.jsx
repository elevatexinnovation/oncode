import { useEffect, useRef, useState } from "react"
import { Check, Eye, EyeOff, KeyRound, Loader2, Sparkles, Trash2 } from "lucide-react"
import { Modal, Button, Spinner, Notice } from "../../shared/ui"

// A single Pro-model setup screen. The recommended card at the top teaches
// the "one key, all models" idea; the list below covers direct providers for
// users who want to bypass the gateway.

export function ProPanel({ open, onClose, onAuthChanged }) {
  const [providers, setProviders] = useState([])
  const [authPath, setAuthPath] = useState("")
  const [drafts, setDrafts] = useState({})        // providerId -> key text
  const [revealed, setRevealed] = useState({})    // providerId -> bool
  const [saving, setSaving] = useState({})        // providerId -> bool
  const [removing, setRemoving] = useState({})    // providerId -> bool
  const [restarting, setRestarting] = useState(false)
  const [error, setError] = useState(null)
  const inputRef = useRef(null)

  const refresh = async () => {
    try {
      const r = await fetch("/api/providers/auth")
      if (!r.ok) throw new Error(`status ${r.status}`)
      const d = await r.json()
      setProviders(d.providers || [])
      setAuthPath(d.authPath || "")
      onAuthChanged?.(d.providers || [])
    } catch (e) {
      setError(String(e.message || e))
    }
  }
  // Stable handle so the effects below can call it without taking it as a
  // dep (it would otherwise re-fire on every render).
  const refreshRef = useRef(refresh)
  refreshRef.current = refresh

  useEffect(() => {
    if (!open) return
    setError(null)
    refreshRef.current()
    setTimeout(() => inputRef.current?.focus(), 80)
  }, [open])

  // After a save/remove, /api/providers/auth will 503 while the engine
  // restarts. Poll until it answers, then refresh the panel.
  useEffect(() => {
    if (!restarting) return
    let stopped = false
    const tick = async () => {
      while (!stopped) {
        try {
          const r = await fetch("/api/providers/auth")
          if (r.ok) { await refreshRef.current(); setRestarting(false); return }
        } catch {}
        await new Promise((res) => setTimeout(res, 700))
      }
    }
    tick()
    return () => { stopped = true }
  }, [restarting])

  const save = async (id) => {
    const key = (drafts[id] || "").trim()
    if (!key) return
    setSaving((s) => ({ ...s, [id]: true }))
    setError(null)
    try {
      const r = await fetch("/api/providers/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ provider: id, key }),
      })
      if (!r.ok) {
        const d = await r.json().catch(() => ({}))
        throw new Error(d.error || `save failed (${r.status})`)
      }
      setDrafts((k) => ({ ...k, [id]: "" }))
      setRevealed((r) => ({ ...r, [id]: false }))
      setRestarting(true)
    } catch (e) {
      setError(String(e.message || e))
    } finally {
      setSaving((s) => ({ ...s, [id]: false }))
    }
  }

  const remove = async (id) => {
    setRemoving((s) => ({ ...s, [id]: true }))
    setError(null)
    try {
      const r = await fetch(`/api/providers/auth/${encodeURIComponent(id)}`, { method: "DELETE" })
      if (!r.ok) throw new Error(`remove failed (${r.status})`)
      setRestarting(true)
    } catch (e) {
      setError(String(e.message || e))
    } finally {
      setRemoving((s) => ({ ...s, [id]: false }))
    }
  }

  const recommended = providers.find((p) => p.recommended)
  const others = providers.filter((p) => !p.recommended)
  const anyConnected = providers.some((p) => p.connected)

  return (
    <Modal
      open={open}
      onClose={onClose}
      width="38rem"
      lead={
        <span
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-sm)]"
          style={{ background: "var(--accent-wash)", color: "var(--accent-text)" }}
        >
          <Sparkles className="h-5 w-5" />
        </span>
      }
      title="Pro models"
      subtitle={
        anyConnected
          ? "Your keys are saved. The engine restarts to apply changes."
          : "Add one API key to unlock Claude, GPT, Gemini, and more."
      }
    >
      {(restarting || error) && (
        <div className="mb-4">
          {restarting && (
            <Notice tone="accent">
              <span className="flex items-center gap-2">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Restarting engine — this takes about a second…
              </span>
            </Notice>
          )}
          {error && <div className="mt-2"><Notice>{error}</Notice></div>}
        </div>
      )}

      {/* Recommended card — gateway. The largest, most discoverable input. */}
      {recommended && (
        <div
          className="rounded-[var(--radius-md)] p-4"
          style={{
            background: recommended.connected
              ? "var(--bg-page)"
              : "linear-gradient(180deg, var(--accent-wash) 0%, var(--bg-surface) 100%)",
            border: `1px solid ${recommended.connected ? "var(--line-soft)" : "var(--accent-edge)"}`,
          }}
        >
          <div className="flex items-center gap-2">
            <span
              className="inline-block h-1.5 w-1.5 rounded-full"
              style={{ background: recommended.connected ? "var(--ok)" : "var(--accent)" }}
            />
            <span className="text-[14px] font-medium" style={{ color: "var(--text-strong)" }}>
              {recommended.name}
            </span>
            <span
              className="rounded-full px-1.5 py-px text-[9px] font-semibold uppercase tracking-wide"
              style={{ background: "var(--accent)", color: "var(--accent-ink)" }}
            >
              Recommended
            </span>
            <span
              className="ml-auto text-[11.5px]"
              style={{ color: recommended.connected ? "var(--ok)" : "var(--text-faint)" }}
            >
              {recommended.connected ? "Connected" : "Not connected"}
            </span>
          </div>
          <p className="mt-1.5 text-[12.5px] leading-relaxed" style={{ color: "var(--text-muted)" }}>
            {recommended.hint}
          </p>
          <div className="mt-3 flex items-stretch gap-2">
            <div className="relative flex-1">
              <KeyRound
                className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2"
                style={{ color: "var(--text-faint)" }}
              />
              <input
                ref={inputRef}
                type={revealed[recommended.id] ? "text" : "password"}
                value={drafts[recommended.id] || ""}
                onChange={(e) => setDrafts((d) => ({ ...d, [recommended.id]: e.target.value }))}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault()
                    save(recommended.id)
                  }
                }}
                placeholder={recommended.connected ? "Paste a new key to replace" : "Paste your OpenCode Zen API key"}
                autoComplete="off"
                spellCheck={false}
                disabled={restarting}
                className="focus-ring-none w-full rounded-[var(--radius-sm)] py-2 pl-9 pr-10 text-[13px] outline-none disabled:opacity-50"
                style={{
                  background: "var(--bg-surface)",
                  border: "1px solid var(--line-soft)",
                  color: "var(--text-strong)",
                }}
              />
              <button
                type="button"
                onClick={() => setRevealed((r) => ({ ...r, [recommended.id]: !r[recommended.id] }))}
                aria-label={revealed[recommended.id] ? "Hide key" : "Show key"}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1"
                style={{ color: "var(--text-faint)" }}
              >
                {revealed[recommended.id] ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              </button>
            </div>
            <Button
              onClick={() => save(recommended.id)}
              disabled={!drafts[recommended.id]?.trim() || saving[recommended.id] || restarting}
            >
              {saving[recommended.id] ? <Spinner /> : <Check className="h-3.5 w-3.5" />}
              {recommended.connected ? "Update" : "Connect"}
            </Button>
          </div>
          {recommended.connected && (
            <button
              onClick={() => remove(recommended.id)}
              disabled={removing[recommended.id] || restarting}
              className="mt-2.5 inline-flex items-center gap-1 text-[11.5px] disabled:opacity-50"
              style={{ color: "var(--danger)" }}
            >
              <Trash2 className="h-3 w-3" />
              {removing[recommended.id] ? "Removing…" : "Remove key"}
            </button>
          )}
        </div>
      )}

      {/* Direct providers — bypass the gateway when the user already has a
          vendor key. Compact rows so the list doesn't bury the recommended
          card. */}
      {others.length > 0 && (
        <div className="mt-6">
          <p
            className="mb-2 text-[10.5px] font-semibold uppercase tracking-[0.09em]"
            style={{ color: "var(--text-faint)" }}
          >
            Or connect a provider directly
          </p>
          <div className="space-y-2">
            {others.map((p) => (
              <DirectProviderRow
                key={p.id}
                p={p}
                value={drafts[p.id] || ""}
                revealed={!!revealed[p.id]}
                saving={!!saving[p.id]}
                removing={!!removing[p.id]}
                restarting={restarting}
                onChange={(v) => setDrafts((d) => ({ ...d, [p.id]: v }))}
                onToggleReveal={() => setRevealed((r) => ({ ...r, [p.id]: !r[p.id] }))}
                onSave={() => save(p.id)}
                onRemove={() => remove(p.id)}
              />
            ))}
          </div>
        </div>
      )}

      {authPath && (
        <p
          className="mt-6 text-[11px] leading-relaxed"
          style={{ color: "var(--text-faint)" }}
        >
          Keys are stored at <code style={{ color: "var(--text-muted)" }}>{authPath}</code>{" "}
          with mode 0600. They never leave your machine.
        </p>
      )}
    </Modal>
  )
}

function DirectProviderRow({
  p, value, revealed, saving, removing, restarting,
  onChange, onToggleReveal, onSave, onRemove,
}) {
  return (
    <div
      className="rounded-[var(--radius-sm)] px-3 py-2.5"
      style={{ background: "var(--bg-page)", border: "1px solid var(--line-soft)" }}
    >
      <div className="flex items-center gap-2">
        <span
          className="inline-block h-1.5 w-1.5 rounded-full"
          style={{ background: p.connected ? "var(--ok)" : "var(--line-strong)" }}
        />
        <span className="text-[12.5px] font-medium" style={{ color: "var(--text-strong)" }}>
          {p.name}
        </span>
        <span
          className="ml-auto text-[10.5px]"
          style={{ color: p.connected ? "var(--ok)" : "var(--text-faint)" }}
        >
          {p.connected ? "Connected" : "—"}
        </span>
      </div>
      <div className="mt-2 flex items-stretch gap-1.5">
        <div className="relative flex-1">
          <input
            type={revealed ? "text" : "password"}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); onSave() } }}
            placeholder={p.connected ? "Paste a new key to replace" : `Paste ${p.name} API key`}
            autoComplete="off"
            spellCheck={false}
            disabled={restarting}
            className="focus-ring-none w-full rounded-[var(--radius-xs)] py-1.5 pl-2.5 pr-9 text-[12px] outline-none disabled:opacity-50"
            style={{
              background: "var(--bg-surface)",
              border: "1px solid var(--line-soft)",
              color: "var(--text-strong)",
            }}
          />
          <button
            type="button"
            onClick={onToggleReveal}
            aria-label={revealed ? "Hide key" : "Show key"}
            className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded p-1"
            style={{ color: "var(--text-faint)" }}
          >
            {revealed ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
          </button>
        </div>
        <Button
          size="sm"
          onClick={onSave}
          disabled={!value.trim() || saving || restarting}
        >
          {saving ? <Spinner /> : p.connected ? "Update" : "Connect"}
        </Button>
      </div>
      {p.connected && (
        <button
          onClick={onRemove}
          disabled={removing || restarting}
          className="mt-1.5 inline-flex items-center gap-1 text-[10.5px] disabled:opacity-50"
          style={{ color: "var(--danger)" }}
        >
          <Trash2 className="h-3 w-3" />
          {removing ? "Removing…" : "Remove"}
        </button>
      )}
    </div>
  )
}
