/**
 * Speech Coaching Hook
 * Real-time feedback for speaking pace, fillers, and confidence
 */

import { useState, useEffect, useCallback, useRef } from 'react'
import type { CoachingFeedback, SpeechMetrics } from '../types/electron.d'

const DEFAULT_METRICS: SpeechMetrics = {
  wordsPerMinute: 0,
  totalWords: 0,
  totalFillers: 0,
  fillerRate: 0,
  silenceDuration: 0,
  speakingDuration: 0,
  confidenceScore: 100,
  recentFillers: [],
  paceStatus: 'optimal'
}

export function useCoaching() {
  const [isActive, setIsActive] = useState(false)
  const [metrics, setMetrics] = useState<SpeechMetrics>(DEFAULT_METRICS)
  const [feedbackQueue, setFeedbackQueue] = useState<CoachingFeedback[]>([])
  const [currentFeedback, setCurrentFeedback] = useState<CoachingFeedback | null>(null)
  const feedbackTimeoutRef = useRef<NodeJS.Timeout | null>(null)

  // Process feedback queue - show one at a time
  useEffect(() => {
    if (feedbackQueue.length > 0 && !currentFeedback) {
      const next = feedbackQueue[0]
      setCurrentFeedback(next)
      setFeedbackQueue(prev => prev.slice(1))

      // Auto-dismiss after delay based on severity
      const duration = next.severity === 'alert' ? 4000 : next.severity === 'warning' ? 3000 : 2000
      feedbackTimeoutRef.current = setTimeout(() => {
        setCurrentFeedback(null)
      }, duration)
    }

    return () => {
      if (feedbackTimeoutRef.current) {
        clearTimeout(feedbackTimeoutRef.current)
      }
    }
  }, [feedbackQueue, currentFeedback])

  // Set up listeners
  useEffect(() => {
    if (!window.electronAPI) return

    const handleFeedback = (feedback: CoachingFeedback) => {
      // Dedupe: don't queue same message within 5 seconds
      setFeedbackQueue(prev => {
        const isDupe = prev.some(f => 
          f.message === feedback.message && 
          feedback.timestamp - f.timestamp < 5000
        )
        if (isDupe) return prev
        return [...prev, feedback]
      })
    }

    const handleMetrics = (newMetrics: SpeechMetrics) => {
      setMetrics(newMetrics)
    }

    window.electronAPI.onCoachingFeedback(handleFeedback)
    window.electronAPI.onCoachingMetrics(handleMetrics)

    return () => {
      window.electronAPI?.removeCoachingListeners()
    }
  }, [])

  const startCoaching = useCallback(async () => {
    try {
      await window.electronAPI?.startCoaching()
      setIsActive(true)
      setMetrics(DEFAULT_METRICS)
      setFeedbackQueue([])
      setCurrentFeedback(null)
    } catch (error) {
      console.error('Failed to start coaching:', error)
    }
  }, [])

  const stopCoaching = useCallback(async () => {
    try {
      const result = await window.electronAPI?.stopCoaching()
      setIsActive(false)
      if (result?.metrics) {
        setMetrics(result.metrics)
      }
      return result?.metrics || metrics
    } catch (error) {
      console.error('Failed to stop coaching:', error)
      setIsActive(false)
      return metrics
    }
  }, [metrics])

  const dismissFeedback = useCallback(() => {
    if (feedbackTimeoutRef.current) {
      clearTimeout(feedbackTimeoutRef.current)
    }
    setCurrentFeedback(null)
  }, [])

  const getConfidenceLabel = useCallback((score: number): string => {
    if (score >= 80) return 'Excellent'
    if (score >= 60) return 'Good'
    if (score >= 40) return 'Fair'
    return 'Needs Work'
  }, [])

  const getPaceLabel = useCallback((status: SpeechMetrics['paceStatus']): string => {
    switch (status) {
      case 'too_slow': return 'Too Slow'
      case 'slow': return 'Slow'
      case 'optimal': return 'Optimal'
      case 'fast': return 'Fast'
      case 'too_fast': return 'Too Fast'
      default: return 'Unknown'
    }
  }, [])

  return {
    isActive,
    metrics,
    currentFeedback,
    feedbackQueue,
    startCoaching,
    stopCoaching,
    dismissFeedback,
    getConfidenceLabel,
    getPaceLabel
  }
}
