export interface SessionQuestionDto {
  questionId: string;
  startedAt: Date;
  endedAt: Date;
  file: Blob | null;
  format: string;
  durationMs: number;
  sizeBytes: number;
  sequence: number;
}

export interface ExamSessionDto {
  endTime: Date;
  sessionQuestions: SessionQuestionDto[];
}

export interface AudioRecording {
  blob: Blob;
  url: string;
  duration: number;
  size: number;
  format: string;
}

export interface ExamQuestion {
  id: string;
  type: "text" | "image";
  content: string;
  imageUrl?: string;
}

export interface QuestionResponse {
  questionId: string;
  startTime: Date;
  endTime: Date | null;
  thinkingStartTime: Date;
  recordingStartTime: Date | null;
  recording: AudioRecording | null;
  sequence: number;
}

export interface ExamResult {
  sessionId: string
  overallScore: number
  totalQuestions: number
  totalDuration: number
  submittedAt: Date
  questions: QuestionResult[]
}

export interface QuestionResult {
  questionId: string
  score: number
  duration: number
  size: number
  feedback?: string
  transcription?: string
  audioUrl?: string
}

export interface ExamProgress {
  sequence: number
  duration: number
  size: number
  completedAt?: Date
}

export interface ExamSession {
  id: string
  startTime: Date
  endTime?: Date
  status: 'in_progress' | 'completed' | 'abandoned'
  questions: ExamQuestion[]
  exam?: ApiExam
}

// New types for the API response
export interface ApiExamQuestion {
  id: string;
  type: "TEXT" | "IMAGE";
  thinkDurationSeconds: number;
  answerDurationSeconds: number;
  promptText: string;
  promptResourceUrl: string | null;
}

export interface ApiExam {
  id: string;
  title: string;
  description: string;
  questions: ApiExamQuestion[];
}

export interface ApiExamSession {
  id: string;
  userId: string;
  exam: ApiExam;
  startedAt: string;
  status: "IN_PROGRESS" | "COMPLETED" | "ABANDONED";
  currentQuestionIndex: number | null;
}

// Convert API types to internal types
export function convertApiQuestionToExamQuestion(apiQuestion: ApiExamQuestion): ExamQuestion {
  return {
    id: apiQuestion.id,
    type: apiQuestion.type === "TEXT" ? "text" : "image",
    content: apiQuestion.promptText,
    imageUrl: apiQuestion.promptResourceUrl || undefined,
  };
}

export function convertApiSessionToExamSession(apiSession: ApiExamSession): ExamSession {
  return {
    id: apiSession.id,
    startTime: new Date(apiSession.startedAt),
    status: apiSession.status.toLowerCase() as 'in_progress' | 'completed' | 'abandoned',
    questions: apiSession.exam.questions.map(convertApiQuestionToExamQuestion),
  };
} 

// API service üçün əlavə olunan yeni tiplər
export interface ServiceExam {
  id: string;
  title: string;
  description: string;
  questions: ServiceExamQuestion[];
}

export interface ServiceExamQuestion {
  id: string;
  type: "TEXT" | string;
  thinkDurationSeconds: number;
  answerDurationSeconds: number;
  promptText: string;
  promptResourceUrl: string;
  sequence: number;
}

export interface ServiceExamSession {
  id: string;
  userId: string;
  exam: ServiceExam;
  startedAt: string;
  status: "NOT_COMPLETED" | string;
} 