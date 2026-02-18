import { useState, useEffect, useCallback } from 'react';

interface UseOCRReturn {
  isSelecting: boolean;
  isProcessing: boolean;
  extractedText: string | null;
  error: string | null;
  startOCRCapture: () => void;
  clearOCR: () => void;
}

export function useOCR(): UseOCRReturn {
  const [isSelecting, setIsSelecting] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [extractedText, setExtractedText] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const handleProcessing = () => {
      setIsSelecting(false);
      setIsProcessing(true);
    };

    const handleTextExtracted = (data: { text: string }) => {
      setIsProcessing(false);
      setExtractedText(data.text);
      setError(null);
    };

    const handleCancelled = () => {
      setIsSelecting(false);
      setIsProcessing(false);
    };

    const handleError = (err: { message: string }) => {
      setIsSelecting(false);
      setIsProcessing(false);
      setError(err.message);
    };

    window.electronAPI.onOCRProcessing(handleProcessing);
    window.electronAPI.onOCRTextExtracted(handleTextExtracted);
    window.electronAPI.onOCRCancelled(handleCancelled);
    window.electronAPI.onOCRError(handleError);

    return () => {
      window.electronAPI.removeOCRListeners();
    };
  }, []);

  const startOCRCapture = useCallback(() => {
    setIsSelecting(true);
    setExtractedText(null);
    setError(null);
    window.electronAPI.startOCRSelection();
  }, []);

  const clearOCR = useCallback(() => {
    setExtractedText(null);
    setError(null);
  }, []);

  return {
    isSelecting,
    isProcessing,
    extractedText,
    error,
    startOCRCapture,
    clearOCR
  };
}
