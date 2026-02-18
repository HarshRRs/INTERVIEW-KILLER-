# Screen Overlay System

<cite>
**Referenced Files in This Document**
- [electron/ocr-overlay.ts](file://electron/ocr-overlay.ts)
- [dist-electron/ocr-overlay.js](file://dist-electron/ocr-overlay.js)
- [electron/main.ts](file://electron/main.ts)
- [dist-electron/main.js](file://dist-electron/main.js)
- [electron/preload.ts](file://electron/preload.ts)
- [electron/window-manager.ts](file://electron/window-manager.ts)
- [electron/services/ocr-service.ts](file://electron/services/ocr-service.ts)
- [dist-electron/services/ocr-service.js](file://dist-electron/services/ocr-service.js)
- [src/hooks/useOCR.ts](file://src/hooks/useOCR.ts)
- [src/components/OverlayContainer.tsx](file://src/components/OverlayContainer.tsx)
- [src/components/OCRStatus.tsx](file://src/components/OCRStatus.tsx)
- [src/styles/ocr.css](file://src/styles/ocr.css)
- [electron/config/app-config.ts](file://electron/config/app-config.ts)
- [dist-electron/config/app-config.js](file://dist-electron/config/app-config.js)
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
This document explains the screen overlay system used for OCR region selection. It covers the overlay container architecture, stealth interface design, rendering pipeline, mouse interaction handling, region selection mechanics, visual feedback systems, IPC communication between main and renderer processes, configuration options, performance characteristics, and troubleshooting guidance for positioning and resolution compatibility.

## Project Structure
The OCR overlay spans three layers:
- Main process: Creates and manages the overlay window, captures screen regions, and coordinates OCR processing.
- Preload bridge: Exposes a controlled API surface to the renderer for starting OCR selection and receiving status updates.
- Renderer: Provides UI controls, visual feedback, and orchestrates user interactions.

```mermaid
graph TB
subgraph "Renderer (Electron WebContents)"
UI["OverlayContainer<br/>OCRStatus<br/>useOCR hook"]
UI --> |IPC invoke| Bridge["Preload Bridge"]
end
subgraph "Main Process"
Main["Main Process"]
WM["Window Manager"]
Overlay["OCR Overlay Window"]
OCRSvc["OCR Service"]
Main --> |register IPC| Bridge
Main --> |create| Overlay
Overlay --> |desktopCapturer| Screen["Screen Capture"]
Overlay --> |Tesseract| OCRSvc
Overlay --> |IPC events| UI
end
Bridge --> |invoke| Main
Main --> |send events| UI
```

**Diagram sources**
- [electron/main.ts](file://electron/main.ts#L197-L200)
- [electron/preload.ts](file://electron/preload.ts#L84-L103)
- [electron/ocr-overlay.ts](file://electron/ocr-overlay.ts#L106-L156)
- [electron/window-manager.ts](file://electron/window-manager.ts#L13-L75)
- [electron/services/ocr-service.ts](file://electron/services/ocr-service.ts#L24-L40)

**Section sources**
- [electron/main.ts](file://electron/main.ts#L197-L200)
- [electron/preload.ts](file://electron/preload.ts#L84-L103)
- [electron/ocr-overlay.ts](file://electron/ocr-overlay.ts#L106-L156)
- [electron/window-manager.ts](file://electron/window-manager.ts#L13-L75)
- [electron/services/ocr-service.ts](file://electron/services/ocr-service.ts#L24-L40)

## Core Components
- OCR Overlay Window: A transparent, always-on-top, fullscreen BrowserWindow that renders the selection UI and captures user input.
- OCR Service: Manages Tesseract OCR worker lifecycle and performs text recognition.
- Preload Bridge: Exposes safe IPC channels for OCR lifecycle and status events.
- Renderer Hooks and Components: Provide UI controls, status indicators, and orchestrate user actions.

Key responsibilities:
- Overlay creation and teardown
- Mouse event handling for region selection
- Screen capture and cropping
- OCR processing and result propagation
- Visual feedback and user notifications

**Section sources**
- [electron/ocr-overlay.ts](file://electron/ocr-overlay.ts#L106-L156)
- [electron/services/ocr-service.ts](file://electron/services/ocr-service.ts#L24-L40)
- [electron/preload.ts](file://electron/preload.ts#L84-L103)
- [src/hooks/useOCR.ts](file://src/hooks/useOCR.ts#L12-L71)
- [src/components/OCRStatus.tsx](file://src/components/OCRStatus.tsx#L9-L36)

## Architecture Overview
The overlay system uses a data flow that begins in the renderer, crosses to the main process via IPC, and returns processed results back to the renderer.

```mermaid
sequenceDiagram
participant User as "User"
participant Renderer as "Renderer UI"
participant Preload as "Preload Bridge"
participant Main as "Main Process"
participant Overlay as "Overlay Window"
participant Capturer as "Desktop Capturer"
participant OCR as "OCR Service"
User->>Renderer : Click "Start OCR Selection"
Renderer->>Preload : invoke("ocr : start-selection")
Preload->>Main : IPC invoke
Main->>Overlay : create fullscreen transparent window
Overlay->>User : Render selection UI and instructions
User->>Overlay : Drag mouse to select region
Overlay->>Main : console.log("OCR_SELECTION : " + rect) or "OCR_CANCELLED"
Main->>Capturer : getSources({types : ["screen"]})
Capturer-->>Main : thumbnail
Main->>Overlay : crop thumbnail to selection
Overlay->>OCR : processImage(imageDataURL)
OCR-->>Overlay : extracted text
Overlay->>Main : send("ocr : text-extracted") or ("ocr : error")
Main->>Preload : forward status events
Preload->>Renderer : update UI state
```

**Diagram sources**
- [electron/main.ts](file://electron/main.ts#L197-L200)
- [electron/preload.ts](file://electron/preload.ts#L84-L103)
- [electron/ocr-overlay.ts](file://electron/ocr-overlay.ts#L135-L148)
- [electron/ocr-overlay.ts](file://electron/ocr-overlay.ts#L165-L211)
- [electron/services/ocr-service.ts](file://electron/services/ocr-service.ts#L24-L40)

## Detailed Component Analysis

### Overlay Container Architecture
The overlay container is a React component that hosts the OCR status indicator and integrates with the main UI. It receives OCR state flags and displays appropriate feedback.

```mermaid
classDiagram
class OverlayContainer {
+boolean isVisible
+boolean isCapturing
+boolean isListening
+boolean ocrSelecting
+boolean ocrProcessing
+string ocrError
+render()
}
class OCRStatus {
+boolean isSelecting
+boolean isProcessing
+string error
+render()
}
OverlayContainer --> OCRStatus : "renders"
```

**Diagram sources**
- [src/components/OverlayContainer.tsx](file://src/components/OverlayContainer.tsx#L83-L143)
- [src/components/OCRStatus.tsx](file://src/components/OCRStatus.tsx#L9-L36)

**Section sources**
- [src/components/OverlayContainer.tsx](file://src/components/OverlayContainer.tsx#L83-L143)
- [src/components/OCRStatus.tsx](file://src/components/OCRStatus.tsx#L9-L36)

### Mouse Interaction Handling and Region Selection Mechanics
The overlay window renders an HTML document with embedded JavaScript to manage mouse interactions and draw the selection rectangle.

```mermaid
flowchart TD
Start(["Overlay Loaded"]) --> Mousedown["Mouse Down<br/>record startX/startY<br/>show selection element"]
Mousedown --> Mousemove{"Mouse Move?"}
Mousemove --> |Yes| UpdateRect["Compute x,y,width,height<br/>update selection element"]
Mousemove --> |No| Wait["Wait for events"]
UpdateRect --> Mouseup{"Mouse Up?"}
Wait --> Mouseup
Mouseup --> CheckSize{"Selection > minimum size?"}
CheckSize --> |Yes| SendRect["console.log('OCR_SELECTION:'+rect)"]
CheckSize --> |No| Cancel["console.log('OCR_CANCELLED')"]
SendRect --> End(["Main Process Receives Message"])
Cancel --> End
```

**Diagram sources**
- [electron/ocr-overlay.ts](file://electron/ocr-overlay.ts#L46-L101)

**Section sources**
- [electron/ocr-overlay.ts](file://electron/ocr-overlay.ts#L46-L101)

### Visual Feedback Systems
The renderer displays status indicators for OCR operations:
- Selection mode: shows a static "select region" message
- Processing mode: shows a spinner and "scanning text" message
- Error mode: shows an error icon and message

Styling is provided via dedicated CSS rules.

```mermaid
classDiagram
class OCRStatus {
+boolean isSelecting
+boolean isProcessing
+string error
+render()
}
class Styles {
+.ocr-status
+.ocr-status-item
+.ocr-spinner
+.ocr-icon
}
OCRStatus --> Styles : "applies"
```

**Diagram sources**
- [src/components/OCRStatus.tsx](file://src/components/OCRStatus.tsx#L9-L36)
- [src/styles/ocr.css](file://src/styles/ocr.css#L1-L52)

**Section sources**
- [src/components/OCRStatus.tsx](file://src/components/OCRStatus.tsx#L9-L36)
- [src/styles/ocr.css](file://src/styles/ocr.css#L1-L52)

### IPC Communication Between Main and Renderer Processes
The preload bridge exposes typed IPC channels for OCR operations and status events. The main process registers handlers and forwards results back to the renderer.

```mermaid
sequenceDiagram
participant Renderer as "Renderer"
participant Preload as "Preload Bridge"
participant Main as "Main Process"
participant Overlay as "Overlay Window"
Renderer->>Preload : invoke("ocr : start-selection")
Preload->>Main : ipcRenderer.invoke("ocr : start-selection")
Main->>Overlay : createBrowserWindow + loadURL(data : text/html)
Overlay-->>Main : console-message("OCR_SELECTION : ..." or "OCR_CANCELLED")
Main-->>Renderer : webContents.send("ocr : processing"|"ocr : text-extracted"|"ocr : error"|"ocr : cancelled")
Renderer->>Preload : on("ocr : *") listeners
```

**Diagram sources**
- [electron/preload.ts](file://electron/preload.ts#L84-L103)
- [electron/main.ts](file://electron/main.ts#L197-L200)
- [electron/ocr-overlay.ts](file://electron/ocr-overlay.ts#L135-L148)

**Section sources**
- [electron/preload.ts](file://electron/preload.ts#L84-L103)
- [electron/main.ts](file://electron/main.ts#L197-L200)
- [electron/ocr-overlay.ts](file://electron/ocr-overlay.ts#L135-L148)

### OCR Processing Pipeline
After selection, the main process captures the screen, crops the image to the selection, and delegates OCR processing to the OCR service.

```mermaid
flowchart TD
Select(["Selection Complete"]) --> CloseOverlay["Close Overlay Window"]
CloseOverlay --> Delay["Small delay for overlay closure"]
Delay --> Capture["desktopCapturer.getSources()"]
Capture --> Thumbnail["Get thumbnail"]
Thumbnail --> Crop["Crop to selection rect"]
Crop --> ToDataURL["Convert to data URL"]
ToDataURL --> Process["ocrService.processImage()"]
Process --> Result{"Text extracted?"}
Result --> |Yes| Success["Send 'ocr:text-extracted'"]
Result --> |No| Error["Send 'ocr:error'"]
```

**Diagram sources**
- [electron/ocr-overlay.ts](file://electron/ocr-overlay.ts#L165-L211)
- [electron/services/ocr-service.ts](file://electron/services/ocr-service.ts#L24-L40)

**Section sources**
- [electron/ocr-overlay.ts](file://electron/ocr-overlay.ts#L165-L211)
- [electron/services/ocr-service.ts](file://electron/services/ocr-service.ts#L24-L40)

### Configuration Options
The system defines configurable parameters for OCR behavior and keyboard shortcuts.

- OCR configuration:
  - Minimum selection size threshold
  - Worker language path for OCR engine
- Keyboard shortcuts:
  - Toggle overlay
  - Start OCR capture
- Window and application metadata are centralized for maintainability.

**Section sources**
- [electron/config/app-config.ts](file://electron/config/app-config.ts#L49-L59)
- [dist-electron/config/app-config.js](file://dist-electron/config/app-config.js#L77-L86)

## Dependency Analysis
The overlay system exhibits clear separation of concerns with explicit IPC boundaries.

```mermaid
graph TB
Preload["Preload Bridge"] --> Main["Main Process"]
Main --> Overlay["OCR Overlay Window"]
Overlay --> Capturer["Desktop Capturer"]
Overlay --> OCR["OCR Service"]
Main --> Renderer["Renderer UI"]
Renderer --> Hook["useOCR Hook"]
Hook --> Preload
```

**Diagram sources**
- [electron/preload.ts](file://electron/preload.ts#L84-L103)
- [electron/main.ts](file://electron/main.ts#L197-L200)
- [electron/ocr-overlay.ts](file://electron/ocr-overlay.ts#L106-L156)
- [electron/services/ocr-service.ts](file://electron/services/ocr-service.ts#L24-L40)

**Section sources**
- [electron/preload.ts](file://electron/preload.ts#L84-L103)
- [electron/main.ts](file://electron/main.ts#L197-L200)
- [electron/ocr-overlay.ts](file://electron/ocr-overlay.ts#L106-L156)
- [electron/services/ocr-service.ts](file://electron/services/ocr-service.ts#L24-L40)

## Performance Considerations
- Overlay window configuration:
  - Transparent, always-on-top, fullscreen, no resize/move, and context isolation reduce overhead while maintaining stealth.
- Screen capture:
  - Uses thumbnail capture and cropping to minimize memory footprint compared to full-resolution screenshots.
- OCR initialization:
  - Worker is lazily initialized and reused to avoid repeated initialization costs.
- Event-driven flow:
  - Minimal DOM manipulation during selection; updates occur only on mouse move/up.
- Rendering pipeline:
  - Cropped image is converted to data URL for OCR; consider optimizing image quality/resolution if needed.

Recommendations:
- Monitor GPU rasterizer flags and adjust as needed for target platforms.
- Consider debouncing mousemove events for smoother selection rendering.
- Validate OCR worker termination on shutdown to free resources.

**Section sources**
- [electron/ocr-overlay.ts](file://electron/ocr-overlay.ts#L117-L133)
- [electron/ocr-overlay.ts](file://electron/ocr-overlay.ts#L174-L178)
- [electron/services/ocr-service.ts](file://electron/services/ocr-service.ts#L7-L22)
- [electron/window-manager.ts](file://electron/window-manager.ts#L5-L9)

## Troubleshooting Guide
Common issues and remedies:

- Overlay does not appear or remains invisible:
  - Verify overlay window creation and fullscreen flags.
  - Confirm context isolation and web preferences are set correctly.
  - Ensure the overlay window is created before sending IPC commands.

- Selection rectangle not drawn or incorrect:
  - Check mouse event listeners and coordinate calculations.
  - Validate that the selection element is shown and updated on mousemove.

- OCR processing fails or returns no text:
  - Confirm screen capture succeeded and thumbnail exists.
  - Verify OCR worker initialization and language path.
  - Check error events sent to renderer for diagnostics.

- Positioning problems across multiple monitors or high-DPI:
  - Use primary display bounds and work area sizes consistently.
  - Validate coordinate transformations if using multi-monitor setups.

- Accessibility and usability:
  - Provide clear instructions and escape key handling.
  - Ensure visual feedback (selection border, shadow, and spinner) is visible.

**Section sources**
- [electron/ocr-overlay.ts](file://electron/ocr-overlay.ts#L106-L156)
- [electron/ocr-overlay.ts](file://electron/ocr-overlay.ts#L135-L148)
- [electron/ocr-overlay.ts](file://electron/ocr-overlay.ts#L165-L211)
- [electron/services/ocr-service.ts](file://electron/services/ocr-service.ts#L24-L40)

## Conclusion
The screen overlay system provides a stealth, efficient mechanism for OCR region selection. Its layered architecture ensures clean IPC boundaries, robust error handling, and responsive user feedback. By leveraging a transparent, always-on-top overlay and optimized screen capture/cropping, it minimizes system resource usage while delivering reliable OCR extraction. Proper configuration and troubleshooting practices help maintain compatibility across diverse environments and screen setups.