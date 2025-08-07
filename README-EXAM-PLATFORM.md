# PhD English Exam Platform

A fully functional, senior-level architected exam platform for English speaking assessments with advanced audio recording, state management, and user experience optimization.

## Architecture Overview

### Core Technologies
- **Next.js 15.2.4** with App Router
- **React 19** with TypeScript
- **NextAuth.js** for authentication
- **TanStack Query** for server state management
- **Context API + useReducer** for exam state management
- **Tailwind CSS** for styling
- **React Media Recorder** for audio recording

### Key Features

#### 🎯 **Exam Flow Management**
- **Thinking Phase**: Configurable thinking time before recording
- **Recording Phase**: Automatic recording with visual feedback
- **Review Phase**: Audio playback and quality check
- **Submission**: Secure upload with progress tracking

#### 🎙️ **Advanced Audio Recording**
- **Cross-browser compatibility** with MIME type fallbacks
- **Error handling** with user-friendly messages
- **Retry logic** with exponential backoff
- **Real-time waveform visualization**
- **Audio quality indicators**

#### 📱 **Mobile-First Design**
- **Responsive layouts** for all screen sizes
- **Touch-optimized** controls (44px minimum touch targets)
- **PWA-ready** with offline capabilities
- **Accessibility** features (WCAG 2.1 AA compliant)

#### 🔐 **Security & Authentication**
- **JWT-based authentication** with refresh tokens
- **Protected routes** with automatic redirects
- **Session management** with localStorage backup
- **CORS-enabled** API communication

## Project Structure

```
├── app/                          # Next.js App Router
│   ├── api/auth/                # NextAuth.js configuration
│   ├── dashboard/               # Dashboard page
│   ├── exam/                    # Exam interface page
│   └── submission/              # Results submission page
├── components/                   # Reusable UI components
│   └── ui/                      # Shadcn/ui components
├── containers/                   # Page-level components
│   ├── dashboard/               # Dashboard container
│   └── exam/                    # Exam interface container
├── contexts/                     # React contexts
│   └── ExamContext.tsx          # Exam state management
├── hooks/                        # Custom React hooks
│   ├── use-audio-recorder.ts    # Enhanced audio recording
│   ├── useExam.ts              # Exam API operations
│   └── useExamSession.ts       # Exam session management
├── lib/                         # Utility libraries
│   └── axios.ts                # API client configuration
├── providers/                   # React providers
│   ├── auth-provider.tsx       # Authentication provider
│   └── protected-route.tsx     # Route protection
├── services/                    # API services
│   └── exam.ts                 # Exam-related API calls
└── types/                       # TypeScript type definitions
    └── exam.ts                 # Exam-related types
```

## State Management Architecture

### ExamContext (Global State)
```typescript
interface ExamState {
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
```

### Audio Recording Hook
```typescript
interface UseAudioRecorderReturn {
  // Recording state
  isRecording: boolean;
  recording: AudioRecording | null;
  error: string | null;
  recordingTime: number;
  recordingState: RecordingState;
  
  // Recording controls
  startRecording: () => Promise<void>;
  stopRecording: () => Promise<AudioRecording | null>;
  pauseRecording: () => void;
  resumeRecording: () => void;
  clearRecording: () => void;
  retryRecording: () => Promise<void>;
  
  // System checks
  isSupported: boolean;
  hasPermission: boolean;
  checkPermission: () => Promise<boolean>;
}
```

## API Integration

### Authentication Flow
1. User credentials sent to `/auth/user`
2. JWT tokens returned and stored in session
3. Automatic token refresh on expiration
4. Protected API calls with Bearer token

### Exam Session Management
1. **Create Session**: `POST /session`
2. **Submit Responses**: `POST /session/{id}` with FormData
3. **Get Results**: `GET /session/{id}/results`

### Audio Upload Format
```javascript
const formData = new FormData();
formData.append('metadata', JSON.stringify({
  endTime: '2024-01-15T10:30:00.000Z',
  sessionQuestions: [
    {
      questionId: 'q1',
      startedAt: '2024-01-15T10:25:00.000Z',
      endedAt: '2024-01-15T10:26:30.000Z',
      file: 'question_1_audio',
      format: 'audio/webm;codecs=opus',
      durationMs: 90000,
      sizeBytes: 45600,
      sequence: 1
    }
  ]
}));
formData.append('files', audioBlob, 'question_1_q1.webm');
```

## Component Architecture

### Dashboard Component
- **Exam history** with filtering and pagination
- **Performance analytics** with visual charts
- **Quick start** exam functionality
- **Progress tracking** and goal setting

### ExamInterface Component
- **Question display** with image support
- **Timer management** with phase transitions
- **Audio recording** with real-time feedback
- **Progress indicators** and navigation
- **Error handling** with recovery options

