# Service Layer Architecture

<cite>
**Referenced Files in This Document**
- [gemini-service.ts](file://electron/services/gemini-service.ts)
- [session-manager.ts](file://electron/services/session-manager.ts)
- [ocr-service.ts](file://electron/services/ocr-service.ts)
- [context-manager.ts](file://electron/services/context-manager.ts)
- [error-handler.ts](file://electron/services/error-handler.ts)
- [logger.ts](file://electron/services/logger.ts)
- [secure-key-manager.ts](file://electron/services/secure-key-manager.ts)
- [app-config.ts](file://electron/config/app-config.ts)
- [main.ts](file://electron/main.ts)
- [validation.ts](file://electron/utils/validation.ts)
- [AudioCaptureService.ts](file://src/services/AudioCaptureService.ts)
- [SpeechRecognitionService.ts](file://src/services/SpeechRecognitionService.ts)
- [session.d.ts](file://src/types/session.d.ts)
- [audio.d.ts](file://src/types/audio.d.ts)
- [ai.d.ts](file://src/types/ai.d.ts)
</cite>

## Table of Contents
1. [Introduction](#introduction)
2. [Project Structure](#project-structure)
3. [Core Components](#core-components)
4. [Architecture Overview](#architecture-overview)
5. [Detailed Component Analysis](#detailed-component-analysis)
6. [Dependency Analysis](#dependency-analysis)
7. [Performance Considerations](#performance-considerations)
8. [Troubleshooting Guide](#troubleshooting-guide)
9. [Conclusion](#conclusion)
10. [Appendices](#appendices)

## Introduction
This document describes the service layer architecture of Interview Copilot, focusing on a service-oriented design that separates concerns across audio processing, AI services, session management, OCR services, and context management. It explains service initialization, dependency injection, lifecycle management, inter-service communication, and error handling patterns. It also covers how services integrate with the main Electron process and renderer components, and outlines testing strategies and mocking approaches.

## Project Structure
The service layer is organized into two primary areas:
- Electron main process services: AI, session, OCR, context, logging, error handling, and secure key management.
- Renderer-side services: audio capture and speech recognition.

```mermaid
graph TB
subgraph "Electron Main Process Services"
GS["gemini-service.ts"]
SM["session-manager.ts"]
CS["context-manager.ts"]
OCR["ocr-service.ts"]
LOG["logger.ts"]
EH["error-handler.ts"]
SKM["secure-key-manager.ts"]
AC["audio-sources.ts"]
AU["auto-update.ts"]
end
subgraph "Renderer Process Services"
ACS["AudioCaptureService.ts"]
SRS["SpeechRecognitionService.ts"]
end
subgraph "Shared Types"
SD["session.d.ts"]
AD["audio.d.ts"]
AI["ai.d.ts"]
end
MAIN["main.ts"] --> GS
MAIN --> SM
MAIN --> CS
MAIN --> OCR
MAIN --> LOG
MAIN --> EH
MAIN --> SKM
MAIN --> AC
MAIN --> AU
SRS --> MAIN
ACS --> MAIN
GS --> LOG
GS --> SKM
SM --> LOG
CS --> LOG
OCR --> LOG
EH --> LOG
```

**Diagram sources**
- [main.ts](file://electron/main.ts#L1-L335)
- [gemini-service.ts](file://electron/services/gemini-service.ts#L1-L218)
- [session-manager.ts](file://electron/services/session-manager.ts#L1-L330)
- [context-manager.ts](file://electron/services/context-manager.ts#L1-L268)
- [ocr-service.ts](file://electron/services/ocr-service.ts#L1-L51)
- [logger.ts](file://electron/services/logger.ts#L1-L77)
- [error-handler.ts](file://electron/services/error-handler.ts#L1-L131)
- [secure-key-manager.ts](file://electron/services/secure-key-manager.ts#L1-L96)
- [AudioCaptureService.ts](file://src/services/AudioCaptureService.ts#L1-L201)
- [SpeechRecognitionService.ts](file://src/services/SpeechRecognitionService.ts#L1-L175)
- [session.d.ts](file://src/types/session.d.ts#L1-L30)
- [audio.d.ts](file://src/types/audio.d.ts#L1-L70)
- [ai.d.ts](file://src/types/ai.d.ts#L1-L55)

**Section sources**
- [main.ts](file://electron/main.ts#L1-L335)

## Core Components
- Gemini AI Service: Manages API key lifecycle, initializes the generative model, generates streaming answers and follow-up prompts, maintains conversation history, and emits events to the renderer.
- Session Manager: Tracks active interview sessions, manages auto-save, persists sessions, exports transcripts and answers, and communicates session updates to the renderer.
- Context Manager: Handles resume and job description uploads, parses documents, stores context data, and exposes context to other services.
- OCR Service: Initializes and runs Tesseract OCR worker, processes images, and terminates worker cleanly.
- Logger: Centralized logging with file rotation and performance metrics.
- Error Handler: Global error handling for uncaught exceptions, unhandled rejections, renderer crashes, and IPC handler wrappers.
- Secure Key Manager: OS-backed secure storage for API keys with fallback encryption.
- Validation Utilities: Strict input validation for IPC channels to prevent injection and malformed data.
- Renderer Services: AudioCaptureService and SpeechRecognitionService manage audio capture and speech-to-text in the renderer.

**Section sources**
- [gemini-service.ts](file://electron/services/gemini-service.ts#L22-L218)
- [session-manager.ts](file://electron/services/session-manager.ts#L61-L330)
- [context-manager.ts](file://electron/services/context-manager.ts#L62-L268)
- [ocr-service.ts](file://electron/services/ocr-service.ts#L3-L51)
- [logger.ts](file://electron/services/logger.ts#L37-L77)
- [error-handler.ts](file://electron/services/error-handler.ts#L11-L131)
- [secure-key-manager.ts](file://electron/services/secure-key-manager.ts#L30-L96)
- [validation.ts](file://electron/utils/validation.ts#L16-L169)
- [AudioCaptureService.ts](file://src/services/AudioCaptureService.ts#L13-L201)
- [SpeechRecognitionService.ts](file://src/services/SpeechRecognitionService.ts#L5-L175)

## Architecture Overview
The system follows a main-process-centric service architecture:
- The main process registers IPC handlers and delegates work to services.
- Services communicate via Electron IPC channels and BrowserWindow webContents events.
- Renderer components interact with the main process through typed IPC calls and receive real-time updates.

```mermaid
sequenceDiagram
participant R as "Renderer (UI)"
participant M as "Main Process (main.ts)"
participant S as "Session Manager"
participant G as "Gemini Service"
participant C as "Context Manager"
R->>M : "ipcRenderer.invoke('session : start')"
M->>S : "startSession()"
S-->>M : "{ sessionId }"
M-->>R : "{ sessionId }"
R->>M : "ipcRenderer.invoke('ai : generate-answer', question)"
M->>C : "getContext()"
C-->>M : "ContextData"
M->>G : "generateAnswer(question, context, mainWindow)"
G-->>M : "stream chunks"
M-->>R : "ai : response-chunk"
G-->>M : "complete"
M-->>R : "ai : response-complete"
```

**Diagram sources**
- [main.ts](file://electron/main.ts#L252-L227)
- [session-manager.ts](file://electron/services/session-manager.ts#L94-L118)
- [gemini-service.ts](file://electron/services/gemini-service.ts#L102-L160)
- [context-manager.ts](file://electron/services/context-manager.ts#L246-L251)

## Detailed Component Analysis

### Gemini AI Service
Responsibilities:
- Initialize and maintain a generative model instance.
- Manage API key lifecycle via SecureKeyManager.
- Generate streaming answers and follow-up prompts using context and conversation history.
- Emit events to the renderer for incremental responses and completion.

Key methods and patterns:
- Initialization and lifecycle: initialize(apiKey), isInitialized(), clearApiKey().
- API key management: setApiKey(apiKey), getApiKey(), hasApiKey().
- Language preferences: getLanguage(), setLanguage(language), getSupportedLanguages().
- AI generation: generateAnswer(question, context, mainWindow), generateFollowUps(question, answer, context, mainWindow).
- History management: getConversationHistory(), clearHistory().
- Connection testing: testConnection() with timeout and error logging.

Error handling:
- Gracefully handles missing API keys by sending error events to the renderer.
- Wraps generation failures and sends error events with sanitized messages.

Communication:
- Uses BrowserWindow.webContents to send ai:response-chunk, ai:response-complete, ai:followups-complete, ai:followups-error, ai:response-error.

```mermaid
classDiagram
class GeminiService {
-genAI
-model
-conversationHistory
-maxHistoryLength
+initialize(apiKey) void
+isInitialized() bool
+setApiKey(apiKey) Promise~void~
+getApiKey() Promise~string|null~
+hasApiKey() Promise~boolean~
+clearApiKey() Promise~void~
+getLanguage() SupportedLanguage
+setLanguage(language) void
+getSupportedLanguages() SupportedLanguage[]
+testConnection() Promise~boolean~
+generateAnswer(question, context, mainWindow) Promise~void~
+generateFollowUps(question, answer, context, mainWindow) Promise~void~
+getConversationHistory() ConversationEntry[]
+clearHistory() void
}
```

**Diagram sources**
- [gemini-service.ts](file://electron/services/gemini-service.ts#L22-L218)

**Section sources**
- [gemini-service.ts](file://electron/services/gemini-service.ts#L22-L218)
- [secure-key-manager.ts](file://electron/services/secure-key-manager.ts#L30-L96)
- [app-config.ts](file://electron/config/app-config.ts#L30-L35)

### Session Manager
Responsibilities:
- Track active interview sessions, auto-save intervals, and persist sessions to disk.
- Provide CRUD operations for sessions and export functionality.
- Maintain transcript entries and AI answers associated with a session.
- Notify the renderer of auto-save events.

Key methods and patterns:
- Lifecycle: startSession(), endSession(), saveSession(customName), discardSession().
- Auto-save: periodic persistence while a session is active.
- Data access: addTranscriptEntry(entry), addAnswer(answer), getCurrentSession(), isSessionActive(), getSessionDuration().
- Listing and retrieval: listSessions(), loadSession(id), deleteSession(id), renameSession(id, newName).
- Export: exportSession(id) produces a Markdown report.

```mermaid
flowchart TD
Start([Session Start]) --> Init["Initialize InterviewSession<br/>with context snapshot"]
Init --> AutoSave["Start auto-save interval"]
AutoSave --> AddTranscript["Add transcript entries"]
AddTranscript --> AddAnswer["Add AI answers"]
AddAnswer --> EndCheck{"End session?"}
EndCheck --> |No| AutoSave
EndCheck --> |Yes| Save["Stop interval<br/>Set endedAt/duration<br/>Persist to store"]
Save --> Notify["Send 'session:auto-saved' to renderer"]
Notify --> Done([Session Saved])
```

**Diagram sources**
- [session-manager.ts](file://electron/services/session-manager.ts#L94-L206)

**Section sources**
- [session-manager.ts](file://electron/services/session-manager.ts#L61-L330)
- [session.d.ts](file://src/types/session.d.ts#L10-L29)

### Context Manager
Responsibilities:
- Upload and parse resume and job description documents (PDF and TXT).
- Extract structured data (name, email, skills; title, company, requirements).
- Persist context data and expose it to other services.

Key methods and patterns:
- Uploads: uploadResume(), uploadJobDescription() with file size and type validation.
- Parsing: parseResume(text), parseJobDescription(text) using regex heuristics.
- Accessors: getContext(), clearContext(), hasResume(), hasJobDescription().

```mermaid
sequenceDiagram
participant R as "Renderer"
participant M as "Main Process"
participant CM as "Context Manager"
R->>M : "ipcRenderer.invoke('ai : upload-resume')"
M->>CM : "uploadResume()"
CM-->>M : "ResumeData | null"
M-->>R : "ResumeData | null"
R->>M : "ipcRenderer.invoke('ai : get-context')"
M->>CM : "getContext()"
CM-->>M : "ContextData"
M-->>R : "ContextData"
```

**Diagram sources**
- [main.ts](file://electron/main.ts#L205-L215)
- [context-manager.ts](file://electron/services/context-manager.ts#L63-L114)
- [context-manager.ts](file://electron/services/context-manager.ts#L246-L251)

**Section sources**
- [context-manager.ts](file://electron/services/context-manager.ts#L62-L268)
- [ai.d.ts](file://src/types/ai.d.ts#L14-L49)

### OCR Service
Responsibilities:
- Initialize a Tesseract OCR worker, recognize text from image data URLs, and terminate the worker.

Key methods and patterns:
- Initialization: initialize() with progress logging.
- Recognition: processImage(imageDataURL) returning trimmed text.
- Termination: terminate() to free resources.

```mermaid
classDiagram
class OCRService {
-worker
-isInitializing
+initialize() Promise~void~
+processImage(imageDataURL) Promise~string~
+terminate() Promise~void~
}
```

**Diagram sources**
- [ocr-service.ts](file://electron/services/ocr-service.ts#L3-L51)

**Section sources**
- [ocr-service.ts](file://electron/services/ocr-service.ts#L3-L51)

### Logger and Error Handler
Responsibilities:
- Logger centralizes file and console transports, structured logging, and performance metrics.
- Error Handler sets up global error handlers, wraps IPC handlers, and recovers from renderer crashes.

Key methods and patterns:
- Logger: debug, info, warn, error, ipc, perf, getLogPath.
- Error Handler: setupGlobalErrorHandlers(), wrapIpcHandler(channel, handler).

```mermaid
graph LR
EH["error-handler.ts"] --> LG["logger.ts"]
GS["gemini-service.ts"] --> LG
SM["session-manager.ts"] --> LG
CS["context-manager.ts"] --> LG
OCR["ocr-service.ts"] --> LG
```

**Diagram sources**
- [logger.ts](file://electron/services/logger.ts#L37-L77)
- [error-handler.ts](file://electron/services/error-handler.ts#L11-L131)
- [gemini-service.ts](file://electron/services/gemini-service.ts#L1-L12)
- [session-manager.ts](file://electron/services/session-manager.ts#L1-L10)
- [context-manager.ts](file://electron/services/context-manager.ts#L1-L11)
- [ocr-service.ts](file://electron/services/ocr-service.ts#L1)

**Section sources**
- [logger.ts](file://electron/services/logger.ts#L1-L77)
- [error-handler.ts](file://electron/services/error-handler.ts#L1-L131)

### Secure Key Management
Responsibilities:
- Store and retrieve secrets using native OS encryption when available, with a fallback encrypted store.

Key methods and patterns:
- Singleton access: getInstance().
- Secret operations: setSecret(key, value), getSecret(key), deleteSecret(key), hasSecret(key).

**Section sources**
- [secure-key-manager.ts](file://electron/services/secure-key-manager.ts#L30-L96)

### Renderer Audio and Speech Services
Responsibilities:
- AudioCaptureService: capture system audio and optionally microphone audio, combine streams, and expose analyzers.
- SpeechRecognitionService: continuous speech recognition, question detection, buffer management, and IPC emission to the main process.

Key methods and patterns:
- AudioCaptureService: startSystemAudioCapture(sourceId), startMicrophoneCapture(), createAudioGraph(), startCapture(sourceId, includeMic), stopCapture(), getAnalyserNode(), getCombinedStream(), isCapturing().
- SpeechRecognitionService: startRecognition(), stopRecognition(), getTranscriptBuffer(), getRecentQuestions(count), clearBuffer(), getIsListening().

```mermaid
sequenceDiagram
participant R as "Renderer"
participant SRS as "SpeechRecognitionService"
participant ACS as "AudioCaptureService"
participant M as "Main Process"
R->>SRS : "startRecognition()"
SRS-->>R : "interim/transcript/question events"
SRS->>M : "sendTranscriptUpdate(entry)"
R->>ACS : "startCapture(sourceId, includeMic)"
ACS-->>R : "capture-started/system-audio-started/microphone-started"
ACS-->>R : "capture-stopped"
```

**Diagram sources**
- [SpeechRecognitionService.ts](file://src/services/SpeechRecognitionService.ts#L42-L134)
- [AudioCaptureService.ts](file://src/services/AudioCaptureService.ts#L134-L154)
- [main.ts](file://electron/main.ts#L155-L171)

**Section sources**
- [SpeechRecognitionService.ts](file://src/services/SpeechRecognitionService.ts#L5-L175)
- [AudioCaptureService.ts](file://src/services/AudioCaptureService.ts#L13-L201)
- [audio.d.ts](file://src/types/audio.d.ts#L55-L61)

## Dependency Analysis
- Main process depends on services via imports and IPC registration.
- Services depend on shared configuration and logging.
- Renderer services depend on browser APIs and communicate with the main process via IPC.

```mermaid
graph TB
MAIN["main.ts"] --> GS["gemini-service.ts"]
MAIN --> SM["session-manager.ts"]
MAIN --> CS["context-manager.ts"]
MAIN --> OCR["ocr-service.ts"]
MAIN --> LOG["logger.ts"]
MAIN --> EH["error-handler.ts"]
MAIN --> VAL["validation.ts"]
GS --> SKM["secure-key-manager.ts"]
GS --> LOG
SM --> LOG
CS --> LOG
OCR --> LOG
EH --> LOG
```

**Diagram sources**
- [main.ts](file://electron/main.ts#L11-L27)
- [gemini-service.ts](file://electron/services/gemini-service.ts#L6-L12)
- [session-manager.ts](file://electron/services/session-manager.ts#L6-L10)
- [context-manager.ts](file://electron/services/context-manager.ts#L6-L11)
- [ocr-service.ts](file://electron/services/ocr-service.ts#L1)
- [logger.ts](file://electron/services/logger.ts#L6-L8)
- [error-handler.ts](file://electron/services/error-handler.ts#L6-L8)
- [validation.ts](file://electron/utils/validation.ts#L6)

**Section sources**
- [main.ts](file://electron/main.ts#L11-L27)

## Performance Considerations
- Streaming AI responses: GeminiService streams answer chunks to avoid blocking the UI thread.
- Auto-save intervals: SessionManager periodically saves sessions to balance responsiveness and durability.
- Logging performance: Logger uses a performance-aware log level and formats to minimize overhead.
- OCR initialization: OCRService defers worker creation until needed and logs progress.
- Buffer limits: Transcript buffers are bounded to prevent memory growth.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- API key errors: Verify key presence and validity via GeminiService methods and error events sent to the renderer.
- Renderer crashes: Error handler attempts to reload the window and logs crash details.
- IPC validation failures: Validation utilities throw structured errors; ensure inputs conform to allowed formats.
- OCR initialization failures: Check worker initialization and error propagation.

**Section sources**
- [gemini-service.ts](file://electron/services/gemini-service.ts#L102-L160)
- [error-handler.ts](file://electron/services/error-handler.ts#L80-L100)
- [validation.ts](file://electron/utils/validation.ts#L16-L169)
- [ocr-service.ts](file://electron/services/ocr-service.ts#L7-L22)

## Conclusion
Interview Copilot’s service layer cleanly separates responsibilities across AI, session, context, OCR, logging, and error handling. The main process orchestrates services and exposes a robust IPC surface to the renderer, enabling real-time audio transcription, AI-powered insights, and persistent session management. Strong validation, secure key management, and centralized logging improve reliability and security.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### Service Interfaces and Method Signatures (Selected)
- GeminiService
  - Methods: initialize, isInitialized, setApiKey, getApiKey, hasApiKey, clearApiKey, getLanguage, setLanguage, getSupportedLanguages, testConnection, generateAnswer, generateFollowUps, getConversationHistory, clearHistory.
  - Events emitted to renderer: ai:response-chunk, ai:response-complete, ai:followups-complete, ai:followups-error, ai:response-error.

- SessionManager
  - Methods: startSession, endSession, saveSession, discardSession, addTranscriptEntry, addAnswer, getCurrentSession, isSessionActive, getSessionDuration, listSessions, loadSession, deleteSession, renameSession, exportSession.
  - Renderer notifications: session:auto-saved.

- ContextManager
  - Methods: uploadResume, uploadJobDescription, getContext, clearContext, hasResume, hasJobDescription.
  - Parsed data: ResumeData, JobDescriptionData, ContextData.

- OCRService
  - Methods: initialize, processImage, terminate.

- Logger
  - Methods: debug, info, warn, error, ipc, perf, getLogPath.

- ErrorHandler
  - Methods: setupGlobalErrorHandlers, wrapIpcHandler.

**Section sources**
- [gemini-service.ts](file://electron/services/gemini-service.ts#L22-L218)
- [session-manager.ts](file://electron/services/session-manager.ts#L61-L330)
- [context-manager.ts](file://electron/services/context-manager.ts#L62-L268)
- [ocr-service.ts](file://electron/services/ocr-service.ts#L3-L51)
- [logger.ts](file://electron/services/logger.ts#L37-L77)
- [error-handler.ts](file://electron/services/error-handler.ts#L11-L131)

### Service Testing Strategies and Mocking Approaches
- Unit tests for services:
  - Mock external dependencies (e.g., Gemini SDK, Tesseract worker, electron-store) using Jest or Vitest.
  - Stub BrowserWindow.webContents for GeminiService event emissions.
  - Use fake timers for auto-save intervals in SessionManager tests.
- Integration tests:
  - Test IPC handler flows from main.ts using mocked services.
  - Validate validation utilities with boundary inputs.
- Mocking approaches:
  - Replace SecureKeyManager with a deterministic mock for API key tests.
  - Replace OCR worker with a mock that returns controlled text.
  - Use in-memory stores for ContextManager and SessionManager to avoid disk I/O.

[No sources needed since this section provides general guidance]