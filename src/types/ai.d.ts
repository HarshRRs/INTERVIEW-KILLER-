export interface AIAnswer {
  id: string
  questionText: string
  answerText: string
  timestamp: number
  responseTime?: number
}

export interface ConversationEntry {
  question: string
  answer: string
  timestamp: number
}

export interface ResumeData {
  rawText: string
  fileName: string
  uploadedAt: number
  parsed: {
    name?: string
    email?: string
    skills: string[]
  }
}

export interface JobDescriptionData {
  rawText: string
  fileName: string
  uploadedAt: number
  parsed: {
    title?: string
    company?: string
    requirements: string[]
  }
}

export interface ContextData {
  resume: ResumeData | null
  jobDescription: JobDescriptionData | null
}

export interface ContextSummary {
  hasResume: boolean
  hasJobDescription: boolean
  resumeFileName?: string
  jdFileName?: string
  candidateName?: string
  jobTitle?: string
  keySkills: string[]
}

export interface ApiKeyStatus {
  configured: boolean
  valid: boolean
}
