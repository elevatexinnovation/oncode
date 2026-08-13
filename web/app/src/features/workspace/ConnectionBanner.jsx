import { Spinner } from "../../shared/ui"

// Booting and reconnecting are progress, not warnings — they read muted so
// they don't compete with the amber accent or imply something is wrong.
const STATES = {
  booting: { text: "Waking up…", tone: "var(--text-muted)", spin: true },
  connecting: { text: "Reconnecting…", tone: "var(--text-muted)", spin: true },
  offline: { text: "Connection lost — retrying", tone: "var(--danger)", spin: false },
}

export function ConnectionBanner({ state }) {
  if (state === "online") return null
  const c = STATES[state] || STATES.offline

  return (
    <div
      className="flex items-center justify-center gap-2 px-4 py-1.5 text-[11.5px] font-medium animate-dropIn"
      style={{ background: "var(--bg-raised)", borderBottom: "1px solid var(--line-hairline)", color: c.tone }}
    >
      {c.spin ? (
        <Spinner />
      ) : (
        <span className="inline-block h-1.5 w-1.5 rounded-full" style={{ background: c.tone }} />
      )}
      {c.text}
    </div>
  )
}
