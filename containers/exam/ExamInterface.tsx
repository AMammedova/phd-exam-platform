'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Separator } from '@/components/ui/separator';
import {
  Clock,
  Mic,
  Play,
  Pause,
  Square,
  SkipForward,
  AlertCircle,
  CheckCircle,
  Loader2,
  Volume2,
  RefreshCw,
  Home,
  Eye,
  EyeOff,
} from 'lucide-react';
import { useExamContext } from '@/contexts/ExamContext';
import { useAudioRecorder } from '@/hooks/use-audio-recorder';
import AudioPlayback from '@/components/ui/audio-playback';

interface TimerDisplayProps {
  timeLeft: number;
  phase: string;
  isActive: boolean;
}

function TimerDisplay({ timeLeft, phase, isActive }: TimerDisplayProps) {
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const getPhaseIcon = () => {
    switch (phase) {
      case 'thinking':
        return <Clock className="h-6 w-6 text-calm-blue" />;
      case 'recording':
        return <Mic className="h-6 w-6 text-red-500" />;
      case 'reviewing':
        return <Eye className="h-6 w-6 text-sage-green" />;
      default:
        return <CheckCircle className="h-6 w-6 text-sage-green" />;
    }
  };

  const getPhaseLabel = () => {
    switch (phase) {
      case 'thinking':
        return 'Thinking Time';
      case 'recording':
        return 'Recording';
      case 'reviewing':
        return 'Review';
      default:
        return 'Completed';
    }
  };

  const getBorderColor = () => {
    switch (phase) {
      case 'thinking':
        return 'border-calm-blue';
      case 'recording':
        return 'border-red-500';
      case 'reviewing':
        return 'border-sage-green';
      default:
        return 'border-sage-green';
    }
  };

  const getBgColor = () => {
    switch (phase) {
      case 'thinking':
        return 'bg-soft-blue/20';
      case 'recording':
        return 'bg-red-50';
      case 'reviewing':
        return 'bg-pastel-green/20';
      default:
        return 'bg-pastel-green/20';
    }
  };

  return (
    <div className="text-center space-y-4">
      <div className="flex items-center justify-center space-x-2 mb-4">
        {getPhaseIcon()}
        <span className="text-sm font-medium text-slate-600">{getPhaseLabel()}</span>
      </div>
      
      <div className="relative">
        <div
          className={`w-32 h-32 rounded-full border-4 flex items-center justify-center mx-auto ${getBorderColor()} ${getBgColor()}`}
        >
          <span className="text-3xl font-bold text-slate-800">
            {phase === 'completed' || phase === 'reviewing' ? '✓' : formatTime(timeLeft)}
          </span>
        </div>
        
        {phase === 'recording' && isActive && (
          <>
            <div className="absolute inset-0 rounded-full border-4 border-red-500 animate-pulse" />
            <div className="absolute -top-2 -right-2 w-8 h-8 bg-red-500 rounded-full flex items-center justify-center">
              <div className="w-3 h-3 bg-white rounded-full animate-pulse" />
            </div>
          </>
        )}
      </div>

      <div className="text-center">
        {phase === 'thinking' && (
          <p className="text-sm text-slate-600">Think about your response</p>
        )}
        {phase === 'recording' && isActive && (
          <p className="text-sm text-slate-600">Speak clearly and naturally</p>
        )}
        {phase === 'reviewing' && (
          <p className="text-sm text-slate-600">Review your recording before continuing</p>
        )}
      </div>
    </div>
  );
}

interface WaveformVisualizerProps {
  isActive: boolean;
  recordingTime: number;
  maxDuration: number;
}

function WaveformVisualizer({ isActive, recordingTime, maxDuration }: WaveformVisualizerProps) {
  const [waveformBars] = useState(Array.from({ length: 20 }, () => Math.random() * 100));

  return (
    <div className="space-y-4">
      <div className="text-center">
        <div className="text-2xl font-bold text-red-600">
          {Math.floor(recordingTime / 60)}:{(recordingTime % 60).toString().padStart(2, '0')} / {Math.floor(maxDuration / 60)}:{(maxDuration % 60).toString().padStart(2, '0')}
        </div>
        <div className="text-sm text-slate-600 mt-1">Recording Duration</div>
      </div>
      
      <div className="flex items-end justify-center space-x-1 h-16">
        {waveformBars.map((height, index) => (
          <div
            key={index}
            className={`rounded-full transition-all duration-150 ${
              isActive ? 'bg-red-500' : 'bg-slate-300'
            }`}
            style={{
              width: '4px',
              height: `${Math.max(height * 0.4, 8)}px`,
              transform: isActive ? `scaleY(${0.5 + Math.random() * 0.5})` : 'scaleY(1)',
              animationDelay: `${index * 0.1}s`,
            }}
          />
        ))}
      </div>
    </div>
  );
}

