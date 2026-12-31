const API_BASE = (import.meta.env?.VITE_API_BASE_URL || '').replace(/\/$/, '')

async function buildHeaders(auth, extra = {}) {
  const headers = { ...extra }
  if (auth?.demoToken) {
    headers.Authorization = `Bearer ${auth.demoToken}`
  } else if (auth?.getToken) {
    const token = await auth.getToken()
    if (token) {
      headers.Authorization = `Bearer ${token}`
    }
  } else if (auth?.devUser?.id) {
    headers['X-Dev-User-Id'] = auth.devUser.id
    if (auth.devUser.name) {
      headers['X-Dev-User-Name'] = auth.devUser.name
    }
  }
  return headers
}

async function request(path, options = {}, auth = {}) {
  const headers = await buildHeaders(auth, {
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
    const error = new Error(detail)
    error.status = resp.status
    throw error
  }
  if (resp.status === 204) return null
  return resp.json()
}

export async function startDemoSessionRequest() {
  return request('/api/demo/session', { method: 'POST' }, {})
}

export async function fetchPublicHealth() {
  return request('/api/health', {}, {})
}

export function createApiClient(auth) {
  return {
    getHealth: () => request('/api/health', {}, auth),
    getPipelineStatus: () => request('/api/pipeline/status', {}, auth),
    getMe: () => request('/api/me', {}, auth),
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
    answerQuestion: (projectId, questionId, payload) =>
      request(
        `/api/projects/${projectId}/questions/${questionId}`,
        { method: 'PATCH', body: JSON.stringify(payload) },
        auth
      ),
    updateDeliverable: (projectId, delId, payload) =>
      request(
        `/api/projects/${projectId}/deliverables/${delId}`,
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
    deleteDeliverable: (projectId, delId) =>
      request(
        `/api/projects/${projectId}/deliverables/${delId}`,
        { method: 'DELETE' },
        auth
      ),

    async exportProject(projectId, format = 'pdf', fallbackName = 'briefready-brief') {
      const normalizedFormat = format === 'markdown' ? 'markdown' : 'pdf'
      const headers = await buildHeaders(auth)
      const resp = await fetch(
        `${API_BASE}/api/projects/${projectId}/export/${normalizedFormat}`,
        { headers }
      )
      if (!resp.ok) {
        let msg = `Export failed (${resp.status})`
        try {
          const err = await resp.json()
          msg = err.detail || msg
        } catch {
          // keep fallback message
        }
        const error = new Error(msg)
        error.status = resp.status
        throw error
      }
      const blob = await resp.blob()
      const disposition = resp.headers.get('Content-Disposition') || ''
      const match = disposition.match(/filename="?([^"]+)"?/)
      const ext = normalizedFormat === 'pdf' ? 'pdf' : 'md'
      const safeFallback =
        String(fallbackName || 'briefready-brief')
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-+|-+$/g, '')
          .slice(0, 60) || 'briefready-brief'
      const filename = match ? match[1] : `${safeFallback}.${ext}`
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = filename
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
      return filename
    },

    downloadExport(projectId, format = 'markdown', fallbackName = 'briefready-brief') {
      return this.exportProject(projectId, format, fallbackName)
    },
  }
}
