export type RiskLevel = "LOW" | "MEDIUM" | "HIGH";

export interface GeminiAnalysisResult {
  developer: string;
  summary: string;
  qualityScore: number;
  riskLevel: RiskLevel;
  securityFindings: string[];
  mentorshipTip: string;
  technicalDebtWarnings: string[];
}

export interface GovernanceViolation {
  developer: string;
  reason: string;
}

export interface GovernanceResult {
  passed: boolean;
  violations: GovernanceViolation[];
}
