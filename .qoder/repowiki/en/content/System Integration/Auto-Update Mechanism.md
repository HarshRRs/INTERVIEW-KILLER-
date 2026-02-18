# Auto-Update Mechanism

<cite>
**Referenced Files in This Document**
- [electron\services\auto-update.ts](file://electron\services\auto-update.ts)
- [dist-electron\services\auto-update.js](file://dist-electron\services\auto-update.js)
- [electron\config\app-config.ts](file://electron\config\app-config.ts)
- [dist-electron\config\app-config.js](file://dist-electron\config\app-config.js)
- [electron\main.ts](file://electron\main.ts)
- [dist-electron\main.js](file://dist-electron\main.js)
- [electron\preload.ts](file://electron\preload.ts)
- [dist-electron\preload.js](file://dist-electron\preload.js)
- [src\App.tsx](file://src\App.tsx)
- [src\components\SettingsPanel.tsx](file://src\components\SettingsPanel.tsx)
- [src\hooks\useSettings.ts](file://src\hooks\useSettings.ts)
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
This document explains the auto-update mechanism implemented in the application. It covers how updates are checked, compared, downloaded, and installed; how users are notified and can interact with the process; and how the system integrates with the build and distribution pipeline. It also documents configuration options for update channels, platform-specific delivery methods, and security considerations derived from the current implementation.

## Project Structure
The auto-update system spans three layers:
- Main process service: orchestrates update checks, downloads, and installations.
- Configuration module: centralizes update behavior flags and environment detection.
- Renderer integration: exposes IPC handlers and UI hooks for manual triggers and status display.

```mermaid
graph TB
subgraph "Main Process"
MAIN["electron/main.ts"]
CFG["electron/config/app-config.ts"]
AUTOTYPE["electron/services/auto-update.ts"]
end
subgraph "Dist Build"
DISTMAIN["dist-electron/main.js"]
DISTCFG["dist-electron/config/app-config.js"]
DISTAUTO["dist-electron/services/auto-update.js"]
end
subgraph "Renderer"
PRELOAD["electron/preload.ts"]
APP["src/App.tsx"]
SETTINGS["src/components/SettingsPanel.tsx"]
USESETTINGS["src/hooks/useSettings.ts"]
end
MAIN --> AUTOTYPE
MAIN --> CFG
DISTMAIN --> DISTAUTO
DISTMAIN --> DISTCFG
PRELOAD --> APP
APP --> SETTINGS
USESETTINGS --> PRELOAD
```

**Diagram sources**
- [electron\main.ts](file://electron\main.ts#L1-L335)
- [electron\config\app-config.ts](file://electron\config\app-config.ts#L1-L95)
- [electron\services\auto-update.ts](file://electron\services\auto-update.ts#L1-L125)
- [dist-electron\main.js](file://dist-electron\main.js#L1-L269)
- [dist-electron\config\app-config.js](file://dist-electron\config\app-config.js#L1-L117)
- [dist-electron\services\auto-update.js](file://dist-electron\services\auto-update.js#L1-L109)
- [electron\preload.ts](file://electron\preload.ts#L1-L130)
- [src\App.tsx](file://src\App.tsx#L1-L259)
- [src\components\SettingsPanel.tsx](file://src\components\SettingsPanel.tsx#L1-L144)
- [src\hooks\useSettings.ts](file://src\hooks\useSettings.ts#L1-L99)

**Section sources**
- [electron\main.ts](file://electron\main.ts#L1-L335)
- [electron\config\app-config.ts](file://electron\config\app-config.ts#L1-L95)
- [electron\services\auto-update.ts](file://electron\services\auto-update.ts#L1-L125)
- [electron\preload.ts](file://electron\preload.ts#L1-L130)
- [src\App.tsx](file://src\App.tsx#L1-L259)

## Core Components
- AutoUpdateService: Manages update lifecycle, event handling, user prompts, and IPC communication.
- Configuration module: Defines environment detection, app metadata, and update behavior flags.
- Main process integration: Initializes the service, registers IPC handlers, and coordinates startup behavior.
- Preload bridge: Exposes renderer-safe APIs for update checks and status listeners.
- Renderer UI: Provides manual trigger and status display via settings panel and hooks.

Key responsibilities:
- Update checking on startup (production only) with a delayed initialization.
- Event-driven notifications to the renderer for checking, availability, progress, completion, and errors.
- User prompts for download initiation and post-download installation confirmation.
- Manual update trigger via IPC handler.

**Section sources**
- [electron\services\auto-update.ts](file://electron\services\auto-update.ts#L11-L125)
- [electron\config\app-config.ts](file://electron\config\app-config.ts#L76-L81)
- [electron\main.ts](file://electron\main.ts#L323-L326)
- [electron\preload.ts](file://electron\preload.ts#L1-L130)

## Architecture Overview
The auto-update architecture follows an event-driven pattern:
- Main process initializes AutoUpdateService and sets configuration flags.
- electron-updater emits lifecycle events; AutoUpdateService forwards them to the renderer via IPC.
- Renderer receives events and updates UI state accordingly.
- Users can manually trigger checks via IPC from the renderer.

```mermaid
sequenceDiagram
participant Main as "Main Process"
participant Service as "AutoUpdateService"
participant Updater as "electron-updater"
participant Renderer as "Renderer"
Main->>Service : initialize(mainWindow)
Service->>Updater : configure autoDownload, autoInstallOnAppQuit
alt Production and checkOnStartup
Service->>Service : delay startup
Service->>Updater : checkForUpdates()
Updater-->>Service : checking-for-update
Service-->>Renderer : update : checking
Updater-->>Service : update-available/info
Service-->>Renderer : update : available/not-available
Service->>Service : promptForDownload()
Updater-->>Service : download-progress
Service-->>Renderer : update : progress
Updater-->>Service : update-downloaded
Service-->>Renderer : update : downloaded
Service->>Service : promptForInstall()
Updater-->>Service : quitAndInstall()
else Manual trigger
Renderer->>Main : ipc update : check
Main->>Service : checkForUpdates()
end
```

**Diagram sources**
- [electron\services\auto-update.ts](file://electron\services\auto-update.ts#L15-L121)
- [electron\main.ts](file://electron\main.ts#L323-L326)
- [electron\config\app-config.ts](file://electron\config\app-config.ts#L76-L81)

## Detailed Component Analysis

### AutoUpdateService
Responsibilities:
- Initialize with a main BrowserWindow reference.
- Configure electron-updater flags from UPDATE_CONFIG.
- Subscribe to updater lifecycle events and forward them to the renderer.
- Prompt users for download/installation decisions.
- Prevent concurrent update checks.

Behavior highlights:
- Startup check is gated by production environment and a configurable flag.
- Events sent to renderer: update:checking, update:available, update:not-available, update:progress, update:downloaded, update:error.
- Download and install actions are user-initiated unless autoDownload is enabled.

```mermaid
classDiagram
class AutoUpdateService {
-mainWindow : BrowserWindow
-isChecking : boolean
+initialize(mainWindow) : void
-setupEventHandlers() : void
+checkForUpdates() : Promise<void>
-promptForDownload(info) : Promise<void>
-promptForInstall(info) : Promise<void>
-sendToRenderer(channel, data) : void
}
```

**Diagram sources**
- [electron\services\auto-update.ts](file://electron\services\auto-update.ts#L11-L125)

**Section sources**
- [electron\services\auto-update.ts](file://electron\services\auto-update.ts#L11-L125)

### Configuration Module (UPDATE_CONFIG)
Defines:
- checkOnStartup: Enabled in production builds.
- autoDownload: Disabled by default.
- autoInstallOnAppQuit: Enabled by default.

Environment detection:
- isDev and isProduction derived from app packaging state.

These flags directly control updater behavior and startup checks.

**Section sources**
- [electron\config\app-config.ts](file://electron\config\app-config.ts#L76-L81)
- [dist-electron\config\app-config.js](file://dist-electron\config\app-config.js#L100-L105)

### Main Process Integration
- Registers IPC handler for manual update checks.
- Initializes AutoUpdateService after window creation.
- Uses environment detection to decide startup behavior.

Manual trigger:
- Renderer invokes ipcMain.handle('update:check') which delegates to AutoUpdateService.checkForUpdates().

**Section sources**
- [electron\main.ts](file://electron\main.ts#L69-L102)
- [electron\main.ts](file://electron\main.ts#L323-L326)
- [dist-electron\main.js](file://dist-electron\main.js#L50-L76)
- [dist-electron\main.js](file://dist-electron\main.js#L259-L262)

### Preload Bridge and Renderer Integration
- Preload exposes electronAPI to the renderer.
- Renderer uses hooks and components to manage settings and UI state.
- No explicit renderer listeners for update events are present in the provided files.

Manual trigger pathway:
- Renderer calls window.electronAPI methods to initiate update checks via IPC.

**Section sources**
- [electron\preload.ts](file://electron\preload.ts#L1-L130)
- [dist-electron\preload.js](file://dist-electron\preload.js#L1-L114)
- [src\App.tsx](file://src\App.tsx#L1-L259)
- [src\components\SettingsPanel.tsx](file://src\components\SettingsPanel.tsx#L1-L144)
- [src\hooks\useSettings.ts](file://src\hooks\useSettings.ts#L1-L99)

### Update Notification System
Current behavior:
- Renderer does not subscribe to update:* IPC channels in the provided files.
- Manual triggering is supported via IPC; automatic notifications are sent but not consumed by the renderer in the examined code.

User prompts:
- Dialogs appear for download confirmation and post-download installation confirmation.
- Buttons allow immediate download or later, and immediate restart or later.

Progress indication:
- Download progress events are forwarded to the renderer; no renderer consumption is shown in the provided files.

Cancellation options:
- No explicit cancellation UI is exposed in the renderer code examined.

**Section sources**
- [electron\services\auto-update.ts](file://electron\services\auto-update.ts#L83-L115)
- [electron\services\auto-update.ts](file://electron\services\auto-update.ts#L33-L65)

### Installation Process
- Background updates: Controlled by autoDownload flag; currently disabled by default.
- Restart handling: Uses quitAndInstall when user confirms post-download.
- Rollback mechanisms: Not implemented in the current codebase.

**Section sources**
- [electron\services\auto-update.ts](file://electron\services\auto-update.ts#L100-L115)
- [electron\config\app-config.ts](file://electron\config\app-config.ts#L76-L81)

### Update Channel Configuration
- The provided code does not define separate channels (stable, beta, development).
- Channel selection is typically configured in the build configuration (e.g., electron-builder YAML) outside the scope of the examined files.

**Section sources**
- [electron\config\app-config.ts](file://electron\config\app-config.ts#L76-L81)

### Platform-Specific Delivery Methods
- The code relies on electron-updater for platform-specific update delivery.
- No platform-specific overrides are visible in the examined files.

**Section sources**
- [electron\services\auto-update.ts](file://electron\services\auto-update.ts#L6-L9)

### Security Verification Processes
- The code does not expose explicit signature verification or checksum validation hooks.
- Security posture depends on electron-updater defaults and build-time signing configured externally.

**Section sources**
- [electron\services\auto-update.ts](file://electron\services\auto-update.ts#L6-L9)

### Update Preferences, Manual Triggers, and Network Configuration
- Manual update trigger: Renderer invokes IPC handler 'update:check'.
- Network configuration: Not explicitly exposed in the renderer; updater uses platform defaults.
- Preferences: UPDATE_CONFIG flags control behavior; no user-facing preference UI is present in the examined files.

**Section sources**
- [electron\main.ts](file://electron\main.ts#L323-L326)
- [electron\config\app-config.ts](file://electron\config\app-config.ts#L76-L81)

## Dependency Analysis
```mermaid
graph LR
A["electron/main.ts"] --> B["electron/services/auto-update.ts"]
A --> C["electron/config/app-config.ts"]
D["dist-electron/main.js"] --> E["dist-electron/services/auto-update.js"]
D --> F["dist-electron/config/app-config.js"]
G["electron/preload.ts"] --> H["src/App.tsx"]
H --> I["src/components/SettingsPanel.tsx"]
J["src/hooks/useSettings.ts"] --> G
```

**Diagram sources**
- [electron\main.ts](file://electron\main.ts#L1-L335)
- [electron\services\auto-update.ts](file://electron\services\auto-update.ts#L1-L125)
- [electron\config\app-config.ts](file://electron\config\app-config.ts#L1-L95)
- [dist-electron\main.js](file://dist-electron\main.js#L1-L269)
- [dist-electron\services\auto-update.js](file://dist-electron\services\auto-update.js#L1-L109)
- [dist-electron\config\app-config.js](file://dist-electron\config\app-config.js#L1-L117)
- [electron\preload.ts](file://electron\preload.ts#L1-L130)
- [src\App.tsx](file://src\App.tsx#L1-L259)
- [src\components\SettingsPanel.tsx](file://src\components\SettingsPanel.tsx#L1-L144)
- [src\hooks\useSettings.ts](file://src\hooks\useSettings.ts#L1-L99)

**Section sources**
- [electron\main.ts](file://electron\main.ts#L1-L335)
- [dist-electron\main.js](file://dist-electron\main.js#L1-L269)

## Performance Considerations
- Startup delay: Initial update check is deferred to allow app initialization.
- Concurrency guard: Prevents overlapping update checks.
- Logging: Extensive logging for diagnostics; consider log rotation and levels in production.

**Section sources**
- [electron\services\auto-update.ts](file://electron\services\auto-update.ts#L25-L28)
- [electron\services\auto-update.ts](file://electron\services\auto-update.ts#L67-L81)

## Troubleshooting Guide
Common scenarios and remedies:
- Update check fails silently:
  - Verify environment detection and UPDATE_CONFIG flags.
  - Check logs for error events emitted by the service.
- No user prompts:
  - Confirm that renderer subscribes to update:* channels; current renderer code does not show subscriptions.
- Manual trigger not working:
  - Ensure IPC handler registration and renderer invocation are functioning.
- Installation not applied:
  - Verify autoInstallOnAppQuit is enabled and user confirms restart.
- Connectivity issues:
  - Confirm network access and DNS resolution.
  - Review logs for error messages during update checks and downloads.

Operational checks:
- Environment detection: Ensure isProduction is correctly determined.
- Configuration flags: Validate UPDATE_CONFIG values.
- IPC handlers: Confirm 'update:check' handler is registered.

**Section sources**
- [electron\services\auto-update.ts](file://electron\services\auto-update.ts#L61-L64)
- [electron\config\app-config.ts](file://electron\config\app-config.ts#L76-L81)
- [electron\main.ts](file://electron\main.ts#L323-L326)

## Conclusion
The auto-update mechanism leverages electron-updater to provide a robust, event-driven update flow. It supports manual triggers, user prompts, and progress reporting, while relying on configuration flags for behavior control. The current implementation focuses on production startup checks and user-driven downloads and installs. Additional enhancements—such as explicit renderer notifications, cancellation support, and channel configuration—can be introduced by extending the IPC surface and configuration without altering the core updater integration.