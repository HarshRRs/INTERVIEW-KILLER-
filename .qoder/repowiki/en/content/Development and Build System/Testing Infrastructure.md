# Testing Infrastructure

<cite>
**Referenced Files in This Document**
- [vitest.config.ts](file://vitest.config.ts)
- [setup.ts](file://src/test/setup.ts)
- [validation.test.ts](file://src/test/validation.test.ts)
- [validation.ts](file://electron/utils/validation.ts)
- [package.json](file://package.json)
- [vite.config.ts](file://vite.config.ts)
- [app-config.ts](file://electron/config/app-config.ts)
- [electron-builder.yml](file://electron-builder.yml)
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
This document describes the testing infrastructure for the project, focusing on unit and validation testing with Vitest, DOM and async testing patterns, mocking strategies for Electron APIs, and coverage reporting. It also outlines best practices for organizing tests, integrating with continuous integration via npm scripts, and extending the suite to include component and integration testing.

## Project Structure
The testing stack is organized around Vitest with jsdom as the test environment, a dedicated setup file for global mocks, and a small suite of unit tests validating core data processing utilities. The configuration ensures tests run efficiently, exclude unnecessary artifacts, and produce coverage reports.

```mermaid
graph TB
ViteCfg["Vite Config<br/>vite.config.ts"]
VitestCfg["Vitest Config<br/>vitest.config.ts"]
Setup["Test Setup<br/>src/test/setup.ts"]
Tests["Unit Tests<br/>src/test/validation.test.ts"]
Utils["Validation Utilities<br/>electron/utils/validation.ts"]
ViteCfg --> VitestCfg
VitestCfg --> Setup
VitestCfg --> Tests
Tests --> Utils
```

**Diagram sources**
- [vite.config.ts](file://vite.config.ts#L1-L20)
- [vitest.config.ts](file://vitest.config.ts#L1-L25)
- [setup.ts](file://src/test/setup.ts#L1-L34)
- [validation.test.ts](file://src/test/validation.test.ts#L1-L71)
- [validation.ts](file://electron/utils/validation.ts#L1-L169)

**Section sources**
- [vitest.config.ts](file://vitest.config.ts#L1-L25)
- [setup.ts](file://src/test/setup.ts#L1-L34)
- [validation.test.ts](file://src/test/validation.test.ts#L1-L71)
- [vite.config.ts](file://vite.config.ts#L1-L20)

## Core Components
- Vitest configuration
  - Enables global test APIs, sets jsdom as the test environment, loads a setup file, includes/excludes appropriate files, and configures coverage with the V8 provider and HTML/text/json reporters.
- Test setup
  - Defines a global mock for Electron’s window.electronAPI with methods for window control, audio sources, API key management, language settings, and transcript operations.
- Unit tests
  - Validates input validation utilities for API keys, session IDs, and language codes, mirroring the Electron-side validation logic and asserting expected errors and accepted values.
- Validation utilities
  - Provides robust validation functions used by IPC handlers, including error types and security checks for file paths and sizes.

**Section sources**
- [vitest.config.ts](file://vitest.config.ts#L4-L24)
- [setup.ts](file://src/test/setup.ts#L4-L33)
- [validation.test.ts](file://src/test/validation.test.ts#L8-L47)
- [validation.ts](file://electron/utils/validation.ts#L9-L169)

## Architecture Overview
The testing architecture centers on Vitest running in a jsdom environment, with a global mock for Electron APIs injected during setup. Tests import validation utilities and assert expected outcomes, while coverage is produced via the V8 provider.

```mermaid
graph TB
subgraph "Test Runtime"
Vitest["Vitest Runner"]
JSDOM["jsdom Environment"]
SetupNode["Setup File<br/>src/test/setup.ts"]
end
subgraph "Application Under Test"
ElectronAPI["window.electronAPI Mock"]
ValidationUtils["Validation Utilities<br/>electron/utils/validation.ts"]
end
subgraph "Test Suite"
UnitTests["Unit Tests<br/>src/test/validation.test.ts"]
end
Vitest --> JSDOM
JSDOM --> SetupNode
SetupNode --> ElectronAPI
UnitTests --> ValidationUtils
UnitTests --> ElectronAPI
```

**Diagram sources**
- [vitest.config.ts](file://vitest.config.ts#L6-L11)
- [setup.ts](file://src/test/setup.ts#L29-L33)
- [validation.test.ts](file://src/test/validation.test.ts#L5-L7)
- [validation.ts](file://electron/utils/validation.ts#L17-L66)

## Detailed Component Analysis

### Vitest Configuration
- Global APIs enabled for concise test syntax.
- jsdom environment simulates browser DOM APIs for DOM-related tests.
- Setup file path points to a dedicated initialization module.
- Includes all TypeScript/JavaScript test/spec files under src and excludes node_modules, dist, dist-electron, and release.
- Coverage configuration:
  - Provider: V8.
  - Reporters: text, json, html.
  - Exclusions: node_modules, test folders, type declaration files, config files, and types directories.

Best practices derived from configuration:
- Keep setup minimal and focused on global mocks.
- Exclude generated and distribution artifacts from coverage.
- Use reporters suited to CI and local workflows.

**Section sources**
- [vitest.config.ts](file://vitest.config.ts#L6-L24)

### Test Setup and Electron API Mocking
- A mock object is attached to window.electronAPI with methods for toggling windows, retrieving audio sources, managing transcripts, setting/getting API keys, language preferences, and supported languages.
- The mock is defined as writable to allow tests to override behavior if needed.
- This pattern enables unit tests to run without a real Electron runtime.

Recommended patterns:
- Centralize all Electron API mocks in the setup file.
- Add spies or overrides per-test using vi.fn() to simulate asynchronous behavior and error conditions.

**Section sources**
- [setup.ts](file://src/test/setup.ts#L4-L33)

### Validation Testing Strategy
The current suite validates:
- API key validation: rejects empty or too-short keys, accepts valid keys, and rejects invalid characters.
- Session ID validation: accepts valid IDs and rejects those with invalid characters or length limits.
- Language code validation: accepts supported codes and rejects unsupported ones.

These tests mirror the Electron-side validation logic and assert thrown errors for invalid inputs.

```mermaid
flowchart TD
Start(["Test Entry"]) --> ValidateAPIKey["Validate API Key"]
ValidateAPIKey --> EmptyKey{"Empty or Too Short?"}
EmptyKey --> |Yes| ThrowError1["Throw Validation Error"]
EmptyKey --> |No| CheckChars["Check Characters"]
CheckChars --> InvalidChars{"Invalid Characters?"}
InvalidChars --> |Yes| ThrowError2["Throw Validation Error"]
InvalidChars --> |No| AcceptKey["Accept Key"]
Start --> ValidateSessionID["Validate Session ID"]
ValidateSessionID --> CheckFormat["Check Format & Length"]
CheckFormat --> InvalidFormat{"Invalid?"}
InvalidFormat --> |Yes| ThrowError3["Throw Validation Error"]
InvalidFormat --> |No| AcceptID["Accept ID"]
Start --> ValidateLang["Validate Language Code"]
ValidateLang --> CheckSupported["Check Supported Codes"]
CheckSupported --> Unsupported{"Unsupported?"}
Unsupported --> |Yes| ThrowError4["Throw Validation Error"]
Unsupported --> |No| AcceptLang["Accept Code"]
```

**Diagram sources**
- [validation.test.ts](file://src/test/validation.test.ts#L10-L46)
- [validation.ts](file://electron/utils/validation.ts#L17-L66)

**Section sources**
- [validation.test.ts](file://src/test/validation.test.ts#L8-L47)
- [validation.ts](file://electron/utils/validation.ts#L17-L66)

### Async Testing Patterns
- The setup mocks use Promise-returning methods for asynchronous operations (e.g., getting API key status, supported languages).
- Tests can leverage Vitest’s built-in async support and vi.useFakeTimers/vi.useRealTimers for time-dependent logic if needed.
- For component testing, consider wrapping assertions in waitFor-like patterns using @testing-library-style helpers if adopted later.

**Section sources**
- [setup.ts](file://src/test/setup.ts#L13-L26)

### DOM Testing Approaches
- jsdom is configured as the test environment, enabling DOM APIs in tests.
- While the current suite focuses on pure validation utilities, DOM-related tests can be introduced by importing React testing libraries and rendering components against jsdom.

**Section sources**
- [vitest.config.ts](file://vitest.config.ts#L8-L8)

### Component Testing Approaches
- To extend testing to React components, integrate a testing library and render components within the jsdom environment.
- Use the existing setup file to mock Electron APIs for component tests that depend on window.electronAPI.

[No sources needed since this section provides general guidance]

### Continuous Integration Testing Workflows
- npm scripts expose commands for running tests, watch mode, UI, and coverage.
- The project includes Playwright for end-to-end testing, which can be integrated into CI pipelines alongside unit tests.

Recommended CI steps:
- Install dependencies.
- Run type checking and linting.
- Execute unit tests with coverage.
- Optionally run E2E tests with Playwright.

**Section sources**
- [package.json](file://package.json#L23-L27)

### Performance Testing
- Current configuration does not include performance benchmarks.
- To add performance tests:
  - Use Vitest Benchmarks for micro-benchmarks.
  - Measure validation utility performance with repeated inputs.
  - Track coverage thresholds to maintain quality.

[No sources needed since this section provides general guidance]

### Integration Testing Approaches
- Integration tests can validate interactions between Electron utilities and IPC handlers.
- Use the setup file to mock Electron APIs and simulate IPC events.
- Combine with Playwright for full-stack integration testing.

[No sources needed since this section provides general guidance]

## Dependency Analysis
The testing configuration depends on Vite for bundling and development, Vitest for test execution, jsdom for DOM simulation, and the project’s own validation utilities. The Electron builder configuration ensures that test-related artifacts are excluded from production builds.

```mermaid
graph TB
Vitest["Vitest"]
JSDOM["jsdom"]
Vite["Vite"]
Setup["Setup File"]
Tests["Unit Tests"]
Utils["Validation Utilities"]
Builder["Electron Builder"]
Vite --> Vitest
Vitest --> JSDOM
Vitest --> Setup
Setup --> Tests
Tests --> Utils
Builder --> Utils
```

**Diagram sources**
- [vitest.config.ts](file://vitest.config.ts#L1-L25)
- [setup.ts](file://src/test/setup.ts#L1-L34)
- [validation.test.ts](file://src/test/validation.test.ts#L1-L71)
- [validation.ts](file://electron/utils/validation.ts#L1-L169)
- [electron-builder.yml](file://electron-builder.yml#L14-L22)

**Section sources**
- [vitest.config.ts](file://vitest.config.ts#L1-L25)
- [electron-builder.yml](file://electron-builder.yml#L14-L22)

## Performance Considerations
- Keep the setup file lean to minimize test startup overhead.
- Use targeted mocks and avoid heavy fixtures.
- Leverage coverage exclusions to reduce noise from non-essential files.
- Consider benchmarking hot paths (e.g., validation functions) with Vitest Benchmarks.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- Missing jsdom globals: Ensure jsdom is set as the environment and that setup runs before tests.
- Unmocked Electron APIs: Verify window.electronAPI is defined in the setup file and overridden as needed per test.
- Coverage not generated: Confirm the V8 provider is selected and reporters are enabled.
- Excluded files skewing coverage: Review include/exclude patterns in the Vitest config.

**Section sources**
- [vitest.config.ts](file://vitest.config.ts#L8-L24)
- [setup.ts](file://src/test/setup.ts#L29-L33)

## Conclusion
The project’s testing infrastructure leverages Vitest with jsdom, a centralized setup for Electron API mocks, and a focused suite of validation tests. By following the outlined best practices and extending the suite with component and integration tests, teams can achieve reliable, maintainable, and efficient test coverage aligned with CI workflows.

## Appendices
- Security configuration used by validation utilities:
  - Max upload size and allowed file types are defined centrally and enforced by validators.

**Section sources**
- [app-config.ts](file://electron/config/app-config.ts#L90-L94)