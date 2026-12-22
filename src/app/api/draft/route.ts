import { refuseCrossSite, readJsonBody } from "@/lib/http/guard";
import { readLlmConfig } from "@/lib/llm/config";
import { allowModelCall } from "@/lib/llm/limit";
import { draftTask } from "@/lib/llm/work";
import type { WorkforceBrief } from "@/lib/workforce/types";

export async function POST(request: Request) {
  const blocked = refuseCrossSite(request);
  if (blocked) return blocked;

  try {
    const body = (await readJsonBody(request)) as {
      brief?: Partial<WorkforceBrief>;
      task?: unknown;
    };
    if (!body.brief || typeof body.brief !== "object") {
      return Response.json({ error: "Generate a workforce before drafting a task." }, { status: 400 });
    }
    if (readLlmConfig() && !allowModelCall()) {
      return Response.json(
        { error: "Model drafting is paused for a few minutes. Try again shortly." },
        { status: 429 },
      );
    }
    const task = typeof body.task === "string" ? body.task : "";
    const result = await draftTask(body.brief, task);
    return Response.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not draft the task.";
    return Response.json({ error: message }, { status: 400 });
  }
}
