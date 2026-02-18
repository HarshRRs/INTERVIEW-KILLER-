import { useState, useEffect, useCallback } from 'react'
import type { ApiKeyStatus } from '../types/ai.d'
import type { SupportedLanguage, LanguageConfig } from '../types/electron.d'

export function useSettings() {
  const [apiKeyStatus, setApiKeyStatus] = useState<ApiKeyStatus>({ configured: false, valid: false })
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [language, setLanguageState] = useState<SupportedLanguage>('en')
  const [supportedLanguages, setSupportedLanguages] = useState<LanguageConfig[]>([])

  useEffect(() => {
    checkApiKeyStatus()
    loadLanguageSettings()
  }, [])

  const loadLanguageSettings = async () => {
    try {
      const [currentLang, languages] = await Promise.all([
        window.electronAPI?.getLanguage(),
        window.electronAPI?.getSupportedLanguages()
      ])
      if (currentLang) {
        setLanguageState(currentLang)
      }
      if (languages) {
        setSupportedLanguages(languages)
      }
    } catch (err) {
      console.error('Failed to load language settings:', err)
    }
  }

  const checkApiKeyStatus = async () => {
    setIsLoading(true)
    try {
      const status = await window.electronAPI?.getApiKeyStatus()
      if (status) {
        setApiKeyStatus(status)
      }
    } catch (err) {
      console.error('Failed to check API key status:', err)
    } finally {
      setIsLoading(false)
    }
  }

  const setApiKey = useCallback(async (apiKey: string): Promise<boolean> => {
    setIsLoading(true)
    setError(null)
    
    try {
      await window.electronAPI?.setApiKey(apiKey)
      const status = await window.electronAPI?.getApiKeyStatus()
      if (status) {
        setApiKeyStatus(status)
        if (!status.valid) {
          setError('API key is invalid or could not connect to Gemini')
          return false
        }
        return true
      }
      return false
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to set API key')
      return false
    } finally {
      setIsLoading(false)
    }
  }, [])

  const clearApiKey = useCallback(async () => {
    await window.electronAPI?.clearApiKey()
    setApiKeyStatus({ configured: false, valid: false })
  }, [])

  const setLanguage = useCallback(async (lang: SupportedLanguage) => {
    try {
      await window.electronAPI?.setLanguage(lang)
      setLanguageState(lang)
    } catch (err) {
      console.error('Failed to set language:', err)
    }
  }, [])

  return {
    apiKeyStatus,
    isLoading,
    error,
    setApiKey,
    clearApiKey,
    isConfigured: apiKeyStatus.configured,
    isValid: apiKeyStatus.valid,
    language,
    setLanguage,
    supportedLanguages
  }
}
