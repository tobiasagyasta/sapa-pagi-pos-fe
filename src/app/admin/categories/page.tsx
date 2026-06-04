import { CategoriesAdmin } from "@/components/admin/categories-admin"
import { AppShell } from "@/components/app-shell"
import { ProtectedRoute } from "@/components/auth/protected-route"

export default function AdminCategoriesPage() {
  return (
    <ProtectedRoute roles={["ADMIN"]}>
      <AppShell>
        <CategoriesAdmin />
      </AppShell>
    </ProtectedRoute>
  )
}
