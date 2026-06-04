"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { canAccess, getStoredUser } from "@/lib/auth"
import type { User, UserRole } from "@/lib/types"

export function ProtectedRoute({
  children,
  roles,
}: {
  children: React.ReactNode
  roles?: UserRole[]
}) {
  const router = useRouter()
  const [user, setUser] = useState<User | null>(null)
  const [isReady, setIsReady] = useState(false)

  useEffect(() => {
    const storedUser = getStoredUser()

    setUser(storedUser)
    setIsReady(true)

    if (!storedUser) {
      router.replace("/login")
      return
    }

    if (!canAccess(storedUser, roles)) router.replace("/")
  }, [roles, router])

  if (!isReady || !canAccess(user, roles)) {
    return <div className="flex min-h-dvh items-center justify-center p-6">Memuat akses...</div>
  }

  return children
}
