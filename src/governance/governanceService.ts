import { GeminiAnalysisResult } from "../types/analysis";
import { GovernanceResult, GovernanceViolation } from "../types/analysis";

export class GovernanceService {
  evaluate(results: GeminiAnalysisResult[]): GovernanceResult {
    const violations = results.flatMap((result) => this.findViolations(result));

    return {
      passed: violations.length === 0,
      violations
    };
  }

  private findViolations(result: GeminiAnalysisResult): GovernanceViolation[] {
    const violations: GovernanceViolation[] = [];

    if (result.riskLevel === "HIGH") {
      violations.push({
        developer: result.developer,
        reason: "Risk level is HIGH."
      });
    }

    if (result.securityFindings.length > 0) {
      violations.push({
        developer: result.developer,
        reason: `Security findings reported: ${result.securityFindings.join("; ")}`
      });
    }

    return violations;
  }
}
