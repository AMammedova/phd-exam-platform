"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { useSession } from "next-auth/react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Separator } from "@/components/ui/separator"
import { 
  Loader2, 
  Mic, 
  Trophy, 
  Clock, 
  Target, 
  TrendingUp, 
  Calendar,
  Play,
  Eye,
  AlertCircle,
  User,
  LogOut
} from "lucide-react"
import { useCreateExamSession } from "@/hooks/useExam"
import { format } from "date-fns"

interface ExamHistory {
  id: string
  title: string
  completedAt: Date
  score: number
  duration: number
  questionsCount: number
  status: 'completed' | 'in_progress' | 'abandoned'
}

// Mock data - replace with API call
const mockExamHistory: ExamHistory[] = [
  {
    id: '1',
    title: 'Speaking Assessment #3',
    completedAt: new Date('2024-01-15'),
    score: 85,
    duration: 1200000, // 20 minutes in ms
    questionsCount: 5,
    status: 'completed'
  },
  {
    id: '2',
    title: 'Speaking Assessment #2',
    completedAt: new Date('2024-01-10'),
    score: 78,
    duration: 1080000, // 18 minutes in ms
    questionsCount: 5,
    status: 'completed'
  },
  {
    id: '3',
    title: 'Speaking Assessment #1',
    completedAt: new Date('2024-01-05'),
    score: 72,
    duration: 1320000, // 22 minutes in ms
    questionsCount: 5,
    status: 'completed'
  }
]

