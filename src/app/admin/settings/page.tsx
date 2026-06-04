import { SettingsAdmin } from "@/components/admin/settings-admin"
import { AppShell } from "@/components/app-shell"
import { ProtectedRoute } from "@/components/auth/protected-route"

export default function AdminSettingsPage() {
  return (
    <ProtectedRoute roles={["ADMIN"]}>
      <AppShell>
        <SettingsAdmin />
      </AppShell>
    </ProtectedRoute>
  )
}
