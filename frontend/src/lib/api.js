const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '')

async function buildHeaders(getToken, devUser, extra = {}) {
  const headers = { ...extra }
  if (getToken) {
    const token = await getToken()
    if (token) {
      headers.Authorization = `Bearer ${token}`
    }
  } else if (devUser?.id) {
    headers['X-Dev-User-Id'] = devUser.id
    if (devUser.name) {
      headers['X-Dev-User-Name'] = devUser.name
    }
  }
  return headers
}

async function request(path, options = {}, auth = {}) {
  const headers = await buildHeaders(auth.getToken, auth.devUser, {
    ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    ...(options.headers || {}),
  })
  const resp = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  })
  if (!resp.ok) {
    let detail = `Request failed (${resp.status})`
    try {
      const err = await resp.json()
      detail = err.detail || detail
    } catch {
      // keep fallback detail
    }
    throw new Error(detail)
  }
  if (resp.status === 204) return null
  return resp.json()
}

export function createApiClient(auth) {
  return {
    getHealth: () => request('/api/health', {}, auth),
    getPipelineStatus: () => request('/api/pipeline/status', {}, auth),
    analyzeRequest: (payload) =>
      request('/api/analyze', { method: 'POST', body: JSON.stringify(payload) }, auth),

    listProjects: (search = '') => {
      const qs = search.trim() ? `?q=${encodeURIComponent(search.trim())}` : ''
      return request(`/api/projects${qs}`, {}, auth)
    },
    createProject: (payload) =>
      request('/api/projects', { method: 'POST', body: JSON.stringify(payload) }, auth),
    getProject: (id) => request(`/api/projects/${id}`, {}, auth),
    updateProject: (id, payload) =>
      request(`/api/projects/${id}`, { method: 'PUT', body: JSON.stringify(payload) }, auth),
    reanalyzeProject: (id, payload) =>
      request(
        `/api/projects/${id}/reanalyze`,
        { method: 'POST', body: JSON.stringify(payload) },
        auth
      ),
    deleteProject: (id) => request(`/api/projects/${id}`, { method: 'DELETE' }, auth),

    overrideRequirement: (projectId, reqId, payload) =>
      request(
        `/api/projects/${projectId}/requirements/${reqId}/override`,
        { method: 'PATCH', body: JSON.stringify(payload) },
        auth
      ),
    toggleDeliverable: (projectId, delId, completed) =>
      request(
        `/api/projects/${projectId}/deliverables/${delId}`,
        { method: 'PATCH', body: JSON.stringify({ completed }) },
        auth
      ),
    addDeliverable: (projectId, payload) =>
      request(
        `/api/projects/${projectId}/deliverables`,
        { method: 'POST', body: JSON.stringify(payload) },
        auth
      ),

    async downloadExport(projectId, format = 'markdown', fallbackName = 'briefready-brief') {
      const headers = await buildHeaders(auth.getToken, auth.devUser)
      const resp = await fetch(`${API_BASE}/api/projects/${projectId}/export/${format}`, {
        headers,
      })
      if (!resp.ok) {
        throw new Error(`Export failed (${resp.status})`)
      }
      const blob = await resp.blob()
      const disposition = resp.headers.get('Content-Disposition') || ''
      const match = disposition.match(/filename="?([^"]+)"?/)
      const ext = format === 'pdf' ? 'pdf' : 'md'
      const filename = match ? match[1] : `${fallbackName}.${ext}`
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = filename
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
    },
  }
}
