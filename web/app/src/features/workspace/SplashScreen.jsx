export function SplashScreen() {
  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-5"
      style={{ background: "var(--bg-page)" }}
    >
      <div className="flex flex-col items-center gap-3 animate-riseIn">
        <img
          src="/trinetralogo.png"
          alt="Trinetra logo"
          className="h-14 w-14 rounded-full object-cover"
          style={{ boxShadow: "var(--shadow-sm), inset 0 0 0 2px var(--bg-page), inset 0 0 0 3px var(--line-soft)" }}
        />
        <span
          className="text-[26px] leading-none tracking-[-0.01em]"
          style={{ fontFamily: "var(--font-serif)", color: "var(--text-strong)" }}
        >
          Trinetra
        </span>
      </div>

      <p className="text-[13px] animate-riseIn stagger-1" style={{ color: "var(--text-muted)" }}>
        Getting your knowledge ready…
      </p>

      <div className="flex gap-1.5 animate-riseIn stagger-2">
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className="h-1.5 w-1.5 rounded-full"
            style={{ background: "var(--accent)", animation: `breathe 1.4s ${i * 0.18}s ease-in-out infinite` }}
          />
        ))}
      </div>
    </div>
  )
}
