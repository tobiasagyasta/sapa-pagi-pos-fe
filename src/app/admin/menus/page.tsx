import { MenusAdmin } from "@/components/admin/menus-admin"
import { AppShell } from "@/components/app-shell"
import { ProtectedRoute } from "@/components/auth/protected-route"

export default function AdminMenusPage() {
  return (
    <ProtectedRoute roles={["ADMIN"]}>
      <AppShell>
        <MenusAdmin />
      </AppShell>
    </ProtectedRoute>
  )
}
