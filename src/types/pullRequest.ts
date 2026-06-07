import { RiskLevel } from "./analysis";
import { PreAiSecurityFinding } from "./security";

export interface PullRequestChangeSet {
  title: string;
  author: string;
  changedFiles: string[];
  diff: string;
}

export interface PullRequestReviewResult {
  summary: string;
  riskLevel: RiskLevel;
  riskAssessment: string;
  reviewComments: string[];
  securityFindings: string[];
}

export interface PullRequestGovernanceResult {
  review: PullRequestReviewResult | null;
  preAiSecurityFindings: PreAiSecurityFinding[];
}
