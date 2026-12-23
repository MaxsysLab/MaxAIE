// Turns skills/<name>/SKILL.md into a module the generator can use in the browser
// and on the command line. Edit the skill files, then run: npm run skills
import { readdirSync, readFileSync, writeFileSync } from "node:fs";

const names = readdirSync("skills", { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)
  .sort();

const entries = names.map((name) => {
  const text = readFileSync(`skills/${name}/SKILL.md`, "utf8").replaceAll("\r\n", "\n");
  return `  ${JSON.stringify(name)}: ${JSON.stringify(text)},`;
});

writeFileSync(
  "src/lib/workforce/skill-files.ts",
  [
    "// Generated from skills/ by `npm run skills`. Edit the files there, not this one.",
    "export const SKILL_FILES = {",
    ...entries,
    "} as const;",
    "",
    "export type SkillId = keyof typeof SKILL_FILES;",
    "",
  ].join("\n"),
);

console.log(`Wrote ${names.length} skills to src/lib/workforce/skill-files.ts`);
