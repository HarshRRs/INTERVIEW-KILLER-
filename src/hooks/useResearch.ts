/**
 * Web Research Hook
 * Company research and context management
 */

import { useState, useCallback } from 'react'
import type { CompanyResearch } from '../types/electron.d'

export function useResearch() {
  const [isResearching, setIsResearching] = useState(false)
  const [research, setResearch] = useState<CompanyResearch | null>(null)
  const [error, setError] = useState<string | null>(null)

  const researchCompany = useCallback(async (companyName: string) => {
    if (!companyName.trim()) {
      setError('Company name is required')
      return null
    }

    setIsResearching(true)
    setError(null)

    try {
      const result = await window.electronAPI?.researchCompany(companyName)
      
      if (result?.success && result.research) {
        setResearch(result.research)
        return result.research
      } else {
        setError(result?.error || 'Research failed')
        return null
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Research failed'
      setError(message)
      return null
    } finally {
      setIsResearching(false)
    }
  }, [])

  const extractAndResearch = useCallback(async (jobDescription: string) => {
    try {
      const result = await window.electronAPI?.extractCompanyFromJD(jobDescription)
      
      if (result?.success && result.company) {
        return await researchCompany(result.company)
      }
      return null
    } catch {
      return null
    }
  }, [researchCompany])

  const getResearchContext = useCallback(async (): Promise<string | null> => {
    if (!research) return null
    
    try {
      return await window.electronAPI?.buildResearchContext(research.name) || null
    } catch {
      return null
    }
  }, [research])

  const clearResearch = useCallback(() => {
    setResearch(null)
    setError(null)
  }, [])

  const clearCache = useCallback(async () => {
    await window.electronAPI?.clearResearchCache()
    clearResearch()
  }, [clearResearch])

  return {
    isResearching,
    research,
    error,
    researchCompany,
    extractAndResearch,
    getResearchContext,
    clearResearch,
    clearCache
  }
}
