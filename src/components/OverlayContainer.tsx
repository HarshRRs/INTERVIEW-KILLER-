import GlassPanel from './GlassPanel'
import StatusIndicator from './StatusIndicator'
import HotkeyHint from './HotkeyHint'
import AudioControls from './AudioControls'
import AudioVisualizer from './AudioVisualizer'
import TranscriptDisplay from './TranscriptDisplay'
import AIAnswerPanel from './AIAnswerPanel'
import ContextPanel from './ContextPanel'
import SettingsPanel from './SettingsPanel'
import { OCRStatus } from './OCRStatus'
import { SessionPanel } from './SessionPanel'
import { SessionListPanel } from './SessionListPanel'
import { SessionPlayback } from './SessionPlayback'
import { CoachingPanel } from './CoachingPanel'
import { ResearchPanel } from './ResearchPanel'
import AssistantCore from './AssistantCore'
import { FeatureTogglePanel } from './FeatureTogglePanel'
import '../styles/AssistantCore.css'
import '../styles/DeveloperMode.css'
import type { TranscriptEntry } from '../types/audio.d'
import type { AIAnswer, ContextSummary } from '../types/ai.d'
import type { SessionMetadata, InterviewSession } from '../types/session.d'
import type { SupportedLanguage, LanguageConfig, CoachingFeedback, SpeechMetrics, CompanyResearch } from '../types/electron.d'

interface OverlayContainerProps {
  isVisible: boolean
  isCapturing: boolean
  isListening: boolean
  onStartCapture: (sourceId: string, includeMic: boolean) => void
  onStopCapture: () => void
  analyserNode: AnalyserNode | null
  transcript: string
  interimTranscript: string
  transcriptBuffer: TranscriptEntry[]
  error: Error | null
  // AI props
  isGenerating: boolean
  currentAnswer: string
  answerHistory: AIAnswer[]
  aiError: string | null
  // Context props
  contextSummary: ContextSummary
  contextLoading: boolean
  onUploadResume: () => void
  onUploadJobDescription: () => void
  onClearContext: () => void
  // Research props
  isResearching: boolean
  research: CompanyResearch | null
  researchError: string | null
  onResearchCompany: (name: string) => Promise<CompanyResearch | null>
  onClearResearch: () => void
  // Settings props
  isConfigured: boolean
  isValid: boolean
  settingsLoading: boolean
  settingsError: string | null
  onSetApiKey: (key: string) => Promise<boolean>
  onClearApiKey: () => void
  language: SupportedLanguage
  onSetLanguage: (lang: SupportedLanguage) => void
  supportedLanguages: LanguageConfig[]
  // Follow-up props
  followUps: string[]
  followUpsGenerating: boolean
  onFollowUpSelect: (question: string) => void
  // OCR props
  ocrSelecting: boolean
  ocrProcessing: boolean
  ocrError: string | null
  // Session props
  sessionActive: boolean
  sessionDuration: string
  onStartSession: () => Promise<void>
  onEndSession: () => Promise<{ hasData: boolean }>
  onSaveSession: (name?: string) => Promise<boolean>
  onDiscardSession: () => Promise<void>
  sessions: SessionMetadata[]
  sessionsLoading: boolean
  selectedSession: InterviewSession | null
  isPlaybackMode: boolean
  onLoadSession: (id: string) => Promise<void>
  onDeleteSession: (id: string) => Promise<boolean>
  onRenameSession: (id: string, newName: string) => Promise<boolean>
  onExportSession: (id: string) => Promise<string | null>
  onClosePlayback: () => void
  onRefreshSessions: () => Promise<void>
  // Interview mode
  interviewMode: boolean
  onStartInterviewMode: () => void
  // Coaching props
  coachingActive: boolean
  coachingMetrics: SpeechMetrics
  coachingFeedback: CoachingFeedback | null
  onStartCoaching: () => Promise<void>
  onStopCoaching: () => Promise<SpeechMetrics | undefined>
  onDismissFeedback: () => void
  getConfidenceLabel: (score: number) => string
  getPaceLabel: (status: SpeechMetrics['paceStatus']) => string
  // Developer Mode
  developerMode: boolean
  onToggleDeveloperMode: () => void
}

