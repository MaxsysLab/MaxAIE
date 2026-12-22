import { formDirection, SAMPLE_BUSINESS, type Direction } from "./form";
import type { BusinessIntake } from "./plan";
import type { WorkforceBrief } from "./types";

/** The name the form offers with each preset while the owner has not typed their own. */
const PRESET_NAMES: Record<string, string> = {
  "local-business": SAMPLE_BUSINESS.name,
  consulting: "Harbor Advisory",
  support: "Harbor Desk",
  software: "Harbor Delivery",
  operations: "Harbor Operations",
  research: "Harbor Research",
};

/** The boxes that say what the business is. */
const DESCRIPTION = ["offer", "customers", "services", "tools", "constraints"] as const;

/** A change in one of these makes a model's draft out of date. */
const DRAFTED_FROM = new Set<keyof BusinessIntake>(["name", "offer", "customers", "services"]);

const FIELD_NAMES: Record<keyof Direction, string> = {
  mission: "Mission",
  audience: "Audience",
  domains: "Domains",
};

export type FormState = {
  preset: string;
  intake: BusinessIntake;
  /** What the owner has typed into Mission, Audience or Domains. */
  edits: Partial<Direction>;
  /** A model's wording for those three, shown where the owner has typed nothing. */
  drafted: Direction | null;
  notice: string | null;
  error: string | null;
  /** Counts the owner's changes, so that a late reply can be told apart. */
  version: number;
};

export type FormAction =
  | { type: "business"; field: keyof BusinessIntake; value: string }
  | { type: "direction"; field: keyof Direction; value: string }
  | { type: "preset"; preset: string }
  /** "Draft the brief" answered. `version` is the form's when it was asked. */
  | {
      type: "drafted";
      version: number;
      brief: Required<WorkforceBrief>;
      mode: "model" | "offline";
      notice: string | null;
    }
  | { type: "error"; message: string | null };

export const INITIAL_FORM: FormState = {
  preset: "local-business",
  intake: SAMPLE_BUSINESS,
  edits: {},
  drafted: null,
  notice: null,
  error: null,
  version: 0,
};

/** What Mission, Audience and Domains show for this form. */
export function directionOf(form: FormState): Direction {
  return formDirection(form.intake, form.preset, form.edits, form.drafted);
}

/**
 * The business boxes after a preset is picked. The sample shop is a local business,
 * so while its description is as it came, another preset gets none of it and its own
 * mission, audience and domains apply. What the owner has typed stays.
 */
export function formForPreset(intake: BusinessIntake, preset: string): BusinessIntake {
  const unnamed = !intake.name.trim() || Object.values(PRESET_NAMES).includes(intake.name);
  const next = { ...intake, name: unnamed ? (PRESET_NAMES[preset] ?? intake.name) : intake.name };
  const asItCame =
    DESCRIPTION.every((field) => intake[field] === SAMPLE_BUSINESS[field]) ||
    DESCRIPTION.every((field) => !intake[field]);
  if (!asItCame) return next;
  for (const field of DESCRIPTION) {
    next[field] = preset === "local-business" ? SAMPLE_BUSINESS[field] : "";
  }
  return next;
}

export function formReducer(form: FormState, action: FormAction): FormState {
  switch (action.type) {
    case "business": {
      const next = {
        ...form,
        intake: { ...form.intake, [action.field]: action.value },
        version: form.version + 1,
      };
      return DRAFTED_FROM.has(action.field) ? { ...next, drafted: null, notice: null } : next;
    }
    case "direction":
      return {
        ...form,
        edits: { ...form.edits, [action.field]: action.value },
        version: form.version + 1,
      };
    case "preset":
      return {
        ...form,
        preset: action.preset,
        intake: formForPreset(form.intake, action.preset),
        drafted: null,
        notice: null,
        error: null,
        version: form.version + 1,
      };
    case "drafted":
      return applyDraft(form, action);
    case "error":
      return { ...form, error: action.message };
  }
}

function applyDraft(
  form: FormState,
  { version, brief, mode, notice }: Extract<FormAction, { type: "drafted" }>,
): FormState {
  if (version !== form.version) {
    return {
      ...form,
      notice: "You changed the form while the draft was on its way, so it was not used.",
    };
  }
  // A box the owner has emptied is theirs to have filled again.
  const kept = (Object.keys(FIELD_NAMES) as Array<keyof Direction>).filter((field) =>
    form.edits[field]?.trim(),
  );
  const next: FormState = {
    ...form,
    // With nothing described there are no words to choose a preset from.
    preset:
      form.intake.offer.trim() || form.intake.services.trim() || form.intake.constraints.trim()
        ? brief.preset
        : form.preset,
    intake: { ...form.intake, name: brief.name },
    edits: Object.fromEntries(kept.map((field) => [field, form.edits[field]])),
    drafted: null,
    notice,
    error: null,
  };
  if (mode !== "model") return next;
  const names = kept.map((field) => FIELD_NAMES[field]).join(" and ");
  return {
    ...next,
    drafted: {
      mission: brief.mission,
      audience: brief.audience,
      domains: brief.domains.join(", "),
    },
    notice: kept.length
      ? `A model drafted the brief. What you typed in ${names} was kept; empty a box and draft again to use the model's wording there.`
      : notice,
  };
}
