export function cn(...classes) {
  return classes.filter(Boolean).join(" ")
}

const NARRATION_PATTERNS = [
  /^let me\b/i,
  /^i need (to|a|the)\b/i,
  /^now (i'?m |i will |i'll |creating|registering|writing|setting|adding|updating|building|scaffolding|saving|reading|checking|verifying|fetching|organizing|preparing|initializing|starting|beginning)/i,
  /^(setting up|creating|registering|writing|scaffolding|reading|checking|verifying|organizing|preparing|initializing|starting|beginning|saving|adding|updating|processing|compiling|fetching|building|installing|generating|logging|opening|running|loading|refreshing|reviewing|inspecting|confirming|working on|getting ready|one moment|hang on)\b/i,
  /^all (indexes|directories|files|pages|data|setups?|content|sources)\b/i,
]

export function stripNarration(text) {
  if (!text) return text
  return String(text)
    .split(/\r?\n/)
    .filter((line) => {
      const t = line.trim()
      if (!t) return true
      if (t.length > 120) return true
      return !NARRATION_PATTERNS.some((re) => re.test(t))
    })
    .join("\n")
    .trim()
}

// Removes the connector-board wrapper the server prepends to user prompts, so
// stored messages render as exactly what the user typed.
const CONNECTOR_BOARD_RE = /^\[LIVE CONNECTOR BOARD[^\]]*\]\s*[\s\S]*?^\[USER PROMPT\]\s*/m

export function stripConnectorBoard(text) {
  if (!text) return text
  return String(text).replace(CONNECTOR_BOARD_RE, "").trim()
}
