import { useCallback, useEffect, useState } from "react"
import {
  connectDatabase,
  connectDrive,
  connectGmail,
  createOpenApiConnector,
  inspectOpenApi,
  listConnectors,
  removeConnector,
} from "../shared/api/client"

/* Connector state is workspace-scoped: it clears and refetches whenever the
   active workspace changes, so one workspace's connectors are never shown
   under another. */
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
    addDriveConnector: useCallback(() => after(connectDrive), [after]),
    addGmailConnector: useCallback(() => after(connectGmail), [after]),
    addDatabaseConnector: useCallback((fields) => after(() => connectDatabase(fields)), [after]),
    inspectOpenApiSpec: useCallback((url) => inspectOpenApi(url), []),
    addOpenApiConnector: useCallback((payload) => after(() => createOpenApiConnector(payload)), [after]),
    deleteConnector: useCallback((name) => after(() => removeConnector(name)), [after]),
  }
}
