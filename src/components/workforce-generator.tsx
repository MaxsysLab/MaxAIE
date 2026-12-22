"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import JSZip from "jszip";
import { Download, LoaderCircle, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import {
  briefFromForm,
  formDirection,
  generateWorkforce,
  listPresets,
  planFromBusiness,
  SAMPLE_BUSINESS,
  titleCase,
} from "@/lib/workforce";
import type { Direction, GeneratedWorkforce } from "@/lib/workforce";

const PRESETS = listPresets();

const PRESET_DEFAULT_NAMES: Record<string, string> = {
  "local-business": "Neighborhood Shop",
  consulting: "Harbor Advisory",
  support: "Harbor Desk",
  software: "Harbor Delivery",
  operations: "Harbor Operations",
  research: "Harbor Research",
};

const DEFAULT_NAMES = new Set(Object.values(PRESET_DEFAULT_NAMES));

type ModelStatus = {
  modelReady: boolean;
  provider: string | null;
  model: string | null;
};

export function WorkforceGenerator() {
  const [presetId, setPresetId] = useState("local-business");
  const preset = PRESETS.find((item) => item.id === presetId) ?? PRESETS[0];
  const [name, setName] = useState(SAMPLE_BUSINESS.name);
  const [offer, setOffer] = useState(SAMPLE_BUSINESS.offer);
  const [customers, setCustomers] = useState(SAMPLE_BUSINESS.customers);
  const [services, setServices] = useState(SAMPLE_BUSINESS.services);
  const [tools, setTools] = useState(SAMPLE_BUSINESS.tools);
  const [constraints, setConstraints] = useState(SAMPLE_BUSINESS.constraints);
  const [tone, setTone] = useState(SAMPLE_BUSINESS.tone);
  // What the owner has typed into Mission, Audience or Domains. It is never replaced
  // by typing elsewhere.
  const [edits, setEdits] = useState<Partial<Direction>>({});
  // A model's rewrite from "Draft the brief", dropped when the business changes.
  const [drafted, setDrafted] = useState<Direction | null>(null);
  const [result, setResult] = useState<GeneratedWorkforce | null>(null);
  const [selectedPath, setSelectedPath] = useState("AGENTS.md");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<ModelStatus | null>(null);
  const [task, setTask] = useState(
    "A customer asked whether we can repair a dishwasher this week. Draft a reply that asks for the model number and does not promise a price or a day.",
  );
  const [draft, setDraft] = useState<string | null>(null);
  const [briefNotice, setBriefNotice] = useState<string | null>(null);
  const [taskNotice, setTaskNotice] = useState<string | null>(null);
  const [review, setReview] = useState<string[]>([]);

  useEffect(() => {
    fetch("/api/status")
      .then((response) => response.json())
      .then((payload: ModelStatus) => setStatus(payload))
      .catch(() =>
        setStatus({ modelReady: false, provider: null, model: null }),
      );
  }, []);

  const selectedFile = useMemo(
    () => result?.files.find((file) => file.path === selectedPath) ?? result?.files[0],
    [result, selectedPath],
  );

  const intake = { name, offer, customers, services, tools, constraints, tone };
  const { mission, audience, domains } = formDirection(intake, presetId, edits, drafted);

  function editBusiness(set: (value: string) => void, value: string) {
    set(value);
    setDrafted(null);
  }

  function editDirection(field: keyof Direction, value: string) {
    setEdits((current) => ({ ...current, [field]: value }));
  }

  function applyPreset(nextId: string) {
    const next = PRESETS.find((item) => item.id === nextId);
    setPresetId(nextId);
    if (!next) return;
    setDrafted(null);
    if (!name.trim() || DEFAULT_NAMES.has(name)) {
      setName(PRESET_DEFAULT_NAMES[nextId] ?? name);
    }
    setError(null);
  }

  async function tailor() {
    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/tailor", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          name,
          offer,
          customers,
          services,
          tools,
          constraints,
          tone,
        }),
      });
      const payload = (await response.json()) as {
        error?: string;
        brief?: GeneratedWorkforce["brief"];
        mode?: "model" | "offline";
        notice?: string;
      };
      if (!response.ok || !payload.brief) {
        throw new Error(payload.error || "Could not draft the brief.");
      }
      setPresetId(payload.brief.preset);
      setName(payload.brief.name);
      // A model's draft was asked for, so it replaces what is in the fields. Without
      // a model there is nothing new to show and the owner's edits stay.
      if (payload.mode === "model") setEdits({});
      setDrafted(
        payload.mode === "model"
          ? {
              mission: payload.brief.mission,
              audience: payload.brief.audience,
              domains: payload.brief.domains.join(", "),
            }
          : null,
      );
      setBriefNotice(payload.notice ?? null);
    } catch (caught) {
      try {
        const planned = planFromBusiness({
          name,
          offer,
          customers,
          services,
          tools,
          constraints,
          tone,
        });
        setPresetId(planned.preset);
        setDrafted(null);
        setError(caught instanceof Error ? caught.message : "Could not draft the brief.");
      } catch (planError) {
        setError(planError instanceof Error ? planError.message : "Could not draft the brief.");
      }
    } finally {
      setBusy(false);
    }
  }

  function generate() {
    setBusy(true);
    setError(null);
    try {
      const generated = generateWorkforce(
        briefFromForm(intake, presetId, { mission, audience, domains }),
      );
      setResult(generated);
      setSelectedPath("AGENTS.md");
      setDraft(null);
      setTaskNotice(null);
      setReview([]);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Generation failed.");
    } finally {
      setBusy(false);
    }
  }

  async function draftWork() {
    if (!result) return;
    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/draft", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ brief: result.brief, task }),
      });
      const payload = (await response.json()) as {
        error?: string;
        draft?: string;
        notice?: string;
        review?: string[];
      };
      if (!response.ok || !payload.draft) {
        throw new Error(payload.error || "Could not draft the task.");
      }
      setDraft(payload.draft);
      setTaskNotice(payload.notice ?? null);
      setReview(payload.review ?? []);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not draft the task.");
    } finally {
      setBusy(false);
    }
  }

  async function downloadZip() {
    if (!result) return;
    const zip = new JSZip();
    for (const file of result.files) {
      zip.file(`${result.brief.slug}/${file.path}`, file.content);
    }
    const blob = await zip.generateAsync({ type: "blob" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${result.brief.slug}.zip`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-8 md:px-6">
      <header className="flex flex-col gap-3">
        <Badge variant="outline">Small-business workforce generator</Badge>
        <h1 className="font-heading text-3xl tracking-tight md:text-4xl">
          MaxAIE
        </h1>
        <p className="max-w-2xl text-muted-foreground">
          Describe the business and generate a folder of agent roles. The folder
          tells your AI assistant to leave every customer message, quote, and
          public post for your approval.
        </p>
        <p className="text-sm text-muted-foreground">
          {status?.modelReady
            ? `Model drafting is on (${status.provider}, ${status.model}).`
            : "Model drafting is off. MaxAIE still plans the brief and writes the folder, and drafting a task returns a review worksheet. To turn drafting on, set a key and a model name on the server."}
        </p>
        <p className="text-sm">
          <Link href="/guide" className="underline underline-offset-4">
            Read the user guide
          </Link>
        </p>
      </header>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,24rem)_minmax(0,1fr)]">
        <Card>
          <CardHeader>
            <CardTitle>Business</CardTitle>
            <CardDescription>
              Start with what the business does. Then generate the folder, or
              draft one task for review.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <Field label="Business name" htmlFor="name">
              <Input
                id="name"
                value={name}
                onChange={(event) => editBusiness(setName, event.target.value)}
                aria-invalid={error === "Give the business a name."}
              />
            </Field>
            <Field label="What the business does" htmlFor="offer">
              <Textarea
                id="offer"
                value={offer}
                onChange={(event) => editBusiness(setOffer, event.target.value)}
                rows={3}
              />
            </Field>
            <Field label="Customers" htmlFor="customers">
              <Textarea
                id="customers"
                value={customers}
                onChange={(event) => editBusiness(setCustomers, event.target.value)}
                rows={2}
              />
            </Field>
            <Field label="Services" htmlFor="services">
              <Input
                id="services"
                value={services}
                onChange={(event) => editBusiness(setServices, event.target.value)}
                placeholder="repairs, quotes, maintenance"
              />
            </Field>
            <Field label="Tools already in use" htmlFor="tools">
              <Input
                id="tools"
                value={tools}
                onChange={(event) => setTools(event.target.value)}
                placeholder="inbox, calendar, spreadsheet"
              />
            </Field>
            <Field label="Limits" htmlFor="constraints">
              <Textarea
                id="constraints"
                value={constraints}
                onChange={(event) => setConstraints(event.target.value)}
                rows={2}
              />
            </Field>
            <Field label="Tone" htmlFor="tone">
              <Input
                id="tone"
                value={tone}
                onChange={(event) => setTone(event.target.value)}
              />
            </Field>

            <div className="flex flex-col gap-2">
              <Label htmlFor="preset">Preset</Label>
              <Select
                value={presetId}
                onValueChange={(value) => {
                  if (typeof value === "string") applyPreset(value);
                }}
              >
                <SelectTrigger id="preset" className="w-full">
                  <SelectValue>{preset?.name}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {PRESETS.map((item) => (
                    <SelectItem key={item.id} value={item.id}>
                      {item.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">{preset?.description}</p>
            </div>

            <Field label="Mission" htmlFor="mission">
              <Textarea
                id="mission"
                value={mission}
                onChange={(event) => editDirection("mission", event.target.value)}
                rows={3}
              />
            </Field>
            <Field label="Audience" htmlFor="audience">
              <Textarea
                id="audience"
                value={audience}
                onChange={(event) => editDirection("audience", event.target.value)}
                rows={2}
              />
            </Field>
            <Field label="Domains" htmlFor="domains">
              <Input
                id="domains"
                value={domains}
                onChange={(event) => editDirection("domains", event.target.value)}
              />
            </Field>

            {error ? (
              <p
                role="alert"
                className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive"
              >
                {error}
              </p>
            ) : null}
            {briefNotice ? (
              <p className="text-sm text-muted-foreground">{briefNotice}</p>
            ) : null}

            <Button onClick={tailor} disabled={busy} variant="outline" className="w-full">
              {busy ? <LoaderCircle className="animate-spin" /> : null}
              Draft the brief
            </Button>
            <Button onClick={generate} disabled={busy} className="w-full">
              {busy ? <LoaderCircle className="animate-spin" /> : <Sparkles />}
              Generate workforce
            </Button>
          </CardContent>
        </Card>

        <div className="flex flex-col gap-6">
          <Card className="min-h-[28rem]">
            <CardHeader className="border-b">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <CardTitle>Generated folder</CardTitle>
                  <CardDescription>
                    {result
                      ? `${result.files.length} files for ${result.brief.name}`
                      : "Generate a workforce to preview the files."}
                  </CardDescription>
                </div>
                <Button variant="outline" onClick={downloadZip} disabled={!result}>
                  <Download />
                  Download zip
                </Button>
              </div>
            </CardHeader>
            <CardContent className="pt-4">
              {!result ? (
                <div className="flex min-h-64 flex-col items-start justify-center gap-2 text-sm text-muted-foreground">
                  <p>No workforce yet.</p>
                  <p>
                    Describe the business and generate. You can inspect each file
                    before downloading the zip.
                  </p>
                </div>
              ) : (
                <Tabs defaultValue="files">
                  <TabsList>
                    <TabsTrigger value="files">Files</TabsTrigger>
                    <TabsTrigger value="roster">Roster</TabsTrigger>
                  </TabsList>
                  <TabsContent value="files" className="mt-4">
                    <div className="grid gap-4 md:grid-cols-[14rem_minmax(0,1fr)]">
                      <ul className="max-h-[28rem] overflow-auto rounded-lg border p-2 text-xs">
                        {result.files.map((file) => (
                          <li key={file.path}>
                            <button
                              type="button"
                              onClick={() => setSelectedPath(file.path)}
                              className={`w-full rounded-md px-2 py-1 text-left hover:bg-muted ${
                                selectedFile?.path === file.path ? "bg-muted" : ""
                              }`}
                            >
                              {file.path}
                            </button>
                          </li>
                        ))}
                      </ul>
                      <pre className="max-h-[28rem] overflow-auto rounded-lg bg-muted/60 p-3 text-xs leading-5 whitespace-pre-wrap">
                        {selectedFile?.content || "(empty file)"}
                      </pre>
                    </div>
                  </TabsContent>
                  <TabsContent value="roster" className="mt-4">
                    <ul className="grid gap-2 sm:grid-cols-2">
                      {rosterCards(result).map((agent) => (
                        <li key={agent.id} className="rounded-lg border p-3">
                          <div className="flex items-center justify-between gap-2">
                            <p className="font-medium">{agent.name}</p>
                            <Badge variant="secondary">{agent.model}</Badge>
                          </div>
                          <p className="mt-1 text-muted-foreground">{agent.summary}</p>
                        </li>
                      ))}
                    </ul>
                  </TabsContent>
                </Tabs>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Draft a task</CardTitle>
              <CardDescription>
                After the folder exists, draft one real job. The result stays a
                draft until you approve it.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              <Textarea
                value={task}
                onChange={(event) => setTask(event.target.value)}
                rows={4}
                disabled={!result}
              />
              <Button onClick={draftWork} disabled={!result || busy} className="w-full sm:w-auto">
                Draft this task
              </Button>
              {taskNotice ? (
                <p className="text-sm text-muted-foreground">{taskNotice}</p>
              ) : null}
              {draft ? (
                <pre className="max-h-[32rem] overflow-auto rounded-lg bg-muted/60 p-3 text-xs leading-5 whitespace-pre-wrap">
                  {draft}
                </pre>
              ) : (
                <p className="text-sm text-muted-foreground">
                  {result
                    ? "No draft yet."
                    : "Generate a workforce before drafting a task."}
                </p>
              )}
              {review.length > 0 ? (
                <ul className="list-disc pl-5 text-sm text-muted-foreground">
                  {review.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              ) : null}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

function Field({
  label,
  htmlFor,
  children,
}: {
  label: string;
  htmlFor: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
    </div>
  );
}

function rosterCards(result: GeneratedWorkforce) {
  const cards = result.preset.agents.flatMap((agent) => [
    agent,
    ...(agent.subAgents ?? []),
  ]);
  for (const domain of result.brief.domains) {
    cards.push({
      id: `${domain}-specialist`,
      name: `${titleCase(domain)} Specialist`,
      model: "standard",
      summary: `Adds ${domain} language, workflows, and caution zones.`,
      identity: "",
      responsibilities: [],
      deliverables: [],
      standards: [],
      interactsWith: [],
    });
  }
  return cards;
}
