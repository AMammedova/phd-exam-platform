"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { CheckCircle, Download, Play, Clock, Mic, AlertCircle, Loader2, Home, RefreshCw } from "lucide-react"
// import { examAPI } from "@/lib/exam-api"
import { ExamResult, QuestionResult } from "@/types/exam"

export default function SubmissionPage() {
  const router = useRouter()
  const [examResult, setExamResult] = useState<ExamResult | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [playingAudio, setPlayingAudio] = useState<string | null>(null)

  useEffect(() => {
    // Simulate loading for user experience
    const timer = setTimeout(() => {
      setIsLoading(false)
    }, 2000)

    return () => clearTimeout(timer)
  }, [])

  const loadExamResult = async () => {
    try {
      setIsLoading(true)
      setError(null)
      // API integration will be added later
      // For now, show success message
      setExamResult(null)
    } catch (err) {
      console.error('Failed to load exam result:', err)
      setError('Failed to load exam results. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  const handleDownloadCertificate = async () => {
    try {
      // const blob = await examAPI.downloadCertificate()
          const url = URL.createObjectURL(new Blob())
          const a = document.createElement('a')
      a.href = url
      a.download = 'exam-certificate.pdf'
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
    } catch (error) {
      console.error('Failed to download certificate:', error)
    }
  }

  const toggleAudio = (audioUrl: string) => {
    if (playingAudio === audioUrl) {
      setPlayingAudio(null)
    } else {
      setPlayingAudio(audioUrl)
    }
  }

  const formatDuration = (durationMs: number) => {
    const seconds = Math.floor(durationMs / 1000)
    const minutes = Math.floor(seconds / 60)
    const remainingSeconds = seconds % 60
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`
  }

  const formatScore = (score: number) => {
    return Math.round(score * 100) / 100
  }

  const getScoreColor = (score: number) => {
    if (score >= 80) return "text-green-600"
    if (score >= 60) return "text-yellow-600"
    return "text-red-600"
  }

  const getScoreBadgeColor = (score: number) => {
    if (score >= 80) return "bg-green-100 text-green-800"
    if (score >= 60) return "bg-yellow-100 text-yellow-800"
    return "bg-red-100 text-red-800"
  }

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardContent className="p-6 text-center">
            <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-calm-blue" />
            <h2 className="text-lg font-semibold mb-2">Loading Results...</h2>
            <p className="text-sm text-slate-600">Please wait while we process your exam results</p>
          </CardContent>
        </Card>
              </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardContent className="p-6">
            <Alert className="border-red-200 bg-red-50">
              <AlertCircle className="h-4 w-4 text-red-600" />
              <AlertDescription className="text-red-700">
                {error}
              </AlertDescription>
            </Alert>
            <div className="mt-4 space-y-2">
              <Button onClick={loadExamResult} variant="outline" className="w-full">
                <RefreshCw className="h-4 w-4 mr-2" />
                Try Again
              </Button>
              <Button onClick={() => router.push("/dashboard")} className="w-full">
                <Home className="h-4 w-4 mr-2" />
                Back to Dashboard
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  // Show success message when no results are available yet
  if (!examResult) {
    return (
      <div className="min-h-screen p-4 md:p-8">
        <div className="max-w-2xl mx-auto">
          {/* Success Header */}
          <div className="text-center mb-8">
            <div className="flex justify-center mb-6">
              <div className="w-20 h-20 bg-sage-green rounded-full flex items-center justify-center animate-pulse-gentle">
                <CheckCircle className="h-10 w-10 text-white" />
              </div>
            </div>
            <h1 className="text-3xl font-bold text-slate-800 mb-4">İmtahan Uğurla Göndərildi!</h1>
            <p className="text-lg text-slate-600 mb-2">Danışıq imtahanınız tamamlandı və sistem tərəfindən qəbul edildi.</p>
            <p className="text-sm text-slate-500">Nəticələr tezliklə hazır olacaq və sizə bildiriləcək.</p>
          </div>

          {/* Status Card */}
          <Card className="mb-8 soft-shadow border-0 bg-white/80 backdrop-blur-sm">
            <CardContent className="p-8 text-center">
              <div className="space-y-6">
                <div className="flex items-center justify-center space-x-3">
                  <div className="w-3 h-3 bg-sage-green rounded-full animate-pulse"></div>
                  <span className="text-lg font-medium text-slate-700">İmtahan İşlənir</span>
                </div>
                
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-slate-600">Audio faylları yükləndi</span>
                    <CheckCircle className="h-5 w-5 text-sage-green" />
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-slate-600">Sistem tərəfindən qəbul edildi</span>
                    <CheckCircle className="h-5 w-5 text-sage-green" />
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-slate-600">Qiymətləndirmə prosesi</span>
                    <Loader2 className="h-5 w-5 text-calm-blue animate-spin" />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Information Card */}
          <Card className="mb-8 soft-shadow border-0 bg-white/80 backdrop-blur-sm">
            <CardContent className="p-6">
              <h3 className="text-lg font-semibold mb-4 text-slate-800">Növbəti Addımlar</h3>
              <div className="space-y-3 text-sm text-slate-600">
                <div className="flex items-start space-x-3">
                  <div className="w-2 h-2 bg-calm-blue rounded-full mt-2"></div>
                  <p>İmtahan nəticələri 24-48 saat ərzində hazır olacaq</p>
                </div>
                <div className="flex items-start space-x-3">
                  <div className="w-2 h-2 bg-calm-blue rounded-full mt-2"></div>
                  <p>Nəticələr email vasitəsilə göndəriləcək</p>
                </div>
                <div className="flex items-start space-x-3">
                  <div className="w-2 h-2 bg-calm-blue rounded-full mt-2"></div>
                  <p>Dashboard-da nəticələri yoxlaya bilərsiniz</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Actions */}
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button
              onClick={() => router.push("/dashboard")}
              className="flex items-center justify-center space-x-2 h-12 px-8 bg-calm-blue hover:bg-calm-blue/90 text-white"
            >
              <Home className="h-4 w-4" />
              <span>Dashboard-a Qayıt</span>
            </Button>
            
            <Button
              onClick={() => router.push("/create-session")}
              variant="outline"
              className="flex items-center justify-center space-x-2 h-12 px-8"
            >
              <RefreshCw className="h-4 w-4" />
              <span>Yeni İmtahan</span>
            </Button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen p-4 md:p-8">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="flex justify-center mb-4">
            <div className="w-16 h-16 bg-sage-green rounded-full flex items-center justify-center">
              <CheckCircle className="h-8 w-8 text-white" />
            </div>
          </div>
          <h1 className="text-3xl font-bold text-slate-800 mb-2">Exam Submitted Successfully!</h1>
          <p className="text-slate-600">Your speaking exam has been completed and evaluated.</p>
        </div>

        {/* Overall Score Card */}
        <Card className="mb-8 soft-shadow border-0 bg-white/80 backdrop-blur-sm">
          <CardHeader className="text-center">
            <CardTitle className="text-2xl text-slate-800">Overall Score</CardTitle>
          </CardHeader>
          <CardContent className="text-center space-y-6">
            <div className="space-y-2">
              <div className={`text-6xl font-bold ${getScoreColor(examResult.overallScore)}`}>
                {formatScore(examResult.overallScore)}%
              </div>
              <Badge className={`${getScoreBadgeColor(examResult.overallScore)} text-sm px-3 py-1`}>
                {examResult.overallScore >= 80 ? "Excellent" : 
                 examResult.overallScore >= 60 ? "Good" : "Needs Improvement"}
              </Badge>
            </div>
            
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>Progress</span>
                <span>{formatScore(examResult.overallScore)}%</span>
              </div>
              <Progress value={examResult.overallScore} className="h-2" />
            </div>

            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-slate-600">Total Questions</p>
                <p className="font-semibold">{examResult.totalQuestions}</p>
              </div>
              <div>
                <p className="text-slate-600">Total Duration</p>
                <p className="font-semibold">{formatDuration(examResult.totalDuration)}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Detailed Results */}
        <div className="space-y-6 mb-8">
          <h2 className="text-xl font-semibold text-slate-800">Question Results</h2>
          
          {examResult.questions.map((question: QuestionResult, index: number) => (
            <Card key={question.questionId} className="soft-shadow border-0 bg-white/80 backdrop-blur-sm">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg">Question {index + 1}</CardTitle>
                  <Badge className={`${getScoreBadgeColor(question.score)} text-sm`}>
                    {formatScore(question.score)}%
                  </Badge>
                    </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div className="flex items-center space-x-2">
                    <Clock className="h-4 w-4 text-slate-500" />
                    <span>Duration: {formatDuration(question.duration)}</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Mic className="h-4 w-4 text-slate-500" />
                    <span>Size: {Math.round(question.size / 1024)}KB</span>
                    </div>
                  </div>

                {question.audioUrl && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium">Recording</span>
                    <Button
                      variant="outline"
                      size="sm"
                        onClick={() => toggleAudio(question.audioUrl!)}
                    >
                      <Play className="h-4 w-4 mr-2" />
                        {playingAudio === question.audioUrl ? "Pause" : "Play"}
                    </Button>
                    </div>
                    {playingAudio === question.audioUrl && (
                      <audio
                        controls
                        autoPlay
                        src={question.audioUrl}
                        className="w-full"
                        onEnded={() => setPlayingAudio(null)}
                      />
                    )}
                  </div>
                )}

                {question.feedback && (
                  <div className="p-4 bg-slate-50 rounded-lg">
                    <p className="text-sm font-medium text-slate-700 mb-2">Feedback</p>
                    <p className="text-sm text-slate-600">{question.feedback}</p>
                  </div>
                )}

                {question.transcription && (
                  <div className="p-4 bg-blue-50 rounded-lg">
                    <p className="text-sm font-medium text-blue-700 mb-2">Transcription</p>
                    <p className="text-sm text-blue-600 italic">"{question.transcription}"</p>
                  </div>
                )}

                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Score</span>
                    <span className={getScoreColor(question.score)}>{formatScore(question.score)}%</span>
                  </div>
                  <Progress value={question.score} className="h-2" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Actions */}
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button
            onClick={handleDownloadCertificate}
            className="flex items-center justify-center space-x-2 h-12 px-6 bg-sage-green hover:bg-sage-green/90 text-white"
              >
            <Download className="h-4 w-4" />
            <span>Download Certificate</span>
              </Button>

                  <Button
            onClick={() => router.push("/dashboard")}
            variant="outline"
            className="flex items-center justify-center space-x-2 h-12 px-6"
          >
            <Home className="h-4 w-4" />
            <span>Back to Dashboard</span>
                    </Button>
                  </div>

        {/* Exam Summary */}
        <Card className="mt-8 soft-shadow border-0 bg-white/80 backdrop-blur-sm">
          <CardContent className="p-6">
            <h3 className="text-lg font-semibold mb-4">Exam Summary</h3>
            <div className="text-sm text-slate-600 space-y-2">
              <p><strong>Submitted:</strong> {examResult.submittedAt.toLocaleString()}</p>
              <p><strong>Session ID:</strong> {examResult.sessionId}</p>
              <p><strong>Total Questions:</strong> {examResult.totalQuestions}</p>
              <p><strong>Total Duration:</strong> {formatDuration(examResult.totalDuration)}</p>
              <p><strong>Overall Score:</strong> {formatScore(examResult.overallScore)}%</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
