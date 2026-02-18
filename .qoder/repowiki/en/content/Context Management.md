# Context Management

<cite>
**Referenced Files in This Document**
- [context-manager.ts](file://electron/services/context-manager.ts)
- [context-manager.js](file://dist-electron/services/context-manager.js)
- [ContextPanel.tsx](file://src/components/ContextPanel.tsx)
- [useContext.ts](file://src/hooks/useContext.ts)
- [validation.ts](file://electron/utils/validation.ts)
- [app-config.ts](file://electron/config/app-config.ts)
- [preload.ts](file://electron/preload.ts)
- [main.ts](file://electron/main.ts)
- [gemini-service.ts](file://electron/services/gemini-service.ts)
- [prompt-templates.ts](file://electron/utils/prompt-templates.ts)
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
This document explains the context management system that powers personalized AI responses during interviews. It covers how resumes and job descriptions are uploaded, parsed, and integrated into prompts sent to the AI service. It also documents the context panel interface, automatic context clearing, supported file formats, privacy and security considerations, and practical examples for setting up context across different interview scenarios.

## Project Structure
The context management system spans three layers:
- Frontend React UI: Context panel and hook for user actions and state.
- Electron main/preload bridge: IPC handlers exposing context operations to the renderer.
- Backend service: ContextManager for parsing and storing context, and GeminiService for integrating context into AI prompts.

```mermaid
graph TB
subgraph "Renderer (Frontend)"
CP["ContextPanel.tsx"]
UC["useContext.ts"]
end
subgraph "Electron Bridge"
PL["preload.ts"]
MAIN["main.ts"]
end
subgraph "Services"
CM["context-manager.ts"]
VS["validation.ts"]
GS["gemini-service.ts"]
PT["prompt-templates.ts"]
end
CP --> UC
UC --> PL
PL --> MAIN
MAIN --> CM
MAIN --> GS
GS --> PT
CM --> CM
```

**Diagram sources**
- [ContextPanel.tsx](file://src/components/ContextPanel.tsx#L1-L113)
- [useContext.ts](file://src/hooks/useContext.ts#L1-L90)
- [preload.ts](file://electron/preload.ts#L1-L130)
- [main.ts](file://electron/main.ts#L200-L244)
- [context-manager.ts](file://electron/services/context-manager.ts#L62-L268)
- [validation.ts](file://electron/utils/validation.ts#L1-L169)
- [gemini-service.ts](file://electron/services/gemini-service.ts#L102-L160)
- [prompt-templates.ts](file://electron/utils/prompt-templates.ts#L27-L111)

**Section sources**
- [ContextPanel.tsx](file://src/components/ContextPanel.tsx#L1-L113)
- [useContext.ts](file://src/hooks/useContext.ts#L1-L90)
- [preload.ts](file://electron/preload.ts#L1-L130)
- [main.ts](file://electron/main.ts#L200-L244)
- [context-manager.ts](file://electron/services/context-manager.ts#L62-L268)
- [validation.ts](file://electron/utils/validation.ts#L1-L169)
- [gemini-service.ts](file://electron/services/gemini-service.ts#L102-L160)
- [prompt-templates.ts](file://electron/utils/prompt-templates.ts#L27-L111)

## Core Components
- ContextManager: Handles file selection dialogs, parsing of PDF and TXT files, extraction of candidate profile and job details, and persistent storage via Electron Store.
- Context Panel UI: Provides upload buttons for resume and job description, displays current context summary, and allows clearing context.
- useContext Hook: Loads initial context, handles upload actions, and computes a summary for display.
- IPC Bridge: Exposes upload, get-context, and clear-context operations to the renderer.
- GeminiService + Prompt Templates: Builds AI prompts enriched with candidate and job context, and manages conversation history.

**Section sources**
- [context-manager.ts](file://electron/services/context-manager.ts#L62-L268)
- [ContextPanel.tsx](file://src/components/ContextPanel.tsx#L1-L113)
- [useContext.ts](file://src/hooks/useContext.ts#L1-L90)
- [preload.ts](file://electron/preload.ts#L47-L50)
- [main.ts](file://electron/main.ts#L205-L220)
- [gemini-service.ts](file://electron/services/gemini-service.ts#L102-L160)
- [prompt-templates.ts](file://electron/utils/prompt-templates.ts#L27-L111)

## Architecture Overview
The system follows an IPC-driven architecture:
- Renderer triggers upload/get/clear actions via exposed API.
- Main process validates inputs and delegates to ContextManager.
- ContextManager persists context and returns structured data.
- GeminiService builds prompts using context and sends streaming responses to the renderer.

```mermaid
sequenceDiagram
participant UI as "ContextPanel.tsx"
participant Hook as "useContext.ts"
participant Bridge as "preload.ts"
participant Main as "main.ts"
participant Ctx as "context-manager.ts"
participant AI as "gemini-service.ts"
participant PT as "prompt-templates.ts"
UI->>Hook : "Click Upload Resume/JD"
Hook->>Bridge : "ipcRenderer.invoke(ai : upload-resume|ai : upload-jd)"
Bridge->>Main : "IPC invoke"
Main->>Ctx : "uploadResume()/uploadJobDescription()"
Ctx-->>Main : "ContextData"
Main-->>Bridge : "ContextData"
Bridge-->>Hook : "ContextData"
Hook->>UI : "Update context summary"
UI->>Hook : "Generate Answer"
Hook->>Bridge : "ipcRenderer.invoke(ai : generate-answer, question)"
Bridge->>Main : "IPC invoke"
Main->>Ctx : "getContext()"
Ctx-->>Main : "ContextData"
Main->>AI : "generateAnswer(question, context)"
AI->>PT : "buildPrompt(question, context, history, language)"
AI-->>Bridge : "Streaming chunks"
Bridge-->>UI : "ai : response-chunk events"
AI-->>Bridge : "ai : response-complete"
Bridge-->>UI : "Final answer"
```

**Diagram sources**
- [ContextPanel.tsx](file://src/components/ContextPanel.tsx#L1-L113)
- [useContext.ts](file://src/hooks/useContext.ts#L25-L64)
- [preload.ts](file://electron/preload.ts#L47-L51)
- [main.ts](file://electron/main.ts#L205-L227)
- [context-manager.ts](file://electron/services/context-manager.ts#L62-L157)
- [gemini-service.ts](file://electron/services/gemini-service.ts#L102-L160)
- [prompt-templates.ts](file://electron/utils/prompt-templates.ts#L27-L111)

## Detailed Component Analysis

### ContextManager Service
Responsibilities:
- File upload dialogs for resume and job description.
- Text extraction from PDF (dynamic import) and TXT files.
- Structured parsing of candidate profile (name, email, skills) and job details (title, company, requirements).
- Persistent storage via Electron Store under a dedicated context store name.
- Retrieval and clearing of context.

Key behaviors:
- File size validation against configuration.
- Dynamic loading of PDF parser to handle missing dependencies gracefully.
- Parsing logic extracts structured fields using pattern matching and bullet lists.
- Context retrieval returns typed data for downstream use.

```mermaid
classDiagram
class ContextManager {
+uploadResume() Promise~ResumeData|null~
+uploadJobDescription() Promise~JobDescriptionData|null~
-parseResume(text) ResumeParsed
-parseJobDescription(text) JobParsed
+getContext() ContextData
+clearContext() void
+hasResume() boolean
+hasJobDescription() boolean
}
class ResumeData {
+rawText : string
+fileName : string
+uploadedAt : number
+parsed : ResumeParsed
}
class JobDescriptionData {
+rawText : string
+fileName : string
+uploadedAt : number
+parsed : JobParsed
}
ContextManager --> ResumeData : "stores"
ContextManager --> JobDescriptionData : "stores"
```

**Diagram sources**
- [context-manager.ts](file://electron/services/context-manager.ts#L62-L268)
- [ai.d.ts](file://src/types/ai.d.ts#L14-L39)

**Section sources**
- [context-manager.ts](file://electron/services/context-manager.ts#L62-L157)
- [context-manager.ts](file://electron/services/context-manager.ts#L159-L244)
- [context-manager.ts](file://electron/services/context-manager.ts#L246-L265)
- [app-config.ts](file://electron/config/app-config.ts#L61-L66)
- [validation.ts](file://electron/utils/validation.ts#L88-L107)

### Context Panel Interface
Responsibilities:
- Render upload zones for resume and job description.
- Display current context summary (candidate name, position, key skills).
- Provide clear context button when applicable.
- Disable actions while processing.

Behavior:
- Uses a summary derived from context state to render UI.
- Buttons trigger IPC calls handled by main process.

**Section sources**
- [ContextPanel.tsx](file://src/components/ContextPanel.tsx#L1-L113)
- [useContext.ts](file://src/hooks/useContext.ts#L66-L76)

### IPC Integration and Validation
- Preload exposes context-related IPC methods to renderer.
- Main process registers handlers for upload, get-context, clear-context, and generate-answer.
- Input validation utilities enforce safe sizes, allowed file types, and sanitized inputs.

**Section sources**
- [preload.ts](file://electron/preload.ts#L47-L50)
- [main.ts](file://electron/main.ts#L205-L220)
- [validation.ts](file://electron/utils/validation.ts#L88-L107)
- [app-config.ts](file://electron/config/app-config.ts#L90-L94)

### Prompt Construction and AI Integration
- GeminiService builds prompts using context data and conversation history.
- Prompt templates assemble candidate profile, job details, recent conversation, and current question with instructions.
- Streaming responses are emitted to renderer via IPC channels.

**Section sources**
- [gemini-service.ts](file://electron/services/gemini-service.ts#L102-L160)
- [prompt-templates.ts](file://electron/utils/prompt-templates.ts#L27-L111)

## Dependency Analysis
- ContextManager depends on Electron Store for persistence and optional pdf-parse for PDF text extraction.
- GeminiService depends on prompt templates and secure key management for API access.
- UI hook depends on preload exposure and main handlers for IPC communication.
- Validation utilities are shared across IPC handlers to ensure consistent safety checks.

```mermaid
graph LR
CM["context-manager.ts"] --> ES["electron-store"]
CM --> LOG["logger.ts"]
CM --> CFG["app-config.ts"]
GS["gemini-service.ts"] --> PT["prompt-templates.ts"]
GS --> SKM["secure-key-manager.ts"]
GS --> LOG
MAIN["main.ts"] --> CM
MAIN --> GS
MAIN --> VAL["validation.ts"]
PRE["preload.ts"] --> MAIN
UC["useContext.ts"] --> PRE
CP["ContextPanel.tsx"] --> UC
```

**Diagram sources**
- [context-manager.ts](file://electron/services/context-manager.ts#L6-L11)
- [gemini-service.ts](file://electron/services/gemini-service.ts#L6-L12)
- [main.ts](file://electron/main.ts#L205-L227)
- [validation.ts](file://electron/utils/validation.ts#L1-L14)
- [preload.ts](file://electron/preload.ts#L3-L50)

**Section sources**
- [context-manager.ts](file://electron/services/context-manager.ts#L6-L11)
- [gemini-service.ts](file://electron/services/gemini-service.ts#L6-L12)
- [main.ts](file://electron/main.ts#L205-L227)
- [validation.ts](file://electron/utils/validation.ts#L1-L14)
- [preload.ts](file://electron/preload.ts#L3-L50)

## Performance Considerations
- PDF parsing is dynamically imported to avoid blocking startup if the dependency is unavailable.
- Resume and job description text is truncated to manageable sizes in prompts to reduce token usage.
- Conversation history is capped to limit prompt length and latency.
- Streaming responses minimize perceived latency and enable real-time UI updates.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- PDF parsing unavailable
  - Symptom: Error indicating PDF parsing not available.
  - Cause: Missing pdf-parse dependency.
  - Resolution: Install the dependency or upload plain text files.
  - Section sources
    - [context-manager.ts](file://electron/services/context-manager.ts#L17-L27)
    - [context-manager.ts](file://electron/services/context-manager.ts#L92-L103)

- File too large
  - Symptom: Error about maximum upload size exceeded.
  - Cause: File exceeds configured limit.
  - Resolution: Reduce file size or split content; verify configuration.
  - Section sources
    - [context-manager.ts](file://electron/services/context-manager.ts#L79-L85)
    - [validation.ts](file://electron/utils/validation.ts#L109-L116)
    - [app-config.ts](file://electron/config/app-config.ts#L90-L94)

- Unsupported file type
  - Symptom: Error indicating file type not allowed.
  - Cause: Extension not included in allowed types.
  - Resolution: Convert to allowed types (per configuration).
  - Section sources
    - [validation.ts](file://electron/utils/validation.ts#L99-L104)
    - [app-config.ts](file://electron/config/app-config.ts#L90-L94)

- API key not configured
  - Symptom: AI response error indicating API key missing.
  - Cause: Secure key not present.
  - Resolution: Configure API key via settings.
  - Section sources
    - [gemini-service.ts](file://electron/services/gemini-service.ts#L113-L116)

- Context not applied
  - Symptom: AI answers generic or lack alignment with resume/job details.
  - Cause: Missing or unparsed context.
  - Resolution: Re-upload resume/JD; ensure readable text; verify parsing results.
  - Section sources
    - [prompt-templates.ts](file://electron/utils/prompt-templates.ts#L42-L76)

## Conclusion
The context management system integrates seamlessly with the AI pipeline by persisting and structuring candidate and job information, enabling highly personalized, context-aware responses. Its modular design separates UI, IPC, parsing, and AI concerns, ensuring maintainability and extensibility. Robust validation and configuration support help keep the system secure and reliable.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### Supported File Formats and Parsing Capabilities
- Resume: PDF and TXT. Extracts name, email, and skills; stores raw text for prompt inclusion.
- Job Description: PDF and TXT. Extracts title, company, and requirements; stores raw text for prompt inclusion.
- Section sources
  - [context-manager.ts](file://electron/services/context-manager.ts#L64-L157)
  - [validation.ts](file://electron/utils/validation.ts#L99-L104)
  - [app-config.ts](file://electron/config/app-config.ts#L90-L94)

### Automatic Context Clearing and Privacy
- Manual clearing: UI provides a clear action that invokes IPC to remove persisted context.
- Privacy considerations:
  - Context is stored locally using Electron Store; no external transmission occurs.
  - API keys are managed securely via a dedicated secure key manager.
  - Section sources
    - [ContextPanel.tsx](file://src/components/ContextPanel.tsx#L24-L28)
    - [useContext.ts](file://src/hooks/useContext.ts#L61-L64)
    - [main.ts](file://electron/main.ts#L217-L220)
    - [gemini-service.ts](file://electron/services/gemini-service.ts#L38-L58)

### Effective Context Setup Examples
- Behavioral interview: Upload resume with skills and past roles; upload job description with requirements; ask situational questions to align answers with resume experiences.
- Technical interview: Upload resume highlighting technologies; upload job description’s tech stack; request code explanation aligned with your background.
- Hybrid scenario: Combine both by uploading both documents once; ask follow-up questions to refine alignment with role specifics.
- Section sources
  - [prompt-templates.ts](file://electron/utils/prompt-templates.ts#L98-L105)