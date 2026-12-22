const MAX_BODY = 20_000;
const LOOPBACK = ["localhost", "127.0.0.1", "[::1]"];

/** Refuses a request that another website could have made someone's browser send. */
export function refuseCrossSite(request: Request): Response | null {
  // A name that was pointed at this machine to get past the browser's own checks.
  if (!allowedHost(request.headers.get("host"))) {
    return refuse("This address is not allowed. List it in ALLOWED_HOSTS on the server.", 403);
  }
  const site = request.headers.get("sec-fetch-site");
  if (site && site !== "same-origin" && site !== "none") {
    return refuse("Cross-site requests are refused.", 403);
  }
  // Another site's page cannot send this content type unless the server agrees to it.
  if (!request.headers.get("content-type")?.toLowerCase().startsWith("application/json")) {
    return refuse("Send the request as JSON.", 415);
  }
  return null;
}

export async function readJsonBody(request: Request): Promise<unknown> {
  const text = await readCapped(request);
  if (!text.trim()) {
    throw new Error("The request body is empty.");
  }
  return JSON.parse(text) as unknown;
}

/** Reads the body, and stops as soon as it passes the limit. */
async function readCapped(request: Request): Promise<string> {
  if (!request.body) return "";
  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let size = 0;
  let text = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return text + decoder.decode();
    size += value.byteLength;
    if (size > MAX_BODY) {
      await reader.cancel();
      throw new Error("That request is too large.");
    }
    text += decoder.decode(value, { stream: true });
  }
}

function allowedHost(header: string | null): boolean {
  if (!header) return false;
  let hostname: string;
  try {
    hostname = new URL(`http://${header}`).hostname;
  } catch {
    return false;
  }
  const extra = (process.env.ALLOWED_HOSTS ?? "")
    .split(",")
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);
  return LOOPBACK.includes(hostname) || extra.includes(hostname);
}

function refuse(error: string, status: number): Response {
  return Response.json({ error }, { status });
}
