import type { AudioSourceMetadata, TranscriptEntry } from './audio.d'
import type { AIAnswer, ContextData, ResumeData, JobDescriptionData, ApiKeyStatus, ConversationEntry } from './ai.d'
import type { InterviewSession, SessionMetadata } from './session.d'

// 42 languages for global market coverage
export type SupportedLanguage =
  | 'en' | 'de' | 'fr' | 'es' | 'pt' | 'it' | 'nl' | 'pl' | 'ru' | 'uk'
  | 'cs' | 'ro' | 'hu' | 'sv' | 'no' | 'da' | 'fi' | 'el' | 'tr' | 'ar'
  | 'he' | 'fa' | 'hi' | 'bn' | 'ta' | 'te' | 'mr' | 'gu' | 'kn' | 'ml'
  | 'pa' | 'ur' | 'zh-CN' | 'zh-TW' | 'ja' | 'ko' | 'vi' | 'th' | 'id' | 'ms'
  | 'tl' | 'sw'

export interface LanguageConfig {
  code: SupportedLanguage
  name: string
  nativeName: string
  aiInstruction: string
  region?: string
}

// Coaching types
export interface CoachingFeedback {
  type: 'pace' | 'filler' | 'silence' | 'encouragement'
  severity: 'info' | 'warning' | 'alert'
  message: string
  detail?: string
  timestamp: number
}

export interface SpeechMetrics {
  wordsPerMinute: number
  totalWords: number
  totalFillers: number
  fillerRate: number
  silenceDuration: number
  speakingDuration: number
  confidenceScore: number
  recentFillers: string[]
  paceStatus: 'too_slow' | 'slow' | 'optimal' | 'fast' | 'too_fast'
}

// Web Research types
export interface CompanyResearch {
  name: string
  domain?: string
  description?: string
  industry?: string
  size?: string
  founded?: string
  headquarters?: string
  ceo?: string
  techStack?: string[]
  recentNews?: NewsItem[]
  glassdoorRating?: number
  culture?: string[]
  interviewTips?: string[]
  fetchedAt: number
}

export interface NewsItem {
  title: string
  source: string
  date: string
  summary?: string
}

// Stealth Mode types
export interface StealthSettings {
  enabled: boolean
  opacity: number
  clickThrough: boolean
  hideFromTaskbar: boolean
  contentProtection: boolean
}

export interface ElectronAPI {
  toggleWindow: () => Promise<void>
  showWindow: () => Promise<void>
  hideWindow: () => Promise<void>
  onWindowShown: (callback: () => void) => void
  onWindowHidden: (callback: () => void) => void
  removeWindowShownListener: () => void
  removeWindowHiddenListener: () => void
  getPlatform: () => string
  getVersion: () => Promise<string>

  // Audio capture
  getAudioSources: () => Promise<AudioSourceMetadata[]>
  sendTranscriptUpdate: (transcript: TranscriptEntry) => void
  getTranscriptBuffer: () => Promise<TranscriptEntry[]>
  clearTranscript: () => Promise<void>

  // AI APIs
  setApiKey: (apiKey: string) => Promise<{ success: boolean }>
  getApiKeyStatus: () => Promise<ApiKeyStatus>
  clearApiKey: () => Promise<{ success: boolean }>
  uploadResume: () => Promise<ResumeData | null>
  uploadJobDescription: () => Promise<JobDescriptionData | null>
  getContext: () => Promise<ContextData>
  clearContext: () => Promise<{ success: boolean }>
  generateAnswer: (question: string, isDeveloperMode?: boolean) => Promise<void>
  clearAIHistory: () => Promise<{ success: boolean }>
  getAIHistory: () => Promise<ConversationEntry[]>

  // AI response listeners
  onResponseChunk: (callback: (chunk: string) => void) => void
  onResponseComplete: (callback: (answer: AIAnswer) => void) => void
  onResponseError: (callback: (error: { message: string }) => void) => void
  removeAIListeners: () => void

