import "./config/loadEnvironment";
import { CommitAggregator } from "./aggregator/commitAggregator";
import { LlmProviderFactory } from "./ai/llmProviderFactory";
import { DashboardDataService } from "./dashboard/dashboardDataService";
import { GovernanceService } from "./governance/governanceService";
import { DeveloperGrowthService } from "./intelligence/developerGrowthService";
import { TeamHealthScoringEngine } from "./intelligence/teamHealthScoringEngine";
import { WeeklyTrendService } from "./intelligence/weeklyTrendService";
import { NotionService } from "./notion/notionService";
import { TokenOptimizer } from "./optimizer/tokenOptimizer";
import { MarkdownReportGenerator } from "./reports/markdownReportGenerator";
import { PreAiSecurityScanner } from "./security/preAiSecurityScanner";
import { GeminiAnalysisResult } from "./types/analysis";

async function main(): Promise<void> {
  const generatedAt = new Date();
  const reportDate = generatedAt.toISOString().slice(0, 10);
  const aggregator = new CommitAggregator();
  const optimizer = new TokenOptimizer();
  const governance = new GovernanceService();
  const reportGenerator = new MarkdownReportGenerator();
  const securityScanner = new PreAiSecurityScanner();
  const scoringEngine = new TeamHealthScoringEngine();
  const dashboardData = new DashboardDataService();
  const weeklyTrendService = new WeeklyTrendService();
  const developerGrowthService = new DeveloperGrowthService();
  const notionService = new NotionService();

  const activities = aggregator.collect();
  console.log(`Collected activity for ${activities.length} developer(s).`);

  const optimizedActivities = activities.map((activity) => optimizer.optimize(activity));
  const analyses: GeminiAnalysisResult[] = [];
  const preAiSecurityScan = securityScanner.scanActivities(activities);

  if (!preAiSecurityScan.passed) {
    const teamHealth = scoringEngine.calculate(analyses, optimizedActivities.length, preAiSecurityScan.findings.length);
    const snapshot = dashboardData.saveDailySnapshot({
      date: reportDate,
      teamHealth,
      analyses,
      activities: optimizedActivities
    });
    const snapshots = thisRunSnapshots(dashboardData.loadSnapshots(), snapshot);
    const reportPath = reportGenerator.generate({
      activities: optimizedActivities,
      analyses,
      teamHealth,
      weeklyTrends: weeklyTrendService.calculate(snapshots, generatedAt),
      growthMetrics: developerGrowthService.calculateMonthlyInsights(snapshots, generatedAt),
      preAiSecurityFindings: preAiSecurityScan.findings,
      generatedAt
    });

    console.log(`Generated markdown report at ${reportPath}.`);
    console.error("Engineering governance failed before AI analysis due to security findings.");
    process.exit(1);
  }

  if (optimizedActivities.length > 0) {
    const provider = LlmProviderFactory.create();
    console.log(`Using ${provider.name} provider for developer analysis.`);

    for (const activity of optimizedActivities) {
      console.log(`Analyzing ${activity.developer}.`);
      analyses.push(await provider.analyzeDeveloper(activity));
    }
  }

  const teamHealth = scoringEngine.calculate(analyses, optimizedActivities.length);
  const snapshot = dashboardData.saveDailySnapshot({
    date: reportDate,
    teamHealth,
    analyses,
    activities: optimizedActivities
  });
  const snapshots = thisRunSnapshots(dashboardData.loadSnapshots(), snapshot);
  const weeklyTrends = weeklyTrendService.calculate(snapshots, generatedAt);
  const growthMetrics = developerGrowthService.calculateMonthlyInsights(snapshots, generatedAt);

  const reportPath = reportGenerator.generate({
    activities: optimizedActivities,
    analyses,
    teamHealth,
    weeklyTrends,
    growthMetrics,
    generatedAt
  });
  console.log(`Generated markdown report at ${reportPath}.`);

  await notionService.createDailyPage({
    date: reportDate,
    teamHealth,
    analyses
  });

  const governanceResult = governance.evaluate(analyses);

  if (!governanceResult.passed) {
    console.error("Engineering governance failed:");
    for (const violation of governanceResult.violations) {
      console.error(`- ${violation.developer}: ${violation.reason}`);
    }
    process.exit(1);
  }

  console.log("Engineering governance passed.");
}

function thisRunSnapshots<T extends { date: string }>(snapshots: T[], currentSnapshot: T): T[] {
  const previousSnapshots = snapshots.filter((snapshot) => snapshot.date !== currentSnapshot.date);
  return [...previousSnapshots, currentSnapshot].sort((left, right) => left.date.localeCompare(right.date));
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`Engineering governance analysis failed: ${message}`);
  process.exit(1);
});
