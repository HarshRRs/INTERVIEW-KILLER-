# Audio Controls Interface

<cite>
**Referenced Files in This Document**
- [AudioControls.tsx](file://src/components/AudioControls.tsx)
- [AudioCaptureService.ts](file://src/services/AudioCaptureService.ts)
- [useAudioCapture.ts](file://src/hooks/useAudioCapture.ts)
- [audio.css](file://src/styles/audio.css)
- [audio.d.ts](file://src/types/audio.d.ts)
- [OverlayContainer.tsx](file://src/components/OverlayContainer.tsx)
- [App.tsx](file://src/App.tsx)
- [AudioVisualizer.tsx](file://src/components/AudioVisualizer.tsx)
- [TranscriptDisplay.tsx](file://src/components/TranscriptDisplay.tsx)
- [audio-sources.ts](file://electron/audio-sources.ts)
- [preload.ts](file://electron/preload.ts)
- [main.ts](file://electron/main.ts)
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
This document explains the AudioControls component and related user interface elements that manage audio capture sessions. It covers the control panel design for starting/stopping capture, selecting system audio sources, toggling microphone inclusion, and real-time status feedback. It documents how the component interacts with the AudioCaptureService through React hooks and state management, and how the Electron main/preload processes expose system audio sources to the renderer. Accessibility and keyboard navigation patterns are addressed, along with styling and responsive design considerations. Practical examples demonstrate customizing control layouts, adding new device options, and extending functionality.

## Project Structure
The audio capture UI is organized around a small set of focused components and services:
- UI components: AudioControls, AudioVisualizer, TranscriptDisplay, OverlayContainer
- Hooks: useAudioCapture
- Services: AudioCaptureService
- Styles: audio.css
- Types: audio.d.ts
- Electron integration: preload.ts, main.ts, audio-sources.ts

```mermaid
graph TB
subgraph "Renderer (React)"
AC["AudioControls.tsx"]
AV["AudioVisualizer.tsx"]
TD["TranscriptDisplay.tsx"]
OC["OverlayContainer.tsx"]
UA["useAudioCapture.ts"]
ACS["AudioCaptureService.ts"]
end
subgraph "Electron"
PRE["preload.ts"]
MAIN["main.ts"]
AS["audio-sources.ts"]
end
AC --> UA
UA --> ACS
AC --> PRE
PRE --> MAIN
MAIN --> AS
OC --> AC
OC --> AV
OC --> TD
```

**Diagram sources**
- [AudioControls.tsx](file://src/components/AudioControls.tsx#L1-L114)
- [AudioVisualizer.tsx](file://src/components/AudioVisualizer.tsx#L1-L94)
- [TranscriptDisplay.tsx](file://src/components/TranscriptDisplay.tsx#L1-L85)
- [OverlayContainer.tsx](file://src/components/OverlayContainer.tsx#L1-L285)
- [useAudioCapture.ts](file://src/hooks/useAudioCapture.ts#L1-L54)
- [AudioCaptureService.ts](file://src/services/AudioCaptureService.ts#L1-L201)
- [preload.ts](file://electron/preload.ts#L1-L40)
- [main.ts](file://electron/main.ts#L124-L176)
- [audio-sources.ts](file://electron/audio-sources.ts#L1-L27)

**Section sources**
- [AudioControls.tsx](file://src/components/AudioControls.tsx#L1-L114)
- [OverlayContainer.tsx](file://src/components/OverlayContainer.tsx#L216-L232)
- [useAudioCapture.ts](file://src/hooks/useAudioCapture.ts#L1-L54)
- [AudioCaptureService.ts](file://src/services/AudioCaptureService.ts#L1-L201)
- [audio.css](file://src/styles/audio.css#L1-L343)
- [audio.d.ts](file://src/types/audio.d.ts#L48-L52)
- [preload.ts](file://electron/preload.ts#L31-L32)
- [main.ts](file://electron/main.ts#L150-L153)
- [audio-sources.ts](file://electron/audio-sources.ts#L9-L26)

## Core Components
- AudioControls: Renders the control panel with source selector, microphone toggle, and start/stop button. Handles device enumeration via Electron IPC and manages local UI state.
- useAudioCapture: React hook that subscribes to AudioCaptureService events, exposes capture lifecycle methods, and provides error and analyser state.
- AudioCaptureService: Manages MediaStream acquisition for system audio and microphone, builds an AudioContext graph, and emits lifecycle events.
- OverlayContainer: Hosts AudioControls, AudioVisualizer, and TranscriptDisplay in a glass-morphism UI layout.
- AudioVisualizer: Draws a real-time waveform using an analyser node from the service.
- TranscriptDisplay: Shows live and buffered transcripts with auto-scroll and visual indicators.
- Electron integration: preload.ts exposes getAudioSources to the renderer; main.ts registers IPC handler; audio-sources.ts enumerates desktopCapturer sources.

**Section sources**
- [AudioControls.tsx](file://src/components/AudioControls.tsx#L11-L114)
- [useAudioCapture.ts](file://src/hooks/useAudioCapture.ts#L4-L53)
- [AudioCaptureService.ts](file://src/services/AudioCaptureService.ts#L13-L196)
- [OverlayContainer.tsx](file://src/components/OverlayContainer.tsx#L216-L232)
- [AudioVisualizer.tsx](file://src/components/AudioVisualizer.tsx#L8-L94)
- [TranscriptDisplay.tsx](file://src/components/TranscriptDisplay.tsx#L11-L85)
- [preload.ts](file://electron/preload.ts#L31-L32)
- [main.ts](file://electron/main.ts#L150-L153)
- [audio-sources.ts](file://electron/audio-sources.ts#L9-L26)

## Architecture Overview
The audio capture pipeline spans renderer and main processes:
- Renderer loads audio sources via window.electronAPI.getAudioSources(), renders them in a dropdown, and triggers capture via useAudioCapture.
- useAudioCapture delegates to AudioCaptureService, which uses navigator.mediaDevices.getUserMedia with Electron-specific constraints for system audio and optional microphone.
- AudioCaptureService constructs an AudioContext graph and emits events consumed by the hook and UI.
- OverlayContainer composes the control panel, visualizer, and transcript display.

```mermaid
sequenceDiagram
participant UI as "AudioControls"
participant Hook as "useAudioCapture"
participant Svc as "AudioCaptureService"
participant Pre as "preload.ts"
participant Main as "main.ts"
participant Src as "audio-sources.ts"
UI->>Pre : "invoke getAudioSources()"
Pre->>Main : "ipc invoke audio : get-sources"
Main->>Src : "getAudioSources()"
Src-->>Main : "AudioSourceMetadata[]"
Main-->>Pre : "AudioSourceMetadata[]"
Pre-->>UI : "AudioSourceMetadata[]"
UI->>Hook : "startCapture(sourceId, includeMic)"
Hook->>Svc : "startCapture(sourceId, includeMic)"
Svc->>Svc : "getUserMedia (system audio)"
Svc->>Svc : "getUserMedia (microphone, optional)"
Svc->>Svc : "createAudioGraph()"
Svc-->>Hook : "emit 'capture-started'"
Hook-->>UI : "isCapturing=true, analyserNode"
```

**Diagram sources**
- [AudioControls.tsx](file://src/components/AudioControls.tsx#L21-L42)
- [useAudioCapture.ts](file://src/hooks/useAudioCapture.ts#L31-L43)
- [AudioCaptureService.ts](file://src/services/AudioCaptureService.ts#L134-L154)
- [preload.ts](file://electron/preload.ts#L31-L32)
- [main.ts](file://electron/main.ts#L150-L153)
- [audio-sources.ts](file://electron/audio-sources.ts#L9-L26)

## Detailed Component Analysis

### AudioControls Component
Responsibilities:
- Enumerate system audio sources on mount and refresh on demand.
- Allow users to select a source and optionally include microphone audio.
- Provide a single start/stop action bound to capture lifecycle.
- Display errors surfaced by the capture service.

Key behaviors:
- Device enumeration uses window.electronAPI.getAudioSources() via preload.ts.
- The selected source defaults to the first item if none is chosen.
- The start/stop button is conditionally enabled/disabled based on capture state and availability of a selected source.
- Error messages are shown when present.

Accessibility and keyboard navigation:
- The dropdown has a visible label and an associated ID for assistive technologies.
- The refresh button and toggle are keyboard focusable and styled for focus states.
- The capture button uses semantic labeling and visual feedback for capturing state.

Styling and responsiveness:
- Uses a two-row layout with a flexible source selector and a compact microphone toggle.
- Responsive spacing and typography scale for readability.
- Disabled states and hover/focus transitions improve usability.

Extensibility:
- To add new device options, extend the source list returned by Electron’s desktopCapturer and ensure the metadata shape matches AudioSourceMetadata.
- To customize layout, adjust the container classes and CSS grid/flex properties in audio.css.

**Section sources**
- [AudioControls.tsx](file://src/components/AudioControls.tsx#L11-L114)
- [audio.css](file://src/styles/audio.css#L2-L12)
- [audio.css](file://src/styles/audio.css#L28-L75)
- [audio.css](file://src/styles/audio.css#L115-L167)
- [audio.d.ts](file://src/types/audio.d.ts#L48-L52)
- [preload.ts](file://electron/preload.ts#L31-L32)
- [main.ts](file://electron/main.ts#L150-L153)
- [audio-sources.ts](file://electron/audio-sources.ts#L9-L26)

### AudioCaptureService
Responsibilities:
- Acquire system audio via getUserMedia with Electron-specific constraints.
- Optionally acquire microphone audio with enhanced constraints.
- Build an AudioContext graph combining system and microphone streams.
- Emit lifecycle events for capture start/stop and errors.

Processing logic:
- startSystemAudioCapture constructs constraints with mandatory desktop capture fields and removes video tracks.
- startMicrophoneCapture requests audio with echo cancellation, noise suppression, and auto gain control.
- createAudioGraph creates analyser nodes and a destination for the combined stream.
- stopCapture closes the audio context and stops all tracks.

Error handling:
- Emits error events on failures and rethrows to callers for UI handling.

Complexity:
- Device acquisition and graph construction are O(1) per stream; analyser updates are handled asynchronously by the browser.

**Section sources**
- [AudioCaptureService.ts](file://src/services/AudioCaptureService.ts#L13-L196)

### useAudioCapture Hook
Responsibilities:
- Subscribe to AudioCaptureService events and maintain local state for capture status, error, and analyser node.
- Expose startCapture and stopCapture methods to the UI.
- Provide access to the combined stream for downstream consumers.

Integration:
- Adds/removes event listeners on mount/unmount.
- Updates state in response to emitted events.

**Section sources**
- [useAudioCapture.ts](file://src/hooks/useAudioCapture.ts#L4-L53)

### OverlayContainer Composition
Responsibilities:
- Compose AudioControls, AudioVisualizer, and TranscriptDisplay into a cohesive overlay UI.
- Pass down capture state, analyser node, and error messages.

**Section sources**
- [OverlayContainer.tsx](file://src/components/OverlayContainer.tsx#L216-L232)

### AudioVisualizer
Responsibilities:
- Render a real-time waveform using the analyser node from the service.
- Provide a placeholder when inactive.

**Section sources**
- [AudioVisualizer.tsx](file://src/components/AudioVisualizer.tsx#L8-L94)

### TranscriptDisplay
Responsibilities:
- Display finalized and interim transcript entries with timestamps.
- Auto-scroll to the latest content and indicate listening state.

**Section sources**
- [TranscriptDisplay.tsx](file://src/components/TranscriptDisplay.tsx#L11-L85)

### Electron Integration
- preload.ts exposes getAudioSources via contextBridge to the renderer.
- main.ts registers an IPC handler for audio:get-sources and delegates to audio-sources.ts.
- audio-sources.ts queries desktopCapturer for window/screen sources and maps them to AudioSourceMetadata.

**Section sources**
- [preload.ts](file://electron/preload.ts#L31-L32)
- [main.ts](file://electron/main.ts#L150-L153)
- [audio-sources.ts](file://electron/audio-sources.ts#L9-L26)

## Dependency Analysis
The following diagram shows the primary dependencies among components and services involved in audio capture.

```mermaid
graph LR
AC["AudioControls.tsx"] --> UA["useAudioCapture.ts"]
UA --> Svc["AudioCaptureService.ts"]
AC --> Pre["preload.ts"]
Pre --> Main["main.ts"]
Main --> AS["audio-sources.ts"]
OC["OverlayContainer.tsx"] --> AC
OC --> AV["AudioVisualizer.tsx"]
OC --> TD["TranscriptDisplay.tsx"]
```

**Diagram sources**
- [AudioControls.tsx](file://src/components/AudioControls.tsx#L1-L114)
- [useAudioCapture.ts](file://src/hooks/useAudioCapture.ts#L1-L54)
- [AudioCaptureService.ts](file://src/services/AudioCaptureService.ts#L1-L201)
- [preload.ts](file://electron/preload.ts#L1-L40)
- [main.ts](file://electron/main.ts#L124-L176)
- [audio-sources.ts](file://electron/audio-sources.ts#L1-L27)
- [OverlayContainer.tsx](file://src/components/OverlayContainer.tsx#L1-L285)
- [AudioVisualizer.tsx](file://src/components/AudioVisualizer.tsx#L1-L94)
- [TranscriptDisplay.tsx](file://src/components/TranscriptDisplay.tsx#L1-L85)

**Section sources**
- [AudioControls.tsx](file://src/components/AudioControls.tsx#L1-L114)
- [useAudioCapture.ts](file://src/hooks/useAudioCapture.ts#L1-L54)
- [AudioCaptureService.ts](file://src/services/AudioCaptureService.ts#L1-L201)
- [OverlayContainer.tsx](file://src/components/OverlayContainer.tsx#L216-L232)
- [AudioVisualizer.tsx](file://src/components/AudioVisualizer.tsx#L1-L94)
- [TranscriptDisplay.tsx](file://src/components/TranscriptDisplay.tsx#L1-L85)
- [preload.ts](file://electron/preload.ts#L1-L40)
- [main.ts](file://electron/main.ts#L124-L176)
- [audio-sources.ts](file://electron/audio-sources.ts#L1-L27)

## Performance Considerations
- Minimize DOM updates: The visualizer draws frames using requestAnimationFrame and clears the canvas with a semi-transparent fill to achieve a trailing effect efficiently.
- Stream lifecycle: Ensure tracks are stopped and the audio context is closed on stop to prevent resource leaks.
- Debounce device refresh: Limit refresh calls to avoid excessive IPC invocations.
- Analyser configuration: The analyser FFT size is set once during graph creation; avoid frequent resizes to reduce overhead.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- No audio sources listed:
  - Verify that the Electron IPC handler is registered and that desktopCapturer.getSources succeeds.
  - Confirm that preload exposes getAudioSources and that main.ts registers the handler.
- Permission prompts:
  - On first use, the browser may prompt for microphone/camera permissions. Ensure the page is focused to trigger permission dialogs.
- Capture fails:
  - Inspect emitted error events and display messages to the user. Check network/API keys if downstream AI services are involved.
- Microphone toggle failing:
  - The service attempts microphone capture and continues even if it fails. The UI remains usable with system audio only.

**Section sources**
- [main.ts](file://electron/main.ts#L150-L153)
- [preload.ts](file://electron/preload.ts#L31-L32)
- [AudioCaptureService.ts](file://src/services/AudioCaptureService.ts#L140-L154)
- [useAudioCapture.ts](file://src/hooks/useAudioCapture.ts#L21-L23)

## Conclusion
The AudioControls component provides a concise, accessible, and responsive interface for managing audio capture sessions. It integrates tightly with the AudioCaptureService and React hooks to deliver real-time feedback and a polished user experience. The Electron integration ensures robust device enumeration and secure IPC boundaries. With clear extension points and modular styling, the system supports customization for diverse workflows while maintaining reliability and performance.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### Accessibility and Keyboard Navigation
- Dropdown: Labeled by a visible label and associated via htmlFor/id for screen readers.
- Toggle: Styled checkbox with a visible visual state change and hover/focus affordances.
- Buttons: Semantic labels and hover/focus states; disabled states clearly indicated.
- Captions and placeholders: Provide context when visual indicators are not sufficient.

**Section sources**
- [AudioControls.tsx](file://src/components/AudioControls.tsx#L48-L86)
- [audio.css](file://src/styles/audio.css#L28-L114)

### Styling and Responsive Design Patterns
- Flexbox layout for the control row and glass-morphism panels.
- CSS custom properties for theme-aware colors and borders.
- Animations for recording state and visual feedback.
- Scrollable transcript area with themed scrollbars.

**Section sources**
- [audio.css](file://src/styles/audio.css#L1-L343)

### Extending Functionality
- Add new device options:
  - Extend the Electron audio-sources enumeration to include additional source types if supported by desktopCapturer.
  - Ensure the metadata shape matches AudioSourceMetadata.
- Customize control layouts:
  - Adjust OverlayContainer composition and CSS grid/flex properties to rearrange panels.
- Integrate quality settings:
  - Pass additional constraints to getUserMedia in AudioCaptureService for bitrate or codec preferences where supported.

**Section sources**
- [audio-sources.ts](file://electron/audio-sources.ts#L9-L26)
- [AudioCaptureService.ts](file://src/services/AudioCaptureService.ts#L38-L89)
- [OverlayContainer.tsx](file://src/components/OverlayContainer.tsx#L216-L232)

### User Experience Considerations
- Provide immediate feedback: Use the error prop and visual states to inform users of failures.
- Reduce friction: Auto-select the first source on load and enable the start button when ready.
- Manage expectations: Clearly indicate when microphone capture is unavailable versus optional.

**Section sources**
- [AudioControls.tsx](file://src/components/AudioControls.tsx#L21-L42)
- [useAudioCapture.ts](file://src/hooks/useAudioCapture.ts#L31-L43)