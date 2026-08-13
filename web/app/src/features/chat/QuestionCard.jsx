import { useState } from "react"
import { Check } from "lucide-react"
import { Button } from "../../shared/ui"

function Option({ opt, selected, onToggle }) {
  return (
    <button
      onClick={onToggle}
      className="flex w-full items-start gap-2.5 rounded-[var(--radius-sm)] px-3 py-2.5 text-left transition-colors"
      style={{
        background: selected ? "var(--accent-wash)" : "transparent",
        border: `1px solid ${selected ? "var(--accent-edge)" : "var(--line-soft)"}`,
        color: "var(--text-body)",
      }}
    >
      <span
        className="mt-[3px] flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-[3px]"
        style={{
          background: selected ? "var(--accent)" : "transparent",
          border: `1px solid ${selected ? "var(--accent-text)" : "var(--line-strong)"}`,
          color: "var(--accent-ink)",
        }}
      >
        {selected && <Check className="h-2.5 w-2.5" strokeWidth={3} />}
      </span>
      <span className="min-w-0">
        <span className="block text-[13.5px] font-medium" style={{ color: "var(--text-strong)" }}>
          {opt.label}
        </span>
        {opt.description && (
          <span className="mt-0.5 block text-[12px] leading-relaxed" style={{ color: "var(--text-muted)" }}>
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

  const toggle = (label) =>
    setSelected((prev) => {
      const next = { ...prev }
      if (next[label]) delete next[label]
      else if (multiple) next[label] = true
      else return { [label]: true }
      return next
    })

  const ready = Object.keys(selected).length > 0 || custom.trim().length > 0

  const submit = () => {
    if (submitting || !ready) return
    const labels = Object.keys(selected)
    if (allowCustom && custom.trim()) labels.push(custom.trim())
    setSubmitting(true)
    onAnswer(labels)
  }

  return (
    <div
      className="my-3 overflow-hidden rounded-[var(--radius-md)] animate-scaleIn"
      style={{ background: "var(--bg-surface)", border: "1px solid var(--accent-edge)", boxShadow: "var(--shadow-sm)" }}
    >
      <div className="px-4 py-3.5">
        {q.header && (
          <p className="mb-1.5 text-[10.5px] font-semibold uppercase tracking-[0.08em]" style={{ color: "var(--accent-text)" }}>
            {q.header}
          </p>
        )}
        <p className="text-[14px] leading-relaxed" style={{ color: "var(--text-strong)" }}>
          {q.question}
        </p>

        <div className="mt-3 flex flex-col gap-1.5">
          {(q.options || []).map((opt) => (
            <Option key={opt.label} opt={opt} selected={Boolean(selected[opt.label])} onToggle={() => toggle(opt.label)} />
          ))}
        </div>

        {allowCustom && (
          <input
            value={custom}
            onChange={(e) => setCustom(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && submit()}
            placeholder="Or write your own…"
            className="mt-2 w-full rounded-[var(--radius-sm)] px-3 py-2 text-[13.5px] outline-none"
            style={{ background: "var(--bg-page)", border: "1px solid var(--line-soft)", color: "var(--text-strong)" }}
          />
        )}

        <div className="mt-3.5 flex items-center gap-2">
          <span className="mr-auto text-[11.5px]" style={{ color: "var(--text-faint)" }}>
            {multiple ? "Select any that apply" : "Pick one"}
          </span>
          <Button variant="ghost" size="sm" onClick={() => onAnswer([])}>
            Skip
          </Button>
          <Button size="sm" onClick={submit} disabled={!ready || submitting}>
            Answer
          </Button>
        </div>
      </div>
    </div>
  )
}
