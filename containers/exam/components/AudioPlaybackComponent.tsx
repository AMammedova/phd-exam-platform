import React, { useState, useEffect, useRef } from 'react';
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Download, AlertCircle, Volume2, Play, Pause, RefreshCw } from "lucide-react";

interface AudioPlaybackProps {
  recording: {
    url: string;
    format: string;
    size: number;
    duration: number;
    blob: Blob;
  };
  onError?: (error: string) => void;
}

const AudioPlaybackComponent: React.FC<AudioPlaybackProps> = ({ recording, onError }) => {
  const [playbackError, setPlaybackError] = useState<string | null>(null);
  const [canPlay, setCanPlay] = useState<boolean | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [audioDuration, setAudioDuration] = useState(0);
  const [alternativeUrls, setAlternativeUrls] = useState<string[]>([]);
  const [currentUrlIndex, setCurrentUrlIndex] = useState(0);
  const [isConverting, setIsConverting] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);

  // Alternativ format URL-ləri yaradır
  useEffect(() => {
    const createAlternativeFormats = async () => {
      const alternatives: string[] = [recording.url];
      
      try {
        // Əgər WebM və ya MP4 isə, WAV versiyası yaradırıq
        if (recording.format.includes('webm') || recording.format.includes('mp4')) {
          setIsConverting(true);
          
          // Audio konteksti ilə WAV-a çeviririk
          try {
            const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
            const arrayBuffer = await recording.blob.arrayBuffer();
            const audioBuffer = await audioContext.decodeAudioData(arrayBuffer);
            
            // WAV blob yaradırıq
            const wavBlob = audioBufferToWav(audioBuffer);
            const wavUrl = URL.createObjectURL(new Blob([wavBlob], { type: 'audio/wav' }));
            alternatives.unshift(wavUrl); // WAV-ı əvvələ qoyuruq
            
            await audioContext.close();
            console.log('WAV alternativ yaradıldı');
          } catch (conversionError) {
            console.warn('WAV çevrilməsi uğursuz:', conversionError);
          }
          
          setIsConverting(false);
        }
        
        // Generic audio blob
        const genericBlob = new Blob([recording.blob], { type: 'audio/mpeg' });
        const genericUrl = URL.createObjectURL(genericBlob);
        alternatives.push(genericUrl);
        
      } catch (error) {
        console.warn('Alternativ formatlar yaradıla bilmədi:', error);
      }
      
      setAlternativeUrls(alternatives);
    };

    createAlternativeFormats();

    return () => {
      // Cleanup URLs
      alternativeUrls.forEach(url => {
        if (url !== recording.url) {
          URL.revokeObjectURL(url);
        }
      });
    };
  }, [recording.blob, recording.format, recording.url]);

  // Audio buffer-i WAV formatına çevirən funksiya
  const audioBufferToWav = (buffer: AudioBuffer): ArrayBuffer => {
    const length = buffer.length;
    const numberOfChannels = buffer.numberOfChannels;
    const sampleRate = buffer.sampleRate;
    const bytesPerSample = 2;
    const blockAlign = numberOfChannels * bytesPerSample;
    const byteRate = sampleRate * blockAlign;
    const dataSize = length * blockAlign;
    const bufferSize = 44 + dataSize;

    const arrayBuffer = new ArrayBuffer(bufferSize);
    const view = new DataView(arrayBuffer);

    // WAV header
    const writeString = (offset: number, string: string) => {
      for (let i = 0; i < string.length; i++) {
        view.setUint8(offset + i, string.charCodeAt(i));
      }
    };

    writeString(0, 'RIFF');
    view.setUint32(4, bufferSize - 8, true);
    writeString(8, 'WAVE');
    writeString(12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, numberOfChannels, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, byteRate, true);
    view.setUint16(32, blockAlign, true);
    view.setUint16(34, bytesPerSample * 8, true);
    writeString(36, 'data');
    view.setUint32(40, dataSize, true);

    // Audio data
    let offset = 44;
    for (let i = 0; i < length; i++) {
      for (let channel = 0; channel < numberOfChannels; channel++) {
        const sample = Math.max(-1, Math.min(1, buffer.getChannelData(channel)[i]));
        view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7FFF, true);
        offset += 2;
      }
    }

    return arrayBuffer;
  };

  // Audio element event handler-ləri
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || alternativeUrls.length === 0) return;

    const currentUrl = alternativeUrls[currentUrlIndex];
    
    const handleCanPlay = () => {
      console.log("Audio oynadıla bilir:", currentUrl);
      setCanPlay(true);
      setPlaybackError(null);
      setAudioDuration(audio.duration || recording.duration / 1000);
    };

    const handleError = (e: Event) => {
      console.error("Audio playback xətası:", e, "URL:", currentUrl);
      
      // Növbəti alternativ URL-i sınayırıq
      if (currentUrlIndex < alternativeUrls.length - 1) {
        console.log("Növbəti alternativ sınaqlaır...");
        setCurrentUrlIndex(prev => prev + 1);
        return;
      }
      
      // Bütün alternativlər uğursuz oldu
      const error = "Bu audio format sizin brauzerdə oynadıla bilmir";
      setPlaybackError(error);
      setCanPlay(false);
      onError?.(error);
    };

    const handleLoadedMetadata = () => {
      console.log("Audio metadata yükləndi:", {
        duration: audio.duration,
        readyState: audio.readyState,
        url: currentUrl
      });
      setAudioDuration(audio.duration || recording.duration / 1000);
    };

    const handleTimeUpdate = () => setCurrentTime(audio.currentTime);
    const handlePlay = () => setIsPlaying(true);
    const handlePause = () => setIsPlaying(false);
    const handleEnded = () => {
      setIsPlaying(false);
      setCurrentTime(0);
    };

    // Event listener-ləri əlavə edirik
    audio.addEventListener('canplay', handleCanPlay);
    audio.addEventListener('error', handleError);
    audio.addEventListener('loadedmetadata', handleLoadedMetadata);
    audio.addEventListener('timeupdate', handleTimeUpdate);
    audio.addEventListener('play', handlePlay);
    audio.addEventListener('pause', handlePause);
    audio.addEventListener('ended', handleEnded);

    // Audio source-u təyin edirik
    audio.src = currentUrl;
    audio.preload = 'metadata';
    
    // State-ləri sıfırlayırıq
    setCanPlay(null);
    setPlaybackError(null);

    return () => {
      audio.removeEventListener('canplay', handleCanPlay);
      audio.removeEventListener('error', handleError);
      audio.removeEventListener('loadedmetadata', handleLoadedMetadata);
      audio.removeEventListener('timeupdate', handleTimeUpdate);
      audio.removeEventListener('play', handlePlay);
      audio.removeEventListener('pause', handlePause);
      audio.removeEventListener('ended', handleEnded);
    };
  }, [alternativeUrls, currentUrlIndex, onError, recording.duration]);

  const handlePlayPause = async () => {
    const audio = audioRef.current;
    if (!audio) return;

    try {
      if (isPlaying) {
        audio.pause();
      } else {
        await audio.play();
      }
    } catch (error) {
      console.error('Playback xətası:', error);
      setPlaybackError('Oxutma zamanı xəta baş verdi');
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const audio = audioRef.current;
    if (!audio || !audioDuration) return;

    const newTime = (parseFloat(e.target.value) / 100) * audioDuration;
    audio.currentTime = newTime;
    setCurrentTime(newTime);
  };

  const handleRetry = () => {
    setCurrentUrlIndex(0);
    setCanPlay(null);
    setPlaybackError(null);
  };

  const handleDownload = () => {
    const link = document.createElement('a');
    link.href = recording.url;
    link.download = `recording_${Date.now()}.${getFileExtension(recording.format)}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const getFileExtension = (mimeType: string): string => {
    if (mimeType.includes('wav')) return 'wav';
    if (mimeType.includes('webm')) return 'webm';
    if (mimeType.includes('mp4')) return 'mp4';
    if (mimeType.includes('mpeg')) return 'mp3';
    if (mimeType.includes('ogg')) return 'ogg';
    return 'audio';
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return Math.round(bytes / 1024) + ' KB';
    return Math.round(bytes / (1024 * 1024)) + ' MB';
  };

  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const progressPercentage = audioDuration > 0 ? (currentTime / audioDuration) * 100 : 0;

  return (
    <Card className="soft-shadow border-0 bg-white/80 backdrop-blur-sm">
      <CardContent className="p-6">
        <div className="text-center space-y-4">
          <div className="flex items-center justify-center space-x-2 mb-4">
            <Volume2 className="h-5 w-5 text-blue-600" />
            <span className="text-sm font-medium text-slate-600">Qeydiyyatınızı yoxlayın</span>
          </div>
          
          {/* Çevrilmə göstəricisi */}
          {isConverting && (
            <div className="flex items-center justify-center space-x-2 text-sm text-blue-600">
              <RefreshCw className="h-4 w-4 animate-spin" />
              <span>Audio formatı optimallaşdırılır...</span>
            </div>
          )}
          
          {/* Xəta bildirişi */}
          {playbackError && (
            <Alert className="border-orange-200 bg-orange-50">
              <AlertCircle className="h-4 w-4 text-orange-600" />
              <AlertDescription className="text-orange-700 space-y-2">
                <p>{playbackError}</p>
                <Button 
                  onClick={handleRetry} 
                  variant="outline" 
                  size="sm"
                  className="text-xs"
                >
                  <RefreshCw className="h-3 w-3 mr-1" />
                  Yenidən cəhd et
                </Button>
              </AlertDescription>
            </Alert>
          )}
          
          <div className="space-y-4">
            {/* Gizli audio element */}
            <audio ref={audioRef} style={{ display: 'none' }} />
            
            {/* Xüsusi Audio Player */}
            {!playbackError && canPlay && (
              <div className="bg-slate-50 p-4 rounded-lg space-y-3">
                <div className="flex items-center justify-between">
                  <Button
                    onClick={handlePlayPause}
                    variant="outline"
                    size="sm"
                    className="flex items-center space-x-2"
                    disabled={!canPlay}
                  >
                    {isPlaying ? (
                      <Pause className="h-4 w-4" />
                    ) : (
                      <Play className="h-4 w-4" />
                    )}
                    <span>{isPlaying ? 'Dayandır' : 'Oynat'}</span>
                  </Button>
                  
                  <div className="text-sm text-slate-600">
                    {formatTime(currentTime)} / {formatTime(audioDuration)}
                  </div>
                </div>
                
                {/* Progress Bar */}
                <div className="w-full">
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={progressPercentage}
                    onChange={handleSeek}
                    className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer"
                    style={{
                      background: `linear-gradient(to right, #3b82f6 0%, #3b82f6 ${progressPercentage}%, #e2e8f0 ${progressPercentage}%, #e2e8f0 100%)`
                    }}
                  />
                </div>
              </div>
            )}
            
            {/* Standart brauzerin audio player-i (fallback) */}
            {canPlay === null && !isConverting && (
              <div className="space-y-2">
                <audio
                  controls
                  preload="metadata"
                  src={alternativeUrls[0] || recording.url}
                  className="w-full"
                />
                <p className="text-xs text-slate-500">Standart audio player yüklənir...</p>
              </div>
            )}
            
            {/* Qeydiyyat məlumatları */}
            <div className="text-xs text-slate-500 space-y-1 bg-slate-50 p-3 rounded-lg">
              <div className="grid grid-cols-2 gap-2 text-left">
                <span>Format:</span>
                <span className="font-mono">{recording.format || 'Naməlum'}</span>
                <span>Ölçü:</span>
                <span>{formatFileSize(recording.size)}</span>
                <span>Müddət:</span>
                <span>{Math.round(recording.duration / 1000)}s</span>
                <span>Status:</span>
                <span className={canPlay === true ? 'text-green-600' : canPlay === false ? 'text-red-600' : 'text-yellow-600'}>
                  {canPlay === true ? 'Oynadıla bilir' : canPlay === false ? 'Oynadıla bilmir' : 'Yoxlanılır...'}
                </span>
                {alternativeUrls.length > 1 && (
                  <>
                    <span>Alternativ formatlar:</span>
                    <span>{alternativeUrls.length} format mövcuddur</span>
                  </>
                )}
              </div>
            </div>
            
            {/* Endirmə düyməsi */}
            <Button
              onClick={handleDownload}
              variant="outline"
              size="sm"
              className="w-full"
            >
              <Download className="h-4 w-4 mr-2" />
              Qeydiyyatı Endir
            </Button>
            
            {/* Brauzerin uyğunlluq məlumatları */}
            <div className="text-xs text-slate-400 text-center">
              <p>Oxutma problemləri var? Qeydiyyat saxlanılıb və göndəriləcək.</p>
              <p>Öz audio playerinizdə oxutmaq üçün endirin.</p>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default AudioPlaybackComponent;