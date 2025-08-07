import React, { useState, useRef, useEffect } from 'react';
import { Button } from './button';
import { Slider } from './slider';
import { Play, Pause, Volume2, Download, RotateCcw, SkipBack, SkipForward, AlertCircle } from 'lucide-react';
import { Alert, AlertDescription } from './alert';

interface AudioRecording {
  url: string;
  duration: number;
  format: string;
  size: number;
  blob: Blob;
}

interface AudioPlaybackProps {
  recording: AudioRecording;
  className?: string;
  showDownload?: boolean;
  showAdvancedControls?: boolean;
  autoPlay?: boolean;
  onReRecord?: () => void;
}

export default function AudioPlayback({ 
  recording, 
  className = '',
  showDownload = true,
  showAdvancedControls = false,
  autoPlay = false,
  onReRecord
}: AudioPlaybackProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [playbackRate, setPlaybackRate] = useState(1);
  const audioRef = useRef<HTMLAudioElement>(null);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const updateTime = () => setCurrentTime(audio.currentTime);
    const updateDuration = () => {
      if (audio.duration && isFinite(audio.duration)) {
        setDuration(audio.duration);
      } else {
        // Fallback to recording duration
        setDuration(recording.duration / 1000);
      }
      setIsLoading(false);
    };
    const handleEnded = () => setIsPlaying(false);
    const handleError = (e: Event) => {
      console.error('Audio playback error:', e);
      setError('Failed to load audio. Please try again.');
      setIsLoading(false);
    };
    const handleLoadStart = () => setIsLoading(true);
    const handleCanPlay = () => setIsLoading(false);

    audio.addEventListener('timeupdate', updateTime);
    audio.addEventListener('loadedmetadata', updateDuration);
    audio.addEventListener('ended', handleEnded);
    audio.addEventListener('error', handleError);
    audio.addEventListener('loadstart', handleLoadStart);
    audio.addEventListener('canplay', handleCanPlay);

    // Set playback rate
    audio.playbackRate = playbackRate;

    // Auto play if requested
    if (autoPlay && !isPlaying) {
      audio.play().then(() => setIsPlaying(true)).catch(console.error);
    }

    return () => {
      audio.removeEventListener('timeupdate', updateTime);
      audio.removeEventListener('loadedmetadata', updateDuration);
      audio.removeEventListener('ended', handleEnded);
      audio.removeEventListener('error', handleError);
      audio.removeEventListener('loadstart', handleLoadStart);
      audio.removeEventListener('canplay', handleCanPlay);
    };
  }, [recording.url, playbackRate, autoPlay, isPlaying, recording.duration]);

  const togglePlayPause = async () => {
    const audio = audioRef.current;
    if (!audio) return;

    try {
      if (isPlaying) {
        audio.pause();
        setIsPlaying(false);
      } else {
        await audio.play();
        setIsPlaying(true);
      }
    } catch (error) {
      console.error('Playback error:', error);
      setError('Failed to play audio. Please check your browser settings.');
    }
  };

  const handleSeek = (value: number[]) => {
    const audio = audioRef.current;
    if (!audio || isLoading) return;
    
    const newTime = value[0];
    audio.currentTime = newTime;
    setCurrentTime(newTime);
  };

  const handleVolumeChange = (value: number[]) => {
    const audio = audioRef.current;
    if (!audio) return;
    
    const newVolume = value[0];
    audio.volume = newVolume;
    setVolume(newVolume);
  };

  const handleSpeedChange = (speed: number) => {
    const audio = audioRef.current;
    if (!audio) return;
    
    audio.playbackRate = speed;
    setPlaybackRate(speed);
  };

  const skipTime = (seconds: number) => {
    const audio = audioRef.current;
    if (!audio) return;
    
    const newTime = Math.max(0, Math.min(duration, currentTime + seconds));
    audio.currentTime = newTime;
    setCurrentTime(newTime);
  };

  const restart = () => {
    const audio = audioRef.current;
    if (!audio) return;
    
    audio.currentTime = 0;
    setCurrentTime(0);
  };

  const formatTime = (time: number) => {
    if (isNaN(time)) return '0:00';
    const minutes = Math.floor(time / 60);
    const seconds = Math.floor(time % 60);
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  const handleDownload = () => {
    try {
      const link = document.createElement('a');
      link.href = recording.url;
      link.download = `recording_${new Date().toISOString().slice(0, 19).replace(/:/g, '-')}.${getFileExtension(recording.format)}`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (error) {
      console.error('Download error:', error);
      setError('Failed to download recording.');
    }
  };

  const getFileExtension = (format: string) => {
    if (format.includes('webm')) return 'webm';
    if (format.includes('mp4')) return 'mp4';
    if (format.includes('ogg')) return 'ogg';
    if (format.includes('wav')) return 'wav';
    return 'webm';
  };

  if (error) {
    return (
      <div className={`${className}`}>
        <Alert className="border-red-200 bg-red-50">
          <AlertCircle className="h-4 w-4 text-red-600" />
          <AlertDescription className="text-red-700">
            {error}
          </AlertDescription>
        </Alert>
        <Button 
          variant="outline" 
          size="sm" 
          onClick={() => setError(null)}
          className="mt-2 w-full"
        >
          Try Again
        </Button>
      </div>
    );
  }

  return (
    <div className={`space-y-4 ${className}`}>
      <audio ref={audioRef} src={recording.url} preload="metadata" />
      
      {/* Main Controls */}
      <div className="flex items-center space-x-3">
        <Button
          variant="outline"
          size="sm"
          onClick={togglePlayPause}
          disabled={isLoading}
          className="flex-shrink-0"
        >
          {isLoading ? (
            <div className="w-4 h-4 border-2 border-slate-300 border-t-slate-600 rounded-full animate-spin" />
          ) : isPlaying ? (
            <Pause className="h-4 w-4" />
          ) : (
            <Play className="h-4 w-4" />
          )}
        </Button>
        
        {showAdvancedControls && (
          <>
            <Button
              variant="ghost"
              size="sm"
              onClick={restart}
              disabled={isLoading}
              className="flex-shrink-0"
            >
              <RotateCcw className="h-3 w-3" />
            </Button>
            
            <Button
              variant="ghost"
              size="sm"
              onClick={() => skipTime(-10)}
              disabled={isLoading}
              className="flex-shrink-0"
            >
              <SkipBack className="h-3 w-3" />
            </Button>
            
            <Button
              variant="ghost"
              size="sm"
              onClick={() => skipTime(10)}
              disabled={isLoading}
              className="flex-shrink-0"
            >
              <SkipForward className="h-3 w-3" />
            </Button>
          </>
        )}
        
        <div className="flex-1 min-w-0">
          <Slider
            value={[currentTime]}
            max={duration || 100}
            step={0.1}
            onValueChange={handleSeek}
            disabled={isLoading}
            className="w-full"
          />
        </div>
        
        <span className="text-sm text-slate-600 flex-shrink-0 min-w-[80px] font-mono">
          {formatTime(currentTime)} / {formatTime(duration)}
        </span>
      </div>

      {/* Secondary Controls */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          {/* Volume Control */}
          <div className="flex items-center space-x-2 flex-1 max-w-[150px]">
            <Volume2 className="h-4 w-4 text-slate-500 flex-shrink-0" />
            <Slider
              value={[volume]}
              max={1}
              step={0.1}
              onValueChange={handleVolumeChange}
              className="flex-1"
            />
          </div>

          {/* Playback Speed */}
          {showAdvancedControls && (
            <div className="flex items-center space-x-1">
              {[0.75, 1, 1.25, 1.5].map(speed => (
                <Button
                  key={speed}
                  variant={playbackRate === speed ? "default" : "ghost"}
                  size="sm"
                  onClick={() => handleSpeedChange(speed)}
                  className="text-xs px-2 py-1 h-6"
                >
                  {speed}x
                </Button>
              ))}
            </div>
          )}
        </div>
        
        <div className="flex items-center space-x-2">
          {showDownload && (
            <Button
              variant="ghost"
              size="sm"
              onClick={handleDownload}
              className="text-slate-600 hover:text-slate-800 flex-shrink-0"
            >
              <Download className="h-4 w-4 mr-1" />
              Download
            </Button>
          )}
          
          {onReRecord && (
            <Button
              variant="outline"
              size="sm"
              onClick={onReRecord}
              className="text-red-600 border-red-200 hover:bg-red-50"
            >
              Re-record
            </Button>
          )}
        </div>
      </div>

      {/* Recording Info */}
      <div className="text-xs text-slate-500 text-center space-y-1">
        <div>
          Format: {recording.format.split(';')[0]} • 
          Size: {Math.round(recording.size / 1024)}KB • 
          Duration: {Math.round(recording.duration / 1000)}s
        </div>
        {playbackRate !== 1 && (
          <div>Playing at {playbackRate}x speed</div>
        )}
        {isLoading && (
          <div className="text-blue-600">Loading audio...</div>
        )}
      </div>
    </div>
  );
}