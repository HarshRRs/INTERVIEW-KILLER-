# Architecture Overview

<cite>
**Referenced Files in This Document**
- [electron/main.ts](file://electron/main.ts)
- [electron/preload.ts](file://electron/preload.ts)
- [src/main.tsx](file://src/main.tsx)
- [src/App.tsx](file://src/App.tsx)
- [src/components/OverlayContainer.tsx](file://src/components/OverlayContainer.tsx)
- [src/hooks/useAIResponse.ts](file://src/hooks/useAIResponse.ts)
- [electron/window-manager.ts](file://electron/window-manager.ts)
- [electron/tray.ts](file://electron/tray.ts)
- [electron/config/app-config.ts](file://electron/config/app-config.ts)
- [electron/services/gemini-service.ts](file://electron/services/gemini-service.ts)
- [electron/services/session-manager.ts](file://electron/services/session-manager.ts)
- [electron/services/context-manager.ts](file://electron/services/context-manager.ts)
- [electron/services/ocr-service.ts](file://electron/services/ocr-service.ts)
- [electron/utils/prompt-templates.ts](file://electron/utils/prompt-templates.ts)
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
9. [Conclusion](#conclusion)
10. [Appendices](#appendices)

## Introduction
This document describes the system architecture of Interview Copilot, a desktop application built with Electron and React. The system follows a dual-process architecture:
- Electron Main Process: responsible for window lifecycle, system tray, keyboard shortcuts, IPC registration, and orchestration of backend services (AI, session, context, OCR).
- React Renderer Process: hosts the overlay UI, manages user interactions, and orchestrates services via React hooks.

The application implements a service-oriented architecture with clear separation of concerns:
- Audio processing and speech recognition pipeline
- AI services powered by Google Gemini
- Session management for recording interviews
- OCR service for extracting text from screenshots
- Context management for resumes and job descriptions

Cross-cutting concerns include robust IPC communication, error handling, logging, security (including secure key storage), and performance tuning.

## Project Structure
The repository is organized into:
- electron/: Electron main process and supporting services
- src/: React renderer process and UI components
- dist/ and dist-electron/: Build outputs for production
- release/: Electron Builder artifacts

```mermaid
graph TB
subgraph "Electron Main Process"
M["electron/main.ts"]
WM["electron/window-manager.ts"]
TR["electron/tray.ts"]
CFG["electron/config/app-config.ts"]
GS["electron/services/gemini-service.ts"]
SM["electron/services/session-manager.ts"]
CM["electron/services/context-manager.ts"]
OCR["electron/services/ocr-service.ts"]
PT["electron/utils/prompt-templates.ts"]
end
subgraph "Preload Bridge"
PL["electron/preload.ts"]
end
subgraph "Renderer Process"
RMain["src/main.tsx"]
App["src/App.tsx"]
OC["src/components/OverlayContainer.tsx"]
HAI["src/hooks/useAIResponse.ts"]
end
M --> WM
M --> TR
M --> PL
M --> GS
M --> SM
M --> CM
M --> OCR
M --> PT
PL --> App
App --> OC
App --> HAI
```

**Diagram sources**
- [electron/main.ts](file://electron/main.ts#L1-L335)
- [electron/window-manager.ts](file://electron/window-manager.ts#L1-L144)
- [electron/tray.ts](file://electron/tray.ts#L1-L65)
- [electron/config/app-config.ts](file://electron/config/app-config.ts#L1-L95)
- [electron/services/gemini-service.ts](file://electron/services/gemini-service.ts#L1-L218)
- [electron/services/session-manager.ts](file://electron/services/session-manager.ts#L1-L330)
- [electron/services/context-manager.ts](file://electron/services/context-manager.ts#L1-L268)
- [electron/services/ocr-service.ts](file://electron/services/ocr-service.ts#L1-L51)
- [electron/utils/prompt-templates.ts](file://electron/utils/prompt-templates.ts#L1-L142)
- [electron/preload.ts](file://electron/preload.ts#L1-L130)
- [src/main.tsx](file://src/main.tsx#L1-L14)
- [src/App.tsx](file://src/App.tsx#L1-L226)
- [src/components/OverlayContainer.tsx](file://src/components/OverlayContainer.tsx#L1-L262)
- [src/hooks/useAIResponse.ts](file://src/hooks/useAIResponse.ts#L1-L68)

**Section sources**
- [electron/main.ts](file://electron/main.ts#L1-L335)
- [electron/preload.ts](file://electron/preload.ts#L1-L130)
- [src/main.tsx](file://src/main.tsx#L1-L14)
- [src/App.tsx](file://src/App.tsx#L1-L226)
- [src/components/OverlayContainer.tsx](file://src/components/OverlayContainer.tsx#L1-L262)
- [src/hooks/useAIResponse.ts](file://src/hooks/useAIResponse.ts#L1-L68)
- [electron/window-manager.ts](file://electron/window-manager.ts#L1-L144)
- [electron/tray.ts](file://electron/tray.ts#L1-L65)
- [electron/config/app-config.ts](file://electron/config/app-config.ts#L1-L95)
- [electron/services/gemini-service.ts](file://electron/services/gemini-service.ts#L1-L218)
- [electron/services/session-manager.ts](file://electron/services/session-manager.ts#L1-L330)
- [electron/services/context-manager.ts](file://electron/services/context-manager.ts#L1-L268)
- [electron/services/ocr-service.ts](file://electron/services/ocr-service.ts#L1-L51)
- [electron/utils/prompt-templates.ts](file://electron/utils/prompt-templates.ts#L1-L142)

## Core Components
- Electron Main Process
  - Initializes error handlers, single-instance lock, and registers IPC handlers for window control, audio, AI, OCR, session, settings, and updates.
  - Manages window lifecycle and system tray.
- Preload Bridge
  - Exposes a controlled API surface to the renderer via contextBridge, wrapping IPC invocations and event listeners.
- Renderer Process
  - React app bootstrapped in main.tsx renders App, which composes UI panels and orchestrates services via hooks.
- Services
  - GeminiService: integrates with Google Gemini, manages API keys, conversation history, streaming responses, and language preferences.
  - SessionManager: records transcripts, manages interview sessions, auto-save, LRU eviction, and exports.
  - ContextManager: handles resume/job description uploads, parsing, and secure storage.
  - OCRService: integrates Tesseract.js for image-to-text extraction with initialization and termination.
  - PromptTemplates: constructs AI prompts from context, history, and language settings.

**Section sources**
- [electron/main.ts](file://electron/main.ts#L69-L334)
- [electron/preload.ts](file://electron/preload.ts#L3-L129)
- [src/main.tsx](file://src/main.tsx#L9-L13)
- [src/App.tsx](file://src/App.tsx#L14-L223)
- [electron/services/gemini-service.ts](file://electron/services/gemini-service.ts#L22-L217)
- [electron/services/session-manager.ts](file://electron/services/session-manager.ts#L61-L329)
- [electron/services/context-manager.ts](file://electron/services/context-manager.ts#L62-L267)
- [electron/services/ocr-service.ts](file://electron/services/ocr-service.ts#L3-L50)
- [electron/utils/prompt-templates.ts](file://electron/utils/prompt-templates.ts#L27-L141)

## Architecture Overview
Interview Copilot employs a dual-process Electron architecture with a service-oriented design in the main process and a React-driven UI in the renderer.

```mermaid
graph TB
subgraph "Renderer (React)"
UI["OverlayContainer<br/>App"]
Hooks["Hooks (useAIResponse, useSession, etc.)"]
end
subgraph "Preload Bridge"
API["electronAPI<br/>(contextBridge)"]
end
subgraph "Main (Node/Electron)"
WM["Window Manager"]
TR["System Tray"]
IPC["IPC Handlers"]
Svc_Gem["GeminiService"]
Svc_Sess["SessionManager"]
Svc_Ctx["ContextManager"]
Svc_OCR["OCRService"]
Prompts["PromptTemplates"]
end
UI --> Hooks
Hooks --> API
API <- --> IPC
IPC --> Svc_Gem
IPC --> Svc_Sess
IPC --> Svc_Ctx
IPC --> Svc_OCR
Svc_Gem --> Prompts
WM --- IPC
TR --- IPC
```

**Diagram sources**
- [src/components/OverlayContainer.tsx](file://src/components/OverlayContainer.tsx#L80-L259)
- [src/App.tsx](file://src/App.tsx#L14-L223)
- [electron/preload.ts](file://electron/preload.ts#L3-L129)
- [electron/main.ts](file://electron/main.ts#L124-L334)
- [electron/window-manager.ts](file://electron/window-manager.ts#L13-L75)
- [electron/tray.ts](file://electron/tray.ts#L7-L30)
- [electron/services/gemini-service.ts](file://electron/services/gemini-service.ts#L22-L217)
- [electron/services/session-manager.ts](file://electron/services/session-manager.ts#L61-L329)
- [electron/services/context-manager.ts](file://electron/services/context-manager.ts#L62-L267)
- [electron/services/ocr-service.ts](file://electron/services/ocr-service.ts#L3-L50)
- [electron/utils/prompt-templates.ts](file://electron/utils/prompt-templates.ts#L27-L141)

## Detailed Component Analysis

### Dual-Process Architecture and IPC Patterns
- Main Process Responsibilities
  - Registers IPC handlers for window control, audio, AI, OCR, session, settings, and updates.
  - Maintains a transcript buffer and forwards entries to the active session.
  - Initializes services and passes the main BrowserWindow reference to session manager.
- Preload Bridge Responsibilities
  - Exposes a typed API surface to renderer, encapsulating invoke/send and listener registration/removal.
  - Provides listeners for AI response chunks, completion, errors, follow-ups, OCR events, and session auto-save notifications.
- Renderer Orchestration
  - App composes UI panels and reacts to state changes from hooks.
  - Hooks subscribe to preload listeners and call electronAPI methods to trigger actions in the main process.

```mermaid
sequenceDiagram
participant UI as "Renderer UI"
participant Hook as "useAIResponse"
participant PL as "Preload Bridge"
participant Main as "Main Process"
participant AI as "GeminiService"
UI->>Hook : "User triggers generateAnswer(question)"
Hook->>PL : "invoke('ai : generate-answer', question)"
PL->>Main : "ipcRenderer.invoke('ai : generate-answer')"
Main->>AI : "generateAnswer(question, context, mainWindow)"
AI-->>Main : "stream response chunks"
Main-->>PL : "send('ai : response-chunk', chunk)"
PL-->>Hook : "onResponseChunk(chunk)"
Hook-->>UI : "update currentAnswer"
AI-->>Main : "send('ai : response-complete', answer)"
Main-->>PL : "send('ai : response-complete', answer)"
PL-->>Hook : "onResponseComplete(answer)"
Hook-->>UI : "append to answerHistory"
```

**Diagram sources**
- [src/hooks/useAIResponse.ts](file://src/hooks/useAIResponse.ts#L10-L34)
- [electron/preload.ts](file://electron/preload.ts#L55-L69)
- [electron/main.ts](file://electron/main.ts#L222-L227)
- [electron/services/gemini-service.ts](file://electron/services/gemini-service.ts#L102-L160)

**Section sources**
- [electron/main.ts](file://electron/main.ts#L124-L334)
- [electron/preload.ts](file://electron/preload.ts#L3-L129)
- [src/hooks/useAIResponse.ts](file://src/hooks/useAIResponse.ts#L1-L68)

### Service-Oriented Architecture
- GeminiService
  - Manages API key lifecycle via secure key manager, initializes model, supports streaming responses, maintains conversation history, and emits response events to the renderer.
- SessionManager
  - Tracks active session, auto-saves periodically, enforces LRU limits, computes durations, and exports sessions to Markdown.
- ContextManager
  - Handles file uploads (PDF/TXT), parses content, and stores structured context snapshots.
- OCRService
  - Initializes Tesseract worker, recognizes images, and terminates worker cleanly.

```mermaid
classDiagram
class GeminiService {
+initialize(apiKey)
+setApiKey(apiKey)
+getApiKey()
+hasApiKey()
+clearApiKey()
+getLanguage()
+setLanguage(language)
+getSupportedLanguages()
+testConnection()
+generateAnswer(question, context, mainWindow)
+generateFollowUps(question, answer, context, mainWindow)
+getConversationHistory()
+clearHistory()
}
class SessionManager {
+setMainWindow(window)
+startSession()
+endSession()
+saveSession(customName)
+discardSession()
+addTranscriptEntry(entry)
+addAnswer(answer)
+getCurrentSession()
+isSessionActive()
+getSessionDuration()
+listSessions()
+loadSession(id)
+deleteSession(id)
+renameSession(id, newName)
+exportSession(id)
}
class ContextManager {
+uploadResume()
+uploadJobDescription()
+getContext()
+clearContext()
+hasResume()
+hasJobDescription()
}
class OCRService {
+initialize()
+processImage(imageDataURL)
+terminate()
}
GeminiService --> PromptTemplates : "buildPrompt/buildFollowUpPrompt"
```

**Diagram sources**
- [electron/services/gemini-service.ts](file://electron/services/gemini-service.ts#L22-L217)
- [electron/services/session-manager.ts](file://electron/services/session-manager.ts#L61-L329)
- [electron/services/context-manager.ts](file://electron/services/context-manager.ts#L62-L267)
- [electron/services/ocr-service.ts](file://electron/services/ocr-service.ts#L3-L50)
- [electron/utils/prompt-templates.ts](file://electron/utils/prompt-templates.ts#L27-L141)

**Section sources**
- [electron/services/gemini-service.ts](file://electron/services/gemini-service.ts#L1-L218)
- [electron/services/session-manager.ts](file://electron/services/session-manager.ts#L1-L330)
- [electron/services/context-manager.ts](file://electron/services/context-manager.ts#L1-L268)
- [electron/services/ocr-service.ts](file://electron/services/ocr-service.ts#L1-L51)
- [electron/utils/prompt-templates.ts](file://electron/utils/prompt-templates.ts#L1-L142)

### Component Hierarchy in the React Frontend
The React UI is composed of panels layered in an overlay container. App orchestrates hooks that communicate with the main process via the preload bridge.

```mermaid
graph TB
App["App.tsx"]
Overlay["OverlayContainer.tsx"]
Panels["Panels:<br/>GlassPanel<br/>StatusIndicator<br/>HotkeyHint<br/>AudioControls<br/>AudioVisualizer<br/>TranscriptDisplay<br/>AIAnswerPanel<br/>ContextPanel<br/>SettingsPanel<br/>OCRStatus<br/>SessionPanel<br/>SessionListPanel<br/>SessionPlayback"]
Hooks["Hooks:<br/>useAIResponse<br/>useAudioCapture<br/>useSpeechRecognition<br/>useContext<br/>useSettings<br/>useFollowUps<br/>useOCR<br/>useSession<br/>useSessionList"]
App --> Overlay
Overlay --> Panels
App --> Hooks
```

**Diagram sources**
- [src/App.tsx](file://src/App.tsx#L14-L223)
- [src/components/OverlayContainer.tsx](file://src/components/OverlayContainer.tsx#L80-L259)

**Section sources**
- [src/App.tsx](file://src/App.tsx#L1-L226)
- [src/components/OverlayContainer.tsx](file://src/components/OverlayContainer.tsx#L1-L262)

### Data Flow Through the System
- Audio Pipeline
  - Renderer captures audio and sends transcript updates to main via IPC.
  - Main buffers transcripts and forwards to active session.
- AI Pipeline
  - Renderer requests answer generation; main invokes GeminiService, streams chunks to renderer, and emits completion/error events.
- Session Pipeline
  - Renderer starts/stops sessions; main persists and auto-saves sessions, emitting auto-save notifications.
- OCR Pipeline
  - Renderer initiates OCR selection; main triggers overlay; main processes image via OCRService and emits extracted text to renderer.

```mermaid
flowchart TD
Start(["User Interaction"]) --> Capture["Audio Capture<br/>Transcript Update"]
Capture --> IPC_Audio["IPC: audio:transcript-update"]
IPC_Audio --> Buffer["Transcript Buffer<br/>and Session"]
Buffer --> Detect["Question Detection Window"]
Detect --> |Detected| AIReq["Renderer: Request Answer"]
AIReq --> IPC_AI["IPC: ai:generate-answer"]
IPC_AI --> Gemini["GeminiService<br/>Streaming Response"]
Gemini --> Chunk["ai:response-chunk"]
Gemini --> Complete["ai:response-complete"]
Chunk --> UI_Update["Renderer: Update UI"]
Complete --> History["Add to Answer History"]
History --> FollowUps["Generate Follow-ups"]
FollowUps --> IPC_FU["IPC: ai:generate-followups"]
IPC_FU --> GeminiFU["GeminiService"]
GeminiFU --> FU_Complete["ai:followups-complete"]
FU_Complete --> UI_FU["Renderer: Show Follow-ups"]
Start --> OCR["Initiate OCR Selection"]
OCR --> IPC_OCR["IPC: ocr:start-selection"]
IPC_OCR --> OCRProc["OCRService.processImage"]
OCRProc --> OCRDone["ocr:text-extracted"]
OCRDone --> UI_OCR["Renderer: Show OCR Text"]
```

**Diagram sources**
- [electron/main.ts](file://electron/main.ts#L155-L176)
- [electron/main.ts](file://electron/main.ts#L222-L244)
- [electron/preload.ts](file://electron/preload.ts#L55-L69)
- [electron/preload.ts](file://electron/preload.ts#L72-L82)
- [electron/preload.ts](file://electron/preload.ts#L84-L103)
- [electron/services/ocr-service.ts](file://electron/services/ocr-service.ts#L24-L40)
- [src/App.tsx](file://src/App.tsx#L101-L135)

**Section sources**
- [electron/main.ts](file://electron/main.ts#L150-L334)
- [electron/preload.ts](file://electron/preload.ts#L3-L129)
- [electron/services/ocr-service.ts](file://electron/services/ocr-service.ts#L1-L51)
- [src/App.tsx](file://src/App.tsx#L101-L135)

### Integration Patterns with External APIs
- Google Gemini
  - GeminiService initializes the model, validates API keys, tests connectivity, and streams responses to the renderer.
- Tesseract.js
  - OCRService initializes a worker, recognizes images, and returns extracted text.

**Section sources**
- [electron/services/gemini-service.ts](file://electron/services/gemini-service.ts#L1-L218)
- [electron/services/ocr-service.ts](file://electron/services/ocr-service.ts#L1-L51)
- [package.json](file://package.json#L34-L43)

## Dependency Analysis
- Internal Dependencies
  - Main registers IPC handlers that depend on services (GeminiService, SessionManager, ContextManager, OCRService).
  - Preload depends on main’s IPC channels and exposes them to renderer.
  - Renderer depends on hooks that depend on preload.
- External Dependencies
  - @google/generative-ai for Gemini integration
  - tesseract.js for OCR
  - electron-store for persistent storage
  - electron-log for logging
  - keytar for secure key storage

```mermaid
graph LR
Pkg["package.json deps"]
GMI["@google/generative-ai"]
TESS["tesseract.js"]
EStore["electron-store"]
ELog["electron-log"]
KTar["keytar"]
Pkg --> GMI
Pkg --> TESS
Pkg --> EStore
Pkg --> ELog
Pkg --> KTar
```

**Diagram sources**
- [package.json](file://package.json#L34-L43)

**Section sources**
- [package.json](file://package.json#L34-L43)

## Performance Considerations
- Streaming Responses
  - GeminiService streams response chunks to avoid blocking the UI and to provide real-time feedback.
- Transcript Buffering
  - Main process maintains a bounded transcript buffer to prevent memory growth during long sessions.
- Auto-Save Intervals
  - SessionManager auto-saves at configurable intervals to balance persistence and I/O overhead.
- Worker Initialization
  - OCRService initializes the Tesseract worker once and reuses it, terminating on demand to free resources.
- Window Composition and Rendering
  - Main disables GPU compositing switches and sets content protection to optimize rendering and anti-screen-sharing behavior.

**Section sources**
- [electron/services/gemini-service.ts](file://electron/services/gemini-service.ts#L125-L160)
- [electron/main.ts](file://electron/main.ts#L38-L40)
- [electron/main.ts](file://electron/main.ts#L158-L171)
- [electron/services/session-manager.ts](file://electron/services/session-manager.ts#L110-L114)
- [electron/services/ocr-service.ts](file://electron/services/ocr-service.ts#L7-L22)
- [electron/window-manager.ts](file://electron/window-manager.ts#L6-L47)

## Troubleshooting Guide
- API Key Issues
  - Use the settings panel to set/clear the Gemini API key and test connectivity. The main process validates inputs and surfaces errors via IPC.
- Audio and Transcripts
  - Verify audio sources and ensure transcript updates are being sent. The main process buffers and forwards entries to the active session.
- Session Persistence
  - Confirm auto-save events and session list updates. Use list/load/delete/rename/export operations to manage sessions.
- OCR Failures
  - Ensure OCR worker initializes successfully and that images are valid. Listen for OCR-specific events and errors.
- Logging
  - Retrieve the log path via IPC and inspect logs for detailed error traces.

**Section sources**
- [electron/main.ts](file://electron/main.ts#L177-L203)
- [electron/main.ts](file://electron/main.ts#L150-L176)
- [electron/services/session-manager.ts](file://electron/services/session-manager.ts#L236-L254)
- [electron/preload.ts](file://electron/preload.ts#L84-L103)
- [electron/main.ts](file://electron/main.ts#L328-L331)

## Conclusion
Interview Copilot’s architecture cleanly separates concerns between the Electron main process and the React renderer. The service-oriented design in the main process enables modular AI, session, context, and OCR capabilities, while the preload bridge ensures safe and predictable IPC communication. The React hooks orchestrate user interactions and integrate seamlessly with the main process services. Cross-cutting concerns such as error handling, logging, and security are addressed through dedicated services and configuration.

## Appendices

### System Boundaries and Responsibilities
- Main Process Boundary
  - Window lifecycle, system tray, keyboard shortcuts, IPC registration, and service orchestration.
- Renderer Process Boundary
  - UI composition, user interactions, and hook-driven orchestration.
- Service Layer Boundary
  - AI, session, context, and OCR services encapsulate domain logic and external integrations.

**Section sources**
- [electron/main.ts](file://electron/main.ts#L1-L335)
- [src/App.tsx](file://src/App.tsx#L1-L226)

### Infrastructure Requirements and Deployment Topology
- Runtime
  - Node.js >= 18.0.0
  - Electron runtime for desktop packaging
- Packaging
  - Electron Builder supports Windows, macOS, and Linux targets.
- External APIs
  - Google Gemini API key required for AI features.
  - Tesseract.js worker loads language packs from the configured path.

**Section sources**
- [package.json](file://package.json#L66-L68)
- [electron/config/app-config.ts](file://electron/config/app-config.ts#L77-L81)
- [electron/config/app-config.ts](file://electron/config/app-config.ts#L49-L53)
- [electron/services/gemini-service.ts](file://electron/services/gemini-service.ts#L76-L100)