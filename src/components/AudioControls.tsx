import { useState, useEffect } from 'react';
import type { AudioSourceMetadata } from '../types/audio.d';

interface AudioControlsProps {
  onStartCapture: (sourceId: string, includeMic: boolean) => void;
  onStopCapture: () => void;
  isCapturing: boolean;
  error: Error | null;
}

function AudioControls({ onStartCapture, onStopCapture, isCapturing, error }: AudioControlsProps) {
  const [sources, setSources] = useState<AudioSourceMetadata[]>([]);
  const [selectedSource, setSelectedSource] = useState<string>('');
  const [includeMic, setIncludeMic] = useState(true);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    loadSources();
  }, []);

  const loadSources = async () => {
    setIsLoading(true);
    try {
      const audioSources = await window.electronAPI.getAudioSources();
      setSources(audioSources);
      if (audioSources.length > 0 && !selectedSource) {
        setSelectedSource(audioSources[0].id);
      }
    } catch (err) {
      console.error('Failed to load audio sources:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleStartStop = () => {
    if (isCapturing) {
      onStopCapture();
    } else if (selectedSource) {
      onStartCapture(selectedSource, includeMic);
    }
  };

  return (
    <div className="audio-controls">
      <div className="audio-controls-row">
        <div className="source-selector">
          <label htmlFor="audio-source">Audio Source</label>
          <select
            id="audio-source"
            value={selectedSource}
            onChange={(e) => setSelectedSource(e.target.value)}
            disabled={isCapturing || isLoading}
            className="audio-source-dropdown"
          >
            {sources.length === 0 && (
              <option value="">No sources available</option>
            )}
            {sources.map(source => (
              <option key={source.id} value={source.id}>
                {source.name}
              </option>
            ))}
          </select>
          <button
            onClick={loadSources}
            disabled={isCapturing}
            className="refresh-btn"
            title="Refresh sources"
          >
            ↻
          </button>
        </div>

        <div className="mic-toggle">
          <label className="toggle-label">
            <input
              type="checkbox"
              checked={includeMic}
              onChange={(e) => setIncludeMic(e.target.checked)}
              disabled={isCapturing}
            />
            <span className="mic-icon">🎤</span>
            <span>Mic</span>
          </label>
        </div>
      </div>

      <button
        onClick={handleStartStop}
        disabled={!selectedSource && !isCapturing}
        className={`capture-btn ${isCapturing ? 'capturing' : ''}`}
      >
        {isCapturing ? (
          <>
            <span className="recording-dot"></span>
            Stop Listening
          </>
        ) : (
          'Activate Uplink'
        )}
      </button>

      {error && (
        <div className="audio-error">
          {error.message || 'Audio capture failed'}
        </div>
      )}
    </div>
  );
}

export default AudioControls;
