export type LlmProvider = "openai" | "anthropic";

export type LlmConfig = {
  provider: LlmProvider;
  apiKey: string;
  baseUrl: string;
  model: string;
};

export function readLlmConfig(): LlmConfig | null {
  const explicitKey = process.env.LLM_API_KEY?.trim();
  // A vendor's key variable is only ever sent to that vendor's own address. A custom
  // LLM_BASE_URL needs LLM_API_KEY, so a key is never passed to another server by accident.
  const customUrl = process.env.LLM_BASE_URL?.trim();
  const openAiKey = customUrl ? "" : process.env.OPENAI_API_KEY?.trim();
  const anthropicKey = customUrl ? "" : process.env.ANTHROPIC_API_KEY?.trim();
  const requested = process.env.LLM_PROVIDER?.trim().toLowerCase();

  let provider: LlmProvider = "openai";
  let apiKey = explicitKey || openAiKey || "";

  if (requested === "anthropic" || (!requested && !explicitKey && !openAiKey && anthropicKey)) {
    provider = "anthropic";
    apiKey = explicitKey || anthropicKey || "";
  } else if (requested && requested !== "openai") {
    return null;
  }

  if (!apiKey) return null;

  const baseUrl = (
    process.env.LLM_BASE_URL?.trim() ||
    (provider === "anthropic" ? "https://api.anthropic.com" : "https://api.openai.com/v1")
  ).replace(/\/$/, "");

  if (!isSafeBaseUrl(baseUrl)) return null;

  // No default model: providers retire names, and a stale default fails on first use.
  const model = process.env.LLM_MODEL?.trim();
  if (!model) return null;

  return { provider, apiKey, baseUrl, model };
}

export function publicLlmStatus(): {
  modelReady: boolean;
  provider: LlmProvider | null;
  model: string | null;
} {
  const config = readLlmConfig();
  if (!config) {
    return { modelReady: false, provider: null, model: null };
  }
  return { modelReady: true, provider: config.provider, model: config.model };
}

function isSafeBaseUrl(value: string): boolean {
  try {
    const url = new URL(value);
    if (url.username || url.password) return false;
    if (url.protocol === "https:") return true;
    return (
      url.protocol === "http:" &&
      (url.hostname === "localhost" || url.hostname === "127.0.0.1")
    );
  } catch {
    return false;
  }
}
