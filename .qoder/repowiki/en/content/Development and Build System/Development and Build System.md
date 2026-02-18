# Development and Build System

<cite>
**Referenced Files in This Document**
- [package.json](file://package.json)
- [tsconfig.json](file://tsconfig.json)
- [tsconfig.node.json](file://tsconfig.node.json)
- [vite.config.ts](file://vite.config.ts)
- [electron-builder.yml](file://electron-builder.yml)
- [eslint.config.js](file://eslint.config.js)
- [vitest.config.ts](file://vitest.config.ts)
- [electron/main.ts](file://electron/main.ts)
- [electron/preload.ts](file://electron/preload.ts)
- [src/main.tsx](file://src/main.tsx)
- [src/App.tsx](file://src/App.tsx)
- [src/test/setup.ts](file://src/test/setup.ts)
- [src/test/validation.test.ts](file://src/test/validation.test.ts)
- [electron/services/gemini-service.ts](file://electron/services/gemini-service.ts)
- [electron/services/session-manager.ts](file://electron/services/session-manager.ts)
- [electron/utils/validation.ts](file://electron/utils/validation.ts)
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
This document explains the development and build system for the Electron + React + TypeScript application. It covers TypeScript configuration, Vite build setup, Electron packaging, development workflow, testing infrastructure, code quality tools, optimization techniques, and troubleshooting guidance. The goal is to help contributors understand how the project compiles, runs, packages, and tests across platforms while maintaining strong type safety and developer ergonomics.

## Project Structure
The project follows a hybrid architecture:
- Frontend: React application built with Vite and TypeScript
- Main process: Electron main process written in TypeScript under the electron/ folder
- Renderer bridge: Exposed APIs via preload script for secure IPC communication
- Packaging: Electron Builder configuration for cross-platform distribution

```mermaid
graph TB
subgraph "Frontend (Vite)"
SRC["src/ (React + TSX)"]
VCFG["vite.config.ts"]
MAIN_TSX["src/main.tsx"]
APP_TSX["src/App.tsx"]
end
subgraph "Electron Main Process"
EMAIN["electron/main.ts"]
EPRELOAD["electron/preload.ts"]
ESERVICES["electron/services/*"]
EUTILS["electron/utils/*"]
end
subgraph "Build & Packaging"
PKG["package.json (scripts)"]
TSC["tsconfig.json + tsconfig.node.json"]
EB["electron-builder.yml"]
end
SRC --> VCFG
MAIN_TSX --> APP_TSX
EMAIN --> EPRELOAD
EMAIN --> ESERVICES
EMAIN --> EUTILS
PKG --> VCFG
PKG --> TSC
PKG --> EB
```

**Diagram sources**
- [package.json](file://package.json#L1-L69)
- [vite.config.ts](file://vite.config.ts#L1-L20)
- [tsconfig.json](file://tsconfig.json#L1-L24)
- [tsconfig.node.json](file://tsconfig.node.json#L1-L20)
- [electron/main.ts](file://electron/main.ts#L1-L335)
- [electron/preload.ts](file://electron/preload.ts#L1-L130)
- [electron/services/gemini-service.ts](file://electron/services/gemini-service.ts#L1-L218)
- [electron/utils/validation.ts](file://electron/utils/validation.ts#L1-L169)
- [electron-builder.yml](file://electron-builder.yml#L1-L119)

**Section sources**
- [package.json](file://package.json#L1-L69)
- [vite.config.ts](file://vite.config.ts#L1-L20)
- [tsconfig.json](file://tsconfig.json#L1-L24)
- [tsconfig.node.json](file://tsconfig.node.json#L1-L20)
- [electron/main.ts](file://electron/main.ts#L1-L335)
- [electron/preload.ts](file://electron/preload.ts#L1-L130)
- [electron-builder.yml](file://electron-builder.yml#L1-L119)

## Core Components
- TypeScript configuration
  - Web app: targets modern JS, JSX transform, bundler module resolution, strict checks, and references the Node-side tsconfig.
  - Electron main process: targets ES2022, Node module resolution, declaration emit, and builds into dist-electron.
- Vite build configuration
  - React plugin, base path controlled by environment, Rollup externalization for Electron, and dev server on port 5173.
- Electron packaging
  - App identifiers, directories, file inclusion/exclusions, extra resources, ASAR packaging, unpacking for native binaries, Windows portable target, NSIS installer options, compression, and optional auto-update provider block.
- Code quality
  - ESLint flat config with TypeScript parser and plugin, recommended rules, globals, and ignores.
- Testing
  - Vitest configuration with jsdom environment, setup file, coverage reporting, and include/exclude patterns.
- Scripts and workflows
  - Concurrent dev servers, type-checking prestart, linting, unit/integration/e2e testing, and platform-specific packaging.

**Section sources**
- [tsconfig.json](file://tsconfig.json#L1-L24)
- [tsconfig.node.json](file://tsconfig.node.json#L1-L20)
- [vite.config.ts](file://vite.config.ts#L1-L20)
- [electron-builder.yml](file://electron-builder.yml#L1-L119)
- [eslint.config.js](file://eslint.config.js#L1-L57)
- [vitest.config.ts](file://vitest.config.ts#L1-L25)
- [package.json](file://package.json#L1-L69)

## Architecture Overview
The runtime architecture connects the renderer UI to Electron’s main process via a typed preload bridge. The main process orchestrates services (AI, sessions, logging, updates) and exposes IPC handlers. Vite serves the React app locally during development, and Electron Builder packages it for distribution.

```mermaid
sequenceDiagram
participant UI as "React UI (src/App.tsx)"
participant Bridge as "Preload (electron/preload.ts)"
participant Main as "Main (electron/main.ts)"
participant Services as "Services (gemini, session, etc.)"
UI->>Bridge : "Invoke IPC methods"
Bridge->>Main : "ipcRenderer.invoke(...)"
Main->>Services : "Call service handlers"
Services-->>Main : "Results/events"
Main-->>Bridge : "IPC responses"
Bridge-->>UI : "Event callbacks"
```

**Diagram sources**
- [src/App.tsx](file://src/App.tsx#L1-L259)
- [electron/preload.ts](file://electron/preload.ts#L1-L130)
- [electron/main.ts](file://electron/main.ts#L124-L334)
- [electron/services/gemini-service.ts](file://electron/services/gemini-service.ts#L102-L160)
- [electron/services/session-manager.ts](file://electron/services/session-manager.ts#L94-L181)

## Detailed Component Analysis

### TypeScript Configuration
- Web app (tsconfig.json)
  - Targets modern ECMAScript, JSX transform for React, bundler module resolution, strictness, unused checks, and JSON/module resolution.
  - References the Node-side tsconfig for composite builds.
- Node/Electron main (tsconfig.node.json)
  - Composite builds, ES2022 target, CommonJS, Node module resolution, declaration emit, output to dist-electron, rootDir set to electron/, strictness, and unused checks.
- Implications
  - Strict type checking for both renderer and main processes.
  - Separate compilation outputs for renderer (dist) and main (dist-electron).
  - Bundler resolution for web and Node resolution for main process.

**Section sources**
- [tsconfig.json](file://tsconfig.json#L1-L24)
- [tsconfig.node.json](file://tsconfig.node.json#L1-L20)

### Vite Build Configuration
- Plugins: React plugin enabled.
- Base path: Controlled by ELECTRON_BUILD environment; development uses relative paths for Electron hosting.
- Build:
  - Output to dist, emptying output directory.
  - Rollup externalizes Electron to avoid bundling Node APIs.
- Dev server:
  - Port 5173, strict port, host enabled for LAN access.
- Impact
  - Fast HMR in development.
  - Correct asset paths when served inside Electron.

**Section sources**
- [vite.config.ts](file://vite.config.ts#L1-L20)

### Electron Packaging Configuration
- Identity and directories
  - App ID, product name, output/release directories, build resources.
- Included files
  - dist/**, dist-electron/**, package.json, excludes for docs/tests/maps, and selective inclusion of public assets.
- ASAR packaging
  - Enabled; unpacks native modules and tesseract.js assets.
- Platforms
  - Windows: portable target, icons, artifact naming.
  - NSIS installer options (directory change, desktop/start menu shortcuts, license).
  - macOS/Linux placeholders with targets and categories.
- Auto-update
  - Provider block commented for GitHub releases.
- Compression
  - Maximum compression enabled.

**Section sources**
- [electron-builder.yml](file://electron-builder.yml#L1-L119)

### Development Workflow
- Scripts
  - dev: concurrently starts Vite dev server and Electron main process after the dev server is ready.
  - dev:vite: Vite dev server.
  - dev:electron: waits for Vite dev server, compiles Node code, then launches Electron.
  - build: compiles Node code then builds Vite app.
  - build:electron/win/mac/linux/all: cleans, builds, then packages per platform.
  - publish variants: builds and publishes artifacts.
  - type-check: runs TypeScript checks for both web and Node configs.
  - lint/lint:fix: ESLint checks and fixes.
  - test/test:watch/test:ui/test:coverage: Vitest commands.
  - test:e2e: Playwright tests.
  - clean/clean:all: removes build artifacts and optionally node_modules.
  - prestart/postinstall: type-check before start, install app deps after npm install.
- Hot reloading and dev server
  - Vite dev server on port 5173 with HMR.
  - Electron main sets dev server URL in development.
- Debugging
  - Preload exposes typed IPC methods to the renderer.
  - Main registers IPC handlers with centralized error wrapping/logging.

```mermaid
flowchart TD
Start(["Run 'npm run dev'"]) --> Vite["Start Vite dev server<br/>port 5173"]
Vite --> Wait["wait-on waits for 5173"]
Wait --> CompileNode["Compile tsconfig.node.json"]
CompileNode --> LaunchElectron["Launch Electron with compiled main"]
LaunchElectron --> DevReady["App loads React UI via preload bridge"]
DevReady --> HMR["HMR updates on code changes"]
```

**Diagram sources**
- [package.json](file://package.json#L8-L11)
- [electron/main.ts](file://electron/main.ts#L64-L67)

**Section sources**
- [package.json](file://package.json#L8-L31)
- [electron/main.ts](file://electron/main.ts#L64-L67)

### Testing Infrastructure
- Unit and integration tests (Vitest)
  - Environment: jsdom.
  - Setup file mocks Electron APIs globally for renderer-side tests.
  - Coverage: v8 provider with text/json/html reporters and targeted exclusions.
  - Include/exclude patterns align with source and build directories.
- Example validation tests
  - Tests validate API key, session ID, and language code validators with expected errors and success cases.
- End-to-end tests (Playwright)
  - Dedicated command exists for running Playwright tests.

```mermaid
flowchart TD
RunTests["npm run test / test:watch / test:ui / test:coverage"] --> Vitest["Vitest runner"]
Vitest --> Setup["Load setup.ts (mocks window.electronAPI)"]
Setup --> RunSpecs["Execute src/**/*.(test|spec).(ts|js)"]
RunSpecs --> Coverage["Generate coverage reports"]
```

**Diagram sources**
- [vitest.config.ts](file://vitest.config.ts#L1-L25)
- [src/test/setup.ts](file://src/test/setup.ts#L1-L34)
- [src/test/validation.test.ts](file://src/test/validation.test.ts#L1-L71)

**Section sources**
- [vitest.config.ts](file://vitest.config.ts#L1-L25)
- [src/test/setup.ts](file://src/test/setup.ts#L1-L34)
- [src/test/validation.test.ts](file://src/test/validation.test.ts#L1-L71)
- [package.json](file://package.json#L23-L27)

### Code Quality Tools (ESLint)
- Flat config
  - Uses @typescript-eslint parser and plugin.
  - Recommended base rules plus custom rules for unused vars, explicit any, prefer-const, and no-var.
  - Globals for browser and Node environments.
  - Ignores dist, dist-electron, release, node_modules, and config files.

**Section sources**
- [eslint.config.js](file://eslint.config.js#L1-L57)

### Electron Main and Preload Communication
- Main process responsibilities
  - Single instance lock, window lifecycle, tray, shortcuts, auto-update initialization, and registration of IPC handlers.
  - Sets dev server URL in development for Electron to load Vite.
- Preload bridge
  - Exposes a typed electronAPI surface to the renderer, including window controls, audio, AI, OCR, sessions, and language settings.
  - Listeners for AI responses, OCR events, and session auto-save notifications.

```mermaid
sequenceDiagram
participant Renderer as "Renderer (src/App.tsx)"
participant Preload as "Preload (electron/preload.ts)"
participant Main as "Main (electron/main.ts)"
Renderer->>Preload : "electronAPI.toggleWindow()"
Preload->>Main : "ipcRenderer.invoke('window : toggle')"
Main-->>Preload : "Result"
Preload-->>Renderer : "Success"
```

**Diagram sources**
- [src/App.tsx](file://src/App.tsx#L176-L255)
- [electron/preload.ts](file://electron/preload.ts#L3-L29)
- [electron/main.ts](file://electron/main.ts#L124-L148)

**Section sources**
- [electron/main.ts](file://electron/main.ts#L1-L335)
- [electron/preload.ts](file://electron/preload.ts#L1-L130)
- [src/App.tsx](file://src/App.tsx#L1-L259)

### AI and Session Services
- Gemini service
  - Secure key management, model initialization, streaming answer generation, follow-up generation, conversation history, and timeouts.
- Session manager
  - Manages interview sessions, auto-save intervals, metadata, LRU eviction, and export to Markdown.

```mermaid
classDiagram
class GeminiService {
+initialize(apiKey)
+setApiKey(apiKey)
+getApiKey()
+hasApiKey()
+clearApiKey()
+getLanguage()
+setLanguage(language)
+getSupportedLanguages()
+testConnection()
+generateAnswer(question, context, mainWindow)
+generateFollowUps(question, answer, context, mainWindow)
+getConversationHistory()
+clearHistory()
}
class SessionManager {
+setMainWindow(window)
+startSession()
+endSession()
+saveSession(customName)
+discardSession()
+addTranscriptEntry(entry)
+addAnswer(answer)
+getCurrentSession()
+isSessionActive()
+getSessionDuration()
+listSessions()
+loadSession(id)
+deleteSession(id)
+renameSession(id, newName)
+exportSession(id)
}
GeminiService <.. SessionManager : "uses context"
```

**Diagram sources**
- [electron/services/gemini-service.ts](file://electron/services/gemini-service.ts#L22-L215)
- [electron/services/session-manager.ts](file://electron/services/session-manager.ts#L61-L329)

**Section sources**
- [electron/services/gemini-service.ts](file://electron/services/gemini-service.ts#L1-L218)
- [electron/services/session-manager.ts](file://electron/services/session-manager.ts#L1-L330)

### Validation Utilities
- Strong input validation for API keys, session IDs, language codes, questions, file paths, sizes, session names, and answer objects.
- Centralized error type for validation failures.

**Section sources**
- [electron/utils/validation.ts](file://electron/utils/validation.ts#L1-L169)

## Dependency Analysis
- Build-time dependencies
  - TypeScript compiler for web and Node configs.
  - Vite and React plugin for frontend bundling.
  - Electron and Electron Builder for packaging.
  - ESLint and TypeScript ESLint plugin for linting.
  - Vitest and jsdom for unit/integration testing; Playwright for e2e.
- Runtime dependencies
  - React, ReactDOM, Electron, Electron Store, Electron Updater, PDF parsing, Tesseract.js, Gemini SDK, and keytar for secure storage.

```mermaid
graph LR
Pkg["package.json"]
TSCWeb["tsconfig.json"]
TSCNode["tsconfig.node.json"]
ViteCfg["vite.config.ts"]
EB["electron-builder.yml"]
ESL["eslint.config.js"]
VT["vitest.config.ts"]
Pkg --> TSCWeb
Pkg --> TSCNode
Pkg --> ViteCfg
Pkg --> EB
Pkg --> ESL
Pkg --> VT
```

**Diagram sources**
- [package.json](file://package.json#L1-L69)
- [tsconfig.json](file://tsconfig.json#L1-L24)
- [tsconfig.node.json](file://tsconfig.node.json#L1-L20)
- [vite.config.ts](file://vite.config.ts#L1-L20)
- [electron-builder.yml](file://electron-builder.yml#L1-L119)
- [eslint.config.js](file://eslint.config.js#L1-L57)
- [vitest.config.ts](file://vitest.config.ts#L1-L25)

**Section sources**
- [package.json](file://package.json#L1-L69)

## Performance Considerations
- Build optimization
  - ASAR packaging reduces file count and improves startup performance.
  - Unpack native modules and large assets (e.g., tesseract.js) to enable dynamic loading.
  - Compression set to maximum for smaller artifacts.
- Runtime optimization
  - Streaming AI responses reduce latency and memory footprint.
  - Auto-save intervals prevent frequent disk writes while preserving progress.
  - Strict TypeScript configurations catch regressions early.
- Asset handling
  - Public assets copied via extraResources to ensure availability post-packaging.

**Section sources**
- [electron-builder.yml](file://electron-builder.yml#L32-L35)
- [electron-builder.yml](file://electron-builder.yml#L118-L119)
- [electron/services/gemini-service.ts](file://electron/services/gemini-service.ts#L125-L133)
- [electron/services/session-manager.ts](file://electron/services/session-manager.ts#L110-L114)

## Troubleshooting Guide
- Vite build fails or assets not found
  - Verify base path behavior controlled by ELECTRON_BUILD and ensure dev server is reachable at port 5173.
  - Confirm Rollup externalization for Electron does not break Node APIs in main process.
- Electron main process not starting
  - Ensure Node code compiles from tsconfig.node.json before launching Electron.
  - Check single instance lock and app readiness events.
- IPC communication issues
  - Validate preload exposes expected methods and renderer invokes them via electronAPI.
  - Confirm main registers handlers and wraps them with error handling.
- Type errors in main process
  - Ensure tsconfig.node.json is used for Electron code and composite builds are enabled.
- Lint errors
  - Run ESLint with fix option to resolve formatting and rule violations.
- Test failures
  - Use Vitest setup to mock Electron APIs; confirm jsdom environment and setup files are loaded.
- Packaging problems
  - Review included/excluded files, ASAR settings, and platform-specific targets.
  - Check artifact naming and icons paths.

**Section sources**
- [vite.config.ts](file://vite.config.ts#L6-L12)
- [package.json](file://package.json#L10-L11)
- [electron/main.ts](file://electron/main.ts#L42-L119)
- [electron/preload.ts](file://electron/preload.ts#L3-L129)
- [tsconfig.node.json](file://tsconfig.node.json#L1-L20)
- [eslint.config.js](file://eslint.config.js#L1-L57)
- [vitest.config.ts](file://vitest.config.ts#L1-L25)
- [electron-builder.yml](file://electron-builder.yml#L14-L22)

## Conclusion
The project employs a robust, modern build and development pipeline combining TypeScript, Vite, and Electron Builder. Strict type checking, modular configuration, and comprehensive testing ensure reliability across platforms. The IPC bridge provides a secure and typed interface between the renderer and main process, while packaging configurations support efficient distribution and updates.

## Appendices
- Quick reference: scripts, configs, and key behaviors are documented above with precise file and line references for easy navigation.