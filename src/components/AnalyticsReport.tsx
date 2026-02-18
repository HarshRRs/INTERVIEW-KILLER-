/**
 * AnalyticsReport Component
 * Post-interview performance analysis and insights
 */

import { useState } from 'react'
import type { AIAnswer } from '../types/ai.d'
import type { SpeechMetrics } from '../types/electron.d'
import '../styles/analytics.css'

interface AnalyticsReportProps {
  isOpen: boolean
  onClose: () => void
  sessionDuration: string
  answerHistory: AIAnswer[]
  coachingMetrics: SpeechMetrics | null
  transcriptBuffer: { text: string; timestamp: number; speaker: 'system' | 'user' }[]
}

export function AnalyticsReport({
  isOpen,
  onClose,
  sessionDuration,
  answerHistory,
  coachingMetrics,
  transcriptBuffer
}: AnalyticsReportProps) {
  const [activeTab, setActiveTab] = useState<'overview' | 'speech' | 'answers'>('overview')

  if (!isOpen) return null

  // Calculate metrics
  const totalQuestions = answerHistory.length
  const totalWords = transcriptBuffer.reduce((acc, t) => acc + t.text.split(' ').length, 0)
  const avgResponseTime = totalQuestions > 0 
    ? Math.round(answerHistory.reduce((acc, a) => acc + (a.responseTime || 0), 0) / totalQuestions / 1000)
    : 0

  // STAR method analysis
  const starAnalysis = answerHistory.map(answer => ({
    ...answer,
    hasSituation: /\b(situation|context|background|when|where)\b/i.test(answer.answerText),
    hasTask: /\b(task|goal|objective|responsibility|needed to|had to)\b/i.test(answer.answerText),
    hasAction: /\b(action|did|implemented|created|built|developed|led|managed)\b/i.test(answer.answerText),
    hasResult: /\b(result|outcome|achieved|improved|increased|decreased|success|delivered)\b/i.test(answer.answerText),
  }))

  const starScore = starAnalysis.length > 0
    ? Math.round(starAnalysis.reduce((acc, a) => {
        const score = (a.hasSituation ? 25 : 0) + (a.hasTask ? 25 : 0) + (a.hasAction ? 25 : 0) + (a.hasResult ? 25 : 0)
        return acc + score
      }, 0) / starAnalysis.length)
    : 0

  // Confidence trend
  const confidenceData = coachingMetrics ? [
    { label: 'Confidence', value: coachingMetrics.confidenceScore, color: coachingMetrics.confidenceScore >= 80 ? '#00ff41' : coachingMetrics.confidenceScore >= 60 ? '#ffcc00' : '#ff4444' },
    { label: 'Pace', value: coachingMetrics.paceStatus === 'optimal' ? 90 : 60, color: coachingMetrics.paceStatus === 'optimal' ? '#00ff41' : '#ffcc00' },
    { label: 'Clarity', value: 100 - (coachingMetrics.fillerRate * 10), color: coachingMetrics.fillerRate < 3 ? '#00ff41' : '#ff4444' },
  ] : []

  return (
    <div className="analytics-overlay">
      <div className="analytics-modal">
        {/* Header */}
        <div className="analytics-header">
          <div className="analytics-title">
            <span className="title-icon">📊</span>
            <h2>Interview Performance Report</h2>
          </div>
          <button className="close-btn" onClick={onClose}>×</button>
        </div>

        {/* Tabs */}
        <div className="analytics-tabs">
          <button 
            className={`tab ${activeTab === 'overview' ? 'active' : ''}`}
            onClick={() => setActiveTab('overview')}
          >
            Overview
          </button>
          <button 
            className={`tab ${activeTab === 'speech' ? 'active' : ''}`}
            onClick={() => setActiveTab('speech')}
          >
            Speech Analysis
          </button>
          <button 
            className={`tab ${activeTab === 'answers' ? 'active' : ''}`}
            onClick={() => setActiveTab('answers')}
          >
            Answers ({totalQuestions})
          </button>
        </div>

        {/* Content */}
        <div className="analytics-content">
          {activeTab === 'overview' && (
            <div className="overview-tab">
              {/* Key Stats */}
              <div className="stats-grid">
                <div className="stat-card">
                  <div className="stat-value">{sessionDuration}</div>
                  <div className="stat-label">Duration</div>
                </div>
                <div className="stat-card">
                  <div className="stat-value">{totalQuestions}</div>
                  <div className="stat-label">Questions</div>
                </div>
                <div className="stat-card">
                  <div className="stat-value">{totalWords}</div>
                  <div className="stat-label">Words Spoken</div>
                </div>
                <div className="stat-card">
                  <div className="stat-value">{avgResponseTime}s</div>
                  <div className="stat-label">Avg Response</div>
                </div>
              </div>

              {/* STAR Score */}
              <div className="star-score-section">
                <h3>STAR Method Score</h3>
                <div className="star-meter">
                  <div 
                    className="star-fill" 
                    style={{ width: `${starScore}%`, background: starScore >= 80 ? '#00ff41' : starScore >= 60 ? '#ffcc00' : '#ff4444' }}
                  />
                  <span className="star-value">{starScore}%</span>
                </div>
                <p className="star-hint">
                  {starScore >= 80 ? 'Excellent structure! Your answers follow STAR method well.' :
                   starScore >= 60 ? 'Good structure. Try to include more specific results.' :
                   'Work on structuring answers with Situation, Task, Action, Result.'}
                </p>
              </div>

              {/* Overall Rating */}
              <div className="overall-rating">
                <h3>Overall Performance</h3>
                <div className="rating-badge">
                  {starScore >= 80 && coachingMetrics?.confidenceScore && coachingMetrics.confidenceScore >= 80 ? '🏆 Excellent' :
                   starScore >= 60 ? '✅ Good' :
                   '⚠️ Needs Improvement'}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'speech' && coachingMetrics && (
            <div className="speech-tab">
              <div className="metrics-visual">
                {confidenceData.map((metric, i) => (
                  <div key={i} className="metric-bar">
                    <div className="metric-label">{metric.label}</div>
                    <div className="metric-track">
                      <div 
                        className="metric-fill" 
                        style={{ width: `${Math.min(metric.value, 100)}%`, background: metric.color }}
                      />
                    </div>
                    <div className="metric-score">{Math.round(metric.value)}%</div>
                  </div>
                ))}
              </div>

              <div className="speech-details">
                <div className="detail-item">
                  <span className="detail-label">Speaking Pace</span>
                  <span className={`detail-value ${coachingMetrics.paceStatus}`}>
                    {coachingMetrics.wordsPerMinute} WPM ({coachingMetrics.paceStatus.replace('_', ' ')})
                  </span>
                </div>
                <div className="detail-item">
                  <span className="detail-label">Filler Words</span>
                  <span className={`detail-value ${coachingMetrics.fillerRate > 3 ? 'warning' : ''}`}>
                    {coachingMetrics.totalFillers} ({coachingMetrics.fillerRate.toFixed(1)}%)
                  </span>
                </div>
                <div className="detail-item">
                  <span className="detail-label">Silence Time</span>
                  <span className="detail-value">
                    {Math.round(coachingMetrics.silenceDuration / 1000)}s
                  </span>
                </div>
              </div>

              {/* Improvement Tips */}
              <div className="improvement-tips">
                <h4>💡 Improvement Tips</h4>
                <ul>
                  {coachingMetrics.paceStatus !== 'optimal' && (
                    <li>Try to maintain 120-150 WPM for optimal clarity</li>
                  )}
                  {coachingMetrics.fillerRate > 3 && (
                    <li>Reduce filler words ("um", "uh", "like") - pause instead</li>
                  )}
                  {coachingMetrics.confidenceScore < 70 && (
                    <li>Speak louder and with more conviction</li>
                  )}
                  {starScore < 60 && (
                    <li>Use STAR method: Situation → Task → Action → Result</li>
                  )}
                </ul>
              </div>
            </div>
          )}

          {activeTab === 'answers' && (
            <div className="answers-tab">
              {starAnalysis.length === 0 ? (
                <div className="empty-answers">No answers recorded in this session</div>
              ) : (
                <div className="answers-list">
                  {starAnalysis.map((answer, i) => (
                    <div key={answer.id} className="answer-card">
                      <div className="answer-header">
                        <span className="answer-number">Q{i + 1}</span>
                        <div className="star-badges">
                          {answer.hasSituation && <span className="badge s">S</span>}
                          {answer.hasTask && <span className="badge t">T</span>}
                          {answer.hasAction && <span className="badge a">A</span>}
                          {answer.hasResult && <span className="badge r">R</span>}
                        </div>
                      </div>
                      <div className="answer-question">{answer.questionText}</div>
                      <div className="answer-preview">{answer.answerText.slice(0, 150)}...</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="analytics-footer">
          <button className="export-btn" onClick={() => alert('Export feature coming soon!')}>
            📥 Export Report
          </button>
        </div>
      </div>
    </div>
  )
}
