interface StatusIndicatorProps {
  isActive: boolean
}

function StatusIndicator({ isActive }: StatusIndicatorProps) {
  return (
    <div className={`status-indicator ${isActive ? 'pulse-active' : ''}`}>
      <div className="indicator-dot"></div>
    </div>
  )
}

export default StatusIndicator
