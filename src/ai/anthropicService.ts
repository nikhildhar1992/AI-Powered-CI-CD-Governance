import { OptimizedDeveloperActivity } from "../types/activity";
import { GeminiAnalysisResult } from "../types/analysis";
import { LlmProvider, LlmProviderName } from "../types/llm";
import { PullRequestChangeSet, PullRequestReviewResult } from "../types/pullRequest";
import { buildDeveloperAnalysisPrompt, buildPullRequestReviewPrompt } from "./prompts";
import { parseJsonResponse, validateDeveloperAnalysis, validatePullRequestReview } from "./responseValidators";

const ANTHROPIC_ENDPOINT = "https://api.anthropic.com/v1/messages";
const DEFAULT_ANTHROPIC_MODEL = "claude-3-5-sonnet-latest";

interface AnthropicMessageResponse {
  content?: Array<{
    type?: string;
    text?: string;
  }>;
}

export class AnthropicService implements LlmProvider {
  readonly name: LlmProviderName = "anthropic";

  constructor(
    private readonly apiKey = process.env.ANTHROPIC_API_KEY,
    private readonly model = process.env.ANTHROPIC_MODEL || DEFAULT_ANTHROPIC_MODEL
  ) {
    if (!apiKey) {
      throw new Error("ANTHROPIC_API_KEY is required when LLM_PROVIDER=anthropic.");
    }
  }

  async analyzeDeveloper(activity: OptimizedDeveloperActivity): Promise<GeminiAnalysisResult> {
    const parsed = await this.generateJson(buildDeveloperAnalysisPrompt(activity));
    return validateDeveloperAnalysis(parsed, activity.developer);
  }

  async analyzePullRequest(changeSet: PullRequestChangeSet): Promise<PullRequestReviewResult> {
    const parsed = await this.generateJson(buildPullRequestReviewPrompt(changeSet));
    return validatePullRequestReview(parsed);
  }

  private async generateJson(prompt: string): Promise<unknown> {
    const response = await fetch(ANTHROPIC_ENDPOINT, {
      method: "POST",
      headers: {
        "anthropic-version": "2023-06-01",
        "x-api-key": this.apiKey ?? "",
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: this.model,
        max_tokens: 2048,
        temperature: 0.2,
        messages: [
          {
            role: "user",
            content: prompt
          }
        ]
      })
    });

    if (!response.ok) {
      const errorBody = await response.text();
      throw new Error(`Anthropic analysis failed with ${response.status}: ${errorBody}`);
    }

    const payload = (await response.json()) as AnthropicMessageResponse;
    const text = payload.content
      ?.filter((part) => part.type === "text" || Boolean(part.text))
      .map((part) => part.text ?? "")
      .join("")
      .trim();

    if (!text) {
      throw new Error("Anthropic returned an empty analysis response.");
    }

    return parseJsonResponse(text);
  }
}
