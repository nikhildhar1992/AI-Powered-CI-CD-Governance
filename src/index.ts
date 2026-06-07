import { CommitAggregator } from "./aggregator/commitAggregator";
import { GeminiService } from "./ai/geminiService";
import { GovernanceService } from "./governance/governanceService";
import { TokenOptimizer } from "./optimizer/tokenOptimizer";
import { MarkdownReportGenerator } from "./reports/markdownReportGenerator";
import { GeminiAnalysisResult } from "./types/analysis";

async function main(): Promise<void> {
  const aggregator = new CommitAggregator();
  const optimizer = new TokenOptimizer();
  const governance = new GovernanceService();
  const reportGenerator = new MarkdownReportGenerator();

  const activities = aggregator.collect();
  console.log(`Collected activity for ${activities.length} developer(s).`);

  const optimizedActivities = activities.map((activity) => optimizer.optimize(activity));
  const analyses: GeminiAnalysisResult[] = [];

  if (optimizedActivities.length > 0) {
    const gemini = new GeminiService();

    for (const activity of optimizedActivities) {
      console.log(`Analyzing ${activity.developer} with Gemini.`);
      analyses.push(await gemini.analyzeDeveloper(activity));
    }
  }

  const reportPath = reportGenerator.generate({
    activities: optimizedActivities,
    analyses
  });
  console.log(`Generated markdown report at ${reportPath}.`);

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

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`Engineering governance analysis failed: ${message}`);
  process.exit(1);
});
