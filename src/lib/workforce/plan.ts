import { getPreset } from "./presets";
import { defaultValues, normalizeBrief, shorten } from "./validate";
import type { WorkforceBrief } from "./types";

export type BusinessIntake = {
  name: string;
  offer: string;
  customers: string;
  services: string;
  tools: string;
  constraints: string;
  tone: string;
};

const PRESET_HINTS: Array<{ preset: string; words: string[] }> = [
  {
    preset: "support",
    words: ["support", "ticket", "help desk", "inbox", "refund", "customer service"],
  },
  {
    preset: "software",
    words: ["software", "app", "website", "code", "saas", "developer"],
  },
  {
    preset: "research",
    words: ["research", "competitor", "market study", "briefing"],
  },
  {
    preset: "operations",
    words: ["inventory", "supplier", "procedure", "sop", "warehouse", "schedule"],
  },
  {
    preset: "consulting",
    words: ["consulting", "advisory", "client engagement", "workshop"],
  },
];

/** A preset the owner has selected is kept; without one, it is chosen from their words. */
export function planFromBusiness(
  intake: BusinessIntake,
  selected?: string,
): Required<WorkforceBrief> {
  const name = intake.name.trim();
  const offer = intake.offer.trim();
  const customers = intake.customers.trim();
  const services = splitList(intake.services);
  const tools = splitList(intake.tools);
  const constraints = intake.constraints.trim();
  const tone = intake.tone.trim() || "Plain, polite, and specific.";
  const presetId =
    selected ?? choosePreset(`${offer} ${services.join(" ")} ${intake.constraints}`);
  const preset = getPreset(presetId);

  const missionParts = [
    offer
      ? sentence(`${name || "This business"} ${shorten(offer.replace(/\.$/, ""), 260)}`)
      : preset.defaultMission,
    customers ? sentence(`The work is for ${shorten(customers.replace(/\.$/, ""), 140)}`) : "",
    "Drafts stay internal until a person approves anything that goes to a customer.",
  ].filter(Boolean);

  return normalizeBrief({
    name: name || "Neighborhood Business",
    mission: missionParts.join(" "),
    audience: customers || preset.defaultAudience,
    preset: presetId,
    domains: services.length > 0 ? services.slice(0, 6) : preset.defaultDomains,
    // The owner's limits are written into the folder from the business profile.
    values: [...defaultValues(), "Do not invent prices, availability, policies, or customer facts."],
    business: {
      offer,
      customers,
      services,
      tools,
      constraints,
      tone,
    },
  });
}

function sentence(text: string): string {
  return text.endsWith("…") ? text : `${text}.`;
}

export function splitList(value: string): string[] {
  return value
    .split(/[,;\n]/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function hasPhrase(haystack: string, phrase: string): boolean {
  const escaped = phrase.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(?:^|[^a-z0-9])${escaped}(?:$|[^a-z0-9])`).test(haystack);
}

function choosePreset(text: string): string {
  const haystack = text.toLowerCase();
  let best = "local-business";
  let score = 0;
  for (const hint of PRESET_HINTS) {
    const hits = hint.words.filter((word) => hasPhrase(haystack, word)).length;
    if (hits > score) {
      best = hint.preset;
      score = hits;
    }
  }
  return best;
}
