import { useState, useEffect, useCallback, useMemo } from 'react'
import type { SupportedLanguage, LanguageConfig, StealthSettings } from '../types/electron.d'
import '../styles/stealth.css'

interface SettingsPanelProps {
  isConfigured: boolean
  isValid: boolean
  isLoading: boolean
  error: string | null
  onSetApiKey: (key: string) => Promise<boolean>
  onClearApiKey: () => void
  language: SupportedLanguage
  onSetLanguage: (lang: SupportedLanguage) => void
  supportedLanguages: LanguageConfig[]
}

// Group languages by region for better UX
function groupLanguagesByRegion(languages: LanguageConfig[]): Record<string, LanguageConfig[]> {
  const groups: Record<string, LanguageConfig[]> = {}
  
  for (const lang of languages) {
    const region = lang.region || 'Other'
    if (!groups[region]) {
      groups[region] = []
    }
    groups[region].push(lang)
  }
  
  return groups
}

function SettingsPanel({
  isConfigured,
  isValid,
  isLoading,
  error,
  onSetApiKey,
  onClearApiKey,
  language,
  onSetLanguage,
  supportedLanguages
}: SettingsPanelProps) {
  const [apiKey, setApiKey] = useState('')
  const [showKey, setShowKey] = useState(false)
  const [isExpanded, setIsExpanded] = useState(!isConfigured)
  
  // Stealth mode state
  const [stealthSettings, setStealthSettings] = useState<StealthSettings>({
    enabled: false,
    opacity: 0.95,
    clickThrough: false,
    hideFromTaskbar: true,
    contentProtection: true
  })
  const [stealthLoading, setStealthLoading] = useState(true)
  const [languageSearch, setLanguageSearch] = useState('')

  // Group languages by region
  const groupedLanguages = useMemo(() => 
    groupLanguagesByRegion(supportedLanguages), 
    [supportedLanguages]
  )

  // Filter languages by search
  const filteredLanguages = useMemo(() => {
    if (!languageSearch.trim()) return groupedLanguages
    
    const search = languageSearch.toLowerCase()
    const filtered: Record<string, LanguageConfig[]> = {}
    
    for (const [region, langs] of Object.entries(groupedLanguages)) {
      const matches = langs.filter(l => 
        l.name.toLowerCase().includes(search) || 
        l.nativeName.toLowerCase().includes(search) ||
        l.code.toLowerCase().includes(search)
      )
      if (matches.length > 0) {
        filtered[region] = matches
      }
    }
    
    return filtered
  }, [groupedLanguages, languageSearch])

  // Get current language display name
  const currentLanguage = useMemo(() => 
    supportedLanguages.find(l => l.code === language),
    [supportedLanguages, language]
  )

  // Load stealth settings on mount
  useEffect(() => {
    loadStealthSettings()
  }, [])

  const loadStealthSettings = async () => {
    try {
      const settings = await window.electronAPI.getStealthSettings()
      setStealthSettings(settings)
    } catch (err) {
      console.error('Failed to load stealth settings:', err)
    } finally {
      setStealthLoading(false)
    }
  }

  const handleStealthToggle = useCallback(async () => {
    try {
      const result = await window.electronAPI.toggleStealthMode()
      if (result.success) {
        // Reload full settings
        await loadStealthSettings()
      }
    } catch (err) {
      console.error('Failed to toggle stealth mode:', err)
    }
  }, [])

  const handleOpacityChange = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const opacity = parseFloat(e.target.value)
    try {
      const result = await window.electronAPI.setStealthOpacity(opacity)
      if (result.success) {
        setStealthSettings(prev => ({ ...prev, opacity }))
      }
    } catch (err) {
      console.error('Failed to set opacity:', err)
    }
  }, [])

  const handleClickThroughToggle = useCallback(async () => {
    try {
      const newValue = !stealthSettings.clickThrough
      const result = await window.electronAPI.setClickThrough(newValue)
      if (result.success) {
        setStealthSettings(prev => ({ ...prev, clickThrough: newValue }))
      }
    } catch (err) {
      console.error('Failed to toggle click-through:', err)
    }
  }, [stealthSettings.clickThrough])

  const handleContentProtectionToggle = useCallback(async () => {
    try {
      const newValue = !stealthSettings.contentProtection
      const result = await window.electronAPI.setStealthSettings({ contentProtection: newValue })
      if (result.success && result.settings) {
        setStealthSettings(result.settings)
      }
    } catch (err) {
      console.error('Failed to toggle content protection:', err)
    }
  }, [stealthSettings.contentProtection])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (apiKey.trim()) {
      const success = await onSetApiKey(apiKey.trim())
      if (success) {
        setApiKey('')
        setIsExpanded(false)
      }
    }
  }

  return (
    <div className="settings-panel">
      <button 
        className="settings-toggle"
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <span className="settings-icon">⚙️</span>
        <span>Settings</span>
        <span className={`expand-icon ${isExpanded ? 'expanded' : ''}`}>▼</span>
      </button>

      {isExpanded && (
        <div className="settings-content">
          <div className="api-key-section">
            <div className="api-key-header">
              <span className="api-key-label">Gemini API Key</span>
              {isConfigured && (
                <span className={`api-status ${isValid ? 'valid' : 'invalid'}`}>
                  {isValid ? '✓ Connected' : '✗ Invalid'}
                </span>
              )}
            </div>

            {isConfigured ? (
              <div className="api-key-configured">
                <span className="key-mask">••••••••••••••••</span>
                <button onClick={onClearApiKey} className="clear-key-btn">
                  Remove
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="api-key-form">
                <div className="input-wrapper">
                  <input
                    type={showKey ? 'text' : 'password'}
                    value={apiKey}
                    onChange={(e) => setApiKey(e.target.value)}
                    placeholder="Enter your Gemini API key"
                    className="api-key-input"
                    disabled={isLoading}
                  />
                  <button
                    type="button"
                    onClick={() => setShowKey(!showKey)}
                    className="show-key-btn"
                  >
                    {showKey ? '🙈' : '👁️'}
                  </button>
                </div>
                <button 
                  type="submit" 
                  disabled={!apiKey.trim() || isLoading}
                  className="save-key-btn"
                >
                  {isLoading ? 'Testing...' : 'Save & Test'}
                </button>
              </form>
            )}

            {error && (
              <div className="settings-error">{error}</div>
            )}

            <div className="api-key-help">
              <a 
                href="#" 
                onClick={(e) => {
                  e.preventDefault()
                  // Open in default browser would need shell.openExternal
                }}
              >
                Get API key from Google AI Studio
              </a>
            </div>
          </div>

          <div className="language-section">
            <div className="language-header">
              <span className="language-label">Response Language</span>
              <span className="language-count">{supportedLanguages.length} languages</span>
            </div>
            <div className="language-search-wrapper">
              <input
                type="text"
                className="language-search"
                placeholder="Search languages..."
                value={languageSearch}
                onChange={(e) => setLanguageSearch(e.target.value)}
              />
              {languageSearch && (
                <button 
                  className="clear-search-btn"
                  onClick={() => setLanguageSearch('')}
                >
                  x
                </button>
              )}
            </div>
            <select
              className="language-select"
              value={language}
              onChange={(e) => onSetLanguage(e.target.value as SupportedLanguage)}
            >
              {Object.entries(filteredLanguages).map(([region, langs]) => (
                <optgroup key={region} label={region}>
                  {langs.map((lang) => (
                    <option key={lang.code} value={lang.code}>
                      {lang.nativeName} ({lang.name})
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
            <div className="language-help">
              {currentLanguage ? (
                <>AI will respond in <strong>{currentLanguage.nativeName}</strong></>
              ) : (
                'Select your preferred language'
              )}
            </div>
          </div>

          <div className="stealth-section">
            <div className="stealth-header">
              <span className="stealth-label">Stealth Mode</span>
              {!stealthLoading && (
                <span className={`stealth-status ${stealthSettings.enabled ? 'active' : 'inactive'}`}>
                  {stealthSettings.enabled ? 'Active' : 'Off'}
                </span>
              )}
            </div>
            
            <div className="stealth-controls">
              <div className="stealth-toggle-row">
                <span className="stealth-control-label">Enable Stealth</span>
                <button 
                  className={`stealth-toggle-btn ${stealthSettings.enabled ? 'on' : 'off'}`}
                  onClick={handleStealthToggle}
                  disabled={stealthLoading}
                >
                  <span className="toggle-track">
                    <span className="toggle-thumb"></span>
                  </span>
                </button>
              </div>

              <div className="stealth-option">
                <label className="stealth-control-label">Opacity</label>
                <div className="opacity-slider-wrapper">
                  <input
                    type="range"
                    min="0.3"
                    max="1.0"
                    step="0.05"
                    value={stealthSettings.opacity}
                    onChange={handleOpacityChange}
                    className="opacity-slider"
                  />
                  <span className="opacity-value">{Math.round(stealthSettings.opacity * 100)}%</span>
                </div>
              </div>

              <div className="stealth-toggle-row">
                <span className="stealth-control-label">Click-Through</span>
                <button 
                  className={`stealth-toggle-btn ${stealthSettings.clickThrough ? 'on' : 'off'}`}
                  onClick={handleClickThroughToggle}
                  disabled={stealthLoading}
                  title="Allow clicks to pass through the window"
                >
                  <span className="toggle-track">
                    <span className="toggle-thumb"></span>
                  </span>
                </button>
              </div>

              <div className="stealth-toggle-row">
                <span className="stealth-control-label">Screen Capture Protection</span>
                <button 
                  className={`stealth-toggle-btn ${stealthSettings.contentProtection ? 'on' : 'off'}`}
                  onClick={handleContentProtectionToggle}
                  disabled={stealthLoading}
                  title="Hide window from screen recordings and screenshots"
                >
                  <span className="toggle-track">
                    <span className="toggle-thumb"></span>
                  </span>
                </button>
              </div>
            </div>

            <div className="stealth-help">
              Stealth mode helps keep the app discrete during interviews
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default SettingsPanel
