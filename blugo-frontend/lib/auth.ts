// ─────────────────────────────────────────────────────────────────
// lib/auth.ts — Real backend auth (wired to FastAPI)
//
// STORAGE STRATEGY (current):
//   - JWT token → localStorage as 'blugo_token'
//   - User profile → localStorage as 'blugo_user'
//
// POST-MVP: Move token to httpOnly cookie (requires a Next.js API route
// as a middleware to set the cookie from server side).
// That change only touches this file — nothing in pages changes.
// ─────────────────────────────────────────────────────────────────

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'

export interface User {
  id: number
  name: string
  email: string
  phone: string
}

// ── Internal: fetch user profile using a token ───────────────────
async function fetchUserProfile(token: string): Promise<User | null> {
  try {
    const res = await fetch(`${API_URL}/me`, {
      headers: { Authorization: `Bearer ${token}` },
    })
    if (!res.ok) return null
    return await res.json() as User
  } catch {
    return null
  }
}

// ── Signup ───────────────────────────────────────────────────────
// Calls POST /signup → stores JWT + user profile in localStorage
export async function mockSignup(
  name: string,
  email: string,
  phone: string,
  password: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const res = await fetch(`${API_URL}/signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, phone, password }),
    })

    if (!res.ok) {
      const err = await res.json()
      return { success: false, error: err.detail || 'Signup failed' }
    }

    const data = await res.json()
    localStorage.setItem('blugo_token', data.access_token)

    const user = await fetchUserProfile(data.access_token)
    if (user) localStorage.setItem('blugo_user', JSON.stringify(user))

    return { success: true }
  } catch {
    return {
      success: false,
      error: 'Cannot connect to server. Make sure the backend is running on port 8000.',
    }
  }
}

// ── Login ────────────────────────────────────────────────────────
// Calls POST /login → stores JWT + user profile in localStorage
export async function mockLogin(
  email: string,
  password: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const res = await fetch(`${API_URL}/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    })

    if (!res.ok) {
      const err = await res.json()
      return { success: false, error: err.detail || 'Invalid email or password' }
    }

    const data = await res.json()
    localStorage.setItem('blugo_token', data.access_token)

    const user = await fetchUserProfile(data.access_token)
    if (user) localStorage.setItem('blugo_user', JSON.stringify(user))

    return { success: true }
  } catch {
    return {
      success: false,
      error: 'Cannot connect to server. Make sure the backend is running on port 8000.',
    }
  }
}

// ── Get JWT token ────────────────────────────────────────────────
export function getToken(): string | null {
  if (typeof window === 'undefined') return null
  return localStorage.getItem('blugo_token')
}

// ── Get current user ─────────────────────────────────────────────
export function getUser(): User | null {
  if (typeof window === 'undefined') return null
  const raw = localStorage.getItem('blugo_user')
  if (!raw) return null
  try {
    return JSON.parse(raw) as User
  } catch {
    return null
  }
}

// ── Check if logged in ───────────────────────────────────────────
export function isAuthenticated(): boolean {
  return getToken() !== null && getUser() !== null
}

// ── Logout ───────────────────────────────────────────────────────
export function logout(): void {
  if (typeof window !== 'undefined') {
    localStorage.removeItem('blugo_token')
    localStorage.removeItem('blugo_user')
  }
}
