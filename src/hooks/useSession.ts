import { useState, useEffect, useCallback, useRef } from 'react';
import type { AIAnswer } from '../types/ai.d';

interface UseSessionReturn {
  isActive: boolean;
  duration: number;
  formattedDuration: string;
  startSession: () => Promise<void>;
  endSession: () => Promise<{ hasData: boolean }>;
  saveSession: (customName?: string) => Promise<boolean>;
  discardSession: () => Promise<void>;
  addAnswer: (answer: AIAnswer) => void;
}

function formatDuration(ms: number): string {
  const totalSeconds = Math.floor(ms / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  if (hours > 0) {
    return `${hours}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  }
  return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
}

export function useSession(): UseSessionReturn {
  const [isActive, setIsActive] = useState(false);
  const [duration, setDuration] = useState(0);
  const [startTime, setStartTime] = useState<number | null>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Update duration every second when active
  useEffect(() => {
    if (isActive && startTime) {
      timerRef.current = setInterval(() => {
        setDuration(Date.now() - startTime);
      }, 1000);
    } else {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    }

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, [isActive, startTime]);

  // Check for existing active session on mount
  useEffect(() => {
    const checkSession = async () => {
      const result = await window.electronAPI.getCurrentSession();
      if (result.isActive && result.session) {
        setIsActive(true);
        setStartTime(result.session.createdAt);
        setDuration(result.duration);
      }
    };
    checkSession();
  }, []);

  // Listen for auto-save events
  useEffect(() => {
    window.electronAPI.onSessionAutoSaved(() => {
      // Could show a toast notification here
      console.log('Session auto-saved');
    });

    return () => {
      window.electronAPI.removeSessionListeners();
    };
  }, []);

  const startSession = useCallback(async () => {
    const result = await window.electronAPI.startSession();
    if (result.sessionId) {
      setIsActive(true);
      setStartTime(Date.now());
      setDuration(0);
    }
  }, []);

  const endSession = useCallback(async () => {
    const result = await window.electronAPI.endSession();
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    return { hasData: result.hasData };
  }, []);

  const saveSession = useCallback(async (customName?: string) => {
    const result = await window.electronAPI.saveSession(customName);
    if (result.success) {
      setIsActive(false);
      setStartTime(null);
      setDuration(0);
    }
    return result.success;
  }, []);

  const discardSession = useCallback(async () => {
    await window.electronAPI.discardSession();
    setIsActive(false);
    setStartTime(null);
    setDuration(0);
  }, []);

  const addAnswer = useCallback((answer: AIAnswer) => {
    if (isActive) {
      window.electronAPI.addAnswerToSession(answer);
    }
  }, [isActive]);

  return {
    isActive,
    duration,
    formattedDuration: formatDuration(duration),
    startSession,
    endSession,
    saveSession,
    discardSession,
    addAnswer
  };
}
