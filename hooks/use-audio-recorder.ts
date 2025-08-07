import { useState, useCallback, useRef, useEffect } from "react";

interface AudioRecording {
  url: string;
  format: string;
  size: number;
  duration: number;
  blob: Blob;
}

interface RecordingState {
  isRecording: boolean;
  isPaused: boolean;
  recordingTime: number;
  error: string | null;
  retryCount: number;
  isInitializing: boolean;
}

interface UseAudioRecorderReturn {
  isRecording: boolean;
  recording: AudioRecording | null;
  error: string | null;
  recordingTime: number;
  recordingState: RecordingState;
  startRecording: () => Promise<void>;
  stopRecording: () => Promise<AudioRecording | null>;
  pauseRecording: () => void;
  resumeRecording: () => void;
  clearRecording: () => void;
  retryRecording: () => Promise<void>;
  isSupported: boolean;
  hasPermission: boolean;
  checkPermission: () => Promise<boolean>;
}

export const useAudioRecorder = (): UseAudioRecorderReturn => {
  const [recording, setRecording] = useState<AudioRecording | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [recordingTime, setRecordingTime] = useState(0);
  const [hasPermission, setHasPermission] = useState(false);
  const [recordingState, setRecordingState] = useState<RecordingState>({
    isRecording: false,
    isPaused: false,
    recordingTime: 0,
    error: null,
    retryCount: 0,
    isInitializing: false,
  });

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const recordingIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const permissionCheckRef = useRef<Promise<boolean> | null>(null);
  const maxRetries = 3;

  // Check if we're on client side
  const isClient = typeof window !== "undefined";

  // Get supported MIME type with fallbacks
  function getSupportedMimeType(): string {
    if (!isClient || !MediaRecorder) return 'audio/webm';
    
    const types = [
      'audio/webm;codecs=opus',
      'audio/webm',
      'audio/mp4',
      'audio/ogg;codecs=opus',
      'audio/ogg',
      'audio/wav',
    ];

    for (const type of types) {
      if (MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(type)) {
        return type;
      }
    }
    return 'audio/webm'; // fallback
  }

  // Handle recording errors with retry logic
  const handleRecordingError = useCallback((error: any) => {
    const errorMessage = getErrorMessage(error);
    setError(errorMessage);
    setRecordingState(prev => ({ 
      ...prev, 
      isRecording: false, 
      isInitializing: false, 
      error: errorMessage 
    }));
  }, []);

  // Get user-friendly error messages
  const getErrorMessage = (error: any): string => {
    const errorString = error?.toString?.() || error?.message || error;
    
    if (errorString.includes('Permission denied') || errorString.includes('NotAllowedError')) {
      return 'Microphone permission denied. Please allow microphone access and try again.';
    } else if (errorString.includes('NotFoundError')) {
      return 'No microphone found. Please connect a microphone and try again.';
    } else if (errorString.includes('NotReadableError')) {
      return 'Microphone is being used by another application. Please close other applications and try again.';
    } else if (errorString.includes('OverconstrainedError')) {
      return 'Microphone does not meet the required specifications. Try using a different microphone.';
    } else if (errorString.includes('NotSupportedError')) {
      return 'Audio recording is not supported in this browser. Please use Chrome, Firefox, or Safari.';
    } else if (errorString.includes('AbortError')) {
      return 'Recording was interrupted. Please try again.';
    } else {
      return 'Failed to start recording. Please check your microphone and try again.';
    }
  };

  // Check microphone permission
  const checkPermission = useCallback(async (): Promise<boolean> => {
    if (!isClient) return false;
    
    if (permissionCheckRef.current) {
      return permissionCheckRef.current;
    }

    permissionCheckRef.current = (async () => {
      try {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
          throw new Error('Media devices not supported');
        }

        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        stream.getTracks().forEach(track => track.stop());
        setHasPermission(true);
        return true;
      } catch (error) {
        console.error('Permission check failed:', error);
        setHasPermission(false);
        handleRecordingError(error);
        return false;
      } finally {
        permissionCheckRef.current = null;
      }
    })();

    return permissionCheckRef.current;
  }, [handleRecordingError, isClient]);

  // Handle recording timer
  useEffect(() => {
    if (recordingState.isRecording) {
      setRecordingTime(0);
      recordingIntervalRef.current = setInterval(() => {
        setRecordingTime((prev) => {
          const newTime = prev + 1;
          setRecordingState(prevState => ({ ...prevState, recordingTime: newTime }));
          return newTime;
        });
      }, 1000);
    } else {
      if (recordingIntervalRef.current) {
        clearInterval(recordingIntervalRef.current);
        recordingIntervalRef.current = null;
      }
    }

    return () => {
      if (recordingIntervalRef.current) {
        clearInterval(recordingIntervalRef.current);
        recordingIntervalRef.current = null;
      }
    };
  }, [recordingState.isRecording]);

  // Check permission on mount (only on client)
  useEffect(() => {
    if (isClient) {
      checkPermission();
    }
  }, [checkPermission, isClient]);

  const isSupported = isClient && typeof MediaRecorder !== 'undefined' && !!navigator.mediaDevices && !!navigator.mediaDevices.getUserMedia;

  const startRecording = useCallback(async () => {
    if (!isClient) return;
    
    try {
      setError(null);
      setRecordingTime(0);
      setRecordingState(prev => ({ 
        ...prev, 
        isInitializing: true, 
        error: null,
        retryCount: 0 
      }));

      // Check permission first
      const hasPermission = await checkPermission();
      if (!hasPermission) {
        throw new Error('Microphone permission required');
      }

      // Get media stream
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          sampleRate: 44100,
        }
      });

      streamRef.current = stream;

      // Create media recorder
      const mediaRecorder = new MediaRecorder(stream, {
        mimeType: getSupportedMimeType(),
      });

      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: "audio/webm" });
        const url = URL.createObjectURL(blob);
        
        const audioRecording: AudioRecording = {
          url,
          format: blob.type,
          size: blob.size,
          duration: recordingTime * 1000, // Convert to milliseconds
          blob,
        };

        console.log("✅ Recording completed:", audioRecording);
        setRecording(audioRecording);
        setRecordingState(prev => ({ ...prev, isRecording: false, isPaused: false }));

        // Stop all tracks
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.start();
      setRecordingState(prev => ({ ...prev, isRecording: true, isInitializing: false }));
      console.log("🎤 Recording started");
    } catch (err) {
      console.error("❌ Recording start error:", err);
      handleRecordingError(err);
    }
  }, [checkPermission, handleRecordingError, isClient, recordingTime]);

  const stopRecording = useCallback(async (): Promise<AudioRecording | null> => {
    if (!isClient) return null;
    
    try {
      console.log("🛑 Stopping recording...");
      const mediaRecorder = mediaRecorderRef.current;
      
      if (mediaRecorder && recordingState.isRecording) {
        mediaRecorder.stop();
        
        // Wait a bit for the recording to be processed
        await new Promise(resolve => setTimeout(resolve, 100));
      }
      
      return recording;
    } catch (err) {
      console.error("❌ Recording stop error:", err);
      const errorMessage = getErrorMessage(err);
      setError(errorMessage);
      return null;
    }
  }, [recording, recordingState.isRecording, isClient]);

  const pauseRecording = useCallback(() => {
    if (!isClient) return;
    
    try {
      const mediaRecorder = mediaRecorderRef.current;
      if (mediaRecorder && recordingState.isRecording) {
        mediaRecorder.pause();
        setRecordingState(prev => ({ ...prev, isPaused: true }));
        console.log("⏸️ Recording paused");
      }
    } catch (err) {
      console.error("❌ Recording pause error:", err);
      handleRecordingError(err);
    }
  }, [recordingState.isRecording, handleRecordingError, isClient]);

  const resumeRecording = useCallback(() => {
    if (!isClient) return;
    
    try {
      const mediaRecorder = mediaRecorderRef.current;
      if (mediaRecorder && recordingState.isPaused) {
        mediaRecorder.resume();
        setRecordingState(prev => ({ ...prev, isPaused: false }));
        console.log("▶️ Recording resumed");
      }
    } catch (err) {
      console.error("❌ Recording resume error:", err);
      handleRecordingError(err);
    }
  }, [recordingState.isPaused, handleRecordingError, isClient]);

  const retryRecording = useCallback(async () => {
    if (!isClient) return;
    
    const currentRetryCount = recordingState.retryCount;
    
    if (currentRetryCount >= maxRetries) {
      setError('Maximum retry attempts reached. Please refresh the page and try again.');
      return;
    }

    setRecordingState(prev => ({ 
      ...prev, 
      retryCount: currentRetryCount + 1,
      error: null 
    }));

    console.log(`🔄 Retrying recording (attempt ${currentRetryCount + 1}/${maxRetries})`);
    
    // Wait a bit before retrying
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    await startRecording();
  }, [recordingState.retryCount, maxRetries, startRecording, isClient]);

  const clearRecording = useCallback(() => {
    if (recording?.url) {
      URL.revokeObjectURL(recording.url);
    }
    setRecording(null);
    setError(null);
    setRecordingTime(0);
    setRecordingState({
      isRecording: false,
      isPaused: false,
      recordingTime: 0,
      error: null,
      retryCount: 0,
      isInitializing: false,
    });
  }, [recording]);

  return {
    isRecording: recordingState.isRecording,
    recording,
    error,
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
  };
};
