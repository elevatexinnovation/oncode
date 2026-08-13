const PROMPTS = [
  "What do you know about my business?",
  "Summarise what's in my knowledge base",
  "What changed in my documents recently?",
  "Draft a brief from my latest sources",
]

export function EmptyState({ onPick, greeting = "Good to see you." }) {
  return (
    <div className="flex h-full flex-col items-center justify-center px-6 py-16">
      <div className="w-full max-w-xl">
        <h1
          className="text-[34px] leading-[1.15] tracking-[-0.01em] animate-riseIn"
          style={{ fontFamily: "var(--font-serif)", color: "var(--text-strong)" }}
        >
          {greeting}
        </h1>
        <p
          className="mt-3 text-[15px] leading-relaxed animate-riseIn stagger-1"
          style={{ color: "var(--text-muted)" }}
        >
          Bring me your material, or just ask about your work.
        </p>

        <div className="mt-10 flex flex-col animate-riseIn stagger-2" style={{ borderTop: "1px solid var(--line-hairline)" }}>
          {PROMPTS.map((text) => (
            <button
              key={text}
              onClick={() => onPick(text)}
              className="group flex items-center justify-between gap-4 px-1 py-3.5 text-left transition-colors"
              style={{ borderBottom: "1px solid var(--line-hairline)", color: "var(--text-body)" }}
              onMouseEnter={(e) => (e.currentTarget.style.color = "var(--accent-text)")}
              onMouseLeave={(e) => (e.currentTarget.style.color = "var(--text-body)")}
            >
              <span className="text-[14.5px]">{text}</span>
              <span
                className="shrink-0 text-[15px] opacity-0 transition-opacity group-hover:opacity-100"
                aria-hidden="true"
              >
                →
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
