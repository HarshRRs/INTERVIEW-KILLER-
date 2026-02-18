# IPC Handlers

<cite>
**Referenced Files in This Document**
- [preload.ts](file://electron/preload.ts)
- [main.ts](file://electron/main.ts)
- [error-handler.ts](file://electron/services/error-handler.ts)
- [validation.ts](file://electron/utils/validation.ts)
- [window-manager.ts](file://electron/window-manager.ts)
- [audio-sources.ts](file://electron/audio-sources.ts)
- [session-manager.ts](file://electron/services/session-manager.ts)
- [ocr-overlay.ts](file://electron/ocr-overlay.ts)
- [auto-update.ts](file://electron/services/auto-update.ts)
- [gemini-service.ts](file://electron/services/gemini-service.ts)
- [useWindowState.ts](file://src/hooks/useWindowState.ts)
- [useAIResponse.ts](file://src/hooks/useAIResponse.ts)
- [useSession.ts](file://src/hooks/useSession.ts)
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

## Introduction
This document provides comprehensive documentation for Interview Copilot’s Inter-Process Communication (IPC) handlers. It covers all main process IPC endpoints, including window controls, audio processing, AI integration, OCR functionality, session management, settings, and auto-update handlers. For each handler, we specify the channel name, parameter types, return values, and error handling patterns. We also explain the wrapIpcHandler decorator usage for validation and error wrapping, and provide practical examples of how the renderer process communicates with the main process via ipcRenderer.invoke() and ipcRenderer.on(). Finally, we document the transcript buffer system and the real-time audio processing flow, along with security considerations and input validation for each endpoint.

## Project Structure
The IPC layer is implemented in the Electron main process and exposed to the renderer via a contextBridge. The main process registers IPC handlers that validate inputs, enforce security, and delegate to service modules. The renderer exposes a typed API surface through preload.ts, which wraps ipcRenderer.invoke() and ipcRenderer.on() calls.

```mermaid
graph TB
subgraph "Renderer"
R_hooks["React Hooks<br/>useWindowState.ts<br/>useAIResponse.ts<br/>useSession.ts"]
R_preload["Preload Bridge<br/>preload.ts"]
end
subgraph "Main Process"
M_main["Main Entry<br/>main.ts"]
M_handlers["IPC Handlers<br/>registerIpcHandlers()"]
M_wrap["wrapIpcHandler()<br/>error-handler.ts"]
M_validate["Validation Utilities<br/>validation.ts"]
M_services["Services"]
M_win["Window Manager<br/>window-manager.ts"]
M_audio["Audio Sources<br/>audio-sources.ts"]
M_session["Session Manager<br/>session-manager.ts"]
M_ocr["OCR Overlay<br/>ocr-overlay.ts"]
M_ai["Gemini Service<br/>gemini-service.ts"]
M_auto["Auto Update<br/>auto-update.ts"]
end
R_hooks --> R_preload
R_preload <- --> M_wrap
R_preload <- --> M_handlers
M_handlers --> M_wrap
M_handlers --> M_validate
M_handlers --> M_win
M_handlers --> M_audio
M_handlers --> M_session
M_handlers --> M_ocr
M_handlers --> M_ai
M_handlers --> M_auto
```

**Diagram sources**
- [preload.ts](file://electron/preload.ts#L1-L130)
- [main.ts](file://electron/main.ts#L124-L334)
- [error-handler.ts](file://electron/services/error-handler.ts#L114-L130)
- [validation.ts](file://electron/utils/validation.ts#L1-L169)
- [window-manager.ts](file://electron/window-manager.ts#L1-L144)
- [audio-sources.ts](file://electron/audio-sources.ts#L1-L27)
- [session-manager.ts](file://electron/services/session-manager.ts#L1-L330)
- [ocr-overlay.ts](file://electron/ocr-overlay.ts#L1-L218)
- [gemini-service.ts](file://electron/services/gemini-service.ts#L1-L218)
- [auto-update.ts](file://electron/services/auto-update.ts#L1-L125)

**Section sources**
- [preload.ts](file://electron/preload.ts#L1-L130)
- [main.ts](file://electron/main.ts#L124-L334)

## Core Components
- Preload bridge: Exposes a typed API to renderer code, mapping high-level actions to IPC channels.
- Main process handlers: Centralized registration of IPC handlers with validation and error wrapping.
- Error handling: wrapIpcHandler decorator logs requests, measures performance, and centralizes error propagation.
- Validation utilities: Strict input validation for all IPC endpoints to prevent injection and malformed data.
- Services: Window manager, audio sources, session manager, OCR overlay, Gemini AI, and auto-update services.

**Section sources**
- [preload.ts](file://electron/preload.ts#L3-L129)
- [main.ts](file://electron/main.ts#L124-L334)
- [error-handler.ts](file://electron/services/error-handler.ts#L114-L130)
- [validation.ts](file://electron/utils/validation.ts#L1-L169)

## Architecture Overview
The renderer invokes ipcRenderer.invoke() for request-response IPC and ipcRenderer.on() for event streaming. The main process validates inputs, delegates to services, and streams AI responses back to the renderer.

```mermaid
sequenceDiagram
participant Renderer as "Renderer Hook<br/>useAIResponse.ts"
participant Preload as "Preload Bridge<br/>preload.ts"
participant Main as "Main Process<br/>main.ts"
participant AI as "Gemini Service<br/>gemini-service.ts"
Renderer->>Preload : generateAnswer(question)
Preload->>Main : ipcRenderer.invoke("ai : generate-answer", question)
Main->>Main : wrapIpcHandler("ai : generate-answer")
Main->>Main : validateQuestionText(question)
Main->>AI : generateAnswer(question, context, mainWindow)
AI-->>Main : stream chunks -> "ai : response-chunk"
Main-->>Preload : send "ai : response-chunk"
Preload-->>Renderer : onResponseChunk(chunk)
AI-->>Main : completion -> "ai : response-complete"
Main-->>Preload : send "ai : response-complete"
Preload-->>Renderer : onResponseComplete(answer)
```

**Diagram sources**
- [useAIResponse.ts](file://src/hooks/useAIResponse.ts#L36-L47)
- [preload.ts](file://electron/preload.ts#L43-L69)
- [main.ts](file://electron/main.ts#L177-L227)
- [gemini-service.ts](file://electron/services/gemini-service.ts#L102-L160)

## Detailed Component Analysis

### Window Control Handlers
- Channel: window:toggle
  - Parameters: none
  - Returns: void
  - Behavior: toggles visibility and sends window:shown/window:hidden events
  - Security: none
  - Example usage (renderer):
    - invoke: window.electronAPI.toggleWindow()
    - listeners: window.electronAPI.onWindowShown(), window.electronAPI.onWindowHidden()

- Channel: window:show
  - Parameters: none
  - Returns: void
  - Behavior: shows window and sends window:shown

- Channel: window:hide
  - Parameters: none
  - Returns: void
  - Behavior: hides window and sends window:hidden

- Channel: window:center
  - Parameters: none
  - Returns: void
  - Behavior: centers window at top-center

- Channel: window:reset-position
  - Parameters: none
  - Returns: void
  - Behavior: resets window to default top-right position

- Channel: app:version
  - Parameters: none
  - Returns: string
  - Behavior: returns app version

Security and validation: None required for window controls.

**Section sources**
- [main.ts](file://electron/main.ts#L126-L148)
- [window-manager.ts](file://electron/window-manager.ts#L81-L143)
- [preload.ts](file://electron/preload.ts#L4-L29)
- [useWindowState.ts](file://src/hooks/useWindowState.ts#L19-L36)

### Audio Processing Handlers
- Channel: audio:get-sources
  - Parameters: none
  - Returns: array of AudioSourceMetadata
  - Behavior: enumerates desktopCapturer sources

- Channel: audio:transcript-update
  - Parameters: TranscriptEntry (timestamp, text, isFinal, isQuestion, speaker)
  - Returns: void
  - Behavior: pushes to in-memory transcriptBuffer and session manager

- Channel: audio:get-transcript-buffer
  - Parameters: none
  - Returns: TranscriptEntry[]
  - Behavior: returns current buffer

- Channel: audio:clear-transcript
  - Parameters: none
  - Returns: void
  - Behavior: clears buffer

Real-time audio processing flow:
- Renderer captures audio and emits transcript updates via audio:transcript-update.
- Main process appends to transcriptBuffer and forwards to active session.
- Buffer is capped by a size bound derived from audio configuration.

```mermaid
flowchart TD
Start(["Transcript Update Received"]) --> Push["Push to transcriptBuffer"]
Push --> CapCheck{"Buffer size > threshold?"}
CapCheck --> |Yes| Shift["Shift oldest entry"]
CapCheck --> |No| Forward["Forward to session manager"]
Shift --> Forward
Forward --> End(["Done"])
```

**Diagram sources**
- [main.ts](file://electron/main.ts#L155-L175)
- [session-manager.ts](file://electron/services/session-manager.ts#L208-L216)

Security and validation:
- audio:transcript-update uses ipcMain.on (not invoke), so no return value. Input is trusted within app boundaries but still appended to buffer and session.

**Section sources**
- [main.ts](file://electron/main.ts#L150-L175)
- [audio-sources.ts](file://electron/audio-sources.ts#L9-L26)
- [session-manager.ts](file://electron/services/session-manager.ts#L208-L216)
- [preload.ts](file://electron/preload.ts#L31-L41)

### AI Integration Handlers
- Channel: ai:set-api-key
  - Parameters: apiKey: string
  - Returns: { success: boolean; error?: string }
  - Validation: validateApiKey()
  - Behavior: stores securely and initializes model

- Channel: ai:get-api-key-status
  - Parameters: none
  - Returns: { configured: boolean; valid: boolean }
  - Behavior: checks presence and connectivity

- Channel: ai:clear-api-key
  - Parameters: none
  - Returns: { success: boolean }

- Channel: ai:upload-resume
  - Parameters: none
  - Returns: upload result from context manager

- Channel: ai:upload-jd
  - Parameters: none
  - Returns: upload result from context manager

- Channel: ai:get-context
  - Parameters: none
  - Returns: context snapshot

- Channel: ai:clear-context
  - Parameters: none
  - Returns: { success: boolean }

- Channel: ai:generate-answer
  - Parameters: question: string
  - Returns: void (streamed via events)
  - Validation: validateQuestionText()
  - Streaming: "ai:response-chunk", "ai:response-complete", "ai:response-error"

- Channel: ai:clear-history
  - Parameters: none
  - Returns: { success: boolean }

- Channel: ai:get-history
  - Parameters: none
  - Returns: ConversationEntry[]

- Channel: ai:generate-followups
  - Parameters: question: string, answer: string
  - Returns: void (streamed via events)
  - Validation: validateQuestionText(); answer sanitized to string
  - Streaming: "ai:followups-complete", "ai:followups-error"

Wrap and error handling:
- All handlers wrapped with wrapIpcHandler for logging and performance metrics.
- Validation errors return structured { success: false, error } for invoke handlers.
- Streamed events are sent via mainWindow.webContents.send().

```mermaid
sequenceDiagram
participant Renderer as "Renderer Hook<br/>useAIResponse.ts"
participant Preload as "Preload Bridge<br/>preload.ts"
participant Main as "Main Process<br/>main.ts"
participant AI as "Gemini Service<br/>gemini-service.ts"
Renderer->>Preload : generateAnswer(question)
Preload->>Main : ipcRenderer.invoke("ai : generate-answer", question)
Main->>Main : wrapIpcHandler(...)
Main->>Main : validateQuestionText(question)
Main->>AI : generateAnswer(question, context, mainWindow)
AI-->>Main : stream chunks -> "ai : response-chunk"
Main-->>Preload : send "ai : response-chunk"
Preload-->>Renderer : onResponseChunk(chunk)
AI-->>Main : completion -> "ai : response-complete"
Main-->>Preload : send "ai : response-complete"
Preload-->>Renderer : onResponseComplete(answer)
```

**Diagram sources**
- [useAIResponse.ts](file://src/hooks/useAIResponse.ts#L10-L34)
- [preload.ts](file://electron/preload.ts#L43-L69)
- [main.ts](file://electron/main.ts#L177-L227)
- [gemini-service.ts](file://electron/services/gemini-service.ts#L102-L160)

Security and validation:
- validateApiKey(): length limits, character set, trim.
- validateQuestionText(): non-empty, length cap, trim.
- validateAnswer(): shape validation for answer object fields.
- Language code validation restricts supported languages.

**Section sources**
- [main.ts](file://electron/main.ts#L177-L244)
- [validation.ts](file://electron/utils/validation.ts#L16-L168)
- [gemini-service.ts](file://electron/services/gemini-service.ts#L38-L100)
- [preload.ts](file://electron/preload.ts#L43-L82)
- [useAIResponse.ts](file://src/hooks/useAIResponse.ts#L10-L34)

### OCR Functionality Handlers
- Channel: ocr:start-selection
  - Parameters: none
  - Returns: void
  - Behavior: opens OCR overlay window and listens for selection/cancel

- Events emitted to renderer:
  - ocr:processing
  - ocr:text-extracted: { text: string }
  - ocr:cancelled
  - ocr:error: { message: string }

Security and validation:
- Selection rectangles are captured client-side; main process crops screenshot and runs OCR.
- Errors are forwarded via ocr:error.

**Section sources**
- [main.ts](file://electron/main.ts#L246-L249)
- [ocr-overlay.ts](file://electron/ocr-overlay.ts#L106-L217)
- [preload.ts](file://electron/preload.ts#L84-L103)

### Session Management Handlers
- Channel: session:start
  - Parameters: none
  - Returns: { sessionId: string }

- Channel: session:end
  - Parameters: none
  - Returns: { success: boolean; hasData: boolean }

- Channel: session:save
  - Parameters: customName?: string
  - Returns: { success: boolean; sessionId: string | null }
  - Validation: validateSessionName()

- Channel: session:discard
  - Parameters: none
  - Returns: { success: boolean }

- Channel: session:list
  - Parameters: none
  - Returns: SessionMetadata[]

- Channel: session:load
  - Parameters: id: string
  - Returns: InterviewSession | null
  - Validation: validateSessionId()

- Channel: session:delete
  - Parameters: id: string
  - Returns: { success: boolean }
  - Validation: validateSessionId()

- Channel: session:rename
  - Parameters: id: string, newName: string
  - Returns: { success: boolean }
  - Validation: validateSessionId(), validateSessionName()

- Channel: session:export
  - Parameters: id: string
  - Returns: string | null
  - Validation: validateSessionId()

- Channel: session:get-current
  - Parameters: none
  - Returns: { isActive: boolean; duration: number; session: InterviewSession | null }

- Channel: session:add-answer
  - Parameters: answer: AIAnswer
  - Returns: { success: boolean }
  - Validation: validateAnswer()

- Event: session:auto-saved: { sessionId: string }

Security and validation:
- All ID/name inputs validated to prevent injection and malformed identifiers.
- Auto-save writes to persistent store and notifies renderer.

**Section sources**
- [main.ts](file://electron/main.ts#L251-L306)
- [validation.ts](file://electron/utils/validation.ts#L40-L136)
- [session-manager.ts](file://electron/services/session-manager.ts#L94-L326)
- [preload.ts](file://electron/preload.ts#L105-L123)
- [useSession.ts](file://src/hooks/useSession.ts#L67-L76)

### Settings Handlers
- Channel: settings:get-language
  - Parameters: none
  - Returns: SupportedLanguage

- Channel: settings:set-language
  - Parameters: language: string
  - Returns: { success: boolean }
  - Validation: validateLanguageCode()

- Channel: settings:get-supported-languages
  - Parameters: none
  - Returns: SupportedLanguage[]

Security and validation:
- Language code restricted to predefined list.

**Section sources**
- [main.ts](file://electron/main.ts#L308-L321)
- [validation.ts](file://electron/utils/validation.ts#L54-L66)
- [gemini-service.ts](file://electron/services/gemini-service.ts#L60-L74)

### Auto-Update Handlers
- Channel: update:check
  - Parameters: none
  - Returns: void
  - Behavior: triggers autoUpdater.checkForUpdates()
  - Events: update:checking, update:available, update:not-available, update:progress, update:downloaded, update:error

Security and validation:
- No user-provided parameters; safe to expose.

**Section sources**
- [main.ts](file://electron/main.ts#L323-L326)
- [auto-update.ts](file://electron/services/auto-update.ts#L67-L81)
- [preload.ts](file://electron/preload.ts#L1-L130)

### wrapIpcHandler Decorator Usage
- Purpose: Wrap all IPC handlers to log incoming arguments, measure latency, and propagate errors.
- Signature: wrapIpcHandler(channel, handler) returns a function that executes handler(...args) and logs IPC performance.
- Usage: Applied around every ipcMain.handle(...) and selected ipcMain.on(...) handlers.

Security and validation:
- Ensures consistent error logging and prevents uncaught exceptions from crashing the app.
- Validation utilities are invoked inside handlers to sanitize inputs.

**Section sources**
- [error-handler.ts](file://electron/services/error-handler.ts#L114-L130)
- [main.ts](file://electron/main.ts#L124-L334)
- [validation.ts](file://electron/utils/validation.ts#L1-L169)

### Renderer Communication Examples
- Request-response (invoke):
  - window.electronAPI.toggleWindow()
  - window.electronAPI.generateAnswer(question)
  - window.electronAPI.saveSession(customName)
  - window.electronAPI.getLanguage()

- Event streaming (on):
  - window.electronAPI.onResponseChunk(handler)
  - window.electronAPI.onResponseComplete(handler)
  - window.electronAPI.onSessionAutoSaved(handler)

These calls are defined in preload.ts and consumed by React hooks in the renderer.

**Section sources**
- [preload.ts](file://electron/preload.ts#L3-L129)
- [useWindowState.ts](file://src/hooks/useWindowState.ts#L19-L36)
- [useAIResponse.ts](file://src/hooks/useAIResponse.ts#L27-L34)
- [useSession.ts](file://src/hooks/useSession.ts#L67-L76)

## Dependency Analysis
```mermaid
graph LR
A["main.ts<br/>registerIpcHandlers"] --> B["error-handler.ts<br/>wrapIpcHandler"]
A --> C["validation.ts<br/>validators"]
A --> D["window-manager.ts"]
A --> E["audio-sources.ts"]
A --> F["session-manager.ts"]
A --> G["ocr-overlay.ts"]
A --> H["gemini-service.ts"]
A --> I["auto-update.ts"]
J["preload.ts"] --> A
K["useAIResponse.ts"] --> J
L["useSession.ts"] --> J
M["useWindowState.ts"] --> J
```

**Diagram sources**
- [main.ts](file://electron/main.ts#L124-L334)
- [error-handler.ts](file://electron/services/error-handler.ts#L114-L130)
- [validation.ts](file://electron/utils/validation.ts#L1-L169)
- [window-manager.ts](file://electron/window-manager.ts#L1-L144)
- [audio-sources.ts](file://electron/audio-sources.ts#L1-L27)
- [session-manager.ts](file://electron/services/session-manager.ts#L1-L330)
- [ocr-overlay.ts](file://electron/ocr-overlay.ts#L1-L218)
- [gemini-service.ts](file://electron/services/gemini-service.ts#L1-L218)
- [auto-update.ts](file://electron/services/auto-update.ts#L1-L125)
- [preload.ts](file://electron/preload.ts#L1-L130)
- [useAIResponse.ts](file://src/hooks/useAIResponse.ts#L1-L68)
- [useSession.ts](file://src/hooks/useSession.ts#L1-L130)
- [useWindowState.ts](file://src/hooks/useWindowState.ts#L1-L38)

**Section sources**
- [main.ts](file://electron/main.ts#L124-L334)
- [preload.ts](file://electron/preload.ts#L1-L130)

## Performance Considerations
- wrapIpcHandler measures IPC latency and logs performance; monitor logs for slow handlers.
- Transcript buffer is bounded by a size derived from audio configuration to avoid memory growth.
- Auto-save intervals for sessions reduce write frequency while ensuring data persistence.
- AI streaming uses generateContentStream to emit incremental chunks, minimizing perceived latency.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- API key errors: Use ai:get-api-key-status to check configuration and validity; set a valid key via ai:set-api-key.
- AI generation failures: Listen for ai:response-error; ensure model initialization succeeded and network connectivity exists.
- OCR failures: Listen for ocr:error; verify screen capture permissions and selection area.
- Session save/discard problems: Confirm session IDs and names pass validation; check auto-save notifications via session:auto-saved.
- Window visibility issues: Use window:show/hide/toggle and listen for window:shown/window:hidden.

Security and input validation highlights:
- All endpoints validate inputs; invalid parameters return structured errors for invoke handlers.
- Path traversal and file type restrictions are enforced for uploads.
- Language codes are strictly validated.

**Section sources**
- [main.ts](file://electron/main.ts#L177-L244)
- [validation.ts](file://electron/utils/validation.ts#L16-L168)
- [gemini-service.ts](file://electron/services/gemini-service.ts#L76-L100)
- [ocr-overlay.ts](file://electron/ocr-overlay.ts#L165-L217)
- [session-manager.ts](file://electron/services/session-manager.ts#L192-L206)

## Conclusion
Interview Copilot’s IPC layer is robust, secure, and well-structured. Each handler is wrapped with consistent error handling, validated with strict input sanitization, and integrated with dedicated services. The renderer-side hooks provide a clean, typed API for window controls, audio processing, AI streaming, OCR, session management, settings, and auto-updates. The transcript buffer and session managers ensure efficient real-time processing and reliable persistence.