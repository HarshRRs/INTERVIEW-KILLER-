# User Interface Components

<cite>
**Referenced Files in This Document**
- [AssistantCore.tsx](file://src/components/AssistantCore.tsx)
- [OverlayContainer.tsx](file://src/components/OverlayContainer.tsx)
- [GlassPanel.tsx](file://src/components/GlassPanel.tsx)
- [AIAnswerPanel.tsx](file://src/components/AIAnswerPanel.tsx)
- [ContextPanel.tsx](file://src/components/ContextPanel.tsx)
- [SettingsPanel.tsx](file://src/components/SettingsPanel.tsx)
- [SessionPanel.tsx](file://src/components/SessionPanel.tsx)
- [SessionListPanel.tsx](file://src/components/SessionListPanel.tsx)
- [SessionPlayback.tsx](file://src/components/SessionPlayback.tsx)
- [FollowUpChips.tsx](file://src/components/FollowUpChips.tsx)
- [StatusIndicator.tsx](file://src/components/StatusIndicator.tsx)
- [HotkeyHint.tsx](file://src/components/HotkeyHint.tsx)
- [OCRStatus.tsx](file://src/components/OCRStatus.tsx)
- [glassmorphism.css](file://src/styles/glassmorphism.css)
- [AssistantCore.css](file://src/styles/AssistantCore.css)
- [ai-panel.css](file://src/styles/ai-panel.css)
- [session.css](file://src/styles/session.css)
- [followups.css](file://src/styles/followups.css)
- [ocr.css](file://src/styles/ocr.css)
- [audio.css](file://src/styles/audio.css)
- [animations.css](file://src/styles/animations.css)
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
This document explains the user interface component system for the Interview Copilot application. It focuses on:
- The overlay container architecture and how stealth panels are organized and managed
- The glass-morphism design system, including styling principles, transparency effects, and visual consistency
- The AssistantCore component as the main UI hub coordinating interview features
- Component hierarchy, state management patterns, and reactivity systems
- Animation and visual feedback mechanisms
- Customization options for themes, layouts, and user preferences
- Responsive design considerations and accessibility compliance
- Guidelines for extending the UI with new components while maintaining design consistency

## Project Structure
The UI is built with a layered, modular React architecture:
- OverlayContainer orchestrates the entire UI surface and composes multiple functional panels
- GlassPanel provides reusable glass-morphism containers for inner UI elements
- Feature-specific panels encapsulate domain logic (AI answers, context, settings, sessions, playback)
- Stylesheets define the glass-morphism theme, animations, and typography

```mermaid
graph TB
OC["OverlayContainer.tsx"] --> AC["AssistantCore.tsx"]
OC --> SP["SessionPanel.tsx"]
OC --> SLP["SessionListPanel.tsx"]
OC --> CP["ContextPanel.tsx"]
OC --> AP["AIAnswerPanel.tsx"]
OC --> STP["SettingsPanel.tsx"]
OC --> HP["HotkeyHint.tsx"]
OC --> OS["OCRStatus.tsx"]
OC --> GLASS["GlassPanel.tsx"]
AP --> FUC["FollowUpChips.tsx"]
CP --> GLASS
AP --> GLASS
STP --> GLASS
SLP --> GLASS
SP --> GLASS
```

**Diagram sources**
- [OverlayContainer.tsx](file://src/components/OverlayContainer.tsx#L80-L259)
- [AssistantCore.tsx](file://src/components/AssistantCore.tsx#L10-L62)
- [GlassPanel.tsx](file://src/components/GlassPanel.tsx#L8-L14)
- [AIAnswerPanel.tsx](file://src/components/AIAnswerPanel.tsx#L15-L126)
- [ContextPanel.tsx](file://src/components/ContextPanel.tsx#L11-L110)
- [SettingsPanel.tsx](file://src/components/SettingsPanel.tsx#L16-L141)
- [SessionPanel.tsx](file://src/components/SessionPanel.tsx#L13-L91)
- [SessionListPanel.tsx](file://src/components/SessionListPanel.tsx#L40-L173)
- [SessionPlayback.tsx](file://src/components/SessionPlayback.tsx#L32-L138)
- [FollowUpChips.tsx](file://src/components/FollowUpChips.tsx#L9-L39)
- [HotkeyHint.tsx](file://src/components/HotkeyHint.tsx#L7-L25)
- [OCRStatus.tsx](file://src/components/OCRStatus.tsx#L9-L36)

**Section sources**
- [OverlayContainer.tsx](file://src/components/OverlayContainer.tsx#L80-L259)
- [GlassPanel.tsx](file://src/components/GlassPanel.tsx#L8-L14)

## Core Components
- OverlayContainer: The primary stealth overlay container that composes all visible UI panels. It receives runtime state and callbacks for audio capture, AI generation, context, settings, OCR, and session management. It renders the header, AssistantCore, and a grid of glass panels for contextual UI.
- AssistantCore: A central status and visualization hub featuring a rotating holographic orb, floating particles, and a status badge indicating listening/idle/generating states.
- GlassPanel: A thin wrapper that applies consistent glass-morphism styling to child components, enabling depth and translucency across the UI.
- AIAnswerPanel: Displays generated answers, streaming indicators, history, and follow-up suggestions with animated text rendering.
- ContextPanel: Manages upload and preview of resume and job description, exposing a summary of extracted metadata.
- SettingsPanel: Handles API key configuration, validation feedback, and language selection with expandable UI.
- SessionPanel and SessionListPanel: Control recording lifecycle and manage saved sessions with rename/delete actions and lazy loading.
- SessionPlayback: A modal-like overlay for reviewing transcripts and Q&A, with export capabilities.
- FollowUpChips: Renders suggested follow-up prompts after an answer completes.
- StatusIndicator and HotkeyHint: Provide immediate visual feedback and keyboard hints.
- OCRStatus: Communicates OCR selection, processing, and error states.

**Section sources**
- [OverlayContainer.tsx](file://src/components/OverlayContainer.tsx#L21-L78)
- [AssistantCore.tsx](file://src/components/AssistantCore.tsx#L4-L25)
- [GlassPanel.tsx](file://src/components/GlassPanel.tsx#L3-L6)
- [AIAnswerPanel.tsx](file://src/components/AIAnswerPanel.tsx#L5-L23)
- [ContextPanel.tsx](file://src/components/ContextPanel.tsx#L3-L17)
- [SettingsPanel.tsx](file://src/components/SettingsPanel.tsx#L4-L26)
- [SessionPanel.tsx](file://src/components/SessionPanel.tsx#L4-L20)
- [SessionListPanel.tsx](file://src/components/SessionListPanel.tsx#L5-L47)
- [SessionPlayback.tsx](file://src/components/SessionPlayback.tsx#L5-L32)
- [FollowUpChips.tsx](file://src/components/FollowUpChips.tsx#L3-L9)
- [StatusIndicator.tsx](file://src/components/StatusIndicator.tsx#L1-L3)
- [HotkeyHint.tsx](file://src/components/HotkeyHint.tsx#L3-L5)
- [OCRStatus.tsx](file://src/components/OCRStatus.tsx#L3-L7)

## Architecture Overview
The UI follows a composition-first pattern:
- OverlayContainer acts as a coordinator, passing props and callbacks to child components
- GlassPanel ensures consistent visual treatment for all functional panels
- AssistantCore is rendered centrally and reacts to global states (listening/generating)
- Panels communicate via callbacks to orchestrate service integrations (audio capture, AI, OCR, session persistence)

```mermaid
sequenceDiagram
participant User as "User"
participant OC as "OverlayContainer"
participant AC as "AssistantCore"
participant SP as "SessionPanel"
participant SLP as "SessionListPanel"
participant CP as "ContextPanel"
participant AP as "AIAnswerPanel"
participant STP as "SettingsPanel"
User->>OC : Toggle overlay visibility
OC->>AC : Render with statusText, isListening, isGenerating
OC->>SP : Render with isActive, formattedDuration
OC->>SLP : Render with sessions, isLoading
OC->>CP : Render with contextSummary, isLoading
OC->>AP : Render with isGenerating, currentAnswer, answerHistory, followUps
OC->>STP : Render with isConfigured, isValid, language
AP->>SLP : Optional trigger to refresh sessions
```

**Diagram sources**
- [OverlayContainer.tsx](file://src/components/OverlayContainer.tsx#L138-L257)
- [AssistantCore.tsx](file://src/components/AssistantCore.tsx#L27-L62)
- [SessionPanel.tsx](file://src/components/SessionPanel.tsx#L13-L91)
- [SessionListPanel.tsx](file://src/components/SessionListPanel.tsx#L40-L173)
- [ContextPanel.tsx](file://src/components/ContextPanel.tsx#L11-L110)
- [AIAnswerPanel.tsx](file://src/components/AIAnswerPanel.tsx#L15-L126)
- [SettingsPanel.tsx](file://src/components/SettingsPanel.tsx#L16-L141)

## Detailed Component Analysis

### Overlay Container and Stealth Panels
- Composition: OverlayContainer renders a scanline, header with drag region, SessionPanel, StatusIndicator, AssistantCore, SessionListPanel, and multiple GlassPanels for Context, AudioControls, AudioVisualizer, TranscriptDisplay, AIAnswerPanel, and SettingsPanel.
- Conditional rendering: SessionPlayback overlays when playback mode is active; HotkeyHint fades after visibility; OCRStatus appears during selection/processing/error.
- Props contract: A comprehensive prop interface defines all runtime states and callbacks for audio, AI, context, settings, follow-ups, OCR, and sessions.

```mermaid
flowchart TD
Start(["OverlayContainer render"]) --> CheckPlayback{"isPlaybackMode?"}
CheckPlayback --> |Yes| RenderPlayback["Render SessionPlayback"]
CheckPlayback --> |No| Continue["Continue"]
Continue --> Header["Render Header<br/>- Drag region<br/>- SessionPanel<br/>- StatusIndicator"]
Header --> Assistant["Render AssistantCore"]
Assistant --> Panels["Render GlassPanels:<br/>- ContextPanel<br/>- AudioControls<br/>- AudioVisualizer<br/>- TranscriptDisplay<br/>- AIAnswerPanel<br/>- SettingsPanel"]
Panels --> Feedback["Render HotkeyHint<br/>Render OCRStatus"]
Feedback --> End(["Done"])
```

**Diagram sources**
- [OverlayContainer.tsx](file://src/components/OverlayContainer.tsx#L138-L257)

**Section sources**
- [OverlayContainer.tsx](file://src/components/OverlayContainer.tsx#L21-L78)
- [OverlayContainer.tsx](file://src/components/OverlayContainer.tsx#L138-L257)

### AssistantCore: Central UI Hub
- Visuals: Rotating orb layers with 3D transforms, inner glow, and floating particle animations
- Status overlay: Displays “System Status” with a pulsing dot reflecting listening state and dynamic status text
- Reactivity: Uses memoized particle generation for performance

```mermaid
classDiagram
class AssistantCore {
+boolean isGenerating
+boolean isListening
+string statusText
+render() void
}
class Orb {
+rotate3d()
+layer1
+layer2
+layer3
+innerGlow
}
class Particle {
+float()
+size
+left
+top
+duration
+delay
}
AssistantCore --> Orb : "renders"
AssistantCore --> Particle : "renders N"
```

**Diagram sources**
- [AssistantCore.tsx](file://src/components/AssistantCore.tsx#L10-L62)
- [AssistantCore.css](file://src/styles/AssistantCore.css#L11-L118)

**Section sources**
- [AssistantCore.tsx](file://src/components/AssistantCore.tsx#L4-L25)
- [AssistantCore.tsx](file://src/components/AssistantCore.tsx#L27-L62)
- [AssistantCore.css](file://src/styles/AssistantCore.css#L1-L169)

### Glass-Morphism Design System
- Color tokens: Primary backgrounds, glass backgrounds, accents (cyan, green, purple), and text tokens
- Effects: Backdrop blur/saturate, noise overlay, gradient sheen, subtle borders
- Inner panels: GlassPanel applies consistent border radius, backdrop blur, hover elevation, and transitions
- Layout: Overlay container uses flex column, drag regions, and z-index stacking for composability

```mermaid
flowchart TD
Tokens["CSS Variables<br/>--primary-bg, --glass-bg,<br/>--accent-*"] --> Container["glass-container<br/>blur + saturate + shadow"]
Container --> Noise["::before noise overlay"]
Container --> Sheen["::after gradient sheen"]
Container --> Inner["glass-panel<br/>inner containers"]
Inner --> Hover["hover: lift + glow"]
```

**Diagram sources**
- [glassmorphism.css](file://src/styles/glassmorphism.css#L3-L26)
- [glassmorphism.css](file://src/styles/glassmorphism.css#L41-L101)

**Section sources**
- [glassmorphism.css](file://src/styles/glassmorphism.css#L1-L255)

### AIAnswerPanel: Streaming and History
- Behavior: Auto-scrolls to bottom when new content arrives; shows generating badge and cursor blink; animates paragraph lines on completion
- History: Displays recent exchanges with truncation; FollowUpChips appear after generation completes
- Error handling: Renders error state with icon and message

```mermaid
sequenceDiagram
participant AP as "AIAnswerPanel"
participant AH as "answerHistory"
participant CA as "currentAnswer"
participant FUC as "FollowUpChips"
AP->>AH : Append new answer
AP->>AP : Auto-scroll to bottom
AP->>CA : Stream text updates
AP->>AP : On completion, render last answer
AP->>FUC : Render follow-ups if available
```

**Diagram sources**
- [AIAnswerPanel.tsx](file://src/components/AIAnswerPanel.tsx#L26-L31)
- [AIAnswerPanel.tsx](file://src/components/AIAnswerPanel.tsx#L46-L126)
- [followups.css](file://src/styles/followups.css)

**Section sources**
- [AIAnswerPanel.tsx](file://src/components/AIAnswerPanel.tsx#L15-L126)
- [ai-panel.css](file://src/styles/ai-panel.css)

### ContextPanel: Resume and Job Description
- Upload zones: Two upload areas for resume and job description with visual feedback
- Summary: Displays candidate name, job title, and key skills
- Actions: Clear context button when uploads are present

**Section sources**
- [ContextPanel.tsx](file://src/components/ContextPanel.tsx#L11-L110)

### SettingsPanel: API Key and Language
- Expandable UI: Collapses to a single toggle by default; expands to reveal form and validation
- API key: Masked display, show/hide toggle, save/test flow with loading and error states
- Language: Dropdown with supported languages and help text

**Section sources**
- [SettingsPanel.tsx](file://src/components/SettingsPanel.tsx#L16-L141)
- [glassmorphism.css](file://src/styles/glassmorphism.css#L84-L101)

### Session Management
- SessionPanel: Toggles between start/stop/recording modes; triggers end workflow that may open a save dialog
- SessionListPanel: Expandable list with rename, delete confirmations, and lazy load behavior
- SessionPlayback: Modal overlay displaying transcript and Q&A with export to clipboard

```mermaid
sequenceDiagram
participant SP as "SessionPanel"
participant OC as "OverlayContainer"
participant SLP as "SessionListPanel"
participant SPO as "SessionPlayback"
SP->>OC : onStartSession()
SP->>OC : onEndSession() -> { hasData }
alt hasData
OC->>OC : Set isPlaybackMode=true
OC->>SPO : Render with selectedSession
else no data
OC->>OC : onDiscardSession()
end
SLP->>OC : onLoadSession(id)
OC->>SPO : Render playback
```

**Diagram sources**
- [SessionPanel.tsx](file://src/components/SessionPanel.tsx#L24-L45)
- [SessionListPanel.tsx](file://src/components/SessionListPanel.tsx#L53-L64)
- [SessionPlayback.tsx](file://src/components/SessionPlayback.tsx#L35-L42)
- [OverlayContainer.tsx](file://src/components/OverlayContainer.tsx#L141-L147)

**Section sources**
- [SessionPanel.tsx](file://src/components/SessionPanel.tsx#L13-L91)
- [SessionListPanel.tsx](file://src/components/SessionListPanel.tsx#L40-L173)
- [SessionPlayback.tsx](file://src/components/SessionPlayback.tsx#L32-L138)
- [session.css](file://src/styles/session.css)

### Follow-Up Chips and Visual Feedback
- FollowUpChips: Renders suggested prompts after an answer; shows a loading indicator while generating
- StatusIndicator: Pulsing dot reflects active states (capturing or generating)
- HotkeyHint: Appears immediately and fades after a timeout when overlay becomes visible
- OCRStatus: Displays selection, processing, and error states with icons

**Section sources**
- [FollowUpChips.tsx](file://src/components/FollowUpChips.tsx#L9-L39)
- [StatusIndicator.tsx](file://src/components/StatusIndicator.tsx#L5-L11)
- [HotkeyHint.tsx](file://src/components/HotkeyHint.tsx#L7-L25)
- [OCRStatus.tsx](file://src/components/OCRStatus.tsx#L9-L36)

## Dependency Analysis
- Component coupling: OverlayContainer is the central coordinator; most panels are leaf nodes with minimal cross-dependencies
- Data flow: Top-down props and callbacks; state is primarily owned by parent components and passed down
- Styling: Shared CSS variables and glass classes unify visuals; per-feature styles isolate concerns

```mermaid
graph LR
OC["OverlayContainer"] --> AC["AssistantCore"]
OC --> SP["SessionPanel"]
OC --> SLP["SessionListPanel"]
OC --> CP["ContextPanel"]
OC --> AP["AIAnswerPanel"]
OC --> STP["SettingsPanel"]
OC --> HP["HotkeyHint"]
OC --> OS["OCRStatus"]
AP --> FUC["FollowUpChips"]
CP --> GLASS["GlassPanel"]
AP --> GLASS
STP --> GLASS
SLP --> GLASS
SP --> GLASS
```

**Diagram sources**
- [OverlayContainer.tsx](file://src/components/OverlayContainer.tsx#L80-L259)
- [GlassPanel.tsx](file://src/components/GlassPanel.tsx#L8-L14)

**Section sources**
- [OverlayContainer.tsx](file://src/components/OverlayContainer.tsx#L80-L259)

## Performance Considerations
- Memoization: AssistantCore uses memoized particle generation to avoid recomputation
- Auto-scroll: AIAnswerPanel scrolls only on new content to minimize DOM churn
- Lazy lists: SessionListPanel defers loading until expanded
- CSS animations: Hardware-accelerated transforms and opacity changes for smoothness
- Backdrop filters: Applied judiciously; consider disabling or reducing blur on lower-end devices if needed

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
- API key issues: SettingsPanel displays validation state and error messages; ensure network connectivity and correct key formatting
- Recording errors: OverlayContainer passes error to child components; check microphone permissions and device selection
- OCR failures: OCRStatus shows error messages; verify OCR service availability and permissions
- Session save/discard: SessionPanel handles end-of-session logic; confirm file system write permissions
- Accessibility: Ensure focus order is logical; provide ARIA labels for interactive elements; maintain sufficient color contrast

**Section sources**
- [SettingsPanel.tsx](file://src/components/SettingsPanel.tsx#L101-L103)
- [OverlayContainer.tsx](file://src/components/OverlayContainer.tsx#L90-L91)
- [OCRStatus.tsx](file://src/components/OCRStatus.tsx#L28-L33)
- [SessionPanel.tsx](file://src/components/SessionPanel.tsx#L24-L45)

## Conclusion
The UI system combines a stealth overlay architecture with a cohesive glass-morphism design language. AssistantCore anchors the experience with dynamic status and visuals, while OverlayContainer coordinates a suite of specialized panels. The design system emphasizes transparency, depth, and subtle animations, with clear state-driven feedback. Extensibility is achieved through the GlassPanel abstraction and a consistent props/callback contract.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### Customization Options
- Theme tokens: Adjust CSS variables for colors, glows, and backgrounds in the shared stylesheet
- Layout: Modify overlay container spacing and panel arrangement via existing CSS classes
- Animations: Tune timing and easing in AssistantCore and AIAnswerPanel styles
- Accessibility: Add ARIA attributes and keyboard navigation handlers to interactive components

**Section sources**
- [glassmorphism.css](file://src/styles/glassmorphism.css#L3-L26)
- [AssistantCore.css](file://src/styles/AssistantCore.css#L71-L118)
- [ai-panel.css](file://src/styles/ai-panel.css)

### Responsive Design and Accessibility
- Responsiveness: Use flexible units and media queries to adapt panel widths and font sizes
- Accessibility: Provide focus outlines, semantic markup, and screen reader-friendly labels; test with assistive technologies

[No sources needed since this section provides general guidance]