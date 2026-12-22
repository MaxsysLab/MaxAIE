import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { draftTask, tailorBusiness } from "./work";

describe("offline model fallback", () => {
  it("tailors a brief without a model key", async () => {
    const result = await tailorBusiness({
      name: "Neighborhood Shop",
      offer: "repairs household appliances",
      customers: "local households",
      services: "appliance repair",
      tools: "inbox",
      constraints: "No invented prices.",
      tone: "Plain.",
    });
    assert.equal(result.mode, "offline");
    assert.equal(result.brief.preset, "local-business");
  });

  it("returns a worksheet when asked to draft without a model key", async () => {
    const tailored = await tailorBusiness({
      name: "Neighborhood Shop",
      offer: "repairs household appliances",
      customers: "local households",
      services: "appliance repair",
      tools: "inbox",
      constraints: "No invented prices.",
      tone: "Plain.",
    });
    const result = await draftTask(
      tailored.brief,
      "Draft a reply asking for the model number.",
    );
    assert.equal(result.mode, "offline");
    assert.match(result.draft, /not written by a model/);
    assert.match(result.draft, /model number/);
  });
});
