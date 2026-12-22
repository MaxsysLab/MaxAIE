import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { completeText } from "./client";
import { readLlmConfig } from "./config";

const KEYS = ["LLM_PROVIDER", "LLM_API_KEY", "LLM_BASE_URL", "LLM_MODEL", "OPENAI_API_KEY", "ANTHROPIC_API_KEY"];
const saved = new Map<string, string | undefined>();
const realFetch = globalThis.fetch;

function answer(payload: unknown): { url: string; body: Record<string, unknown> }[] {
  const calls: { url: string; body: Record<string, unknown> }[] = [];
  globalThis.fetch = (async (url: unknown, init?: RequestInit) => {
    calls.push({ url: String(url), body: JSON.parse(String(init?.body)) });
    return Response.json(payload);
  }) as typeof fetch;
  return calls;
}

describe("model client", () => {
  beforeEach(() => {
    for (const key of KEYS) {
      saved.set(key, process.env[key]);
      delete process.env[key];
    }
  });

  afterEach(() => {
    globalThis.fetch = realFetch;
    for (const key of KEYS) {
      const value = saved.get(key);
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  });

  it("stays off when a key is set without a model name", () => {
    process.env.LLM_API_KEY = "test-key";
    assert.equal(readLlmConfig(), null);
  });

  it("sends no sampling setting to a messages API", async () => {
    Object.assign(process.env, { LLM_PROVIDER: "anthropic", LLM_API_KEY: "test-key", LLM_MODEL: "a-model" });
    const calls = answer({ stop_reason: "end_turn", content: [{ type: "thinking" }, { type: "text", text: "Draft." }] });
    assert.equal(await completeText("system", "user"), "Draft.");
    assert.match(calls[0].url, /\/v1\/messages$/);
    assert.equal("temperature" in calls[0].body, false);
    assert.equal(calls[0].body.max_tokens, 8000);
  });

  it("does not return a cut-off draft as a finished one", async () => {
    Object.assign(process.env, { LLM_PROVIDER: "anthropic", LLM_API_KEY: "test-key", LLM_MODEL: "a-model" });
    answer({ stop_reason: "max_tokens", content: [{ type: "text", text: "Half a" }] });
    await assert.rejects(completeText("system", "user"), /length limit/);
  });

  it("uses the limit name each chat completions server expects", async () => {
    Object.assign(process.env, { LLM_API_KEY: "test-key", LLM_MODEL: "a-model" });
    const reply = { choices: [{ finish_reason: "stop", message: { content: "Draft." } }] };
    let calls = answer(reply);
    await completeText("system", "user");
    assert.equal(calls[0].body.max_completion_tokens, 8000);
    process.env.LLM_BASE_URL = "http://localhost:11434/v1";
    calls = answer(reply);
    await completeText("system", "user");
    assert.equal(calls[0].body.max_tokens, 8000);
  });
});
