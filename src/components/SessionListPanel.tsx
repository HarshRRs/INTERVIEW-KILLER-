import { useState } from 'react';
import type { SessionMetadata } from '../types/session.d';
import '../styles/session.css';

interface SessionListPanelProps {
  sessions: SessionMetadata[];
  isLoading: boolean;
  onLoadSession: (id: string) => void;
  onDeleteSession: (id: string) => Promise<boolean>;
  onRenameSession: (id: string, newName: string) => Promise<boolean>;
  onRefresh: () => void;
}

function formatDate(timestamp: number): string {
  const date = new Date(timestamp);
  const now = new Date();
  const isToday = date.toDateString() === now.toDateString();
  
  if (isToday) {
    return `Today ${date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}`;
  }
  
  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  if (date.toDateString() === yesterday.toDateString()) {
    return `Yesterday ${date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}`;
  }
  
  return date.toLocaleDateString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
}

function formatDuration(ms: number): string {
  const minutes = Math.round(ms / 60000);
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return `${hours}h ${mins}m`;
}

export function SessionListPanel({
  sessions,
  isLoading,
  onLoadSession,
  onDeleteSession,
  onRenameSession,
  onRefresh
}: SessionListPanelProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const handleRename = async (id: string) => {
    if (editName.trim()) {
      await onRenameSession(id, editName.trim());
    }
    setEditingId(null);
    setEditName('');
  };

  const handleDelete = async (id: string) => {
    await onDeleteSession(id);
    setConfirmDeleteId(null);
  };

  return (
    <div className="session-list-panel">
      <div 
        className="session-list-header"
        onClick={() => {
          setIsExpanded(!isExpanded);
          if (!isExpanded) onRefresh();
        }}
      >
        <span className="session-list-icon">{isExpanded ? '▼' : '▶'}</span>
        <span className="session-list-title">Past Sessions</span>
        <span className="session-list-count">{sessions.length}</span>
      </div>

      {isExpanded && (
        <div className="session-list-content">
          {isLoading ? (
            <div className="session-list-loading">Loading...</div>
          ) : sessions.length === 0 ? (
            <div className="session-list-empty">No saved sessions</div>
          ) : (
            <div className="session-list">
              {sessions.map((session) => (
                <div key={session.id} className="session-list-item">
                  {confirmDeleteId === session.id ? (
                    <div className="session-confirm-delete">
                      <span>Delete this session?</span>
                      <button 
                        className="session-btn-small confirm"
                        onClick={() => handleDelete(session.id)}
                      >
                        Yes
                      </button>
                      <button 
                        className="session-btn-small cancel"
                        onClick={() => setConfirmDeleteId(null)}
                      >
                        No
                      </button>
                    </div>
                  ) : editingId === session.id ? (
                    <div className="session-edit-name">
                      <input
                        type="text"
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleRename(session.id);
                          if (e.key === 'Escape') setEditingId(null);
                        }}
                        autoFocus
                      />
                      <button 
                        className="session-btn-small"
                        onClick={() => handleRename(session.id)}
                      >
                        Save
                      </button>
                    </div>
                  ) : (
                    <>
                      <div 
                        className="session-item-main"
                        onClick={() => onLoadSession(session.id)}
                      >
                        <div className="session-item-name">{session.name}</div>
                        <div className="session-item-meta">
                          <span>{formatDate(session.createdAt)}</span>
                          <span className="session-meta-dot">·</span>
                          <span>{formatDuration(session.duration)}</span>
                          <span className="session-meta-dot">·</span>
                          <span>{session.questionCount} Q</span>
                        </div>
                      </div>
                      <div className="session-item-actions">
                        <button 
                          className="session-action-btn"
                          onClick={(e) => {
                            e.stopPropagation();
                            setEditingId(session.id);
                            setEditName(session.name);
                          }}
                          title="Rename"
                        >
                          ✎
                        </button>
                        <button 
                          className="session-action-btn delete"
                          onClick={(e) => {
                            e.stopPropagation();
                            setConfirmDeleteId(session.id);
                          }}
                          title="Delete"
                        >
                          ×
                        </button>
                      </div>
                    </>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
