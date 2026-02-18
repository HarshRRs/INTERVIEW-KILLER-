# Component Hierarchy

<cite>
**Referenced Files in This Document**
- [App.tsx](file://src/App.tsx)
- [OverlayContainer.tsx](file://src/components/OverlayContainer.tsx)
- [AIAnswerPanel.tsx](file://src/components/AIAnswerPanel.tsx)
- [TranscriptDisplay.tsx](file://src/components/TranscriptDisplay.tsx)
- [SessionPanel.tsx](file://src/components/SessionPanel.tsx)
- [ContextPanel.tsx](file://src/components/ContextPanel.tsx)
- [FollowUpChips.tsx](file://src/components/FollowUpChips.tsx)
- [GlassPanel.tsx](file://src/components/GlassPanel.tsx)
- [SessionListPanel.tsx](file://src/components/SessionListPanel.tsx)
- [SessionPlayback.tsx](file://src/components/SessionPlayback.tsx)
- [useAIResponse.ts](file://src/hooks/useAIResponse.ts)
- [useSession.ts](file://src/hooks/useSession.ts)
- [glassmorphism.css](file://src/styles/glassmorphism.css)
- [ai-panel.css](file://src/styles/ai-panel.css)
- [session.css](file://src/styles/session.css)
- [main.tsx](file://src/main.tsx)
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

## Introduction
This document describes the React frontend component hierarchy for Interview Copilot, focusing on the component tree starting from the root App component and how child components are organized within OverlayContainer. It explains composition patterns, prop drilling strategies, state management via service hooks, lifecycle management, event handling, styling architecture using CSS modules and a glass-morphism design system, and outlines testing and performance optimization strategies.

## Project Structure
The React application is bootstrapped in main.tsx and renders App. App orchestrates multiple service hooks and composes OverlayContainer, which arranges panels for audio capture, transcription, AI answers, context, settings, sessions, and playback.

```mermaid
graph TB
main_tsx["main.tsx<br/>Bootstraps App and global styles"] --> App["App.tsx<br/>Root component"]
App --> OverlayContainer["OverlayContainer.tsx<br/>Main overlay layout"]
OverlayContainer --> SessionPanel["SessionPanel.tsx"]
OverlayContainer --> TranscriptDisplay["TranscriptDisplay.tsx"]
OverlayContainer --> AIAnswerPanel["AIAnswerPanel.tsx"]
OverlayContainer --> ContextPanel["ContextPanel.tsx"]
OverlayContainer --> SettingsPanel["SettingsPanel.tsx"]
OverlayContainer --> SessionListPanel["SessionListPanel.tsx"]
OverlayContainer --> SessionPlayback["SessionPlayback.tsx"]
OverlayContainer --> GlassPanel["GlassPanel.tsx"]
AIAnswerPanel --> FollowUpChips["FollowUpChips.tsx"]
```

**Diagram sources**
- [main.tsx](file://src/main.tsx#L1-L14)
- [App.tsx](file://src/App.tsx#L1-L259)
- [OverlayContainer.tsx](file://src/components/OverlayContainer.tsx#L1-L285)
- [SessionPanel.tsx](file://src/components/SessionPanel.tsx#L1-L92)
- [TranscriptDisplay.tsx](file://src/components/TranscriptDisplay.tsx#L1-L85)
- [AIAnswerPanel.tsx](file://src/components/AIAnswerPanel.tsx#L1-L129)
- [ContextPanel.tsx](file://src/components/ContextPanel.tsx#L1-L113)
- [FollowUpChips.tsx](file://src/components/FollowUpChips.tsx#L1-L40)
- [GlassPanel.tsx](file://src/components/GlassPanel.tsx#L1-L17)
- [SessionListPanel.tsx](file://src/components/SessionListPanel.tsx#L1-L174)
- [SessionPlayback.tsx](file://src/components/SessionPlayback.tsx#L1-L139)

**Section sources**
- [main.tsx](file://src/main.tsx#L1-L14)
- [App.tsx](file://src/App.tsx#L1-L259)
- [OverlayContainer.tsx](file://src/components/OverlayContainer.tsx#L1-L285)

## Core Components
- App: Central orchestrator managing audio capture, speech recognition, AI generation, context, settings, follow-ups, OCR, sessions, and interview mode. It wires service hooks and passes props down to OverlayContainer.
- OverlayContainer: Layout container that composes panels and conditionally renders playback mode. It receives all state and handlers from App and forwards them to child components.
- AIAnswerPanel: Displays current and historical AI answers, streaming indicators, and follow-up chips.
- TranscriptDisplay: Renders finalized and interim transcripts with timestamps and question markers.
- SessionPanel: Manages recording lifecycle, save/discard dialogs, and displays formatted duration.
- ContextPanel: Handles resume/job description uploads and summarizes parsed context.
- SessionListPanel: Lists past sessions with rename/delete actions and lazy loading.
- SessionPlayback: Full-screen playback view for a selected session with export capability.
- FollowUpChips: Renders suggested follow-up questions.
- GlassPanel: Wrapper component for glass-morphism styling.

**Section sources**
- [App.tsx](file://src/App.tsx#L15-L259)
- [OverlayContainer.tsx](file://src/components/OverlayContainer.tsx#L83-L282)
- [AIAnswerPanel.tsx](file://src/components/AIAnswerPanel.tsx#L15-L126)
- [TranscriptDisplay.tsx](file://src/components/TranscriptDisplay.tsx#L11-L82)
- [SessionPanel.tsx](file://src/components/SessionPanel.tsx#L13-L91)
- [ContextPanel.tsx](file://src/components/ContextPanel.tsx#L11-L110)
- [SessionListPanel.tsx](file://src/components/SessionListPanel.tsx#L40-L173)
- [SessionPlayback.tsx](file://src/components/SessionPlayback.tsx#L32-L138)
- [FollowUpChips.tsx](file://src/components/FollowUpChips.tsx#L9-L39)
- [GlassPanel.tsx](file://src/components/GlassPanel.tsx#L8-L14)

## Architecture Overview
The architecture follows a unidirectional data flow:
- App holds top-level state and orchestrates side effects via service hooks.
- OverlayContainer acts as a layout shell and prop aggregator.
- Child components are presentation-focused and receive data and callbacks via props.
- Electron APIs are accessed through hook return values, enabling cross-process communication.

```mermaid
sequenceDiagram
participant UI as "OverlayContainer"
participant SP as "SessionPanel"
participant AP as "App"
participant SES as "useSession"
participant E as "ElectronAPI"
UI->>SP : Props : { isActive, formattedDuration, onStartSession, ... }
SP->>AP : onClick -> onStartSession()
AP->>SES : startSession()
SES->>E : startSession()
E-->>SES : sessionId, createdAt
SES-->>AP : isActive=true, startTime set
AP-->>UI : Props update (isActive, formattedDuration)
UI-->>SP : Re-render with updated state
```

**Diagram sources**
- [OverlayContainer.tsx](file://src/components/OverlayContainer.tsx#L161-L168)
- [SessionPanel.tsx](file://src/components/SessionPanel.tsx#L13-L91)
- [useSession.ts](file://src/hooks/useSession.ts#L78-L85)
- [App.tsx](file://src/App.tsx#L144-L155)

## Detailed Component Analysis

### App Component
Responsibilities:
- Initializes and manages state from multiple service hooks.
- Coordinates audio capture, speech recognition, AI response generation, context, settings, OCR, and session management.
- Implements automatic workflows: generating answers on new questions, generating follow-ups after answers, and generating AI explanations on OCR extraction.
- Exposes handlers for starting/stopping capture and toggling interview mode.

Key patterns:
- Prop drilling: App drills props to OverlayContainer and child components.
- Event-driven orchestration: Uses useEffect to react to changes in recentQuestions, answerHistory, and OCR extraction.
- Interview mode toggle: Switches UI visibility and triggers capture/session start/stop.

Lifecycle and event handling:
- Mount: Initializes hooks and sets up listeners for AI response chunks, completion, and errors.
- Effects: Auto-generates answers and follow-ups based on timing thresholds and state changes.
- Cleanup: Removes AI and session listeners on unmount.

Integration with service hooks:
- useAIResponse: Streaming answer updates, completion, error handling, and history management.
- useSession: Session lifecycle, duration calculation, and persistence.

**Section sources**
- [App.tsx](file://src/App.tsx#L15-L259)
- [useAIResponse.ts](file://src/hooks/useAIResponse.ts#L4-L67)
- [useSession.ts](file://src/hooks/useSession.ts#L27-L129)

### OverlayContainer Component
Responsibilities:
- Serves as the main overlay layout.
- Conditionally renders SessionPlayback when playback mode is active.
- Composes panels: SessionPanel, TranscriptDisplay, AIAnswerPanel, ContextPanel, SettingsPanel, SessionListPanel, AudioControls, AudioVisualizer, and OCR status.
- Wraps panels in GlassPanel for consistent glass-morphism styling.

Composition patterns:
- Conditional rendering based on playback mode and props.
- Structured layout with header, assistant core, and stacked panels.

**Section sources**
- [OverlayContainer.tsx](file://src/components/OverlayContainer.tsx#L83-L282)

### AIAnswerPanel Component
Responsibilities:
- Displays current streaming answer and last completed answer.
- Shows error state and empty state.
- Renders previous answers in a history section.
- Integrates FollowUpChips to suggest next questions.

Patterns:
- Auto-scroll to bottom on content change.
- Conditional rendering based on isGenerating and presence of answers.
- Uses ref for DOM manipulation to scroll content.

**Section sources**
- [AIAnswerPanel.tsx](file://src/components/AIAnswerPanel.tsx#L15-L126)
- [FollowUpChips.tsx](file://src/components/FollowUpChips.tsx#L9-L39)

### TranscriptDisplay Component
Responsibilities:
- Renders finalized transcript entries with timestamps and question markers.
- Shows interim transcript with typing indicator.
- Auto-scrolls to bottom on new content.

Patterns:
- Uses refs and effects for scroll synchronization.
- Formats timestamps for readability.

**Section sources**
- [TranscriptDisplay.tsx](file://src/components/TranscriptDisplay.tsx#L11-L82)

### SessionPanel Component
Responsibilities:
- Manages recording lifecycle with start/stop buttons.
- Displays formatted duration and recording indicator.
- Handles save/discard dialog flow.

Patterns:
- Local state for save dialog visibility and session name.
- Delegates persistence to App handlers.

**Section sources**
- [SessionPanel.tsx](file://src/components/SessionPanel.tsx#L13-L91)

### ContextPanel Component
Responsibilities:
- Provides upload zones for resume and job description.
- Displays a summary of parsed context (candidate name, job title, key skills).
- Supports clearing context.

Patterns:
- Destructures context summary for concise rendering.
- Conditional rendering based on presence of context.

**Section sources**
- [ContextPanel.tsx](file://src/components/ContextPanel.tsx#L11-L110)

### SessionListPanel Component
Responsibilities:
- Lists saved sessions with metadata (date, duration, question count).
- Supports expand/collapse, rename, delete, and refresh actions.
- Formats dates and durations for readability.

Patterns:
- Local state for editing and confirmation flows.
- Lazy loading with refresh on expansion.

**Section sources**
- [SessionListPanel.tsx](file://src/components/SessionListPanel.tsx#L40-L173)

### SessionPlayback Component
Responsibilities:
- Full-screen playback of a selected session.
- Displays session metadata, transcript, and Q&A.
- Exports session content to clipboard.

Patterns:
- Auto-formatting of timestamps and durations.
- Clipboard export integration.

**Section sources**
- [SessionPlayback.tsx](file://src/components/SessionPlayback.tsx#L32-L138)

### FollowUpChips Component
Responsibilities:
- Renders suggested follow-up questions as interactive chips.
- Shows loading state while generating follow-ups.

Patterns:
- Truncates long questions for display.
- Passes selection callback to parent.

**Section sources**
- [FollowUpChips.tsx](file://src/components/FollowUpChips.tsx#L9-L39)

### GlassPanel Component
Responsibilities:
- Wraps children in a glass-morphism styled container.
- Accepts optional className for customization.

**Section sources**
- [GlassPanel.tsx](file://src/components/GlassPanel.tsx#L8-L14)

## Dependency Analysis
- App depends on multiple service hooks for state and side effects.
- OverlayContainer depends on child components and forwards props.
- Child components depend on shared types and styles.
- Styles are modularized per component area and globally applied in main.tsx.

```mermaid
graph LR
App["App.tsx"] --> Hooks["Service Hooks"]
Hooks --> Types["Types (ai.d.ts)"]
App --> OC["OverlayContainer.tsx"]
OC --> Panels["Panels (SessionPanel, TranscriptDisplay, AIAnswerPanel, ContextPanel, SessionListPanel, SessionPlayback)"]
Panels --> Chips["FollowUpChips.tsx"]
Panels --> GP["GlassPanel.tsx"]
OC --> Styles["CSS Modules (glassmorphism.css, ai-panel.css, session.css)"]
App --> Styles
```

**Diagram sources**
- [App.tsx](file://src/App.tsx#L1-L14)
- [OverlayContainer.tsx](file://src/components/OverlayContainer.tsx#L1-L15)
- [ai.d.ts](file://src/types/ai.d.ts#L1-L55)
- [glassmorphism.css](file://src/styles/glassmorphism.css#L1-L255)
- [ai-panel.css](file://src/styles/ai-panel.css#L1-L563)
- [session.css](file://src/styles/session.css#L1-L466)

**Section sources**
- [App.tsx](file://src/App.tsx#L1-L14)
- [OverlayContainer.tsx](file://src/components/OverlayContainer.tsx#L1-L15)
- [ai.d.ts](file://src/types/ai.d.ts#L1-L55)

## Performance Considerations
- Minimize re-renders by keeping props shallow and memoizing callbacks where appropriate.
- Use refs for DOM updates (auto-scroll) to avoid unnecessary state churn.
- Debounce or throttle frequent updates (e.g., transcript buffer) to reduce render pressure.
- Virtualize long lists (e.g., transcript entries, session history) if they grow large.
- Avoid deep prop drilling by grouping related props into smaller interfaces (already present in OverlayContainer).
- Leverage CSS transitions and GPU-accelerated animations sparingly to maintain smoothness.

## Troubleshooting Guide
Common issues and remedies:
- AI answer not appearing: Verify API key configuration and validity; check error prop and listener registration.
- Transcripts not updating: Confirm speech recognition is listening and transcriptBuffer updates; ensure auto-scroll effect runs.
- Session not saving: Check save dialog flow and Electron API responses; ensure isActive is true during save.
- Context not summarizing: Validate upload flows and parsed data availability; ensure clear context resets state.
- Glass-morphism styles missing: Confirm global CSS imports in main.tsx and module-specific CSS files are included.

**Section sources**
- [useAIResponse.ts](file://src/hooks/useAIResponse.ts#L10-L34)
- [TranscriptDisplay.tsx](file://src/components/TranscriptDisplay.tsx#L18-L23)
- [SessionPanel.tsx](file://src/components/SessionPanel.tsx#L24-L45)
- [ContextPanel.tsx](file://src/components/ContextPanel.tsx#L18-L29)
- [main.tsx](file://src/main.tsx#L4-L8)

## Conclusion
Interview Copilot’s frontend employs a clean separation of concerns: App manages orchestration and state via service hooks, OverlayContainer organizes the UI, and child components focus on presentation and small interactions. The glass-morphism design system and modular CSS provide a cohesive visual language. While prop drilling is explicit, the component boundaries and typed interfaces help maintain clarity. Adopting advanced patterns like context or a lightweight state library could further reduce prop depth in larger growth scenarios.