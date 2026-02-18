# API Reference

<cite>
**Referenced Files in This Document**
- [preload.ts](file://electron/preload.ts)
- [main.ts](file://electron/main.ts)
- [electron.d.ts](file://src/types/electron.d.ts)
- [ai.d.ts](file://src/types/ai.d.ts)
- [session.d.ts](file://src/types/session.d.ts)
- [audio.d.ts](file://src/types/audio.d.ts)
- [gemini-service.ts](file://electron/services/gemini-service.ts)
- [session-manager.ts](file://electron/services/session-manager.ts)
- [context-manager.ts](file://electron/services/context-manager.ts)
- [ocr-service.ts](file://electron/services/ocr-service.ts)
- [validation.ts](file://electron/utils/validation.ts)
- [app-config.ts](file://electron/config/app-config.ts)
- [main.js](file://dist-electron/main.js)
- [preload.js](file://dist-electron/preload.js)
- [package.json](file://package.json)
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
9. [Versioning and Backward Compatibility](#versioning-and-backward-compatibility)
10. [Internal APIs for Extension Development](#internal-apis-for-extension-development)
11. [Conclusion](#conclusion)

## Introduction
This document provides a comprehensive API reference for Interview Copilot’s public interfaces. It covers:
- Public IPC handler contracts between the main and renderer processes
- Service method references for audio processing, AI integration, session management, and OCR
- Component prop interfaces and event handling patterns
- Type definitions for data models
- Error handling patterns and exception specifications
- Usage examples for common scenarios
- Versioning and backward compatibility considerations
- Internal APIs suitable for extension development

## Project Structure
The public API surface is exposed via a contextBridge-bound object in the renderer process and handled in the main process through ipcMain. Supporting services encapsulate AI, session, context, and OCR logic. Strong TypeScript types define the contracts.

```mermaid
graph TB
subgraph "Renderer"
RAPI["electronAPI<br/>Exposed via contextBridge"]
end
subgraph "Main Process"
IpcMain["ipcMain handlers"]
Services["Services<br/>Gemini, Session, Context, OCR"]
Managers["Managers<br/>Window, Tray, Shortcuts"]
end
RAPI <- --> IpcMain
IpcMain --> Services
IpcMain --> Managers
```

**Diagram sources**
- [preload.ts](file://electron/preload.ts#L3-L129)
- [main.ts](file://electron/main.ts#L124-L334)

**Section sources**
- [preload.ts](file://electron/preload.ts#L1-L130)
- [main.ts](file://electron/main.ts#L1-L335)

## Core Components
- Public API surface: electronAPI exposed in the renderer process
- IPC handlers: registered in main.ts and mapped to service methods
- Services: Gemini AI, Session, Context, OCR
- Validation utilities: input sanitization and error throwing
- Type definitions: AIAnswer, ContextData, InterviewSession, TranscriptEntry, and more

**Section sources**
- [electron.d.ts](file://src/types/electron.d.ts#L14-L82)
- [main.ts](file://electron/main.ts#L124-L334)
- [validation.ts](file://electron/utils/validation.ts#L1-L169)

## Architecture Overview
The renderer invokes electronAPI methods. The main process validates inputs, delegates to services, and emits events back to the renderer. Sessions and transcripts are persisted and auto-saved.

```mermaid
sequenceDiagram
participant Renderer as "Renderer (React)"
participant Preload as "Preload (electronAPI)"
participant Main as "Main Process (ipcMain)"
participant Gemini as "GeminiService"
participant Session as "SessionManager"
participant Context as "ContextManager"
Renderer->>Preload : electronAPI.generateAnswer(question)
Preload->>Main : ipcRenderer.invoke("ai : generate-answer", question)
Main->>Main : validateQuestionText(question)
Main->>Context : getContext()
Main->>Gemini : generateAnswer(question, context, mainWindow)
Gemini-->>Main : stream chunks + completion
Main-->>Preload : send "ai : response-chunk"/"ai : response-complete"
Preload-->>Renderer : callbacks invoked
Main->>Session : addTranscriptEntry(...) on audio updates
```

**Diagram sources**
- [preload.ts](file://electron/preload.ts#L43-L69)
- [main.ts](file://electron/main.ts#L177-L182)
- [gemini-service.ts](file://electron/services/gemini-service.ts#L102-L160)
- [session-manager.ts](file://electron/services/session-manager.ts#L208-L216)

## Detailed Component Analysis

### Public API Surface (electronAPI)
The renderer exposes a typed API via contextBridge. Methods are grouped by domain and include both synchronous-like invocations and event subscriptions.

- Window controls
  - toggleWindow(): Promise<void>
  - showWindow(): Promise<void>
  - hideWindow(): Promise<void>
  - centerWindow(): Promise<void>
  - resetWindowPosition(): Promise<void>
  - onWindowShown(callback): void
  - onWindowHidden(callback): void
  - removeWindowShownListener(): void
  - removeWindowHiddenListener(): void

- System info
  - getPlatform(): string
  - getVersion(): Promise<string>

- Audio capture
  - getAudioSources(): Promise<AudioSourceMetadata[]>
  - sendTranscriptUpdate(transcript: TranscriptEntry): void
  - getTranscriptBuffer(): Promise<TranscriptEntry[]>
  - clearTranscript(): Promise<void>

- AI APIs
  - setApiKey(apiKey: string): Promise<{ success: boolean }>
  - getApiKeyStatus(): Promise<ApiKeyStatus>
  - clearApiKey(): Promise<{ success: boolean }>
  - uploadResume(): Promise<ResumeData | null>
  - uploadJobDescription(): Promise<JobDescriptionData | null>
  - getContext(): Promise<ContextData>
  - clearContext(): Promise<{ success: boolean }>
  - generateAnswer(question: string): Promise<void>
  - clearAIHistory(): Promise<{ success: boolean }>
  - getAIHistory(): Promise<ConversationEntry[]>

- AI response listeners
  - onResponseChunk(callback: (chunk: string) => void): void
  - onResponseComplete(callback: (answer: AIAnswer) => void): void
  - onResponseError(callback: (error: { message: string }) => void): void
  - removeAIListeners(): void

- Follow-up APIs
  - generateFollowUps(question: string, answer: string): Promise<void>
  - onFollowUpsComplete(callback: (followUps: string[]) => void): void
  - onFollowUpsError(callback: (error: { message: string }) => void): void
  - removeFollowUpListeners(): void

- OCR APIs
  - startOCRSelection(): Promise<void>
  - onOCRProcessing(callback: () => void): void
  - onOCRTextExtracted(callback: (data: { text: string }) => void): void
  - onOCRCancelled(callback: () => void): void
  - onOCRError(callback: (error: { message: string }) => void): void
  - removeOCRListeners(): void

- Session APIs
  - startSession(): Promise<{ sessionId: string }>
  - endSession(): Promise<{ success: boolean; hasData: boolean }>
  - saveSession(customName?: string): Promise<{ success: boolean; sessionId: string | null }>
  - discardSession(): Promise<{ success: boolean }>
  - listSessions(): Promise<SessionMetadata[]>
  - loadSession(id: string): Promise<InterviewSession | null>
  - deleteSession(id: string): Promise<{ success: boolean }>
  - renameSession(id: string, newName: string): Promise<{ success: boolean }>
  - exportSession(id: string): Promise<string | null>
  - getCurrentSession(): Promise<{ isActive: boolean; duration: number; session: InterviewSession | null }>
  - addAnswerToSession(answer: AIAnswer): Promise<{ success: boolean }>
  - onSessionAutoSaved(callback: (data: { sessionId: string }) => void): void
  - removeSessionListeners(): void

- Language settings APIs
  - getLanguage(): Promise<SupportedLanguage>
  - setLanguage(language: SupportedLanguage): Promise<{ success: boolean }>
  - getSupportedLanguages(): Promise<LanguageConfig[]>

**Section sources**
- [electron.d.ts](file://src/types/electron.d.ts#L14-L82)
- [preload.ts](file://electron/preload.ts#L3-L129)

### IPC Handlers (Main Process)
The main process registers handlers for each electronAPI method. Handlers validate inputs, call services, and emit renderer events.

- Window control handlers
  - window:toggle, window:show, window:hide, window:center, window:reset-position

- App info
  - app:version

- Audio
  - audio:get-sources
  - audio:transcript-update (on)
  - audio:get-transcript-buffer
  - audio:clear-transcript

- AI
  - ai:set-api-key
  - ai:get-api-key-status
  - ai:clear-api-key
  - ai:upload-resume
  - ai:upload-jd
  - ai:get-context
  - ai:clear-context
  - ai:generate-answer
  - ai:clear-history
  - ai:get-history
  - ai:generate-followups

- OCR
  - ocr:start-selection

- Session
  - session:start
  - session:end
  - session:save
  - session:discard
  - session:list
  - session:load
  - session:delete
  - session:rename
  - session:export
  - session:get-current
  - session:add-answer

- Settings
  - settings:get-language
  - settings:set-language
  - settings:get-supported-languages

- Auto-update and logging
  - update:check
  - app:get-log-path

**Section sources**
- [main.ts](file://electron/main.ts#L124-L334)

### Service Method References

#### GeminiService
- initialize(apiKey: string): void
- isInitialized(): boolean
- setApiKey(apiKey: string): Promise<void>
- getApiKey(): Promise<string | null>
- hasApiKey(): Promise<boolean>
- clearApiKey(): Promise<void>
- getLanguage(): SupportedLanguage
- setLanguage(language: SupportedLanguage): void
- getSupportedLanguages(): LanguageConfig[]
- testConnection(): Promise<boolean>
- generateAnswer(question: string, context: ContextData, mainWindow: BrowserWindow | null): Promise<void>
- generateFollowUps(question: string, answer: string, context: ContextData, mainWindow: BrowserWindow | null): Promise<void>
- getConversationHistory(): ConversationEntry[]
- clearHistory(): void

Events emitted to renderer:
- ai:response-chunk (string)
- ai:response-complete (AIAnswer)
- ai:response-error (error payload)
- ai:followups-complete (string[])
- ai:followups-error (error payload)

**Section sources**
- [gemini-service.ts](file://electron/services/gemini-service.ts#L22-L215)

#### SessionManager
- setMainWindow(window: BrowserWindow | null): void
- startSession(): { sessionId: string }
- endSession(): { success: boolean; hasData: boolean }
- saveSession(customName?: string): { success: boolean; sessionId: string | null }
- discardSession(): { success: boolean }
- listSessions(): SessionMetadata[]
- loadSession(id: string): InterviewSession | null
- deleteSession(id: string): { success: boolean }
- renameSession(id: string, newName: string): { success: boolean }
- exportSession(id: string): string | null
- getCurrentSession(): InterviewSession | null
- isSessionActive(): boolean
- getSessionDuration(): number
- addTranscriptEntry(entry: TranscriptEntry): void
- addAnswer(answer: AIAnswer): void

Events emitted to renderer:
- session:auto-saved ({ sessionId: string })

**Section sources**
- [session-manager.ts](file://electron/services/session-manager.ts#L61-L327)

#### ContextManager
- uploadResume(): Promise<ResumeData | null>
- uploadJobDescription(): Promise<JobDescriptionData | null>
- getContext(): ContextData
- clearContext(): void
- hasResume(): boolean
- hasJobDescription(): boolean

**Section sources**
- [context-manager.ts](file://electron/services/context-manager.ts#L62-L265)

#### OCRService
- initialize(): Promise<void>
- processImage(imageDataURL: string): Promise<string>
- terminate(): Promise<void>

**Section sources**
- [ocr-service.ts](file://electron/services/ocr-service.ts#L3-L50)

### Data Model Interfaces

#### TranscriptEntry
- timestamp: number
- text: string
- isFinal: boolean
- isQuestion: boolean
- speaker: 'system' | 'user'

**Section sources**
- [audio.d.ts](file://src/types/audio.d.ts#L55-L61)

#### AIAnswer
- id: string
- questionText: string
- answerText: string
- timestamp: number

**Section sources**
- [ai.d.ts](file://src/types/ai.d.ts#L1-L6)

#### ConversationEntry
- question: string
- answer: string
- timestamp: number

**Section sources**
- [ai.d.ts](file://src/types/ai.d.ts#L8-L12)

#### ResumeData
- rawText: string
- fileName: string
- uploadedAt: number
- parsed: { name?: string; email?: string; skills: string[] }

**Section sources**
- [ai.d.ts](file://src/types/ai.d.ts#L14-L23)

#### JobDescriptionData
- rawText: string
- fileName: string
- uploadedAt: number
- parsed: { title?: string; company?: string; requirements: string[] }

**Section sources**
- [ai.d.ts](file://src/types/ai.d.ts#L25-L34)

#### ContextData
- resume: ResumeData | null
- jobDescription: JobDescriptionData | null

**Section sources**
- [ai.d.ts](file://src/types/ai.d.ts#L36-L39)

#### InterviewSession
- id: string
- name: string
- createdAt: number
- endedAt: number
- duration: number
- contextSnapshot: ContextSnapshot
- transcript: TranscriptEntry[]
- answers: AIAnswer[]
- questionCount: number

**Section sources**
- [session.d.ts](file://src/types/session.d.ts#L10-L20)

#### SessionMetadata
- id: string
- name: string
- createdAt: number
- duration: number
- questionCount: number
- contextSnapshot: ContextSnapshot

**Section sources**
- [session.d.ts](file://src/types/session.d.ts#L22-L29)

#### ContextSnapshot
- resumeName?: string
- jobTitle?: string
- company?: string

**Section sources**
- [session.d.ts](file://src/types/session.d.ts#L4-L8)

#### SupportedLanguage and LanguageConfig
- SupportedLanguage: 'en' | 'de' | 'fr' | 'es'
- LanguageConfig: { code; name; nativeName; aiInstruction }

**Section sources**
- [electron.d.ts](file://src/types/electron.d.ts#L5-L12)

### Error Handling Patterns and Exceptions
- Validation errors
  - ValidationError: thrown by validation utilities for invalid inputs
  - Examples: invalid API key, session ID, language code, question text, file path/name, answer object
- Service-level errors
  - GeminiService emits ai:response-error and ai:followups-error with { message: string }
  - OCRService throws on initialization or recognition failures
- IPC handler behavior
  - Handlers wrap operations with centralized error handling
  - Some handlers return structured results with success flags and messages

**Section sources**
- [validation.ts](file://electron/utils/validation.ts#L9-L169)
- [main.ts](file://electron/main.ts#L177-L189)
- [gemini-service.ts](file://electron/services/gemini-service.ts#L114-L116)
- [gemini-service.ts](file://electron/services/gemini-service.ts#L157-L158)

### Common API Usage Scenarios

- Configure AI API key
  - Renderer: setApiKey(apiKey)
  - Main: ai:set-api-key -> GeminiService.setApiKey
  - Returns: { success: boolean } (or { success: false, error: string } on validation failure)

- Upload resume and job description
  - Renderer: uploadResume(), uploadJobDescription()
  - Main: ai:upload-resume, ai:upload-jd -> ContextManager
  - Returns: ResumeData | null, JobDescriptionData | null

- Generate AI answer
  - Renderer: generateAnswer(question)
  - Main: ai:generate-answer -> GeminiService.generateAnswer
  - Events: ai:response-chunk, ai:response-complete, ai:response-error

- Manage sessions
  - Renderer: startSession(), saveSession(), listSessions(), loadSession(), deleteSession(), renameSession(), exportSession(), endSession(), getCurrentSession(), addAnswerToSession()
  - Main: session:* handlers -> SessionManager
  - Events: session:auto-saved

- Listen for OCR results
  - Renderer: startOCRSelection()
  - Main: ocr:start-selection -> OCR overlay
  - Events: ocr:processing, ocr:text-extracted, ocr:cancelled, ocr:error

- Handle window state
  - Renderer: toggleWindow(), showWindow(), hideWindow(), centerWindow(), resetWindowPosition()
  - Events: window:shown, window:hidden

**Section sources**
- [preload.ts](file://electron/preload.ts#L4-L129)
- [main.ts](file://electron/main.ts#L124-L334)
- [gemini-service.ts](file://electron/services/gemini-service.ts#L102-L160)
- [session-manager.ts](file://electron/services/session-manager.ts#L94-L181)
- [context-manager.ts](file://electron/services/context-manager.ts#L63-L114)

## Dependency Analysis
The main process orchestrates services and managers. The renderer depends on typed contracts defined in electron.d.ts.

```mermaid
graph LR
Preload["preload.ts"] --> Main["main.ts"]
Main --> Gemini["gemini-service.ts"]
Main --> Session["session-manager.ts"]
Main --> Context["context-manager.ts"]
Main --> OCR["ocr-service.ts"]
Main --> Utils["validation.ts"]
Main --> Config["app-config.ts"]
Preload --> Types["electron.d.ts"]
Types --> Audio["audio.d.ts"]
Types --> AI["ai.d.ts"]
Types --> SessionT["session.d.ts"]
```

**Diagram sources**
- [preload.ts](file://electron/preload.ts#L1-L130)
- [main.ts](file://electron/main.ts#L6-L27)
- [gemini-service.ts](file://electron/services/gemini-service.ts#L1-L218)
- [session-manager.ts](file://electron/services/session-manager.ts#L1-L330)
- [context-manager.ts](file://electron/services/context-manager.ts#L1-L268)
- [ocr-service.ts](file://electron/services/ocr-service.ts#L1-L51)
- [validation.ts](file://electron/utils/validation.ts#L1-L169)
- [app-config.ts](file://electron/config/app-config.ts#L1-L95)
- [electron.d.ts](file://src/types/electron.d.ts#L1-L91)

**Section sources**
- [main.ts](file://electron/main.ts#L6-L27)
- [preload.ts](file://electron/preload.ts#L1-L130)

## Performance Considerations
- Transcript buffering: capped size to manage memory
- Auto-save intervals: configurable for session persistence cadence
- AI streaming: incremental response delivery to renderer
- OCR worker lifecycle: lazy initialization and termination to reduce overhead

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
- API key not configured
  - Symptom: ai:response-error with message indicating missing key
  - Resolution: setApiKey(), verify getApiKeyStatus()
- Validation failures
  - Symptom: handlers return { success: false, error: string }
  - Causes: invalid question length/format, unsupported language code, malformed session IDs/names
- OCR initialization or processing errors
  - Symptom: ocr:error with message
  - Resolution: ensure proper image data URL and retry initialization

**Section sources**
- [gemini-service.ts](file://electron/services/gemini-service.ts#L114-L116)
- [validation.ts](file://electron/utils/validation.ts#L17-L38)
- [main.ts](file://electron/main.ts#L177-L189)

## Versioning and Backward Compatibility
- Application version
  - Exposed via getVersion() and app:version
- Semantic versioning
  - The project uses semantic versioning; breaking changes should increment major versions
- Backward compatibility
  - New IPC channels should be additive
  - Existing handler signatures should remain compatible; introduce new optional parameters carefully
  - Maintain stable event payloads for renderer listeners

**Section sources**
- [main.ts](file://electron/main.ts#L146-L148)
- [package.json](file://package.json#L3-L3)

## Internal APIs for Extension Development
The following internal services and utilities are available for extension development:
- GeminiService methods for AI integration
- SessionManager methods for session lifecycle and persistence
- ContextManager methods for resume/job description handling
- OCRService methods for image-to-text conversion
- Validation utilities for robust input handling
- Configuration constants for models, limits, and paths

These can be imported and used within the main process to extend functionality while maintaining consistent error handling and logging.

**Section sources**
- [gemini-service.ts](file://electron/services/gemini-service.ts#L22-L215)
- [session-manager.ts](file://electron/services/session-manager.ts#L61-L327)
- [context-manager.ts](file://electron/services/context-manager.ts#L62-L265)
- [ocr-service.ts](file://electron/services/ocr-service.ts#L3-L50)
- [validation.ts](file://electron/utils/validation.ts#L1-L169)
- [app-config.ts](file://electron/config/app-config.ts#L30-L95)

## Conclusion
Interview Copilot exposes a well-defined, strongly-typed public API via electronAPI, backed by robust IPC handlers and service-layer implementations. The architecture supports modular extension development, maintains clear error boundaries, and provides comprehensive typing for predictable integration.