import { useState } from "react"
import { Plus, Trash2, X, RefreshCw, ChevronDown } from "lucide-react"
import { cn } from "../../shared/lib/utils"
import { IconButton } from "../../shared/ui"

/* A session's timestamps live under `time` as epoch millis — `time.updated` /
   `time.created`, not `updatedAt` / `createdAt`. Reading the camelCase names
   yields undefined, which dates every conversation to 1970 and buries it in
   "Earlier"; the camelCase fallbacks below are only there in case the shape
   changes again. Returns 0 when nothing usable is present. */
function sessionTime(s) {
  const t = s?.time || {}
  const v = t.updated ?? t.created ?? s?.updatedAt ?? s?.createdAt
  const n = typeof v === "string" ? Date.parse(v) : Number(v)
  return Number.isFinite(n) ? n : 0
}

function groupByDate(sessions) {
  const now = new Date()
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
  const yesterday = today - 864e5
  const weekAgo = today - 7 * 864e5

  const groups = { Today: [], Yesterday: [], "Previous 7 days": [], Earlier: [] }
  // Newest first, so a conversation you just started sits at the top.
  for (const s of [...sessions].sort((a, b) => sessionTime(b) - sessionTime(a))) {
    const t = sessionTime(s)
    if (t >= today) groups.Today.push(s)
    else if (t >= yesterday) groups.Yesterday.push(s)
    else if (t >= weekAgo) groups["Previous 7 days"].push(s)
    else groups.Earlier.push(s)
  }
  return Object.fromEntries(Object.entries(groups).filter(([, v]) => v.length > 0))
}

export function Sidebar({
  sessions, activeId, onNew, onSelect, onDelete, collapsed, onToggle, onReload,
  scopes, activeWorkspace, onSwitchWorkspace,
}) {
  const [confirmId, setConfirmId] = useState(null)
  const [reloading, setReloading] = useState(false)

  const grouped = groupByDate(sessions)

  const handleReload = async () => {
    if (reloading) return
    setReloading(true)
    try { await onReload() } finally { setTimeout(() => setReloading(false), 1800) }
  }

  return (
    <>
      {!collapsed && (
        <div className="fixed inset-0 z-30 md:hidden" style={{ background: "rgba(28,23,17,0.35)" }} onClick={onToggle} />
      )}

      <aside
        className={cn(
          "z-40 flex h-full shrink-0 flex-col transition-all duration-300",
          "fixed md:relative",
          collapsed ? "-translate-x-full md:translate-x-0 md:w-0 md:overflow-hidden" : "w-[272px] translate-x-0",
        )}
        style={{ background: "var(--bg-sunken)", borderRight: "1px solid var(--line-hairline)" }}
      >
        {/* Wordmark */}
        <div className="flex items-center gap-2.5 px-5 pt-5 pb-4">
          <img
            src="/trinetralogo.png"
            alt="Trinetra logo"
            className="h-6 w-6 shrink-0 rounded-full object-cover"
            style={{ boxShadow: "inset 0 0 0 1px var(--line-soft)" }}
          />
          <span
            className="text-[16px] leading-none tracking-[-0.01em]"
            style={{ fontFamily: "var(--font-serif)", color: "var(--text-strong)" }}
          >
            Trinetra
          </span>
          
          <div className="ml-auto md:hidden">
            <IconButton label="Close menu" onClick={onToggle}>
              <X className="h-4 w-4" />
            </IconButton>
          </div>
        </div>

        {/* Workspace */}
        {scopes.length > 0 && (
          <div className="px-3 pb-3">
            <div className="relative">
              <select
                value={activeWorkspace || ""}
                onChange={(e) => onSwitchWorkspace(e.target.value)}
                aria-label="Active workspace"
                className="w-full cursor-pointer appearance-none rounded-[var(--radius-sm)] px-3 py-2 pr-8 text-[13px] font-medium outline-none"
                style={{ background: "var(--bg-raised)", color: "var(--text-strong)", border: "1px solid var(--line-soft)" }}
              >
                {scopes.map((s) => (
                  <option key={s} value={s}>{s === "product" ? "Product (global)" : s}</option>
                ))}
              </select>
              <ChevronDown
                className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2"
                style={{ color: "var(--text-faint)" }}
              />
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="flex items-center gap-1.5 px-3 pb-3">
          <button
            onClick={onNew}
            className="flex flex-1 items-center gap-2 rounded-[var(--radius-sm)] px-3 py-2 text-[13px] font-medium transition-colors"
            style={{ background: "var(--accent)", color: "var(--accent-ink)", boxShadow: "var(--accent-glow)" }}
          >
            <Plus className="h-3.5 w-3.5" /> New conversation
          </button>
          <IconButton label="Reload engine" onClick={handleReload} disabled={reloading}>
            <RefreshCw className={cn("h-3.5 w-3.5", reloading && "animate-spin")} />
          </IconButton>
        </div>


        {/* Sessions */}
        <nav className="min-h-0 flex-1 overflow-y-auto px-2 pb-3">
          {sessions.length === 0 ? (
            <p className="px-3 py-10 text-center text-[12px]" style={{ color: "var(--text-faint)" }}>
              No conversations yet
            </p>
          ) : (
            Object.entries(grouped).map(([label, items]) => (
              <div key={label} className="mb-4">
                <p
                  className="mb-1 px-3 text-[10px] font-semibold uppercase tracking-[0.09em]"
                  style={{ color: "var(--text-faint)" }}
                >
                  {label}
                </p>
                {items.map((s) => {
                  const active = s.id === activeId
                  return (
                    <div
                      key={s.id}
                      onClick={() => onSelect(s.id)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => e.key === "Enter" && onSelect(s.id)}
                      className="group flex cursor-pointer items-center gap-2 rounded-[var(--radius-sm)] px-3 py-[7px] transition-colors"
                      style={{
                        background: active ? "var(--bg-active)" : "transparent",
                        color: active ? "var(--text-strong)" : "var(--text-muted)",
                      }}
                      onMouseEnter={(e) => !active && (e.currentTarget.style.background = "var(--bg-hover)")}
                      onMouseLeave={(e) => !active && (e.currentTarget.style.background = "transparent")}
                    >
                      <span className="flex-1 truncate text-[13px]">{s.title || "Untitled"}</span>
                      <button
                        onClick={(e) => {
                          e.stopPropagation()
                          if (confirmId === s.id) { onDelete(s.id); setConfirmId(null) }
                          else { setConfirmId(s.id); setTimeout(() => setConfirmId((c) => (c === s.id ? null : c)), 2500) }
                        }}
                        title={confirmId === s.id ? "Click again to confirm" : "Delete"}
                        aria-label="Delete conversation"
                        className="hidden shrink-0 rounded-[var(--radius-xs)] p-1 group-hover:block"
                        style={{ color: confirmId === s.id ? "var(--danger)" : "var(--text-faint)" }}
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  )
                })}
              </div>
            ))
          )}
        </nav>
      </aside>
    </>
  )
}
