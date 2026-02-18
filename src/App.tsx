import { useEffect, useState } from 'react'
import { useWindowState } from './hooks/useWindowState'
import { useAudioCapture } from './hooks/useAudioCapture'
import { useSpeechRecognition } from './hooks/useSpeechRecognition'
import { useAIResponse } from './hooks/useAIResponse'
import { useContext } from './hooks/useContext'
import { useSettings } from './hooks/useSettings'
import { useFollowUps } from './hooks/useFollowUps'
import { useOCR } from './hooks/useOCR'
import { useSession } from './hooks/useSession'
import { useSessionList } from './hooks/useSessionList'
import { useCoaching } from './hooks/useCoaching'
import { useResearch } from './hooks/useResearch'
import OverlayContainer from './components/OverlayContainer'
import { InterviewMode } from './components/InterviewMode'
import { ActivationPanel } from './components/ActivationPanel'

function App() {
  const [interviewMode, setInterviewMode] = useState(false)
  const [developerMode, setDeveloperMode] = useState(false)
  const [activated, setActivated] = useState(false)
  const [skipActivation, setSkipActivation] = useState(false)
  const { isVisible } = useWindowState()
  const {
    isCapturing,
    startCapture,
    stopCapture,
    error: captureError,
    analyserNode
  } = useAudioCapture()

  const {
    transcript,
    interimTranscript,
    transcriptBuffer,
    recentQuestions,
    isListening,
    startListening,
    stopListening,
    error: speechError
  } = useSpeechRecognition()

  const {
    isGenerating,
    currentAnswer,
    answerHistory,
    error: aiError,
    generateAnswer
  } = useAIResponse()

  const {
    isLoading: contextLoading,
    uploadResume,
    uploadJobDescription,
    clearContext,
    getContextSummary,
  } = useContext()

  const {
    isConfigured,
    isValid,
    isLoading: settingsLoading,
    error: settingsError,
    setApiKey,
    clearApiKey,
    language,
    setLanguage,
    supportedLanguages
  } = useSettings()

  const {
    followUps,
    isGenerating: followUpsGenerating,
    generateFollowUps,
    clearFollowUps
  } = useFollowUps()

  const {
    isSelecting: ocrSelecting,
    isProcessing: ocrProcessing,
    extractedText: ocrExtractedText,
    error: ocrError,
    clearOCR
  } = useOCR()

  const {
    isActive: sessionActive,
    formattedDuration: sessionDuration,
    startSession,
    endSession,
    saveSession,
    discardSession,
    addAnswer
  } = useSession()

  const {
    sessions,
    isLoading: sessionsLoading,
    selectedSession,
    isPlaybackMode,
    refreshList: refreshSessions,
    loadSession,
    deleteSession,
    renameSession,
    exportSession,
    closePlayback
  } = useSessionList()

  const {
    isActive: coachingActive,
    metrics: coachingMetrics,
    currentFeedback: coachingFeedback,
    startCoaching,
    stopCoaching,
    dismissFeedback,
    getConfidenceLabel,
    getPaceLabel
  } = useCoaching()

  const {
    isResearching,
    research,
    error: researchError,
    researchCompany,
    extractAndResearch,
    clearResearch
  } = useResearch()

  // Auto-generate answer when question detected
  useEffect(() => {
    if (recentQuestions.length > 0 && isConfigured && isValid && !isGenerating) {
      const latestQuestion = recentQuestions[recentQuestions.length - 1]
      // Only generate if this is a new question (within last 2 seconds)
      if (Date.now() - latestQuestion.timestamp < 2000) {
        clearFollowUps()
        generateAnswer(latestQuestion.text, developerMode)
      }
    }
  }, [recentQuestions, isConfigured, isValid, isGenerating, generateAnswer, clearFollowUps])

  // Auto-generate follow-ups after answer completes
  useEffect(() => {
    if (answerHistory.length > 0 && !isGenerating && !followUpsGenerating) {
      const lastAnswer = answerHistory[answerHistory.length - 1]
      // Only generate follow-ups for recent answers (within last 2 seconds)
      if (Date.now() - lastAnswer.timestamp < 2000) {
        generateFollowUps(lastAnswer.questionText, lastAnswer.answerText)
        // Also add to active session
        addAnswer(lastAnswer)
      }
    }
  }, [answerHistory, isGenerating, followUpsGenerating, generateFollowUps, addAnswer])

  // Auto-generate AI explanation when OCR text is extracted
  useEffect(() => {
    if (ocrExtractedText && isConfigured && isValid && !isGenerating) {
      clearFollowUps()
      // Create a question asking to explain the extracted code/text
      const question = `Please explain this code or text that was captured from the screen:\n\n${ocrExtractedText}`
      generateAnswer(question, developerMode)
      clearOCR()
    }
  }, [ocrExtractedText, isConfigured, isValid, isGenerating, generateAnswer, clearFollowUps, clearOCR])

  const handleFollowUpSelect = (question: string) => {
    clearFollowUps()
    generateAnswer(question, developerMode)
  }

  // Wrap JD upload to auto-research company
  const handleUploadJD = async () => {
    const jd = await uploadJobDescription()
    if (jd?.rawText) {
      // Try to extract and research company from JD
      await extractAndResearch(jd.rawText)
    }
    return jd
  }

  const handleStartCapture = async (sourceId: string, includeMic: boolean) => {
    try {
      await startCapture(sourceId, includeMic)
      startListening()
      // Auto-start session when capture begins
      if (!sessionActive) {
        await startSession()
      }
      // Auto-start coaching
      if (!coachingActive) {
        await startCoaching()
      }
    } catch (err) {
      console.error('Failed to start capture:', err)
    }
  }

  const handleStopCapture = async () => {
    stopListening()
    stopCapture()
    // Stop coaching and get final metrics
    if (coachingActive) {
      await stopCoaching()
    }
    // Session will prompt for save via SessionPanel
  }

  const handleStartInterviewMode = async () => {
    if (!isCapturing) {
      // Auto-start capture with system audio
      await handleStartCapture('system', false)
    }
    setInterviewMode(true)
  }

  const handleExitInterviewMode = () => {
    setInterviewMode(false)
    handleStopCapture()
  }

  // Activation flow
  if (!activated && !skipActivation) {
    return (
      <div className="app">
        <ActivationPanel 
          onActivated={(apiKey) => {
            console.log('Activated with key:', apiKey)
            setActivated(true)
          }}
          onSkip={() => setSkipActivation(true)}
        />
      </div>
    )
  }

  return (
    <div className={`app ${isVisible ? 'overlay-enter' : ''}`}>
      {/* Interview Mode - Premium Under-Camera Bar */}
      <InterviewMode
        isActive={interviewMode}
        isListening={isListening}
        isGenerating={isGenerating}
        currentAnswer={currentAnswer}
        answerHistory={answerHistory}
        transcript={transcript}
        interimTranscript={interimTranscript}
        onExit={handleExitInterviewMode}
      />

      {/* Normal UI (hidden in interview mode) */}
      <div className={`main-ui ${interviewMode ? 'interview-active' : ''}`}>
        <OverlayContainer
          isVisible={isVisible}
          isCapturing={isCapturing}
          isListening={isListening}
          onStartCapture={handleStartCapture}
          onStopCapture={handleStopCapture}
          analyserNode={analyserNode}
          transcript={transcript}
          interimTranscript={interimTranscript}
          transcriptBuffer={transcriptBuffer}
          error={captureError || speechError}
          // AI props
          isGenerating={isGenerating}
          currentAnswer={currentAnswer}
          answerHistory={answerHistory}
          aiError={aiError}
          // Context props
          contextSummary={getContextSummary()}
          contextLoading={contextLoading}
          onUploadResume={uploadResume}
          onUploadJobDescription={handleUploadJD}
          onClearContext={clearContext}
          // Research props
          isResearching={isResearching}
          research={research}
          researchError={researchError}
          onResearchCompany={researchCompany}
          onClearResearch={clearResearch}
          // Settings props
          isConfigured={isConfigured}
          isValid={isValid}
          settingsLoading={settingsLoading}
          settingsError={settingsError}
          onSetApiKey={setApiKey}
          onClearApiKey={clearApiKey}
          language={language}
          onSetLanguage={setLanguage}
          supportedLanguages={supportedLanguages}
          // Follow-up props
          followUps={followUps}
          followUpsGenerating={followUpsGenerating}
          onFollowUpSelect={handleFollowUpSelect}
          // OCR props
          ocrSelecting={ocrSelecting}
          ocrProcessing={ocrProcessing}
          ocrError={ocrError}
          // Session props
          sessionActive={sessionActive}
          sessionDuration={sessionDuration}
          onStartSession={startSession}
          onEndSession={endSession}
          onSaveSession={saveSession}
          onDiscardSession={discardSession}
          sessions={sessions}
          sessionsLoading={sessionsLoading}
          selectedSession={selectedSession}
          isPlaybackMode={isPlaybackMode}
          onLoadSession={loadSession}
          onDeleteSession={deleteSession}
          onRenameSession={renameSession}
          onExportSession={exportSession}
          onClosePlayback={closePlayback}
          onRefreshSessions={refreshSessions}
          // Interview mode
          interviewMode={interviewMode}
          onStartInterviewMode={handleStartInterviewMode}
          // Coaching props
          coachingActive={coachingActive}
          coachingMetrics={coachingMetrics}
          coachingFeedback={coachingFeedback}
          onStartCoaching={startCoaching}
          onStopCoaching={stopCoaching}
          onDismissFeedback={dismissFeedback}
          getConfidenceLabel={getConfidenceLabel}
          getPaceLabel={getPaceLabel}
          // Developer Mode
          developerMode={developerMode}
          onToggleDeveloperMode={() => setDeveloperMode(!developerMode)}
        />
      </div>
    </div>
  )
}

export default App
