import type { TranscriptEntry } from './audio.d'
import type { AIAnswer } from './ai.d'

export interface ContextSnapshot {
  resumeName?: string
  jobTitle?: string
  company?: string
}

export interface InterviewSession {
  id: string
  name: string
  createdAt: number
  endedAt: number
  duration: number
  contextSnapshot: ContextSnapshot
  transcript: TranscriptEntry[]
  answers: AIAnswer[]
  questionCount: number
}

export interface SessionMetadata {
  id: string
  name: string
  createdAt: number
  duration: number
  questionCount: number
  contextSnapshot: ContextSnapshot
}
