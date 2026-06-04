import type { LoginResponse, User, UserRole } from "@/lib/types"

const TOKEN_KEY = "sapa-pagi-token"
const USER_KEY = "sapa-pagi-user"

export function getToken() {
  if (typeof window === "undefined") return null
  return window.localStorage.getItem(TOKEN_KEY)
}

export function getStoredUser(): User | null {
  if (typeof window === "undefined") return null

  const raw = window.localStorage.getItem(USER_KEY)
  if (!raw) return null

  try {
    return JSON.parse(raw) as User
  } catch {
    clearSession()
    return null
  }
}

export function saveSession(session: LoginResponse) {
  window.localStorage.setItem(TOKEN_KEY, session.accessToken)
  window.localStorage.setItem(USER_KEY, JSON.stringify(session.user))
}

export function clearSession() {
  if (typeof window === "undefined") return
  window.localStorage.removeItem(TOKEN_KEY)
  window.localStorage.removeItem(USER_KEY)
}

export function canAccess(user: User | null, roles?: UserRole[]) {
  if (!user) return false
  return !roles?.length || roles.includes(user.role)
}
