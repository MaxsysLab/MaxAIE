import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { generateWorkforce } from "./generate";
import { PRESETS } from "./presets";
import { SKILL_FILES } from "./skill-files";

// npm runs tests from the repository root.
const folders = readdirSync("skills", { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)
  .sort();
const roles = PRESETS.flatMap((preset) =>
  preset.agents.flatMap((agent) => [agent, ...(agent.subAgents ?? [])]),
);

describe("skills", () => {
  it("keeps the generated module in step with skills/ (run: npm run skills)", () => {
    assert.deepEqual(Object.keys(SKILL_FILES).sort(), folders);
    for (const [name, content] of Object.entries(SKILL_FILES)) {
      const file = readFileSync(`skills/${name}/SKILL.md`, "utf8").replaceAll("\r\n", "\n");
      assert.equal(content, file, name);
    }
  });

  it("names and describes each skill in its front matter", () => {
    for (const [name, content] of Object.entries(SKILL_FILES)) {
      assert.match(content, new RegExp(`^---\\nname: ${name}\\ndescription: .+\\n`), name);
    }
  });

  it("gives every skill to at least one role", () => {
    const used = new Set(roles.flatMap((role) => role.skills ?? []));
    assert.deepEqual([...used].sort(), folders);
  });

  it("puts into each folder exactly the skills its role pages name", () => {
    for (const preset of PRESETS) {
      const { files } = generateWorkforce({
        name: `${preset.id} team`,
        mission: "Do useful work with human review.",
        preset: preset.id,
      });
      const shipped = files.map((file) => file.path).filter((path) => path.startsWith("skills/"));
      const named = new Set(
        files
          .filter((file) => file.path.startsWith("agents/"))
          .flatMap((file) => file.content.match(/skills\/[a-z-]+\/SKILL\.md/g) ?? []),
      );
      assert.deepEqual(shipped.sort(), [...named].sort(), preset.id);
      assert.ok(shipped.length > 0, preset.id);
    }
  });
});
