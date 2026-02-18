import { useState, useEffect, useCallback } from 'react'
import type { AIAnswer } from '../types/ai.d'
import '../styles/interview-mode.css'

interface InterviewModeProps {
  isActive: boolean
  isListening: boolean
  isGenerating: boolean
  currentAnswer: string
  answerHistory: AIAnswer[]
  transcript: string
  interimTranscript: string
  onExit: () => void
  responseTime?: number
}

export function InterviewMode({
  isActive,
  isListening,
  isGenerating,
  currentAnswer,
  answerHistory,
  transcript,
  interimTranscript,
  onExit,
  responseTime
}: InterviewModeProps) {
  const [isVisible, setIsVisible] = useState(false)
  const [lastActivity, setLastActivity] = useState(Date.now())
  const [copied, setCopied] = useState(false)
  const [startTime, setStartTime] = useState<number | null>(null)
  const [elapsedTime, setElapsedTime] = useState(0)

  const lastAnswer = answerHistory.length > 0 ? answerHistory[answerHistory.length - 1] : null
  const hasContent = isGenerating || lastAnswer || interimTranscript || transcript

  // Auto-show when there's activity
  useEffect(() => {
    if (isActive && hasContent) {
      setIsVisible(true)
      setLastActivity(Date.now())
    }
  }, [isActive, hasContent, isGenerating, lastAnswer, interimTranscript, transcript])

  // Auto-hide after inactivity (5 seconds)
  useEffect(() => {
    if (!isActive || !isVisible) return

    const timer = setInterval(() => {
      const inactive = Date.now() - lastActivity > 5000
      if (inactive && !isGenerating) {
        setIsVisible(false)
      }
    }, 1000)

    return () => clearInterval(timer)
  }, [isActive, isVisible, lastActivity, isGenerating])

  // Track response time
  useEffect(() => {
    if (isGenerating && !startTime) {
      setStartTime(Date.now())
    } else if (!isGenerating && startTime) {
      setElapsedTime(Date.now() - startTime)
      setStartTime(null)
    }
  }, [isGenerating, startTime])

  // Panic key (Escape) to hide
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isActive) {
        setIsVisible(false)
      }
      if (e.key === 'i' && e.ctrlKey && isActive) {
        setIsVisible(prev => !prev)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isActive])

  const handleCopy = useCallback(() => {
    const textToCopy = lastAnswer?.answerText || currentAnswer
    if (textToCopy) {
      navigator.clipboard.writeText(textToCopy)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }, [lastAnswer, currentAnswer])

  const handleMouseEnter = () => {
    setIsVisible(true)
    setLastActivity(Date.now())
  }

  if (!isActive) return null

  const displayQuestion = lastAnswer?.questionText || 
    (interimTranscript || transcript).slice(0, 100) || 
    'Listening...'

  const displayAnswer = isGenerating 
    ? currentAnswer 
    : lastAnswer?.answerText || ''

  const responseTimeDisplay = responseTime 
    ? `${(responseTime / 1000).toFixed(1)}s`
    : elapsedTime > 0 
      ? `${(elapsedTime / 1000).toFixed(1)}s`
      : null

  return (
    <div 
      className={`interview-mode-container ${isVisible ? 'visible' : 'hidden'}`}
      onMouseEnter={handleMouseEnter}
    >
      {/* Hover trigger zone when hidden */}
      {!isVisible && (
        <div className="interview-hover-trigger">
          <div className="trigger-dot" />
          <span className="trigger-hint">Ctrl+I to show</span>
        </div>
      )}

      {/* Main Interview Bar */}
      <div className="interview-bar">
        {/* Glow effect */}
        <div className="interview-glow" />
        
        {/* Header with status */}
        <div className="interview-header">
          <div className="interview-status">
            {isListening && (
              <div className="listening-indicator">
                <span className="listening-wave" />
                <span className="listening-wave" style={{ animationDelay: '0.1s' }} />
                <span className="listening-wave" style={{ animationDelay: '0.2s' }} />
              </div>
            )}
            <span className="status-text">
              {isGenerating ? 'Thinking...' : isListening ? 'Listening' : 'Ready'}
            </span>
          </div>

          {responseTimeDisplay && !isGenerating && (
            <div className="response-time">
              <span className="time-badge">⚡ {responseTimeDisplay}</span>
            </div>
          )}

          <div className="interview-actions">
            <button 
              className="action-btn copy-btn"
              onClick={handleCopy}
              title="Copy answer"
              disabled={!displayAnswer}
            >
              {copied ? '✓' : '📋'}
            </button>
            <button 
              className="action-btn hide-btn"
              onClick={() => setIsVisible(false)}
              title="Hide (Esc)"
            >
              👁
            </button>
            <button 
              className="action-btn exit-btn"
              onClick={onExit}
              title="Exit Interview Mode"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="interview-content">
          {/* Question */}
          {(displayQuestion || interimTranscript) && (
            <div className="question-section">
              <div className="section-label">Q</div>
              <div className="question-text">
                {interimTranscript ? (
                  <>
                    {transcript}
                    <span className="interim-text">{interimTranscript}</span>
                  </>
                ) : (
                  displayQuestion
                )}
              </div>
            </div>
          )}

          {/* Answer */}
          {(isGenerating || displayAnswer) && (
            <div className="answer-section">
              <div className="section-label">A</div>
              <div className="answer-text">
                {isGenerating ? (
                  <>
                    {displayAnswer}
                    <span className="typing-cursor" />
                  </>
                ) : (
                  displayAnswer.split('\n').map((line, i) => (
                    <span key={i} className="answer-line">
                      {line || '\u00A0'}
                    </span>
                  ))
                )}
              </div>
            </div>
          )}

          {/* Empty state */}
          {!hasContent && (
            <div className="empty-state">
              <span className="empty-icon">🎤</span>
              <span>Ask a question...</span>
            </div>
          )}
        </div>

        {/* Progress bar for generating */}
        {isGenerating && (
          <div className="generating-progress">
            <div className="progress-bar" />
          </div>
        )}
      </div>
    </div>
  )
}
