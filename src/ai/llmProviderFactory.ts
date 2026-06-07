import { LlmProvider, LlmProviderName } from "../types/llm";
import { AnthropicService } from "./anthropicService";
import { GeminiService } from "./geminiService";
import { OpenAiService } from "./openAiService";

const DEFAULT_PROVIDER: LlmProviderName = "gemini";

export class LlmProviderFactory {
  static create(providerName = process.env.LLM_PROVIDER): LlmProvider {
    const normalizedProvider = (providerName || DEFAULT_PROVIDER).toLowerCase() as LlmProviderName;

    switch (normalizedProvider) {
      case "gemini":
        return new GeminiService();
      case "openai":
        return new OpenAiService();
      case "anthropic":
        return new AnthropicService();
      default:
        throw new Error(`Unsupported LLM_PROVIDER "${String(providerName)}". Use gemini, openai, or anthropic.`);
    }
  }
}
