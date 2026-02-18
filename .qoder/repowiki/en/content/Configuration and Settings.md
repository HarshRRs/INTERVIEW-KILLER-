# Configuration and Settings

<cite>
**Referenced Files in This Document**
- [app-config.ts](file://electron/config/app-config.ts)
- [app-config.js](file://dist-electron/config/app-config.js)
- [secure-key-manager.ts](file://electron/services/secure-key-manager.ts)
- [secure-key-manager.js](file://dist-electron/services/secure-key-manager.js)
- [gemini-service.ts](file://electron/services/gemini-service.ts)
- [session-manager.ts](file://electron/services/session-manager.ts)
- [context-manager.ts](file://electron/services/context-manager.ts)
- [validation.ts](file://electron/utils/validation.ts)
- [validation.js](file://dist-electron/utils/validation.js)
- [main.ts](file://electron/main.ts)
- [SettingsPanel.tsx](file://src/components/SettingsPanel.tsx)
- [useSettings.ts](file://src/hooks/useSettings.ts)
- [.env.example](file://.env.example)
- [package.json](file://package.json)
- [prompt-templates.ts](file://electron/utils/prompt-templates.ts)
- [electron.d.ts](file://src/types/electron.d.ts)
</cite>

## Table of Contents
1. [Introduction](#introduction)
2. [Project Structure](#project-structure)
3. [Core Components](#core-components)
4. [Architecture Overview](#architecture-overview)
5. [Detailed Component Analysis](#detailed-component-analysis)
6. [Dependency Analysis](#dependency-analysis)
7. [Performance Considerations](#performance-considerations)
8. [Security Considerations](#security-considerations)
9. [Configuration Persistence and Migration](#configuration-persistence-and-migration)
10. [Environment Variables and Validation](#environment-variables-and-validation)
11. [Backup and Restore Procedures](#backup-and-restore-procedures)
12. [Common Scenarios and Examples](#common-scenarios-and-examples)
13. [Troubleshooting Guide](#troubleshooting-guide)
14. [Conclusion](#conclusion)

## Introduction
This document explains the application configuration and settings management system for the Interview Copilot desktop application. It covers centralized configuration, environment-specific settings, runtime configuration changes, secure key management for API keys and sensitive credentials, the settings panel interface, configuration persistence, data migration strategies, environment variable usage, configuration validation, security considerations, backup and restore procedures, and practical troubleshooting guidance.

## Project Structure
The configuration system spans three layers:
- Centralized configuration constants for environment detection, app metadata, window sizes, AI/audio/session/OCR parameters, keyboard shortcuts, storage names, paths, update/logging/security policies, and more.
- Runtime services that apply and persist settings, including secure key management, AI service configuration, session management, and context management.
- Front-end UI and hooks that expose a settings panel for API key entry, language selection, and status reporting.

```mermaid
graph TB
subgraph "Electron Main"
AC["app-config.ts"]
GS["gemini-service.ts"]
SKM["secure-key-manager.ts"]
SM["session-manager.ts"]
CM["context-manager.ts"]
VAL["validation.ts"]
MAIN["main.ts"]
end
subgraph "Renderer"
SP["SettingsPanel.tsx"]
US["useSettings.ts"]
TYPES["electron.d.ts"]
end
AC --> GS
AC --> SM
AC --> CM
AC --> VAL
SKM --> GS
MAIN --> GS
MAIN --> SM
MAIN --> CM
MAIN --> VAL
SP --> US
US --> TYPES
MAIN --> SP
```

**Diagram sources**
- [app-config.ts](file://electron/config/app-config.ts#L1-L95)
- [gemini-service.ts](file://electron/services/gemini-service.ts#L1-L218)
- [secure-key-manager.ts](file://electron/services/secure-key-manager.ts#L1-L96)
- [session-manager.ts](file://electron/services/session-manager.ts#L1-L330)
- [context-manager.ts](file://electron/services/context-manager.ts#L1-L268)
- [validation.ts](file://electron/utils/validation.ts#L1-L169)
- [main.ts](file://electron/main.ts#L1-L335)
- [SettingsPanel.tsx](file://src/components/SettingsPanel.tsx#L1-L144)
- [useSettings.ts](file://src/hooks/useSettings.ts#L1-L99)
- [electron.d.ts](file://src/types/electron.d.ts#L1-L91)

**Section sources**
- [app-config.ts](file://electron/config/app-config.ts#L1-L95)
- [main.ts](file://electron/main.ts#L1-L335)

## Core Components
- Centralized configuration constants define environment flags, app metadata, window geometry, AI model and timeouts, audio buffers, session limits and auto-save intervals, OCR worker paths, keyboard shortcuts, storage names, filesystem paths, update policy, logging levels, and security constraints.
- Secure key manager stores API keys using OS-native encryption when available, with a fallback to encrypted file storage keyed by a generated or environment-supplied encryption key.
- Gemini service manages API key lifecycle, initializes the AI model, tests connectivity, generates answers and follow-ups, and maintains conversation history.
- Session manager persists interview sessions with LRU eviction, auto-save intervals, and export capabilities.
- Context manager handles resume and job description uploads, parsing, and secure storage.
- Validation utilities enforce input sanitization and constraints for IPC handlers.
- Renderer settings panel exposes API key entry, language selection, and status indicators, backed by hooks that communicate with the main process via typed Electron APIs.

**Section sources**
- [app-config.ts](file://electron/config/app-config.ts#L9-L95)
- [secure-key-manager.ts](file://electron/services/secure-key-manager.ts#L1-L96)
- [gemini-service.ts](file://electron/services/gemini-service.ts#L1-L218)
- [session-manager.ts](file://electron/services/session-manager.ts#L1-L330)
- [context-manager.ts](file://electron/services/context-manager.ts#L1-L268)
- [validation.ts](file://electron/utils/validation.ts#L1-L169)
- [SettingsPanel.tsx](file://src/components/SettingsPanel.tsx#L1-L144)
- [useSettings.ts](file://src/hooks/useSettings.ts#L1-L99)
- [electron.d.ts](file://src/types/electron.d.ts#L14-L82)

## Architecture Overview
The configuration architecture integrates compile-time constants with runtime services and a front-end settings panel. The main process registers IPC handlers that delegate to services, which in turn use configuration constants and validation utilities. Sensitive data is handled by the secure key manager, while non-sensitive preferences are persisted via electron-store.

```mermaid
sequenceDiagram
participant UI as "SettingsPanel.tsx"
participant Hook as "useSettings.ts"
participant Main as "main.ts"
participant GS as "gemini-service.ts"
participant SKM as "secure-key-manager.ts"
UI->>Hook : "Submit API key"
Hook->>Main : "ipcRenderer.invoke('ai : set-api-key', key)"
Main->>GS : "validateApiKey(key) -> setApiKey(validatedKey)"
GS->>SKM : "setSecret('gemini-api-key', apiKey)"
SKM-->>GS : "store encrypted"
GS-->>Main : "{ success : true }"
Main-->>Hook : "{ success : true }"
Hook->>Main : "ipcRenderer.invoke('ai : get-api-key-status')"
Main->>GS : "hasApiKey() and testConnection()"
GS-->>Main : "{ configured, valid }"
Main-->>Hook : "{ configured, valid }"
Hook-->>UI : "Update status and hide form"
```

**Diagram sources**
- [SettingsPanel.tsx](file://src/components/SettingsPanel.tsx#L31-L40)
- [useSettings.ts](file://src/hooks/useSettings.ts#L48-L70)
- [main.ts](file://electron/main.ts#L177-L198)
- [gemini-service.ts](file://electron/services/gemini-service.ts#L38-L58)
- [secure-key-manager.ts](file://electron/services/secure-key-manager.ts#L47-L61)

## Detailed Component Analysis

### Centralized Application Configuration
- Defines environment flags (development vs production), app metadata, window defaults, AI model and timeouts, audio buffer sizes, session limits and auto-save intervals, OCR worker path, keyboard shortcuts, storage names, filesystem paths, update policy, logging levels, and security constraints.
- Uses environment variables for AI model selection and supports optional encryption key override for secure storage.

```mermaid
flowchart TD
Start(["Load app-config"]) --> Env["Detect isDev/isProduction"]
Env --> Meta["Define APP_CONFIG"]
Meta --> Win["Define WINDOW_CONFIG"]
Win --> AI["Define AI_CONFIG<br/>model from env or default"]
AI --> Audio["Define AUDIO_CONFIG"]
Audio --> Session["Define SESSION_CONFIG"]
Session --> OCR["Define OCR_CONFIG"]
OCR --> Shortcuts["Define SHORTCUTS"]
Shortcuts --> Storage["Define STORAGE_CONFIG"]
Storage --> Paths["Define PATHS<br/>userData/logs/preload/icon"]
Paths --> Update["Define UPDATE_CONFIG"]
Update --> Log["Define LOG_CONFIG"]
Log --> Security["Define SECURITY_CONFIG"]
Security --> End(["Exports"])
```

**Diagram sources**
- [app-config.ts](file://electron/config/app-config.ts#L9-L95)

**Section sources**
- [app-config.ts](file://electron/config/app-config.ts#L9-L95)
- [app-config.js](file://dist-electron/config/app-config.js#L43-L117)

### Secure Key Manager
- Provides singleton access to a secure key manager.
- Uses OS-native encryption when available; otherwise falls back to encrypted file storage via electron-store with a deterministic or environment-provided encryption key.
- Stores API keys under a dedicated store name suffix and exposes set/get/delete/has operations with robust error logging.

```mermaid
classDiagram
class SecureKeyManager {
-static instance : SecureKeyManager
-useNativeEncryption : boolean
+getInstance() SecureKeyManager
+setSecret(key : string, value : string) Promise<void>
+getSecret(key : string) Promise<string|null>
+deleteSecret(key : string) Promise<void>
+hasSecret(key : string) boolean
}
```

**Diagram sources**
- [secure-key-manager.ts](file://electron/services/secure-key-manager.ts#L30-L93)

**Section sources**
- [secure-key-manager.ts](file://electron/services/secure-key-manager.ts#L1-L96)
- [secure-key-manager.js](file://dist-electron/services/secure-key-manager.js#L15-L93)

### Gemini Service and Settings Persistence
- Initializes the AI client with the configured model and maintains conversation history.
- Persists non-sensitive settings (e.g., response language) in a separate store; sensitive API keys are stored securely via the secure key manager.
- Exposes language getters/setters and supports testing connectivity with a timeout.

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
+generateAnswer(question, context, mainWindow) Promise<void>
+generateFollowUps(question, answer, context, mainWindow) Promise<void>
+getConversationHistory() ConversationEntry[]
+clearHistory() void
}
```

**Diagram sources**
- [gemini-service.ts](file://electron/services/gemini-service.ts#L22-L215)

**Section sources**
- [gemini-service.ts](file://electron/services/gemini-service.ts#L1-L218)

### Session Management and Data Migration
- Maintains an in-memory active session and persists sessions to a dedicated store.
- Implements auto-save at configurable intervals and LRU eviction based on maximum session count.
- Supports listing, loading, renaming, deleting, and exporting sessions.

```mermaid
flowchart TD
Start(["Start Session"]) --> Init["Initialize session object"]
Init --> Auto["Start auto-save interval"]
Auto --> Loop{"Transcript updates?"}
Loop --> |Yes| Append["Append entries and increment counters"]
Append --> Loop
Loop --> |No| Save{"End or Save?"}
Save --> |Save| Persist["Persist to store with LRU eviction"]
Persist --> Done(["Session Saved"])
Save --> |End| Finalize["Stop auto-save, compute duration"]
Finalize --> Done
```

**Diagram sources**
- [session-manager.ts](file://electron/services/session-manager.ts#L94-L181)

**Section sources**
- [session-manager.ts](file://electron/services/session-manager.ts#L1-L330)

### Context Management
- Handles resume and job description uploads with file size and type validation.
- Parses resumes and job descriptions heuristically and stores them securely.
- Provides context snapshots for session metadata.

**Section sources**
- [context-manager.ts](file://electron/services/context-manager.ts#L1-L268)

### Settings Panel and Runtime Configuration
- The settings panel allows toggling expansion, entering API keys with masked display, clearing keys, and selecting response language.
- The hook fetches current language and supported languages, checks API key status, sets keys with validation, and reports errors.

```mermaid
sequenceDiagram
participant UI as "SettingsPanel.tsx"
participant Hook as "useSettings.ts"
participant Main as "main.ts"
participant GS as "gemini-service.ts"
UI->>Hook : "Toggle expand/collapse"
UI->>Hook : "Submit API key"
Hook->>Main : "invoke('ai : set-api-key', key)"
Main->>GS : "setApiKey(validatedKey)"
Hook->>Main : "invoke('ai : get-api-key-status')"
Main->>GS : "hasApiKey() + testConnection()"
GS-->>Main : "{ configured, valid }"
Main-->>Hook : "{ configured, valid }"
Hook-->>UI : "Update status and hide form"
```

**Diagram sources**
- [SettingsPanel.tsx](file://src/components/SettingsPanel.tsx#L31-L40)
- [useSettings.ts](file://src/hooks/useSettings.ts#L34-L70)
- [main.ts](file://electron/main.ts#L177-L198)
- [gemini-service.ts](file://electron/services/gemini-service.ts#L38-L58)

**Section sources**
- [SettingsPanel.tsx](file://src/components/SettingsPanel.tsx#L1-L144)
- [useSettings.ts](file://src/hooks/useSettings.ts#L1-L99)
- [electron.d.ts](file://src/types/electron.d.ts#L78-L82)

## Dependency Analysis
- Configuration constants are consumed by services and main process handlers.
- Secure key manager depends on OS-safe storage and electron-store fallback.
- Gemini service depends on secure key manager and configuration constants.
- Session and context managers depend on configuration constants and electron-store.
- Validation utilities depend on security configuration constants.
- Renderer components depend on typed Electron APIs exposed by the main process.

```mermaid
graph LR
AC["app-config.ts"] --> GS["gemini-service.ts"]
AC --> SM["session-manager.ts"]
AC --> CM["context-manager.ts"]
AC --> VAL["validation.ts"]
SKM["secure-key-manager.ts"] --> GS
MAIN["main.ts"] --> GS
MAIN --> SM
MAIN --> CM
MAIN --> VAL
SP["SettingsPanel.tsx"] --> US["useSettings.ts"]
US --> TYPES["electron.d.ts"]
```

**Diagram sources**
- [app-config.ts](file://electron/config/app-config.ts#L1-L95)
- [secure-key-manager.ts](file://electron/services/secure-key-manager.ts#L1-L96)
- [gemini-service.ts](file://electron/services/gemini-service.ts#L1-L218)
- [session-manager.ts](file://electron/services/session-manager.ts#L1-L330)
- [context-manager.ts](file://electron/services/context-manager.ts#L1-L268)
- [validation.ts](file://electron/utils/validation.ts#L1-L169)
- [main.ts](file://electron/main.ts#L1-L335)
- [SettingsPanel.tsx](file://src/components/SettingsPanel.tsx#L1-L144)
- [useSettings.ts](file://src/hooks/useSettings.ts#L1-L99)
- [electron.d.ts](file://src/types/electron.d.ts#L1-L91)

**Section sources**
- [package.json](file://package.json#L33-L44)

## Performance Considerations
- AI response streaming reduces perceived latency; ensure network conditions and model availability are considered.
- Auto-save intervals balance persistence frequency against disk I/O; adjust SESSION_CONFIG.autoSaveIntervalMs for performance needs.
- Transcript buffer sizing controls memory usage; AUDIO_CONFIG.transcriptBufferSize should align with expected real-time processing throughput.
- Logging level switches between debug and info based on environment to reduce overhead in production.

[No sources needed since this section provides general guidance]

## Security Considerations
- API keys are stored using OS-native encryption when available; otherwise encrypted via electron-store with a deterministic or environment-provided key.
- Input validation prevents injection and malformed data across IPC handlers.
- File upload validation restricts allowed types and enforces maximum sizes.
- Environment variables can override encryption keys and AI model selection; ensure secrets are managed securely in production.

**Section sources**
- [secure-key-manager.ts](file://electron/services/secure-key-manager.ts#L18-L28)
- [validation.ts](file://electron/utils/validation.ts#L88-L116)
- [app-config.ts](file://electron/config/app-config.ts#L32-L35)

## Configuration Persistence and Migration
- Non-sensitive settings (e.g., response language) are persisted in a dedicated store.
- Sessions are persisted with LRU eviction controlled by SESSION_CONFIG.maxSessions.
- Context data (resume/job description) is stored separately and includes parsing snapshots.
- Migration strategies:
  - Versioned store keys can be introduced by prefixing store names in STORAGE_CONFIG.
  - On startup, services can migrate data by reading legacy keys and writing to new schema, then removing legacy entries.
  - Backward compatibility can be maintained by reading older field names and normalizing to new structures.

**Section sources**
- [gemini-service.ts](file://electron/services/gemini-service.ts#L14-L18)
- [session-manager.ts](file://electron/services/session-manager.ts#L162-L172)
- [context-manager.ts](file://electron/services/context-manager.ts#L56-L60)

## Environment Variables and Validation
- Environment variables:
  - GEMINI_MODEL: AI model selection for inference.
  - ENCRYPTION_KEY: Override for secure storage encryption key.
  - UPDATE_SERVER_URL, GITHUB_TOKEN: Optional auto-update configuration.
  - LOG_LEVEL: Logging verbosity.
- Validation ensures:
  - API keys meet length and character constraints.
  - Session IDs and names conform to allowed formats and lengths.
  - File paths avoid traversal and restrict extensions.
  - Language codes are among supported values.
  - Answer objects include required fields with valid types.

**Section sources**
- [.env.example](file://.env.example#L4-L17)
- [validation.ts](file://electron/utils/validation.ts#L16-L169)
- [validation.js](file://dist-electron/utils/validation.js#L58-L177)

## Backup and Restore Procedures
- Backup:
  - Locate user data directory via PATHS.userData.
  - Archive the electron-store files for config, sessions, and context stores.
  - Optionally export individual sessions via session-manager export functionality.
- Restore:
  - Replace store files in the user data directory with backups.
  - Verify API key status and re-test connection after restore.
  - Confirm language and session lists are intact post-restore.

**Section sources**
- [app-config.ts](file://electron/config/app-config.ts#L68-L74)
- [session-manager.ts](file://electron/services/session-manager.ts#L282-L326)

## Common Scenarios and Examples
- Setting up the AI API key:
  - Enter the key in the settings panel; the hook validates and invokes the main process to store and test the key.
  - After successful validation, the UI hides the form and shows connected status.
- Changing response language:
  - Select a language from the dropdown; the hook sends the selection to the main process, which persists it via the settings store.
- Managing sessions:
  - Start a session, auto-save occurs periodically, and sessions are retained up to the configured maximum with LRU eviction.
- Uploading context documents:
  - Upload resume or job description; validation ensures allowed types and size limits; parsed metadata is stored for AI prompts.

**Section sources**
- [SettingsPanel.tsx](file://src/components/SettingsPanel.tsx#L31-L40)
- [useSettings.ts](file://src/hooks/useSettings.ts#L77-L84)
- [session-manager.ts](file://electron/services/session-manager.ts#L110-L114)
- [context-manager.ts](file://electron/services/context-manager.ts#L63-L114)

## Troubleshooting Guide
- API key invalid or connection fails:
  - Re-enter the key in the settings panel; ensure it meets validation criteria and the model endpoint is reachable.
  - Check log path via IPC and review logs for detailed error messages.
- Language selection not applied:
  - Verify the selected language is one of the supported codes and that the setting was persisted.
- Session not saving or missing:
  - Confirm auto-save intervals and maximum session limits; check for LRU evictions.
  - Export a session to confirm data presence.
- File upload errors:
  - Ensure file type is allowed and size does not exceed the configured maximum.
- Secure storage issues:
  - If OS-native encryption is unavailable, verify the encryption key environment variable is set appropriately.

**Section sources**
- [main.ts](file://electron/main.ts#L328-L331)
- [gemini-service.ts](file://electron/services/gemini-service.ts#L76-L100)
- [session-manager.ts](file://electron/services/session-manager.ts#L162-L172)
- [context-manager.ts](file://electron/services/context-manager.ts#L79-L85)
- [secure-key-manager.ts](file://electron/services/secure-key-manager.ts#L34-L38)

## Conclusion
The configuration and settings system centralizes environment-aware parameters, secures sensitive credentials, and exposes a user-friendly settings panel. Services integrate configuration constants, enforce validation, and persist data with clear migration paths. By following the outlined procedures and troubleshooting steps, administrators and users can reliably manage configuration, maintain security, and troubleshoot common issues.