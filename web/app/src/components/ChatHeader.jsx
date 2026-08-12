import { Square, Plug } from "lucide-react"

function isConnected(v) {
  if (typeof v === "string") return v === "connected"
  return v?.status === "connected"
}

export function ChatHeader({ session, busy, online, mcp, onAbort }) {
  const connectedMcp = Object.entries(mcp || {}).filter(([, v]) => isConnected(v))
  const mcpNames = connectedMcp.map(([name]) => name)

  return (
    <div
      className="flex items-center gap-3 px-6 py-3"
      style={{
        borderBottom: "1px solid var(--border-subtle)",
        background: "var(--bg-secondary)",
      }}
    >
      {/* Status dot */}
      <div className="flex items-center gap-2">
        <span
          className="inline-block h-2 w-2 rounded-full"
          style={{
            background: busy ? "var(--warning)" : online ? "var(--accent)" : "var(--danger)",
            boxShadow: busy
              ? "0 0 8px rgba(245,158,11,0.5)"
              : online
                ? "0 0 8px rgba(34,197,94,0.4)"
                : "0 0 8px rgba(239,68,68,0.4)",
          }}
        />
        <span className="text-[11px] font-medium" style={{ color: "var(--text-tertiary)" }}>
          {busy ? "Thinking..." : online ? "Ready" : "Offline"}
        </span>
      </div>

      {/* Session title */}
      <div className="min-w-0 flex-1">
        <h2
          className="truncate text-sm font-medium"
          style={{ color: "var(--text-primary)" }}
        >
          {session?.title || "New Conversation"}
        </h2>
      </div>

      {/* MCP indicator */}
      <div
        className="hidden items-center gap-2 rounded-lg px-3 py-1.5 sm:flex"
        style={{ background: "var(--bg-tertiary)", border: "1px solid var(--border-subtle)" }}
        title={mcpNames.length ? `Connected: ${mcpNames.join(", ")}` : "No MCP servers connected"}
      >
        <Plug className="h-3.5 w-3.5" style={{ color: connectedMcp.length ? "var(--accent)" : "var(--text-muted)" }} />
        <span className="text-xs font-medium" style={{ color: "var(--text-secondary)" }}>
          {connectedMcp.length ? `${connectedMcp.length} MCP · ${mcpNames.join(", ")}` : "No MCP"}
        </span>
      </div>

      {/* Abort button */}
      {busy && (
        <button
          onClick={onAbort}
          className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-all animate-fadeIn"
          style={{
            background: "rgba(239,68,68,0.1)",
            color: "var(--danger)",
            border: "1px solid rgba(239,68,68,0.2)",
          }}
          onMouseEnter={(e) => (e.currentTarget.style.background = "rgba(239,68,68,0.2)")}
          onMouseLeave={(e) => (e.currentTarget.style.background = "rgba(239,68,68,0.1)")}
        >
          <Square className="h-3 w-3" />
          Stop
        </button>
      )}
    </div>
  )
}
