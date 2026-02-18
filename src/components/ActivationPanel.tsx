/**
 * ActivationPanel Component
 * Premium license activation system
 */

import { useState, useEffect } from 'react'
import '../styles/activation.css'

interface ActivationPanelProps {
  onActivated: (apiKey: string) => void
  onSkip: () => void
}

export function ActivationPanel({ onActivated, onSkip }: ActivationPanelProps) {
  const [apiKey, setApiKey] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [step, setStep] = useState<'intro' | 'activate' | 'success'>('intro')

  const handleActivate = async () => {
    if (!apiKey.trim()) {
      setError('Please enter your API key')
      return
    }

    setIsLoading(true)
    setError('')

    try {
      // Validate API key with backend
      const response = await fetch('https://your-backend.com/api/validate-key', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ apiKey: apiKey.trim() })
      })

      if (response.ok) {
        const data = await response.json()
        if (data.valid) {
          // Save to electron store
          await window.electronAPI?.setBackendConfig('https://your-backend.com', apiKey.trim())
          setStep('success')
          setTimeout(() => onActivated(apiKey.trim()), 2000)
        } else {
          setError('Invalid or expired API key')
        }
      } else {
        setError('Could not verify API key. Please try again.')
      }
    } catch (err) {
      setError('Network error. Please check your connection.')
    } finally {
      setIsLoading(false)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && step === 'activate') {
      handleActivate()
    }
  }

  if (step === 'intro') {
    return (
      <div className="activation-overlay">
        <div className="activation-modal glass-panel">
          <div className="activation-header">
            <div className="logo-badge">
              <span className="logo-icon">🚀</span>
            </div>
            <h1 className="activation-title">Interview Copilot</h1>
            <p className="activation-subtitle">Professional Interview Assistant</p>
          </div>

          <div className="activation-content">
            <div className="feature-highlights">
              <div className="feature-item">
                <span className="feature-icon">🎤</span>
                <span>Real-time AI answers</span>
              </div>
              <div className="feature-item">
                <span className="feature-icon">🎯</span>
                <span>Live coaching feedback</span>
              </div>
              <div className="feature-item">
                <span className="feature-icon">🔍</span>
                <span>Company research</span>
              </div>
              <div className="feature-item">
                <span className="feature-icon">📊</span>
                <span>Performance analytics</span>
              </div>
            </div>

            <div className="activation-options">
              <button 
                className="btn-primary"
                onClick={() => setStep('activate')}
              >
                Activate License
              </button>
              
              <button 
                className="btn-secondary"
                onClick={onSkip}
              >
                Skip for now
              </button>
              
              <div className="trial-info">
                <span className="trial-badge">FREE TRIAL</span>
                <span>Limited features available</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (step === 'success') {
    return (
      <div className="activation-overlay">
        <div className="activation-modal glass-panel success">
          <div className="success-animation">
            <div className="checkmark">✓</div>
          </div>
          <h2 className="success-title">Activated!</h2>
          <p className="success-message">All premium features unlocked</p>
        </div>
      </div>
    )
  }

  return (
    <div className="activation-overlay">
      <div className="activation-modal glass-panel">
        <div className="activation-header">
          <button 
            className="back-btn"
            onClick={() => setStep('intro')}
          >
            ← Back
          </button>
          <h2>Enter License Key</h2>
          <p>Get your key from interviewcopilot.com</p>
        </div>

        <div className="activation-content">
          <div className="input-group">
            <label htmlFor="api-key">API Key</label>
            <input
              id="api-key"
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="ic_xxxxxxxxxxxxxxxxxxxxxxxx"
              className="api-key-input"
              disabled={isLoading}
              autoFocus
            />
          </div>

          {error && (
            <div className="error-message">
              <span className="error-icon">⚠️</span>
              {error}
            </div>
          )}

          <div className="activation-actions">
            <button
              className="btn-primary"
              onClick={handleActivate}
              disabled={isLoading || !apiKey.trim()}
            >
              {isLoading ? (
                <>
                  <span className="spinner" />
                  Activating...
                </>
              ) : (
                'Activate'
              )}
            </button>
          </div>

          <div className="help-links">
            <a href="#" onClick={(e) => { e.preventDefault(); alert('Visit interviewcopilot.com to purchase'); }}>
              Get API Key
            </a>
            <span>•</span>
            <a href="#" onClick={(e) => { e.preventDefault(); alert('Contact support@interviewcopilot.com'); }}>
              Need Help?
            </a>
          </div>
        </div>
      </div>
    </div>
  )
}
