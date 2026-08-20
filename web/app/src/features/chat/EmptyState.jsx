const PROMPTS = [
  "What do you know about my business?",
  "Summarise what's in my knowledge base",
  "Draft a brief from my latest sources",
]

export function EmptyState({ onPick, greeting = "Good to see you." }) {
  return (
    <div className="flex h-full flex-col items-center justify-center px-6 py-12">
      <div className="flex w-full max-w-xl flex-col items-center text-center">
        {/* App-icon mark: a perfect circle with a hairline ring around it. The
            ring sits on the edge of the circle (inset shadow) so it reads as
            a frame on the logo itself, not a separate plate behind it. */}
        <img
          src="/trinetralogo.png"
          alt=""
          aria-hidden="true"
          width={144}
          height={144}
          className="block h-36 w-36 rounded-full object-cover animate-riseIn"
          style={{
            boxShadow:
              "var(--shadow-md), inset 0 0 0 2px var(--bg-page), inset 0 0 0 3px var(--line-soft)",
          }}
        />

        <h1
          className="mt-7 text-[34px] leading-[1.15] tracking-[-0.01em] animate-riseIn stagger-1"
          style={{ fontFamily: "var(--font-serif)", color: "var(--text-strong)" }}
        >
          {greeting}
        </h1>
        <p
          className="mt-2.5 text-[15px] leading-relaxed animate-riseIn stagger-2"
          style={{ color: "var(--text-muted)" }}
        >
          Bring me your material, or just ask about your work.
        </p>

        <div
          className="mt-8 flex w-full max-w-md flex-col text-left animate-riseIn stagger-3"
          style={{ borderTop: "1px solid var(--line-hairline)" }}
        >
          <p
            className="mt-4 mb-1 px-1 text-[10.5px] font-semibold uppercase tracking-[0.09em]"
            style={{ color: "var(--text-faint)" }}
          >
            Or try
          </p>
          {PROMPTS.map((text) => (
            <button
              key={text}
              onClick={() => onPick(text)}
              className="group flex items-center justify-between gap-4 px-1 py-2.5 text-left transition-colors"
              style={{ borderBottom: "1px solid var(--line-hairline)", color: "var(--text-body)" }}
              onMouseEnter={(e) => (e.currentTarget.style.color = "var(--accent-text)")}
              onMouseLeave={(e) => (e.currentTarget.style.color = "var(--text-body)")}
            >
              <span className="text-[14px]">{text}</span>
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
