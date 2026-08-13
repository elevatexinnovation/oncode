import { X } from "lucide-react"
import { cn } from "../lib/utils"

/* Shared primitives. Every colour comes from a token in index.css — no literal
   hex values below, so the whole app re-themes from that one file. */

export function Spinner({ className }) {
  return (
    <span
      className={cn("inline-block animate-spin rounded-full border-[1.5px] border-current border-t-transparent", className)}
      style={{ width: "0.875em", height: "0.875em" }}
      aria-hidden="true"
    />
  )
}

export function Button({ variant = "primary", size = "md", className, children, ...props }) {
  const sizes = {
    sm: "px-3 py-1.5 text-xs gap-1.5",
    md: "px-4 py-2 text-sm gap-2",
    lg: "px-5 py-2.5 text-sm gap-2",
  }
  const variants = {
    primary: {
      background: "var(--accent)",
      color: "var(--accent-ink)",
      border: "1px solid transparent",
      boxShadow: "var(--accent-glow)", // `none` on light; a neon halo on dark
    },
    secondary: { background: "var(--bg-raised)", color: "var(--text-body)", border: "1px solid var(--line-soft)" },
    ghost: { background: "transparent", color: "var(--text-muted)", border: "1px solid transparent" },
    danger: { background: "var(--danger-wash)", color: "var(--danger)", border: "1px solid var(--danger-edge)" },
  }
  return (
    <button
      className={cn(
        "inline-flex items-center justify-center rounded-[var(--radius-sm)] font-medium transition-all",
        "disabled:cursor-not-allowed disabled:opacity-45",
        sizes[size],
        className,
      )}
      style={variants[variant]}
      {...props}
    >
      {children}
    </button>
  )
}

export function IconButton({ label, className, children, ...props }) {
  return (
    <button
      aria-label={label}
      title={label}
      className={cn(
        "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--radius-sm)] transition-colors",
        "hover:[background:var(--bg-hover)] disabled:opacity-45",
        className,
      )}
      style={{ color: "var(--text-muted)" }}
      {...props}
    >
      {children}
    </button>
  )
}

export function Field({ label, hint, value, onChange, ...props }) {
  return (
    <label className="block">
      {label && (
        <span className="mb-1.5 block text-[12px] font-medium" style={{ color: "var(--text-body)" }}>
          {label}
        </span>
      )}
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-[var(--radius-sm)] px-3 py-2 text-sm outline-none transition-colors"
        style={{
          background: "var(--bg-page)",
          border: "1px solid var(--line-soft)",
          color: "var(--text-strong)",
        }}
        {...props}
      />
      {hint && (
        <span className="mt-1 block text-[11px]" style={{ color: "var(--text-faint)" }}>
          {hint}
        </span>
      )}
    </label>
  )
}

export function Modal({ open, onClose, title, subtitle, lead, width = "42rem", children }) {
  if (!open) return null
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 animate-fadeIn"
      style={{ background: "rgba(8, 12, 7, 0.5)", backdropFilter: "blur(3px)" }}
      onClick={onClose}
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="flex max-h-[86vh] w-full flex-col overflow-hidden rounded-[var(--radius-lg)] animate-scaleIn"
        style={{
          maxWidth: width,
          background: "var(--bg-surface)",
          border: "1px solid var(--line-soft)",
          boxShadow: "var(--shadow-lg)",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <header
          className="flex items-start gap-3 px-6 py-5"
          style={{ borderBottom: "1px solid var(--line-hairline)" }}
        >
          {lead}
          <div className="min-w-0 flex-1">
            <h2 className="text-[17px] leading-tight" style={{ fontFamily: "var(--font-serif)", color: "var(--text-strong)" }}>
              {title}
            </h2>
            {subtitle && (
              <p className="mt-0.5 text-[12px]" style={{ color: "var(--text-muted)" }}>
                {subtitle}
              </p>
            )}
          </div>
          <IconButton label="Close" onClick={onClose}>
            <X className="h-4 w-4" />
          </IconButton>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5">{children}</div>
      </div>
    </div>
  )
}

export function Notice({ tone = "danger", children }) {
  const tones = {
    danger: { background: "var(--danger-wash)", color: "var(--danger)", border: "1px solid var(--danger-edge)" },
    accent: { background: "var(--accent-wash)", color: "var(--accent-text)", border: "1px solid var(--accent-edge)" },
  }
  return (
    <div className="rounded-[var(--radius-sm)] px-3 py-2.5 text-[12px] leading-relaxed" style={tones[tone]}>
      {children}
    </div>
  )
}
