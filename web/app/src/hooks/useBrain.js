import { useCallback, useEffect, useRef, useState } from "react"
import {
  abortSession,
  answerQuestion,
  autoTitle,
  createSession,
  deleteSession,
  getMcp,
  getMessages,
  listQuestions,
  listSessions,
  listWorkspaces,
  openEventStream,
  reloadEngine,
  renameSession,
  sendMessage,
  switchWorkspace,
} from "../shared/api/client"

export function useBrain() {
  const [sessions, setSessions] = useState([])
  const [activeId, setActiveId] = useState(null)
  const [messages, setMessages] = useState([])
  const [pendingQuestions, setPendingQuestions] = useState([])
  const [busy, setBusy] = useState(false)
  const [online, setOnline] = useState(false)
  const [error, setError] = useState(null)
  const [mcp, setMcp] = useState({})
  const [models, setModels] = useState([])
  // The chosen model survives a reload — otherwise the auto-pick below silently
  // reverts a deliberate choice every refresh.
  const [model, setModelState] = useState(
    () => (typeof localStorage !== "undefined" && localStorage.getItem("trinetra.model")) || "",
  )
  const setModel = useCallback((id) => {
    setModelState(id)
    try { localStorage.setItem("trinetra.model", id) } catch { /* private mode */ }
  }, [])
  const [thinkingFor, setThinkingFor] = useState(0)
  const [connectionState, setConnectionState] = useState("booting") // booting | connecting | online | offline
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [workspaces, setWorkspaces] = useState([])
  const [scopes, setScopes] = useState([])
  const [activeWorkspace, setActiveWorkspace] = useState(null)

  const esRef = useRef(null)
  const sessionsRef = useRef(sessions)
  sessionsRef.current = sessions
  const activeIdRef = useRef(null)
  activeIdRef.current = activeId
  const busyRef = useRef(false)
  busyRef.current = busy
  const messagesRef = useRef(messages)
  messagesRef.current = messages
  const roleMap = useRef(new Map())
  const modelRef = useRef(model)
  modelRef.current = model
  // Set below, once refreshWorkspaces exists; lets handleEvent call it without
  // taking it as a dependency (which would re-subscribe the event stream).
  const refreshWorkspacesRef = useRef(null)

  const applyPart = useCallback((activeId, evt) => {
    const props = evt.properties || {}
    const sessionID = props.sessionID || props.part?.sessionID
    if (!sessionID || sessionID !== activeId) return
    const isStreaming = evt.type === "message.part.delta"

    let part
    if (props.part) {
      part = props.part
    } else if (isStreaming) {
      part = {
        id: props.partID,
        messageID: props.messageID,
        sessionID: props.sessionID,
        type: "text",
      }
    } else {
      return
    }
    const delta = props.delta

    setMessages((prev) => {
      let target = prev.find((m) => m.id === part.messageID)
      let next
      if (!target) {
        const role = roleMap.current.get(part.messageID) || "assistant"
        target = {
          id: part.messageID,
          role,
          parts: [],
          done: false,
        }
        next = [...prev, target]
      } else {
        next = [...prev]
      }
      const idx = next.indexOf(target)
      const parts = [...target.parts]
      const pidx = parts.findIndex((p) => p.id === part.id)

      if (part.type === "tool") {
        const tile = {
          id: part.id,
          type: "tool",
          title: part.state?.title || part.tool || "tool",
          tool: part.tool || "tool",
          callID: part.callID || undefined,
          status: part.state?.status || "pending",
          input: part.state?.input || undefined,
          output: part.state?.output || undefined,
        }
        if (pidx >= 0) {
          parts[pidx] = {
            ...tile,
            status: part.state?.status || "pending",
            callID: part.callID || parts[pidx].callID,
            input: part.state?.input || parts[pidx].input,
            output: part.state?.output || parts[pidx].output,
          }
        } else parts.push(tile)
      } else if (part.type === "text" || part.type === "reasoning") {
        if (pidx >= 0) {
          const existing = parts[pidx]
          parts[pidx] = {
            ...existing,
            text: isStreaming ? (existing.text || "") + (delta || "") : part.text,
          }
        } else {
          parts.push({ id: part.id, type: part.type, text: isStreaming ? delta || "" : part.text })
        }
      } else {
        if (pidx < 0) parts.push({ id: part.id, type: part.type })
      }
      next[idx] = { ...target, parts }
      return next
    })
  }, [])

  const handleEvent = useCallback(
    (evt) => {
      const currentId = activeIdRef.current
      switch (evt.type) {
        case "server.connected":
          setOnline(true)
          setConnectionState("online")
          break
        case "session.status": {
          const s = evt.properties?.status
          if (evt.properties?.sessionID !== currentId) break
          if (s?.type === "busy") setBusy(true)
          else if (s?.type === "idle") setBusy(false)
          break
        }
        case "message.part.updated":
        case "message.part.delta":
          if (currentId) applyPart(currentId, evt)
          break
        case "question.asked": {
          const q = evt.properties
          if (!q || q.sessionID !== currentId) break
          setPendingQuestions((prev) => {
            const exists = prev.find((x) => x.id === q.id)
            return exists ? prev.map((x) => (x.id === q.id ? q : x)) : [...prev, q]
          })
          break
        }
        case "question.replied":
        case "question.rejected": {
          const id = evt.properties?.requestID
          if (id) setPendingQuestions((prev) => prev.filter((x) => x.id !== id))
          break
        }
        case "message.updated": {
          const info = evt.properties?.info
          if (info?.sessionID !== currentId) break
          roleMap.current.set(info.id, info.role)
          setMessages((prev) =>
            prev.map((m) => (m.id === info.id ? { ...m, role: info.role, done: info.role === "assistant" } : m)),
          )
          if (info.role === "assistant") setBusy(false)
          break
        }
        case "session.created":
        case "session.updated": {
          const info = evt.properties?.info
          if (!info) break
          setSessions((prev) => {
            const exists = prev.find((s) => s.id === info.id)
            return exists ? prev.map((s) => (s.id === info.id ? info : s)) : [info, ...prev]
          })
          break
        }
        // Pushed by the server when workspaces/ changes on disk — the agent
        // creates workspaces by writing files, so nothing else tells the UI.
        case "workspaces.changed":
          refreshWorkspacesRef.current?.()
          break
        case "session.deleted":
          setSessions((prev) => prev.filter((s) => s.id !== evt.properties?.sessionID))
          break
      }
    },
    [applyPart],
  )

  useEffect(() => {
    if (esRef.current) return
    setConnectionState("connecting")
    esRef.current = openEventStream()
    esRef.current.onmessage = (e) => {
      let evt
      try {
        evt = JSON.parse(e.data)
      } catch {
        return
      }
      handleEvent(evt)
    }
    esRef.current.onerror = () => {
      setOnline(false)
      setConnectionState("offline")
    }
    const ping = setInterval(async () => {
      try {
        const res = await fetch("/api/health")
        setOnline(res.ok)
        setConnectionState(res.ok ? "online" : "offline")
      } catch {
        setOnline(false)
        setConnectionState("offline")
      }
    }, 4000)
    return () => {
      clearInterval(ping)
      esRef.current?.close()
      esRef.current = null
    }
  }, [handleEvent])

  const loadSession = useCallback(async (id) => {
    setActiveId(id)
    setMessages([])
    setBusy(false)
    setPendingQuestions([])
    try {
      const msgs = await getMessages(id)
      setMessages(
        (msgs || []).map((m) => ({
          id: m.info.id,
          role: m.info.role,
          done: m.info.role === "assistant",
          parts: (m.parts || []).map((p) => {
            if (p.type === "tool") {
              return {
                id: p.id,
                type: "tool",
                title: p.state?.title || p.tool || "tool",
                tool: p.tool || "tool",
                callID: p.callID,
                status: p.state?.status || "completed",
                input: p.state?.input,
                output: p.state?.output,
              }
            }
            return { id: p.id, type: p.type, text: p.text || "" }
          }),
        })),
      )
      const qs = await listQuestions()
      setPendingQuestions((qs || []).filter((q) => q.sessionID === id))
    } catch (e) {
      const msg = String(e.message || e)
      // A session that is currently streaming can briefly reject the message
      // snapshot; the event stream fills it in, so don't raise a false alarm.
      if (!/terminated/i.test(msg)) setError(msg)
    }
  }, [])

  const refreshSessions = useCallback(async () => {
    try {
      const data = await listSessions()
      const seen = new Set()
      const deduped = (data || []).filter((s) => (seen.has(s.id) ? false : (seen.add(s.id), true)))
      setSessions(deduped)
      if (deduped.length && !activeIdRef.current) {
        loadSession(deduped[0].id)
      }
    } catch (e) {
      setError(String(e.message || e))
    }
  }, [loadSession])

  const newSession = useCallback(async () => {
    setError(null)
    try {
      const s = await createSession("New conversation")
      setSessions((prev) => (prev.some((x) => x.id === s.id) ? prev : [s, ...prev]))
      setActiveId(s.id)
      setMessages([])
      setBusy(false)
      return s.id
    } catch (e) {
      setError(String(e.message || e))
      return null
    }
  }, [])

  const send = useCallback(
    async (text) => {
      const trimmed = (text || "").trim()
      const targetId = activeIdRef.current
      const modelId = modelRef.current
      if (!trimmed || !targetId || busyRef.current) return
      const firstMessage = messagesRef.current.filter((m) => m.role === "user").length === 0
      setBusy(true)
      setError(null)
      try {
        await sendMessage(targetId, trimmed, modelId)
        if (firstMessage) {
          // Name the conversation after its opening line, and bump its
          // timestamp so it sorts to the top of Today rather than keeping the
          // moment the empty session was created.
          const title = autoTitle(trimmed)
          const updated = await renameSession(targetId, title).catch(() => null)
          setSessions((prev) =>
            prev.map((s) =>
              s.id === targetId
                ? { ...s, ...(updated || {}), title: updated?.title || title, time: { ...s.time, updated: Date.now() } }
                : s,
            ),
          )
        }
      } catch (e) {
        setError(String(e.message || e))
        setBusy(false)
      }
    },
    [],
  )

  const removeSession = useCallback(async (id) => {
    try {
      await deleteSession(id)
    } catch {}
    setSessions((prev) => prev.filter((s) => s.id !== id))
    if (activeIdRef.current === id) {
      setActiveId(null)
      setMessages([])
      setPendingQuestions([])
    }
  }, [])

  const answerPending = useCallback(async (requestID, answers) => {
    try {
      await answerQuestion(requestID, answers)
      setPendingQuestions((prev) => prev.filter((q) => q.id !== requestID))
    } catch (e) {
      setError(String(e.message || e))
    }
  }, [])

  const abort = useCallback(async () => {
    const targetId = activeIdRef.current
    if (!targetId) return
    try {
      await abortSession(targetId)
      setBusy(false)
    } catch (e) {
      setError(String(e.message || e))
    }
  }, [])

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/health")
      setOnline(res.ok)
      setConnectionState(res.ok ? "online" : "offline")
    } catch {
      setOnline(false)
      setConnectionState("offline")
    }
  }, [])

  useEffect(() => {
    if (!busy) {
      setThinkingFor(0)
      return
    }
    // Fractional seconds from a real start time, sampled well under the status
    // word's step. Counting whole seconds meant a fast reply finished before
    // the word ever advanced, so only the first one was ever seen.
    const start = Date.now()
    const t = setInterval(() => setThinkingFor((Date.now() - start) / 1000), 200)
    return () => clearInterval(t)
  }, [busy])

  const refreshStatus = useCallback(async () => {
    try {
      const [m, mods] = await Promise.all([getMcp(), fetch("/api/models").then((r) => r.json())])
      setMcp(m || {})
      if (Array.isArray(mods) && mods.length) {
        setModels(mods)
        const current = modelRef.current
        const known = mods.some((x) => x.id === current)
        if (!current || !known) {
          const pickFast = (patterns) => mods.find((x) => patterns.some((p) => x.id.includes(p)))
          const pickFree = (patterns) => mods.find((x) => x.free && patterns.some((p) => x.id.includes(p)))
          const chosen =
            pickFree(["deepseek"]) ||
            pickFast(["deepseek"]) ||
            pickFree(["flash", "mini", "tiny", "free"]) ||
            pickFast(["big-pickle", "longcat"]) ||
            pickFast(["flash", "mini", "tiny", "free"]) ||
            mods[0]
          if (chosen) setModel(chosen.id)
        }
      }
    } catch {}
  }, [setModel])

  const reload = useCallback(async () => {
    try {
      await reloadEngine()
      setOnline(false)
      setConnectionState("connecting")
    } catch (e) {
      setError(String(e.message || e))
    }
  }, [])

  const refreshWorkspaces = useCallback(async () => {
    try {
      const data = await listWorkspaces()
      setWorkspaces(data.workspaces || [])
      setScopes(data.scopes || [])
      setActiveWorkspace(data.active || null)
    } catch {}
  }, [])

  refreshWorkspacesRef.current = refreshWorkspaces

  const selectWorkspace = useCallback(
    async (name) => {
      if (!name || name === activeWorkspace) return
      try {
        await switchWorkspace(name)
        setActiveWorkspace(name)
        setOnline(false)
        setConnectionState("connecting")
        setSessions([])
        setActiveId(null)
        setMessages([])
      } catch (e) {
        setError(String(e.message || e))
      }
    },
    [activeWorkspace],
  )

  // Keep MCP status fresh so servers added/edited while running show up without
  // a page refresh. The engine restarts on config change; poll picks it back up.
  useEffect(() => {
    if (!online) return
    const t = setInterval(refreshStatus, 8000)
    return () => clearInterval(t)
  }, [online, refreshStatus])

  // When the engine comes back online (after a reload/restart), refresh status once.
  useEffect(() => {
    if (connectionState === "online") refreshStatus()
  }, [connectionState, refreshStatus])

  useEffect(() => {
    refreshSessions()
    refresh()
    refreshStatus()
    refreshWorkspaces()
  }, [refreshSessions, refresh, refreshStatus, refreshWorkspaces])

  // Auto-collapse sidebar on mobile
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 768px)")
    if (mq.matches) setSidebarCollapsed(true)
    const handler = (e) => setSidebarCollapsed(e.matches)
    mq.addEventListener("change", handler)
    return () => mq.removeEventListener("change", handler)
  }, [])

  return {
    sessions,
    activeId,
    messages,
    pendingQuestions,
    busy,
    online,
    mcp,
    models,
    model,
    setModel,
    thinkingFor,
    error,
    setError,
    connectionState,
    sidebarCollapsed,
    setSidebarCollapsed,
    workspaces,
    scopes,
    activeWorkspace,
    selectWorkspace,
    newSession,
    loadSession,
    send,
    removeSession,
    answerPending,
    abort,
    reload,
  }
}
