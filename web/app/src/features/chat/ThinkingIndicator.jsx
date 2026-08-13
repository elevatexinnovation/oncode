import { pickThinkingWord } from "./thinkingWords"

/* The waiting state, shown where the answer will appear rather than in a corner
   — it's the first place the reader looks, so the pause reads as the brain
   working instead of the interface hanging.
   Used in two places: standalone in ChatPanel for the gap between sending and
   the first stream event, and inside a streaming Message that has no text yet. */
export function ThinkingIndicator({ seconds = 0 }) {
  return (
    <p
      className="thinking-shimmer py-1 text-[15px] leading-[1.72] select-none"
      // Polite + only re-announced on change, so a screen reader reports the
      // status without the shimmer re-reading it continuously.
      role="status"
      aria-live="polite"
    >
      {pickThinkingWord(seconds)}…
    </p>
  )
}
