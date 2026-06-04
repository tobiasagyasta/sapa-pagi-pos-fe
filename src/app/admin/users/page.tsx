import { UsersAdmin } from "@/components/admin/users-admin"
import { AppShell } from "@/components/app-shell"
import { ProtectedRoute } from "@/components/auth/protected-route"

export default function AdminUsersPage() {
  return (
    <ProtectedRoute roles={["ADMIN"]}>
      <AppShell>
        <UsersAdmin />
      </AppShell>
    </ProtectedRoute>
  )
}
