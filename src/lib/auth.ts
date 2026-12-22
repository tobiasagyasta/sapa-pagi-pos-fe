import type { LoginResponse, User, UserRole } from "@/lib/types"

export const TOKEN_KEY = "ada-kitchen-token"
const USER_KEY = "ada-kitchen-user"
const COOKIE_MAX_AGE = 60 * 60 * 24 * 7

function getCookie(name: string) {
  if (typeof document === "undefined") return null

  return (
    document.cookie
      .split("; ")
      .find((cookie) => cookie.startsWith(`${name}=`))
      ?.slice(name.length + 1) ?? null
  )
}

function setCookie(name: string, value: string) {
  document.cookie = `${name}=${encodeURIComponent(value)}; path=/; max-age=${COOKIE_MAX_AGE}; sameSite=lax`
}

function deleteCookie(name: string) {
  document.cookie = `${name}=; path=/; max-age=0; sameSite=lax`
}

export function getToken() {
  const token = getCookie(TOKEN_KEY)
  return token ? decodeURIComponent(token) : null
}

export function getStoredUser(): User | null {
  const raw = getCookie(USER_KEY)
  if (!raw) return null

  try {
    return JSON.parse(decodeURIComponent(raw)) as User
  } catch {
    clearSession()
    return null
  }
}

export function saveSession(session: LoginResponse) {
  setCookie(TOKEN_KEY, session.accessToken)
  setCookie(USER_KEY, JSON.stringify(session.user))
}

export function clearSession() {
  deleteCookie(TOKEN_KEY)
  deleteCookie(USER_KEY)
}

export function canAccess(user: User | null, roles?: UserRole[]) {
  if (!user) return false
  return !roles?.length || roles.includes(user.role)
}

export function getStoredRole() {
  return getStoredUser()?.role ?? null
}

export function userCanAccess(roles?: UserRole[]) {
  const role = getStoredRole()
  if (!role) return false
  return !roles?.length || roles.includes(role)
}

export function redirectToLogin() {
  window.location.replace("/login")
}
