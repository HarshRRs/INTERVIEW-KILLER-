# Tesseract OCR Service

<cite>
**Referenced Files in This Document**
- [ocr-service.ts](file://electron/services/ocr-service.ts)
- [ocr-overlay.ts](file://electron/ocr-overlay.ts)
- [main.ts](file://electron/main.ts)
- [preload.ts](file://electron/preload.ts)
- [useOCR.ts](file://src/hooks/useOCR.ts)
- [OCRStatus.tsx](file://src/components/OCRStatus.tsx)
- [app-config.ts](file://electron/config/app-config.ts)
- [error-handler.ts](file://electron/services/error-handler.ts)
- [window-manager.ts](file://electron/window-manager.ts)
- [package-lock.json](file://package-lock.json)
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
This document explains the Tesseract.js OCR service implementation in the Interview Copilot application. It covers worker initialization, memory management, lifecycle control, the end-to-end image processing pipeline from screenshot capture to text extraction, configuration options, async processing model, error handling, progress tracking, and troubleshooting guidance. The implementation integrates Electron's main process, preload bridge, renderer React hooks, and UI components to deliver a robust OCR experience.

## Project Structure
The OCR functionality spans three layers:
- Main process: orchestrates OCR selection, captures screenshots, and coordinates worker usage.
- Service layer: manages the Tesseract worker lifecycle and image recognition.
- Renderer layer: exposes hooks and UI components for user interaction and status reporting.

```mermaid
graph TB
subgraph "Renderer (React)"
UI["UI Components<br/>OCRStatus.tsx"]
Hook["Hooks<br/>useOCR.ts"]
Preload["Preload Bridge<br/>preload.ts"]
end
subgraph "Main Process (Electron)"
Main["Main Process<br/>main.ts"]
Overlay["OCR Overlay<br/>ocr-overlay.ts"]
Config["Config<br/>app-config.ts"]
end
subgraph "Service Layer"
Service["OCR Service<br/>ocr-service.ts"]
Worker["Tesseract Worker<br/>tesseract.js"]
end
UI --> Hook
Hook --> Preload
Preload --> Main
Main --> Overlay
Overlay --> Service
Service --> Worker
```

**Diagram sources**
- [main.ts](file://electron/main.ts#L198-L200)
- [ocr-overlay.ts](file://electron/ocr-overlay.ts#L106-L156)
- [ocr-service.ts](file://electron/services/ocr-service.ts#L3-L50)
- [useOCR.ts](file://src/hooks/useOCR.ts#L12-L72)
- [preload.ts](file://electron/preload.ts#L84-L103)
- [app-config.ts](file://electron/config/app-config.ts#L49-L53)

**Section sources**
- [main.ts](file://electron/main.ts#L198-L200)
- [ocr-overlay.ts](file://electron/ocr-overlay.ts#L106-L156)
- [ocr-service.ts](file://electron/services/ocr-service.ts#L3-L50)
- [useOCR.ts](file://src/hooks/useOCR.ts#L12-L72)
- [preload.ts](file://electron/preload.ts#L84-L103)
- [app-config.ts](file://electron/config/app-config.ts#L49-L53)

## Core Components
- OCRService: encapsulates Tesseract worker creation, image recognition, and termination. It tracks initialization state to prevent redundant workers and exposes a logger callback for progress reporting.
- OCR Overlay: creates an overlay window for region selection, captures the screen, crops the selected region, converts it to a data URL, and triggers OCR processing.
- Main Process Handlers: registers IPC handlers for OCR start selection and forwards events back to the renderer.
- Preload Bridge: exposes typed IPC methods to the renderer, including OCR event listeners.
- React Hook and UI: manage UI state for OCR selection, processing, and error feedback.

Key implementation references:
- Worker initialization and progress logging: [initialize](file://electron/services/ocr-service.ts#L7-L22)
- Image processing and error handling: [processImage](file://electron/services/ocr-service.ts#L24-L40)
- Overlay selection and screen capture: [startOCRSelection](file://electron/ocr-overlay.ts#L106-L156), [handleSelectionComplete](file://electron/ocr-overlay.ts#L165-L211)
- IPC registration: [registerIpcHandlers](file://electron/main.ts#L198-L200)
- Renderer bridge: [preload electronAPI](file://electron/preload.ts#L84-L103)
- UI state and listeners: [useOCR hook](file://src/hooks/useOCR.ts#L12-L72), [OCRStatus component](file://src/components/OCRStatus.tsx#L9-L36)

**Section sources**
- [ocr-service.ts](file://electron/services/ocr-service.ts#L3-L50)
- [ocr-overlay.ts](file://electron/ocr-overlay.ts#L106-L211)
- [main.ts](file://electron/main.ts#L198-L200)
- [preload.ts](file://electron/preload.ts#L84-L103)
- [useOCR.ts](file://src/hooks/useOCR.ts#L12-L72)
- [OCRStatus.tsx](file://src/components/OCRStatus.tsx#L9-L36)

## Architecture Overview
The OCR pipeline follows an asynchronous, event-driven flow:
1. User initiates OCR selection via the UI.
2. Renderer invokes IPC to start the overlay.
3. Main process opens an overlay window and listens for selection events.
4. Upon selection, the main process captures the screen, crops to the selection, and sends the image data URL to the OCR service.
5. The OCR service initializes the worker (if needed) and recognizes text from the image.
6. Results are sent back to the renderer via IPC, updating UI state.

```mermaid
sequenceDiagram
participant UI as "Renderer UI<br/>OCRStatus.tsx"
participant Hook as "Hook<br/>useOCR.ts"
participant Pre as "Preload<br/>preload.ts"
participant Main as "Main Process<br/>main.ts"
participant Overlay as "Overlay<br/>ocr-overlay.ts"
participant Service as "OCRService<br/>ocr-service.ts"
participant Worker as "Tesseract Worker"
UI->>Hook : "User clicks OCR button"
Hook->>Pre : "startOCRSelection()"
Pre->>Main : "ipcRenderer.invoke('ocr : start-selection')"
Main->>Overlay : "startOCRSelection()"
Overlay->>Overlay : "Render overlay and capture selection"
Overlay->>Main : "Send selection rectangle"
Main->>Main : "Capture screen and crop selection"
Main->>Service : "processImage(imageDataURL)"
Service->>Service : "initialize() if needed"
Service->>Worker : "recognize(imageDataURL)"
Worker-->>Service : "result { data.text }"
Service-->>Main : "extracted text"
Main-->>Pre : "ocr : text-extracted"
Pre-->>Hook : "onOCRTextExtracted callback"
Hook-->>UI : "Update UI state"
```

**Diagram sources**
- [useOCR.ts](file://src/hooks/useOCR.ts#L51-L56)
- [preload.ts](file://electron/preload.ts#L84-L103)
- [main.ts](file://electron/main.ts#L198-L200)
- [ocr-overlay.ts](file://electron/ocr-overlay.ts#L165-L211)
- [ocr-service.ts](file://electron/services/ocr-service.ts#L24-L40)

## Detailed Component Analysis

### OCRService: Worker Lifecycle and Processing
The OCRService manages a single Tesseract worker instance with initialization guards and graceful termination:
- Initialization guard prevents concurrent initialization and duplicate workers.
- Progress tracking is achieved via the logger callback, which logs progress when the status indicates text recognition.
- Recognition returns trimmed text; errors are normalized to user-friendly messages.
- Termination releases the worker and resets internal state.

```mermaid
classDiagram
class OCRService {
-worker : Tesseract.Worker | null
-isInitializing : boolean
+initialize() Promise~void~
+processImage(imageDataURL : string) Promise~string~
+terminate() Promise~void~
}
class TesseractWorker {
+recognize(imageDataURL : string) Promise~Result~
+terminate() Promise~void~
}
OCRService --> TesseractWorker : "creates and uses"
```

**Diagram sources**
- [ocr-service.ts](file://electron/services/ocr-service.ts#L3-L50)

**Section sources**
- [ocr-service.ts](file://electron/services/ocr-service.ts#L7-L22)
- [ocr-service.ts](file://electron/services/ocr-service.ts#L24-L40)
- [ocr-service.ts](file://electron/services/ocr-service.ts#L42-L47)

### OCR Overlay: Selection, Capture, and Cropping
The overlay enables users to select a screen region:
- Creates a transparent, always-on-top overlay window covering the primary display.
- Captures mouse events to draw a selection rectangle and emits selection data via console messages.
- Parses selection rectangles and triggers screen capture using Electron’s desktopCapturer.
- Crops the thumbnail to the selection and converts to a data URL for OCR processing.
- Emits IPC events for processing state, results, and errors.

```mermaid
flowchart TD
Start(["Start OCR Selection"]) --> CreateOverlay["Create Transparent Overlay"]
CreateOverlay --> WaitSelection["Wait for Mouse Events"]
WaitSelection --> HasSelection{"Selection Large Enough?"}
HasSelection --> |No| Cancel["Send 'ocr:cancelled'"]
HasSelection --> |Yes| Capture["desktopCapturer.getSources()"]
Capture --> Thumbnail["Get Thumbnail"]
Thumbnail --> Crop["Crop to Selection Rectangle"]
Crop --> ToDataURL["Convert to Data URL"]
ToDataURL --> Process["ocrService.processImage()"]
Process --> Result{"Text Detected?"}
Result --> |Yes| Success["Send 'ocr:text-extracted'"]
Result --> |No| NoText["Send 'ocr:error': No text detected"]
Cancel --> End(["End"])
Success --> End
NoText --> End
```

**Diagram sources**
- [ocr-overlay.ts](file://electron/ocr-overlay.ts#L106-L156)
- [ocr-overlay.ts](file://electron/ocr-overlay.ts#L165-L211)

**Section sources**
- [ocr-overlay.ts](file://electron/ocr-overlay.ts#L106-L156)
- [ocr-overlay.ts](file://electron/ocr-overlay.ts#L165-L211)

### Main Process: IPC Handlers and Event Flow
The main process registers an IPC handler to start OCR selection and forwards OCR events to the renderer:
- Registers 'ocr:start-selection' handler that delegates to the overlay module.
- Sends 'ocr:processing', 'ocr:text-extracted', 'ocr:cancelled', and 'ocr:error' events to the renderer via the preload bridge.

```mermaid
sequenceDiagram
participant Pre as "Preload<br/>preload.ts"
participant Main as "Main<br/>main.ts"
participant Overlay as "Overlay<br/>ocr-overlay.ts"
Pre->>Main : "invoke('ocr : start-selection')"
Main->>Overlay : "startOCRSelection()"
Overlay-->>Main : "Selection complete/cancelled"
Main-->>Pre : "ocr : processing / ocr : text-extracted / ocr : cancelled / ocr : error"
```

**Diagram sources**
- [main.ts](file://electron/main.ts#L198-L200)
- [preload.ts](file://electron/preload.ts#L84-L103)

**Section sources**
- [main.ts](file://electron/main.ts#L198-L200)
- [preload.ts](file://electron/preload.ts#L84-L103)

### Renderer Integration: Hooks and UI
The renderer integrates OCR via a React hook and UI component:
- useOCR sets up listeners for OCR events, toggles UI states, and exposes actions to start capture and clear results.
- The preload bridge exposes typed IPC methods for OCR events.
- The UI component displays status messages for selection, processing, and errors.

```mermaid
sequenceDiagram
participant Hook as "useOCR.ts"
participant Pre as "preload.ts"
participant Main as "main.ts"
participant Overlay as "ocr-overlay.ts"
participant Service as "ocr-service.ts"
Hook->>Pre : "startOCRSelection()"
Pre->>Main : "invoke('ocr : start-selection')"
Main->>Overlay : "startOCRSelection()"
Overlay->>Service : "processImage(imageDataURL)"
Service-->>Overlay : "text result"
Overlay-->>Pre : "ocr : text-extracted"
Pre-->>Hook : "onOCRTextExtracted"
Hook-->>Hook : "Update state and UI"
```

**Diagram sources**
- [useOCR.ts](file://src/hooks/useOCR.ts#L18-L49)
- [preload.ts](file://electron/preload.ts#L84-L103)
- [ocr-overlay.ts](file://electron/ocr-overlay.ts#L187-L200)
- [ocr-service.ts](file://electron/services/ocr-service.ts#L24-L40)

**Section sources**
- [useOCR.ts](file://src/hooks/useOCR.ts#L12-L72)
- [preload.ts](file://electron/preload.ts#L84-L103)
- [OCRStatus.tsx](file://src/components/OCRStatus.tsx#L9-L36)

## Dependency Analysis
External dependencies relevant to OCR:
- tesseract.js: OCR engine with WebAssembly core and language pack support.
- tesseract.js-core: Core WASM runtime for OCR processing.
- wasm-feature-detect: Detects WASM capabilities in the environment.
- zlibjs and bmp-js: Additional dependencies for image handling.

```mermaid
graph TB
App["Interview Copilot App"]
Tesseract["tesseract.js"]
Core["tesseract.js-core"]
WasmDetect["wasm-feature-detect"]
Zlib["zlibjs"]
Bmp["bmp-js"]
App --> Tesseract
Tesseract --> Core
Tesseract --> WasmDetect
Tesseract --> Zlib
Tesseract --> Bmp
```

**Diagram sources**
- [package-lock.json](file://package-lock.json#L9576-L9595)

**Section sources**
- [package-lock.json](file://package-lock.json#L9576-L9595)

## Performance Considerations
- Worker reuse: The service maintains a single worker instance to avoid repeated initialization overhead. Terminate the worker when not in use to free memory.
- Progress reporting: The logger callback provides progress updates during recognition, enabling responsive UI feedback.
- Image size: Cropping to the selection rectangle reduces unnecessary processing. Ensure selections meet minimum size thresholds to improve accuracy.
- Concurrency: Initialization is guarded against concurrent calls, preventing race conditions and redundant work.
- Memory management: Explicitly terminate the worker when the application closes or when switching contexts to prevent memory leaks.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common OCR issues and resolutions:
- Worker initialization failures:
  - Cause: Network or WASM capability issues when loading language packs.
  - Resolution: Verify environment supports WASM and network connectivity; consider preloading language packs or adjusting worker configuration.
  - Reference: [initialize](file://electron/services/ocr-service.ts#L7-L22)
- No text detected:
  - Cause: Low-quality images, insufficient contrast, or unsupported fonts.
  - Resolution: Improve image quality, adjust lighting, or increase selection area.
  - Reference: [processImage](file://electron/services/ocr-service.ts#L24-L40)
- Screen capture errors:
  - Cause: Desktop capture permissions or empty source list.
  - Resolution: Ensure permissions are granted and handle empty source lists gracefully.
  - Reference: [handleSelectionComplete](file://electron/ocr-overlay.ts#L174-L183)
- Progress reporting not visible:
  - Cause: Logger callback not wired or status not displayed.
  - Resolution: Confirm logger callback is attached and UI reflects processing state.
  - Reference: [logger callback](file://electron/services/ocr-service.ts#L12-L18), [OCRStatus component](file://src/components/OCRStatus.tsx#L22-L27)
- Memory leaks or high memory usage:
  - Cause: Retained worker instances or frequent reinitialization.
  - Resolution: Terminate the worker when idle and reuse the instance.
  - Reference: [terminate](file://electron/services/ocr-service.ts#L42-L47)
- Global error handling:
  - The application sets up global error handlers to log and recover from unexpected failures.
  - Reference: [setupGlobalErrorHandlers](file://electron/services/error-handler.ts#L11-L44)

**Section sources**
- [ocr-service.ts](file://electron/services/ocr-service.ts#L7-L22)
- [ocr-service.ts](file://electron/services/ocr-service.ts#L24-L40)
- [ocr-overlay.ts](file://electron/ocr-overlay.ts#L174-L183)
- [OCRStatus.tsx](file://src/components/OCRStatus.tsx#L22-L27)
- [error-handler.ts](file://electron/services/error-handler.ts#L11-L44)

## Conclusion
The OCR implementation leverages Tesseract.js within an Electron application to provide a seamless screenshot-to-text workflow. The service layer ensures efficient worker lifecycle management, while the main process and renderer components coordinate selection, capture, processing, and UI feedback. By following the configuration, performance, and troubleshooting guidance herein, developers can maintain reliable OCR functionality with optimal resource utilization.