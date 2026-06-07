import { OptimizedDeveloperActivity } from "./activity";
import { GeminiAnalysisResult } from "./analysis";
import { PullRequestChangeSet, PullRequestReviewResult } from "./pullRequest";

export type LlmProviderName = "gemini" | "openai" | "anthropic";

export interface LlmProvider {
  readonly name: LlmProviderName;
  analyzeDeveloper(activity: OptimizedDeveloperActivity): Promise<GeminiAnalysisResult>;
  analyzePullRequest(changeSet: PullRequestChangeSet): Promise<PullRequestReviewResult>;
}
