# Electron Packaging and Distribution

<cite>
**Referenced Files in This Document**
- [electron-builder.yml](file://electron-builder.yml)
- [package.json](file://package.json)
- [dist-electron/main.js](file://dist-electron/main.js)
- [dist-electron/services/auto-update.js](file://dist-electron/services/auto-update.js)
- [dist-electron/config/app-config.js](file://dist-electron/config/app-config.js)
- [dist-electron/services/logger.js](file://dist-electron/services/logger.js)
- [release/builder-effective-config.yaml](file://release/builder-effective-config.yaml)
- [release/builder-debug.yml](file://release/builder-debug.yml)
- [electron/window-manager.ts](file://electron/window-manager.ts)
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
This document explains the Electron packaging and cross-platform distribution setup for the project. It covers the electron-builder configuration, platform-specific settings, signing and notarization readiness, auto-update integration, build process for Windows, macOS, and Linux, installer creation, update mechanisms, security considerations, troubleshooting, and automation guidance for continuous integration.

## Project Structure
The packaging and distribution pipeline centers around:
- electron-builder configuration for cross-platform builds and installers
- NPM scripts orchestrating Vite frontend build and Electron packaging
- Electron main process wiring auto-updater and IPC handlers
- Effective and debug configurations generated during builds

```mermaid
graph TB
A["package.json<br/>scripts and deps"] --> B["electron-builder.yml<br/>build targets and settings"]
B --> C["release/<platform>-unpacked<br/>intermediate artifacts"]
C --> D["release/*.exe / *.dmg / *.AppImage / *.deb<br/>final installers"]
E["dist-electron/main.js<br/>main process"] --> F["dist-electron/services/auto-update.js<br/>auto-updater"]
F --> G["dist-electron/config/app-config.js<br/>UPDATE_CONFIG"]
E --> H["dist-electron/services/logger.js<br/>logging"]
B --> I["release/builder-effective-config.yaml<br/>effective config"]
J["release/builder-debug.yml<br/>debug filters"] --> B
```

**Diagram sources**
- [package.json](file://package.json#L8-L31)
- [electron-builder.yml](file://electron-builder.yml#L1-L119)
- [dist-electron/main.js](file://dist-electron/main.js#L50-L61)
- [dist-electron/services/auto-update.js](file://dist-electron/services/auto-update.js#L15-L27)
- [dist-electron/config/app-config.js](file://dist-electron/config/app-config.js#L100-L105)
- [dist-electron/services/logger.js](file://dist-electron/services/logger.js#L47-L58)
- [release/builder-effective-config.yaml](file://release/builder-effective-config.yaml#L1-L75)
- [release/builder-debug.yml](file://release/builder-debug.yml#L1-L31)

**Section sources**
- [package.json](file://package.json#L8-L31)
- [electron-builder.yml](file://electron-builder.yml#L1-L119)
- [release/builder-effective-config.yaml](file://release/builder-effective-config.yaml#L1-L75)
- [release/builder-debug.yml](file://release/builder-debug.yml#L1-L31)

## Core Components
- electron-builder configuration defines app metadata, directories, included files, ASAR packaging, platform targets, installer options, and compression.
- NPM scripts orchestrate building the frontend, compiling TypeScript for Electron, and invoking electron-builder with platform flags.
- Main process initializes auto-update, registers IPC handlers, and sets up logging and single-instance behavior.
- Auto-update service integrates electron-updater, handles events, prompts downloads and installs, and communicates with the renderer via IPC.
- Effective and debug configurations capture the resolved build settings and filtering rules used by electron-builder.

**Section sources**
- [electron-builder.yml](file://electron-builder.yml#L4-L119)
- [package.json](file://package.json#L8-L31)
- [dist-electron/main.js](file://dist-electron/main.js#L50-L61)
- [dist-electron/services/auto-update.js](file://dist-electron/services/auto-update.js#L12-L109)
- [dist-electron/config/app-config.js](file://dist-electron/config/app-config.js#L100-L105)
- [release/builder-effective-config.yaml](file://release/builder-effective-config.yaml#L1-L75)
- [release/builder-debug.yml](file://release/builder-debug.yml#L1-L31)

## Architecture Overview
The packaging and distribution architecture ties together build orchestration, packaging, and runtime update behavior.

```mermaid
sequenceDiagram
participant Dev as "Developer"
participant NPM as "NPM Scripts"
participant EB as "electron-builder"
participant FE as "Vite Build"
participant TS as "TypeScript Build"
participant MP as "Main Process"
participant AU as "Auto-Updater"
Dev->>NPM : Run build : electron/build : win/mac/linux/all
NPM->>TS : tsc -b tsconfig.node.json
NPM->>FE : vite build
FE-->>NPM : dist/, dist-electron/
NPM->>EB : electron-builder --win/--mac/--linux --config
EB-->>Dev : release/*.exe / *.dmg / *.AppImage / *.deb
Dev->>MP : Launch packaged app
MP->>AU : initialize(mainWindow)
AU-->>MP : update : * events (checking/available/progress/downloaded/error)
MP-->>Dev : Renderer receives update : * IPC messages
```

**Diagram sources**
- [package.json](file://package.json#L13-L18)
- [electron-builder.yml](file://electron-builder.yml#L9-L17)
- [dist-electron/main.js](file://dist-electron/main.js#L58-L61)
- [dist-electron/services/auto-update.js](file://dist-electron/services/auto-update.js#L15-L27)

## Detailed Component Analysis

### electron-builder Configuration
- App identity and directories: appId, productName, output and buildResources directories.
- Included files: frontend dist, compiled Electron code, and package manifest; excludes development artifacts.
- ASAR packaging enabled with selective unpacking for native modules and Tesseract.
- Windows: portable target for x64; optional code signing placeholders; NSIS installer options; artifact naming.
- macOS: DMG target for x64/arm64; placeholder for signing and hardened runtime.
- Linux: AppImage and deb targets for x64; maintainer metadata.
- Auto-update: GitHub provider commented out; placeholders for credentials and token.
- DMG layout: app and Applications symlink positions.
- Compression: maximum.

**Section sources**
- [electron-builder.yml](file://electron-builder.yml#L4-L119)
- [release/builder-effective-config.yaml](file://release/builder-effective-config.yaml#L1-L75)

### Platform-Specific Build Targets
- Windows
  - Portable target for x64.
  - NSIS installer options include desktop/start menu shortcuts, license, and icons.
  - Optional code signing placeholders for production.
- macOS
  - DMG target for universal x64/arm64.
  - Placeholder for Developer ID signing, hardened runtime, entitlements, and notarization hook.
- Linux
  - AppImage and deb targets for x64.
  - Maintainer metadata included.

**Section sources**
- [electron-builder.yml](file://electron-builder.yml#L37-L94)
- [release/builder-effective-config.yaml](file://release/builder-effective-config.yaml#L26-L64)

### Auto-Update Integration
- Main process initializes auto-updater and attaches to the main window.
- Auto-update service configures auto-download and quit-to-install behavior based on environment.
- Event handlers emit IPC channels for renderer consumption: checking, available, not-available, progress, downloaded, error.
- Startup checks are delayed to avoid blocking initialization in production.

```mermaid
sequenceDiagram
participant MP as "Main Process"
participant AU as "AutoUpdater"
participant CFG as "UPDATE_CONFIG"
participant RND as "Renderer"
MP->>AU : initialize(mainWindow)
AU->>CFG : read autoDownload, autoInstallOnAppQuit
AU->>AU : checkForUpdates()
AU-->>MP : update-available/info
MP->>RND : send "update : available"
MP->>AU : downloadUpdate()
AU-->>MP : update-downloaded/info
MP->>RND : send "update : downloaded"
MP->>AU : quitAndInstall()
```

**Diagram sources**
- [dist-electron/main.js](file://dist-electron/main.js#L58-L61)
- [dist-electron/services/auto-update.js](file://dist-electron/services/auto-update.js#L15-L55)
- [dist-electron/config/app-config.js](file://dist-electron/config/app-config.js#L100-L105)

**Section sources**
- [dist-electron/main.js](file://dist-electron/main.js#L58-L61)
- [dist-electron/services/auto-update.js](file://dist-electron/services/auto-update.js#L12-L109)
- [dist-electron/config/app-config.js](file://dist-electron/config/app-config.js#L100-L105)

### Build Orchestration and Scripts
- Scripts compile TypeScript for Electron, build the frontend, and invoke electron-builder with platform flags.
- Publish scripts enable publishing artifacts after build.
- Clean script removes built artifacts and TypeScript build state.

**Section sources**
- [package.json](file://package.json#L8-L31)

### Logging and Diagnostics
- Centralized logger configured for file and console transports with environment-aware levels.
- Log path exposed via IPC for user support.

**Section sources**
- [dist-electron/services/logger.js](file://dist-electron/services/logger.js#L47-L58)
- [dist-electron/main.js](file://dist-electron/main.js#L264-L266)

### Effective and Debug Configurations
- Effective configuration shows resolved settings after electron-builder processing.
- Debug configuration lists inclusion/exclusion patterns and filters used during packaging.

**Section sources**
- [release/builder-effective-config.yaml](file://release/builder-effective-config.yaml#L1-L75)
- [release/builder-debug.yml](file://release/builder-debug.yml#L1-L31)

### Conceptual Overview
The following conceptual flow illustrates how packaging and distribution decisions impact runtime behavior and user experience.

```mermaid
flowchart TD
Start(["Build Trigger"]) --> SelectPlatform["Select Platform Target"]
SelectPlatform --> Package["Package with electron-builder"]
Package --> Install["Install via Platform Installer"]
Install --> Launch["Launch App"]
Launch --> InitUpdater["Initialize Auto-Updater"]
InitUpdater --> Check["Check for Updates"]
Check --> Decision{"Update Available?"}
Decision --> |No| Done(["Run App"])
Decision --> |Yes| Prompt["Prompt to Download"]
Prompt --> Download["Download Update"]
Download --> InstallLater["Install on Quit"]
InstallLater --> Done
```

[No sources needed since this diagram shows conceptual workflow, not actual code structure]

## Dependency Analysis
- NPM scripts depend on Vite and TypeScript builds, then on electron-builder.
- electron-builder depends on app-builder-lib and related packages for platform packaging.
- Main process depends on auto-updater service and configuration.
- Auto-updater service depends on electron-updater and logger.

```mermaid
graph LR
Pkg["package.json scripts"] --> EB["electron-builder"]
EB --> AB["app-builder-lib"]
EB --> Out["release artifacts"]
Main["dist-electron/main.js"] --> AU["auto-update service"]
AU --> EU["electron-updater"]
Main --> Log["logger service"]
```

**Diagram sources**
- [package.json](file://package.json#L8-L31)
- [electron-builder.yml](file://electron-builder.yml#L1-L119)
- [dist-electron/main.js](file://dist-electron/main.js#L58-L61)
- [dist-electron/services/auto-update.js](file://dist-electron/services/auto-update.js#L8-L11)

**Section sources**
- [package.json](file://package.json#L8-L31)
- [electron-builder.yml](file://electron-builder.yml#L1-L119)

## Performance Considerations
- ASAR packaging reduces file count and improves load times; selective unpacking avoids runtime overhead for native modules.
- Compression set to maximum balances artifact size and distribution speed.
- Frontend build is optimized via Vite; ensure production builds are used for packaging.
- Avoid unnecessary assets in extraResources to minimize installer size.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common packaging and distribution issues and resolutions:

- Installer fails to launch or shows missing dependencies
  - Verify ASAR unpacking rules for native modules and Tesseract.
  - Confirm platform-specific targets match the host architecture.
  - Check effective configuration for resolved targets.

- Auto-update does not trigger or fails silently
  - Ensure update provider is configured in electron-builder and environment variables are set.
  - Confirm main process initializes auto-updater and renderer listens to update:* IPC channels.
  - Review logs for error events.

- Windows code signing and notarization
  - Uncomment and configure certificateFile and certificatePassword for Windows.
  - Add afterSign hook for macOS notarization using @electron/notarize.

- Linux deb/AppImage issues
  - Validate maintainer and category fields.
  - Ensure required system libraries are bundled or documented.

- Build artifacts missing or incorrect
  - Review debug filters to confirm inclusion/exclusion patterns.
  - Clean previous builds and rerun scripts.

**Section sources**
- [electron-builder.yml](file://electron-builder.yml#L46-L51)
- [electron-builder.yml](file://electron-builder.yml#L75-L81)
- [electron-builder.yml](file://electron-builder.yml#L96-L102)
- [electron-builder.yml](file://electron-builder.yml#L115-L115)
- [release/builder-debug.yml](file://release/builder-debug.yml#L1-L31)
- [dist-electron/services/auto-update.js](file://dist-electron/services/auto-update.js#L51-L54)
- [dist-electron/services/logger.js](file://dist-electron/services/logger.js#L60-L68)

## Conclusion
The project’s packaging and distribution setup leverages electron-builder for cross-platform builds, ASAR packaging for performance, and a robust auto-update mechanism integrated into the main process. By enabling platform-specific targets, preparing signing/notarization hooks, and maintaining clear build scripts, teams can achieve reliable releases across Windows, macOS, and Linux. Effective and debug configurations aid in diagnosing packaging issues, while centralized logging supports runtime diagnostics.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### Automated Release Workflows and CI Setup
- Define CI jobs per platform or matrix builds.
- Cache Node modules and Electron binaries to reduce build times.
- Store secrets for code signing and auto-update providers in CI securely.
- Publish artifacts to release channels after successful builds.
- Use effective configuration outputs to validate packaging decisions.

[No sources needed since this section provides general guidance]