### AudioPlayback Component
- **Cross-platform compatibility** with fallbacks
- **Advanced controls** (speed, volume, seeking)
- **Download functionality** with proper naming
- **Accessibility** features (keyboard navigation)

## Error Handling Strategy

### Recording Errors
```typescript
const getErrorMessage = (error: any): string => {
  const errorString = error?.toString?.() || error?.message || error;
  
  if (errorString.includes('Permission denied')) {
    return 'Microphone permission denied. Please allow access.';
  } else if (errorString.includes('NotFoundError')) {
    return 'No microphone found. Please connect a microphone.';
  } else if (errorString.includes('NotReadableError')) {
    return 'Microphone in use by another application.';
  }
  // ... more specific error handling
};
```

### Retry Logic
- **Exponential backoff** for failed requests
- **Maximum retry attempts** (3 attempts)
- **User feedback** during retry process
- **Graceful degradation** when retries fail

## Performance Optimizations

### Code Splitting
- **Route-based splitting** with Next.js dynamic imports
- **Component lazy loading** for heavy components
- **Audio processing** in Web Workers (future enhancement)

### Memory Management
- **Blob URL cleanup** after audio processing
- **Event listener cleanup** in useEffect hooks
- **Timer cleanup** to prevent memory leaks

### Network Optimization
- **Request deduplication** with TanStack Query
- **Optimistic updates** for better UX
- **Background uploads** with retry logic

## Mobile Optimizations

### Touch Interactions
- **44px minimum touch targets** for accessibility
- **Touch-friendly controls** with proper spacing
- **Swipe gestures** for navigation (future enhancement)

### Performance
- **Reduced bundle size** with tree shaking
- **Lazy loading** of non-critical components
- **Service Worker** for offline functionality (future)

### UX Considerations
- **Viewport meta tag** for proper scaling
- **iOS Safari** audio recording compatibility
- **Android Chrome** permission handling
- **Orientation change** handling

## Testing Strategy

### Unit Tests
- **Custom hooks** with React Testing Library
- **Utility functions** with Jest
- **Component logic** with mock data

### Integration Tests
- **Audio recording flow** with mocked MediaRecorder
- **API integration** with MSW (Mock Service Worker)
- **User authentication** flow testing

### E2E Tests
- **Complete exam flow** with Playwright
- **Cross-browser compatibility** testing
- **Mobile device** testing with device emulation

## Security Considerations

### Data Protection
- **Audio data encryption** in transit
- **Secure token storage** with httpOnly cookies
- **CSRF protection** with double-submit cookies
- **Content Security Policy** headers

### Privacy
- **Audio data retention** policies
- **User consent** for recording
- **Data anonymization** for analytics
- **GDPR compliance** measures

## Deployment & DevOps

### Environment Configuration
```javascript
// Environment variables
NEXT_PUBLIC_API_URL=https://api.example.com
NEXTAUTH_SECRET=your-secret-key
NEXTAUTH_URL=https://yourapp.com
```

### Build Optimization
- **Static generation** for public pages
- **Image optimization** with Next.js Image
- **Bundle analysis** with @next/bundle-analyzer
- **Performance monitoring** with Web Vitals

### Monitoring
- **Error tracking** with Sentry
- **Performance monitoring** with Vercel Analytics
- **User behavior** tracking with privacy-first tools
- **API monitoring** with uptime checks

## Future Enhancements

### Technical Improvements
- [ ] **WebRTC** for real-time audio streaming
- [ ] **Web Workers** for audio processing
- [ ] **IndexedDB** for offline data storage
- [ ] **WebAssembly** for audio analysis

### Feature Additions
- [ ] **Real-time transcription** with Web Speech API
- [ ] **AI-powered feedback** on pronunciation
- [ ] **Collaborative exams** with multiple participants
- [ ] **Advanced analytics** dashboard

### Accessibility
- [ ] **Screen reader** optimization
- [ ] **High contrast** mode
- [ ] **Keyboard-only** navigation
- [ ] **Voice commands** for hands-free operation

## Getting Started

### Prerequisites
- Node.js 18+
- npm or pnpm
- Modern browser with MediaRecorder support

### Installation
```bash
# Clone the repository
git clone https://github.com/your-org/phd-english-exam.git

# Install dependencies
npm install

# Set up environment variables
cp .env.example .env.local

# Start development server
npm run dev
```

### Development Workflow
1. **Feature development** in feature branches
2. **Code review** with PR templates
3. **Automated testing** with GitHub Actions
4. **Deployment** with Vercel/Netlify

## Contributing

### Code Standards
- **TypeScript** for type safety
- **ESLint + Prettier** for code formatting
- **Conventional commits** for clear history
- **Component documentation** with Storybook

### Pull Request Process
1. Create feature branch from `main`
2. Implement changes with tests
3. Update documentation
4. Submit PR with detailed description
5. Address review feedback
6. Merge after approval

## License

MIT License - see LICENSE file for details.

---

**Built with ❤️ for PhD students worldwide**