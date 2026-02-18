# Prompt Engineering System

<cite>
**Referenced Files in This Document**
- [prompt-templates.ts](file://electron/utils/prompt-templates.ts)
- [prompt-templates.js](file://dist-electron/utils/prompt-templates.js)
- [context-manager.ts](file://electron/services/context-manager.ts)
- [context-manager.js](file://dist-electron/services/context-manager.js)
- [gemini-service.ts](file://electron/services/gemini-service.ts)
- [main.ts](file://electron/main.ts)
- [preload.ts](file://electron/preload.ts)
- [useAIResponse.ts](file://src/hooks/useAIResponse.ts)
- [useFollowUps.ts](file://src/hooks/useFollowUps.ts)
- [ai.d.ts](file://src/types/ai.d.ts)
- [app-config.ts](file://electron/config/app-config.ts)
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
This document explains the prompt engineering system that generates context-aware AI responses for interview coaching. It covers the prompt template architecture, base prompts, context injection, conversation history integration, and follow-up question suggestion. It also documents the context data model (resume parsing and job description processing), language adaptation, and practical guidance for optimizing prompts and response quality.

## Project Structure
The prompt engineering system spans three layers:
- Frontend React hooks orchestrate user actions and receive streaming responses.
- Electron main/preload bridge exposes IPC APIs to the renderer.
- Backend services build prompts, manage context, and call the Gemini API.

```mermaid
graph TB
subgraph "Renderer (React)"
Hooks["Hooks<br/>useAIResponse.ts<br/>useFollowUps.ts"]
UI["UI Components"]
end
subgraph "Electron Bridge"
Preload["preload.ts"]
Main["main.ts"]
end
subgraph "Services"
Gemini["gemini-service.ts"]
CtxMgr["context-manager.ts"]
Prompts["prompt-templates.ts"]
end
subgraph "External"
GeminiAPI["@google/generative-ai"]
end
UI --> Hooks
Hooks --> Preload
Preload --> Main
Main --> Gemini
Gemini --> Prompts
Gemini --> CtxMgr
Gemini --> GeminiAPI
```

**Diagram sources**
- [useAIResponse.ts](file://src/hooks/useAIResponse.ts#L1-L68)
- [useFollowUps.ts](file://src/hooks/useFollowUps.ts#L1-L56)
- [preload.ts](file://electron/preload.ts#L1-L130)
- [main.ts](file://electron/main.ts#L124-L335)
- [gemini-service.ts](file://electron/services/gemini-service.ts#L1-L218)
- [context-manager.ts](file://electron/services/context-manager.ts#L1-L268)
- [prompt-templates.ts](file://electron/utils/prompt-templates.ts#L1-L142)

**Section sources**
- [prompt-templates.ts](file://electron/utils/prompt-templates.ts#L1-L142)
- [context-manager.ts](file://electron/services/context-manager.ts#L1-L268)
- [gemini-service.ts](file://electron/services/gemini-service.ts#L1-L218)
- [main.ts](file://electron/main.ts#L124-L335)
- [preload.ts](file://electron/preload.ts#L1-L130)

## Core Components
- Prompt builders:
  - buildPrompt: Generates a single-response prompt with candidate profile, job details, recent conversation, current question, and instructions.
  - buildFollowUpPrompt: Suggests 3 follow-up questions based on the last Q&A pair and current context.
- Context manager:
  - Stores and parses resume and job description, exposing typed ContextData.
- Gemini service:
  - Manages API key, language preferences, conversation history, and integrates prompt builders with the Gemini model.
- IPC and hooks:
  - Exposes APIs to the renderer and streams AI responses.

**Section sources**
- [prompt-templates.ts](file://electron/utils/prompt-templates.ts#L27-L141)
- [context-manager.ts](file://electron/services/context-manager.ts#L29-L54)
- [gemini-service.ts](file://electron/services/gemini-service.ts#L22-L215)
- [main.ts](file://electron/main.ts#L177-L244)
- [preload.ts](file://electron/preload.ts#L43-L82)

## Architecture Overview
The system builds two kinds of prompts:
- Single-answer prompt: Injects candidate and job context, recent conversation, and current question, then instructs the model to respond concisely and professionally.
- Follow-up prompt: Uses the last Q&A and current context to propose specific follow-ups.

```mermaid
sequenceDiagram
participant UI as "UI"
participant Hook as "useAIResponse.ts"
participant Pre as "preload.ts"
participant M as "main.ts"
participant G as "gemini-service.ts"
participant P as "prompt-templates.ts"
participant C as "context-manager.ts"
participant A as "@google/generative-ai"
UI->>Hook : "User submits question"
Hook->>Pre : "electronAPI.generateAnswer(question)"
Pre->>M : "IPC : ai : generate-answer"
M->>C : "getContext()"
C-->>M : "ContextData"
M->>G : "generateAnswer(question, context)"
G->>P : "buildPrompt(question, context, history, language)"
P-->>G : "Prompt string"
G->>A : "generateContentStream(prompt)"
A-->>G : "stream chunks"
G-->>M : "send chunks via IPC"
M-->>Pre : "ai : response-chunk"
Pre-->>Hook : "onResponseChunk"
G-->>M : "ai : response-complete"
M-->>Pre : "ai : response-complete"
Pre-->>Hook : "onResponseComplete"
```

**Diagram sources**
- [useAIResponse.ts](file://src/hooks/useAIResponse.ts#L36-L47)
- [preload.ts](file://electron/preload.ts#L43-L69)
- [main.ts](file://electron/main.ts#L222-L227)
- [gemini-service.ts](file://electron/services/gemini-service.ts#L102-L160)
- [prompt-templates.ts](file://electron/utils/prompt-templates.ts#L27-L111)
- [context-manager.ts](file://electron/services/context-manager.ts#L246-L251)

## Detailed Component Analysis

### Prompt Template Architecture
- Base prompt identity and role:
  - Establishes the AI’s persona as an elite interview coach.
- Candidate context injection:
  - Name, top skills, and a truncated resume summary are included when present.
- Job context injection:
  - Position title, company, and top requirements are included when present.
- Conversation history integration:
  - Up to three recent Q&A pairs are appended to maintain continuity.
- Current question framing:
  - Clearly delineates the question being answered.
- Instructional guidance:
  - Word limits, STAR method for behavioral questions, resume alignment, tone, specificity, optional job alignment, and language instruction.
- Language adaptation:
  - Selects language-specific instruction for the model.

```mermaid
flowchart TD
Start(["buildPrompt"]) --> LangSel["Select language config"]
LangSel --> Sys["Add system instruction"]
Sys --> Resume{"Has resume?"}
Resume --> |Yes| RP["Add name, top skills,<br/>and truncated resume summary"]
Resume --> |No| SkipRP["Skip"]
RP --> JD{"Has job description?"}
SkipRP --> JD
JD --> |Yes| JDsec["Add title, company,<br/>and top requirements"]
JD --> |No| SkipJD["Skip"]
JDsec --> Hist{"Has history?"}
SkipJD --> Hist
Hist --> |Yes| RH["Add up to 3 recent Q&A pairs"]
Hist --> |No| SkipRH["Skip"]
RH --> Cur["Add current question"]
SkipRH --> Cur
Cur --> Inst["Add instructions:<br/>concise length, STAR,<br/>resume references,<br/>tone, specificity,<br/>optional JD alignment,<br/>language instruction"]
Inst --> End(["Return prompt"])
```

**Diagram sources**
- [prompt-templates.ts](file://electron/utils/prompt-templates.ts#L27-L111)

**Section sources**
- [prompt-templates.ts](file://electron/utils/prompt-templates.ts#L27-L111)

### Follow-Up Prompt Builder
- Purpose:
  - Suggest 3 follow-up questions aligned with the last answer and current context.
- Inputs:
  - Last question, last answer, and context (including optional job title).
- Output:
  - A prompt that asks the model to produce numbered questions and enforces language instruction.

```mermaid
flowchart TD
FStart(["buildFollowUpPrompt"]) --> FLang["Select language config"]
FLang --> FB["Add Q&A preamble"]
FB --> FT{"Has job title?"}
FT --> |Yes| FTAdd["Add position context"]
FT --> |No| FSkip["Skip"]
FTAdd --> FInst["Add instructions:<br/>exactly 3 questions,<br/>numbered 1–3,<br/>specific and relevant,<br/>language instruction"]
FSkip --> FInst
FInst --> FEnd(["Return prompt"])
```

**Diagram sources**
- [prompt-templates.ts](file://electron/utils/prompt-templates.ts#L113-L141)

**Section sources**
- [prompt-templates.ts](file://electron/utils/prompt-templates.ts#L113-L141)

### Context Data Model and Parsing
- ContextData:
  - Holds optional resume and job description.
- ResumeData:
  - rawText, fileName, uploadedAt, parsed with name, email, skills.
- JobDescriptionData:
  - rawText, fileName, uploadedAt, parsed with title, company, requirements.
- Parsing logic:
  - Resume: extracts email, infers name from first line, collects skills via patterns.
  - Job description: extracts title (explicit or first line), company via patterns, requirements from structured blocks.

```mermaid
classDiagram
class ContextData {
+ResumeData resume
+JobDescriptionData jobDescription
}
class ResumeData {
+string rawText
+string fileName
+number uploadedAt
+parsed ResumeParsed
}
class ResumeParsed {
+string name
+string email
+string[] skills
}
class JobDescriptionData {
+string rawText
+string fileName
+number uploadedAt
+parsed JobParsed
}
class JobParsed {
+string title
+string company
+string[] requirements
}
ContextData --> ResumeData : "optional"
ContextData --> JobDescriptionData : "optional"
ResumeData --> ResumeParsed
JobDescriptionData --> JobParsed
```

**Diagram sources**
- [context-manager.ts](file://electron/services/context-manager.ts#L29-L54)
- [ai.d.ts](file://src/types/ai.d.ts#L14-L49)

**Section sources**
- [context-manager.ts](file://electron/services/context-manager.ts#L29-L54)
- [context-manager.ts](file://electron/services/context-manager.ts#L159-L244)
- [ai.d.ts](file://src/types/ai.d.ts#L14-L49)

### Language Adaptation and Cultural Sensitivity
- Supported languages:
  - English, German, French, Spanish with localized instructions.
- Mechanism:
  - buildPrompt/buildFollowUpPrompt select the language config and append a language instruction to the model.
- Cultural considerations:
  - Tone instructions emphasize professionalism and naturalness.
  - STAR method guidance supports structured storytelling across cultures.
  - Optional job alignment helps tailor responses to role specifics.

**Section sources**
- [prompt-templates.ts](file://electron/utils/prompt-templates.ts#L9-L23)
- [prompt-templates.ts](file://electron/utils/prompt-templates.ts#L36-L36)
- [prompt-templates.ts](file://electron/utils/prompt-templates.ts#L122-L122)
- [gemini-service.ts](file://electron/services/gemini-service.ts#L60-L74)

### Conversation History Integration
- Storage:
  - GeminiService maintains an in-memory conversationHistory array.
- Limits:
  - Max history length is configurable.
- Behavior:
  - After streaming a response, the latest Q&A is appended and history is trimmed if needed.
  - The history is included in subsequent prompts to maintain coherence.

```mermaid
sequenceDiagram
participant G as "gemini-service.ts"
participant P as "prompt-templates.ts"
participant A as "@google/generative-ai"
G->>P : "buildPrompt(question, context, history, language)"
P-->>G : "Prompt"
G->>A : "generateContentStream(prompt)"
A-->>G : "stream"
G->>G : "append {question, answer, timestamp}"
G->>G : "trim history if > max"
```

**Diagram sources**
- [gemini-service.ts](file://electron/services/gemini-service.ts#L25-L26)
- [gemini-service.ts](file://electron/services/gemini-service.ts#L121-L145)
- [prompt-templates.ts](file://electron/utils/prompt-templates.ts#L78-L87)

**Section sources**
- [gemini-service.ts](file://electron/services/gemini-service.ts#L25-L26)
- [gemini-service.ts](file://electron/services/gemini-service.ts#L121-L145)
- [app-config.ts](file://electron/config/app-config.ts#L31-L35)

### End-to-End Workflows

#### Single-Answer Generation
- Renderer triggers generation via preload → main IPC → service.
- Service builds prompt with current context and history, streams response, and updates history.

```mermaid
sequenceDiagram
participant R as "useAIResponse.ts"
participant P as "preload.ts"
participant M as "main.ts"
participant S as "gemini-service.ts"
participant T as "prompt-templates.ts"
R->>P : "generateAnswer(question)"
P->>M : "IPC : ai : generate-answer"
M->>S : "generateAnswer(question, context)"
S->>T : "buildPrompt(...)"
T-->>S : "prompt"
S-->>R : "chunks + completion"
```

**Diagram sources**
- [useAIResponse.ts](file://src/hooks/useAIResponse.ts#L36-L47)
- [preload.ts](file://electron/preload.ts#L51-L51)
- [main.ts](file://electron/main.ts#L222-L227)
- [gemini-service.ts](file://electron/services/gemini-service.ts#L102-L160)
- [prompt-templates.ts](file://electron/utils/prompt-templates.ts#L27-L111)

#### Follow-Up Suggestions
- Renderer triggers generation via preload → main IPC → service.
- Service builds follow-up prompt and parses numbered questions from the response.

```mermaid
sequenceDiagram
participant R as "useFollowUps.ts"
participant P as "preload.ts"
participant M as "main.ts"
participant S as "gemini-service.ts"
participant T as "prompt-templates.ts"
R->>P : "generateFollowUps(question, answer)"
P->>M : "IPC : ai : generate-followups"
M->>S : "generateFollowUps(question, answer, context)"
S->>T : "buildFollowUpPrompt(...)"
T-->>S : "prompt"
S-->>R : "follow-ups-complete"
```

**Diagram sources**
- [useFollowUps.ts](file://src/hooks/useFollowUps.ts#L36-L41)
- [preload.ts](file://electron/preload.ts#L72-L72)
- [main.ts](file://electron/main.ts#L238-L244)
- [gemini-service.ts](file://electron/services/gemini-service.ts#L162-L205)
- [prompt-templates.ts](file://electron/utils/prompt-templates.ts#L113-L141)

## Dependency Analysis
- Prompt builders depend on:
  - ContextData (from context-manager).
  - Language configuration (SUPPORTED_LANGUAGES).
- Gemini service depends on:
  - Prompt builders.
  - Context manager for context retrieval.
  - Secure key manager and logger.
  - Gemini SDK for content generation.
- Main/preload bridge depends on:
  - Gemini service for AI operations.
  - Context manager for context operations.
  - Validation utilities for input sanitization.

```mermaid
graph LR
PT["prompt-templates.ts"] --> CM["context-manager.ts"]
GS["gemini-service.ts"] --> PT
GS --> CM
GS --> SDK["@google/generative-ai"]
MAIN["main.ts"] --> GS
MAIN --> CM
PRE["preload.ts"] --> MAIN
UIH["useAIResponse.ts / useFollowUps.ts"] --> PRE
```

**Diagram sources**
- [prompt-templates.ts](file://electron/utils/prompt-templates.ts#L1-L25)
- [context-manager.ts](file://electron/services/context-manager.ts#L1-L268)
- [gemini-service.ts](file://electron/services/gemini-service.ts#L6-L12)
- [main.ts](file://electron/main.ts#L11-L18)
- [preload.ts](file://electron/preload.ts#L1-L129)

**Section sources**
- [prompt-templates.ts](file://electron/utils/prompt-templates.ts#L1-L25)
- [context-manager.ts](file://electron/services/context-manager.ts#L1-L268)
- [gemini-service.ts](file://electron/services/gemini-service.ts#L6-L12)
- [main.ts](file://electron/main.ts#L11-L18)
- [preload.ts](file://electron/preload.ts#L1-L129)

## Performance Considerations
- Streaming responses:
  - The service streams model output to the renderer, reducing perceived latency.
- Prompt size control:
  - Resume summary is truncated to a fixed length to limit context size.
  - Recent history is capped to a small number of entries.
- History trimming:
  - Conversation history is trimmed to a maximum length to prevent unbounded growth.
- Language selection:
  - Using a precomputed language config avoids repeated lookups.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
- API key issues:
  - Ensure the key is set and tested; the service validates availability and connectivity.
- PDF parsing failures:
  - If pdf-parse is unavailable, resume extraction falls back to limited text; verify dependencies.
- Large file uploads:
  - Exceeding the maximum upload size triggers an error; reduce file size or adjust configuration.
- Empty or malformed inputs:
  - Validation routines reject empty questions and invalid identifiers; ensure inputs meet criteria.
- Language setting errors:
  - Only supported language codes are accepted; verify the selected language matches supported codes.

**Section sources**
- [gemini-service.ts](file://electron/services/gemini-service.ts#L38-L51)
- [gemini-service.ts](file://electron/services/gemini-service.ts#L76-L100)
- [context-manager.ts](file://electron/services/context-manager.ts#L79-L85)
- [context-manager.ts](file://electron/services/context-manager.ts#L92-L103)
- [main.ts](file://electron/main.ts#L178-L189)
- [main.ts](file://electron/main.ts#L238-L244)

## Conclusion
The prompt engineering system combines structured context injection, conversation history, and language adaptation to produce concise, tailored, and culturally appropriate interview responses. The modular design separates concerns across prompt building, context management, and AI orchestration, enabling maintainability and extensibility. By leveraging streaming responses, controlled context sizes, and robust validation, the system balances quality and performance.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### Prompt Variations by Interview Scenario
- Technical scenario:
  - Emphasize specific projects and experiences from the resume when relevant.
  - Align with job requirements where applicable.
- Behavioral scenario:
  - Use the STAR method to structure answers.
  - Reference concrete experiences to avoid generic responses.
- Situational scenario:
  - Propose actionable steps and outcomes.
  - Align suggestions with role requirements and company context.

[No sources needed since this section provides general guidance]

### Prompt Optimization Techniques and Response Quality Enhancement Strategies
- Keep instructions concise and prioritized.
- Use clear section delimiters to guide model parsing.
- Limit context length and history depth to improve focus.
- Enforce word limits and tone guidelines.
- Continuously refine parsing of follow-ups and trim to required number.

[No sources needed since this section provides general guidance]