import { useEffect, useMemo, useRef, useState } from "react"
import { Check, ChevronDown } from "lucide-react"

// Friendly names for the providers we know; anything else is title-cased from
// its id, so a newly authenticated provider still reads well without a change
// here. Deliberately no mention of the runtime — see Voice rules in AGENTS.md.
const PROVIDER_LABELS = {
  opencode: "Gateway",
  anthropic: "Anthropic",
  openai: "OpenAI",
  google: "Google",
  nvidia: "NVIDIA",
  minimax: "MiniMax",
  "cloudflare-workers-ai": "Cloudflare",
}

const providerOf = (id) => (id.includes("/") ? id.slice(0, id.indexOf("/")) : id)

const providerLabel = (p) =>
  PROVIDER_LABELS[p] ||
  p.split(/[-_]/).map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ")

function ProviderGroup({ groups, empty, model, onPick }) {
  if (!groups.length) {
    return (
      <p className="px-3 py-2 text-[11.5px]" style={{ color: "var(--text-faint)" }}>
        {empty}
      </p>
    )
  }
  return (
    <>
      {groups.map(([provider, list]) => (
        <div key={provider} className="mb-1">
          <p
            className="px-3 py-1 text-[9.5px] font-semibold uppercase tracking-[0.09em]"
            style={{ color: "var(--text-faint)" }}
          >
            {providerLabel(provider)}
          </p>
          <ModelRow list={list} model={model} onPick={onPick} />
        </div>
      ))}
    </>
  )
}

function ModelRow({ list, model, onPick }) {
  return (
    <>
      {list.map((m) => {
        const active = m.id === model
        return (
          <button
            key={m.id}
            role="option"
            aria-selected={active}
            onClick={() => onPick(m.id)}
            className="flex w-full items-center gap-2 px-3 py-1.5 text-left transition-colors"
            style={{ background: active ? "var(--bg-active)" : "transparent" }}
            onMouseEnter={(e) => !active && (e.currentTarget.style.background = "var(--bg-hover)")}
            onMouseLeave={(e) => !active && (e.currentTarget.style.background = "transparent")}
          >
            <Check
              className="h-3 w-3 shrink-0"
              style={{ color: active ? "var(--accent-text)" : "transparent" }}
            />
            <span className="min-w-0 flex-1 truncate text-[12.5px]" style={{ color: "var(--text-strong)" }}>
              {m.label || m.id}
            </span>
          </button>
        )
      })}
    </>
  )
}

export function ModelPicker({ models, model, onChange }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)

  useEffect(() => {
    if (!open) return
    const onPointer = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false) }
    const onKey = (e) => { if (e.key === "Escape") setOpen(false) }
    document.addEventListener("pointerdown", onPointer, true)
    document.addEventListener("keydown", onKey)
    return () => {
      document.removeEventListener("pointerdown", onPointer, true)
      document.removeEventListener("keydown", onKey)
    }
  }, [open])

  const current = useMemo(() => models.find((m) => m.id === model), [models, model])

  const pick = (id) => {
    onChange(id)
    setOpen(false)
  }

  // Group available models into Free and Pro sections, provider-grouped within.
  // A Pro model only appears here when its provider's key is connected.
  const { free, pro } = useMemo(() => {
    const bucket = (list) => {
      const by = new Map()
      for (const m of list) {
        const p = providerOf(m.id)
        if (!by.has(p)) by.set(p, [])
        by.get(p).push(m)
      }
      return [...by.entries()].sort((a, b) => a[0].localeCompare(b[0]))
    }
    return {
      free: bucket(models.filter((m) => m.free)),
      pro: bucket(models.filter((m) => !m.free)),
    }
  }, [models])

  if (!models.length) return null

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className="inline-flex items-center gap-1 rounded-[var(--radius-pill)] px-2 py-0.5 text-[11px] transition-colors"
        style={{ color: "var(--text-muted)" }}
        onMouseEnter={(e) => (e.currentTarget.style.background = "var(--bg-hover)")}
        onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
        title="Change model"
      >
        {current?.label || model?.split("/").pop() || "Model"}
        {current && (
          <span
            className="rounded-full px-1.5 py-px text-[9px] font-semibold uppercase tracking-wide"
            style={{
              background: current.free ? "rgba(47,125,60,0.12)" : "var(--bg-raised)",
              color: current.free ? "var(--ok)" : "var(--text-faint)",
            }}
          >
            {current.free ? "Free" : "Pro"}
          </span>
        )}
        <ChevronDown className="h-3 w-3" />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label="Choose a model"
          className="absolute bottom-full left-1/2 z-40 mb-2 flex max-h-[380px] w-[min(330px,calc(100vw-2rem))] -translate-x-1/2 flex-col overflow-hidden rounded-[var(--radius-md)] animate-riseIn"
          style={{
            background: "var(--bg-surface)",
            border: "1px solid var(--line-soft)",
            boxShadow: "var(--shadow-lg)",
          }}
        >
          <div className="min-h-0 flex-1 overflow-y-auto py-1">
            <p
              className="px-3 pb-0.5 pt-1.5 text-[9.5px] font-semibold uppercase tracking-[0.09em]"
              style={{ color: "var(--text-faint)" }}
            >
              Free
            </p>
            <ProviderGroup groups={free} empty="No free models." model={model} onPick={pick} />
            <p
              className="border-t px-3 pb-0.5 pt-2 text-[9.5px] font-semibold uppercase tracking-[0.09em]"
              style={{ borderColor: "var(--line-hairline)", color: "var(--text-faint)" }}
            >
              Pro
            </p>
            <ProviderGroup groups={pro} empty="No Pro models — add an API key to see them." model={model} onPick={pick} />
          </div>
        </div>
      )}
    </div>
  )
}
