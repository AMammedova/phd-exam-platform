import CreateSessionButton from "@/components/exam/create-session-button"

export default function CreateSessionPage() {
  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-calm-blue/5 to-sage-green/5">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-slate-800 mb-2">Create New Session</h1>
          <p className="text-slate-600">Start a new speaking practice session</p>
        </div>
        
        <CreateSessionButton />
        
        <div className="mt-8 text-center">
          <p className="text-sm text-slate-500">
            This will create a new exam session via POST /session endpoint
          </p>
        </div>
      </div>
    </div>
  )
} 