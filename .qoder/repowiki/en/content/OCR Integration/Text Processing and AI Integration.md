# Text Processing and AI Integration

<cite>
**Referenced Files in This Document**
- [main.ts](file://electron/main.ts)
- [preload.ts](file://electron/preload.ts)
- [ocr-overlay.ts](file://electron/ocr-overlay.ts)
- [ocr-service.ts](file://electron/services/ocr-service.ts)
- [gemini-service.ts](file://electron/services/gemini-service.ts)
- [context-manager.ts](file://electron/services/context-manager.ts)
- [prompt-templates.ts](file://electron/utils/prompt-templates.ts)
- [app-config.ts](file://electron/config/app-config.ts)
- [error-handler.ts](file://electron/services/error-handler.ts)
- [useOCR.ts](file://src/hooks/useOCR.ts)
- [useAIResponse.ts](file://src/hooks/useAIResponse.ts)
- [OCRStatus.tsx](file://src/components/OCRStatus.tsx)
- [StatusIndicator.tsx](file://src/components/StatusIndicator.tsx)
- [ai.d.ts](file://src/types/ai.d.ts)
- [session.d.ts](file://src/types/session.d.ts)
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
This document explains the end-to-end text processing workflow from OCR extraction to AI explanation generation. It covers how extracted text is captured, processed, cleaned, and formatted for AI consumption, how the system integrates with AI services to produce answers and follow-up suggestions, and how status indicators and progress tracking are implemented. It also documents error handling, fallback mechanisms, user feedback, configuration options, performance optimization strategies, and troubleshooting guidance for bottlenecks and integration issues.

## Project Structure
The application is an Electron-based desktop app with a renderer React UI and a main process that orchestrates OCR, AI, context management, sessions, and IPC communication. Key areas:
- Main process orchestrator and IPC registration
- Preload bridge exposing safe APIs to the renderer
- OCR capture overlay and service
- AI service integrating with Gemini
- Context manager for resume/job description
- Prompt templates for AI instructions
- Configuration constants and validation utilities
- Renderer hooks and UI components for status and feedback

```mermaid
graph TB
subgraph "Renderer (React)"
Hooks["Hooks<br/>useOCR.ts, useAIResponse.ts"]
UI["Components<br/>OCRStatus.tsx, StatusIndicator.tsx"]
end
subgraph "Preload Bridge"
Preload["preload.ts"]
end
subgraph "Main Process"
Main["main.ts"]
OCREvt["ocr-overlay.ts"]
OCRSvc["services/ocr-service.ts"]
Gemini["services/gemini-service.ts"]
CtxMgr["services/context-manager.ts"]
Prompt["utils/prompt-templates.ts"]
Cfg["config/app-config.ts"]
Err["services/error-handler.ts"]
end
Hooks --> Preload
UI --> Preload
Preload --> Main
Main --> OCREvt
OCREvt --> OCRSvc
Main --> Gemini
Main --> CtxMgr
Gemini --> Prompt
Main --> Err
Cfg --> Main
```

**Diagram sources**
- [main.ts](file://electron/main.ts#L124-L334)
- [preload.ts](file://electron/preload.ts#L3-L129)
- [ocr-overlay.ts](file://electron/ocr-overlay.ts#L106-L217)
- [ocr-service.ts](file://electron/services/ocr-service.ts#L1-L51)
- [gemini-service.ts](file://electron/services/gemini-service.ts#L22-L215)
- [context-manager.ts](file://electron/services/context-manager.ts#L62-L267)
- [prompt-templates.ts](file://electron/utils/prompt-templates.ts#L27-L141)
- [app-config.ts](file://electron/config/app-config.ts#L30-L94)
- [error-handler.ts](file://electron/services/error-handler.ts#L11-L130)

**Section sources**
- [main.ts](file://electron/main.ts#L1-L335)
- [preload.ts](file://electron/preload.ts#L1-L130)

## Core Components
- OCR capture overlay and service: Captures a screen region, crops the screenshot, and runs OCR to extract text.
- AI service: Builds prompts from context and conversation history, streams AI responses, and generates follow-up questions.
- Context manager: Manages resume and job description uploads, parsing, and storage.
- Prompt templates: Construct structured prompts and language-specific instructions.
- Configuration: Centralized constants for AI model, OCR, timeouts, and storage.
- Renderer hooks and UI: Provide status indicators, progress tracking, and user feedback for OCR and AI operations.

**Section sources**
- [ocr-overlay.ts](file://electron/ocr-overlay.ts#L106-L217)
- [ocr-service.ts](file://electron/services/ocr-service.ts#L1-L51)
- [gemini-service.ts](file://electron/services/gemini-service.ts#L22-L215)
- [context-manager.ts](file://electron/services/context-manager.ts#L62-L267)
- [prompt-templates.ts](file://electron/utils/prompt-templates.ts#L27-L141)
- [app-config.ts](file://electron/config/app-config.ts#L30-L94)
- [useOCR.ts](file://src/hooks/useOCR.ts#L12-L71)
- [useAIResponse.ts](file://src/hooks/useAIResponse.ts#L4-L67)
- [OCRStatus.tsx](file://src/components/OCRStatus.tsx#L9-L36)
- [StatusIndicator.tsx](file://src/components/StatusIndicator.tsx#L5-L11)

## Architecture Overview
The workflow spans three major phases:
1) OCR extraction: User selects a screen region → overlay captures and crops image → OCR service recognizes text.
2) Text preprocessing and formatting: Extracted text is trimmed and forwarded to the renderer for immediate display; AI prompts are built from context and conversation history.
3) AI explanation generation: AI service streams response chunks to the renderer, completes the answer, and optionally generates follow-ups.

```mermaid
sequenceDiagram
participant User as "User"
participant UI as "Renderer UI"
participant Hook as "useOCR Hook"
participant Preload as "preload.ts"
participant Main as "main.ts"
participant Overlay as "ocr-overlay.ts"
participant OCR as "ocr-service.ts"
participant Ctx as "context-manager.ts"
participant Prompt as "prompt-templates.ts"
participant Gemini as "gemini-service.ts"
User->>UI : Trigger OCR selection
UI->>Hook : startOCRCapture()
Hook->>Preload : window.electronAPI.startOCRSelection()
Preload->>Main : ipc invoke("ocr : start-selection")
Main->>Overlay : startOCRSelection()
Overlay->>Overlay : Capture screen region
Overlay->>OCR : processImage(imageDataURL)
OCR-->>Overlay : extractedText
Overlay->>Main : ipc emit("ocr : text-extracted"/"ocr : error")
Main-->>UI : "ocr : text-extracted"/"ocr : error"
UI-->>User : Show extracted text or error
User->>UI : Submit question
UI->>Hook : generateAnswer(question)
Hook->>Preload : window.electronAPI.generateAnswer(question)
Preload->>Main : ipc invoke("ai : generate-answer", question)
Main->>Ctx : getContext()
Main->>Gemini : generateAnswer(question, context, mainWindow)
Gemini->>Prompt : buildPrompt(...)
Gemini-->>Main : stream chunks
Main-->>UI : "ai : response-chunk"
Main-->>UI : "ai : response-complete"
Main-->>UI : "ai : response-error" (if any)
```

**Diagram sources**
- [useOCR.ts](file://src/hooks/useOCR.ts#L51-L56)
- [preload.ts](file://electron/preload.ts#L84-L103)
- [main.ts](file://electron/main.ts#L246-L249)
- [ocr-overlay.ts](file://electron/ocr-overlay.ts#L165-L211)
- [ocr-service.ts](file://electron/services/ocr-service.ts#L24-L40)
- [context-manager.ts](file://electron/services/context-manager.ts#L246-L251)
- [prompt-templates.ts](file://electron/utils/prompt-templates.ts#L27-L111)
- [gemini-service.ts](file://electron/services/gemini-service.ts#L102-L160)

## Detailed Component Analysis

### OCR Extraction Pipeline
- Overlay capture: Fullscreen transparent overlay allows user to drag a selection rectangle. Selection coordinates are sent via console messages captured by the main process.
- Screen capture and cropping: Uses desktopCapturer to capture the screen and crop to the selected rectangle.
- OCR processing: Passes cropped image to OCR service which initializes a worker, recognizes text, and returns trimmed text.
- Status and error propagation: Emits events for processing, completion, cancellation, and errors; renderer updates UI accordingly.

```mermaid
flowchart TD
Start(["User starts OCR"]) --> Select["Overlay: Drag selection"]
Select --> Validate{"Selection large enough?"}
Validate --> |No| Cancel["Cancel selection"]
Validate --> |Yes| Capture["Capture screen thumbnail"]
Capture --> Crop["Crop to selection"]
Crop --> ToDataURL["Convert to data URL"]
ToDataURL --> InitOCR["Initialize OCR worker"]
InitOCR --> Recognize["Recognize text"]
Recognize --> HasText{"Text found?"}
HasText --> |Yes| EmitText["Send 'ocr:text-extracted'"]
HasText --> |No| EmitError["Send 'ocr:error' (no text)"]
Cancel --> EmitCancel["Send 'ocr:cancelled'"]
EmitText --> End(["Renderer displays text"])
EmitError --> End
EmitCancel --> End
```

**Diagram sources**
- [ocr-overlay.ts](file://electron/ocr-overlay.ts#L136-L217)
- [ocr-service.ts](file://electron/services/ocr-service.ts#L7-L47)
- [useOCR.ts](file://src/hooks/useOCR.ts#L18-L49)
- [OCRStatus.tsx](file://src/components/OCRStatus.tsx#L9-L36)

**Section sources**
- [ocr-overlay.ts](file://electron/ocr-overlay.ts#L106-L217)
- [ocr-service.ts](file://electron/services/ocr-service.ts#L1-L51)
- [useOCR.ts](file://src/hooks/useOCR.ts#L12-L71)
- [OCRStatus.tsx](file://src/components/OCRStatus.tsx#L9-L36)

### Text Preprocessing, Cleaning, and Formatting
- OCR output cleaning: The recognized text is trimmed before being returned by the OCR service.
- Context-aware formatting: AI prompts are constructed from resume, job description, recent conversation history, and language preferences. The prompt builder ensures concise, structured instructions tailored to the user’s language.
- Conversation history: Maintained in-memory with a configurable maximum length to limit prompt size and cost.

```mermaid
flowchart TD
OCRText["OCR extracted text"] --> Trim["Trim whitespace"]
Trim --> Forward["Forward to renderer"]
Forward --> BuildPrompt["Build AI prompt<br/>with context & history"]
BuildPrompt --> Stream["Stream response chunks"]
Stream --> Merge["Merge chunks into full answer"]
Merge --> Complete["Send 'ai:response-complete'"]
```

**Diagram sources**
- [ocr-service.ts](file://electron/services/ocr-service.ts#L33-L40)
- [prompt-templates.ts](file://electron/utils/prompt-templates.ts#L27-L111)
- [gemini-service.ts](file://electron/services/gemini-service.ts#L102-L160)

**Section sources**
- [ocr-service.ts](file://electron/services/ocr-service.ts#L33-L40)
- [prompt-templates.ts](file://electron/utils/prompt-templates.ts#L27-L141)
- [gemini-service.ts](file://electron/services/gemini-service.ts#L25-L26)

### AI Explanation Generation and Follow-ups
- Streaming answers: The AI service streams response chunks to the renderer, updating the UI progressively. On completion, it emits the full answer and appends it to conversation history.
- Follow-up generation: Generates up to three follow-up questions aligned with the last Q&A and context, parsing a numbered list from the AI response.
- Language support: Configurable language with localized instructions embedded in prompts.

```mermaid
sequenceDiagram
participant UI as "Renderer UI"
participant Hook as "useAIResponse Hook"
participant Preload as "preload.ts"
participant Main as "main.ts"
participant Gemini as "gemini-service.ts"
participant Prompt as "prompt-templates.ts"
UI->>Hook : generateAnswer(question)
Hook->>Preload : window.electronAPI.generateAnswer(question)
Preload->>Main : ipc invoke("ai : generate-answer", question)
Main->>Gemini : generateAnswer(question, context, mainWindow)
Gemini->>Prompt : buildPrompt(...)
loop Stream chunks
Gemini-->>Main : chunk
Main-->>UI : "ai : response-chunk"
end
Gemini-->>Main : full response
Main-->>UI : "ai : response-complete"
UI->>Hook : on "ai : response-complete"
Hook-->>UI : Append to answer history
```

**Diagram sources**
- [useAIResponse.ts](file://src/hooks/useAIResponse.ts#L36-L47)
- [preload.ts](file://electron/preload.ts#L51-L69)
- [main.ts](file://electron/main.ts#L222-L227)
- [gemini-service.ts](file://electron/services/gemini-service.ts#L102-L160)
- [prompt-templates.ts](file://electron/utils/prompt-templates.ts#L113-L141)

**Section sources**
- [gemini-service.ts](file://electron/services/gemini-service.ts#L102-L205)
- [prompt-templates.ts](file://electron/utils/prompt-templates.ts#L27-L141)
- [useAIResponse.ts](file://src/hooks/useAIResponse.ts#L4-L67)

### Status Indicators and Progress Tracking
- OCR status: Visual indicators show “selecting,” “processing,” and “error” states with appropriate icons and messages.
- AI streaming: Real-time updates via response chunks; finalization emits completion or error events.
- Active indicator: A small animated dot indicates activity.

```mermaid
stateDiagram-v2
[*] --> Idle
Idle --> Selecting : "startOCRSelection()"
Selecting --> Processing : "ocr : processing"
Processing --> Success : "ocr : text-extracted"
Processing --> Error : "ocr : error"
Selecting --> Cancelled : "ocr : cancelled"
Success --> Idle
Error --> Idle
Cancelled --> Idle
```

**Diagram sources**
- [useOCR.ts](file://src/hooks/useOCR.ts#L18-L49)
- [OCRStatus.tsx](file://src/components/OCRStatus.tsx#L9-L36)
- [StatusIndicator.tsx](file://src/components/StatusIndicator.tsx#L5-L11)

**Section sources**
- [useOCR.ts](file://src/hooks/useOCR.ts#L12-L71)
- [OCRStatus.tsx](file://src/components/OCRStatus.tsx#L9-L36)
- [StatusIndicator.tsx](file://src/components/StatusIndicator.tsx#L5-L11)

### Error Handling and Fallback Mechanisms
- Global error handlers: Catches uncaught exceptions and unhandled rejections, logs, shows user-friendly dialogs, and decides whether to quit.
- Renderer crash recovery: Offers reload or close options when a renderer crashes.
- IPC error wrapping: Wraps handlers to log channels, arguments, and performance metrics, rethrowing errors for centralized handling.
- OCR failures: Emits error events with messages for invalid selections, capture failures, or empty text detection.
- AI failures: Sends error events when API key is missing, connection fails, or generation errors occur.

```mermaid
flowchart TD
Try["Operation attempted"] --> Success{"Success?"}
Success --> |Yes| Done["Proceed"]
Success --> |No| Log["Log error"]
Log --> Dialog{"Show dialog?"}
Dialog --> |Yes| Notify["Notify user"]
Dialog --> |No| Continue["Continue silently"]
Notify --> Decide{"Fatal?"}
Decide --> |Yes| Quit["Graceful shutdown"]
Decide --> |No| Continue
Continue --> Done
```

**Diagram sources**
- [error-handler.ts](file://electron/services/error-handler.ts#L11-L130)
- [ocr-overlay.ts](file://electron/ocr-overlay.ts#L207-L210)
- [gemini-service.ts](file://electron/services/gemini-service.ts#L155-L159)

**Section sources**
- [error-handler.ts](file://electron/services/error-handler.ts#L11-L130)
- [ocr-overlay.ts](file://electron/ocr-overlay.ts#L207-L210)
- [gemini-service.ts](file://electron/services/gemini-service.ts#L155-L159)

### User Feedback Systems
- Success notifications: Completion events carry the full answer payload for rendering and history.
- Error messages: Dedicated error events propagate meaningful messages for OCR and AI failures.
- Retry mechanisms: Users can reattempt OCR selections or regenerate AI answers after resolving issues (e.g., configuring API key).

**Section sources**
- [useOCR.ts](file://src/hooks/useOCR.ts#L35-L39)
- [useAIResponse.ts](file://src/hooks/useAIResponse.ts#L21-L25)
- [gemini-service.ts](file://electron/services/gemini-service.ts#L114-L116)

### Configuration Options
- AI model and limits: Model name, conversation history length, and response timeout are centrally configured.
- OCR parameters: Minimum selection size and worker language path are configurable.
- Storage and paths: Store names for configuration, sessions, and context are defined.
- Security: Upload size limits and supported file types are enforced.
- Audio and sessions: Buffer sizes and auto-save intervals are configurable.

**Section sources**
- [app-config.ts](file://electron/config/app-config.ts#L30-L94)

## Dependency Analysis
The main process registers IPC handlers that delegate to services and managers. The preload bridge exposes a controlled API surface to the renderer. Services depend on configuration and utilities for prompts and validation.

```mermaid
graph LR
Preload["preload.ts"] --> Main["main.ts"]
Main --> OCREvt["ocr-overlay.ts"]
Main --> Gemini["gemini-service.ts"]
Main --> CtxMgr["context-manager.ts"]
Gemini --> Prompt["prompt-templates.ts"]
Main --> Cfg["app-config.ts"]
Main --> Err["error-handler.ts"]
UIHooks["useOCR.ts / useAIResponse.ts"] --> Preload
UIComp["OCRStatus.tsx / StatusIndicator.tsx"] --> UIHooks
```

**Diagram sources**
- [preload.ts](file://electron/preload.ts#L3-L129)
- [main.ts](file://electron/main.ts#L124-L334)
- [ocr-overlay.ts](file://electron/ocr-overlay.ts#L106-L217)
- [gemini-service.ts](file://electron/services/gemini-service.ts#L22-L215)
- [context-manager.ts](file://electron/services/context-manager.ts#L62-L267)
- [prompt-templates.ts](file://electron/utils/prompt-templates.ts#L27-L141)
- [app-config.ts](file://electron/config/app-config.ts#L30-L94)
- [error-handler.ts](file://electron/services/error-handler.ts#L11-L130)
- [useOCR.ts](file://src/hooks/useOCR.ts#L12-L71)
- [useAIResponse.ts](file://src/hooks/useAIResponse.ts#L4-L67)
- [OCRStatus.tsx](file://src/components/OCRStatus.tsx#L9-L36)
- [StatusIndicator.tsx](file://src/components/StatusIndicator.tsx#L5-L11)

**Section sources**
- [main.ts](file://electron/main.ts#L124-L334)
- [preload.ts](file://electron/preload.ts#L3-L129)

## Performance Considerations
- OCR initialization: Worker initialization is guarded against repeated calls and logs progress; ensure initialization occurs once per session to avoid overhead.
- Streaming AI responses: Use streaming to reduce perceived latency; render incremental chunks while maintaining responsiveness.
- Prompt size control: Limit resume and history lengths to keep prompts concise and within token limits.
- Memory management: Trim transcripts and conversation history according to configured buffers; avoid retaining large intermediate strings unnecessarily.
- Large text volumes: For very large OCR regions, consider preprocessing images (resize, contrast adjustment) to improve accuracy and speed.
- Real-time processing: Debounce OCR triggers and batch AI requests where appropriate; leverage IPC performance logging to identify hotspots.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
- OCR does not detect text:
  - Verify selection area meets minimum size threshold.
  - Confirm OCR worker initialized successfully and progress logs are visible.
  - Check for “no text detected” error events and retry selection.
- OCR capture fails:
  - Ensure screen capture permissions are granted.
  - Look for “capture failed” error events and retry.
- AI answer not generated:
  - Confirm API key is configured and connection test passes.
  - Check for “API key not configured” or generic error events.
  - Review AI response timeout and streaming logs.
- UI not updating:
  - Verify event listeners are attached and removed properly in hooks.
  - Confirm IPC channels are correctly exposed in the preload bridge.
- Application crashes:
  - Review global error handler logs and dialog messages.
  - Use renderer crash recovery to reload the window.

**Section sources**
- [ocr-overlay.ts](file://electron/ocr-overlay.ts#L174-L210)
- [ocr-service.ts](file://electron/services/ocr-service.ts#L7-L22)
- [gemini-service.ts](file://electron/services/gemini-service.ts#L76-L100)
- [error-handler.ts](file://electron/services/error-handler.ts#L11-L130)
- [useOCR.ts](file://src/hooks/useOCR.ts#L18-L49)
- [useAIResponse.ts](file://src/hooks/useAIResponse.ts#L10-L34)

## Conclusion
The system provides a robust pipeline from OCR extraction to AI-powered explanations, with clear status tracking, user feedback, and resilient error handling. Centralized configuration enables tuning of OCR, AI, and performance parameters. Following the recommendations and troubleshooting steps will help maintain reliability and responsiveness for real-world usage.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### Data Types and Interfaces
- AI answer and conversation entries define the shape of AI responses and history.
- Session types encapsulate interview data including transcript, answers, and context snapshots.

**Section sources**
- [ai.d.ts](file://src/types/ai.d.ts#L1-L55)
- [session.d.ts](file://src/types/session.d.ts#L10-L29)