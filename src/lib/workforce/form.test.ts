import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { parseBriefYaml } from "./brief";
import { briefFromForm, formDirection, SAMPLE_BUSINESS } from "./form";
import { generateWorkforce } from "./generate";
import { BriefError } from "./validate";

const BAKERY = {
  name: "Sunrise Bakery",
  offer: "bakes bread and cakes",
  customers: "families on our street",
  services: "bread, celebration cakes",
  tools: "order book",
  constraints: "",
  tone: "",
};

function generate(intake = BAKERY, preset = "local-business", edits = {}) {
  return generateWorkforce(briefFromForm(intake, preset, formDirection(intake, preset, edits)));
}

function file(result: ReturnType<typeof generate>, path: string) {
  return result.files.find((item) => item.path === path)?.content ?? "";
}

describe("the web form", () => {
  it("gives the untouched sample the same folder as the command line example", () => {
    const example = parseBriefYaml(readFileSync("examples/neighborhood-shop.yaml", "utf8"));
    const fromForm = generate(SAMPLE_BUSINESS);
    assert.deepEqual(fromForm.brief, example);
    assert.deepEqual(fromForm.files, generateWorkforce(example).files);
  });

  it("matches the folder to the business that was typed", () => {
    const result = generate();
    assert.equal(result.brief.slug, "sunrise-bakery");
    assert.match(result.brief.mission, /^Sunrise Bakery bakes bread and cakes\./);
    assert.equal(result.brief.audience, "families on our street");
    assert.deepEqual(result.brief.domains, ["bread", "celebration cakes"]);
    assert.ok(file(result, "agents/sub-agents/domain-expert/celebration-cakes-specialist.md"));
    assert.doesNotMatch(result.files.map((item) => item.content).join("\n"), /appliance/);
  });

  it("keeps what the owner wrote, whatever the business fields say", () => {
    const edits = { mission: "Feed the street.", audience: "Neighbours", domains: "sourdough" };
    const result = generate(BAKERY, "consulting", edits);
    assert.equal(result.brief.mission, "Feed the street.");
    assert.equal(result.brief.audience, "Neighbours");
    assert.deepEqual(result.brief.domains, ["sourdough"]);
    assert.equal(result.brief.preset, "consulting");
  });

  it("keeps an edit over a model's draft, and the draft over the business fields", () => {
    const drafted = { mission: "Drafted.", audience: "Drafted audience", domains: "drafted" };
    assert.deepEqual(formDirection(BAKERY, "local-business", { audience: "Mine" }, drafted), {
      ...drafted,
      audience: "Mine",
    });
  });

  it("falls back to the selected preset when the business fields are empty", () => {
    const empty = { ...BAKERY, offer: "", customers: "", services: "" };
    const direction = formDirection(empty, "research");
    assert.ok(direction.mission && direction.audience && direction.domains);
    assert.equal(briefFromForm(empty, "research", direction).preset, "research");
  });

  it("reports a missing or too long name when generating, not while typing", () => {
    for (const name of ["", "N".repeat(200)]) {
      const intake = { ...BAKERY, name };
      const direction = formDirection(intake, "local-business");
      assert.throws(() => briefFromForm(intake, "local-business", direction), BriefError);
    }
  });
});
