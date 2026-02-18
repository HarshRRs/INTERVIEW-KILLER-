import { useState, useEffect, useCallback } from 'react';
import type { SessionMetadata, InterviewSession } from '../types/session.d';

interface UseSessionListReturn {
  sessions: SessionMetadata[];
  isLoading: boolean;
  selectedSession: InterviewSession | null;
  isPlaybackMode: boolean;
  refreshList: () => Promise<void>;
  loadSession: (id: string) => Promise<void>;
  deleteSession: (id: string) => Promise<boolean>;
  renameSession: (id: string, newName: string) => Promise<boolean>;
  exportSession: (id: string) => Promise<string | null>;
  closePlayback: () => void;
}

export function useSessionList(): UseSessionListReturn {
  const [sessions, setSessions] = useState<SessionMetadata[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedSession, setSelectedSession] = useState<InterviewSession | null>(null);

  const refreshList = useCallback(async () => {
    setIsLoading(true);
    try {
      const list = await window.electronAPI.listSessions();
      setSessions(list);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Load sessions on mount
  useEffect(() => {
    refreshList();
  }, [refreshList]);

  const loadSession = useCallback(async (id: string) => {
    setIsLoading(true);
    try {
      const session = await window.electronAPI.loadSession(id);
      setSelectedSession(session);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const deleteSession = useCallback(async (id: string) => {
    const result = await window.electronAPI.deleteSession(id);
    if (result.success) {
      await refreshList();
      // Close playback if deleted session was selected
      if (selectedSession?.id === id) {
        setSelectedSession(null);
      }
    }
    return result.success;
  }, [refreshList, selectedSession?.id]);

  const renameSession = useCallback(async (id: string, newName: string) => {
    const result = await window.electronAPI.renameSession(id, newName);
    if (result.success) {
      await refreshList();
      // Update selected session name if it's the one being renamed
      if (selectedSession?.id === id) {
        setSelectedSession(prev => prev ? { ...prev, name: newName } : null);
      }
    }
    return result.success;
  }, [refreshList, selectedSession?.id]);

  const exportSession = useCallback(async (id: string) => {
    return await window.electronAPI.exportSession(id);
  }, []);

  const closePlayback = useCallback(() => {
    setSelectedSession(null);
  }, []);

  return {
    sessions,
    isLoading,
    selectedSession,
    isPlaybackMode: selectedSession !== null,
    refreshList,
    loadSession,
    deleteSession,
    renameSession,
    exportSession,
    closePlayback
  };
}
