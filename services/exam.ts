import { ExamSession, SessionQuestionDto, ExamSessionDto } from "@/types/exam";
import { createExamSession, makeAuthenticatedRequest } from "@/lib/axios";

export const examSessionService = {
  createExamSession: async (): Promise<ExamSession> => {
    try {
      const response = await createExamSession();
      return response as ExamSession;
    } catch (error: any) {
      console.error("Exam session yaradılarkən xəta:", error);
      throw new Error(error.message || "İmtahan sessiyası yaradıla bilmədi");
    }
  },

  submitExamSession: async (
    sessionId: string,
    sessionData: ExamSessionDto
  ): Promise<void> => {
    try {
      console.log("📤 Submitting exam session:", sessionId, sessionData);

      // FormData yaradırıq multipart/form-data üçün
      const formData = new FormData();
      
      // Metadata əlavə edirik
      const metadata = {
        endTime: sessionData.endTime.toISOString(),
        sessionQuestions: sessionData.sessionQuestions.map((q, index) => ({
          questionId: q.questionId,
          startedAt: q.startedAt.toISOString(),
          endedAt: q.endedAt.toISOString(),
          file: `question_${index}_audio`, // File reference
          format: q.format,
          durationMs: q.durationMs,
          sizeBytes: q.sizeBytes,
          sequence: q.sequence,
        })),
      };

      formData.append("metadata", JSON.stringify(metadata));

      // Audio faylları əlavə edirik
      sessionData.sessionQuestions.forEach((question, index) => {
        if (question.file) {
          // Fayl adını düzgün formatda yaradırıq
          const fileName = `question_${question.sequence}_${question.questionId}.webm`;
          formData.append("files", question.file, fileName);
        }
      });

      // API-yə göndəririk
      await makeAuthenticatedRequest(
        "POST",
        `/session/${sessionId}`,
        formData,
        {
          "Content-Type": "multipart/form-data",
        }
      );

      console.log("✅ Exam session submitted successfully");
    } catch (error: any) {
      console.error("❌ Exam session submission failed:", error);
      throw new Error(error.message || "İmtahan sessiyası göndərilə bilmədi");
    }
  },
};