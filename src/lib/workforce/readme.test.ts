import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { PRESETS } from "./presets";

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

  it("lists no role that does not ship, and counts them correctly", () => {
    const names = new Set(roles.map((role) => role.name));
    const listed = [...readme.matchAll(/^- \*\*(.+?)\*\*: /gm)].map((match) => match[1]);
    assert.deepEqual(listed.filter((name) => !names.has(name)), []);
    const workflows = PRESETS.reduce((total, preset) => total + preset.workflows.length, 0);
    assert.ok(readme.includes(`${names.size} roles and ${workflows} workflows`));
  });
});
