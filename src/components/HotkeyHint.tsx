import { useState, useEffect } from 'react'

interface HotkeyHintProps {
  isVisible: boolean
}

function HotkeyHint({ isVisible }: HotkeyHintProps) {
  const [opacity, setOpacity] = useState(1)

  useEffect(() => {
    if (isVisible) {
      setOpacity(1)
      const timer = setTimeout(() => {
        setOpacity(0.3)
      }, 3000)
      return () => clearTimeout(timer)
    }
  }, [isVisible])

  return (
    <div className="hotkey-hint" style={{ opacity }}>
      <span className="hotkey-key">Ctrl+Shift+I</span> toggle | <span className="hotkey-key">Ctrl+Shift+O</span> OCR
    </div>
  )
}

export default HotkeyHint
