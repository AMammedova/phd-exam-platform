import ProtectedRoute from "@/providers/protected-route"
import { ExamProvider } from "@/contexts/ExamContext"
import ExamInterface from "@/containers/exam/ExamInterface"

export default function ExamPage() {
  return (
    <ProtectedRoute>
      <ExamProvider>
        <ExamInterface />
      </ExamProvider>
    </ProtectedRoute>
  )
}
