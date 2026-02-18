# Troubleshooting Guide

<cite>
**Referenced Files in This Document**
- [main.ts](file://electron/main.ts)
- [preload.ts](file://electron/preload.ts)
- [gemini-service.ts](file://electron/services/gemini-service.ts)
- [session-manager.ts](file://electron/services/session-manager.ts)
- [ocr-service.ts](file://electron/services/ocr-service.ts)
- [error-handler.ts](file://electron/services/error-handler.ts)
- [logger.ts](file://electron/services/logger.ts)
- [auto-update.ts](file://electron/services/auto-update.ts)
- [app-config.ts](file://electron/config/app-config.ts)
- [audio-sources.ts](file://electron/audio-sources.ts)
- [tray.ts](file://electron/tray.ts)
- [shortcuts.ts](file://electron/shortcuts.ts)
- [AudioCaptureService.ts](file://src/services/AudioCaptureService.ts)
- [useAudioCapture.ts](file://src/hooks/useAudioCapture.ts)
- [useOCR.ts](file://src/hooks/useOCR.ts)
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
This guide helps diagnose and resolve common issues across audio capture, AI service connectivity, session management, OCR accuracy, screen capture, and system integration. It also covers logging and debugging strategies, step-by-step fixes, performance optimization tips, and support resources.

## Project Structure
The application is split into:
- Electron main process (application lifecycle, IPC, system integrations)
- Renderer process (React UI, hooks, services)
- Shared services (AI, session, OCR, logging, updates)

```mermaid
graph TB
subgraph "Renderer"
UI["React Components<br/>Hooks & Services"]
end
subgraph "Electron Main"
MAIN["main.ts"]
PRELOAD["preload.ts"]
SERVICES["Services<br/>gemini-service.ts<br/>session-manager.ts<br/>ocr-service.ts<br/>logger.ts<br/>auto-update.ts<br/>error-handler.ts"]
CONFIG["app-config.ts"]
SYS["System Integrations<br/>tray.ts<br/>shortcuts.ts<br/>audio-sources.ts"]
end
UI --> PRELOAD
PRELOAD --> MAIN
MAIN --> SERVICES
MAIN --> SYS
SERVICES --> CONFIG
```

**Diagram sources**
- [main.ts](file://electron/main.ts#L1-L335)
- [preload.ts](file://electron/preload.ts#L1-L130)
- [gemini-service.ts](file://electron/services/gemini-service.ts#L1-L218)
- [session-manager.ts](file://electron/services/session-manager.ts#L1-L330)
- [ocr-service.ts](file://electron/services/ocr-service.ts#L1-L51)
- [logger.ts](file://electron/services/logger.ts#L1-L77)
- [auto-update.ts](file://electron/services/auto-update.ts#L1-L125)
- [error-handler.ts](file://electron/services/error-handler.ts#L1-L131)
- [app-config.ts](file://electron/config/app-config.ts#L1-L95)
- [tray.ts](file://electron/tray.ts#L1-L65)
- [shortcuts.ts](file://electron/shortcuts.ts#L1-L39)
- [audio-sources.ts](file://electron/audio-sources.ts#L1-L27)

**Section sources**
- [main.ts](file://electron/main.ts#L1-L335)
- [preload.ts](file://electron/preload.ts#L1-L130)
- [app-config.ts](file://electron/config/app-config.ts#L1-L95)

## Core Components
- AI Service: Initializes the Gemini client, manages API keys, tests connectivity, and streams AI responses.
- Session Manager: Creates, saves, lists, exports, and manages interview sessions with auto-save and LRU eviction.
- OCR Service: Initializes Tesseract worker, recognizes text from images, and handles termination.
- Logger: Structured logging with file rotation and performance markers.
- Error Handler: Global error handling for crashes and IPC wrappers for robust IPC.
- Auto-Update: Checks, downloads, and installs updates with user prompts.
- System Integrations: Tray menu, global shortcuts, and audio source enumeration.

**Section sources**
- [gemini-service.ts](file://electron/services/gemini-service.ts#L22-L218)
- [session-manager.ts](file://electron/services/session-manager.ts#L61-L330)
- [ocr-service.ts](file://electron/services/ocr-service.ts#L3-L51)
- [logger.ts](file://electron/services/logger.ts#L37-L77)
- [error-handler.ts](file://electron/services/error-handler.ts#L11-L131)
- [auto-update.ts](file://electron/services/auto-update.ts#L11-L125)
- [tray.ts](file://electron/tray.ts#L7-L65)
- [shortcuts.ts](file://electron/shortcuts.ts#L9-L39)
- [audio-sources.ts](file://electron/audio-sources.ts#L9-L27)

## Architecture Overview
End-to-end flows for key features and their troubleshooting anchors:

```mermaid
sequenceDiagram
participant UI as "Renderer UI"
participant Preload as "preload.ts"
participant Main as "main.ts"
participant Gemini as "gemini-service.ts"
UI->>Preload : "invoke(ai : set-api-key)"
Preload->>Main : "ipcMain.handle('ai : set-api-key')"
Main->>Gemini : "setApiKey(key)"
Gemini-->>Main : "{success}"
Main-->>Preload : "{success}"
Preload-->>UI : "{success}"
UI->>Preload : "invoke(ai : get-api-key-status)"
Preload->>Main : "ipcMain.handle('ai : get-api-key-status')"
Main->>Gemini : "hasApiKey()"
Gemini-->>Main : "configured?"
Main->>Gemini : "testConnection()"
Gemini-->>Main : "valid?"
Main-->>Preload : "{configured, valid}"
Preload-->>UI : "{configured, valid}"
```

**Diagram sources**
- [preload.ts](file://electron/preload.ts#L44-L46)
- [main.ts](file://electron/main.ts#L178-L198)
- [gemini-service.ts](file://electron/services/gemini-service.ts#L38-L58)
- [gemini-service.ts](file://electron/services/gemini-service.ts#L76-L100)

**Section sources**
- [main.ts](file://electron/main.ts#L178-L198)
- [gemini-service.ts](file://electron/services/gemini-service.ts#L38-L100)

## Detailed Component Analysis

### Audio Capture and Microphone Access
Issues commonly involve permissions, device availability, and mixing system audio with microphone.

```mermaid
sequenceDiagram
participant UI as "useAudioCapture hook"
participant Service as "AudioCaptureService.ts"
participant Main as "main.ts"
participant Preload as "preload.ts"
UI->>Service : "startCapture(sourceId, includeMic)"
Service->>Service : "startSystemAudioCapture(sourceId)"
Service->>Service : "startMicrophoneCapture() (optional)"
Service->>Service : "createAudioGraph()"
Service-->>UI : "capture-started"
UI->>Preload : "sendTranscriptUpdate(transcript)"
Preload->>Main : "ipcMain.on('audio : transcript-update')"
Main->>Main : "transcriptBuffer.push + sessionManager.addTranscriptEntry"
```

**Diagram sources**
- [useAudioCapture.ts](file://src/hooks/useAudioCapture.ts#L31-L39)
- [AudioCaptureService.ts](file://src/services/AudioCaptureService.ts#L134-L154)
- [main.ts](file://electron/main.ts#L155-L167)
- [preload.ts](file://electron/preload.ts#L33-L41)

**Section sources**
- [AudioCaptureService.ts](file://src/services/AudioCaptureService.ts#L38-L89)
- [AudioCaptureService.ts](file://src/services/AudioCaptureService.ts#L91-L154)
- [main.ts](file://electron/main.ts#L155-L176)
- [audio-sources.ts](file://electron/audio-sources.ts#L9-L27)

### AI Service Connectivity and API Key Management
Common problems include missing keys, invalid keys, network timeouts, and streaming errors.

```mermaid
flowchart TD
Start(["Call generateAnswer"]) --> CheckInit["Is model initialized?"]
CheckInit --> |No| LoadKey["Load API key from secure store"]
LoadKey --> Init["Initialize model"]
CheckInit --> |Yes| BuildPrompt["Build prompt with context/history"]
Init --> BuildPrompt
BuildPrompt --> Stream["generateContentStream(prompt)"]
Stream --> SendChunks["Send chunks via IPC"]
Stream --> Error{"Error?"}
Error --> |Yes| LogErr["Log error and send ai:response-error"]
Error --> |No| Complete["Send ai:response-complete and update history"]
SendChunks --> Complete
```

**Diagram sources**
- [gemini-service.ts](file://electron/services/gemini-service.ts#L102-L160)

**Section sources**
- [gemini-service.ts](file://electron/services/gemini-service.ts#L76-L100)
- [gemini-service.ts](file://electron/services/gemini-service.ts#L102-L160)

### Session Management (Data Corruption, Export Failures, Playback)
Session persistence uses an internal store with auto-save and LRU eviction. Playback relies on stored transcript entries and answers.

```mermaid
flowchart TD
Start(["Session Lifecycle"]) --> StartS["startSession()"]
StartS --> AutoSave["Auto-save every 60s if transcript exists"]
AutoSave --> Save["saveSession(customName?)"]
Save --> List["listSessions()"]
List --> Load["loadSession(id)"]
Load --> Export["exportSession(id) -> Markdown"]
Load --> Discard["discardSession()"]
Save --> Evict["Evict oldest beyond maxSessions"]
Export --> End(["Done"])
Discard --> End
Evict --> End
```

**Diagram sources**
- [session-manager.ts](file://electron/services/session-manager.ts#L94-L181)
- [session-manager.ts](file://electron/services/session-manager.ts#L236-L280)
- [session-manager.ts](file://electron/services/session-manager.ts#L282-L326)

**Section sources**
- [session-manager.ts](file://electron/services/session-manager.ts#L140-L181)
- [session-manager.ts](file://electron/services/session-manager.ts#L282-L326)

### OCR Accuracy and Screen Capture
OCR uses Tesseract with a worker initialized once. Screen capture uses desktopCapturer sources.

```mermaid
sequenceDiagram
participant UI as "useOCR hook"
participant Preload as "preload.ts"
participant Main as "main.ts"
participant OCR as "ocr-service.ts"
UI->>Preload : "invoke(ocr : start-selection)"
Preload->>Main : "ipcMain.handle('ocr : start-selection')"
Main->>Main : "startOCRSelection()"
Main->>OCR : "processImage(imageDataURL)"
OCR->>OCR : "initialize() (lazy)"
OCR->>OCR : "worker.recognize()"
OCR-->>Main : "text"
Main-->>Preload : "ocr : text-extracted"
Preload-->>UI : "ocr : text-extracted"
```

**Diagram sources**
- [useOCR.ts](file://src/hooks/useOCR.ts#L51-L56)
- [preload.ts](file://electron/preload.ts#L84-L103)
- [main.ts](file://electron/main.ts#L246-L249)
- [ocr-service.ts](file://electron/services/ocr-service.ts#L24-L40)

**Section sources**
- [ocr-service.ts](file://electron/services/ocr-service.ts#L7-L47)
- [audio-sources.ts](file://electron/audio-sources.ts#L9-L27)

### System Integration (Tray, Shortcuts, Auto-Update)
- Tray: Creates icon, sets tooltip, toggles overlay visibility, and quits app.
- Shortcuts: Registers global shortcuts for overlay toggle and OCR selection.
- Auto-Update: Configures checks, downloads, and installs updates with user prompts.

```mermaid
graph LR
Tray["tray.ts"] -- "toggleWindow()" --> WM["window-manager (via main.ts)"]
Shortcuts["shortcuts.ts"] -- "register()" --> WM
AutoUpdate["auto-update.ts"] -- "check/download/install" --> UI["Renderer Notifications"]
subgraph "Main Process"
MAIN["main.ts"]
end
```

**Diagram sources**
- [tray.ts](file://electron/tray.ts#L7-L30)
- [shortcuts.ts](file://electron/shortcuts.ts#L9-L30)
- [auto-update.ts](file://electron/services/auto-update.ts#L15-L31)
- [main.ts](file://electron/main.ts#L85-L89)

**Section sources**
- [tray.ts](file://electron/tray.ts#L32-L60)
- [shortcuts.ts](file://electron/shortcuts.ts#L9-L39)
- [auto-update.ts](file://electron/services/auto-update.ts#L67-L122)

## Dependency Analysis
High-level dependencies among core services and main process:

```mermaid
graph TB
MAIN["main.ts"] --> PRELOAD["preload.ts"]
MAIN --> GEMINI["gemini-service.ts"]
MAIN --> SESSION["session-manager.ts"]
MAIN --> OCR["ocr-service.ts"]
MAIN --> LOGGER["logger.ts"]
MAIN --> ERR["error-handler.ts"]
MAIN --> AUTO["auto-update.ts"]
MAIN --> TRAY["tray.ts"]
MAIN --> SHORT["shortcuts.ts"]
MAIN --> AUDIOSRC["audio-sources.ts"]
GEMINI --> SECURE["secure-key-manager (external)"]
SESSION --> STORE["electron-store (external)"]
OCR --> TESS["tesseract.js (external)"]
AUTO --> UPDATER["electron-updater (external)"]
```

**Diagram sources**
- [main.ts](file://electron/main.ts#L1-L335)
- [gemini-service.ts](file://electron/services/gemini-service.ts#L1-L218)
- [session-manager.ts](file://electron/services/session-manager.ts#L1-L330)
- [ocr-service.ts](file://electron/services/ocr-service.ts#L1-L51)
- [logger.ts](file://electron/services/logger.ts#L1-L77)
- [error-handler.ts](file://electron/services/error-handler.ts#L1-L131)
- [auto-update.ts](file://electron/services/auto-update.ts#L1-L125)
- [tray.ts](file://electron/tray.ts#L1-L65)
- [shortcuts.ts](file://electron/shortcuts.ts#L1-L39)
- [audio-sources.ts](file://electron/audio-sources.ts#L1-L27)

**Section sources**
- [main.ts](file://electron/main.ts#L1-L335)

## Performance Considerations
- Limit conversation history length to reduce payload sizes.
- Use auto-save intervals judiciously to balance durability and disk writes.
- Monitor IPC performance using built-in performance logs.
- Avoid excessive OCR worker initialization; reuse worker where possible.
- Control audio buffer sizes to prevent memory pressure.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide

### Audio Capture and Microphone Access
Symptoms:
- No audio captured
- Microphone fails while system audio works
- Blank or low visualizer

Steps:
1. Verify permissions:
   - Ensure browser media permissions are granted.
   - Confirm desktopCapturer sources are returned.
2. Check device compatibility:
   - Use the audio source enumeration endpoint to list available sources.
3. Test microphone separately:
   - Attempt microphone-only capture to isolate issues.
4. Inspect logs:
   - Look for error events emitted by the audio capture service.

Resolution anchors:
- Audio source enumeration and error handling
  - [audio-sources.ts](file://electron/audio-sources.ts#L9-L27)
- Audio capture service error emission and fallback behavior
  - [AudioCaptureService.ts](file://src/services/AudioCaptureService.ts#L65-L88)
  - [AudioCaptureService.ts](file://src/services/AudioCaptureService.ts#L140-L146)
- Transcript pipeline and buffering
  - [main.ts](file://electron/main.ts#L155-L176)
- Hook for UI feedback
  - [useAudioCapture.ts](file://src/hooks/useAudioCapture.ts#L10-L25)

**Section sources**
- [audio-sources.ts](file://electron/audio-sources.ts#L9-L27)
- [AudioCaptureService.ts](file://src/services/AudioCaptureService.ts#L65-L88)
- [AudioCaptureService.ts](file://src/services/AudioCaptureService.ts#L140-L146)
- [main.ts](file://electron/main.ts#L155-L176)
- [useAudioCapture.ts](file://src/hooks/useAudioCapture.ts#L10-L25)

### AI Service Connectivity and API Key Configuration
Symptoms:
- “API key not configured” responses
- Connection test fails
- Streaming stops mid-response

Steps:
1. Set API key:
   - Use the validated IPC handler to store the key.
2. Validate configuration:
   - Check key presence and connectivity test.
3. Inspect logs:
   - Look for error logs around AI generation and streaming.

Resolution anchors:
- Set/clear/get API key and test connection
  - [gemini-service.ts](file://electron/services/gemini-service.ts#L38-L58)
  - [gemini-service.ts](file://electron/services/gemini-service.ts#L76-L100)
- IPC handlers for key management
  - [main.ts](file://electron/main.ts#L178-L203)
- Error propagation to UI
  - [gemini-service.ts](file://electron/services/gemini-service.ts#L155-L159)
  - [preload.ts](file://electron/preload.ts#L62-L64)

**Section sources**
- [gemini-service.ts](file://electron/services/gemini-service.ts#L38-L100)
- [main.ts](file://electron/main.ts#L178-L203)
- [preload.ts](file://electron/preload.ts#L62-L64)

### Session Management Issues (Data Corruption, Export Failures, Playback Problems)
Symptoms:
- Sessions not saving or evicted unexpectedly
- Export returns null or empty content
- Playback shows truncated transcripts

Steps:
1. Verify active session:
   - Check current session state and duration.
2. Save or discard:
   - Trigger explicit save with optional custom name.
3. Export:
   - Request export by ID and confirm content.
4. Investigate logs:
   - Look for eviction and auto-save notifications.

Resolution anchors:
- Session lifecycle and auto-save
  - [session-manager.ts](file://electron/services/session-manager.ts#L94-L181)
  - [session-manager.ts](file://electron/services/session-manager.ts#L192-L206)
- Export logic
  - [session-manager.ts](file://electron/services/session-manager.ts#L282-L326)
- IPC handlers
  - [main.ts](file://electron/main.ts#L251-L306)

**Section sources**
- [session-manager.ts](file://electron/services/session-manager.ts#L94-L181)
- [session-manager.ts](file://electron/services/session-manager.ts#L192-L206)
- [session-manager.ts](file://electron/services/session-manager.ts#L282-L326)
- [main.ts](file://electron/main.ts#L251-L306)

### OCR Accuracy and Screen Capture Problems
Symptoms:
- OCR worker fails to initialize
- Text extraction returns empty or garbled text
- Selection mode does not start

Steps:
1. Ensure OCR worker is initialized:
   - Lazy-initialize and avoid repeated initialization.
2. Validate image data:
   - Confirm image data URL is valid and recognized.
3. Check progress and error events:
   - Listen for OCR processing and error channels.

Resolution anchors:
- OCR worker lifecycle and recognition
  - [ocr-service.ts](file://electron/services/ocr-service.ts#L7-L47)
  - [ocr-service.ts](file://electron/services/ocr-service.ts#L24-L40)
- Renderer integration and event listeners
  - [useOCR.ts](file://src/hooks/useOCR.ts#L18-L49)
  - [preload.ts](file://electron/preload.ts#L84-L103)
- Screen capture sources
  - [audio-sources.ts](file://electron/audio-sources.ts#L9-L27)

**Section sources**
- [ocr-service.ts](file://electron/services/ocr-service.ts#L7-L47)
- [useOCR.ts](file://src/hooks/useOCR.ts#L18-L49)
- [preload.ts](file://electron/preload.ts#L84-L103)
- [audio-sources.ts](file://electron/audio-sources.ts#L9-L27)

### System Integration Problems (Tray, Keyboard Shortcuts, Auto-Update)
Symptoms:
- Tray menu not updating
- Global shortcuts not responding
- Auto-update not prompting

Steps:
1. Tray:
   - Recreate tray and update menu state.
2. Shortcuts:
   - Register shortcuts and verify registration status.
3. Auto-update:
   - Manually trigger update check and review logs.

Resolution anchors:
- Tray creation and menu updates
  - [tray.ts](file://electron/tray.ts#L7-L30)
  - [tray.ts](file://electron/tray.ts#L32-L60)
- Global shortcuts
  - [shortcuts.ts](file://electron/shortcuts.ts#L9-L39)
- Auto-update initialization and events
  - [auto-update.ts](file://electron/services/auto-update.ts#L15-L31)
  - [auto-update.ts](file://electron/services/auto-update.ts#L67-L122)

**Section sources**
- [tray.ts](file://electron/tray.ts#L7-L30)
- [tray.ts](file://electron/tray.ts#L32-L60)
- [shortcuts.ts](file://electron/shortcuts.ts#L9-L39)
- [auto-update.ts](file://electron/services/auto-update.ts#L15-L31)
- [auto-update.ts](file://electron/services/auto-update.ts#L67-L122)

### Logging and Debugging Strategies
- Locate logs:
  - Use the exposed log path IPC handler to share logs with support.
- Understand log levels:
  - Console vs file transports differ by environment.
- Performance markers:
  - Use performance logs for slow operations.
- Global error handling:
  - Catches uncaught exceptions and renderer crashes.

Resolution anchors:
- Log path and levels
  - [logger.ts](file://electron/services/logger.ts#L10-L25)
  - [logger.ts](file://electron/services/logger.ts#L69-L72)
- Error dialogs and crash handling
  - [error-handler.ts](file://electron/services/error-handler.ts#L11-L44)
  - [error-handler.ts](file://electron/services/error-handler.ts#L80-L100)
- IPC error wrapping
  - [error-handler.ts](file://electron/services/error-handler.ts#L114-L131)
- IPC to expose log path
  - [main.ts](file://electron/main.ts#L328-L331)

**Section sources**
- [logger.ts](file://electron/services/logger.ts#L10-L25)
- [logger.ts](file://electron/services/logger.ts#L69-L72)
- [error-handler.ts](file://electron/services/error-handler.ts#L11-L44)
- [error-handler.ts](file://electron/services/error-handler.ts#L80-L100)
- [error-handler.ts](file://electron/services/error-handler.ts#L114-L131)
- [main.ts](file://electron/main.ts#L328-L331)

### Step-by-Step Resolution Guides

- API Key Not Configured
  1. Open settings and set the API key via the validated handler.
  2. Check key status; if invalid, re-enter and test again.
  3. Restart the app if necessary.
  - Anchors:
    - [main.ts](file://electron/main.ts#L178-L203)
    - [gemini-service.ts](file://electron/services/gemini-service.ts#L76-L100)

- Microphone Access Denied
  1. Grant microphone permission in browser settings.
  2. Try microphone-only capture to confirm device health.
  3. Check logs for error events.
  - Anchors:
    - [AudioCaptureService.ts](file://src/services/AudioCaptureService.ts#L72-L89)
    - [useAudioCapture.ts](file://src/hooks/useAudioCapture.ts#L10-L25)

- Session Export Fails
  1. Ensure a session is loaded and has data.
  2. Request export by ID and inspect returned content.
  3. Clear and retry if corrupted.
  - Anchors:
    - [session-manager.ts](file://electron/services/session-manager.ts#L282-L326)
    - [main.ts](file://electron/main.ts#L289-L292)

- OCR Worker Initialization Failure
  1. Retry OCR selection; worker initializes lazily.
  2. Check OCR processing and error events.
  3. Verify image data URL validity.
  - Anchors:
    - [ocr-service.ts](file://electron/services/ocr-service.ts#L7-L22)
    - [useOCR.ts](file://src/hooks/useOCR.ts#L18-L49)

- Tray Menu Does Not Update
  1. Recreate tray and update menu state.
  2. Toggle overlay and verify visibility change.
  - Anchors:
    - [tray.ts](file://electron/tray.ts#L7-L30)
    - [tray.ts](file://electron/tray.ts#L32-L60)

- Global Shortcuts Not Responding
  1. Register shortcuts and verify registration status.
  2. Try alternative shortcut combinations.
  - Anchors:
    - [shortcuts.ts](file://electron/shortcuts.ts#L9-L39)

- Auto-Update Not Prompting
  1. Manually check for updates.
  2. Review update events and error logs.
  - Anchors:
    - [auto-update.ts](file://electron/services/auto-update.ts#L67-L81)
    - [auto-update.ts](file://electron/services/auto-update.ts#L33-L65)

**Section sources**
- [main.ts](file://electron/main.ts#L178-L203)
- [gemini-service.ts](file://electron/services/gemini-service.ts#L76-L100)
- [AudioCaptureService.ts](file://src/services/AudioCaptureService.ts#L72-L89)
- [useAudioCapture.ts](file://src/hooks/useAudioCapture.ts#L10-L25)
- [session-manager.ts](file://electron/services/session-manager.ts#L282-L326)
- [ocr-service.ts](file://electron/services/ocr-service.ts#L7-L22)
- [useOCR.ts](file://src/hooks/useOCR.ts#L18-L49)
- [tray.ts](file://electron/tray.ts#L7-L30)
- [shortcuts.ts](file://electron/shortcuts.ts#L9-L39)
- [auto-update.ts](file://electron/services/auto-update.ts#L67-L81)

### Performance Optimization Tips and Resource Management
- Reduce conversation history length to minimize payload size.
- Tune auto-save intervals to balance durability and I/O.
- Limit OCR worker lifetime and reuse where possible.
- Monitor performance logs for slow IPC operations.
- Keep audio buffers sized appropriately to avoid memory spikes.

[No sources needed since this section provides general guidance]

### Contact Information for Support and Community Resources
- Log location:
  - Use the exposed log path IPC handler to locate logs for support.
  - [logger.ts](file://electron/services/logger.ts#L69-L72)
  - [main.ts](file://electron/main.ts#L328-L331)
- Error reporting:
  - Global error handler surfaces user-friendly dialogs and logs errors.
  - [error-handler.ts](file://electron/services/error-handler.ts#L11-L44)

**Section sources**
- [logger.ts](file://electron/services/logger.ts#L69-L72)
- [main.ts](file://electron/main.ts#L328-L331)
- [error-handler.ts](file://electron/services/error-handler.ts#L11-L44)

## Conclusion
This guide consolidates actionable steps to troubleshoot audio capture, AI connectivity, session management, OCR, and system integrations. Use the provided anchors to quickly locate relevant code and logs, apply the step-by-step resolutions, and leverage performance and logging strategies for ongoing stability.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### Quick Reference: Key IPC Channels and Handlers
- Audio
  - audio:get-sources
  - audio:transcript-update
  - audio:get-transcript-buffer
  - audio:clear-transcript
- AI
  - ai:set-api-key
  - ai:get-api-key-status
  - ai:clear-api-key
  - ai:generate-answer
  - ai:generate-followups
  - ai:clear-history
  - ai:get-history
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
- Update
  - update:check
- App
  - app:get-log-path

**Section sources**
- [main.ts](file://electron/main.ts#L150-L331)
- [preload.ts](file://electron/preload.ts#L3-L129)