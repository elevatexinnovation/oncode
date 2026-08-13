import { useEffect, useRef, useState } from "react"
import { ArrowUp, Square, Plus } from "lucide-react"

export function Composer({ onSend, onAbort, busy, onOpenConnectors }) {
  const [value, setValue] = useState("")
  const [focused, setFocused] = useState(false)
  const taRef = useRef(null)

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

  return (
    <div className="mx-auto w-full max-w-3xl px-4 pb-5 sm:px-6">
      <div
        className="flex items-end gap-1.5 rounded-[var(--radius-lg)] p-2 transition-all"
        style={{
          background: "var(--bg-surface)",
          border: `1px solid ${focused ? "var(--accent-edge)" : "var(--line-soft)"}`,
          boxShadow: focused ? "var(--shadow-md)" : "var(--shadow-sm)",
        }}
      >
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

      <p className="mt-2 text-center text-[11px]" style={{ color: "var(--text-faint)" }}>
        Enter to send · Shift + Enter for a new line
      </p>
    </div>
  )
}
