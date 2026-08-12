import { OrdersAdmin } from "@/components/admin/orders-admin"
import { AppShell } from "@/components/app-shell"
import { ProtectedRoute } from "@/components/auth/protected-route"

export default function AdminOrdersPage() {
  return (
    <ProtectedRoute roles={["ADMIN", "CASHIER"]}>
      <AppShell>
        <OrdersAdmin />
      </AppShell>
    </ProtectedRoute>
  )
}
