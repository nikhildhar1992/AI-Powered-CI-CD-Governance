import { OptimizedDeveloperActivity } from "../types/activity";
import { GeminiAnalysisResult } from "../types/analysis";
import { LlmProvider, LlmProviderName } from "../types/llm";
import { PullRequestChangeSet, PullRequestReviewResult } from "../types/pullRequest";
import { buildDeveloperAnalysisPrompt, buildPullRequestReviewPrompt } from "./prompts";
import { parseJsonResponse, validateDeveloperAnalysis, validatePullRequestReview } from "./responseValidators";

const OPENAI_ENDPOINT = "https://api.openai.com/v1/chat/completions";
const DEFAULT_OPENAI_MODEL = "gpt-4o-mini";

interface OpenAiChatCompletionResponse {
  choices?: Array<{
    message?: {
      content?: string;
    };
  }>;
}

export class OpenAiService implements LlmProvider {
  readonly name: LlmProviderName = "openai";

  constructor(
    private readonly apiKey = process.env.OPENAI_API_KEY,
    private readonly model = process.env.OPENAI_MODEL || DEFAULT_OPENAI_MODEL
  ) {
    if (!apiKey) {
      throw new Error("OPENAI_API_KEY is required when LLM_PROVIDER=openai.");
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
    const response = await fetch(OPENAI_ENDPOINT, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${this.apiKey ?? ""}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: this.model,
        messages: [
          {
            role: "user",
            content: prompt
          }
        ],
        response_format: {
          type: "json_object"
        },
        temperature: 0.2
      })
    });

    if (!response.ok) {
      const errorBody = await response.text();
      throw new Error(`OpenAI analysis failed with ${response.status}: ${errorBody}`);
    }

    const payload = (await response.json()) as OpenAiChatCompletionResponse;
    const text = payload.choices?.[0]?.message?.content?.trim();

    if (!text) {
      throw new Error("OpenAI returned an empty analysis response.");
    }

    return parseJsonResponse(text);
  }
}
