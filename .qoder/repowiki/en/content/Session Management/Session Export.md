# Session Export

<cite>
**Referenced Files in This Document**
- [session-manager.ts](file://electron/services/session-manager.ts)
- [session-manager.js](file://dist-electron/services/session-manager.js)
- [main.ts](file://electron/main.ts)
- [preload.ts](file://electron/preload.ts)
- [useSessionList.ts](file://src/hooks/useSessionList.ts)
- [SessionPlayback.tsx](file://src/components/SessionPlayback.tsx)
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
10. [Appendices](#appendices)

## Introduction
This document explains the session export functionality for generating formatted text exports of interview sessions. It covers the exportSession() method implementation, the markdown-based export format, the export template structure, the end-to-end workflow from session loading to text generation, customization options, integration with external applications, examples of output, file naming conventions, and platform compatibility considerations.

## Project Structure
The export feature spans three layers:
- Renderer UI: React components trigger export and receive the generated content.
- Preload bridge: Exposes safe IPC APIs to the renderer.
- Main process: Implements session management and export logic.

```mermaid
graph TB
subgraph "Renderer"
UI_SessionPlayback["SessionPlayback.tsx"]
Hook_useSessionList["useSessionList.ts"]
end
subgraph "Preload Bridge"
Preload["preload.ts"]
end
subgraph "Main Process"
Main["main.ts"]
SM_Ts["session-manager.ts"]
SM_JS["session-manager.js"]
end
UI_SessionPlayback --> Hook_useSessionList
Hook_useSessionList --> Preload
Preload --> Main
Main --> SM_Ts
SM_Ts --> SM_JS
```

**Diagram sources**
- [SessionPlayback.tsx](file://src/components/SessionPlayback.tsx#L35-L42)
- [useSessionList.ts](file://src/hooks/useSessionList.ts#L71-L73)
- [preload.ts](file://electron/preload.ts#L114)
- [main.ts](file://electron/main.ts#L289-L292)
- [session-manager.ts](file://electron/services/session-manager.ts#L282-L326)
- [session-manager.js](file://dist-electron/services/session-manager.js#L197-L234)

**Section sources**
- [session-manager.ts](file://electron/services/session-manager.ts#L282-L326)
- [main.ts](file://electron/main.ts#L289-L292)
- [preload.ts](file://electron/preload.ts#L114)
- [useSessionList.ts](file://src/hooks/useSessionList.ts#L71-L73)
- [SessionPlayback.tsx](file://src/components/SessionPlayback.tsx#L35-L42)

## Core Components
- Export entry point: The renderer invokes window.electronAPI.exportSession(id), which routes via IPC to the main process.
- Main process handler: ipcMain.handle('session:export', ...) validates the session ID and delegates to sessionManager.exportSession().
- Session manager export: Loads the session, builds a markdown-formatted string with metadata, transcript, and Q&A sections, then returns it to the renderer.
- Renderer consumption: The UI receives the string and can copy it to the clipboard or integrate with external apps.

Key export method signature and behavior:
- Method: exportSession(id: string): string | null
- Returns: A single markdown-formatted string containing session metadata, transcript, and Q&A; or null if the session does not exist.

**Section sources**
- [useSessionList.ts](file://src/hooks/useSessionList.ts#L71-L73)
- [preload.ts](file://electron/preload.ts#L114)
- [main.ts](file://electron/main.ts#L289-L292)
- [session-manager.ts](file://electron/services/session-manager.ts#L282-L326)

## Architecture Overview
The export workflow follows a clear sequence from UI to storage and back to UI.

```mermaid
sequenceDiagram
participant UI as "SessionPlayback.tsx"
participant Hook as "useSessionList.ts"
participant Preload as "preload.ts"
participant Main as "main.ts"
participant SM as "session-manager.ts"
UI->>Hook : exportSession(id)
Hook->>Preload : window.electronAPI.exportSession(id)
Preload->>Main : ipcRenderer.invoke('session : export', id)
Main->>SM : sessionManager.exportSession(id)
SM->>SM : loadSession(id)
SM->>SM : build markdown content
SM-->>Main : string | null
Main-->>Preload : string | null
Preload-->>Hook : string | null
Hook-->>UI : string | null
UI->>UI : copy to clipboard (optional)
```

**Diagram sources**
- [SessionPlayback.tsx](file://src/components/SessionPlayback.tsx#L35-L42)
- [useSessionList.ts](file://src/hooks/useSessionList.ts#L71-L73)
- [preload.ts](file://electron/preload.ts#L114)
- [main.ts](file://electron/main.ts#L289-L292)
- [session-manager.ts](file://electron/services/session-manager.ts#L282-L326)

## Detailed Component Analysis

### Export Template Structure
The export template is a markdown document composed of:
- Top-level header: "# Session Name"
- Metadata lines: Date, Duration, Questions, and optional context fields (Resume, Position, Company)
- Blank separator lines
- Transcript section: "## Transcript"
  - One line per transcript entry: "[time] [Q] text" where [Q] appears only for questions
- Blank separator lines
- Q&A section: "## Q&A"
  - For each answer: "### Question N", "**Q:** question", blank, "**A:** answer", blank

Timestamps are derived from each entry’s timestamp field and formatted as localized time strings.

**Section sources**
- [session-manager.ts](file://electron/services/session-manager.ts#L282-L326)
- [session-manager.js](file://dist-electron/services/session-manager.js#L197-L234)

### Data Model and Fields
The InterviewSession type defines the data used by the export:
- id, name, createdAt, endedAt, duration, contextSnapshot, transcript[], answers[], questionCount

These fields populate the export template as described above.

**Section sources**
- [session.d.ts](file://src/types/session.d.ts#L10-L20)

### Export Implementation Details
- Validation: The main process validates the session ID before exporting.
- Loading: The session is retrieved from persistent storage.
- Formatting: The method constructs an array of lines and joins them with newline separators.
- Transcript formatting: Each entry includes a localized time and a question marker when applicable.
- Q&A formatting: Each answer block includes a question header and question/answer pairs.

```mermaid
flowchart TD
Start(["exportSession(id)"]) --> Validate["Validate session id"]
Validate --> Load["Load session from store"]
Load --> Found{"Session found?"}
Found --> |No| ReturnNull["Return null"]
Found --> |Yes| BuildMeta["Build metadata lines"]
BuildMeta --> Transcript["Iterate transcript entries<br/>Format time and [Q] marker"]
Transcript --> QandA["Iterate answers<br/>Format Q/A blocks"]
QandA --> Join["Join lines with newline"]
Join --> Done(["Return markdown string"])
ReturnNull --> End(["Exit"])
Done --> End
```

**Diagram sources**
- [session-manager.ts](file://electron/services/session-manager.ts#L282-L326)
- [session-manager.js](file://dist-electron/services/session-manager.js#L197-L234)

**Section sources**
- [session-manager.ts](file://electron/services/session-manager.ts#L282-L326)
- [session-manager.js](file://dist-electron/services/session-manager.js#L197-L234)

### Renderer Integration and Clipboard Export
- The UI component calls the hook’s exportSession(id) which resolves to window.electronAPI.exportSession(id).
- On success, the UI copies the returned string to the clipboard and notifies the user.

```mermaid
sequenceDiagram
participant UI as "SessionPlayback.tsx"
participant Hook as "useSessionList.ts"
participant Preload as "preload.ts"
participant Main as "main.ts"
participant SM as "session-manager.ts"
UI->>Hook : exportSession(id)
Hook->>Preload : window.electronAPI.exportSession(id)
Preload->>Main : ipcRenderer.invoke('session : export', id)
Main->>SM : exportSession(id)
SM-->>Main : markdown string
Main-->>Preload : markdown string
Preload-->>Hook : markdown string
Hook-->>UI : markdown string
UI->>UI : navigator.clipboard.writeText(...)
UI-->>UI : alert("Session exported to clipboard!")
```

**Diagram sources**
- [SessionPlayback.tsx](file://src/components/SessionPlayback.tsx#L35-L42)
- [useSessionList.ts](file://src/hooks/useSessionList.ts#L71-L73)
- [preload.ts](file://electron/preload.ts#L114)
- [main.ts](file://electron/main.ts#L289-L292)
- [session-manager.ts](file://electron/services/session-manager.ts#L282-L326)

**Section sources**
- [SessionPlayback.tsx](file://src/components/SessionPlayback.tsx#L35-L42)
- [useSessionList.ts](file://src/hooks/useSessionList.ts#L71-L73)
- [preload.ts](file://electron/preload.ts#L114)
- [main.ts](file://electron/main.ts#L289-L292)
- [session-manager.ts](file://electron/services/session-manager.ts#L282-L326)

### Batch Export Capabilities
There is no built-in batch export API in the current implementation. To export multiple sessions:
- Iterate over session IDs in the renderer and call exportSession(id) for each.
- Collect the returned strings and combine them as needed (e.g., concatenate with separators or write to separate files).

Note: The renderer hook exposes a single exportSession(id) method. No dedicated batch export endpoint exists in the main process.

**Section sources**
- [useSessionList.ts](file://src/hooks/useSessionList.ts#L71-L73)
- [main.ts](file://electron/main.ts#L289-L292)

### File Naming Conventions
- The export produces a plain text/markdown string. There is no automatic file naming or persistence performed by the exportSession() method itself.
- To persist the export to a file, downstream integrations (e.g., clipboard consumers, external scripts, or UI actions) can:
  - Use the session name as a base filename.
  - Append a timestamp for uniqueness.
  - Save with a .md extension to preserve markdown formatting.

Example convention:
- Filename pattern: "{session.name} - {YYYYMMDD-HHMMSS}.md"
- Directory: User’s Downloads or Documents folder.

[No sources needed since this section provides general guidance]

### Integration with External Applications
- Clipboard: The UI copies the export string to the clipboard for pasting into editors, note-taking apps, or IDEs.
- Markdown-aware apps: Because the export is markdown, it renders correctly in editors supporting markdown (e.g., Obsidian, Typora, VS Code).
- Automation: External scripts can consume the exported string and route it to cloud storage, email, or document systems.

**Section sources**
- [SessionPlayback.tsx](file://src/components/SessionPlayback.tsx#L35-L42)

## Dependency Analysis
The export pipeline depends on:
- IPC handler registration for 'session:export'
- Session manager export method
- Renderer-side hook and preload exposure

```mermaid
graph LR
UI["SessionPlayback.tsx"] --> Hook["useSessionList.ts"]
Hook --> Preload["preload.ts"]
Preload --> Main["main.ts"]
Main --> SM["session-manager.ts"]
SM --> Store["Persistent Store"]
```

**Diagram sources**
- [SessionPlayback.tsx](file://src/components/SessionPlayback.tsx#L35-L42)
- [useSessionList.ts](file://src/hooks/useSessionList.ts#L71-L73)
- [preload.ts](file://electron/preload.ts#L114)
- [main.ts](file://electron/main.ts#L289-L292)
- [session-manager.ts](file://electron/services/session-manager.ts#L282-L326)

**Section sources**
- [main.ts](file://electron/main.ts#L289-L292)
- [session-manager.ts](file://electron/services/session-manager.ts#L282-L326)

## Performance Considerations
- Complexity: The export method iterates over transcript and answers arrays linearly with respect to their sizes. Time complexity is O(T + A), where T is transcript length and A is answer count.
- Memory: The method constructs a temporary array of lines and returns a single joined string. Memory usage scales linearly with output size.
- Recommendations:
  - Avoid frequent repeated exports for very large sessions.
  - Consider lazy rendering or pagination in UI if displaying large transcripts.

**Section sources**
- [session-manager.ts](file://electron/services/session-manager.ts#L282-L326)

## Troubleshooting Guide
Common issues and resolutions:
- Export returns null:
  - Cause: Session ID not found or invalid.
  - Resolution: Verify the session exists and the ID is correct.
- Empty transcript or Q&A:
  - Cause: No entries recorded during the session.
  - Resolution: Confirm recording was active and entries were marked as final when appropriate.
- Clipboard copy fails:
  - Cause: Platform restrictions or permissions.
  - Resolution: Try manual copy from the UI or paste into another application.

**Section sources**
- [session-manager.ts](file://electron/services/session-manager.ts#L282-L326)
- [SessionPlayback.tsx](file://src/components/SessionPlayback.tsx#L35-L42)

## Conclusion
The session export feature provides a straightforward, markdown-based export of interview sessions. It includes essential metadata, a chronological transcript, and a structured Q&A section. While there is no built-in batch export or file persistence, the export string can be integrated with clipboard workflows and external automation to meet diverse needs.

## Appendices

### Example Export Output (Structure)
- Top-level header: "# Session Name"
- Metadata:
  - Date: Localized date/time
  - Duration: Minutes rounded to nearest minute
  - Questions: Count of final questions
  - Optional: Resume, Position, Company
- Transcript:
  - "## Transcript"
  - Lines like "[HH:mm:ss] [Q] Text" for each entry
- Q&A:
  - "## Q&A"
  - Blocks for each answer:
    - "### Question N"
    - "**Q:** question text"
    - ""
    - "**A:** answer text"
    - ""

[No sources needed since this section describes the format conceptually]