  // Follow-up APIs
  generateFollowUps: (question: string, answer: string) => Promise<void>
  onFollowUpsComplete: (callback: (followUps: string[]) => void) => void
  onFollowUpsError: (callback: (error: { message: string }) => void) => void
  removeFollowUpListeners: () => void

  // OCR APIs
  startOCRSelection: () => Promise<void>
  onOCRProcessing: (callback: () => void) => void
  onOCRTextExtracted: (callback: (data: { text: string }) => void) => void
  onOCRCancelled: (callback: () => void) => void
  onOCRError: (callback: (error: { message: string }) => void) => void
  removeOCRListeners: () => void

  // Session APIs
  startSession: () => Promise<{ sessionId: string }>
  endSession: () => Promise<{ success: boolean; hasData: boolean }>
  saveSession: (customName?: string) => Promise<{ success: boolean; sessionId: string | null }>
  discardSession: () => Promise<{ success: boolean }>
  listSessions: () => Promise<SessionMetadata[]>
  loadSession: (id: string) => Promise<InterviewSession | null>
  deleteSession: (id: string) => Promise<{ success: boolean }>
  renameSession: (id: string, newName: string) => Promise<{ success: boolean }>
  exportSession: (id: string) => Promise<string | null>
  getCurrentSession: () => Promise<{ isActive: boolean; duration: number; session: InterviewSession | null }>
  addAnswerToSession: (answer: AIAnswer) => Promise<{ success: boolean }>
  onSessionAutoSaved: (callback: (data: { sessionId: string }) => void) => void
  removeSessionListeners: () => void

  // Language settings APIs
  getLanguage: () => Promise<SupportedLanguage>
  setLanguage: (language: SupportedLanguage) => Promise<{ success: boolean }>
  getSupportedLanguages: () => Promise<LanguageConfig[]>

  // Speech Coaching APIs
  startCoaching: () => Promise<{ success: boolean }>
  stopCoaching: () => Promise<{ success: boolean; metrics: SpeechMetrics }>
  getCoachingMetrics: () => Promise<SpeechMetrics>
  isCoachingActive: () => Promise<boolean>
  setCoachingLanguage: (lang: string) => Promise<{ success: boolean }>
  onCoachingFeedback: (callback: (feedback: CoachingFeedback) => void) => void
  onCoachingMetrics: (callback: (metrics: SpeechMetrics) => void) => void
  removeCoachingListeners: () => void

  // Web Research APIs
  researchCompany: (companyName: string) => Promise<{ success: boolean; research?: CompanyResearch; error?: string }>
  extractCompanyFromJD: (jobDescription: string) => Promise<{ success: boolean; company: string | null }>
  getCachedResearch: (companyName: string) => Promise<CompanyResearch | null>
  buildResearchContext: (companyName: string) => Promise<string | null>
  clearResearchCache: () => Promise<{ success: boolean }>

  // Stealth Mode APIs
  getStealthSettings: () => Promise<StealthSettings>
  setStealthSettings: (settings: Partial<StealthSettings>) => Promise<{ success: boolean; settings?: StealthSettings; error?: string }>
  enableStealthMode: () => Promise<{ success: boolean; enabled: boolean }>
  disableStealthMode: () => Promise<{ success: boolean; enabled: boolean }>
  toggleStealthMode: () => Promise<{ success: boolean; enabled: boolean }>
  isStealthEnabled: () => Promise<boolean>
  setStealthOpacity: (opacity: number) => Promise<{ success: boolean; opacity?: number; error?: string }>
  getStealthOpacity: () => Promise<number>
  setClickThrough: (enabled: boolean) => Promise<{ success: boolean; clickThrough?: boolean; error?: string }>
  isClickThroughEnabled: () => Promise<boolean>

  // Backend/SaaS APIs
  setBackendConfig: (backendUrl: string, apiKey: string) => Promise<{ success: boolean; error?: string }>
  clearBackendConfig: () => Promise<{ success: boolean }>
}

declare global {
  interface Window {
    electronAPI: ElectronAPI
  }
}

export { }
