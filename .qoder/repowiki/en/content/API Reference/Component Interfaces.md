# Component Interfaces

<cite>
**Referenced Files in This Document**
- [AIAnswerPanel.tsx](file://src/components/AIAnswerPanel.tsx)
- [AssistantCore.tsx](file://src/components/AssistantCore.tsx)
- [AudioControls.tsx](file://src/components/AudioControls.tsx)
- [AudioVisualizer.tsx](file://src/components/AudioVisualizer.tsx)
- [ContextPanel.tsx](file://src/components/ContextPanel.tsx)
- [FollowUpChips.tsx](file://src/components/FollowUpChips.tsx)
- [GlassPanel.tsx](file://src/components/GlassPanel.tsx)
- [HotkeyHint.tsx](file://src/components/HotkeyHint.tsx)
- [OCRStatus.tsx](file://src/components/OCRStatus.tsx)
- [OverlayContainer.tsx](file://src/components/OverlayContainer.tsx)
- [SessionListPanel.tsx](file://src/components/SessionListPanel.tsx)
- [ai.d.ts](file://src/types/ai.d.ts)
- [audio.d.ts](file://src/types/audio.d.ts)
- [session.d.ts](file://src/types/session.d.ts)
- [electron.d.ts](file://src/types/electron.d.ts)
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
This document describes the React component interfaces for Interview Copilot, focusing on TypeScript prop interfaces, state types, event handlers, callbacks, lifecycle methods, styling and theme integration, accessibility attributes, and testing interfaces. It also covers composition patterns, prop drilling scenarios, and ref forwarding usage.

## Project Structure
The components are organized under src/components with associated TypeScript type definitions under src/types. Styles are located under src/styles. The central orchestrator is OverlayContainer, which composes multiple panels and controls.

```mermaid
graph TB
subgraph "Components"
OC["OverlayContainer.tsx"]
AC["AssistantCore.tsx"]
AP["AIAnswerPanel.tsx"]
CP["ContextPanel.tsx"]
AU["AudioControls.tsx"]
AV["AudioVisualizer.tsx"]
FP["FollowUpChips.tsx"]
SL["SessionListPanel.tsx"]
HP["HotkeyHint.tsx"]
OS["OCRStatus.tsx"]
GP["GlassPanel.tsx"]
end
subgraph "Types"
T_AI["ai.d.ts"]
T_AUDIO["audio.d.ts"]
T_SESS["session.d.ts"]
T_ELECTRON["electron.d.ts"]
end
OC --> AC
OC --> AP
OC --> CP
OC --> AU
OC --> AV
OC --> FP
OC --> SL
OC --> HP
OC --> OS
OC --> GP
AP --> FP
AU --> T_AUDIO
AP --> T_AI
CP --> T_AI
SL --> T_SESS
OC --> T_AI
OC --> T_AUDIO
OC --> T_SESS
OC --> T_ELECTRON
```

**Diagram sources**
- [OverlayContainer.tsx](file://src/components/OverlayContainer.tsx#L21-L81)
- [AssistantCore.tsx](file://src/components/AssistantCore.tsx#L4-L8)
- [AIAnswerPanel.tsx](file://src/components/AIAnswerPanel.tsx#L5-L13)
- [ContextPanel.tsx](file://src/components/ContextPanel.tsx#L3-L9)
- [AudioControls.tsx](file://src/components/AudioControls.tsx#L4-L9)
- [AudioVisualizer.tsx](file://src/components/AudioVisualizer.tsx#L3-L6)
- [FollowUpChips.tsx](file://src/components/FollowUpChips.tsx#L3-L7)
- [SessionListPanel.tsx](file://src/components/SessionListPanel.tsx#L5-L12)
- [HotkeyHint.tsx](file://src/components/HotkeyHint.tsx#L3-L5)
- [OCRStatus.tsx](file://src/components/OCRStatus.tsx#L3-L7)
- [GlassPanel.tsx](file://src/components/GlassPanel.tsx#L3-L6)
- [ai.d.ts](file://src/types/ai.d.ts#L1-L55)
- [audio.d.ts](file://src/types/audio.d.ts#L1-L70)
- [session.d.ts](file://src/types/session.d.ts#L1-L30)
- [electron.d.ts](file://src/types/electron.d.ts#L1-L91)

**Section sources**
- [OverlayContainer.tsx](file://src/components/OverlayContainer.tsx#L1-L285)
- [ai.d.ts](file://src/types/ai.d.ts#L1-L55)
- [audio.d.ts](file://src/types/audio.d.ts#L1-L70)
- [session.d.ts](file://src/types/session.d.ts#L1-L30)
- [electron.d.ts](file://src/types/electron.d.ts#L1-L91)

## Core Components
This section enumerates the primary component interfaces and their roles.

- OverlayContainer
  - Purpose: Top-level container orchestrating all UI panels and passing props down to child components.
  - Key props: Visibility flags, audio capture callbacks, analyser node, transcript data, AI answer state, context summary, settings, follow-ups, OCR state, session state, and interview mode toggle.
  - Composition pattern: Renders multiple panels inside GlassPanel wrappers; conditionally renders playback mode overlay.

- AssistantCore
  - Purpose: Visual assistant core with animated holographic orb and status overlay.
  - Props: isGenerating, isListening, statusText.

- AIAnswerPanel
  - Purpose: Displays AI answers, follow-ups, and answer history.
  - Props: isGenerating, currentAnswer, answerHistory[], error, followUps[], followUpsGenerating, onFollowUpSelect(question: string): void.

- ContextPanel
  - Purpose: Manages resume and job description uploads and displays a summary.
  - Props: contextSummary(ContextSummary), isLoading, onUploadResume(), onUploadJobDescription(), onClearContext().

- AudioControls
  - Purpose: Selects audio source, toggles microphone inclusion, starts/stops capture, and shows errors.
  - Props: onStartCapture(sourceId: string, includeMic: boolean): void, onStopCapture(): void, isCapturing: boolean, error: Error | null.

- AudioVisualizer
  - Purpose: Draws real-time waveform using Canvas.
  - Props: analyserNode: AnalyserNode | null, isActive: boolean.

- FollowUpChips
  - Purpose: Renders follow-up suggestions as interactive chips.
  - Props: followUps: string[], onSelect(question: string): void, isGenerating?: boolean.

- SessionListPanel
  - Purpose: Lists, renames, deletes, and loads past sessions.
  - Props: sessions: SessionMetadata[], isLoading: boolean, onLoadSession(id: string): void, onDeleteSession(id: string): Promise<boolean>, onRenameSession(id: string, newName: string): Promise<boolean>, onRefresh(): void.

- HotkeyHint
  - Purpose: Displays keyboard shortcut hints with fade-out behavior.
  - Props: isVisible: boolean.

- OCRStatus
  - Purpose: Indicates OCR selection, processing, and error states.
  - Props: isSelecting: boolean, isProcessing: boolean, error: string | null.

- GlassPanel
  - Purpose: Wrapper for glassmorphism styling.
  - Props: children: ReactNode, className?: string.

**Section sources**
- [OverlayContainer.tsx](file://src/components/OverlayContainer.tsx#L21-L81)
- [AssistantCore.tsx](file://src/components/AssistantCore.tsx#L4-L8)
- [AIAnswerPanel.tsx](file://src/components/AIAnswerPanel.tsx#L5-L13)
- [ContextPanel.tsx](file://src/components/ContextPanel.tsx#L3-L9)
- [AudioControls.tsx](file://src/components/AudioControls.tsx#L4-L9)
- [AudioVisualizer.tsx](file://src/components/AudioVisualizer.tsx#L3-L6)
- [FollowUpChips.tsx](file://src/components/FollowUpChips.tsx#L3-L7)
- [SessionListPanel.tsx](file://src/components/SessionListPanel.tsx#L5-L12)
- [HotkeyHint.tsx](file://src/components/HotkeyHint.tsx#L3-L5)
- [OCRStatus.tsx](file://src/components/OCRStatus.tsx#L3-L7)
- [GlassPanel.tsx](file://src/components/GlassPanel.tsx#L3-L6)

## Architecture Overview
OverlayContainer composes all major panels and passes state and callbacks via props. Child components receive typed props from ai.d.ts, audio.d.ts, session.d.ts, and electron.d.ts.

```mermaid
sequenceDiagram
participant App as "App"
participant OC as "OverlayContainer"
participant AU as "AudioControls"
participant AV as "AudioVisualizer"
participant AP as "AIAnswerPanel"
participant CP as "ContextPanel"
participant SL as "SessionListPanel"
App->>OC : Render with props
OC->>AU : Pass capture callbacks and state
AU-->>OC : onStartCapture/onStopCapture
OC->>AV : Pass analyserNode and isActive
OC->>AP : Pass AI state and follow-ups
OC->>CP : Pass context summary and actions
OC->>SL : Pass sessions and actions
AP-->>OC : onFollowUpSelect(question)
CP-->>OC : onUploadResume/onUploadJobDescription/onClearContext
AU-->>OC : error (if any)
```

**Diagram sources**
- [OverlayContainer.tsx](file://src/components/OverlayContainer.tsx#L83-L143)
- [AudioControls.tsx](file://src/components/AudioControls.tsx#L11-L42)
- [AudioVisualizer.tsx](file://src/components/AudioVisualizer.tsx#L8-L74)
- [AIAnswerPanel.tsx](file://src/components/AIAnswerPanel.tsx#L15-L31)
- [ContextPanel.tsx](file://src/components/ContextPanel.tsx#L11-L17)
- [SessionListPanel.tsx](file://src/components/SessionListPanel.tsx#L40-L64)

## Detailed Component Analysis

### OverlayContainer
- Props interface highlights:
  - Visibility and capture flags
  - Electron API callbacks and listeners
  - Transcript and audio pipeline props
  - AI answer and follow-up props
  - Context summary and actions
  - Settings configuration and language
  - OCR state
  - Session lifecycle and playback
  - Interview mode toggle

- Composition patterns:
  - Conditional rendering for playback mode
  - Wrapping panels in GlassPanel for consistent styling
  - Passing derived statusText to AssistantCore

- Prop drilling:
  - Many props passed down to child components; consider extracting shared contexts for large-scale maintainability.

- Lifecycle:
  - Uses React functional component with no lifecycle methods.

- Ref forwarding:
  - No refs forwarded; relies on internal refs in child components.

- Accessibility:
  - Uses semantic labels and buttons; ensure ARIA attributes if adding dynamic focus management.

- Styling and theme:
  - Uses CSS classes and a shared glass panel wrapper; integrate theme tokens via CSS variables if needed.

- Testing:
  - Mock Electron API and pass stubbed props to simulate all states.

**Section sources**
- [OverlayContainer.tsx](file://src/components/OverlayContainer.tsx#L21-L81)
- [OverlayContainer.tsx](file://src/components/OverlayContainer.tsx#L83-L143)

### AssistantCore
- Props:
  - isGenerating: boolean
  - isListening: boolean
  - statusText: string

- Rendering:
  - Generates floating particle positions via useMemo
  - Conditionally applies active class based on generation state

- Styling:
  - Uses AssistantCore.css for orbital and glow effects

- Accessibility:
  - Static status display; consider live region updates if status text changes frequently.

**Section sources**
- [AssistantCore.tsx](file://src/components/AssistantCore.tsx#L4-L8)
- [AssistantCore.tsx](file://src/components/AssistantCore.tsx#L16-L25)

### AIAnswerPanel
- Props:
  - isGenerating: boolean
  - currentAnswer: string
  - answerHistory: AIAnswer[]
  - error: string | null
  - followUps: string[]
  - followUpsGenerating: boolean
  - onFollowUpSelect: (question: string) => void

- State and effects:
  - Uses useRef for content scroll container
  - useEffect to auto-scroll to bottom when content changes

- Rendering logic:
  - Empty state when not generating, no last answer, and no error
  - Header with label and generation badge
  - Content area with error display, question/answer exchange, and follow-ups
  - Previous answers history preview

- Accessibility:
  - Uses labels and badges; ensure sufficient contrast and readable line spacing.

**Section sources**
- [AIAnswerPanel.tsx](file://src/components/AIAnswerPanel.tsx#L5-L13)
- [AIAnswerPanel.tsx](file://src/components/AIAnswerPanel.tsx#L15-L31)
- [AIAnswerPanel.tsx](file://src/components/AIAnswerPanel.tsx#L35-L44)
- [AIAnswerPanel.tsx](file://src/components/AIAnswerPanel.tsx#L46-L126)

### ContextPanel
- Props:
  - contextSummary: ContextSummary
  - isLoading: boolean
  - onUploadResume(): void
  - onUploadJobDescription(): void
  - onClearContext(): void

- Rendering:
  - Upload zones for resume and job description with visual feedback
  - Summary block for candidate name, job title, and skills
  - Hint text when no context is present

- Accessibility:
  - Buttons with icons; ensure alt text for icons and visible focus indicators.

**Section sources**
- [ContextPanel.tsx](file://src/components/ContextPanel.tsx#L3-L9)
- [ContextPanel.tsx](file://src/components/ContextPanel.tsx#L11-L17)
- [ContextPanel.tsx](file://src/components/ContextPanel.tsx#L20-L108)

### AudioControls
- Props:
  - onStartCapture: (sourceId: string, includeMic: boolean) => void
  - onStopCapture: () => void
  - isCapturing: boolean
  - error: Error | null

- State:
  - sources: AudioSourceMetadata[]
  - selectedSource: string
  - includeMic: boolean
  - isLoading: boolean

- Effects and handlers:
  - Loads audio sources on mount
  - Handles start/stop toggle
  - Enables/disables controls based on capture state

- Accessibility:
  - Proper labels for select and checkbox; ensure keyboard operability.

**Section sources**
- [AudioControls.tsx](file://src/components/AudioControls.tsx#L4-L9)
- [AudioControls.tsx](file://src/components/AudioControls.tsx#L11-L34)
- [AudioControls.tsx](file://src/components/AudioControls.tsx#L36-L42)

### AudioVisualizer
- Props:
  - analyserNode: AnalyserNode | null
  - isActive: boolean

- State and effects:
  - Uses useRef for canvas and animation frame
  - Draws waveform when analyserNode is available and component is active
  - Clears canvas when inactive

- Styling:
  - Canvas-based drawing with shadow effects

**Section sources**
- [AudioVisualizer.tsx](file://src/components/AudioVisualizer.tsx#L3-L6)
- [AudioVisualizer.tsx](file://src/components/AudioVisualizer.tsx#L8-L74)

### FollowUpChips
- Props:
  - followUps: string[]
  - onSelect: (question: string) => void
  - isGenerating?: boolean

- Rendering:
  - Loading state when generating
  - Chips list with truncated titles and tooltips

**Section sources**
- [FollowUpChips.tsx](file://src/components/FollowUpChips.tsx#L3-L7)
- [FollowUpChips.tsx](file://src/components/FollowUpChips.tsx#L9-L38)

### SessionListPanel
- Props:
  - sessions: SessionMetadata[]
  - isLoading: boolean
  - onLoadSession: (id: string) => void
  - onDeleteSession: (id: string) => Promise<boolean>
  - onRenameSession: (id: string, newName: string) => Promise<boolean>
  - onRefresh: () => void

- State:
  - isExpanded: boolean
  - editingId: string | null
  - editName: string
  - confirmDeleteId: string | null

- Rendering:
  - Collapsible list with rename/edit/delete actions
  - Formatting helpers for dates and durations

**Section sources**
- [SessionListPanel.tsx](file://src/components/SessionListPanel.tsx#L5-L12)
- [SessionListPanel.tsx](file://src/components/SessionListPanel.tsx#L40-L64)
- [SessionListPanel.tsx](file://src/components/SessionListPanel.tsx#L14-L38)

### HotkeyHint
- Props:
  - isVisible: boolean

- Behavior:
  - Fades out after visibility timeout

**Section sources**
- [HotkeyHint.tsx](file://src/components/HotkeyHint.tsx#L3-L5)
- [HotkeyHint.tsx](file://src/components/HotkeyHint.tsx#L7-L18)

### OCRStatus
- Props:
  - isSelecting: boolean
  - isProcessing: boolean
  - error: string | null

- Rendering:
  - Conditional status items for selecting, processing, and error

**Section sources**
- [OCRStatus.tsx](file://src/components/OCRStatus.tsx#L3-L7)
- [OCRStatus.tsx](file://src/components/OCRStatus.tsx#L9-L35)

### GlassPanel
- Props:
  - children: ReactNode
  - className?: string

- Purpose:
  - Provides consistent glassmorphism styling wrapper

**Section sources**
- [GlassPanel.tsx](file://src/components/GlassPanel.tsx#L3-L6)
- [GlassPanel.tsx](file://src/components/GlassPanel.tsx#L8-L14)

## Dependency Analysis
- Type dependencies:
  - ai.d.ts defines AIAnswer, ContextSummary, and related structures used by AIAnswerPanel, ContextPanel, and Electron API.
  - audio.d.ts defines AudioSourceMetadata, TranscriptEntry, and speech recognition types used by AudioControls and AudioVisualizer.
  - session.d.ts defines InterviewSession and SessionMetadata used by SessionListPanel and OverlayContainer.
  - electron.d.ts defines ElectronAPI surface used by OverlayContainer and child components via window.electronAPI.

- Component coupling:
  - OverlayContainer tightly couples many features; consider splitting into smaller containers or using React Context for shared state.

```mermaid
graph LR
OC["OverlayContainer.tsx"] --> AP["AIAnswerPanel.tsx"]
OC --> CP["ContextPanel.tsx"]
OC --> AU["AudioControls.tsx"]
OC --> AV["AudioVisualizer.tsx"]
OC --> SL["SessionListPanel.tsx"]
AP --> FP["FollowUpChips.tsx"]
OC --> GP["GlassPanel.tsx"]
AP --> T_AI["ai.d.ts"]
CP --> T_AI
AU --> T_AUDIO
AV --> T_AUDIO
SL --> T_SESS
OC --> T_AI
OC --> T_AUDIO
OC --> T_SESS
OC --> T_ELECTRON
```

**Diagram sources**
- [OverlayContainer.tsx](file://src/components/OverlayContainer.tsx#L1-L20)
- [AIAnswerPanel.tsx](file://src/components/AIAnswerPanel.tsx#L1-L3)
- [ContextPanel.tsx](file://src/components/ContextPanel.tsx#L1)
- [AudioControls.tsx](file://src/components/AudioControls.tsx#L1-L2)
- [AudioVisualizer.tsx](file://src/components/AudioVisualizer.tsx#L1)
- [SessionListPanel.tsx](file://src/components/SessionListPanel.tsx#L1-L2)
- [FollowUpChips.tsx](file://src/components/FollowUpChips.tsx#L1)
- [GlassPanel.tsx](file://src/components/GlassPanel.tsx#L1)
- [ai.d.ts](file://src/types/ai.d.ts#L1-L55)
- [audio.d.ts](file://src/types/audio.d.ts#L1-L70)
- [session.d.ts](file://src/types/session.d.ts#L1-L30)
- [electron.d.ts](file://src/types/electron.d.ts#L1-L91)

**Section sources**
- [OverlayContainer.tsx](file://src/components/OverlayContainer.tsx#L1-L20)
- [ai.d.ts](file://src/types/ai.d.ts#L1-L55)
- [audio.d.ts](file://src/types/audio.d.ts#L1-L70)
- [session.d.ts](file://src/types/session.d.ts#L1-L30)
- [electron.d.ts](file://src/types/electron.d.ts#L1-L91)

## Performance Considerations
- Memoization:
  - AssistantCore uses useMemo for particle generation to avoid recomputation.
- Rendering:
  - AIAnswerPanel limits history previews to reduce DOM size.
  - AudioVisualizer clears canvas efficiently and cancels animation frames on unmount.
- State updates:
  - OverlayContainer props should be memoized upstream to prevent unnecessary re-renders of child components.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
- Audio capture issues:
  - Check error prop in AudioControls and handle user feedback.
  - Verify analyserNode availability before rendering AudioVisualizer.
- AI answer streaming:
  - Monitor isGenerating and currentAnswer to detect partial updates.
  - Use error prop to surface AI errors.
- Session management:
  - Confirm session lifecycle callbacks resolve promises as expected.
- OCR:
  - Use OCRStatus to reflect selection, processing, and error states.

**Section sources**
- [AudioControls.tsx](file://src/components/AudioControls.tsx#L104-L108)
- [AudioVisualizer.tsx](file://src/components/AudioVisualizer.tsx#L12-L23)
- [AIAnswerPanel.tsx](file://src/components/AIAnswerPanel.tsx#L58-L64)
- [OCRStatus.tsx](file://src/components/OCRStatus.tsx#L9-L35)

## Conclusion
Interview Copilot’s component interfaces are strongly typed and composed around a central OverlayContainer. Props are well-defined across ai.d.ts, audio.d.ts, session.d.ts, and electron.d.ts. Consider introducing React Context for shared state and further modularizing OverlayContainer to reduce prop drilling.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### TypeScript Interfaces Summary

- AIAnswerPanelProps
  - isGenerating: boolean
  - currentAnswer: string
  - answerHistory: AIAnswer[]
  - error: string | null
  - followUps: string[]
  - followUpsGenerating: boolean
  - onFollowUpSelect: (question: string) => void

- AssistantCoreProps
  - isGenerating: boolean
  - isListening: boolean
  - statusText: string

- AudioControlsProps
  - onStartCapture: (sourceId: string, includeMic: boolean) => void
  - onStopCapture: () => void
  - isCapturing: boolean
  - error: Error | null

- AudioVisualizerProps
  - analyserNode: AnalyserNode | null
  - isActive: boolean

- ContextPanelProps
  - contextSummary: ContextSummary
  - isLoading: boolean
  - onUploadResume: () => void
  - onUploadJobDescription: () => void
  - onClearContext: () => void

- FollowUpChipsProps
  - followUps: string[]
  - onSelect: (question: string) => void
  - isGenerating?: boolean

- SessionListPanelProps
  - sessions: SessionMetadata[]
  - isLoading: boolean
  - onLoadSession: (id: string) => void
  - onDeleteSession: (id: string) => Promise<boolean>
  - onRenameSession: (id: string, newName: string) => Promise<boolean>
  - onRefresh: () => void

- HotkeyHintProps
  - isVisible: boolean

- OCRStatusProps
  - isSelecting: boolean
  - isProcessing: boolean
  - error: string | null

- GlassPanelProps
  - children: ReactNode
  - className?: string

- OverlayContainerProps (high level)
  - Visibility and capture flags
  - Electron API callbacks and listeners
  - Transcript and audio pipeline props
  - AI answer and follow-up props
  - Context summary and actions
  - Settings configuration and language
  - OCR state
  - Session lifecycle and playback
  - Interview mode toggle

- Types used
  - AIAnswer, ContextSummary, ConversationEntry, ResumeData, JobDescriptionData, ApiKeyStatus from ai.d.ts
  - TranscriptEntry, AudioSourceMetadata from audio.d.ts
  - InterviewSession, SessionMetadata from session.d.ts
  - ElectronAPI surface from electron.d.ts

**Section sources**
- [AIAnswerPanel.tsx](file://src/components/AIAnswerPanel.tsx#L5-L13)
- [AssistantCore.tsx](file://src/components/AssistantCore.tsx#L4-L8)
- [AudioControls.tsx](file://src/components/AudioControls.tsx#L4-L9)
- [AudioVisualizer.tsx](file://src/components/AudioVisualizer.tsx#L3-L6)
- [ContextPanel.tsx](file://src/components/ContextPanel.tsx#L3-L9)
- [FollowUpChips.tsx](file://src/components/FollowUpChips.tsx#L3-L7)
- [SessionListPanel.tsx](file://src/components/SessionListPanel.tsx#L5-L12)
- [HotkeyHint.tsx](file://src/components/HotkeyHint.tsx#L3-L5)
- [OCRStatus.tsx](file://src/components/OCRStatus.tsx#L3-L7)
- [GlassPanel.tsx](file://src/components/GlassPanel.tsx#L3-L6)
- [OverlayContainer.tsx](file://src/components/OverlayContainer.tsx#L21-L81)
- [ai.d.ts](file://src/types/ai.d.ts#L1-L55)
- [audio.d.ts](file://src/types/audio.d.ts#L1-L70)
- [session.d.ts](file://src/types/session.d.ts#L1-L30)
- [electron.d.ts](file://src/types/electron.d.ts#L1-L91)

### Accessibility and ARIA Attributes
- Recommended additions:
  - Live regions for statusText in AssistantCore
  - aria-live and role="status" for dynamic status areas
  - Proper aria-labels for buttons and form controls
  - Focus management for modals and overlays

[No sources needed since this section provides general guidance]

### Testing Interfaces and Mock Implementations
- Mock Electron API:
  - Stub window.electronAPI methods to simulate audio sources, AI responses, OCR events, and session operations
- Unit tests:
  - Test rendering with empty/loading states
  - Simulate user interactions (clicks, selections)
  - Verify prop-driven behavior (e.g., follow-ups, context uploads)
- Example patterns:
  - Wrap components with GlassPanel for consistent styling in tests
  - Use fake timers for HotkeyHint fade-out behavior

[No sources needed since this section provides general guidance]