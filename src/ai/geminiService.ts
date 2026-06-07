import { OptimizedDeveloperActivity } from "../types/activity";
import { GeminiAnalysisResult } from "../types/analysis";
import { LlmProvider, LlmProviderName } from "../types/llm";
import { PullRequestChangeSet, PullRequestReviewResult } from "../types/pullRequest";
import { buildDeveloperAnalysisPrompt, buildPullRequestReviewPrompt } from "./prompts";
import { parseJsonResponse, validateDeveloperAnalysis, validatePullRequestReview } from "./responseValidators";

const GEMINI_MODEL = "gemini-1.5-flash";
const GEMINI_ENDPOINT = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;

interface GeminiGenerateContentResponse {
  candidates?: Array<{
    content?: {
      parts?: Array<{
        text?: string;
      }>;
    };
  }>;
}

export class GeminiService implements LlmProvider {
  readonly name: LlmProviderName = "gemini";

  constructor(private readonly apiKey = process.env.GEMINI_API_KEY) {
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY is required to analyze developer activity.");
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
    const response = await fetch(`${GEMINI_ENDPOINT}?key=${this.apiKey}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        contents: [
          {
            role: "user",
            parts: [
              {
                text: prompt
              }
            ]
          }
        ],
        generationConfig: {
          responseMimeType: "application/json",
          temperature: 0.2
        }
      })
    });

    if (!response.ok) {
      const errorBody = await response.text();
      throw new Error(`Gemini analysis failed with ${response.status}: ${errorBody}`);
    }

    const payload = (await response.json()) as GeminiGenerateContentResponse;
    const text = this.extractResponseText(payload);
    return parseJsonResponse(text);
  }

  private extractResponseText(payload: GeminiGenerateContentResponse): string {
    const text = payload.candidates?.[0]?.content?.parts
      ?.map((part) => part.text ?? "")
      .join("")
      .trim();

    if (!text) {
      throw new Error("Gemini returned an empty analysis response.");
    }

    return text;
  }
}
