# Type Definitions

<cite>
**Referenced Files in This Document**
- [ai.d.ts](file://src/types/ai.d.ts)
- [session.d.ts](file://src/types/session.d.ts)
- [audio.d.ts](file://src/types/audio.d.ts)
- [electron.d.ts](file://src/types/electron.d.ts)
- [gemini-service.ts](file://electron/services/gemini-service.ts)
- [session-manager.ts](file://electron/services/session-manager.ts)
- [context-manager.ts](file://electron/services/context-manager.ts)
- [validation.ts](file://electron/utils/validation.ts)
- [prompt-templates.ts](file://electron/utils/prompt-templates.ts)
- [main.ts](file://electron/main.ts)
- [preload.ts](file://electron/preload.ts)
- [useSession.ts](file://src/hooks/useSession.ts)
- [useContext.ts](file://src/hooks/useContext.ts)
- [AudioCaptureService.ts](file://src/services/AudioCaptureService.ts)
- [AIAnswerPanel.tsx](file://src/components/AIAnswerPanel.tsx)
- [SessionPanel.tsx](file://src/components/SessionPanel.tsx)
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
This document provides comprehensive documentation for Interview Copilot’s TypeScript type definitions and interfaces. It covers data models such as TranscriptEntry, AIAnswer, InterviewSession, ContextData, and Electron-specific types exposed via the preload bridge. For each type, we specify field definitions, data types, optionality, and validation rules. We also document enums, union types, and generic type parameters, along with type guards, utility types, and inference patterns used across the application. Practical examples of type usage in React components, Electron services, and IPC handlers are included, alongside compatibility, migration, and versioning considerations.

## Project Structure
The type system spans three layers:
- Frontend types: Shared interfaces and unions used by React components and hooks.
- Electron preload bridge: Exposes typed IPC APIs to the renderer process.
- Electron main/preload services: Implement typed IPC handlers and maintain typed internal state.

```mermaid
graph TB
subgraph "Frontend"
UI["React Components<br/>Hooks"]
Types["Shared Types<br/>(src/types/*.d.ts)"]
end
subgraph "Electron Preload"
Preload["preload.ts<br/>contextBridge exposeInMainWorld"]
end
subgraph "Electron Main"
Main["main.ts<br/>ipcMain.handle/on"]
Services["Services<br/>gemini-service.ts<br/>session-manager.ts<br/>context-manager.ts"]
Utils["Utils<br/>validation.ts<br/>prompt-templates.ts"]
end
UI --> Types
UI --> Preload
Preload --> Main
Main --> Services
Main --> Utils
```

**Diagram sources**
- [main.ts](file://electron/main.ts#L1-L335)
- [preload.ts](file://electron/preload.ts#L1-L130)
- [gemini-service.ts](file://electron/services/gemini-service.ts#L1-L218)
- [session-manager.ts](file://electron/services/session-manager.ts#L1-L330)
- [context-manager.ts](file://electron/services/context-manager.ts#L1-L268)
- [validation.ts](file://electron/utils/validation.ts#L1-L169)
- [prompt-templates.ts](file://electron/utils/prompt-templates.ts#L1-L142)

**Section sources**
- [ai.d.ts](file://src/types/ai.d.ts#L1-L55)
- [session.d.ts](file://src/types/session.d.ts#L1-L30)
- [audio.d.ts](file://src/types/audio.d.ts#L1-L70)
- [electron.d.ts](file://src/types/electron.d.ts#L1-L91)

## Core Components
This section documents the primary data models and their constraints.

- TranscriptEntry
  - Fields: timestamp (number), text (string), isFinal (boolean), isQuestion (boolean), speaker ('system' | 'user')
  - Optionality: None; all fields required
  - Validation rules: timestamp must be non-negative; speaker is constrained to a union of two literal types
  - Usage: Audio pipeline emits entries; main process buffers and forwards to session manager; renderer consumes for display
  - Related files: [audio.d.ts](file://src/types/audio.d.ts#L55-L61), [main.ts](file://electron/main.ts#L32-L40), [session-manager.ts](file://electron/services/session-manager.ts#L13-L19)

- AIAnswer
  - Fields: id (string), questionText (string), answerText (string), timestamp (number)
  - Optionality: None; all fields required
  - Validation rules: id must be non-empty; timestamp must be non-negative; questionText and answerText must be strings
  - Usage: Gemini service constructs AIAnswer; renderer displays; session manager stores
  - Related files: [ai.d.ts](file://src/types/ai.d.ts#L1-L6), [gemini-service.ts](file://electron/services/gemini-service.ts#L102-L160), [session-manager.ts](file://electron/services/session-manager.ts#L21-L26)

- InterviewSession
  - Fields: id (string), name (string), createdAt (number), endedAt (number), duration (number), contextSnapshot (ContextSnapshot), transcript (TranscriptEntry[]), answers (AIAnswer[]), questionCount (number)
  - Optionality: None; all fields required
  - Validation rules: createdAt ≤ endedAt; duration = endedAt − createdAt; questionCount ≥ 0
  - Usage: Session manager creates, updates, persists, lists, loads, exports
  - Related files: [session.d.ts](file://src/types/session.d.ts#L10-L20), [session-manager.ts](file://electron/services/session-manager.ts#L34-L44)

- ContextData
  - Fields: resume (ResumeData | null), jobDescription (JobDescriptionData | null)
  - Optionality: Both fields are optional (nullable)
  - Validation rules: At least one of resume or jobDescription should be present for meaningful AI prompts
  - Usage: Context manager manages persistence; Gemini service uses for prompt building
  - Related files: [ai.d.ts](file://src/types/ai.d.ts#L36-L39), [context-manager.ts](file://electron/services/context-manager.ts#L51-L54), [prompt-templates.ts](file://electron/utils/prompt-templates.ts#L1-L25)

- ResumeData
  - Fields: rawText (string), fileName (string), uploadedAt (number), parsed ({ name?: string, email?: string, skills: string[] })
  - Optionality: name, email optional; skills required
  - Validation rules: uploadedAt must be non-negative; skills array length up to 20 after deduplication
  - Usage: Context manager parses and stores; used in prompts
  - Related files: [ai.d.ts](file://src/types/ai.d.ts#L14-L23), [context-manager.ts](file://electron/services/context-manager.ts#L29-L38)

- JobDescriptionData
  - Fields: rawText (string), fileName (string), uploadedAt (number), parsed ({ title?: string, company?: string, requirements: string[] })
  - Optionality: title, company optional; requirements required
  - Validation rules: uploadedAt must be non-negative; requirements extracted from text blocks
  - Usage: Context manager parses and stores; used in prompts
  - Related files: [ai.d.ts](file://src/types/ai.d.ts#L25-L34), [context-manager.ts](file://electron/services/context-manager.ts#L40-L49)

- ContextSnapshot
  - Fields: resumeName?, jobTitle?, company?
  - Optionality: All optional
  - Usage: Lightweight snapshot attached to InterviewSession for quick UI rendering
  - Related files: [session.d.ts](file://src/types/session.d.ts#L4-L8), [session-manager.ts](file://electron/services/session-manager.ts#L85-L92)

- ConversationEntry
  - Fields: question (string), answer (string), timestamp (number)
  - Optionality: None; all fields required
  - Usage: Gemini service maintains conversation history; used to build prompts
  - Related files: [ai.d.ts](file://src/types/ai.d.ts#L8-L12), [prompt-templates.ts](file://electron/utils/prompt-templates.ts#L3-L7), [gemini-service.ts](file://electron/services/gemini-service.ts#L25-L26)

- ContextSummary
  - Fields: hasResume (boolean), hasJobDescription (boolean), resumeFileName?, jobTitle?, jdFileName?, candidateName?, keySkills (string[])
  - Optionality: Optional fields depend on presence of context
  - Usage: React hook computes summary for UI
  - Related files: [ai.d.ts](file://src/types/ai.d.ts#L41-L49), [useContext.ts](file://src/hooks/useContext.ts#L66-L76)

- ApiKeyStatus
  - Fields: configured (boolean), valid (boolean)
  - Optionality: None; both booleans
  - Usage: Renderer queries status; triggers UI actions
  - Related files: [ai.d.ts](file://src/types/ai.d.ts#L51-L54), [main.ts](file://electron/main.ts#L191-L198)

- Electron-specific types
  - SupportedLanguage: 'en' | 'de' | 'fr' | 'es'
  - LanguageConfig: { code: SupportedLanguage, name: string, nativeName: string, aiInstruction: string }
  - ElectronAPI: Typed IPC contract for renderer-to-main communication
  - Global ElectronAPI declaration: Exposed via preload bridge
  - Related files: [electron.d.ts](file://src/types/electron.d.ts#L5-L12), [electron.d.ts](file://src/types/electron.d.ts#L14-L87), [preload.ts](file://electron/preload.ts#L3-L129)

Validation rules and constraints are enforced by:
- IPC handlers in main.ts that validate inputs using validation.ts
- Runtime checks in services (e.g., session duration, history trimming)
- Type constraints in shared type definitions

**Section sources**
- [ai.d.ts](file://src/types/ai.d.ts#L1-L55)
- [session.d.ts](file://src/types/session.d.ts#L1-L30)
- [audio.d.ts](file://src/types/audio.d.ts#L1-L70)
- [electron.d.ts](file://src/types/electron.d.ts#L1-L91)
- [validation.ts](file://electron/utils/validation.ts#L1-L169)
- [prompt-templates.ts](file://electron/utils/prompt-templates.ts#L1-L142)
- [gemini-service.ts](file://electron/services/gemini-service.ts#L1-L218)
- [session-manager.ts](file://electron/services/session-manager.ts#L1-L330)
- [context-manager.ts](file://electron/services/context-manager.ts#L1-L268)
- [main.ts](file://electron/main.ts#L1-L335)
- [preload.ts](file://electron/preload.ts#L1-L130)

## Architecture Overview
The type system ensures strong contracts between renderer and main processes, and between services and components.

```mermaid
sequenceDiagram
participant Renderer as "Renderer (React)"
participant Preload as "Preload Bridge"
participant Main as "Main Process"
participant Gemini as "GeminiService"
participant Session as "SessionManager"
participant Context as "ContextManager"
Renderer->>Preload : "sendTranscriptUpdate(transcript : TranscriptEntry)"
Preload->>Main : "ipcRenderer.send('audio : transcript-update', transcript)"
Main->>Main : "validate TranscriptEntry"
Main->>Session : "addTranscriptEntry(entry)"
Note over Main,Session : "Maintains active session buffer"
Renderer->>Preload : "generateAnswer(question : string)"
Preload->>Main : "ipcRenderer.invoke('ai : generate-answer', question)"
Main->>Main : "validateQuestionText(question)"
Main->>Context : "getContext()"
Main->>Gemini : "generateAnswer(question, context, mainWindow)"
Gemini-->>Main : "response chunks"
Main-->>Preload : "ai : response-chunk"
Main-->>Preload : "ai : response-complete(answer : AIAnswer)"
Preload-->>Renderer : "onResponseChunk / onResponseComplete"
Renderer->>Preload : "addAnswerToSession(answer : AIAnswer)"
Preload->>Main : "ipcRenderer.invoke('session : add-answer', answer)"
Main->>Session : "addAnswer(answer)"
```

**Diagram sources**
- [main.ts](file://electron/main.ts#L155-L176)
- [main.ts](file://electron/main.ts#L222-L227)
- [gemini-service.ts](file://electron/services/gemini-service.ts#L102-L160)
- [session-manager.ts](file://electron/services/session-manager.ts#L208-L221)
- [preload.ts](file://electron/preload.ts#L33-L39)
- [preload.ts](file://electron/preload.ts#L51-L61)

## Detailed Component Analysis

### TranscriptEntry
- Purpose: Represents a single speech-to-text segment with metadata.
- Constraints:
  - speaker is a discriminated union literal type.
  - isFinal and isQuestion flags drive UI and question detection logic.
- Validation:
  - Main process validates TranscriptEntry shape before buffering.
  - Buffer size capped by AUDIO_CONFIG.transcriptBufferSize.
- Usage:
  - Emitted by audio pipeline; forwarded to main; persisted in active session.

```mermaid
flowchart TD
Start(["TranscriptEntry received"]) --> Validate["Validate fields<br/>timestamp ≥ 0,<br/>speaker ∈ {'system','user'}"]
Validate --> Valid{"Valid?"}
Valid --> |No| Reject["Reject/Log error"]
Valid --> |Yes| Buffer["Push to transcriptBuffer"]
Buffer --> CapCheck{"Buffer size > limit?"}
CapCheck --> |Yes| Shift["Shift oldest entry"]
CapCheck --> |No| Persist["Persist to active session"]
Shift --> Persist
Persist --> End(["Done"])
```

**Diagram sources**
- [audio.d.ts](file://src/types/audio.d.ts#L55-L61)
- [main.ts](file://electron/main.ts#L32-L40)
- [main.ts](file://electron/main.ts#L155-L176)
- [app-config.ts](file://electron/config/app-config.ts#L37-L41)

**Section sources**
- [audio.d.ts](file://src/types/audio.d.ts#L55-L61)
- [main.ts](file://electron/main.ts#L32-L40)
- [main.ts](file://electron/main.ts#L155-L176)
- [app-config.ts](file://electron/config/app-config.ts#L37-L41)

### AIAnswer
- Purpose: Stores a single AI-generated answer with provenance.
- Constraints:
  - id must be non-empty; timestamp must be non-negative.
  - questionText and answerText must be strings.
- Validation:
  - IPC handler validates answer object before persisting.
- Usage:
  - Constructed by GeminiService; emitted to renderer; stored in session.

```mermaid
sequenceDiagram
participant Gemini as "GeminiService"
participant Main as "Main Process"
participant Preload as "Preload Bridge"
participant Renderer as "Renderer"
Gemini->>Main : "ai : response-complete({id, questionText, answerText, timestamp})"
Main->>Main : "validateAnswer(answer)"
Main-->>Preload : "ai : response-complete"
Preload-->>Renderer : "onResponseComplete(answer)"
Renderer->>Preload : "addAnswerToSession(answer)"
Preload->>Main : "ipcRenderer.invoke('session : add-answer', answer)"
Main->>Session : "addAnswer(answer)"
```

**Diagram sources**
- [gemini-service.ts](file://electron/services/gemini-service.ts#L147-L152)
- [validation.ts](file://electron/utils/validation.ts#L139-L168)
- [preload.ts](file://electron/preload.ts#L59-L61)
- [session-manager.ts](file://electron/services/session-manager.ts#L218-L221)

**Section sources**
- [ai.d.ts](file://src/types/ai.d.ts#L1-L6)
- [gemini-service.ts](file://electron/services/gemini-service.ts#L102-L160)
- [validation.ts](file://electron/utils/validation.ts#L139-L168)
- [session-manager.ts](file://electron/services/session-manager.ts#L21-L26)

### InterviewSession
- Purpose: Encapsulates a complete interview recording with transcript and answers.
- Constraints:
  - createdAt ≤ endedAt; duration computed as difference.
  - questionCount increments only on finalized questions.
- Lifecycle:
  - Created by SessionManager.startSession.
  - Updated during capture; persisted on save or auto-saved periodically.
  - Exported to Markdown with structured sections.

```mermaid
flowchart TD
Start(["startSession"]) --> Create["Create InterviewSession with defaults"]
Create --> Capture["Add TranscriptEntry items"]
Capture --> Finalize{"End session?"}
Finalize --> |No| Continue["Continue capturing"]
Continue --> Capture
Finalize --> |Yes| Update["Set endedAt and compute duration"]
Update --> Persist["Save or auto-save"]
Persist --> End(["Done"])
```

**Diagram sources**
- [session-manager.ts](file://electron/services/session-manager.ts#L94-L118)
- [session-manager.ts](file://electron/services/session-manager.ts#L120-L138)
- [session-manager.ts](file://electron/services/session-manager.ts#L140-L181)

**Section sources**
- [session.d.ts](file://src/types/session.d.ts#L10-L20)
- [session-manager.ts](file://electron/services/session-manager.ts#L34-L44)
- [session-manager.ts](file://electron/services/session-manager.ts#L94-L181)

### ContextData and Parsing
- Purpose: Holds parsed resume and job description for AI prompting.
- Parsing:
  - Resume: extracts email, name (first line), and skills via regex patterns.
  - Job Description: extracts title, company, and requirements from text blocks.
- Validation:
  - File size and type checked before parsing.
  - Context stored in electron-store with non-sensitive keys.

```mermaid
flowchart TD
Upload["User uploads file"] --> Validate["Validate size/type"]
Validate --> Parse{"PDF or TXT?"}
Parse --> |PDF| PdfParse["Parse PDF text"]
Parse --> |TXT| TxtRead["Read text"]
PdfParse --> Build["Build ResumeData/JobDescriptionData"]
TxtRead --> Build
Build --> Store["Store in context store"]
Store --> Use["Provide getContext() to AI"]
```

**Diagram sources**
- [context-manager.ts](file://electron/services/context-manager.ts#L63-L114)
- [context-manager.ts](file://electron/services/context-manager.ts#L116-L157)
- [context-manager.ts](file://electron/services/context-manager.ts#L159-L184)
- [context-manager.ts](file://electron/services/context-manager.ts#L187-L244)

**Section sources**
- [ai.d.ts](file://src/types/ai.d.ts#L14-L34)
- [context-manager.ts](file://electron/services/context-manager.ts#L29-L49)
- [context-manager.ts](file://electron/services/context-manager.ts#L159-L244)
- [validation.ts](file://electron/utils/validation.ts#L88-L107)

### ElectronAPI and IPC Contracts
- Purpose: Define strict contracts for renderer-to-main communication.
- Key unions/enums:
  - SupportedLanguage: 'en' | 'de' | 'fr' | 'es'
  - speaker: 'system' | 'user'
- Listener contracts:
  - AI response listeners: onResponseChunk, onResponseComplete, onResponseError
  - Session listeners: onSessionAutoSaved
  - OCR listeners: onOCRProcessing, onOCRTextExtracted, onOCRError, onOCRCancelled
- Preload exposes ElectronAPI via contextBridge; main registers ipcMain handlers with validation wrappers.

```mermaid
classDiagram
class ElectronAPI {
+toggleWindow() Promise~void~
+getAudioSources() Promise~AudioSourceMetadata[]~
+sendTranscriptUpdate(transcript) void
+getApiKeyStatus() Promise~ApiKeyStatus~
+uploadResume() Promise~ResumeData|null~
+getContext() Promise~ContextData~
+generateAnswer(question) Promise~void~
+getAIHistory() Promise~ConversationEntry[]~
+onResponseChunk(cb) void
+onResponseComplete(cb) void
+onResponseError(cb) void
+removeAIListeners() void
+startSession() Promise~{sessionId : string}~
+endSession() Promise~{success : boolean,hasData : boolean}~
+saveSession(name?) Promise~{success : boolean,sessionId : string|null}~
+getCurrentSession() Promise~{isActive : boolean,duration : number,session : InterviewSession|null}~
+addAnswerToSession(answer) Promise~{success : boolean}~
+onSessionAutoSaved(cb) void
+removeSessionListeners() void
+getLanguage() Promise~SupportedLanguage~
+setLanguage(language) Promise~{success : boolean}~
+getSupportedLanguages() Promise~LanguageConfig[]~
}
```

**Diagram sources**
- [electron.d.ts](file://src/types/electron.d.ts#L14-L87)
- [preload.ts](file://electron/preload.ts#L3-L129)

**Section sources**
- [electron.d.ts](file://src/types/electron.d.ts#L1-L91)
- [preload.ts](file://electron/preload.ts#L1-L130)
- [main.ts](file://electron/main.ts#L124-L334)

### Type Guards and Utility Types
- Discriminated unions:
  - speaker: 'system' | 'user' enables safe branching in renderer and main.
  - SupportedLanguage: union type constrains language selection.
- Utility types:
  - Partial/lightweight snapshots (ContextSnapshot) reduce payload sizes.
  - ReturnType inference is implicit via IPC return types (e.g., Promise<{ success: boolean }>, Promise<{ sessionId: string }>).
- Validation utilities:
  - validateApiKey, validateSessionId, validateLanguageCode, validateQuestionText, validateSessionName, validateAnswer enforce runtime safety.

**Section sources**
- [audio.d.ts](file://src/types/audio.d.ts#L60-L60)
- [electron.d.ts](file://src/types/electron.d.ts#L5-L12)
- [validation.ts](file://electron/utils/validation.ts#L16-L169)

### Type Inference Patterns
- IPC return types inferred from handler signatures (e.g., Promise<{ success: boolean }>, Promise<{ sessionId: string }>, Promise<InterviewSession | null>).
- React hooks infer props from ElectronAPI methods (e.g., useSession infers return types from startSession/saveSession/endSession).
- Components consume strongly typed props (e.g., AIAnswerPanel expects AIAnswer[]).

**Section sources**
- [useSession.ts](file://src/hooks/useSession.ts#L1-L130)
- [AIAnswerPanel.tsx](file://src/components/AIAnswerPanel.tsx#L1-L129)
- [SessionPanel.tsx](file://src/components/SessionPanel.tsx#L1-L92)

### Examples of Type Usage
- Components:
  - AIAnswerPanel uses AIAnswer to render streaming and historical answers.
  - SessionPanel uses session state and formatted duration.
- Hooks:
  - useSession orchestrates session lifecycle using ElectronAPI methods.
  - useContext manages resume/job description uploads and context summaries.
- Services:
  - GeminiService constructs AIAnswer and emits chunks.
  - SessionManager persists InterviewSession and manages snapshots.
  - ContextManager parses and stores ResumeData/JobDescriptionData.

**Section sources**
- [AIAnswerPanel.tsx](file://src/components/AIAnswerPanel.tsx#L1-L129)
- [SessionPanel.tsx](file://src/components/SessionPanel.tsx#L1-L92)
- [useSession.ts](file://src/hooks/useSession.ts#L1-L130)
- [useContext.ts](file://src/hooks/useContext.ts#L1-L90)
- [gemini-service.ts](file://electron/services/gemini-service.ts#L102-L160)
- [session-manager.ts](file://electron/services/session-manager.ts#L94-L181)
- [context-manager.ts](file://electron/services/context-manager.ts#L63-L157)

## Dependency Analysis
The type system exhibits low coupling and high cohesion:
- Frontend types are imported by both renderer components and preload declarations.
- Electron services depend on shared types for IPC contracts.
- Validation utilities are centralized and reused across handlers.

```mermaid
graph LR
Types["src/types/*"] --> Preload["preload.ts"]
Types --> Renderer["React Components/Hooks"]
Preload --> Main["main.ts"]
Main --> Services["Services & Managers"]
Services --> Utils["validation.ts"]
Services --> Types
```

**Diagram sources**
- [electron.d.ts](file://src/types/electron.d.ts#L1-L91)
- [preload.ts](file://electron/preload.ts#L1-L130)
- [main.ts](file://electron/main.ts#L1-L335)
- [validation.ts](file://electron/utils/validation.ts#L1-L169)

**Section sources**
- [electron.d.ts](file://src/types/electron.d.ts#L1-L91)
- [preload.ts](file://electron/preload.ts#L1-L130)
- [main.ts](file://electron/main.ts#L1-L335)
- [validation.ts](file://electron/utils/validation.ts#L1-L169)

## Performance Considerations
- Transcript buffer sizing prevents unbounded memory growth; configurable via AUDIO_CONFIG.
- Session auto-save intervals balance persistence frequency with performance.
- Conversation history trimmed to AI_CONFIG.maxHistoryLength to control prompt size.
- File upload size limits enforced by SECURITY_CONFIG to prevent resource exhaustion.

**Section sources**
- [app-config.ts](file://electron/config/app-config.ts#L37-L47)
- [gemini-service.ts](file://electron/services/gemini-service.ts#L26-L26)
- [validation.ts](file://electron/utils/validation.ts#L110-L116)

## Troubleshooting Guide
Common type-related issues and resolutions:
- API key validation failures: Ensure key length and character set meet validateApiKey expectations.
- Session ID errors: Validate IDs against validateSessionId constraints.
- Language code errors: Confirm language matches SupportedLanguage union.
- Question text validation: Ensure non-empty, non-whitespace strings under validateQuestionText.
- Answer object validation: Verify id, questionText, answerText, timestamp fields conform to validateAnswer.
- Renderer crashes due to missing ElectronAPI: Confirm preload bridge exposes ElectronAPI and listeners are registered.

**Section sources**
- [validation.ts](file://electron/utils/validation.ts#L16-L169)
- [preload.ts](file://electron/preload.ts#L3-L129)
- [main.ts](file://electron/main.ts#L177-L334)

## Conclusion
Interview Copilot’s type system provides strong contracts across renderer, preload, and main processes. Shared interfaces ensure predictable data flows, while validation utilities and discriminated unions improve safety and maintainability. The documented patterns enable reliable extension and maintenance of the type definitions over time.

## Appendices

### Versioning and Migration Considerations
- Backward compatibility: Keep field additions optional and avoid removing required fields in IPC payloads.
- Enum/union expansion: Add new values to SupportedLanguage and LanguageConfig; ensure main process validation accepts new codes.
- Breaking changes: Introduce new IPC channels or prefixed event names; deprecate old ones gradually.
- Schema evolution: For persistent models (InterviewSession), maintain backward-compatible parsing and provide migration steps if fields change.

[No sources needed since this section provides general guidance]