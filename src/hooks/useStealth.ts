import { useState, useEffect, useCallback } from 'react'
import type { StealthSettings } from '../types/electron.d'

const DEFAULT_SETTINGS: StealthSettings = {
  enabled: false,
  opacity: 0.95,
  clickThrough: false,
  hideFromTaskbar: true,
  contentProtection: true
}

export function useStealth() {
  const [settings, setSettingsState] = useState<StealthSettings>(DEFAULT_SETTINGS)
  const [isLoading, setIsLoading] = useState(true)

  // Load initial settings
  useEffect(() => {
    loadSettings()
  }, [])

  const loadSettings = async () => {
    try {
      const currentSettings = await window.electronAPI.getStealthSettings()
      setSettingsState(currentSettings)
    } catch (error) {
      console.error('Failed to load stealth settings:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const updateSettings = useCallback(async (newSettings: Partial<StealthSettings>) => {
    try {
      const result = await window.electronAPI.setStealthSettings(newSettings)
      if (result.success && result.settings) {
        setSettingsState(result.settings)
        return true
      }
      return false
    } catch (error) {
      console.error('Failed to update stealth settings:', error)
      return false
    }
  }, [])

  const toggleStealth = useCallback(async () => {
    try {
      const result = await window.electronAPI.toggleStealthMode()
      if (result.success) {
        setSettingsState(prev => ({ ...prev, enabled: result.enabled }))
        return result.enabled
      }
      return settings.enabled
    } catch (error) {
      console.error('Failed to toggle stealth mode:', error)
      return settings.enabled
    }
  }, [settings.enabled])

  const enableStealth = useCallback(async () => {
    try {
      const result = await window.electronAPI.enableStealthMode()
      if (result.success) {
        // Reload full settings as enable changes multiple properties
        await loadSettings()
        return true
      }
      return false
    } catch (error) {
      console.error('Failed to enable stealth mode:', error)
      return false
    }
  }, [])

  const disableStealth = useCallback(async () => {
    try {
      const result = await window.electronAPI.disableStealthMode()
      if (result.success) {
        // Reload full settings as disable changes multiple properties
        await loadSettings()
        return true
      }
      return false
    } catch (error) {
      console.error('Failed to disable stealth mode:', error)
      return false
    }
  }, [])

  const setOpacity = useCallback(async (opacity: number) => {
    try {
      const result = await window.electronAPI.setStealthOpacity(opacity)
      if (result.success) {
        setSettingsState(prev => ({ ...prev, opacity: result.opacity || opacity }))
        return true
      }
      return false
    } catch (error) {
      console.error('Failed to set opacity:', error)
      return false
    }
  }, [])

  const setClickThrough = useCallback(async (enabled: boolean) => {
    try {
      const result = await window.electronAPI.setClickThrough(enabled)
      if (result.success) {
        setSettingsState(prev => ({ ...prev, clickThrough: enabled }))
        return true
      }
      return false
    } catch (error) {
      console.error('Failed to set click-through:', error)
      return false
    }
  }, [])

  const setContentProtection = useCallback(async (enabled: boolean) => {
    return updateSettings({ contentProtection: enabled })
  }, [updateSettings])

  const setHideFromTaskbar = useCallback(async (enabled: boolean) => {
    return updateSettings({ hideFromTaskbar: enabled })
  }, [updateSettings])

  return {
    settings,
    isLoading,
    updateSettings,
    toggleStealth,
    enableStealth,
    disableStealth,
    setOpacity,
    setClickThrough,
    setContentProtection,
    setHideFromTaskbar
  }
}
