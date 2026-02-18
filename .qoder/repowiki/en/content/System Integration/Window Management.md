# Window Management

<cite>
**Referenced Files in This Document**
- [electron/main.ts](file://electron/main.ts)
- [dist-electron/main.js](file://dist-electron/main.js)
- [electron/window-manager.ts](file://electron/window-manager.ts)
- [dist-electron/window-manager.js](file://dist-electron/window-manager.js)
- [electron/tray.ts](file://electron/tray.ts)
- [electron/shortcuts.ts](file://electron/shortcuts.ts)
- [electron/ocr-overlay.ts](file://electron/ocr-overlay.ts)
- [electron/preload.ts](file://electron/preload.ts)
- [src/hooks/useWindowState.ts](file://src/hooks/useWindowState.ts)
- [electron/services/session-manager.ts](file://electron/services/session-manager.ts)
- [electron/config/app-config.ts](file://electron/config/app-config.ts)
- [electron/services/logger.ts](file://electron/services/logger.ts)
- [src/components/AudioControls.tsx](file://src/components/AudioControls.tsx)
- [src/components/SettingsPanel.tsx](file://src/components/SettingsPanel.tsx)
- [src/components/SessionPanel.tsx](file://src/components/SessionPanel.tsx)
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
This document explains the window management system for the application. It covers window creation, positioning, and sizing strategies across multiple monitors, state management (focus, minimize/maximize, always-on-top), the overlay window implementation for stealth interface display, persistence of window state, multi-window coordination for audio controls, settings panel, and session management, platform-specific behaviors, native integration patterns, security considerations, configuration options, and troubleshooting guidance.

## Project Structure
The window management system spans the Electron main process, preload bridge, renderer-side hooks, and supporting services. Key areas:
- Main process orchestrates window lifecycle and IPC registration
- WindowManager encapsulates BrowserWindow creation and positioning
- Tray and global shortcuts integrate user interaction
- OCR overlay provides a transparent, always-on-top selection surface
- Preload exposes safe IPC APIs to the renderer
- Renderer-side hooks manage visibility state and UI updates
- Session manager coordinates persistent state and multi-window messaging

```mermaid
graph TB
subgraph "Main Process"
M["electron/main.ts"]
WM["electron/window-manager.ts"]
TR["electron/tray.ts"]
SC["electron/shortcuts.ts"]
OCR["electron/ocr-overlay.ts"]
SM["electron/services/session-manager.ts"]
CFG["electron/config/app-config.ts"]
LOG["electron/services/logger.ts"]
end
subgraph "Preload"
PL["electron/preload.ts"]
end
subgraph "Renderer"
HOOK["src/hooks/useWindowState.ts"]
AC["src/components/AudioControls.tsx"]
SP["src/components/SettingsPanel.tsx"]
SIP["src/components/SessionPanel.tsx"]
end
M --> WM
M --> TR
M --> SC
M --> SM
M --> OCR
M --> CFG
M --> LOG
PL --> HOOK
PL --> AC
PL --> SP
PL --> SIP
WM -. IPC .-> PL
TR -. IPC .-> PL
SC -. IPC .-> PL
OCR -. IPC .-> PL
SM -. IPC .-> PL
```

**Diagram sources**
- [electron/main.ts](file://electron/main.ts#L1-L335)
- [electron/window-manager.ts](file://electron/window-manager.ts#L1-L144)
- [electron/tray.ts](file://electron/tray.ts#L1-L65)
- [electron/shortcuts.ts](file://electron/shortcuts.ts#L1-L39)
- [electron/ocr-overlay.ts](file://electron/ocr-overlay.ts#L1-L218)
- [electron/preload.ts](file://electron/preload.ts#L1-L130)
- [src/hooks/useWindowState.ts](file://src/hooks/useWindowState.ts#L1-L38)
- [electron/services/session-manager.ts](file://electron/services/session-manager.ts#L1-L330)
- [electron/config/app-config.ts](file://electron/config/app-config.ts#L1-L95)
- [electron/services/logger.ts](file://electron/services/logger.ts#L1-L77)

**Section sources**
- [electron/main.ts](file://electron/main.ts#L1-L335)
- [electron/window-manager.ts](file://electron/window-manager.ts#L1-L144)
- [electron/preload.ts](file://electron/preload.ts#L1-L130)

## Core Components
- Main process initialization and IPC registration
- Window creation and positioning utilities
- Tray integration and global shortcuts
- OCR overlay for region selection
- Preload bridge exposing window control APIs
- Renderer hook for visibility state
- Session manager coordinating persistent state

**Section sources**
- [electron/main.ts](file://electron/main.ts#L69-L118)
- [electron/window-manager.ts](file://electron/window-manager.ts#L13-L143)
- [electron/tray.ts](file://electron/tray.ts#L7-L64)
- [electron/shortcuts.ts](file://electron/shortcuts.ts#L9-L38)
- [electron/ocr-overlay.ts](file://electron/ocr-overlay.ts#L106-L156)
- [electron/preload.ts](file://electron/preload.ts#L3-L29)
- [src/hooks/useWindowState.ts](file://src/hooks/useWindowState.ts#L3-L37)
- [electron/services/session-manager.ts](file://electron/services/session-manager.ts#L61-L329)

## Architecture Overview
The system follows a main-process-driven pattern:
- Main process creates and manages the primary BrowserWindow
- Preload exposes a typed API to renderer via contextBridge
- Renderer uses hooks to react to window visibility events
- Tray and global shortcuts toggle the overlay window
- OCR overlay is a separate always-on-top BrowserWindow
- Session manager persists interview sessions and communicates via IPC

```mermaid
sequenceDiagram
participant User as "User"
participant Tray as "Tray"
participant Shortcuts as "Global Shortcuts"
participant Main as "Main Process"
participant WM as "Window Manager"
participant Win as "BrowserWindow"
participant OCR as "OCR Overlay"
User->>Tray : Click tray icon
Tray->>WM : toggleWindow()
WM->>Win : show()/hide()
Win-->>Main : window : shown/window : hidden
Main-->>Renderer : IPC events
User->>Shortcuts : Press toggle shortcut
Shortcuts->>WM : toggleWindow()
WM->>Win : show()/hide()
User->>Shortcuts : Press OCR shortcut
Shortcuts->>Main : startOCRSelection()
Main->>OCR : startOCRSelection()
OCR->>OCR : create overlay window
OCR-->>Main : selection/cancel
Main-->>Renderer : OCR events
```

**Diagram sources**
- [electron/main.ts](file://electron/main.ts#L124-L144)
- [electron/window-manager.ts](file://electron/window-manager.ts#L81-L109)
- [electron/tray.ts](file://electron/tray.ts#L24-L27)
- [electron/shortcuts.ts](file://electron/shortcuts.ts#L10-L22)
- [electron/ocr-overlay.ts](file://electron/ocr-overlay.ts#L106-L156)

## Detailed Component Analysis

### Window Creation and Positioning
- The primary window is created with fixed size and positioned at the top-right of the primary display by default. It is always-on-top, transparent background, and ignores mouse events when hidden.
- Centering positions the window near the top-center for teleprompter-like use.
- Reset restores the default top-right position.
- Content protection is enabled to prevent screen sharing.

```mermaid
flowchart TD
Start(["createWindow"]) --> GetDisplay["Get primary display work area"]
GetDisplay --> ComputePos["Compute default x,y<br/>and size"]
ComputePos --> NewWin["Create BrowserWindow<br/>with preferences"]
NewWin --> DevTools["Open DevTools"]
DevTools --> ContentProt["Enable content protection"]
ContentProt --> Load["Load dev server or bundled index"]
Load --> OnFail["Handle did-fail-load"]
OnFail --> Cleanup["Cleanup on closed"]
Cleanup --> End(["Ready"])
```

**Diagram sources**
- [electron/window-manager.ts](file://electron/window-manager.ts#L13-L75)

**Section sources**
- [electron/window-manager.ts](file://electron/window-manager.ts#L13-L75)
- [electron/window-manager.ts](file://electron/window-manager.ts#L114-L143)
- [dist-electron/window-manager.js](file://dist-electron/window-manager.js#L53-L108)
- [dist-electron/window-manager.js](file://dist-electron/window-manager.js#L142-L166)

### Focus Handling and Minimize/Maximize Behavior
- Single-instance lock ensures only one app instance runs; second instances focus the existing window.
- On activation or tray click, the window is shown and focused.
- The window is configured to be focusable and supports toggling visibility.

```mermaid
sequenceDiagram
participant App as "Electron App"
participant Main as "Main Process"
participant WM as "Window Manager"
participant Win as "BrowserWindow"
App->>Main : second-instance
Main->>Win : restore() if minimized
Main->>Win : focus()
Main->>Win : show()
App->>Main : activate
Main->>WM : showWindow()
```

**Diagram sources**
- [electron/main.ts](file://electron/main.ts#L49-L59)
- [electron/main.ts](file://electron/main.ts#L116-L118)
- [electron/window-manager.ts](file://electron/window-manager.ts#L81-L88)

**Section sources**
- [electron/main.ts](file://electron/main.ts#L49-L59)
- [electron/main.ts](file://electron/main.ts#L116-L118)
- [electron/window-manager.ts](file://electron/window-manager.ts#L81-L88)

### Always-On-Top and Mouse Event Handling
- The main window is always-on-top and can ignore mouse events when hidden to avoid accidental interactions.
- Visibility state is tracked locally to coordinate UI updates.

```mermaid
flowchart TD
Hide["hideWindow()"] --> SetIgnore["setIgnoreMouseEvents(true,<br/>forward:true)"]
Hide --> SendHidden["send 'window:hidden'"]
Hide --> FlagOff["isVisible=false"]
Show["showWindow()"] --> SetListen["setIgnoreMouseEvents(false)"]
Show --> SendShown["send 'window:shown'"]
Show --> FlagOn["isVisible=true"]
```

**Diagram sources**
- [electron/window-manager.ts](file://electron/window-manager.ts#L90-L109)

**Section sources**
- [electron/window-manager.ts](file://electron/window-manager.ts#L90-L109)

### Overlay Window Implementation (Stealth Interface)
- An OCR overlay window is created as a transparent, fullscreen, always-on-top BrowserWindow.
- It renders an HTML overlay with selection UI and captures console messages to detect selections or cancellations.
- On selection, the main window receives OCR processing events and displays results.

```mermaid
sequenceDiagram
participant User as "User"
participant Main as "Main Process"
participant OCR as "OCR Overlay"
participant Desktop as "desktopCapturer"
participant Win as "BrowserWindow"
User->>Main : Request OCR selection
Main->>OCR : startOCRSelection()
OCR->>OCR : Create transparent BrowserWindow
OCR->>User : Render selection UI
User-->>OCR : Select region or ESC
OCR-->>Main : console.log('OCR_SELECTION : '... or 'OCR_CANCELLED')
Main->>Desktop : getSources(screen)
Desktop-->>Main : thumbnail
Main->>Win : send 'ocr : processing'
Main->>Win : send 'ocr : text-extracted' or 'ocr : error'
```

**Diagram sources**
- [electron/ocr-overlay.ts](file://electron/ocr-overlay.ts#L106-L156)
- [electron/ocr-overlay.ts](file://electron/ocr-overlay.ts#L165-L217)

**Section sources**
- [electron/ocr-overlay.ts](file://electron/ocr-overlay.ts#L106-L156)
- [electron/ocr-overlay.ts](file://electron/ocr-overlay.ts#L165-L217)

### Multi-Window Coordination
- The main window holds references to the primary BrowserWindow used by other services (e.g., session manager).
- IPC channels expose window control and state to the renderer via preload.
- Renderer hooks subscribe to window visibility events to update UI state.

```mermaid
classDiagram
class WindowManager {
+createWindow()
+getWindow()
+showWindow()
+hideWindow()
+centerWindow()
+resetWindowPosition()
}
class SessionManager {
+setMainWindow(window)
+startSession()
+endSession()
+saveSession()
+listSessions()
+loadSession(id)
+deleteSession(id)
+renameSession(id,newName)
+exportSession(id)
}
class Tray {
+createTray()
+updateTrayMenu()
}
class Preload {
+exposeInMainWorld()
}
WindowManager <.. SessionManager : "mainWindow reference"
Tray --> WindowManager : "toggleWindow()"
Preload --> WindowManager : "window : * handlers"
```

**Diagram sources**
- [electron/window-manager.ts](file://electron/window-manager.ts#L13-L143)
- [electron/services/session-manager.ts](file://electron/services/session-manager.ts#L61-L68)
- [electron/tray.ts](file://electron/tray.ts#L7-L64)
- [electron/preload.ts](file://electron/preload.ts#L3-L29)

**Section sources**
- [electron/services/session-manager.ts](file://electron/services/session-manager.ts#L61-L68)
- [electron/preload.ts](file://electron/preload.ts#L3-L29)
- [src/hooks/useWindowState.ts](file://src/hooks/useWindowState.ts#L3-L37)

### Platform-Specific Behaviors and Native Integration
- Tray icon is resized appropriately on Windows.
- Global shortcuts are registered for toggling the overlay and starting OCR selection.
- Content protection prevents screen sharing of the main window.
- Sandbox is temporarily disabled during development to simplify permissions.

**Section sources**
- [electron/tray.ts](file://electron/tray.ts#L14-L17)
- [electron/shortcuts.ts](file://electron/shortcuts.ts#L9-L29)
- [electron/window-manager.ts](file://electron/window-manager.ts#L46-L47)
- [electron/window-manager.ts](file://electron/window-manager.ts#L38-L39)

### Window Persistence and Restoration
- The system does not persist window geometry or position across sessions in the analyzed code.
- To implement persistence, store last known position/size in the session store and restore on startup.

**Section sources**
- [electron/services/session-manager.ts](file://electron/services/session-manager.ts#L57-L59)
- [electron/config/app-config.ts](file://electron/config/app-config.ts#L44-L47)

### Security Considerations
- Content protection is enabled to mitigate screen sharing.
- Sandboxing is disabled in development to simplify debugging; consider enabling it in production.
- Focus stealing prevention is handled by single-instance lock and explicit focus/restore logic.

**Section sources**
- [electron/window-manager.ts](file://electron/window-manager.ts#L46-L47)
- [electron/window-manager.ts](file://electron/window-manager.ts#L38-L39)
- [electron/main.ts](file://electron/main.ts#L43-L59)

### Configuration Options
- Centralized configuration includes window defaults, audio buffer sizes, session limits, OCR thresholds, keyboard shortcuts, and storage names.

**Section sources**
- [electron/config/app-config.ts](file://electron/config/app-config.ts#L20-L59)
- [electron/config/app-config.ts](file://electron/config/app-config.ts#L62-L74)

## Dependency Analysis
The main process depends on WindowManager, Tray, Shortcuts, OCR overlay, and Session Manager. Preload bridges to renderer. Renderer consumes hooks and components.

```mermaid
graph LR
Main["electron/main.ts"] --> WM["window-manager.ts"]
Main --> TR["tray.ts"]
Main --> SC["shortcuts.ts"]
Main --> OCR["ocr-overlay.ts"]
Main --> SM["session-manager.ts"]
PL["preload.ts"] --> HOOK["useWindowState.ts"]
PL --> AC["AudioControls.tsx"]
PL --> SP["SettingsPanel.tsx"]
PL --> SIP["SessionPanel.tsx"]
```

**Diagram sources**
- [electron/main.ts](file://electron/main.ts#L6-L18)
- [electron/preload.ts](file://electron/preload.ts#L1-L130)

**Section sources**
- [electron/main.ts](file://electron/main.ts#L6-L18)
- [electron/preload.ts](file://electron/preload.ts#L1-L130)

## Performance Considerations
- Avoid unnecessary re-renders by using local visibility state in the renderer hook.
- Debounce or throttle IPC listeners for frequent events (e.g., audio transcript updates).
- Keep overlay window minimal and avoid heavy DOM manipulation.

## Troubleshooting Guide
- Window fails to load in production: The main process attempts multiple loading strategies and logs failure details. Verify bundled path resolution and fallback logic.
- DevTools not opening: The window forces DevTools to open immediately after creation.
- OCR selection not detected: Ensure overlay window is created and console messages are captured; verify selection size threshold.
- Tray icon missing or incorrect size: On Windows, the icon is resized; confirm resource paths and platform checks.
- Focus issues: Confirm single-instance lock and explicit focus/restore on second-instance and activate events.

**Section sources**
- [electron/window-manager.ts](file://electron/window-manager.ts#L50-L63)
- [electron/window-manager.ts](file://electron/window-manager.ts#L43-L44)
- [electron/ocr-overlay.ts](file://electron/ocr-overlay.ts#L135-L148)
- [electron/tray.ts](file://electron/tray.ts#L14-L17)
- [electron/main.ts](file://electron/main.ts#L49-L59)
- [electron/main.ts](file://electron/main.ts#L116-L118)

## Conclusion
The window management system centers around a robust main-process orchestration with a clear preload bridge to the renderer. It provides a stealth overlay, integrates tray and global shortcuts, and coordinates with session management. While persistence is not currently implemented, the architecture supports adding it via the session store. Security and platform-specific behaviors are addressed through content protection, sandboxing considerations, and native integrations.

## Appendices

### IPC Channels for Window Controls
- window:toggle
- window:show
- window:hide
- window:center
- window:reset-position
- window:shown
- window:hidden

**Section sources**
- [electron/main.ts](file://electron/main.ts#L124-L144)
- [electron/preload.ts](file://electron/preload.ts#L4-L25)

### Renderer Hooks and Components
- useWindowState: subscribes to window visibility events and exposes toggle/show/hide actions
- AudioControls: manages audio source selection and capture initiation
- SettingsPanel: handles API key and language settings
- SessionPanel: controls session lifecycle and saving

**Section sources**
- [src/hooks/useWindowState.ts](file://src/hooks/useWindowState.ts#L3-L37)
- [src/components/AudioControls.tsx](file://src/components/AudioControls.tsx#L11-L42)
- [src/components/SettingsPanel.tsx](file://src/components/SettingsPanel.tsx#L16-L40)
- [src/components/SessionPanel.tsx](file://src/components/SessionPanel.tsx#L13-L31)