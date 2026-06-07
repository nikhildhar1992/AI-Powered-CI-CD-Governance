export type SecurityFindingSeverity = "HIGH" | "CRITICAL";

export interface PreAiSecurityFinding {
  type: string;
  severity: SecurityFindingSeverity;
  description: string;
  developer?: string;
  line?: string;
}

export interface PreAiSecurityScanResult {
  passed: boolean;
  findings: PreAiSecurityFinding[];
}
