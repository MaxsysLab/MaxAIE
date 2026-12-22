import { planFromBusiness, splitList, type BusinessIntake } from "./plan";
import { normalizeBrief } from "./validate";
import type { WorkforceBrief } from "./types";

/** The shop the web form starts with. examples/neighborhood-shop.yaml is its brief. */
export const SAMPLE_BUSINESS: BusinessIntake = {
  name: "Neighborhood Shop",
  offer: "repairs household appliances and small equipment",
  customers: "local households and small offices",
  services: "appliance repair, maintenance visits, parts quotes",
  tools: "shared inbox, calendar, spreadsheet",
  constraints:
    "Do not quote a price or promise a visit time unless it is already on the approved list.",
  tone: "Plain, polite, and specific.",
};

/** The three fields the app fills in from the business, and the owner may rewrite. */
export type Direction = { mission: string; audience: string; domains: string };

/**
 * What the form shows in Mission, Audience and Domains. They follow the business
 * fields, unless a model has drafted them; the owner's own edits always win.
 */
export function formDirection(
  intake: BusinessIntake,
  preset: string,
  edits: Partial<Direction> = {},
  drafted: Direction | null = null,
): Direction {
  if (drafted) return { ...drafted, ...edits };
  const { mission, audience, domains } = plan(intake, preset);
  return { mission, audience, domains: domains.join(", "), ...edits };
}

/** The brief that "Generate workforce" uses. */
export function briefFromForm(
  intake: BusinessIntake,
  preset: string,
  direction: Direction,
): Required<WorkforceBrief> {
  return normalizeBrief({
    ...plan(intake, preset),
    name: intake.name,
    slug: undefined,
    mission: direction.mission,
    audience: direction.audience,
    domains: splitList(direction.domains),
  });
}

// The name is cut so that a too long one is reported by Generate, not while typing.
function plan(intake: BusinessIntake, preset: string) {
  return planFromBusiness({ ...intake, name: intake.name.trim().slice(0, 80) }, preset);
}
