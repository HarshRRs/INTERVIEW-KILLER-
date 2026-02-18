# System Architecture

<cite>
**Referenced Files in This Document**
- [electron/main.ts](file://electron/main.ts)
- [dist-electron/main.js](file://dist-electron/main.js)
- [electron/preload.ts](file://electron/preload.ts)
- [electron/window-manager.ts](file://electron/window-manager.ts)
- [electron/config/app-config.ts](file://electron/config/app-config.ts)
- [electron/services/gemini-service.ts](file://electron/services/gemini-service.ts)
- [electron/services/session-manager.ts](file://electron/services/session-manager.ts)
- [electron/services/context-manager.ts](file://electron/services/context-manager.ts)
- [src/App.tsx](file://src/App.tsx)
- [src/main.tsx](file://src/main.tsx)
- [src/hooks/useAIResponse.ts](file://src/hooks/useAIResponse.ts)
- [src/hooks/useSession.ts](file://src/hooks/useSession.ts)
- [src/hooks/useOCR.ts](file://src/hooks/useOCR.ts)
- [src/components/OverlayContainer.tsx](file://src/components/OverlayContainer.tsx)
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
Interview Copilot is a desktop-first AI interview companion built with Electron and React. It follows a dual-process architecture:
- Electron main process handles system-level operations, window management, IPC orchestration, and service modules (AI, session, context, OCR).
- React renderer process manages the user interface and orchestrates services via typed hooks.

The system is service-oriented: audio processing, AI generation, session lifecycle, and OCR are implemented as independent modules that communicate through IPC. The frontend composes UI panels and delegates cross-cutting concerns to hooks that encapsulate service interactions.

## Project Structure
The repository is organized into:
- Electron main and preload scripts under electron/ and dist-electron/
- React frontend under src/
- Build and packaging configuration in package.json and related files
- Shared TypeScript types under src/types/

```mermaid
graph TB
subgraph "Electron Main Process"
M["electron/main.ts"]
WM["electron/window-manager.ts"]
PRE["electron/preload.ts"]
CFG["electron/config/app-config.ts"]
S_GEM["electron/services/gemini-service.ts"]
S_SESS["electron/services/session-manager.ts"]
S_CTX["electron/services/context-manager.ts"]
end
subgraph "Renderer Process (React)"
R_MAIN["src/main.tsx"]
APP["src/App.tsx"]
OC["src/components/OverlayContainer.tsx"]
H_AI["src/hooks/useAIResponse.ts"]
H_SESS["src/hooks/useSession.ts"]
H_OCR["src/hooks/useOCR.ts"]
end
M --> WM
M --> PRE
M --> CFG
M --> S_GEM
M --> S_SESS
M --> S_CTX
R_MAIN --> APP
APP --> OC
APP --> H_AI
APP --> H_SESS
APP --> H_OCR
PRE < --> H_AI
PRE < --> H_SESS
PRE < --> H_OCR
```

**Diagram sources**
- [electron/main.ts](file://electron/main.ts#L1-L335)
- [electron/window-manager.ts](file://electron/window-manager.ts#L1-L144)
- [electron/preload.ts](file://electron/preload.ts#L1-L130)
- [electron/config/app-config.ts](file://electron/config/app-config.ts#L1-L95)
- [electron/services/gemini-service.ts](file://electron/services/gemini-service.ts#L1-L218)
- [electron/services/session-manager.ts](file://electron/services/session-manager.ts#L1-L330)
- [electron/services/context-manager.ts](file://electron/services/context-manager.ts#L1-L268)
- [src/main.tsx](file://src/main.tsx#L1-L14)
- [src/App.tsx](file://src/App.tsx#L1-L259)
- [src/components/OverlayContainer.tsx](file://src/components/OverlayContainer.tsx#L1-L285)
- [src/hooks/useAIResponse.ts](file://src/hooks/useAIResponse.ts#L1-L68)
- [src/hooks/useSession.ts](file://src/hooks/useSession.ts#L1-L130)
- [src/hooks/useOCR.ts](file://src/hooks/useOCR.ts#L1-L72)

**Section sources**
- [electron/main.ts](file://electron/main.ts#L1-L335)
- [electron/window-manager.ts](file://electron/window-manager.ts#L1-L144)
- [electron/preload.ts](file://electron/preload.ts#L1-L130)
- [src/main.tsx](file://src/main.tsx#L1-L14)
- [src/App.tsx](file://src/App.tsx#L1-L259)

## Core Components
- Electron main process bootstrap and IPC registration
- Window manager for overlay behavior and positioning
- Preload bridge exposing safe IPC APIs to renderer
- Service modules:
  - Gemini AI service for streaming answers and follow-ups
  - Session manager for interview session lifecycle and persistence
  - Context manager for resume/job description ingestion and parsing
- Renderer entrypoint and App orchestration
- Hooks for AI, session, and OCR orchestration
- Overlay container composing UI panels

**Section sources**
- [electron/main.ts](file://electron/main.ts#L69-L119)
- [electron/window-manager.ts](file://electron/window-manager.ts#L13-L75)
- [electron/preload.ts](file://electron/preload.ts#L3-L129)
- [electron/services/gemini-service.ts](file://electron/services/gemini-service.ts#L22-L215)
- [electron/services/session-manager.ts](file://electron/services/session-manager.ts#L61-L329)
- [electron/services/context-manager.ts](file://electron/services/context-manager.ts#L62-L267)
- [src/main.tsx](file://src/main.tsx#L9-L13)
- [src/App.tsx](file://src/App.tsx#L15-L256)
- [src/hooks/useAIResponse.ts](file://src/hooks/useAIResponse.ts#L4-L67)
- [src/hooks/useSession.ts](file://src/hooks/useSession.ts#L27-L129)
- [src/hooks/useOCR.ts](file://src/hooks/useOCR.ts#L12-L71)
- [src/components/OverlayContainer.tsx](file://src/components/OverlayContainer.tsx#L83-L282)

## Architecture Overview
Interview Copilot employs a dual-process Electron architecture with a service-oriented backend and a React-driven UI.

```mermaid
graph LR
subgraph "Renderer (UI)"
UI_App["App.tsx"]
UI_Hooks["Hooks<br/>useAIResponse, useSession, useOCR"]
UI_Components["OverlayContainer + Panels"]
end
subgraph "Preload Bridge"
P_API["preload.ts exposeInMainWorld<br/>electronAPI"]
end
subgraph "Main Process"
MP_Init["main.ts<br/>registerIpcHandlers()"]
MP_Services["Services<br/>Gemini, Session, Context"]
MP_Window["window-manager.ts"]
MP_Config["app-config.ts"]
end
subgraph "External Integrations"
Ext_AI["@google/generative-ai"]
Ext_PDF["pdf-parse (optional)"]
Ext_Tesseract["tesseract.js (OCR)"]
end
UI_App --> UI_Hooks
UI_App --> UI_Components
UI_Hooks --> P_API
P_API <- --> MP_Init
MP_Init --> MP_Services
MP_Init --> MP_Window
MP_Init --> MP_Config
MP_Services --> Ext_AI
MP_Services --> Ext_PDF
MP_Services --> Ext_Tesseract
```

**Diagram sources**
- [src/App.tsx](file://src/App.tsx#L1-L259)
- [src/hooks/useAIResponse.ts](file://src/hooks/useAIResponse.ts#L1-L68)
- [src/hooks/useSession.ts](file://src/hooks/useSession.ts#L1-L130)
- [src/hooks/useOCR.ts](file://src/hooks/useOCR.ts#L1-L72)
- [src/components/OverlayContainer.tsx](file://src/components/OverlayContainer.tsx#L1-L285)
- [electron/preload.ts](file://electron/preload.ts#L1-L130)
- [electron/main.ts](file://electron/main.ts#L124-L334)
- [electron/window-manager.ts](file://electron/window-manager.ts#L1-L144)
- [electron/config/app-config.ts](file://electron/config/app-config.ts#L1-L95)
- [electron/services/gemini-service.ts](file://electron/services/gemini-service.ts#L1-L218)
- [electron/services/session-manager.ts](file://electron/services/session-manager.ts#L1-L330)
- [electron/services/context-manager.ts](file://electron/services/context-manager.ts#L1-L268)

## Detailed Component Analysis

### Dual-Process Architecture
- Main process responsibilities:
  - Single-instance lock, lifecycle hooks, window creation and visibility control
  - IPC handler registration for window controls, audio, AI, OCR, sessions, settings, updates, logging
  - Buffering audio transcripts and forwarding to active session
- Renderer process responsibilities:
  - UI composition via React components and hooks
  - Orchestration of services through typed IPC calls exposed by preload

```mermaid
sequenceDiagram
participant UI as "Renderer UI"
participant Hook as "Hook (useAIResponse)"
participant Preload as "preload.ts electronAPI"
participant Main as "main.ts IPC handlers"
participant Gemini as "gemini-service.ts"
UI->>Hook : "generateAnswer(question)"
Hook->>Preload : "invoke('ai : generate-answer', question)"
Preload->>Main : "ipcRenderer.invoke('ai : generate-answer')"
Main->>Gemini : "generateAnswer(question, context, mainWindow)"
Gemini-->>Main : "stream chunks + completion"
Main-->>Preload : "ai : response-chunk / ai : response-complete"
Preload-->>Hook : "onResponseChunk/onResponseComplete"
Hook-->>UI : "update state (currentAnswer/history)"
```

**Diagram sources**
- [src/hooks/useAIResponse.ts](file://src/hooks/useAIResponse.ts#L36-L47)
- [electron/preload.ts](file://electron/preload.ts#L51-L69)
- [electron/main.ts](file://electron/main.ts#L177-L227)
- [electron/services/gemini-service.ts](file://electron/services/gemini-service.ts#L102-L160)

**Section sources**
- [electron/main.ts](file://electron/main.ts#L69-L119)
- [electron/window-manager.ts](file://electron/window-manager.ts#L81-L105)
- [electron/preload.ts](file://electron/preload.ts#L3-L129)

### Service-Oriented Architecture
- Gemini AI Service
  - Manages API key via secure key manager, initializes model, generates streamed answers and follow-ups, maintains conversation history
  - Emits events to renderer for incremental response delivery and completion
- Session Manager
  - Tracks active interview session, auto-saves periodically, persists to storage, exports transcripts and Q&A
  - Coordinates adding transcript entries and answers during recording
- Context Manager
  - Uploads and parses resume and job description documents, stores structured context for AI prompts

```mermaid
classDiagram
class GeminiService {
+initialize(apiKey)
+setApiKey(apiKey)
+hasApiKey()
+clearApiKey()
+getLanguage()
+setLanguage(language)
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
GeminiService <.. SessionManager : "uses context"
GeminiService <.. ContextManager : "uses context"
```

**Diagram sources**
- [electron/services/gemini-service.ts](file://electron/services/gemini-service.ts#L22-L215)
- [electron/services/session-manager.ts](file://electron/services/session-manager.ts#L61-L329)
- [electron/services/context-manager.ts](file://electron/services/context-manager.ts#L62-L267)

**Section sources**
- [electron/services/gemini-service.ts](file://electron/services/gemini-service.ts#L22-L215)
- [electron/services/session-manager.ts](file://electron/services/session-manager.ts#L61-L329)
- [electron/services/context-manager.ts](file://electron/services/context-manager.ts#L62-L267)

### Component Hierarchy in the React Frontend
- App orchestrates hooks and passes props to OverlayContainer
- OverlayContainer composes panels: Session, Transcript, AI Answer, Context, Settings, Audio Controls, Audio Visualizer, OCR Status
- Hooks encapsulate IPC interactions and local state transitions

```mermaid
graph TB
A["App.tsx"]
OC["OverlayContainer.tsx"]
SESS["SessionPanel"]
LIST["SessionListPanel"]
PLAY["SessionPlayback"]
CTX["ContextPanel"]
AUD["AudioControls"]
VIS["AudioVisualizer"]
TR["TranscriptDisplay"]
AI["AIAnswerPanel"]
SET["SettingsPanel"]
OCR["OCRStatus"]
A --> OC
OC --> SESS
OC --> LIST
OC --> PLAY
OC --> CTX
OC --> AUD
OC --> VIS
OC --> TR
OC --> AI
OC --> SET
OC --> OCR
```

**Diagram sources**
- [src/App.tsx](file://src/App.tsx#L176-L255)
- [src/components/OverlayContainer.tsx](file://src/components/OverlayContainer.tsx#L83-L282)

**Section sources**
- [src/App.tsx](file://src/App.tsx#L15-L256)
- [src/components/OverlayContainer.tsx](file://src/components/OverlayContainer.tsx#L83-L282)

### Data Flow and Integration Patterns
- Audio pipeline:
  - Renderer captures audio and emits transcript updates
  - Main process buffers transcripts and forwards to active session
- AI pipeline:
  - Renderer triggers answer generation via hook -> preload -> main -> service
  - Service streams response chunks to renderer, then emits completion
- Session pipeline:
  - Renderer starts/stops sessions; main persists and auto-saves
- OCR pipeline:
  - Renderer initiates selection; main coordinates overlay; service emits extracted text

```mermaid
flowchart TD
Start(["User Action"]) --> Capture["Renderer: Audio Capture"]
Capture --> SendTranscript["IPC: audio:transcript-update"]
SendTranscript --> Buffer["Main: transcriptBuffer + sessionManager.addTranscriptEntry"]
Buffer --> DetectQ{"New Final Question?"}
DetectQ --> |Yes| TriggerAI["Generate Answer"]
DetectQ --> |No| Wait["Wait for next update"]
TriggerAI --> AIInvoke["Hook -> Preload -> Main -> GeminiService"]
AIInvoke --> Stream["Stream chunks to UI"]
Stream --> Complete["Completion event"]
Complete --> SaveAnswer["Add to session via addAnswer"]
SaveAnswer --> End(["UI Updated"])
```

**Diagram sources**
- [electron/main.ts](file://electron/main.ts#L155-L171)
- [electron/services/session-manager.ts](file://electron/services/session-manager.ts#L208-L221)
- [src/hooks/useAIResponse.ts](file://src/hooks/useAIResponse.ts#L10-L34)
- [electron/services/gemini-service.ts](file://electron/services/gemini-service.ts#L102-L160)
- [src/hooks/useSession.ts](file://src/hooks/useSession.ts#L113-L117)

**Section sources**
- [electron/main.ts](file://electron/main.ts#L155-L171)
- [electron/services/session-manager.ts](file://electron/services/session-manager.ts#L208-L221)
- [src/hooks/useAIResponse.ts](file://src/hooks/useAIResponse.ts#L10-L34)
- [electron/services/gemini-service.ts](file://electron/services/gemini-service.ts#L102-L160)
- [src/hooks/useSession.ts](file://src/hooks/useSession.ts#L113-L117)

### Technical Decisions, Trade-offs, and Constraints
- Electron single-instance lock prevents duplicate instances, ensuring consistent state
- Preload bridge exposes only necessary IPC methods, reducing attack surface while enabling UI-to-main communication
- Window always-on-top and content protection support stealth overlay behavior
- Streaming AI responses improve perceived responsiveness; main buffers transcripts to bound memory usage
- Auto-save intervals balance persistence against write frequency
- Optional PDF parsing allows graceful degradation when pdf-parse is unavailable
- Sandboxed preferences and context isolation configured for security posture

**Section sources**
- [electron/main.ts](file://electron/main.ts#L43-L48)
- [electron/preload.ts](file://electron/preload.ts#L1-L130)
- [electron/window-manager.ts](file://electron/window-manager.ts#L19-L41)
- [electron/main.ts](file://electron/main.ts#L158-L161)
- [electron/services/session-manager.ts](file://electron/services/session-manager.ts#L110-L114)
- [electron/services/context-manager.ts](file://electron/services/context-manager.ts#L17-L27)

## Dependency Analysis
- Runtime dependencies include Electron, React, Gemini SDK, Tesseract.js, pdf-parse, and Electron Store
- Build-time dependencies include Vite, TypeScript, ESLint, Vitest, and Electron Builder
- Node engine requirement is >= 18

```mermaid
graph TB
D["package.json"]
E["Electron"]
R["React"]
G["Google Generative AI"]
T["Tesseract.js"]
P["pdf-parse"]
S["electron-store"]
U["electron-updater"]
L["electron-log"]
K["keytar"]
D --> E
D --> R
D --> G
D --> T
D --> P
D --> S
D --> U
D --> L
D --> K
```

**Diagram sources**
- [package.json](file://package.json#L33-L68)

**Section sources**
- [package.json](file://package.json#L1-L69)

## Performance Considerations
- Transcript buffer size and session auto-save intervals bound memory and disk usage
- Streaming AI responses reduce latency and enable incremental rendering
- Window content protection and anti-screen-sharing help maintain confidentiality
- Optional PDF parsing avoids blocking UI when parsing is unavailable

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
- API key configuration and validation:
  - Use dedicated IPC endpoints to set/clear/get API key status
  - Test connection endpoint validates availability and responsiveness
- Session persistence:
  - Verify auto-save triggers and persisted session count does not exceed configured limits
  - Export sessions for manual inspection
- OCR extraction:
  - Confirm OCR selection flow and listener cleanup
  - Validate extracted text presence and error propagation
- Window visibility and overlay behavior:
  - Toggle window and verify mouse events handling and content protection

**Section sources**
- [electron/main.ts](file://electron/main.ts#L177-L203)
- [electron/main.ts](file://electron/main.ts#L205-L211)
- [electron/main.ts](file://electron/main.ts#L246-L249)
- [electron/main.ts](file://electron/main.ts#L126-L144)
- [electron/services/gemini-service.ts](file://electron/services/gemini-service.ts#L76-L100)
- [electron/services/session-manager.ts](file://electron/services/session-manager.ts#L192-L206)
- [src/hooks/useOCR.ts](file://src/hooks/useOCR.ts#L18-L49)

## Conclusion
Interview Copilot’s architecture cleanly separates concerns between the Electron main process and React renderer. Services encapsulate AI, session, and context responsibilities behind IPC, while hooks orchestrate UI behavior. The design supports stealth overlay operation, responsive AI streaming, and robust session lifecycle management, with clear extension points for future enhancements.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### System Boundaries and Responsibilities
- Main process boundary:
  - Window management, IPC registration, service coordination, system integrations
- Renderer boundary:
  - UI composition, user interactions, hook orchestration, event handling
- Service boundary:
  - AI generation, session persistence, context ingestion, OCR selection

**Section sources**
- [electron/main.ts](file://electron/main.ts#L124-L334)
- [src/App.tsx](file://src/App.tsx#L15-L256)
- [electron/services/gemini-service.ts](file://electron/services/gemini-service.ts#L22-L215)
- [electron/services/session-manager.ts](file://electron/services/session-manager.ts#L61-L329)
- [electron/services/context-manager.ts](file://electron/services/context-manager.ts#L62-L267)