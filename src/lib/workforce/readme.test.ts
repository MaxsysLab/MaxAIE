import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { PRESETS } from "./presets";
import { SKILL_FILES } from "./skill-files";

// The README is where a visitor looks for what ships. npm runs tests from the root.
const readme = readFileSync("README.md", "utf8").replaceAll("\r\n", "\n");
const roles = PRESETS.flatMap((preset) =>
  preset.agents.flatMap((agent) => [agent, ...(agent.subAgents ?? [])]),
);

describe("README", () => {
  it("names every preset, role and workflow that ships", () => {
    const missing: string[] = [];
    for (const preset of PRESETS) {
      const row = readme.split("\n").find((text) => text.startsWith(`| ${preset.name} (`));
      if (!row) missing.push(`preset ${preset.name}`);
      for (const workflow of preset.workflows) {
        if (!row?.includes(workflow.name)) missing.push(`workflow ${workflow.name}`);
      }
    }
    for (const role of roles) {
      if (!readme.includes(`- **${role.name}**: ${role.summary}\n`)) missing.push(`role ${role.name}`);
    }
    assert.deepEqual(missing, []);
  });

  it("lists every skill with the roles that use it", () => {
    const linked = [...readme.matchAll(/\]\(skills\/([a-z-]+)\/SKILL\.md\) \|/g)].map((match) => match[1]);
    assert.deepEqual(linked.sort(), Object.keys(SKILL_FILES).sort());
    for (const preset of PRESETS) {
      const ids = preset.agents.flatMap((agent) => [agent, ...(agent.subAgents ?? [])]).map((role) => role.id);
      assert.ok(ids.includes("claim-checker"), `${preset.id} has no claim-checker`);
    }
    for (const [id, content] of Object.entries(SKILL_FILES)) {
      const row = readme.split("\n").find((text) => text.includes(`](skills/${id}/SKILL.md) |`));
      assert.ok(row, `no row for ${id}`);
      assert.ok(content.length > 0);
      const cell = row.split("|")[3].trim();
      const users = [
        ...new Set(roles.filter((role) => role.skills?.some((skill) => skill === id)).map((role) => role.name)),
      ];
      const expected = users.length === 1 && users[0] === "Claim Checker" ? "Claim Checker, in every preset" : null;
      if (expected) assert.equal(cell, expected, id);
      else assert.deepEqual(cell.split(", ").sort(), users.sort(), id);
    }
  });

  it("lists no role that does not ship, and counts them correctly", () => {
    const names = new Set(roles.map((role) => role.name));
    const listed = [...readme.matchAll(/^- \*\*(.+?)\*\*: /gm)].map((match) => match[1]);
    assert.deepEqual(listed.filter((name) => !names.has(name)), []);
    const workflows = PRESETS.reduce((total, preset) => total + preset.workflows.length, 0);
    assert.ok(readme.includes(`${names.size} roles and ${workflows} workflows`));
  });
});
