import { Bot, User, Copy, Check } from "lucide-react"
import { useState } from "react"
import { Markdown } from "./Markdown"
import { stripNarration } from "../lib/utils"

function Cursor() {
  return (
    <span
      className="ml-0.5 inline-block h-4 w-[6px] animate-pulse rounded-sm align-text-bottom"
      style={{ background: "var(--accent)" }}
    />
  )
}

function CopyButton({ text }) {
  const [copied, setCopied] = useState(false)
  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {}
  }
  return (
    <button
      onClick={handleCopy}
      className="opacity-0 group-hover:opacity-100 transition-opacity rounded-md p-1"
      style={{ color: copied ? "var(--accent)" : "var(--text-muted)" }}
      title="Copy message"
    >
      {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
    </button>
  )
}

export function Message({ message }) {
  const isUser = message.role === "user"
  const isStreaming = !message.done && message.role === "assistant"

  const textParts = message.parts.filter((p) => p.type === "text")
  const rawAnswer = isUser
    ? textParts.map((p) => p.text || "").join("\n\n")
    : textParts.length
      ? textParts[textParts.length - 1].text || ""
      : ""
  const answer = isUser ? rawAnswer : stripNarration(rawAnswer)

  const hasText = answer.trim()

  // A finished turn with nothing user-facing (no answer) is dropped entirely —
  // background work (reasoning, tool calls) is never shown in the chat.
  if (!isUser && !isStreaming && !hasText) return null

  return (
    <div className={`flex w-full gap-3 animate-slideUp ${isUser ? "justify-end" : ""}`}>
      {!isUser && (
        <div
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl"
          style={{
            background: "var(--accent-soft)",
            border: "1px solid rgba(34,197,94,0.15)",
          }}
        >
          <Bot className="h-4 w-4" style={{ color: "var(--accent)" }} />
        </div>
      )}

      <div
        className={`group flex flex-col gap-1 ${isUser ? "max-w-[80%] items-end" : "min-w-0 max-w-full items-start"}`}
      >
        {/* Text content */}
        <div className={`relative flex flex-col gap-2 ${isUser ? "items-end" : "items-start"}`}>
          <div className="min-w-0">
            <div
              className="text-[14.5px] leading-relaxed rounded-2xl break-words"
              style={
                isUser
                  ? {
                      background: "linear-gradient(135deg, #22c55e, #16a34a)",
                      color: "#fff",
                      padding: "10px 16px",
                      borderBottomRightRadius: "6px",
                      boxShadow: "0 2px 12px rgba(34,197,94,0.2)",
                    }
                  : { color: "var(--text-primary)" }
              }
            >
              {answer.trim() ? (
                <div className="min-w-0">
                  {isUser ? answer : <Markdown>{answer}</Markdown>}
                  {isStreaming && <Cursor />}
                </div>
              ) : isStreaming ? (
                <div className="flex items-center gap-2 py-1">
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ background: "var(--accent)", animation: "dotBounce1 1.2s infinite" }}
                  />
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ background: "var(--accent)", animation: "dotBounce1 1.2s 0.15s infinite" }}
                  />
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ background: "var(--accent)", animation: "dotBounce1 1.2s 0.3s infinite" }}
                  />
                </div>
              ) : null}
            </div>
          </div>

          {/* Copy button for assistant messages */}
          {!isUser && answer.trim() && !isStreaming && (
            <div className="absolute -bottom-1 right-0 translate-y-full pt-1">
              <CopyButton text={answer} />
            </div>
          )}
        </div>
      </div>

      {isUser && (
        <div
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl"
          style={{ background: "var(--bg-elevated)", border: "1px solid var(--border-default)" }}
        >
          <User className="h-4 w-4" style={{ color: "var(--text-secondary)" }} />
        </div>
      )}
    </div>
  )
}
