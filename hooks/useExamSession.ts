import { useState, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import { 
  QuestionResponse, 
  ExamSessionDto, 
  SessionQuestionDto, 
  AudioRecording 
} from "@/types/exam";
import { examSessionService } from "@/services/exam";

interface UseExamSessionReturn {
  // State
  questionResponses: QuestionResponse[];
  isSubmitting: boolean;
  submitError: string | null;
  
  // Actions
  addQuestionResponse: (response: QuestionResponse) => void;
  updateCurrentResponse: (questionId: string, updates: Partial<QuestionResponse>) => void;
  submitExamSession: (sessionId: string) => Promise<void>;
  clearResponses: () => void;
  
  // Helpers
  getResponseByQuestionId: (questionId: string) => QuestionResponse | undefined;
  getTotalDuration: () => number;
  getTotalSize: () => number;
}

export const useExamSession = (): UseExamSessionReturn => {
  const router = useRouter();
  const [questionResponses, setQuestionResponses] = useState<QuestionResponse[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  
  const addQuestionResponse = useCallback((response: QuestionResponse) => {
    console.log("📝 Adding question response:", response.questionId);
    setQuestionResponses(prev => {
      // Əgər artıq bu sual üçün cavab varsa, yenilə
      const existingIndex = prev.findIndex(r => r.questionId === response.questionId);
      if (existingIndex !== -1) {
        const updated = [...prev];
        updated[existingIndex] = response;
        return updated;
      }
      // Yoxsa yeni cavab əlavə et
      return [...prev, response];
    });
  }, []);

  const updateCurrentResponse = useCallback((questionId: string, updates: Partial<QuestionResponse>) => {
    setQuestionResponses(prev => 
      prev.map(response => 
        response.questionId === questionId 
          ? { ...response, ...updates }
          : response
      )
    );
  }, []);

  const getResponseByQuestionId = useCallback((questionId: string) => {
    return questionResponses.find(response => response.questionId === questionId);
  }, [questionResponses]);

  const getTotalDuration = useCallback(() => {
    return questionResponses.reduce((total, response) => {
      if (response.recording) {
        return total + response.recording.duration;
      }
      return total;
    }, 0);
  }, [questionResponses]);

  const getTotalSize = useCallback(() => {
    return questionResponses.reduce((total, response) => {
      if (response.recording) {
        return total + response.recording.size;
      }
      return total;
    }, 0);
  }, [questionResponses]);

  const submitExamSession = useCallback(async (sessionId: string) => {
    if (questionResponses.length === 0) {
      setSubmitError("Heç bir sual cavablandırılmayıb");
      return;
    }

    setIsSubmitting(true);
    setSubmitError(null);

    try {
      console.log("🚀 Starting exam session submission...");
      
      // Cavabları API formatına çevir
      const sessionQuestions: SessionQuestionDto[] = questionResponses
        .filter(response => response.recording && response.endTime) // Yalnız tamamlanmış cavablar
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

      if (sessionQuestions.length === 0) {
        throw new Error("Heç bir audio qeydiyyatı tapılmadı");
      }

      const sessionData: ExamSessionDto = {
        endTime: new Date(),
        sessionQuestions,
      };

      console.log("📊 Session data prepared:", {
        questionsCount: sessionQuestions.length,
        totalSize: getTotalSize(),
        totalDuration: getTotalDuration(),
      });

      // API-yə göndər
      await examSessionService.submitExamSession(sessionId, sessionData);
      
      console.log("✅ Exam session submitted successfully");
      
      // Submission səhifəsinə keç
      router.push("/submission");
      
    } catch (error: any) {
      console.error("❌ Exam session submission failed:", error);
      setSubmitError(error.message || "İmtahan göndərilə bilmədi. Yenidən cəhd edin.");
    } finally {
      setIsSubmitting(false);
    }
  }, [questionResponses, router, getTotalSize, getTotalDuration]);

  const clearResponses = useCallback(() => {
    // Blob URL-ləri təmizlə
    questionResponses.forEach(response => {
      if (response.recording?.url) {
        URL.revokeObjectURL(response.recording.url);
      }
    });
    
    setQuestionResponses([]);
    setSubmitError(null);
  }, [questionResponses]);

  return {
    // State
    questionResponses,
    isSubmitting,
    submitError,
    
    // Actions
    addQuestionResponse,
    updateCurrentResponse,
    submitExamSession,
    clearResponses,
    
    // Helpers
    getResponseByQuestionId,
    getTotalDuration,
    getTotalSize,
  };
};