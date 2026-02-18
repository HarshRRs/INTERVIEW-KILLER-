# Session Management

<cite>
**Referenced Files in This Document**
- [session-manager.ts](file://electron/services/session-manager.ts)
- [session-manager.js](file://dist-electron/services/session-manager.js)
- [session.d.ts](file://src/types/session.d.ts)
- [audio.d.ts](file://src/types/audio.d.ts)
- [ai.d.ts](file://src/types/ai.d.ts)
- [SessionPanel.tsx](file://src/components/SessionPanel.tsx)
- [SessionListPanel.tsx](file://src/components/SessionListPanel.tsx)
- [SessionPlayback.tsx](file://src/components/SessionPlayback.tsx)
- [useSession.ts](file://src/hooks/useSession.ts)
- [useSessionList.ts](file://src/hooks/useSessionList.ts)
- [app-config.ts](file://electron/config/app-config.ts)
- [preload.ts](file://electron/preload.ts)
- [preload.js](file://dist-electron/preload.js)
- [main.ts](file://electron/main.ts)
- [validation.ts](file://electron/utils/validation.ts)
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
This document explains the session management system for recording, storing, reviewing, and exporting interview sessions. It covers the end-to-end lifecycle from automatic session creation through real-time transcript accumulation to persistent storage and export. It documents the SessionManager service, session panel components for selection and playback, the session list panel for browsing and organizing sessions, the playback system for reviewing past interviews, and export capabilities. It also addresses persistence, limits, and data integrity, along with practical workflows and best practices.

## Project Structure
The session management system spans three layers:
- Electron main process: session lifecycle orchestration, persistence, and IPC handlers
- Preload bridge: safe exposure of session APIs to the renderer
- Renderer React components and hooks: UI, user interactions, and state

```mermaid
graph TB
subgraph "Renderer (React)"
SP["SessionPanel.tsx"]
SLP["SessionListPanel.tsx"]
SPP["SessionPlayback.tsx"]
US["useSession.ts"]
USL["useSessionList.ts"]
end
subgraph "Preload Bridge"
PRE["preload.ts<br/>preload.js"]
end
subgraph "Main Process (Electron)"
MM["main.ts"]
SM["session-manager.ts<br/>session-manager.js"]
CFG["app-config.ts"]
VAL["validation.ts"]
end
SP --> US
SLP --> USL
SPP --> USL
US --> PRE
USL --> PRE
PRE <- --> MM
MM --> SM
SM --> CFG
MM --> VAL
```

**Diagram sources**
- [SessionPanel.tsx](file://src/components/SessionPanel.tsx#L1-L92)
- [SessionListPanel.tsx](file://src/components/SessionListPanel.tsx#L1-L174)
- [SessionPlayback.tsx](file://src/components/SessionPlayback.tsx#L1-L139)
- [useSession.ts](file://src/hooks/useSession.ts#L1-L130)
- [useSessionList.ts](file://src/hooks/useSessionList.ts#L1-L92)
- [preload.ts](file://electron/preload.ts#L1-L130)
- [preload.js](file://dist-electron/preload.js#L1-L114)
- [main.ts](file://electron/main.ts#L1-L335)
- [session-manager.ts](file://electron/services/session-manager.ts#L1-L330)
- [session-manager.js](file://dist-electron/services/session-manager.js#L1-L237)
- [app-config.ts](file://electron/config/app-config.ts#L1-L95)
- [validation.ts](file://electron/utils/validation.ts#L1-L169)

**Section sources**
- [session-manager.ts](file://electron/services/session-manager.ts#L1-L330)
- [session-manager.js](file://dist-electron/services/session-manager.js#L1-L237)
- [app-config.ts](file://electron/config/app-config.ts#L43-L47)
- [preload.ts](file://electron/preload.ts#L105-L123)
- [preload.js](file://dist-electron/preload.js#L91-L113)
- [main.ts](file://electron/main.ts#L251-L306)
- [validation.ts](file://electron/utils/validation.ts#L40-L52)

## Core Components
- SessionManager (main process): Creates, updates, persists, lists, loads, renames, deletes, and exports sessions. Maintains an in-memory active session and auto-saves periodically. Enforces a maximum number of stored sessions (LRU eviction).
- Types: Strongly typed session data, transcript entries, and AI answers.
- Renderer hooks: useSession and useSessionList coordinate UI actions with the main process via IPC.
- UI panels: SessionPanel for starting/stopping sessions, SessionListPanel for browsing and managing sessions, SessionPlayback for reviewing transcripts and Q&A.

**Section sources**
- [session-manager.ts](file://electron/services/session-manager.ts#L61-L330)
- [session.d.ts](file://src/types/session.d.ts#L4-L29)
- [audio.d.ts](file://src/types/audio.d.ts#L55-L61)
- [ai.d.ts](file://src/types/ai.d.ts#L1-L6)
- [useSession.ts](file://src/hooks/useSession.ts#L27-L129)
- [useSessionList.ts](file://src/hooks/useSessionList.ts#L17-L91)
- [SessionPanel.tsx](file://src/components/SessionPanel.tsx#L13-L91)
- [SessionListPanel.tsx](file://src/components/SessionListPanel.tsx#L40-L173)
- [SessionPlayback.tsx](file://src/components/SessionPlayback.tsx#L32-L138)

## Architecture Overview
The session lifecycle is driven by the main process SessionManager and coordinated through IPC. The renderer invokes session actions via the preload bridge, which forwards to main process handlers. Session data is persisted locally using electron-store with LRU eviction.

```mermaid
sequenceDiagram
participant UI as "SessionPanel.tsx"
participant Hook as "useSession.ts"
participant Bridge as "preload.ts"
participant Main as "main.ts"
participant SM as "session-manager.ts"
participant Store as "electron-store"
UI->>Hook : "Start session"
Hook->>Bridge : "startSession()"
Bridge->>Main : "ipc invoke 'session : start'"
Main->>SM : "startSession()"
SM-->>Main : "{ sessionId }"
Main-->>Bridge : "{ sessionId }"
Bridge-->>Hook : "{ sessionId }"
Hook-->>UI : "isActive=true, startTime set"
Note over Main,SM : "Transcript updates arrive via 'audio : transcript-update'"
Main->>SM : "addTranscriptEntry(entry)"
loop "Auto-save interval"
SM->>Store : "persist current session"
SM-->>Bridge : "send 'session : auto-saved'"
Bridge-->>Hook : "onSessionAutoSaved()"
end
UI->>Hook : "End session"
Hook->>Bridge : "endSession()"
Bridge->>Main : "ipc invoke 'session : end'"
Main->>SM : "endSession()"
SM-->>Main : "{ hasData }"
Main-->>Bridge : "{ hasData }"
Bridge-->>Hook : "{ hasData }"
Hook-->>UI : "prompt save or discard"
UI->>Hook : "Save session (optional name)"
Hook->>Bridge : "saveSession(name?)"
Bridge->>Main : "ipc invoke 'session : save'(name?)"
Main->>SM : "saveSession(name?)"
SM->>Store : "set('sessions', ...)"
SM-->>Main : "{ success, sessionId }"
Main-->>Bridge : "{ success, sessionId }"
Bridge-->>Hook : "{ success, sessionId }"
Hook-->>UI : "reset UI state"
```

**Diagram sources**
- [SessionPanel.tsx](file://src/components/SessionPanel.tsx#L24-L45)
- [useSession.ts](file://src/hooks/useSession.ts#L78-L111)
- [preload.ts](file://electron/preload.ts#L105-L117)
- [main.ts](file://electron/main.ts#L251-L306)
- [session-manager.ts](file://electron/services/session-manager.ts#L94-L181)

## Detailed Component Analysis

### SessionManager Service
Responsibilities:
- Create and manage an active session with generated identifiers and names
- Accumulate transcript entries and AI answers
- Track question count and duration
- Persist sessions to electron-store with LRU eviction
- Provide listing, loading, renaming, deletion, and export
- Auto-save active sessions at intervals and notify renderer

Key behaviors:
- Active session lifecycle: startSession, endSession, discardSession
- Persistence: saveSession with optional custom name; listSessions, loadSession, deleteSession, renameSession
- Export: exportSession produces a plain text representation
- Auto-save: periodic updates of duration and partial persistence; emits IPC event to renderer

```mermaid
classDiagram
class SessionManager {
-currentSession : InterviewSession
-autoSaveInterval : Timeout
-mainWindow : BrowserWindow
+setMainWindow(window)
+startSession() object
+endSession() object
+saveSession(customName) object
+discardSession() object
+addTranscriptEntry(entry) void
+addAnswer(answer) void
+getCurrentSession() InterviewSession
+isSessionActive() boolean
+getSessionDuration() number
+listSessions() SessionMetadata[]
+loadSession(id) InterviewSession
+deleteSession(id) object
+renameSession(id, newName) object
+exportSession(id) string
-autoSave() void
-generateId() string
-generateName() string
-getContextSnapshot() ContextSnapshot
}
class InterviewSession {
+string id
+string name
+number createdAt
+number endedAt
+number duration
+ContextSnapshot contextSnapshot
+TranscriptEntry[] transcript
+AIAnswer[] answers
+number questionCount
}
class ContextSnapshot {
+string resumeName
+string jobTitle
+string company
}
class TranscriptEntry {
+number timestamp
+string text
+boolean isFinal
+boolean isQuestion
+string speaker
}
class AIAnswer {
+string id
+string questionText
+string answerText
+number timestamp
}
SessionManager --> InterviewSession : "manages"
InterviewSession --> TranscriptEntry : "contains"
InterviewSession --> AIAnswer : "contains"
SessionManager --> ContextSnapshot : "captures"
```

**Diagram sources**
- [session-manager.ts](file://electron/services/session-manager.ts#L61-L330)
- [session.d.ts](file://src/types/session.d.ts#L10-L29)
- [audio.d.ts](file://src/types/audio.d.ts#L55-L61)
- [ai.d.ts](file://src/types/ai.d.ts#L1-L6)

**Section sources**
- [session-manager.ts](file://electron/services/session-manager.ts#L94-L181)
- [session-manager.ts](file://electron/services/session-manager.ts#L192-L206)
- [session-manager.ts](file://electron/services/session-manager.ts#L236-L280)
- [session-manager.ts](file://electron/services/session-manager.ts#L282-L326)
- [app-config.ts](file://electron/config/app-config.ts#L43-L47)

### Session Panel (Recorder Controls)
The SessionPanel component renders recording state, a timer, and controls to start/stop sessions. It prompts for a save dialog when ending a session with data and supports discarding.

```mermaid
flowchart TD
Start(["Render SessionPanel"]) --> IsActive{"isActive?"}
IsActive --> |No| ShowStart["Show Start button"]
ShowStart --> OnStart["onClick -> startSession()"]
OnStart --> UpdateState["Set isActive=true, startTime=now"]
IsActive --> |Yes| ShowRec["Show REC + formattedDuration + Stop"]
ShowRec --> OnStop["onClick -> endSession()"]
OnStop --> HasData{"hasData?"}
HasData --> |Yes| ShowSave["Open Save Dialog"]
HasData --> |No| Discard["discardSession()"]
ShowSave --> SaveOrDiscard{"Save or Discard?"}
SaveOrDiscard --> |Save| Save["saveSession(name?)"]
SaveOrDiscard --> |Discard| Discard
Save --> ResetState["Reset UI state"]
Discard --> ResetState
```

**Diagram sources**
- [SessionPanel.tsx](file://src/components/SessionPanel.tsx#L13-L91)
- [useSession.ts](file://src/hooks/useSession.ts#L78-L111)

**Section sources**
- [SessionPanel.tsx](file://src/components/SessionPanel.tsx#L13-L91)
- [useSession.ts](file://src/hooks/useSession.ts#L27-L129)

### Session List Panel (Browsing and Organization)
The SessionListPanel displays saved sessions, supports renaming, deletion, and loading. It formats dates and durations, and expands/collapses to show/hide the list.

```mermaid
flowchart TD
Init(["Load sessions"]) --> Expand{"Expanded?"}
Expand --> |No| Toggle["Click header to expand"]
Toggle --> Expand
Expand --> |Yes| Render["Render list with items"]
Render --> Actions{"Action per item"}
Actions --> Rename["Edit name -> renameSession(id, newName)"]
Actions --> Delete["Confirm delete -> deleteSession(id)"]
Actions --> Load["Click item -> loadSession(id)"]
Load --> Playback["Open SessionPlayback"]
```

**Diagram sources**
- [SessionListPanel.tsx](file://src/components/SessionListPanel.tsx#L40-L173)
- [useSessionList.ts](file://src/hooks/useSessionList.ts#L17-L91)

**Section sources**
- [SessionListPanel.tsx](file://src/components/SessionListPanel.tsx#L40-L173)
- [useSessionList.ts](file://src/hooks/useSessionList.ts#L17-L91)

### Session Playback (Review and Export)
SessionPlayback renders the session’s metadata, transcript entries filtered to final utterances, and Q&A pairs. It supports exporting the session content to clipboard.

```mermaid
sequenceDiagram
participant UI as "SessionPlayback.tsx"
participant Hook as "useSessionList.ts"
participant Bridge as "preload.ts"
participant Main as "main.ts"
participant SM as "session-manager.ts"
UI->>Hook : "Export clicked"
Hook->>Bridge : "exportSession(id)"
Bridge->>Main : "ipc invoke 'session : export'(id)"
Main->>SM : "exportSession(id)"
SM-->>Main : "text content"
Main-->>Bridge : "text content"
Bridge-->>Hook : "text content"
Hook-->>UI : "Copy to clipboard"
```

**Diagram sources**
- [SessionPlayback.tsx](file://src/components/SessionPlayback.tsx#L32-L138)
- [useSessionList.ts](file://src/hooks/useSessionList.ts#L71-L73)
- [preload.ts](file://electron/preload.ts#L114-L114)
- [main.ts](file://electron/main.ts#L289-L292)
- [session-manager.ts](file://electron/services/session-manager.ts#L282-L326)

**Section sources**
- [SessionPlayback.tsx](file://src/components/SessionPlayback.tsx#L32-L138)
- [useSessionList.ts](file://src/hooks/useSessionList.ts#L71-L73)

## Dependency Analysis
- Main process depends on SessionManager, electron-store, and configuration constants.
- Preload exposes a typed API surface to renderer, forwarding IPC calls.
- Renderer hooks depend on the preload API and drive UI state transitions.
- Validation utilities enforce safe inputs for session operations.

```mermaid
graph LR
CFG["app-config.ts"] --> SM["session-manager.ts"]
VAL["validation.ts"] --> MM["main.ts"]
MM --> SM
PRE["preload.ts"] --> MM
US["useSession.ts"] --> PRE
USL["useSessionList.ts"] --> PRE
SP["SessionPanel.tsx"] --> US
SLP["SessionListPanel.tsx"] --> USL
SPP["SessionPlayback.tsx"] --> USL
```

**Diagram sources**
- [app-config.ts](file://electron/config/app-config.ts#L43-L47)
- [validation.ts](file://electron/utils/validation.ts#L40-L52)
- [main.ts](file://electron/main.ts#L251-L306)
- [session-manager.ts](file://electron/services/session-manager.ts#L57-L59)
- [preload.ts](file://electron/preload.ts#L105-L123)
- [useSession.ts](file://src/hooks/useSession.ts#L54-L76)
- [useSessionList.ts](file://src/hooks/useSessionList.ts#L17-L30)
- [SessionPanel.tsx](file://src/components/SessionPanel.tsx#L13-L20)
- [SessionListPanel.tsx](file://src/components/SessionListPanel.tsx#L40-L47)
- [SessionPlayback.tsx](file://src/components/SessionPlayback.tsx#L32-L37)

**Section sources**
- [main.ts](file://electron/main.ts#L124-L334)
- [preload.ts](file://electron/preload.ts#L3-L129)
- [session-manager.ts](file://electron/services/session-manager.ts#L6-L10)

## Performance Considerations
- Auto-save interval: Configurable to balance persistence frequency and overhead. The service updates duration and persists only when transcript entries exist.
- Session limit: Enforced via LRU eviction to cap memory and disk usage.
- Transcript buffer: Separate audio buffer keeps recent entries for processing while the session accumulates entries.
- Rendering: Final transcript entries are filtered for playback to reduce DOM size.

Recommendations:
- Tune auto-save interval based on usage patterns.
- Monitor session counts and adjust maxSessions accordingly.
- Consider compressing or paginating very large sessions if needed.

**Section sources**
- [app-config.ts](file://electron/config/app-config.ts#L43-L47)
- [session-manager.ts](file://electron/services/session-manager.ts#L110-L114)
- [session-manager.ts](file://electron/services/session-manager.ts#L162-L172)
- [SessionPlayback.tsx](file://src/components/SessionPlayback.tsx#L90-L101)

## Troubleshooting Guide
Common issues and resolutions:
- Session not saving: Verify endSession is called and saveSession invoked with optional name. Check that the session has data; otherwise, discardSession clears state.
- Auto-save not triggering: Ensure an active session exists and transcript entries are being added. Confirm auto-save interval is configured.
- Export returns null: Ensure the session exists and is loaded before exporting.
- Validation errors: Inputs are validated on the main process side; incorrect types or formats will cause errors. Confirm client-side sanitization and trimming.

Operational checks:
- IPC handlers registration: Confirm all session-related handlers are registered.
- Store integrity: electron-store persists under the configured session store name; verify permissions and disk space.

**Section sources**
- [session-manager.ts](file://electron/services/session-manager.ts#L120-L138)
- [session-manager.ts](file://electron/services/session-manager.ts#L140-L181)
- [session-manager.ts](file://electron/services/session-manager.ts#L282-L326)
- [validation.ts](file://electron/utils/validation.ts#L40-L52)
- [validation.ts](file://electron/utils/validation.ts#L118-L136)
- [main.ts](file://electron/main.ts#L251-L306)

## Conclusion
The session management system provides a robust, production-ready pipeline for capturing, organizing, reviewing, and exporting interview sessions. It leverages Electron IPC, a typed service layer, and React hooks to deliver a responsive UI while maintaining data integrity and performance. The design balances convenience (auto-save, LRU limits) with safety (validation, OS-backed storage).

## Appendices

### Session Lifecycle Workflows

- New interview session
  - Start session → active session created with generated id/name
  - Real-time transcript entries added to active session
  - Auto-save persists session periodically
  - End session → compute duration; prompt to save or discard
  - Save session → persist to store; clear active session
  - Load session → open playback view

- Review and export
  - Open SessionListPanel → browse sessions
  - Select session → load and render SessionPlayback
  - Export to clipboard → copy formatted text

- Managing multiple sessions
  - Rename/delete supported per session
  - Automatic pruning maintains maxSessions

**Section sources**
- [session-manager.ts](file://electron/services/session-manager.ts#L94-L181)
- [session-manager.ts](file://electron/services/session-manager.ts#L236-L280)
- [session-manager.ts](file://electron/services/session-manager.ts#L282-L326)
- [SessionListPanel.tsx](file://src/components/SessionListPanel.tsx#L40-L173)
- [SessionPlayback.tsx](file://src/components/SessionPlayback.tsx#L32-L138)
- [useSession.ts](file://src/hooks/useSession.ts#L78-L111)
- [useSessionList.ts](file://src/hooks/useSessionList.ts#L37-L73)

### Best Practices
- Always end sessions to finalize duration and decide whether to save.
- Use meaningful session names for easier identification later.
- Regularly review SessionListPanel to prune unnecessary sessions.
- Use export to clipboard for quick sharing; consider external storage for archival.
- Keep auto-save enabled to minimize data loss risk.

[No sources needed since this section provides general guidance]