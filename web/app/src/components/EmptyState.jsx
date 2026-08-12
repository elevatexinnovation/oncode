import { Brain, Database, Shield, BookOpen } from "lucide-react"

const suggestions = [
  { text: "What can you help me with?", icon: Brain },
  { text: "Create a workspace for a new client", icon: Database },
  { text: "How do you keep data isolated between workspaces?", icon: Shield },
  { text: "Summarize what's in my knowledge base", icon: BookOpen },
]

export function EmptyState({ onPick }) {
  return (
    <div className="flex h-full flex-col items-center justify-center px-4 py-12 relative">
      {/* Background gradient */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: "radial-gradient(ellipse 50% 40% at 50% 35%, rgba(34,197,94,0.06), transparent)",
        }}
      />

      <div className="relative flex flex-col items-center">
        {/* Logo */}
        <div
          className="flex h-14 w-14 items-center justify-center rounded-2xl text-white animate-float"
          style={{
            background: "linear-gradient(135deg, #22c55e, #16a34a)",
            boxShadow: "0 0 40px rgba(34,197,94,0.2), 0 8px 24px rgba(0,0,0,0.3)",
          }}
        >
          <Brain className="h-7 w-7" />
        </div>

        <h1
          className="mt-6 text-2xl font-semibold tracking-tight animate-slideUp"
          style={{ color: "var(--text-primary)" }}
        >
          Rebanta Brain
        </h1>
        <p
          className="mt-2 max-w-sm text-center text-sm leading-relaxed animate-slideUp stagger-1"
          style={{ color: "var(--text-tertiary)" }}
        >
          Your knowledge-base copilot. Ask me anything about your work.
        </p>

        {/* Suggestion Cards */}
        <div className="mt-10 flex w-full max-w-lg flex-col gap-2.5">
          {suggestions.map((s, i) => {
            const Icon = s.icon
            return (
              <button
                key={s.text}
                onClick={() => onPick(s.text)}
                className={`animate-slideUp stagger-${i + 1} group flex items-center gap-3 rounded-xl px-4 py-3.5 text-left transition-all`}
                style={{
                  background: "var(--bg-tertiary)",
                  border: "1px solid var(--border-subtle)",
                  color: "var(--text-secondary)",
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.borderColor = "rgba(34,197,94,0.3)"
                  e.currentTarget.style.background = "var(--bg-elevated)"
                  e.currentTarget.style.boxShadow = "0 0 20px rgba(34,197,94,0.06)"
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = "var(--border-subtle)"
                  e.currentTarget.style.background = "var(--bg-tertiary)"
                  e.currentTarget.style.boxShadow = "none"
                }}
              >
                <div
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors"
                  style={{ background: "var(--accent-soft)" }}
                >
                  <Icon className="h-4 w-4" style={{ color: "var(--accent)" }} />
                </div>
                <span className="text-sm">{s.text}</span>
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}