export default function ExamInterface() {
  const router = useRouter();
  const {
    state,
    dispatch,
    loadExamSession,
    startQuestion,
    completeRecording,
    nextQuestion,
    submitExam,
    currentQuestion,
    progress,
    isLastQuestion,
    totalDuration,
    totalSize,
  } = useExamContext();

  const {
    isRecording,
    recording,
    error: recordingError,
    recordingTime,
    recordingState,
    startRecording,
    stopRecording,
    pauseRecording,
    resumeRecording,
    clearRecording,
    retryRecording,
    isSupported,
    hasPermission,
    checkPermission,
  } = useAudioRecorder();

  const [showInstructions, setShowInstructions] = useState(true);
  const timerIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const stateRef = useRef(state);
  const isRecordingRef = useRef(isRecording);

  // Keep refs updated
  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  useEffect(() => {
    isRecordingRef.current = isRecording;
  }, [isRecording]);

  // Load exam session on mount
  useEffect(() => {
    loadExamSession();
  }, [loadExamSession]);

  // Start first question when session is loaded
  useEffect(() => {
    if (state.session && state.currentQuestionIndex === 0 && state.phase === 'thinking' && state.timeLeft === 0) {
      startQuestion(0);
    }
  }, [state.session, state.currentQuestionIndex, state.phase, state.timeLeft, startQuestion]);

  // Handle timer logic
  useEffect(() => {
    // Clear existing timer
    if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = null;
    }

    if (state.timeLeft > 0 && (state.phase === 'thinking' || state.phase === 'recording')) {
      timerIntervalRef.current = setInterval(() => {
        dispatch({ type: 'TICK_TIMER' });
      }, 1000);
    }

    return () => {
      if (timerIntervalRef.current) {
        clearInterval(timerIntervalRef.current);
        timerIntervalRef.current = null;
      }
    };
  }, [state.timeLeft, state.phase]);

  // Handle phase transitions separately to avoid dependency issues
  useEffect(() => {
    if (state.timeLeft === 0) {
      if (state.phase === 'thinking') {
        // Use setTimeout to avoid immediate re-render
        setTimeout(() => {
          handleStartRecording();
        }, 100);
      } else if (state.phase === 'recording' && isRecording) {
        setTimeout(() => {
          handleStopRecording();
        }, 100);
      }
    }
  }, [state.timeLeft, state.phase, isRecording]);

  // Handle recording completion
  useEffect(() => {
    if (recording && state.phase === 'recording') {
      completeRecording(recording);
    }
  }, [recording, state.phase, completeRecording]);

  const handleStartRecording = useCallback(async () => {
    try {
      dispatch({ type: 'SET_PHASE', payload: 'recording' });
      const answerDuration = currentQuestion?.answerDurationSeconds || 60;
      dispatch({ type: 'SET_TIME_LEFT', payload: answerDuration });
      
      // Small delay to ensure UI is updated
      setTimeout(async () => {
        await startRecording();
      }, 500);
    } catch (error) {
      console.error('Failed to start recording:', error);
    }
  }, [currentQuestion?.answerDurationSeconds, startRecording]);

  const handleStopRecording = useCallback(async () => {
    try {
      await stopRecording();
    } catch (error) {
      console.error('Failed to stop recording:', error);
    }
  }, [stopRecording]);

  const handleNext = useCallback(() => {
    clearRecording();
    if (isLastQuestion) {
      submitExam();
    } else {
      nextQuestion();
    }
  }, [clearRecording, isLastQuestion, submitExam, nextQuestion]);

  const handleRetry = useCallback(async () => {
    clearRecording();
    dispatch({ type: 'SET_PHASE', payload: 'thinking' });
    const thinkingTime = currentQuestion?.thinkDurationSeconds || 30;
    dispatch({ type: 'SET_TIME_LEFT', payload: thinkingTime });
  }, [clearRecording, dispatch, currentQuestion]);

  const handleSkipQuestion = useCallback(() => {
    clearRecording();
    nextQuestion();
  }, [clearRecording, nextQuestion]);

  // Check browser support and permissions
  if (!isSupported) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardContent className="p-6">
            <Alert className="border-red-200 bg-red-50">
              <AlertCircle className="h-4 w-4 text-red-600" />
              <AlertDescription className="text-red-700">
                Your browser doesn't support audio recording. Please use Chrome, Firefox, or Safari.
              </AlertDescription>
            </Alert>
            <div className="mt-4">
              <Button onClick={() => router.push('/dashboard')} className="w-full">
                <Home className="h-4 w-4 mr-2" />
                Back to Dashboard
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Show loading state
  if (state.isLoadingSession || !state.session) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardContent className="p-6 text-center">
            <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-calm-blue" />
            <p className="text-slate-600">Loading exam session...</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Show error state
  if (state.sessionError) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardContent className="p-6">
            <Alert className="border-red-200 bg-red-50">
              <AlertCircle className="h-4 w-4 text-red-600" />
              <AlertDescription className="text-red-700">
                {state.sessionError}
              </AlertDescription>
            </Alert>
            <div className="mt-4 space-y-2">
              <Button onClick={() => loadExamSession()} variant="outline" className="w-full">
                <RefreshCw className="h-4 w-4 mr-2" />
                Try Again
              </Button>
              <Button onClick={() => router.push('/dashboard')} className="w-full">
                <Home className="h-4 w-4 mr-2" />
                Back to Dashboard
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!currentQuestion) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardContent className="p-6">
            <Alert className="border-yellow-200 bg-yellow-50">
              <AlertCircle className="h-4 w-4 text-yellow-600" />
              <AlertDescription className="text-yellow-700">
                No questions found for this exam session.
              </AlertDescription>
            </Alert>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-soft-beige via-warm-white to-soft-blue">
      {/* Instructions Modal */}
      {showInstructions && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <Card className="w-full max-w-2xl">
            <CardHeader>
              <CardTitle className="text-xl text-slate-800 flex items-center">
                <Volume2 className="h-5 w-5 mr-2 text-calm-blue" />
                Exam Instructions
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-3 text-sm text-slate-600">
                <div className="flex items-start space-x-3">
                  <div className="w-2 h-2 bg-calm-blue rounded-full mt-2 flex-shrink-0"></div>
                  <p>You will have <strong>thinking time</strong> before each recording begins automatically.</p>
                </div>
                <div className="flex items-start space-x-3">
                  <div className="w-2 h-2 bg-calm-blue rounded-full mt-2 flex-shrink-0"></div>
                  <p>Recording will start automatically after thinking time and run for a set duration.</p>
                </div>
                <div className="flex items-start space-x-3">
                  <div className="w-2 h-2 bg-calm-blue rounded-full mt-2 flex-shrink-0"></div>
                  <p>Speak clearly and naturally. You can review your recording before proceeding.</p>
                </div>
                <div className="flex items-start space-x-3">
                  <div className="w-2 h-2 bg-calm-blue rounded-full mt-2 flex-shrink-0"></div>
                  <p>Ensure you're in a quiet environment with a working microphone.</p>
                </div>
              </div>
              
              <Separator />
              
              <div className="flex justify-between items-center">
                <div className="text-sm text-slate-500">
                  {state.session.exam?.questions.length} questions • ~{Math.round((state.session.exam?.questions.length || 0) * 2)} minutes
                </div>
                <Button onClick={() => setShowInstructions(false)} className="bg-calm-blue hover:bg-calm-blue/90">
                  Start Exam
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      <div className="max-w-6xl mx-auto p-4 md:p-8">
        {/* Progress Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <h1 className="text-2xl font-bold text-slate-800">
              {state.session.exam?.title || 'Speaking Assessment'}
            </h1>
            <div className="flex items-center space-x-4">
              <Badge variant="outline" className="text-sm">
                Question {state.currentQuestionIndex + 1} / {state.session.exam?.questions.length}
              </Badge>
              <Button 
                variant="ghost" 
                size="sm"
                onClick={() => setShowInstructions(true)}
              >
                <EyeOff className="h-4 w-4 mr-2" />
                Instructions
              </Button>
            </div>
          </div>
          
          <Progress value={progress} className="h-2 bg-slate-200" />
          
          <div className="flex justify-center mt-4 space-x-2">
            {state.session.exam?.questions.map((_, index) => (
              <div
                key={index}
                className={`w-3 h-3 rounded-full ${
                  index < state.currentQuestionIndex
                    ? 'bg-sage-green'
                    : index === state.currentQuestionIndex
                    ? 'bg-calm-blue'
                    : 'bg-slate-200'
                }`}
              />
            ))}
          </div>
        </div>

        {/* Errors */}
        {(recordingError || state.submitError) && (
          <Alert className="mb-6 border-red-200 bg-red-50">
            <AlertCircle className="h-4 w-4 text-red-600" />
            <AlertDescription className="text-red-700">
              {recordingError || state.submitError}
            </AlertDescription>
            {recordingState.retryCount < 3 && (
              <div className="mt-2">
                <Button variant="outline" size="sm" onClick={retryRecording}>
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Retry Recording
                </Button>
              </div>
            )}
          </Alert>
        )}

        <div className="grid gap-8 lg:grid-cols-3">
          {/* Question Content */}
          <div className="lg:col-span-2">
            <Card className="soft-shadow border-0 bg-white/80 backdrop-blur-sm h-full">
              <CardHeader>
                <CardTitle className="text-lg text-slate-800">
                  Question {state.currentQuestionIndex + 1}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                {currentQuestion.promptResourceUrl && (
                  <div className="flex justify-center">
                    <img
                      src={currentQuestion.promptResourceUrl}
                      alt="Question prompt"
                      className="max-w-full h-auto rounded-xl shadow-sm"
                    />
                  </div>
                )}
                
                <div className="p-6 bg-soft-blue/20 rounded-xl">
                  <p className="text-slate-700 leading-relaxed text-lg">
                    {currentQuestion.promptText}
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Timer and Controls */}
          <div className="space-y-6">
            {/* Timer Card */}
            <Card className="soft-shadow border-0 bg-white/80 backdrop-blur-sm">
              <CardContent className="p-6">
                <TimerDisplay
                  timeLeft={state.timeLeft}
                  phase={state.phase}
                  isActive={state.phase === 'recording' && isRecording}
                />
              </CardContent>
            </Card>

            {/* Recording Visualization */}
            {state.phase === 'recording' && isRecording && (
              <Card className="soft-shadow border-0 bg-white/80 backdrop-blur-sm">
                <CardContent className="p-6">
                  <WaveformVisualizer
                    isActive={isRecording}
                    recordingTime={recordingTime}
                    maxDuration={currentQuestion.answerDurationSeconds || 60}
                  />
                </CardContent>
              </Card>
            )}

            {/* Audio Playback */}
            {state.phase === 'reviewing' && recording && (
              <Card className="soft-shadow border-0 bg-white/80 backdrop-blur-sm">
                <CardContent className="p-6">
                  <div className="space-y-4">
                    <h3 className="text-sm font-medium text-slate-700 text-center">
                      Review Your Recording
                    </h3>
                    <AudioPlayback recording={recording} />
                    <div className="text-xs text-slate-500 text-center">
                      Duration: {Math.round(recording.duration / 1000)}s • 
                      Size: {Math.round(recording.size / 1024)}KB
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Progress Summary */}
            {state.responses.length > 0 && (
              <Card className="soft-shadow border-0 bg-white/80 backdrop-blur-sm">
                <CardContent className="p-6">
                  <h3 className="text-sm font-medium text-slate-700 mb-4 text-center">
                    Progress Summary
                  </h3>
                  <div className="space-y-3">
                    <div className="flex justify-between items-center">
                      <span className="text-xs text-slate-600">Completed:</span>
                      <span className="text-sm font-medium text-sage-green">
                        {state.responses.length} / {state.session.exam?.questions.length}
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-xs text-slate-600">Total Duration:</span>
                      <span className="text-sm font-medium text-slate-800">
                        {Math.round(totalDuration / 1000)}s
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-xs text-slate-600">Total Size:</span>
                      <span className="text-sm font-medium text-slate-800">
                        {Math.round(totalSize / 1024)}KB
                      </span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Action Buttons */}
            {state.phase === 'reviewing' && state.canProceed && !state.isSubmitting && (
              <div className="space-y-3">
                <Button
                  onClick={handleNext}
                  className="w-full h-12 rounded-xl bg-calm-blue hover:bg-calm-blue/90 text-white font-medium"
                >
                  {isLastQuestion ? (
                    <>
                      <CheckCircle className="h-4 w-4 mr-2" />
                      Submit Exam
                    </>
                  ) : (
                    <>
                      <SkipForward className="h-4 w-4 mr-2" />
                      Next Question
                    </>
                  )}
                </Button>
                
                <Button
                  onClick={handleRetry}
                  variant="outline"
                  className="w-full h-10 rounded-xl"
                >
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Retry This Question
                </Button>
              </div>
            )}

            {/* Submitting State */}
            {state.isSubmitting && (
              <Card className="soft-shadow border-0 bg-white/80 backdrop-blur-sm">
                <CardContent className="p-6 text-center">
                  <div className="space-y-4">
                    <Loader2 className="h-8 w-8 animate-spin text-calm-blue mx-auto" />
                    <p className="text-sm text-slate-600">Submitting your exam...</p>
                    <p className="text-xs text-slate-500">Please wait while we upload your recordings</p>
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