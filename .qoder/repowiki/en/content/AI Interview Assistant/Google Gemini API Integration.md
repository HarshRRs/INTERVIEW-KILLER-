# Google Gemini API Integration

<cite>
**Referenced Files in This Document**
- [gemini-service.ts](file://electron/services/gemini-service.ts)
- [secure-key-manager.ts](file://electron/services/secure-key-manager.ts)
- [app-config.ts](file://electron/config/app-config.ts)
- [prompt-templates.ts](file://electron/utils/prompt-templates.ts)
- [logger.ts](file://electron/services/logger.ts)
- [main.ts](file://electron/main.ts)
- [preload.ts](file://electron/preload.ts)
- [useAIResponse.ts](file://src/hooks/useAIResponse.ts)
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
This document explains the Google Gemini API integration built into the application. It focuses on the GeminiService class, secure key management, streaming responses, conversation history, configuration options, and best practices for reliable and performant AI-assisted interviewing sessions.

## Project Structure
The Gemini integration spans three layers:
- Electron main process services: GeminiService, SecureKeyManager, Logger, and configuration
- Frontend hooks and preload bridge: IPC exposure and UI integration
- Prompt building utilities: context-aware prompt construction

```mermaid
graph TB
subgraph "Electron Main Process"
GS["GeminiService<br/>initialize, API calls, history"]
SKM["SecureKeyManager<br/>OS keychain + fallback"]
CFG["App Config<br/>AI, storage, paths"]
LOG["Logger<br/>file/console transports"]
PRE["Preload Bridge<br/>exposeInMainWorld"]
end
subgraph "Frontend"
HOOK["useAIResponse Hook<br/>UI state & events"]
end
HOOK --> PRE
PRE --> GS
GS --> SKM
GS --> CFG
GS --> LOG
```

**Diagram sources**
- [gemini-service.ts](file://electron/services/gemini-service.ts#L22-L218)
- [secure-key-manager.ts](file://electron/services/secure-key-manager.ts#L30-L96)
- [app-config.ts](file://electron/config/app-config.ts#L30-L95)
- [logger.ts](file://electron/services/logger.ts#L36-L77)
- [preload.ts](file://electron/preload.ts#L3-L130)
- [useAIResponse.ts](file://src/hooks/useAIResponse.ts#L1-L68)

**Section sources**
- [gemini-service.ts](file://electron/services/gemini-service.ts#L1-L218)
- [secure-key-manager.ts](file://electron/services/secure-key-manager.ts#L1-L96)
- [app-config.ts](file://electron/config/app-config.ts#L1-L95)
- [logger.ts](file://electron/services/logger.ts#L1-L77)
- [preload.ts](file://electron/preload.ts#L1-L130)
- [useAIResponse.ts](file://src/hooks/useAIResponse.ts#L1-L68)

## Core Components
- GeminiService: Initializes the Gemini client, manages API keys via SecureKeyManager, builds prompts with context/history, streams AI responses, and maintains conversation history.
- SecureKeyManager: Stores and retrieves API keys using OS-native encryption when available, with a fallback encrypted file store.
- App Configuration: Centralizes model selection, history limits, and storage naming.
- Prompt Templates: Build context-aware prompts and follow-up suggestions.
- Logger: Structured logging with file rotation and performance metrics.
- Preload Bridge and Hooks: Expose IPC channels to the renderer and manage UI state for streaming responses.

**Section sources**
- [gemini-service.ts](file://electron/services/gemini-service.ts#L22-L218)
- [secure-key-manager.ts](file://electron/services/secure-key-manager.ts#L30-L96)
- [app-config.ts](file://electron/config/app-config.ts#L30-L66)
- [prompt-templates.ts](file://electron/utils/prompt-templates.ts#L27-L142)
- [logger.ts](file://electron/services/logger.ts#L36-L77)
- [preload.ts](file://electron/preload.ts#L3-L130)
- [useAIResponse.ts](file://src/hooks/useAIResponse.ts#L1-L68)

## Architecture Overview
The integration follows a main-process-first design:
- Renderer requests AI actions via preload exposed API
- Main process validates inputs, invokes GeminiService
- GeminiService handles API calls, streaming, and history
- SecureKeyManager ensures safe key storage/retrieval
- Logger records operational and performance telemetry

```mermaid
sequenceDiagram
participant UI as "Renderer UI"
participant Preload as "Preload Bridge"
participant Main as "Main Process"
participant Gemini as "GeminiService"
participant KeyMgr as "SecureKeyManager"
participant GeminiAPI as "Gemini API"
UI->>Preload : generateAnswer(question)
Preload->>Main : ipcRenderer.invoke(ai : generate-answer, question)
Main->>Gemini : generateAnswer(question, context, mainWindow)
Gemini->>KeyMgr : getSecret(gemini-api-key)
KeyMgr-->>Gemini : apiKey or null
Gemini->>Gemini : initialize(apiKey) if needed
Gemini->>GeminiAPI : generateContentStream(prompt)
GeminiAPI-->>Gemini : stream chunks
Gemini-->>Main : ai : response-chunk events
Main-->>Preload : ipcMain.on(ai : response-chunk)
Preload-->>UI : onResponseChunk callbacks
GeminiAPI-->>Gemini : completion
Gemini-->>Main : ai : response-complete event
Main-->>Preload : ipcMain.on(ai : response-complete)
Preload-->>UI : onResponseComplete callbacks
```

**Diagram sources**
- [preload.ts](file://electron/preload.ts#L43-L79)
- [main.ts](file://electron/main.ts#L177-L227)
- [gemini-service.ts](file://electron/services/gemini-service.ts#L102-L160)
- [secure-key-manager.ts](file://electron/services/secure-key-manager.ts#L63-L78)

## Detailed Component Analysis

### GeminiService Class
Responsibilities:
- Initialize the GoogleGenerativeAI client and select the model
- Manage API key lifecycle via SecureKeyManager
- Build prompts from context, history, and language preferences
- Stream AI responses to the UI in real time
- Maintain conversation history with trimming
- Provide connection testing with timeout handling

Key behaviors:
- Initialization and lazy model creation
- Streaming generation with incremental UI updates
- History management with configurable max length
- Robust error handling and logging
- Language preference persistence via electron-store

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
+testConnection() : Promise<boolean>
+generateAnswer(question, context, mainWindow) : Promise<void>
+generateFollowUps(question, answer, context, mainWindow) : Promise<void>
+getConversationHistory() : ConversationEntry[]
+clearHistory() : void
+getLanguage() : SupportedLanguage
+setLanguage(language) : void
+getSupportedLanguages() : LanguageConfig[]
}
class SecureKeyManager {
-useNativeEncryption : boolean
+setSecret(key, value) : Promise<void>
+getSecret(key) : Promise<string|null>
+deleteSecret(key) : Promise<void>
+hasSecret(key) : boolean
}
GeminiService --> SecureKeyManager : "stores/retrieves API key"
```

**Diagram sources**
- [gemini-service.ts](file://electron/services/gemini-service.ts#L22-L218)
- [secure-key-manager.ts](file://electron/services/secure-key-manager.ts#L30-L96)

**Section sources**
- [gemini-service.ts](file://electron/services/gemini-service.ts#L22-L218)

### Secure Key Management
- Uses OS-native encryption when available (safeStorage)
- Falls back to encrypted file storage via electron-store with a generated or environment-provided key
- Provides set/get/delete operations with robust error logging

```mermaid
flowchart TD
Start(["Set Secret"]) --> CheckNative["Check native encryption available"]
CheckNative --> |Yes| Encrypt["Encrypt with OS keychain"]
CheckNative --> |No| PlainStore["Store plaintext in encrypted file"]
Encrypt --> Save["Persist to fallback store"]
PlainStore --> Save
Save --> Log["Log success"]
GetSecretStart(["Get Secret"]) --> Load["Load from fallback store"]
Load --> Has{"Value exists?"}
Has --> |No| ReturnNull["Return null"]
Has --> |Yes| DecryptCheck["Decrypt if native, else return raw"]
DecryptCheck --> ReturnVal["Return decrypted value"]
```

**Diagram sources**
- [secure-key-manager.ts](file://electron/services/secure-key-manager.ts#L47-L88)

**Section sources**
- [secure-key-manager.ts](file://electron/services/secure-key-manager.ts#L1-L96)

### Streaming Responses and Real-Time UI
- The service streams tokens from the Gemini API and emits incremental chunks to the renderer
- The renderer accumulates chunks and displays them progressively
- On completion, the final answer is emitted and appended to history

```mermaid
sequenceDiagram
participant Renderer as "Renderer UI"
participant Preload as "Preload Bridge"
participant Main as "Main Process"
participant Gemini as "GeminiService"
Renderer->>Preload : generateAnswer(question)
Preload->>Main : ipcRenderer.invoke(ai : generate-answer)
Main->>Gemini : generateAnswer(...)
loop For each stream chunk
Gemini-->>Main : ai : response-chunk
Main-->>Preload : ipcMain.on(ai : response-chunk)
Preload-->>Renderer : onResponseChunk
end
Gemini-->>Main : ai : response-complete
Main-->>Preload : ipcMain.on(ai : response-complete)
Preload-->>Renderer : onResponseComplete
```

**Diagram sources**
- [gemini-service.ts](file://electron/services/gemini-service.ts#L125-L154)
- [preload.ts](file://electron/preload.ts#L55-L69)
- [useAIResponse.ts](file://src/hooks/useAIResponse.ts#L10-L34)

**Section sources**
- [gemini-service.ts](file://electron/services/gemini-service.ts#L102-L160)
- [preload.ts](file://electron/preload.ts#L43-L79)
- [useAIResponse.ts](file://src/hooks/useAIResponse.ts#L1-L68)

### Conversation History Management
- Maintains an in-memory array of entries with question, answer, and timestamp
- Automatically trims to the most recent N entries based on configuration
- Exposes getters and a clear method for external management

```mermaid
flowchart TD
Enter(["New Answer Generated"]) --> Push["Push {question, answer, timestamp}"]
Push --> CheckLen{"History length > max?"}
CheckLen --> |No| Done["Done"]
CheckLen --> |Yes| Slice["Slice last N entries"]
Slice --> Done
```

**Diagram sources**
- [gemini-service.ts](file://electron/services/gemini-service.ts#L135-L145)

**Section sources**
- [gemini-service.ts](file://electron/services/gemini-service.ts#L207-L214)

### Configuration Options
- Model selection: configurable via environment variable or default
- History length: capped to prevent unbounded memory growth
- Storage naming: separate store names for configs and sessions
- Language preferences: supported languages and per-user selection persisted locally

**Section sources**
- [app-config.ts](file://electron/config/app-config.ts#L30-L66)
- [prompt-templates.ts](file://electron/utils/prompt-templates.ts#L18-L23)

### Prompt Construction and Language Preferences
- Builds a structured prompt incorporating resume, job description, recent conversation, and current question
- Applies language-specific instructions for AI responses
- Follow-up prompts suggest targeted questions aligned with context

**Section sources**
- [prompt-templates.ts](file://electron/utils/prompt-templates.ts#L27-L142)

### API Connection Testing and Timeout Handling
- Tests connectivity by generating a short content request with a 10-second AbortController timeout
- Returns success/failure and logs outcomes
- Re-uses the model instance if already initialized; otherwise attempts to load the key and initialize

**Section sources**
- [gemini-service.ts](file://electron/services/gemini-service.ts#L76-L100)

### Secure Key Management Integration and Local Storage Patterns
- API keys are stored securely using OS-native encryption when available
- Fallback encrypted file storage ensures portability across environments
- Non-sensitive settings (e.g., language preference) are stored in a separate electron-store instance

**Section sources**
- [secure-key-manager.ts](file://electron/services/secure-key-manager.ts#L11-L28)
- [gemini-service.ts](file://electron/services/gemini-service.ts#L14-L18)

### Examples: Initialization, Connection Testing, and Error Handling
- Initialization: Construct the service, set the API key, and initialize the model
- Connection testing: Call the test method to validate network and credentials
- Error handling: The service catches exceptions, logs them, and emits an error event to the renderer

Note: The repository does not include explicit example files for these scenarios. The behaviors described are derived from the documented methods and IPC flows.

**Section sources**
- [gemini-service.ts](file://electron/services/gemini-service.ts#L28-L58)
- [gemini-service.ts](file://electron/services/gemini-service.ts#L76-L100)
- [gemini-service.ts](file://electron/services/gemini-service.ts#L155-L159)

## Dependency Analysis
The Gemini integration exhibits low coupling and clear separation of concerns:
- GeminiService depends on SecureKeyManager for secrets, App Config for settings, Logger for telemetry, and Prompt Templates for content
- Preload exposes a clean API surface to the renderer
- Main process orchestrates IPC handlers and forwards work to GeminiService

```mermaid
graph LR
UI["Renderer UI"] --> Preload["Preload Bridge"]
Preload --> Main["Main Process Handlers"]
Main --> Gemini["GeminiService"]
Gemini --> KeyMgr["SecureKeyManager"]
Gemini --> Cfg["App Config"]
Gemini --> Log["Logger"]
Gemini --> Prompt["Prompt Templates"]
```

**Diagram sources**
- [preload.ts](file://electron/preload.ts#L3-L130)
- [main.ts](file://electron/main.ts#L124-L334)
- [gemini-service.ts](file://electron/services/gemini-service.ts#L6-L12)

**Section sources**
- [main.ts](file://electron/main.ts#L124-L334)
- [gemini-service.ts](file://electron/services/gemini-service.ts#L6-L12)

## Performance Considerations
- Streaming reduces perceived latency by rendering partial responses incrementally
- Conversation history is trimmed to a fixed maximum to bound memory usage
- Logging includes performance metrics for long-running operations
- Consider batching frequent UI updates if needed, though streaming chunks are already incremental

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and remedies:
- API key not configured: The service emits an error event to the renderer; ensure the key is set and tested
- Connection failures: Use the connection test to detect network or authentication problems; check logs for detailed errors
- Streaming interruptions: Verify network stability and avoid excessive concurrent requests
- History overflow: Confirm max history length configuration and periodic clearing if needed

Operational logging:
- File transport with rotation and console transport for development
- Performance logs for slow operations
- Error logs with stack traces for debugging

**Section sources**
- [gemini-service.ts](file://electron/services/gemini-service.ts#L114-L116)
- [gemini-service.ts](file://electron/services/gemini-service.ts#L155-L159)
- [logger.ts](file://electron/services/logger.ts#L36-L77)

## Conclusion
The Gemini integration is designed for reliability and usability:
- Secure key management protects credentials
- Streaming responses provide responsive UI feedback
- Configurable model and history settings enable customization
- Comprehensive logging and error handling support maintenance and diagnostics

[No sources needed since this section summarizes without analyzing specific files]