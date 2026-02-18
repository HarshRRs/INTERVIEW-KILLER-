# Development Workflow and Debugging

<cite>
**Referenced Files in This Document**
- [package.json](file://package.json)
- [vite.config.ts](file://vite.config.ts)
- [electron/main.ts](file://electron/main.ts)
- [electron/preload.ts](file://electron/preload.ts)
- [.env.example](file://.env.example)
- [electron/config/app-config.ts](file://electron/config/app-config.ts)
- [electron/services/logger.ts](file://electron/services/logger.ts)
- [electron/services/error-handler.ts](file://electron/services/error-handler.ts)
- [electron/window-manager.ts](file://electron/window-manager.ts)
- [electron/tray.ts](file://electron/tray.ts)
- [electron/services/gemini-service.ts](file://electron/services/gemini-service.ts)
- [electron/services/session-manager.ts](file://electron/services/session-manager.ts)
- [src/App.tsx](file://src/App.tsx)
- [src/main.tsx](file://src/main.tsx)
- [vitest.config.ts](file://vitest.config.ts)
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
This document explains the development workflow and debugging setup for the project. It covers environment configuration, API keys, local development settings, concurrent main and renderer development with hot reloading, debugging strategies for both processes, best practices, and common development issues. The project uses Electron for the desktop shell, Vite for the React renderer, TypeScript for type safety, and a suite of tooling for linting, testing, and building.

## Project Structure
The repository is organized into:
- Electron main process and supporting services under electron/
- Renderer React application under src/
- Build and packaging configuration under vite.config.ts, package.json, and electron-builder.yml
- Testing under vitest.config.ts and src/test/

```mermaid
graph TB
subgraph "Electron Main"
M["electron/main.ts"]
WM["electron/window-manager.ts"]
TR["electron/tray.ts"]
CFG["electron/config/app-config.ts"]
LOG["electron/services/logger.ts"]
EH["electron/services/error-handler.ts"]
GS["electron/services/gemini-service.ts"]
SM["electron/services/session-manager.ts"]
end
subgraph "Preload Bridge"
PD["electron/preload.ts"]
end
subgraph "Renderer (Vite)"
RAPP["src/App.tsx"]
RMAIN["src/main.tsx"]
VCFG["vite.config.ts"]
end
subgraph "Tooling"
PKG["package.json"]
ENV[".env.example"]
VT["vitest.config.ts"]
end
M --> WM
M --> TR
M --> LOG
M --> EH
M --> GS
M --> SM
M --> PD
PD --> RAPP
RAPP --> RMAIN
PKG --> VCFG
PKG --> VT
CFG --> M
ENV --> M
```

**Diagram sources**
- [electron/main.ts](file://electron/main.ts#L1-L335)
- [electron/window-manager.ts](file://electron/window-manager.ts#L1-L144)
- [electron/tray.ts](file://electron/tray.ts#L1-L65)
- [electron/config/app-config.ts](file://electron/config/app-config.ts#L1-L95)
- [electron/services/logger.ts](file://electron/services/logger.ts#L1-L77)
- [electron/services/error-handler.ts](file://electron/services/error-handler.ts#L1-L131)
- [electron/services/gemini-service.ts](file://electron/services/gemini-service.ts#L1-L218)
- [electron/services/session-manager.ts](file://electron/services/session-manager.ts#L1-L330)
- [electron/preload.ts](file://electron/preload.ts#L1-L130)
- [src/App.tsx](file://src/App.tsx#L1-L259)
- [src/main.tsx](file://src/main.tsx#L1-L14)
- [vite.config.ts](file://vite.config.ts#L1-L20)
- [package.json](file://package.json#L1-L69)
- [.env.example](file://.env.example#L1-L18)
- [vitest.config.ts](file://vitest.config.ts#L1-L25)

**Section sources**
- [package.json](file://package.json#L1-L69)
- [vite.config.ts](file://vite.config.ts#L1-L20)
- [electron/main.ts](file://electron/main.ts#L1-L335)
- [electron/preload.ts](file://electron/preload.ts#L1-L130)
- [.env.example](file://.env.example#L1-L18)
- [electron/config/app-config.ts](file://electron/config/app-config.ts#L1-L95)
- [electron/services/logger.ts](file://electron/services/logger.ts#L1-L77)
- [electron/services/error-handler.ts](file://electron/services/error-handler.ts#L1-L131)
- [electron/window-manager.ts](file://electron/window-manager.ts#L1-L144)
- [electron/tray.ts](file://electron/tray.ts#L1-L65)
- [electron/services/gemini-service.ts](file://electron/services/gemini-service.ts#L1-L218)
- [electron/services/session-manager.ts](file://electron/services/session-manager.ts#L1-L330)
- [src/App.tsx](file://src/App.tsx#L1-L259)
- [src/main.tsx](file://src/main.tsx#L1-L14)
- [vitest.config.ts](file://vitest.config.ts#L1-L25)

## Core Components
- Development scripts orchestrate concurrent main and renderer development:
  - dev runs Vite and Electron concurrently.
  - dev:vite starts the React/Vite dev server.
  - dev:electron waits for the dev server and launches Electron with TypeScript compilation.
- Vite configuration sets up React plugin, output directory, external electron, and dev server host/port.
- Electron main initializes error handlers, single-instance guard, creates window, registers IPC handlers, and sets dev server URL.
- Preload exposes a typed API surface to the renderer via contextBridge.
- Configuration centralizes app metadata, window sizes, AI/Audio/Session/OCR settings, and paths.
- Services provide logging, error handling, AI integration, and session management.
- Renderer App composes UI and integrates hooks for audio capture, speech recognition, AI responses, context, settings, OCR, and sessions.

**Section sources**
- [package.json](file://package.json#L8-L31)
- [vite.config.ts](file://vite.config.ts#L1-L20)
- [electron/main.ts](file://electron/main.ts#L64-L119)
- [electron/preload.ts](file://electron/preload.ts#L3-L129)
- [electron/config/app-config.ts](file://electron/config/app-config.ts#L9-L95)
- [electron/services/logger.ts](file://electron/services/logger.ts#L10-L77)
- [electron/services/error-handler.ts](file://electron/services/error-handler.ts#L11-L131)
- [electron/services/gemini-service.ts](file://electron/services/gemini-service.ts#L22-L218)
- [electron/services/session-manager.ts](file://electron/services/session-manager.ts#L61-L330)
- [src/App.tsx](file://src/App.tsx#L15-L259)

## Architecture Overview
The development architecture couples Electron’s main process with a Vite-powered React renderer. The preload script bridges IPC channels to the renderer, enabling typed calls and event subscriptions.

```mermaid
sequenceDiagram
participant Dev as "Developer Terminal"
participant NPM as "npm scripts"
participant Vite as "Vite Dev Server"
participant Electron as "Electron Main"
participant Win as "BrowserWindow"
participant Preload as "Preload Bridge"
participant Renderer as "React App"
Dev->>NPM : "npm run dev"
NPM->>Vite : "Start dev server"
NPM->>Electron : "Launch Electron after Vite ready"
Electron->>Win : "createWindow()"
Win->>Preload : "Load preload bridge"
Electron->>Preload : "Expose electronAPI"
Preload-->>Renderer : "Provide typed API"
Renderer-->>Preload : "Invoke IPC handlers"
Preload-->>Electron : "Forward IPC"
Electron-->>Renderer : "Send events (e.g., AI chunks)"
```

**Diagram sources**
- [package.json](file://package.json#L9-L11)
- [vite.config.ts](file://vite.config.ts#L14-L18)
- [electron/main.ts](file://electron/main.ts#L69-L102)
- [electron/window-manager.ts](file://electron/window-manager.ts#L13-L75)
- [electron/preload.ts](file://electron/preload.ts#L3-L129)
- [src/App.tsx](file://src/App.tsx#L104-L126)

## Detailed Component Analysis

### Development Environment and Configuration
- Environment variables:
  - GEMINI_API_KEY, GEMINI_MODEL, LOG_LEVEL, UPDATE_SERVER_URL, GITHUB_TOKEN, ENCRYPTION_KEY.
  - Copy .env.example to .env and set values.
- Application configuration:
  - App metadata, window geometry, AI model, audio buffer size, session limits, OCR worker paths, keyboard shortcuts, storage names, paths, update policy, log levels, and security constraints.
- Vite dev server:
  - Hosts on localhost:5173, enables React plugin, external electron, and builds to dist.

Best practices:
- Keep secrets in .env; do not commit to source control.
- Use environment detection to adjust behavior between dev and production.
- Centralize configuration in app-config.ts for maintainability.

**Section sources**
- [.env.example](file://.env.example#L1-L18)
- [electron/config/app-config.ts](file://electron/config/app-config.ts#L9-L95)
- [vite.config.ts](file://vite.config.ts#L4-L18)
- [electron/main.ts](file://electron/main.ts#L64-L67)

### Concurrent Development Setup (Main + Renderer)
- Scripts:
  - dev: concurrently runs Vite and Electron.
  - dev:vite: starts Vite dev server.
  - dev:electron: compiles tsconfig.node.json and launches Electron after Vite is ready.
- Electron main:
  - Sets VITE_DEV_SERVER_URL in development.
  - Creates window and loads dev server URL.
- Window manager:
  - Loads dev server URL in development; falls back to file URL in production.
  - Forces DevTools open for debugging.
- Renderer:
  - React app bootstrapped via src/main.tsx.

Debugging tips:
- Ensure Vite dev server is reachable at http://localhost:5173 before launching Electron.
- Use DevTools attached to the renderer window for front-end debugging.
- Verify preload bridge exports are available in the renderer context.

**Section sources**
- [package.json](file://package.json#L9-L11)
- [electron/main.ts](file://electron/main.ts#L64-L67)
- [electron/window-manager.ts](file://electron/window-manager.ts#L50-L63)
- [src/main.tsx](file://src/main.tsx#L9-L13)

### Debugging Strategies

#### Main Process Debugging
- Global error handlers:
  - Catches uncaught exceptions and unhandled rejections; logs and optionally quits.
  - Handles renderer crashes with a reload prompt.
- Logger:
  - Structured logging with file rotation and console transport.
  - IPC and performance helpers for diagnostics.
- Window manager:
  - Opens DevTools automatically and logs load failures.

Recommended breakpoints:
- Application lifecycle: app.whenReady, window creation, IPC registration.
- Error boundaries: global error handlers, renderer crash handling.
- IPC handlers: wrapIpcHandler timing and error logging.

**Section sources**
- [electron/services/error-handler.ts](file://electron/services/error-handler.ts#L11-L131)
- [electron/services/logger.ts](file://electron/services/logger.ts#L10-L77)
- [electron/window-manager.ts](file://electron/window-manager.ts#L43-L68)

#### Renderer Process Debugging
- Preload bridge:
  - Exposes typed IPC methods and event listeners to the renderer.
- Renderer app:
  - Orchestrates hooks for audio capture, speech recognition, AI generation, context, settings, OCR, and sessions.
- DevTools:
  - Enabled in webPreferences; DevTools detached for convenience.

Recommended breakpoints:
- Preload API usage: electronAPI method invocations and event subscriptions.
- Hook lifecycles: audio capture start/stop, speech recognition updates, AI response streaming.
- Session and context updates: auto-save notifications and UI reactions.

**Section sources**
- [electron/preload.ts](file://electron/preload.ts#L3-L129)
- [src/App.tsx](file://src/App.tsx#L15-L259)

### IPC and Service Layer Flow
```mermaid
sequenceDiagram
participant Renderer as "Renderer"
participant Preload as "Preload Bridge"
participant Main as "Electron Main"
participant Gemini as "GeminiService"
participant Session as "SessionManager"
participant Log as "Logger"
Renderer->>Preload : "invoke('ai : generate-answer', question)"
Preload->>Main : "ipcMain.handle('ai : generate-answer')"
Main->>Gemini : "generateAnswer(question, context, mainWindow)"
Gemini->>Log : "perf/IPC logging"
Gemini-->>Main : "stream chunks"
Main-->>Renderer : "send('ai : response-chunk')"
Gemini-->>Main : "complete answer"
Main-->>Renderer : "send('ai : response-complete')"
Main->>Session : "addAnswer(answer)"
Session->>Log : "auto-save notification"
Main-->>Renderer : "send('session : auto-saved')"
```

**Diagram sources**
- [electron/preload.ts](file://electron/preload.ts#L51-L69)
- [electron/main.ts](file://electron/main.ts#L222-L244)
- [electron/services/gemini-service.ts](file://electron/services/gemini-service.ts#L102-L160)
- [electron/services/session-manager.ts](file://electron/services/session-manager.ts#L192-L206)
- [electron/services/logger.ts](file://electron/services/logger.ts#L58-L72)

### AI and Session Management
- GeminiService:
  - Secure key management, language preferences, connection testing, streaming answer generation, and follow-up prompts.
- SessionManager:
  - Manages interview sessions, auto-save intervals, LRU eviction, and export formats.

Common flows:
- Auto-generate answers when recent questions are detected.
- Auto-generate follow-ups after answers complete.
- Auto-save sessions periodically and notify renderer.

**Section sources**
- [electron/services/gemini-service.ts](file://electron/services/gemini-service.ts#L22-L218)
- [electron/services/session-manager.ts](file://electron/services/session-manager.ts#L61-L330)
- [src/App.tsx](file://src/App.tsx#L103-L137)

### Testing Infrastructure
- Vitest configuration:
  - Uses jsdom environment, setup files, and coverage reporting.
  - Excludes node_modules, dist, and types from coverage.
- Playwright e2e tests are available via npm script.

Recommendations:
- Run unit tests with npm test or watch mode for rapid feedback.
- Use Vitest UI for interactive debugging.
- Add Playwright tests for end-to-end scenarios.

**Section sources**
- [vitest.config.ts](file://vitest.config.ts#L4-L24)
- [package.json](file://package.json#L23-L27)

## Dependency Analysis
```mermaid
graph LR
PKG["package.json scripts"] --> VCFG["vite.config.ts"]
PKG --> MAIN["electron/main.ts"]
MAIN --> WM["window-manager.ts"]
MAIN --> TR["tray.ts"]
MAIN --> PD["electron/preload.ts"]
PD --> APP["src/App.tsx"]
APP --> RMAIN["src/main.tsx"]
MAIN --> LOG["services/logger.ts"]
MAIN --> EH["services/error-handler.ts"]
MAIN --> GS["services/gemini-service.ts"]
MAIN --> SM["services/session-manager.ts"]
CFG["config/app-config.ts"] --> MAIN
ENV[".env.example"] --> MAIN
```

**Diagram sources**
- [package.json](file://package.json#L8-L31)
- [vite.config.ts](file://vite.config.ts#L1-L20)
- [electron/main.ts](file://electron/main.ts#L1-L335)
- [electron/window-manager.ts](file://electron/window-manager.ts#L1-L144)
- [electron/tray.ts](file://electron/tray.ts#L1-L65)
- [electron/preload.ts](file://electron/preload.ts#L1-L130)
- [src/App.tsx](file://src/App.tsx#L1-L259)
- [src/main.tsx](file://src/main.tsx#L1-L14)
- [electron/services/logger.ts](file://electron/services/logger.ts#L1-L77)
- [electron/services/error-handler.ts](file://electron/services/error-handler.ts#L1-L131)
- [electron/services/gemini-service.ts](file://electron/services/gemini-service.ts#L1-L218)
- [electron/services/session-manager.ts](file://electron/services/session-manager.ts#L1-L330)
- [electron/config/app-config.ts](file://electron/config/app-config.ts#L1-L95)
- [.env.example](file://.env.example#L1-L18)

**Section sources**
- [package.json](file://package.json#L1-L69)
- [vite.config.ts](file://vite.config.ts#L1-L20)
- [electron/main.ts](file://electron/main.ts#L1-L335)
- [electron/preload.ts](file://electron/preload.ts#L1-L130)
- [src/App.tsx](file://src/App.tsx#L1-L259)

## Performance Considerations
- Logging and IPC:
  - Use logger.perf to track slow operations; monitor IPC latency via wrapIpcHandler.
- Streaming AI responses:
  - GeminiService streams response chunks; avoid blocking UI on chunk delivery.
- Window and GPU:
  - Window manager disables GPU switches to reduce rendering overhead in development.
- Auto-save intervals:
  - SessionManager auto-save avoids frequent disk writes while preserving data.

Recommendations:
- Profile IPC-heavy flows (AI generation, session updates).
- Monitor log file sizes and rotation thresholds.
- Keep transcript buffers bounded to control memory usage.

**Section sources**
- [electron/services/logger.ts](file://electron/services/logger.ts#L63-L67)
- [electron/services/error-handler.ts](file://electron/services/error-handler.ts#L118-L129)
- [electron/window-manager.ts](file://electron/window-manager.ts#L5-L8)
- [electron/services/session-manager.ts](file://electron/services/session-manager.ts#L110-L114)

## Troubleshooting Guide
Common issues and resolutions:
- Vite dev server not ready:
  - Ensure dev:vite starts successfully before dev:electron proceeds.
- Renderer fails to load in development:
  - Confirm VITE_DEV_SERVER_URL is set and window-manager loads the dev URL.
- API key not configured:
  - Renderer receives ai:response-error when API key is missing; set GEMINI_API_KEY in .env.
- Renderer crashes:
  - Global error handler triggers a reload prompt; use DevTools to inspect.
- IPC errors:
  - wrapIpcHandler logs errors and durations; check channel names and argument validation.
- Logging:
  - Retrieve log path via app:get-log-path IPC; review logs for stack traces.

**Section sources**
- [package.json](file://package.json#L9-L11)
- [electron/main.ts](file://electron/main.ts#L64-L67)
- [electron/window-manager.ts](file://electron/window-manager.ts#L50-L63)
- [electron/services/gemini-service.ts](file://electron/services/gemini-service.ts#L114-L116)
- [electron/services/error-handler.ts](file://electron/services/error-handler.ts#L24-L100)
- [electron/services/error-handler.ts](file://electron/services/error-handler.ts#L118-L129)
- [electron/services/logger.ts](file://electron/services/logger.ts#L69-L72)

## Conclusion
The project provides a robust development workflow combining Vite for fast React iteration and Electron for a native shell. Centralized configuration, typed preload bridge, and comprehensive logging/error handling streamline debugging. Following the outlined practices ensures efficient collaboration, reliable development, and smooth production builds.

## Appendices

### Development Best Practices
- Keep environment variables secret and documented in .env.example.
- Use centralized configuration for all app settings.
- Wrap IPC handlers with error and performance logging.
- Prefer streaming APIs for long-running tasks (e.g., AI generation).
- Use auto-save and snapshots for session continuity.
- Run tests regularly and leverage Vitest UI for debugging.

### Team Collaboration Workflows
- Use ESLint and TypeScript checks before committing.
- Keep main and renderer APIs stable; version preload contracts carefully.
- Document IPC channels and their expected payloads.
- Use session export for sharing interview insights.