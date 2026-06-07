# AI-Powered Engineering Governance Platform

Engineering Intelligence Platform for engineering leads and managers.

The original Phase 1 MVP remains intact: daily developer activity is aggregated from git, optimized for token usage, analyzed by an LLM, written to a markdown report, and enforced through a governance gate.

This version extends the MVP with team health scoring, multi-LLM provider support, optional Notion publishing, weekly trends, monthly developer growth metrics, PR review mode, pre-AI security scanning, and a structured dashboard data layer.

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
LLM Analysis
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
├── aggregator/    # Daily git activity and pull request diff aggregation
├── ai/            # LLM provider strategy implementations
├── dashboard/     # Structured data snapshots for future UI/API consumers
├── github/        # GitHub PR comment integration
├── governance/    # Pass/fail policy checks
├── intelligence/  # Team health, weekly trends, and developer growth metrics
├── notion/        # Optional Notion daily page publishing
├── optimizer/     # Token optimization before LLM analysis
├── reports/       # Markdown report generation
├── security/      # Pre-AI secret and credential scanning
├── types/         # Shared TypeScript contracts
├── index.ts       # Daily analysis entrypoint
└── prReview.ts    # Pull request review entrypoint
```

## Features

### Daily Engineering Intelligence

- Aggregates commits from the last 24 hours.
- Groups activity by developer.
- Extracts commit messages and diffs.
- Optimizes diffs before LLM submission.
- Runs pre-AI credential and secret scanning.
- Analyzes each developer with the configured LLM provider.
- Generates `reports/YYYY-MM-DD.md`.
- Writes dashboard-ready JSON snapshots to `dashboard-data/YYYY-MM-DD.json` and `dashboard-data/latest.json`.

### Team Health Score

The team health scoring engine combines:

- Average quality score
- Security findings
- Active developers
- Technical debt warnings

Output shape:

```json
{
  "teamHealthScore": 0
}
```

The detailed score is displayed in markdown reports and dashboard snapshots.

### Multi-LLM Provider Support

The AI layer uses a strategy pattern. Set `LLM_PROVIDER` to:

- `gemini`
- `openai`
- `anthropic`

This project is configured to default to `openai` in GitHub Actions. Locally, the provider is also auto-detected when `OPENAI_API_KEY` is present.

### Notion Integration

When configured, the daily workflow creates a Notion page containing:

- Team health score
- Developer summaries
- Security findings
- Mentorship tips
- Technical debt warnings

### Weekly Trend Analysis

Daily dashboard snapshots power:

- Weekly quality trend
- Weekly security trend
- Weekly team health trend

Trend output uses:

```json
{
  "week": "YYYY-MM-DD",
  "avgScore": "0.0",
  "trend": "UP"
}
```

### Developer Growth Metrics

Monthly insights include:

- Most improved developer
- Highest quality score
- Most active contributor

### Pull Request Review Mode

`.github/workflows/pr-governance.yml` runs on pull requests. It:

- Analyzes changed files.
- Runs pre-AI security scanning.
- Generates an AI review and risk assessment.
- Posts results as a PR comment.
- Fails when high risk or security findings are detected.

### Advanced Security Detection

Before any LLM request, raw diffs are scanned for:

- API keys
- JWT secrets
- AWS credentials
- Hardcoded passwords

If findings are detected, the pipeline fails before AI analysis.

### Dashboard Data Layer

No UI is included yet. The backend data layer creates JSON models for future:

- React dashboard
- Engineering manager portal
- Team analytics view

## Setup

Install dependencies:

```bash
npm ci
```

Build TypeScript:

```bash
npm run build
```

Create a local env file from the safe template:

```bash
cp .env.example .env
```

Then edit `.env` locally and set:

```text
LLM_PROVIDER=openai
OPENAI_API_KEY=your-openai-api-key
```

Do not commit `.env`. Real env files are ignored by git.

## Environment Variables

| Name | Required | Description |
| --- | --- | --- |
| `LLM_PROVIDER` | No | LLM provider strategy. GitHub Actions defaults to `openai`; local runs auto-detect `OPENAI_API_KEY` when present. Supported values: `gemini`, `openai`, `anthropic`. |
| `GEMINI_API_KEY` | When `LLM_PROVIDER=gemini` and commits or PR changes are analyzed | Gemini API key. |
| `OPENAI_API_KEY` | When `LLM_PROVIDER=openai` | OpenAI API key. This is the preferred setup for this repository. |
| `OPENAI_MODEL` | No | Optional OpenAI model override. |
| `ANTHROPIC_API_KEY` | When `LLM_PROVIDER=anthropic` | Anthropic API key. |
| `ANTHROPIC_MODEL` | No | Optional Anthropic model override. |
| `NOTION_API_KEY` | No | Enables Notion daily page creation when paired with `NOTION_DATABASE_ID`. |
| `NOTION_DATABASE_ID` | No | Target Notion database for daily pages. |
| `NOTION_TITLE_PROPERTY` | No | Title property name for the Notion database. Defaults to `Name`. |
| `GITHUB_TOKEN` | PR workflow only | Token used by GitHub Actions to post PR comments. |

If there are no commits in the last 24 hours, the local command can generate an empty report without calling an LLM.

## Running Locally

The analysis reads git history from the current repository. Make sure your local checkout has the commit history you want to analyze.

```bash
npm run build
LLM_PROVIDER=openai OPENAI_API_KEY=your-openai-api-key npm run analyze
```

Generated outputs:

```text
reports/YYYY-MM-DD.md
dashboard-data/YYYY-MM-DD.json
dashboard-data/latest.json
```

Run PR review mode locally against the latest commit range:

```bash
npm run build
LLM_PROVIDER=openai OPENAI_API_KEY=your-openai-api-key npm run pr:review
```

## Running Through GitHub Actions

The workflow is defined at:

```text
.github/workflows/engineering-governance.yml
```

It runs on:

- `workflow_dispatch`
- A nightly cron schedule

Recommended repository variables:

```text
LLM_PROVIDER
OPENAI_MODEL
ANTHROPIC_MODEL
NOTION_TITLE_PROPERTY
```

Configure the relevant provider secret:

```text
GEMINI_API_KEY
OPENAI_API_KEY
ANTHROPIC_API_KEY
```

Optional Notion secrets:

```text
NOTION_API_KEY
NOTION_DATABASE_ID
```

The workflow:

1. Checks out full git history.
2. Installs Node.js dependencies.
3. Builds TypeScript.
4. Runs pre-AI security scanning.
5. Runs daily engineering governance analysis.
6. Generates report and dashboard data.
7. Optionally creates a Notion daily page.
8. Uploads markdown and dashboard JSON artifacts.

## Running PR Governance Through GitHub Actions

The workflow is defined at:

```text
.github/workflows/pr-governance.yml
```

It runs when a pull request is opened, synchronized, or reopened.

The workflow:

1. Checks out full git history.
2. Installs Node.js dependencies.
3. Builds TypeScript.
4. Scans the PR diff for secrets before AI analysis.
5. Uses the configured LLM provider to generate review output.
6. Posts a PR comment.
7. Fails the check for high risk or security findings.

## Governance Policy

The daily pipeline fails with `process.exit(1)` when:

- Pre-AI security scanning detects a credential or secret.
- The configured LLM returns `riskLevel` equal to `HIGH`.
- The configured LLM returns one or more `securityFindings`.

Otherwise, the workflow passes and the generated markdown report is available as a workflow artifact.

PR governance follows the same security and risk policy and posts its result as a PR comment.
