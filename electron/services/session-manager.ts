/**
 * Session Manager
 * Production-ready with secure storage and logging
 */

import Store from 'electron-store';
import { BrowserWindow } from 'electron';
import { contextManager } from './context-manager';
import { logger } from './logger';
import { SESSION_CONFIG, STORAGE_CONFIG } from '../config/app-config';

// Types matching src/types/session.d.ts
interface TranscriptEntry {
  timestamp: number;
  text: string;
  isFinal: boolean;
  isQuestion: boolean;
  speaker: 'system' | 'user';
}

interface AIAnswer {
  id: string;
  questionText: string;
  answerText: string;
  timestamp: number;
}

interface ContextSnapshot {
  resumeName?: string;
  jobTitle?: string;
  company?: string;
}

interface InterviewSession {
  id: string;
  name: string;
  createdAt: number;
  endedAt: number;
  duration: number;
  contextSnapshot: ContextSnapshot;
  transcript: TranscriptEntry[];
  answers: AIAnswer[];
  questionCount: number;
}

interface SessionMetadata {
  id: string;
  name: string;
  createdAt: number;
  duration: number;
  questionCount: number;
  contextSnapshot: ContextSnapshot;
}

// Use store without hardcoded encryption - let OS handle security
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const store: any = new Store({
  name: STORAGE_CONFIG.sessionStoreName,
});

class SessionManager {
  private currentSession: InterviewSession | null = null;
  private autoSaveInterval: NodeJS.Timeout | null = null;
  private mainWindow: BrowserWindow | null = null;

  setMainWindow(window: BrowserWindow | null): void {
    this.mainWindow = window;
  }

