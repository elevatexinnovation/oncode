import { useState } from "react"
import { Copy, Check } from "lucide-react"
import { Markdown } from "./Markdown"
import { stripNarration, stripConnectorBoard } from "../../shared/lib/utils"
import { ThinkingIndicator } from "./ThinkingIndicator"

function Caret() {
  return (
    <span
      className="ml-0.5 inline-block h-[1em] w-[2px] align-text-bottom"
      style={{ background: "var(--accent)", animation: "caretPulse 1s steps(2) infinite" }}
    />
  )
}

function CopyButton({ text }) {
  const [copied, setCopied] = useState(false)
  return (
    <button
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text)
          setCopied(true)
          setTimeout(() => setCopied(false), 1800)
        } catch { /* clipboard unavailable */ }
      }}
      className="inline-flex items-center gap-1 rounded-[var(--radius-xs)] px-1.5 py-1 text-[11px] opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100"
      style={{ color: copied ? "var(--accent-text)" : "var(--text-faint)" }}
      title="Copy"
    >
      {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
      {copied ? "Copied" : "Copy"}
    </button>
  )
}

export function Message({ message, thinkingFor = 0 }) {
  const isUser = message.role === "user"
  const isStreaming = !message.done && message.role === "assistant"
  const hasTools = message.parts.some((p) => p.type === "tool")

  // A turn that drove tool calls is working narration (reading sources, writing
  // pages, updating indexes) — never the user-facing answer. Hide it even while
  // streaming so compilation internals never reach the transcript.
  if (!isUser && hasTools) return null

  const textParts = message.parts.filter((p) => p.type === "text")
  const raw = isUser
    ? textParts.map((p) => p.text || "").join("\n\n")
    : textParts.length
      ? textParts[textParts.length - 1].text || ""
      : ""
  const answer = isUser ? stripConnectorBoard(raw) : stripNarration(raw)
  const hasText = answer.trim()

  // A finished assistant turn with nothing user-facing is dropped: background
  // work never reaches the transcript.
  if (!isUser && !isStreaming && !hasText) return null

  if (isUser) {
    return (
      <div className="flex w-full justify-end animate-riseIn">
        <div
          className="max-w-[82%] rounded-[var(--radius-lg)] px-4 py-2.5 text-[14.5px] leading-relaxed break-words"
          style={{
            background: "var(--bg-raised)",
            color: "var(--text-strong)",
            border: "1px solid var(--line-hairline)",
            borderBottomRightRadius: "var(--radius-xs)",
          }}
        >
          {answer}
        </div>
      </div>
    )
  }

  return (
    <div className="group flex w-full gap-2.5 animate-riseIn">
      <img
        src="/trinetralogo.png"
        alt="Trinetra"
        className="mt-0.5 h-6 w-6 shrink-0 self-start rounded-full object-cover"
        style={{ boxShadow: "inset 0 0 0 1px var(--line-soft)" }}
      />
      <div className="min-w-0 max-w-full flex-1">
        <div className="text-[15px] leading-[1.72] break-words" style={{ color: "var(--text-body)" }}>
          {hasText ? (
            <>
              <Markdown>{answer}</Markdown>
              {isStreaming && <Caret />}
            </>
          ) : (
            <ThinkingIndicator seconds={thinkingFor} />
          )}
        </div>
        {hasText && !isStreaming && (
          <div className="mt-1.5">
            <CopyButton text={answer} />
          </div>
        )}
      </div>
    </div>
  )
}
