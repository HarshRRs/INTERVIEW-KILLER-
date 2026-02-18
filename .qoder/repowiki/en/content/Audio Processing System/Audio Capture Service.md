# Audio Capture Service

<cite>
**Referenced Files in This Document**
- [AudioCaptureService.ts](file://src/services/AudioCaptureService.ts)
- [useAudioCapture.ts](file://src/hooks/useAudioCapture.ts)
- [audio.d.ts](file://src/types/audio.d.ts)
- [audio-sources.ts](file://electron/audio-sources.ts)
- [audio-sources.js](file://dist-electron/audio-sources.js)
- [preload.ts](file://electron/preload.ts)
- [main.js](file://dist-electron/main.js)
- [AudioControls.tsx](file://src/components/AudioControls.tsx)
- [AudioVisualizer.tsx](file://src/components/AudioVisualizer.tsx)
- [App.tsx](file://src/App.tsx)
- [audio.css](file://src/styles/audio.css)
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
This document provides comprehensive documentation for the AudioCaptureService implementation, a dual-source audio capture system that supports both system audio and microphone input. It explains the Web Audio API integration, including AudioContext creation, analyser nodes, and media stream processing. The document covers the capture pipeline from device enumeration through stream management to audio graph construction, details the singleton pattern implementation and state management, and outlines configuration options and error handling strategies. Practical examples demonstrate starting and stopping captures, handling device changes, and managing audio graph cleanup, along with performance considerations for real-time audio processing.

## Project Structure
The audio capture functionality spans frontend React components, a service layer, and Electron backend integration:
- Frontend service and hooks: AudioCaptureService manages capture state and Web Audio API nodes.
- UI components: AudioControls provides device selection and capture controls; AudioVisualizer renders waveform visualization.
- Electron integration: Preload exposes getAudioSources via contextBridge; main registers IPC handlers; audio-sources enumerates desktopCapturer sources.

```mermaid
graph TB
subgraph "Frontend"
AC["AudioControls.tsx"]
AV["AudioVisualizer.tsx"]
UAC["useAudioCapture.ts"]
ACS["AudioCaptureService.ts"]
end
subgraph "Electron Backend"
PRE["preload.ts"]
MAIN["main.js"]
AS_TS["audio-sources.ts"]
AS_JS["audio-sources.js"]
end
AC --> UAC
UAC --> ACS
AC --> PRE
PRE --> MAIN
MAIN --> AS_TS
AS_TS --> AS_JS
ACS --> AV
```

**Diagram sources**
- [AudioControls.tsx](file://src/components/AudioControls.tsx#L1-L114)
- [AudioVisualizer.tsx](file://src/components/AudioVisualizer.tsx#L1-L94)
- [useAudioCapture.ts](file://src/hooks/useAudioCapture.ts#L1-L54)
- [AudioCaptureService.ts](file://src/services/AudioCaptureService.ts#L1-L201)
- [preload.ts](file://electron/preload.ts#L1-L40)
- [main.js](file://dist-electron/main.js#L114-L117)
- [audio-sources.ts](file://electron/audio-sources.ts#L1-L27)
- [audio-sources.js](file://dist-electron/audio-sources.js#L1-L23)

**Section sources**
- [AudioControls.tsx](file://src/components/AudioControls.tsx#L1-L114)
- [AudioVisualizer.tsx](file://src/components/AudioVisualizer.tsx#L1-L94)
- [useAudioCapture.ts](file://src/hooks/useAudioCapture.ts#L1-L54)
- [AudioCaptureService.ts](file://src/services/AudioCaptureService.ts#L1-L201)
- [preload.ts](file://electron/preload.ts#L1-L40)
- [main.js](file://dist-electron/main.js#L114-L117)
- [audio-sources.ts](file://electron/audio-sources.ts#L1-L27)
- [audio-sources.js](file://dist-electron/audio-sources.js#L1-L23)

## Core Components
- AudioCaptureService: Implements the singleton pattern to manage dual-source audio capture, Web Audio API graph construction, and state transitions. It emits events to notify listeners of capture lifecycle changes.
- useAudioCapture hook: Provides React integration for starting/stopping captures, listening to service events, and exposing analyser nodes and combined streams.
- AudioControls: UI component for selecting audio sources and toggling microphone inclusion; integrates with Electron IPC to enumerate sources.
- AudioVisualizer: Canvas-based waveform visualization using analyser nodes from the service.
- Electron audio-sources: Enumerates desktopCapturer sources for system audio capture.

Key responsibilities:
- Device enumeration and selection
- Media stream acquisition for system audio and microphone
- Web Audio API graph construction with analyser nodes
- Event-driven state management and cleanup
- Error propagation and recovery strategies

**Section sources**
- [AudioCaptureService.ts](file://src/services/AudioCaptureService.ts#L13-L196)
- [useAudioCapture.ts](file://src/hooks/useAudioCapture.ts#L4-L53)
- [AudioControls.tsx](file://src/components/AudioControls.tsx#L11-L42)
- [AudioVisualizer.tsx](file://src/components/AudioVisualizer.tsx#L8-L74)
- [audio-sources.ts](file://electron/audio-sources.ts#L9-L26)

## Architecture Overview
The system follows a layered architecture:
- Presentation Layer: React components (AudioControls, AudioVisualizer) render UI and orchestrate capture actions.
- Service Layer: AudioCaptureService encapsulates capture logic, Web Audio API graph construction, and event emission.
- Integration Layer: Electron preload exposes getAudioSources via contextBridge; main registers IPC handler to call audio-sources implementation.

```mermaid
sequenceDiagram
participant UI as "AudioControls.tsx"
participant Hook as "useAudioCapture.ts"
participant Service as "AudioCaptureService.ts"
participant WebAPI as "Web Audio API"
participant Electron as "Electron IPC"
UI->>Hook : "onStartCapture(sourceId, includeMic)"
Hook->>Service : "startCapture(sourceId, includeMic)"
Service->>Electron : "enumerate sources (via preload)"
Electron-->>Service : "AudioSourceMetadata[]"
Service->>Service : "startSystemAudioCapture(sourceId)"
Service->>Service : "startMicrophoneCapture() (optional)"
Service->>WebAPI : "create AudioContext"
WebAPI-->>Service : "AudioContext"
Service->>WebAPI : "create analyser nodes"
WebAPI-->>Service : "AnalyserNode(s)"
Service->>Service : "createAudioGraph()"
Service-->>Hook : "emit 'capture-started'"
Hook-->>UI : "isCapturing=true, analyserNode set"
```

**Diagram sources**
- [AudioControls.tsx](file://src/components/AudioControls.tsx#L36-L42)
- [useAudioCapture.ts](file://src/hooks/useAudioCapture.ts#L31-L39)
- [AudioCaptureService.ts](file://src/services/AudioCaptureService.ts#L38-L154)
- [preload.ts](file://electron/preload.ts#L31-L32)
- [main.js](file://dist-electron/main.js#L114-L117)

## Detailed Component Analysis

### AudioCaptureService
Implements a singleton that manages dual-source audio capture:
- State management: Tracks capture status, AudioContext, system and microphone streams, analyser nodes, and combined stream.
- Event system: Emits events for capture lifecycle changes and errors.
- Dual-source capture:
  - System audio: Uses getUserMedia with Electron-specific constraints to capture desktop audio/video; strips video tracks and stores audio-only stream.
  - Microphone: Uses getUserMedia with echo cancellation, noise suppression, and auto gain control.
- Web Audio API graph:
  - Creates AudioContext and MediaStreamDestination.
  - Builds separate processing branches for system and microphone streams with Gain and Analyser nodes.
  - Merges outputs into a combined stream.
- Lifecycle:
  - startCapture orchestrates system and optional microphone capture, then constructs the audio graph.
  - stopCapture stops all tracks, closes the AudioContext, resets state, and emits capture-stopped.

```mermaid
classDiagram
class AudioCaptureService {
-state : AudioCaptureState
-listeners : AudioCaptureCallback[]
+addListener(callback) void
+removeListener(callback) void
+startSystemAudioCapture(sourceId) Promise~void~
+startMicrophoneCapture() Promise~void~
+createAudioGraph() void
+startCapture(sourceId, includeMic) Promise~void~
+stopCapture() void
+getAnalyserNode() AnalyserNode?
+getMicAnalyserNode() AnalyserNode?
+getCombinedStream() MediaStream?
+isCapturing() boolean
}
class AudioCaptureState {
+isCapturing : boolean
+audioContext : AudioContext?
+systemStream : MediaStream?
+micStream : MediaStream?
+systemAnalyser : AnalyserNode?
+micAnalyser : AnalyserNode?
+combinedStream : MediaStream?
}
AudioCaptureService --> AudioCaptureState : "manages"
```

**Diagram sources**
- [AudioCaptureService.ts](file://src/services/AudioCaptureService.ts#L3-L22)
- [AudioCaptureService.ts](file://src/services/AudioCaptureService.ts#L13-L196)

**Section sources**
- [AudioCaptureService.ts](file://src/services/AudioCaptureService.ts#L13-L196)

### useAudioCapture Hook
Provides React integration:
- Subscribes to AudioCaptureService events to update local state (isCapturing, analyserNode, error).
- Exposes startCapture and stopCapture functions that delegate to the service.
- Returns combined stream accessor for downstream consumers.

```mermaid
sequenceDiagram
participant Comp as "Component"
participant Hook as "useAudioCapture.ts"
participant Service as "AudioCaptureService.ts"
Comp->>Hook : "useEffect subscribe"
Hook->>Service : "addListener(handleEvent)"
Comp->>Hook : "startCapture(sourceId, includeMic)"
Hook->>Service : "startCapture(...)"
Service-->>Hook : "emit 'capture-started'"
Hook->>Comp : "set isCapturing=true, analyserNode"
Comp->>Hook : "stopCapture()"
Hook->>Service : "stopCapture()"
Service-->>Hook : "emit 'capture-stopped'"
Hook->>Comp : "set isCapturing=false, analyserNode=null"
```

**Diagram sources**
- [useAudioCapture.ts](file://src/hooks/useAudioCapture.ts#L9-L29)
- [useAudioCapture.ts](file://src/hooks/useAudioCapture.ts#L31-L43)
- [AudioCaptureService.ts](file://src/services/AudioCaptureService.ts#L134-L178)

**Section sources**
- [useAudioCapture.ts](file://src/hooks/useAudioCapture.ts#L4-L53)

### AudioControls Component
Handles device selection and capture initiation:
- Loads audio sources via Electron IPC (preload exposes getAudioSources).
- Allows toggling microphone inclusion.
- Enables/disables controls based on capture state and loading status.

```mermaid
sequenceDiagram
participant UI as "AudioControls.tsx"
participant Preload as "preload.ts"
participant Main as "main.js"
participant Src as "audio-sources.ts"
UI->>Preload : "window.electronAPI.getAudioSources()"
Preload->>Main : "ipcRenderer.invoke('audio : get-sources')"
Main->>Src : "getAudioSources()"
Src-->>Main : "AudioSourceMetadata[]"
Main-->>Preload : "AudioSourceMetadata[]"
Preload-->>UI : "AudioSourceMetadata[]"
UI->>UI : "setSources([...])"
```

**Diagram sources**
- [AudioControls.tsx](file://src/components/AudioControls.tsx#L21-L34)
- [preload.ts](file://electron/preload.ts#L31-L32)
- [main.js](file://dist-electron/main.js#L114-L117)
- [audio-sources.ts](file://electron/audio-sources.ts#L9-L26)

**Section sources**
- [AudioControls.tsx](file://src/components/AudioControls.tsx#L11-L42)
- [audio-sources.ts](file://electron/audio-sources.ts#L9-L26)

### AudioVisualizer Component
Real-time waveform visualization:
- Uses analyserNode.frequencyBinCount and getByteTimeDomainData to render a live waveform on a canvas.
- Clears canvas when inactive and cancels animation frames on unmount.

```mermaid
flowchart TD
Start(["Component Mount"]) --> CheckAnalyser["Check analyserNode and isActive"]
CheckAnalyser --> |Invalid| ClearCanvas["Clear canvas and return"]
CheckAnalyser --> |Valid| InitVars["Init buffer and canvas context"]
InitVars --> Loop["requestAnimationFrame loop"]
Loop --> GetData["getByteTimeDomainData()"]
GetData --> Draw["Draw waveform with trail effect"]
Draw --> NextFrame["requestAnimationFrame(loop)"]
NextFrame --> Loop
```

**Diagram sources**
- [AudioVisualizer.tsx](file://src/components/AudioVisualizer.tsx#L12-L74)

**Section sources**
- [AudioVisualizer.tsx](file://src/components/AudioVisualizer.tsx#L8-L74)

### Electron Integration
- Preload bridge exposes getAudioSources via contextBridge to the renderer.
- Main registers IPC handler for 'audio:get-sources' and delegates to audio-sources implementation.
- audio-sources enumerates desktopCapturer sources with window/screen types and thumbnails.

```mermaid
sequenceDiagram
participant Renderer as "Renderer (preload.ts)"
participant MainProc as "Main Process (main.js)"
participant Impl as "audio-sources.ts"
Renderer->>MainProc : "ipcRenderer.invoke('audio : get-sources')"
MainProc->>Impl : "getAudioSources()"
Impl-->>MainProc : "Promise<AudioSourceMetadata[]>"
MainProc-->>Renderer : "Promise<AudioSourceMetadata[]>"
```

**Diagram sources**
- [preload.ts](file://electron/preload.ts#L31-L32)
- [main.js](file://dist-electron/main.js#L114-L117)
- [audio-sources.ts](file://electron/audio-sources.ts#L9-L26)

**Section sources**
- [preload.ts](file://electron/preload.ts#L31-L32)
- [main.js](file://dist-electron/main.js#L114-L117)
- [audio-sources.ts](file://electron/audio-sources.ts#L9-L26)

## Dependency Analysis
- AudioCaptureService depends on:
  - Web Audio API for AudioContext, analyser nodes, and media stream processing.
  - MediaDevices API for acquiring system and microphone streams.
  - Event listeners for lifecycle notifications.
- useAudioCapture depends on AudioCaptureService for capture operations and state updates.
- AudioControls depends on Electron preload for device enumeration.
- Electron preload depends on main process IPC handlers and audio-sources implementation.

```mermaid
graph LR
AC["AudioControls.tsx"] --> PRE["preload.ts"]
PRE --> MAIN["main.js"]
MAIN --> AS_TS["audio-sources.ts"]
AC --> UAC["useAudioCapture.ts"]
UAC --> ACS["AudioCaptureService.ts"]
ACS --> WEB["Web Audio API"]
ACS --> MEDIA["MediaDevices API"]
AV["AudioVisualizer.tsx"] --> ACS
```

**Diagram sources**
- [AudioControls.tsx](file://src/components/AudioControls.tsx#L24)
- [preload.ts](file://electron/preload.ts#L31-L32)
- [main.js](file://dist-electron/main.js#L114-L117)
- [audio-sources.ts](file://electron/audio-sources.ts#L9-L26)
- [useAudioCapture.ts](file://src/hooks/useAudioCapture.ts#L2)
- [AudioCaptureService.ts](file://src/services/AudioCaptureService.ts#L96-L129)
- [AudioVisualizer.tsx](file://src/components/AudioVisualizer.tsx#L4)

**Section sources**
- [AudioControls.tsx](file://src/components/AudioControls.tsx#L21-L34)
- [useAudioCapture.ts](file://src/hooks/useAudioCapture.ts#L2)
- [AudioCaptureService.ts](file://src/services/AudioCaptureService.ts#L96-L129)
- [AudioVisualizer.tsx](file://src/components/AudioVisualizer.tsx#L4)

## Performance Considerations
- Real-time processing:
  - AnalyserNode fftSize is set to balance frequency resolution and CPU usage; adjust based on performance requirements.
  - requestAnimationFrame loop in AudioVisualizer should be canceled on unmount to prevent wasted cycles.
- Memory management:
  - stopCapture stops all MediaStream tracks and closes the AudioContext to release resources.
  - Combined stream is created via MediaStreamDestination; ensure references are cleared when stopping capture.
- Device enumeration:
  - getAudioSources uses desktopCapturer with thumbnail generation; consider caching results to reduce repeated enumeration overhead.
- UI responsiveness:
  - Keep event handlers lightweight; heavy computations should be offloaded or throttled.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and strategies:
- Device permissions:
  - System audio requires proper Electron configuration and user consent; ensure desktopCapturer is accessible.
  - Microphone capture may fail due to permissions or device unavailability; the service emits 'error' events.
- Stream availability:
  - If no audio sources are found, the UI disables the capture button and displays an error message.
  - stopCapture ensures all tracks are stopped and the AudioContext is closed to recover from partial failures.
- Audio context failures:
  - The service throws when attempting to create the graph without any streams; ensure startSystemAudioCapture succeeds before calling createAudioGraph.
- Error propagation:
  - useAudioCapture surfaces errors to the UI; display user-friendly messages and allow retry attempts.

**Section sources**
- [AudioCaptureService.ts](file://src/services/AudioCaptureService.ts#L65-L69)
- [AudioCaptureService.ts](file://src/services/AudioCaptureService.ts#L84-L88)
- [AudioCaptureService.ts](file://src/services/AudioCaptureService.ts#L92-L94)
- [AudioControls.tsx](file://src/components/AudioControls.tsx#L104-L108)

## Conclusion
The AudioCaptureService provides a robust, event-driven solution for dual-source audio capture with Web Audio API integration. Its singleton pattern, comprehensive state management, and modular design enable seamless system audio and microphone capture, real-time visualization, and clean resource cleanup. The Electron integration ensures reliable device enumeration and cross-platform compatibility, while the React hooks and components deliver an intuitive user experience.