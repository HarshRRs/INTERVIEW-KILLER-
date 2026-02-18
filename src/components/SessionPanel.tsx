import { useState } from 'react';
import '../styles/session.css';
import { AnalyticsReport } from './AnalyticsReport';
import type { AIAnswer } from '../types/ai.d';
import type { SpeechMetrics } from '../types/electron.d';

interface SessionPanelProps {
  isActive: boolean;
  formattedDuration: string;
  onStartSession: () => void;
  onEndSession: () => Promise<{ hasData: boolean }>;
  onSaveSession: (name?: string) => Promise<boolean>;
  onDiscardSession: () => void;
  answerHistory?: AIAnswer[];
  coachingMetrics?: SpeechMetrics | null;
  transcriptBuffer?: { text: string; timestamp: number; speaker: 'system' | 'user' }[];
}

export function SessionPanel({
  isActive,
  formattedDuration,
  onStartSession,
  onEndSession,
  onSaveSession,
  onDiscardSession,
  answerHistory = [],
  coachingMetrics = null,
  transcriptBuffer = []
}: SessionPanelProps) {
  const [showSaveDialog, setShowSaveDialog] = useState(false);
  const [showAnalytics, setShowAnalytics] = useState(false);
  const [sessionName, setSessionName] = useState('');

  const handleEndClick = async () => {
    const result = await onEndSession();
    if (result.hasData) {
      setShowSaveDialog(true);
    } else {
      onDiscardSession();
    }
  };

  const handleSave = async () => {
    const success = await onSaveSession(sessionName || undefined);
    if (success) {
      setShowSaveDialog(false);
      setSessionName('');
      // Show analytics after save
      setShowAnalytics(true);
    }
  };

  const handleDiscard = () => {
    onDiscardSession();
    setShowSaveDialog(false);
    setSessionName('');
    // Show analytics even if discarded
    setShowAnalytics(true);
  };

  if (showAnalytics) {
    return (
      <AnalyticsReport
        isOpen={showAnalytics}
        onClose={() => setShowAnalytics(false)}
        sessionDuration={formattedDuration}
        answerHistory={answerHistory}
        coachingMetrics={coachingMetrics}
        transcriptBuffer={transcriptBuffer}
      />
    );
  }

  if (showSaveDialog) {
    return (
      <div className="session-panel save-dialog">
        <div className="save-dialog-header">Save Session?</div>
        <input
          type="text"
          className="session-name-input"
          placeholder="Session name (optional)"
          value={sessionName}
          onChange={(e) => setSessionName(e.target.value)}
          autoFocus
        />
        <div className="save-dialog-actions">
          <button className="session-btn save" onClick={handleSave}>
            Save
          </button>
          <button className="session-btn discard" onClick={handleDiscard}>
            Discard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="session-panel">
      {isActive ? (
        <>
          <div className="session-recording">
            <span className="rec-indicator"></span>
            <span className="rec-label">REC</span>
            <span className="session-timer">{formattedDuration}</span>
          </div>
          <button className="session-btn stop" onClick={handleEndClick}>
            Stop
          </button>
        </>
      ) : (
        <button className="session-btn start" onClick={onStartSession}>
          Initalize Session
        </button>
      )}
    </div>
  );
}
