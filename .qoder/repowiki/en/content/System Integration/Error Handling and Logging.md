# Error Handling and Logging

<cite>
**Referenced Files in This Document**
- [electron/main.ts](file://electron/main.ts)
- [electron/services/error-handler.ts](file://electron/services/error-handler.ts)
- [electron/services/logger.ts](file://electron/services/logger.ts)
- [electron/services/gemini-service.ts](file://electron/services/gemini-service.ts)
- [electron/services/session-manager.ts](file://electron/services/session-manager.ts)
- [electron/services/context-manager.ts](file://electron/services/context-manager.ts)
- [electron/services/secure-key-manager.ts](file://electron/services/secure-key-manager.ts)
- [electron/utils/validation.ts](file://electron/utils/validation.ts)
- [electron/config/app-config.ts](file://electron/config/app-config.ts)
- [electron/preload.ts](file://electron/preload.ts)
- [dist-electron/services/error-handler.js](file://dist-electron/services/error-handler.js)
- [dist-electron/services/logger.js](file://dist-electron/services/logger.js)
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
This document explains the error handling and logging systems used in the application. It covers error reporting mechanisms, categorization, severity levels, user notification strategies, logging architecture, log rotation and retention, error boundaries for graceful degradation, crash reporting integration, diagnostic information collection, recovery strategies for common failures, configuration options, debug mode activation, log export functionality, privacy considerations, and troubleshooting guidance.

## Project Structure
The error handling and logging subsystem spans the main process, services, and preload bridge. The main process initializes global error handlers and registers IPC handlers with error wrapping. Services encapsulate domain logic and use a centralized logger. Validation utilities enforce input safety. Configuration centralizes environment-aware settings.

```mermaid
graph TB
subgraph "Main Process"
MAIN["electron/main.ts"]
EH["electron/services/error-handler.ts"]
LG["electron/services/logger.ts"]
end
subgraph "Services"
GS["electron/services/gemini-service.ts"]
SM["electron/services/session-manager.ts"]
CM["electron/services/context-manager.ts"]
SKM["electron/services/secure-key-manager.ts"]
end
subgraph "Utilities"
VAL["electron/utils/validation.ts"]
CFG["electron/config/app-config.ts"]
end
PRE["electron/preload.ts"]
MAIN --> EH
MAIN --> LG
MAIN --> GS
MAIN --> SM
MAIN --> CM
MAIN --> SKM
MAIN --> VAL
MAIN --> CFG
PRE --> MAIN
```

**Diagram sources**
- [electron/main.ts](file://electron/main.ts#L1-L335)
- [electron/services/error-handler.ts](file://electron/services/error-handler.ts#L1-L131)
- [electron/services/logger.ts](file://electron/services/logger.ts#L1-L77)
- [electron/services/gemini-service.ts](file://electron/services/gemini-service.ts#L1-L218)
- [electron/services/session-manager.ts](file://electron/services/session-manager.ts#L1-L330)
- [electron/services/context-manager.ts](file://electron/services/context-manager.ts#L1-L268)
- [electron/services/secure-key-manager.ts](file://electron/services/secure-key-manager.ts#L1-L96)
- [electron/utils/validation.ts](file://electron/utils/validation.ts#L1-L169)
- [electron/config/app-config.ts](file://electron/config/app-config.ts#L1-L95)
- [electron/preload.ts](file://electron/preload.ts#L1-L130)

**Section sources**
- [electron/main.ts](file://electron/main.ts#L1-L335)
- [electron/services/error-handler.ts](file://electron/services/error-handler.ts#L1-L131)
- [electron/services/logger.ts](file://electron/services/logger.ts#L1-L77)
- [electron/services/gemini-service.ts](file://electron/services/gemini-service.ts#L1-L218)
- [electron/services/session-manager.ts](file://electron/services/session-manager.ts#L1-L330)
- [electron/services/context-manager.ts](file://electron/services/context-manager.ts#L1-L268)
- [electron/services/secure-key-manager.ts](file://electron/services/secure-key-manager.ts#L1-L96)
- [electron/utils/validation.ts](file://electron/utils/validation.ts#L1-L169)
- [electron/config/app-config.ts](file://electron/config/app-config.ts#L1-L95)
- [electron/preload.ts](file://electron/preload.ts#L1-L130)

## Core Components
- Global error handlers: Catches uncaught exceptions, unhandled rejections, and Electron renderer/child process crashes; prevents recursive handling; optionally quits on fatal errors; notifies users via dialogs; reloads crashed windows when possible.
- Centralized logger: Uses electron-log with file and console transports; environment-aware log levels; structured error logging; IPC and performance logging helpers; exposes log path retrieval.
- IPC error wrapper: Wraps IPC handlers to log entry/exit and durations; rethrows errors for upstream handling.
- Domain services with built-in resilience: Gemini AI service with timeouts and streaming responses; session manager with auto-save and LRU eviction; context manager with file validation and parsing; secure key manager with native encryption fallback.
- Validation utilities: Prevents injection and invalid data by validating inputs and throwing typed validation errors.
- Configuration: Centralizes environment detection, log levels, sizes, and security limits.

**Section sources**
- [electron/services/error-handler.ts](file://electron/services/error-handler.ts#L1-L131)
- [electron/services/logger.ts](file://electron/services/logger.ts#L1-L77)
- [electron/main.ts](file://electron/main.ts#L124-L334)
- [electron/services/gemini-service.ts](file://electron/services/gemini-service.ts#L76-L160)
- [electron/services/session-manager.ts](file://electron/services/session-manager.ts#L94-L181)
- [electron/services/context-manager.ts](file://electron/services/context-manager.ts#L63-L114)
- [electron/services/secure-key-manager.ts](file://electron/services/secure-key-manager.ts#L47-L92)
- [electron/utils/validation.ts](file://electron/utils/validation.ts#L16-L85)
- [electron/config/app-config.ts](file://electron/config/app-config.ts#L83-L94)

## Architecture Overview
The system follows a layered approach:
- Preload exposes a typed API to the renderer.
- Main process registers IPC handlers and wraps them for logging and timing.
- Services encapsulate domain logic and use the logger for structured events.
- Global error handlers intercept top-level failures and coordinate user notifications and recovery.

```mermaid
sequenceDiagram
participant Renderer as "Renderer"
participant Preload as "Preload Bridge"
participant Main as "Main Process"
participant Handler as "IPC Handler (wrapped)"
participant Service as "Domain Service"
participant Logger as "Logger"
Renderer->>Preload : "Invoke IPC method"
Preload->>Main : "ipcRenderer.invoke(channel, payload)"
Main->>Handler : "wrapIpcHandler(channel, handler)"
Handler->>Logger : "log IPC in"
Handler->>Service : "execute operation"
alt success
Service-->>Handler : "result"
Handler->>Logger : "log perf(duration)"
Handler-->>Main : "return result"
Main-->>Preload : "resolve"
Preload-->>Renderer : "resolve"
else error
Service-->>Handler : "throw error"
Handler->>Logger : "log error(channel, error)"
Handler-->>Main : "rethrow"
Main-->>Preload : "reject"
Preload-->>Renderer : "reject"
end
```

**Diagram sources**
- [electron/preload.ts](file://electron/preload.ts#L1-L130)
- [electron/main.ts](file://electron/main.ts#L124-L334)
- [electron/services/error-handler.ts](file://electron/services/error-handler.ts#L113-L131)
- [electron/services/logger.ts](file://electron/services/logger.ts#L58-L72)

## Detailed Component Analysis

### Global Error Handlers
Responsibilities:
- Install process-level listeners for uncaught exceptions and unhandled rejections.
- Monitor Electron renderer and child process crashes.
- Prevent recursive error handling with a guard flag.
- Log errors with stack traces and notify users via dialogs.
- Decide whether to quit immediately based on error patterns (e.g., out-of-memory, disk full, database corruption).
- Offer window reload option for renderer crashes.

Severity and categorization:
- Uncaught exceptions and unhandled rejections are treated as fatal unless non-fatal conditions apply.
- Renderer and child process “gone” events are logged; renderer crashes trigger a user choice to reload or close.

User notification:
- Error dialog informs users that an unexpected error occurred and suggests restarting if persistent.
- Renderer crash dialog offers reload or close.

Graceful degradation:
- Attempts to recover by reloading the renderer window when feasible.
- For fatal conditions, quits the application.

```mermaid
flowchart TD
Start(["Process Event"]) --> Type{"Event Type"}
Type --> |Uncaught Exception| Fatal["Log error<br/>Show dialog<br/>Decide quit?"]
Type --> |Unhandled Rejection| Fatal
Type --> |Render-process-gone| RenderCrash["Log details<br/>If crashed -> offer reload/close"]
Type --> |Child-process-gone| ChildLog["Log child process details"]
Fatal --> QuitCheck{"Should Quit?"}
QuitCheck --> |Yes| Quit["Quit app"]
QuitCheck --> |No| Recover["Attempt recovery"]
RenderCrash --> Choice{"User chooses"}
Choice --> |Reload| ReloadWin["webContents.reload()"]
Choice --> |Close| CloseWin["window.close()"]
ChildLog --> End(["Done"])
ReloadWin --> End
CloseWin --> End
Recover --> End
Quit --> End
```

**Diagram sources**
- [electron/services/error-handler.ts](file://electron/services/error-handler.ts#L11-L44)
- [electron/services/error-handler.ts](file://electron/services/error-handler.ts#L46-L111)
- [electron/services/error-handler.ts](file://electron/services/error-handler.ts#L80-L100)

**Section sources**
- [electron/services/error-handler.ts](file://electron/services/error-handler.ts#L1-L131)

### Centralized Logger
Capabilities:
- File transport with fixed log path under the application logs directory.
- Console transport for development diagnostics.
- Environment-aware log levels: debug in development, info/warn in production.
- Structured error logging that preserves message and stack.
- IPC and performance logging helpers.
- Exposes a method to retrieve the log file path for user support.

Log rotation and retention:
- File size limit configured at 10 MB.
- Retention policy not explicitly configured in code; defaults depend on electron-log behavior.

Debug mode activation:
- Controlled by app packaging state; packaged apps run at info/warn, development runs at debug.

Log export:
- IPC handler exposed to fetch the log file path for sharing with support.

```mermaid
classDiagram
class Logger {
+debug(message, ...args)
+info(message, ...args)
+warn(message, ...args)
+error(message, error?, ...args)
+ipc(channel, direction, data?)
+perf(operation, durationMs)
+getLogPath() string
}
```

**Diagram sources**
- [electron/services/logger.ts](file://electron/services/logger.ts#L37-L76)

**Section sources**
- [electron/services/logger.ts](file://electron/services/logger.ts#L1-L77)
- [electron/config/app-config.ts](file://electron/config/app-config.ts#L83-L88)
- [electron/main.ts](file://electron/main.ts#L328-L331)

### IPC Error Wrapper
Purpose:
- Wrap all ipcMain.handle registrations to automatically log incoming requests and outgoing results.
- Measure and log performance for slow IPC operations.
- Ensure errors thrown inside handlers are logged and rethrown to the renderer.

Usage:
- Applied to all IPC handlers during registration in the main process.

**Section sources**
- [electron/services/error-handler.ts](file://electron/services/error-handler.ts#L113-L131)
- [electron/main.ts](file://electron/main.ts#L124-L334)

### Gemini AI Service
Resilience features:
- Lazy initialization with secure API key management.
- Connection test with timeout to detect API availability.
- Streaming generation with incremental updates to the renderer.
- Robust error handling: logs failures, sends user-facing error messages to the renderer, and trims conversation history to bound memory usage.

Common failure scenarios:
- API key missing: informs the renderer and avoids initialization attempts.
- Network/API errors: logs and surfaces user-friendly messages.
- Timeout handling: controlled by a dedicated timeout for connection tests.

**Section sources**
- [electron/services/gemini-service.ts](file://electron/services/gemini-service.ts#L28-L58)
- [electron/services/gemini-service.ts](file://electron/services/gemini-service.ts#L76-L100)
- [electron/services/gemini-service.ts](file://electron/services/gemini-service.ts#L102-L160)
- [electron/services/gemini-service.ts](file://electron/services/gemini-service.ts#L162-L205)

### Session Manager
Resilience features:
- Auto-save intervals to periodically persist sessions.
- LRU eviction to cap total sessions and prevent unbounded growth.
- Graceful handling of missing current session states.
- Emits renderer events for auto-save progress.

Recovery strategies:
- Stops auto-save timers on end/discard to free resources.
- Trims session data to configured limits.

**Section sources**
- [electron/services/session-manager.ts](file://electron/services/session-manager.ts#L94-L181)
- [electron/services/session-manager.ts](file://electron/services/session-manager.ts#L192-L206)
- [electron/services/session-manager.ts](file://electron/services/session-manager.ts#L236-L249)

### Context Manager
Resilience features:
- Validates file sizes and types to avoid oversized or unsupported uploads.
- Dynamically loads optional PDF parsing library; logs warnings when unavailable.
- Parses resume and job description with bounded extraction.

Recovery strategies:
- Throws descriptive errors for invalid inputs or missing parsers.
- Sanitizes context data to reduce downstream risks.

**Section sources**
- [electron/services/context-manager.ts](file://electron/services/context-manager.ts#L63-L114)
- [electron/services/context-manager.ts](file://electron/services/context-manager.ts#L116-L157)
- [electron/services/context-manager.ts](file://electron/services/context-manager.ts#L159-L244)

### Secure Key Manager
Security and resilience:
- Uses native safeStorage when available; falls back to encrypted file storage otherwise.
- Logs successes and failures for secret operations.
- Generates a deterministic encryption key when environment variable is not present.

Privacy:
- Stores sensitive secrets (e.g., API keys) securely; logs only minimal metadata.

**Section sources**
- [electron/services/secure-key-manager.ts](file://electron/services/secure-key-manager.ts#L47-L92)

### Validation Utilities
Purpose:
- Enforce input constraints and sanitize data to prevent injection and invalid states.
- Throw typed validation errors for invalid inputs.

Integration:
- Used within IPC handlers to validate arguments before invoking services.

**Section sources**
- [electron/utils/validation.ts](file://electron/utils/validation.ts#L16-L85)
- [electron/utils/validation.ts](file://electron/utils/validation.ts#L118-L136)

## Dependency Analysis
Key dependencies and relationships:
- Main process depends on error handlers and logger to establish global behavior.
- IPC handlers depend on the error wrapper to ensure consistent logging and error propagation.
- Domain services depend on the logger for structured events and on validation for input safety.
- Configuration centralizes environment and policy settings.

```mermaid
graph LR
MAIN["electron/main.ts"] --> EH["error-handler.ts"]
MAIN --> LG["logger.ts"]
MAIN --> IPC["registerIpcHandlers()"]
IPC --> WRAP["wrapIpcHandler()"]
WRAP --> LG
IPC --> GS["gemini-service.ts"]
IPC --> SM["session-manager.ts"]
IPC --> CM["context-manager.ts"]
IPC --> SKM["secure-key-manager.ts"]
IPC --> VAL["validation.ts"]
CFG["app-config.ts"] --> LG
CFG --> MAIN
```

**Diagram sources**
- [electron/main.ts](file://electron/main.ts#L124-L334)
- [electron/services/error-handler.ts](file://electron/services/error-handler.ts#L113-L131)
- [electron/services/logger.ts](file://electron/services/logger.ts#L1-L77)
- [electron/services/gemini-service.ts](file://electron/services/gemini-service.ts#L1-L218)
- [electron/services/session-manager.ts](file://electron/services/session-manager.ts#L1-L330)
- [electron/services/context-manager.ts](file://electron/services/context-manager.ts#L1-L268)
- [electron/services/secure-key-manager.ts](file://electron/services/secure-key-manager.ts#L1-L96)
- [electron/utils/validation.ts](file://electron/utils/validation.ts#L1-L169)
- [electron/config/app-config.ts](file://electron/config/app-config.ts#L1-L95)

**Section sources**
- [electron/main.ts](file://electron/main.ts#L124-L334)
- [electron/services/error-handler.ts](file://electron/services/error-handler.ts#L113-L131)
- [electron/services/logger.ts](file://electron/services/logger.ts#L1-L77)
- [electron/services/gemini-service.ts](file://electron/services/gemini-service.ts#L1-L218)
- [electron/services/session-manager.ts](file://electron/services/session-manager.ts#L1-L330)
- [electron/services/context-manager.ts](file://electron/services/context-manager.ts#L1-L268)
- [electron/services/secure-key-manager.ts](file://electron/services/secure-key-manager.ts#L1-L96)
- [electron/utils/validation.ts](file://electron/utils/validation.ts#L1-L169)
- [electron/config/app-config.ts](file://electron/config/app-config.ts#L1-L95)

## Performance Considerations
- IPC performance logging: The logger’s performance helper selects a warning level for operations exceeding a threshold, enabling quick identification of slow IPC channels.
- Gemini streaming: Streaming response chunks reduce perceived latency and enable incremental rendering in the UI.
- Auto-save intervals: Configurable intervals balance persistence frequency against I/O overhead.
- Log file size: 10 MB cap reduces disk usage and simplifies log rotation; retention count is not configured in code.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- Application crashes or renderer window instability:
  - Review renderer crash dialog choices; choose reload to recover quickly.
  - Check logs for renderer process crash reasons and exit codes.
- API connectivity problems:
  - Use the API connection test to validate endpoint reachability and response.
  - Verify API key presence and validity; clear and re-enter if needed.
- Slow operations:
  - Inspect performance logs for IPC channels and AI generation durations.
- Disk or memory pressure:
  - Fatal error patterns for out-of-disk-space and out-of-memory cause immediate quit; investigate system resources and reduce workload.
- Session data not persisting:
  - Confirm auto-save intervals and LRU eviction thresholds.
  - Ensure sessions are ended properly before saving.
- Log export:
  - Use the IPC handler to retrieve the log file path and share with support.

Diagnostic steps:
- Retrieve the log path via IPC and attach the file to support tickets.
- Filter logs by timestamps around the incident and correlate with IPC channels.
- Validate environment settings (packaged vs. dev) affecting log levels.

**Section sources**
- [electron/services/error-handler.ts](file://electron/services/error-handler.ts#L24-L41)
- [electron/services/error-handler.ts](file://electron/services/error-handler.ts#L80-L100)
- [electron/services/gemini-service.ts](file://electron/services/gemini-service.ts#L76-L100)
- [electron/main.ts](file://electron/main.ts#L328-L331)
- [electron/config/app-config.ts](file://electron/config/app-config.ts#L83-L88)

## Conclusion
The application implements a robust error handling and logging framework centered on global process-level safeguards, a centralized logger with environment-aware levels, and resilient domain services. IPC handlers are consistently wrapped for visibility and performance monitoring. Recovery strategies include user notifications, window reloads, and controlled application termination for fatal conditions. Configuration supports flexible deployment environments, while validation and secure storage mitigate common attack vectors.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### Error Reporting Mechanism
- Categorization:
  - Uncaught exceptions and unhandled rejections: treated as fatal.
  - Renderer and child process “gone”: logged with details; renderer crash triggers user choice.
  - API and IO errors: surfaced to the UI with user-friendly messages.
- Severity levels:
  - Debug, Info, Warn, Error; file transport at info in production, debug in development.
- User notification:
  - Error dialogs inform users and suggest restarts when appropriate.
  - Renderer crash dialog offers reload or close.

**Section sources**
- [electron/services/error-handler.ts](file://electron/services/error-handler.ts#L11-L44)
- [electron/services/error-handler.ts](file://electron/services/error-handler.ts#L46-L111)
- [electron/services/logger.ts](file://electron/services/logger.ts#L22-L24)

### Logging System Architecture
- Transports:
  - File transport with fixed path under logs directory and 10 MB size cap.
  - Console transport for development diagnostics.
- Levels and modes:
  - Production: info/warn; Development: debug.
- Helpers:
  - Structured error logging with message and stack.
  - IPC logging with direction and truncated payload.
  - Performance logging with severity threshold.

**Section sources**
- [electron/services/logger.ts](file://electron/services/logger.ts#L10-L34)
- [electron/config/app-config.ts](file://electron/config/app-config.ts#L83-L88)

### Error Boundaries and Graceful Degradation
- IPC wrappers:
  - Ensure all IPC handlers are wrapped for consistent logging and error propagation.
- Service-level boundaries:
  - Gemini service handles missing keys, timeouts, and stream errors.
  - Session manager auto-saves and evicts to bound memory.
  - Context manager validates inputs and warns when optional libraries are missing.
- Global boundaries:
  - Prevent recursive error handling and decide on immediate quit for fatal conditions.

**Section sources**
- [electron/services/error-handler.ts](file://electron/services/error-handler.ts#L113-L131)
- [electron/services/gemini-service.ts](file://electron/services/gemini-service.ts#L102-L160)
- [electron/services/session-manager.ts](file://electron/services/session-manager.ts#L94-L181)
- [electron/services/context-manager.ts](file://electron/services/context-manager.ts#L63-L114)

### Crash Reporting and Diagnostics
- Crash reporting:
  - No third-party crash reporter is integrated in code; relies on user-visible dialogs and log collection.
- Diagnostics:
  - Renderer crash details (reason, exit code) are logged.
  - Log path is retrievable via IPC for user support.

**Section sources**
- [electron/services/error-handler.ts](file://electron/services/error-handler.ts#L24-L41)
- [electron/main.ts](file://electron/main.ts#L328-L331)

### Recovery Strategies for Common Failures
- Network timeouts:
  - Gemini connection test uses a timeout; failures are logged and surfaced to the UI.
- API errors:
  - Errors are caught, logged, and translated into user-facing messages.
- Resource exhaustion:
  - Fatal patterns for ENOSPC, ENOMEM, and database corruption trigger immediate quit.

**Section sources**
- [electron/services/gemini-service.ts](file://electron/services/gemini-service.ts#L76-L100)
- [electron/services/error-handler.ts](file://electron/services/error-handler.ts#L102-L111)

### Logging Configuration Options
- Log levels:
  - Controlled by packaging state (development vs. production).
- File rotation and retention:
  - Size cap configured; retention policy not explicitly configured in code.
- Debug mode:
  - Activated in development; production runs at lower verbosity.
- Log export:
  - IPC handler returns the log file path for user support.

**Section sources**
- [electron/services/logger.ts](file://electron/services/logger.ts#L22-L24)
- [electron/services/logger.ts](file://electron/services/logger.ts#L15-L17)
- [electron/config/app-config.ts](file://electron/config/app-config.ts#L83-L88)
- [electron/main.ts](file://electron/main.ts#L328-L331)

### Privacy Considerations
- Secure storage:
  - API keys are stored securely using native encryption when available; otherwise, encrypted file storage is used.
- Minimal logging:
  - Error messages include stacks; payloads are truncated in IPC logs.
- Consent:
  - No explicit consent mechanism is implemented in code; logs are intended for diagnostics and support.

**Section sources**
- [electron/services/secure-key-manager.ts](file://electron/services/secure-key-manager.ts#L47-L92)
- [electron/services/logger.ts](file://electron/services/logger.ts#L58-L67)