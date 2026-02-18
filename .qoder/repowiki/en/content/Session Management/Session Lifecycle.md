# Session Lifecycle

<cite>
**Referenced Files in This Document**
- [session-manager.ts](file://electron/services/session-manager.ts)
- [session-manager.js](file://dist-electron/services/session-manager.js)
- [session-manager.d.ts](file://dist-electron/services/session-manager.d.ts)
- [main.ts](file://electron/main.ts)
- [preload.js](file://dist-electron/preload.js)
- [useSession.ts](file://src/hooks/useSession.ts)
- [SessionPanel.tsx](file://src/components/SessionPanel.tsx)
- [AudioControls.tsx](file://src/components/AudioControls.tsx)
- [useAudioCapture.ts](file://src/hooks/useAudioCapture.ts)
- [AudioCaptureService.ts](file://src/services/AudioCaptureService.ts)
- [SpeechRecognitionService.ts](file://src/services/SpeechRecognitionService.ts)
- [useSpeechRecognition.ts](file://src/hooks/useSpeechRecognition.ts)
- [app-config.ts](file://electron/config/app-config.ts)
- [session.d.ts](file://src/types/session.d.ts)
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
This document explains the session lifecycle management system used to record interview conversations. It covers the complete lifecycle from session creation through active recording to saving and cleanup. It documents the SessionManager class methods, automatic session creation via audio capture, session state tracking, auto-save behavior, session ID generation and naming, context snapshots, duration and question counting, metadata management, persistence and cleanup, and memory management. It also includes examples of state transitions and error handling scenarios.

## Project Structure
The session lifecycle spans three layers:
- Renderer UI and hooks that expose session controls to the user
- Preload bridge exposing IPC APIs to the renderer
- Main process managing IPC handlers and delegating to SessionManager
- SessionManager orchestrating session creation, updates, persistence, and cleanup

```mermaid
graph TB
subgraph "Renderer"
UI_SessionPanel["SessionPanel.tsx"]
Hook_useSession["useSession.ts"]
UI_AudioControls["AudioControls.tsx"]
Hook_useAudio["useAudioCapture.ts"]
Service_Audio["AudioCaptureService.ts"]
Service_Speech["SpeechRecognitionService.ts"]
end
subgraph "Preload"
Bridge_preload["preload.js"]
end
subgraph "Main Process"
Main_main["main.ts"]
IPC_session["IPC: session:*"]
end
subgraph "Session Management"
SM_ts["session-manager.ts"]
end
UI_SessionPanel --> Hook_useSession
UI_AudioControls --> Hook_useAudio
Hook_useAudio --> Service_Audio
Service_Audio --> Service_Speech
Hook_useSession --> Bridge_preload
UI_SessionPanel --> Bridge_preload
Bridge_preload --> Main_main
Main_main --> IPC_session
IPC_session --> SM_ts
```

**Diagram sources**
- [SessionPanel.tsx](file://src/components/SessionPanel.tsx#L1-L92)
- [useSession.ts](file://src/hooks/useSession.ts#L1-L130)
- [AudioControls.tsx](file://src/components/AudioControls.tsx#L1-L114)
- [useAudioCapture.ts](file://src/hooks/useAudioCapture.ts#L1-L54)
- [AudioCaptureService.ts](file://src/services/AudioCaptureService.ts#L1-L201)
- [SpeechRecognitionService.ts](file://src/services/SpeechRecognitionService.ts#L1-L175)
- [preload.js](file://dist-electron/preload.js#L1-L114)
- [main.ts](file://electron/main.ts#L251-L306)
- [session-manager.ts](file://electron/services/session-manager.ts#L61-L330)

**Section sources**
- [session-manager.ts](file://electron/services/session-manager.ts#L61-L330)
- [main.ts](file://electron/main.ts#L251-L306)
- [preload.js](file://dist-electron/preload.js#L91-L108)
- [useSession.ts](file://src/hooks/useSession.ts#L1-L130)
- [SessionPanel.tsx](file://src/components/SessionPanel.tsx#L1-L92)

## Core Components
- SessionManager: Creates, updates, persists, and cleans up interview sessions; manages auto-save and LRU eviction; exposes metadata queries and exports.
- Main process IPC handlers: Expose session APIs to renderer and route transcript updates to SessionManager.
- Preload bridge: Exposes electronAPI methods to renderer, including session lifecycle methods.
- Renderer hooks and components: Drive user actions (start/end/save/discard), display session state, and listen for auto-save notifications.

Key responsibilities:
- Session creation: startSession()
- Active recording: addTranscriptEntry(), addAnswer()
- End and persist: endSession(), saveSession()
- Cleanup: discardSession()
- Metadata: listSessions(), loadSession(), deleteSession(), renameSession(), exportSession()
- Auto-save and notifications: periodic autoSave() and IPC event emission

**Section sources**
- [session-manager.ts](file://electron/services/session-manager.ts#L61-L330)
- [main.ts](file://electron/main.ts#L251-L306)
- [preload.js](file://dist-electron/preload.js#L91-L108)
- [useSession.ts](file://src/hooks/useSession.ts#L27-L129)

## Architecture Overview
The session lifecycle is initiated by user actions in the renderer and routed through IPC to the main process, which delegates to SessionManager. Audio capture and speech recognition feed transcript entries into the active session.

```mermaid
sequenceDiagram
participant UI as "SessionPanel.tsx"
participant Hook as "useSession.ts"
participant Preload as "preload.js"
participant Main as "main.ts"
participant SM as "SessionManager.ts"
UI->>Hook : "Start Session"
Hook->>Preload : "electronAPI.startSession()"
Preload->>Main : "ipcRenderer.invoke('session : start')"
Main->>SM : "startSession()"
SM-->>Main : "{ sessionId }"
Main-->>Preload : "{ sessionId }"
Preload-->>Hook : "{ sessionId }"
Hook-->>UI : "isActive=true, startTime=now"
Note over Main,SM : "Transcript updates arrive via audio pipeline"
Main->>SM : "addTranscriptEntry(entry)"
SM->>SM : "update duration, increment questionCount if final question"
SM->>Preload : "webContents.send('session : auto-saved', {sessionId})"
UI->>Hook : "End Session"
Hook->>Preload : "electronAPI.endSession()"
Preload->>Main : "ipcRenderer.invoke('session : end')"
Main->>SM : "endSession()"
SM-->>Main : "{ success, hasData }"
Main-->>Preload : "{ success, hasData }"
Preload-->>Hook : "{ hasData }"
Hook-->>UI : "prompt save or discard"
```

**Diagram sources**
- [SessionPanel.tsx](file://src/components/SessionPanel.tsx#L24-L45)
- [useSession.ts](file://src/hooks/useSession.ts#L78-L111)
- [preload.js](file://dist-electron/preload.js#L92-L94)
- [main.ts](file://electron/main.ts#L252-L258)
- [session-manager.ts](file://electron/services/session-manager.ts#L94-L138)

## Detailed Component Analysis

### SessionManager
SessionManager encapsulates all session lifecycle operations and persistence.

- Session creation
  - Generates unique ID and human-friendly name
  - Captures context snapshot from context manager
  - Starts auto-save interval
  - Returns sessionId

- Recording updates
  - addTranscriptEntry(): appends entries and increments questionCount for final questions
  - addAnswer(): appends AI answers

- Ending and persistence
  - endSession(): stops auto-save, sets endedAt and duration, reports hasData
  - saveSession(): ensures endedAt/duration, persists to store, enforces LRU eviction, clears current session

- Cleanup
  - discardSession(): cancels auto-save and clears current session

- Auto-save and notifications
  - autoSave(): updates duration, persists current session, notifies renderer via IPC

- Metadata and export
  - listSessions(), loadSession(), deleteSession(), renameSession(), exportSession()

```mermaid
classDiagram
class SessionManager {
-currentSession : InterviewSession
-autoSaveInterval : Timeout
-mainWindow : BrowserWindow
+setMainWindow(window)
-generateId() string
-generateName() string
-getContextSnapshot() ContextSnapshot
+startSession() { sessionId }
+endSession() { success, hasData }
+saveSession(customName?) { success, sessionId }
+discardSession() { success }
-autoSave() void
+addTranscriptEntry(entry) void
+addAnswer(answer) void
+getCurrentSession() InterviewSession
+isSessionActive() boolean
+getSessionDuration() number
+listSessions() SessionMetadata[]
+loadSession(id) InterviewSession
+deleteSession(id) { success }
+renameSession(id, newName) { success }
+exportSession(id) string
}
```

**Diagram sources**
- [session-manager.ts](file://electron/services/session-manager.ts#L61-L330)
- [session-manager.d.ts](file://dist-electron/services/session-manager.d.ts#L43-L81)

**Section sources**
- [session-manager.ts](file://electron/services/session-manager.ts#L61-L330)
- [session-manager.js](file://dist-electron/services/session-manager.js#L20-L236)
- [session-manager.d.ts](file://dist-electron/services/session-manager.d.ts#L43-L81)

### Automatic Session Creation via Audio Capture
While the session lifecycle is primarily driven by UI actions, audio capture and speech recognition feed transcript entries into the active session. The main process routes incoming transcript updates to SessionManager, ensuring that any activity captured by the audio pipeline contributes to the current session.

- Audio capture starts system audio and optionally microphone, combining streams
- Speech recognition emits final transcripts with question detection
- Main process receives transcript updates and forwards to SessionManager
- SessionManager updates duration and question count

```mermaid
sequenceDiagram
participant Audio as "AudioCaptureService.ts"
participant Speech as "SpeechRecognitionService.ts"
participant Main as "main.ts"
participant SM as "SessionManager.ts"
Audio->>Speech : "combined stream"
Speech->>Main : "audio : transcript-update(entry)"
Main->>SM : "addTranscriptEntry(entry)"
SM->>SM : "update duration, questionCount"
SM->>Main : "autoSave() if conditions met"
```

**Diagram sources**
- [AudioCaptureService.ts](file://src/services/AudioCaptureService.ts#L134-L154)
- [SpeechRecognitionService.ts](file://src/services/SpeechRecognitionService.ts#L58-L90)
- [main.ts](file://electron/main.ts#L155-L167)
- [session-manager.ts](file://electron/services/session-manager.ts#L208-L216)

**Section sources**
- [AudioCaptureService.ts](file://src/services/AudioCaptureService.ts#L134-L154)
- [SpeechRecognitionService.ts](file://src/services/SpeechRecognitionService.ts#L58-L90)
- [main.ts](file://electron/main.ts#L155-L167)
- [session-manager.ts](file://electron/services/session-manager.ts#L208-L216)

### Session State Tracking and UI Integration
The renderer maintains session state and duration, listens for auto-save events, and prompts the user to save or discard after ending a session.

- useSession hook
  - Tracks isActive, startTime, and computed duration
  - Starts/stops timers based on isActive
  - Listens for session:auto-saved IPC events
  - Calls electronAPI methods for lifecycle actions

- SessionPanel component
  - Shows REC indicator and formatted duration
  - Prompts save dialog on end if session has data

```mermaid
flowchart TD
Start(["User clicks Start"]) --> StartAPI["Call electronAPI.startSession()"]
StartAPI --> IsActive["isActive = true<br/>startTime = now"]
IsActive --> Recording["Recording active"]
Recording --> EndClick{"User clicks Stop"}
EndClick --> EndAPI["Call electronAPI.endSession()"]
EndAPI --> HasData{"hasData?"}
HasData --> |Yes| ShowSave["Show Save Dialog"]
HasData --> |No| Discard["Call electronAPI.discardSession()"]
ShowSave --> SaveAPI["Call electronAPI.saveSession(name?)"]
SaveAPI --> Done(["Session saved"])
Discard --> Done
```

**Diagram sources**
- [useSession.ts](file://src/hooks/useSession.ts#L78-L111)
- [SessionPanel.tsx](file://src/components/SessionPanel.tsx#L24-L45)
- [preload.js](file://dist-electron/preload.js#L92-L99)

**Section sources**
- [useSession.ts](file://src/hooks/useSession.ts#L27-L129)
- [SessionPanel.tsx](file://src/components/SessionPanel.tsx#L1-L92)
- [AudioControls.tsx](file://src/components/AudioControls.tsx#L36-L42)
- [useAudioCapture.ts](file://src/hooks/useAudioCapture.ts#L31-L43)

### Session ID Generation, Naming, and Context Snapshots
- ID generation: Unique identifier combining timestamp and random string
- Name generation: Human-readable name including short month/day and localized hour/minute
- Context snapshot: Captured from context manager fields (resume filename, job title, company)

These values populate the InterviewSession upon start and are persisted with the session.

**Section sources**
- [session-manager.ts](file://electron/services/session-manager.ts#L70-L92)
- [session.d.ts](file://src/types/session.d.ts#L10-L20)

### Session Duration Calculation, Question Counting, and Metadata
- Duration: Computed as elapsed time; updated on end and during auto-save
- Question counting: Incremented when a final transcript entry is recognized as a question
- Metadata: SessionMetadata includes id, name, createdAt, duration, questionCount, and contextSnapshot

**Section sources**
- [session-manager.ts](file://electron/services/session-manager.ts#L131-L137)
- [session-manager.ts](file://electron/services/session-manager.ts#L195-L196)
- [session-manager.ts](file://electron/services/session-manager.ts#L213-L215)
- [session-manager.ts](file://electron/services/session-manager.ts#L236-L249)
- [session.d.ts](file://src/types/session.d.ts#L22-L29)

### Persistence, Cleanup, and Memory Management
- Persistence: Sessions stored under a dedicated store name; each session is keyed by ID
- LRU eviction: When exceeding maxSessions, oldest sessions are removed by createdAt
- Cleanup: Auto-save intervals are cleared on end/discard; current session object is reset
- Memory management: Transcript buffer maintained in main process; auto-save writes only current session; UI timers are cleared on unmount

**Section sources**
- [session-manager.ts](file://electron/services/session-manager.ts#L157-L174)
- [session-manager.ts](file://electron/services/session-manager.ts#L183-L190)
- [session-manager.ts](file://electron/services/session-manager.ts#L110-L114)
- [app-config.ts](file://electron/config/app-config.ts#L44-L47)

## Dependency Analysis
The session lifecycle depends on:
- IPC bridge for renderer-to-main communication
- Main process handlers for session operations and transcript routing
- SessionManager for state and persistence
- Audio and speech services feeding transcript entries

```mermaid
graph LR
UI["useSession.ts"] --> Preload["preload.js"]
Preload --> Main["main.ts"]
Main --> SM["session-manager.ts"]
Speech["SpeechRecognitionService.ts"] --> Main
Main --> SM
```

**Diagram sources**
- [useSession.ts](file://src/hooks/useSession.ts#L78-L111)
- [preload.js](file://dist-electron/preload.js#L91-L108)
- [main.ts](file://electron/main.ts#L251-L306)
- [session-manager.ts](file://electron/services/session-manager.ts#L61-L330)
- [SpeechRecognitionService.ts](file://src/services/SpeechRecognitionService.ts#L58-L90)

**Section sources**
- [main.ts](file://electron/main.ts#L251-L306)
- [preload.js](file://dist-electron/preload.js#L91-L108)
- [session-manager.ts](file://electron/services/session-manager.ts#L61-L330)

## Performance Considerations
- Auto-save interval: Configurable; balances persistence frequency with CPU usage
- LRU eviction: Limits total sessions to maxSessions; older ones evicted by createdAt
- Transcript buffer: Maintained in main process; limits growth to prevent memory pressure
- UI timers: Cleared on unmount to avoid leaks

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common scenarios and handling:
- No active session when calling end/save/discard: Methods return failure indicators; UI should guard against invalid calls
- Auto-save not triggering: Ensure transcript length threshold is met and auto-save interval is running
- Session not appearing in list: Verify store persistence and LRU eviction thresholds
- Export issues: Confirm session exists and contains expected data

Operational checks:
- Renderer listens for session:auto-saved and logs confirmation
- Main process logs session start/save/end events
- Validation wrappers around IPC handlers ensure safe operation

**Section sources**
- [session-manager.ts](file://electron/services/session-manager.ts#L120-L138)
- [session-manager.ts](file://electron/services/session-manager.ts#L140-L181)
- [session-manager.ts](file://electron/services/session-manager.ts#L183-L190)
- [main.ts](file://electron/main.ts#L251-L306)
- [useSession.ts](file://src/hooks/useSession.ts#L66-L76)

## Conclusion
The session lifecycle system integrates UI controls, audio capture, speech recognition, and robust session management. SessionManager centralizes creation, recording, persistence, and cleanup while providing metadata and export capabilities. Auto-save and LRU eviction ensure reliability and efficient resource usage. The design cleanly separates concerns across renderer, preload, and main process layers, enabling maintainable and extensible session handling.