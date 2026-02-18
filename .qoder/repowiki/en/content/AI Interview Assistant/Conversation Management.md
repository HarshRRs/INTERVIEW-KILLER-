# Conversation Management

<cite>
**Referenced Files in This Document**
- [context-manager.ts](file://electron/services/context-manager.ts)
- [session-manager.ts](file://electron/services/session-manager.ts)
- [gemini-service.ts](file://electron/services/gemini-service.ts)
- [prompt-templates.ts](file://electron/utils/prompt-templates.ts)
- [app-config.ts](file://electron/config/app-config.ts)
- [useContext.ts](file://src/hooks/useContext.ts)
- [useSession.ts](file://src/hooks/useSession.ts)
- [session.d.ts](file://src/types/session.d.ts)
- [ai.d.ts](file://src/types/ai.d.ts)
- [audio.d.ts](file://src/types/audio.d.ts)
- [secure-key-manager.ts](file://electron/services/secure-key-manager.ts)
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
9. [Privacy and Data Retention](#privacy-and-data-retention)
10. [Conclusion](#conclusion)

## Introduction
This document explains the conversation management system that maintains context throughout interview sessions. It covers how conversation history is structured and stored, how it is trimmed for memory efficiency, how context is persisted across AI interactions, and how the system integrates with session management and recording exports. It also provides examples of state management, history retrieval, and context preservation techniques, along with privacy and retention considerations.

## Project Structure
The conversation management system spans three layers:
- Electron main-process services: Context manager, session manager, and Gemini AI service
- Frontend React hooks: Context and session state management
- Shared TypeScript types: Session, AI answer, and audio transcript entry structures

```mermaid
graph TB
subgraph "Main Process (Electron)"
CM["ContextManager<br/>(context-manager.ts)"]
SM["SessionManager<br/>(session-manager.ts)"]
GS["GeminiService<br/>(gemini-service.ts)"]
SKM["SecureKeyManager<br/>(secure-key-manager.ts)"]
end
subgraph "Renderer (React)"
UC["useContext Hook<br/>(useContext.ts)"]
US["useSession Hook<br/>(useSession.ts)"]
end
subgraph "Shared Types"
T1["ai.d.ts"]
T2["session.d.ts"]
T3["audio.d.ts"]
end
subgraph "Utilities"
PT["Prompt Templates<br/>(prompt-templates.ts)"]
CFG["App Config<br/>(app-config.ts)"]
end
UC --> CM
US --> SM
GS --> CM
GS --> PT
SM --> CM
GS --> CFG
SM --> CFG
CM --> CFG
SKM --> GS
```

**Diagram sources**
- [context-manager.ts](file://electron/services/context-manager.ts#L62-L268)
- [session-manager.ts](file://electron/services/session-manager.ts#L61-L330)
- [gemini-service.ts](file://electron/services/gemini-service.ts#L22-L218)
- [prompt-templates.ts](file://electron/utils/prompt-templates.ts#L3-L142)
- [app-config.ts](file://electron/config/app-config.ts#L31-L95)
- [useContext.ts](file://src/hooks/useContext.ts#L4-L90)
- [useSession.ts](file://src/hooks/useSession.ts#L27-L130)
- [ai.d.ts](file://src/types/ai.d.ts#L1-L55)
- [session.d.ts](file://src/types/session.d.ts#L1-L30)
- [audio.d.ts](file://src/types/audio.d.ts#L55-L61)
- [secure-key-manager.ts](file://electron/services/secure-key-manager.ts#L30-L39)

**Section sources**
- [context-manager.ts](file://electron/services/context-manager.ts#L1-L268)
- [session-manager.ts](file://electron/services/session-manager.ts#L1-L330)
- [gemini-service.ts](file://electron/services/gemini-service.ts#L1-L218)
- [prompt-templates.ts](file://electron/utils/prompt-templates.ts#L1-L142)
- [app-config.ts](file://electron/config/app-config.ts#L1-L95)
- [useContext.ts](file://src/hooks/useContext.ts#L1-L90)
- [useSession.ts](file://src/hooks/useSession.ts#L1-L130)
- [session.d.ts](file://src/types/session.d.ts#L1-L30)
- [ai.d.ts](file://src/types/ai.d.ts#L1-L55)
- [audio.d.ts](file://src/types/audio.d.ts#L1-L70)

## Core Components
- Context Manager: Stores and retrieves resume and job description context with metadata and parsing.
- Session Manager: Maintains per-interview session state, transcript entries, AI answers, and exports interview recordings.
- Gemini Service: Manages conversation history, builds prompts with context and history, and enforces trimming limits.
- Prompt Templates: Build structured prompts that include candidate/job context, recent conversation history, and instructions.
- React Hooks: Provide frontend state for context and session lifecycle.

**Section sources**
- [context-manager.ts](file://electron/services/context-manager.ts#L29-L54)
- [session-manager.ts](file://electron/services/session-manager.ts#L34-L53)
- [gemini-service.ts](file://electron/services/gemini-service.ts#L25-L26)
- [prompt-templates.ts](file://electron/utils/prompt-templates.ts#L3-L7)
- [useContext.ts](file://src/hooks/useContext.ts#L4-L89)
- [useSession.ts](file://src/hooks/useSession.ts#L27-L129)

## Architecture Overview
The system orchestrates conversation context across three domains:
- Context: Loaded once per session from persistent stores and injected into prompts.
- Conversation History: Maintained in-memory within GeminiService and trimmed to a fixed maximum length.
- Session Recording: Captures transcript entries and AI answers, enabling export with metadata.

```mermaid
sequenceDiagram
participant UI as "UI Layer<br/>(useContext/useSession)"
participant CM as "ContextManager"
participant SM as "SessionManager"
participant GS as "GeminiService"
participant PT as "PromptTemplates"
UI->>CM : Upload resume / job description
CM-->>UI : ContextData (with metadata)
UI->>SM : Start session
SM-->>UI : Session active
UI->>GS : Generate answer (question, context)
GS->>PT : Build prompt (question + context + history)
PT-->>GS : Prompt string
GS-->>UI : Streaming chunks
GS->>GS : Append {question, answer, timestamp} to history
GS->>GS : Trim history if exceeding max length
UI->>SM : Add transcript entry / answer
UI->>SM : Save session / Export
```

**Diagram sources**
- [gemini-service.ts](file://electron/services/gemini-service.ts#L102-L160)
- [prompt-templates.ts](file://electron/utils/prompt-templates.ts#L27-L111)
- [session-manager.ts](file://electron/services/session-manager.ts#L208-L221)
- [useContext.ts](file://src/hooks/useContext.ts#L25-L64)
- [useSession.ts](file://src/hooks/useSession.ts#L78-L117)

## Detailed Component Analysis

### Conversation History Structure
- In-memory array in GeminiService holds ConversationEntry items.
- Each entry includes:
  - question: the user's input
  - answer: the AI’s generated response
  - timestamp: insertion time for ordering and diagnostics
- History is trimmed to a maximum length defined in configuration.

```mermaid
classDiagram
class GeminiService {
-conversationHistory : ConversationEntry[]
-maxHistoryLength : number
+generateAnswer(question, context, mainWindow)
+getConversationHistory() : ConversationEntry[]
+clearHistory() : void
}
class ConversationEntry {
+string question
+string answer
+number timestamp
}
GeminiService --> ConversationEntry : "stores"
```

**Diagram sources**
- [gemini-service.ts](file://electron/services/gemini-service.ts#L25-L26)
- [gemini-service.ts](file://electron/services/gemini-service.ts#L207-L214)
- [prompt-templates.ts](file://electron/utils/prompt-templates.ts#L3-L7)

**Section sources**
- [gemini-service.ts](file://electron/services/gemini-service.ts#L25-L26)
- [gemini-service.ts](file://electron/services/gemini-service.ts#L135-L145)
- [prompt-templates.ts](file://electron/utils/prompt-templates.ts#L3-L7)

### Conversation Trimming Mechanism
- On each new answer generation, the service appends the latest {question, answer, timestamp}.
- If the length exceeds the configured maximum, it slices off the oldest entries (keeping only the most recent N).
- This ensures memory efficiency and keeps the model focused on recent context.

```mermaid
flowchart TD
Start(["New answer generated"]) --> Append["Append {question, answer, timestamp}"]
Append --> Check{"Length > maxHistoryLength?"}
Check --> |No| Done(["Done"])
Check --> |Yes| Slice["Trim to last N entries"]
Slice --> Done
```

**Diagram sources**
- [gemini-service.ts](file://electron/services/gemini-service.ts#L135-L145)
- [app-config.ts](file://electron/config/app-config.ts#L33-L35)

**Section sources**
- [gemini-service.ts](file://electron/services/gemini-service.ts#L135-L145)
- [app-config.ts](file://electron/config/app-config.ts#L33-L35)

### Prompt Construction and Context Preservation
- The prompt builder composes a multi-section message:
  - Candidate profile and resume summary
  - Job details and requirements
  - Recent conversation history (limited window)
  - Current question
  - Instructions aligned with context and language preferences
- This ensures the AI response remains grounded in the candidate’s background and the evolving interview thread.

```mermaid
flowchart TD
A["Inputs: question, context, history, language"] --> B["Build sections:<br/>Profile | Job | History | Current | Instructions"]
B --> C["Join parts into prompt"]
C --> D["Send to model"]
```

**Diagram sources**
- [prompt-templates.ts](file://electron/utils/prompt-templates.ts#L27-L111)
- [prompt-templates.ts](file://electron/utils/prompt-templates.ts#L113-L141)

**Section sources**
- [prompt-templates.ts](file://electron/utils/prompt-templates.ts#L27-L111)
- [prompt-templates.ts](file://electron/utils/prompt-templates.ts#L113-L141)

### Session Management and Persistence
- SessionManager tracks:
  - Session identity and metadata
  - Transcript entries with timestamps and speaker roles
  - AI answers with question/answer pairs and timestamps
  - Question count and duration
- Auto-save persists active sessions periodically while the session has content.
- LRU eviction caps the number of stored sessions.

```mermaid
classDiagram
class SessionManager {
-currentSession : InterviewSession
-autoSaveInterval : Timeout
+startSession() : {sessionId}
+addTranscriptEntry(entry)
+addAnswer(answer)
+saveSession(customName)
+listSessions() : SessionMetadata[]
+loadSession(id)
+deleteSession(id)
+renameSession(id, newName)
+exportSession(id) : string
}
class InterviewSession {
+string id
+string name
+number createdAt
+number endedAt
+number duration
+ContextSnapshot contextSnapshot
+TranscriptEntry[] transcript
+AIAnswer[] answers
+number questionCount
}
class TranscriptEntry {
+number timestamp
+string text
+boolean isFinal
+boolean isQuestion
+speaker
}
class AIAnswer {
+string id
+string questionText
+string answerText
+number timestamp
}
SessionManager --> InterviewSession : "manages"
InterviewSession --> TranscriptEntry : "contains"
InterviewSession --> AIAnswer : "contains"
```

**Diagram sources**
- [session-manager.ts](file://electron/services/session-manager.ts#L61-L330)
- [session.d.ts](file://src/types/session.d.ts#L10-L29)
- [audio.d.ts](file://src/types/audio.d.ts#L55-L61)
- [ai.d.ts](file://src/types/ai.d.ts#L1-L6)

**Section sources**
- [session-manager.ts](file://electron/services/session-manager.ts#L94-L181)
- [session-manager.ts](file://electron/services/session-manager.ts#L236-L280)
- [session-manager.ts](file://electron/services/session-manager.ts#L282-L326)
- [session.d.ts](file://src/types/session.d.ts#L10-L29)
- [audio.d.ts](file://src/types/audio.d.ts#L55-L61)
- [ai.d.ts](file://src/types/ai.d.ts#L1-L6)

### Integration with Session Management and Exports
- Transcript entries are timestamped and marked for speaker and question status.
- AI answers are appended with timestamps and IDs for traceability.
- Export produces a human-readable Markdown record including session metadata, transcript, and Q&A.

```mermaid
sequenceDiagram
participant UI as "UI"
participant SM as "SessionManager"
participant GS as "GeminiService"
UI->>SM : addTranscriptEntry(entry)
UI->>SM : addAnswer(answer)
UI->>SM : exportSession(id)
SM-->>UI : Markdown text
Note over SM : Includes metadata, transcript, Q&A
```

**Diagram sources**
- [session-manager.ts](file://electron/services/session-manager.ts#L208-L221)
- [session-manager.ts](file://electron/services/session-manager.ts#L282-L326)

**Section sources**
- [session-manager.ts](file://electron/services/session-manager.ts#L208-L221)
- [session-manager.ts](file://electron/services/session-manager.ts#L282-L326)

### Frontend State Management Examples
- Context hook loads and updates resume/job description context, exposing loading/error states and a summary view.
- Session hook manages session lifecycle, duration display, and answer aggregation.

```mermaid
sequenceDiagram
participant Comp as "React Component"
participant UC as "useContext"
participant CM as "ContextManager"
participant US as "useSession"
participant SM as "SessionManager"
Comp->>UC : uploadResume()
UC->>CM : uploadResume()
CM-->>UC : ResumeData
UC-->>Comp : update context state
Comp->>US : startSession()
US->>SM : startSession()
SM-->>US : sessionId
US-->>Comp : isActive=true, duration=0
Comp->>US : addAnswer(answer)
US->>SM : addAnswer(answer)
```

**Diagram sources**
- [useContext.ts](file://src/hooks/useContext.ts#L25-L64)
- [useSession.ts](file://src/hooks/useSession.ts#L78-L117)
- [session-manager.ts](file://electron/services/session-manager.ts#L218-L221)

**Section sources**
- [useContext.ts](file://src/hooks/useContext.ts#L4-L89)
- [useSession.ts](file://src/hooks/useSession.ts#L27-L129)

## Dependency Analysis
- GeminiService depends on:
  - ContextManager for candidate/job context
  - PromptTemplates for constructing prompts
  - SecureKeyManager for API key storage
  - App configuration for model and history limits
- SessionManager depends on:
  - ContextManager for context snapshots
  - App configuration for session limits and auto-save intervals
- Frontend hooks depend on Electron APIs exposed via preload to interact with main-process services.

```mermaid
graph LR
GS["GeminiService"] --> CM["ContextManager"]
GS --> PT["PromptTemplates"]
GS --> SKM["SecureKeyManager"]
GS --> CFG["AppConfig"]
SM["SessionManager"] --> CM
SM --> CFG
UC["useContext"] --> CM
US["useSession"] --> SM
```

**Diagram sources**
- [gemini-service.ts](file://electron/services/gemini-service.ts#L9-L12)
- [session-manager.ts](file://electron/services/session-manager.ts#L8-L10)
- [useContext.ts](file://src/hooks/useContext.ts#L16-L20)
- [useSession.ts](file://src/hooks/useSession.ts#L56-L57)

**Section sources**
- [gemini-service.ts](file://electron/services/gemini-service.ts#L9-L12)
- [session-manager.ts](file://electron/services/session-manager.ts#L8-L10)
- [useContext.ts](file://src/hooks/useContext.ts#L16-L20)
- [useSession.ts](file://src/hooks/useSession.ts#L56-L57)

## Performance Considerations
- History trimming: Keeps memory bounded by limiting the number of stored conversation entries.
- Auto-save intervals: Periodic saves reduce risk of data loss without overwhelming disk I/O.
- Prompt construction: Limits resume and history sections to moderate sizes to keep prompts concise and fast.
- Streaming responses: Real-time streaming avoids blocking and improves perceived responsiveness.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
- API key issues: If the AI service reports missing keys, ensure the key is configured and stored securely.
- Large file uploads: Resume/job description uploads enforce size limits; verify file sizes and supported types.
- Session persistence: If sessions do not appear after restart, confirm auto-save intervals and LRU eviction thresholds.
- Export failures: Confirm session exists and contains data before exporting.

**Section sources**
- [gemini-service.ts](file://electron/services/gemini-service.ts#L38-L58)
- [context-manager.ts](file://electron/services/context-manager.ts#L79-L85)
- [session-manager.ts](file://electron/services/session-manager.ts#L162-L172)
- [session-manager.ts](file://electron/services/session-manager.ts#L282-L285)

## Privacy and Data Retention
- Secure key storage: API keys are stored using OS-native mechanisms when available, with a fallback encryption scheme.
- Local-only storage: Context and sessions are stored locally on the user’s device.
- Data minimization: Prompts include only necessary context (profile summary, job details, recent history).
- Retention controls: Sessions are subject to LRU eviction based on configured limits; users can manually delete sessions or clear context.

**Section sources**
- [secure-key-manager.ts](file://electron/services/secure-key-manager.ts#L30-L39)
- [app-config.ts](file://electron/config/app-config.ts#L44-L47)
- [context-manager.ts](file://electron/services/context-manager.ts#L246-L264)
- [session-manager.ts](file://electron/services/session-manager.ts#L256-L267)

## Conclusion
The conversation management system integrates context persistence, in-memory history trimming, and robust session recording to maintain coherent interview experiences. By combining frontend hooks with main-process services and strict configuration-driven limits, it balances performance, privacy, and usability.

[No sources needed since this section summarizes without analyzing specific files]