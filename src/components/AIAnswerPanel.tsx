import { useRef, useEffect } from 'react'
import type { AIAnswer } from '../types/ai.d'
import { FollowUpChips } from './FollowUpChips'

interface AIAnswerPanelProps {
  isGenerating: boolean
  currentAnswer: string
  answerHistory: AIAnswer[]
  error: string | null
  followUps: string[]
  followUpsGenerating: boolean
  onFollowUpSelect: (question: string) => void
}

function AIAnswerPanel({
  isGenerating,
  currentAnswer,
  answerHistory,
  error,
  followUps,
  followUpsGenerating,
  onFollowUpSelect
}: AIAnswerPanelProps) {
  const contentRef = useRef<HTMLDivElement>(null)

  // Auto-scroll to bottom
  useEffect(() => {
    if (contentRef.current) {
      contentRef.current.scrollTop = contentRef.current.scrollHeight
    }
  }, [currentAnswer, answerHistory])

  const renderContent = (text: string) => {
    // Simple regex to split by code blocks
    const parts = text.split(/(```[\s\S]*?```)/g);

    return parts.map((part, index) => {
      if (part.startsWith('```')) {
        // Extract language and code
        const match = part.match(/```(\w*)\n?([\s\S]*?)```/);
        const language = match ? match[1] : '';
        const code = match ? match[2] : part.slice(3, -3);

        return (
          <div key={index} className="code-block-container">
            {language && <div className="code-lang">{language}</div>}
            <pre className="code-block">
              <code>{code.trim()}</code>
            </pre>
          </div>
        );
      }

      // Regular text - split by lines for animation
      return part.split('\n').map((line, lineIndex) => (
        <span
          key={`${index}-${lineIndex}`}
          className="line-animated"
          style={{ animationDelay: `${(index + lineIndex) * 0.1}s` }}
        >
          {line || '\u00A0'}
        </span>
      ));
    });
  }

  const lastAnswer = answerHistory.length > 0 ? answerHistory[answerHistory.length - 1] : null

  if (!isGenerating && !lastAnswer && !error) {
    return (
      <div className="ai-answer-panel empty">
        <div className="ai-empty-state">
          <span className="ai-icon">🧠</span>
          <span>AI answers will appear here when questions are detected</span>
        </div>
      </div>
    )
  }

  return (
    <div className="ai-answer-panel">
      <div className="ai-panel-header">
        <span className="ai-label">AI Answer</span>
        {isGenerating && (
          <span className="generating-badge">
            <span className="generating-dot"></span>
            Generating...
          </span>
        )}
      </div>

      <div className="ai-panel-content" ref={contentRef}>
        {error && (
          <div className="ai-error">
            <span className="error-icon">⚠️</span>
            {error}
          </div>
        )}

        {/* Show last question if available */}
        {(isGenerating || lastAnswer) && (
          <div className="ai-exchange">
            <div className="ai-question">
              <span className="q-label">Q:</span>
              <span className="q-text">
                {isGenerating && currentAnswer === ''
                  ? 'Processing question...'
                  : lastAnswer?.questionText || 'Question'}
              </span>
            </div>

            <div className="ai-answer">
              <span className="a-label">A:</span>
              <div className="a-text">
                {isGenerating ? (
                  <span className="streaming-text">
                    {currentAnswer}
                    <span className="cursor-blink"></span>
                  </span>
                ) : (
                  renderContent(lastAnswer?.answerText || '')
                )}
              </div>
            </div>

            {/* Follow-up chips - show after answer completes */}
            {!isGenerating && lastAnswer && (
              <FollowUpChips
                followUps={followUps}
                onSelect={onFollowUpSelect}
                isGenerating={followUpsGenerating}
              />
            )}
          </div>
        )}

        {/* History (show previous answers) */}
        {answerHistory.length > 1 && (
          <div className="ai-history">
            <div className="history-label">Previous</div>
            {answerHistory.slice(0, -1).reverse().slice(0, 3).map((answer) => (
              <div key={answer.id} className="history-item">
                <div className="history-q">{answer.questionText}</div>
                <div className="history-a">{answer.answerText.substring(0, 100)}...</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export default AIAnswerPanel
