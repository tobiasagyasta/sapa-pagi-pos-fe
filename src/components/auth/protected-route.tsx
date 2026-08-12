"use client"

import { redirectToLogin, userCanAccess } from "@/lib/auth"
import type { UserRole } from "@/lib/types"

export function ProtectedRoute({
  children,
  roles,
}: {
  children: React.ReactNode
  roles?: UserRole[]
}) {
  const isAllowed = userCanAccess(roles)

  if (typeof window !== "undefined" && !isAllowed) {
    redirectToLogin()
  }

  if (!isAllowed) {
    return (
      <main className="grid min-h-dvh place-items-center bg-background p-6 text-center text-foreground">
        <div className="max-w-md rounded-3xl bg-card p-6 shadow-xs ring-1 ring-foreground/10">
          <p className="text-sm font-bold uppercase tracking-wide text-foreground/60">403</p>
          <h1 className="mt-2 text-2xl font-black">Akses ditolak</h1>
          <p className="mt-2 text-sm text-foreground/70">
            Akun ini tidak memiliki role yang diperlukan untuk membuka halaman ini.
          </p>
        </div>
      </main>
    )
  }

  return children
}
