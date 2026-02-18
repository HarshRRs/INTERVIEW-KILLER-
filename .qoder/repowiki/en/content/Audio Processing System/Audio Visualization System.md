# Audio Visualization System

<cite>
**Referenced Files in This Document**
- [AudioVisualizer.tsx](file://src/components/AudioVisualizer.tsx)
- [useAudioCapture.ts](file://src/hooks/useAudioCapture.ts)
- [AudioCaptureService.ts](file://src/services/AudioCaptureService.ts)
- [AudioControls.tsx](file://src/components/AudioControls.tsx)
- [OverlayContainer.tsx](file://src/components/OverlayContainer.tsx)
- [App.tsx](file://src/App.tsx)
- [audio.css](file://src/styles/audio.css)
- [glassmorphism.css](file://src/styles/glassmorphism.css)
- [audio-sources.ts](file://electron/audio-sources.ts)
- [audio.d.ts](file://src/types/audio.d.ts)
- [package.json](file://package.json)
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
This document explains the audio visualization system that renders a real-time waveform from system audio and microphone inputs. It covers the Web Audio API analyser nodes, canvas-based rendering, and the integration pipeline from audio acquisition to visual display. It also documents responsive design patterns, performance optimizations, customization options, and browser compatibility considerations.

## Project Structure
The audio visualization system spans React components, a service layer for audio capture and processing, Electron integration for desktop audio sources, and CSS for styling and responsiveness.

```mermaid
graph TB
subgraph "React UI"
AC["AudioControls.tsx"]
AV["AudioVisualizer.tsx"]
OC["OverlayContainer.tsx"]
APP["App.tsx"]
end
subgraph "Services"
UAC["useAudioCapture.ts"]
ACS["AudioCaptureService.ts"]
end
subgraph "Electron"
EAS["audio-sources.ts"]
end
subgraph "Styles"
CSS1["audio.css"]
CSS2["glassmorphism.css"]
end
subgraph "Types"
T1["audio.d.ts"]
end
APP --> OC
OC --> AC
OC --> AV
AC --> UAC
UAC --> ACS
AC --> EAS
AV --> CSS1
OC --> CSS2
AC --> T1
```

**Diagram sources**
- [AudioControls.tsx](file://src/components/AudioControls.tsx#L1-L114)
- [AudioVisualizer.tsx](file://src/components/AudioVisualizer.tsx#L1-L94)
- [OverlayContainer.tsx](file://src/components/OverlayContainer.tsx#L1-L285)
- [App.tsx](file://src/App.tsx#L1-L259)
- [useAudioCapture.ts](file://src/hooks/useAudioCapture.ts#L1-L54)
- [AudioCaptureService.ts](file://src/services/AudioCaptureService.ts#L1-L201)
- [audio-sources.ts](file://electron/audio-sources.ts#L1-L27)
- [audio.css](file://src/styles/audio.css#L1-L343)
- [glassmorphism.css](file://src/styles/glassmorphism.css#L1-L93)
- [audio.d.ts](file://src/types/audio.d.ts#L1-L70)

**Section sources**
- [AudioControls.tsx](file://src/components/AudioControls.tsx#L1-L114)
- [AudioVisualizer.tsx](file://src/components/AudioVisualizer.tsx#L1-L94)
- [OverlayContainer.tsx](file://src/components/OverlayContainer.tsx#L1-L285)
- [App.tsx](file://src/App.tsx#L1-L259)
- [useAudioCapture.ts](file://src/hooks/useAudioCapture.ts#L1-L54)
- [AudioCaptureService.ts](file://src/services/AudioCaptureService.ts#L1-L201)
- [audio-sources.ts](file://electron/audio-sources.ts#L1-L27)
- [audio.css](file://src/styles/audio.css#L1-L343)
- [glassmorphism.css](file://src/styles/glassmorphism.css#L1-L93)
- [audio.d.ts](file://src/types/audio.d.ts#L1-L70)

## Core Components
- AudioControls: Provides UI to select audio sources, toggle microphone inclusion, and start/stop capture. It integrates with Electron’s desktopCapturer to enumerate system audio sources and invokes the audio capture service.
- useAudioCapture: React hook that manages capture lifecycle, exposes analyser nodes, and surfaces errors. It listens to service events to update state.
- AudioCaptureService: Central service that creates the Web Audio graph, connects system and microphone streams to analyser nodes, and emits lifecycle events.
- AudioVisualizer: Canvas-based renderer that draws a real-time waveform using time-domain data from the analyser node.
- OverlayContainer: Layout container that hosts the controls, visualizer, and other panels with glassmorphism styling.
- App: Orchestrates capture and listening, wires up the visualizer, and manages session/interview mode.

**Section sources**
- [AudioControls.tsx](file://src/components/AudioControls.tsx#L1-L114)
- [useAudioCapture.ts](file://src/hooks/useAudioCapture.ts#L1-L54)
- [AudioCaptureService.ts](file://src/services/AudioCaptureService.ts#L1-L201)
- [AudioVisualizer.tsx](file://src/components/AudioVisualizer.tsx#L1-L94)
- [OverlayContainer.tsx](file://src/components/OverlayContainer.tsx#L1-L285)
- [App.tsx](file://src/App.tsx#L1-L259)

## Architecture Overview
The system captures audio from either system sources or microphone, builds a Web Audio graph with analyser nodes, and renders a live waveform on a canvas. Electron enables desktop audio capture, while the browser handles the audio graph and rendering.

```mermaid
sequenceDiagram
participant User as "User"
participant UI as "AudioControls.tsx"
participant Hook as "useAudioCapture.ts"
participant Svc as "AudioCaptureService.ts"
participant Graph as "Web Audio Graph"
participant Vis as "AudioVisualizer.tsx"
User->>UI : Select source / toggle mic / click Activate
UI->>Hook : startCapture(sourceId, includeMic)
Hook->>Svc : startCapture(sourceId, includeMic)
Svc->>Svc : startSystemAudioCapture(sourceId)
alt Microphone included
Svc->>Svc : startMicrophoneCapture()
end
Svc->>Graph : createAudioGraph()<br/>connect analyser nodes
Svc-->>Hook : emit "capture-started"
Hook-->>Vis : analyserNode (system analyser preferred)
loop Animation frame
Vis->>Graph : getByteTimeDomainData()
Vis->>Vis : draw waveform on canvas
end
```

**Diagram sources**
- [AudioControls.tsx](file://src/components/AudioControls.tsx#L36-L42)
- [useAudioCapture.ts](file://src/hooks/useAudioCapture.ts#L31-L39)
- [AudioCaptureService.ts](file://src/services/AudioCaptureService.ts#L134-L154)
- [AudioCaptureService.ts](file://src/services/AudioCaptureService.ts#L91-L132)
- [AudioVisualizer.tsx](file://src/components/AudioVisualizer.tsx#L30-L65)

## Detailed Component Analysis

### AudioCaptureService
Responsibilities:
- Enumerate and capture system audio via Electron’s desktopCapturer.
- Optionally capture microphone audio with enhanced constraints.
- Build a Web Audio graph with analyser nodes for system and/or mic streams.
- Expose analyser nodes and combined MediaStream for downstream consumers.
- Emit lifecycle events for capture start/stop and errors.

Key implementation patterns:
- Uses AnalyserNode with fftSize configured for frequency-domain analysis.
- Prefers system analyser for visualization via getAnalyserNode().
- Manages resource cleanup by stopping tracks and closing the AudioContext.

Performance and correctness:
- Validates presence of at least one stream before building the graph.
- Handles partial failures (e.g., microphone unavailable) by continuing with system audio only.

**Section sources**
- [AudioCaptureService.ts](file://src/services/AudioCaptureService.ts#L38-L89)
- [AudioCaptureService.ts](file://src/services/AudioCaptureService.ts#L91-L132)
- [AudioCaptureService.ts](file://src/services/AudioCaptureService.ts#L156-L178)
- [AudioCaptureService.ts](file://src/services/AudioCaptureService.ts#L180-L195)

### useAudioCapture
Responsibilities:
- Subscribe to service events to reflect capture state in React.
- Provide start/stop APIs and expose analyserNode for visualization.
- Surface errors to the UI.

Integration:
- Returns analyserNode from the service, enabling the visualizer to render.

**Section sources**
- [useAudioCapture.ts](file://src/hooks/useAudioCapture.ts#L9-L29)
- [useAudioCapture.ts](file://src/hooks/useAudioCapture.ts#L31-L43)
- [useAudioCapture.ts](file://src/hooks/useAudioCapture.ts#L45-L52)

### AudioControls
Responsibilities:
- Load available audio sources via Electron IPC.
- Allow users to select a source and toggle microphone inclusion.
- Trigger capture lifecycle and display errors.

Integration:
- Calls startCapture/stopCapture from the hook.
- Uses Electron’s desktopCapturer to populate the source dropdown.

**Section sources**
- [AudioControls.tsx](file://src/components/AudioControls.tsx#L17-L34)
- [AudioControls.tsx](file://src/components/AudioControls.tsx#L36-L42)
- [AudioControls.tsx](file://src/components/AudioControls.tsx#L44-L111)
- [audio-sources.ts](file://electron/audio-sources.ts#L9-L26)

### AudioVisualizer
Responsibilities:
- Render a real-time waveform using canvas 2D context.
- Use requestAnimationFrame for smooth animation.
- Clear canvas with a semi-transparent fill to create a trailing effect.
- Draw lines connecting time-domain samples mapped to canvas coordinates.

Rendering pipeline:
- Retrieve frequencyBinCount from analyserNode to size the data buffer.
- Call getByteTimeDomainData() each frame.
- Map each sample to a Y coordinate and connect points with lines.

Customization:
- Colors and glow are applied via canvas context properties.
- Canvas dimensions are fixed in the component but styled to be responsive.

**Section sources**
- [AudioVisualizer.tsx](file://src/components/AudioVisualizer.tsx#L12-L23)
- [AudioVisualizer.tsx](file://src/components/AudioVisualizer.tsx#L25-L28)
- [AudioVisualizer.tsx](file://src/components/AudioVisualizer.tsx#L30-L65)
- [AudioVisualizer.tsx](file://src/components/AudioVisualizer.tsx#L76-L91)

### OverlayContainer and App
- OverlayContainer arranges the visualizer alongside controls and other panels.
- App wires capture, listening, and session management, passing the analyserNode to the visualizer.

**Section sources**
- [OverlayContainer.tsx](file://src/components/OverlayContainer.tsx#L226-L232)
- [App.tsx](file://src/App.tsx#L190-L202)

### Canvas Rendering Flow
```mermaid
flowchart TD
Start(["Frame Start"]) --> Check["Check analyserNode and isActive"]
Check --> |Inactive| Clear["Clear canvas with semi-transparent fill"]
Clear --> End(["Frame End"])
Check --> |Active| GetData["Get time-domain data from analyser"]
GetData --> Setup["Setup canvas context<br/>set styles"]
Setup --> DrawPath["Begin path and move to first point"]
DrawPath --> Loop{"For each sample"}
Loop --> |Yes| Plot["Compute x,y and lineTo"]
Plot --> Next["Increment x"]
Next --> Loop
Loop --> |Done| Stroke["Stroke path and reset shadow"]
Stroke --> End
```

**Diagram sources**
- [AudioVisualizer.tsx](file://src/components/AudioVisualizer.tsx#L30-L65)

## Dependency Analysis
- AudioControls depends on Electron’s desktopCapturer to list audio sources and on the audio capture hook/service to manage capture.
- useAudioCapture depends on AudioCaptureService for lifecycle and analyser exposure.
- AudioVisualizer depends on an AnalyserNode and canvas context.
- Styles define responsive sizing and visual themes.

```mermaid
graph LR
EAS["electron/audio-sources.ts"] --> AC["AudioControls.tsx"]
AC --> UAC["useAudioCapture.ts"]
UAC --> ACS["AudioCaptureService.ts"]
ACS --> AV["AudioVisualizer.tsx"]
CSS1["audio.css"] --> AV
CSS2["glassmorphism.css"] --> OC["OverlayContainer.tsx"]
APP["App.tsx"] --> OC
```

**Diagram sources**
- [audio-sources.ts](file://electron/audio-sources.ts#L1-L27)
- [AudioControls.tsx](file://src/components/AudioControls.tsx#L1-L114)
- [useAudioCapture.ts](file://src/hooks/useAudioCapture.ts#L1-L54)
- [AudioCaptureService.ts](file://src/services/AudioCaptureService.ts#L1-L201)
- [AudioVisualizer.tsx](file://src/components/AudioVisualizer.tsx#L1-L94)
- [audio.css](file://src/styles/audio.css#L1-L343)
- [glassmorphism.css](file://src/styles/glassmorphism.css#L1-L93)
- [OverlayContainer.tsx](file://src/components/OverlayContainer.tsx#L1-L285)
- [App.tsx](file://src/App.tsx#L1-L259)

**Section sources**
- [AudioControls.tsx](file://src/components/AudioControls.tsx#L1-L114)
- [useAudioCapture.ts](file://src/hooks/useAudioCapture.ts#L1-L54)
- [AudioCaptureService.ts](file://src/services/AudioCaptureService.ts#L1-L201)
- [AudioVisualizer.tsx](file://src/components/AudioVisualizer.tsx#L1-L94)
- [audio.css](file://src/styles/audio.css#L1-L343)
- [glassmorphism.css](file://src/styles/glassmorphism.css#L1-L93)
- [OverlayContainer.tsx](file://src/components/OverlayContainer.tsx#L1-L285)
- [App.tsx](file://src/App.tsx#L1-L259)
- [audio-sources.ts](file://electron/audio-sources.ts#L1-L27)

## Performance Considerations
- Frame pacing: requestAnimationFrame drives the render loop; ensure no heavy work is performed inside the draw function.
- Data access: getByteTimeDomainData is O(n) where n equals analyserNode.frequencyBinCount; keep the analyser buffer size reasonable.
- Canvas clearing: semi-transparent fill creates a trailing effect; balance visual appeal with redraw cost.
- Stream management: stop tracks and close the AudioContext on stop to free resources.
- Responsive sizing: the canvas element is sized to fit its container; avoid excessive layout thrashing by setting a fixed intrinsic size in CSS where appropriate.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and remedies:
- No audio sources listed: Verify Electron permissions and desktopCapturer configuration. Check that the source list is populated and a selection exists.
- Capture fails: Inspect emitted errors from the service and surface them in the UI. Confirm microphone permissions if included.
- Visualizer blank: Ensure isActive is true and analyserNode is non-null. Confirm canvas context is available.
- Microphone not working: Echo cancellation, noise suppression, and AGC are enabled; test device selection and permissions.

**Section sources**
- [AudioControls.tsx](file://src/components/AudioControls.tsx#L104-L108)
- [useAudioCapture.ts](file://src/hooks/useAudioCapture.ts#L21-L24)
- [AudioCaptureService.ts](file://src/services/AudioCaptureService.ts#L65-L69)
- [AudioCaptureService.ts](file://src/services/AudioCaptureService.ts#L84-L88)

## Conclusion
The audio visualization system integrates Electron-based desktop audio capture with a Web Audio graph and a canvas-based renderer to produce a smooth, real-time waveform. The modular architecture separates concerns across UI controls, capture service, and rendering, enabling maintainability and extensibility. With thoughtful performance practices and responsive styling, the system delivers a polished experience across different screen sizes and devices.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### Customization Options
- Visual styles: Modify colors, shadows, and canvas dimensions in the visualizer component and corresponding CSS.
- Display modes: Toggle between system audio and microphone by adjusting includeMic in the capture call.
- Frequency analysis: Access frequency data via getByteFrequencyData on the analyser node for bar graphs or FFT-based visuals.

**Section sources**
- [AudioVisualizer.tsx](file://src/components/AudioVisualizer.tsx#L39-L64)
- [audio.css](file://src/styles/audio.css#L178-L211)
- [AudioCaptureService.ts](file://src/services/AudioCaptureService.ts#L107-L122)

### Browser Compatibility and Fallbacks
- Web Audio API: Requires a modern browser with AnalyserNode support.
- getUserMedia/desktopCapturer: Electron provides desktop audio sources; ensure platform support.
- Canvas 2D: Standard baseline for rendering; consider fallbacks for very old browsers if needed.

**Section sources**
- [AudioCaptureService.ts](file://src/services/AudioCaptureService.ts#L38-L89)
- [audio-sources.ts](file://electron/audio-sources.ts#L9-L26)
- [package.json](file://package.json#L33-L69)