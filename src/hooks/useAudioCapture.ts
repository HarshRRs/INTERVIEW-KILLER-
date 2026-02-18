import { useState, useEffect, useCallback } from 'react';
import { audioCaptureService, type AudioCaptureCallback } from '../services/AudioCaptureService';

export function useAudioCapture() {
  const [isCapturing, setIsCapturing] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [analyserNode, setAnalyserNode] = useState<AnalyserNode | null>(null);

  useEffect(() => {
    const handleEvent: AudioCaptureCallback = (event, data) => {
      switch (event) {
        case 'capture-started':
          setIsCapturing(true);
          setAnalyserNode(audioCaptureService.getAnalyserNode());
          setError(null);
          break;
        case 'capture-stopped':
          setIsCapturing(false);
          setAnalyserNode(null);
          break;
        case 'error':
          setError(data as Error);
          break;
      }
    };

    audioCaptureService.addListener(handleEvent);
    return () => audioCaptureService.removeListener(handleEvent);
  }, []);

  const startCapture = useCallback(async (sourceId: string, includeMic: boolean = true) => {
    try {
      setError(null);
      await audioCaptureService.startCapture(sourceId, includeMic);
    } catch (err) {
      setError(err as Error);
      throw err;
    }
  }, []);

  const stopCapture = useCallback(() => {
    audioCaptureService.stopCapture();
  }, []);

  return {
    isCapturing,
    startCapture,
    stopCapture,
    error,
    analyserNode,
    getCombinedStream: () => audioCaptureService.getCombinedStream()
  };
}
