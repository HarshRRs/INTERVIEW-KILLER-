# Response Streaming System

<cite>
**Referenced Files in This Document**
- [AIAnswerPanel.tsx](file://src/components/AIAnswerPanel.tsx)
- [useAIResponse.ts](file://src/hooks/useAIResponse.ts)
- [gemini-service.ts](file://electron/services/gemini-service.ts)
- [gemini-service.js](file://dist-electron/services/gemini-service.js)
- [preload.ts](file://electron/preload.ts)
- [main.ts](file://electron/main.ts)
- [app-config.ts](file://electron/config/app-config.ts)
- [prompt-templates.ts](file://electron/utils/prompt-templates.ts)
- [validation.ts](file://electron/utils/validation.ts)
- [ai.d.ts](file://src/types/ai.d.ts)
- [App.tsx](file://src/App.tsx)
- [ai-panel.css](file://src/styles/ai-panel.css)
- [FollowUpChips.tsx](file://src/components/FollowUpChips.tsx)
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
This document explains the AI response streaming system that delivers real-time answers to users. It covers the generateAnswer method implementation with streaming response handling and chunk-based delivery, the Inter-Process Communication (IPC) pattern between the Electron main and renderer processes, the AIAnswerPanel component and its progressive rendering behavior, conversation history management, and response completion signaling. It also includes examples of streaming response handling, UI updates, error recovery mechanisms, and performance optimization strategies for large responses and memory management.

## Project Structure
The streaming system spans three layers:
- Renderer (React) layer: UI components and hooks that manage state and render streaming updates.
- Preload bridge: Exposes a controlled API surface to the renderer via contextBridge.
- Main/Electron service: Orchestrates AI generation, streams chunks to the renderer, and manages conversation history.

```mermaid
graph TB
subgraph "Renderer (React)"
UI["AIAnswerPanel.tsx"]
Hook["useAIResponse.ts"]
App["App.tsx"]
end
subgraph "Preload Bridge"
Preload["preload.ts"]
end
subgraph "Main Process"
Main["main.ts"]
Gemini["gemini-service.ts"]
Config["app-config.ts"]
Prompt["prompt-templates.ts"]
Validate["validation.ts"]
end
App --> Hook
Hook --> Preload
Preload --> Main
Main --> Gemini
Gemini --> Prompt
Gemini --> Config
Main --> Validate
Main --> Preload
Preload --> UI
```

**Diagram sources**
- [AIAnswerPanel.tsx](file://src/components/AIAnswerPanel.tsx#L1-L129)
- [useAIResponse.ts](file://src/hooks/useAIResponse.ts#L1-L68)
- [preload.ts](file://electron/preload.ts#L1-L130)
- [main.ts](file://electron/main.ts#L124-L335)
- [gemini-service.ts](file://electron/services/gemini-service.ts#L102-L160)
- [app-config.ts](file://electron/config/app-config.ts#L30-L35)
- [prompt-templates.ts](file://electron/utils/prompt-templates.ts#L27-L111)
- [validation.ts](file://electron/utils/validation.ts#L68-L85)

**Section sources**
- [AIAnswerPanel.tsx](file://src/components/AIAnswerPanel.tsx#L1-L129)
- [useAIResponse.ts](file://src/hooks/useAIResponse.ts#L1-L68)
- [preload.ts](file://electron/preload.ts#L1-L130)
- [main.ts](file://electron/main.ts#L124-L335)
- [gemini-service.ts](file://electron/services/gemini-service.ts#L102-L160)
- [app-config.ts](file://electron/config/app-config.ts#L30-L35)
- [prompt-templates.ts](file://electron/utils/prompt-templates.ts#L27-L111)
- [validation.ts](file://electron/utils/validation.ts#L68-L85)

## Core Components
- AIAnswerPanel: Renders the live streaming answer, displays the last completed answer, shows error states, and renders previous history entries.
- useAIResponse hook: Manages streaming state, registers IPC listeners for chunks, completion, and errors, and triggers generation requests.
- GeminiService: Streams model responses, aggregates chunks, sends IPC events to the renderer, and maintains conversation history.
- Preload bridge: Exposes generateAnswer and listener registration APIs to the renderer safely.
- Main process: Registers IPC handlers, invokes GeminiService, and forwards AI events to the renderer.
- Prompt templates and validation: Build prompts and validate inputs for robustness.

**Section sources**
- [AIAnswerPanel.tsx](file://src/components/AIAnswerPanel.tsx#L15-L126)
- [useAIResponse.ts](file://src/hooks/useAIResponse.ts#L4-L67)
- [gemini-service.ts](file://electron/services/gemini-service.ts#L102-L160)
- [preload.ts](file://electron/preload.ts#L55-L82)
- [main.ts](file://electron/main.ts#L222-L227)
- [prompt-templates.ts](file://electron/utils/prompt-templates.ts#L27-L111)
- [validation.ts](file://electron/utils/validation.ts#L68-L85)

## Architecture Overview
The streaming pipeline follows a request-response lifecycle with incremental updates:

```mermaid
sequenceDiagram
participant UI as "AIAnswerPanel.tsx"
participant Hook as "useAIResponse.ts"
participant Pre as "preload.ts"
participant Main as "main.ts"
participant Gemini as "gemini-service.ts"
UI->>Hook : "User initiates generation"
Hook->>Pre : "invoke generateAnswer(question)"
Pre->>Main : "ipcRenderer.invoke('ai : generate-answer', question)"
Main->>Gemini : "generateAnswer(question, context, mainWindow)"
Gemini->>Gemini : "buildPrompt(...)"
Gemini->>Gemini : "generateContentStream(prompt)"
loop "For each stream chunk"
Gemini->>Main : "webContents.send('ai : response-chunk', chunk)"
Main->>Pre : "ipcRenderer.on('ai : response-chunk')"
Pre->>Hook : "onResponseChunk(chunk)"
Hook->>UI : "setCurrentAnswer(prev + chunk)"
UI->>UI : "Re-render streaming text"
end
Gemini->>Main : "webContents.send('ai : response-complete', answer)"
Main->>Pre : "ipcRenderer.on('ai : response-complete')"
Pre->>Hook : "onResponseComplete(answer)"
Hook->>Hook : "setIsGenerating(false), setAnswerHistory([...])"
Hook->>UI : "Re-render completed answer"
```

**Diagram sources**
- [useAIResponse.ts](file://src/hooks/useAIResponse.ts#L36-L47)
- [preload.ts](file://electron/preload.ts#L51-L69)
- [main.ts](file://electron/main.ts#L222-L227)
- [gemini-service.ts](file://electron/services/gemini-service.ts#L102-L160)
- [AIAnswerPanel.tsx](file://src/components/AIAnswerPanel.tsx#L78-L96)

## Detailed Component Analysis

### AIAnswerPanel Component
Responsibilities:
- Progressive rendering of streaming text with a blinking cursor indicator.
- Display of the last completed answer with animated line-by-line reveal.
- Error display with styled messaging.
- Auto-scroll to the latest content.
- Previous conversation history preview.
- Conditional rendering of follow-up chips after completion.

Key behaviors:
- Streaming mode: shows currentAnswer with a cursor animation while isGenerating is true.
- Completion mode: renders the last answer’s text with staggered line animations.
- Empty state: shows a friendly placeholder when no content exists yet.
- Auto-scroll: scrolls container to bottom on each new answer or history update.

UI styling highlights:
- Dedicated CSS for panel layout, badges, error states, and history items.
- Animated line reveals for completed answers.
- Responsive spacing and typography for readability.

**Section sources**
- [AIAnswerPanel.tsx](file://src/components/AIAnswerPanel.tsx#L15-L126)
- [ai-panel.css](file://src/styles/ai-panel.css#L26-L121)

### useAIResponse Hook
Responsibilities:
- Manage local state: isGenerating, currentAnswer, answerHistory, error.
- Register IPC listeners for response chunks, completion, and errors.
- Provide generateAnswer to trigger generation from the renderer.
- Clear history and fetch last answer.

Streaming handling:
- onResponseChunk concatenates incoming chunks to currentAnswer.
- onResponseComplete sets isGenerating to false, appends the answer to history, clears currentAnswer.
- onResponseError sets isGenerating to false, stores error message, clears currentAnswer.
- Listeners are removed on cleanup to prevent leaks.

Generation flow:
- generateAnswer sets isGenerating and clears currentAnswer and error.
- Calls window.electronAPI.generateAnswer(question) via preload.
- Wraps errors to avoid exposing internal failures.

**Section sources**
- [useAIResponse.ts](file://src/hooks/useAIResponse.ts#L4-L67)

### IPC Communication Pattern (Main ↔ Renderer)
Channels:
- ai:generate-answer (renderer → main): Triggers AI generation with validated question.
- ai:response-chunk (main → renderer): Streamed text chunks.
- ai:response-complete (main → renderer): Final answer object with id, questionText, answerText, timestamp.
- ai:response-error (main → renderer): Error messages.

Preload exposure:
- generateAnswer: ipcRenderer.invoke wrapper.
- onResponseChunk/onResponseComplete/onResponseError: ipcRenderer.on wrappers.
- removeAIListeners: removes all AI-related listeners.

Main process handlers:
- Validates question length and content.
- Retrieves context from context manager.
- Invokes geminiService.generateAnswer and forwards results via webContents.send.

**Section sources**
- [preload.ts](file://electron/preload.ts#L51-L69)
- [main.ts](file://electron/main.ts#L222-L227)
- [main.ts](file://electron/main.ts#L177-L236)

### generateAnswer Method Implementation (Streaming)
Core logic:
- Prompt building: Uses buildPrompt to assemble candidate profile, job details, recent conversation history, and the current question with language-specific instructions.
- Streaming: Calls model.generateContentStream and iterates over the stream.
- Chunk delivery: For each chunk, appends to fullResponse and sends ai:response-chunk to the renderer.
- Completion: After streaming finishes, pushes the full answer into conversationHistory (with trimming to maxHistoryLength), then sends ai:response-complete with a generated id and timestamp.
- Error handling: Catches exceptions and emits ai:response-error with the error message.

Conversation history management:
- Stores entries as { question, answer, timestamp }.
- Limits history length to AI_CONFIG.maxHistoryLength (default 10).
- Exposes getConversationHistory and clearHistory for UI and session management.

**Section sources**
- [gemini-service.ts](file://electron/services/gemini-service.ts#L102-L160)
- [prompt-templates.ts](file://electron/utils/prompt-templates.ts#L27-L111)
- [app-config.ts](file://electron/config/app-config.ts#L30-L35)

### Conversation History Management and Completion Signaling
- History storage: Array of ConversationEntry with question, answer, timestamp.
- Max length: Controlled by AI_CONFIG.maxHistoryLength.
- Trimming: After completion, slices the array to keep only the most recent entries.
- Completion event: Sends ai:response-complete with a unique id and timestamp for downstream UI updates and session recording.

Follow-up generation:
- After a completed answer, the system can optionally generate follow-up questions and signals completion via ai:followups-complete.

**Section sources**
- [gemini-service.ts](file://electron/services/gemini-service.ts#L135-L152)
- [gemini-service.ts](file://electron/services/gemini-service.ts#L207-L214)
- [app-config.ts](file://electron/config/app-config.ts#L30-L35)

### AIAnswerPanel Rendering Flow
Progressive rendering:
- While generating: currentAnswer is shown with a cursor blink effect.
- After completion: last answer is rendered with staggered line animations.
- Error state: Displays error message with styled container.
- Auto-scroll: Ensures the latest content is visible.

Previous history:
- Shows up to three prior exchanges as truncated previews.

Follow-ups:
- Rendered after completion, conditionally based on follow-ups availability and state.

**Section sources**
- [AIAnswerPanel.tsx](file://src/components/AIAnswerPanel.tsx#L78-L122)
- [FollowUpChips.tsx](file://src/components/FollowUpChips.tsx#L9-L39)

### Example Workflows

#### Streaming Response Handling
- Renderer calls generateAnswer with a validated question.
- Main process validates and retrieves context, then invokes GeminiService.
- GeminiService streams chunks and sends ai:response-chunk continuously.
- Renderer concatenates chunks to currentAnswer and re-renders progressively.
- On completion, renderer receives ai:response-complete, sets isGenerating to false, and appends the answer to history.

**Section sources**
- [useAIResponse.ts](file://src/hooks/useAIResponse.ts#L36-L47)
- [gemini-service.ts](file://electron/services/gemini-service.ts#L125-L152)
- [AIAnswerPanel.tsx](file://src/components/AIAnswerPanel.tsx#L78-L96)

#### UI Updates During Streaming
- The panel auto-scrolls to the bottom on each new answer or history update.
- Streaming text is displayed with a subtle cursor animation.
- Completed answers animate line-by-line for readability.

**Section sources**
- [AIAnswerPanel.tsx](file://src/components/AIAnswerPanel.tsx#L26-L31)
- [AIAnswerPanel.tsx](file://src/components/AIAnswerPanel.tsx#L81-L96)
- [ai-panel.css](file://src/styles/ai-panel.css#L123-L126)

#### Error Recovery Mechanisms
- Renderer sets isGenerating to false and displays the error message.
- Current answer buffer is cleared to avoid stale content.
- Listeners are removed on cleanup to prevent memory leaks.

**Section sources**
- [useAIResponse.ts](file://src/hooks/useAIResponse.ts#L21-L25)
- [useAIResponse.ts](file://src/hooks/useAIResponse.ts#L31-L33)

## Dependency Analysis
Key dependencies and relationships:
- AIAnswerPanel depends on useAIResponse for state and callbacks.
- useAIResponse depends on preload.ts for IPC invocation and listener registration.
- preload.ts bridges to main.ts IPC handlers.
- main.ts orchestrates gemini-service.ts for generation and forwards events to the renderer.
- gemini-service.ts depends on prompt-templates.ts for prompt construction and app-config.ts for limits.
- Validation ensures safe inputs for IPC handlers.

```mermaid
graph LR
UI["AIAnswerPanel.tsx"] --> Hook["useAIResponse.ts"]
Hook --> Pre["preload.ts"]
Pre --> Main["main.ts"]
Main --> GS["gemini-service.ts"]
GS --> PT["prompt-templates.ts"]
GS --> AC["app-config.ts"]
Main --> V["validation.ts"]
```

**Diagram sources**
- [AIAnswerPanel.tsx](file://src/components/AIAnswerPanel.tsx#L1-L129)
- [useAIResponse.ts](file://src/hooks/useAIResponse.ts#L1-L68)
- [preload.ts](file://electron/preload.ts#L1-L130)
- [main.ts](file://electron/main.ts#L124-L335)
- [gemini-service.ts](file://electron/services/gemini-service.ts#L1-L218)
- [prompt-templates.ts](file://electron/utils/prompt-templates.ts#L1-L142)
- [app-config.ts](file://electron/config/app-config.ts#L1-L95)
- [validation.ts](file://electron/utils/validation.ts#L1-L169)

**Section sources**
- [AIAnswerPanel.tsx](file://src/components/AIAnswerPanel.tsx#L1-L129)
- [useAIResponse.ts](file://src/hooks/useAIResponse.ts#L1-L68)
- [preload.ts](file://electron/preload.ts#L1-L130)
- [main.ts](file://electron/main.ts#L124-L335)
- [gemini-service.ts](file://electron/services/gemini-service.ts#L1-L218)
- [prompt-templates.ts](file://electron/utils/prompt-templates.ts#L1-L142)
- [app-config.ts](file://electron/config/app-config.ts#L1-L95)
- [validation.ts](file://electron/utils/validation.ts#L1-L169)

## Performance Considerations
- Streaming granularity: Each chunk is sent immediately, enabling low-latency UI updates. Consider batching very small chunks if needed to reduce IPC overhead.
- Memory management:
  - currentAnswer grows incrementally; for extremely long responses, consider limiting retained content or using a virtualized list for history.
  - conversationHistory is trimmed to AI_CONFIG.maxHistoryLength to cap memory usage.
- Rendering efficiency:
  - Line-by-line animations are lightweight but can be disabled or throttled for very large answers.
  - Auto-scroll occurs on every change; consider debouncing scroll updates if performance is impacted.
- Network and model latency:
  - The model stream is processed in the main process; ensure the renderer remains responsive by avoiding heavy synchronous work in listeners.
- Timeout and cancellation:
  - The service tests connectivity with a timeout; consider adding a generation timeout to abort long-running requests gracefully.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and remedies:
- No streaming updates:
  - Verify ai:generate-answer handler is registered and invoked.
  - Confirm ai:response-chunk listeners are attached and not removed prematurely.
- API key errors:
  - Ensure the API key is configured and tested; the service emits ai:response-error with the message.
- Excessive memory usage:
  - Check that conversationHistory trimming is active and currentAnswer is cleared on errors.
- UI not scrolling:
  - Ensure auto-scroll effect runs on currentAnswer and answerHistory updates.

**Section sources**
- [main.ts](file://electron/main.ts#L222-L227)
- [preload.ts](file://electron/preload.ts#L55-L69)
- [gemini-service.ts](file://electron/services/gemini-service.ts#L155-L159)
- [AIAnswerPanel.tsx](file://src/components/AIAnswerPanel.tsx#L26-L31)

## Conclusion
The response streaming system integrates React UI, a preload bridge, and an Electron main-process AI service to deliver real-time, chunk-based answers. The design emphasizes progressive rendering, robust IPC channels, and maintainable conversation history. With careful attention to memory management, rendering efficiency, and error handling, the system provides a smooth user experience for interactive interviews and contextual AI assistance.