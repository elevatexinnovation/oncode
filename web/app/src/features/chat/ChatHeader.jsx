export function ChatHeader({ session, busy, online }) {
  // Connectors are reached from the composer's "+" only — one entry point.
  // The working state lives in the response area (see ThinkingIndicator), so
  // this header carries just the conversation title and reachability.
  const status = online
    ? { label: busy ? "Working" : "Ready", tone: "var(--ok)" }
    : { label: "Offline", tone: "var(--danger)" }

  return (
    <header
      className="flex items-center gap-3 px-5 py-3 sm:px-8"
      style={{ borderBottom: "1px solid var(--line-hairline)", background: "var(--bg-page)" }}
    >
      <div className="min-w-0 flex-1">
        <h2 className="truncate text-[13.5px] font-medium" style={{ color: "var(--text-strong)" }}>
          {session?.title || "New conversation"}
        </h2>
      </div>

      <span className="flex shrink-0 items-center gap-1.5 text-[11.5px]" style={{ color: "var(--text-muted)" }}>
        <span
          className="inline-block h-1.5 w-1.5 rounded-full"
          style={{ background: status.tone, animation: busy ? "breathe 1.4s ease-in-out infinite" : "none" }}
        />
        {status.label}
      </span>
    </header>
  )
}
