import { readLlmConfig, type LlmConfig } from "./config";

const TIMEOUT_MS = 60_000;
// A ceiling, not a target. Models that think first spend part of it before writing.
const MAX_TOKENS = 8000;
const TOO_LONG = "The model reached the length limit before it finished.";

export class LlmError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "LlmError";
  }
}

export async function completeText(system: string, user: string): Promise<string> {
  const config = readLlmConfig();
  if (!config) {
    throw new LlmError("No model API key is configured on the server.");
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    if (config.provider === "anthropic") {
      return await completeAnthropic(config, system, user, controller.signal);
    }
    return await completeOpenAi(config, system, user, controller.signal);
  } catch (error) {
    if (error instanceof LlmError) throw error;
    if (error instanceof Error && error.name === "AbortError") {
      throw new LlmError("The model request timed out.");
    }
    throw new LlmError("The model request failed.");
  } finally {
    clearTimeout(timer);
  }
}

async function completeOpenAi(
  config: LlmConfig,
  system: string,
  user: string,
  signal: AbortSignal,
): Promise<string> {
  // OpenAI's own API takes max_completion_tokens; compatible servers take max_tokens.
  const limit =
    new URL(config.baseUrl).hostname === "api.openai.com"
      ? { max_completion_tokens: MAX_TOKENS }
      : { max_tokens: MAX_TOKENS };
  const response = await fetch(`${config.baseUrl}/chat/completions`, {
    method: "POST",
    signal,
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${config.apiKey}`,
    },
    body: JSON.stringify({
      model: config.model,
      ...limit,
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
    }),
  });

  if (!response.ok) {
    throw new LlmError(`The model provider returned ${response.status}.`);
  }

  const payload = (await response.json()) as {
    choices?: Array<{ finish_reason?: string; message?: { content?: string } }>;
  };
  if (payload.choices?.[0]?.finish_reason === "length") throw new LlmError(TOO_LONG);
  const text = payload.choices?.[0]?.message?.content?.trim();
  if (!text) throw new LlmError("The model returned an empty draft.");
  return text;
}

async function completeAnthropic(
  config: LlmConfig,
  system: string,
  user: string,
  signal: AbortSignal,
): Promise<string> {
  const response = await fetch(`${config.baseUrl}/v1/messages`, {
    method: "POST",
    signal,
    headers: {
      "content-type": "application/json",
      "x-api-key": config.apiKey,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: config.model,
      max_tokens: MAX_TOKENS,
      system,
      messages: [{ role: "user", content: user }],
    }),
  });

  if (!response.ok) {
    throw new LlmError(`The model provider returned ${response.status}.`);
  }

  const payload = (await response.json()) as {
    stop_reason?: string;
    content?: Array<{ type?: string; text?: string }>;
  };
  if (payload.stop_reason === "refusal") throw new LlmError("The model declined this request.");
  if (payload.stop_reason === "max_tokens") throw new LlmError(TOO_LONG);
  const text = payload.content
    ?.filter((part) => part.type === "text" && part.text)
    .map((part) => part.text)
    .join("\n")
    .trim();
  if (!text) throw new LlmError("The model returned an empty draft.");
  return text;
}
