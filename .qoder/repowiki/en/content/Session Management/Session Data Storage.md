# Session Data Storage

<cite>
**Referenced Files in This Document**
- [session-manager.ts](file://electron/services/session-manager.ts)
- [session-manager.js](file://dist-electron/services/session-manager.js)
- [session.d.ts](file://src/types/session.d.ts)
- [audio.d.ts](file://src/types/audio.d.ts)
- [ai.d.ts](file://src/types/ai.d.ts)
- [app-config.ts](file://electron/config/app-config.ts)
- [logger.ts](file://electron/services/logger.ts)
- [useSession.ts](file://src/hooks/useSession.ts)
- [useSessionList.ts](file://src/hooks/useSessionList.ts)
- [SessionListPanel.tsx](file://src/components/SessionListPanel.tsx)
- [SessionPanel.tsx](file://src/components/SessionPanel.tsx)
- [SessionPlayback.tsx](file://src/components/SessionPlayback.tsx)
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
This document explains the session data storage and persistence mechanisms used by the application. It covers the InterviewSession interface structure, metadata extraction, context snapshots, transcript arrays, and AI answer collections. It documents the electron-store integration for local data persistence, session serialization, and retrieval. It details the LRU eviction policy for session management, maximum session limits, and automatic cleanup procedures. It also explains session metadata extraction, sorting mechanisms, and export capabilities. Finally, it addresses data integrity, backup strategies, recovery procedures, storage optimization, data migration, and compatibility considerations across application versions.

## Project Structure
The session storage system spans Electron main-process services, TypeScript type definitions, React hooks, and UI components:
- Electron main-process service manages sessions, persistence, and lifecycle.
- Type definitions define the session schema and related structures.
- Renderer-side hooks and components orchestrate UI actions and data display.
- Configuration centralizes session limits and store names.
- Logging records operational events for diagnostics.

```mermaid
graph TB
subgraph "Renderer (React)"
HookSL["useSessionList.ts"]
HookS["useSession.ts"]
ListPanel["SessionListPanel.tsx"]
Playback["SessionPlayback.tsx"]
Panel["SessionPanel.tsx"]
end
subgraph "Electron Main"
SM["session-manager.ts"]
AC["app-config.ts"]
LG["logger.ts"]
end
subgraph "Persistence"
ES["electron-store<br/>store name: sessions"]
end
HookSL --> |"list/load/delete/rename/export"| SM
HookS --> |"start/end/save/discard"| SM
Panel --> |"save/discard"| SM
ListPanel --> |"load/playback"| SM
Playback --> |"export"| SM
SM --> |"get/set"| ES
SM --> |"config"| AC
SM --> |"logging"| LG
```

**Diagram sources**
- [session-manager.ts](file://electron/services/session-manager.ts#L55-L59)
- [app-config.ts](file://electron/config/app-config.ts#L43-L47)
- [logger.ts](file://electron/services/logger.ts#L37-L77)
- [useSessionList.ts](file://src/hooks/useSessionList.ts#L17-L91)
- [useSession.ts](file://src/hooks/useSession.ts#L54-L86)
- [SessionListPanel.tsx](file://src/components/SessionListPanel.tsx#L40-L174)
- [SessionPanel.tsx](file://src/components/SessionPanel.tsx#L13-L53)
- [SessionPlayback.tsx](file://src/components/SessionPlayback.tsx#L32-L73)

**Section sources**
- [session-manager.ts](file://electron/services/session-manager.ts#L1-L330)
- [session-manager.js](file://dist-electron/services/session-manager.js#L1-L237)
- [session.d.ts](file://src/types/session.d.ts#L1-L30)
- [audio.d.ts](file://src/types/audio.d.ts#L55-L61)
- [ai.d.ts](file://src/types/ai.d.ts#L1-L6)
- [app-config.ts](file://electron/config/app-config.ts#L43-L47)
- [logger.ts](file://electron/services/logger.ts#L1-L77)
- [useSession.ts](file://src/hooks/useSession.ts#L54-L86)
- [useSessionList.ts](file://src/hooks/useSessionList.ts#L17-L91)
- [SessionListPanel.tsx](file://src/components/SessionListPanel.tsx#L40-L174)
- [SessionPanel.tsx](file://src/components/SessionPanel.tsx#L13-L53)
- [SessionPlayback.tsx](file://src/components/SessionPlayback.tsx#L32-L73)

## Core Components
- InterviewSession: The canonical session model persisted to disk.
- SessionMetadata: Lightweight metadata subset used for listing and quick display.
- ContextSnapshot: Captures contextual information extracted from the current context.
- TranscriptEntry: Individual speech-to-text entries with speaker and question markers.
- AIAnswer: Structured Q&A pair with timestamps.
- SessionManager: Orchestrates session lifecycle, persistence, eviction, and exports.

Key responsibilities:
- Generate session identifiers and human-friendly names.
- Capture context snapshot from the active context manager.
- Track active session state and auto-save intervals.
- Persist sessions via electron-store under a dedicated store name.
- Enforce maximum session count using LRU eviction.
- Provide listing, loading, renaming, deletion, and export operations.

**Section sources**
- [session.d.ts](file://src/types/session.d.ts#L4-L29)
- [audio.d.ts](file://src/types/audio.d.ts#L55-L61)
- [ai.d.ts](file://src/types/ai.d.ts#L1-L6)
- [session-manager.ts](file://electron/services/session-manager.ts#L34-L53)
- [session-manager.ts](file://electron/services/session-manager.ts#L94-L118)
- [session-manager.ts](file://electron/services/session-manager.ts#L140-L181)
- [session-manager.ts](file://electron/services/session-manager.ts#L236-L249)
- [session-manager.ts](file://electron/services/session-manager.ts#L251-L254)
- [session-manager.ts](file://electron/services/session-manager.ts#L256-L267)
- [session-manager.ts](file://electron/services/session-manager.ts#L269-L280)
- [session-manager.ts](file://electron/services/session-manager.ts#L282-L326)

## Architecture Overview
The session architecture follows a clear separation of concerns:
- Renderer triggers session actions via hooks and components.
- Electron main exposes session operations through a managed service.
- Persistence is handled by electron-store with a named store for sessions.
- Configuration controls limits and intervals.
- Logging captures operational events for diagnostics.

```mermaid
sequenceDiagram
participant UI as "UI Components"
participant Hook as "Hooks"
participant SM as "SessionManager"
participant Store as "electron-store"
participant Ctx as "Context Manager"
UI->>Hook : "Start interview"
Hook->>SM : "startSession()"
SM->>Ctx : "getContextSnapshot()"
Ctx-->>SM : "ContextSnapshot"
SM->>SM : "initialize InterviewSession"
SM->>Store : "set('sessions', snapshot)"
SM->>SM : "start auto-save interval"
UI->>Hook : "End interview"
Hook->>SM : "endSession()"
SM->>SM : "stop auto-save interval"
SM->>SM : "compute duration"
SM->>Store : "set('sessions', snapshot)"
UI->>Hook : "List sessions"
Hook->>SM : "listSessions()"
SM->>Store : "get('sessions')"
Store-->>SM : "Record<string, InterviewSession>"
SM-->>Hook : "SessionMetadata[] (sorted newest first)"
UI->>Hook : "Load session"
Hook->>SM : "loadSession(id)"
SM->>Store : "get('sessions')"
Store-->>SM : "InterviewSession | null"
SM-->>Hook : "InterviewSession"
```

**Diagram sources**
- [session-manager.ts](file://electron/services/session-manager.ts#L85-L92)
- [session-manager.ts](file://electron/services/session-manager.ts#L94-L118)
- [session-manager.ts](file://electron/services/session-manager.ts#L120-L138)
- [session-manager.ts](file://electron/services/session-manager.ts#L140-L181)
- [session-manager.ts](file://electron/services/session-manager.ts#L236-L249)
- [session-manager.ts](file://electron/services/session-manager.ts#L251-L254)

## Detailed Component Analysis

### InterviewSession Interface and Related Types
The session model defines the persisted structure:
- Metadata: id, name, timestamps, duration, questionCount.
- ContextSnapshot: optional resume, job title, company.
- TranscriptEntry array: ordered speech entries with timestamps and flags.
- AIAnswer array: structured Q&A pairs.

```mermaid
classDiagram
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
class SessionMetadata {
+string id
+string name
+number createdAt
+number duration
+number questionCount
+ContextSnapshot contextSnapshot
}
InterviewSession --> ContextSnapshot : "has"
InterviewSession --> TranscriptEntry : "contains many"
InterviewSession --> AIAnswer : "contains many"
SessionMetadata --> ContextSnapshot : "includes"
```

**Diagram sources**
- [session.d.ts](file://src/types/session.d.ts#L4-L29)
- [audio.d.ts](file://src/types/audio.d.ts#L55-L61)
- [ai.d.ts](file://src/types/ai.d.ts#L1-L6)

**Section sources**
- [session.d.ts](file://src/types/session.d.ts#L4-L29)
- [audio.d.ts](file://src/types/audio.d.ts#L55-L61)
- [ai.d.ts](file://src/types/ai.d.ts#L1-L6)

### Electron-store Integration and Serialization
- Store name: sessions.
- Root key: sessions (Record<string, InterviewSession>).
- Serialization: Automatic JSON serialization by electron-store.
- Access pattern: get('sessions', {}) followed by set('sessions', snapshot).

Operational highlights:
- Auto-save updates duration and writes the current session snapshot.
- Save persists the active session and applies LRU eviction if needed.
- Rename and delete operate on the stored record keyed by session id.

```mermaid
flowchart TD
Start(["Persist Operation"]) --> Read["Read 'sessions' from store"]
Read --> Exists{"Session exists?"}
Exists --> |Yes| Merge["Merge/replace session snapshot"]
Exists --> |No| Insert["Insert new session snapshot"]
Merge --> Evict{"Exceeds max sessions?"}
Insert --> Evict
Evict --> |Yes| Sort["Sort by createdAt (oldest first)"]
Sort --> Remove["Remove N oldest"]
Evict --> |No| Skip["Skip eviction"]
Remove --> Write["Write 'sessions' back to store"]
Skip --> Write
Write --> End(["Done"])
```

**Diagram sources**
- [session-manager.ts](file://electron/services/session-manager.ts#L156-L174)
- [session-manager.ts](file://electron/services/session-manager.ts#L162-L172)
- [session-manager.ts](file://electron/services/session-manager.ts#L166-L168)
- [app-config.ts](file://electron/config/app-config.ts#L43-L47)

**Section sources**
- [session-manager.ts](file://electron/services/session-manager.ts#L55-L59)
- [session-manager.ts](file://electron/services/session-manager.ts#L156-L174)
- [session-manager.ts](file://electron/services/session-manager.ts#L192-L206)
- [session-manager.ts](file://electron/services/session-manager.ts#L236-L249)
- [session-manager.ts](file://electron/services/session-manager.ts#L251-L254)
- [session-manager.ts](file://electron/services/session-manager.ts#L256-L267)
- [session-manager.ts](file://electron/services/session-manager.ts#L269-L280)
- [session-manager.ts](file://electron/services/session-manager.ts#L282-L326)

### LRU Eviction Policy and Limits
- Maximum sessions controlled by configuration.
- Eviction strategy: sort by createdAt ascending, remove the oldest excess.
- Applied during save after inserting the current session snapshot.

```mermaid
flowchart TD
A["Save Session"] --> B["Get 'sessions'"]
B --> C["Add/Update current session"]
C --> D{"Count > maxSessions?"}
D --> |No| E["Write back"]
D --> |Yes| F["Sort by createdAt asc"]
F --> G["Compute removal slice"]
G --> H["Delete keys"]
H --> E
```

**Diagram sources**
- [session-manager.ts](file://electron/services/session-manager.ts#L162-L172)
- [session-manager.ts](file://electron/services/session-manager.ts#L166-L168)
- [app-config.ts](file://electron/config/app-config.ts#L43-L47)

**Section sources**
- [session-manager.ts](file://electron/services/session-manager.ts#L162-L172)
- [app-config.ts](file://electron/config/app-config.ts#L43-L47)

### Session Lifecycle and Operations
- Start: Generates id and name, initializes session, starts auto-save interval.
- End: Stops auto-save, computes duration, returns whether data exists.
- Save: Ensures endedAt/duration, persists, evicts if needed.
- Discard: Cancels auto-save and clears active session.
- Auto-save: Updates duration and writes snapshot; notifies renderer.
- Add transcript/answer: Mutates active session.
- List: Returns metadata sorted newest first.
- Load/Delete/Rename: Operate on stored sessions by id.
- Export: Produces a human-readable transcript and Q&A summary.

```mermaid
sequenceDiagram
participant UI as "UI"
participant Hook as "useSession"
participant SM as "SessionManager"
participant Store as "electron-store"
UI->>Hook : "Start"
Hook->>SM : "startSession()"
SM->>Store : "set('sessions', {id : session})"
loop Auto-save interval
SM->>SM : "autoSave()"
SM->>Store : "set('sessions', snapshot)"
SM-->>UI : "session : auto-saved"
end
UI->>Hook : "End"
Hook->>SM : "endSession()"
SM->>Store : "set('sessions', final)"
UI->>Hook : "Save"
Hook->>SM : "saveSession(name?)"
SM->>Store : "set('sessions', post-evict)"
```

**Diagram sources**
- [session-manager.ts](file://electron/services/session-manager.ts#L94-L118)
- [session-manager.ts](file://electron/services/session-manager.ts#L120-L138)
- [session-manager.ts](file://electron/services/session-manager.ts#L140-L181)
- [session-manager.ts](file://electron/services/session-manager.ts#L192-L206)
- [session-manager.ts](file://electron/services/session-manager.ts#L236-L249)
- [session-manager.ts](file://electron/services/session-manager.ts#L251-L254)
- [useSession.ts](file://src/hooks/useSession.ts#L78-L86)

**Section sources**
- [session-manager.ts](file://electron/services/session-manager.ts#L94-L118)
- [session-manager.ts](file://electron/services/session-manager.ts#L120-L138)
- [session-manager.ts](file://electron/services/session-manager.ts#L140-L181)
- [session-manager.ts](file://electron/services/session-manager.ts#L192-L206)
- [session-manager.ts](file://electron/services/session-manager.ts#L208-L221)
- [session-manager.ts](file://electron/services/session-manager.ts#L236-L249)
- [session-manager.ts](file://electron/services/session-manager.ts#L251-L254)
- [session-manager.ts](file://electron/services/session-manager.ts#L256-L267)
- [session-manager.ts](file://electron/services/session-manager.ts#L269-L280)
- [session-manager.ts](file://electron/services/session-manager.ts#L282-L326)
- [useSession.ts](file://src/hooks/useSession.ts#L54-L86)

### Metadata Extraction, Sorting, and Search
- Metadata extraction: listSessions maps full sessions to lightweight metadata and includes context snapshot fields.
- Sorting: Newest-first by createdAt.
- Search: Not implemented in the provided code; UI currently relies on client-side filtering of the loaded list.

Recommendations:
- For efficient search, consider indexing fields (e.g., name, resumeName, jobTitle, company) and adding a search endpoint in the session manager.

**Section sources**
- [session-manager.ts](file://electron/services/session-manager.ts#L236-L249)
- [SessionListPanel.tsx](file://src/components/SessionListPanel.tsx#L40-L174)

### Data Integrity, Backup, and Recovery
- Data integrity:
  - electron-store handles atomic write semantics for the sessions root key.
  - Auto-save updates duration and writes snapshots periodically.
  - Logging records session lifecycle events and eviction actions.
- Backup:
  - The store file resides under Electron’s userData path. Back up the entire userData folder for full session recovery.
- Recovery:
  - To recover, replace the store file with a backed-up copy or restore the userData directory.
  - If corruption occurs, delete the sessions store file to reset; sessions will rebuild from scratch upon next save.

**Section sources**
- [logger.ts](file://electron/services/logger.ts#L37-L77)
- [session-manager.ts](file://electron/services/session-manager.ts#L162-L172)
- [app-config.ts](file://electron/config/app-config.ts#L68-L74)

### Examples: Loading, Updating, and Deleting Sessions
- Loading:
  - Renderer hook calls loadSession(id) and sets selected session state.
  - SessionPlayback displays metadata and content.
- Updating:
  - Rename updates the session name in place and refreshes the list.
  - Export produces a Markdown-formatted transcript and Q&A.
- Deleting:
  - Delete removes the session by id and refreshes the list.

```mermaid
sequenceDiagram
participant UI as "UI"
participant Hook as "useSessionList"
participant SM as "SessionManager"
UI->>Hook : "Load session"
Hook->>SM : "loadSession(id)"
SM-->>Hook : "InterviewSession"
UI->>Hook : "Rename session"
Hook->>SM : "renameSession(id, newName)"
SM-->>Hook : "{success}"
UI->>Hook : "Export session"
Hook->>SM : "exportSession(id)"
SM-->>Hook : "Markdown string"
```

**Diagram sources**
- [useSessionList.ts](file://src/hooks/useSessionList.ts#L37-L73)
- [session-manager.ts](file://electron/services/session-manager.ts#L251-L254)
- [session-manager.ts](file://electron/services/session-manager.ts#L269-L280)
- [session-manager.ts](file://electron/services/session-manager.ts#L282-L326)

**Section sources**
- [useSessionList.ts](file://src/hooks/useSessionList.ts#L37-L73)
- [SessionPlayback.tsx](file://src/components/SessionPlayback.tsx#L32-L73)
- [session-manager.ts](file://electron/services/session-manager.ts#L251-L254)
- [session-manager.ts](file://electron/services/session-manager.ts#L269-L280)
- [session-manager.ts](file://electron/services/session-manager.ts#L282-L326)

### Storage Optimization and Migration
- Optimization:
  - Limit maxSessions to control growth.
  - Use auto-save interval to balance durability vs. write frequency.
  - Consider compressing or trimming very long transcripts if needed.
- Migration:
  - On schema change, implement a migration step that reads all sessions, transforms them, and writes back to the store.
  - Version the store or keep a migration flag in app config to avoid repeated migrations.

**Section sources**
- [app-config.ts](file://electron/config/app-config.ts#L43-L47)
- [session-manager.ts](file://electron/services/session-manager.ts#L109-L114)

### Compatibility Across Versions
- Store naming: Centralized via STORAGE_CONFIG to avoid hardcoding.
- Config-driven behavior: SESSION_CONFIG controls limits and intervals.
- Logging: Helps diagnose version-specific issues.

**Section sources**
- [app-config.ts](file://electron/config/app-config.ts#L62-L66)
- [app-config.ts](file://electron/config/app-config.ts#L43-L47)
- [logger.ts](file://electron/services/logger.ts#L37-L77)

## Dependency Analysis
- SessionManager depends on:
  - electron-store for persistence.
  - context-manager for context snapshots.
  - logger for operational logging.
  - app-config for session limits and store names.
- Renderer hooks depend on SessionManager via IPC-like wrappers exposed to the renderer.
- UI components depend on hooks for state and actions.

```mermaid
graph LR
SM["SessionManager"] --> ES["electron-store"]
SM --> CM["context-manager"]
SM --> LG["logger"]
SM --> AC["app-config"]
HookSL["useSessionList"] --> SM
HookS["useSession"] --> SM
ListPanel["SessionListPanel"] --> HookSL
Playback["SessionPlayback"] --> HookSL
Panel["SessionPanel"] --> HookS
```

**Diagram sources**
- [session-manager.ts](file://electron/services/session-manager.ts#L6-L10)
- [session-manager.ts](file://electron/services/session-manager.ts#L55-L59)
- [app-config.ts](file://electron/config/app-config.ts#L43-L47)
- [logger.ts](file://electron/services/logger.ts#L37-L77)
- [useSessionList.ts](file://src/hooks/useSessionList.ts#L17-L91)
- [useSession.ts](file://src/hooks/useSession.ts#L54-L86)
- [SessionListPanel.tsx](file://src/components/SessionListPanel.tsx#L40-L174)
- [SessionPlayback.tsx](file://src/components/SessionPlayback.tsx#L32-L73)
- [SessionPanel.tsx](file://src/components/SessionPanel.tsx#L13-L53)

**Section sources**
- [session-manager.ts](file://electron/services/session-manager.ts#L6-L10)
- [session-manager.ts](file://electron/services/session-manager.ts#L55-L59)
- [app-config.ts](file://electron/config/app-config.ts#L43-L47)
- [logger.ts](file://electron/services/logger.ts#L37-L77)
- [useSessionList.ts](file://src/hooks/useSessionList.ts#L17-L91)
- [useSession.ts](file://src/hooks/useSession.ts#L54-L86)
- [SessionListPanel.tsx](file://src/components/SessionListPanel.tsx#L40-L174)
- [SessionPlayback.tsx](file://src/components/SessionPlayback.tsx#L32-L73)
- [SessionPanel.tsx](file://src/components/SessionPanel.tsx#L13-L53)

## Performance Considerations
- Auto-save interval: Balance between responsiveness and disk writes.
- LRU eviction: Keep maxSessions moderate to prevent frequent eviction overhead.
- Sorting cost: listSessions sorts by createdAt; acceptable for small-to-moderate counts.
- Large transcripts: Consider pagination or streaming in UI for playback.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- Session not saving:
  - Verify auto-save interval is running and store writes succeed.
  - Check logger for session events and eviction messages.
- Excessive disk usage:
  - Reduce maxSessions or increase auto-save interval.
- Corrupted store:
  - Back up userData, then remove the sessions store file to reset.
- Export failures:
  - Confirm session exists and export returns non-null.

**Section sources**
- [logger.ts](file://electron/services/logger.ts#L37-L77)
- [session-manager.ts](file://electron/services/session-manager.ts#L162-L172)
- [session-manager.ts](file://electron/services/session-manager.ts#L282-L326)

## Conclusion
The session storage system provides robust, configurable persistence with LRU-based eviction, auto-save, and export capabilities. Its modular design separates concerns between renderer actions, main-process orchestration, and durable storage. By tuning configuration, monitoring logs, and backing up userData, teams can maintain reliable session data across versions and deployments.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### API Surface Summary
- startSession(): Starts a new session and begins auto-save.
- endSession(): Stops auto-save and finalizes duration.
- saveSession(customName?): Persists current session and enforces LRU.
- discardSession(): Cancels auto-save and discards current session.
- addTranscriptEntry(entry): Adds a transcript entry.
- addAnswer(answer): Adds an AI answer.
- listSessions(): Returns metadata sorted newest first.
- loadSession(id): Loads a session by id.
- deleteSession(id): Deletes a session by id.
- renameSession(id, newName): Renames a session.
- exportSession(id): Produces a Markdown export.

**Section sources**
- [session-manager.ts](file://electron/services/session-manager.ts#L94-L118)
- [session-manager.ts](file://electron/services/session-manager.ts#L120-L138)
- [session-manager.ts](file://electron/services/session-manager.ts#L140-L181)
- [session-manager.ts](file://electron/services/session-manager.ts#L183-L190)
- [session-manager.ts](file://electron/services/session-manager.ts#L208-L221)
- [session-manager.ts](file://electron/services/session-manager.ts#L236-L249)
- [session-manager.ts](file://electron/services/session-manager.ts#L251-L254)
- [session-manager.ts](file://electron/services/session-manager.ts#L256-L267)
- [session-manager.ts](file://electron/services/session-manager.ts#L269-L280)
- [session-manager.ts](file://electron/services/session-manager.ts#L282-L326)