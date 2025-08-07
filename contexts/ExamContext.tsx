'use client';

import React, { createContext, useContext, useReducer, useEffect, useCallback, ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { examSessionService } from '@/services/exam';
import { toast } from '@/hooks/use-toast';
import { 
  ExamSession, 
  QuestionResponse, 
  AudioRecording,
  ExamSessionDto,
  SessionQuestionDto 
} from '@/types/exam';

// Enhanced state types
export interface ExamState {
  // Session data
  session: ExamSession | null;
  isLoadingSession: boolean;
  sessionError: string | null;
  
  // Exam progress
  currentQuestionIndex: number;
  phase: 'thinking' | 'recording' | 'reviewing' | 'completed';
  timeLeft: number;
  
  // Question responses
  responses: QuestionResponse[];
  currentResponse: QuestionResponse | null;
  
  // Audio state
  isRecording: boolean;
  recordingError: string | null;
  
  // Submission state
  isSubmitting: boolean;
  submitError: string | null;
  
  // UI state
  showInstructions: boolean;
  canProceed: boolean;
}

type ExamAction = 
  | { type: 'SET_SESSION'; payload: ExamSession }
  | { type: 'SET_LOADING_SESSION'; payload: boolean }
  | { type: 'SET_SESSION_ERROR'; payload: string | null }
  | { type: 'SET_CURRENT_QUESTION'; payload: number }
  | { type: 'SET_PHASE'; payload: ExamState['phase'] }
  | { type: 'SET_TIME_LEFT'; payload: number }
  | { type: 'TICK_TIMER' }
  | { type: 'ADD_RESPONSE'; payload: QuestionResponse }
  | { type: 'UPDATE_CURRENT_RESPONSE'; payload: Partial<QuestionResponse> }
  | { type: 'SET_CURRENT_RESPONSE'; payload: QuestionResponse | null }
  | { type: 'SET_RECORDING_STATE'; payload: { isRecording: boolean; error?: string | null } }
  | { type: 'SET_SUBMITTING'; payload: boolean }
  | { type: 'SET_SUBMIT_ERROR'; payload: string | null }
  | { type: 'TOGGLE_INSTRUCTIONS' }
  | { type: 'SET_CAN_PROCEED'; payload: boolean }
  | { type: 'RESET_EXAM' }
  | { type: 'NEXT_QUESTION' }
  | { type: 'COMPLETE_EXAM' };

const initialState: ExamState = {
  session: null,
  isLoadingSession: false,
  sessionError: null,
  currentQuestionIndex: 0,
  phase: 'thinking',
  timeLeft: 0,
  responses: [],
  currentResponse: null,
  isRecording: false,
  recordingError: null,
  isSubmitting: false,
  submitError: null,
  showInstructions: true,
  canProceed: false,
};

function examReducer(state: ExamState, action: ExamAction): ExamState {
  switch (action.type) {
    case 'SET_SESSION':
      return {
        ...state,
        session: action.payload,
        isLoadingSession: false,
        sessionError: null,
        currentQuestionIndex: 0,
        phase: 'thinking',
        responses: [],
      };

    case 'SET_LOADING_SESSION':
      return { ...state, isLoadingSession: action.payload };

    case 'SET_SESSION_ERROR':
      return { ...state, sessionError: action.payload, isLoadingSession: false };

    case 'SET_CURRENT_QUESTION':
      return { ...state, currentQuestionIndex: action.payload };

    case 'SET_PHASE':
      return { ...state, phase: action.payload };

    case 'SET_TIME_LEFT':
      return { ...state, timeLeft: action.payload };

    case 'TICK_TIMER':
      return { ...state, timeLeft: Math.max(0, state.timeLeft - 1) };

    case 'ADD_RESPONSE':
      const existingIndex = state.responses.findIndex(r => r.questionId === action.payload.questionId);
      const newResponses = existingIndex !== -1 
        ? state.responses.map((r, i) => i === existingIndex ? action.payload : r)
        : [...state.responses, action.payload];
      
      return {
        ...state,
        responses: newResponses,
        canProceed: true,
      };

    case 'UPDATE_CURRENT_RESPONSE':
      return {
        ...state,
        currentResponse: state.currentResponse 
          ? { ...state.currentResponse, ...action.payload }
          : null,
      };

    case 'SET_CURRENT_RESPONSE':
      return { ...state, currentResponse: action.payload };

    case 'SET_RECORDING_STATE':
      return {
        ...state,
        isRecording: action.payload.isRecording,
        recordingError: action.payload.error || null,
      };

    case 'SET_SUBMITTING':
      return { ...state, isSubmitting: action.payload };

    case 'SET_SUBMIT_ERROR':
      return { ...state, submitError: action.payload };

    case 'TOGGLE_INSTRUCTIONS':
      return { ...state, showInstructions: !state.showInstructions };

    case 'SET_CAN_PROCEED':
      return { ...state, canProceed: action.payload };

    case 'NEXT_QUESTION':
      const nextIndex = state.currentQuestionIndex + 1;
      return {
        ...state,
        currentQuestionIndex: nextIndex,
        phase: 'thinking',
        currentResponse: null,
        canProceed: false,
        timeLeft: 0,
      };

    case 'COMPLETE_EXAM':
      return {
        ...state,
        phase: 'completed',
        canProceed: false,
      };

    case 'RESET_EXAM':
      return {
        ...initialState,
        session: state.session, // Keep session data
      };

    default:
      return state;
  }
}

interface ExamContextType {
  state: ExamState;
  dispatch: React.Dispatch<ExamAction>;
  
  // Actions
  loadExamSession: (sessionId?: string) => Promise<void>;
  startQuestion: (questionIndex: number) => void;
  completeRecording: (recording: AudioRecording) => void;
  nextQuestion: () => void;
  submitExam: () => Promise<void>;
  resetExam: () => void;
  
  // Computed values
  currentQuestion: any | null;
  progress: number;
  isLastQuestion: boolean;
  totalDuration: number;
  totalSize: number;
}

const ExamContext = createContext<ExamContextType | undefined>(undefined);

export function ExamProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(examReducer, initialState);
  const router = useRouter();
  const { data: session } = useSession();

  // Load exam session from localStorage or API
  const loadExamSession = useCallback(async (sessionId?: string) => {
    dispatch({ type: 'SET_LOADING_SESSION', payload: true });
    
    try {
      let examSession: ExamSession;
      
      if (sessionId) {
        // Load from API (future implementation)
        throw new Error('API loading not implemented yet');
      } else {
        // Load from localStorage
        const stored = localStorage.getItem('examSession');
        if (!stored) {
          throw new Error('No exam session found');
        }
        examSession = JSON.parse(stored);
      }
      
      dispatch({ type: 'SET_SESSION', payload: examSession });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to load exam session';
      dispatch({ type: 'SET_SESSION_ERROR', payload: message });
      toast({
        title: 'Error',
        description: message,
        variant: 'destructive',
      });
    }
  }, []);

  // Start a specific question
  const startQuestion = useCallback((questionIndex: number) => {
    if (!state.session?.exam?.questions[questionIndex]) return;
    
    const question = state.session.exam.questions[questionIndex];
    const thinkingTime = question.thinkDurationSeconds || 30;
    
    const newResponse: QuestionResponse = {
      questionId: question.id,
      startTime: new Date(),
      endTime: null,
      thinkingStartTime: new Date(),
      recordingStartTime: null,
      recording: null,
      sequence: questionIndex + 1,
    };

    dispatch({ type: 'SET_CURRENT_QUESTION', payload: questionIndex });
    dispatch({ type: 'SET_CURRENT_RESPONSE', payload: newResponse });
    dispatch({ type: 'SET_PHASE', payload: 'thinking' });
    dispatch({ type: 'SET_TIME_LEFT', payload: thinkingTime });
    dispatch({ type: 'SET_CAN_PROCEED', payload: false });
  }, [state.session?.exam?.questions]);

  // Complete recording and save response
  const completeRecording = useCallback((recording: AudioRecording) => {
    if (!state.currentResponse) return;

    const completedResponse: QuestionResponse = {
      ...state.currentResponse,
      endTime: new Date(),
      recording,
    };

    dispatch({ type: 'ADD_RESPONSE', payload: completedResponse });
    dispatch({ type: 'SET_PHASE', payload: 'reviewing' });
  }, [state.currentResponse]);

  // Move to next question
  const nextQuestion = useCallback(() => {
    const nextIndex = state.currentQuestionIndex + 1;
    const totalQuestions = state.session?.exam?.questions.length || 0;

    if (nextIndex >= totalQuestions) {
      dispatch({ type: 'COMPLETE_EXAM' });
    } else {
      dispatch({ type: 'NEXT_QUESTION' });
      startQuestion(nextIndex);
    }
  }, [state.currentQuestionIndex, state.session?.exam?.questions.length, startQuestion]);

  // Submit exam
  const submitExam = async () => {
    if (!state.session?.id || state.responses.length === 0) {
      toast({
        title: 'Error',
        description: 'No responses to submit',
        variant: 'destructive',
      });
      return;
    }

    dispatch({ type: 'SET_SUBMITTING', payload: true });
    dispatch({ type: 'SET_SUBMIT_ERROR', payload: null });

    try {
      const sessionQuestions: SessionQuestionDto[] = state.responses
        .filter(response => response.recording && response.endTime)
        .map(response => ({
          questionId: response.questionId,
          startedAt: response.thinkingStartTime,
          endedAt: response.endTime!,
          file: response.recording!.blob,
          format: response.recording!.format,
          durationMs: Math.round(response.recording!.duration),
          sizeBytes: response.recording!.size,
          sequence: response.sequence,
        }));

      const sessionData: ExamSessionDto = {
        endTime: new Date(),
        sessionQuestions,
      };

      await examSessionService.submitExamSession(state.session.id, sessionData);
      
      toast({
        title: 'Success',
        description: 'Exam submitted successfully!',
      });
      
      router.push('/submission');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to submit exam';
      dispatch({ type: 'SET_SUBMIT_ERROR', payload: message });
      toast({
        title: 'Error',
        description: message,
        variant: 'destructive',
      });
    } finally {
      dispatch({ type: 'SET_SUBMITTING', payload: false });
    }
  };

  // Reset exam state
  const resetExam = () => {
    dispatch({ type: 'RESET_EXAM' });
  };

  // Computed values
  const currentQuestion = state.session?.exam?.questions[state.currentQuestionIndex] || null;
  const progress = state.session?.exam?.questions.length 
    ? ((state.currentQuestionIndex + 1) / state.session.exam.questions.length) * 100 
    : 0;
  const isLastQuestion = state.session?.exam?.questions 
    ? state.currentQuestionIndex >= state.session.exam.questions.length - 1
    : false;
  
  const totalDuration = state.responses.reduce((total, response) => {
    return total + (response.recording?.duration || 0);
  }, 0);
  
  const totalSize = state.responses.reduce((total, response) => {
    return total + (response.recording?.size || 0);
  }, 0);

  const contextValue: ExamContextType = {
    state,
    dispatch,
    loadExamSession,
    startQuestion,
    completeRecording,
    nextQuestion,
    submitExam,
    resetExam,
    currentQuestion,
    progress,
    isLastQuestion,
    totalDuration,
    totalSize,
  };

  return (
    <ExamContext.Provider value={contextValue}>
      {children}
    </ExamContext.Provider>
  );
}

export function useExamContext() {
  const context = useContext(ExamContext);
  if (context === undefined) {
    throw new Error('useExamContext must be used within an ExamProvider');
  }
  return context;
}