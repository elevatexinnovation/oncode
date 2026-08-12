import { cn } from "../lib/utils"
import { WifiOff, Loader2 } from "lucide-react"

export function ConnectionBanner({ state }) {
  if (state === "online") return null

  const config = {
    booting: { icon: Loader2, text: "Getting things ready…", bg: "rgba(59,130,246,0.1)", border: "rgba(59,130,246,0.2)", color: "var(--info)", animate: true },
    connecting: { icon: Loader2, text: "Connecting…", bg: "rgba(245,158,11,0.1)", border: "rgba(245,158,11,0.2)", color: "var(--warning)", animate: true },
    offline: { icon: WifiOff, text: "Connection lost — reconnecting…", bg: "rgba(239,68,68,0.08)", border: "rgba(239,68,68,0.2)", color: "var(--danger)", animate: false },
  }

  const c = config[state] || config.offline
  const Icon = c.icon

  return (
    <div
      className="animate-slideDown flex items-center justify-center gap-2 px-4 py-2 text-xs font-medium"
      style={{ background: c.bg, borderBottom: `1px solid ${c.border}`, color: c.color }}
    >
      <Icon className={cn("h-3.5 w-3.5", c.animate && "animate-spin")} />
      {c.text}
    </div>
  )
}
