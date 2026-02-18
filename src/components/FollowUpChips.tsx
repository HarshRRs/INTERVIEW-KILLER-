import '../styles/followups.css';

interface FollowUpChipsProps {
  followUps: string[];
  onSelect: (question: string) => void;
  isGenerating?: boolean;
}

export function FollowUpChips({ followUps, onSelect, isGenerating }: FollowUpChipsProps) {
  if (isGenerating) {
    return (
      <div className="followup-container">
        <div className="followup-loading">Generating follow-ups...</div>
      </div>
    );
  }

  if (followUps.length === 0) {
    return null;
  }

  return (
    <div className="followup-container">
      <div className="followup-label">Likely follow-ups:</div>
      <div className="followup-chips">
        {followUps.map((question, index) => (
          <button
            key={index}
            className="followup-chip"
            onClick={() => onSelect(question)}
            title={question}
          >
            {question.length > 50 ? question.substring(0, 50) + '...' : question}
          </button>
        ))}
      </div>
    </div>
  );
}
