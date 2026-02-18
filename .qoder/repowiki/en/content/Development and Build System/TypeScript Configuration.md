# TypeScript Configuration

<cite>
**Referenced Files in This Document**
- [tsconfig.json](file://tsconfig.json)
- [tsconfig.node.json](file://tsconfig.node.json)
- [vite.config.ts](file://vite.config.ts)
- [package.json](file://package.json)
- [src/vite-env.d.ts](file://src/vite-env.d.ts)
- [src/types/electron.d.ts](file://src/types/electron.d.ts)
- [src/types/ai.d.ts](file://src/types/ai.d.ts)
- [src/types/session.d.ts](file://src/types/session.d.ts)
- [src/types/audio.d.ts](file://src/types/audio.d.ts)
- [electron/preload.ts](file://electron/preload.ts)
- [electron/main.ts](file://electron/main.ts)
- [vitest.config.ts](file://vitest.config.ts)
- [eslint.config.js](file://eslint.config.js)
- [electron-builder.yml](file://electron-builder.yml)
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
This document explains the TypeScript configuration for the Interview Copilot project. It covers the base configuration for the renderer (web) code, the Electron main process configuration, Vite environment declarations, strict type checking, module resolution strategies, and how TypeScript integrates with React JSX and Electron IPC. It also addresses common issues and optimization techniques for development and production builds.

## Project Structure
The project uses dual TypeScript configurations:
- A primary configuration for the React renderer app.
- A secondary configuration for the Electron main process and related Node.js code.
- Vite is used for development and bundling, with environment typings included via a declaration file.
- Electron’s preload script exposes a typed API surface to the renderer via a global window object.

```mermaid
graph TB
subgraph "Renderer (Web)"
SRC["src/**/*"]
VITECFG["vite.config.ts"]
VITEENV["src/vite-env.d.ts"]
TSROOT["tsconfig.json"]
end
subgraph "Electron Main Process"
EMAIN["electron/main.ts"]
EPRELOAD["electron/preload.ts"]
TSNODE["tsconfig.node.json"]
end
subgraph "Build & Tooling"
PKG["package.json"]
ESLINT["eslint.config.js"]
VITEST["vitest.config.ts"]
EBUILDER["electron-builder.yml"]
end
SRC --> TSROOT
VITECFG --> SRC
VITEENV --> SRC
EMAIN --> TSNODE
EPRELOAD --> EMAIN
PKG --> VITECFG
PKG --> TSNODE
ESLINT --> SRC
VITEST --> SRC
EBUILDER --> PKG
```

**Diagram sources**
- [tsconfig.json](file://tsconfig.json#L1-L24)
- [tsconfig.node.json](file://tsconfig.node.json#L1-L20)
- [vite.config.ts](file://vite.config.ts#L1-L20)
- [src/vite-env.d.ts](file://src/vite-env.d.ts#L1-L2)
- [electron/main.ts](file://electron/main.ts#L1-L335)
- [electron/preload.ts](file://electron/preload.ts#L1-L130)
- [package.json](file://package.json#L1-L69)
- [eslint.config.js](file://eslint.config.js#L1-L57)
- [vitest.config.ts](file://vitest.config.ts#L1-L25)
- [electron-builder.yml](file://electron-builder.yml#L1-L119)

**Section sources**
- [tsconfig.json](file://tsconfig.json#L1-L24)
- [tsconfig.node.json](file://tsconfig.node.json#L1-L20)
- [vite.config.ts](file://vite.config.ts#L1-L20)
- [src/vite-env.d.ts](file://src/vite-env.d.ts#L1-L2)
- [package.json](file://package.json#L1-L69)

## Core Components
- Base configuration (renderer):
  - Targets modern ECMAScript and DOM APIs.
  - Uses ESNext modules with bundler module resolution.
  - Strict mode enabled with unused local and parameter checks.
  - JSX handled via React JSX transform.
  - References the Electron Node configuration for composite builds.
- Electron Node configuration:
  - Targets a recent Node runtime, emits CommonJS, and produces declarations.
  - Uses Node module resolution and includes the Electron source tree.
  - Enables strictness and unused checks for maintainability.
- Vite environment:
  - Declares Vite client-side types for development and plugin integrations.
- Type definitions:
  - Electron API surface exposed to the renderer is strongly typed.
  - AI, session, and audio domain types are defined centrally.

**Section sources**
- [tsconfig.json](file://tsconfig.json#L2-L22)
- [tsconfig.node.json](file://tsconfig.node.json#L2-L18)
- [src/vite-env.d.ts](file://src/vite-env.d.ts#L1-L2)
- [src/types/electron.d.ts](file://src/types/electron.d.ts#L1-L91)
- [src/types/ai.d.ts](file://src/types/ai.d.ts#L1-L55)
- [src/types/session.d.ts](file://src/types/session.d.ts#L1-L30)
- [src/types/audio.d.ts](file://src/types/audio.d.ts#L1-L70)

## Architecture Overview
The TypeScript configuration supports a clear separation of concerns:
- Renderer app (React + Vite) compiles with strict web targets and JSX transform.
- Electron main process compiles with Node targets and CommonJS.
- Preload script defines a typed contract for IPC between main and renderer.
- Scripts orchestrate type-checking and builds for both environments.

```mermaid
sequenceDiagram
participant Dev as "Developer"
participant Vite as "Vite Dev Server"
participant TSWeb as "TypeScript (tsconfig.json)"
participant TSElec as "TypeScript (tsconfig.node.json)"
participant Bundler as "Rollup/Bundler"
participant Electron as "Electron Runtime"
Dev->>TSWeb : Edit React/TSX files
Dev->>TSElec : Edit Electron TS files
Dev->>Vite : Run dev scripts
Vite->>TSWeb : Compile renderer with JSX transform
Vite->>Bundler : Bundle renderer
Bundler-->>Electron : Serve dev server URL
Dev->>Electron : Run Electron with main process
Electron->>TSElec : Compile main/preload with Node target
TSElec-->>Electron : Emit JS + declarations
```

**Diagram sources**
- [tsconfig.json](file://tsconfig.json#L1-L24)
- [tsconfig.node.json](file://tsconfig.node.json#L1-L20)
- [vite.config.ts](file://vite.config.ts#L1-L20)
- [package.json](file://package.json#L8-L32)
- [electron/main.ts](file://electron/main.ts#L64-L67)

## Detailed Component Analysis

### Base tsconfig.json (Renderer/Web)
- Compiler options:
  - Target and library aligned to modern browsers and DOM APIs.
  - Module system set to ESNext with bundler module resolution for compatibility with Vite and Rollup.
  - Strict type checking enabled with unused locals/parameters and switch exhaustiveness checks.
  - JSX transform configured for React with a dedicated factory.
  - JSON module resolution and isolated modules for fast incremental builds.
  - No emit for the renderer configuration (handled by Vite).
- Includes:
  - Scopes TypeScript to the source directory.
- References:
  - References the Electron Node configuration for composite builds.

**Section sources**
- [tsconfig.json](file://tsconfig.json#L2-L22)

### Electron tsconfig.node.json (Main/Preload/Node Services)
- Compiler options:
  - Composite builds enabled to integrate with the renderer configuration.
  - Node target and CommonJS modules for Electron main process.
  - Declaration emission for generated types.
  - Node module resolution and JSON module resolution.
  - Strictness and unused checks for robustness.
- Includes:
  - Electron source tree for compilation.
- Outputs:
  - Emits into the Electron distribution directory.

**Section sources**
- [tsconfig.node.json](file://tsconfig.node.json#L2-L18)

### Vite Environment Declarations and Type Definitions
- Vite environment:
  - Declares Vite client-side types for environment variables and plugin features.
- Electron preload and typed API:
  - Preload script exposes a typed API surface to the renderer via a global window object.
  - Domain types for AI, sessions, and audio are imported and reused in the renderer typing.

```mermaid
classDiagram
class ElectronAPI {
+toggleWindow() Promise~void~
+showWindow() Promise~void~
+hideWindow() Promise~void~
+getPlatform() string
+getVersion() Promise~string~
+getAudioSources() Promise~AudioSourceMetadata[]~
+sendTranscriptUpdate(transcript) void
+getTranscriptBuffer() Promise~TranscriptEntry[]~
+clearTranscript() Promise~void~
+setApiKey(apiKey) Promise~Result~
+getApiKeyStatus() Promise~ApiKeyStatus~
+clearApiKey() Promise~Result~
+uploadResume() Promise~ResumeData|null~
+uploadJobDescription() Promise~JobDescriptionData|null~
+getContext() Promise~ContextData~
+clearContext() Promise~Result~
+generateAnswer(question) Promise~void~
+clearAIHistory() Promise~Result~
+getAIHistory() Promise~ConversationEntry[]~
+onResponseChunk(cb) void
+onResponseComplete(cb) void
+onResponseError(cb) void
+removeAIListeners() void
+generateFollowUps(question, answer) Promise~void~
+onFollowUpsComplete(cb) void
+onFollowUpsError(cb) void
+removeFollowUpListeners() void
+startOCRSelection() Promise~void~
+onOCRProcessing(cb) void
+onOCRTextExtracted(cb) void
+onOCRCancelled(cb) void
+onOCRError(cb) void
+removeOCRListeners() void
+startSession() Promise~SessionId~
+endSession() Promise~EndResult~
+saveSession(customName?) Promise~SaveResult~
+discardSession() Promise~Result~
+listSessions() Promise~SessionMetadata[]~
+loadSession(id) Promise~InterviewSession|null~
+deleteSession(id) Promise~Result~
+renameSession(id, newName) Promise~Result~
+exportSession(id) Promise~ExportUrl|null~
+getCurrentSession() Promise~CurrentSession~
+addAnswerToSession(answer) Promise~Result~
+onSessionAutoSaved(cb) void
+removeSessionListeners() void
+getLanguage() Promise~Language~
+setLanguage(language) Promise~Result~
+getSupportedLanguages() Promise~LanguageConfig[]~
}
class GlobalWindow {
+electronAPI : ElectronAPI
}
GlobalWindow <.. ElectronAPI : "exposed via preload"
```

**Diagram sources**
- [src/types/electron.d.ts](file://src/types/electron.d.ts#L14-L88)
- [electron/preload.ts](file://electron/preload.ts#L3-L129)

**Section sources**
- [src/vite-env.d.ts](file://src/vite-env.d.ts#L1-L2)
- [src/types/electron.d.ts](file://src/types/electron.d.ts#L1-L91)
- [electron/preload.ts](file://electron/preload.ts#L1-L130)

### Strict Type Checking, Path Mapping, and Module Resolution
- Strict type checking:
  - Enabled in both configurations with unused local and parameter checks.
  - Switch exhaustiveness enforced in the renderer configuration.
- Module resolution:
  - Renderer uses bundler resolution for compatibility with Vite and modern bundlers.
  - Electron main process uses Node resolution for CommonJS semantics.
- Path mapping:
  - No explicit baseUrl or paths configured; absolute imports are used across the codebase.

**Section sources**
- [tsconfig.json](file://tsconfig.json#L8-L12)
- [tsconfig.node.json](file://tsconfig.node.json#L12-L12)

### Integration with React JSX and Electron Development
- React JSX:
  - The renderer configuration sets JSX to React JSX transform, enabling TSX compilation.
  - Vite plugin for React is configured in the Vite configuration.
- Electron:
  - Main process compiles to CommonJS with Node target.
  - Preload script exposes a typed API to the renderer via a global window object.
  - Scripts orchestrate development and build flows for both environments.

**Section sources**
- [tsconfig.json](file://tsconfig.json#L13-L13)
- [vite.config.ts](file://vite.config.ts#L1-L20)
- [electron/main.ts](file://electron/main.ts#L64-L67)
- [electron/preload.ts](file://electron/preload.ts#L1-L130)

### Domain Types and IPC Contracts
- AI, session, and audio types are defined in dedicated declaration files and reused across the renderer and Electron code.
- Preload and main process use these types to ensure strong typing across IPC boundaries.

**Section sources**
- [src/types/ai.d.ts](file://src/types/ai.d.ts#L1-L55)
- [src/types/session.d.ts](file://src/types/session.d.ts#L1-L30)
- [src/types/audio.d.ts](file://src/types/audio.d.ts#L1-L70)
- [electron/preload.ts](file://electron/preload.ts#L3-L129)
- [electron/main.ts](file://electron/main.ts#L177-L334)

## Dependency Analysis
The TypeScript configurations depend on each other and on build tooling:
- The renderer tsconfig references the Electron Node configuration for composite builds.
- Scripts in package.json coordinate type-checking and building for both environments.
- Vite and ESLint configurations complement TypeScript for development and linting.

```mermaid
graph LR
TSROOT["tsconfig.json"] -- "references" --> TSNODE["tsconfig.node.json"]
PKG["package.json"] -- "scripts" --> TSROOT
PKG -- "scripts" --> TSNODE
VITECFG["vite.config.ts"] -- "plugins" --> TSROOT
ESLINT["eslint.config.js"] -- "lints TS/TSX" --> TSROOT
VITEST["vitest.config.ts"] -- "tests TS/TSX" --> TSROOT
```

**Diagram sources**
- [tsconfig.json](file://tsconfig.json#L22-L22)
- [tsconfig.node.json](file://tsconfig.node.json#L1-L20)
- [package.json](file://package.json#L8-L32)
- [vite.config.ts](file://vite.config.ts#L1-L20)
- [eslint.config.js](file://eslint.config.js#L1-L57)
- [vitest.config.ts](file://vitest.config.ts#L1-L25)

**Section sources**
- [tsconfig.json](file://tsconfig.json#L21-L22)
- [package.json](file://package.json#L8-L32)

## Performance Considerations
- Fast builds:
  - Isolated modules and bundler module resolution in the renderer configuration improve incremental compile performance.
  - No emit in the renderer allows Vite to handle bundling efficiently.
- Node target and module system:
  - Using Node module resolution and CommonJS in the Electron configuration aligns with runtime expectations.
- Strictness:
  - Enabling strict mode and unused checks helps catch errors early, reducing runtime issues and improving maintainability.
- Test and lint performance:
  - Vitest and ESLint configurations exclude unnecessary directories and files to speed up operations.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
- Type errors in Vite dev server:
  - Ensure the renderer tsconfig references the Electron Node configuration and that Vite plugins are configured for React.
- Electron main process type errors:
  - Verify the Electron Node configuration includes the Electron source directory and uses Node module resolution.
- Missing Vite environment types:
  - Confirm the Vite environment declaration file exists and is included in the project.
- IPC type mismatches:
  - Keep the preload-defined Electron API in sync with the Electron main process handlers and domain types.
- Build failures:
  - Use the type-check script to validate both configurations before building.
- Lint errors:
  - ESLint configuration enables TypeScript parsing and JSX support; ensure files match the configured patterns.

**Section sources**
- [tsconfig.json](file://tsconfig.json#L21-L22)
- [tsconfig.node.json](file://tsconfig.node.json#L17-L18)
- [src/vite-env.d.ts](file://src/vite-env.d.ts#L1-L2)
- [src/types/electron.d.ts](file://src/types/electron.d.ts#L14-L88)
- [electron/preload.ts](file://electron/preload.ts#L3-L129)
- [package.json](file://package.json#L20-L20)
- [eslint.config.js](file://eslint.config.js#L8-L17)

## Conclusion
The Interview Copilot project employs a dual TypeScript configuration tailored for a React renderer and an Electron main process. The base configuration emphasizes strictness, modern ECMAScript and DOM APIs, and React JSX transform, while the Electron Node configuration targets Node runtime specifics and CommonJS. Vite and environment typings integrate seamlessly, and the preload script provides a strongly typed IPC contract. Scripts orchestrate development and production builds, ensuring reliable composite builds and efficient workflows.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### Appendix A: Vite and Electron Build Orchestration
- Development:
  - Vite runs the renderer dev server; Electron launches after the dev server is ready.
- Production:
  - TypeScript compiles the Electron main process; Vite bundles the renderer; Electron Builder packages the application.

**Section sources**
- [vite.config.ts](file://vite.config.ts#L6-L18)
- [package.json](file://package.json#L9-L12)
- [electron-builder.yml](file://electron-builder.yml#L14-L17)