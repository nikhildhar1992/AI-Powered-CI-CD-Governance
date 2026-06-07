import { GeminiAnalysisResult } from "../types/analysis";
import { TeamHealthScore } from "../types/intelligence";

export class TeamHealthScoringEngine {
  calculate(analyses: GeminiAnalysisResult[], activeDevelopers: number, additionalSecurityFindingCount = 0): TeamHealthScore {
    const averageQualityScore = this.averageQualityScore(analyses);
    const securityFindingCount = analyses.reduce((count, analysis) => count + analysis.securityFindings.length, additionalSecurityFindingCount);
    const technicalDebtWarningCount = analyses.reduce((count, analysis) => count + analysis.technicalDebtWarnings.length, 0);
    const activityBonus = Math.min(activeDevelopers * 2, 10);
    const securityPenalty = securityFindingCount * 15;
    const technicalDebtPenalty = technicalDebtWarningCount * 5;
    const teamHealthScore = this.clampScore(averageQualityScore + activityBonus - securityPenalty - technicalDebtPenalty);

    return {
      teamHealthScore,
      averageQualityScore,
      activeDevelopers,
      securityFindingCount,
      technicalDebtWarningCount
    };
  }

  private averageQualityScore(analyses: GeminiAnalysisResult[]): number {
    if (analyses.length === 0) {
      return 0;
    }

    const total = analyses.reduce((sum, analysis) => sum + analysis.qualityScore, 0);
    return Number((total / analyses.length).toFixed(1));
  }

  private clampScore(score: number): number {
    return Math.max(0, Math.min(100, Math.round(score)));
  }
}
