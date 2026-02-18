# Transcript Recording

<cite>
**Referenced Files in This Document**
- [audio.d.ts](file://src/types/audio.d.ts)
- [session.d.ts](file://src/types/session.d.ts)
- [SpeechRecognitionService.ts](file://src/services/SpeechRecognitionService.ts)
- [AudioCaptureService.ts](file://src/services/AudioCaptureService.ts)
- [useSpeechRecognition.ts](file://src/hooks/useSpeechRecognition.ts)
- [TranscriptDisplay.tsx](file://src/components/TranscriptDisplay.tsx)
- [session-manager.ts](file://electron/services/session-manager.ts)
- [main.ts](file://electron/main.ts)
- [preload.ts](file://electron/preload.ts)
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
This document explains the transcript recording system that captures speech in real time, builds a transcript buffer, detects questions, and integrates with UI components and Electron’s main process for persistent session storage. It covers the TranscriptEntry data model, the addTranscriptEntry() method, interim versus final transcript entries, question detection, speaker identification, formatting and display, and memory optimization/cleanup.

## Project Structure
The transcript recording system spans three layers:
- Renderer (frontend React):
  - SpeechRecognitionService manages browser Web Speech API recognition and emits events.
  - useSpeechRecognition is a hook that subscribes to service events and maintains UI state.
  - TranscriptDisplay renders the transcript with timestamps, question markers, and interim results.
- Electron main process:
  - IPC handlers receive transcript updates, maintain a transient buffer, and delegate persistence to SessionManager.
- Electron services:
  - SessionManager stores InterviewSession data including the transcript array and supports auto-save and LRU eviction.

```mermaid
graph TB
subgraph "Renderer (Frontend)"
SRS["SpeechRecognitionService<br/>Browser Web Speech API"]
Hook["useSpeechRecognition<br/>React Hook"]
TDisp["TranscriptDisplay<br/>UI Component"]
end
subgraph "Electron Main Process"
Preload["preload.ts<br/>electronAPI bridge"]
Main["main.ts<br/>IPC handlers"]
SM["SessionManager<br/>electron/services"]
end
SRS --> Hook
Hook --> TDisp
SRS --> Preload
Preload --> Main
Main --> SM
SM --> Main
Main --> Preload
```

**Diagram sources**
- [SpeechRecognitionService.ts](file://src/services/SpeechRecognitionService.ts#L1-L175)
- [useSpeechRecognition.ts](file://src/hooks/useSpeechRecognition.ts#L1-L78)
- [TranscriptDisplay.tsx](file://src/components/TranscriptDisplay.tsx#L1-L85)
- [preload.ts](file://electron/preload.ts#L1-L130)
- [main.ts](file://electron/main.ts#L150-L175)
- [session-manager.ts](file://electron/services/session-manager.ts#L208-L216)

**Section sources**
- [SpeechRecognitionService.ts](file://src/services/SpeechRecognitionService.ts#L1-L175)
- [useSpeechRecognition.ts](file://src/hooks/useSpeechRecognition.ts#L1-L78)
- [TranscriptDisplay.tsx](file://src/components/TranscriptDisplay.tsx#L1-L85)
- [preload.ts](file://electron/preload.ts#L33-L41)
- [main.ts](file://electron/main.ts#L155-L167)
- [session-manager.ts](file://electron/services/session-manager.ts#L208-L216)

## Core Components
- TranscriptEntry: The canonical transcript record with timestamp, text content, finalization flag, question detection flag, and speaker identity.
- SpeechRecognitionService: Wraps the browser Web Speech API, produces interim and final entries, detects questions, and emits events.
- useSpeechRecognition: Subscribes to service events, aggregates transcript text, maintains a buffer, and exposes UI state.
- TranscriptDisplay: Renders the transcript buffer, timestamps, question indicators, and interim results.
- Electron IPC: Bridges renderer and main process via electronAPI and IPC handlers.
- SessionManager: Persists transcripts into active InterviewSession and maintains metadata.

**Section sources**
- [audio.d.ts](file://src/types/audio.d.ts#L55-L61)
- [SpeechRecognitionService.ts](file://src/services/SpeechRecognitionService.ts#L24-L91)
- [useSpeechRecognition.ts](file://src/hooks/useSpeechRecognition.ts#L13-L51)
- [TranscriptDisplay.tsx](file://src/components/TranscriptDisplay.tsx#L25-L78)
- [preload.ts](file://electron/preload.ts#L33-L41)
- [main.ts](file://electron/main.ts#L155-L167)
- [session-manager.ts](file://electron/services/session-manager.ts#L208-L216)

## Architecture Overview
End-to-end flow:
- Browser speech recognition produces interim and final results.
- Final results are transformed into TranscriptEntry and sent to the main process via electronAPI.
- Main process receives updates, maintains a transient buffer, and forwards entries to SessionManager for persistence.
- UI components subscribe to events and render the transcript with timestamps and question markers.

```mermaid
sequenceDiagram
participant Browser as "Browser"
participant SRS as "SpeechRecognitionService"
participant Renderer as "Renderer UI"
participant Preload as "electronAPI"
participant Main as "Electron Main"
participant SM as "SessionManager"
Browser->>SRS : "onresult(interim/final)"
SRS->>SRS : "create TranscriptEntry (final)"
SRS->>Preload : "sendTranscriptUpdate(entry)"
Preload->>Main : "ipcMain.on('audio : transcript-update')"
Main->>Main : "push to transcriptBuffer"
Main->>SM : "addTranscriptEntry(entry)"
SM-->>Main : "ack"
SRS-->>Renderer : "emit('transcript' | 'interim' | 'question')"
Renderer-->>Renderer : "update state and re-render"
```

**Diagram sources**
- [SpeechRecognitionService.ts](file://src/services/SpeechRecognitionService.ts#L58-L91)
- [preload.ts](file://electron/preload.ts#L33-L41)
- [main.ts](file://electron/main.ts#L155-L167)
- [session-manager.ts](file://electron/services/session-manager.ts#L208-L216)
- [useSpeechRecognition.ts](file://src/hooks/useSpeechRecognition.ts#L14-L47)
- [TranscriptDisplay.tsx](file://src/components/TranscriptDisplay.tsx#L18-L23)

## Detailed Component Analysis

### TranscriptEntry Data Model
- Fields:
  - timestamp: numeric epoch milliseconds.
  - text: string content.
  - isFinal: boolean indicating final result.
  - isQuestion: boolean detected by question starter words or trailing punctuation.
  - speaker: union literal 'system' | 'user'.
- Purpose: Standardized representation for UI rendering, persistence, and downstream AI processing.

```mermaid
classDiagram
class TranscriptEntry {
+number timestamp
+string text
+boolean isFinal
+boolean isQuestion
+"'system'|'user'" speaker
}
```

**Diagram sources**
- [audio.d.ts](file://src/types/audio.d.ts#L55-L61)

**Section sources**
- [audio.d.ts](file://src/types/audio.d.ts#L55-L61)

### SpeechRecognitionService
- Responsibilities:
  - Initialize and manage browser SpeechRecognition.
  - Emit events: listening-started, listening-stopped, transcript, interim, question, error.
  - Build TranscriptEntry for final results, detect questions, and maintain an in-memory buffer.
  - Auto-restart on network or aborted errors; enforce a maximum buffer size.
- Interim vs Final:
  - Interim results are emitted as raw text; final results become TranscriptEntry with timestamp, isFinal=true, isQuestion detection, and speaker label.
- Question Detection:
  - Checks trailing punctuation and leading question starters.
- Buffer Management:
  - Maintains a bounded buffer; older entries are evicted when exceeding capacity.

```mermaid
flowchart TD
Start(["onresult"]) --> IsFinal{"result.isFinal?"}
IsFinal --> |No| EmitInterim["emit('interim', transcript)"]
IsFinal --> |Yes| BuildEntry["Build TranscriptEntry<br/>timestamp, text, isFinal=true,<br/>isQuestion=detectQuestion(text), speaker='system'"]
BuildEntry --> PushBuffer["Push to transcriptBuffer"]
PushBuffer --> SizeCheck{"buffer length > max?"}
SizeCheck --> |Yes| Shift["shift() oldest entry"]
SizeCheck --> |No| SkipShift["keep size"]
Shift --> SendIPC["sendTranscriptUpdate(entry)"]
SkipShift --> SendIPC
SendIPC --> EmitTranscript["emit('transcript', entry)"]
EmitTranscript --> QuestionCheck{"isQuestion?"}
QuestionCheck --> |Yes| EmitQuestion["emit('question', entry)"]
QuestionCheck --> |No| End(["done"])
```

**Diagram sources**
- [SpeechRecognitionService.ts](file://src/services/SpeechRecognitionService.ts#L58-L91)
- [SpeechRecognitionService.ts](file://src/services/SpeechRecognitionService.ts#L24-L40)
- [SpeechRecognitionService.ts](file://src/services/SpeechRecognitionService.ts#L74-L77)
- [SpeechRecognitionService.ts](file://src/services/SpeechRecognitionService.ts#L80-L86)

**Section sources**
- [SpeechRecognitionService.ts](file://src/services/SpeechRecognitionService.ts#L42-L134)
- [SpeechRecognitionService.ts](file://src/services/SpeechRecognitionService.ts#L151-L169)

### useSpeechRecognition Hook
- Subscribes to SpeechRecognitionService events.
- Aggregates final transcript text and maintains a buffer of TranscriptEntry items.
- Exposes UI state: isListening, transcript, interimTranscript, recentQuestions, transcriptBuffer, error, and control methods.

**Section sources**
- [useSpeechRecognition.ts](file://src/hooks/useSpeechRecognition.ts#L13-L51)
- [useSpeechRecognition.ts](file://src/hooks/useSpeechRecognition.ts#L53-L76)

### TranscriptDisplay Component
- Renders:
  - Transcript entries with formatted timestamps.
  - Question entries with a visual indicator.
  - Interim results with typing indicator and placeholder timestamp.
  - Auto-scrolls to bottom on new content.
- Formatting:
  - Uses local time formatting for display.

**Section sources**
- [TranscriptDisplay.tsx](file://src/components/TranscriptDisplay.tsx#L18-L33)
- [TranscriptDisplay.tsx](file://src/components/TranscriptDisplay.tsx#L57-L78)

### Electron IPC and Main Process
- Renderer-to-main bridge:
  - electronAPI.sendTranscriptUpdate(entry) sends final TranscriptEntry to main.
- Main process:
  - Receives audio:transcript-update, pushes to a transient transcriptBuffer, enforces size limits, and delegates to SessionManager.addTranscriptEntry(entry).
  - Provides audio:get-transcript-buffer and audio:clear-transcript handlers for UI synchronization and cleanup.

**Section sources**
- [preload.ts](file://electron/preload.ts#L33-L41)
- [main.ts](file://electron/main.ts#L155-L167)
- [main.ts](file://electron/main.ts#L169-L175)

### SessionManager Integration
- addTranscriptEntry(entry):
  - Appends TranscriptEntry to the active InterviewSession.transcript.
  - Increments questionCount when a final question is detected.
- Session persistence:
  - Auto-save intervals and LRU eviction are handled by SessionManager for long-term storage.

**Section sources**
- [session-manager.ts](file://electron/services/session-manager.ts#L208-L216)
- [session-manager.ts](file://electron/services/session-manager.ts#L110-L114)

### Distinction Between User Speech and System-Generated Content
- Speaker field:
  - SpeechRecognitionService currently assigns speaker='system' for recognized results.
  - Future enhancements could integrate speaker diarization or microphone/system audio differentiation.
- System-generated content:
  - AI answers are appended via SessionManager.addAnswer and stored separately in InterviewSession.answers.

**Section sources**
- [SpeechRecognitionService.ts](file://src/services/SpeechRecognitionService.ts#L64-L70)
- [session-manager.ts](file://electron/services/session-manager.ts#L218-L221)
- [session.d.ts](file://src/types/session.d.ts#L17-L18)

### Question Detection Algorithm
- Heuristics:
  - Trailing question mark.
  - Leading with question starters (e.g., what, why, how, when, where, who, which, can you, could you, would you, do you, have you, tell me, explain, describe, walk me through, give me an example).

**Section sources**
- [SpeechRecognitionService.ts](file://src/services/SpeechRecognitionService.ts#L24-L40)

### Transcript Formatting and Timestamp Management
- Renderer:
  - Formats timestamp to HH:MM:SS using local time.
  - Displays interim results with a placeholder timestamp and typing indicator.
- Main process:
  - Stores raw numeric timestamps for accuracy and formatting flexibility.

**Section sources**
- [TranscriptDisplay.tsx](file://src/components/TranscriptDisplay.tsx#L25-L33)
- [main.ts](file://electron/main.ts#L155-L167)

### Real-Time Transcript Accumulation During Audio Capture
- AudioCaptureService:
  - Captures system audio and optionally microphone audio, creates an audio graph, and exposes combined stream.
  - Not directly involved in speech recognition; it enables audio capture for potential future speaker separation or audio-based cues.
- SpeechRecognitionService:
  - Drives real-time accumulation via onresult, emitting interim and final entries.

**Section sources**
- [AudioCaptureService.ts](file://src/services/AudioCaptureService.ts#L134-L154)
- [SpeechRecognitionService.ts](file://src/services/SpeechRecognitionService.ts#L58-L91)

### Integration with Speech Recognition Services
- The system relies on the browser Web Speech API for recognition.
- Final results are forwarded to Electron main process for buffering and persistence.

**Section sources**
- [SpeechRecognitionService.ts](file://src/services/SpeechRecognitionService.ts#L45-L56)
- [preload.ts](file://electron/preload.ts#L33-L41)

### Examples of Transcript Entry Creation and Filtering
- Creating a TranscriptEntry:
  - Constructed from final recognition results with timestamp, text, isFinal=true, isQuestion computed, and speaker='system'.
- Filtering mechanisms:
  - UI filters final entries for playback views.
  - Service exposes getRecentQuestions(count) to surface recent questions.

**Section sources**
- [SpeechRecognitionService.ts](file://src/services/SpeechRecognitionService.ts#L64-L70)
- [TranscriptDisplay.tsx](file://src/components/TranscriptDisplay.tsx#L89-L102)
- [SpeechRecognitionService.ts](file://src/services/SpeechRecognitionService.ts#L155-L159)

## Dependency Analysis
- Frontend dependencies:
  - SpeechRecognitionService depends on browser SpeechRecognition and emits events consumed by useSpeechRecognition.
  - useSpeechRecognition depends on SpeechRecognitionService and feeds TranscriptDisplay.
- Electron dependencies:
  - preload.ts exposes electronAPI to renderer.
  - main.ts registers IPC handlers and forwards transcript updates to SessionManager.
  - SessionManager persists InterviewSession including transcript entries.

```mermaid
graph LR
SRS["SpeechRecognitionService"] --> Hook["useSpeechRecognition"]
Hook --> TDisp["TranscriptDisplay"]
SRS --> Preload["electronAPI"]
Preload --> Main["Electron Main"]
Main --> SM["SessionManager"]
SM --> Main
```

**Diagram sources**
- [SpeechRecognitionService.ts](file://src/services/SpeechRecognitionService.ts#L1-L22)
- [useSpeechRecognition.ts](file://src/hooks/useSpeechRecognition.ts#L1-L51)
- [TranscriptDisplay.tsx](file://src/components/TranscriptDisplay.tsx#L1-L15)
- [preload.ts](file://electron/preload.ts#L33-L41)
- [main.ts](file://electron/main.ts#L155-L167)
- [session-manager.ts](file://electron/services/session-manager.ts#L208-L216)

**Section sources**
- [SpeechRecognitionService.ts](file://src/services/SpeechRecognitionService.ts#L1-L22)
- [useSpeechRecognition.ts](file://src/hooks/useSpeechRecognition.ts#L1-L51)
- [TranscriptDisplay.tsx](file://src/components/TranscriptDisplay.tsx#L1-L15)
- [preload.ts](file://electron/preload.ts#L33-L41)
- [main.ts](file://electron/main.ts#L155-L167)
- [session-manager.ts](file://electron/services/session-manager.ts#L208-L216)

## Performance Considerations
- Buffer sizing:
  - SpeechRecognitionService enforces a maximum buffer size to prevent unbounded growth.
  - Main process maintains a transient transcriptBuffer with a configurable size limit.
- Memory optimization:
  - Automatic eviction of oldest entries when buffers exceed capacity.
  - Clearing buffers via audio:clear-transcript handler.
- Cleanup procedures:
  - stopRecognition() halts recognition and clears internal state.
  - clearBuffer() resets the in-memory buffer and notifies the main process to clear its buffer.

**Section sources**
- [SpeechRecognitionService.ts](file://src/services/SpeechRecognitionService.ts#L10-L11)
- [SpeechRecognitionService.ts](file://src/services/SpeechRecognitionService.ts#L75-L77)
- [main.ts](file://electron/main.ts#L159-L161)
- [SpeechRecognitionService.ts](file://src/services/SpeechRecognitionService.ts#L161-L165)

## Troubleshooting Guide
- Speech recognition not supported:
  - The service checks for SpeechRecognition availability and emits an error event if unavailable.
- Network or aborted errors:
  - The service attempts to auto-restart recognition after a delay.
- Renderer does not reflect updates:
  - Verify electronAPI is available and IPC handler audio:transcript-update is registered.
- Transcript not persisting:
  - Ensure SessionManager is active and addTranscriptEntry is being called.

**Section sources**
- [SpeechRecognitionService.ts](file://src/services/SpeechRecognitionService.ts#L47-L50)
- [SpeechRecognitionService.ts](file://src/services/SpeechRecognitionService.ts#L97-L104)
- [main.ts](file://electron/main.ts#L155-L167)
- [session-manager.ts](file://electron/services/session-manager.ts#L208-L216)

## Conclusion
The transcript recording system combines browser speech recognition with Electron IPC to deliver real-time, structured transcript entries enriched with question detection and speaker identity. It provides robust UI integration, efficient memory management, and persistent session storage. Enhancements can include speaker diarization, improved question detection, and optional microphone/system audio differentiation.