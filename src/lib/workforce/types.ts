import type { SkillId } from "./skill-files";

export type ModelTier = "lead" | "standard" | "fast";

export type AgentDefinition = {
  id: string;
  name: string;
  model: ModelTier;
  summary: string;
  identity: string;
  responsibilities: string[];
  deliverables: string[];
  standards: string[];
  interactsWith: string[];
  /** Skill files this role reads, from skills/. */
  skills?: SkillId[];
  subAgents?: AgentDefinition[];
};

export type WorkflowStep = {
  title: string;
  agent: string;
  action: string;
  output: string;
};

export type WorkflowDefinition = {
  id: string;
  name: string;
  summary: string;
  duration: string;
  steps: WorkflowStep[];
};

export type RoutingRule = {
  task: string;
  team: string;
};

export type WorkforcePreset = {
  id: string;
  name: string;
  description: string;
  defaultMission: string;
  defaultAudience: string;
  workUnit: string;
  workUnitPlural: string;
  defaultDomains: string[];
  agents: AgentDefinition[];
  workflows: WorkflowDefinition[];
  routing: RoutingRule[];
};

export type BusinessProfile = {
  offer: string;
  customers: string;
  services: string[];
  tools: string[];
  constraints: string;
  tone: string;
};

export type WorkforceBrief = {
  name: string;
  slug?: string;
  mission: string;
  audience: string;
  preset: string;
  domains: string[];
  values: string[];
  business?: BusinessProfile;
};

export type GeneratedFile = {
  path: string;
  content: string;
};

export type GeneratedWorkforce = {
  brief: Required<WorkforceBrief>;
  preset: WorkforcePreset;
  files: GeneratedFile[];
};
