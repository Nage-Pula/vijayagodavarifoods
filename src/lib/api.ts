const API_BASE = import.meta.env.VITE_API_URL || '/api'

export function getToken(): string | null {
  return localStorage.getItem('vgf-token')
}

export function setToken(token: string | null): void {
  if (token) {
    localStorage.setItem('vgf-token', token)
  } else {
    localStorage.removeItem('vgf-token')
  }
}

async function handleResponse(res: Response) {
  if (!res.ok) {
    let errMsg = `Error ${res.status}: ${res.statusText}`
    try {
      const data = await res.json()
      if (data.error || data.message) errMsg = data.error || data.message
    } catch {
      // fallback
    }
    throw new Error(errMsg)
  }
  return res.json()
}

export async function apiGet<T = any>(endpoint: string): Promise<T> {
  const token = getToken()
  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  if (token) headers.Authorization = `Bearer ${token}`

  const res = await fetch(`${API_BASE}${endpoint}`, { method: 'GET', headers })
  return handleResponse(res)
}

export async function apiPost<T = any>(endpoint: string, body?: any): Promise<T> {
  const token = getToken()
  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  if (token) headers.Authorization = `Bearer ${token}`

  const res = await fetch(`${API_BASE}${endpoint}`, {
    method: 'POST',
    headers,
    body: body ? JSON.stringify(body) : undefined,
  })
  return handleResponse(res)
}

export async function apiPatch<T = any>(endpoint: string, body?: any): Promise<T> {
  const token = getToken()
  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  if (token) headers.Authorization = `Bearer ${token}`

  const res = await fetch(`${API_BASE}${endpoint}`, {
    method: 'PATCH',
    headers,
    body: body ? JSON.stringify(body) : undefined,
  })
  return handleResponse(res)
}

export async function apiDelete<T = any>(endpoint: string): Promise<T> {
  const token = getToken()
  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  if (token) headers.Authorization = `Bearer ${token}`

  const res = await fetch(`${API_BASE}${endpoint}`, { method: 'DELETE', headers })
  return handleResponse(res)
}
