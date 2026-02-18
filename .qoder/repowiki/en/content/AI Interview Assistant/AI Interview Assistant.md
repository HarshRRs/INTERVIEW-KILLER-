# AI Interview Assistant

<cite>
**Referenced Files in This Document**
- [gemini-service.ts](file://electron/services/gemini-service.ts)
- [prompt-templates.ts](file://electron/utils/prompt-templates.ts)
- [app-config.ts](file://electron/config/app-config.ts)
- [AIAnswerPanel.tsx](file://src/components/AIAnswerPanel.tsx)
- [FollowUpChips.tsx](file://src/components/FollowUpChips.tsx)
- [useAIResponse.ts](file://src/hooks/useAIResponse.ts)
- [useFollowUps.ts](file://src/hooks/useFollowUps.ts)
- [context-manager.ts](file://electron/services/context-manager.ts)
- [logger.ts](file://electron/services/logger.ts)
- [main.ts](file://electron/main.ts)
- [App.tsx](file://src/App.tsx)
- [ai.d.ts](file://src/types/ai.d.ts)
- [package.json](file://package.json)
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
9. [Ethical Considerations and Bias Mitigation](#ethical-considerations-and-bias-mitigation)
10. [Examples and Scenarios](#examples-and-scenarios)
11. [Conclusion](#conclusion)

## Introduction
This document explains the AI Interview Assistant system built with Electron and React, powered by Google Gemini. It covers the AI response generation pipeline from question detection through context building to streaming response delivery. It documents the GeminiService implementation, prompt template system, AI answer panel rendering, follow-up chips, configuration options, and operational best practices.

## Project Structure
The system is split into:
- Electron main process: IPC orchestration, AI service, context management, logging, and configuration.
- Renderer (React) components: UI panels, hooks for AI responses and follow-ups, and application wiring.
- Shared types and utilities: context data structures and prompt templates.

```mermaid
graph TB
subgraph "Renderer (React)"
APP["App.tsx"]
PANEL["AIAnswerPanel.tsx"]
CHIPS["FollowUpChips.tsx"]
HOOK_AI["useAIResponse.ts"]
HOOK_FU["useFollowUps.ts"]
end
subgraph "Electron Main"
MAIN["main.ts"]
GEMINI["gemini-service.ts"]
CTX["context-manager.ts"]
CONF["app-config.ts"]
LOG["logger.ts"]
end
subgraph "Utilities"
PROMPT["prompt-templates.ts"]
end
APP --> PANEL
APP --> CHIPS
APP --> HOOK_AI
APP --> HOOK_FU
HOOK_AI --> MAIN
HOOK_FU --> MAIN
PANEL --> HOOK_AI
CHIPS --> HOOK_FU
MAIN --> GEMINI
MAIN --> CTX
MAIN --> LOG
GEMINI --> PROMPT
GEMINI --> CONF
CTX --> CONF
```

**Diagram sources**
- [main.ts](file://electron/main.ts#L124-L334)
- [gemini-service.ts](file://electron/services/gemini-service.ts#L22-L217)
- [prompt-templates.ts](file://electron/utils/prompt-templates.ts#L27-L141)
- [context-manager.ts](file://electron/services/context-manager.ts#L62-L267)
- [app-config.ts](file://electron/config/app-config.ts#L30-L94)
- [logger.ts](file://electron/services/logger.ts#L36-L76)
- [App.tsx](file://src/App.tsx#L14-L225)
- [AIAnswerPanel.tsx](file://src/components/AIAnswerPanel.tsx#L15-L128)
- [FollowUpChips.tsx](file://src/components/FollowUpChips.tsx#L9-L39)
- [useAIResponse.ts](file://src/hooks/useAIResponse.ts#L4-L67)
- [useFollowUps.ts](file://src/hooks/useFollowUps.ts#L11-L55)

**Section sources**
- [main.ts](file://electron/main.ts#L124-L334)
- [gemini-service.ts](file://electron/services/gemini-service.ts#L22-L217)
- [prompt-templates.ts](file://electron/utils/prompt-templates.ts#L27-L141)
- [context-manager.ts](file://electron/services/context-manager.ts#L62-L267)
- [app-config.ts](file://electron/config/app-config.ts#L30-L94)
- [logger.ts](file://electron/services/logger.ts#L36-L76)
- [App.tsx](file://src/App.tsx#L14-L225)
- [AIAnswerPanel.tsx](file://src/components/AIAnswerPanel.tsx#L15-L128)
- [FollowUpChips.tsx](file://src/components/FollowUpChips.tsx#L9-L39)
- [useAIResponse.ts](file://src/hooks/useAIResponse.ts#L4-L67)
- [useFollowUps.ts](file://src/hooks/useFollowUps.ts#L11-L55)

## Core Components
- GeminiService: Manages Google Generative AI initialization, API key lifecycle, streaming answer generation, follow-up question generation, conversation history, and language preferences.
- Prompt Templates: Build context-aware prompts for answers and follow-ups, including language-specific instructions.
- Context Manager: Uploads and parses resume and job description, stores them securely, and exposes context to the AI pipeline.
- AI Answer Panel: Renders live streaming answers, displays error states, and shows previous answers.
- Follow-Up Chips: Presents suggested follow-up questions after an answer completes.
- Hooks: Encapsulate IPC communication and state for AI responses and follow-ups.
- Main Process: Registers IPC handlers, routes requests to services, and manages window and session state.
- Logger: Centralized logging with file rotation and performance metrics.

**Section sources**
- [gemini-service.ts](file://electron/services/gemini-service.ts#L22-L217)
- [prompt-templates.ts](file://electron/utils/prompt-templates.ts#L27-L141)
- [context-manager.ts](file://electron/services/context-manager.ts#L62-L267)
- [AIAnswerPanel.tsx](file://src/components/AIAnswerPanel.tsx#L15-L128)
- [FollowUpChips.tsx](file://src/components/FollowUpChips.tsx#L9-L39)
- [useAIResponse.ts](file://src/hooks/useAIResponse.ts#L4-L67)
- [useFollowUps.ts](file://src/hooks/useFollowUps.ts#L11-L55)
- [main.ts](file://electron/main.ts#L124-L334)
- [logger.ts](file://electron/services/logger.ts#L36-L76)

## Architecture Overview
The system integrates speech-to-text, AI generation, and UI rendering across Electron’s main and renderer processes. The main process validates inputs, orchestrates IPC, and invokes services. The renderer subscribes to AI events and renders the answer panel and follow-ups.

```mermaid
sequenceDiagram
participant User as "User"
participant App as "App.tsx"
participant HookAI as "useAIResponse.ts"
participant Main as "main.ts"
participant Gemini as "gemini-service.ts"
participant Prompt as "prompt-templates.ts"
participant Ctx as "context-manager.ts"
participant Panel as "AIAnswerPanel.tsx"
User->>App : "Detects question"
App->>HookAI : "generateAnswer(question)"
HookAI->>Main : "ipc invoke ai : generate-answer"
Main->>Ctx : "getContext()"
Ctx-->>Main : "ContextData"
Main->>Gemini : "generateAnswer(question, context)"
Gemini->>Prompt : "buildPrompt(question, context, history, language)"
Prompt-->>Gemini : "Formatted prompt"
Gemini-->>Main : "Streaming chunks"
Main-->>HookAI : "ai : response-chunk"
HookAI-->>Panel : "Render streaming answer"
Gemini-->>Main : "ai : response-complete"
Main-->>HookAI : "ai : response-complete"
HookAI-->>App : "Add to history"
App->>Main : "ipc invoke ai : generate-followups"
Main->>Gemini : "generateFollowUps(question, answer, context)"
Gemini-->>Main : "ai : followups-complete"
Main-->>HookAI : "ai : followups-complete"
HookAI-->>Panel : "Show follow-up chips"
```

**Diagram sources**
- [App.tsx](file://src/App.tsx#L101-L124)
- [useAIResponse.ts](file://src/hooks/useAIResponse.ts#L36-L47)
- [main.ts](file://electron/main.ts#L222-L244)
- [gemini-service.ts](file://electron/services/gemini-service.ts#L102-L160)
- [prompt-templates.ts](file://electron/utils/prompt-templates.ts#L27-L111)
- [context-manager.ts](file://electron/services/context-manager.ts#L246-L251)
- [AIAnswerPanel.tsx](file://src/components/AIAnswerPanel.tsx#L58-L109)

## Detailed Component Analysis

### GeminiService Implementation
Responsibilities:
- Initialize Google Generative AI with model selection from configuration.
- Secure API key management via a secure key store.
- Stream AI answers and emit incremental chunks to the renderer.
- Build context-aware prompts for answers and follow-ups.
- Maintain conversation history with trimming to a maximum length.
- Manage language preference and supported languages.

Key behaviors:
- Streaming generation: Iterates over the stream and emits chunks via IPC channels.
- Follow-up generation: Builds a prompt and parses a numbered list into up to three suggestions.
- Error handling: Sends error messages to the renderer and logs failures.
- Performance logging: Records operation durations.

```mermaid
classDiagram
class GeminiService {
-genAI : GoogleGenerativeAI
-model : GenerativeModel
-conversationHistory : ConversationEntry[]
-maxHistoryLength : number
+initialize(apiKey) : void
+isInitialized() : boolean
+setApiKey(apiKey) : Promise<void>
+getApiKey() : Promise<string|null>
+hasApiKey() : Promise<boolean>
+clearApiKey() : Promise<void>
+getLanguage() : SupportedLanguage
+setLanguage(language) : void
+getSupportedLanguages() : LanguageConfig[]
+testConnection() : Promise<boolean>
+generateAnswer(question, context, mainWindow) : Promise<void>
+generateFollowUps(question, answer, context, mainWindow) : Promise<void>
+getConversationHistory() : ConversationEntry[]
+clearHistory() : void
}
```

**Diagram sources**
- [gemini-service.ts](file://electron/services/gemini-service.ts#L22-L217)

**Section sources**
- [gemini-service.ts](file://electron/services/gemini-service.ts#L22-L217)

### Prompt Template System
Purpose:
- Construct context-aware prompts for both answers and follow-ups.
- Enforce concise, STAR-method responses for behavioral questions.
- Include candidate profile, job details, recent conversation, and language-specific instructions.

Answer prompt construction:
- Candidate profile: Name, key skills, and summary.
- Job details: Position, company, and key requirements.
- Recent conversation: Up to three exchanges.
- Current question: The incoming query.
- Instructions: Word limits, STAR method, alignment with resume/job, and language directive.

Follow-up prompt construction:
- Summarizes the last Q&A pair.
- Suggests exactly three follow-ups aligned with the role and conversation.

```mermaid
flowchart TD
Start(["Build Prompt"]) --> Lang["Select language instruction"]
Lang --> Candidate{"Has resume?"}
Candidate --> |Yes| CandSec["Add candidate profile<br/>+ resume summary"]
Candidate --> |No| SkipCand["Skip candidate section"]
CandSec --> Job{"Has job description?"}
SkipCand --> Job
Job --> |Yes| JobSec["Add job details<br/>+ requirements"]
Job --> |No| SkipJob["Skip job section"]
JobSec --> Conv{"Has conversation history?"}
SkipJob --> Conv
Conv --> |Yes| Hist["Add recent history (<=3)"]
Conv --> |No| SkipHist["Skip history"]
Hist --> Current["Add current question"]
SkipHist --> Current
Current --> Inst["Add instructions<br/>+ language directive"]
Inst --> Join["Join all parts"]
Join --> End(["Return prompt"])
```

**Diagram sources**
- [prompt-templates.ts](file://electron/utils/prompt-templates.ts#L27-L141)

**Section sources**
- [prompt-templates.ts](file://electron/utils/prompt-templates.ts#L27-L141)

### AI Answer Panel Component
Responsibilities:
- Render empty state, generating badge, and error messages.
- Display current streaming answer with cursor blink effect.
- Animate paragraph lines upon completion.
- Show previous answers from history.
- Render follow-up chips after the answer completes.

Behavior:
- Auto-scrolls to bottom when content changes.
- Uses a “processing” placeholder when streaming starts but answer is empty.
- Defer chips rendering until generation completes.

```mermaid
flowchart TD
Init["Mount AIAnswerPanel"] --> Empty{"No answer, not generating, no error?"}
Empty --> |Yes| ShowEmpty["Show empty state"]
Empty --> |No| Header["Render header + generating badge"]
Header --> Content["Render content area"]
Content --> Error{"Has error?"}
Error --> |Yes| ShowError["Show error message"]
Error --> |No| Exchange["Render question + answer"]
Exchange --> IsGen{"Is generating?"}
IsGen --> |Yes| Stream["Render streaming text with cursor"]
IsGen --> |No| Complete["Render animated lines"]
Complete --> Chips{"Answer complete?"}
Stream --> Chips
Chips --> |Yes| ShowChips["Render FollowUpChips"]
Chips --> |No| NoChips["Do nothing"]
```

**Diagram sources**
- [AIAnswerPanel.tsx](file://src/components/AIAnswerPanel.tsx#L15-L128)

**Section sources**
- [AIAnswerPanel.tsx](file://src/components/AIAnswerPanel.tsx#L15-L128)

### Follow-Up Chips System
Responsibilities:
- Display loading state while generating follow-ups.
- Present up to three suggested follow-up questions.
- Trigger a new AI generation when a chip is selected.

Behavior:
- If generating, show a loading indicator.
- If no suggestions, render nothing.
- Truncate long questions and attach a tooltip.

**Section sources**
- [FollowUpChips.tsx](file://src/components/FollowUpChips.tsx#L9-L39)

### Hooks for AI Responses and Follow-Ups
- useAIResponse: Subscribes to IPC channels for streaming chunks, completion, and errors; triggers generation; maintains history and current answer.
- useFollowUps: Subscribes to follow-up IPC channels; triggers generation after an answer completes; clears suggestions when a new question arrives.

**Section sources**
- [useAIResponse.ts](file://src/hooks/useAIResponse.ts#L4-L67)
- [useFollowUps.ts](file://src/hooks/useFollowUps.ts#L11-L55)

### Context Manager
Responsibilities:
- Upload resume and job description (PDF or TXT) with size validation.
- Parse candidate profile (name, email, skills) and job details (title, company, requirements).
- Persist context data and expose it to the AI pipeline.

**Section sources**
- [context-manager.ts](file://electron/services/context-manager.ts#L62-L267)

### Main Process and IPC Orchestration
Responsibilities:
- Register IPC handlers for AI, context, sessions, OCR, settings, and updates.
- Validate inputs and route requests to services.
- Maintain transcript buffer and integrate with session manager.

Highlights:
- AI handlers: set/clear API key, generate answer, generate follow-ups, get/clear history, get context.
- Settings handlers: get/set language and supported languages.
- Audio handlers: manage transcript buffer and session entries.

**Section sources**
- [main.ts](file://electron/main.ts#L124-L334)

### Logger
Responsibilities:
- Structured logging with file rotation and environment-aware levels.
- Performance logging for operation durations.
- IPC and error logging helpers.

**Section sources**
- [logger.ts](file://electron/services/logger.ts#L36-L76)

## Dependency Analysis
External libraries and integrations:
- Google Generative AI SDK for model access and streaming.
- Electron Store for non-sensitive settings persistence.
- Keytar for secure secret storage.
- PDF parsing for resume extraction.
- Tesseract.js for OCR text extraction.

```mermaid
graph LR
GAPI["@google/generative-ai"] --> Gemini["gemini-service.ts"]
Keytar["keytar"] --> Gemini
Store["electron-store"] --> Gemini
Store --> Ctx["context-manager.ts"]
Pdf["pdf-parse"] --> Ctx
Tess["tesseract.js"] --> OCR["OCR pipeline"]
Log["electron-log"] --> LogSvc["logger.ts"]
```

**Diagram sources**
- [package.json](file://package.json#L33-L44)
- [gemini-service.ts](file://electron/services/gemini-service.ts#L6-L12)
- [context-manager.ts](file://electron/services/context-manager.ts#L14-L26)
- [logger.ts](file://electron/services/logger.ts#L6-L13)

**Section sources**
- [package.json](file://package.json#L33-L44)

## Performance Considerations
- Streaming responses: The service streams tokens and emits chunks immediately, minimizing perceived latency.
- Conversation history trimming: Limits memory usage and keeps prompts concise.
- Timeout testing: Connection tests abort after a fixed period to avoid hanging.
- Buffer sizes: Transcript buffer capped to prevent unbounded growth.
- Logging levels: Debug in development, info/warn in production to reduce overhead.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- API key not configured: The service sends an error event when attempting to generate an answer without a key. Ensure the key is set and valid.
- Network or timeout errors: The connection test uses a short timeout; failures indicate connectivity or quota issues.
- PDF parsing unavailable: If pdf-parse is missing, PDF uploads fall back to limited text extraction.
- Language mismatch: Verify language is set among supported options; otherwise defaults apply.
- Renderer not receiving updates: Confirm IPC listeners are attached and removed appropriately in hooks.

**Section sources**
- [gemini-service.ts](file://electron/services/gemini-service.ts#L102-L160)
- [gemini-service.ts](file://electron/services/gemini-service.ts#L76-L100)
- [context-manager.ts](file://electron/services/context-manager.ts#L17-L27)
- [useAIResponse.ts](file://src/hooks/useAIResponse.ts#L10-L34)
- [useFollowUps.ts](file://src/hooks/useFollowUps.ts#L16-L34)

## Ethical Considerations and Bias Mitigation
- Instructional constraints: Prompts emphasize concise, specific, STAR-method responses and align answers with resume and job requirements to reduce generic or stereotypical answers.
- Language enforcement: Language-specific instructions ensure responses match user-selected language preferences.
- Transparency: The UI indicates when an answer is being generated and shows previous answers for review.
- Responsible AI: Encourage users to review AI-generated content and tailor responses to personal experiences.

[No sources needed since this section provides general guidance]

## Examples and Scenarios
- Behavioral interview: The prompt instructs the use of STAR method and references resume experiences to produce specific, personalized answers.
- Technical role alignment: The prompt encourages aligning answers with job requirements and highlights relevant skills from the resume.
- Follow-up generation: After a completed answer, the system suggests three targeted follow-up questions tailored to the conversation and role.

[No sources needed since this section provides general guidance]

## Conclusion
The AI Interview Assistant integrates speech processing, context-aware prompting, and streaming AI responses with a clean UI. GeminiService centralizes AI orchestration, while prompt templates ensure context-awareness and adherence to interview best practices. The system’s modular design supports language preferences, responsive UI updates, and robust error handling.

[No sources needed since this section summarizes without analyzing specific files]