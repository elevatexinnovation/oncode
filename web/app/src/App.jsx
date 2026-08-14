import { useCallback, useEffect, useState } from "react"
import { Menu } from "lucide-react"
import { Sidebar } from "./features/workspace/Sidebar"
import { ConnectionBanner } from "./features/workspace/ConnectionBanner"
import { SplashScreen } from "./features/workspace/SplashScreen"
import { ProPanel } from "./features/workspace/ProPanel"
import { ChatHeader } from "./features/chat/ChatHeader"
import { ChatPanel } from "./features/chat/ChatPanel"
import { ConnectorsPanel } from "./features/connectors/ConnectorsPanel"
import { useBrain } from "./hooks/useBrain"
import { useConnectors } from "./hooks/useConnectors"

function greetingFor(date = new Date()) {
  const h = date.getHours()
  if (h < 5) return "Working late."
  if (h < 12) return "Good morning."
  if (h < 18) return "Good afternoon."
  return "Good evening."
}

export default function App() {
  const brain = useBrain()
  const {
    sessions, activeId, messages, pendingQuestions, busy, online, thinkingFor, models, model,
    connectionState, scopes, activeWorkspace, sidebarCollapsed, setSidebarCollapsed,
  } = brain

  const connectors = useConnectors(activeWorkspace, brain.setError)
  const [showSplash, setShowSplash] = useState(true)
  const [proOpen, setProOpen] = useState(false)

  useEffect(() => {
    if (connectionState !== "online" || !showSplash) return
    const t = setTimeout(() => setShowSplash(false), 500)
    return () => clearTimeout(t)
  }, [connectionState, showSplash])

  const send = useCallback(
    async (text) => {
      if (busy) return
      let id = activeId
      if (!id) {
        id = await brain.newSession()
        if (!id) return
        await new Promise((r) => setTimeout(r, 50))
      }
      brain.send(text)
    },
    [activeId, busy, brain],
  )

  const openConnectors = useCallback(() => connectors.setConnectorsOpen(true), [connectors])

  if (showSplash && connectionState !== "online") return <SplashScreen />

  return (
    <div
      className="flex h-[100dvh] w-screen overflow-hidden"
      style={{ background: "var(--bg-page)", color: "var(--text-body)" }}
    >
      <Sidebar
        sessions={sessions}
        activeId={activeId}
        onNew={() => brain.newSession()}
        onSelect={(id) => brain.loadSession(id)}
        onDelete={(id) => brain.removeSession(id)}
        collapsed={sidebarCollapsed}
        onToggle={() => setSidebarCollapsed(!sidebarCollapsed)}
        onReload={() => brain.reload()}
        scopes={scopes}
        activeWorkspace={activeWorkspace}
        onSwitchWorkspace={(name) => brain.selectWorkspace(name)}
      />

      <div className="relative flex min-h-0 min-w-0 flex-1 flex-col">
        {sidebarCollapsed && (
          <button
            onClick={() => setSidebarCollapsed(false)}
            aria-label="Open menu"
            className="absolute left-4 top-3 z-20 flex h-8 w-8 items-center justify-center rounded-[var(--radius-sm)] md:hidden"
            style={{ background: "var(--bg-raised)", color: "var(--text-muted)", border: "1px solid var(--line-soft)" }}
          >
            <Menu className="h-4 w-4" />
          </button>
        )}

        <ConnectionBanner state={connectionState} />

        {activeId && (
          <ChatHeader
            session={sessions.find((s) => s.id === activeId)}
            busy={busy}
            online={online}
          />
        )}

        <ChatPanel
          messages={messages}
          busy={busy}
          thinkingFor={thinkingFor}
          error={brain.error}
          onSend={send}
          onAbort={() => brain.abort()}
          pendingQuestions={pendingQuestions}
          onAnswer={(requestID, answers) => brain.answerPending(requestID, answers)}
          greeting={greetingFor()}
          onOpenConnectors={openConnectors}
          onOpenPro={() => setProOpen(true)}
          models={models}
          model={model}
          onModelChange={brain.setModel}
        />
      </div>

      <ConnectorsPanel
        open={connectors.connectorsOpen}
        onClose={() => connectors.setConnectorsOpen(false)}
        activeWorkspace={activeWorkspace}
        connectors={connectors.connectors}
        catalog={connectors.connectorCatalog}
        loading={connectors.connectorsLoading}
        onConnectDrive={connectors.addDriveConnector}
        onConnectGmail={connectors.addGmailConnector}
        onSignInGoogle={connectors.signInGoogle}
        onConnectDatabase={connectors.addDatabaseConnector}
        onInspectOpenApi={connectors.inspectOpenApiSpec}
        onCreateOpenApi={connectors.addOpenApiConnector}
        onRemove={connectors.deleteConnector}
      />

      <ProPanel
        open={proOpen}
        onClose={() => setProOpen(false)}
      />
    </div>
  )
}
