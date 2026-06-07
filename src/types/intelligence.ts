import { GeminiAnalysisResult } from "./analysis";

export type TrendDirection = "UP" | "DOWN" | "FLAT";

export interface TeamHealthScore {
  teamHealthScore: number;
  averageQualityScore: number;
  activeDevelopers: number;
  securityFindingCount: number;
  technicalDebtWarningCount: number;
}

export interface WeeklyTrend {
  week: string;
  avgScore: string;
  trend: TrendDirection;
}

export interface WeeklyTrendSummary {
  quality: WeeklyTrend;
  security: WeeklyTrend;
  teamHealth: WeeklyTrend;
}

export interface DeveloperGrowthMetrics {
  mostImprovedDeveloper: string;
  highestQualityScore: {
    developer: string;
    score: number;
  };
  mostActiveContributor: {
    developer: string;
    commits: number;
  };
}

export interface DailyIntelligenceSnapshot {
  date: string;
  teamHealth: TeamHealthScore;
  analyses: GeminiAnalysisResult[];
  developerCommitCounts: Record<string, number>;
  securityFindingCount: number;
  technicalDebtWarningCount: number;
}
