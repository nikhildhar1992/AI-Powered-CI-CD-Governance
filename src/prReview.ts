import "./config/loadEnvironment";
import { PullRequestAggregator } from "./aggregator/pullRequestAggregator";
import { LlmProviderFactory } from "./ai/llmProviderFactory";
import { PullRequestCommentService } from "./github/pullRequestCommentService";
import { PreAiSecurityScanner } from "./security/preAiSecurityScanner";
import { PullRequestGovernanceResult } from "./types/pullRequest";

async function main(): Promise<void> {
  const changeSet = new PullRequestAggregator().collect();
  console.log(`Collected PR diff for ${changeSet.changedFiles.length} changed file(s).`);

  const preAiSecurityScan = new PreAiSecurityScanner().scanDiff(changeSet.diff);

  if (!preAiSecurityScan.passed) {
    const result: PullRequestGovernanceResult = {
      review: null,
      preAiSecurityFindings: preAiSecurityScan.findings
    };
    await new PullRequestCommentService().post(result);
    console.error("PR governance failed before AI analysis due to security findings.");
    process.exit(1);
  }

  const provider = LlmProviderFactory.create();
  console.log(`Analyzing pull request with ${provider.name}.`);
  const review = await provider.analyzePullRequest(changeSet);
  const result: PullRequestGovernanceResult = {
    review,
    preAiSecurityFindings: []
  };

  await new PullRequestCommentService().post(result);

  if (review.riskLevel === "HIGH" || review.securityFindings.length > 0) {
    console.error("PR governance failed due to high risk or security findings.");
    process.exit(1);
  }

  console.log("PR governance passed.");
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`PR governance analysis failed: ${message}`);
  process.exit(1);
});
