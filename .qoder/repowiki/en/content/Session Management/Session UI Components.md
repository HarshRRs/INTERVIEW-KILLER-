# Session UI Components

<cite>
**Referenced Files in This Document**
- [SessionPanel.tsx](file://src/components/SessionPanel.tsx)
- [SessionListPanel.tsx](file://src/components/SessionListPanel.tsx)
- [SessionPlayback.tsx](file://src/components/SessionPlayback.tsx)
- [useSession.ts](file://src/hooks/useSession.ts)
- [useSessionList.ts](file://src/hooks/useSessionList.ts)
- [session.css](file://src/styles/session.css)
- [session.d.ts](file://src/types/session.d.ts)
- [session-manager.ts](file://electron/services/session-manager.ts)
- [App.tsx](file://src/App.tsx)
- [OverlayContainer.tsx](file://src/components/OverlayContainer.tsx)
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
This document provides comprehensive documentation for the session-related UI components that enable users to manage interview preparation sessions. It covers three primary components: SessionPanel for real-time session control, SessionListPanel for browsing and managing multiple sessions, and SessionPlayback for reviewing recorded sessions. The documentation explains component props, state management, event handling, styling, accessibility, and integration with the session manager service.

## Project Structure
The session UI components are organized within the React application and integrate with Electron-based session management services. The components are structured as follows:
- UI Components: SessionPanel, SessionListPanel, SessionPlayback
- Hooks: useSession, useSessionList
- Styles: session.css
- Types: session.d.ts
- Electron Service: session-manager.ts
- Integration: App.tsx, OverlayContainer.tsx

```mermaid
graph TB
subgraph "React Application"
App["App.tsx"]
Overlay["OverlayContainer.tsx"]
SessionPanel["SessionPanel.tsx"]
SessionListPanel["SessionListPanel.tsx"]
SessionPlayback["SessionPlayback.tsx"]
UseSession["useSession.ts"]
UseSessionList["useSessionList.ts"]
Styles["session.css"]
Types["session.d.ts"]
end
subgraph "Electron Service Layer"
SessionManager["session-manager.ts"]
end
App --> Overlay
Overlay --> SessionPanel
Overlay --> SessionListPanel
Overlay --> SessionPlayback
SessionPanel --> UseSession
SessionListPanel --> UseSessionList
SessionPlayback --> UseSessionList
UseSession --> SessionManager
UseSessionList --> SessionManager
SessionPanel --> Styles
SessionListPanel --> Styles
SessionPlayback --> Styles
SessionPanel --> Types
SessionListPanel --> Types
SessionPlayback --> Types
```

**Diagram sources**
- [App.tsx](file://src/App.tsx#L15-L256)
- [OverlayContainer.tsx](file://src/components/OverlayContainer.tsx#L83-L282)
- [SessionPanel.tsx](file://src/components/SessionPanel.tsx#L1-L92)
- [SessionListPanel.tsx](file://src/components/SessionListPanel.tsx#L1-L174)
- [SessionPlayback.tsx](file://src/components/SessionPlayback.tsx#L1-L139)
- [useSession.ts](file://src/hooks/useSession.ts#L27-L129)
- [useSessionList.ts](file://src/hooks/useSessionList.ts#L17-L91)
- [session-manager.ts](file://electron/services/session-manager.ts#L61-L329)
- [session.css](file://src/styles/session.css#L1-L466)
- [session.d.ts](file://src/types/session.d.ts#L1-L30)

**Section sources**
- [App.tsx](file://src/App.tsx#L15-L256)
- [OverlayContainer.tsx](file://src/components/OverlayContainer.tsx#L83-L282)

## Core Components
This section outlines the three primary session UI components and their responsibilities.

- SessionPanel: Provides controls for starting, stopping, saving, and discarding sessions. It displays recording indicators and timers and handles save confirmation dialogs.
- SessionListPanel: Displays a collapsible list of past sessions with actions for loading, renaming, and deleting sessions. It includes loading states and empty states.
- SessionPlayback: Presents a modal overlay for reviewing recorded sessions, including transcript entries and Q&A answers, with export capabilities.

**Section sources**
- [SessionPanel.tsx](file://src/components/SessionPanel.tsx#L4-L92)
- [SessionListPanel.tsx](file://src/components/SessionListPanel.tsx#L5-L174)
- [SessionPlayback.tsx](file://src/components/SessionPlayback.tsx#L5-L139)

## Architecture Overview
The session UI components integrate with React hooks that communicate with Electron IPC handlers to interact with the session manager service. The flow below illustrates the end-to-end process for session management.

```mermaid
sequenceDiagram
participant User as "User"
participant SessionPanel as "SessionPanel"
participant UseSession as "useSession"
participant ElectronAPI as "window.electronAPI"
participant SessionManager as "session-manager"
participant SessionListPanel as "SessionListPanel"
participant UseSessionList as "useSessionList"
participant SessionPlayback as "SessionPlayback"
User->>SessionPanel : Click Start/Stop
SessionPanel->>UseSession : startSession()/endSession()
UseSession->>ElectronAPI : startSession()/endSession()
ElectronAPI->>SessionManager : startSession()/endSession()
SessionManager-->>ElectronAPI : {sessionId}/result
ElectronAPI-->>UseSession : result
UseSession-->>SessionPanel : update state
User->>SessionListPanel : Expand list
SessionListPanel->>UseSessionList : refreshList()
UseSessionList->>ElectronAPI : listSessions()
ElectronAPI->>SessionManager : listSessions()
SessionManager-->>ElectronAPI : sessions[]
ElectronAPI-->>UseSessionList : sessions[]
UseSessionList-->>SessionListPanel : update state
User->>SessionListPanel : Select session
SessionListPanel->>UseSessionList : loadSession(id)
UseSessionList->>ElectronAPI : loadSession(id)
ElectronAPI->>SessionManager : loadSession(id)
SessionManager-->>ElectronAPI : session
ElectronAPI-->>UseSessionList : session
UseSessionList-->>SessionPlayback : selectedSession
User->>SessionPlayback : Export
SessionPlayback->>UseSessionList : exportSession(id)
UseSessionList->>ElectronAPI : exportSession(id)
ElectronAPI->>SessionManager : exportSession(id)
SessionManager-->>ElectronAPI : content
ElectronAPI-->>UseSessionList : content
UseSessionList-->>SessionPlayback : content
```

**Diagram sources**
- [SessionPanel.tsx](file://src/components/SessionPanel.tsx#L24-L45)
- [useSession.ts](file://src/hooks/useSession.ts#L78-L117)
- [useSessionList.ts](file://src/hooks/useSessionList.ts#L22-L77)
- [session-manager.ts](file://electron/services/session-manager.ts#L94-L190)
- [SessionListPanel.tsx](file://src/components/SessionListPanel.tsx#L80-L170)
- [SessionPlayback.tsx](file://src/components/SessionPlayback.tsx#L35-L42)

## Detailed Component Analysis

### SessionPanel Component
The SessionPanel component manages the lifecycle of a single active session, including recording state, timing, and save/discard actions.

Key Responsibilities:
- Display recording indicator and formatted duration when active
- Provide Start/Stop buttons for session control
- Handle save confirmation dialog with optional session name
- Manage end-of-session logic to decide between saving or discarding

Props:
- isActive: Boolean indicating if a session is currently active
- formattedDuration: String representing elapsed time in a readable format
- onStartSession: Function to initiate a new session
- onEndSession: Function returning a promise with hasData flag
- onSaveSession: Function to save the current session with optional name
- onDiscardSession: Function to discard the current session

State Management:
- Local state for save dialog visibility and session name input
- Delegated timer updates to the useSession hook

Event Handling:
- End button triggers onEndSession and conditionally opens save dialog
- Save and discard actions in the dialog call onSaveSession/onDiscardSession
- Start button triggers onStartSession

Accessibility and UX:
- Focus management on save dialog input
- Clear visual feedback for recording state
- Responsive button styling with hover effects

Styling:
- Uses session.css for consistent theming and animations
- Recording indicator with pulsing animation

**Section sources**
- [SessionPanel.tsx](file://src/components/SessionPanel.tsx#L4-L92)
- [session.css](file://src/styles/session.css#L1-L110)

#### SessionPanel Class Diagram
```mermaid
classDiagram
class SessionPanel {
+boolean isActive
+string formattedDuration
+function onStartSession
+function onEndSession
+function onSaveSession
+function onDiscardSession
+render() void
-handleEndClick() void
-handleSave() void
-handleDiscard() void
}
class UseSession {
+boolean isActive
+number duration
+string formattedDuration
+function startSession
+function endSession
+function saveSession
+function discardSession
+function addAnswer
}
SessionPanel --> UseSession : "uses hooks"
```

**Diagram sources**
- [SessionPanel.tsx](file://src/components/SessionPanel.tsx#L13-L92)
- [useSession.ts](file://src/hooks/useSession.ts#L27-L129)

### SessionListPanel Component
The SessionListPanel component presents a collapsible list of previously recorded sessions with actions for loading, renaming, and deleting.

Key Responsibilities:
- Display a header with expand/collapse toggle and session count
- Render a scrollable list of sessions with metadata
- Provide inline editing for renaming sessions
- Confirm before deleting sessions
- Format timestamps and durations for readability

Props:
- sessions: Array of SessionMetadata for display
- isLoading: Boolean indicating list loading state
- onLoadSession: Function to load a selected session
- onDeleteSession: Function to delete a session with promise result
- onRenameSession: Function to rename a session with promise result
- onRefresh: Function to refresh the session list

State Management:
- Local state for expanded/collapsed view
- Editing state for inline renaming
- Confirmation state for delete operations

Event Handling:
- Header click toggles expansion and triggers onRefresh when expanding
- Item click triggers onLoadSession
- Rename action sets editing state and saves on Enter or Save click
- Delete action sets confirmation state and executes on delete click

Formatting Utilities:
- formatDate: Converts timestamps to human-readable strings (Today/Yesterday/Date)
- formatDuration: Converts milliseconds to readable duration (Xh Ym or Xm)

**Section sources**
- [SessionListPanel.tsx](file://src/components/SessionListPanel.tsx#L5-L174)
- [session.css](file://src/styles/session.css#L111-L284)

#### SessionListPanel Flowchart
```mermaid
flowchart TD
Start(["Expand List"]) --> CheckLoading{"Loading?"}
CheckLoading --> |Yes| ShowLoading["Show Loading Message"]
CheckLoading --> |No| CheckEmpty{"Has Sessions?"}
CheckEmpty --> |No| ShowEmpty["Show Empty Message"]
CheckEmpty --> |Yes| RenderList["Render Session Items"]
RenderList --> ItemHover["Hover Actions Visible"]
ItemHover --> RenameAction["Rename Button Clicked"]
RenameAction --> EditMode["Enter Edit Mode"]
EditMode --> SaveRename["Save or Escape"]
SaveRename --> UpdateList["Update Session List"]
RenderList --> DeleteAction["Delete Button Clicked"]
DeleteAction --> ConfirmDelete["Show Confirmation"]
ConfirmDelete --> ConfirmYes["Confirm Yes"]
ConfirmYes --> RemoveItem["Remove From List"]
```

**Diagram sources**
- [SessionListPanel.tsx](file://src/components/SessionListPanel.tsx#L66-L170)

### SessionPlayback Component
The SessionPlayback component renders a modal overlay for reviewing recorded sessions, including transcripts and Q&A answers, with export functionality.

Key Responsibilities:
- Display session metadata (date, duration, question count)
- Present transcript entries with timestamps and question badges
- Show Q&A pairs with numbering and labels
- Provide export to clipboard functionality

Props:
- session: InterviewSession object containing all session data
- onClose: Function to close the playback view
- onExport: Function to export session content with promise result

State Management:
- Uses a ref for transcript container element
- No local state required beyond component lifecycle

Event Handling:
- Close button triggers onClose
- Export button triggers onExport and copies content to clipboard

Formatting Utilities:
- formatTime: Converts timestamp differences to readable time strings
- formatDuration: Converts milliseconds to readable duration strings

**Section sources**
- [SessionPlayback.tsx](file://src/components/SessionPlayback.tsx#L5-L139)
- [session.css](file://src/styles/session.css#L285-L466)

#### SessionPlayback Sequence Diagram
```mermaid
sequenceDiagram
participant User as "User"
participant SessionPlayback as "SessionPlayback"
participant UseSessionList as "useSessionList"
participant ElectronAPI as "window.electronAPI"
participant SessionManager as "session-manager"
User->>SessionPlayback : Click Export
SessionPlayback->>UseSessionList : exportSession(id)
UseSessionList->>ElectronAPI : exportSession(id)
ElectronAPI->>SessionManager : exportSession(id)
SessionManager-->>ElectronAPI : content
ElectronAPI-->>UseSessionList : content
UseSessionList-->>SessionPlayback : content
SessionPlayback->>SessionPlayback : Copy to Clipboard
SessionPlayback-->>User : Show Success Alert
```

**Diagram sources**
- [SessionPlayback.tsx](file://src/components/SessionPlayback.tsx#L35-L42)
- [useSessionList.ts](file://src/hooks/useSessionList.ts#L71-L73)
- [session-manager.ts](file://electron/services/session-manager.ts#L282-L326)

## Dependency Analysis
The session UI components depend on shared types, hooks, styles, and the Electron session manager service. The dependency relationships are illustrated below.

```mermaid
graph TB
SessionPanel --> Types["session.d.ts"]
SessionListPanel --> Types
SessionPlayback --> Types
SessionPanel --> UseSession["useSession.ts"]
SessionListPanel --> UseSessionList["useSessionList.ts"]
SessionPlayback --> UseSessionList
UseSession --> ElectronAPI["window.electronAPI"]
UseSessionList --> ElectronAPI
ElectronAPI --> SessionManager["session-manager.ts"]
SessionPanel --> Styles["session.css"]
SessionListPanel --> Styles
SessionPlayback --> Styles
```

**Diagram sources**
- [SessionPanel.tsx](file://src/components/SessionPanel.tsx#L1-L3)
- [SessionListPanel.tsx](file://src/components/SessionListPanel.tsx#L1-L3)
- [SessionPlayback.tsx](file://src/components/SessionPlayback.tsx#L1-L3)
- [useSession.ts](file://src/hooks/useSession.ts#L1-L1)
- [useSessionList.ts](file://src/hooks/useSessionList.ts#L1-L2)
- [session-manager.ts](file://electron/services/session-manager.ts#L1-L11)
- [session.css](file://src/styles/session.css#L1-L466)
- [session.d.ts](file://src/types/session.d.ts#L1-L30)

**Section sources**
- [session.d.ts](file://src/types/session.d.ts#L1-L30)
- [session-manager.ts](file://electron/services/session-manager.ts#L61-L329)

## Performance Considerations
- Efficient rendering: SessionListPanel uses virtualization-friendly patterns with minimal re-renders by leveraging local state and memoized callbacks.
- Timers: SessionPanel relies on the useSession hook for timer updates, avoiding unnecessary component-level timers.
- IPC batching: useSessionList batches refresh operations to prevent redundant network calls.
- Memory management: SessionPlayback unmounts without persistent state, minimizing memory footprint.

## Troubleshooting Guide
Common issues and resolutions:
- Session not saving: Verify that onEndSession returns hasData true and that onSaveSession resolves successfully. Check Electron IPC handlers for errors.
- List not updating: Ensure onRefresh is called when expanding the list and that useSessionList.refreshList is invoked.
- Export fails: Confirm that onExport returns non-null content and that clipboard permissions are granted.
- Timer not updating: Verify that useSession.startSession sets isActive and startTime correctly.

**Section sources**
- [useSession.ts](file://src/hooks/useSession.ts#L78-L117)
- [useSessionList.ts](file://src/hooks/useSessionList.ts#L22-L77)
- [session-manager.ts](file://electron/services/session-manager.ts#L140-L190)

## Conclusion
The session UI components provide a cohesive system for managing interview preparation sessions. They offer intuitive controls for session creation and review, robust state management through React hooks, and seamless integration with Electron-based session persistence. The components are styled consistently, accessible, and designed for responsive operation across different screen sizes.