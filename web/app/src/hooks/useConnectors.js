import { useCallback, useEffect, useState } from "react"
import {
  connectDatabase,
  connectDrive,
  connectGmail,
  createOpenApiConnector,
  inspectOpenApi,
  listConnectors,
  removeConnector,
  signInGoogle,
} from "../shared/api/client"
import { openEventStream } from "../shared/api/client"

/* Connector state is workspace-scoped: it clears and refetches whenever the
   active workspace changes, so one workspace's connectors are never shown
   under another.

   The board is kept live in three layers:
   - SSE on /api/events for `connector.status` events (push when ready)
   - 2-second polling on /api/connectors/board as a fallback (catches anything
     SSE misses — e.g. the engine restart hook fires before the UI mounts)
   - An explicit refresh after any mutating call so the user sees their own
     action immediately, not after the next tick. */
export function useConnectors(activeWorkspace, onError) {
  const [open, setOpen] = useState(false)
  const [connectors, setConnectors] = useState([])
  const [catalog, setCatalog] = useState([])
  const [loading, setLoading] = useState(false)

  const refresh = useCallback(async () => {
    if (!activeWorkspace || activeWorkspace === "product") {
      setConnectors([])
      setCatalog([])
      return
    }
    setLoading(true)
    try {
      const data = await listConnectors()
      setConnectors(data.connectors || [])
      setCatalog(data.catalog || [])
    } catch (e) {
      onError?.(String(e.message || e))
    } finally {
      setLoading(false)
    }
  }, [activeWorkspace, onError])

  useEffect(() => { refresh() }, [refresh])

  // Live board: SSE first, polling as fallback. SSE events from the server
  // already cover the OAuth-watcher and reload broadcasts, so any push from
  // the backend means the data changed — refresh immediately.
  useEffect(() => {
    if (!activeWorkspace || activeWorkspace === "product") return
    let es
    let pollTimer
    let cancelled = false
    try {
      es = openEventStream()
      es.onmessage = (e) => {
        if (cancelled) return
        try {
          const evt = JSON.parse(e.data)
          if (evt.type === "connector.status") {
            refresh()
          }
        } catch { /* drop malformed */ }
      }
      es.onerror = () => {
        // SSE broken — start polling instead. Don't tear anything down; the
        // browser will keep the EventSource object alive and reconnect on its
        // own if the server comes back.
        if (pollTimer) return
        pollTimer = setInterval(() => { if (!cancelled) refresh() }, 2000)
      }
    } catch {
      pollTimer = setInterval(() => { if (!cancelled) refresh() }, 2000)
    }
    return () => {
      cancelled = true
      try { es?.close() } catch { /* already closed */ }
      if (pollTimer) clearInterval(pollTimer)
    }
  }, [activeWorkspace, refresh])

  const after = useCallback(async (fn) => {
    const res = await fn()
    await refresh()
    return res
  }, [refresh])

  return {
    connectorsOpen: open,
    setConnectorsOpen: setOpen,
    connectors,
    connectorCatalog: catalog,
    connectorsLoading: loading,
    refreshConnectors: refresh,
    addDriveConnector: useCallback((id, secret) => after(() => connectDrive(id, secret)), [after]),
    addGmailConnector: useCallback((id, secret) => after(() => connectGmail(id, secret)), [after]),
    signInGoogle: useCallback((pkg) => after(() => signInGoogle(pkg)), [after]),
    addDatabaseConnector: useCallback((fields) => after(() => connectDatabase(fields)), [after]),
    inspectOpenApiSpec: useCallback((url) => inspectOpenApi(url), []),
    addOpenApiConnector: useCallback((payload) => after(() => createOpenApiConnector(payload)), [after]),
    deleteConnector: useCallback((name) => after(() => removeConnector(name)), [after]),
  }
}
