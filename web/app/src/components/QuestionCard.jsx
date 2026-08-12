import { useState } from "react"
import { Check, HelpCircle, Send } from "lucide-react"

function OptionRow({ opt, selected, onToggle }) {
  return (
    <button
      onClick={onToggle}
      className="flex w-full items-start gap-2.5 rounded-lg px-3 py-2.5 text-left transition-all"
      style={{
        background: selected ? "var(--accent)" : "var(--bg-tertiary)",
        color: selected ? "#fff" : "var(--text-secondary)",
        border: `1px solid ${selected ? "var(--accent)" : "var(--border-default)"}`,
      }}
      onMouseEnter={(e) => !selected && (e.currentTarget.style.borderColor = "rgba(34,197,94,0.3)")}
      onMouseLeave={(e) => !selected && (e.currentTarget.style.borderColor = "var(--border-default)")}
    >
      <span
        className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded transition-colors"
        style={{
          background: selected ? "rgba(255,255,255,0.2)" : "var(--bg-elevated)",
          border: `1px solid ${selected ? "rgba(255,255,255,0.3)" : "var(--border-default)"}`,
          color: selected ? "#fff" : "transparent",
        }}
      >
        <Check className="h-3 w-3" />
      </span>
      <span className="min-w-0">
        <span className="block text-sm font-medium">{opt.label}</span>
        {opt.description && (
          <span className="mt-0.5 block text-xs leading-relaxed" style={{ opacity: selected ? 0.8 : 0.6 }}>
            {opt.description}
          </span>
        )}
      </span>
    </button>
  )
}

export function QuestionCard({ question, onAnswer }) {
  const [selected, setSelected] = useState({})
  const [custom, setCustom] = useState("")
  const [submitting, setSubmitting] = useState(false)

  const q = question.questions?.[0] || {}
  const multiple = q.multiple || false
  const allowCustom = q.custom !== false

  const toggle = (label) => {
    setSelected((prev) => {
      const next = { ...prev }
      if (next[label]) delete next[label]
      else if (multiple) next[label] = true
      else return { [label]: true }
      return next
    })
  }

  const submit = () => {
    if (submitting) return
    const labels = Object.keys(selected)
    if (allowCustom && custom.trim()) labels.push(custom.trim())
    if (labels.length === 0) return
    setSubmitting(true)
    onAnswer(labels)
  }

  return (
    <div
      className="my-3 overflow-hidden rounded-xl animate-scaleIn"
      style={{
        background: "var(--bg-secondary)",
        border: "1px solid rgba(34,197,94,0.2)",
        boxShadow: "0 0 20px rgba(34,197,94,0.05)",
      }}
    >
      <div
        className="flex items-center gap-2 px-4 py-2.5"
        style={{ borderBottom: "1px solid rgba(34,197,94,0.1)", background: "var(--accent-soft)" }}
      >
        <HelpCircle className="h-4 w-4" style={{ color: "var(--accent)" }} />
        <span
          className="text-xs font-semibold uppercase tracking-wide"
          style={{ color: "var(--accent)" }}
        >
          {q.header || "Question"}
        </span>
      </div>
      <div className="px-4 py-3">
        <p className="text-sm font-medium leading-relaxed" style={{ color: "var(--text-primary)" }}>
          {q.question}
        </p>
        <div className="mt-3 flex flex-col gap-1.5">
          {(q.options || []).map((opt) => (
            <OptionRow
              key={opt.label}
              opt={opt}
              selected={Boolean(selected[opt.label])}
              onToggle={() => toggle(opt.label)}
            />
          ))}
        </div>
        {allowCustom && (
          <input
            value={custom}
            onChange={(e) => setCustom(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && submit()}
            placeholder="Or type your own answer…"
            className="mt-2.5 w-full rounded-lg px-3 py-2 text-sm outline-none transition-all"
            style={{
              background: "var(--bg-tertiary)",
              color: "var(--text-primary)",
              border: "1px solid var(--border-default)",
            }}
          />
        )}
        <div className="mt-3 flex items-center justify-end gap-2">
          <span className="mr-auto text-xs" style={{ color: "var(--text-muted)" }}>
            {multiple ? "Select any that apply" : "Pick one"}
          </span>
          <button
            onClick={() => onAnswer([])}
            className="rounded-lg px-3 py-1.5 text-xs font-medium transition-colors"
            style={{ color: "var(--text-tertiary)" }}
            onMouseEnter={(e) => (e.currentTarget.style.background = "var(--bg-hover)")}
            onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
          >
            Skip
          </button>
          <button
            onClick={submit}
            disabled={Object.keys(selected).length === 0 && !custom.trim()}
            className="flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all"
            style={{
              background: Object.keys(selected).length === 0 && !custom.trim() ? "var(--bg-elevated)" : "var(--accent)",
              color: Object.keys(selected).length === 0 && !custom.trim() ? "var(--text-muted)" : "#fff",
            }}
          >
            <Send className="h-3 w-3" />
            Answer
          </button>
        </div>
      </div>
    </div>
  )
}
