# System Tray Integration

<cite>
**Referenced Files in This Document**
- [electron/tray.ts](file://electron/tray.ts)
- [dist-electron/tray.js](file://dist-electron/tray.js)
- [electron/main.ts](file://electron/main.ts)
- [dist-electron/main.js](file://dist-electron/main.js)
- [electron/window-manager.ts](file://electron/window-manager.ts)
- [dist-electron/window-manager.js](file://dist-electron/window-manager.js)
- [electron/shortcuts.ts](file://electron/shortcuts.ts)
- [dist-electron/shortcuts.js](file://dist-electron/shortcuts.js)
- [electron/services/session-manager.ts](file://electron/services/session-manager.ts)
- [dist-electron/services/session-manager.js](file://dist-electron/services/session-manager.js)
- [electron/audio-sources.ts](file://electron/audio-sources.ts)
- [dist-electron/audio-sources.js](file://dist-electron/audio-sources.js)
- [electron/config/app-config.ts](file://electron/config/app-config.ts)
- [dist-electron/config/app-config.js](file://dist-electron/config/app-config.js)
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
This document explains the system tray integration for the application, covering tray icon creation, menu operations, background operation modes, and platform-specific behaviors. It details the tray menu structure (show/hide overlay, settings placeholder, quit), notification handling for audio status and session updates, and how tray interactions toggle window visibility. It also covers platform differences for Windows, macOS, and Linux, tray icon states and tooltips, and persistence across application lifecycle events.

## Project Structure
The tray integration spans the main Electron process, window management, keyboard shortcuts, and session management. The tray module creates and manages the tray icon and context menu, while the window manager controls overlay visibility and state. Shortcuts provide alternate ways to toggle the overlay and trigger OCR selection. Session management persists interview sessions and notifies the renderer about auto-save events.

```mermaid
graph TB
subgraph "Main Process"
MAIN["electron/main.ts"]
TRAY["electron/tray.ts"]
WINMGR["electron/window-manager.ts"]
SHORTCUTS["electron/shortcuts.ts"]
SESSION["electron/services/session-manager.ts"]
AUDIO["electron/audio-sources.ts"]
CONFIG["electron/config/app-config.ts"]
end
subgraph "Renderer"
RENDERER["Renderer UI"]
end
MAIN --> TRAY
MAIN --> WINMGR
MAIN --> SHORTCUTS
MAIN --> SESSION
MAIN --> AUDIO
MAIN --> CONFIG
TRAY --> WINMGR
SHORTCUTS --> WINMGR
SHORTCUTS --> TRAY
SESSION --> MAIN
AUDIO --> MAIN
WINMGR --> RENDERER
```

**Diagram sources**
- [electron/main.ts](file://electron/main.ts#L69-L118)
- [electron/tray.ts](file://electron/tray.ts#L7-L30)
- [electron/window-manager.ts](file://electron/window-manager.ts#L13-L75)
- [electron/shortcuts.ts](file://electron/shortcuts.ts#L9-L29)
- [electron/services/session-manager.ts](file://electron/services/session-manager.ts#L61-L118)
- [electron/audio-sources.ts](file://electron/audio-sources.ts#L9-L26)
- [electron/config/app-config.ts](file://electron/config/app-config.ts#L14-L74)

**Section sources**
- [electron/main.ts](file://electron/main.ts#L69-L118)
- [electron/tray.ts](file://electron/tray.ts#L7-L30)
- [electron/window-manager.ts](file://electron/window-manager.ts#L13-L75)
- [electron/shortcuts.ts](file://electron/shortcuts.ts#L9-L29)
- [electron/services/session-manager.ts](file://electron/services/session-manager.ts#L61-L118)
- [electron/audio-sources.ts](file://electron/audio-sources.ts#L9-L26)
- [electron/config/app-config.ts](file://electron/config/app-config.ts#L14-L74)

## Core Components
- Tray module: Creates the tray icon, sets tooltip, builds the context menu, and handles click events to toggle the overlay.
- Window manager: Controls overlay visibility, position, and state, and communicates state to the renderer.
- Shortcuts: Registers global shortcuts to toggle the overlay and start OCR selection.
- Session manager: Manages interview sessions, auto-save intervals, and IPC notifications to the renderer.
- Audio sources: Provides audio capture source enumeration for audio-related features.

**Section sources**
- [electron/tray.ts](file://electron/tray.ts#L7-L65)
- [electron/window-manager.ts](file://electron/window-manager.ts#L81-L109)
- [electron/shortcuts.ts](file://electron/shortcuts.ts#L9-L39)
- [electron/services/session-manager.ts](file://electron/services/session-manager.ts#L192-L206)
- [electron/audio-sources.ts](file://electron/audio-sources.ts#L9-L26)

## Architecture Overview
The tray integrates with the main process initialization, window lifecycle, and IPC channels. On startup, the main process creates the window, initializes auto-update, creates the tray, registers shortcuts, and registers IPC handlers. The tray menu dynamically reflects the overlay visibility and provides a quit action. Global shortcuts and tray clicks both toggle the overlay and refresh the tray menu.

```mermaid
sequenceDiagram
participant App as "Electron App"
participant Main as "Main Process (main.ts)"
participant Tray as "Tray (tray.ts)"
participant WinMgr as "Window Manager (window-manager.ts)"
participant Renderer as "Renderer"
App->>Main : "whenReady()"
Main->>WinMgr : "createWindow()"
Main->>Main : "initialize auto-update"
Main->>Tray : "createTray()"
Main->>Main : "registerShortcuts()"
Main->>Main : "registerIpcHandlers()"
Main->>WinMgr : "showWindow()"
Tray->>WinMgr : "toggleWindow() on click"
WinMgr-->>Renderer : "send 'window : shown' or 'window : hidden'"
Tray->>Tray : "updateTrayMenu()"
```

**Diagram sources**
- [electron/main.ts](file://electron/main.ts#L69-L118)
- [electron/tray.ts](file://electron/tray.ts#L24-L29)
- [electron/window-manager.ts](file://electron/window-manager.ts#L99-L109)

**Section sources**
- [electron/main.ts](file://electron/main.ts#L69-L118)
- [electron/tray.ts](file://electron/tray.ts#L24-L29)
- [electron/window-manager.ts](file://electron/window-manager.ts#L99-L109)

## Detailed Component Analysis

### Tray Icon Implementation and Menu Operations
- Icon loading: Resolves the icon path differently for packaged vs development environments and resizes for Windows.
- Tooltip: Sets a descriptive tooltip indicating the overlay toggle shortcut.
- Click behavior: Toggles overlay visibility and refreshes the tray menu to reflect current state.
- Context menu template: Dynamically built with a show/hide overlay item, a disabled settings placeholder, and a quit action.

```mermaid
flowchart TD
Start(["Tray Click Event"]) --> Toggle["toggleWindow()"]
Toggle --> Refresh["updateTrayMenu()"]
Refresh --> Build["Build Menu Template"]
Build --> ShowHide{"Overlay Visible?"}
ShowHide --> |Yes| LabelHide["Label: Hide Overlay"]
ShowHide --> |No| LabelShow["Label: Show Overlay"]
LabelHide --> ClickHide["Click: toggleWindow()"]
LabelShow --> ClickShow["Click: toggleWindow()"]
ClickHide --> End(["Menu Updated"])
ClickShow --> End
```

**Diagram sources**
- [electron/tray.ts](file://electron/tray.ts#L24-L29)
- [electron/tray.ts](file://electron/tray.ts#L32-L60)
- [electron/window-manager.ts](file://electron/window-manager.ts#L99-L109)

**Section sources**
- [electron/tray.ts](file://electron/tray.ts#L7-L30)
- [electron/tray.ts](file://electron/tray.ts#L32-L60)
- [electron/window-manager.ts](file://electron/window-manager.ts#L99-L109)

### Background Operation Modes and Lifecycle Management
- Single instance enforcement prevents multiple app instances; second instances focus the existing window.
- Window-all-closed behavior keeps the app running in the tray on non-macOS platforms.
- Will-quit unregisters global shortcuts during shutdown.
- Activate event ensures the overlay is shown when the dock/taskbar icon is activated.

```mermaid
flowchart TD
A["App Ready"] --> B["Create Window"]
B --> C["Create Tray"]
C --> D["Register Shortcuts"]
D --> E["Register IPC Handlers"]
E --> F["Show Window"]
G["Window Closed"] --> H{"Platform == macOS?"}
H --> |Yes| I["Close App"]
H --> |No| J["Keep App in Tray"]
K["App Quit"] --> L["Unregister Shortcuts"]
```

**Diagram sources**
- [electron/main.ts](file://electron/main.ts#L49-L59)
- [electron/main.ts](file://electron/main.ts#L104-L118)
- [electron/main.ts](file://electron/main.ts#L111-L114)

**Section sources**
- [electron/main.ts](file://electron/main.ts#L49-L59)
- [electron/main.ts](file://electron/main.ts#L104-L118)
- [electron/main.ts](file://electron/main.ts#L111-L114)

### Tray Menu Structure and Actions
- Show/Hide Overlay: Toggles overlay visibility and updates the menu label accordingly.
- Settings: Placeholder item currently disabled; intended for future settings access.
- Quit Interview Copilot: Terminates the application.

```mermaid
classDiagram
class TrayMenu {
+label : string
+enabled : boolean
+click() : void
}
class ShowHideAction {
+toggleWindow() : void
+updateTrayMenu() : void
}
class QuitAction {
+app.quit() : void
}
TrayMenu --> ShowHideAction : "click"
TrayMenu --> QuitAction : "click"
```

**Diagram sources**
- [electron/tray.ts](file://electron/tray.ts#L37-L59)

**Section sources**
- [electron/tray.ts](file://electron/tray.ts#L37-L59)

### Notification Handling for Audio Status, Session Updates, and System Alerts
- Audio transcript updates: The main process buffers recent transcript entries and forwards them to the active session.
- Session auto-save: The session manager periodically auto-saves sessions and notifies the renderer via IPC.
- System alerts: While not explicitly implemented, the tray menu provides a foundation for adding alert indicators or dynamic menu items.

```mermaid
sequenceDiagram
participant Renderer as "Renderer"
participant Main as "Main Process"
participant Session as "Session Manager"
Renderer->>Main : "audio : transcript-update"
Main->>Main : "buffer transcript entries"
Main->>Session : "addTranscriptEntry(entry)"
Session->>Session : "autoSave() on interval"
Session->>Renderer : "session : auto-saved"
```

**Diagram sources**
- [electron/main.ts](file://electron/main.ts#L155-L171)
- [electron/services/session-manager.ts](file://electron/services/session-manager.ts#L192-L206)

**Section sources**
- [electron/main.ts](file://electron/main.ts#L155-L171)
- [electron/services/session-manager.ts](file://electron/services/session-manager.ts#L192-L206)

### Stealth Mode Activation Through Tray Interactions and Window State Management
- Toggle via tray click: The tray click handler toggles overlay visibility and refreshes the menu.
- Toggle via global shortcut: The registered shortcut toggles the overlay and updates the tray menu.
- Window state synchronization: The window manager tracks visibility and sends renderer notifications on show/hide.

```mermaid
sequenceDiagram
participant User as "User"
participant Tray as "Tray"
participant Shortcuts as "Global Shortcuts"
participant WinMgr as "Window Manager"
participant Renderer as "Renderer"
User->>Tray : "Click Tray Icon"
Tray->>WinMgr : "toggleWindow()"
WinMgr-->>Renderer : "window : hidden or window : shown"
Tray->>Tray : "updateTrayMenu()"
User->>Shortcuts : "Ctrl+Shift+I"
Shortcuts->>WinMgr : "toggleWindow()"
WinMgr-->>Renderer : "window : hidden or window : shown"
Shortcuts->>Tray : "updateTrayMenu()"
```

**Diagram sources**
- [electron/tray.ts](file://electron/tray.ts#L24-L29)
- [electron/shortcuts.ts](file://electron/shortcuts.ts#L10-L13)
- [electron/window-manager.ts](file://electron/window-manager.ts#L99-L109)

**Section sources**
- [electron/tray.ts](file://electron/tray.ts#L24-L29)
- [electron/shortcuts.ts](file://electron/shortcuts.ts#L10-L13)
- [electron/window-manager.ts](file://electron/window-manager.ts#L99-L109)

### Platform-Specific Tray Behaviors
- Windows: Tray icon is resized to 16x16 for proper display in the system tray.
- macOS: The application remains active in the dock; window-all-closed does not quit the app.
- Linux: Similar to Windows; the tray icon is created and managed by the platform’s notification area.

```mermaid
flowchart TD
P["Platform Detection"] --> W{"Windows?"}
W --> |Yes| R["Resize Icon to 16x16"]
W --> |No| N["Use Default Icon Size"]
P --> M{"macOS?"}
M --> |Yes| K["Keep App Running on Window Close"]
M --> |No| L["Do Not Quit on Window Close"]
```

**Diagram sources**
- [electron/tray.ts](file://electron/tray.ts#L15-L17)
- [electron/main.ts](file://electron/main.ts#L104-L109)

**Section sources**
- [electron/tray.ts](file://electron/tray.ts#L15-L17)
- [electron/main.ts](file://electron/main.ts#L104-L109)

### Tray Icon States, Tooltips, and Contextual Menu Actions
- Icon states: Derived from overlay visibility; the menu label flips between show/hide based on current state.
- Tooltip: Descriptive message indicating the overlay toggle shortcut.
- Contextual actions: Dynamic show/hide, disabled settings placeholder, and quit.

```mermaid
classDiagram
class TrayIcon {
+tooltip : string
+image : NativeImage
+setContextMenu(Menu) : void
}
class MenuTemplate {
+items : MenuItem[]
}
TrayIcon --> MenuTemplate : "setContextMenu"
```

**Diagram sources**
- [electron/tray.ts](file://electron/tray.ts#L20-L22)
- [electron/tray.ts](file://electron/tray.ts#L37-L59)

**Section sources**
- [electron/tray.ts](file://electron/tray.ts#L20-L22)
- [electron/tray.ts](file://electron/tray.ts#L37-L59)

### Tray Persistence Across System Restarts and Application Lifecycle
- Single instance lock ensures only one app instance runs; subsequent launches focus the existing window.
- Lifecycle events:
  - window-all-closed: Keeps the app running in the tray on non-macOS platforms.
  - will-quit: Unregisters global shortcuts during shutdown.
  - activate: Ensures the overlay is shown when the app is activated.

**Section sources**
- [electron/main.ts](file://electron/main.ts#L49-L59)
- [electron/main.ts](file://electron/main.ts#L104-L118)
- [electron/main.ts](file://electron/main.ts#L111-L114)

## Dependency Analysis
The tray module depends on the window manager for visibility state and on the main process for initialization and IPC registration. Shortcuts depend on the window manager and tray to maintain consistent state. Session management depends on the main window reference to send IPC notifications to the renderer.

```mermaid
graph LR
Tray["tray.ts"] --> WinMgr["window-manager.ts"]
Tray --> Main["main.ts"]
Shortcuts["shortcuts.ts"] --> WinMgr
Shortcuts --> Tray
Session["session-manager.ts"] --> Main
Main --> Audio["audio-sources.ts"]
Main --> Config["app-config.ts"]
```

**Diagram sources**
- [electron/tray.ts](file://electron/tray.ts#L3-L4)
- [electron/shortcuts.ts](file://electron/shortcuts.ts#L2-L3)
- [electron/services/session-manager.ts](file://electron/services/session-manager.ts#L66-L68)
- [electron/main.ts](file://electron/main.ts#L6-L18)

**Section sources**
- [electron/tray.ts](file://electron/tray.ts#L3-L4)
- [electron/shortcuts.ts](file://electron/shortcuts.ts#L2-L3)
- [electron/services/session-manager.ts](file://electron/services/session-manager.ts#L66-L68)
- [electron/main.ts](file://electron/main.ts#L6-L18)

## Performance Considerations
- Tray icon resizing occurs once during creation; avoid repeated resizing operations.
- Menu rebuilds occur on each click or shortcut invocation; keep menu templates minimal.
- Auto-save intervals for sessions balance persistence frequency with performance; adjust based on workload.

## Troubleshooting Guide
- Tray icon not visible:
  - Verify icon path resolution for packaged vs development environments.
  - Confirm platform-specific icon sizing on Windows.
- Menu not updating after toggle:
  - Ensure the tray menu is rebuilt after toggling the overlay.
  - Confirm the click handler invokes the menu update routine.
- Shortcut conflicts:
  - Check that the registered shortcut is not blocked by the OS or other applications.
  - Validate that the shortcut registration returns successful.
- Overlay not hiding/showing:
  - Confirm the window manager visibility flag is toggled and renderer notifications are sent.
  - Verify the overlay is always-on-top and ignore-mouse-events behavior is applied on hide.
- Session auto-save not notifying renderer:
  - Ensure the main window reference is set in the session manager.
  - Confirm the IPC channel for auto-save notifications is handled in the renderer.

**Section sources**
- [electron/tray.ts](file://electron/tray.ts#L8-L17)
- [electron/tray.ts](file://electron/tray.ts#L24-L29)
- [electron/shortcuts.ts](file://electron/shortcuts.ts#L10-L13)
- [electron/window-manager.ts](file://electron/window-manager.ts#L99-L109)
- [electron/services/session-manager.ts](file://electron/services/session-manager.ts#L66-L68)
- [electron/main.ts](file://electron/main.ts#L77-L78)

## Conclusion
The tray integration provides a concise and reliable way to control the overlay, manage background operations, and offer quick access to quit the application. The dynamic menu reflects overlay state, while global shortcuts and tray interactions keep the user experience consistent. Platform-specific adjustments ensure compatibility across Windows, macOS, and Linux. Extending the tray with settings access and alert indicators would further enhance usability.