function OverlayContainer({
  isVisible,
  isCapturing,
  isListening,
  onStartCapture,
  onStopCapture,
  analyserNode,
  transcript,
  interimTranscript,
  transcriptBuffer,
  error,
  // AI props
  isGenerating,
  currentAnswer,
  answerHistory,
  aiError,
  // Context props
  contextSummary,
  contextLoading,
  onUploadResume,
  onUploadJobDescription,
  onClearContext,
  // Research props
  isResearching,
  research,
  researchError,
  onResearchCompany,
  onClearResearch,
  // Settings props
  isConfigured,
  isValid,
  settingsLoading,
  settingsError,
  onSetApiKey,
  onClearApiKey,
  language,
  onSetLanguage,
  supportedLanguages,
  // Follow-up props
  followUps,
  followUpsGenerating,
  onFollowUpSelect,
  // OCR props
  ocrSelecting,
  ocrProcessing,
  ocrError,
  // Session props
  sessionActive,
  sessionDuration,
  onStartSession,
  onEndSession,
  onSaveSession,
  onDiscardSession,
  sessions,
  sessionsLoading,
  selectedSession,
  isPlaybackMode,
  onLoadSession,
  onDeleteSession,
  onRenameSession,
  onExportSession,
  onClosePlayback,
  onRefreshSessions,
  // Interview mode
  interviewMode,
  onStartInterviewMode,
  // Coaching props
  coachingActive,
  coachingMetrics,
  coachingFeedback,
  onStartCoaching,
  onStopCoaching,
  onDismissFeedback,
  getConfidenceLabel,
  getPaceLabel,
  developerMode,
  onToggleDeveloperMode
}: OverlayContainerProps) {
  return (
    <div className="overlay-container glass-container">
      {/* Session Playback Mode */}
      {isPlaybackMode && selectedSession && (
        <SessionPlayback
          session={selectedSession}
          onClose={onClosePlayback}
          onExport={() => onExportSession(selectedSession.id)}
        />
      )}

      <div className="scanline" />

      <div className="overlay-header">
        <div className="drag-region">
          <h1 className="overlay-title">Interview Copilot</h1>
        </div>
        <SessionPanel
          isActive={sessionActive}
          formattedDuration={sessionDuration}
          onStartSession={onStartSession}
          onEndSession={onEndSession}
          onSaveSession={onSaveSession}
          onDiscardSession={onDiscardSession}
          answerHistory={answerHistory}
          coachingMetrics={coachingMetrics}
          transcriptBuffer={transcriptBuffer}
        />
        <div className="hud-actions">
          <button
            className={`hud-btn ${developerMode ? 'active' : ''}`}
            onClick={onToggleDeveloperMode}
            title={developerMode ? 'Disable Developer Mode' : 'Enable Developer Mode (Code Assistant)'}
          >
            <span className="icon">{'< />'}</span>
            <span className="label">Dev Mode</span>
            {developerMode && <span className="neon-dot pulse" />}
          </button>
        </div>
        <StatusIndicator isActive={isCapturing || isGenerating} />
      </div>

      <AssistantCore
        isGenerating={isGenerating}
        isListening={isListening}
        statusText={isCapturing ? 'Listening...' : isGenerating ? 'Solving...' : 'Idle'}
      />

      {/* Interview Mode Button */}
      {isConfigured && isValid && (
        <div className="interview-mode-section">
          <button
            className="interview-mode-btn"
            onClick={onStartInterviewMode}
            disabled={interviewMode}
          >
            <span className="btn-icon">🎤</span>
            <span className="btn-text">
              {interviewMode ? 'Interview Mode Active' : 'Start Interview Mode'}
            </span>
            <span className="btn-hint">Minimal UI under camera</span>
          </button>
        </div>
      )}

      {/* Session List Panel */}
      <SessionListPanel
        sessions={sessions}
        isLoading={sessionsLoading}
        onLoadSession={onLoadSession}
        onDeleteSession={onDeleteSession}
        onRenameSession={onRenameSession}
        onRefresh={onRefreshSessions}
      />

      {/* Context Upload Panel */}
      <GlassPanel>
        <ContextPanel
          contextSummary={contextSummary}
          isLoading={contextLoading}
          onUploadResume={onUploadResume}
          onUploadJobDescription={onUploadJobDescription}
          onClearContext={onClearContext}
        />
      </GlassPanel>

      {/* Company Research Panel */}
      <ResearchPanel
        isResearching={isResearching}
        research={research}
        error={researchError}
        onResearch={onResearchCompany}
        onClear={onClearResearch}
      />

      {/* Audio Controls */}
      <GlassPanel>
        <AudioControls
          onStartCapture={onStartCapture}
          onStopCapture={onStopCapture}
          isCapturing={isCapturing}
          error={error}
        />
      </GlassPanel>

      {/* Audio Visualizer */}
      <GlassPanel>
        <AudioVisualizer
          analyserNode={analyserNode}
          isActive={isCapturing}
        />
      </GlassPanel>

      {/* Live Coaching Panel */}
      <GlassPanel>
        <CoachingPanel
          isActive={coachingActive}
          metrics={coachingMetrics}
          currentFeedback={coachingFeedback}
          onStart={onStartCoaching}
          onStop={onStopCoaching}
          onDismissFeedback={onDismissFeedback}
          getConfidenceLabel={getConfidenceLabel}
          getPaceLabel={getPaceLabel}
        />
      </GlassPanel>

      {/* Transcript Display */}
      <GlassPanel className="transcript-panel">
        <TranscriptDisplay
          transcript={transcript}
          interimTranscript={interimTranscript}
          transcriptBuffer={transcriptBuffer}
          isListening={isListening}
        />
      </GlassPanel>

      {/* AI Answer Panel */}
      <GlassPanel>
        <AIAnswerPanel
          isGenerating={isGenerating}
          currentAnswer={currentAnswer}
          answerHistory={answerHistory}
          error={aiError}
          followUps={followUps}
          followUpsGenerating={followUpsGenerating}
          onFollowUpSelect={onFollowUpSelect}
        />
      </GlassPanel>

      {/* Settings Panel */}
      <GlassPanel>
        <SettingsPanel
          isConfigured={isConfigured}
          isValid={isValid}
          isLoading={settingsLoading}
          error={settingsError}
          onSetApiKey={onSetApiKey}
          onClearApiKey={onClearApiKey}
          language={language}
          onSetLanguage={onSetLanguage}
          supportedLanguages={supportedLanguages}
        />
      </GlassPanel>

      <HotkeyHint isVisible={isVisible} />

      {/* OCR Status Indicator */}
      <OCRStatus
        isSelecting={ocrSelecting}
        isProcessing={ocrProcessing}
        error={ocrError}
      />
    </div>
  )
}

export default OverlayContainer
