# Assistant Core Hub

<cite>
**Referenced Files in This Document**
- [AssistantCore.tsx](file://src/components/AssistantCore.tsx)
- [OverlayContainer.tsx](file://src/components/OverlayContainer.tsx)
- [App.tsx](file://src/App.tsx)
- [AssistantCore.css](file://src/styles/AssistantCore.css)
- [followups.css](file://src/styles/followups.css)
- [useAIResponse.ts](file://src/hooks/useAIResponse.ts)
- [useAudioCapture.ts](file://src/hooks/useAudioCapture.ts)
- [useFollowUps.ts](file://src/hooks/useFollowUps.ts)
- [AudioCaptureService.ts](file://src/services/AudioCaptureService.ts)
- [StatusIndicator.tsx](file://src/components/StatusIndicator.tsx)
- [FollowUpChips.tsx](file://src/components/FollowUpChips.tsx)
- [ai.d.ts](file://src/types/ai.d.ts)
- [audio.d.ts](file://src/types/audio.d.ts)
- [session.d.ts](file://src/types/session.d.ts)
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

## Introduction
AssistantCore serves as the central UI hub that orchestrates the Interview Copilot experience. It visually represents system state through a holographic orb and status indicators while coordinating between audio capture, AI generation, and session management. The component displays real-time feedback for capture, generation, and idle states, and integrates with follow-up suggestion chips to enable interactive questioning. This document explains how AssistantCore coordinates these features, manages visual feedback, handles user interactions, and responds reactively to system state changes.

## Project Structure
AssistantCore is part of a layered architecture:
- Presentation layer: React components (AssistantCore, OverlayContainer, StatusIndicator)
- State management: React hooks (useAIResponse, useAudioCapture, useFollowUps)
- Services: AudioCaptureService for audio pipeline orchestration
- Types: Strongly typed interfaces for AI answers, audio transcripts, and sessions
- Styles: CSS modules defining animations and visual feedback
- Electron main process: IPC handlers for AI, audio, and session coordination

```mermaid
graph TB
App["App.tsx<br/>Root orchestrator"] --> Overlay["OverlayContainer.tsx<br/>UI composition"]
Overlay --> AssistantCore["AssistantCore.tsx<br/>Central hub"]
Overlay --> StatusIndicator["StatusIndicator.tsx<br/>Global status"]
Overlay --> AudioControls["AudioControls.tsx<br/>Audio controls panel"]
Overlay --> AudioVisualizer["AudioVisualizer.tsx<br/>Real-time visualization"]
Overlay --> AIAnswerPanel["AIAnswerPanel.tsx<br/>AI response display"]
Overlay --> FollowUpChips["FollowUpChips.tsx<br/>Interactive suggestions"]
App --> Hooks["React Hooks"]
Hooks --> useAIResponse["useAIResponse.ts<br/>AI lifecycle"]
Hooks --> useAudioCapture["useAudioCapture.ts<br/>Audio capture state"]
Hooks --> useFollowUps["useFollowUps.ts<br/>Follow-up generation"]
useAudioCapture --> AudioService["AudioCaptureService.ts<br/>Audio pipeline"]
useAIResponse --> ElectronIPC["Electron IPC<br/>main.ts"]
useFollowUps --> ElectronIPC
```

**Diagram sources**
- [App.tsx](file://src/App.tsx#L15-L258)
- [OverlayContainer.tsx](file://src/components/OverlayContainer.tsx#L83-L282)
- [AssistantCore.tsx](file://src/components/AssistantCore.tsx#L10-L65)
- [StatusIndicator.tsx](file://src/components/StatusIndicator.tsx#L5-L13)
- [useAIResponse.ts](file://src/hooks/useAIResponse.ts#L4-L67)
- [useAudioCapture.ts](file://src/hooks/useAudioCapture.ts#L4-L53)
- [useFollowUps.ts](file://src/hooks/useFollowUps.ts#L11-L55)
- [AudioCaptureService.ts](file://src/services/AudioCaptureService.ts#L13-L196)
- [main.ts](file://electron/main.ts#L124-L200)

**Section sources**
- [App.tsx](file://src/App.tsx#L15-L258)
- [OverlayContainer.tsx](file://src/components/OverlayContainer.tsx#L83-L282)
- [AssistantCore.tsx](file://src/components/AssistantCore.tsx#L10-L65)

## Core Components
AssistantCore renders a holographic orb with floating particles and a status overlay. It receives three props:
- isGenerating: Boolean indicating AI generation state
- isListening: Boolean indicating speech recognition listening state
- statusText: String to display current system status

Internally, it generates 12 floating particles with randomized sizes, positions, durations, and delays to create a dynamic holographic effect. The container applies an "active" class when generating to trigger additional visual effects.

The status overlay shows:
- A label "System Status"
- A pulsing dot that turns green when listening
- A highlighted status text reflecting capture, generation, or idle states

These visuals provide immediate feedback on system activity without requiring users to scan multiple panels.

**Section sources**
- [AssistantCore.tsx](file://src/components/AssistantCore.tsx#L4-L65)
- [AssistantCore.css](file://src/styles/AssistantCore.css#L1-L255)

## Architecture Overview
AssistantCore participates in a reactive system orchestrated by App.tsx. The flow below illustrates how user actions and system events propagate through the UI and services:

```mermaid
sequenceDiagram
participant User as "User"
participant App as "App.tsx"
participant Overlay as "OverlayContainer.tsx"
participant Core as "AssistantCore.tsx"
participant HookAI as "useAIResponse.ts"
participant HookAudio as "useAudioCapture.ts"
participant HookFollow as "useFollowUps.ts"
participant Service as "AudioCaptureService.ts"
participant IPC as "Electron IPC (main.ts)"
User->>App : Start capture / Stop capture
App->>HookAudio : startCapture(sourceId, includeMic)
HookAudio->>Service : startCapture()
Service-->>HookAudio : capture-started event
HookAudio-->>App : isCapturing=true, analyserNode
App->>Overlay : Pass isCapturing, isListening
Overlay->>Core : Render with statusText based on state
User->>App : Ask question (via speech or OCR)
App->>HookAI : generateAnswer(question)
HookAI->>IPC : generateAnswer(question)
IPC-->>HookAI : onResponseChunk/onResponseComplete
HookAI-->>App : isGenerating=false, currentAnswer/answerHistory
App->>Overlay : Pass isGenerating, currentAnswer
Overlay->>Core : Update statusText to "Solving..."
App->>HookFollow : generateFollowUps(question, answer)
HookFollow->>IPC : generateFollowUps(question, answer)
IPC-->>HookFollow : onFollowUpsComplete/onFollowUpsError
HookFollow-->>App : followUps[]
App->>Overlay : Pass followUps, followUpsGenerating
```

**Diagram sources**
- [App.tsx](file://src/App.tsx#L104-L137)
- [OverlayContainer.tsx](file://src/components/OverlayContainer.tsx#L172-L176)
- [AssistantCore.tsx](file://src/components/AssistantCore.tsx#L27-L61)
- [useAIResponse.ts](file://src/hooks/useAIResponse.ts#L36-L47)
- [useAudioCapture.ts](file://src/hooks/useAudioCapture.ts#L31-L43)
- [useFollowUps.ts](file://src/hooks/useFollowUps.ts#L36-L41)
- [AudioCaptureService.ts](file://src/services/AudioCaptureService.ts#L134-L154)
- [main.ts](file://electron/main.ts#L177-L200)

## Detailed Component Analysis

### AssistantCore Component
AssistantCore is a presentational component responsible for:
- Rendering the holographic orb with animated layers
- Generating floating particle effects using memoized data
- Displaying system status with a pulsing indicator and status text
- Applying an "active" class during AI generation for enhanced visuals

```mermaid
classDiagram
class AssistantCore {
+boolean isGenerating
+boolean isListening
+string statusText
+particles : Particle[]
+render() JSX.Element
}
class Particle {
+number id
+number size
+number left
+number top
+number duration
+number delay
}
AssistantCore --> Particle : "creates 12 particles"
```

**Diagram sources**
- [AssistantCore.tsx](file://src/components/AssistantCore.tsx#L4-L25)

**Section sources**
- [AssistantCore.tsx](file://src/components/AssistantCore.tsx#L10-L65)
- [AssistantCore.css](file://src/styles/AssistantCore.css#L11-L118)

### Status Indicator System
The status indicator provides a compact visual cue for global system activity:
- isActive prop toggles a pulse animation
- The indicator dot pulses when active, signaling either capture or generation

This component complements AssistantCore by offering a secondary status signal in the header area.

**Section sources**
- [StatusIndicator.tsx](file://src/components/StatusIndicator.tsx#L1-L14)

### Follow-Up Chip System
FollowUpChips enables interactive question suggestions:
- Displays a loading state while generating follow-ups
- Shows a labeled list of suggested questions when available
- Triggers onSelect with the chosen question text
- Respects isGenerating to prevent interaction during AI processing

The chips are styled with hover and active states, providing clear affordances for user selection.

**Section sources**
- [FollowUpChips.tsx](file://src/components/FollowUpChips.tsx#L3-L39)
- [followups.css](file://src/styles/followups.css#L1-L52)

### Integration with Overlay System
OverlayContainer composes AssistantCore alongside other panels:
- Passes isGenerating and isListening to AssistantCore
- Sets statusText based on capture and generation states
- Integrates with SessionPanel, AudioControls, AudioVisualizer, AIAnswerPanel, and SettingsPanel
- Coordinates interview mode activation and UI visibility

This arrangement ensures AssistantCore remains centrally visible while other panels handle specialized tasks.

**Section sources**
- [OverlayContainer.tsx](file://src/components/OverlayContainer.tsx#L172-L176)

### Props Interface and Event Handling Patterns
AssistantCore props:
- isGenerating: Boolean controlling active state visuals
- isListening: Boolean enabling listening pulse indicator
- statusText: String for contextual status messaging

Event handling patterns observed:
- React hooks manage service lifecycles and state transitions
- Electron IPC bridges frontend hooks to backend services
- useEffect subscriptions listen for AI response chunks and completion events
- Callbacks propagate user selections (e.g., follow-up chips) back to App.tsx

**Section sources**
- [AssistantCore.tsx](file://src/components/AssistantCore.tsx#L4-L14)
- [useAIResponse.ts](file://src/hooks/useAIResponse.ts#L10-L34)
- [useFollowUps.ts](file://src/hooks/useFollowUps.ts#L16-L34)

### Visual Feedback Mechanisms
AssistantCore employs layered animations:
- Orb layers rotate independently to simulate depth
- Inner glow pulses to emphasize activity
- Floating particles animate with randomized timing for organic motion
- Status pulse animates when listening for immediate feedback

These animations are defined in AssistantCore.css and triggered by component state and props.

**Section sources**
- [AssistantCore.css](file://src/styles/AssistantCore.css#L20-L118)

### User Interaction Patterns
Users interact with AssistantCore indirectly:
- Starting/stopping audio capture updates isCapturing and triggers listening state
- Initiating AI generation sets isGenerating and updates statusText to "Solving..."
- Selecting follow-up chips triggers new AI generations
- Interview mode toggles minimal UI while maintaining core functionality

**Section sources**
- [App.tsx](file://src/App.tsx#L144-L174)
- [OverlayContainer.tsx](file://src/components/OverlayContainer.tsx#L179-L193)

### Reactivity to System State Changes
AssistantCore reacts to state changes through:
- isGenerating: Applies "active" class to container for enhanced visuals
- isListening: Toggles listening pulse on the status indicator
- statusText: Dynamically reflects capture, generation, or idle states

These props are supplied by OverlayContainer, which derives values from React hooks managing audio capture, speech recognition, and AI response lifecycle.

**Section sources**
- [OverlayContainer.tsx](file://src/components/OverlayContainer.tsx#L172-L176)
- [AssistantCore.tsx](file://src/components/AssistantCore.tsx#L28-L59)

## Dependency Analysis
AssistantCore depends on:
- OverlayContainer for prop injection
- React.memoization for particle generation
- CSS animations for visual feedback

Integration points:
- App.tsx orchestrates state and passes props to OverlayContainer
- useAudioCapture and useAIResponse provide state signals
- Electron IPC main process handles AI and audio operations

```mermaid
graph LR
App["App.tsx"] --> Overlay["OverlayContainer.tsx"]
Overlay --> AssistantCore["AssistantCore.tsx"]
Overlay --> StatusIndicator["StatusIndicator.tsx"]
Overlay --> FollowUpChips["FollowUpChips.tsx"]
App --> useAudioCapture["useAudioCapture.ts"]
App --> useAIResponse["useAIResponse.ts"]
App --> useFollowUps["useFollowUps.ts"]
useAudioCapture --> AudioService["AudioCaptureService.ts"]
useAIResponse --> IPC["Electron IPC (main.ts)"]
useFollowUps --> IPC
```

**Diagram sources**
- [App.tsx](file://src/App.tsx#L15-L258)
- [OverlayContainer.tsx](file://src/components/OverlayContainer.tsx#L83-L282)
- [AssistantCore.tsx](file://src/components/AssistantCore.tsx#L10-L65)
- [useAudioCapture.ts](file://src/hooks/useAudioCapture.ts#L4-L53)
- [useAIResponse.ts](file://src/hooks/useAIResponse.ts#L4-L67)
- [useFollowUps.ts](file://src/hooks/useFollowUps.ts#L11-L55)
- [AudioCaptureService.ts](file://src/services/AudioCaptureService.ts#L13-L196)
- [main.ts](file://electron/main.ts#L124-L200)

**Section sources**
- [App.tsx](file://src/App.tsx#L15-L258)
- [OverlayContainer.tsx](file://src/components/OverlayContainer.tsx#L83-L282)
- [AssistantCore.tsx](file://src/components/AssistantCore.tsx#L10-L65)

## Performance Considerations
- Particle generation uses useMemo to avoid recalculating particle arrays on every render, reducing layout thrash.
- CSS animations are GPU-accelerated, minimizing JavaScript overhead.
- Status indicators rely on simple class toggling rather than heavy computations.
- Audio capture service manages analyser nodes and stream cleanup to prevent memory leaks.
- IPC handlers in the main process buffer transcripts and manage session data efficiently.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- No audio capture: Verify microphone permissions and device selection. Check useAudioCapture hook for error propagation and AudioCaptureService listener emissions.
- AI generation failures: Inspect useAIResponse error handling and Electron IPC error callbacks. Confirm API key validity and network connectivity.
- Follow-up suggestions not appearing: Ensure useFollowUps listeners are registered and that generateFollowUps is invoked after receiving an AI answer.
- Status indicator not pulsing: Confirm isListening prop is correctly passed from OverlayContainer and that StatusIndicator receives the isActive prop.

**Section sources**
- [useAudioCapture.ts](file://src/hooks/useAudioCapture.ts#L9-L29)
- [AudioCaptureService.ts](file://src/services/AudioCaptureService.ts#L26-L36)
- [useAIResponse.ts](file://src/hooks/useAIResponse.ts#L21-L34)
- [useFollowUps.ts](file://src/hooks/useFollowUps.ts#L16-L34)
- [StatusIndicator.tsx](file://src/components/StatusIndicator.tsx#L5-L13)

## Conclusion
AssistantCore consolidates the Interview Copilot's visual identity and system state feedback into a cohesive, reactive hub. By coordinating with audio capture, AI generation, and follow-up suggestion systems, it provides immediate, intuitive feedback while maintaining a clean, immersive interface. Its integration with OverlayContainer and React hooks ensures seamless operation across capture, generation, and idle states, supporting efficient user workflows and clear system awareness.