import { getPreset, PRESET_IDS } from "./presets";
import { slugify } from "./slug";
import type { BusinessProfile, WorkforceBrief } from "./types";

const LIMITS = {
  name: 80,
  mission: 600,
  audience: 300,
  domain: 40,
  domains: 8,
  value: 200,
  values: 8,
  offer: 400,
  customers: 300,
  service: 80,
  services: 12,
  tool: 60,
  tools: 12,
  constraints: 400,
  tone: 120,
};

export class BriefError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "BriefError";
  }
}

export function normalizeBrief(input: Partial<WorkforceBrief>): Required<WorkforceBrief> {
  const name = clip(input.name, LIMITS.name);
  const mission = clip(input.mission, LIMITS.mission);
  const audience = clip(input.audience, LIMITS.audience);
  const presetId = input.preset?.trim() || "local-business";

  if (!name) {
    throw new BriefError("Give the business a name.");
  }
  if (!mission) {
    throw new BriefError("Describe the mission this workforce should carry out.");
  }
  if (oneLine(input.name).length > LIMITS.name) {
    throw new BriefError(`Keep the name under ${LIMITS.name} characters.`);
  }
  if (oneLine(input.mission).length > LIMITS.mission) {
    throw new BriefError(`Keep the mission under ${LIMITS.mission} characters.`);
  }
  if (!PRESET_IDS.includes(presetId)) {
    throw new BriefError(
      `Unknown preset "${presetId}". Choose one of: ${PRESET_IDS.join(", ")}.`,
    );
  }

  const preset = getPreset(presetId);
  const domains = unique(
    (input.domains ?? preset.defaultDomains)
      .map((domain) => clip(domain, LIMITS.domain))
      .filter(Boolean),
  ).slice(0, LIMITS.domains);
  const values = unique(
    (input.values ?? defaultValues())
      .map((value) => clip(value, LIMITS.value))
      .filter(Boolean),
  ).slice(0, LIMITS.values);

  return {
    name,
    slug: slugify(input.slug?.trim() || name),
    mission,
    audience: audience || preset.defaultAudience,
    preset: presetId,
    domains,
    values: values.length > 0 ? values : defaultValues(),
    business: normalizeBusiness(input.business),
  };
}

export function defaultValues(): string[] {
  return [
    "Tell the truth about what the system can and cannot do.",
    "Keep a human in the loop for external, regulated, or irreversible actions.",
    "Prefer the smallest capable team for each task.",
    "Write deliverables a non-specialist operator can review.",
  ];
}

export function emptyBusiness(): BusinessProfile {
  return {
    offer: "",
    customers: "",
    services: [],
    tools: [],
    constraints: "",
    tone: "",
  };
}

function normalizeBusiness(input: BusinessProfile | undefined): BusinessProfile {
  if (!input) return emptyBusiness();
  return {
    offer: clip(input.offer, LIMITS.offer),
    customers: clip(input.customers, LIMITS.customers),
    services: unique(
      (input.services ?? []).map((item) => clip(item, LIMITS.service)).filter(Boolean),
    ).slice(0, LIMITS.services),
    tools: unique(
      (input.tools ?? []).map((item) => clip(item, LIMITS.tool)).filter(Boolean),
    ).slice(0, LIMITS.tools),
    constraints: clip(input.constraints, LIMITS.constraints),
    tone: clip(input.tone, LIMITS.tone),
  };
}

// Every field is one line, so text in a brief cannot start a heading in the folder.
function clip(value: string | undefined, max: number): string {
  return oneLine(value).slice(0, max);
}

function oneLine(value: string | undefined): string {
  return (value ?? "").replace(/\s+/g, " ").trim();
}

/** Cuts at a word and marks the cut, for sentences the app builds itself. */
export function shorten(value: string, max: number): string {
  const text = oneLine(value);
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  const space = cut.lastIndexOf(" ");
  return `${(space > max / 2 ? cut.slice(0, space) : cut).trimEnd()}…`;
}

function unique(values: string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const value of values) {
    const key = value.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(value);
  }
  return result;
}
