import { useState } from "react"
import { ChevronDown, Terminal, FileText, Database, Globe, Check, Loader2, AlertCircle } from "lucide-react"
import { cn } from "../lib/utils"

const TOOL_ICONS = {
  bash: Terminal,
  shell: Terminal,
  read: FileText,
  write: FileText,
  edit: FileText,
  mcp: Database,
  webfetch: Globe,
  default: Terminal,
}

const STATUS_CONFIG = {
  pending: { color: "var(--text-tertiary)", icon: Loader2, label: "Waiting...", animate: true },
  running: { color: "var(--warning)", icon: Loader2, label: "Running...", animate: true },
  completed: { color: "var(--accent)", icon: Check, label: "Done", animate: false },
  error: { color: "var(--danger)", icon: AlertCircle, label: "Error", animate: false },
}

export function ToolCallCard({ part }) {
  const [expanded, setExpanded] = useState(false)

  const toolName = part.title || part.tool || "Tool"
  const status = part.status || "completed"
  const config = STATUS_CONFIG[status] || STATUS_CONFIG.completed

  const IconComponent = TOOL_ICONS[part.tool] || TOOL_ICONS.default
  const StatusIcon = config.icon

  return (
    <div
      className="my-2 overflow-hidden rounded-lg transition-all animate-slideUp"
      style={{
        background: "var(--bg-tertiary)",
        border: `1px solid ${status === "error" ? "rgba(239,68,68,0.3)" : "var(--border-subtle)"}`,
      }}
    >
      <button
        onClick={() => setExpanded(!expanded)}
        className="flex w-full items-center gap-2.5 px-3 py-2.5 text-left transition-colors"
        style={{ color: "var(--text-secondary)" }}
        onMouseEnter={(e) => (e.currentTarget.style.background = "var(--bg-hover)")}
        onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
      >
        <IconComponent className="h-3.5 w-3.5 shrink-0" style={{ color: "var(--text-tertiary)" }} />
        <span className="flex-1 truncate text-xs font-medium">{toolName}</span>
        <span className="flex items-center gap-1.5 text-[11px]" style={{ color: config.color }}>
          <StatusIcon className={cn("h-3 w-3", config.animate && "animate-spin")} />
          {config.label}
        </span>
        <ChevronDown
          className={cn("h-3.5 w-3.5 shrink-0 transition-transform duration-200", expanded && "rotate-180")}
          style={{ color: "var(--text-muted)" }}
        />
      </button>

      {expanded && (part.input || part.output) && (
        <div className="animate-slideDown" style={{ borderTop: "1px solid var(--border-subtle)" }}>
          {part.input && (
            <div className="px-3 py-2">
              <span className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: "var(--text-muted)" }}>
                Input
              </span>
              <pre className="mt-1 overflow-x-auto whitespace-pre-wrap rounded-md p-2 font-mono text-[11px] leading-relaxed" style={{ background: "var(--bg-primary)", color: "var(--text-secondary)" }}>
                {typeof part.input === "string" ? part.input : JSON.stringify(part.input, null, 2)}
              </pre>
            </div>
          )}
          {part.output && (
            <div className="px-3 py-2">
              <span className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: "var(--text-muted)" }}>
                Output
              </span>
              <pre className="mt-1 max-h-48 overflow-auto whitespace-pre-wrap rounded-md p-2 font-mono text-[11px] leading-relaxed" style={{ background: "var(--bg-primary)", color: "var(--text-secondary)" }}>
                {typeof part.output === "string" ? part.output : JSON.stringify(part.output, null, 2)}
              </pre>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
