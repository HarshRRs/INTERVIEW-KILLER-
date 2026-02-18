import type { ContextSummary } from '../types/ai.d'

interface ContextPanelProps {
  contextSummary: ContextSummary
  isLoading: boolean
  onUploadResume: () => void
  onUploadJobDescription: () => void
  onClearContext: () => void
}

function ContextPanel({
  contextSummary,
  isLoading,
  onUploadResume,
  onUploadJobDescription,
  onClearContext
}: ContextPanelProps) {
  const { hasResume, hasJobDescription, resumeFileName, jdFileName, candidateName, jobTitle, keySkills } = contextSummary

  return (
    <div className="context-panel">
      <div className="context-header">
        <span className="context-title">Context</span>
        {(hasResume || hasJobDescription) && (
          <button onClick={onClearContext} className="clear-context-btn" disabled={isLoading}>
            Clear
          </button>
        )}
      </div>

      <div className="context-uploads">
        <div className={`upload-zone ${hasResume ? 'uploaded' : ''}`}>
          <button 
            onClick={onUploadResume} 
            disabled={isLoading}
            className="upload-btn"
          >
            {hasResume ? (
              <>
                <span className="check-icon">✓</span>
                <span className="file-name">{resumeFileName}</span>
              </>
            ) : (
              <>
                <span className="upload-icon">📄</span>
                <span>Upload Resume</span>
              </>
            )}
          </button>
        </div>

        <div className={`upload-zone ${hasJobDescription ? 'uploaded' : ''}`}>
          <button 
            onClick={onUploadJobDescription} 
            disabled={isLoading}
            className="upload-btn"
          >
            {hasJobDescription ? (
              <>
                <span className="check-icon">✓</span>
                <span className="file-name">{jdFileName}</span>
              </>
            ) : (
              <>
                <span className="upload-icon">📋</span>
                <span>Upload Job Description</span>
              </>
            )}
          </button>
        </div>
      </div>

      {(candidateName || jobTitle || keySkills.length > 0) && (
        <div className="context-summary">
          {candidateName && (
            <div className="summary-item">
              <span className="summary-label">Candidate:</span>
              <span className="summary-value">{candidateName}</span>
            </div>
          )}
          {jobTitle && (
            <div className="summary-item">
              <span className="summary-label">Position:</span>
              <span className="summary-value">{jobTitle}</span>
            </div>
          )}
          {keySkills.length > 0 && (
            <div className="summary-item skills">
              <span className="summary-label">Skills:</span>
              <div className="skill-tags">
                {keySkills.slice(0, 5).map((skill, i) => (
                  <span key={i} className="skill-tag">{skill}</span>
                ))}
                {keySkills.length > 5 && (
                  <span className="skill-tag more">+{keySkills.length - 5}</span>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {!hasResume && !hasJobDescription && (
        <div className="context-hint">
          Upload your resume and job description for personalized AI answers
        </div>
      )}
    </div>
  )
}

export default ContextPanel
