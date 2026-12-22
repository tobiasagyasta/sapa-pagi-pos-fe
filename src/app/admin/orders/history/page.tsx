import { OrdersAdmin } from "@/components/admin/orders-admin";
import { AppShell } from "@/components/app-shell";
import { ProtectedRoute } from "@/components/auth/protected-route";

export default function OrderHistoryPage() {
  return (
    <ProtectedRoute roles={["ADMIN"]}>
      <AppShell>
        <OrdersAdmin view="history" />
      </AppShell>
    </ProtectedRoute>
  );
}
