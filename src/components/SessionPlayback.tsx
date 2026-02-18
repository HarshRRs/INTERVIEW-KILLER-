import { useRef } from 'react';
import type { InterviewSession } from '../types/session.d';
import '../styles/session.css';

interface SessionPlaybackProps {
  session: InterviewSession;
  onClose: () => void;
  onExport: () => Promise<string | null>;
}

function formatTime(timestamp: number, sessionStart: number): string {
  const elapsed = timestamp - sessionStart;
  const totalSeconds = Math.floor(elapsed / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  if (hours > 0) {
    return `${hours}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  }
  return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
}

function formatDuration(ms: number): string {
  const minutes = Math.round(ms / 60000);
  if (minutes < 60) return `${minutes} minutes`;
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return `${hours}h ${mins}m`;
}

export function SessionPlayback({ session, onClose, onExport }: SessionPlaybackProps) {
  const transcriptRef = useRef<HTMLDivElement>(null);

  const handleExport = async () => {
    const content = await onExport();
    if (content) {
      // Copy to clipboard
      navigator.clipboard.writeText(content);
      alert('Session exported to clipboard!');
    }
  };

  return (
    <div className="session-playback">
      <div className="playback-header">
        <div className="playback-title">
          <span className="playback-icon">📋</span>
          <span>{session.name}</span>
        </div>
        <button className="playback-close" onClick={onClose}>×</button>
      </div>

      <div className="playback-meta">
        <div className="playback-meta-row">
          <span className="meta-label">Date:</span>
          <span>{new Date(session.createdAt).toLocaleString()}</span>
        </div>
        <div className="playback-meta-row">
          <span className="meta-label">Duration:</span>
          <span>{formatDuration(session.duration)}</span>
        </div>
        <div className="playback-meta-row">
          <span className="meta-label">Questions:</span>
          <span>{session.questionCount}</span>
        </div>
        {session.contextSnapshot.resumeName && (
          <div className="playback-meta-row">
            <span className="meta-label">Resume:</span>
            <span>{session.contextSnapshot.resumeName}</span>
          </div>
        )}
        {session.contextSnapshot.jobTitle && (
          <div className="playback-meta-row">
            <span className="meta-label">Position:</span>
            <span>{session.contextSnapshot.jobTitle}</span>
          </div>
        )}
      </div>

      <div className="playback-section">
        <div className="playback-section-header">
          <span>Transcript</span>
          <span className="section-count">{session.transcript.length} entries</span>
        </div>
        <div className="playback-transcript" ref={transcriptRef}>
          {session.transcript.length === 0 ? (
            <div className="playback-empty">No transcript entries</div>
          ) : (
            session.transcript.filter(e => e.isFinal).map((entry, index) => (
              <div 
                key={index} 
                className={`transcript-entry ${entry.isQuestion ? 'question' : ''}`}
              >
                <span className="transcript-time">
                  [{formatTime(entry.timestamp, session.createdAt)}]
                </span>
                {entry.isQuestion && <span className="question-badge">Q</span>}
                <span className="transcript-text">{entry.text}</span>
              </div>
            ))
          )}
        </div>
      </div>

      <div className="playback-section">
        <div className="playback-section-header">
          <span>Q&A</span>
          <span className="section-count">{session.answers.length} answers</span>
        </div>
        <div className="playback-answers">
          {session.answers.length === 0 ? (
            <div className="playback-empty">No Q&A recorded</div>
          ) : (
            session.answers.map((answer, index) => (
              <div key={answer.id} className="qa-entry">
                <div className="qa-question">
                  <span className="qa-number">Q{index + 1}:</span>
                  <span>{answer.questionText}</span>
                </div>
                <div className="qa-answer">
                  <span className="qa-label">A:</span>
                  <span>{answer.answerText}</span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      <div className="playback-actions">
        <button className="session-btn export" onClick={handleExport}>
          Export to Clipboard
        </button>
      </div>
    </div>
  );
}
