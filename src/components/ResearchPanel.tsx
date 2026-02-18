/**
 * ResearchPanel Component
 * Company research display and manual lookup
 */

import { useState } from 'react'
import type { CompanyResearch } from '../types/electron.d'
import '../styles/research.css'

interface ResearchPanelProps {
  isResearching: boolean
  research: CompanyResearch | null
  error: string | null
  onResearch: (companyName: string) => Promise<CompanyResearch | null>
  onClear: () => void
}

export function ResearchPanel({
  isResearching,
  research,
  error,
  onResearch,
  onClear
}: ResearchPanelProps) {
  const [isExpanded, setIsExpanded] = useState(false)
  const [searchInput, setSearchInput] = useState('')

  const handleSearch = async () => {
    if (searchInput.trim()) {
      await onResearch(searchInput.trim())
      setSearchInput('')
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSearch()
    }
  }

  return (
    <div className="research-panel">
      <div 
        className="research-header"
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <span className="research-title">
          <span className="research-icon">🔍</span>
          Company Intel
          {research && <span className="research-badge">{research.name}</span>}
        </span>
        <span className={`expand-icon ${isExpanded ? 'expanded' : ''}`}>▼</span>
      </div>

      {isExpanded && (
        <div className="research-content">
          {/* Search Input */}
          <div className="research-search">
            <input
              type="text"
              placeholder="Search company..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={isResearching}
              className="research-input"
            />
            <button
              onClick={handleSearch}
              disabled={isResearching || !searchInput.trim()}
              className="research-btn"
            >
              {isResearching ? '...' : 'Go'}
            </button>
          </div>

          {/* Error Display */}
          {error && (
            <div className="research-error">{error}</div>
          )}

          {/* Loading State */}
          {isResearching && (
            <div className="research-loading">
              <span className="loading-dot">●</span>
              Researching...
            </div>
          )}

          {/* Research Results */}
          {research && !isResearching && (
            <div className="research-results">
              <div className="research-company-header">
                <h3 className="company-name">{research.name}</h3>
                <button className="clear-btn" onClick={onClear}>×</button>
              </div>

              {research.description && (
                <p className="company-description">
                  {research.description.slice(0, 200)}
                  {research.description.length > 200 && '...'}
                </p>
              )}

              <div className="research-grid">
                {research.industry && (
                  <div className="research-item">
                    <span className="item-label">Industry</span>
                    <span className="item-value">{research.industry}</span>
                  </div>
                )}
                {research.headquarters && (
                  <div className="research-item">
                    <span className="item-label">HQ</span>
                    <span className="item-value">{research.headquarters}</span>
                  </div>
                )}
                {research.ceo && (
                  <div className="research-item">
                    <span className="item-label">CEO</span>
                    <span className="item-value">{research.ceo}</span>
                  </div>
                )}
                {research.size && (
                  <div className="research-item">
                    <span className="item-label">Size</span>
                    <span className="item-value">{research.size}</span>
                  </div>
                )}
                {research.founded && (
                  <div className="research-item">
                    <span className="item-label">Founded</span>
                    <span className="item-value">{research.founded}</span>
                  </div>
                )}
              </div>

              {/* Interview Tips */}
              {research.interviewTips && research.interviewTips.length > 0 && (
                <div className="interview-tips">
                  <div className="tips-header">Interview Tips</div>
                  <ul className="tips-list">
                    {research.interviewTips.map((tip, i) => (
                      <li key={i} className="tip-item">{tip}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {/* Empty State */}
          {!research && !isResearching && !error && (
            <div className="research-empty">
              Search a company or upload JD to auto-research
            </div>
          )}
        </div>
      )}
    </div>
  )
}
