"use client";

import { useEffect, useMemo, useReducer, useState } from "react";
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
  directionOf,
  formReducer,
  generateWorkforce,
  INITIAL_FORM,
  listPresets,
  titleCase,
} from "@/lib/workforce";
import type { GeneratedWorkforce } from "@/lib/workforce";

const PRESETS = listPresets();

type ModelStatus = {
  modelReady: boolean;
  provider: string | null;
  model: string | null;
};

export function WorkforceGenerator() {
  // The business boxes, the preset, the three fields that follow them and what
  // "Draft the brief" did to them: see form-state.ts.
  const [form, dispatch] = useReducer(formReducer, INITIAL_FORM);
  const { intake, preset: presetId, error } = form;
  const { name, offer, customers, services, tools, constraints, tone } = intake;
  const { mission, audience, domains } = directionOf(form);
  const preset = PRESETS.find((item) => item.id === presetId) ?? PRESETS[0];
  const [result, setResult] = useState<GeneratedWorkforce | null>(null);
  const [selectedPath, setSelectedPath] = useState("AGENTS.md");
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<ModelStatus | null>(null);
  const [task, setTask] = useState(
    "A customer asked whether we can repair a dishwasher this week. Draft a reply that asks for the model number and does not promise a price or a day.",
  );
  const [draft, setDraft] = useState<string | null>(null);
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

  const setError = (message: string | null) => dispatch({ type: "error", message });

  async function tailor() {
    setBusy(true);
    setError(null);
    // The reply is about the form as it is now; a later change sets it aside.
    const { version } = form;
    try {
      const response = await fetch("/api/tailor", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(intake),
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
      dispatch({
        type: "drafted",
        version,
        brief: payload.brief,
        mode: payload.mode ?? "offline",
        notice: payload.notice ?? null,
      });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not draft the brief.");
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
                onChange={(event) => dispatch({ type: "business", field: "name", value: event.target.value })}
                aria-invalid={error === "Give the business a name."}
              />
            </Field>
            <Field label="What the business does" htmlFor="offer">
              <Textarea
                id="offer"
                value={offer}
                onChange={(event) => dispatch({ type: "business", field: "offer", value: event.target.value })}
                rows={3}
              />
            </Field>
            <Field label="Customers" htmlFor="customers">
              <Textarea
                id="customers"
                value={customers}
                onChange={(event) => dispatch({ type: "business", field: "customers", value: event.target.value })}
                rows={2}
              />
            </Field>
            <Field label="Services" htmlFor="services">
              <Input
                id="services"
                value={services}
                onChange={(event) => dispatch({ type: "business", field: "services", value: event.target.value })}
                placeholder="repairs, quotes, maintenance"
              />
            </Field>
            <Field label="Tools already in use" htmlFor="tools">
              <Input
                id="tools"
                value={tools}
                onChange={(event) => dispatch({ type: "business", field: "tools", value: event.target.value })}
                placeholder="inbox, calendar, spreadsheet"
              />
            </Field>
            <Field label="Limits" htmlFor="constraints">
              <Textarea
                id="constraints"
                value={constraints}
                onChange={(event) => dispatch({ type: "business", field: "constraints", value: event.target.value })}
                rows={2}
              />
            </Field>
            <Field label="Tone" htmlFor="tone">
              <Input
                id="tone"
                value={tone}
                onChange={(event) => dispatch({ type: "business", field: "tone", value: event.target.value })}
              />
            </Field>

            <div className="flex flex-col gap-2">
              <Label htmlFor="preset">Preset</Label>
              <Select
                value={presetId}
                onValueChange={(value) => {
                  if (typeof value === "string") dispatch({ type: "preset", preset: value });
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
                onChange={(event) => dispatch({ type: "direction", field: "mission", value: event.target.value })}
                rows={3}
              />
            </Field>
            <Field label="Audience" htmlFor="audience">
              <Textarea
                id="audience"
                value={audience}
                onChange={(event) => dispatch({ type: "direction", field: "audience", value: event.target.value })}
                rows={2}
              />
            </Field>
            <Field label="Domains" htmlFor="domains">
              <Input
                id="domains"
                value={domains}
                onChange={(event) => dispatch({ type: "direction", field: "domains", value: event.target.value })}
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
            {form.notice ? (
              <p className="text-sm text-muted-foreground">{form.notice}</p>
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
