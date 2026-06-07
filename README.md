# AI-Powered CI/CD Governance

Phase 1 MVP for an AI-powered engineering governance platform.

Developer pushes are analyzed by GitHub Actions, grouped by developer, optimized for token usage, reviewed by Gemini, written to a markdown report, and enforced through a governance gate.

## Architecture

```text
Developer Pushes Code
↓
GitHub Repository
↓
GitHub Actions
↓
Daily Commit Aggregator
↓
Token Optimization Engine
↓
Gemini Analysis
↓
Markdown Report
↓
Governance Check
↓
Pass / Fail Pipeline
```

## Project Structure

```text
src/
├── aggregator/   # Reads git history and groups daily activity by developer
├── optimizer/    # Removes ignored files, comments, blank lines, and duplicate whitespace
├── ai/           # Gemini API integration
├── governance/   # Pass/fail policy checks
├── reports/      # Markdown report generation
├── types/        # Shared TypeScript contracts
└── index.ts      # CLI entrypoint used by GitHub Actions
```

## Setup

Install dependencies:

```bash
npm ci
```

Build TypeScript:

```bash
npm run build
```

## Environment Variables

| Name | Required | Description |
| --- | --- | --- |
| `GEMINI_API_KEY` | Yes, when commits are analyzed | API key used by the Gemini analysis service. |

If there are no commits in the last 24 hours, the local command can generate an empty report without calling Gemini.

## Running Locally

The analysis reads git history from the current repository. Make sure your local checkout has the commit history you want to analyze.

```bash
npm run build
GEMINI_API_KEY=your-api-key npm run analyze
```

The report is written to:

```text
reports/YYYY-MM-DD.md
```

## Running Through GitHub Actions

The workflow is defined at:

```text
.github/workflows/engineering-governance.yml
```

It runs on:

- `workflow_dispatch`
- A nightly cron schedule

Required repository secret:

```text
GEMINI_API_KEY
```

The workflow:

1. Checks out full git history.
2. Installs Node.js dependencies.
3. Builds TypeScript.
4. Runs the daily engineering governance analysis.
5. Uploads the markdown report as an artifact.

## Governance Policy

The pipeline fails with `process.exit(1)` when Gemini returns either:

- `riskLevel` equal to `HIGH`
- One or more `securityFindings`

Otherwise, the workflow passes and the generated markdown report is available as a workflow artifact.
