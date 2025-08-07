"use client"

import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { useCreateExamSession } from "@/hooks/useExam"
import { Loader2, Play } from "lucide-react"

export default function CreateSessionButton() {
  const router = useRouter()
  const { mutate: createSession, isPending: isCreatingSession } = useCreateExamSession()

  const handleCreateSession = () => {
    createSession(undefined, {
      onSuccess: (data) => {
        localStorage.setItem("examSession", JSON.stringify(data))
        router.push("/exam")
      },
      onError: (error) => {
        console.error('Failed to create session:', error)
      }
    })
  }

  return (
    <Button
      onClick={handleCreateSession}
      disabled={isCreatingSession}
      className="w-full h-16 text-lg font-semibold bg-calm-blue hover:bg-calm-blue/90 text-white shadow-lg hover:shadow-xl transition-all duration-200"
    >
      {isCreatingSession ? (
        <>
          <Loader2 className="mr-2 h-5 w-5 animate-spin" />
          Creating Session...
        </>
      ) : (
        <>
          <Play className="mr-2 h-5 w-5" />
          Start New Session
        </>
      )}
    </Button>
  )
} 