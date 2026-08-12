import { useEffect, useRef, useState } from "react"
import { ArrowUp } from "lucide-react"

export function Composer({ onSend, busy }) {
  const [value, setValue] = useState("")
  const taRef = useRef(null)

  const canSend = value.trim().length > 0 && !busy

  const autoGrow = () => {
    const ta = taRef.current
    if (!ta) return
    ta.style.height = "auto"
    ta.style.height = `${Math.min(ta.scrollHeight, 200)}px`
  }

  useEffect(() => autoGrow(), [value])

  const submit = () => {
    if (!canSend) return
    onSend(value)
    setValue("")
    if (taRef.current) taRef.current.style.height = "auto"
  }

  return (
    <div className="mx-auto w-full max-w-3xl px-6 pb-6">
      <div
        className="flex items-end gap-2 rounded-2xl p-2 transition-all"
        style={{
          background: "var(--bg-tertiary)",
          border: "1px solid var(--border-default)",
          boxShadow: "var(--shadow-md)",
        }}
        onFocus={(e) => {
          e.currentTarget.style.borderColor = "rgba(34,197,94,0.4)"
          e.currentTarget.style.boxShadow = "var(--shadow-glow), var(--shadow-md)"
        }}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget)) {
            e.currentTarget.style.borderColor = "var(--border-default)"
            e.currentTarget.style.boxShadow = "var(--shadow-md)"
          }
        }}
      >
        <textarea
          ref={taRef}
          rows={1}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault()
              submit()
            }
          }}
          placeholder="Ask Rebanta Brain…"
          className="max-h-[200px] flex-1 resize-none bg-transparent px-3 py-2 text-sm outline-none"
          style={{ color: "var(--text-primary)" }}
        />
        <button
          onClick={submit}
          disabled={!canSend}
          title="Send (Enter)"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-all"
          style={{
            background: canSend ? "linear-gradient(135deg, #22c55e, #16a34a)" : "var(--bg-elevated)",
            color: canSend ? "#fff" : "var(--text-muted)",
            boxShadow: canSend ? "0 2px 12px rgba(34,197,94,0.3)" : "none",
          }}
        >
          <ArrowUp className="h-4 w-4" />
        </button>
      </div>
      <p className="mt-2 text-center text-[11px]" style={{ color: "var(--text-muted)" }}>
        <kbd className="rounded px-1 py-0.5 text-[10px]" style={{ background: "var(--bg-elevated)", border: "1px solid var(--border-subtle)" }}>Enter</kbd> to send · <kbd className="rounded px-1 py-0.5 text-[10px]" style={{ background: "var(--bg-elevated)", border: "1px solid var(--border-subtle)" }}>Shift+Enter</kbd> for new line
      </p>
    </div>
  )
}
