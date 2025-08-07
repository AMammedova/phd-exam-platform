import { useState, useCallback, useRef, useEffect } from "react";
import { useReactMediaRecorder } from "react-media-recorder";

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

  const recordingIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const permissionCheckRef = useRef<Promise<boolean> | null>(null);
  const maxRetries = 3;

  // Enhanced media recorder with fallback options
  const {
    status,
    startRecording: startMediaRecording,
    stopRecording: stopMediaRecording,
    pauseRecording: pauseMediaRecording,
    resumeRecording: resumeMediaRecording,
    mediaBlobUrl,
    clearBlobUrl,
    previewStream,
  } = useReactMediaRecorder({
    audio: {
      echoCancellation: true,
      noiseSuppression: true,
      autoGainControl: true,
      sampleRate: 44100,
    },
    mediaRecorderOptions: {
      mimeType: getSupportedMimeType(),
    },
    onStart: () => {
      console.log("🎤 Recording started successfully");
      setRecordingState(prev => ({ ...prev, isRecording: true, isInitializing: false, error: null }));
      setError(null);
    },
    onStop: (blobUrl, blob) => {
      if (blob) {
        const audioRecording: AudioRecording = {
          url: blobUrl,
          format: blob.type,
          size: blob.size,
          duration: recordingTime * 1000, // Convert to milliseconds
          blob,
        };
        console.log("✅ Recording completed:", audioRecording);
        setRecording(audioRecording);
        setRecordingState(prev => ({ ...prev, isRecording: false, isPaused: false }));
      }
    },

  });

  // Get supported MIME type with fallbacks
  function getSupportedMimeType(): string {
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
  }, [handleRecordingError]);

  // Handle recording timer
  useEffect(() => {
    if (status === "recording") {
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
  }, [status]);

  // Check permission on mount
  useEffect(() => {
    checkPermission();
  }, [checkPermission]);

  const isSupported = typeof MediaRecorder !== 'undefined' && !!navigator.mediaDevices && !!navigator.mediaDevices.getUserMedia;

  const startRecording = useCallback(async () => {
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

      await startMediaRecording();
      console.log("🎤 Recording started");
    } catch (err) {
      console.error("❌ Recording start error:", err);
      handleRecordingError(err);
    }
  }, [startMediaRecording, checkPermission, handleRecordingError]);

  const stopRecording = useCallback(async (): Promise<AudioRecording | null> => {
    try {
      console.log("🛑 Stopping recording...");
      stopMediaRecording();
      
      // Wait a bit for the recording to be processed
      await new Promise(resolve => setTimeout(resolve, 100));
      
      return recording;
    } catch (err) {
      console.error("❌ Recording stop error:", err);
      const errorMessage = getErrorMessage(err);
      setError(errorMessage);
      return null;
    }
  }, [stopMediaRecording, recording]);

  const pauseRecording = useCallback(() => {
    try {
      pauseMediaRecording();
      setRecordingState(prev => ({ ...prev, isPaused: true }));
      console.log("⏸️ Recording paused");
    } catch (err) {
      console.error("❌ Recording pause error:", err);
      handleRecordingError(err);
    }
  }, [pauseMediaRecording, handleRecordingError]);

  const resumeRecording = useCallback(() => {
    try {
      resumeMediaRecording();
      setRecordingState(prev => ({ ...prev, isPaused: false }));
      console.log("▶️ Recording resumed");
    } catch (err) {
      console.error("❌ Recording resume error:", err);
      handleRecordingError(err);
    }
  }, [resumeMediaRecording, handleRecordingError]);

  const retryRecording = useCallback(async () => {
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
  }, [recordingState.retryCount, maxRetries, startRecording]);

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
    clearBlobUrl();
  }, [recording, clearBlobUrl]);

  return {
    isRecording: status === "recording",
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