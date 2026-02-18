import { useState, useEffect, useCallback } from 'react';

interface UseFollowUpsReturn {
  followUps: string[];
  isGenerating: boolean;
  error: string | null;
  generateFollowUps: (question: string, answer: string) => void;
  clearFollowUps: () => void;
}

export function useFollowUps(): UseFollowUpsReturn {
  const [followUps, setFollowUps] = useState<string[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const handleFollowUpsComplete = (newFollowUps: string[]) => {
      setFollowUps(newFollowUps);
      setIsGenerating(false);
      setError(null);
    };

    const handleFollowUpsError = (err: { message: string }) => {
      setError(err.message);
      setIsGenerating(false);
    };

    window.electronAPI.onFollowUpsComplete(handleFollowUpsComplete);
    window.electronAPI.onFollowUpsError(handleFollowUpsError);

    return () => {
      window.electronAPI.removeFollowUpListeners();
    };
  }, []);

  const generateFollowUps = useCallback((question: string, answer: string) => {
    setIsGenerating(true);
    setError(null);
    setFollowUps([]);
    window.electronAPI.generateFollowUps(question, answer);
  }, []);

  const clearFollowUps = useCallback(() => {
    setFollowUps([]);
    setError(null);
  }, []);

  return {
    followUps,
    isGenerating,
    error,
    generateFollowUps,
    clearFollowUps
  };
}
