# Service Methods

<cite>
**Referenced Files in This Document**
- [gemini-service.ts](file://electron/services/gemini-service.ts)
- [session-manager.ts](file://electron/services/session-manager.ts)
- [ocr-service.ts](file://electron/services/ocr-service.ts)
- [context-manager.ts](file://electron/services/context-manager.ts)
- [secure-key-manager.ts](file://electron/services/secure-key-manager.ts)
- [logger.ts](file://electron/services/logger.ts)
- [error-handler.ts](file://electron/services/error-handler.ts)
- [auto-update.ts](file://electron/services/auto-update.ts)
- [audio-sources.ts](file://electron/audio-sources.ts)
- [prompt-templates.ts](file://electron/utils/prompt-templates.ts)
- [validation.ts](file://electron/utils/validation.ts)
- [app-config.ts](file://electron/config/app-config.ts)
- [electron.d.ts](file://src/types/electron.d.ts)
- [session.d.ts](file://src/types/session.d.ts)
- [audio.d.ts](file://src/types/audio.d.ts)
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
This document provides comprehensive documentation for Interview Copilot’s Electron service layer. It covers public methods for audio sources discovery, Gemini AI integration, session management, OCR processing, context management, and utility services. For each service, we specify method signatures, parameter validation, return types, error conditions, initialization/configuration, lifecycle management, thread safety, async operation handling, and guidance for extending services and implementing custom providers.

## Project Structure
The service layer resides primarily under electron/services and electron/utils, with configuration centralized in electron/config and type definitions in src/types. The renderer-side API surface is defined in src/types/electron.d.ts.

```mermaid
graph TB
subgraph "Electron Main Services"
GS["gemini-service.ts"]
SM["session-manager.ts"]
CS["context-manager.ts"]
OCR["ocr-service.ts"]
SKM["secure-key-manager.ts"]
LG["logger.ts"]
EH["error-handler.ts"]
AU["auto-update.ts"]
end
subgraph "Utilities"
PT["prompt-templates.ts"]
VA["validation.ts"]
AC["app-config.ts"]
end
subgraph "Renderer Types"
ED["electron.d.ts"]
SD["session.d.ts"]
AD["audio.d.ts"]
end
AS["audio-sources.ts"]
GS --> PT
GS --> SKM
GS --> LG
GS --> AC
SM --> CS
SM --> LG
SM --> AC
CS --> LG
CS --> AC
OCR --> LG
AU --> LG
EH --> LG
AS --> ED
CS --> ED
GS --> ED
SM --> ED
OCR --> ED
AU --> ED
```

**Diagram sources**
- [gemini-service.ts](file://electron/services/gemini-service.ts#L1-L218)
- [session-manager.ts](file://electron/services/session-manager.ts#L1-L330)
- [context-manager.ts](file://electron/services/context-manager.ts#L1-L268)
- [ocr-service.ts](file://electron/services/ocr-service.ts#L1-L51)
- [secure-key-manager.ts](file://electron/services/secure-key-manager.ts#L1-L96)
- [logger.ts](file://electron/services/logger.ts#L1-L77)
- [error-handler.ts](file://electron/services/error-handler.ts#L1-L131)
- [auto-update.ts](file://electron/services/auto-update.ts#L1-L125)
- [prompt-templates.ts](file://electron/utils/prompt-templates.ts#L1-L142)
- [validation.ts](file://electron/utils/validation.ts#L1-L169)
- [app-config.ts](file://electron/config/app-config.ts#L1-L95)
- [audio-sources.ts](file://electron/audio-sources.ts#L1-L27)
- [electron.d.ts](file://src/types/electron.d.ts#L1-L91)
- [session.d.ts](file://src/types/session.d.ts#L1-L30)
- [audio.d.ts](file://src/types/audio.d.ts#L1-L70)

**Section sources**
- [gemini-service.ts](file://electron/services/gemini-service.ts#L1-L218)
- [session-manager.ts](file://electron/services/session-manager.ts#L1-L330)
- [context-manager.ts](file://electron/services/context-manager.ts#L1-L268)
- [ocr-service.ts](file://electron/services/ocr-service.ts#L1-L51)
- [secure-key-manager.ts](file://electron/services/secure-key-manager.ts#L1-L96)
- [logger.ts](file://electron/services/logger.ts#L1-L77)
- [error-handler.ts](file://electron/services/error-handler.ts#L1-L131)
- [auto-update.ts](file://electron/services/auto-update.ts#L1-L125)
- [prompt-templates.ts](file://electron/utils/prompt-templates.ts#L1-L142)
- [validation.ts](file://electron/utils/validation.ts#L1-L169)
- [app-config.ts](file://electron/config/app-config.ts#L1-L95)
- [audio-sources.ts](file://electron/audio-sources.ts#L1-L27)
- [electron.d.ts](file://src/types/electron.d.ts#L1-L91)
- [session.d.ts](file://src/types/session.d.ts#L1-L30)
- [audio.d.ts](file://src/types/audio.d.ts#L1-L70)

## Core Components
- Gemini AI Service: Manages API key lifecycle, initializes the generative model, generates streaming answers, produces follow-up prompts, manages conversation history, and supports language preferences.
- Session Manager: Creates, saves, loads, lists, renames, deletes, exports, and auto-saves interview sessions; tracks transcript entries and AI answers.
- Context Manager: Uploads and parses resumes and job descriptions, stores them securely, and exposes context to AI prompts.
- OCR Service: Initializes Tesseract worker, recognizes text from image data URLs, and terminates worker cleanly.
- Secure Key Manager: Singleton provider for storing sensitive secrets using OS-native encryption with fallback to encrypted file storage.
- Logger: Centralized logging with file rotation and performance metrics.
- Error Handler: Global error handlers and IPC wrapper for robust error propagation.
- Auto-Update Service: Configures and handles update checks, downloads, and installations.
- Audio Sources Discovery: Enumerates screen/window audio sources via desktopCapturer.

**Section sources**
- [gemini-service.ts](file://electron/services/gemini-service.ts#L22-L218)
- [session-manager.ts](file://electron/services/session-manager.ts#L61-L330)
- [context-manager.ts](file://electron/services/context-manager.ts#L62-L268)
- [ocr-service.ts](file://electron/services/ocr-service.ts#L3-L51)
- [secure-key-manager.ts](file://electron/services/secure-key-manager.ts#L30-L96)
- [logger.ts](file://electron/services/logger.ts#L37-L77)
- [error-handler.ts](file://electron/services/error-handler.ts#L11-L131)
- [auto-update.ts](file://electron/services/auto-update.ts#L11-L125)
- [audio-sources.ts](file://electron/audio-sources.ts#L9-L27)

## Architecture Overview
The service layer follows a modular design with clear separation of concerns:
- Services expose singleton instances for shared state and lifecycle management.
- Configuration is centralized in app-config.ts and injected into services.
- Utilities encapsulate prompt building and validation logic.
- Renderer types define the contract for IPC channels and data structures.

```mermaid
sequenceDiagram
participant R as "Renderer"
participant SM as "SessionManager"
participant CS as "ContextManager"
participant GS as "GeminiService"
participant PT as "PromptTemplates"
participant SKM as "SecureKeyManager"
R->>SM : startSession()
SM-->>R : {sessionId}
R->>CS : uploadResume()/uploadJobDescription()
CS-->>R : ContextData
R->>GS : generateAnswer(question, context, mainWindow)
GS->>SKM : getSecret("gemini-api-key")
SKM-->>GS : apiKey
GS->>GS : initialize(apiKey) if needed
GS->>PT : buildPrompt(question, context, history, language)
GS-->>R : ai : response-chunk x N
GS-->>R : ai : response-complete {answer}
GS->>GS : append to conversationHistory
```

**Diagram sources**
- [session-manager.ts](file://electron/services/session-manager.ts#L94-L118)
- [context-manager.ts](file://electron/services/context-manager.ts#L63-L114)
- [gemini-service.ts](file://electron/services/gemini-service.ts#L102-L160)
- [prompt-templates.ts](file://electron/utils/prompt-templates.ts#L27-L111)
- [secure-key-manager.ts](file://electron/services/secure-key-manager.ts#L63-L77)

## Detailed Component Analysis

### Gemini AI Service
Responsibilities:
- Initialize and manage the Google Generative AI model.
- Manage API key lifecycle via SecureKeyManager.
- Generate streaming answers and numbered follow-up suggestions.
- Maintain conversation history with trimming and retrieval.
- Support language selection and testing connectivity.

Public methods and signatures:
- initialize(apiKey: string): void
- isInitialized(): boolean
- setApiKey(apiKey: string): Promise<void>
- getApiKey(): Promise<string | null>
- hasApiKey(): Promise<boolean>
- clearApiKey(): Promise<void>
- getLanguage(): SupportedLanguage
- setLanguage(language: SupportedLanguage): void
- getSupportedLanguages(): LanguageConfig[]
- testConnection(): Promise<boolean>
- generateAnswer(question: string, context: ContextData, mainWindow: BrowserWindow | null): Promise<void>
- generateFollowUps(question: string, answer: string, context: ContextData, mainWindow: BrowserWindow | null): Promise<void>
- getConversationHistory(): ConversationEntry[]
- clearHistory(): void

Parameters and validation:
- API key validation occurs in the validation utilities; GeminiService delegates to SecureKeyManager for storage and retrieval.
- Language validation is enforced by setLanguage against SUPPORTED_LANGUAGES.
- Question text validation is performed upstream in IPC handlers using validation utilities.

Return types and IPC events:
- generateAnswer emits:
  - ai:response-chunk for each streamed chunk
  - ai:response-complete with answer payload
  - ai:response-error on failure
- generateFollowUps emits:
  - ai:followups-complete with array of suggested follow-ups
  - ai:followups-error on failure

Error conditions:
- API key missing: sends ai:response-error or ai:followups-error with a descriptive message.
- Network failures: caught and logged; returns false for testConnection.
- Stream processing errors: caught and reported via IPC.

Async handling and thread safety:
- Uses AbortController for timeouts during testConnection.
- Streams chunks asynchronously; ensures single model initialization per instance.
- Conversation history is maintained in-memory; callers should avoid concurrent writes.

Lifecycle management:
- Initialize on first use or when API key is set.
- Clear API key to reset internal client state.

Initialization and configuration:
- Requires API key via setApiKey or initialize.
- Language preference persisted via electron-store.
- Timeout and model configuration from app-config.

Extending and custom providers:
- Replace GoogleGenerativeAI with another provider by implementing a compatible interface and injecting it into GeminiService.
- Swap prompt builder by injecting a factory that produces prompts compliant with the target provider.

**Section sources**
- [gemini-service.ts](file://electron/services/gemini-service.ts#L22-L218)
- [prompt-templates.ts](file://electron/utils/prompt-templates.ts#L1-L142)
- [secure-key-manager.ts](file://electron/services/secure-key-manager.ts#L30-L96)
- [app-config.ts](file://electron/config/app-config.ts#L30-L35)
- [validation.ts](file://electron/utils/validation.ts#L16-L38)

#### GeminiService Class Diagram
```mermaid
classDiagram
class GeminiService {
-genAI : GoogleGenerativeAI
-model : GenerativeModel
-conversationHistory : ConversationEntry[]
-maxHistoryLength : number
+initialize(apiKey : string) void
+isInitialized() boolean
+setApiKey(apiKey : string) Promise<void>
+getApiKey() Promise<string|null>
+hasApiKey() Promise<boolean>
+clearApiKey() Promise<void>
+getLanguage() SupportedLanguage
+setLanguage(language : SupportedLanguage) void
+getSupportedLanguages() LanguageConfig[]
+testConnection() Promise<boolean>
+generateAnswer(question : string, context : ContextData, mainWindow : BrowserWindow|null) Promise<void>
+generateFollowUps(question : string, answer : string, context : ContextData, mainWindow : BrowserWindow|null) Promise<void>
+getConversationHistory() ConversationEntry[]
+clearHistory() void
}
```

**Diagram sources**
- [gemini-service.ts](file://electron/services/gemini-service.ts#L22-L218)

### Session Manager
Responsibilities:
- Create and manage interview sessions with metadata snapshots.
- Persist sessions with LRU eviction and enforce limits.
- Auto-save sessions periodically while active.
- Provide listing, loading, renaming, deletion, and export capabilities.

Public methods and signatures:
- setMainWindow(window: BrowserWindow | null): void
- startSession(): { sessionId: string }
- endSession(): { success: boolean; hasData: boolean }
- saveSession(customName?: string): { success: boolean; sessionId: string | null }
- discardSession(): { success: boolean }
- addTranscriptEntry(entry: TranscriptEntry): void
- addAnswer(answer: AIAnswer): void
- getCurrentSession(): InterviewSession | null
- isSessionActive(): boolean
- getSessionDuration(): number
- listSessions(): SessionMetadata[]
- loadSession(id: string): InterviewSession | null
- deleteSession(id: string): { success: boolean }
- renameSession(id: string, newName: string): { success: boolean }
- exportSession(id: string): string | null

Parameters and validation:
- Session IDs validated via validation utilities.
- Session names sanitized and validated.
- Transcript entries include speaker, isFinal, isQuestion flags.

Return types:
- All methods return typed objects indicating success and relevant data.

Error conditions:
- Attempting to save/discard without an active session returns false/null appropriately.
- Auto-save only triggers when transcript exists.

Async handling and thread safety:
- Auto-save runs on an interval; uses non-blocking store updates.
- Accessors return copies of in-memory state; mutation occurs internally.

Lifecycle management:
- Start session, optionally add entries, end session, and persist.
- Auto-save stops when session ends.

Initialization and configuration:
- Depends on context snapshot from ContextManager.
- Limits and intervals configured centrally.

Extending and custom providers:
- Replace storage backend by swapping the electron-store usage with a database adapter.
- Inject alternative snapshot strategies for context.

**Section sources**
- [session-manager.ts](file://electron/services/session-manager.ts#L61-L330)
- [session.d.ts](file://src/types/session.d.ts#L1-L30)
- [audio.d.ts](file://src/types/audio.d.ts#L55-L61)
- [app-config.ts](file://electron/config/app-config.ts#L43-L47)

#### SessionManager Class Diagram
```mermaid
classDiagram
class SessionManager {
-currentSession : InterviewSession
-autoSaveInterval : NodeJS.Timeout
-mainWindow : BrowserWindow
+setMainWindow(window : BrowserWindow|null) void
+startSession() { sessionId }
+endSession() { success; hasData }
+saveSession(customName? : string) { success; sessionId }
+discardSession() { success }
+addTranscriptEntry(entry : TranscriptEntry) void
+addAnswer(answer : AIAnswer) void
+getCurrentSession() InterviewSession
+isSessionActive() boolean
+getSessionDuration() number
+listSessions() SessionMetadata[]
+loadSession(id : string) InterviewSession
+deleteSession(id : string) { success }
+renameSession(id : string, newName : string) { success }
+exportSession(id : string) string
}
```

**Diagram sources**
- [session-manager.ts](file://electron/services/session-manager.ts#L61-L330)

### Context Manager
Responsibilities:
- Upload and parse resumes and job descriptions from PDF or TXT.
- Extract structured data (name, email, skills, title, company, requirements).
- Persist context to secure storage and expose it to AI prompts.

Public methods and signatures:
- uploadResume(): Promise<ResumeData | null>
- uploadJobDescription(): Promise<JobDescriptionData | null>
- getContext(): ContextData
- clearContext(): void
- hasResume(): boolean
- hasJobDescription(): boolean

Parameters and validation:
- File size validated against SECURITY_CONFIG.
- File extension validated against allowed types.
- PDF parsing conditionally loaded with graceful degradation.

Return types:
- Structured context objects with raw and parsed fields.

Error conditions:
- File too large or unsupported type throws validation errors.
- PDF parsing unavailable results in error when attempting to parse PDF.

Async handling and thread safety:
- Asynchronous file I/O and optional PDF parsing.
- Single store instance per service.

Lifecycle management:
- Context is stored until explicitly cleared.

Initialization and configuration:
- Uses electron-store for persistence.
- Max upload size and allowed types configured centrally.

Extending and custom providers:
- Replace parsing logic with alternative libraries or cloud services.
- Inject custom extraction rules for domain-specific formats.

**Section sources**
- [context-manager.ts](file://electron/services/context-manager.ts#L62-L268)
- [app-config.ts](file://electron/config/app-config.ts#L90-L94)
- [validation.ts](file://electron/utils/validation.ts#L87-L107)

#### ContextManager Class Diagram
```mermaid
classDiagram
class ContextManager {
+uploadResume() Promise<ResumeData|null>
+uploadJobDescription() Promise<JobDescriptionData|null>
+getContext() ContextData
+clearContext() void
+hasResume() boolean
+hasJobDescription() boolean
}
class ResumeData {
+rawText : string
+fileName : string
+uploadedAt : number
+parsed : { name; email; skills[] }
}
class JobDescriptionData {
+rawText : string
+fileName : string
+uploadedAt : number
+parsed : { title; company; requirements[] }
}
ContextManager --> ResumeData : "produces"
ContextManager --> JobDescriptionData : "produces"
```

**Diagram sources**
- [context-manager.ts](file://electron/services/context-manager.ts#L29-L54)

### OCR Service
Responsibilities:
- Initialize Tesseract worker with language packs and progress callbacks.
- Recognize text from image data URLs.
- Terminate worker to free resources.

Public methods and signatures:
- initialize(): Promise<void>
- processImage(imageDataURL: string): Promise<string>
- terminate(): Promise<void>

Parameters and validation:
- Image data URL must be a valid base64 data URL.
- Worker initialization guarded against concurrent initialization.

Return types:
- Recognized text string; empty string if no text found.

Error conditions:
- Initialization fails if Tesseract cannot be created.
- Recognition throws on processing errors.

Async handling and thread safety:
- Worker lifecycle is managed internally; terminate should be called on shutdown.

Lifecycle management:
- Initialize once; reuse worker across calls; terminate on exit.

Initialization and configuration:
- Logger callback reports progress during recognition.

Extending and custom providers:
- Replace Tesseract with alternative OCR engines by implementing the same interface.

**Section sources**
- [ocr-service.ts](file://electron/services/ocr-service.ts#L3-L51)

#### OCRService Class Diagram
```mermaid
classDiagram
class OCRService {
-worker : Worker
-isInitializing : boolean
+initialize() Promise<void>
+processImage(imageDataURL : string) Promise<string>
+terminate() Promise<void>
}
```

**Diagram sources**
- [ocr-service.ts](file://electron/services/ocr-service.ts#L3-L51)

### Secure Key Manager
Responsibilities:
- Provide a singleton interface for storing and retrieving sensitive secrets.
- Prefer OS-native encryption when available; otherwise use encrypted file storage.

Public methods and signatures:
- setSecret(key: string, value: string): Promise<void>
- getSecret(key: string): Promise<string | null>
- deleteSecret(key: string): Promise<void>
- hasSecret(key: string): boolean

Parameters and validation:
- Keys are arbitrary strings; values are stored as-is.

Return types:
- Secret retrieval returns string or null.

Error conditions:
- Encryption/decryption failures are logged and propagated.

Async handling and thread safety:
- Singleton pattern prevents multiple instances.
- Encrypted store operations are atomic.

Lifecycle management:
- Initialize once via getInstance; secrets persist across sessions.

Initialization and configuration:
- Uses safeStorage availability detection.
- Fallback encryption key derived deterministically.

Extending and custom providers:
- Implement a custom provider that satisfies the SecureKeyManager interface.

**Section sources**
- [secure-key-manager.ts](file://electron/services/secure-key-manager.ts#L30-L96)

#### SecureKeyManager Class Diagram
```mermaid
classDiagram
class SecureKeyManager {
-useNativeEncryption : boolean
+setSecret(key : string, value : string) Promise<void>
+getSecret(key : string) Promise<string|null>
+deleteSecret(key : string) Promise<void>
+hasSecret(key : string) boolean
+static getInstance() SecureKeyManager
}
```

**Diagram sources**
- [secure-key-manager.ts](file://electron/services/secure-key-manager.ts#L30-L96)

### Logger
Responsibilities:
- Centralized logging with file rotation and performance metrics.
- Structured logs with IPC and performance helpers.

Public methods and signatures:
- debug(message: string, ...args): void
- info(message: string, ...args): void
- warn(message: string, ...args): void
- error(message: string, error?: unknown, ...args): void
- ipc(channel: string, direction: 'in' | 'out', data?: unknown): void
- perf(operation: string, durationMs: number): void
- getLogPath(): string

Parameters and validation:
- Accepts variadic arguments; error messages normalized.

Return types:
- None for logging methods; returns log file path for getLogPath.

Error conditions:
- File transport errors are caught and logged.

Async handling and thread safety:
- Logging is synchronous; safe for concurrent use.

Lifecycle management:
- Initialized on import; configured at startup.

Initialization and configuration:
- File and console transports configured with sizes and formats.
- Log level depends on packaging state.

Extending and custom providers:
- Wrap logger calls or add additional transports.

**Section sources**
- [logger.ts](file://electron/services/logger.ts#L37-L77)

#### Logger Interface Diagram
```mermaid
classDiagram
class Logger {
+debug(message : string, ...args) void
+info(message : string, ...args) void
+warn(message : string, ...args) void
+error(message : string, error?, ...args) void
+ipc(channel : string, direction : "in"|"out", data?) void
+perf(operation : string, durationMs : number) void
+getLogPath() string
}
```

**Diagram sources**
- [logger.ts](file://electron/services/logger.ts#L37-L77)

### Error Handler
Responsibilities:
- Register global error handlers for uncaught exceptions and rejections.
- Handle renderer crashes with user prompts.
- Wrap IPC handlers to log and measure performance.

Public methods and signatures:
- setupGlobalErrorHandlers(): void
- wrapIpcHandler<T>(channel: string, handler: Function): Function

Parameters and validation:
- wrapIpcHandler accepts any handler and returns a wrapped function.

Return types:
- Returns wrapped function with identical signature.

Error conditions:
- Fatal errors trigger graceful shutdown based on patterns.
- Renderer crash handled with reload/close choices.

Async handling and thread safety:
- IPC wrapping measures execution time and logs errors.

Lifecycle management:
- Call setupGlobalErrorHandlers once at startup.

Initialization and configuration:
- Uses logger for diagnostics.

Extending and custom providers:
- Add additional global listeners or integrate with crash reporting.

**Section sources**
- [error-handler.ts](file://electron/services/error-handler.ts#L11-L131)

#### Error Handler Flow
```mermaid
flowchart TD
Start(["Process Event"]) --> CheckType{"Event Type"}
CheckType --> |Uncaught Exception| HandleEx["handleFatalError('Uncaught Exception', error)"]
CheckType --> |Unhandled Rejection| HandleRej["handleFatalError('Unhandled Rejection', error)"]
CheckType --> |Render Process Gone| RenderCrash["handleRendererCrash(webContents)"]
CheckType --> |Child Process Gone| ChildCrash["Log details"]
HandleEx --> Dialog["Show error dialog"]
HandleRej --> Dialog
RenderCrash --> Choice{"Reload or Close?"}
Choice --> |Reload| Reload["webContents.reload()"]
Choice --> |Close| CloseWin["window.close()"]
Dialog --> QuitCheck{"Should Quit?"}
QuitCheck --> |Yes| Quit["app.quit()"]
QuitCheck --> |No| Continue["Continue running"]
```

**Diagram sources**
- [error-handler.ts](file://electron/services/error-handler.ts#L11-L131)

### Auto-Update Service
Responsibilities:
- Configure and orchestrate application updates.
- Notify renderer of update events and prompt user actions.

Public methods and signatures:
- initialize(mainWindow: BrowserWindow): void
- checkForUpdates(): Promise<void>

Parameters and validation:
- Requires a valid BrowserWindow instance.

Return types:
- None for initialize; Promise<void> for checkForUpdates.

Error conditions:
- Update errors logged and emitted to renderer.

Async handling and thread safety:
- Debounces repeated update checks.

Lifecycle management:
- Initializes event handlers and optionally checks on startup.

Initialization and configuration:
- Configured via UPDATE_CONFIG and app-config.

Extending and custom providers:
- Replace electron-updater with another update mechanism by implementing the same interface.

**Section sources**
- [auto-update.ts](file://electron/services/auto-update.ts#L11-L125)
- [app-config.ts](file://electron/config/app-config.ts#L76-L81)

#### AutoUpdateService Sequence
```mermaid
sequenceDiagram
participant App as "Main Process"
participant AU as "AutoUpdateService"
participant Updater as "electron-updater"
participant R as "Renderer"
App->>AU : initialize(mainWindow)
AU->>Updater : configure(autoDownload, autoInstallOnAppQuit)
AU->>R : send "update : checking"
AU->>Updater : checkForUpdates()
Updater-->>AU : update-available/info
AU->>R : send "update : available"/"update : not-available"
AU->>R : send "update : progress" (loop)
Updater-->>AU : update-downloaded
AU->>R : send "update : downloaded"
AU->>R : prompt "Restart Now" or "Later"
AU->>Updater : quitAndInstall()
```

**Diagram sources**
- [auto-update.ts](file://electron/services/auto-update.ts#L15-L121)

### Audio Sources Discovery
Responsibilities:
- Enumerate available audio sources (windows/screens) for capture.

Public methods and signatures:
- getAudioSources(): Promise<AudioSourceMetadata[]>

Parameters and validation:
- Uses desktopCapturer with window/screen types and thumbnail generation.

Return types:
- Array of AudioSourceMetadata with id, name, and optional thumbnail.

Error conditions:
- Returns empty array on failure.

Async handling and thread safety:
- Uses async/await; safe to call from renderer.

Lifecycle management:
- No persistent state.

Initialization and configuration:
- No initialization required.

Extending and custom providers:
- Integrate with platform-specific audio APIs.

**Section sources**
- [audio-sources.ts](file://electron/audio-sources.ts#L9-L27)

#### Audio Sources Flow
```mermaid
flowchart TD
Start(["Call getAudioSources"]) --> Request["desktopCapturer.getSources(options)"]
Request --> Success{"Success?"}
Success --> |Yes| Map["Map to AudioSourceMetadata[]"]
Success --> |No| Empty["Return []"]
Map --> Return(["Return sources"])
Empty --> Return
```

**Diagram sources**
- [audio-sources.ts](file://electron/audio-sources.ts#L9-L27)

## Dependency Analysis
Key dependencies and relationships:
- GeminiService depends on SecureKeyManager, PromptTemplates, Logger, and app-config.
- SessionManager depends on ContextManager, Logger, and app-config.
- ContextManager depends on electron-store, fs, path, and optional pdf-parse.
- Error handler integrates with logger and app/window APIs.
- Auto-update integrates with electron-updater and app configuration.
- Renderer types define the IPC contract consumed by services.

```mermaid
graph TB
GS["GeminiService"] --> SKM["SecureKeyManager"]
GS --> PT["PromptTemplates"]
GS --> LG["Logger"]
GS --> AC["AppConfig"]
SM["SessionManager"] --> CS["ContextManager"]
SM --> LG
SM --> AC
CS --> LG
CS --> AC
EH["ErrorHandler"] --> LG
AU["AutoUpdate"] --> LG
AU --> AC
ED["Electron Types"] --> GS
ED --> SM
ED --> CS
ED --> AU
```

**Diagram sources**
- [gemini-service.ts](file://electron/services/gemini-service.ts#L6-L12)
- [session-manager.ts](file://electron/services/session-manager.ts#L8-L10)
- [context-manager.ts](file://electron/services/context-manager.ts#L6-L11)
- [error-handler.ts](file://electron/services/error-handler.ts#L6-L7)
- [auto-update.ts](file://electron/services/auto-update.ts#L6-L9)
- [electron.d.ts](file://src/types/electron.d.ts#L1-L91)

**Section sources**
- [gemini-service.ts](file://electron/services/gemini-service.ts#L6-L12)
- [session-manager.ts](file://electron/services/session-manager.ts#L8-L10)
- [context-manager.ts](file://electron/services/context-manager.ts#L6-L11)
- [error-handler.ts](file://electron/services/error-handler.ts#L6-L7)
- [auto-update.ts](file://electron/services/auto-update.ts#L6-L9)
- [electron.d.ts](file://src/types/electron.d.ts#L1-L91)

## Performance Considerations
- Gemini answer generation streams responses; use ai:response-chunk for progressive UI updates and ai:response-complete for finalization.
- Conversation history trimming prevents memory growth; tune AI_CONFIG.maxHistoryLength accordingly.
- Session auto-save interval balances durability and I/O overhead; adjust SESSION_CONFIG.autoSaveIntervalMs.
- OCR worker termination should be invoked on shutdown to free resources.
- Logger performance helper warns on slow operations; monitor PERF logs.
- Avoid blocking the main thread; keep IPC handlers lightweight.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- API key not configured:
  - Symptom: AI response errors indicating missing API key.
  - Resolution: Set API key via setApiKey and verify hasApiKey.
- PDF parsing unavailable:
  - Symptom: Error when uploading PDF.
  - Resolution: Install pdf-parse or upload TXT instead.
- File too large or invalid type:
  - Symptom: Validation errors on upload.
  - Resolution: Ensure file size ≤ SECURITY_CONFIG.maxUploadSizeMB and extension in allowed types.
- Renderer crash:
  - Symptom: Crash notifications and reload prompts.
  - Resolution: Use built-in renderer crash handler; choose reload or close.
- Update errors:
  - Symptom: Update error IPC events.
  - Resolution: Check network connectivity and retry; review logs.

**Section sources**
- [gemini-service.ts](file://electron/services/gemini-service.ts#L114-L116)
- [context-manager.ts](file://electron/services/context-manager.ts#L82-L85)
- [error-handler.ts](file://electron/services/error-handler.ts#L80-L100)
- [auto-update.ts](file://electron/services/auto-update.ts#L61-L64)

## Conclusion
Interview Copilot’s service layer provides a robust, modular foundation for AI-assisted interviewing. Services are designed with clear lifecycles, strong validation, and resilient error handling. The singleton pattern and dependency injection enable straightforward extension and customization while maintaining thread safety and performance.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### IPC Contract Summary
Renderer-to-main IPC channels exposed via Electron Types:
- Audio capture: getAudioSources, sendTranscriptUpdate, getTranscriptBuffer, clearTranscript
- AI APIs: setApiKey, getApiKeyStatus, clearApiKey, uploadResume, uploadJobDescription, getContext, clearContext, generateAnswer, clearAIHistory, getAIHistory
- AI response listeners: onResponseChunk, onResponseComplete, onResponseError
- Follow-up APIs: generateFollowUps, onFollowUpsComplete, onFollowUpsError
- OCR APIs: startOCRSelection, onOCRProcessing, onOCRTextExtracted, onOCRCancelled, onOCRError
- Session APIs: startSession, endSession, saveSession, discardSession, listSessions, loadSession, deleteSession, renameSession, exportSession, getCurrentSession, addAnswerToSession, onSessionAutoSaved
- Language settings APIs: getLanguage, setLanguage, getSupportedLanguages

**Section sources**
- [electron.d.ts](file://src/types/electron.d.ts#L14-L82)

### Configuration Reference
- AI_CONFIG: model, maxHistoryLength, responseTimeoutMs
- SESSION_CONFIG: maxSessions, autoSaveIntervalMs
- OCR_CONFIG: minSelectionSize, workerLangPath
- STORAGE_CONFIG: configStoreName, sessionStoreName, contextStoreName
- UPDATE_CONFIG: checkOnStartup, autoDownload, autoInstallOnAppQuit
- SECURITY_CONFIG: maxUploadSizeMB, allowedFileTypes

**Section sources**
- [app-config.ts](file://electron/config/app-config.ts#L30-L94)