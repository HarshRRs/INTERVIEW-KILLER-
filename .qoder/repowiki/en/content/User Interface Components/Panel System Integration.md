# Panel System Integration

<cite>
**Referenced Files in This Document**
- [OverlayContainer.tsx](file://src/components/OverlayContainer.tsx)
- [GlassPanel.tsx](file://src/components/GlassPanel.tsx)
- [SessionPanel.tsx](file://src/components/SessionPanel.tsx)
- [ContextPanel.tsx](file://src/components/ContextPanel.tsx)
- [SettingsPanel.tsx](file://src/components/SettingsPanel.tsx)
- [AudioControls.tsx](file://src/components/AudioControls.tsx)
- [AudioVisualizer.tsx](file://src/components/AudioVisualizer.tsx)
- [TranscriptDisplay.tsx](file://src/components/TranscriptDisplay.tsx)
- [AIAnswerPanel.tsx](file://src/components/AIAnswerPanel.tsx)
- [SessionListPanel.tsx](file://src/components/SessionListPanel.tsx)
- [SessionPlayback.tsx](file://src/components/SessionPlayback.tsx)
- [FollowUpChips.tsx](file://src/components/FollowUpChips.tsx)
- [App.tsx](file://src/App.tsx)
- [useSession.ts](file://src/hooks/useSession.ts)
- [useSettings.ts](file://src/hooks/useSettings.ts)
- [session.css](file://src/styles/session.css)
- [session.d.ts](file://src/types/session.d.ts)
- [ai.d.ts](file://src/types/ai.d.ts)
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
This document explains the panel system integration and component hierarchy used to build the overlay UI. It focuses on how individual panels—SessionPanel, ContextPanel, SettingsPanel, AudioControls, TranscriptDisplay, AIAnswerPanel, SessionListPanel, SessionPlayback, and others—integrate with the overlay container. It documents prop interfaces, event handling patterns, state synchronization, positioning and spacing, responsive layout management, visibility controls, activation states, user interaction patterns, inter-component communication, and accessibility considerations.

## Project Structure
The overlay UI is composed of a single container that composes multiple glass-morphism-styled panels. Panels are organized in a logical order and grouped visually using a shared wrapper. Some panels are mutually exclusive (e.g., SessionPlayback overlays the entire container), while others are layered and positioned around the main content.

```mermaid
graph TB
subgraph "Overlay Container"
OC["OverlayContainer"]
SP["SessionPanel"]
CLP["ContextPanel"]
STP["SettingsPanel"]
AC["AudioControls"]
AV["AudioVisualizer"]
TD["TranscriptDisplay"]
AAP["AIAnswerPanel"]
SLP["SessionListPanel"]
SPL["SessionPlayback"]
end
GP["GlassPanel"] -.wraps.-> SP
GP -.wraps.-> CLP
GP -.wraps.-> STP
GP -.wraps.-> AC
GP -.wraps.-> AV
GP -.wraps.-> TD
GP -.wraps.-> AAP
OC --> SP
OC --> CLP
OC --> STP
OC --> AC
OC --> AV
OC --> TD
OC --> AAP
OC --> SLP
OC --> SPL
```

**Diagram sources**
- [OverlayContainer.tsx](file://src/components/OverlayContainer.tsx#L144-L281)
- [GlassPanel.tsx](file://src/components/GlassPanel.tsx#L8-L13)

**Section sources**
- [OverlayContainer.tsx](file://src/components/OverlayContainer.tsx#L1-L285)

## Core Components
- OverlayContainer: Central orchestrator that wires together all panels and passes down props and callbacks. It conditionally renders SessionPlayback and manages interview mode affordances.
- GlassPanel: A lightweight wrapper that applies a glassmorphic backdrop and optional extra classes to child panels.
- SessionPanel: Manages session lifecycle (start, stop, save, discard) and displays recording state and timer.
- ContextPanel: Handles resume/job description uploads and displays a summary of parsed context.
- SettingsPanel: Manages API key configuration, language selection, and validation feedback.
- AudioControls: Enumerates audio sources, toggles microphone inclusion, and starts/stops capture.
- AudioVisualizer: Renders a live waveform visualization using Web Audio analyser data.
- TranscriptDisplay: Shows finalized and interim transcripts with auto-scroll and timestamps.
- AIAnswerPanel: Displays generated answers, follow-up suggestions, and history.
- SessionListPanel: Lists past sessions, supports rename/delete, and lazy loading.
- SessionPlayback: Full-screen playback of a selected session with transcript and Q&A.
- FollowUpChips: Renders suggested follow-up questions after an answer completes.

**Section sources**
- [OverlayContainer.tsx](file://src/components/OverlayContainer.tsx#L21-L81)
- [GlassPanel.tsx](file://src/components/GlassPanel.tsx#L3-L6)
- [SessionPanel.tsx](file://src/components/SessionPanel.tsx#L4-L11)
- [ContextPanel.tsx](file://src/components/ContextPanel.tsx#L3-L9)
- [SettingsPanel.tsx](file://src/components/SettingsPanel.tsx#L4-L14)
- [AudioControls.tsx](file://src/components/AudioControls.tsx#L4-L9)
- [AudioVisualizer.tsx](file://src/components/AudioVisualizer.tsx#L3-L6)
- [TranscriptDisplay.tsx](file://src/components/TranscriptDisplay.tsx#L4-L9)
- [AIAnswerPanel.tsx](file://src/components/AIAnswerPanel.tsx#L5-L13)
- [SessionListPanel.tsx](file://src/components/SessionListPanel.tsx#L5-L12)
- [SessionPlayback.tsx](file://src/components/SessionPlayback.tsx#L5-L9)
- [FollowUpChips.tsx](file://src/components/FollowUpChips.tsx#L3-L7)

## Architecture Overview
The overlay system is driven by the central App component, which aggregates state from multiple hooks and passes it down to OverlayContainer. OverlayContainer composes panels and delegates actions to handlers supplied by App. Panels communicate indirectly via shared props and callbacks, and some panels (like SessionPlayback) temporarily take over the overlay surface.

```mermaid
sequenceDiagram
participant App as "App"
participant OC as "OverlayContainer"
participant SP as "SessionPanel"
participant SLP as "SessionListPanel"
participant CLP as "ContextPanel"
participant STP as "SettingsPanel"
participant AC as "AudioControls"
participant AV as "AudioVisualizer"
participant TD as "TranscriptDisplay"
participant AAP as "AIAnswerPanel"
App->>OC : Pass props and callbacks
OC->>SP : isActive, formattedDuration, onStartSession, onEndSession, onSaveSession, onDiscardSession
OC->>SLP : sessions, isLoading, onLoadSession, onDeleteSession, onRenameSession, onRefresh
OC->>CLP : contextSummary, isLoading, onUploadResume, onUploadJobDescription, onClearContext
OC->>STP : isConfigured, isValid, isLoading, error, onSetApiKey, onClearApiKey, language, onSetLanguage, supportedLanguages
OC->>AC : onStartCapture, onStopCapture, isCapturing, error
OC->>AV : analyserNode, isActive
OC->>TD : transcript, interimTranscript, transcriptBuffer, isListening
OC->>AAP : isGenerating, currentAnswer, answerHistory, error, followUps, followUpsGenerating, onFollowUpSelect
SP-->>OC : onEndSession() -> Promise<{ hasData }>
SLP-->>OC : onLoadSession(id), onDeleteSession(id), onRenameSession(id, name), onRefresh()
CLP-->>OC : onUploadResume(), onUploadJobDescription(), onClearContext()
STP-->>OC : onSetApiKey(key), onClearApiKey(), onSetLanguage(lang)
AC-->>OC : onStartCapture(sourceId, includeMic), onStopCapture()
AAP-->>OC : onFollowUpSelect(question)
```

**Diagram sources**
- [App.tsx](file://src/App.tsx#L192-L252)
- [OverlayContainer.tsx](file://src/components/OverlayContainer.tsx#L161-L270)
- [SessionPanel.tsx](file://src/components/SessionPanel.tsx#L24-L45)
- [SessionListPanel.tsx](file://src/components/SessionListPanel.tsx#L53-L64)
- [ContextPanel.tsx](file://src/components/ContextPanel.tsx#L25-L28)
- [SettingsPanel.tsx](file://src/components/SettingsPanel.tsx#L68-L71)
- [AudioControls.tsx](file://src/components/AudioControls.tsx#L36-L42)
- [AIAnswerPanel.tsx](file://src/components/AIAnswerPanel.tsx#L102-L107)

## Detailed Component Analysis

### OverlayContainer Integration
OverlayContainer acts as the single source of truth for panel composition. It:
- Conditionally renders SessionPlayback when playback mode is active.
- Wraps each panel in GlassPanel for consistent styling.
- Passes props and callbacks to each panel, enabling bidirectional behavior (e.g., saving sessions, uploading context, configuring settings).
- Provides interview mode affordances and status indicators.

```mermaid
flowchart TD
Start(["OverlayContainer render"]) --> CheckPlayback{"isPlaybackMode?"}
CheckPlayback --> |Yes| RenderPlayback["Render SessionPlayback"]
CheckPlayback --> |No| Continue["Render header and panels"]
Continue --> Header["Header: Title, SessionPanel, StatusIndicator"]
Header --> InterviewBtn{"isConfigured && isValid?"}
InterviewBtn --> |Yes| RenderInterviewBtn["Render Interview Mode Button"]
InterviewBtn --> |No| SkipInterview["Skip Interview Button"]
Continue --> ListPanel["SessionListPanel"]
Continue --> ContextPanel["GlassPanel(ContextPanel)"]
Continue --> AudioControls["GlassPanel(AudioControls)"]
Continue --> Visualizer["GlassPanel(AudioVisualizer)"]
Continue --> Transcript["GlassPanel(TranscriptDisplay)"]
Continue --> AI["GlassPanel(AIAnswerPanel)"]
Continue --> Settings["GlassPanel(SettingsPanel)"]
Continue --> Hotkey["HotkeyHint"]
Continue --> OCR["OCRStatus"]
RenderPlayback --> End(["Done"])
RenderInterviewBtn --> Continue
SkipInterview --> Continue
ListPanel --> Continue
ContextPanel --> Continue
AudioControls --> Continue
Visualizer --> Continue
Transcript --> Continue
AI --> Continue
Settings --> Continue
Hotkey --> Continue
OCR --> Continue
Continue --> End
```

**Diagram sources**
- [OverlayContainer.tsx](file://src/components/OverlayContainer.tsx#L144-L281)

**Section sources**
- [OverlayContainer.tsx](file://src/components/OverlayContainer.tsx#L144-L281)

### SessionPanel
Responsibilities:
- Start/stop recording and manage save/discard flows.
- Display recording indicator and formatted duration.
- Manage a save dialog when ending a session with data.

Prop interfaces:
- isActive: boolean
- formattedDuration: string
- onStartSession: () => void
- onEndSession: () => Promise<{ hasData: boolean }>
- onSaveSession: (name?: string) => Promise<boolean>
- onDiscardSession: () => void

Interaction pattern:
- End click triggers onEndSession; depending on result, either opens save dialog or discards.
- Save dialog allows optional naming and confirms save or discard.

**Section sources**
- [SessionPanel.tsx](file://src/components/SessionPanel.tsx#L4-L11)
- [SessionPanel.tsx](file://src/components/SessionPanel.tsx#L24-L45)

### ContextPanel
Responsibilities:
- Upload resume and job description.
- Display a summary of parsed context (candidate name, job title, key skills).
- Clear context when present.

Prop interfaces:
- contextSummary: ContextSummary
- isLoading: boolean
- onUploadResume: () => void
- onUploadJobDescription: () => void
- onClearContext: () => void

**Section sources**
- [ContextPanel.tsx](file://src/components/ContextPanel.tsx#L3-L9)
- [ai.d.ts](file://src/types/ai.d.ts#L41-L49)

### SettingsPanel
Responsibilities:
- Toggle expanded/collapsed settings.
- Configure API key (show/hide, submit, test).
- Clear API key.
- Select response language from supported options.

Prop interfaces:
- isConfigured: boolean
- isValid: boolean
- isLoading: boolean
- error: string | null
- onSetApiKey: (key: string) => Promise<boolean>
- onClearApiKey: () => void
- language: SupportedLanguage
- onSetLanguage: (lang: SupportedLanguage) => void
- supportedLanguages: LanguageConfig[]

**Section sources**
- [SettingsPanel.tsx](file://src/components/SettingsPanel.tsx#L4-L14)
- [ai.d.ts](file://src/types/ai.d.ts#L51-L55)

### AudioControls
Responsibilities:
- Enumerate audio sources via Electron API.
- Allow selecting a source and toggling microphone inclusion.
- Start/stop capture and reflect errors.

Prop interfaces:
- onStartCapture: (sourceId: string, includeMic: boolean) => void
- onStopCapture: () => void
- isCapturing: boolean
- error: Error | null

**Section sources**
- [AudioControls.tsx](file://src/components/AudioControls.tsx#L4-L9)

### AudioVisualizer
Responsibilities:
- Render a live waveform using AnalyserNode data.
- Clear canvas when inactive.

Prop interfaces:
- analyserNode: AnalyserNode | null
- isActive: boolean

**Section sources**
- [AudioVisualizer.tsx](file://src/components/AudioVisualizer.tsx#L3-L6)

### TranscriptDisplay
Responsibilities:
- Display finalized and interim transcripts with timestamps.
- Auto-scroll to bottom on updates.
- Show listening badge when capturing.

Prop interfaces:
- transcript: string
- interimTranscript: string
- transcriptBuffer: TranscriptEntry[]
- isListening: boolean

**Section sources**
- [TranscriptDisplay.tsx](file://src/components/TranscriptDisplay.tsx#L4-L9)

### AIAnswerPanel
Responsibilities:
- Display current answer stream and last answer with history.
- Show follow-up chips after generation completes.
- Render error state and generating badge.

Prop interfaces:
- isGenerating: boolean
- currentAnswer: string
- answerHistory: AIAnswer[]
- error: string | null
- followUps: string[]
- followUpsGenerating: boolean
- onFollowUpSelect: (question: string) => void

**Section sources**
- [AIAnswerPanel.tsx](file://src/components/AIAnswerPanel.tsx#L5-L13)
- [FollowUpChips.tsx](file://src/components/FollowUpChips.tsx#L3-L7)
- [ai.d.ts](file://src/types/ai.d.ts#L1-L6)

### SessionListPanel
Responsibilities:
- Expand/collapse to reveal sessions.
- Load sessions on expand.
- Rename, delete, and open sessions.
- Display metadata (date, duration, question count).

Prop interfaces:
- sessions: SessionMetadata[]
- isLoading: boolean
- onLoadSession: (id: string) => void
- onDeleteSession: (id: string) => Promise<boolean>
- onRenameSession: (id: string, newName: string) => Promise<boolean>
- onRefresh: () => void

**Section sources**
- [SessionListPanel.tsx](file://src/components/SessionListPanel.tsx#L5-L12)
- [session.d.ts](file://src/types/session.d.ts#L22-L29)

### SessionPlayback
Responsibilities:
- Full-screen playback of a selected session.
- Display metadata, filtered transcript, and Q&A.
- Export session to clipboard.

Prop interfaces:
- session: InterviewSession
- onClose: () => void
- onExport: () => Promise<string | null>

**Section sources**
- [SessionPlayback.tsx](file://src/components/SessionPlayback.tsx#L5-L9)
- [session.d.ts](file://src/types/session.d.ts#L10-L19)

### Component Communication and Data Flow
- App aggregates state from hooks and passes it to OverlayContainer.
- OverlayContainer forwards props to panels and receives callbacks for actions.
- Panels trigger side effects via callbacks (e.g., start/stop capture, upload context, configure settings).
- AIAnswerPanel emits onFollowUpSelect to App, which regenerates answers.
- SessionPanel’s end flow triggers save dialog and saves or discards via callbacks.

```mermaid
sequenceDiagram
participant App as "App"
participant OC as "OverlayContainer"
participant AAP as "AIAnswerPanel"
participant SP as "SessionPanel"
App->>OC : Provide props and callbacks
AAP-->>App : onFollowUpSelect(question)
App->>App : generateAnswer(question)
SP-->>OC : onEndSession()
OC-->>SP : Promise<{ hasData }>
SP-->>OC : onSaveSession(name?)
SP-->>OC : onDiscardSession()
```

**Diagram sources**
- [App.tsx](file://src/App.tsx#L139-L142)
- [OverlayContainer.tsx](file://src/components/OverlayContainer.tsx#L161-L168)
- [SessionPanel.tsx](file://src/components/SessionPanel.tsx#L24-L45)

**Section sources**
- [App.tsx](file://src/App.tsx#L139-L142)
- [OverlayContainer.tsx](file://src/components/OverlayContainer.tsx#L161-L168)
- [SessionPanel.tsx](file://src/components/SessionPanel.tsx#L24-L45)

## Dependency Analysis
- OverlayContainer depends on:
  - GlassPanel for consistent styling.
  - Multiple panels for UI composition.
  - Types for props (audio, AI, session, electron).
- Panels depend on:
  - Shared types for data contracts.
  - App-provided callbacks for actions.
  - Internal state for UI interactions (e.g., SettingsPanel form, SessionPanel save dialog).
- Hooks provide cross-cutting concerns:
  - useSession manages session lifecycle and duration.
  - useSettings manages API key and language preferences.

```mermaid
graph LR
App["App.tsx"] --> OC["OverlayContainer.tsx"]
OC --> GP["GlassPanel.tsx"]
OC --> SP["SessionPanel.tsx"]
OC --> CLP["ContextPanel.tsx"]
OC --> STP["SettingsPanel.tsx"]
OC --> AC["AudioControls.tsx"]
OC --> AV["AudioVisualizer.tsx"]
OC --> TD["TranscriptDisplay.tsx"]
OC --> AAP["AIAnswerPanel.tsx"]
OC --> SLP["SessionListPanel.tsx"]
OC --> SPL["SessionPlayback.tsx"]
SP --> useSession["useSession.ts"]
STP --> useSettings["useSettings.ts"]
AAP --> FollowUp["FollowUpChips.tsx"]
CLP --> TypesAI["ai.d.ts"]
SLP --> TypesSession["session.d.ts"]
SPL --> TypesSession
TD --> TypesAudio["audio.d.ts"]
```

**Diagram sources**
- [OverlayContainer.tsx](file://src/components/OverlayContainer.tsx#L1-L20)
- [App.tsx](file://src/App.tsx#L1-L14)
- [useSession.ts](file://src/hooks/useSession.ts#L1-L130)
- [useSettings.ts](file://src/hooks/useSettings.ts#L1-L99)
- [ai.d.ts](file://src/types/ai.d.ts#L1-L55)
- [session.d.ts](file://src/types/session.d.ts#L1-L30)

**Section sources**
- [OverlayContainer.tsx](file://src/components/OverlayContainer.tsx#L1-L20)
- [App.tsx](file://src/App.tsx#L1-L14)
- [useSession.ts](file://src/hooks/useSession.ts#L1-L130)
- [useSettings.ts](file://src/hooks/useSettings.ts#L1-L99)

## Performance Considerations
- Canvas rendering: AudioVisualizer uses requestAnimationFrame and clears the canvas when inactive to reduce GPU work.
- Auto-scroll: TranscriptDisplay and AIAnswerPanel auto-scroll only when content changes to minimize layout thrash.
- Conditional rendering: SessionPlayback overlays the entire container only when active, avoiding unnecessary DOM nodes.
- Debounced or throttled updates: Hooks manage timers and listeners efficiently; ensure cleanup on unmount to prevent leaks.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- Audio capture fails:
  - Check error prop passed to AudioControls and display user-friendly messages.
  - Verify audio source enumeration and permissions.
- API key invalid:
  - SettingsPanel shows validation feedback; ensure onSetApiKey resolves with success/failure.
- OCR-triggered AI generation:
  - Confirm OCR hook provides extracted text and that App clears OCR after generation.
- Session save dialog:
  - Ensure onEndSession returns hasData correctly so SessionPanel opens save dialog.

**Section sources**
- [AudioControls.tsx](file://src/components/AudioControls.tsx#L104-L108)
- [SettingsPanel.tsx](file://src/components/SettingsPanel.tsx#L101-L103)
- [App.tsx](file://src/App.tsx#L128-L137)
- [SessionPanel.tsx](file://src/components/SessionPanel.tsx#L24-L45)

## Conclusion
The overlay panel system is a cohesive composition of focused panels wrapped in a consistent glassmorphic theme. OverlayContainer orchestrates props and callbacks, while hooks encapsulate domain-specific state. Panels communicate primarily through props and callbacks, with SessionPlayback providing a full-screen overlay when needed. The system balances modularity, responsiveness, and maintainability.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### Panel Positioning, Spacing, and Responsive Layout
- Panels are stacked vertically within the overlay container with consistent margins and gaps.
- SessionPlayback uses absolute positioning to overlay the entire container.
- GlassPanel provides a uniform backdrop and spacing for child panels.
- SessionListPanel uses hover and focus-visible patterns to reveal actions.

**Section sources**
- [session.css](file://src/styles/session.css#L1-L466)
- [OverlayContainer.tsx](file://src/components/OverlayContainer.tsx#L144-L281)

### Accessibility and Keyboard Navigation
- Buttons and interactive elements use semantic HTML and appropriate ARIA roles where needed.
- Focus management:
  - Inputs inside panels receive autoFocus when dialogs open (e.g., SessionPanel save dialog).
  - Keyboard navigation should be considered for lists and chips (e.g., SessionListPanel items).
- Visual feedback:
  - Hover and focus states are styled for actionable elements.
  - Disabled states are applied during loading or when capture is active.
- Screen reader considerations:
  - Use labels for selects and checkboxes (e.g., AudioControls source selector).
  - Announce status changes via aria-live regions if extended.

**Section sources**
- [SessionPanel.tsx](file://src/components/SessionPanel.tsx#L51-L58)
- [AudioControls.tsx](file://src/components/AudioControls.tsx#L49-L54)
- [session.css](file://src/styles/session.css#L116-L129)

### Guidelines for Adding New Panels
- Define a dedicated component with a clear prop interface aligned to types.
- Wrap the component in GlassPanel for consistent styling.
- Integrate into OverlayContainer by adding it to the render tree and passing required props.
- Add any necessary callbacks to App and pass them down to the panel.
- Wire up state via hooks if needed, and ensure cleanup in useEffect.
- Style the panel using existing CSS patterns and avoid global overrides.
- Consider accessibility: labels, keyboard navigation, and focus management.
- Test integration with existing panels (e.g., positioning, spacing, and overlay behavior).

**Section sources**
- [OverlayContainer.tsx](file://src/components/OverlayContainer.tsx#L144-L281)
- [GlassPanel.tsx](file://src/components/GlassPanel.tsx#L3-L6)
- [App.tsx](file://src/App.tsx#L192-L252)