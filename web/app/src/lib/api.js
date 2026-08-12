export async function api(path, options = {}) {
  const res = await fetch(`/api${path}`, {
    ...options,
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
  })
  if (!res.ok) {
    const text = await res.text()
    throw new Error(text || `Request failed: ${res.status}`)
  }
  const text = await res.text()
  return text ? JSON.parse(text) : null
}

export const listSessions = () => api("/sessions")
export const createSession = (title = "New conversation") =>
  api("/sessions", { method: "POST", body: JSON.stringify({ title }) })
export const autoTitle = (text = "") => {
  const t = text.trim().replace(/\s+/g, " ")
  if (!t) return "New conversation"
  return t.length > 42 ? `${t.slice(0, 42).trim()}…` : t
}
export const deleteSession = (id) =>
  api(`/session/${id}`, { method: "DELETE" })
export const getMessages = (id) => api(`/session/${id}/messages`)
export const getMcp = () => api("/mcp")
export const getModels = () => api("/models")
export const reloadEngine = () => api("/reload", { method: "POST" })
export const listWorkspaces = () => api("/workspaces")
export const switchWorkspace = (workspace) =>
  api("/workspace", { method: "POST", body: JSON.stringify({ workspace }) })
export const sendMessage = (id, text, model) =>
  api(`/session/${id}/message`, { method: "POST", body: JSON.stringify({ text, model }) })
export const listQuestions = () => api("/questions")
export const answerQuestion = (requestID, answers) =>
  api(`/question/${requestID}/reply`, {
    method: "POST",
    body: JSON.stringify({ answers: [answers] }),
  })

// New endpoints
export const abortSession = (id) =>
  api(`/session/${id}/abort`, { method: "POST" })
export const renameSession = (id, title) =>
  api(`/session/${id}`, { method: "PATCH", body: JSON.stringify({ title }) })

export function openEventStream() {
  return new EventSource("/api/events")
}
