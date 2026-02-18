/**
 * CoachingPanel Component
 * Real-time speech coaching feedback and metrics display
 */

import type { CoachingFeedback, SpeechMetrics } from '../types/electron.d'
import '../styles/coaching.css'

interface CoachingPanelProps {
  isActive: boolean
  metrics: SpeechMetrics
  currentFeedback: CoachingFeedback | null
  onStart: () => void
  onStop: () => Promise<SpeechMetrics | undefined>
  onDismissFeedback: () => void
  getConfidenceLabel: (score: number) => string
  getPaceLabel: (status: SpeechMetrics['paceStatus']) => string
}

export function CoachingPanel({
  isActive,
  metrics,
  currentFeedback,
  onStart,
  onStop,
  onDismissFeedback,
  getConfidenceLabel,
  getPaceLabel
}: CoachingPanelProps) {
  
  const handleToggle = async () => {
    if (isActive) {
      await onStop()
    } else {
      onStart()
    }
  }

  const getConfidenceColor = (score: number): string => {
    if (score >= 80) return 'var(--accent-green)'
    if (score >= 60) return '#ffcc00'
    if (score >= 40) return '#ff9900'
    return '#ff4444'
  }

  const getPaceColor = (status: SpeechMetrics['paceStatus']): string => {
    switch (status) {
      case 'optimal': return 'var(--accent-green)'
      case 'slow':
      case 'fast': return '#ffcc00'
      case 'too_slow':
      case 'too_fast': return '#ff4444'
      default: return 'var(--text-muted)'
    }
  }

  return (
    <div className="coaching-panel">
      {/* Feedback Toast */}
      {currentFeedback && (
        <div 
          className={`coaching-feedback coaching-feedback--${currentFeedback.severity}`}
          onClick={onDismissFeedback}
        >
          <div className="feedback-icon">
            {currentFeedback.type === 'encouragement' ? '✓' : 
             currentFeedback.severity === 'alert' ? '!' : '•'}
          </div>
          <div className="feedback-content">
            <div className="feedback-message">{currentFeedback.message}</div>
            {currentFeedback.detail && (
              <div className="feedback-detail">{currentFeedback.detail}</div>
            )}
          </div>
        </div>
      )}

      {/* Coaching Controls */}
      <div className="coaching-header">
        <span className="coaching-title">
          {isActive && <span className="coaching-dot" />}
          Live Coach
        </span>
        <button 
          className={`coaching-toggle ${isActive ? 'coaching-toggle--active' : ''}`}
          onClick={handleToggle}
        >
          {isActive ? 'Stop' : 'Start'}
        </button>
      </div>

      {/* Live Metrics */}
      {isActive && (
        <div className="coaching-metrics">
          {/* WPM Gauge */}
          <div className="metric-item">
            <div className="metric-label">Pace</div>
            <div 
              className="metric-value"
              style={{ color: getPaceColor(metrics.paceStatus) }}
            >
              {metrics.wordsPerMinute} <span className="metric-unit">WPM</span>
            </div>
            <div 
              className="metric-status"
              style={{ color: getPaceColor(metrics.paceStatus) }}
            >
              {getPaceLabel(metrics.paceStatus)}
            </div>
          </div>

          {/* Confidence Score */}
          <div className="metric-item">
            <div className="metric-label">Confidence</div>
            <div className="confidence-bar">
              <div 
                className="confidence-fill"
                style={{ 
                  width: `${metrics.confidenceScore}%`,
                  backgroundColor: getConfidenceColor(metrics.confidenceScore)
                }}
              />
            </div>
            <div 
              className="metric-status"
              style={{ color: getConfidenceColor(metrics.confidenceScore) }}
            >
              {getConfidenceLabel(metrics.confidenceScore)}
            </div>
          </div>

          {/* Filler Counter */}
          <div className="metric-item metric-item--small">
            <div className="metric-label">Fillers</div>
            <div className={`metric-value ${metrics.fillerRate > 3 ? 'metric-value--warning' : ''}`}>
              {metrics.totalFillers}
            </div>
            {metrics.recentFillers.length > 0 && (
              <div className="filler-list">
                {metrics.recentFillers.slice(0, 3).join(', ')}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Inactive State */}
      {!isActive && (
        <div className="coaching-inactive">
          <div className="coaching-hint">
            Get real-time feedback on pace, fillers, and confidence
          </div>
        </div>
      )}
    </div>
  )
}
