import { useState, useEffect, useCallback } from 'react'
import type { AIAnswer } from '../types/ai.d'

export function useAIResponse() {
  const [isGenerating, setIsGenerating] = useState(false)
  const [currentAnswer, setCurrentAnswer] = useState('')
  const [answerHistory, setAnswerHistory] = useState<AIAnswer[]>([])
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const handleChunk = (chunk: string) => {
      setCurrentAnswer(prev => prev + chunk)
    }

    const handleComplete = (answer: AIAnswer) => {
      setIsGenerating(false)
      setAnswerHistory(prev => [...prev, answer])
      setCurrentAnswer('')
    }

    const handleError = (err: { message: string }) => {
      setIsGenerating(false)
      setError(err.message)
      setCurrentAnswer('')
    }

    window.electronAPI?.onResponseChunk(handleChunk)
    window.electronAPI?.onResponseComplete(handleComplete)
    window.electronAPI?.onResponseError(handleError)

    return () => {
      window.electronAPI?.removeAIListeners()
    }
  }, [])

  const generateAnswer = useCallback(async (question: string, isDeveloperMode?: boolean) => {
    setIsGenerating(true)
    setError(null)
    setCurrentAnswer('')

    try {
      await window.electronAPI?.generateAnswer(question, isDeveloperMode)
    } catch (err) {
      setIsGenerating(false)
      setError(err instanceof Error ? err.message : 'Failed to generate answer')
    }
  }, [])

  const clearHistory = useCallback(async () => {
    await window.electronAPI?.clearAIHistory()
    setAnswerHistory([])
  }, [])

  const getLastAnswer = useCallback((): AIAnswer | null => {
    return answerHistory.length > 0 ? answerHistory[answerHistory.length - 1] : null
  }, [answerHistory])

  return {
    isGenerating,
    currentAnswer,
    answerHistory,
    error,
    generateAnswer,
    clearHistory,
    getLastAnswer
  }
}
