# OCR Integration

<cite>
**Referenced Files in This Document**
- [electron/ocr-overlay.ts](file://electron/ocr-overlay.ts)
- [dist-electron/ocr-overlay.js](file://dist-electron/ocr-overlay.js)
- [electron/services/ocr-service.ts](file://electron/services/ocr-service.ts)
- [dist-electron/services/ocr-service.js](file://dist-electron/services/ocr-service.js)
- [src/components/OverlayContainer.tsx](file://src/components/OverlayContainer.tsx)
- [src/components/OCRStatus.tsx](file://src/components/OCRStatus.tsx)
- [src/hooks/useOCR.ts](file://src/hooks/useOCR.ts)
- [src/styles/ocr.css](file://src/styles/ocr.css)
- [src/types/electron.d.ts](file://src/types/electron.d.ts)
- [electron/preload.ts](file://electron/preload.ts)
- [electron/main.ts](file://electron/main.ts)
- [src/App.tsx](file://src/App.tsx)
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
This document explains the OCR integration system used to capture specific screen regions, extract text using Tesseract.js, and feed the extracted text into the AI interview assistant. It covers the screen region selection overlay, the OCR service implementation, status indicators, the overlay container system, configuration options, performance considerations, and troubleshooting guidance.

## Project Structure
The OCR integration spans three layers:
- Electron main process: screen capture, overlay window lifecycle, and IPC routing
- OCR service: Tesseract.js worker management and image recognition
- Renderer UI: overlay container, status indicators, and React hooks for user interaction

```mermaid
graph TB
subgraph "Renderer (React)"
OCRCSS["OCR Styles<br/>src/styles/ocr.css"]
OCRStatus["OCRStatus Component<br/>src/components/OCRStatus.tsx"]
OverlayContainer["OverlayContainer<br/>src/components/OverlayContainer.tsx"]
UseOCR["useOCR Hook<br/>src/hooks/useOCR.ts"]
App["App Root<br/>src/App.tsx"]
end
subgraph "Electron Preload"
Preload["Preload Bridge<br/>electron/preload.ts"]
end
subgraph "Electron Main"
Main["Main Process<br/>electron/main.ts"]
OCROverlay["OCR Overlay<br/>electron/ocr-overlay.ts"]
end
subgraph "OCR Service"
OCRService["OCRService<br/>electron/services/ocr-service.ts"]
end
App --> OverlayContainer
OverlayContainer --> OCRStatus
OverlayContainer --> UseOCR
UseOCR --> Preload
Preload --> Main
Main --> OCROverlay
OCROverlay --> OCRService
OCRStatus --> OCRCSS
```

**Diagram sources**
- [src/App.tsx](file://src/App.tsx#L1-L226)
- [src/components/OverlayContainer.tsx](file://src/components/OverlayContainer.tsx#L1-L262)
- [src/components/OCRStatus.tsx](file://src/components/OCRStatus.tsx#L1-L37)
- [src/hooks/useOCR.ts](file://src/hooks/useOCR.ts#L1-L72)
- [src/styles/ocr.css](file://src/styles/ocr.css#L1-L52)
- [electron/preload.ts](file://electron/preload.ts#L1-L130)
- [electron/main.ts](file://electron/main.ts#L246-L249)
- [electron/ocr-overlay.ts](file://electron/ocr-overlay.ts#L106-L156)
- [electron/services/ocr-service.ts](file://electron/services/ocr-service.ts#L1-L51)

**Section sources**
- [electron/ocr-overlay.ts](file://electron/ocr-overlay.ts#L1-L218)
- [electron/services/ocr-service.ts](file://electron/services/ocr-service.ts#L1-L51)
- [src/components/OverlayContainer.tsx](file://src/components/OverlayContainer.tsx#L1-L262)
- [src/components/OCRStatus.tsx](file://src/components/OCRStatus.tsx#L1-L37)
- [src/hooks/useOCR.ts](file://src/hooks/useOCR.ts#L1-L72)
- [src/styles/ocr.css](file://src/styles/ocr.css#L1-L52)
- [electron/preload.ts](file://electron/preload.ts#L84-L103)
- [electron/main.ts](file://electron/main.ts#L246-L249)

## Core Components
- Screen region selection overlay: Transparent, always-on-top window with draggable selection area and ESC cancellation
- OCR service: Tesseract.js worker lifecycle, initialization, progress logging, and image recognition
- Renderer hook and UI: React hook to orchestrate OCR capture, status updates, and error handling; UI panel to display OCR status
- IPC bridge: Preload exposes typed Electron API to renderer; main process registers IPC handlers for OCR
- AI integration: When OCR extracts text, the app automatically generates an AI explanation using the extracted content

**Section sources**
- [electron/ocr-overlay.ts](file://electron/ocr-overlay.ts#L106-L156)
- [electron/services/ocr-service.ts](file://electron/services/ocr-service.ts#L7-L47)
- [src/hooks/useOCR.ts](file://src/hooks/useOCR.ts#L12-L71)
- [src/components/OCRStatus.tsx](file://src/components/OCRStatus.tsx#L9-L36)
- [electron/preload.ts](file://electron/preload.ts#L84-L103)
- [electron/main.ts](file://electron/main.ts#L246-L249)
- [src/App.tsx](file://src/App.tsx#L126-L135)

## Architecture Overview
The OCR workflow connects the renderer UI to the Electron main process and the OCR service, then feeds extracted text to the AI system.

```mermaid
sequenceDiagram
participant User as "User"
participant UI as "OverlayContainer/OCRStatus<br/>src/components"
participant Hook as "useOCR Hook<br/>src/hooks/useOCR.ts"
participant Preload as "Preload Bridge<br/>electron/preload.ts"
participant Main as "Main Process<br/>electron/main.ts"
participant Overlay as "OCR Overlay<br/>electron/ocr-overlay.ts"
participant Service as "OCRService<br/>electron/services/ocr-service.ts"
participant AI as "AI Integration<br/>src/App.tsx"
User->>UI : Click "Select Region"
UI->>Hook : startOCRCapture()
Hook->>Preload : window.electronAPI.startOCRSelection()
Preload->>Main : ipcRenderer.invoke('ocr : start-selection')
Main->>Overlay : startOCRSelection()
Overlay->>Overlay : Render overlay, listen for selection/cancel
Overlay-->>Main : console.log('OCR_SELECTION : ' + rect) or 'OCR_CANCELLED'
Main-->>Preload : WebContents events : ocr : processing, ocr : text-extracted, ocr : cancelled, ocr : error
Preload-->>Hook : window.electronAPI.onOCR* callbacks
Hook-->>UI : Update isSelecting/isProcessing/error
Overlay->>Service : processImage(imageDataURL)
Service-->>Overlay : Extracted text
Overlay-->>Main : Send 'ocr : text-extracted' with text
Main-->>AI : App listens for OCR text and triggers AI answer generation
```

**Diagram sources**
- [src/hooks/useOCR.ts](file://src/hooks/useOCR.ts#L18-L49)
- [electron/preload.ts](file://electron/preload.ts#L84-L103)
- [electron/main.ts](file://electron/main.ts#L246-L249)
- [electron/ocr-overlay.ts](file://electron/ocr-overlay.ts#L135-L151)
- [electron/services/ocr-service.ts](file://electron/services/ocr-service.ts#L24-L40)
- [src/App.tsx](file://src/App.tsx#L126-L135)

## Detailed Component Analysis

### Screen Region Selection Overlay
- Purpose: Provide a stealth, transparent overlay for users to drag and select a rectangular region on screen
- Behavior:
  - Fullscreen transparent BrowserWindow with always-on-top and no frame
  - Crosshair cursor, semi-transparent selection rectangle with glow effect
  - Drag-to-select draws the rectangle; minimum size threshold prevents accidental captures
  - ESC cancels selection
  - On selection completion, sends coordinates via console log consumed by main process
- Capture pipeline:
  - Main process receives selection, closes overlay, captures screen thumbnail, crops to selection, converts to data URL
  - Sends processing event to renderer, then recognizes text via OCR service, and emits results

```mermaid
flowchart TD
Start(["Overlay Created"]) --> MouseDown["Mouse Down<br/>Start Position"]
MouseDown --> MouseMove{"Mouse Move?"}
MouseMove --> |Yes| UpdateRect["Update Selection Rectangle"]
MouseMove --> |No| Wait["Wait for Input"]
UpdateRect --> MouseUp{"Mouse Up?"}
Wait --> MouseMove
MouseUp --> ValidSel{"Width/Height > Threshold?"}
ValidSel --> |Yes| SendSel["Send 'OCR_SELECTION' via console.log"]
ValidSel --> |No| Cancel["Send 'OCR_CANCELLED'"]
SendSel --> CloseOverlay["Close Overlay Window"]
Cancel --> CloseOverlay
CloseOverlay --> Capture["desktopCapturer.getSources()"]
Capture --> Crop["Crop Thumbnail to Selection"]
Crop --> ToDataURL["Convert to Data URL"]
ToDataURL --> Recognize["OCRService.processImage()"]
Recognize --> Emit["Send 'ocr:text-extracted' or 'ocr:error'"]
```

**Diagram sources**
- [electron/ocr-overlay.ts](file://electron/ocr-overlay.ts#L46-L104)
- [electron/ocr-overlay.ts](file://electron/ocr-overlay.ts#L135-L151)
- [electron/ocr-overlay.ts](file://electron/ocr-overlay.ts#L165-L211)

**Section sources**
- [electron/ocr-overlay.ts](file://electron/ocr-overlay.ts#L7-L104)
- [electron/ocr-overlay.ts](file://electron/ocr-overlay.ts#L106-L156)
- [electron/ocr-overlay.ts](file://electron/ocr-overlay.ts#L165-L211)

### OCR Service Implementation (Tesseract.js)
- Worker lifecycle:
  - Lazy initialization with single worker per process
  - Initialization logs progress during "recognizing text" status
  - Termination method to free resources
- Processing:
  - Accepts image data URL
  - Calls worker.recognize(), trims result text
  - Throws descriptive errors on failure
- Language support:
  - Current initialization uses English ('eng')
  - Language selection is exposed via settings API; language setter routes to Gemini service configuration

```mermaid
classDiagram
class OCRService {
-worker : Tesseract.Worker
-isInitializing : boolean
+initialize() Promise~void~
+processImage(imageDataURL) Promise~string~
+terminate() Promise~void~
}
```

**Diagram sources**
- [electron/services/ocr-service.ts](file://electron/services/ocr-service.ts#L3-L48)

**Section sources**
- [electron/services/ocr-service.ts](file://electron/services/ocr-service.ts#L7-L47)
- [electron/services/ocr-service.ts](file://electron/services/ocr-service.ts#L24-L40)
- [electron/main.ts](file://electron/main.ts#L313-L317)

### OCR Status Indicators and Progress Tracking
- Renderer displays a floating status panel with:
  - Selecting state: camera icon and "Select region..."
  - Processing state: spinner and "Scanning text..."
  - Error state: warning icon and error message
- Styles define colors, borders, and spinner animation for visual feedback
- Hook manages state transitions and wires IPC listeners for OCR events

```mermaid
flowchart TD
Init["useOCR init"] --> Listen["Add IPC Listeners"]
Listen --> Processing["Receive 'ocr:processing'"]
Processing --> SetProc["Set isProcessing=true, isSelecting=false"]
SetProc --> Text["Receive 'ocr:text-extracted'"]
Text --> SetDone["Set isProcessing=false, set extractedText"]
Text --> ClearErr["Clear error"]
Listen --> Cancelled["Receive 'ocr:cancelled'"]
Cancelled --> Reset["Reset isSelecting=false, isProcessing=false"]
Listen --> Error["Receive 'ocr:error'"]
Error --> SetErr["Set isSelecting=false, isProcessing=false, set error"]
```

**Diagram sources**
- [src/hooks/useOCR.ts](file://src/hooks/useOCR.ts#L18-L49)
- [src/components/OCRStatus.tsx](file://src/components/OCRStatus.tsx#L9-L36)
- [src/styles/ocr.css](file://src/styles/ocr.css#L1-L52)

**Section sources**
- [src/components/OCRStatus.tsx](file://src/components/OCRStatus.tsx#L9-L36)
- [src/styles/ocr.css](file://src/styles/ocr.css#L1-L52)
- [src/hooks/useOCR.ts](file://src/hooks/useOCR.ts#L18-L49)

### Overlay Container System and Stealth Interface Design
- OverlayContainer composes multiple panels including OCR status indicator
- Uses a glass-morphism panel style and a scanline decorative element
- Integrates OCR state into the overall UI flow alongside audio capture, AI answers, and session controls
- Provides a hotkey hint and maintains a consistent layout for unobtrusive operation

```mermaid
graph TB
OverlayContainer["OverlayContainer<br/>src/components/OverlayContainer.tsx"]
OCRStatus["OCRStatus<br/>src/components/OCRStatus.tsx"]
GlassPanel["Glass Panels<br/>src/styles/glassmorphism.css"]
Scanline["Scanline Decor<br/>src/components/OverlayContainer.tsx"]
OverlayContainer --> OCRStatus
OverlayContainer --> GlassPanel
OverlayContainer --> Scanline
```

**Diagram sources**
- [src/components/OverlayContainer.tsx](file://src/components/OverlayContainer.tsx#L139-L259)
- [src/components/OCRStatus.tsx](file://src/components/OCRStatus.tsx#L1-L37)

**Section sources**
- [src/components/OverlayContainer.tsx](file://src/components/OverlayContainer.tsx#L139-L259)

### AI Explanation Pipeline Using Extracted Text
- When OCR extracts text, the app automatically constructs a question asking the AI to explain the captured content
- Generates an AI answer and clears OCR state to prevent repeated triggers
- Works only when API key is configured and valid, and AI is not currently generating

```mermaid
sequenceDiagram
participant OCR as "OCR Hook<br/>src/hooks/useOCR.ts"
participant App as "App Root<br/>src/App.tsx"
participant AI as "AI Service<br/>electron/main.ts"
OCR-->>App : extractedText
App->>App : Build explanation question
App->>AI : generateAnswer(question)
AI-->>App : Stream chunks and final answer
App->>App : Clear OCR state
```

**Diagram sources**
- [src/hooks/useOCR.ts](file://src/hooks/useOCR.ts#L24-L27)
- [src/App.tsx](file://src/App.tsx#L126-L135)
- [electron/main.ts](file://electron/main.ts#L222-L227)

**Section sources**
- [src/App.tsx](file://src/App.tsx#L126-L135)

### Configuration Options
- Language selection:
  - Supported languages are defined in types and exposed via settings IPC handlers
  - Current OCR worker is initialized with English; language setter routes to Gemini service configuration
- Accuracy and processing parameters:
  - OCR service uses Tesseract defaults; no explicit parameters are exposed in the current implementation
  - Progress logging is enabled during recognition

**Section sources**
- [src/types/electron.d.ts](file://src/types/electron.d.ts#L5-L12)
- [electron/main.ts](file://electron/main.ts#L308-L321)
- [electron/services/ocr-service.ts](file://electron/services/ocr-service.ts#L12-L18)

## Dependency Analysis
- Renderer depends on preload bridge for typed IPC calls
- Main process depends on overlay module for screen capture and OCR service for text recognition
- Overlay module depends on Electron APIs for screen capture and Tesseract.js for OCR
- App orchestrates OCR results into AI generation

```mermaid
graph LR
UseOCR["useOCR.ts"] --> Preload["preload.ts"]
Preload --> Main["main.ts"]
Main --> OCROverlay["ocr-overlay.ts"]
OCROverlay --> OCRService["ocr-service.ts"]
OCROverlay --> App["App.tsx"]
App --> AI["AI Generation"]
```

**Diagram sources**
- [src/hooks/useOCR.ts](file://src/hooks/useOCR.ts#L1-L72)
- [electron/preload.ts](file://electron/preload.ts#L84-L103)
- [electron/main.ts](file://electron/main.ts#L246-L249)
- [electron/ocr-overlay.ts](file://electron/ocr-overlay.ts#L1-L218)
- [electron/services/ocr-service.ts](file://electron/services/ocr-service.ts#L1-L51)
- [src/App.tsx](file://src/App.tsx#L126-L135)

**Section sources**
- [electron/main.ts](file://electron/main.ts#L246-L249)
- [electron/ocr-overlay.ts](file://electron/ocr-overlay.ts#L1-L218)
- [electron/services/ocr-service.ts](file://electron/services/ocr-service.ts#L1-L51)
- [electron/preload.ts](file://electron/preload.ts#L84-L103)
- [src/hooks/useOCR.ts](file://src/hooks/useOCR.ts#L1-L72)
- [src/App.tsx](file://src/App.tsx#L126-L135)

## Performance Considerations
- Large images:
  - Cropping to selection reduces payload size; ensure selection area remains reasonable to avoid heavy processing
  - Consider scaling thumbnails or reducing resolution before OCR if performance is constrained
- Real-time processing:
  - Overlay closes before capture to minimize latency; a small delay ensures overlay termination before capture
  - Tesseract worker is reused; avoid frequent reinitialization
- Rendering overhead:
  - Overlay uses minimal DOM; keep selection rectangle updates efficient
  - Status spinner animation is lightweight; avoid excessive re-renders by batching state updates
- Memory and CPU:
  - Terminate OCR worker when not in use to free memory
  - Limit concurrent OCR requests; queue or debounce user actions

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
- OCR does not start or selection is ignored:
  - Verify overlay window creation and console message handling
  - Ensure minimum selection size threshold is met
- No text detected:
  - Confirm image quality and contrast; OCR requires clear text
  - Try adjusting selection area to focus on text-only regions
- OCR error messages:
  - Check IPC listeners removal and proper cleanup on unmount
  - Review error propagation from OCR service to renderer
- Language issues:
  - Confirm language setting is applied; current OCR worker uses English
  - Ensure language configuration is valid per supported set
- System compatibility:
  - Desktop capture permissions may vary by OS; ensure app has necessary permissions
  - Overlay transparency and always-on-top behavior depend on platform support

**Section sources**
- [electron/ocr-overlay.ts](file://electron/ocr-overlay.ts#L135-L151)
- [electron/ocr-overlay.ts](file://electron/ocr-overlay.ts#L180-L183)
- [electron/services/ocr-service.ts](file://electron/services/ocr-service.ts#L33-L40)
- [src/hooks/useOCR.ts](file://src/hooks/useOCR.ts#L46-L49)
- [electron/main.ts](file://electron/main.ts#L313-L317)

## Conclusion
The OCR integration provides a seamless, stealthy way to capture screen regions, extract text, and leverage AI explanations for technical interviews. The overlay offers intuitive selection, the OCR service efficiently manages Tesseract.js workers, and the UI clearly communicates status and errors. With language configuration and potential performance tuning, the system supports reliable, real-time assistance during interviews.