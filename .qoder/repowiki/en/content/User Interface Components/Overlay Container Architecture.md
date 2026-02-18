# Overlay Container Architecture

<cite>
**Referenced Files in This Document**
- [OverlayContainer.tsx](file://src/components/OverlayContainer.tsx)
- [GlassPanel.tsx](file://src/components/GlassPanel.tsx)
- [App.tsx](file://src/App.tsx)
- [useWindowState.ts](file://src/hooks/useWindowState.ts)
- [glassmorphism.css](file://src/styles/glassmorphism.css)
- [interview-mode.css](file://src/styles/interview-mode.css)
- [AudioControls.tsx](file://src/components/AudioControls.tsx)
- [SessionPanel.tsx](file://src/components/SessionPanel.tsx)
- [InterviewMode.tsx](file://src/components/InterviewMode.tsx)
- [main.tsx](file://src/main.tsx)
- [preload.ts](file://electron/preload.ts)
- [window-manager.ts](file://electron/window-manager.ts)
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
This document explains the overlay container architecture that powers the Interview Copilot’s stealth UI. The OverlayContainer acts as the central hub coordinating all interview features behind a glass-morphism UI shell. It orchestrates visibility, drag regions, z-index stacking, and panel composition while integrating tightly with Electron’s window management. The stealth overlay system ensures minimal visual footprint, enabling unobtrusive operation during interviews and real-time assistance.

## Project Structure
The overlay system spans three layers:
- Renderer UI (React): OverlayContainer composes panels and manages visibility/state.
- Styles (CSS): Glass-morphism effects, drag regions, and z-index stacking.
- Electron Main Process: Window lifecycle, IPC channels, and content protection.

```mermaid
graph TB
subgraph "Renderer UI"
App["App.tsx"]
Overlay["OverlayContainer.tsx"]
Panels["Panels (GlassPanel + Feature Panels)"]
Hooks["Hooks (useWindowState, useAudioCapture, etc.)"]
end
subgraph "Styles"
GlassCSS["glassmorphism.css"]
IntModeCSS["interview-mode.css"]
end
subgraph "Electron Main"
MainProc["main.ts"]
WM["window-manager.ts"]
Preload["preload.ts"]
end
App --> Overlay
Overlay --> Panels
Overlay -.-> GlassCSS
App -.-> Hooks
App --> MainProc
MainProc --> WM
MainProc --> Preload
App -.-> IntModeCSS
```

**Diagram sources**
- [App.tsx](file://src/App.tsx#L15-L256)
- [OverlayContainer.tsx](file://src/components/OverlayContainer.tsx#L83-L282)
- [glassmorphism.css](file://src/styles/glassmorphism.css#L40-L138)
- [interview-mode.css](file://src/styles/interview-mode.css#L1-L384)
- [main.ts](file://electron/main.ts#L69-L119)
- [window-manager.ts](file://electron/window-manager.ts#L13-L75)
- [preload.ts](file://electron/preload.ts#L3-L129)

**Section sources**
- [main.tsx](file://src/main.tsx#L9-L13)
- [App.tsx](file://src/App.tsx#L15-L256)
- [OverlayContainer.tsx](file://src/components/OverlayContainer.tsx#L83-L282)
- [glassmorphism.css](file://src/styles/glassmorphism.css#L40-L138)
- [interview-mode.css](file://src/styles/interview-mode.css#L1-L384)
- [window-manager.ts](file://electron/window-manager.ts#L13-L75)
- [main.ts](file://electron/main.ts#L69-L119)
- [preload.ts](file://electron/preload.ts#L3-L129)

## Core Components
- OverlayContainer: Central coordinator that renders all UI panels, manages visibility, and wires feature props.
- GlassPanel: Lightweight wrapper adding glass-morphism styling to child components.
- App: Orchestrates state from hooks and passes props to OverlayContainer; toggles InterviewMode.
- useWindowState: React hook bridging renderer visibility with Electron window events.
- Electron Main: Creates and controls the window, registers IPC handlers, and exposes window actions.
- Preload Bridge: Exposes Electron APIs to renderer via contextBridge.

Key responsibilities:
- Composition: OverlayContainer composes panels in a layered, z-index-aware order.
- Visibility: Controlled by Electron window show/hide and reflected in the renderer.
- Drag region: Header area marked as draggable for seamless window movement.
- Stealth UI: Minimal overlay with glass-morphism and InterviewMode for unobtrusive operation.

**Section sources**
- [OverlayContainer.tsx](file://src/components/OverlayContainer.tsx#L83-L282)
- [GlassPanel.tsx](file://src/components/GlassPanel.tsx#L8-L14)
- [App.tsx](file://src/App.tsx#L15-L256)
- [useWindowState.ts](file://src/hooks/useWindowState.ts#L3-L37)
- [window-manager.ts](file://electron/window-manager.ts#L81-L109)
- [preload.ts](file://electron/preload.ts#L3-L25)

## Architecture Overview
The overlay system integrates renderer UI with Electron window management through IPC. The main window is created with always-on-top and content protection, and the renderer listens for window shown/hidden events to adjust UI visibility and animations.

```mermaid
sequenceDiagram
participant User as "User"
participant Renderer as "Renderer UI (App.tsx)"
participant Overlay as "OverlayContainer.tsx"
participant ElectronMain as "Electron Main (main.ts)"
participant WindowManager as "window-manager.ts"
User->>Renderer : Toggle overlay (via shortcut/tray)
Renderer->>ElectronMain : ipcRenderer.invoke("window : toggle")
ElectronMain->>WindowManager : toggleWindow()
WindowManager-->>ElectronMain : show/hide
ElectronMain-->>Renderer : webContents.send("window : shown"/"window : hidden")
Renderer->>Overlay : isVisible = true/false
Overlay-->>User : UI appears/disappears with animations
```

**Diagram sources**
- [App.tsx](file://src/App.tsx#L176-L177)
- [preload.ts](file://electron/preload.ts#L5-L9)
- [main.ts](file://electron/main.ts#L126-L144)
- [window-manager.ts](file://electron/window-manager.ts#L99-L109)

## Detailed Component Analysis

### OverlayContainer Composition and Prop Drilling
OverlayContainer composes multiple panels inside a glass-morphism container. Panels are rendered conditionally and layered with explicit z-index values. The component receives all state and callbacks via props, minimizing cross-component coupling and simplifying testing.

```mermaid
classDiagram
class OverlayContainer {
+isVisible : boolean
+isCapturing : boolean
+isListening : boolean
+onStartCapture(sourceId, includeMic) : void
+onStopCapture() : void
+analyserNode : AnalyserNode|null
+transcript : string
+interimTranscript : string
+transcriptBuffer : TranscriptEntry[]
+error : Error|null
+isGenerating : boolean
+currentAnswer : string
+answerHistory : AIAnswer[]
+aiError : string|null
+contextSummary : ContextSummary
+contextLoading : boolean
+onUploadResume() : void
+onUploadJobDescription() : void
+onClearContext() : void
+isConfigured : boolean
+isValid : boolean
+settingsLoading : boolean
+settingsError : string|null
+onSetApiKey(key) : Promise<boolean>
+onClearApiKey() : void
+language : SupportedLanguage
+onSetLanguage(lang) : void
+supportedLanguages : LanguageConfig[]
+followUps : string[]
+followUpsGenerating : boolean
+onFollowUpSelect(question) : void
+ocrSelecting : boolean
+ocrProcessing : boolean
+ocrError : string|null
+sessionActive : boolean
+sessionDuration : string
+onStartSession() : Promise<void>
+onEndSession() : Promise<{hasData : boolean}>
+onSaveSession(name?) : Promise<boolean>
+onDiscardSession() : Promise<void>
+sessions : SessionMetadata[]
+sessionsLoading : boolean
+selectedSession : InterviewSession|null
+isPlaybackMode : boolean
+onLoadSession(id) : Promise<void>
+onDeleteSession(id) : Promise<boolean>
+onRenameSession(id, newName) : Promise<boolean>
+onExportSession(id) : Promise<string|null>
+onClosePlayback() : void
+onRefreshSessions() : Promise<void>
+interviewMode : boolean
+onStartInterviewMode() : void
}
class GlassPanel {
+children : ReactNode
+className? : string
}
OverlayContainer --> GlassPanel : "wraps panels"
```

**Diagram sources**
- [OverlayContainer.tsx](file://src/components/OverlayContainer.tsx#L21-L81)
- [GlassPanel.tsx](file://src/components/GlassPanel.tsx#L3-L6)

Composition highlights:
- Conditional rendering: SessionPlayback, SessionListPanel, ContextPanel, AudioControls, AudioVisualizer, TranscriptDisplay, AIAnswerPanel, SettingsPanel, OCRStatus, and HotkeyHint.
- Drag region: Header area marked as draggable for seamless window movement.
- Z-index stacking: Header and overlay header use higher z-index than inner panels.

Visibility and InterviewMode:
- OverlayContainer toggles InterviewMode button when configuration is valid.
- InterviewMode is rendered independently and overlays the normal UI.

**Section sources**
- [OverlayContainer.tsx](file://src/components/OverlayContainer.tsx#L144-L282)
- [glassmorphism.css](file://src/styles/glassmorphism.css#L114-L127)
- [interview-mode.css](file://src/styles/interview-mode.css#L1-L384)
- [App.tsx](file://src/App.tsx#L163-L174)

### Glass-Morphism Container System
The glass-morphism effect is achieved through layered pseudo-elements and backdrop filters. The system defines:
- Background blur and saturation for the main container.
- Inner panels with reduced opacity and subtle borders.
- Noise texture and gradient overlays for depth.
- Drag region for moving the window without interfering with interactive elements.

```mermaid
flowchart TD
Start(["Render OverlayContainer"]) --> Base["Apply .glass-container styles"]
Base --> Noise["::before noise overlay"]
Base --> Sheen["::after holographic gradient"]
Base --> Header["Header with drag region"]
Header --> Panels["Render panels inside GlassPanel"]
Panels --> InnerPanel[".glass-panel with backdrop-filter"]
InnerPanel --> ZStack["Z-index stacking (header > panels)"]
ZStack --> Drag["Drag region enabled"]
Drag --> End(["UI Ready"])
```

**Diagram sources**
- [glassmorphism.css](file://src/styles/glassmorphism.css#L40-L138)
- [OverlayContainer.tsx](file://src/components/OverlayContainer.tsx#L144-L170)

**Section sources**
- [glassmorphism.css](file://src/styles/glassmorphism.css#L40-L138)
- [GlassPanel.tsx](file://src/components/GlassPanel.tsx#L8-L14)
- [OverlayContainer.tsx](file://src/components/OverlayContainer.tsx#L157-L170)

### Visibility Management and Drag Regions
- Electron window visibility is controlled via IPC; the renderer listens for “window:shown” and “window:hidden” events.
- The overlay header uses WebKit app-region attributes to enable dragging the entire window by the header area.
- InterviewMode uses hover triggers and keyboard shortcuts to show/hide dynamically.

```mermaid
sequenceDiagram
participant WM as "window-manager.ts"
participant Main as "main.ts"
participant Preload as "preload.ts"
participant Hook as "useWindowState.ts"
participant Overlay as "OverlayContainer.tsx"
WM->>Main : showWindow()/hideWindow()
Main-->>Preload : webContents.send("window : shown"/"window : hidden")
Preload-->>Hook : ipcRenderer.on("window : shown"/"window : hidden")
Hook-->>Overlay : isVisible = true/false
Overlay-->>Overlay : Apply overlay-enter class and render UI
```

**Diagram sources**
- [window-manager.ts](file://electron/window-manager.ts#L81-L109)
- [main.ts](file://electron/main.ts#L126-L144)
- [preload.ts](file://electron/preload.ts#L11-L25)
- [useWindowState.ts](file://src/hooks/useWindowState.ts#L6-L17)
- [OverlayContainer.tsx](file://src/components/OverlayContainer.tsx#L176-L177)

**Section sources**
- [useWindowState.ts](file://src/hooks/useWindowState.ts#L3-L37)
- [glassmorphism.css](file://src/styles/glassmorphism.css#L123-L127)
- [interview-mode.css](file://src/styles/interview-mode.css#L22-L43)

### Z-Index Stacking Order
- Header and overlay header use higher z-index than inner panels to ensure interactive elements remain accessible.
- InterviewMode is positioned above all other UI with a very high z-index and transitions for smooth appearance.

```mermaid
graph LR
Header["Header (.overlay-header) z-index: 3"] --> Panels["Inner Panels (.glass-panel) z-index: 2"]
Panels --> Container["Container (.overlay-container) z-index: 2"]
IntMode["InterviewMode z-index: 10000"] --> Header
```

**Diagram sources**
- [glassmorphism.css](file://src/styles/glassmorphism.css#L114-L121)
- [interview-mode.css](file://src/styles/interview-mode.css#L2-L8)

**Section sources**
- [glassmorphism.css](file://src/styles/glassmorphism.css#L114-L121)
- [interview-mode.css](file://src/styles/interview-mode.css#L2-L8)

### Relationship Between Overlay System and Electron Window Management
- The main window is created with always-on-top and content protection to prevent screen sharing.
- Positioning helpers center the window under the camera or reset to a default top-right position.
- IPC channels expose window control and state listeners to the renderer.

```mermaid
graph TB
subgraph "Electron Main"
Create["createWindow()"]
Center["centerWindow()"]
Reset["resetWindowPosition()"]
IPC["registerIpcHandlers()"]
end
subgraph "Renderer"
PreloadAPI["preload.ts exposeInMainWorld"]
HookWS["useWindowState.ts"]
Overlay["OverlayContainer.tsx"]
end
Create --> IPC
Center --> Create
Reset --> Create
PreloadAPI --> HookWS
HookWS --> Overlay
```

**Diagram sources**
- [window-manager.ts](file://electron/window-manager.ts#L13-L75)
- [window-manager.ts](file://electron/window-manager.ts#L114-L143)
- [main.ts](file://electron/main.ts#L124-L144)
- [preload.ts](file://electron/preload.ts#L3-L25)
- [useWindowState.ts](file://src/hooks/useWindowState.ts#L3-L37)

**Section sources**
- [window-manager.ts](file://electron/window-manager.ts#L13-L75)
- [window-manager.ts](file://electron/window-manager.ts#L114-L143)
- [main.ts](file://electron/main.ts#L124-L144)
- [preload.ts](file://electron/preload.ts#L3-L25)

### Component Lifecycle, Rendering Optimization, and Performance Considerations
- Lifecycle: App initializes state via hooks, then passes props to OverlayContainer. OverlayContainer renders panels and reacts to visibility changes.
- Rendering optimization:
  - Use of glass-morphism with backdrop-filter is GPU-accelerated where supported.
  - InterviewMode uses lightweight transitions and hides off-screen when idle.
  - Conditional rendering reduces DOM nodes when panels are not active.
- Performance considerations:
  - Limit heavy computations in render paths; memoize derived props.
  - Debounce or throttle frequent updates (e.g., transcript buffer).
  - Use CSS transforms for animations to avoid layout thrashing.
  - Keep z-index stacking minimal to reduce paint complexity.

[No sources needed since this section provides general guidance]

## Dependency Analysis
The overlay system exhibits clear separation of concerns:
- Renderer depends on Electron IPC for window control.
- OverlayContainer depends on feature hooks for state and callbacks.
- Styles define visual behavior independent of logic.

```mermaid
graph TB
App["App.tsx"] --> Overlay["OverlayContainer.tsx"]
Overlay --> GlassPanel["GlassPanel.tsx"]
Overlay --> Panels["Feature Panels"]
App --> Hooks["Hooks (useWindowState, useAudioCapture, etc.)"]
App --> ElectronMain["Electron Main (main.ts)"]
ElectronMain --> WindowManager["window-manager.ts"]
ElectronMain --> Preload["preload.ts"]
Overlay --> CSS["glassmorphism.css"]
App --> IntMode["InterviewMode.tsx"]
IntMode --> IntCSS["interview-mode.css"]
```

**Diagram sources**
- [App.tsx](file://src/App.tsx#L15-L256)
- [OverlayContainer.tsx](file://src/components/OverlayContainer.tsx#L83-L282)
- [GlassPanel.tsx](file://src/components/GlassPanel.tsx#L8-L14)
- [glassmorphism.css](file://src/styles/glassmorphism.css#L40-L138)
- [InterviewMode.tsx](file://src/components/InterviewMode.tsx#L17-L237)
- [interview-mode.css](file://src/styles/interview-mode.css#L1-L384)
- [main.ts](file://electron/main.ts#L69-L119)
- [window-manager.ts](file://electron/window-manager.ts#L13-L75)
- [preload.ts](file://electron/preload.ts#L3-L129)

**Section sources**
- [App.tsx](file://src/App.tsx#L15-L256)
- [OverlayContainer.tsx](file://src/components/OverlayContainer.tsx#L83-L282)
- [glassmorphism.css](file://src/styles/glassmorphism.css#L40-L138)
- [interview-mode.css](file://src/styles/interview-mode.css#L1-L384)
- [window-manager.ts](file://electron/window-manager.ts#L13-L75)
- [main.ts](file://electron/main.ts#L69-L119)
- [preload.ts](file://electron/preload.ts#L3-L129)

## Performance Considerations
- Prefer CSS-based animations and transitions for UI changes.
- Minimize re-renders by passing memoized callbacks and stable references.
- Defer non-critical work to idle periods or background threads.
- Monitor GPU resource usage due to backdrop-filter and blur effects.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and remedies:
- Window not responding to show/hide:
  - Verify IPC registration in Electron Main and event listeners in the renderer.
  - Confirm content protection and window flags are set appropriately.
- Panels not visible:
  - Check z-index stacking and ensure header drag region does not overlap interactive areas.
  - Validate that isVisible prop is propagated correctly from useWindowState.
- InterviewMode not appearing:
  - Ensure InterviewMode.isActive is true and there is content to display.
  - Confirm keyboard shortcuts and hover triggers are not blocked by other overlays.

**Section sources**
- [useWindowState.ts](file://src/hooks/useWindowState.ts#L3-L37)
- [glassmorphism.css](file://src/styles/glassmorphism.css#L114-L121)
- [interview-mode.css](file://src/styles/interview-mode.css#L114-L120)
- [window-manager.ts](file://electron/window-manager.ts#L81-L109)
- [main.ts](file://electron/main.ts#L124-L144)

## Conclusion
The overlay container architecture provides a robust, stealthy UI foundation for Interview Copilot. By composing panels within a glass-morphism shell, coordinating visibility through Electron IPC, and leveraging InterviewMode for minimal overlay operation, the system balances functionality and unobtrusiveness. Clear separation of concerns, optimized rendering, and well-defined z-index stacking contribute to a responsive and maintainable design.