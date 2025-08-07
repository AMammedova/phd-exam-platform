import ProtectedRoute from "@/providers/protected-route"
import SubmissionPage from "@/components/submission-page"

export default function Submission() {
  return (
    <ProtectedRoute>
      <SubmissionPage />
    </ProtectedRoute>
  )
}
