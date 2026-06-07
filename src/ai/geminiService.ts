import { OptimizedDeveloperActivity } from "../types/activity";
import { GeminiAnalysisResult, RiskLevel } from "../types/analysis";

const GEMINI_MODEL = "gemini-1.5-flash";
const GEMINI_ENDPOINT = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;
const VALID_RISK_LEVELS = new Set<RiskLevel>(["LOW", "MEDIUM", "HIGH"]);

interface GeminiGenerateContentResponse {
  candidates?: Array<{
    content?: {
      parts?: Array<{
        text?: string;
      }>;
    };
  }>;
}

export class GeminiService {
  constructor(private readonly apiKey = process.env.GEMINI_API_KEY) {
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY is required to analyze developer activity.");
    }
  }

  async analyzeDeveloper(activity: OptimizedDeveloperActivity): Promise<GeminiAnalysisResult> {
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
                text: this.buildPrompt(activity)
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
    const parsed = JSON.parse(this.stripCodeFence(text)) as unknown;

    return this.validateResult(parsed, activity.developer);
  }

  private buildPrompt(activity: OptimizedDeveloperActivity): string {
    const commitMessages = activity.commits
      .map((commit) => `- ${commit.message} (${commit.hash.slice(0, 12)})`)
      .join("\n");

    return [
      "You are an engineering governance reviewer. Analyze one developer's code changes from the last 24 hours.",
      "Return JSON only. Do not include markdown, prose, comments, or code fences.",
      "Use this exact JSON shape:",
      '{"developer":"","summary":"","qualityScore":0,"riskLevel":"LOW","securityFindings":[],"mentorshipTip":""}',
      "Rules:",
      "- qualityScore must be an integer from 0 to 100.",
      "- riskLevel must be LOW, MEDIUM, or HIGH.",
      "- securityFindings must be an array of short strings. Use [] when no security issues are found.",
      "",
      `Developer: ${activity.developer}`,
      `Email: ${activity.email}`,
      "Commit messages:",
      commitMessages || "- No commit messages available.",
      "",
      "Optimized daily diff:",
      activity.optimizedDiff || "No diff content available after optimization."
    ].join("\n");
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

  private stripCodeFence(text: string): string {
    return text
      .replace(/^```(?:json)?\s*/i, "")
      .replace(/\s*```$/i, "")
      .trim();
  }

  private validateResult(value: unknown, fallbackDeveloper: string): GeminiAnalysisResult {
    if (!this.isRecord(value)) {
      throw new Error("Gemini returned a non-object analysis response.");
    }

    const riskLevel = String(value.riskLevel ?? "").toUpperCase();

    if (!VALID_RISK_LEVELS.has(riskLevel as RiskLevel)) {
      throw new Error(`Gemini returned an invalid riskLevel: ${String(value.riskLevel)}`);
    }

    const qualityScore = Number(value.qualityScore);

    if (!Number.isFinite(qualityScore)) {
      throw new Error("Gemini returned an invalid qualityScore.");
    }

    const securityFindings = Array.isArray(value.securityFindings)
      ? value.securityFindings.map((finding) => String(finding)).filter(Boolean)
      : [];

    return {
      developer: String(value.developer || fallbackDeveloper),
      summary: String(value.summary ?? ""),
      qualityScore: Math.max(0, Math.min(100, Math.round(qualityScore))),
      riskLevel: riskLevel as RiskLevel,
      securityFindings,
      mentorshipTip: String(value.mentorshipTip ?? "")
    };
  }

  private isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
  }
}
