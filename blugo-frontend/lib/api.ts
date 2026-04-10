// ─────────────────────────────────────────────────────────────────
// lib/api.ts — Fetch wrapper for FastAPI backend calls
//
// All backend communication goes through here.
// When the backend is wired: set NEXT_PUBLIC_API_URL in .env.local
//
// LOCAL:       NEXT_PUBLIC_API_URL=http://localhost:8000
// PRODUCTION:  NEXT_PUBLIC_API_URL=https://your-railway-url.up.railway.app
//
// WHY a wrapper instead of calling fetch() directly in components?
// 1. One place to change base URL
// 2. One place to add auth headers
// 3. One place to handle errors consistently
// 4. Components stay clean — they just call api.chat(), api.getThreads(), etc.
// ─────────────────────────────────────────────────────────────────

import { getToken } from '@/lib/auth'

const BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'

// ── Internal helper ──────────────────────────────────────────────
async function request<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getToken()

  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      // Attach JWT token if available — required for all protected endpoints
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  })

  if (!res.ok) {
    const error = await res.json().catch(() => ({ detail: 'Request failed' }))
    throw new Error(error.detail || 'Something went wrong')
  }

  return res.json() as Promise<T>
}

// ── Auth endpoints ───────────────────────────────────────────────
export const api = {
  signup: (name: string, email: string, phone: string, password: string) =>
    request<{ access_token: string }>('/signup', {
      method: 'POST',
      body: JSON.stringify({ name, email, phone, password }),
    }),

  login: (email: string, password: string) =>
    request<{ access_token: string }>('/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  getMe: () => request<{ id: number; name: string; email: string; phone: string }>('/me'),

  // ── Thread endpoints ─────────────────────────────────────────
  getThreads: () => request<{ id: number; title: string; created_at: string }[]>('/threads'),

  createThread: (title: string) =>
    request<{ id: number; title: string; created_at: string }>('/threads', {
      method: 'POST',
      body: JSON.stringify({ title }),
    }),

  deleteThread: (threadId: number) =>
    request<{ message: string }>(`/threads/${threadId}`, { method: 'DELETE' }),

  renameThread: (threadId: number, title: string) =>
    request<{ message: string }>(`/threads/${threadId}/title`, {
      method: 'PATCH',
      body: JSON.stringify({ title }),
    }),

  // ── Chat endpoint ────────────────────────────────────────────
  chat: (question: string, threadId: number, enableAudio = false) =>
    request<{ answer: string; session_id: string; audio_base64?: string }>('/chat', {
      method: 'POST',
      body: JSON.stringify({
        question,
        thread_id: threadId,
        enable_audio: enableAudio,
      }),
    }),
}
