import { useState, useEffect } from 'react'

export function useWindowState() {
  const [isVisible, setIsVisible] = useState(true)

  useEffect(() => {
    const handleShown = () => setIsVisible(true)
    const handleHidden = () => setIsVisible(false)

    window.electronAPI?.onWindowShown(handleShown)
    window.electronAPI?.onWindowHidden(handleHidden)

    return () => {
      window.electronAPI?.removeWindowShownListener?.()
      window.electronAPI?.removeWindowHiddenListener?.()
    }
  }, [])

  const toggleWindow = () => {
    window.electronAPI?.toggleWindow()
  }

  const showWindow = () => {
    window.electronAPI?.showWindow()
  }

  const hideWindow = () => {
    window.electronAPI?.hideWindow()
  }

  return {
    isVisible,
    toggleWindow,
    showWindow,
    hideWindow
  }
}
