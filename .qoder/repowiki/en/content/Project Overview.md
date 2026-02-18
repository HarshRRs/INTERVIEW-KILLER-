# Project Overview

<cite>
**Referenced Files in This Document**
- [package.json](file://package.json)
- [LICENSE.md](file://LICENSE.md)
- [electron/main.ts](file://electron/main.ts)
- [electron/preload.ts](file://electron/preload.ts)
- [electron/window-manager.ts](file://electron/window-manager.ts)
- [electron/services/gemini-service.ts](file://electron/services/gemini-service.ts)
- [electron/services/session-manager.ts](file://electron/services/session-manager.ts)
- [electron/services/ocr-service.ts](file://electron/services/ocr-service.ts)
- [electron/ocr-overlay.ts](file://electron/ocr-overlay.ts)
- [electron/config/app-config.ts](file://electron/config/app-config.ts)
- [electron/utils/prompt-templates.ts](file://electron/utils/prompt-templates.ts)
- [src/App.tsx](file://src/App.tsx)
- [src/components/OverlayContainer.tsx](file://src/components/OverlayContainer.tsx)
- [src/services/AudioCaptureService.ts](file://src/services/AudioCaptureService.ts)
- [vite.config.ts](file://vite.config.ts)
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
Interview Copilot is a stealth AI interview companion designed to enhance interview preparation through a transparent overlay. It captures system audio and microphone input, transcribes speech in real time, and provides AI-powered answers powered by Google Gemini. The application supports OCR for extracting text from the screen, manages interview sessions with persistent storage, and integrates seamlessly with the desktop environment via keyboard shortcuts and a system tray. Its dual-process architecture ensures robustness, security, and a responsive user experience.

Key value proposition:
- Real-time transcription and AI assistance during mock interviews
- Transparent overlay for unobtrusive practice
- Persistent session management for review and improvement
- OCR-driven code/text explanation for technical interviews
- Multi-language support for global accessibility

Target audience:
- Job candidates preparing for technical and behavioral interviews
- Developers and professionals practicing coding challenges and system design discussions
- Users seeking a distraction-free, AI-enhanced interview rehearsal environment

## Project Structure
The project follows a hybrid frontend (React) and backend (Electron main process) architecture with a dedicated preload bridge for IPC. The Electron main process orchestrates window management, audio capture, AI services, OCR, session persistence, and system integration. The renderer (React) provides the UI, handles user interactions, and coordinates with the main process through typed IPC channels.

```mermaid
graph TB
subgraph "Renderer (React)"
UI["OverlayContainer<br/>App"]
end
subgraph "Preload Bridge"
Preload["electron/preload.ts<br/>IPC Exposed API"]
end
subgraph "Main Process (Electron)"
Main["electron/main.ts<br/>App Orchestrator"]
WM["window-manager.ts<br/>Window Control"]
Gemini["gemini-service.ts<br/>AI Provider"]
Session["session-manager.ts<br/>Session Persistence"]
OCR["ocr-overlay.ts<br/>Screen Selection"]
OCRSvc["ocr-service.ts<br/>OCR Engine"]
end
UI --> Preload
Preload <- --> Main
Main --> WM
Main --> Gemini
Main --> Session
Main --> OCR
OCR --> OCRSvc
```

**Diagram sources**
- [src/components/OverlayContainer.tsx](file://src/components/OverlayContainer.tsx#L1-L262)
- [src/App.tsx](file://src/App.tsx#L1-L226)
- [electron/preload.ts](file://electron/preload.ts#L1-L130)
- [electron/main.ts](file://electron/main.ts#L1-L335)
- [electron/window-manager.ts](file://electron/window-manager.ts#L1-L144)
- [electron/services/gemini-service.ts](file://electron/services/gemini-service.ts#L1-L218)
- [electron/services/session-manager.ts](file://electron/services/session-manager.ts#L1-L330)
- [electron/ocr-overlay.ts](file://electron/ocr-overlay.ts#L1-L218)
- [electron/services/ocr-service.ts](file://electron/services/ocr-service.ts#L1-L51)

**Section sources**
- [package.json](file://package.json#L1-L69)
- [vite.config.ts](file://vite.config.ts#L1-L20)
- [electron-builder.yml](file://electron-builder.yml#L1-L119)

## Core Components
- Transparent overlay UI: Provides a glass-morphism panel with controls, visualizers, transcript display, AI answer panel, context panel, settings, and session management.
- Dual-process architecture: Main process handles system-level tasks (windowing, audio routing, AI, OCR, sessions), while the renderer renders the UI and manages user interactions.
- Real-time audio capture: Captures system audio and optional microphone input, creates an audio graph, and streams analyzers for visualization.
- AI-powered responses: Integrates with Google Gemini to generate concise, context-aware answers and follow-up questions, with streaming response support.
- Session management: Starts, runs, saves, discards, lists, loads, renames, deletes, and exports interview sessions with automatic periodic saving.
- OCR capabilities: Allows users to select a screen region, captures and crops the image, and extracts text using Tesseract.js for AI-driven explanations.
- System integration: Global shortcuts, tray icon, auto-update, and platform-specific packaging for Windows, macOS, and Linux.

**Section sources**
- [src/components/OverlayContainer.tsx](file://src/components/OverlayContainer.tsx#L1-L262)
- [src/App.tsx](file://src/App.tsx#L1-L226)
- [electron/main.ts](file://electron/main.ts#L1-L335)
- [electron/services/gemini-service.ts](file://electron/services/gemini-service.ts#L1-L218)
- [electron/services/session-manager.ts](file://electron/services/session-manager.ts#L1-L330)
- [electron/services/ocr-service.ts](file://electron/services/ocr-service.ts#L1-L51)
- [electron/ocr-overlay.ts](file://electron/ocr-overlay.ts#L1-L218)

## Architecture Overview
The system is organized around three layers:
- Main Process: Manages windows, IPC registration, AI service orchestration, session persistence, OCR pipeline, and system integrations.
- Renderer (React): Implements the UI, user interactions, and real-time feedback loops for audio, AI, and session states.
- Service Layer: Encapsulates domain logic for AI generation, session lifecycle, OCR processing, and secure key management.

```mermaid
graph TB
subgraph "Main Process"
MP_Main["electron/main.ts"]
MP_WM["window-manager.ts"]
MP_AI["gemini-service.ts"]
MP_Session["session-manager.ts"]
MP_OCR["ocr-overlay.ts"]
MP_OCRSvc["ocr-service.ts"]
end
subgraph "Preload Bridge"
P["electron/preload.ts"]
end
subgraph "Renderer"
R_App["src/App.tsx"]
R_UI["OverlayContainer.tsx"]
end
R_App --> P
P --> MP_Main
MP_Main --> MP_WM
MP_Main --> MP_AI
MP_Main --> MP_Session
MP_Main --> MP_OCR
MP_OCR --> MP_OCRSvc
R_UI --> R_App
```

**Diagram sources**
- [electron/main.ts](file://electron/main.ts#L1-L335)
- [electron/window-manager.ts](file://electron/window-manager.ts#L1-L144)
- [electron/services/gemini-service.ts](file://electron/services/gemini-service.ts#L1-L218)
- [electron/services/session-manager.ts](file://electron/services/session-manager.ts#L1-L330)
- [electron/ocr-overlay.ts](file://electron/ocr-overlay.ts#L1-L218)
- [electron/services/ocr-service.ts](file://electron/services/ocr-service.ts#L1-L51)
- [electron/preload.ts](file://electron/preload.ts#L1-L130)
- [src/App.tsx](file://src/App.tsx#L1-L226)
- [src/components/OverlayContainer.tsx](file://src/components/OverlayContainer.tsx#L1-L262)

## Detailed Component Analysis

### Transparent Overlay and UI
The overlay provides a cohesive set of panels for capturing audio, visualizing speech, displaying transcripts, generating AI answers, managing context, configuring settings, and handling sessions. It reacts to real-time events from the main process and maintains state for follow-ups and playback.

```mermaid
flowchart TD
Start(["User Interaction"]) --> Toggle["Toggle Overlay Visibility"]
Toggle --> Audio["Start/Stop Audio Capture"]
Audio --> Transcribe["Real-time Speech Transcription"]
Transcribe --> Detect["Detect New Questions"]
Detect --> Generate["Generate AI Answer via Gemini"]
Generate --> FollowUps["Generate Follow-up Questions"]
FollowUps --> Save["Add Answer to Active Session"]
Save --> Persist["Auto-save Sessions Periodically"]
Persist --> Export["Export Session to Markdown"]
Export --> End(["Practice Complete"])
```

**Diagram sources**
- [src/App.tsx](file://src/App.tsx#L100-L140)
- [src/components/OverlayContainer.tsx](file://src/components/OverlayContainer.tsx#L160-L232)
- [electron/services/gemini-service.ts](file://electron/services/gemini-service.ts#L102-L160)
- [electron/services/session-manager.ts](file://electron/services/session-manager.ts#L190-L221)

**Section sources**
- [src/components/OverlayContainer.tsx](file://src/components/OverlayContainer.tsx#L1-L262)
- [src/App.tsx](file://src/App.tsx#L1-L226)

### Real-time Audio Capture and Visualization
The audio capture service aggregates system audio and optional microphone input, builds an audio graph, and exposes analyzers for visualization. It emits capture lifecycle events and errors to the UI.

```mermaid
sequenceDiagram
participant UI as "OverlayContainer"
participant App as "App"
participant AC as "AudioCaptureService"
participant MC as "MediaDevices"
UI->>App : "Start Capture(sourceId, includeMic)"
App->>AC : "startCapture(sourceId, includeMic)"
AC->>MC : "getUserMedia(system audio)"
alt Microphone enabled
AC->>MC : "getUserMedia(microphone)"
end
AC->>AC : "createAudioGraph()"
AC-->>App : "capture-started"
App-->>UI : "Enable Visualizer"
UI->>App : "Stop Capture"
App->>AC : "stopCapture()"
AC-->>App : "capture-stopped"
```

**Diagram sources**
- [src/services/AudioCaptureService.ts](file://src/services/AudioCaptureService.ts#L134-L154)
- [src/services/AudioCaptureService.ts](file://src/services/AudioCaptureService.ts#L156-L178)
- [src/App.tsx](file://src/App.tsx#L142-L159)

**Section sources**
- [src/services/AudioCaptureService.ts](file://src/services/AudioCaptureService.ts#L1-L201)
- [src/App.tsx](file://src/App.tsx#L1-L226)

### AI-Powered Responses via Google Gemini
The AI service initializes the Gemini client, manages API keys securely, generates streaming answers, and produces follow-up questions. It maintains conversation history and respects language preferences.

```mermaid
sequenceDiagram
participant UI as "OverlayContainer"
participant App as "App"
participant IPC as "Preload IPC"
participant Main as "Main Process"
participant Gemini as "GeminiService"
UI->>App : "Generate Answer(question)"
App->>IPC : "invoke(ai : generate-answer, question)"
IPC->>Main : "ipcMain.handle(ai : generate-answer)"
Main->>Gemini : "generateAnswer(question, context, mainWindow)"
Gemini->>Gemini : "buildPrompt(...)"
Gemini-->>Main : "stream chunks"
Main-->>IPC : "ai : response-chunk"
IPC-->>App : "onResponseChunk"
Gemini-->>Main : "ai : response-complete"
Main-->>IPC : "ai : response-complete"
IPC-->>App : "onResponseComplete"
App->>Main : "generateFollowUps(question, answer)"
Main->>Gemini : "generateFollowUps(...)"
Gemini-->>Main : "ai : followups-complete"
Main-->>IPC : "ai : followups-complete"
IPC-->>App : "onFollowUpsComplete"
```

**Diagram sources**
- [electron/preload.ts](file://electron/preload.ts#L51-L69)
- [electron/main.ts](file://electron/main.ts#L222-L244)
- [electron/services/gemini-service.ts](file://electron/services/gemini-service.ts#L102-L160)
- [electron/utils/prompt-templates.ts](file://electron/utils/prompt-templates.ts#L27-L111)

**Section sources**
- [electron/services/gemini-service.ts](file://electron/services/gemini-service.ts#L1-L218)
- [electron/utils/prompt-templates.ts](file://electron/utils/prompt-templates.ts#L1-L142)
- [electron/main.ts](file://electron/main.ts#L177-L244)
- [electron/preload.ts](file://electron/preload.ts#L43-L82)

### Session Management
Sessions capture transcripts, answers, and context snapshots, persist them to storage, and support listing, loading, renaming, deleting, and exporting. An auto-save mechanism periodically persists active sessions.

```mermaid
flowchart TD
Start(["Start Session"]) --> Record["Record Transcripts & Answers"]
Record --> AutoSave["Auto-save Periodically"]
AutoSave --> EndCheck{"End Session?"}
EndCheck --> |No| Record
EndCheck --> |Yes| Save["Save to Storage"]
Save --> List["List Sessions"]
List --> Load["Load Session"]
Load --> Export["Export to Markdown"]
Save --> Delete["Delete/Rename Session"]
```

**Diagram sources**
- [electron/services/session-manager.ts](file://electron/services/session-manager.ts#L94-L118)
- [electron/services/session-manager.ts](file://electron/services/session-manager.ts#L140-L181)
- [electron/services/session-manager.ts](file://electron/services/session-manager.ts#L236-L249)
- [electron/services/session-manager.ts](file://electron/services/session-manager.ts#L251-L280)
- [electron/services/session-manager.ts](file://electron/services/session-manager.ts#L282-L326)

**Section sources**
- [electron/services/session-manager.ts](file://electron/services/session-manager.ts#L1-L330)

### OCR Capabilities
The OCR overlay allows users to select a screen region, captures the screen, crops the selection, and processes it with Tesseract.js to extract text. The extracted text triggers an AI explanation.

```mermaid
sequenceDiagram
participant UI as "OverlayContainer"
participant App as "App"
participant IPC as "Preload IPC"
participant Main as "Main Process"
participant OCRWin as "OCR Overlay"
participant OCRSvc as "OCR Service"
UI->>App : "Start OCR Selection"
App->>IPC : "invoke(ocr : start-selection)"
IPC->>Main : "ipcMain.handle(ocr : start-selection)"
Main->>OCRWin : "startOCRSelection()"
OCRWin->>OCRWin : "Render Transparent Overlay"
OCRWin-->>Main : "console.log('OCR_SELECTION' or 'OCR_CANCELLED')"
Main->>Main : "handleSelectionComplete(rect)"
Main->>Main : "desktopCapturer.getSources()"
Main->>OCRWin : "closeOCROverlay()"
Main->>OCRSvc : "processImage(imageDataURL)"
OCRSvc-->>Main : "extractedText"
Main-->>IPC : "ocr : text-extracted"
IPC-->>App : "onOCRTextExtracted"
App->>App : "Generate AI Explanation"
```

**Diagram sources**
- [electron/ocr-overlay.ts](file://electron/ocr-overlay.ts#L106-L156)
- [electron/ocr-overlay.ts](file://electron/ocr-overlay.ts#L165-L211)
- [electron/services/ocr-service.ts](file://electron/services/ocr-service.ts#L24-L40)
- [electron/main.ts](file://electron/main.ts#L246-L249)
- [electron/preload.ts](file://electron/preload.ts#L84-L103)

**Section sources**
- [electron/ocr-overlay.ts](file://electron/ocr-overlay.ts#L1-L218)
- [electron/services/ocr-service.ts](file://electron/services/ocr-service.ts#L1-L51)
- [electron/main.ts](file://electron/main.ts#L246-L249)
- [electron/preload.ts](file://electron/preload.ts#L84-L103)

### Technology Stack and Dual-Process Architecture
- Frontend: React with TypeScript, Vite for development and bundling
- Desktop Runtime: Electron with a preload bridge for secure IPC
- AI: Google Gemini SDK for model access and streaming responses
- OCR: Tesseract.js for text extraction from images
- Storage: Electron Store for non-sensitive configuration and sessions
- Packaging: Electron Builder for multi-platform distribution

```mermaid
graph LR
React["React UI"] --> Vite["Vite Build"]
Vite --> Dist["dist/"]
Dist --> Electron["Electron Main"]
Electron --> Preload["Preload Bridge"]
Electron --> Services["Services Layer"]
Services --> Gemini["@google/generative-ai"]
Services --> OCR["tesseract.js"]
Electron --> Store["electron-store"]
```

**Diagram sources**
- [vite.config.ts](file://vite.config.ts#L1-L20)
- [package.json](file://package.json#L33-L65)
- [electron-builder.yml](file://electron-builder.yml#L1-L119)

**Section sources**
- [package.json](file://package.json#L1-L69)
- [vite.config.ts](file://vite.config.ts#L1-L20)
- [electron-builder.yml](file://electron-builder.yml#L1-L119)

## Dependency Analysis
The main process registers IPC handlers for window control, audio, AI, OCR, session management, settings, and updates. The preload bridge exposes a typed API surface to the renderer, ensuring type-safe communication. The renderer coordinates UI state and delegates system-level operations to the main process.

```mermaid
graph TB
UI["OverlayContainer.tsx"] --> Preload["preload.ts"]
Preload --> Main["main.ts"]
Main --> WM["window-manager.ts"]
Main --> Gemini["gemini-service.ts"]
Main --> Session["session-manager.ts"]
Main --> OCR["ocr-overlay.ts"]
OCR --> OCRSvc["ocr-service.ts"]
Main --> Config["app-config.ts"]
Gemini --> Templates["prompt-templates.ts"]
```

**Diagram sources**
- [electron/preload.ts](file://electron/preload.ts#L1-L130)
- [electron/main.ts](file://electron/main.ts#L124-L334)
- [electron/window-manager.ts](file://electron/window-manager.ts#L1-L144)
- [electron/services/gemini-service.ts](file://electron/services/gemini-service.ts#L1-L218)
- [electron/services/session-manager.ts](file://electron/services/session-manager.ts#L1-L330)
- [electron/ocr-overlay.ts](file://electron/ocr-overlay.ts#L1-L218)
- [electron/services/ocr-service.ts](file://electron/services/ocr-service.ts#L1-L51)
- [electron/config/app-config.ts](file://electron/config/app-config.ts#L1-L95)
- [electron/utils/prompt-templates.ts](file://electron/utils/prompt-templates.ts#L1-L142)

**Section sources**
- [electron/main.ts](file://electron/main.ts#L124-L334)
- [electron/preload.ts](file://electron/preload.ts#L1-L130)

## Performance Considerations
- Audio processing: Minimize latency by avoiding unnecessary stream cloning and by using analyzers only when capturing is active.
- AI streaming: Consume response chunks incrementally to provide immediate feedback and reduce perceived wait time.
- OCR: Limit worker initialization frequency and terminate workers when idle to conserve memory.
- Session persistence: Use periodic auto-save intervals to balance responsiveness and disk I/O.
- Window rendering: Disable GPU compositing and content protection only when necessary; ensure transparency does not degrade performance.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- API key not configured: Verify the API key status and re-enter a valid key. Ensure the language setting is supported.
- OCR processing failures: Confirm OCR worker initialization and check for unsupported image formats or insufficient contrast.
- Audio capture errors: Ensure permissions are granted for system audio and microphone; try disabling microphone capture if system audio fails.
- Session save conflicts: Check storage limits and evict older sessions if the maximum count is exceeded.
- Auto-update problems: Validate update configuration and network connectivity; enable logging for detailed diagnostics.

**Section sources**
- [electron/services/gemini-service.ts](file://electron/services/gemini-service.ts#L76-L100)
- [electron/services/ocr-service.ts](file://electron/services/ocr-service.ts#L7-L22)
- [electron/services/session-manager.ts](file://electron/services/session-manager.ts#L162-L172)
- [electron/main.ts](file://electron/main.ts#L324-L326)

## Conclusion
Interview Copilot delivers a comprehensive, stealth interview practice solution by combining real-time audio capture, AI-powered assistance, OCR-driven explanations, and robust session management. Its dual-process architecture ensures a secure, responsive, and extensible foundation suitable for continuous enhancement and deployment across platforms.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### System Requirements and Supported Platforms
- Minimum Node.js version: 18.0.0
- Supported platforms: Windows (portable), macOS (future), Linux (AppImage, deb)
- Packaging: Electron Builder with ASAR and platform-specific targets

**Section sources**
- [package.json](file://package.json#L66-L68)
- [electron-builder.yml](file://electron-builder.yml#L37-L93)

### Licensing
- Licensed under MIT License. See [LICENSE.md](file://LICENSE.md#L1-L22) for details.

**Section sources**
- [LICENSE.md](file://LICENSE.md#L1-L22)