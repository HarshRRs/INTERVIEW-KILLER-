import { useState, useEffect, useCallback } from 'react'
import type { ContextData, ContextSummary, ResumeData, JobDescriptionData } from '../types/ai.d'

export function useContext() {
  const [context, setContext] = useState<ContextData>({ resume: null, jobDescription: null })
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Load context on mount
  useEffect(() => {
    loadContext()
  }, [])

  const loadContext = async () => {
    try {
      const ctx = await window.electronAPI?.getContext()
      if (ctx) {
        setContext(ctx)
      }
    } catch (err) {
      console.error('Failed to load context:', err)
    }
  }

  const uploadResume = useCallback(async (): Promise<ResumeData | null> => {
    setIsLoading(true)
    setError(null)
    
    try {
      const resume = await window.electronAPI?.uploadResume()
      if (resume) {
        setContext(prev => ({ ...prev, resume }))
      }
      return resume || null
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to upload resume')
      return null
    } finally {
      setIsLoading(false)
    }
  }, [])

  const uploadJobDescription = useCallback(async (): Promise<JobDescriptionData | null> => {
    setIsLoading(true)
    setError(null)
    
    try {
      const jd = await window.electronAPI?.uploadJobDescription()
      if (jd) {
        setContext(prev => ({ ...prev, jobDescription: jd }))
      }
      return jd || null
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to upload job description')
      return null
    } finally {
      setIsLoading(false)
    }
  }, [])

  const clearContext = useCallback(async () => {
    await window.electronAPI?.clearContext()
    setContext({ resume: null, jobDescription: null })
  }, [])

  const getContextSummary = useCallback((): ContextSummary => {
    return {
      hasResume: !!context.resume,
      hasJobDescription: !!context.jobDescription,
      resumeFileName: context.resume?.fileName,
      jdFileName: context.jobDescription?.fileName,
      candidateName: context.resume?.parsed.name,
      jobTitle: context.jobDescription?.parsed.title,
      keySkills: context.resume?.parsed.skills || []
    }
  }, [context])

  return {
    context,
    isLoading,
    error,
    uploadResume,
    uploadJobDescription,
    clearContext,
    getContextSummary,
    hasResume: !!context.resume,
    hasJobDescription: !!context.jobDescription
  }
}
