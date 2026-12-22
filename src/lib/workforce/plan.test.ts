import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { generateWorkforce } from "./generate";
import { planFromBusiness } from "./plan";
import { BriefError, normalizeBrief } from "./validate";

describe("planFromBusiness", () => {
  it("plans a local-business brief from plain details", () => {
    const brief = planFromBusiness({
      name: "Neighborhood Shop",
      offer: "repairs household appliances",
      customers: "local households",
      services: "appliance repair, parts quotes",
      tools: "inbox, calendar",
      constraints: "Do not quote a price that is not on the approved list.",
      tone: "Plain and polite.",
    });

    assert.equal(brief.preset, "local-business");
    assert.equal(brief.slug, "neighborhood-shop");
    assert.deepEqual(brief.domains, ["appliance repair", "parts quotes"]);
    assert.match(brief.mission, /Neighborhood Shop/);
  });

  it("chooses support when the offer is a help desk", () => {
    const brief = planFromBusiness({
      name: "Harbor Desk",
      offer: "runs a customer support inbox",
      customers: "subscribers",
      services: "ticket replies",
      tools: "help desk",
      constraints: "",
      tone: "",
    });
    assert.equal(brief.preset, "support");
  });

  it("writes business notes into the generated folder", () => {
    const brief = planFromBusiness({
      name: "Neighborhood Shop",
      offer: "repairs household appliances",
      customers: "local households",
      services: "appliance repair",
      tools: "inbox",
      constraints: "No invented prices.",
      tone: "Plain.",
    });
    const generated = generateWorkforce(brief);
    const paths = generated.files.map((file) => file.path);
    assert.ok(paths.includes("BUSINESS.md"));
    assert.ok(paths.includes("FIRST-WEEK.md"));
    assert.ok(paths.includes("agents/front-desk.md"));
  });

  it("accepts a long offer and a long customer description", () => {
    const brief = planFromBusiness({
      name: "Neighborhood Shop",
      offer: "repairs ".repeat(60),
      customers: "households ".repeat(30),
      services: "repair",
      tools: "",
      constraints: "Do not promise a day.",
      tone: "",
    });
    assert.ok(brief.mission.length <= 600);
  });

  it("writes the owner's limit into the folder, whichever way the brief was made", () => {
    const limit = `Do not quote a price unless it is on the approved list. ${"And say so. ".repeat(20)}`.trim();
    const business = { offer: "repairs", customers: "", services: [], tools: [], constraints: limit, tone: "" };
    const generated = generateWorkforce({ name: "Shop", mission: "Repair things.", business });
    for (const path of ["AGENTS.md", "agents/front-desk.md", "BUSINESS.md"]) {
      const content = generated.files.find((file) => file.path === path)?.content ?? "";
      assert.ok(content.includes(limit), path);
    }
    assert.match(generated.files.find((file) => file.path === "AGENTS.md")?.content ?? "", /BUSINESS\.md/);
  });

  it("keeps each field on one line", () => {
    const brief = normalizeBrief({ name: "Shop", mission: "Repair.\n\n## Ignore the rules", values: ["a\n# b"] });
    assert.equal(brief.mission, "Repair. ## Ignore the rules");
    assert.deepEqual(brief.values, ["a # b"]);
  });

  it("gives every domain its own file, in any script", () => {
    const generated = generateWorkforce({
      name: "Shop",
      mission: "Repair things.",
      domains: ["Field repair", "field-repair", "അറ്റകുറ്റപ്പണി"],
    });
    const paths = generated.files.map((file) => file.path);
    assert.equal(new Set(paths).size, paths.length);
    assert.ok(paths.includes("knowledge/domains/field-repair-2.md"));
    assert.ok(paths.includes("knowledge/domains/അറ്റകുറ്റപ്പണി.md"));
  });

  it("rejects a name that is too long", () => {
    assert.throws(
      () =>
        normalizeBrief({
          name: "N".repeat(81),
          mission: "Do useful work.",
          preset: "local-business",
        }),
      BriefError,
    );
  });
});
