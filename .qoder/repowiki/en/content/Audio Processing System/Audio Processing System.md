# Audio Processing System

<cite>
**Referenced Files in This Document**
- [AudioCaptureService.ts](file://src/services/AudioCaptureService.ts)
- [SpeechRecognitionService.ts](file://src/services/SpeechRecognitionService.ts)
- [useAudioCapture.ts](file://src/hooks/useAudioCapture.ts)
- [useSpeechRecognition.ts](file://src/hooks/useSpeechRecognition.ts)
- [AudioControls.tsx](file://src/components/AudioControls.tsx)
- [AudioVisualizer.tsx](file://src/components/AudioVisualizer.tsx)
- [App.tsx](file://src/App.tsx)
- [audio.d.ts](file://src/types/audio.d.ts)
- [audio-sources.ts](file://electron/audio-sources.ts)
- [preload.ts](file://electron/preload.ts)
- [main.ts](file://electron/main.ts)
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
10. [Appendices](#appendices)

## Introduction
This document explains the audio processing system that captures system audio and microphone input, processes it through the Web Audio API, and feeds speech recognition results into the application. It covers the AudioCaptureService and SpeechRecognitionService implementations, real-time visualization, user controls, configuration options, performance considerations, and troubleshooting guidance.

## Project Structure
The audio pipeline spans React components and hooks, service classes, Electron preload and main processes, and shared TypeScript types. The frontend orchestrates capture and recognition, while Electron handles device enumeration and IPC communication.

```mermaid
graph TB
subgraph "Frontend"
UI_App["App.tsx"]
UI_AudioControls["AudioControls.tsx"]
UI_AudioVisualizer["AudioVisualizer.tsx"]
Hook_useAudio["useAudioCapture.ts"]
Hook_useSpeech["useSpeechRecognition.ts"]
Svc_Audio["AudioCaptureService.ts"]
Svc_Speech["SpeechRecognitionService.ts"]
Types["audio.d.ts"]
end
subgraph "Electron"
Preload["preload.ts"]
Main["main.ts"]
SrcEnum["audio-sources.ts"]
end
UI_App --> Hook_useAudio
UI_App --> Hook_useSpeech
UI_AudioControls --> Preload
Preload --> SrcEnum
Hook_useAudio --> Svc_Audio
Hook_useSpeech --> Svc_Speech
Svc_Audio --> Types
Svc_Speech --> Types
Svc_Speech --> Preload
Preload --> Main
Main --> SrcEnum
```

**Diagram sources**
- [App.tsx](file://src/App.tsx#L142-L159)
- [AudioControls.tsx](file://src/components/AudioControls.tsx#L21-L42)
- [AudioVisualizer.tsx](file://src/components/AudioVisualizer.tsx#L8-L74)
- [useAudioCapture.ts](file://src/hooks/useAudioCapture.ts#L31-L43)
- [useSpeechRecognition.ts](file://src/hooks/useSpeechRecognition.ts#L53-L64)
- [AudioCaptureService.ts](file://src/services/AudioCaptureService.ts#L13-L22)
- [SpeechRecognitionService.ts](file://src/services/SpeechRecognitionService.ts#L5-L11)
- [audio.d.ts](file://src/types/audio.d.ts#L48-L61)
- [preload.ts](file://electron/preload.ts#L32-L41)
- [main.ts](file://electron/main.ts#L150-L175)
- [audio-sources.ts](file://electron/audio-sources.ts#L9-L26)

**Section sources**
- [App.tsx](file://src/App.tsx#L14-L33)
- [AudioControls.tsx](file://src/components/AudioControls.tsx#L11-L42)
- [AudioVisualizer.tsx](file://src/components/AudioVisualizer.tsx#L8-L74)
- [useAudioCapture.ts](file://src/hooks/useAudioCapture.ts#L4-L29)
- [useSpeechRecognition.ts](file://src/hooks/useSpeechRecognition.ts#L5-L51)
- [AudioCaptureService.ts](file://src/services/AudioCaptureService.ts#L13-L22)
- [SpeechRecognitionService.ts](file://src/services/SpeechRecognitionService.ts#L5-L11)
- [audio.d.ts](file://src/types/audio.d.ts#L48-L61)
- [preload.ts](file://electron/preload.ts#L32-L41)
- [main.ts](file://electron/main.ts#L150-L175)
- [audio-sources.ts](file://electron/audio-sources.ts#L9-L26)

## Core Components
- AudioCaptureService: Manages system audio and microphone capture, builds a Web Audio graph, and exposes analyzers and combined stream.
- SpeechRecognitionService: Wraps browser Speech Recognition API with continuous and interim results, emits events, and maintains a transcript buffer.
- useAudioCapture/useSpeechRecognition: React hooks that subscribe to service events and expose state to UI.
- AudioControls: Device enumeration UI and capture control surface.
- AudioVisualizer: Canvas-based real-time waveform visualization using analyser data.
- Electron integration: Preload exposes audio source enumeration and transcript updates; main process buffers transcripts and integrates with session management.

**Section sources**
- [AudioCaptureService.ts](file://src/services/AudioCaptureService.ts#L13-L196)
- [SpeechRecognitionService.ts](file://src/services/SpeechRecognitionService.ts#L5-L170)
- [useAudioCapture.ts](file://src/hooks/useAudioCapture.ts#L4-L53)
- [useSpeechRecognition.ts](file://src/hooks/useSpeechRecognition.ts#L5-L77)
- [AudioControls.tsx](file://src/components/AudioControls.tsx#L11-L110)
- [AudioVisualizer.tsx](file://src/components/AudioVisualizer.tsx#L8-L90)
- [preload.ts](file://electron/preload.ts#L32-L41)
- [main.ts](file://electron/main.ts#L150-L175)

## Architecture Overview
The system follows a layered pattern:
- UI layer: App orchestrates capture and recognition lifecycle, passes events to child components.
- Services layer: AudioCaptureService and SpeechRecognitionService encapsulate capture and recognition logic.
- Electron bridge: Preload exposes IPC methods; main process handles device enumeration and transcript buffering.
- Visualization: AudioVisualizer renders live waveform from analyser nodes.

```mermaid
sequenceDiagram
participant UI as "UI Layer<br/>App.tsx"
participant AC as "AudioCaptureService.ts"
participant SR as "SpeechRecognitionService.ts"
participant PC as "Preload API<br/>preload.ts"
participant EM as "Electron Main<br/>main.ts"
UI->>AC : startCapture(sourceId, includeMic)
AC->>AC : startSystemAudioCapture(sourceId)
AC->>AC : startMicrophoneCapture() (optional)
AC->>AC : createAudioGraph()
AC-->>UI : emit "capture-started"
UI->>SR : startRecognition()
SR->>SR : configure continuous+interim
SR-->>UI : emit "listening-started"
SR-->>PC : sendTranscriptUpdate(entry)
PC->>EM : ipc send "audio : transcript-update"
EM->>EM : append to transcriptBuffer
EM-->>PC : ack
UI->>AC : stopCapture()
AC->>AC : stop all tracks, close AudioContext
AC-->>UI : emit "capture-stopped"
UI->>SR : stopRecognition()
SR->>SR : stop()
SR-->>UI : emit "listening-stopped"
```

**Diagram sources**
- [App.tsx](file://src/App.tsx#L142-L159)
- [AudioCaptureService.ts](file://src/services/AudioCaptureService.ts#L134-L154)
- [SpeechRecognitionService.ts](file://src/services/SpeechRecognitionService.ts#L42-L134)
- [preload.ts](file://electron/preload.ts#L33-L41)
- [main.ts](file://electron/main.ts#L155-L167)

## Detailed Component Analysis

### AudioCaptureService
Implements device capture and Web Audio graph construction:
- Device enumeration and capture:
  - System audio capture uses desktop media constraints with Electron-specific fields and strips video tracks to retain audio.
  - Microphone capture enables echo cancellation, noise suppression, and AGC.
- Audio graph:
  - Creates an AudioContext and MediaStreamDestination.
  - Adds analyzers for system and microphone streams (if present).
  - Produces a combined stream for downstream consumption.
- Lifecycle:
  - Emits events for capture start/stop and errors.
  - Provides analyser accessors and combined stream retrieval.

```mermaid
classDiagram
class AudioCaptureService {
-state : AudioCaptureState
-listeners : AudioCaptureCallback[]
+addListener(cb)
+removeListener(cb)
+startSystemAudioCapture(sourceId)
+startMicrophoneCapture()
+createAudioGraph()
+startCapture(sourceId, includeMic)
+stopCapture()
+getAnalyserNode()
+getMicAnalyserNode()
+getCombinedStream()
+isCapturing()
}
class AudioCaptureState {
+boolean isCapturing
+AudioContext audioContext
+MediaStream systemStream
+MediaStream micStream
+AnalyserNode systemAnalyser
+AnalyserNode micAnalyser
+MediaStream combinedStream
}
AudioCaptureService --> AudioCaptureState : "manages"
```

**Diagram sources**
- [AudioCaptureService.ts](file://src/services/AudioCaptureService.ts#L3-L22)
- [AudioCaptureService.ts](file://src/services/AudioCaptureService.ts#L13-L196)

**Section sources**
- [AudioCaptureService.ts](file://src/services/AudioCaptureService.ts#L38-L89)
- [AudioCaptureService.ts](file://src/services/AudioCaptureService.ts#L91-L132)
- [AudioCaptureService.ts](file://src/services/AudioCaptureService.ts#L156-L196)

### SpeechRecognitionService
Wraps the browser Speech Recognition API:
- Configuration:
  - Continuous and interim results enabled.
  - Language set to en-US; single alternative.
- Buffering and events:
  - Maintains a bounded transcript buffer.
  - Emits final transcripts, interim results, speech start/end, and question detection.
- Resilience:
  - Auto-restarts on network or aborted errors.
  - Auto-restarts on end if still listening.

```mermaid
flowchart TD
Start(["startRecognition"]) --> CheckAPI["Check SpeechRecognition availability"]
CheckAPI --> |Available| Init["Initialize recognition<br/>continuous=true, interim=true, lang='en-US'"]
CheckAPI --> |Unavailable| EmitErr["Emit 'error'"] --> End
Init --> OnResult["onresult handler"]
OnResult --> IsFinal{"isFinal?"}
IsFinal --> |Yes| PushBuf["Push to buffer<br/>detectQuestion()"] --> SendIPC["sendTranscriptUpdate via preload"] --> EmitTranscript["emit 'transcript'"] --> MaybeQuestion{"isQuestion?"} --> |Yes| EmitQuestion["emit 'question'"] --> OnResult
IsFinal --> |No| EmitInterim["emit 'interim'"] --> OnResult
Init --> OnError["onerror handler"]
OnError --> Recoverable{"error in {network, aborted}?"}
Recoverable --> |Yes| Restart["setTimeout and start()"] --> Init
Recoverable --> |No| EmitErr2["emit 'error'"] --> End
Init --> OnEnd["onend handler"]
OnEnd --> StillListening{"isListening?"}
StillListening --> |Yes| TryStart["try start()"] --> OnEnd
StillListening --> |No| End
```

**Diagram sources**
- [SpeechRecognitionService.ts](file://src/services/SpeechRecognitionService.ts#L42-L134)
- [SpeechRecognitionService.ts](file://src/services/SpeechRecognitionService.ts#L93-L124)

**Section sources**
- [SpeechRecognitionService.ts](file://src/services/SpeechRecognitionService.ts#L42-L134)
- [SpeechRecognitionService.ts](file://src/services/SpeechRecognitionService.ts#L136-L170)

### Real-time Audio Visualization
AudioVisualizer renders a live waveform using analyser data:
- Uses requestAnimationFrame loop to draw time-domain data.
- Draws a semi-transparent trail for persistence.
- Clears canvas when inactive.

```mermaid
sequenceDiagram
participant Hook as "useAudioCapture.ts"
participant SVC as "AudioCaptureService.ts"
participant VIZ as "AudioVisualizer.tsx"
participant CAV as "Canvas 2D Context"
Hook->>SVC : getAnalyserNode()
SVC-->>Hook : AnalyserNode
Hook->>VIZ : analyserNode prop
VIZ->>CAV : getByteTimeDomainData()
VIZ->>CAV : draw waveform per frame
VIZ-->>Hook : render feedback
```

**Diagram sources**
- [useAudioCapture.ts](file://src/hooks/useAudioCapture.ts#L10-L16)
- [AudioCaptureService.ts](file://src/services/AudioCaptureService.ts#L180-L187)
- [AudioVisualizer.tsx](file://src/components/AudioVisualizer.tsx#L30-L67)

**Section sources**
- [AudioVisualizer.tsx](file://src/components/AudioVisualizer.tsx#L8-L90)

### Audio Controls Interface and User Interaction
AudioControls provides:
- Device enumeration via Electron IPC and refresh button.
- Source selection dropdown and microphone toggle.
- Start/Stop capture button with recording indicator.
- Error display.

```mermaid
sequenceDiagram
participant UI as "AudioControls.tsx"
participant PRE as "preload.ts"
participant MA as "main.ts"
participant AE as "audio-sources.ts"
UI->>PRE : getAudioSources()
PRE->>MA : ipc invoke "audio : get-sources"
MA->>AE : getAudioSources()
AE-->>MA : AudioSourceMetadata[]
MA-->>PRE : sources[]
PRE-->>UI : sources[]
UI->>UI : select source, toggle mic
UI->>App : onStartCapture(sourceId, includeMic)
App->>Svc : startCapture(...)
App->>Svc : startRecognition()
```

**Diagram sources**
- [AudioControls.tsx](file://src/components/AudioControls.tsx#L21-L42)
- [preload.ts](file://electron/preload.ts#L32-L32)
- [main.ts](file://electron/main.ts#L151-L153)
- [audio-sources.ts](file://electron/audio-sources.ts#L9-L26)

**Section sources**
- [AudioControls.tsx](file://src/components/AudioControls.tsx#L11-L110)
- [preload.ts](file://electron/preload.ts#L32-L32)
- [main.ts](file://electron/main.ts#L151-L153)
- [audio-sources.ts](file://electron/audio-sources.ts#L9-L26)

### Electron Integration: Device Enumeration and Transcript Buffering
- Device enumeration:
  - Electron main registers IPC handler to call desktopCapturer.getSources and map to AudioSourceMetadata.
- Transcript updates:
  - Frontend sends transcript entries via IPC; main app buffers them and appends to active session.

```mermaid
sequenceDiagram
participant UI as "UI Layer"
participant PRE as "preload.ts"
participant MA as "main.ts"
participant AE as "audio-sources.ts"
UI->>PRE : getAudioSources()
PRE->>MA : ipc invoke "audio : get-sources"
MA->>AE : getAudioSources()
AE-->>MA : sources[]
MA-->>PRE : sources[]
PRE-->>UI : sources[]
note over UI,PRE : Device list populated
UI->>PRE : sendTranscriptUpdate(entry)
PRE->>MA : ipc send "audio : transcript-update"
MA->>MA : push to transcriptBuffer
MA->>MA : sessionManager.addTranscriptEntry(entry)
```

**Diagram sources**
- [audio-sources.ts](file://electron/audio-sources.ts#L9-L26)
- [main.ts](file://electron/main.ts#L151-L167)
- [preload.ts](file://electron/preload.ts#L33-L41)

**Section sources**
- [audio-sources.ts](file://electron/audio-sources.ts#L9-L26)
- [main.ts](file://electron/main.ts#L151-L167)
- [preload.ts](file://electron/preload.ts#L32-L41)

## Dependency Analysis
- Service-to-hook coupling:
  - useAudioCapture subscribes to AudioCaptureService events and exposes capture state.
  - useSpeechRecognition subscribes to SpeechRecognitionService events and exposes recognition state.
- UI orchestration:
  - App coordinates capture and recognition lifecycle and auto-starts sessions.
- Electron IPC:
  - Preload bridges UI to main process for device enumeration and transcript updates.
- Types:
  - Shared audio types define SpeechRecognition, TranscriptEntry, and AudioSourceMetadata.

```mermaid
graph LR
App["App.tsx"] --> HookAC["useAudioCapture.ts"]
App --> HookSR["useSpeechRecognition.ts"]
HookAC --> SvcAC["AudioCaptureService.ts"]
HookSR --> SvcSR["SpeechRecognitionService.ts"]
SvcSR --> Types["audio.d.ts"]
SvcAC --> Types
UIControls["AudioControls.tsx"] --> Preload["preload.ts"]
Preload --> Main["main.ts"]
Main --> SrcEnum["audio-sources.ts"]
```

**Diagram sources**
- [App.tsx](file://src/App.tsx#L14-L33)
- [useAudioCapture.ts](file://src/hooks/useAudioCapture.ts#L4-L29)
- [useSpeechRecognition.ts](file://src/hooks/useSpeechRecognition.ts#L5-L51)
- [AudioCaptureService.ts](file://src/services/AudioCaptureService.ts#L13-L22)
- [SpeechRecognitionService.ts](file://src/services/SpeechRecognitionService.ts#L5-L11)
- [audio.d.ts](file://src/types/audio.d.ts#L48-L61)
- [AudioControls.tsx](file://src/components/AudioControls.tsx#L21-L42)
- [preload.ts](file://electron/preload.ts#L32-L41)
- [main.ts](file://electron/main.ts#L151-L153)
- [audio-sources.ts](file://electron/audio-sources.ts#L9-L26)

**Section sources**
- [App.tsx](file://src/App.tsx#L14-L33)
- [useAudioCapture.ts](file://src/hooks/useAudioCapture.ts#L4-L29)
- [useSpeechRecognition.ts](file://src/hooks/useSpeechRecognition.ts#L5-L51)
- [AudioCaptureService.ts](file://src/services/AudioCaptureService.ts#L13-L22)
- [SpeechRecognitionService.ts](file://src/services/SpeechRecognitionService.ts#L5-L11)
- [audio.d.ts](file://src/types/audio.d.ts#L48-L61)
- [AudioControls.tsx](file://src/components/AudioControls.tsx#L21-L42)
- [preload.ts](file://electron/preload.ts#L32-L41)
- [main.ts](file://electron/main.ts#L151-L153)
- [audio-sources.ts](file://electron/audio-sources.ts#L9-L26)

## Performance Considerations
- Latency optimization:
  - Use interim results for near-real-time feedback during speech recognition.
  - Minimize Web Audio graph complexity; analyzers and gain nodes are minimal.
  - Avoid unnecessary re-renders by passing memoized callbacks from hooks.
- Memory management:
  - Stop all MediaStream tracks and close AudioContext on stopCapture to release resources.
  - Maintain bounded transcript buffer to prevent unbounded growth.
- Rendering efficiency:
  - CancelAnimationFrame on unmount in AudioVisualizer to avoid leaks.
  - Use requestAnimationFrame only when analyserNode is available and component is active.
- Browser/device constraints:
  - Enable echo cancellation, noise suppression, and AGC for microphone capture to reduce post-processing needs.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
- No audio sources found:
  - Ensure desktopCapturer permissions and that the target window/screen is available.
  - Refresh sources or check Electron main process logs for enumeration errors.
- Microphone capture fails:
  - Verify device permissions and availability.
  - Echo cancellation, noise suppression, and AGC are enabled; disable optional mic capture if needed.
- Speech recognition errors:
  - Network or aborted errors trigger automatic restart; otherwise inspect error event.
  - Ensure browser supports SpeechRecognition (WebKit variant) and language is set correctly.
- Visualizer not rendering:
  - Confirm analyserNode is available and component is active.
  - Check canvas context and requestAnimationFrame cleanup on unmount.
- Session not saving transcripts:
  - Verify transcript updates are sent via IPC and main process appends to buffer.

**Section sources**
- [AudioControls.tsx](file://src/components/AudioControls.tsx#L21-L42)
- [AudioCaptureService.ts](file://src/services/AudioCaptureService.ts#L72-L89)
- [SpeechRecognitionService.ts](file://src/services/SpeechRecognitionService.ts#L93-L116)
- [AudioVisualizer.tsx](file://src/components/AudioVisualizer.tsx#L69-L74)
- [main.ts](file://electron/main.ts#L155-L167)

## Conclusion
The audio processing system integrates device capture, Web Audio graphing, and browser speech recognition with a clean separation of concerns across UI hooks, services, and Electron IPC. It provides real-time visualization, robust error handling, and extensible configuration for device selection and processing parameters.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### Configuration Options
- Device selection:
  - System audio source enumeration via Electron desktopCapturer.
  - Microphone toggle in UI to include microphone alongside system audio.
- Speech recognition:
  - Continuous and interim results enabled.
  - Language set to en-US; single alternative.
- Audio quality:
  - Microphone constraints enable echo cancellation, noise suppression, and AGC.
  - Analyser FFT size configured for frequency-domain visualization.

**Section sources**
- [AudioControls.tsx](file://src/components/AudioControls.tsx#L11-L110)
- [AudioCaptureService.ts](file://src/services/AudioCaptureService.ts#L74-L89)
- [SpeechRecognitionService.ts](file://src/services/SpeechRecognitionService.ts#L52-L56)
- [audio-sources.ts](file://electron/audio-sources.ts#L9-L26)

### UI Styling Notes
- Audio controls use a glass-like theme with hover and focus states for accessibility.
- Visualizer placeholder appears when inactive; canvas draws a green waveform with glow effect.

**Section sources**
- [audio.css](file://src/styles/audio.css#L1-L68)
- [AudioVisualizer.tsx](file://src/components/AudioVisualizer.tsx#L84-L88)