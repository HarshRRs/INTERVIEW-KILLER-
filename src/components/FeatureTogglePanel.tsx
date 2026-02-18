/**
 * FeatureTogglePanel Component
 * Premium feature controls
 */

import { useState } from 'react'
import '../styles/features.css'

interface FeatureTogglePanelProps {
  onClose: () => void
}

interface Feature {
  id: string
  name: string
  description: string
  icon: string
  enabled: boolean
  premium: boolean
}

const FEATURES: Feature[] = [
  {
    id: 'interview-mode',
    name: 'Interview Mode',
    description: 'Minimal UI that auto-appears under camera',
    icon: '🎥',
    enabled: true,
    premium: false
  },
  {
    id: 'ai-answers',
    name: 'AI Answers',
    description: 'Real-time intelligent responses',
    icon: '🤖',
    enabled: true,
    premium: false
  },
  {
    id: 'live-coaching',
    name: 'Live Coaching',
    description: 'Pace, filler word, and silence detection',
    icon: '🎤',
    enabled: false,
    premium: true
  },
  {
    id: 'company-research',
    name: 'Company Research',
    description: 'Automatic company analysis and tips',
    icon: '🔍',
    enabled: false,
    premium: true
  },
  {
    id: 'analytics',
    name: 'Performance Analytics',
    description: 'Post-interview performance breakdown',
    icon: '📊',
    enabled: false,
    premium: true
  },
  {
    id: 'ocr',
    name: 'Screen Capture OCR',
    description: 'Extract text from screen regions',
    icon: '📋',
    enabled: false,
    premium: true
  },
  {
    id: 'sessions',
    name: 'Interview Sessions',
    description: 'Record and replay interviews',
    icon: '💾',
    enabled: false,
    premium: true
  },
  {
    id: 'stealth',
    name: 'Stealth Mode',
    description: 'Hide from task manager and screenshots',
    icon: '👻',
    enabled: false,
    premium: true
  }
]

export function FeatureTogglePanel({ onClose }: FeatureTogglePanelProps) {
  const [features, setFeatures] = useState<Feature[]>(FEATURES)
  const [activeTab, setActiveTab] = useState<'all' | 'free' | 'premium'>('all')

  const toggleFeature = (id: string) => {
    setFeatures(prev => prev.map(f => 
      f.id === id ? { ...f, enabled: !f.enabled } : f
    ))
  }

  const filteredFeatures = features.filter(f => {
    if (activeTab === 'free') return !f.premium
    if (activeTab === 'premium') return f.premium
    return true
  })

  const premiumCount = features.filter(f => f.premium && f.enabled).length
  const freeCount = features.filter(f => !f.premium && f.enabled).length

  return (
    <div className="features-overlay">
      <div className="features-modal glass-panel">
        <div className="features-header">
          <h2>Features Control</h2>
          <button className="close-btn" onClick={onClose}>×</button>
        </div>

        <div className="features-stats">
          <div className="stat-card">
            <span className="stat-value">{freeCount}</span>
            <span className="stat-label">Free Active</span>
          </div>
          <div className="stat-card premium">
            <span className="stat-value">{premiumCount}</span>
            <span className="stat-label">Premium Active</span>
          </div>
        </div>

        <div className="features-tabs">
          <button 
            className={`tab-btn ${activeTab === 'all' ? 'active' : ''}`}
            onClick={() => setActiveTab('all')}
          >
            All Features
          </button>
          <button 
            className={`tab-btn ${activeTab === 'free' ? 'active' : ''}`}
            onClick={() => setActiveTab('free')}
          >
            Free
          </button>
          <button 
            className={`tab-btn ${activeTab === 'premium' ? 'active' : ''}`}
            onClick={() => setActiveTab('premium')}
          >
            Premium
          </button>
        </div>

        <div className="features-grid">
          {filteredFeatures.map(feature => (
            <div 
              key={feature.id} 
              className={`feature-card ${feature.enabled ? 'enabled' : 'disabled'} ${feature.premium ? 'premium-feature' : ''}`}
            >
              <div className="feature-header">
                <span className="feature-icon">{feature.icon}</span>
                <div className="feature-info">
                  <h3>{feature.name}</h3>
                  <p>{feature.description}</p>
                </div>
                {feature.premium && (
                  <span className="premium-badge">PREMIUM</span>
                )}
              </div>
              
              <div className="feature-toggle">
                <label className="toggle-switch">
                  <input
                    type="checkbox"
                    checked={feature.enabled}
                    onChange={() => toggleFeature(feature.id)}
                    disabled={feature.premium && premiumCount >= 3 && !feature.enabled}
                  />
                  <span className="slider"></span>
                </label>
              </div>
            </div>
          ))}
        </div>

        {premiumCount >= 3 && (
          <div className="upgrade-banner">
            <span className="banner-icon">🚀</span>
            <div>
              <strong>Maximum Premium Features Reached</strong>
              <p>Upgrade to unlock all premium features</p>
            </div>
            <button className="upgrade-btn">Upgrade Now</button>
          </div>
        )}

        <div className="features-footer">
          <button className="btn-secondary" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  )
}
