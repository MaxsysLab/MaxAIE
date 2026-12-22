import { connection } from "next/server";
import { publicLlmStatus } from "@/lib/llm/config";

export async function GET() {
  await connection();
  return Response.json(publicLlmStatus());
}
