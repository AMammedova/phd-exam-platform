import React, { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Mic, Square, Play, Pause, RotateCcw, AlertCircle } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Progress } from "@/components/ui/progress";
import { useAudioRecorder } from "@/hooks/use-audio-recorder";
import AudioPlayback from "./audio-playback";

interface AudioRecording {
  url: string;
  format: string;
  size: number;
  duration: number;
  blob: Blob;
}

const AudioRecorderDemo: React.FC = () => {
  const [recordings, setRecordings] = useState<AudioRecording[]>([]);
  const [currentRecording, setCurrentRecording] = useState<AudioRecording | null>(null);
  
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

  const handleStartRecording = async () => {
    try {
      await startRecording();
      console.log("🎤 Recording started");
    } catch (error) {
      console.error("Failed to start recording:", error);
    }
  };

  const handleStopRecording = async () => {
    try {
      const result = await stopRecording();
      if (result) {
        setCurrentRecording(result);
        setRecordings(prev => [...prev, result]);
        console.log("✅ Recording completed:", result);
      }
    } catch (error) {
      console.error("Failed to stop recording:", error);
    }
  };

  const handleClearRecordings = () => {
    recordings.forEach(rec => {
      if (rec.url) {
        URL.revokeObjectURL(rec.url);
      }
    });
    setRecordings([]);
    setCurrentRecording(null);
    clearRecording();
  };

  const formatTime = (seconds: number) => {
    if (!seconds || !isFinite(seconds) || isNaN(seconds)) {
      return "00:00";
    }
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  if (!isSupported) {
    return (
      <Card className="w-full max-w-md mx-auto">
        <CardContent className="p-6">
          <Alert className="border-red-200 bg-red-50">
            <AlertCircle className="h-4 w-4 text-red-600" />
            <AlertDescription className="text-red-700">
              Bu brauzer audio qeydiyyatını dəstəkləmir. Lütfən başqa brauzer istifadə edin.
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Recording Controls */}
      <Card>
        <CardHeader>
          <CardTitle>Audio Recording Demo</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {recordingError && (
            <Alert className="border-red-200 bg-red-50">
              <AlertCircle className="h-4 w-4 text-red-600" />
              <AlertDescription className="text-red-700">
                {recordingError}
              </AlertDescription>
            </Alert>
          )}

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
                  {formatTime(recordingTime)}
                </div>
                <div className="text-sm text-gray-600 mt-1">
                  Qeydiyyat davam edir...
                </div>
              </div>
              <Progress value={(recordingTime / 60) * 100} className="h-2" />
            </div>
          )}
        </CardContent>
      </Card>

      {/* Current Recording Playback */}
      {currentRecording && (
        <Card>
          <CardHeader>
            <CardTitle>Current Recording</CardTitle>
          </CardHeader>
          <CardContent>
            <AudioPlayback 
              recording={currentRecording} 
              onReRecord={() => {
                setCurrentRecording(null);
                clearRecording();
              }}
            />
          </CardContent>
        </Card>
      )}

      {/* All Recordings */}
      {recordings.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>All Recordings ({recordings.length})</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {recordings.map((recording, index) => (
                <div key={index} className="p-4 border rounded-lg">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-medium">Recording {index + 1}</span>
                    <span className="text-sm text-gray-500">
                      {Math.round(recording.size / 1024)}KB | {recording.format}
                    </span>
                  </div>
                  <audio
                    src={recording.url}
                    controls
                    className="w-full"
                  />
                </div>
              ))}
              <Button
                onClick={handleClearRecordings}
                variant="outline"
                className="w-full text-red-600 border-red-200 hover:bg-red-50"
              >
                Clear All Recordings
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Recording Info */}
      <Card>
        <CardHeader>
          <CardTitle>Recording Information</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2 text-sm">
            <div><strong>Status:</strong> {isRecording ? "Recording" : "Idle"}</div>
            <div><strong>Recording Time:</strong> {formatTime(recordingTime)}</div>
            <div><strong>Total Recordings:</strong> {recordings.length}</div>
            <div><strong>Format:</strong> WebM (Opus codec)</div>
            <div><strong>Sample Rate:</strong> 44.1kHz</div>
            <div><strong>Features:</strong> Echo cancellation, Noise suppression, Auto gain control</div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default AudioRecorderDemo; 