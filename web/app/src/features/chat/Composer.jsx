import { useEffect, useRef, useState } from "react"
import { ArrowUp, Square, Plus, KeyRound, Paperclip, X, Check } from "lucide-react"
import { ModelPicker } from "./ModelPicker"

export function Composer({ onSend, onAbort, busy, onOpenConnectors, onOpenPro, models = [], model, onModelChange }) {
  const [value, setValue] = useState("")
  const [focused, setFocused] = useState(false)
  const taRef = useRef(null)
  const fileRef = useRef(null)
  const [picked, setPicked] = useState([])
  const [uploading, setUploading] = useState(false)
  const [uploaded, setUploaded] = useState(null)

  const canSend = value.trim().length > 0 && !busy

  useEffect(() => {
    const ta = taRef.current
    if (!ta) return
    ta.style.height = "auto"
    ta.style.height = `${Math.min(ta.scrollHeight, 220)}px`
  }, [value])

  const submit = () => {
    if (!canSend) return
    onSend(value)
    setValue("")
    if (taRef.current) taRef.current.style.height = "auto"
  }

  const pickFiles = (e) => {
    const list = Array.from(e.target.files || [])
    if (!list.length) return
    setPicked((prev) => [...prev, ...list])
    setUploaded(null)
    e.target.value = ""
  }

  const toBase64 = (file) =>
    new Promise((resolve) => {
      const r = new FileReader()
      r.onload = () => resolve(String(r.result || "").split(",")[1] || "")
      r.onerror = () => resolve("")
      r.readAsDataURL(file)
    })

  const upload = async () => {
    if (!picked.length || busy || uploading) return
    setUploading(true)
    try {
      const files = await Promise.all(
        picked.map(async (f) => ({ name: f.name, data: await toBase64(f) })),
      )
      const res = await fetch("/api/sources/upload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ files }),
      })
      if (!res.ok) {
        const t = await res.text()
        throw new Error(t || `upload failed: ${res.status}`)
      }
      const data = await res.json()
      setUploaded(data.files || picked.map((f) => ({ name: f.name })))
      setPicked([])
    } catch (e) {
      setUploaded({ error: String(e.message || e) })
    } finally {
      setUploading(false)
    }
  }

  const cancelPicked = () => {
    setPicked([])
    setUploaded(null)
  }

  return (
    <div className="mx-auto w-full max-w-3xl px-4 pb-5 sm:px-6">
      {/* Attached files */}
      {picked.length > 0 && (
        <div
          className="mb-2 rounded-[var(--radius-md)] p-3"
          style={{ background: "var(--bg-surface)", border: "1px solid var(--line-soft)" }}
        >
          <div className="mb-2 flex items-center justify-between">
            <span className="text-[12px] font-medium" style={{ color: "var(--text-body)" }}>
              {picked.length} file{picked.length > 1 ? "s" : ""} — will be saved as sources
            </span>
            <button
              onClick={cancelPicked}
              aria-label="Clear files"
              className="rounded p-0.5"
              style={{ color: "var(--text-faint)" }}
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="mb-2 space-y-1">
            {picked.map((f) => (
              <div key={f.name + f.size} className="flex items-center gap-2 text-[11.5px]" style={{ color: "var(--text-muted)" }}>
                <Paperclip className="h-3 w-3 shrink-0" />
                <span className="truncate">{f.name}</span>
                <span className="shrink-0">{(f.size / 1024).toFixed(1)} KB</span>
              </div>
            ))}
          </div>
          <button
            onClick={upload}
            disabled={uploading}
            className="flex w-full items-center justify-center gap-2 rounded-[var(--radius-sm)] py-2 text-[12.5px] font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-60"
            style={{ background: "var(--accent)", color: "var(--accent-ink)" }}
          >
            {uploading ? "Uploading…" : uploaded?.error ? "Retry upload" : "Save sources"}
          </button>
          {uploaded && !uploaded.error && (
            <p className="mt-2 flex items-center gap-1.5 text-[11.5px]" style={{ color: "var(--ok)" }}>
              <Check className="h-3 w-3" /> Saved {uploaded.length} source{uploaded.length > 1 ? "s" : ""} — ask me in the chat to compile them.
            </p>
          )}
          {uploaded?.error && (
            <p className="mt-2 text-[11.5px]" style={{ color: "var(--danger)" }}>{uploaded.error}</p>
          )}
        </div>
      )}

      <div
        className="flex items-end gap-1.5 rounded-[var(--radius-lg)] p-2 transition-all"
        style={{
          background: "var(--bg-surface)",
          border: `1px solid ${focused ? "var(--accent-edge)" : "var(--line-soft)"}`,
          boxShadow: focused ? "var(--shadow-md)" : "var(--shadow-sm)",
        }}
      >
        {/* Upload a source file */}
        <button
          onClick={() => fileRef.current?.click()}
          aria-label="Upload a source file"
          title="Upload a source file"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-md)] transition-colors"
          style={{ color: "var(--text-muted)" }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = "var(--accent-wash)"
            e.currentTarget.style.color = "var(--accent-text)"
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = "transparent"
            e.currentTarget.style.color = "var(--text-muted)"
          }}
        >
          <Paperclip className="h-4 w-4" />
        </button>
        <input ref={fileRef} type="file" multiple className="hidden" onChange={pickFiles} />

        {/* Connecting a source is the only thing this opens, so it opens it
            directly — a dropdown holding one item is a click for nothing. */}
        <button
          onClick={onOpenConnectors}
          aria-label="Connect a source"
          title="Connect a source"
          className="group flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-md)] transition-colors"
          style={{ color: "var(--text-muted)" }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = "var(--accent-wash)"
            e.currentTarget.style.color = "var(--accent-text)"
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = "transparent"
            e.currentTarget.style.color = "var(--text-muted)"
          }}
        >
          <Plus className="h-4 w-4 transition-transform duration-200 group-hover:rotate-90" />
        </button>

        <textarea
          ref={taRef}
          rows={1}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault()
              submit()
            }
          }}
          placeholder="Ask about your work…"
          /* focus-ring-none: the wrapper draws the focus state, so the global
             ring must not stack a second outline inside its rounded edge. A
             Tailwind class can't do this — see index.css. */
          className="focus-ring-none max-h-[220px] flex-1 resize-none bg-transparent px-2 py-2 text-[14.5px] leading-relaxed outline-none placeholder:opacity-60"
          style={{ color: "var(--text-strong)" }}
        />

        {busy ? (
          <button
            onClick={onAbort}
            title="Stop"
            aria-label="Stop"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-md)] transition-colors"
            style={{ background: "var(--bg-raised)", color: "var(--text-muted)" }}
          >
            <Square className="h-3.5 w-3.5" fill="currentColor" />
          </button>
        ) : (
          <button
            onClick={submit}
            disabled={!canSend}
            title="Send"
            aria-label="Send"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-md)] transition-all disabled:cursor-not-allowed"
            style={{
              background: canSend ? "var(--accent)" : "var(--bg-raised)",
              color: canSend ? "var(--accent-ink)" : "var(--text-faint)",
            }}
          >
            <ArrowUp className="h-4 w-4" />
          </button>
        )}
      </div>

      <div className="mt-2 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-[11px]" style={{ color: "var(--text-faint)" }}>
        <ModelPicker models={models} model={model} onChange={onModelChange} />
        {onOpenPro && (
          <button
            onClick={onOpenPro}
            aria-label="Add API key for Pro models"
            title="Add API key for Pro models"
            className="inline-flex h-5 w-5 items-center justify-center rounded-full transition-colors"
            style={{ color: "var(--text-faint)" }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = "var(--bg-hover)"
              e.currentTarget.style.color = "var(--accent-text)"
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = "transparent"
              e.currentTarget.style.color = "var(--text-faint)"
            }}
          >
            <KeyRound className="h-3 w-3" />
          </button>
        )}
        <span aria-hidden="true" className="hidden sm:inline">·</span>
        <span className="hidden sm:inline">Enter to send</span>
      </div>
    </div>
  )
}
