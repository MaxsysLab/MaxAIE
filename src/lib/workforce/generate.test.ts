import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { parseBriefYaml } from "./brief";
import { generateWorkforce } from "./generate";
import { PRESET_IDS } from "./presets";
import { BriefError } from "./validate";

describe("generateWorkforce", () => {
  it("generates a consulting workforce with required files", () => {
    const result = generateWorkforce({
      name: "Harbor Advisory",
      mission: "Help local firms adopt practical AI workflows.",
      preset: "consulting",
    });

    const paths = result.files.map((file) => file.path);
    assert.ok(paths.includes("AGENTS.md"));
    assert.ok(paths.includes("agents/router.md"));
    assert.ok(paths.includes("workflows/discovery.md"));
    assert.equal(result.brief.slug, "harbor-advisory");
  });

  it("generates every preset, naming only roles that exist", () => {
    for (const preset of PRESET_IDS) {
      const result = generateWorkforce({
        name: `${preset} team`,
        mission: "Do useful work with human review.",
        preset,
      });
      const roles = new Set(
        result.files
          .filter((file) => file.path.startsWith("agents/"))
          .map((file) => file.path.split("/").pop()?.replace(/\.md$/, "")),
      );
      for (const file of result.files.filter((item) => item.path.startsWith("agents/"))) {
        const section = file.content.split("## Works with\n\n")[1]?.split("\n\n")[0] ?? "";
        for (const line of section.split("\n").filter((item) => item.startsWith("- "))) {
          assert.ok(roles.has(line.slice(2)), `${preset}: ${file.path} names ${line.slice(2)}`);
        }
      }
      assert.ok(result.files.length > 10);
    }
  });

  it("rejects an empty brief", () => {
    assert.throws(
      () => generateWorkforce({ name: "", mission: "Do work", preset: "support" }),
      BriefError,
    );
  });

  it("generates the neighborhood shop example with business notes", () => {
    const brief = parseBriefYaml(
      readFileSync("examples/neighborhood-shop.yaml", "utf8"),
    );
    const result = generateWorkforce(brief);
    const paths = result.files.map((file) => file.path);
    assert.equal(brief.preset, "local-business");
    assert.ok(paths.includes("BUSINESS.md"));
    assert.ok(paths.includes("FIRST-WEEK.md"));
    assert.ok(paths.includes("agents/front-desk.md"));
    const business = result.files.find((file) => file.path === "BUSINESS.md");
    assert.match(business?.content ?? "", /household appliances/);
  });

  it("sends the assistant to the approved prices and hours before drafting", () => {
    const shop = parseBriefYaml(readFileSync("examples/neighborhood-shop.yaml", "utf8"));
    const bare = { name: "Bare Desk", mission: "Draft replies.", preset: "support" as const };
    for (const brief of [shop, bare]) {
      const files = new Map(
        generateWorkforce(brief).files.map((file) => [file.path, file.content]),
      );
      assert.match(files.get("AGENTS.md") ?? "", /Read `knowledge\/business\.md` before you draft/);
      assert.match(files.get("knowledge/business.md") ?? "", /^## Prices you approve$/m);
      assert.match(files.get("knowledge/business.md") ?? "", /^## Hours and service area$/m);
    }
  });

  it("parses a YAML brief", () => {
    const brief = parseBriefYaml(`
name: Northwind Desk
mission: Draft support replies from approved articles.
preset: support
domains:
  - billing
`);
    assert.equal(brief.slug, "northwind-desk");
    assert.deepEqual(brief.domains, ["billing"]);
  });
});
