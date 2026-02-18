import '../styles/ocr.css';

interface OCRStatusProps {
  isSelecting: boolean;
  isProcessing: boolean;
  error: string | null;
}

export function OCRStatus({ isSelecting, isProcessing, error }: OCRStatusProps) {
  if (!isSelecting && !isProcessing && !error) {
    return null;
  }

  return (
    <div className="ocr-status">
      {isSelecting && (
        <div className="ocr-status-item selecting">
          <span className="ocr-icon">📷</span>
          <span>Select region...</span>
        </div>
      )}
      {isProcessing && (
        <div className="ocr-status-item processing">
          <span className="ocr-spinner"></span>
          <span>Scanning text...</span>
        </div>
      )}
      {error && (
        <div className="ocr-status-item error">
          <span className="ocr-icon">⚠️</span>
          <span>{error}</span>
        </div>
      )}
    </div>
  );
}
