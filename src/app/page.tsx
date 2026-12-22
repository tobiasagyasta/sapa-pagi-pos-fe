import { AppShell } from "@/components/app-shell"
import { ProtectedRoute } from "@/components/auth/protected-route"
import { PosClient } from "@/components/pos/pos-client"
import { cookies } from "next/headers"
import { redirect } from "next/navigation"
import { TOKEN_KEY } from "@/lib/auth"
import type { ApiResponse, Category } from "@/lib/types"

async function loadCategories(token: string) {
  const base = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:5001"
  try {
    const response = await fetch(`${base.replace(/\/$/, "")}/categories`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
      signal: AbortSignal.timeout(12000),
    })
    if (!response.ok) return null
    const { data }: ApiResponse<Category[]> = await response.json()
    return data?.map(({ id, name }) => ({ id, name })) ?? null
  } catch {
    return null
  }
}

export default async function Home() {
  const token = (await cookies()).get(TOKEN_KEY)?.value
  if (!token) redirect("/login")
  const categories = await loadCategories(token)
  return (
    <ProtectedRoute roles={["ADMIN", "CASHIER"]}>
      <AppShell>
        <PosClient categories={categories} />
      </AppShell>
    </ProtectedRoute>
  )
}
