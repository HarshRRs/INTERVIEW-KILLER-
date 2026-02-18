# Vite Build Configuration

<cite>
**Referenced Files in This Document**
- [vite.config.ts](file://vite.config.ts)
- [package.json](file://package.json)
- [index.html](file://index.html)
- [src/main.tsx](file://src/main.tsx)
- [src/App.tsx](file://src/App.tsx)
- [tsconfig.json](file://tsconfig.json)
- [tsconfig.node.json](file://tsconfig.node.json)
- [electron-builder.yml](file://electron-builder.yml)
- [src/vite-env.d.ts](file://src/vite-env.d.ts)
- [src/services/AudioCaptureService.ts](file://src/services/AudioCaptureService.ts)
- [src/services/SpeechRecognitionService.ts](file://src/services/SpeechRecognitionService.ts)
- [src/hooks/useAudioCapture.ts](file://src/hooks/useAudioCapture.ts)
- [src/hooks/useSpeechRecognition.ts](file://src/hooks/useSpeechRecognition.ts)
- [public/icon.png](file://public/icon.png)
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
This document explains the Vite build configuration and React frontend setup for the project. It covers development server settings, asset handling, HTML template configuration, and the build pipeline that integrates with Electron. It also outlines production deployment considerations, optimization strategies, and common pitfalls. The goal is to help developers understand how the frontend is built, served, and packaged for distribution.

## Project Structure
The project is organized into:
- Frontend source under src/, with TypeScript and React
- Vite configuration in vite.config.ts
- HTML template in index.html
- TypeScript configurations for the renderer (tsconfig.json) and Electron main/preload (tsconfig.node.json)
- Electron packaging configuration in electron-builder.yml
- Static assets under public/
- Build outputs:
  - dist/ for the web renderer
  - dist-electron/ for Electron artifacts
  - release/ for packaged distributions

```mermaid
graph TB
subgraph "Build Inputs"
SRC["src/ (React app)"]
HTML["index.html (template)"]
VCFG["vite.config.ts"]
TSC["tsconfig.json"]
TSCN["tsconfig.node.json"]
PUB["public/ (static assets)"]
end
subgraph "Vite Build"
VITE["Vite Dev Server / Build"]
OUT["dist/ (renderer output)"]
end
subgraph "Electron Packaging"
EB["electron-builder.yml"]
DIST_E["dist-electron/ (Electron artifacts)"]
REL["release/ (final packages)"]
end
SRC --> VITE
HTML --> VITE
VCFG --> VITE
TSC --> VITE
TSCN --> VITE
PUB --> VITE
VITE --> OUT
OUT --> EB
DIST_E --> EB
EB --> REL
```

**Diagram sources**
- [vite.config.ts](file://vite.config.ts#L1-L20)
- [index.html](file://index.html#L1-L38)
- [tsconfig.json](file://tsconfig.json#L1-L24)
- [tsconfig.node.json](file://tsconfig.node.json#L1-L20)
- [electron-builder.yml](file://electron-builder.yml#L1-L119)

**Section sources**
- [vite.config.ts](file://vite.config.ts#L1-L20)
- [package.json](file://package.json#L1-L69)
- [index.html](file://index.html#L1-L38)
- [tsconfig.json](file://tsconfig.json#L1-L24)
- [tsconfig.node.json](file://tsconfig.node.json#L1-L20)
- [electron-builder.yml](file://electron-builder.yml#L1-L119)

## Core Components
- Vite configuration defines plugins, base path, build outputs, Rollup options, and development server settings.
- The HTML template provides the root element and loads the application entry script.
- TypeScript configurations separate renderer and Electron builds.
- Scripts orchestrate development and production builds, including Electron packaging.

Key implementation references:
- Vite configuration and plugins: [vite.config.ts](file://vite.config.ts#L1-L20)
- Development and build scripts: [package.json](file://package.json#L8-L31)
- HTML template and root mount: [index.html](file://index.html#L33-L36)
- Renderer entry and CSS imports: [src/main.tsx](file://src/main.tsx#L1-L14)
- TypeScript configs: [tsconfig.json](file://tsconfig.json#L1-L24), [tsconfig.node.json](file://tsconfig.node.json#L1-L20)

**Section sources**
- [vite.config.ts](file://vite.config.ts#L1-L20)
- [package.json](file://package.json#L8-L31)
- [index.html](file://index.html#L33-L36)
- [src/main.tsx](file://src/main.tsx#L1-L14)
- [tsconfig.json](file://tsconfig.json#L1-L24)
- [tsconfig.node.json](file://tsconfig.node.json#L1-L20)

## Architecture Overview
The frontend build pipeline integrates Vite with Electron. During development, Vite serves the React app locally. In production, Vite bundles the renderer into dist/, while Electron’s main/preload code is compiled separately into dist-electron/. Electron Builder then packages both into distributable installers.

```mermaid
sequenceDiagram
participant Dev as "Developer"
participant NPM as "npm scripts (package.json)"
participant Vite as "Vite Dev Server"
participant Renderer as "React App (dist/)"
participant Electron as "Electron Main/Preload"
participant Builder as "electron-builder"
Dev->>NPM : Run dev/build scripts
NPM->>Vite : Start dev server / build
Vite-->>Renderer : Emit bundled assets
NPM->>Electron : Compile main/preload (tsconfig.node.json)
NPM->>Builder : Package dist/ + dist-electron/
Builder-->>Dev : release/ artifacts
```

**Diagram sources**
- [package.json](file://package.json#L8-L31)
- [vite.config.ts](file://vite.config.ts#L1-L20)
- [tsconfig.node.json](file://tsconfig.node.json#L1-L20)
- [electron-builder.yml](file://electron-builder.yml#L1-L119)

## Detailed Component Analysis

### Vite Configuration
- Plugins: React Fast Refresh and JSX transform are enabled via the React plugin.
- Base path: Conditionally sets base depending on an environment flag for Electron builds.
- Build output: Outputs to dist/ and clears the output directory before building.
- Rollup options: Marks Electron as external to prevent bundling it with the renderer.
- Development server: Hosts on a fixed port, accessible externally, and binds to all interfaces.

```mermaid
flowchart TD
Start(["Load vite.config.ts"]) --> Plugins["Enable React plugin"]
Plugins --> Base["Set base path<br/>based on env flag"]
Base --> BuildCfg["Configure outDir='dist'<br/>emptyOutDir=true"]
BuildCfg --> Rollup["External: 'electron'"]
Rollup --> Server["Server: port, strictPort, host"]
Server --> End(["Ready"])
```

**Diagram sources**
- [vite.config.ts](file://vite.config.ts#L4-L19)

**Section sources**
- [vite.config.ts](file://vite.config.ts#L1-L20)

### HTML Template and Root Mount
- The HTML template defines the document head, Content Security Policy, fonts, and the root container.
- The application entry script is loaded from the source path and mounts the React root into the #root element.

```mermaid
sequenceDiagram
participant Browser as "Browser"
participant HTML as "index.html"
participant Script as "src/main.tsx"
participant React as "React DOM"
Browser->>HTML : Load page
HTML-->>Browser : Render #root
HTML->>Script : Load module script
Script->>React : createRoot(#root)
React-->>Browser : Render App
```

**Diagram sources**
- [index.html](file://index.html#L33-L36)
- [src/main.tsx](file://src/main.tsx#L9-L13)

**Section sources**
- [index.html](file://index.html#L1-L38)
- [src/main.tsx](file://src/main.tsx#L1-L14)

### TypeScript Configurations
- Renderer (tsconfig.json): Targets modern JS, uses ES modules, JSX transform, and bundler module resolution for Vite.
- Electron (tsconfig.node.json): Targets Node-compatible output, uses commonjs, and compiles Electron sources into dist-electron/.

```mermaid
graph LR
R["tsconfig.json (renderer)"] --> Vite["Vite bundler"]
E["tsconfig.node.json (Electron)"] --> TSNode["tsc (Node)"]
TSNode --> DistE["dist-electron/"]
Vite --> Dist["dist/"]
```

**Diagram sources**
- [tsconfig.json](file://tsconfig.json#L1-L24)
- [tsconfig.node.json](file://tsconfig.node.json#L1-L20)

**Section sources**
- [tsconfig.json](file://tsconfig.json#L1-L24)
- [tsconfig.node.json](file://tsconfig.node.json#L1-L20)

### Electron Packaging and Distribution
- electron-builder.yml configures:
  - Output directory and included files
  - Extra resources from public/
  - ASAR packaging and unpacking rules for native modules
  - Platform-specific targets and icons
  - Compression and optional auto-update provider

```mermaid
flowchart TD
Dist["dist/ (renderer)"] --> EB["electron-builder.yml"]
DistE["dist-electron/ (Electron)"] --> EB
Pub["public/ (static assets)"] --> EB
EB --> Release["release/ (final packages)"]
```

**Diagram sources**
- [electron-builder.yml](file://electron-builder.yml#L9-L35)
- [electron-builder.yml](file://electron-builder.yml#L14-L22)
- [electron-builder.yml](file://electron-builder.yml#L25-L29)
- [electron-builder.yml](file://electron-builder.yml#L32-L35)
- [electron-builder.yml](file://electron-builder.yml#L118-L119)

**Section sources**
- [electron-builder.yml](file://electron-builder.yml#L1-L119)
- [public/icon.png](file://public/icon.png)

### React Hooks and Services Integration
- The App component orchestrates audio capture, speech recognition, AI response generation, OCR, sessions, and settings.
- Hooks encapsulate service interactions and state updates, emitting events consumed by services and vice versa.

```mermaid
classDiagram
class App {
+state : interviewMode
+effects : auto-generate answers/follow-ups
+UI : InterviewMode + OverlayContainer
}
class useAudioCapture {
+isCapturing
+startCapture()
+stopCapture()
+error
+analyserNode
}
class useSpeechRecognition {
+isListening
+transcript
+interimTranscript
+recentQuestions[]
+startListening()
+stopListening()
+clearTranscript()
}
class AudioCaptureService {
+startCapture()
+stopCapture()
+getAnalyserNode()
+getCombinedStream()
}
class SpeechRecognitionService {
+startRecognition()
+stopRecognition()
+getTranscriptBuffer()
+getRecentQuestions()
+clearBuffer()
}
App --> useAudioCapture : "uses"
App --> useSpeechRecognition : "uses"
useAudioCapture --> AudioCaptureService : "wraps"
useSpeechRecognition --> SpeechRecognitionService : "wraps"
```

**Diagram sources**
- [src/App.tsx](file://src/App.tsx#L15-L256)
- [src/hooks/useAudioCapture.ts](file://src/hooks/useAudioCapture.ts#L1-L54)
- [src/hooks/useSpeechRecognition.ts](file://src/hooks/useSpeechRecognition.ts#L1-L78)
- [src/services/AudioCaptureService.ts](file://src/services/AudioCaptureService.ts#L13-L196)
- [src/services/SpeechRecognitionService.ts](file://src/services/SpeechRecognitionService.ts#L5-L170)

**Section sources**
- [src/App.tsx](file://src/App.tsx#L1-L259)
- [src/hooks/useAudioCapture.ts](file://src/hooks/useAudioCapture.ts#L1-L54)
- [src/hooks/useSpeechRecognition.ts](file://src/hooks/useSpeechRecognition.ts#L1-L78)
- [src/services/AudioCaptureService.ts](file://src/services/AudioCaptureService.ts#L1-L201)
- [src/services/SpeechRecognitionService.ts](file://src/services/SpeechRecognitionService.ts#L1-L175)

## Dependency Analysis
- Vite depends on the React plugin for JSX and Fast Refresh.
- The renderer build targets modern browsers and relies on Vite’s module resolution and asset handling.
- Electron packaging includes both renderer and Electron artifacts, with explicit exclusion of development artifacts.

```mermaid
graph TB
VCFG["vite.config.ts"] --> PLUG["@vitejs/plugin-react"]
VCFG --> OUT["outDir: dist"]
VCFG --> EXT["external: electron"]
PKG["package.json scripts"] --> VITE["vite build"]
PKG --> TSCN["tsc -p tsconfig.node.json"]
PKG --> EB["electron-builder"]
EB --> REL["release/"]
```

**Diagram sources**
- [vite.config.ts](file://vite.config.ts#L1-L20)
- [package.json](file://package.json#L8-L31)
- [electron-builder.yml](file://electron-builder.yml#L14-L17)

**Section sources**
- [vite.config.ts](file://vite.config.ts#L1-L20)
- [package.json](file://package.json#L8-L31)
- [electron-builder.yml](file://electron-builder.yml#L14-L17)

## Performance Considerations
- Code splitting and tree shaking:
  - Vite performs automatic static imports splitting and tree shaking by default. Favor dynamic imports for large libraries or routes to reduce initial bundle size.
  - Keep heavy dependencies lazy-loaded to improve first paint.
- Asset handling:
  - Place static assets under public/ for direct URL access and fixed filenames. For hashed assets, import them in the source so Vite emits them into dist/assets/.
- Build optimization:
  - Use production builds for performance testing. Minification and asset optimization are enabled automatically.
  - Consider enabling experimental features cautiously (e.g., experimental code splitting strategies) and measure impact.
- Development server:
  - Strict port and host settings ensure deterministic local development. Disable host binding in constrained environments if necessary.
- Electron integration:
  - Marking Electron as external prevents bundling overhead and avoids Node/Electron APIs leaking into the renderer bundle.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- Module not found or import errors:
  - Verify module resolution settings in tsconfig.json and ensure third-party libraries support ES modules or are configured for Vite.
- Assets not loading in production:
  - Confirm base path setting and that assets are imported or placed under public/. Public assets are copied as-is; imported assets are hashed and emitted to dist/assets/.
- Electron API access in renderer:
  - Since Electron is marked external, avoid importing Electron modules in the renderer. Use preload scripts and contextBridge for IPC.
- CSP and font loading:
  - Review the Content Security Policy in index.html and ensure fonts are loaded from allowed origins.
- Dev server port conflicts:
  - Adjust port or enable strictPort as needed. Ensure the port is free before starting the dev server.

**Section sources**
- [vite.config.ts](file://vite.config.ts#L6-L18)
- [index.html](file://index.html#L7-L13)
- [tsconfig.json](file://tsconfig.json#L8-L13)

## Conclusion
The Vite configuration provides a streamlined React development and build experience tailored for an Electron application. By separating concerns between the renderer and Electron builds, leveraging Vite’s asset handling, and packaging with electron-builder, the project achieves efficient development workflows and reliable production outputs. Following the optimization and troubleshooting guidance ensures smooth operation across environments.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### Appendix A: Environment and Scripts
- Development and build scripts orchestrate Vite and Electron compilation, ensuring the renderer and Electron artifacts are produced and packaged together.

**Section sources**
- [package.json](file://package.json#L8-L31)

### Appendix B: Type Declarations
- Vite client types are declared for the browser environment, enabling proper type checking for Vite-specific globals.

**Section sources**
- [src/vite-env.d.ts](file://src/vite-env.d.ts#L1-L2)