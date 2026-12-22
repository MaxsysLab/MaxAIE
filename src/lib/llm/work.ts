import { generateWorkforce } from "../workforce/generate";
import { planFromBusiness, type BusinessIntake } from "../workforce/plan";
import { normalizeBrief, shorten } from "../workforce/validate";
import type { WorkforceBrief } from "../workforce/types";
import { completeText } from "./client";
import { readLlmConfig } from "./config";

export type TailorResult = {
  mode: "model" | "offline";
  brief: Required<WorkforceBrief>;
  notice: string;
};

export type DraftResult = {
  mode: "model" | "offline";
  draft: string;
  review: string[];
  notice: string;
};

const REVIEW = [
  "Check every price, date, name, and promise against your own records.",
  "Do not send the draft until you approve it.",
  "Remove any customer detail that should not leave the business.",
];

export async function tailorBusiness(intake: BusinessIntake): Promise<TailorResult> {
  const planned = planFromBusiness(intake);
  if (!readLlmConfig()) {
    return {
      mode: "offline",
      brief: planned,
      notice:
        "No model is configured, so this brief was drafted from the business details alone.",
    };
  }

  const raw = await completeText(
    "You help a small business set up an AI workforce brief. Return JSON only.",
    [
      "Rewrite this brief so it matches the business. Do not invent services, prices, or credentials.",
      "JSON keys: mission, audience, domains, tone, constraints.",
      "domains is an array of short strings.",
      JSON.stringify(planned),
    ].join("\n"),
  );

  const parsed = parseJsonObject(raw);
  const brief = normalizeBrief({
    ...planned,
    mission: shorten(asText(parsed.mission) ?? "", 600) || planned.mission,
    audience: asText(parsed.audience) || planned.audience,
    domains: asList(parsed.domains) ?? planned.domains,
    business: {
      ...planned.business,
      tone: asText(parsed.tone) || planned.business.tone,
      constraints: asText(parsed.constraints) || planned.business.constraints,
    },
  });

  return {
    mode: "model",
    brief,
    notice: "A model rewrote the brief. Review it before you generate the folder.",
  };
}

export async function draftTask(
  briefInput: Partial<WorkforceBrief>,
  task: string,
): Promise<DraftResult> {
  const brief = normalizeBrief(briefInput);
  const cleanTask = task.trim().slice(0, 2000);
  if (!cleanTask) {
    throw new Error("Describe the task to draft.");
  }

  if (!readLlmConfig()) {
    return {
      mode: "offline",
      draft: offlineDraft(brief, cleanTask),
      review: REVIEW,
      notice:
        "No model is configured, so this is a worksheet, not a model-written draft.",
    };
  }

  const workforce = generateWorkforce(brief);
  const context = workforce.files
    .filter((file) =>
      [
        "AGENTS.md",
        "BUSINESS.md",
        "knowledge/business.md",
        "TEAM.md",
        "HOW-TO-OPERATE.md",
      ].includes(file.path),
    )
    .map((file) => `# ${file.path}\n${file.content}`)
    .join("\n\n")
    .slice(0, 12_000);

  const draft = await completeText(
    [
      "You draft work for a small business.",
      "Use only the facts in the workforce files and the task.",
      "Do not invent prices, availability, policies, reviews, or customer history.",
      "Mark the result as a draft for the owner to approve.",
      "Do not claim the message was sent.",
    ].join(" "),
    `${context}\n\nTask:\n${cleanTask}`,
  );

  return {
    mode: "model",
    draft,
    review: REVIEW,
    notice: "Model draft. Review it before anyone outside the business sees it.",
  };
}

function offlineDraft(brief: Required<WorkforceBrief>, task: string): string {
  return [
    `# Draft worksheet for ${brief.name}`,
    "",
    "This worksheet was not written by a model.",
    "",
    "## Task",
    "",
    task,
    "",
    "## Known facts",
    "",
    `- Mission: ${brief.mission}`,
    `- Audience: ${brief.audience}`,
    brief.business.offer ? `- Offer: ${brief.business.offer}` : "- Offer: not recorded",
    brief.business.constraints
      ? `- Limits: ${brief.business.constraints}`
      : "- Limits: do not invent prices, dates, or policies",
    "",
    "## Draft",
    "",
    "- What the customer or owner asked for:",
    "- Facts you can confirm:",
    "- Facts you still need:",
    "- Proposed reply or next step:",
    "",
    "## Approval",
    "",
    "A person must approve this before it is sent.",
  ].join("\n");
}

function parseJsonObject(raw: string): Record<string, unknown> {
  const start = raw.indexOf("{");
  const end = raw.lastIndexOf("}");
  if (start < 0 || end <= start) {
    throw new Error("The model did not return a brief.");
  }
  const parsed = JSON.parse(raw.slice(start, end + 1)) as unknown;
  if (!parsed || typeof parsed !== "object") {
    throw new Error("The model did not return a brief.");
  }
  return parsed as Record<string, unknown>;
}

function asText(value: unknown): string | undefined {
  return typeof value === "string" ? value : undefined;
}

function asList(value: unknown): string[] | undefined {
  if (!Array.isArray(value)) return undefined;
  return value.filter((item): item is string => typeof item === "string");
}
