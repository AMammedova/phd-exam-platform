

"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Clock, Mic, SkipForward, AlertCircle, CheckCircle, Loader2 } from "lucide-react";
import { useAudioRecorder } from "@/hooks/use-audio-recorder";
import { useExamSession } from "@/hooks/useExamSession";
import AudioPlayback from "@/components/ui/audio-playback";


// Types
interface ExamQuestion {
  id: string;
  type: string;
  thinkDurationSeconds: number;
  answerDurationSeconds: number;
  promptText: string;
  promptResourceUrl: string | null;
  sequence: number;
}

interface ExamData {
  id: string;
  title: string;
  description: string;
  questions: ExamQuestion[];
}

interface ExamSessionResponse {
  id: string;
  userId: string;
  exam: ExamData;
  startedAt: string;
  status: string;
}

type ExamPhase = "thinking" | "recording" | "completed";

export default function ExamInterface() {
  const router = useRouter();
  const {
    isRecording,
    recording,
    error: recordingError,
    recordingTime,
    startRecording,
    stopRecording,
    clearRecording,
    isSupported,
  } = useAudioRecorder();

  const {
    questionResponses,
    isSubmitting,
    submitError,
    addQuestionResponse,
    updateCurrentResponse,
    submitExamSession,
    clearResponses,
    getResponseByQuestionId,
    getTotalDuration,
    getTotalSize,
  } = useExamSession();

  // ✅ Hooks - Always at the top
  const [examSession, setExamSession] = useState<ExamSessionResponse | null>(null);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [phase, setPhase] = useState<ExamPhase>("thinking");
  const [timeLeft, setTimeLeft] = useState(0);
  const [currentResponse, setCurrentResponse] = useState<any | null>(null);
  const [waveformBars] = useState(Array.from({ length: 20 }, () => Math.random() * 100));

  const examQuestions = examSession?.exam?.questions || [];

  useEffect(() => {
    if (typeof window !== "undefined") {
      const stored = localStorage.getItem("examSession");
      if (stored) setExamSession(JSON.parse(stored));
    }
  }, []);

  useEffect(() => {
    if (examQuestions.length > 0 && currentQuestionIndex < examQuestions.length) {
      const currentQuestionData = examQuestions[currentQuestionIndex];
      // For testing: always use 10 seconds for both phases
      setTimeLeft(10); // static 10 seconds for thinking
      setPhase("thinking");
      setCurrentResponse({
        questionId: currentQuestionData.id,
        startTime: new Date(),
        endTime: null,
        thinkingStartTime: new Date(),
        recordingStartTime: null,
        recording: null,
        sequence: currentQuestionData.sequence,
      });
    }
  }, [currentQuestionIndex, examSession]);

  useEffect(() => {
    if (timeLeft > 0) {
      const timer = setTimeout(() => setTimeLeft(timeLeft - 1), 1000);
      return () => clearTimeout(timer);
    } else {
      if (phase === "thinking") {
        setPhase("recording");
        setTimeLeft(10); // 10 seconds for recording
        handleStartRecording();
      } else if (phase === "recording" && isRecording) {
        handleStopRecording();
      }
    }
  }, [timeLeft, phase, isRecording]);

  // Handle recording start delay
  useEffect(() => {
    if (phase === "recording" && !isRecording && timeLeft === 10) {
      // Small delay to ensure UI is ready before starting recording
      const startDelay = setTimeout(() => {
        handleStartRecording();
      }, 500);
      return () => clearTimeout(startDelay);
    }
  }, [phase, isRecording, timeLeft]);

  // Handle recording completion
  useEffect(() => {
    if (recording && phase === "recording") {
      console.log("✅ Recording tamamlandı, completed mərhələsinə keçilir...");
      setPhase("completed");
      setTimeLeft(0); // Stop the timer
    }
  }, [recording, phase]);

  // Debug recording status - only log important changes
  useEffect(() => {
    if (phase === "recording" && isRecording && timeLeft > 0) {
      console.log("🎤 Recording başladı - müddət:", timeLeft, "saniyə");
    }
  }, [isRecording, phase, timeLeft]);

  const handleStartRecording = async () => {
    try {
      console.log("🎤 Recording başladılır...");
      await startRecording();
    } catch (error) {
      console.error("❌ Recording başlama xətası:", error);
    }
  };

  const handleStopRecording = async () => {
    try {
      console.log("🛑 Recording dayandırılır...");
      const result = await stopRecording();
      
      if (currentResponse && result) {
        const updatedResponse = {
          ...currentResponse,
          endTime: new Date(),
          recording: result,
        };
        setCurrentResponse(updatedResponse);
        // useExamSession hook-u vasitəsilə əlavə et
        addQuestionResponse(updatedResponse);
      }
    } catch (error) {
      console.error("❌ Recording dayandırma xətası:", error);
    }
  };

  const handleNext = () => {
    clearRecording();
    if (currentQuestionIndex < examQuestions.length - 1) {
      setCurrentQuestionIndex(currentQuestionIndex + 1);
    } else {
      handleSubmitExam();
    }
  };

  const handleSubmitExam = async () => {
    if (!examSession?.id) {
      console.error("❌ Exam session ID tapılmadı");
      return;
    }

    try {
      await submitExamSession(examSession.id);
    } catch (error) {
      console.error("❌ İmtahan göndərmə xətası:", error);
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  // 🧠 Conditional returns AFTER all hooks
  if (!isSupported) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardContent className="p-6">
            <Alert className="border-red-200 bg-red-50">
              <AlertCircle className="h-4 w-4 text-red-600" />
              <AlertDescription className="text-red-700">
                Bu brauzer audio qeydiyyatını dəstəkləmir. Lütfən başqa brauzer istifadə edin.
              </AlertDescription>
            </Alert>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (recordingError) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardContent className="p-6">
            <Alert className="border-red-200 bg-red-50">
              <AlertCircle className="h-4 w-4 text-red-600" />
              <AlertDescription className="text-red-700">
                {recordingError || "Audio qeydiyyatı başladıla bilmədi. Brauzer parametrlərini yoxlayın."}
              </AlertDescription>
            </Alert>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!examSession) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardContent className="p-6 text-center">
            <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-calm-blue" />
            <p className="text-slate-600">İmtahan sessiyası yüklənir...</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (examQuestions.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardContent className="p-6">
            <Alert className="border-yellow-200 bg-yellow-50">
              <AlertCircle className="h-4 w-4 text-yellow-600" />
              <AlertDescription className="text-yellow-700">
                Bu imtahan sessiyası üçün sual tapılmadı.
              </AlertDescription>
            </Alert>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Define currentQuestionData and progress after all conditional returns
  const currentQuestionData = examQuestions[currentQuestionIndex];
  const progress = ((currentQuestionIndex + 1) / examQuestions.length) * 100;

  // Continue with rendering the full component UI as you had it...

  return (
    <div className="min-h-screen p-4 md:p-8">
      <div className="max-w-4xl mx-auto">
        {/* Progress Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <h1 className="text-2xl font-bold text-slate-800">
              {examSession.exam.title || "Danışıq Təcrübəsi"}
            </h1>
            <Badge variant="outline" className="text-sm">
              Sual {currentQuestionIndex + 1} / {examQuestions.length}
            </Badge>
          </div>
          <Progress value={progress} className="h-2 bg-slate-200" />
          <div className="flex justify-center mt-4 space-x-2">
            {examQuestions.map((question: ExamQuestion, index: number) => (
              <div
                key={question.id}
                className={`w-3 h-3 rounded-full ${index < currentQuestionIndex
                  ? "bg-sage-green"
                  : index === currentQuestionIndex
                    ? "bg-calm-blue"
                    : "bg-slate-200"
                  }`}
              />
            ))}
          </div>
        </div>
        {/* Errors */}
        {(recordingError || submitError) && (
          <Alert className="mb-6 border-red-200 bg-red-50">
            <AlertCircle className="h-4 w-4 text-red-600" />
            <AlertDescription className="text-red-700">
              {recordingError || submitError}
            </AlertDescription>
          </Alert>
        )}
        {/* Main Content */}
        <div className="grid gap-8 lg:grid-cols-3">
          {/* Question Card */}
          <div className="lg:col-span-2">
            <Card className="soft-shadow border-0 bg-white/80 backdrop-blur-sm h-full">
              <CardHeader>
                <CardTitle className="text-lg text-slate-800">Sual {currentQuestionIndex + 1}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                {currentQuestionData.promptResourceUrl && (
                  <div className="flex justify-center">
                    <img
                      src={currentQuestionData.promptResourceUrl || "/placeholder.svg"}
                      alt="Sual şəkli"
                      className="max-w-full h-auto rounded-xl shadow-sm"
                    />
                  </div>
                )}
                <div className="p-6 bg-soft-blue/20 rounded-xl">
                  <p className="text-slate-700 leading-relaxed text-lg">{currentQuestionData.promptText}</p>
                </div>
              </CardContent>
            </Card>
          </div>
          {/* Timer and Recording Card */}
          <div className="space-y-6">
            {/* Timer Card */}
            <Card className="soft-shadow border-0 bg-white/80 backdrop-blur-sm">
              <CardContent className="p-6">
                <div className="text-center space-y-4">
                  <div className="flex items-center justify-center space-x-2 mb-4">
                    {phase === "thinking" ? (
                      <>
                        <Clock className="h-5 w-5 text-calm-blue" />
                        <span className="text-sm font-medium text-slate-600">Düşünmə Vaxtı</span>
                      </>
                    ) : phase === "recording" ? (
                      <>
                        <Mic className="h-5 w-5 text-red-500" />
                        <span className="text-sm font-medium text-slate-600">
                          {isRecording ? "🎤 Qeydiyyat" : "Qeydiyyata hazırlanır..."}
                        </span>
                      </>
                    ) : (
                      <>
                        <CheckCircle className="h-5 w-5 text-sage-green" />
                        <span className="text-sm font-medium text-slate-600">Tamamlandı</span>
                      </>
                    )}
                  </div>
                  <div className="relative">
                    <div
                      className={`w-24 h-24 rounded-full border-4 flex items-center justify-center mx-auto ${phase === "thinking"
                        ? "border-calm-blue bg-soft-blue/20"
                        : phase === "recording"
                          ? "border-red-500 bg-red-50"
                          : "border-sage-green bg-pastel-green/20"
                        }`}
                    >
                      <span className="text-2xl font-bold text-slate-800">
                        {phase === "completed" ? "✓" : formatTime(timeLeft)}
                      </span>
                    </div>
                    {phase === "recording" && isRecording && (
                      <>
                        <div className="absolute inset-0 rounded-full border-4 border-red-500 animate-pulse-gentle" />
                        <div className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 rounded-full flex items-center justify-center">
                          <div className="w-2 h-2 bg-white rounded-full animate-pulse" />
                        </div>
                      </>
                    )}
                  </div>
                  {phase === "thinking" && (
                    <p className="text-sm text-slate-600">Cavabınız haqqında düşünün</p>
                  )}
                  {phase === "recording" && (
                    <div className="space-y-2">
                      <p className="text-sm text-slate-600">
                        {isRecording ? "Aydın və rahat tempdə danışın" : "Qeydiyyata hazırlanır..."}
                      </p>
                      {!isRecording && (
                        <div className="flex items-center justify-center space-x-2">
                          <Loader2 className="h-4 w-4 animate-spin text-calm-blue" />
                          <span className="text-xs text-slate-500">Mikrofon icazəsi yoxlanılır...</span>
                        </div>
                      )}
                      {isRecording && (
                        <div className="flex items-center justify-center space-x-2">
                          <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
                          <span className="text-xs text-red-600 font-medium">Qeydiyyat aktiv</span>
                        </div>
                      )}
                      {timeLeft === 0 && !isRecording && (
                        <div className="flex items-center justify-center space-x-2">
                          <div className="w-2 h-2 bg-yellow-500 rounded-full animate-pulse" />
                          <span className="text-xs text-yellow-600 font-medium">Qeydiyyat tamamlanır...</span>
                        </div>
                      )}
                    </div>
                  )}
                  {phase === "completed" && recording && (
                    <div className="space-y-2">
                      <p className="text-sm text-slate-600">Qeydiyyat tamamlandı</p>
                      <p className="text-xs text-slate-500">
                        Müddət: {Math.round(recording.duration / 1000)}s | Ölçü: {Math.round(recording.size / 1024)}KB
                      </p>
                      {recording.format.includes('mp4') && (
                        <p className="text-xs text-yellow-600">
                          ⚠️ MP4 formatı - bəzi brauzerlərdə problem ola bilər
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
            {/* Recording Visualization */}
            {phase === "recording" && isRecording && (
              <Card className="soft-shadow border-0 bg-white/80 backdrop-blur-sm">
                <CardContent className="p-6">
                  <div className="text-center space-y-4">
                    <div className="flex items-center justify-center space-x-2 mb-4">
                      <div className="w-3 h-3 bg-red-500 rounded-full animate-pulse-gentle" />
                      <span className="text-sm font-medium text-slate-600">Qeydiyyat davam edir</span>
                    </div>
                    <div className="text-center mb-4">
                      <div className="text-2xl font-bold text-red-600">
                        {formatTime(recordingTime)} / {formatTime(10)}
                      </div>
                      <div className="text-sm text-slate-600 mt-1">
                        Qeydiyyat müddəti
                      </div>
                    </div>
                    <div className="flex items-end justify-center space-x-1 h-16">
                      {waveformBars.map((height, index) => (
                        <div
                          key={index}
                          className="bg-calm-blue rounded-full animate-wave"
                          style={{
                            width: "4px",
                            height: `${Math.max(height * 0.4, 8)}px`,
                            animationDelay: `${index * 0.1}s`,
                          }}
                        />
                      ))}
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}
            {/* Audio Playback */}
            {phase === "completed" && recording && (
              <Card className="soft-shadow border-0 bg-white/80 backdrop-blur-sm">
                <CardContent className="p-6">
                  <div className="space-y-4">
                    <h3 className="text-sm font-medium text-slate-700 text-center">Qeydiyyatınızı dinləyin</h3>
                    <AudioPlayback recording={recording} />
                  </div>
                </CardContent>
              </Card>
            )}
            {/* Progress Summary */}
            {questionResponses.length > 0 && (
              <Card className="soft-shadow border-0 bg-white/80 backdrop-blur-sm">
                <CardContent className="p-6">
                  <h3 className="text-sm font-medium text-slate-700 mb-4 text-center">
                    İmtahan Proqresi
                  </h3>
                  <div className="space-y-3">
                    <div className="flex justify-between items-center">
                      <span className="text-xs text-slate-600">Cavablandırılmış suallar:</span>
                      <span className="text-sm font-medium text-sage-green">
                        {questionResponses.length} / {examQuestions.length}
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-xs text-slate-600">Ümumi müddət:</span>
                      <span className="text-sm font-medium text-slate-800">
                        {Math.round(getTotalDuration() / 1000)}s
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-xs text-slate-600">Ümumi ölçü:</span>
                      <span className="text-sm font-medium text-slate-800">
                        {Math.round(getTotalSize() / 1024)}KB
                      </span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Next Button */}
            {phase === "completed" && !isSubmitting && (
              <Button
                onClick={handleNext}
                className="w-full h-12 rounded-xl bg-calm-blue hover:bg-calm-blue/90 text-white font-medium gentle-transition"
              >
                {currentQuestionIndex < examQuestions.length - 1 ? (
                  <>
                    <SkipForward className="h-4 w-4 mr-2" />
                    Növbəti Sual
                  </>
                ) : (
                  <>
                    <CheckCircle className="h-4 w-4 mr-2" />
                    İmtahanı Təsdiq Et
                  </>
                )}
              </Button>
            )}
            {/* Submitting State */}
            {isSubmitting && (
              <Card className="soft-shadow border-0 bg-white/80 backdrop-blur-sm">
                <CardContent className="p-6 text-center">
                  <div className="space-y-4">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-calm-blue mx-auto"></div>
                    <p className="text-sm text-slate-600">İmtahanınız göndərilir...</p>
                    <p className="text-xs text-slate-500">Qeydiyyatlarınız yüklənir, gözləyin</p>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
