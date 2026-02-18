# IPC Communication

<cite>
**Referenced Files in This Document**
- [electron/main.ts](file://electron/main.ts)
- [dist-electron/main.js](file://dist-electron/main.js)
- [electron/preload.ts](file://electron/preload.ts)
- [dist-electron/preload.js](file://dist-electron/preload.js)
- [electron/services/error-handler.ts](file://electron/services/error-handler.ts)
- [electron/utils/validation.ts](file://electron/utils/validation.ts)
- [electron/services/session-manager.ts](file://electron/services/session-manager.ts)
- [electron/services/gemini-service.ts](file://electron/services/gemini-service.ts)
- [electron/audio-sources.ts](file://electron/audio-sources.ts)
- [electron/ocr-overlay.ts](file://electron/ocr-overlay.ts)
- [electron/services/ocr-service.ts](file://electron/services/ocr-service.ts)
- [electron/services/logger.ts](file://electron/services/logger.ts)
- [electron/config/app-config.ts](file://electron/config/app-config.ts)
- [src/hooks/useAIResponse.ts](file://src/hooks/useAIResponse.ts)
- [src/hooks/useOCR.ts](file://src/hooks/useOCR.ts)
- [src/hooks/useAudioCapture.ts](file://src/hooks/useAudioCapture.ts)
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
This document explains the inter-process messaging (IPC) system used by Interview Copilot between the Electron main process and the renderer process. It covers bidirectional communication patterns, handler registration, message passing protocols, data validation, error handling, security considerations, performance optimization, and debugging strategies. It also documents how audio controls, AI processing requests, session management, and OCR operations are coordinated via IPC channels.

## Project Structure
The IPC system is implemented using Electron’s ipcMain and ipcRenderer with a preload bridge exposing a safe API surface to the renderer. Handlers are registered in the main process and invoked from the renderer through the exposed API.

```mermaid
graph TB
subgraph "Renderer Process"
R_API["window.electronAPI<br/>preload.ts"]
Hooks_AI["useAIResponse.ts"]
Hooks_OCR["useOCR.ts"]
Hooks_Audio["useAudioCapture.ts"]
end
subgraph "Preload Bridge"
Preload["preload.ts"]
end
subgraph "Main Process"
Main["electron/main.ts"]
Handlers["IPC Handlers<br/>registerIpcHandlers()"]
Services["Services<br/>gemini-service.ts<br/>session-manager.ts<br/>ocr-service.ts"]
Logger["logger.ts"]
ErrorHandler["error-handler.ts"]
end
R_API --> Preload
Hooks_AI --> R_API
Hooks_OCR --> R_API
Hooks_Audio --> R_API
Preload <- --> Handlers
Handlers --> Services
Handlers --> Logger
Handlers --> ErrorHandler
```

**Diagram sources**
- [electron/preload.ts](file://electron/preload.ts#L1-L130)
- [electron/main.ts](file://electron/main.ts#L124-L334)
- [electron/services/gemini-service.ts](file://electron/services/gemini-service.ts#L1-L218)
- [electron/services/session-manager.ts](file://electron/services/session-manager.ts#L1-L330)
- [electron/services/ocr-service.ts](file://electron/services/ocr-service.ts#L1-L51)
- [electron/services/logger.ts](file://electron/services/logger.ts#L1-L77)
- [electron/services/error-handler.ts](file://electron/services/error-handler.ts#L1-L131)

**Section sources**
- [electron/preload.ts](file://electron/preload.ts#L1-L130)
- [electron/main.ts](file://electron/main.ts#L124-L334)

## Core Components
- Preload bridge exposes a typed API surface to the renderer, wrapping ipcRenderer.invoke and ipcRenderer.send.
- Main process registers ipcMain.handle and ipcMain.on handlers for each feature area.
- Validation utilities sanitize and authorize inputs for IPC handlers.
- Error handling wraps handlers to log and propagate errors consistently.
- Services encapsulate AI, session, OCR, and audio logic and emit renderer events.

**Section sources**
- [electron/preload.ts](file://electron/preload.ts#L3-L129)
- [electron/main.ts](file://electron/main.ts#L124-L334)
- [electron/utils/validation.ts](file://electron/utils/validation.ts#L1-L169)
- [electron/services/error-handler.ts](file://electron/services/error-handler.ts#L113-L130)

## Architecture Overview
The renderer invokes asynchronous actions via invoke channels and receives streaming updates via on channels. The main process validates inputs, coordinates services, and emits renderer events for UI updates.

```mermaid
sequenceDiagram
participant UI as "Renderer UI"
participant API as "window.electronAPI"
participant Preload as "Preload Bridge"
participant Main as "ipcMain Handlers"
participant Svc as "Services"
UI->>API : invoke("ai : generate-answer", question)
API->>Preload : ipcRenderer.invoke("ai : generate-answer", question)
Preload->>Main : ipcMain.handle("ai : generate-answer")
Main->>Svc : geminiService.generateAnswer(question, context, mainWindow)
Svc-->>Main : stream chunks
Main-->>Preload : send "ai : response-chunk" per chunk
Preload-->>API : ipcRenderer.on("ai : response-chunk")
API-->>UI : onResponseChunk(chunk)
Svc-->>Main : completion
Main-->>Preload : send "ai : response-complete"
Preload-->>API : ipcRenderer.on("ai : response-complete")
API-->>UI : onResponseComplete(answer)
```

**Diagram sources**
- [electron/preload.ts](file://electron/preload.ts#L34-L69)
- [electron/main.ts](file://electron/main.ts#L177-L182)
- [electron/services/gemini-service.ts](file://electron/services/gemini-service.ts#L102-L160)

## Detailed Component Analysis

### Audio Controls IPC
- Renderer requests audio sources and sends transcript updates.
- Main process buffers transcripts and forwards to session manager.
- Renderer can clear the buffer and query it.

```mermaid
sequenceDiagram
participant UI as "Renderer UI"
participant API as "window.electronAPI"
participant Preload as "Preload Bridge"
participant Main as "ipcMain Handlers"
participant SM as "session-manager.ts"
UI->>API : invoke("audio : get-sources")
API->>Preload : ipcRenderer.invoke("audio : get-sources")
Preload->>Main : ipcMain.handle("audio : get-sources")
Main-->>Preload : AudioSourceMetadata[]
Preload-->>API : resolve
API-->>UI : resolve
UI->>API : send("audio : transcript-update", entry)
API->>Preload : ipcRenderer.send("audio : transcript-update", entry)
Preload->>Main : ipcMain.on("audio : transcript-update")
Main->>SM : addTranscriptEntry(entry)
Main-->>UI : no response (fire-and-forget)
UI->>API : invoke("audio : get-transcript-buffer")
API->>Preload : ipcRenderer.invoke("audio : get-transcript-buffer")
Preload->>Main : ipcMain.handle("audio : get-transcript-buffer")
Main-->>Preload : transcriptBuffer
Preload-->>API : resolve
API-->>UI : resolve
```

**Diagram sources**
- [electron/preload.ts](file://electron/preload.ts#L32-L41)
- [electron/main.ts](file://electron/main.ts#L151-L176)
- [electron/services/session-manager.ts](file://electron/services/session-manager.ts#L208-L216)
- [electron/audio-sources.ts](file://electron/audio-sources.ts#L9-L26)

**Section sources**
- [electron/preload.ts](file://electron/preload.ts#L32-L41)
- [electron/main.ts](file://electron/main.ts#L151-L176)
- [electron/audio-sources.ts](file://electron/audio-sources.ts#L9-L26)
- [electron/services/session-manager.ts](file://electron/services/session-manager.ts#L208-L216)

### AI Processing Requests IPC
- Renderer sets API key, uploads context, generates answers, and retrieves history.
- Main process validates inputs and delegates to Gemini service.
- Gemini streams response chunks and emits completion/error events.

```mermaid
sequenceDiagram
participant UI as "Renderer UI"
participant API as "window.electronAPI"
participant Preload as "Preload Bridge"
participant Main as "ipcMain Handlers"
participant GS as "gemini-service.ts"
UI->>API : invoke("ai : set-api-key", key)
API->>Preload : ipcRenderer.invoke("ai : set-api-key", key)
Preload->>Main : ipcMain.handle("ai : set-api-key")
Main->>GS : setApiKey(key)
Main-->>Preload : {success : true}
Preload-->>API : resolve
API-->>UI : resolve
UI->>API : invoke("ai : generate-answer", question)
API->>Preload : ipcRenderer.invoke("ai : generate-answer", question)
Preload->>Main : ipcMain.handle("ai : generate-answer")
Main->>GS : generateAnswer(question, context, mainWindow)
GS-->>Main : send "ai : response-chunk" (stream)
GS-->>Main : send "ai : response-complete" (final)
GS-->>Main : send "ai : response-error" (on failure)
Main-->>Preload : "ai : response-chunk"/"ai : response-complete"/"ai : response-error"
Preload-->>API : ipcRenderer.on(...)
API-->>UI : onResponseChunk/onResponseComplete/onResponseError
```

**Diagram sources**
- [electron/preload.ts](file://electron/preload.ts#L44-L69)
- [electron/main.ts](file://electron/main.ts#L177-L182)
- [electron/services/gemini-service.ts](file://electron/services/gemini-service.ts#L102-L160)

**Section sources**
- [electron/preload.ts](file://electron/preload.ts#L44-L69)
- [electron/main.ts](file://electron/main.ts#L177-L182)
- [electron/services/gemini-service.ts](file://electron/services/gemini-service.ts#L102-L160)

### Session Management Commands IPC
- Renderer starts, ends, saves, loads, renames, deletes, lists, and exports sessions.
- Main process validates IDs/names and coordinates storage via session manager.
- Session manager auto-saves periodically and notifies renderer.

```mermaid
sequenceDiagram
participant UI as "Renderer UI"
participant API as "window.electronAPI"
participant Preload as "Preload Bridge"
participant Main as "ipcMain Handlers"
participant SM as "session-manager.ts"
UI->>API : invoke("session : start")
API->>Preload : ipcRenderer.invoke("session : start")
Preload->>Main : ipcMain.handle("session : start")
Main->>SM : startSession()
Main-->>Preload : {sessionId}
Preload-->>API : resolve
API-->>UI : resolve
loop Auto-save
Main->>SM : autoSave()
SM-->>Main : persist to store
Main-->>Preload : send "session : auto-saved"
Preload-->>API : ipcRenderer.on("session : auto-saved")
API-->>UI : onSessionAutoSaved
end
UI->>API : invoke("session : save", customName?)
API->>Preload : ipcRenderer.invoke("session : save", customName?)
Preload->>Main : ipcMain.handle("session : save")
Main->>SM : saveSession(customName?)
Main-->>Preload : {success, sessionId}
Preload-->>API : resolve
API-->>UI : resolve
```

**Diagram sources**
- [electron/preload.ts](file://electron/preload.ts#L105-L123)
- [electron/main.ts](file://electron/main.ts#L251-L254)
- [electron/services/session-manager.ts](file://electron/services/session-manager.ts#L94-L118)
- [electron/services/session-manager.ts](file://electron/services/session-manager.ts#L192-L206)

**Section sources**
- [electron/preload.ts](file://electron/preload.ts#L105-L123)
- [electron/main.ts](file://electron/main.ts#L251-L254)
- [electron/services/session-manager.ts](file://electron/services/session-manager.ts#L94-L118)
- [electron/services/session-manager.ts](file://electron/services/session-manager.ts#L192-L206)

### OCR Operations IPC
- Renderer initiates OCR selection overlay.
- Main process captures screen region, crops image, and processes via OCR service.
- Renderer receives processing state and extracted text or errors.

```mermaid
sequenceDiagram
participant UI as "Renderer UI"
participant API as "window.electronAPI"
participant Preload as "Preload Bridge"
participant Main as "ipcMain Handlers"
participant Overlay as "ocr-overlay.ts"
participant OCR as "ocr-service.ts"
UI->>API : invoke("ocr : start-selection")
API->>Preload : ipcRenderer.invoke("ocr : start-selection")
Preload->>Main : ipcMain.handle("ocr : start-selection")
Main->>Overlay : startOCRSelection()
Overlay-->>Main : console.log("OCR_SELECTION : rect") or "OCR_CANCELLED"
Main-->>Preload : send "ocr : processing"
Main->>OCR : processImage(imageDataURL)
OCR-->>Main : extractedText
Main-->>Preload : send "ocr : text-extracted" or "ocr : error"
Preload-->>API : ipcRenderer.on("ocr : processing"/"ocr : text-extracted"/"ocr : error")
API-->>UI : onOCRProcessing/onOCRTextExtracted/onOCRError
```

**Diagram sources**
- [electron/preload.ts](file://electron/preload.ts#L84-L103)
- [electron/main.ts](file://electron/main.ts#L197-L200)
- [electron/ocr-overlay.ts](file://electron/ocr-overlay.ts#L106-L156)
- [electron/ocr-overlay.ts](file://electron/ocr-overlay.ts#L165-L211)
- [electron/services/ocr-service.ts](file://electron/services/ocr-service.ts#L24-L40)

**Section sources**
- [electron/preload.ts](file://electron/preload.ts#L84-L103)
- [electron/main.ts](file://electron/main.ts#L197-L200)
- [electron/ocr-overlay.ts](file://electron/ocr-overlay.ts#L106-L156)
- [electron/ocr-overlay.ts](file://electron/ocr-overlay.ts#L165-L211)
- [electron/services/ocr-service.ts](file://electron/services/ocr-service.ts#L24-L40)

### Message Schemas and Protocols
- Channel naming convention: feature:action (e.g., "ai:generate-answer", "session:start").
- Invoke channels return a Promise; on channels emit events without return values.
- Data payloads:
  - Transcript entries include timestamp, text, isFinal, isQuestion, speaker.
  - AI answer objects include id, questionText, answerText, timestamp.
  - OCR events include processing, text-extracted, cancelled, error.
  - Session commands accept optional/custom identifiers and names.
- Serialization: Electron serializes arguments automatically; avoid passing functions or circular structures.

**Section sources**
- [electron/main.ts](file://electron/main.ts#L155-L171)
- [electron/services/session-manager.ts](file://electron/services/session-manager.ts#L21-L26)
- [electron/preload.ts](file://electron/preload.ts#L56-L69)
- [electron/preload.ts](file://electron/preload.ts#L86-L103)
- [electron/preload.ts](file://electron/preload.ts#L118-L123)

### Validation and Security
- Inputs are validated before use:
  - API key length/format checks.
  - Session IDs/names sanitized and constrained.
  - Language codes restricted to supported values.
  - File paths sanitized against traversal and allowed types.
- Error handling:
  - wrapIpcHandler logs channel entry/exit and timing.
  - Global error handlers catch uncaught exceptions and renderer crashes.
- Secure storage:
  - API key stored via secure key manager; non-sensitive settings in electron-store.

**Section sources**
- [electron/utils/validation.ts](file://electron/utils/validation.ts#L16-L84)
- [electron/utils/validation.ts](file://electron/utils/validation.ts#L118-L136)
- [electron/services/error-handler.ts](file://electron/services/error-handler.ts#L113-L130)
- [electron/services/gemini-service.ts](file://electron/services/gemini-service.ts#L38-L58)

### Error Handling Strategies
- IPC wrappers:
  - wrapIpcHandler logs incoming args and measures latency.
  - Throws to propagate errors to renderer; renderer displays user-friendly messages.
- Renderer-side listeners:
  - useAIResponse listens for ai:response-error and clears state.
  - useOCR listens for ocr:error and resets UI.
- Global handlers:
  - Uncaught exceptions and unhandled rejections are logged and dialogs are shown.
  - Renderer crashes offer reload/close choices.

**Section sources**
- [electron/services/error-handler.ts](file://electron/services/error-handler.ts#L11-L44)
- [electron/services/error-handler.ts](file://electron/services/error-handler.ts#L113-L130)
- [src/hooks/useAIResponse.ts](file://src/hooks/useAIResponse.ts#L21-L25)
- [src/hooks/useOCR.ts](file://src/hooks/useOCR.ts#L35-L39)

## Dependency Analysis
```mermaid
graph LR
Preload["preload.ts"] --> Main["main.ts"]
Main --> ErrorHandler["error-handler.ts"]
Main --> Logger["logger.ts"]
Main --> Gemini["gemini-service.ts"]
Main --> SessionMgr["session-manager.ts"]
Main --> OCR["ocr-overlay.ts"]
Main --> AudioSrc["audio-sources.ts"]
OCR --> OCRService["ocr-service.ts"]
Gemini --> Logger
SessionMgr --> Logger
```

**Diagram sources**
- [electron/preload.ts](file://electron/preload.ts#L1-L130)
- [electron/main.ts](file://electron/main.ts#L1-L334)
- [electron/services/error-handler.ts](file://electron/services/error-handler.ts#L1-L131)
- [electron/services/logger.ts](file://electron/services/logger.ts#L1-L77)
- [electron/services/gemini-service.ts](file://electron/services/gemini-service.ts#L1-L218)
- [electron/services/session-manager.ts](file://electron/services/session-manager.ts#L1-L330)
- [electron/ocr-overlay.ts](file://electron/ocr-overlay.ts#L1-L218)
- [electron/audio-sources.ts](file://electron/audio-sources.ts#L1-L27)
- [electron/services/ocr-service.ts](file://electron/services/ocr-service.ts#L1-L51)

**Section sources**
- [electron/main.ts](file://electron/main.ts#L1-L334)
- [electron/preload.ts](file://electron/preload.ts#L1-L130)

## Performance Considerations
- Streaming responses:
  - AI generation streams chunks to renderer; avoid building large intermediate strings in main process.
- Buffer limits:
  - Transcript buffer capped by configuration to prevent memory growth.
- Auto-save cadence:
  - Sessions auto-save periodically; tune interval to balance responsiveness and I/O.
- Logging overhead:
  - Logger includes performance markers; keep verbose logs disabled in production.
- Worker lifecycle:
  - OCR worker is lazily initialized and terminated to reduce idle cost.

**Section sources**
- [electron/services/gemini-service.ts](file://electron/services/gemini-service.ts#L125-L133)
- [electron/config/app-config.ts](file://electron/config/app-config.ts#L37-L41)
- [electron/services/session-manager.ts](file://electron/services/session-manager.ts#L109-L114)
- [electron/services/logger.ts](file://electron/services/logger.ts#L63-L67)
- [electron/services/ocr-service.ts](file://electron/services/ocr-service.ts#L7-L22)

## Troubleshooting Guide
- Renderer cannot reach main:
  - Verify preload exposes the channel and renderer calls the correct method.
  - Check wrapIpcHandler logs for channel entry/exit and timing.
- API key errors:
  - Confirm key format and length; use ai:get-api-key-status to test connectivity.
- OCR failures:
  - Ensure overlay is closed before capture; check ocr:error events for details.
- Session not saving:
  - Confirm session has data; review auto-save interval and storage limits.
- Memory warnings:
  - Reduce transcript buffer size or increase cleanup frequency.

**Section sources**
- [electron/services/error-handler.ts](file://electron/services/error-handler.ts#L113-L130)
- [electron/services/gemini-service.ts](file://electron/services/gemini-service.ts#L114-L116)
- [electron/ocr-overlay.ts](file://electron/ocr-overlay.ts#L165-L211)
- [electron/services/session-manager.ts](file://electron/services/session-manager.ts#L192-L206)
- [electron/config/app-config.ts](file://electron/config/app-config.ts#L37-L41)

## Conclusion
Interview Copilot’s IPC system cleanly separates concerns: the preload bridge exposes a safe API, the main process validates and orchestrates services, and the renderer reacts to streaming events. Robust validation, error handling, and logging enable reliable operation. Following the documented patterns ensures consistent behavior across audio, AI, session, and OCR features while maintaining performance and security.