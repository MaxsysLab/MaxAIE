import { parse } from "yaml";
import { normalizeBrief } from "./validate";
import type { BusinessProfile, WorkforceBrief } from "./types";

export function parseBriefYaml(source: string): Required<WorkforceBrief> {
  const raw = parse(source) as Partial<WorkforceBrief> | null;
  if (!raw || typeof raw !== "object") {
    throw new Error("The brief file is empty or is not valid YAML.");
  }

  return normalizeBrief({
    name: asString(raw.name),
    slug: asString(raw.slug),
    mission: asString(raw.mission),
    audience: asString(raw.audience),
    preset: asString(raw.preset),
    domains: asStringList(raw.domains),
    values: asStringList(raw.values),
    business: asBusiness(raw.business),
  });
}

export function briefToYaml(brief: Required<WorkforceBrief>): string {
  const lines = [
    `name: ${quote(brief.name)}`,
    `slug: ${quote(brief.slug)}`,
    `mission: ${quote(brief.mission)}`,
    `audience: ${quote(brief.audience)}`,
    `preset: ${brief.preset}`,
    "domains:",
    ...brief.domains.map((domain) => `  - ${quote(domain)}`),
    "values:",
    ...brief.values.map((value) => `  - ${quote(value)}`),
  ];

  if (hasBusiness(brief.business)) {
    lines.push(
      "business:",
      `  offer: ${quote(brief.business.offer)}`,
      `  customers: ${quote(brief.business.customers)}`,
      "  services:",
      ...brief.business.services.map((item) => `    - ${quote(item)}`),
      "  tools:",
      ...brief.business.tools.map((item) => `    - ${quote(item)}`),
      `  constraints: ${quote(brief.business.constraints)}`,
      `  tone: ${quote(brief.business.tone)}`,
    );
  }

  lines.push("");
  return lines.join("\n");
}

function asBusiness(value: unknown): BusinessProfile | undefined {
  if (!value || typeof value !== "object") return undefined;
  const raw = value as Partial<BusinessProfile>;
  return {
    offer: asString(raw.offer) ?? "",
    customers: asString(raw.customers) ?? "",
    services: asStringList(raw.services) ?? [],
    tools: asStringList(raw.tools) ?? [],
    constraints: asString(raw.constraints) ?? "",
    tone: asString(raw.tone) ?? "",
  };
}

function hasBusiness(business: BusinessProfile): boolean {
  return Boolean(
    business.offer ||
      business.customers ||
      business.services.length ||
      business.tools.length ||
      business.constraints ||
      business.tone,
  );
}

function asString(value: unknown): string | undefined {
  return typeof value === "string" ? value : undefined;
}

function asStringList(value: unknown): string[] | undefined {
  if (!Array.isArray(value)) {
    return undefined;
  }
  return value.filter((item): item is string => typeof item === "string");
}

function quote(value: string): string {
  return JSON.stringify(value);
}
