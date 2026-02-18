# Follow-up Question Generation

<cite>
**Referenced Files in This Document**
- [useFollowUps.ts](file://src/hooks/useFollowUps.ts)
- [FollowUpChips.tsx](file://src/components/FollowUpChips.tsx)
- [useAIResponse.ts](file://src/hooks/useAIResponse.ts)
- [App.tsx](file://src/App.tsx)
- [gemini-service.ts](file://electron/services/gemini-service.ts)
- [prompt-templates.ts](file://electron/utils/prompt-templates.ts)
- [context-manager.ts](file://electron/services/context-manager.ts)
- [main.ts](file://electron/main.ts)
- [preload.ts](file://electron/preload.ts)
- [followups.css](file://src/styles/followups.css)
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

## Introduction
This document explains the follow-up question generation system that suggests interactive questions based on AI responses. It covers how the generateFollowUps method constructs prompts from conversation context, parses numbered lists from model outputs, and presents suggestions to users via the FollowUpChips component. It also documents integration with the AI response pipeline, timing of generation, examples of follow-up patterns, customization options for different interview types, and best practices for quality and relevance.

## Project Structure
The follow-up system spans React hooks, Electron main/preload bridges, and AI service layers:
- Frontend hooks manage state and lifecycle for follow-up generation and rendering.
- UI components present suggested questions as interactive chips.
- Electron main process registers IPC handlers and buffers transcripts.
- Preload exposes a typed Electron API to the renderer.
- Gemini service builds prompts and parses model outputs.
- Prompt templates define structured instructions for follow-up generation.
- Context manager supplies resume and job description data.

```mermaid
graph TB
subgraph "Renderer (React)"
A["App.tsx"]
B["useAIResponse.ts"]
C["useFollowUps.ts"]
D["FollowUpChips.tsx"]
E["followups.css"]
end
subgraph "Electron Bridge"
F["preload.ts"]
G["main.ts"]
end
subgraph "AI Services"
H["gemini-service.ts"]
I["prompt-templates.ts"]
J["context-manager.ts"]
end
A --> B
A --> C
A --> D
D --> E
A --> F
F --> G
G --> H
H --> I
H --> J
C --> F
B --> F
```

**Diagram sources**
- [App.tsx](file://src/App.tsx#L1-L259)
- [useAIResponse.ts](file://src/hooks/useAIResponse.ts#L1-L68)
- [useFollowUps.ts](file://src/hooks/useFollowUps.ts#L1-L56)
- [FollowUpChips.tsx](file://src/components/FollowUpChips.tsx#L1-L40)
- [followups.css](file://src/styles/followups.css#L1-L52)
- [preload.ts](file://electron/preload.ts#L1-L130)
- [main.ts](file://electron/main.ts#L124-L335)
- [gemini-service.ts](file://electron/services/gemini-service.ts#L162-L201)
- [prompt-templates.ts](file://electron/utils/prompt-templates.ts#L113-L141)
- [context-manager.ts](file://electron/services/context-manager.ts#L51-L268)

**Section sources**
- [App.tsx](file://src/App.tsx#L1-L259)
- [useFollowUps.ts](file://src/hooks/useFollowUps.ts#L1-L56)
- [useAIResponse.ts](file://src/hooks/useAIResponse.ts#L1-L68)
- [FollowUpChips.tsx](file://src/components/FollowUpChips.tsx#L1-L40)
- [followups.css](file://src/styles/followups.css#L1-L52)
- [preload.ts](file://electron/preload.ts#L1-L130)
- [main.ts](file://electron/main.ts#L124-L335)
- [gemini-service.ts](file://electron/services/gemini-service.ts#L162-L201)
- [prompt-templates.ts](file://electron/utils/prompt-templates.ts#L113-L141)
- [context-manager.ts](file://electron/services/context-manager.ts#L51-L268)

## Core Components
- useFollowUps hook: Manages follow-up state, triggers generation via IPC, and listens for completion/error events.
- FollowUpChips component: Renders a labeled row of suggestion chips with hover/active states.
- useAIResponse hook: Streams and aggregates AI answers, exposes history for follow-up triggering.
- Gemini service: Builds follow-up prompts, invokes the model, parses numbered lists, and emits results.
- Prompt templates: Define the exact instruction format for follow-up generation.
- Context manager: Supplies resume and job description context to prompts.
- Preload/main bridge: Exposes typed IPC methods and routes events to/from the renderer.

**Section sources**
- [useFollowUps.ts](file://src/hooks/useFollowUps.ts#L1-L56)
- [FollowUpChips.tsx](file://src/components/FollowUpChips.tsx#L1-L40)
- [useAIResponse.ts](file://src/hooks/useAIResponse.ts#L1-L68)
- [gemini-service.ts](file://electron/services/gemini-service.ts#L162-L201)
- [prompt-templates.ts](file://electron/utils/prompt-templates.ts#L113-L141)
- [context-manager.ts](file://electron/services/context-manager.ts#L51-L268)
- [preload.ts](file://electron/preload.ts#L71-L82)
- [main.ts](file://electron/main.ts#L238-L244)

## Architecture Overview
The system generates follow-ups automatically after an AI answer completes. It builds a structured prompt using the last question/answer and context, asks the model to produce three numbered questions, parses the response, and displays suggestions.

```mermaid
sequenceDiagram
participant UI as "App.tsx"
participant HookFU as "useFollowUps.ts"
participant Preload as "preload.ts"
participant Main as "main.ts"
participant Gemini as "gemini-service.ts"
participant Templates as "prompt-templates.ts"
participant Ctx as "context-manager.ts"
UI->>HookFU : "generateFollowUps(lastQuestion, lastAnswer)"
HookFU->>Preload : "generateFollowUps(question, answer)"
Preload->>Main : "ipc invoke ai : generate-followups"
Main->>Gemini : "generateFollowUps(question, answer, context)"
Gemini->>Templates : "buildFollowUpPrompt(...)"
Templates->>Ctx : "context data"
Gemini->>Gemini : "model.generateContent(prompt)"
Gemini->>Gemini : "parse numbered list (1-3)"
Gemini-->>Main : "ai : followups-complete [questions]"
Main-->>Preload : "ipc event"
Preload-->>HookFU : "onFollowUpsComplete"
HookFU-->>UI : "set followUps"
UI->>UI : "render FollowUpChips"
```

**Diagram sources**
- [App.tsx](file://src/App.tsx#L115-L126)
- [useFollowUps.ts](file://src/hooks/useFollowUps.ts#L36-L41)
- [preload.ts](file://electron/preload.ts#L71-L82)
- [main.ts](file://electron/main.ts#L238-L244)
- [gemini-service.ts](file://electron/services/gemini-service.ts#L162-L201)
- [prompt-templates.ts](file://electron/utils/prompt-templates.ts#L113-L141)
- [context-manager.ts](file://electron/services/context-manager.ts#L246-L251)

## Detailed Component Analysis

### generateFollowUps Method Implementation
- Triggering: After an AI answer completes, the app detects the latest answer and calls generateFollowUps with the last question and answer text.
- IPC invocation: The renderer sends ai:generate-followups with validated question and answer.
- Model initialization: If the model is not ready, the service fetches the API key and initializes it.
- Prompt construction: Uses buildFollowUpPrompt with the last Q&A pair and current context (resume/job description).
- Generation: Calls model.generateContent and extracts the response text.
- Parsing: Iterates lines and matches numbered patterns (digits followed by dot or parenthesis), trimming whitespace.
- Limiting: Returns up to three questions.
- Event emission: Sends ai:followups-complete back to the renderer.

```mermaid
flowchart TD
Start(["generateFollowUps"]) --> CheckModel["Check if model initialized"]
CheckModel --> |No| InitModel["Get API key and initialize"]
CheckModel --> |Yes| BuildPrompt["Build follow-up prompt"]
InitModel --> BuildPrompt
BuildPrompt --> CallModel["Generate content"]
CallModel --> Extract["Extract response text"]
Extract --> SplitLines["Split into lines"]
SplitLines --> Loop["For each line<br/>match numbered pattern"]
Loop --> Push["Trim and push to followUps"]
Push --> Slice["Slice to top 3"]
Slice --> Emit["Send ai:followups-complete"]
Emit --> End(["Done"])
```

**Diagram sources**
- [gemini-service.ts](file://electron/services/gemini-service.ts#L162-L201)
- [prompt-templates.ts](file://electron/utils/prompt-templates.ts#L113-L141)

**Section sources**
- [gemini-service.ts](file://electron/services/gemini-service.ts#L162-L201)
- [prompt-templates.ts](file://electron/utils/prompt-templates.ts#L113-L141)
- [main.ts](file://electron/main.ts#L238-L244)
- [preload.ts](file://electron/preload.ts#L71-L82)
- [useFollowUps.ts](file://src/hooks/useFollowUps.ts#L36-L41)
- [App.tsx](file://src/App.tsx#L115-L126)

### Numbered List Parsing Mechanism
- Pattern: /^\d+[\.\)]\s*(.+)/ matches lines starting with digits followed by a dot or parenthesis and optional spacing.
- Extraction: Captures the remainder after the marker and trims whitespace.
- Filtering: Skips empty results.
- Selection: Limits to the first three entries.

```mermaid
flowchart TD
A["Input lines"] --> B["Iterate each line"]
B --> C{"Matches numbered pattern?"}
C --> |No| D["Skip"]
C --> |Yes| E["Trim captured group"]
E --> F{"Non-empty?"}
F --> |No| D
F --> |Yes| G["Push to candidates"]
G --> H{"Count ≥ 3?"}
H --> |Yes| I["Return first 3"]
H --> |No| B
```

**Diagram sources**
- [gemini-service.ts](file://electron/services/gemini-service.ts#L186-L196)

**Section sources**
- [gemini-service.ts](file://electron/services/gemini-service.ts#L186-L196)

### Question Extraction Algorithms
- Prompt template: buildFollowUpPrompt instructs the model to produce exactly three numbered questions aligned with the conversation and role context.
- Language alignment: The prompt includes a language-specific instruction to maintain consistency.
- Context enrichment: When a job description is present, the prompt references the position to tailor follow-ups.

**Section sources**
- [prompt-templates.ts](file://electron/utils/prompt-templates.ts#L113-L141)
- [context-manager.ts](file://electron/services/context-manager.ts#L51-L54)

### FollowUpChips Component
- Rendering: Displays a label and a flex-wrapped container of chips when follow-ups exist.
- Interaction: Each chip triggers onSelect with the full question text on click.
- Loading state: Shows a placeholder while generating.
- Truncation: Long questions are truncated with ellipsis for readability.
- Styling: Uses followups.css for subtle green accents and hover effects.

```mermaid
classDiagram
class FollowUpChips {
+followUps : string[]
+onSelect(question)
+isGenerating : boolean
+render()
}
class Styles {
+container
+label
+loading
+chips
+chip
+chip_hover
+chip_active
}
FollowUpChips --> Styles : "applies"
```

**Diagram sources**
- [FollowUpChips.tsx](file://src/components/FollowUpChips.tsx#L1-L40)
- [followups.css](file://src/styles/followups.css#L1-L52)

**Section sources**
- [FollowUpChips.tsx](file://src/components/FollowUpChips.tsx#L1-L40)
- [followups.css](file://src/styles/followups.css#L1-L52)

### Integration with AI Response System and Timing
- Auto-generation after answer: The app monitors answerHistory and, upon detecting a recent answer, calls generateFollowUps with the associated question and answer text.
- Session integration: Adds the last answer to the active session during follow-up generation.
- OCR-triggered explanations: When OCR extracts text, the app clears follow-ups, constructs an explanatory question, and generates an AI answer, then clears OCR state.

```mermaid
sequenceDiagram
participant App as "App.tsx"
participant AI as "useAIResponse.ts"
participant FU as "useFollowUps.ts"
App->>AI : "Monitor answerHistory"
AI-->>App : "New answer appended"
App->>FU : "generateFollowUps(lastAnswer.questionText, lastAnswer.answerText)"
FU-->>App : "Follow-ups rendered"
App->>App : "Add answer to session"
```

**Diagram sources**
- [App.tsx](file://src/App.tsx#L115-L126)
- [useAIResponse.ts](file://src/hooks/useAIResponse.ts#L10-L34)
- [useFollowUps.ts](file://src/hooks/useFollowUps.ts#L36-L41)

**Section sources**
- [App.tsx](file://src/App.tsx#L103-L137)
- [useAIResponse.ts](file://src/hooks/useAIResponse.ts#L10-L34)
- [useFollowUps.ts](file://src/hooks/useFollowUps.ts#L16-L34)

### Examples of Follow-up Patterns and Categories
- Role-specific: Tailored to the job title and requirements when context is available.
- Behavioral: Suggests scenario-based questions aligned with STAR method cues.
- Technical depth: Asks for elaboration on specific tools, frameworks, or projects from the resume.
- Situational judgment: Proposes hypotheticals relevant to the domain.
- Cross-cutting: Requests clarification or trade-off discussions.

These patterns emerge from the prompt’s instruction to produce three specific, relevant questions and the inclusion of context such as job title and resume skills.

**Section sources**
- [prompt-templates.ts](file://electron/utils/prompt-templates.ts#L124-L138)
- [context-manager.ts](file://electron/services/context-manager.ts#L187-L244)

### User Interaction Flows
- Automatic: After a recent AI answer, follow-ups appear without user action.
- Click-to-ask: Selecting a chip clears current follow-ups and starts a new AI answer with the chosen question.
- Clearing: The hook exposes clearFollowUps to reset state.

```mermaid
sequenceDiagram
participant User as "User"
participant Chips as "FollowUpChips.tsx"
participant App as "App.tsx"
participant FU as "useFollowUps.ts"
participant AI as "useAIResponse.ts"
User->>Chips : "Click a chip"
Chips->>App : "onSelect(question)"
App->>FU : "clearFollowUps()"
App->>AI : "generateAnswer(question)"
AI-->>App : "Answer appears"
```

**Diagram sources**
- [FollowUpChips.tsx](file://src/components/FollowUpChips.tsx#L26-L35)
- [App.tsx](file://src/App.tsx#L139-L142)
- [useFollowUps.ts](file://src/hooks/useFollowUps.ts#L43-L46)
- [useAIResponse.ts](file://src/hooks/useAIResponse.ts#L36-L47)

**Section sources**
- [App.tsx](file://src/App.tsx#L139-L142)
- [useFollowUps.ts](file://src/hooks/useFollowUps.ts#L43-L46)
- [useAIResponse.ts](file://src/hooks/useAIResponse.ts#L36-L47)

### Question Quality Assessment and Relevance Scoring
- Prompt constraints: The template requires exactly three numbered questions and emphasizes specificity and relevance to the conversation.
- Context leverage: Including resume and job description improves relevance by anchoring suggestions to concrete facts.
- Language consistency: Ensures coherent follow-ups by instructing the model to respond in the selected language.
- Post-processing limit: Restricting to three items reduces cognitive load and focuses attention.

Note: There is no explicit numeric scoring in the current implementation; relevance is derived from prompt design and context.

**Section sources**
- [prompt-templates.ts](file://electron/utils/prompt-templates.ts#L135-L138)
- [gemini-service.ts](file://electron/services/gemini-service.ts#L196-L198)

### Customization Options for Different Interview Types
- Role focus: When a job description is present, the prompt references the position to tailor follow-ups.
- Language selection: The system supports multiple languages; the prompt includes a language-specific instruction.
- Content scope: Resume context enriches suggestions with domain-relevant experiences and skills.

**Section sources**
- [prompt-templates.ts](file://electron/utils/prompt-templates.ts#L18-L23)
- [prompt-templates.ts](file://electron/utils/prompt-templates.ts#L130-L132)
- [context-manager.ts](file://electron/services/context-manager.ts#L246-L251)

## Dependency Analysis
The system exhibits clear separation of concerns:
- Renderer depends on hooks and components for UI and state.
- Hooks depend on the Electron API bridge for IPC.
- Main process registers IPC handlers and delegates to services.
- Services depend on templates and context manager.
- No circular dependencies were observed among the analyzed modules.

```mermaid
graph LR
UI["App.tsx"] --> H1["useAIResponse.ts"]
UI --> H2["useFollowUps.ts"]
UI --> C1["FollowUpChips.tsx"]
H2 --> P1["preload.ts"]
H1 --> P1
P1 --> M1["main.ts"]
M1 --> S1["gemini-service.ts"]
S1 --> T1["prompt-templates.ts"]
S1 --> CM["context-manager.ts"]
```

**Diagram sources**
- [App.tsx](file://src/App.tsx#L1-L259)
- [useAIResponse.ts](file://src/hooks/useAIResponse.ts#L1-L68)
- [useFollowUps.ts](file://src/hooks/useFollowUps.ts#L1-L56)
- [FollowUpChips.tsx](file://src/components/FollowUpChips.tsx#L1-L40)
- [preload.ts](file://electron/preload.ts#L1-L130)
- [main.ts](file://electron/main.ts#L124-L335)
- [gemini-service.ts](file://electron/services/gemini-service.ts#L162-L201)
- [prompt-templates.ts](file://electron/utils/prompt-templates.ts#L113-L141)
- [context-manager.ts](file://electron/services/context-manager.ts#L51-L268)

**Section sources**
- [App.tsx](file://src/App.tsx#L1-L259)
- [preload.ts](file://electron/preload.ts#L1-L130)
- [main.ts](file://electron/main.ts#L124-L335)
- [gemini-service.ts](file://electron/services/gemini-service.ts#L162-L201)
- [prompt-templates.ts](file://electron/utils/prompt-templates.ts#L113-L141)
- [context-manager.ts](file://electron/services/context-manager.ts#L51-L268)

## Performance Considerations
- Prompt construction cost: Minimal overhead; string concatenation and context retrieval.
- Model call latency: Dominant factor; batching or caching is not implemented in the current design.
- Parsing cost: Linear in number of lines; bounded by small output size.
- UI updates: Efficient due to immutable arrays and React reconciliation.
- Debouncing: The app avoids redundant generation by checking timestamps for recent answers and clearing follow-ups before new generations.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
- API key missing: The service sends an error event when the API key is not configured; ensure settings are valid before generating follow-ups.
- Empty or malformed output: The parser expects numbered lists; if the model does not adhere to the format, no questions are returned.
- Listener cleanup: Hooks remove listeners on unmount; ensure components are not prematurely unmounted if expecting results.
- Language mismatch: Verify the selected language setting aligns with the prompt instruction.

**Section sources**
- [gemini-service.ts](file://electron/services/gemini-service.ts#L170-L178)
- [gemini-service.ts](file://electron/services/gemini-service.ts#L200-L201)
- [useFollowUps.ts](file://src/hooks/useFollowUps.ts#L31-L33)
- [preload.ts](file://electron/preload.ts#L79-L82)

## Conclusion
The follow-up question generation system integrates tightly with the AI response pipeline to deliver contextual, numbered suggestions. It leverages structured prompts, context-awareness, and a robust parsing strategy to present concise, relevant follow-ups. The UI is responsive and customizable through language and context settings, enabling tailored experiences across interview types.