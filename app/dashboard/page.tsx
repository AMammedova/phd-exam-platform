import ProtectedRoute from "@/providers/protected-route"
import Dashboard from "@/containers/dashboard/dashboard"

export default function DashboardPage() {
  return (
    <ProtectedRoute>
      <Dashboard />
    </ProtectedRoute>
  )
}
