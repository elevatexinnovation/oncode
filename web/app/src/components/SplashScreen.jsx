import { Brain } from "lucide-react"

export function SplashScreen() {
  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center"
      style={{ background: "var(--bg-primary)" }}
    >
      {/* Gradient background */}
      <div
        className="absolute inset-0 opacity-40"
        style={{
          background: "radial-gradient(ellipse 60% 50% at 50% 40%, rgba(22,163,74,0.12), transparent)",
        }}
      />

      <div className="relative flex flex-col items-center gap-6">
        {/* Animated logo */}
        <div className="relative">
          <div
            className="flex h-16 w-16 items-center justify-center rounded-2xl animate-float"
            style={{
              background: "linear-gradient(135deg, #22c55e, #16a34a)",
              boxShadow: "0 0 40px rgba(22,163,74,0.2), 0 8px 32px rgba(0,0,0,0.1)",
            }}
          >
            <Brain className="h-8 w-8 text-white" />
          </div>
          <div className="absolute inset-0 rounded-2xl animate-pulseRing" />
        </div>

        {/* Text */}
        <div className="flex flex-col items-center gap-2">
          <h1
            className="text-xl font-semibold tracking-tight"
            style={{ color: "var(--text-primary)" }}
          >
            Rebanta Brain
          </h1>
          <p className="text-sm" style={{ color: "var(--text-tertiary)" }}>
            Starting knowledge engine...
          </p>
        </div>

        {/* Loading bar */}
        <div
          className="h-1 w-48 overflow-hidden rounded-full"
          style={{ background: "var(--bg-elevated)" }}
        >
          <div
            className="h-full rounded-full"
            style={{
              width: "40%",
              background: "linear-gradient(90deg, #22c55e, #16a34a)",
              animation: "shimmer 1.8s ease-in-out infinite",
              backgroundSize: "200% 100%",
            }}
          />
        </div>
      </div>
    </div>
  )
}
