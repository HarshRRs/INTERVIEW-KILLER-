# Speech Recognition Service

<cite>
**Referenced Files in This Document**
- [SpeechRecognitionService.ts](file://src/services/SpeechRecognitionService.ts)
- [AudioCaptureService.ts](file://src/services/AudioCaptureService.ts)
- [useSpeechRecognition.ts](file://src/hooks/useSpeechRecognition.ts)
- [audio.d.ts](file://src/types/audio.d.ts)
- [main.ts](file://electron/main.ts)
- [preload.js](file://dist-electron/preload.js)
- [audio-sources.ts](file://electron/audio-sources.ts)
- [app-config.ts](file://electron/config/app-config.ts)
- [AudioControls.tsx](file://src/components/AudioControls.tsx)
- [TranscriptDisplay.tsx](file://src/components/TranscriptDisplay.tsx)
- [App.tsx](file://src/App.tsx)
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
This document provides comprehensive documentation for the SpeechRecognitionService responsible for real-time speech-to-text conversion. It explains the integration with browser-based speech recognition APIs, interim results processing, confidence scoring, continuous listening modes, result aggregation, configuration parameters, event-driven architecture, and the relationship with the audio capture service. It also covers troubleshooting, cross-browser compatibility considerations, and fallback strategies.

## Project Structure
The speech recognition feature spans frontend React components and services, Electron main process IPC handlers, and type definitions. The key areas are:
- Frontend services and hooks for speech recognition and UI integration
- Electron main process for IPC communication and transcript buffering
- Preload bridge exposing safe APIs to the renderer
- Audio capture service for system and microphone audio streams
- UI components for controls and transcript display

```mermaid
graph TB
subgraph "Frontend"
UI["React Components<br/>AudioControls, TranscriptDisplay"]
Hook["useSpeechRecognition Hook"]
SRS["SpeechRecognitionService"]
ACS["AudioCaptureService"]
end
subgraph "Electron Main Process"
IPC["IPC Handlers<br/>registerIpcHandlers"]
Buffer["Transcript Buffer"]
end
subgraph "Browser Runtime"
API["Web Speech API<br/>webkitSpeechRecognition / SpeechRecognition"]
end
UI --> Hook
Hook --> SRS
Hook --> ACS
SRS --> API
SRS --> IPC
IPC --> Buffer
ACS --> UI
```

**Diagram sources**
- [SpeechRecognitionService.ts](file://src/services/SpeechRecognitionService.ts#L1-L175)
- [AudioCaptureService.ts](file://src/services/AudioCaptureService.ts#L1-L201)
- [useSpeechRecognition.ts](file://src/hooks/useSpeechRecognition.ts#L1-L78)
- [main.ts](file://electron/main.ts#L124-L334)
- [preload.js](file://dist-electron/preload.js#L1-L114)

**Section sources**
- [SpeechRecognitionService.ts](file://src/services/SpeechRecognitionService.ts#L1-L175)
- [AudioCaptureService.ts](file://src/services/AudioCaptureService.ts#L1-L201)
- [useSpeechRecognition.ts](file://src/hooks/useSpeechRecognition.ts#L1-L78)
- [main.ts](file://electron/main.ts#L124-L334)
- [preload.js](file://dist-electron/preload.js#L1-L114)

## Core Components
- SpeechRecognitionService: Implements browser-based speech recognition with continuous listening, interim results, and event emission. It buffers final results, detects questions, and forwards updates to the Electron main process via IPC.
- AudioCaptureService: Manages system audio and microphone capture, creates an audio processing graph, and exposes combined streams for downstream consumption.
- useSpeechRecognition hook: Bridges the service to React state, handling events for listening state, interim/final transcripts, questions, and errors.
- Electron main process: Registers IPC handlers for audio transcript updates, maintains a transcript buffer, and integrates with session management.
- Preload bridge: Exposes a safe electronAPI to the renderer, including sendTranscriptUpdate and buffer accessors.
- Types: Define Web Speech API interfaces, transcript entries, and Electron API surface.

**Section sources**
- [SpeechRecognitionService.ts](file://src/services/SpeechRecognitionService.ts#L1-L175)
- [AudioCaptureService.ts](file://src/services/AudioCaptureService.ts#L1-L201)
- [useSpeechRecognition.ts](file://src/hooks/useSpeechRecognition.ts#L1-L78)
- [audio.d.ts](file://src/types/audio.d.ts#L1-L70)
- [main.ts](file://electron/main.ts#L124-L334)
- [preload.js](file://dist-electron/preload.js#L1-L114)

## Architecture Overview
The system uses a hybrid architecture:
- Browser runtime handles speech recognition via the Web Speech API.
- Electron main process manages IPC, transcript buffering, and session persistence.
- Renderer communicates with main via a preloaded bridge for transcript updates and buffer queries.
- Audio capture feeds system and microphone streams into the speech recognition pipeline.

```mermaid
sequenceDiagram
participant UI as "UI Components"
participant Hook as "useSpeechRecognition"
participant SRS as "SpeechRecognitionService"
participant API as "Web Speech API"
participant Preload as "Preload Bridge"
participant Main as "Electron Main"
participant Buffer as "Transcript Buffer"
UI->>Hook : "Start listening"
Hook->>SRS : "startRecognition()"
SRS->>API : "new SpeechRecognition()<br/>continuous=true, interimResults=true, lang='en-US'"
API-->>SRS : "onresult(result)"
SRS->>SRS : "Process isFinal vs interim"
SRS->>Preload : "sendTranscriptUpdate(finalEntry)"
Preload->>Main : "ipcMain.on('audio : transcript-update')"
Main->>Buffer : "Push entry, trim buffer"
SRS-->>Hook : "emit('transcript'|'interim'|'question'|'error')"
Hook-->>UI : "Update state (transcript, interim, questions, error)"
```

**Diagram sources**
- [SpeechRecognitionService.ts](file://src/services/SpeechRecognitionService.ts#L42-L134)
- [useSpeechRecognition.ts](file://src/hooks/useSpeechRecognition.ts#L13-L51)
- [preload.js](file://dist-electron/preload.js#L29-L32)
- [main.ts](file://electron/main.ts#L155-L167)

## Detailed Component Analysis

### SpeechRecognitionService
Responsibilities:
- Initialize and configure the browser speech recognition engine.
- Manage continuous listening with interim results enabled.
- Parse recognition results, tag final results, detect questions, and maintain a bounded transcript buffer.
- Emit events for UI updates and forward final results to the Electron main process via IPC.
- Handle errors and auto-restart on recoverable conditions.

Key behaviors:
- Configuration: continuous, interimResults, language, maxAlternatives.
- Interim results: emitted as separate events for live feedback.
- Final results: buffered, tagged as questions, forwarded to main process, and emitted to listeners.
- Auto-restart: attempts to restart recognition on onend and on network/aborted errors.
- Buffer management: maintains a fixed-size buffer to prevent unbounded growth.

```mermaid
classDiagram
class SpeechRecognitionService {
-recognition : SpeechRecognition
-listeners : SpeechCallback[]
-transcriptBuffer : TranscriptEntry[]
-isListening : boolean
-maxBufferSize : number
+addListener(callback)
+removeListener(callback)
+startRecognition()
+stopRecognition()
+getTranscriptBuffer() TranscriptEntry[]
+getRecentQuestions(count) TranscriptEntry[]
+clearBuffer()
+getIsListening() boolean
-emit(event, data)
-detectQuestion(text) boolean
}
class TranscriptEntry {
+number timestamp
+string text
+boolean isFinal
+boolean isQuestion
+string speaker
}
SpeechRecognitionService --> TranscriptEntry : "buffers"
```

**Diagram sources**
- [SpeechRecognitionService.ts](file://src/services/SpeechRecognitionService.ts#L5-L175)
- [audio.d.ts](file://src/types/audio.d.ts#L55-L61)

**Section sources**
- [SpeechRecognitionService.ts](file://src/services/SpeechRecognitionService.ts#L1-L175)
- [audio.d.ts](file://src/types/audio.d.ts#L55-L61)

### AudioCaptureService
Responsibilities:
- Capture system audio and/or microphone audio using MediaDevices.
- Build an audio processing graph with analyzers and a destination for combined streams.
- Expose combined stream and analyzers for visualization and downstream use.
- Manage lifecycle: start, stop, and cleanup.

Integration with speech recognition:
- Provides combined stream that can be routed to speech recognition (e.g., via mediaRecorder or analyzer nodes).
- UI component allows selecting audio sources and toggling microphone inclusion.

```mermaid
flowchart TD
Start(["Start Capture"]) --> Sys["Start System Audio Capture"]
Sys --> MicOpt{"Include Microphone?"}
MicOpt --> |Yes| Mic["Start Microphone Capture"]
MicOpt --> |No| Graph["Create Audio Graph"]
Mic --> Graph
Sys --> Graph
Graph --> Combined["Expose Combined Stream"]
Combined --> Stop["Stop Capture"]
Stop --> Cleanup["Close AudioContext & Stop Tracks"]
```

**Diagram sources**
- [AudioCaptureService.ts](file://src/services/AudioCaptureService.ts#L134-L154)
- [AudioControls.tsx](file://src/components/AudioControls.tsx#L21-L42)

**Section sources**
- [AudioCaptureService.ts](file://src/services/AudioCaptureService.ts#L1-L201)
- [AudioControls.tsx](file://src/components/AudioControls.tsx#L1-L114)

### useSpeechRecognition Hook
Responsibilities:
- Subscribe to SpeechRecognitionService events.
- Maintain React state for listening status, transcript, interim transcript, recent questions, and error.
- Provide actions to start/stop listening and clear transcript buffer.

Event handling:
- listening-started/stopped: update listening state and clear interim transcript.
- transcript: append final text, update buffer, clear interim.
- interim: update interim transcript for live feedback.
- question: refresh recent questions.
- error: propagate error to UI.
- buffer-cleared: reset UI state.

**Section sources**
- [useSpeechRecognition.ts](file://src/hooks/useSpeechRecognition.ts#L1-L78)

### Electron Main Process and IPC
Responsibilities:
- Register IPC handlers for audio transcript updates, buffer queries, and clearing.
- Maintain a transcript buffer with a fixed size limit.
- Integrate with session management to persist transcript entries.

IPC surface:
- audio:transcript-update: receives final transcript entries from renderer.
- audio:get-transcript-buffer: returns current buffer.
- audio:clear-transcript: clears buffer.

**Section sources**
- [main.ts](file://electron/main.ts#L124-L334)
- [app-config.ts](file://electron/config/app-config.ts#L37-L41)

### Preload Bridge
Responsibilities:
- Expose a safe electronAPI to the renderer.
- Provide sendTranscriptUpdate to forward final results to main.
- Provide getters for transcript buffer and clear operations.

**Section sources**
- [preload.js](file://dist-electron/preload.js#L1-L114)

### Types and Interfaces
- SpeechRecognitionEvent and related interfaces define the Web Speech API contract.
- TranscriptEntry captures final results with metadata.
- ElectronAPI defines the exposed renderer-side API surface.

**Section sources**
- [audio.d.ts](file://src/types/audio.d.ts#L1-L70)

## Dependency Analysis
The service depends on:
- Browser Web Speech API for recognition.
- Electron IPC for cross-process communication.
- React hooks for UI integration.
- AudioCaptureService for audio input streams.

```mermaid
graph LR
SRS["SpeechRecognitionService"] --> API["Web Speech API"]
SRS --> Preload["Preload Bridge"]
Preload --> Main["Electron Main"]
Main --> Buffer["Transcript Buffer"]
Hook["useSpeechRecognition"] --> SRS
UI["UI Components"] --> Hook
ACS["AudioCaptureService"] --> UI
SRS -.-> ACS
```

**Diagram sources**
- [SpeechRecognitionService.ts](file://src/services/SpeechRecognitionService.ts#L42-L134)
- [useSpeechRecognition.ts](file://src/hooks/useSpeechRecognition.ts#L1-L78)
- [AudioCaptureService.ts](file://src/services/AudioCaptureService.ts#L1-L201)
- [preload.js](file://dist-electron/preload.js#L29-L32)
- [main.ts](file://electron/main.ts#L155-L167)

**Section sources**
- [SpeechRecognitionService.ts](file://src/services/SpeechRecognitionService.ts#L1-L175)
- [useSpeechRecognition.ts](file://src/hooks/useSpeechRecognition.ts#L1-L78)
- [AudioCaptureService.ts](file://src/services/AudioCaptureService.ts#L1-L201)
- [preload.js](file://dist-electron/preload.js#L1-L114)
- [main.ts](file://electron/main.ts#L124-L334)

## Performance Considerations
- Buffer sizing: The service maintains a bounded transcript buffer to prevent memory growth. The Electron main process also enforces a buffer size limit.
- Auto-restart: On network or aborted errors, the service attempts to restart recognition automatically to minimize downtime.
- Continuous listening: Enabling continuous and interim results ensures low-latency feedback but increases CPU usage; consider disabling interim results if performance is constrained.
- Language selection: Using a narrow language setting reduces ambiguity and improves accuracy.
- Microphone quality: Echo cancellation, noise suppression, and auto gain control improve recognition quality when capturing microphone input.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- Recognition not supported: The service checks for browser support and emits an error event if unavailable. Ensure the environment supports the Web Speech API.
- Network or aborted errors: The service auto-restarts on recoverable errors. Monitor the error event and consider manual restart if persistent.
- No audio input: Verify audio capture is active and combined stream is available. Check permissions and device availability.
- Accuracy problems:
  - Adjust language settings to match the spoken language.
  - Reduce ambient noise and enable noise suppression.
  - Ensure microphone is positioned close to the speaker.
- Cross-browser compatibility:
  - The service uses both vendor-prefixed and standard SpeechRecognition constructors. If neither is available, initialization fails.
  - Consider adding a fallback to a cloud-based STT service or a local WASM-based recognizer for unsupported environments.
- Performance optimization:
  - Disable interim results if latency is critical.
  - Limit buffer size and trim older entries.
  - Use efficient UI rendering (memoization) for transcript display.

**Section sources**
- [SpeechRecognitionService.ts](file://src/services/SpeechRecognitionService.ts#L47-L50)
- [SpeechRecognitionService.ts](file://src/services/SpeechRecognitionService.ts#L93-L105)
- [AudioControls.tsx](file://src/components/AudioControls.tsx#L21-L42)

## Conclusion
The SpeechRecognitionService provides a robust, event-driven foundation for real-time speech-to-text conversion integrated with Electron’s IPC and React UI. It supports continuous listening, interim results, question detection, and seamless integration with audio capture. By leveraging the Electron main process for transcript buffering and session persistence, it offers a scalable architecture suitable for interactive applications.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### Configuration Parameters
- Language: Configured via the SpeechRecognitionService language property. The default is set to a US English locale.
- Interim results: Enabled to provide live feedback during speech recognition.
- Continuous listening: Enabled to maintain ongoing recognition without manual restarts.
- Max alternatives: Set to a single alternative for deterministic results.
- Buffer size: Both service and main process enforce a fixed-size buffer to manage memory usage.

**Section sources**
- [SpeechRecognitionService.ts](file://src/services/SpeechRecognitionService.ts#L52-L56)
- [app-config.ts](file://electron/config/app-config.ts#L37-L41)

### Event-Driven Architecture
Events emitted by the service:
- listening-started: Indicates the service has started listening.
- listening-stopped: Indicates the service has stopped listening.
- transcript: Emitted for each final transcript entry.
- interim: Emitted for each interim result.
- question: Emitted when a final transcript is detected as a question.
- error: Emitted on recognition errors.
- buffer-cleared: Emitted when the transcript buffer is cleared.

UI integration:
- The useSpeechRecognition hook subscribes to these events and updates React state accordingly.
- TranscriptDisplay renders final and interim results, with automatic scrolling and question highlighting.

**Section sources**
- [SpeechRecognitionService.ts](file://src/services/SpeechRecognitionService.ts#L20-L22)
- [useSpeechRecognition.ts](file://src/hooks/useSpeechRecognition.ts#L13-L51)
- [TranscriptDisplay.tsx](file://src/components/TranscriptDisplay.tsx#L11-L81)

### Relationship with Audio Capture Service
- AudioCaptureService provides combined audio streams (system audio and optional microphone).
- These streams can be routed to speech recognition (e.g., via mediaRecorder or analyzer nodes).
- The UI component allows users to select audio sources and toggle microphone inclusion.

**Section sources**
- [AudioCaptureService.ts](file://src/services/AudioCaptureService.ts#L134-L154)
- [AudioControls.tsx](file://src/components/AudioControls.tsx#L11-L42)

### Cross-Browser Compatibility and Fallback Strategies
- Vendor prefix support: The service checks for both prefixed and standard SpeechRecognition constructors.
- Fallback strategies:
  - Cloud-based STT services (e.g., Google Cloud Speech-to-Text, Azure Speech Services).
  - Local WASM-based engines (e.g., Mozilla DeepSpeech).
  - MediaRecorder-based streaming to external services.
- UI considerations: Provide clear error messaging and alternative input methods when speech recognition is unavailable.

**Section sources**
- [SpeechRecognitionService.ts](file://src/services/SpeechRecognitionService.ts#L45-L50)

### Example Scenarios
- Handling partial results: Listen for interim events and update the UI in real-time.
- Handling final transcripts: Append final results to the transcript, update the buffer, and detect questions.
- Error conditions: Log errors, attempt auto-restart, and notify the user.

**Section sources**
- [useSpeechRecognition.ts](file://src/hooks/useSpeechRecognition.ts#L24-L40)
- [SpeechRecognitionService.ts](file://src/services/SpeechRecognitionService.ts#L87-L90)
- [SpeechRecognitionService.ts](file://src/services/SpeechRecognitionService.ts#L93-L105)