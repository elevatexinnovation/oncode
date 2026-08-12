import { useCallback, useEffect, useRef, useState } from "react"
import { Menu } from "lucide-react"
import { Sidebar } from "./components/Sidebar"
import { Composer } from "./components/Composer"
import { Message } from "./components/Message"
import { EmptyState } from "./components/EmptyState"
import { QuestionCard } from "./components/QuestionCard"
import { ConnectionBanner } from "./components/ConnectionBanner"
import { SplashScreen } from "./components/SplashScreen"
import { ChatHeader } from "./components/ChatHeader"
import { useBrain } from "./hooks/useBrain"

export default function App() {
  const brain = useBrain()
  const {
    sessions, activeId, messages, pendingQuestions, busy, online, mcp,
    connectionState, workspaces, scopes, activeWorkspace,
    sidebarCollapsed, setSidebarCollapsed,
  } = brain

  const [showSplash, setShowSplash] = useState(true)

  // Hide splash once engine is online
  useEffect(() => {
    if (connectionState === "online" && showSplash) {
      const t = setTimeout(() => setShowSplash(false), 600)
      return () => clearTimeout(t)
    }
  }, [connectionState, showSplash])

  const send = useCallback(
    async (text) => {
      if (busy) return
      let id = activeId
      if (!id) id = await brain.newSession()
      if (!id) return
      if (id !== activeId) {
        await new Promise((r) => setTimeout(r, 50))
      }
      brain.send(text)
    },
    [activeId, busy, brain],
  )

  const activeSession = sessions.find((s) => s.id === activeId)

  if (showSplash && connectionState !== "online") {
    return <SplashScreen />
  }

  return (
    <div className="flex h-[100dvh] w-screen overflow-hidden" style={{ background: "var(--bg-primary)", color: "var(--text-primary)" }}>
      <Sidebar
        sessions={sessions}
        activeId={activeId}
        online={online}
        onNew={() => brain.newSession()}
        onSelect={(id) => brain.loadSession(id)}
        onDelete={(id) => brain.removeSession(id)}
        collapsed={sidebarCollapsed}
        onToggle={() => setSidebarCollapsed(!sidebarCollapsed)}
        onReload={() => brain.reload()}
        workspaces={workspaces}
        scopes={scopes}
        activeWorkspace={activeWorkspace}
        onSwitchWorkspace={(name) => brain.selectWorkspace(name)}
      />
      <div className="relative flex min-h-0 min-w-0 flex-1 flex-col">
        {/* Mobile menu button */}
        {sidebarCollapsed && (
          <button
            onClick={() => setSidebarCollapsed(false)}
            className="absolute left-4 top-3.5 z-20 flex h-8 w-8 items-center justify-center rounded-lg transition-colors md:hidden"
            style={{ background: "var(--bg-tertiary)", color: "var(--text-secondary)", border: "1px solid var(--border-subtle)" }}
          >
            <Menu className="h-4 w-4" />
          </button>
        )}

        {/* Connection banner */}
        <ConnectionBanner state={connectionState} />

        {/* Chat header */}
        {activeId && (
          <ChatHeader
            session={activeSession}
            busy={busy}
            online={online}
            mcp={mcp}
            onAbort={() => brain.abort()}
          />
        )}

        {/* Chat content */}
        <ChatPanel
          messages={messages}
          busy={busy}
          error={brain.error}
          onSend={send}
          pendingQuestions={pendingQuestions}
          onAnswer={(requestID, answers) => brain.answerPending(requestID, answers)}
        />
      </div>
    </div>
  )
}

function ChatPanel({ messages, busy, error, onSend, pendingQuestions, onAnswer }) {
  const scrollRef = useRef(null)
  const [showError, setShowError] = useState(false)

  // Collapse consecutive assistant messages into one bubble: the model emits a
  // new assistant message per tool call with a status line in each. Only the
  // last message of a run carries the real answer — the rest is internal
  // narration and must not reach the client.
  const visible = []
  for (const m of messages) {
    if (m.role === "assistant") {
      const last = visible[visible.length - 1]
      if (last && last.role === "assistant") {
        visible[visible.length - 1] = m
      } else {
        visible.push(m)
      }
    } else {
      visible.push(m)
    }
  }

  useEffect(() => {
    const el = scrollRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [messages])

  useEffect(() => {
    if (error) {
      setShowError(true)
      const t = setTimeout(() => setShowError(false), 5000)
      return () => clearTimeout(t)
    }
  }, [error])

  const isEmpty = messages.length === 0

  return (
    <div className="relative flex min-h-0 min-w-0 flex-1 flex-col">
      <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto">
        {isEmpty ? (
          <EmptyState onPick={onSend} />
        ) : (
          <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-8 sm:px-6">
            {visible.map((m) => (
              <Message key={m.id} message={m} />
            ))}
          </div>
        )}
      </div>

      {/* Error toast */}
      {showError && error && (
        <div
          className="absolute left-1/2 top-4 z-20 -translate-x-1/2 rounded-xl px-4 py-2.5 text-sm animate-slideDown"
          style={{
            background: "rgba(239,68,68,0.1)",
            color: "var(--danger)",
            border: "1px solid rgba(239,68,68,0.2)",
            backdropFilter: "blur(8px)",
          }}
        >
          {error}
        </div>
      )}

      {/* Pending questions */}
      {pendingQuestions.length > 0 && (
        <div className="mx-auto w-full max-w-3xl px-6 pb-2">
          {pendingQuestions.map((q) => (
            <QuestionCard key={q.id} question={q} onAnswer={(answers) => onAnswer(q.id, answers)} />
          ))}
        </div>
      )}

      {/* Thinking indicator */}
      {busy && (
        <div className="mx-auto mb-2 flex w-full max-w-3xl items-center gap-2 px-4 sm:px-6">
          <span className="h-2 w-2 rounded-full animate-pulse" style={{ background: "var(--accent)" }} />
          <span className="text-xs" style={{ color: "var(--text-tertiary)" }}>
            Rebanta is thinking…
          </span>
        </div>
      )}

      <Composer onSend={onSend} busy={busy} />
    </div>
  )
}
