import { LlmProvider, LlmProviderName } from "../types/llm";
import { AnthropicService } from "./anthropicService";
import { GeminiService } from "./geminiService";
import { OpenAiService } from "./openAiService";

export class LlmProviderFactory {
  static create(providerName = process.env.LLM_PROVIDER): LlmProvider {
    const normalizedProvider = (providerName || this.detectProvider()).toLowerCase() as LlmProviderName;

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

  private static detectProvider(): LlmProviderName {
    if (process.env.OPENAI_API_KEY) {
      return "openai";
    }

    if (process.env.ANTHROPIC_API_KEY) {
      return "anthropic";
    }

    return "gemini";
  }
}
