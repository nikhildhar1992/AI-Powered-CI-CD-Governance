import { GeminiAnalysisResult, RiskLevel } from "../types/analysis";
import { PullRequestReviewResult } from "../types/pullRequest";

const VALID_RISK_LEVELS = new Set<RiskLevel>(["LOW", "MEDIUM", "HIGH"]);

export function stripCodeFence(text: string): string {
  return text
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
}

export function validateDeveloperAnalysis(value: unknown, fallbackDeveloper: string): GeminiAnalysisResult {
  const record = requireRecord(value, "LLM returned a non-object developer analysis response.");
  const riskLevel = parseRiskLevel(record.riskLevel);
  const qualityScore = Number(record.qualityScore);

  if (!Number.isFinite(qualityScore)) {
    throw new Error("LLM returned an invalid qualityScore.");
  }

  return {
    developer: String(record.developer || fallbackDeveloper),
    summary: String(record.summary ?? ""),
    qualityScore: Math.max(0, Math.min(100, Math.round(qualityScore))),
    riskLevel,
    securityFindings: toStringArray(record.securityFindings),
    mentorshipTip: String(record.mentorshipTip ?? ""),
    technicalDebtWarnings: toStringArray(record.technicalDebtWarnings)
  };
}

export function validatePullRequestReview(value: unknown): PullRequestReviewResult {
  const record = requireRecord(value, "LLM returned a non-object pull request review response.");

  return {
    summary: String(record.summary ?? ""),
    riskLevel: parseRiskLevel(record.riskLevel),
    riskAssessment: String(record.riskAssessment ?? ""),
    reviewComments: toStringArray(record.reviewComments),
    securityFindings: toStringArray(record.securityFindings)
  };
}

export function parseJsonResponse(text: string): unknown {
  return JSON.parse(stripCodeFence(text));
}

function parseRiskLevel(value: unknown): RiskLevel {
  const riskLevel = String(value ?? "").toUpperCase();

  if (!VALID_RISK_LEVELS.has(riskLevel as RiskLevel)) {
    throw new Error(`LLM returned an invalid riskLevel: ${String(value)}`);
  }

  return riskLevel as RiskLevel;
}

function toStringArray(value: unknown): string[] {
  return Array.isArray(value)
    ? value.map((item) => String(item)).filter(Boolean)
    : [];
}

function requireRecord(value: unknown, errorMessage: string): Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new Error(errorMessage);
  }

  return value as Record<string, unknown>;
}
