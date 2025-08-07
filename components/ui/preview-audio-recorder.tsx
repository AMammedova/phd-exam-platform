import React, { useState, useRef, useEffect } from "react";
import { Button } from "./button";
import { Mic, Square, Play, Pause, Volume2, AlertCircle } from "lucide-react";
import { Alert, AlertDescription } from "./alert";
import { Progress } from "./progress";

interface AudioRecording {
  url: string;
  format: string;
  size: number;
  duration: number;
  blob: Blob;
}

interface PreviewAudioRecorderProps {
  onRecordingComplete: (recording: AudioRecording) => void;
  maxDuration?: number; // in seconds
  isRecording: boolean;
  onStartRecording: () => Promise<void>;
  onStopRecording: () => Promise<AudioRecording | null>;
  error?: string | null;
}

const PreviewAudioRecorder: React.FC<PreviewAudioRecorderProps> = ({
  onRecordingComplete,
  maxDuration = 10,
  isRecording,
  onStartRecording,
  onStopRecording,
  error,
}) => {
  const [currentTime, setCurrentTime] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [audioDuration, setAudioDuration] = useState(0);
  const [playbackError, setPlaybackError] = useState<string | null>(null);
  const [recording, setRecording] = useState<AudioRecording | null>(null);
  
  const audioRef = useRef<HTMLAudioElement>(null);
  const recordingTimerRef = useRef<NodeJS.Timeout | null>(null);
  const playbackTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Format time in MM:SS format
  const formatTime = (seconds: number) => {
    if (!seconds || !isFinite(seconds) || isNaN(seconds)) {
      return "00:00";
    }
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  // Handle recording timer
  useEffect(() => {
    if (isRecording) {
      setCurrentTime(0);
      recordingTimerRef.current = setInterval(() => {
        setCurrentTime((prev) => {
          const newTime = prev + 1;
          if (newTime >= maxDuration) {
            // Auto-stop recording when max duration reached
            handleStopRecording();
            return prev;
          }
          return newTime;
        });
      }, 1000);
    } else {
      if (recordingTimerRef.current) {
        clearInterval(recordingTimerRef.current);
        recordingTimerRef.current = null;
      }
    }

    return () => {
      if (recordingTimerRef.current) {
        clearInterval(recordingTimerRef.current);
        recordingTimerRef.current = null;
      }
    };
  }, [isRecording, maxDuration]);

  const handleStartRecording = async () => {
    try {
      setPlaybackError(null);
      setCurrentTime(0);
      await onStartRecording();
    } catch (err) {
      console.error("Recording start error:", err);
    }
  };

  const handleStopRecording = async () => {
    try {
      const result = await onStopRecording();
      if (result) {
        setRecording(result);
        onRecordingComplete(result);
      }
    } catch (err) {
      console.error("Recording stop error:", err);
    }
  };

  // Play audio
  const handlePlay = async () => {
    if (!recording || !audioRef.current) return;

    try {
      setPlaybackError(null);
      const playPromise = audioRef.current.play();

      if (playPromise !== undefined) {
        playPromise
          .then(() => {
            setIsPlaying(true);
            // Start playback timer
            playbackTimerRef.current = setInterval(() => {
              if (audioRef.current) {
                setCurrentTime(audioRef.current.currentTime);
              }
            }, 100);
          })
          .catch((error) => {
            console.error("Error playing audio:", error);
            setPlaybackError("Audio oynadıla bilmədi. Qeydiyyat xətalı ola bilər.");
            setIsPlaying(false);
          });
      }
    } catch (err) {
      console.error('Audio playback xətası:', err);
      setPlaybackError('Audio oynadıla bilmədi. Format problemi ola bilər.');
      setIsPlaying(false);
    }
  };

  // Pause audio
  const handlePause = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      setIsPlaying(false);

      if (playbackTimerRef.current) {
        clearInterval(playbackTimerRef.current);
        playbackTimerRef.current = null;
      }
    }
  };

  // Handle audio events
  useEffect(() => {
    if (recording?.url && audioRef.current) {
      const audio = audioRef.current;

      const handleEnded = () => {
        setIsPlaying(false);
        setCurrentTime(0);
        if (playbackTimerRef.current) {
          clearInterval(playbackTimerRef.current);
          playbackTimerRef.current = null;
        }
      };

      const handleLoadedMetadata = () => {
        if (audio.duration && isFinite(audio.duration) && audio.duration > 0) {
          setAudioDuration(audio.duration);
          console.log("✅ Audio duration loaded:", audio.duration, "seconds");
        } else {
          console.log("⚠️ Audio duration not available, using fallback");
          // Try to estimate duration from file size (rough estimate)
          const estimatedDuration = Math.max(recording.size / 16000, 1);
          setAudioDuration(estimatedDuration);
        }
      };

      const handleError = (e: any) => {
        console.error('Audio error:', e);
        setPlaybackError('Audio faylı oynadıla bilmədi. Format dəstəklənmir.');
        setIsPlaying(false);
      };

      audio.addEventListener("ended", handleEnded);
      audio.addEventListener("loadedmetadata", handleLoadedMetadata);
      audio.addEventListener("error", handleError);

      // Force load metadata
      audio.load();

      return () => {
        audio.removeEventListener("ended", handleEnded);
        audio.removeEventListener("loadedmetadata", handleLoadedMetadata);
        audio.removeEventListener("error", handleError);
      };
    }
  }, [recording?.url, recording?.size]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (recordingTimerRef.current) {
        clearInterval(recordingTimerRef.current);
      }
      if (playbackTimerRef.current) {
        clearInterval(playbackTimerRef.current);
      }
    };
  }, []);

  const getProgressValue = () => {
    if (isRecording) {
      return (currentTime / maxDuration) * 100;
    }
    if (audioDuration > 0) {
      return (currentTime / audioDuration) * 100;
    }
    return 0;
  };

  return (
    <div className="space-y-4">
      {(error || playbackError) && (
        <Alert className="border-red-200 bg-red-50">
          <AlertCircle className="h-4 w-4 text-red-600" />
          <AlertDescription className="text-red-700 text-sm">
            {error || playbackError}
          </AlertDescription>
        </Alert>
      )}

      {/* Recording Controls */}
      {!recording && (
        <div className="space-y-4">
          <div className="flex items-center justify-center space-x-4">
            {!isRecording ? (
              <Button
                onClick={handleStartRecording}
                disabled={isRecording}
                className="flex items-center space-x-2 bg-red-500 hover:bg-red-600 text-white"
              >
                <Mic className="h-4 w-4" />
                <span>Qeydiyyatı Başlat</span>
              </Button>
            ) : (
              <Button
                onClick={handleStopRecording}
                className="flex items-center space-x-2 bg-gray-500 hover:bg-gray-600 text-white"
              >
                <Square className="h-4 w-4" />
                <span>Qeydiyyatı Dayandır</span>
              </Button>
            )}
          </div>

          {isRecording && (
            <div className="space-y-2">
              <div className="text-center">
                <div className="text-2xl font-bold text-red-600">
                  {formatTime(currentTime)} / {formatTime(maxDuration)}
                </div>
                <div className="text-sm text-gray-600 mt-1">
                  Qeydiyyat davam edir...
                </div>
              </div>
              <Progress value={getProgressValue()} className="h-2" />
            </div>
          )}
        </div>
      )}

      {/* Playback Controls */}
      {recording && (
        <div className="space-y-4">
          <div className="flex items-center justify-center space-x-4">
            <Button
              onClick={isPlaying ? handlePause : handlePlay}
              variant="outline"
              size="sm"
              className="flex items-center space-x-2"
            >
              {isPlaying ? (
                <>
                  <Pause className="h-4 w-4" />
                  <span>Dayandır</span>
                </>
              ) : (
                <>
                  <Play className="h-4 w-4" />
                  <span>Dinlə</span>
                </>
              )}
            </Button>
            <div className="flex items-center space-x-2 text-sm text-gray-600">
              <Volume2 className="h-4 w-4" />
              <span>
                {formatTime(currentTime)} / {formatTime(audioDuration)}
              </span>
            </div>
          </div>

          <div className="relative">
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div
                className="bg-blue-500 h-2 rounded-full transition-all duration-300"
                style={{ width: `${getProgressValue()}%` }}
              />
            </div>
          </div>

          <audio
            ref={audioRef}
            src={recording.url}
            preload="metadata"
            controls={false}
          />

          <div className="text-xs text-gray-500 text-center space-y-1">
            <div>Ölçü: {Math.round(recording.size / 1024)}KB</div>
            <div>Format: {recording.format}</div>
            <div>Müddət: {formatTime(audioDuration)}</div>
            {recording.format.includes('webm') && (
              <div className="text-green-600">✅ WebM formatı - optimal audio playback</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default PreviewAudioRecorder; 