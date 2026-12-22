import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { readLlmConfig } from "./config";

const KEYS = ["LLM_PROVIDER", "LLM_API_KEY", "LLM_BASE_URL", "LLM_MODEL", "OPENAI_API_KEY", "ANTHROPIC_API_KEY"];
const saved = new Map<string, string | undefined>();

describe("where a key is sent", () => {
  beforeEach(() => {
    for (const key of KEYS) {
      saved.set(key, process.env[key]);
      delete process.env[key];
    }
    process.env.LLM_MODEL = "a-model";
  });

  afterEach(() => {
    for (const key of KEYS) {
      const value = saved.get(key);
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  });

  it("never hands one vendor's key to the provider that was not asked for", () => {
    process.env.LLM_PROVIDER = "openai";
    process.env.ANTHROPIC_API_KEY = "vendor-key";
    assert.equal(readLlmConfig(), null);
  });

  it("never hands a vendor's key to a custom address", () => {
    process.env.LLM_BASE_URL = "http://localhost:11434/v1";
    process.env.OPENAI_API_KEY = "vendor-key";
    process.env.ANTHROPIC_API_KEY = "vendor-key";
    assert.equal(readLlmConfig(), null);
  });

  it("uses LLM_API_KEY for a custom address", () => {
    process.env.LLM_BASE_URL = "http://localhost:11434/v1";
    process.env.LLM_API_KEY = "local-key";
    assert.equal(readLlmConfig()?.apiKey, "local-key");
  });

  it("uses a vendor's key at the vendor's own address", () => {
    process.env.ANTHROPIC_API_KEY = "vendor-key";
    assert.equal(readLlmConfig()?.baseUrl, "https://api.anthropic.com");
  });

  it("refuses plain http to another machine", () => {
    process.env.LLM_API_KEY = "a-key";
    process.env.LLM_BASE_URL = "http://192.0.2.1/v1";
    assert.equal(readLlmConfig(), null);
  });
});