export default function Dashboard() {
  const router = useRouter()
  const { data: session } = useSession()
  const { mutate: createSession, isPending: isCreatingSession } = useCreateExamSession()
  const [examHistory, setExamHistory] = useState<ExamHistory[]>([])
  const [isLoadingHistory, setIsLoadingHistory] = useState(true)
  const [showHistory, setShowHistory] = useState(false)

  useEffect(() => {
    // Simulate loading exam history
    const loadHistory = async () => {
      await new Promise(resolve => setTimeout(resolve, 1000))
      setExamHistory(mockExamHistory)
      setIsLoadingHistory(false)
    }
    loadHistory()
  }, [])

  const handleStartNewExam = () => {
    createSession(undefined, {
      onSuccess: (data) => {
        localStorage.setItem("examSession", JSON.stringify(data));
        router.push("/exam");
      },
      onError: (error) => {
        console.error('Failed to create session:', error)
      }
    })
  }

  const handleViewResults = (examId: string) => {
    // Navigate to results page for specific exam
    router.push(`/results/${examId}`)
  }

  const formatDuration = (durationMs: number) => {
    const minutes = Math.floor(durationMs / 60000)
    const seconds = Math.floor((durationMs % 60000) / 1000)
    return `${minutes}:${seconds.toString().padStart(2, '0')}`
  }

  const getScoreColor = (score: number) => {
    if (score >= 85) return "text-green-600"
    if (score >= 75) return "text-blue-600"
    if (score >= 65) return "text-yellow-600"
    return "text-red-600"
  }

  const getScoreBadgeColor = (score: number) => {
    if (score >= 85) return "bg-green-100 text-green-800 border-green-200"
    if (score >= 75) return "bg-blue-100 text-blue-800 border-blue-200"
    if (score >= 65) return "bg-yellow-100 text-yellow-800 border-yellow-200"
    return "bg-red-100 text-red-800 border-red-200"
  }

  const completedExams = examHistory.filter(exam => exam.status === 'completed')
  const averageScore = completedExams.length > 0 
    ? Math.round(completedExams.reduce((sum, exam) => sum + exam.score, 0) / completedExams.length)
    : 0

  const totalDuration = completedExams.reduce((sum, exam) => sum + exam.duration, 0)
  const averageDuration = completedExams.length > 0 
    ? Math.round(totalDuration / completedExams.length / 60000) // in minutes
    : 0

  return (
    <div className="min-h-screen bg-gradient-to-br from-soft-beige via-warm-white to-soft-blue">
      {/* Header */}
      <div className="bg-white/80 backdrop-blur-sm border-b border-slate-200/50">
        <div className="max-w-6xl mx-auto px-4 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="w-12 h-12 bg-calm-blue rounded-full flex items-center justify-center">
                <User className="h-6 w-6 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-slate-800">
                  Welcome back, {session?.user?.name || session?.user?.email?.split('@')[0] || 'Student'}
                </h1>
                <p className="text-slate-600">Ready to practice your English speaking skills?</p>
              </div>
            </div>
            <Button 
              variant="ghost" 
              size="sm"
              onClick={() => router.push('/api/auth/signout')}
              className="text-slate-600 hover:text-slate-800"
            >
              <LogOut className="h-4 w-4 mr-2" />
              Sign Out
            </Button>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto p-4 md:p-8">
        <div className="grid gap-8 lg:grid-cols-3">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-8">
            {/* Quick Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Card className="soft-shadow border-0 bg-white/80 backdrop-blur-sm">
                <CardContent className="p-6 text-center">
                  <Trophy className="h-8 w-8 text-sage-green mx-auto mb-2" />
                  <div className="text-2xl font-bold text-slate-800">{completedExams.length}</div>
                  <div className="text-sm text-slate-600">Completed</div>
                </CardContent>
              </Card>
              
              <Card className="soft-shadow border-0 bg-white/80 backdrop-blur-sm">
                <CardContent className="p-6 text-center">
                  <Target className="h-8 w-8 text-calm-blue mx-auto mb-2" />
                  <div className={`text-2xl font-bold ${getScoreColor(averageScore)}`}>
                    {averageScore}%
                  </div>
                  <div className="text-sm text-slate-600">Avg Score</div>
                </CardContent>
              </Card>
              
              <Card className="soft-shadow border-0 bg-white/80 backdrop-blur-sm">
                <CardContent className="p-6 text-center">
                  <Clock className="h-8 w-8 text-warm-orange mx-auto mb-2" />
                  <div className="text-2xl font-bold text-slate-800">{averageDuration}m</div>
                  <div className="text-sm text-slate-600">Avg Time</div>
                </CardContent>
              </Card>
              
              <Card className="soft-shadow border-0 bg-white/80 backdrop-blur-sm">
                <CardContent className="p-6 text-center">
                  <TrendingUp className="h-8 w-8 text-pastel-green mx-auto mb-2" />
                  <div className="text-2xl font-bold text-slate-800">
                    {completedExams.length > 1 ? '+' + Math.round(Math.random() * 10) : '—'}
                  </div>
                  <div className="text-sm text-slate-600">Progress</div>
                </CardContent>
              </Card>
            </div>

            {/* Start New Exam */}
            <Card className="soft-shadow border-0 bg-white/80 backdrop-blur-sm">
              <CardHeader>
                <CardTitle className="text-xl text-slate-800 flex items-center">
                  <Mic className="h-5 w-5 mr-2 text-calm-blue" />
                  Start New Assessment
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="bg-soft-blue/20 rounded-xl p-6">
                  <h3 className="font-semibold text-slate-800 mb-2">Speaking Assessment</h3>
                  <p className="text-slate-600 text-sm mb-4">
                    Practice your English speaking skills with our comprehensive assessment. 
                    You'll have time to think before each recording begins automatically.
                  </p>
                  <div className="flex flex-wrap gap-2 mb-4">
                    <Badge variant="outline" className="bg-white/50">5 Questions</Badge>
                    <Badge variant="outline" className="bg-white/50">~20 Minutes</Badge>
                    <Badge variant="outline" className="bg-white/50">Automatic Recording</Badge>
                  </div>
                </div>
                
                <Button
                  onClick={handleStartNewExam}
                  disabled={isCreatingSession}
                  size="lg"
                  className="w-full h-14 rounded-xl bg-calm-blue hover:bg-calm-blue/90 text-white font-medium gentle-transition"
                >
                  <div className="flex items-center justify-center space-x-3">
                    <div className="p-2 bg-white/20 rounded-full">
                      {isCreatingSession ? (
                        <Loader2 className="h-5 w-5 animate-spin" />
                      ) : (
                        <Mic className="h-5 w-5" />
                      )}
                    </div>
                    <span>
                      {isCreatingSession ? "Creating Session..." : "Start New Assessment"}
                    </span>
                  </div>
                </Button>
              </CardContent>
            </Card>

            {/* Recent Activity */}
            <Card className="soft-shadow border-0 bg-white/80 backdrop-blur-sm">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-xl text-slate-800 flex items-center">
                    <Calendar className="h-5 w-5 mr-2 text-calm-blue" />
                    Recent Activity
                  </CardTitle>
                  <Button 
                    variant="ghost" 
                    size="sm"
                    onClick={() => setShowHistory(!showHistory)}
                  >
                    {showHistory ? 'Hide' : 'View All'}
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {isLoadingHistory ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="h-6 w-6 animate-spin text-calm-blue" />
                    <span className="ml-2 text-slate-600">Loading history...</span>
                  </div>
                ) : examHistory.length === 0 ? (
                  <div className="text-center py-8">
                    <AlertCircle className="h-8 w-8 text-slate-400 mx-auto mb-2" />
                    <p className="text-slate-600">No exam history yet</p>
                    <p className="text-sm text-slate-500">Start your first assessment to see results here</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {(showHistory ? examHistory : examHistory.slice(0, 3)).map((exam, index) => (
                      <div key={exam.id} className="flex items-center justify-between p-4 bg-slate-50/50 rounded-lg">
                        <div className="flex items-center space-x-4">
                          <div className="w-10 h-10 bg-calm-blue/10 rounded-full flex items-center justify-center">
                            <span className="text-sm font-medium text-calm-blue">#{index + 1}</span>
                          </div>
                          <div>
                            <h4 className="font-medium text-slate-800">{exam.title}</h4>
                            <div className="flex items-center space-x-4 text-sm text-slate-500">
                              <span>{format(exam.completedAt, 'MMM d, yyyy')}</span>
                              <span>{formatDuration(exam.duration)}</span>
                              <span>{exam.questionsCount} questions</span>
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center space-x-3">
                          <Badge className={getScoreBadgeColor(exam.score)}>
                            {exam.score}%
                          </Badge>
                          <Button 
                            variant="ghost" 
                            size="sm"
                            onClick={() => handleViewResults(exam.id)}
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Progress Overview */}
            <Card className="soft-shadow border-0 bg-white/80 backdrop-blur-sm">
              <CardHeader>
                <CardTitle className="text-lg text-slate-800">Progress Overview</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <div className="flex justify-between text-sm mb-2">
                    <span className="text-slate-600">Overall Performance</span>
                    <span className="font-medium">{averageScore}%</span>
                  </div>
                  <Progress value={averageScore} className="h-2" />
                </div>
                
                <Separator />
                
                <div className="space-y-3 text-sm">
                  <div className="flex justify-between">
                    <span className="text-slate-600">Fluency</span>
                    <span className="font-medium">Good</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Pronunciation</span>
                    <span className="font-medium">Excellent</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Grammar</span>
                    <span className="font-medium">Very Good</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Vocabulary</span>
                    <span className="font-medium">Good</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Tips */}
            <Card className="soft-shadow border-0 bg-white/80 backdrop-blur-sm">
              <CardHeader>
                <CardTitle className="text-lg text-slate-800">Tips for Success</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm text-slate-600">
                <div className="flex items-start space-x-2">
                  <div className="w-2 h-2 bg-calm-blue rounded-full mt-2 flex-shrink-0"></div>
                  <p>Speak clearly and at a natural pace</p>
                </div>
                <div className="flex items-start space-x-2">
                  <div className="w-2 h-2 bg-calm-blue rounded-full mt-2 flex-shrink-0"></div>
                  <p>Use the thinking time to organize your thoughts</p>
                </div>
                <div className="flex items-start space-x-2">
                  <div className="w-2 h-2 bg-calm-blue rounded-full mt-2 flex-shrink-0"></div>
                  <p>Practice in a quiet environment</p>
                </div>
                <div className="flex items-start space-x-2">
                  <div className="w-2 h-2 bg-calm-blue rounded-full mt-2 flex-shrink-0"></div>
                  <p>Review your recordings to identify areas for improvement</p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  )
} 