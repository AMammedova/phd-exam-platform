/**
 * Audio utilities for optimal recording and playback performance
 */

export interface AudioConstraints {
  echoCancellation: boolean;
  noiseSuppression: boolean;
  autoGainControl: boolean;
  sampleRate: number;
  channelCount?: number;
}

export interface AudioFormat {
  mimeType: string;
  extension: string;
  quality: 'low' | 'medium' | 'high';
  supported: boolean;
}

/**
 * Get optimal audio constraints based on device capabilities
 */
export function getOptimalAudioConstraints(): AudioConstraints {
  // Default high-quality settings
  const constraints: AudioConstraints = {
    echoCancellation: true,
    noiseSuppression: true,
    autoGainControl: true,
    sampleRate: 44100,
    channelCount: 1, // Mono for speech
  };

  // Adjust for mobile devices
  if (isMobileDevice()) {
    constraints.sampleRate = 22050; // Lower sample rate for mobile
  }

  // Adjust for older browsers
  if (isOlderBrowser()) {
    constraints.echoCancellation = false;
    constraints.noiseSuppression = false;
    constraints.autoGainControl = false;
  }

  return constraints;
}

/**
 * Get supported audio formats with fallbacks
 */
export function getSupportedAudioFormats(): AudioFormat[] {
  const formats: AudioFormat[] = [
    {
      mimeType: 'audio/webm;codecs=opus',
      extension: 'webm',
      quality: 'high',
      supported: false,
    },
    {
      mimeType: 'audio/webm',
      extension: 'webm',
      quality: 'medium',
      supported: false,
    },
    {
      mimeType: 'audio/mp4',
      extension: 'mp4',
      quality: 'medium',
      supported: false,
    },
    {
      mimeType: 'audio/ogg;codecs=opus',
      extension: 'ogg',
      quality: 'high',
      supported: false,
    },
    {
      mimeType: 'audio/wav',
      extension: 'wav',
      quality: 'low',
      supported: false,
    },
  ];

  // Check browser support
  if (typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported) {
    formats.forEach(format => {
      format.supported = MediaRecorder.isTypeSupported(format.mimeType);
    });
  }

  return formats.sort((a, b) => {
    // Sort by support first, then quality
    if (a.supported && !b.supported) return -1;
    if (!a.supported && b.supported) return 1;
    
    const qualityOrder = { high: 3, medium: 2, low: 1 };
    return qualityOrder[b.quality] - qualityOrder[a.quality];
  });
}

/**
 * Get the best supported audio format
 */
export function getBestAudioFormat(): string {
  const formats = getSupportedAudioFormats();
  const bestFormat = formats.find(f => f.supported);
  return bestFormat?.mimeType || 'audio/webm';
}

/**
 * Compress audio blob for optimal upload
 */
export async function compressAudioBlob(blob: Blob, targetSizeKB: number = 500): Promise<Blob> {
  // If blob is already small enough, return as-is
  if (blob.size <= targetSizeKB * 1024) {
    return blob;
  }

  try {
    // Create audio context for processing
    const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
    const arrayBuffer = await blob.arrayBuffer();
    const audioBuffer = await audioContext.decodeAudioData(arrayBuffer);

    // Calculate compression ratio
    const currentSizeKB = blob.size / 1024;
    const compressionRatio = targetSizeKB / currentSizeKB;

    // Reduce sample rate if needed
    const newSampleRate = Math.max(8000, audioBuffer.sampleRate * compressionRatio);
    const offlineContext = new OfflineAudioContext(
      1, // mono
      audioBuffer.duration * newSampleRate,
      newSampleRate
    );

    const source = offlineContext.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(offlineContext.destination);
    source.start(0);

    const compressedBuffer = await offlineContext.startRendering();
    
    // Convert back to blob
    const compressedBlob = await audioBufferToBlob(compressedBuffer, blob.type);
    
    // Close audio contexts
    audioContext.close();
    
    return compressedBlob;
  } catch (error) {
    console.warn('Audio compression failed, returning original:', error);
    return blob;
  }
}

/**
 * Convert AudioBuffer to Blob
 */
async function audioBufferToBlob(audioBuffer: AudioBuffer, mimeType: string): Promise<Blob> {
  const numberOfChannels = audioBuffer.numberOfChannels;
  const sampleRate = audioBuffer.sampleRate;
  const format = 16; // 16-bit
  const length = audioBuffer.length * numberOfChannels * 2;

  const buffer = new ArrayBuffer(44 + length);
  const view = new DataView(buffer);

  // WAV header
  const writeString = (offset: number, string: string) => {
    for (let i = 0; i < string.length; i++) {
      view.setUint8(offset + i, string.charCodeAt(i));
    }
  };

  writeString(0, 'RIFF');
  view.setUint32(4, 36 + length, true);
  writeString(8, 'WAVE');
  writeString(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numberOfChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * numberOfChannels * 2, true);
  view.setUint16(32, numberOfChannels * 2, true);
  view.setUint16(34, format, true);
  writeString(36, 'data');
  view.setUint32(40, length, true);

  // Convert audio data
  const channelData = audioBuffer.getChannelData(0);
  let offset = 44;
  for (let i = 0; i < channelData.length; i++) {
    const sample = Math.max(-1, Math.min(1, channelData[i]));
    view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7FFF, true);
    offset += 2;
  }

  return new Blob([buffer], { type: mimeType || 'audio/wav' });
}

