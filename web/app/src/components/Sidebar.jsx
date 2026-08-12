import { useState } from "react"
import { MessageSquare, Plus, Trash2, X, Brain, RefreshCw } from "lucide-react"
import { cn } from "../lib/utils"

export function Sidebar({
  sessions, activeId, onNew, onSelect, onDelete, online, collapsed, onToggle, onReload,
  scopes, activeWorkspace, onSwitchWorkspace,
}) {
  const [confirmId, setConfirmId] = useState(null)
  const [reloading, setReloading] = useState(false)
  const [switching, setSwitching] = useState(false)

  const handleReload = async () => {
    if (reloading) return
    setReloading(true)
    try {
      await onReload()
    } finally {
      setTimeout(() => setReloading(false), 2000)
    }
  }

  const handleSwitch = async (name) => {
    if (switching || name === activeWorkspace) return
    setSwitching(true)
    try {
      await onSwitchWorkspace(name)
    } finally {
      setTimeout(() => setSwitching(false), 1500)
    }
  }

  // Group sessions by date
  const grouped = groupByDate(sessions)

  return (
    <>
      {/* Mobile overlay */}
      {!collapsed && (
        <div className="fixed inset-0 z-30 bg-black/30 md:hidden" onClick={onToggle} />
      )}

      <aside
        className={cn(
          "flex h-full flex-col shrink-0 z-40 transition-all duration-300",
          "fixed md:relative",
          collapsed ? "-translate-x-full md:translate-x-0 md:w-0 md:overflow-hidden" : "translate-x-0 w-72",
        )}
        style={{
          background: "var(--bg-secondary)",
          borderRight: "1px solid var(--border-subtle)",
        }}
      >
        {/* Header */}
        <div className="flex items-center gap-3 px-4 py-4">
          <div
            className="flex h-9 w-9 items-center justify-center rounded-xl text-sm font-bold text-white"
            style={{
              background: "linear-gradient(135deg, #22c55e, #16a34a)",
              boxShadow: "0 0 16px rgba(34,197,94,0.25)",
            }}
          >
            <Brain className="h-4.5 w-4.5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold tracking-tight" style={{ color: "var(--text-primary)" }}>
              Rebanta Brain
            </p>
            <p className="flex items-center gap-1.5 text-[11px]" style={{ color: "var(--text-tertiary)" }}>
              <span
                className="inline-block h-1.5 w-1.5 rounded-full"
                style={{
                  background: online ? "var(--accent)" : "var(--danger)",
                  boxShadow: online ? "0 0 6px rgba(34,197,94,0.5)" : "0 0 6px rgba(239,68,68,0.5)",
                }}
              />
              {online ? "Online" : "Offline"}
            </p>
          </div>
          <button
            onClick={onToggle}
            className="flex h-8 w-8 items-center justify-center rounded-lg transition-colors md:hidden"
            style={{ color: "var(--text-tertiary)" }}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* New Chat Button */}
        <div className="flex items-center gap-2 px-3 pb-3">
          <button
            onClick={onNew}
            className="flex w-full items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium text-white transition-all"
            style={{
              background: "linear-gradient(135deg, #22c55e, #16a34a)",
              boxShadow: "0 2px 12px rgba(34,197,94,0.25)",
            }}
            onMouseEnter={(e) => (e.currentTarget.style.boxShadow = "0 4px 20px rgba(34,197,94,0.35)")}
            onMouseLeave={(e) => (e.currentTarget.style.boxShadow = "0 2px 12px rgba(34,197,94,0.25)")}
          >
            <Plus className="h-4 w-4" /> New Chat
          </button>
          <button
            onClick={handleReload}
            disabled={reloading}
            title="Reload engine (pick up new MCP / config)"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-all"
            style={{
              background: "var(--bg-tertiary)",
              color: reloading ? "var(--text-muted)" : "var(--text-secondary)",
              border: "1px solid var(--border-subtle)",
            }}
            onMouseEnter={(e) => !reloading && (e.currentTarget.style.background = "var(--bg-hover)")}
            onMouseLeave={(e) => !reloading && (e.currentTarget.style.background = "var(--bg-tertiary)")}
          >
            <RefreshCw className={cn("h-4 w-4", reloading && "animate-spin")} />
          </button>
        </div>

        {/* Workspace Switcher */}
        {scopes.length > 0 && (
          <div className="mx-3 mb-3">
            <select
              value={activeWorkspace || ""}
              onChange={(e) => handleSwitch(e.target.value)}
              disabled={switching}
              className="w-full rounded-xl px-3 py-2 text-xs font-medium transition-colors disabled:opacity-60"
              style={{
                background: "var(--bg-tertiary)",
                color: "var(--text-secondary)",
                border: "1px solid var(--border-subtle)",
              }}
            >
              {scopes.map((s) => (
                <option key={s} value={s}>
                  {s === "product" ? "Product (Global)" : s}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Sessions List */}
        <div className="min-h-0 flex-1 overflow-y-auto px-2.5 pb-2">
          {sessions.length === 0 ? (
            <p className="px-2 py-10 text-center text-xs" style={{ color: "var(--text-muted)" }}>
              No conversations yet
            </p>
          ) : (
            Object.entries(grouped).map(([label, items]) => (
              <div key={label} className="mb-3">
                <p
                  className="mb-1 px-2.5 text-[10px] font-semibold uppercase tracking-wider"
                  style={{ color: "var(--text-muted)" }}
                >
                  {label}
                </p>
                <div className="space-y-0.5">
                  {items.map((s) => (
                    <div
                      key={s.id}
                      onClick={() => onSelect(s.id)}
                      className={cn(
                        "group flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm transition-all",
                      )}
                      style={{
                        background: s.id === activeId ? "var(--accent-soft)" : "transparent",
                        color: s.id === activeId ? "var(--accent)" : "var(--text-secondary)",
                      }}
                      onMouseEnter={(e) => s.id !== activeId && (e.currentTarget.style.background = "var(--bg-hover)")}
                      onMouseLeave={(e) => s.id !== activeId && (e.currentTarget.style.background = "transparent")}
                    >
                      <MessageSquare
                        className="h-3.5 w-3.5 shrink-0"
                        style={{ color: s.id === activeId ? "var(--accent)" : "var(--text-muted)" }}
                      />
                      <span className="flex-1 truncate text-[13px]">{s.title || "Untitled"}</span>
                      <button
                        onClick={(e) => {
                          e.stopPropagation()
                          if (confirmId === s.id) {
                            onDelete(s.id)
                            setConfirmId(null)
                          } else {
                            setConfirmId(s.id)
                            setTimeout(() => setConfirmId(null), 2500)
                          }
                        }}
                        title={confirmId === s.id ? "Click again to confirm" : "Delete"}
                        className="hidden shrink-0 rounded-md p-1 transition-colors group-hover:flex"
                        style={{ color: confirmId === s.id ? "var(--danger)" : "var(--text-muted)" }}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      </aside>
    </>
  )
}

function groupByDate(sessions) {
  const now = new Date()
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const yesterday = new Date(today); yesterday.setDate(today.getDate() - 1)
  const weekAgo = new Date(today); weekAgo.setDate(today.getDate() - 7)

  const groups = { Today: [], Yesterday: [], "Last 7 Days": [], Earlier: [] }

  for (const s of sessions) {
    const d = new Date(s.updatedAt || s.createdAt || 0)
    if (d >= today) groups.Today.push(s)
    else if (d >= yesterday) groups.Yesterday.push(s)
    else if (d >= weekAgo) groups["Last 7 Days"].push(s)
    else groups.Earlier.push(s)
  }

  // Filter out empty groups
  return Object.fromEntries(Object.entries(groups).filter(([, v]) => v.length > 0))
}
