// Status words shown in the response area while the brain works.
//
// Deliberately generic words about *thinking*, never about operations — no tool
// names, file paths, or claims like "reading your knowledge base", which would
// be a lie on a turn that never touches it and would leak mechanics besides
// (see Voice & Progress Reporting in AGENTS.md).
//
// Cadence is driven by `thinkingFor` (fractional seconds since the turn went
// busy), which useBrain.js tracks — no timer of its own.

const WORDS = [
  "Thinking",
  "Pondering",
  "Considering",
  "Mulling it over",
  "Reflecting",
  "Deliberating",
  "Puzzling",
  "Percolating",
  "Ruminating",
  "Untangling",
  "Piecing it together",
  "Weighing it up",
  "Musing",
  "Synthesising",
  "Connecting the dots",
  "Distilling",
  "Working it out",
  "Contemplating",
]

// Brisk enough that a short answer still shows two or three words. At the old
// 2.6s a fast model replied before the first word ever changed.
const STEP_SECONDS = 1.3

export function pickThinkingWord(secondsElapsed = 0) {
  const step = Math.floor(Math.max(0, secondsElapsed) / STEP_SECONDS)
  return WORDS[step % WORDS.length]
}
