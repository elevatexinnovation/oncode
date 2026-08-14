import { useEffect, useRef, useState } from "react"
import { Message } from "./Message"
import { Composer } from "./Composer"
import { EmptyState } from "./EmptyState"
import { QuestionCard } from "./QuestionCard"
import { ThinkingIndicator } from "./ThinkingIndicator"

/* The model emits a new assistant message per tool call, each carrying its own
   status line; only the last one holds the real answer. Collapse consecutive
   assistant messages so internal narration never reaches the transcript. */
function collapse(messages) {
  const out = []
  for (const m of messages) {
    const last = out[out.length - 1]
    if (m.role === "assistant" && last?.role === "assistant") out[out.length - 1] = m
    else out.push(m)
  }
  return out
}

export function ChatPanel({
  messages, busy, thinkingFor = 0, error, onSend, onAbort,
  pendingQuestions, onAnswer, greeting, onOpenConnectors, onOpenPro,
  models, model, onModelChange,
}) {
  const scrollRef = useRef(null)
  const [showError, setShowError] = useState(false)

  const visible = collapse(messages)

  useEffect(() => {
    const el = scrollRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [messages])

  useEffect(() => {
    if (!error) return
    setShowError(true)
    const t = setTimeout(() => setShowError(false), 5000)
    return () => clearTimeout(t)
  }, [error])

  return (
    <div className="relative flex min-h-0 min-w-0 flex-1 flex-col">
      <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto">
        {messages.length === 0 ? (
          <EmptyState
            onPick={onSend}
            greeting={greeting}
          />
        ) : (
          <div className="mx-auto flex w-full max-w-3xl flex-col gap-7 px-4 py-9 sm:px-6">
            {visible.map((m) => (
              <Message key={m.id} message={m} thinkingFor={thinkingFor} />
            ))}
            {/* Between sending and the first stream event there is no assistant
                message yet, so nothing above would render the wait. */}
            {busy && visible[visible.length - 1]?.role !== "assistant" && (
              <ThinkingIndicator seconds={thinkingFor} />
            )}
          </div>
        )}
      </div>

      {showError && error && (
        <div
          className="absolute left-1/2 top-4 z-20 -translate-x-1/2 rounded-[var(--radius-sm)] px-3.5 py-2 text-[12px] animate-dropIn"
          style={{
            background: "var(--danger-wash)",
            color: "var(--danger)",
            border: "1px solid var(--danger-edge)",
            backdropFilter: "blur(6px)",
          }}
        >
          {error}
        </div>
      )}

      {pendingQuestions.length > 0 && (
        <div className="mx-auto w-full max-w-3xl px-4 pb-1 sm:px-6">
          {pendingQuestions.map((q) => (
            <QuestionCard key={q.id} question={q} onAnswer={(answers) => onAnswer(q.id, answers)} />
          ))}
        </div>
      )}

      <Composer
        onSend={onSend}
        onAbort={onAbort}
        busy={busy}
        onOpenConnectors={onOpenConnectors}
        onOpenPro={onOpenPro}
        models={models}
        model={model}
        onModelChange={onModelChange}
      />
    </div>
  )
}
