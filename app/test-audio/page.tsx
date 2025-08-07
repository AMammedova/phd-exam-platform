"use client";

import AudioRecorderDemo from "@/components/ui/audio-recorder-demo";

export default function TestAudioPage() {
  return (
    <div className="min-h-screen p-4 md:p-8 bg-gray-50">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold text-gray-800 mb-8 text-center">
          Audio Recording Test
        </h1>
        <AudioRecorderDemo />
      </div>
    </div>
  );
} 