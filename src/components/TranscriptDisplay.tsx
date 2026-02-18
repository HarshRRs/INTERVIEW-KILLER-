import { useRef, useEffect } from 'react';
import type { TranscriptEntry } from '../types/audio.d';

interface TranscriptDisplayProps {
  transcript: string;
  interimTranscript: string;
  transcriptBuffer: TranscriptEntry[];
  isListening: boolean;
}

function TranscriptDisplay({ 
  interimTranscript, 
  transcriptBuffer,
  isListening 
}: TranscriptDisplayProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom when new content arrives
  useEffect(() => {
    if (containerRef.current) {
      containerRef.current.scrollTop = containerRef.current.scrollHeight;
    }
  }, [transcriptBuffer, interimTranscript]);

  const formatTime = (timestamp: number): string => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString('en-US', { 
      hour12: false, 
      hour: '2-digit', 
      minute: '2-digit', 
      second: '2-digit' 
    });
  };

  return (
    <div className="transcript-display">
      <div className="transcript-header">
        <span>Transcript</span>
        {isListening && (
          <span className="listening-badge">
            <span className="listening-dot"></span>
            Listening
          </span>
        )}
      </div>
      
      <div className="transcript-content" ref={containerRef}>
        {transcriptBuffer.length === 0 && !interimTranscript && (
          <div className="transcript-empty">
            {isListening 
              ? 'Listening for speech...' 
              : 'Start listening to capture transcript'
            }
          </div>
        )}

        {transcriptBuffer.map((entry, index) => (
          <div 
            key={`${entry.timestamp}-${index}`}
            className={`transcript-line ${entry.isQuestion ? 'question' : ''}`}
          >
            <span className="transcript-time">[{formatTime(entry.timestamp)}]</span>
            {entry.isQuestion && <span className="question-icon">❓</span>}
            <span className="transcript-text">{entry.text}</span>
          </div>
        ))}

        {interimTranscript && (
          <div className="transcript-line interim">
            <span className="transcript-time">[--:--:--]</span>
            <span className="transcript-text">{interimTranscript}</span>
            <span className="typing-indicator">
              <span></span>
              <span></span>
              <span></span>
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

export default TranscriptDisplay;
