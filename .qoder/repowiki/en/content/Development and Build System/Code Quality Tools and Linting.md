# Code Quality Tools and Linting

<cite>
**Referenced Files in This Document**
- [eslint.config.js](file://eslint.config.js)
- [package.json](file://package.json)
- [tsconfig.json](file://tsconfig.json)
- [tsconfig.node.json](file://tsconfig.node.json)
- [vite.config.ts](file://vite.config.ts)
- [vitest.config.ts](file://vitest.config.ts)
- [electron-builder.yml](file://electron-builder.yml)
- [src/test/setup.ts](file://src/test/setup.ts)
- [src/test/validation.test.ts](file://src/test/validation.test.ts)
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
This document explains the code quality tooling and linting configuration for the project. It covers the ESLint setup, TypeScript-specific linting rules, automated checks via npm scripts, and how these integrate with development workflows. It also outlines testing configuration, coverage reporting, and practical guidance for maintaining code quality, resolving conflicts, and optimizing performance in large codebases.

## Project Structure
The project uses a modern frontend stack with React and TypeScript, built with Vite, and packaged with Electron. Code quality is enforced through ESLint and TypeScript compiler options, while Vitest provides unit and integration testing with coverage.

```mermaid
graph TB
subgraph "Build and Tooling"
ESL["ESLint Config<br/>eslint.config.js"]
TS["TypeScript Config<br/>tsconfig.json"]
TSN["Node TS Config<br/>tsconfig.node.json"]
VITE["Vite Config<br/>vite.config.ts"]
VITEST["Vitest Config<br/>vitest.config.ts"]
PKG["Package Scripts<br/>package.json"]
end
subgraph "Application"
SRC["React + TSX<br/>src/"]
ELEC["Electron TS<br/>electron/"]
end
subgraph "Packaging"
EB["Electron Builder<br/>electron-builder.yml"]
end
ESL --> PKG
TS --> PKG
TSN --> PKG
VITE --> PKG
VITEST --> PKG
PKG --> SRC
PKG --> ELEC
PKG --> EB
```

**Diagram sources**
- [eslint.config.js](file://eslint.config.js#L1-L57)
- [package.json](file://package.json#L1-L69)
- [tsconfig.json](file://tsconfig.json#L1-L24)
- [tsconfig.node.json](file://tsconfig.node.json#L1-L20)
- [vite.config.ts](file://vite.config.ts#L1-L20)
- [vitest.config.ts](file://vitest.config.ts#L1-L25)
- [electron-builder.yml](file://electron-builder.yml#L1-L119)

**Section sources**
- [package.json](file://package.json#L1-L69)
- [eslint.config.js](file://eslint.config.js#L1-L57)
- [tsconfig.json](file://tsconfig.json#L1-L24)
- [tsconfig.node.json](file://tsconfig.node.json#L1-L20)
- [vite.config.ts](file://vite.config.ts#L1-L20)
- [vitest.config.ts](file://vitest.config.ts#L1-L25)
- [electron-builder.yml](file://electron-builder.yml#L1-L119)

## Core Components
- ESLint configuration defines TypeScript/TSX linting rules, parser options, and global browser/Electron globals. It disables automatic fixes by default and enforces warnings for unused variables and explicit any usage.
- TypeScript configurations enable strictness, unused checks, and JSX transform for React.
- Vite configuration sets up the React plugin, output directory, and Electron-aware asset paths.
- Vitest configuration enables jsdom environment, global setup, coverage reporting, and exclusion patterns aligned with distribution artifacts.
- Package scripts expose linting, type checking, building, testing, and packaging commands.

**Section sources**
- [eslint.config.js](file://eslint.config.js#L1-L57)
- [package.json](file://package.json#L8-L31)
- [tsconfig.json](file://tsconfig.json#L2-L22)
- [tsconfig.node.json](file://tsconfig.node.json#L2-L18)
- [vite.config.ts](file://vite.config.ts#L4-L19)
- [vitest.config.ts](file://vitest.config.ts#L4-L24)

## Architecture Overview
The code quality pipeline integrates linting, type checking, and testing into developer workflows and builds.

```mermaid
sequenceDiagram
participant Dev as "Developer"
participant NPM as "npm Scripts<br/>package.json"
participant ESL as "ESLint<br/>eslint.config.js"
participant TSC as "TypeScript Compiler<br/>tsconfig.json"
participant VIT as "Vitest<br/>vitest.config.ts"
Dev->>NPM : Run "npm run lint"
NPM->>ESL : Execute ESLint on project files
ESL-->>NPM : Report issues and warnings
Dev->>NPM : Run "npm run type-check"
NPM->>TSC : Run type-check for web and node configs
TSC-->>NPM : Report type errors
Dev->>NPM : Run "npm run test"
NPM->>VIT : Execute unit tests with jsdom
VIT-->>NPM : Report results and coverage
```

**Diagram sources**
- [package.json](file://package.json#L8-L31)
- [eslint.config.js](file://eslint.config.js#L5-L56)
- [tsconfig.json](file://tsconfig.json#L1-L24)
- [tsconfig.node.json](file://tsconfig.node.json#L1-L20)
- [vitest.config.ts](file://vitest.config.ts#L4-L24)

## Detailed Component Analysis

### ESLint Configuration
- Files targeted: TypeScript and TSX files under the project tree.
- Parser: TypeScript ESLint parser.
- Language options: Latest ECMAScript, ES modules, JSX enabled.
- Globals: Browser and Node/Electron globals declared as readonly to avoid false positives.
- Plugins: @typescript-eslint plugin enabled.
- Rules:
  - Unused variables: Warn with underscore prefix ignore patterns for args and vars.
  - Explicit any: Warn.
  - Prefer const: Error.
  - No var: Error.
- Ignores: Distribution folders, release artifacts, node_modules, and config files.

```mermaid
flowchart TD
Start(["ESLint Run"]) --> Files["Scan TS/TSX files"]
Files --> Parse["Parse with TypeScript ESLint Parser"]
Parse --> ApplyRules["Apply Rules:<br/>unused-vars, no-explicit-any,<br/>prefer-const, no-var"]
ApplyRules --> Globals["Apply Global Declarations"]
Globals --> Report["Report Issues and Warnings"]
Report --> End(["Exit"])
```

**Diagram sources**
- [eslint.config.js](file://eslint.config.js#L5-L56)

**Section sources**
- [eslint.config.js](file://eslint.config.js#L1-L57)

### TypeScript Configuration
- Web app (tsconfig.json):
  - Strict mode enabled.
  - Unused locals and parameters flagged as errors.
  - JSX transform set to React with automatic runtime.
  - Bundler module resolution for Vite.
- Electron app (tsconfig.node.json):
  - CommonJS target and module resolution.
  - Strictness and unused checks enabled.
  - Output directory for compiled Electron code.

```mermaid
flowchart TD
A["tsconfig.json (Web)"] --> Strict["Strict Mode"]
A --> Unused["Unused Locals/Params Errors"]
A --> JSX["React JSX Transform"]
A --> ModRes["Bundler Module Resolution"]
B["tsconfig.node.json (Electron)"] --> CJS["CommonJS Target"]
B --> Strict2["Strict Mode"]
B --> Unused2["Unused Locals/Params Errors"]
B --> OutDir["Output Directory for Electron"]
```

**Diagram sources**
- [tsconfig.json](file://tsconfig.json#L2-L22)
- [tsconfig.node.json](file://tsconfig.node.json#L2-L18)

**Section sources**
- [tsconfig.json](file://tsconfig.json#L1-L24)
- [tsconfig.node.json](file://tsconfig.node.json#L1-L20)

### Testing and Coverage
- Environment: jsdom via Vitest.
- Setup: Global mock for Electron APIs injected into window.
- Coverage: Provider v8, reporters text, json, html; exclusions align with distribution and config files.
- Test discovery: Includes all TS/JS files under src with test/spec suffixes.

```mermaid
sequenceDiagram
participant Dev as "Developer"
participant VIT as "Vitest"
participant SETUP as "Test Setup<br/>setup.ts"
participant TEST as "Unit Tests<br/>validation.test.ts"
Dev->>VIT : Run tests
VIT->>SETUP : Load global setup
SETUP-->>VIT : Inject window.electronAPI mock
VIT->>TEST : Execute tests
TEST-->>VIT : Assertions pass/fail
VIT-->>Dev : Report coverage and results
```

**Diagram sources**
- [vitest.config.ts](file://vitest.config.ts#L4-L24)
- [src/test/setup.ts](file://src/test/setup.ts#L1-L34)
- [src/test/validation.test.ts](file://src/test/validation.test.ts#L1-L71)

**Section sources**
- [vitest.config.ts](file://vitest.config.ts#L1-L25)
- [src/test/setup.ts](file://src/test/setup.ts#L1-L34)
- [src/test/validation.test.ts](file://src/test/validation.test.ts#L1-L71)

### Packaging and Distribution
- Electron Builder configuration controls inclusion/exclusion of files, ASAR packaging, unpacking of native modules, and platform-specific targets.
- Build artifacts are excluded from linting and tests to reduce noise and improve performance.

```mermaid
flowchart TD
Build["Build Artifacts<br/>dist, dist-electron, release"] --> EB["Electron Builder Config"]
EB --> Include["Include: dist/**, dist-electron/**, package.json"]
EB --> Exclude["Exclude: node_modules/**/*.ts, test/**, *.map"]
EB --> ASAR["ASAR Packaging Enabled"]
EB --> Unpack["Unpack Native Modules and tesseract.js"]
```

**Diagram sources**
- [electron-builder.yml](file://electron-builder.yml#L14-L35)

**Section sources**
- [electron-builder.yml](file://electron-builder.yml#L1-L119)

## Dependency Analysis
- ESLint depends on the TypeScript ESLint plugin and parser.
- TypeScript compiler options are shared across web and Electron configurations.
- Vite and Vitest configurations rely on React plugin and jsdom environment respectively.
- Package scripts orchestrate linting, type checking, testing, and packaging.

```mermaid
graph LR
ESL["ESLint<br/>eslint.config.js"] --> TSESP["@typescript-eslint/*"]
ESL --> TSParser["@typescript-eslint/parser"]
TSC["tsconfig.json"] --> Web["Web App"]
TSN["tsconfig.node.json"] --> Electron["Electron App"]
VITE["vite.config.ts"] --> Web
VITEST["vitest.config.ts"] --> Web
PKG["package.json Scripts"] --> ESL
PKG --> TSC
PKG --> VITEST
PKG --> EB["electron-builder.yml"]
```

**Diagram sources**
- [eslint.config.js](file://eslint.config.js#L1-L57)
- [tsconfig.json](file://tsconfig.json#L1-L24)
- [tsconfig.node.json](file://tsconfig.node.json#L1-L20)
- [vite.config.ts](file://vite.config.ts#L1-L20)
- [vitest.config.ts](file://vitest.config.ts#L1-L25)
- [package.json](file://package.json#L8-L31)
- [electron-builder.yml](file://electron-builder.yml#L1-L119)

**Section sources**
- [eslint.config.js](file://eslint.config.js#L1-L57)
- [package.json](file://package.json#L8-L31)

## Performance Considerations
- Ignore patterns: ESLint ignores distribution, Electron build, release, and config files to minimize scan time.
- TypeScript strictness: Enables early detection of issues but may increase compilation time; keep incremental builds and bundler module resolution for fast iteration.
- Vitest coverage: Excludes distribution and config files to reduce overhead.
- Electron Builder: Excludes unnecessary files and unpacks only required native modules to optimize packaging size and startup.

Practical tips:
- Use ESLint’s max warnings to prevent accumulation of low-priority issues.
- Keep TypeScript strictness for correctness; consider incremental builds in watch mode.
- Limit test coverage to relevant files to speed up CI runs.
- Exclude generated or vendored code from linting and testing.

**Section sources**
- [eslint.config.js](file://eslint.config.js#L48-L56)
- [vitest.config.ts](file://vitest.config.ts#L15-L22)
- [electron-builder.yml](file://electron-builder.yml#L14-L22)

## Troubleshooting Guide
Common issues and resolutions:
- ESLint errors on browser/Electron globals:
  - Ensure globals are declared as readonly in ESLint config to avoid false positives.
- Unused variable warnings with underscore prefixes:
  - Configure ignore patterns for args/vars that intentionally start with underscore.
- Type errors after adding new dependencies:
  - Run type-check scripts to catch missing types or incorrect usage.
- Test failures due to missing mocks:
  - Verify global setup injects required mocks into window for Electron APIs.
- Slow linting in large projects:
  - Confirm ignore patterns exclude distribution and config files; adjust ESLint extensions to limit scanning to TS/TSX files.

**Section sources**
- [eslint.config.js](file://eslint.config.js#L18-L41)
- [package.json](file://package.json#L20-L22)
- [src/test/setup.ts](file://src/test/setup.ts#L29-L33)

## Conclusion
The project employs a robust, layered approach to code quality: ESLint for static analysis, TypeScript for strong typing, Vitest for testing and coverage, and Electron Builder for packaging. By leveraging ignore patterns, strict compiler options, and targeted scripts, the team can maintain high standards while keeping development and CI efficient.

## Appendices

### Quick Reference: Commands and Behaviors
- Lint: Runs ESLint across the project with reporting for unused directives and zero max warnings.
- Fix: Applies automatic fixes for TS/TSX files.
- Type check: Validates both web and Electron TypeScript configurations.
- Test: Executes unit tests with jsdom and global setup.
- Coverage: Generates coverage reports with v8 provider and multiple formats.
- Build: Compiles TypeScript for Electron and bundles the web app with Vite.
- Package: Packages the app with Electron Builder, excluding unnecessary files.

**Section sources**
- [package.json](file://package.json#L8-L31)
- [vitest.config.ts](file://vitest.config.ts#L12-L22)