  private generateId(): string {
    return `session-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  private generateName(): string {
    const now = new Date();
    const dateStr = now.toLocaleDateString('en-US', { 
      month: 'short', 
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit'
    });
    return `Interview ${dateStr}`;
  }

  private getContextSnapshot(): ContextSnapshot {
    const context = contextManager.getContext();
    return {
      resumeName: context.resume?.fileName,
      jobTitle: context.jobDescription?.parsed.title,
      company: context.jobDescription?.parsed.company
    };
  }

  startSession(): { sessionId: string } {
    const id = this.generateId();
    
    this.currentSession = {
      id,
      name: this.generateName(),
      createdAt: Date.now(),
      endedAt: 0,
      duration: 0,
      contextSnapshot: this.getContextSnapshot(),
      transcript: [],
      answers: [],
      questionCount: 0
    };

    // Start auto-save using config interval
    this.autoSaveInterval = setInterval(() => {
      if (this.currentSession && this.currentSession.transcript.length > 0) {
        this.autoSave();
      }
    }, SESSION_CONFIG.autoSaveIntervalMs);

    logger.info(`Session started: ${id}`);
    return { sessionId: id };
  }

  endSession(): { success: boolean; hasData: boolean } {
    if (!this.currentSession) {
      return { success: false, hasData: false };
    }

    // Stop auto-save
    if (this.autoSaveInterval) {
      clearInterval(this.autoSaveInterval);
      this.autoSaveInterval = null;
    }

    // Update end time and duration
    this.currentSession.endedAt = Date.now();
    this.currentSession.duration = this.currentSession.endedAt - this.currentSession.createdAt;

    const hasData = this.currentSession.transcript.length > 0 || this.currentSession.answers.length > 0;

    return { success: true, hasData };
  }

  saveSession(customName?: string): { success: boolean; sessionId: string | null } {
    if (!this.currentSession) {
      return { success: false, sessionId: null };
    }

    // Update name if provided
    if (customName) {
      this.currentSession.name = customName;
    }

    // Ensure end time is set
    if (this.currentSession.endedAt === 0) {
      this.currentSession.endedAt = Date.now();
      this.currentSession.duration = this.currentSession.endedAt - this.currentSession.createdAt;
    }

    // Get existing sessions
    const sessions: Record<string, InterviewSession> = store.get('sessions', {});
    
    // Add new session
    sessions[this.currentSession.id] = this.currentSession;

    // Enforce max sessions limit (LRU eviction)
    const sessionIds = Object.keys(sessions);
    if (sessionIds.length > SESSION_CONFIG.maxSessions) {
      // Sort by createdAt and remove oldest
      const sortedIds = sessionIds.sort((a, b) => 
        sessions[a].createdAt - sessions[b].createdAt
      );
      const toRemove = sortedIds.slice(0, sessionIds.length - SESSION_CONFIG.maxSessions);
      toRemove.forEach(id => delete sessions[id]);
      logger.info(`Evicted ${toRemove.length} old sessions`);
    }

    store.set('sessions', sessions);

    const savedId = this.currentSession.id;
    logger.info(`Session saved: ${savedId}`);
    this.currentSession = null;

    return { success: true, sessionId: savedId };
  }

  discardSession(): { success: boolean } {
    if (this.autoSaveInterval) {
      clearInterval(this.autoSaveInterval);
      this.autoSaveInterval = null;
    }
    this.currentSession = null;
    return { success: true };
  }

  private autoSave(): void {
    if (!this.currentSession) return;

    // Update duration for auto-save
    this.currentSession.duration = Date.now() - this.currentSession.createdAt;

    const sessions: Record<string, InterviewSession> = store.get('sessions', {});
    sessions[this.currentSession.id] = { ...this.currentSession };
    store.set('sessions', sessions);

    // Notify renderer
    this.mainWindow?.webContents.send('session:auto-saved', { 
      sessionId: this.currentSession.id 
    });
  }

  addTranscriptEntry(entry: TranscriptEntry): void {
    if (!this.currentSession) return;
    
    this.currentSession.transcript.push(entry);
    
    if (entry.isQuestion && entry.isFinal) {
      this.currentSession.questionCount++;
    }
  }

  addAnswer(answer: AIAnswer): void {
    if (!this.currentSession) return;
    this.currentSession.answers.push(answer);
  }

  getCurrentSession(): InterviewSession | null {
    return this.currentSession;
  }

  isSessionActive(): boolean {
    return this.currentSession !== null;
  }

  getSessionDuration(): number {
    if (!this.currentSession) return 0;
    return Date.now() - this.currentSession.createdAt;
  }

  listSessions(): SessionMetadata[] {
    const sessions: Record<string, InterviewSession> = store.get('sessions', {});
    
    return Object.values(sessions)
      .map(session => ({
        id: session.id,
        name: session.name,
        createdAt: session.createdAt,
        duration: session.duration,
        questionCount: session.questionCount,
        contextSnapshot: session.contextSnapshot
      }))
      .sort((a, b) => b.createdAt - a.createdAt); // Newest first
  }

  loadSession(id: string): InterviewSession | null {
    const sessions: Record<string, InterviewSession> = store.get('sessions', {});
    return sessions[id] || null;
  }

  deleteSession(id: string): { success: boolean } {
    const sessions: Record<string, InterviewSession> = store.get('sessions', {});
    
    if (!sessions[id]) {
      return { success: false };
    }

    delete sessions[id];
    store.set('sessions', sessions);

    return { success: true };
  }

  renameSession(id: string, newName: string): { success: boolean } {
    const sessions: Record<string, InterviewSession> = store.get('sessions', {});
    
    if (!sessions[id]) {
      return { success: false };
    }

    sessions[id].name = newName;
    store.set('sessions', sessions);

    return { success: true };
  }

  exportSession(id: string): string | null {
    const session = this.loadSession(id);
    if (!session) return null;

    const lines: string[] = [];
    
    lines.push(`# ${session.name}`);
    lines.push(`Date: ${new Date(session.createdAt).toLocaleString()}`);
    lines.push(`Duration: ${Math.round(session.duration / 60000)} minutes`);
    lines.push(`Questions: ${session.questionCount}`);
    
    if (session.contextSnapshot.resumeName) {
      lines.push(`Resume: ${session.contextSnapshot.resumeName}`);
    }
    if (session.contextSnapshot.jobTitle) {
      lines.push(`Position: ${session.contextSnapshot.jobTitle}`);
    }
    if (session.contextSnapshot.company) {
      lines.push(`Company: ${session.contextSnapshot.company}`);
    }

    lines.push('');
    lines.push('## Transcript');
    lines.push('');

    session.transcript.forEach(entry => {
      const time = new Date(entry.timestamp).toLocaleTimeString();
      const marker = entry.isQuestion ? '[Q] ' : '';
      lines.push(`[${time}] ${marker}${entry.text}`);
    });

    lines.push('');
    lines.push('## Q&A');
    lines.push('');

    session.answers.forEach((answer, index) => {
      lines.push(`### Question ${index + 1}`);
      lines.push(`**Q:** ${answer.questionText}`);
      lines.push('');
      lines.push(`**A:** ${answer.answerText}`);
      lines.push('');
    });

    return lines.join('\n');
  }
}

export const sessionManager = new SessionManager();
