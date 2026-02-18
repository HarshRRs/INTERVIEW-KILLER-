# Global Keyboard Shortcuts

<cite>
**Referenced Files in This Document**
- [shortcuts.ts](file://electron/shortcuts.ts)
- [shortcuts.js](file://dist-electron/shortcuts.js)
- [main.ts](file://electron/main.ts)
- [main.js](file://dist-electron/main.js)
- [window-manager.ts](file://electron/window-manager.ts)
- [window-manager.js](file://dist-electron/window-manager.js)
- [tray.ts](file://electron/tray.ts)
- [tray.js](file://dist-electron/tray.js)
- [ocr-overlay.ts](file://electron/ocr-overlay.ts)
- [ocr-overlay.js](file://dist-electron/ocr-overlay.js)
- [audio-sources.ts](file://electron/audio-sources.ts)
- [audio-sources.js](file://dist-electron/audio-sources.js)
- [app-config.ts](file://electron/config/app-config.ts)
- [app-config.js](file://dist-electron/config/app-config.js)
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
This document explains the global keyboard shortcuts system used by the application. It covers how shortcuts are registered, how key combinations are handled, how conflicts with system shortcuts are managed, and how the overlay can be activated stealthily without interrupting user workflows. It also documents the available shortcuts, platform-specific behaviors, and the current state of customization and persistence.

## Project Structure
The global shortcuts feature spans several modules:
- Shortcut registration and lifecycle management
- Window visibility toggling
- System tray integration
- OCR selection overlay activation
- Application initialization and shutdown hooks

```mermaid
graph TB
subgraph "Main Process"
MAIN["main.ts"]
SHORT["shortcuts.ts"]
WIN["window-manager.ts"]
TRAY["tray.ts"]
OCR["ocr-overlay.ts"]
end
MAIN --> SHORT
MAIN --> TRAY
SHORT --> WIN
SHORT --> OCR
TRAY --> WIN
```

**Diagram sources**
- [main.ts](file://electron/main.ts#L69-L118)
- [shortcuts.ts](file://electron/shortcuts.ts#L9-L38)
- [window-manager.ts](file://electron/window-manager.ts#L99-L105)
- [tray.ts](file://electron/tray.ts#L32-L59)
- [ocr-overlay.ts](file://electron/ocr-overlay.ts#L106-L156)

**Section sources**
- [main.ts](file://electron/main.ts#L69-L118)
- [shortcuts.ts](file://electron/shortcuts.ts#L9-L38)

## Core Components
- Shortcut registration module: registers two global shortcuts and handles registration status and unregistration.
- Main process orchestrator: initializes the app, creates the window, tray, and registers/unregisters shortcuts during lifecycle events.
- Window manager: toggles overlay visibility and updates mouse event handling.
- Tray: reflects overlay visibility and allows toggling via tray menu.
- OCR overlay: provides a stealth selection mechanism to capture regions without leaving the current application.

Available shortcuts:
- Toggle overlay: CommandOrControl+Shift+I
- OCR capture: CommandOrControl+Shift+O

These constants are defined centrally and used in both TypeScript and JavaScript builds.

**Section sources**
- [shortcuts.ts](file://electron/shortcuts.ts#L6-L7)
- [shortcuts.js](file://dist-electron/shortcuts.js#L10-L11)
- [app-config.ts](file://electron/config/app-config.ts#L55-L59)
- [app-config.js](file://dist-electron/config/app-config.js#L82-L86)

## Architecture Overview
The global shortcuts system integrates with Electron’s globalShortcut API and the application lifecycle. Registration occurs after the window and tray are created, and unregistration happens on app quit.

```mermaid
sequenceDiagram
participant App as "Electron App"
participant Main as "main.ts"
participant Shortcuts as "shortcuts.ts"
participant WM as "window-manager.ts"
participant Tray as "tray.ts"
App->>Main : "whenReady()"
Main->>WM : "createWindow()"
Main->>Tray : "createTray()"
Main->>Shortcuts : "registerShortcuts()"
Note over Shortcuts : "Registers CommandOrControl+Shift+I<br/>Registers CommandOrControl+Shift+O"
App->>Main : "will-quit"
Main->>Shortcuts : "unregisterShortcuts()"
```

**Diagram sources**
- [main.ts](file://electron/main.ts#L69-L118)
- [shortcuts.ts](file://electron/shortcuts.ts#L9-L38)
- [window-manager.ts](file://electron/window-manager.ts#L13-L75)
- [tray.ts](file://electron/tray.ts#L7-L29)

## Detailed Component Analysis

### Shortcut Registration and Lifecycle
- Registration: Two shortcuts are registered at startup. Each registration returns a boolean indicating success. Failures are logged.
- Unregistration: All global shortcuts are unregistered on app will-quit.
- Status check: Exposes a method to check if the overlay toggle shortcut is currently registered.

```mermaid
flowchart TD
Start(["App whenReady"]) --> CreateWin["Create main window"]
CreateWin --> CreateTray["Create system tray"]
CreateTray --> Reg["Register shortcuts"]
Reg --> RegOK{"Both registered?"}
RegOK --> |Yes| Run["Run app"]
RegOK --> |No| LogFail["Log registration failure(s)"]
LogFail --> Run
Run --> Quit["App will-quit"]
Quit --> Unreg["Unregister all shortcuts"]
```

**Diagram sources**
- [main.ts](file://electron/main.ts#L69-L118)
- [shortcuts.ts](file://electron/shortcuts.ts#L9-L38)

**Section sources**
- [shortcuts.ts](file://electron/shortcuts.ts#L9-L38)
- [shortcuts.js](file://dist-electron/shortcuts.js#L12-L32)
- [main.ts](file://electron/main.ts#L88-L114)
- [main.js](file://dist-electron/main.js#L50-L86)

### Overlay Toggle Mechanism
- Shortcut triggers a toggle between showing and hiding the overlay window.
- Visibility state is tracked and used by the tray menu to reflect current state.
- Mouse events are adjusted to allow interaction when visible and to prevent accidental clicks when hidden.

```mermaid
sequenceDiagram
participant User as "User"
participant GS as "globalShortcut"
participant Shortcuts as "shortcuts.ts"
participant WM as "window-manager.ts"
participant Tray as "tray.ts"
User->>GS : "Press CommandOrControl+Shift+I"
GS->>Shortcuts : "Invoke handler"
Shortcuts->>WM : "toggleWindow()"
WM-->>Tray : "updateTrayMenu()"
Tray-->>User : "Menu reflects new state"
```

**Diagram sources**
- [shortcuts.ts](file://electron/shortcuts.ts#L10-L13)
- [window-manager.ts](file://electron/window-manager.ts#L99-L105)
- [tray.ts](file://electron/tray.ts#L32-L59)

**Section sources**
- [window-manager.ts](file://electron/window-manager.ts#L99-L105)
- [tray.ts](file://electron/tray.ts#L32-L59)

### OCR Selection Activation
- Shortcut triggers an overlay that lets users select a screen region.
- The overlay is a transparent, always-on-top window with a crosshair and selection rectangle.
- Selection completion sends coordinates back to the main process, which captures the screen, crops the image, and performs OCR.
- ESC cancels selection.

```mermaid
sequenceDiagram
participant User as "User"
participant GS as "globalShortcut"
participant OCR as "ocr-overlay.ts"
participant DC as "desktopCapturer"
participant WM as "window-manager.ts"
User->>GS : "Press CommandOrControl+Shift+O"
GS->>OCR : "startOCRSelection()"
OCR->>OCR : "Load overlay HTML"
User->>OCR : "Drag to select region / ESC"
OCR-->>Main : "Console log with selection or cancel"
Main->>DC : "Get screen sources"
DC-->>Main : "Thumbnail"
Main->>Main : "Crop and send OCR processing"
Main-->>WM : "Send OCR result or error"
```

**Diagram sources**
- [shortcuts.ts](file://electron/shortcuts.ts#L20-L22)
- [ocr-overlay.ts](file://electron/ocr-overlay.ts#L106-L156)
- [ocr-overlay.ts](file://electron/ocr-overlay.ts#L165-L211)
- [window-manager.ts](file://electron/window-manager.ts#L77-L79)

**Section sources**
- [ocr-overlay.ts](file://electron/ocr-overlay.ts#L106-L156)
- [ocr-overlay.js](file://dist-electron/ocr-overlay.js#L107-L154)

### Platform-Specific Behaviors
- Modifier keys: The shortcuts use CommandOrControl, which maps to Cmd on macOS and Ctrl on Windows/Linux.
- Tray tooltip: Indicates the shortcut for toggling the overlay.
- Tray icon sizing: Adjusted for Windows (16x16).

**Section sources**
- [app-config.ts](file://electron/config/app-config.ts#L55-L59)
- [app-config.js](file://dist-electron/config/app-config.js#L82-L86)
- [tray.ts](file://electron/tray.ts#L20-L17)
- [tray.js](file://dist-electron/tray.js#L53-L51)

### Stealth Activation Without Workflow Interruption
- The OCR selection overlay is designed to be temporary and non-intrusive. It loads a minimal HTML page with a transparent background and an always-on-top flag.
- ESC cancels selection instantly, returning control to the user’s previous workflow.
- After selection, the overlay closes quickly and the OCR pipeline runs asynchronously, minimizing disruption.

**Section sources**
- [ocr-overlay.ts](file://electron/ocr-overlay.ts#L116-L133)
- [ocr-overlay.ts](file://electron/ocr-overlay.ts#L145-L148)
- [ocr-overlay.ts](file://electron/ocr-overlay.ts#L213-L217)

### Persistence Across Sessions and Restarts
- The current implementation does not persist shortcut preferences across sessions or system restarts. Shortcuts are registered at startup and unregistered on quit.
- There is no user preference storage for customizing shortcuts in the current codebase.

**Section sources**
- [shortcuts.ts](file://electron/shortcuts.ts#L9-L38)
- [main.ts](file://electron/main.ts#L88-L114)

### Conflict Resolution with System Shortcuts
- The application registers two global shortcuts. Conflicts depend on the operating system and other installed applications.
- The code does not implement explicit conflict detection or automatic fallback. Failures are logged when registration returns false.

**Section sources**
- [shortcuts.ts](file://electron/shortcuts.ts#L15-L18)
- [shortcuts.ts](file://electron/shortcuts.ts#L24-L26)

### Available Shortcuts
- Overlay toggle: CommandOrControl+Shift+I
- OCR capture: CommandOrControl+Shift+O

These are defined centrally and used consistently across modules.

**Section sources**
- [app-config.ts](file://electron/config/app-config.ts#L55-L59)
- [app-config.js](file://dist-electron/config/app-config.js#L82-L86)
- [shortcuts.ts](file://electron/shortcuts.ts#L6-L7)
- [shortcuts.js](file://dist-electron/shortcuts.js#L10-L11)

### Customization and User Preference Management
- No user-facing customization UI or persistent storage for shortcuts is present in the current codebase.
- Shortcuts are defined in configuration constants and used directly by the registration module.

**Section sources**
- [app-config.ts](file://electron/config/app-config.ts#L55-L59)
- [app-config.js](file://dist-electron/config/app-config.js#L82-L86)
- [shortcuts.ts](file://electron/shortcuts.ts#L9-L38)

## Dependency Analysis
The shortcut system depends on:
- Electron globalShortcut for registering and unregistering global accelerators.
- Window manager for toggling overlay visibility.
- Tray for reflecting overlay state.
- OCR overlay for region selection.

```mermaid
graph LR
SHORT["shortcuts.ts"] --> |registers| GS["Electron globalShortcut"]
SHORT --> |calls| WM["window-manager.ts"]
SHORT --> |calls| OCR["ocr-overlay.ts"]
TRAY["tray.ts"] --> |reads| WM
MAIN["main.ts"] --> |lifecycle| SHORT
```

**Diagram sources**
- [shortcuts.ts](file://electron/shortcuts.ts#L1-L38)
- [window-manager.ts](file://electron/window-manager.ts#L1-L144)
- [tray.ts](file://electron/tray.ts#L1-L65)
- [main.ts](file://electron/main.ts#L1-L120)

**Section sources**
- [shortcuts.ts](file://electron/shortcuts.ts#L1-L38)
- [window-manager.ts](file://electron/window-manager.ts#L1-L144)
- [tray.ts](file://electron/tray.ts#L1-L65)
- [main.ts](file://electron/main.ts#L1-L120)

## Performance Considerations
- Global shortcuts are lightweight and do not introduce significant overhead.
- OCR selection overlay is short-lived and uses asynchronous operations to minimize perceived latency.
- No caching or persistence is implemented for shortcuts; registration cost is minimal and occurs once per app launch.

## Troubleshooting Guide
Common issues and resolutions:
- Shortcut registration fails:
  - Verify that the application has permission to register global shortcuts on the platform.
  - Check logs for registration failure messages.
  - Ensure no other application is already using the same accelerator.
- Overlay toggle not working:
  - Confirm that the overlay toggle shortcut is registered.
  - Check that the window manager is initialized and the main window exists.
- OCR capture not triggering:
  - Ensure the OCR shortcut is registered.
  - Verify that the overlay window can be created and that desktopCapturer sources are available.
  - Check for errors related to screen capture permissions.

Operational hooks:
- Registration occurs after window and tray creation.
- Unregistration occurs on app will-quit.

**Section sources**
- [shortcuts.ts](file://electron/shortcuts.ts#L15-L18)
- [shortcuts.ts](file://electron/shortcuts.ts#L24-L26)
- [main.ts](file://electron/main.ts#L88-L114)
- [ocr-overlay.ts](file://electron/ocr-overlay.ts#L174-L183)

## Conclusion
The global keyboard shortcuts system provides two essential accelerators: overlay toggle and OCR capture. It integrates tightly with the window manager and tray, supports stealth OCR selection, and follows Electron’s lifecycle for registration and cleanup. While the current implementation does not support customization or persistence, it offers a reliable foundation that can be extended to include user preferences and persisted settings in future iterations.