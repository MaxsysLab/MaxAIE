import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { readJsonBody, refuseCrossSite } from "./guard";

function post(headers: Record<string, string> = {}, body = "{}"): Request {
  return new Request("http://localhost:3000/api/draft", {
    method: "POST",
    headers: { host: "localhost:3000", "content-type": "application/json", ...headers },
    body,
  });
}

describe("request guard", () => {
  it("lets the app's own request through", () => {
    assert.equal(refuseCrossSite(post({ "sec-fetch-site": "same-origin" })), null);
    assert.equal(refuseCrossSite(post({ host: "127.0.0.1:3000" })), null);
  });

  it("refuses another website", () => {
    assert.equal(refuseCrossSite(post({ "sec-fetch-site": "cross-site" }))?.status, 403);
  });

  it("refuses the content type a plain cross-site form can send", () => {
    assert.equal(refuseCrossSite(post({ "content-type": "text/plain" }))?.status, 415);
  });

  it("refuses a host name it was not told about", () => {
    assert.equal(refuseCrossSite(post({ host: "rebound.example:3000" }))?.status, 403);
    process.env.ALLOWED_HOSTS = "desk.example";
    assert.equal(refuseCrossSite(post({ host: "desk.example" })), null);
    delete process.env.ALLOWED_HOSTS;
  });

  it("stops reading a body that is too large", async () => {
    await assert.rejects(readJsonBody(post({}, "x".repeat(20_001))), /too large/);
    assert.deepEqual(await readJsonBody(post({}, '{"task":"ok"}')), { task: "ok" });
  });
});
