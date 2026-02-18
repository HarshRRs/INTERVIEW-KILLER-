# System Integration

<cite>
**Referenced Files in This Document**
- [main.ts](file://electron/main.ts)
- [tray.ts](file://electron/tray.ts)
- [shortcuts.ts](file://electron/shortcuts.ts)
- [window-manager.ts](file://electron/window-manager.ts)
- [auto-update.ts](file://electron/services/auto-update.ts)
- [error-handler.ts](file://electron/services/error-handler.ts)
- [logger.ts](file://electron/services/logger.ts)
- [app-config.ts](file://electron/config/app-config.ts)
- [context-manager.ts](file://electron/services/context-manager.ts)
- [session-manager.ts](file://electron/services/session-manager.ts)
- [ocr-overlay.ts](file://electron/ocr-overlay.ts)
- [audio-sources.ts](file://electron/audio-sources.ts)
- [preload.ts](file://electron/preload.ts)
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
This document explains the system integration features of the application, focusing on:
- System tray implementation with menu operations and background operation modes
- Global keyboard shortcuts for quick access and stealth activation
- Window management including positioning, focus handling, and multi-monitor awareness
- Auto-update mechanism for seamless application updates
- Error handling and logging systems for robust operation
- Platform-specific considerations for Windows, macOS, and Linux
- Security implications of system-level integration and permission requirements
- Configuration options for system integration behaviors
- Troubleshooting guidance for common integration issues

## Project Structure
The system integration features are implemented primarily in the Electron main process under the electron directory. Key modules include:
- Tray and shortcuts for system-level activation
- Window manager for overlay positioning and visibility
- Auto-update service for background updates
- Error handling and logging for resilience
- OCR overlay for screen region capture
- Audio sources enumeration for capture targets
- Preload bridge exposing safe IPC APIs to the renderer

```mermaid
graph TB
subgraph "Main Process"
MAIN["main.ts"]
TRAY["tray.ts"]
SHORT["shortcuts.ts"]
WINM["window-manager.ts"]
AU["services/auto-update.ts"]
EH["services/error-handler.ts"]
LG["services/logger.ts"]
CFG["config/app-config.ts"]
CTX["services/context-manager.ts"]
SES["services/session-manager.ts"]
OCR["ocr-overlay.ts"]
AUD["audio-sources.ts"]
end
subgraph "Preload Bridge"
PL["preload.ts"]
end
MAIN --> TRAY
MAIN --> SHORT
MAIN --> WINM
MAIN --> AU
MAIN --> EH
MAIN --> LG
MAIN --> CTX
MAIN --> SES
MAIN --> OCR
MAIN --> AUD
PL --> MAIN
```

**Diagram sources**
- [main.ts](file://electron/main.ts#L1-L335)
- [tray.ts](file://electron/tray.ts#L1-L65)
- [shortcuts.ts](file://electron/shortcuts.ts#L1-L39)
- [window-manager.ts](file://electron/window-manager.ts#L1-L144)
- [auto-update.ts](file://electron/services/auto-update.ts#L1-L125)
- [error-handler.ts](file://electron/services/error-handler.ts#L1-L131)
- [logger.ts](file://electron/services/logger.ts#L1-L77)
- [app-config.ts](file://electron/config/app-config.ts#L1-L95)
- [context-manager.ts](file://electron/services/context-manager.ts#L1-L268)
- [session-manager.ts](file://electron/services/session-manager.ts#L1-L330)
- [ocr-overlay.ts](file://electron/ocr-overlay.ts#L1-L218)
- [audio-sources.ts](file://electron/audio-sources.ts#L1-L27)
- [preload.ts](file://electron/preload.ts#L1-L130)

**Section sources**
- [main.ts](file://electron/main.ts#L1-L335)
- [app-config.ts](file://electron/config/app-config.ts#L1-L95)

## Core Components
- System Tray: Creates a persistent icon, sets tooltip, and provides a dynamic context menu with toggle and quit actions.
- Global Shortcuts: Registers overlay toggle and OCR selection shortcuts with platform-agnostic registration.
- Window Manager: Controls overlay visibility, positions the window, and handles multi-display scenarios.
- Auto-Update: Initializes updater, subscribes to lifecycle events, and coordinates user prompts for downloads and installs.
- Error Handling: Sets up global exception/rejection handlers, renderer crash recovery, and IPC error wrapping.
- Logging: Centralized logger with file rotation, console transport, and performance metrics.
- OCR Overlay: Fullscreen transparent overlay for region selection and screen capture.
- Audio Sources: Enumerates window/screen sources for capture.
- Preload Bridge: Exposes safe IPC channels to the renderer.

**Section sources**
- [tray.ts](file://electron/tray.ts#L1-L65)
- [shortcuts.ts](file://electron/shortcuts.ts#L1-L39)
- [window-manager.ts](file://electron/window-manager.ts#L1-L144)
- [auto-update.ts](file://electron/services/auto-update.ts#L1-L125)
- [error-handler.ts](file://electron/services/error-handler.ts#L1-L131)
- [logger.ts](file://electron/services/logger.ts#L1-L77)
- [ocr-overlay.ts](file://electron/ocr-overlay.ts#L1-L218)
- [audio-sources.ts](file://electron/audio-sources.ts#L1-L27)
- [preload.ts](file://electron/preload.ts#L1-L130)

## Architecture Overview
The system integrates at the Electron main process boundary. The main process initializes the window, registers system integrations, and exposes IPC APIs via preload. Renderer components consume these APIs safely.

```mermaid
sequenceDiagram
participant User as "User"
participant Tray as "System Tray"
participant Shortcuts as "Global Shortcuts"
participant Main as "main.ts"
participant Win as "window-manager.ts"
participant AU as "auto-update.ts"
participant EH as "error-handler.ts"
participant LG as "logger.ts"
User->>Tray : Click tray icon
Tray->>Main : updateTrayMenu()
Main->>Win : toggleWindow()
Win-->>Main : visibility changed
Main-->>User : Tray menu reflects new state
User->>Shortcuts : Press Ctrl+Shift+I
Shortcuts->>Main : toggleWindow()
Main->>Win : toggleWindow()
Main->>AU : initialize(mainWindow)
AU->>AU : subscribe to update : * events
AU-->>Main : sendToRenderer(update : checking|available|progress|downloaded|error)
EH->>EH : setupGlobalErrorHandlers()
LG->>LG : configure transports and levels
```

**Diagram sources**
- [main.ts](file://electron/main.ts#L69-L118)
- [tray.ts](file://electron/tray.ts#L32-L60)
- [shortcuts.ts](file://electron/shortcuts.ts#L9-L30)
- [window-manager.ts](file://electron/window-manager.ts#L99-L109)
- [auto-update.ts](file://electron/services/auto-update.ts#L15-L65)
- [error-handler.ts](file://electron/services/error-handler.ts#L11-L44)
- [logger.ts](file://electron/services/logger.ts#L10-L34)

## Detailed Component Analysis

### System Tray Implementation
- Icon loading: Selects resource path depending on packaged vs development state; resizes for Windows.
- Tooltip: Displays application name and hint for the overlay toggle shortcut.
- Dynamic menu: Reflects current overlay visibility; supports toggle and quit actions.
- Event handling: Click toggles overlay and refreshes menu state.

```mermaid
flowchart TD
Start(["createTray"]) --> ResolveIcon["Resolve icon path<br/>Windows resize if needed"]
ResolveIcon --> NewTray["Create Tray instance"]
NewTray --> SetTooltip["Set tooltip text"]
SetTooltip --> BuildMenu["Build context menu"]
BuildMenu --> AttachClick["Attach click handler"]
AttachClick --> Toggle["toggleWindow()"]
Toggle --> RefreshMenu["updateTrayMenu()"]
RefreshMenu --> End(["Ready"])
```

**Diagram sources**
- [tray.ts](file://electron/tray.ts#L7-L30)
- [tray.ts](file://electron/tray.ts#L32-L60)
- [window-manager.ts](file://electron/window-manager.ts#L99-L109)

**Section sources**
- [tray.ts](file://electron/tray.ts#L1-L65)
- [window-manager.ts](file://electron/window-manager.ts#L99-L109)

### Global Keyboard Shortcuts
- Registration: Registers overlay toggle and OCR selection shortcuts.
- Error handling: Logs failure to register shortcuts and continues.
- Unregister on quit: Ensures clean shutdown.

```mermaid
sequenceDiagram
participant Main as "main.ts"
participant Shortcuts as "shortcuts.ts"
participant WM as "window-manager.ts"
participant Tray as "tray.ts"
Main->>Shortcuts : registerShortcuts()
Shortcuts->>Shortcuts : register("Ctrl+Shift+I")
alt success
Shortcuts-->>Main : true
else failure
Shortcuts-->>Main : log error
end
Shortcuts->>Shortcuts : register("Ctrl+Shift+O")
Main->>WM : toggleWindow() on shortcut
Main->>Tray : updateTrayMenu()
```

**Diagram sources**
- [main.ts](file://electron/main.ts#L88-L89)
- [shortcuts.ts](file://electron/shortcuts.ts#L9-L30)
- [window-manager.ts](file://electron/window-manager.ts#L99-L109)
- [tray.ts](file://electron/tray.ts#L32-L60)

**Section sources**
- [shortcuts.ts](file://electron/shortcuts.ts#L1-L39)
- [main.ts](file://electron/main.ts#L88-L89)

### Window Management
- GPU switches: Disables GPU-related features before app ready to avoid rendering issues.
- Creation: Builds overlay window with always-on-top, transparency, and content protection.
- Positioning: Centers overlay under camera and resets to top-right default.
- Visibility: Hides/shows overlay and forwards mouse events appropriately.
- Multi-monitor: Uses primary display work area for initial placement; center/reset compute positions relative to primary.

```mermaid
flowchart TD
Create(["createWindow"]) --> GPU["Disable GPU switches"]
GPU --> Build["Create BrowserWindow with preferences"]
Build --> Protect["setContentProtection(true)"]
Protect --> Load["Load dev URL or dist index.html"]
Load --> Events["Attach did-fail-load and closed handlers"]
Events --> API["Expose show/hide/toggle + center/reset"]
Center(["centerWindow"]) --> GetPrimary["Get primary display"]
GetPrimary --> Compute["Compute center position"]
Compute --> SetPos["setPosition(x,y)"]
Reset(["resetWindowPosition"]) --> GetPrimary2["Get primary display"]
GetPrimary2 --> Compute2["Compute default top-right"]
Compute2 --> SetPos2["setPosition(x,y)"]
```

**Diagram sources**
- [window-manager.ts](file://electron/window-manager.ts#L5-L9)
- [window-manager.ts](file://electron/window-manager.ts#L13-L75)
- [window-manager.ts](file://electron/window-manager.ts#L114-L126)
- [window-manager.ts](file://electron/window-manager.ts#L131-L143)

**Section sources**
- [window-manager.ts](file://electron/window-manager.ts#L1-L144)

### Auto-Update Mechanism
- Initialization: Configures auto-download and auto-install on quit based on environment.
- Event pipeline: Emits renderer notifications for checking, available, progress, downloaded, and error.
- User prompts: Asks whether to download/update on availability; asks to restart on completion.
- Startup checks: Delays initial check to allow app initialization.

```mermaid
sequenceDiagram
participant Main as "main.ts"
participant AU as "auto-update.ts"
participant Renderer as "Renderer"
Main->>AU : initialize(mainWindow)
AU->>AU : setupEventHandlers()
AU->>Renderer : send update : checking
AU->>Renderer : send update : available/info
Renderer->>AU : downloadUpdate() (optional)
AU->>Renderer : send update : progress
AU->>Renderer : send update : downloaded/info
Renderer->>AU : quitAndInstall() (optional)
AU->>Renderer : send update : error
```

**Diagram sources**
- [main.ts](file://electron/main.ts#L80-L83)
- [auto-update.ts](file://electron/services/auto-update.ts#L15-L65)
- [auto-update.ts](file://electron/services/auto-update.ts#L83-L115)

**Section sources**
- [auto-update.ts](file://electron/services/auto-update.ts#L1-L125)
- [app-config.ts](file://electron/config/app-config.ts#L76-L81)

### Error Handling and Logging
- Global error handlers: Catches uncaught exceptions and unhandled rejections; prevents recursive handling.
- Renderer crash handling: Offers reload or close after a renderer process crash.
- Fatal error policy: Defines patterns that warrant immediate quit (e.g., disk full, memory issues).
- IPC error wrapper: Wraps handlers to log in/out and measure performance.
- Logger configuration: File and console transports with rotation and environment-based levels.

```mermaid
flowchart TD
Init(["setupGlobalErrorHandlers"]) --> CatchEx["Catch uncaughtException"]
Init --> CatchRej["Catch unhandledRejection"]
Init --> RendererGone["Catch render-process-gone"]
RendererGone --> Crash{"Reason == crashed?"}
Crash --> |Yes| PromptReload["Prompt Reload or Close"]
Crash --> |No| LogDetails["Log details"]
CatchEx --> LogErr["Log error"]
CatchRej --> LogErr
PromptReload --> End(["Handled"])
LogErr --> End
```

**Diagram sources**
- [error-handler.ts](file://electron/services/error-handler.ts#L11-L44)
- [error-handler.ts](file://electron/services/error-handler.ts#L80-L100)
- [logger.ts](file://electron/services/logger.ts#L10-L34)

**Section sources**
- [error-handler.ts](file://electron/services/error-handler.ts#L1-L131)
- [logger.ts](file://electron/services/logger.ts#L1-L77)

### OCR Overlay and Screen Capture
- Overlay creation: Fullscreen transparent window with crosshair and selection UI.
- Selection handling: Captures mouse events to draw a rectangle; sends selection to main via console message.
- Screen capture: Uses desktopCapturer to capture the screen, crops thumbnail to selection, and sends image data to OCR service.
- Renderer communication: Emits processing, text-extracted, cancelled, and error events.

```mermaid
sequenceDiagram
participant Renderer as "Renderer"
participant OCR as "ocr-overlay.ts"
participant DC as "desktopCapturer"
participant OCRSvc as "ocr-service"
participant MainWin as "mainWindow"
Renderer->>OCR : startOCRSelection()
OCR->>OCR : Create overlay window
OCR->>Renderer : Inject HTML with selection UI
Renderer-->>OCR : Console message : OCR_SELECTION : {rect}
OCR->>DC : getSources({types : ["screen"]})
DC-->>OCR : Thumbnail
OCR->>OCR : Crop thumbnail to rect
OCR->>MainWin : send "ocr : processing"
OCR->>OCRSvc : processImage(dataURL)
OCR->>MainWin : send "ocr : text-extracted" or "ocr : error"
OCR->>OCR : Close overlay
```

**Diagram sources**
- [ocr-overlay.ts](file://electron/ocr-overlay.ts#L106-L156)
- [ocr-overlay.ts](file://electron/ocr-overlay.ts#L165-L211)

**Section sources**
- [ocr-overlay.ts](file://electron/ocr-overlay.ts#L1-L218)

### Audio Sources Enumeration
- Enumerates window and screen sources for audio capture.
- Returns metadata including id, name, and optional thumbnail.

**Section sources**
- [audio-sources.ts](file://electron/audio-sources.ts#L1-L27)

### Preload Bridge and IPC Exposure
- Exposes safe APIs to renderer for window control, audio, AI, OCR, sessions, and language settings.
- Provides listener registration and removal helpers for event-driven flows.

**Section sources**
- [preload.ts](file://electron/preload.ts#L1-L130)

## Dependency Analysis
The main process orchestrates all system integrations. The following diagram highlights key dependencies among modules.

```mermaid
graph LR
MAIN["main.ts"] --> TRAY["tray.ts"]
MAIN --> SHORT["shortcuts.ts"]
MAIN --> WINM["window-manager.ts"]
MAIN --> AU["services/auto-update.ts"]
MAIN --> EH["services/error-handler.ts"]
MAIN --> LG["services/logger.ts"]
MAIN --> CTX["services/context-manager.ts"]
MAIN --> SES["services/session-manager.ts"]
MAIN --> OCR["ocr-overlay.ts"]
MAIN --> AUD["audio-sources.ts"]
PL["preload.ts"] --> MAIN
```

**Diagram sources**
- [main.ts](file://electron/main.ts#L6-L18)
- [tray.ts](file://electron/tray.ts#L1-L3)
- [shortcuts.ts](file://electron/shortcuts.ts#L1-L4)
- [window-manager.ts](file://electron/window-manager.ts#L1-L3)
- [auto-update.ts](file://electron/services/auto-update.ts#L6-L9)
- [error-handler.ts](file://electron/services/error-handler.ts#L6-L7)
- [logger.ts](file://electron/services/logger.ts#L6-L7)
- [context-manager.ts](file://electron/services/context-manager.ts#L6-L11)
- [session-manager.ts](file://electron/services/session-manager.ts#L6-L9)
- [ocr-overlay.ts](file://electron/ocr-overlay.ts#L1-L3)
- [audio-sources.ts](file://electron/audio-sources.ts#L1-L1)
- [preload.ts](file://electron/preload.ts#L1-L1)

**Section sources**
- [main.ts](file://electron/main.ts#L6-L18)

## Performance Considerations
- GPU switches: Disabling GPU reduces rendering overhead and avoids compositor-related issues in overlay windows.
- Content protection: Enables anti-screen-sharing to prevent unintended recording.
- Logging levels: Lower log verbosity in production to reduce I/O overhead.
- Auto-update delays: Postpones update checks to allow app initialization.
- IPC wrappers: Measure handler durations to detect slow operations.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
- Global shortcuts not working:
  - Verify registration succeeded and platform allows global shortcuts.
  - Check for conflicts with OS-level shortcuts.
  - Confirm shortcuts are unregistered on app quit.
  - Reference: [shortcuts.ts](file://electron/shortcuts.ts#L9-L30), [shortcuts.ts](file://electron/shortcuts.ts#L32-L38)

- Tray menu not updating:
  - Ensure updateTrayMenu is called after toggleWindow.
  - Confirm tray instance exists before building menu.
  - Reference: [tray.ts](file://electron/tray.ts#L32-L60)

- Overlay not appearing or capturing incorrectly:
  - Check overlay window creation and fullscreen flags.
  - Verify desktopCapturer permissions and sources retrieval.
  - Confirm selection rectangle meets minimum size threshold.
  - Reference: [ocr-overlay.ts](file://electron/ocr-overlay.ts#L106-L156), [ocr-overlay.ts](file://electron/ocr-overlay.ts#L165-L211)

- Auto-update not triggering:
  - Confirm production environment and checkOnStartup setting.
  - Review update event logs and error channels.
  - Reference: [auto-update.ts](file://electron/services/auto-update.ts#L15-L31), [auto-update.ts](file://electron/services/auto-update.ts#L61-L64)

- Renderer crashes:
  - Use crash prompt to reload or close the window.
  - Inspect logs for renderer process gone details.
  - Reference: [error-handler.ts](file://electron/services/error-handler.ts#L24-L41), [error-handler.ts](file://electron/services/error-handler.ts#L80-L100)

- Logging issues:
  - Check log file path resolution and transport errors.
  - Adjust log levels per environment.
  - Reference: [logger.ts](file://electron/services/logger.ts#L10-L34)

**Section sources**
- [shortcuts.ts](file://electron/shortcuts.ts#L9-L30)
- [tray.ts](file://electron/tray.ts#L32-L60)
- [ocr-overlay.ts](file://electron/ocr-overlay.ts#L106-L156)
- [auto-update.ts](file://electron/services/auto-update.ts#L15-L31)
- [error-handler.ts](file://electron/services/error-handler.ts#L24-L41)
- [logger.ts](file://electron/services/logger.ts#L10-L34)

## Conclusion
The system integrates tightly with the operating system through a tray icon, global shortcuts, and an always-on-top overlay. Robust error handling and logging ensure resilient operation, while the auto-update service enables seamless maintenance. The preload bridge exposes safe IPC channels to the renderer, enabling responsive UI behaviors. Configuration centralizes platform-specific behaviors and operational policies.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### Platform-Specific Considerations
- Windows:
  - Tray icon resized to 16x16 for proper display.
  - Global shortcuts require OS-level permissions; conflicts may occur.
  - Always-on-top and content protection help maintain overlay visibility and privacy.
  - Reference: [tray.ts](file://electron/tray.ts#L14-L17)

- macOS:
  - Global shortcuts integrate with system shortcut management.
  - Content protection is effective against screen sharing and recording.
  - Reference: [window-manager.ts](file://electron/window-manager.ts#L46-L47)

- Linux:
  - Global shortcuts behavior depends on desktop environment.
  - Tray icon scaling and tooltip may vary by DE.
  - Reference: [tray.ts](file://electron/tray.ts#L8-L17)

**Section sources**
- [tray.ts](file://electron/tray.ts#L8-L17)
- [window-manager.ts](file://electron/window-manager.ts#L46-L47)

### Security Implications and Permissions
- Content protection: Enabled to mitigate screen sharing/recording.
- Sandboxing: Disabled temporarily to simplify integration; consider re-enabling with granular permissions.
- File uploads: Size limits and allowed types enforced for resume/job description uploads.
- Renderer crash recovery: Prevents unhandled renderer failures from destabilizing the app.
- Reference: [window-manager.ts](file://electron/window-manager.ts#L38-L40), [context-manager.ts](file://electron/services/context-manager.ts#L79-L85), [error-handler.ts](file://electron/services/error-handler.ts#L80-L100)

**Section sources**
- [window-manager.ts](file://electron/window-manager.ts#L38-L40)
- [context-manager.ts](file://electron/services/context-manager.ts#L79-L85)
- [error-handler.ts](file://electron/services/error-handler.ts#L80-L100)

### Configuration Options for System Integration
- Update behavior:
  - checkOnStartup, autoDownload, autoInstallOnAppQuit
  - Reference: [app-config.ts](file://electron/config/app-config.ts#L76-L81)

- Logging:
  - Levels, max file size, and retention
  - Reference: [app-config.ts](file://electron/config/app-config.ts#L83-L88), [logger.ts](file://electron/services/logger.ts#L22-L24)

- Shortcuts:
  - toggleOverlay, ocrCapture
  - Reference: [app-config.ts](file://electron/config/app-config.ts#L55-L59)

- Window geometry and behavior:
  - Width, height, default positions
  - Reference: [app-config.ts](file://electron/config/app-config.ts#L20-L28)

**Section sources**
- [app-config.ts](file://electron/config/app-config.ts#L55-L81)
- [logger.ts](file://electron/services/logger.ts#L22-L24)