/**
 * Validate audio recording quality
 */
export interface AudioQualityMetrics {
  duration: number;
  sampleRate: number;
  bitrate: number;
  size: number;
  quality: 'excellent' | 'good' | 'fair' | 'poor';
  issues: string[];
}

export async function analyzeAudioQuality(blob: Blob): Promise<AudioQualityMetrics> {
  const issues: string[] = [];
  const sizeKB = blob.size / 1024;
  
  // Estimate duration from size (rough calculation)
  const estimatedDuration = sizeKB / 32; // Assuming ~32KB per second for speech
  
  // Analyze file size
  if (sizeKB < 10) {
    issues.push('Recording may be too short');
  } else if (sizeKB > 2000) {
    issues.push('File size is large, consider compression');
  }

  // Basic quality assessment
  let quality: AudioQualityMetrics['quality'] = 'excellent';
  
  if (sizeKB < 5) {
    quality = 'poor';
    issues.push('Recording quality may be insufficient');
  } else if (sizeKB < 15) {
    quality = 'fair';
  } else if (sizeKB < 50) {
    quality = 'good';
  }

  // Check format
  if (!blob.type.includes('webm') && !blob.type.includes('mp4')) {
    issues.push('Audio format may not be optimal');
  }

  return {
    duration: estimatedDuration,
    sampleRate: 22050, // Default estimate
    bitrate: (sizeKB * 8) / estimatedDuration,
    size: blob.size,
    quality,
    issues,
  };
}

/**
 * Create audio visualization data
 */
export async function generateWaveformData(blob: Blob, samples: number = 100): Promise<number[]> {
  try {
    const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
    const arrayBuffer = await blob.arrayBuffer();
    const audioBuffer = await audioContext.decodeAudioData(arrayBuffer);
    
    const channelData = audioBuffer.getChannelData(0);
    const blockSize = Math.floor(channelData.length / samples);
    const waveformData: number[] = [];

    for (let i = 0; i < samples; i++) {
      const start = i * blockSize;
      let sum = 0;
      
      for (let j = 0; j < blockSize; j++) {
        sum += Math.abs(channelData[start + j] || 0);
      }
      
      waveformData.push(sum / blockSize);
    }

    audioContext.close();
    return waveformData;
  } catch (error) {
    console.error('Waveform generation failed:', error);
    // Return random data as fallback
    return Array.from({ length: samples }, () => Math.random());
  }
}

/**
 * Utility functions
 */
function isMobileDevice(): boolean {
  return /Android|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
}

function isOlderBrowser(): boolean {
  const ua = navigator.userAgent;
  return /MSIE|Trident|Edge\/\d{2}\./i.test(ua);
}

/**
 * Audio recording session manager
 */
export class AudioRecordingSession {
  private startTime: number = 0;
  private chunks: Blob[] = [];
  private quality: AudioQualityMetrics | null = null;

  start() {
    this.startTime = Date.now();
    this.chunks = [];
    this.quality = null;
  }

  addChunk(chunk: Blob) {
    this.chunks.push(chunk);
  }

  async finalize(): Promise<{
    blob: Blob;
    duration: number;
    quality: AudioQualityMetrics;
  }> {
    const blob = new Blob(this.chunks, { type: this.chunks[0]?.type || 'audio/webm' });
    const duration = (Date.now() - this.startTime) / 1000;
    const quality = await analyzeAudioQuality(blob);

    return { blob, duration, quality };
  }

  reset() {
    this.startTime = 0;
    this.chunks = [];
    this.quality = null;
  }
}

/**
 * Audio permission manager
 */
export class AudioPermissionManager {
  private static instance: AudioPermissionManager;
  private permissionStatus: PermissionState | null = null;

  static getInstance(): AudioPermissionManager {
    if (!AudioPermissionManager.instance) {
      AudioPermissionManager.instance = new AudioPermissionManager();
    }
    return AudioPermissionManager.instance;
  }

  async checkPermission(): Promise<boolean> {
    try {
      if ('permissions' in navigator) {
        const permission = await navigator.permissions.query({ name: 'microphone' as PermissionName });
        this.permissionStatus = permission.state;
        return permission.state === 'granted';
      }

      // Fallback: try to get media stream
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach(track => track.stop());
      return true;
    } catch (error) {
      return false;
    }
  }

  async requestPermission(): Promise<boolean> {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach(track => track.stop());
      this.permissionStatus = 'granted';
      return true;
    } catch (error) {
      this.permissionStatus = 'denied';
      return false;
    }
  }

  getPermissionStatus(): PermissionState | null {
    return this.permissionStatus;
  }
}