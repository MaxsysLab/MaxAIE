import { refuseCrossSite, readJsonBody } from "@/lib/http/guard";
import { allowModelCall } from "@/lib/llm/limit";
import { tailorBusiness } from "@/lib/llm/work";
import { readLlmConfig } from "@/lib/llm/config";
import type { BusinessIntake } from "@/lib/workforce/plan";

export async function POST(request: Request) {
  const blocked = refuseCrossSite(request);
  if (blocked) return blocked;

  try {
    const body = (await readJsonBody(request)) as Partial<BusinessIntake>;
    if (readLlmConfig() && !allowModelCall()) {
      return Response.json(
        { error: "Model drafting is paused for a few minutes. Try again shortly." },
        { status: 429 },
      );
    }

    const result = await tailorBusiness({
      name: text(body.name),
      offer: text(body.offer),
      customers: text(body.customers),
      services: text(body.services),
      tools: text(body.tools),
      constraints: text(body.constraints),
      tone: text(body.tone),
    });
    return Response.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not draft the brief.";
    return Response.json({ error: message }, { status: 400 });
  }
}

function text(value: unknown): string {
  return typeof value === "string" ? value : "";
}
