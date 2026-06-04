import { AppShell } from "@/components/app-shell"
import { ProtectedRoute } from "@/components/auth/protected-route"
import { PosClient } from "@/components/pos/pos-client"

export default function Home() {
  return (
    <ProtectedRoute roles={["ADMIN", "CASHIER"]}>
      <AppShell>
        <PosClient />
      </AppShell>
    </ProtectedRoute>
  )
}
