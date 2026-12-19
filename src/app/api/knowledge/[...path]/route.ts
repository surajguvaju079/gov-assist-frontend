import type { NextRequest } from "next/server";

const allowed =
  /^(health|readiness|auth\/(admin\/login|register|login|logout|me)|documents(?:\/[a-f0-9-]+(?:\/(file|reindex|pages\/[1-9][0-9]{0,2}))?)?|search|query|history(?:\/[a-f0-9-]+\/feedback)?)$/;
async function proxy(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> },
) {
  const { path } = await context.params;
  const resource = path.join("/");
  if (!allowed.test(resource))
    return Response.json({ detail: "Not found." }, { status: 404 });
  if (!["GET", "HEAD"].includes(request.method)) {
    const origin = request.headers.get("origin");
    const expectedOrigin = `${request.nextUrl.protocol}//${request.headers.get("host")}`;
    if (origin && origin !== expectedOrigin)
      return Response.json({ detail: "Origin not allowed." }, { status: 403 });
  }
  const headers = new Headers();
  for (const key of ["cookie", "content-type"]) {
    const value = request.headers.get(key);
    if (value) headers.set(key, value);
  }
  const maxBytes = 11 * 1024 * 1024;
  if (Number(request.headers.get("content-length")) > maxBytes)
    return Response.json({ detail: "Request too large." }, { status: 413 });
  let body: Uint8Array | undefined;
  if (!["GET", "HEAD"].includes(request.method) && request.body) {
    const reader = request.body.getReader();
    const chunks: Uint8Array[] = [];
    let length = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      length += value.byteLength;
      if (length > maxBytes) {
        await reader.cancel();
        return Response.json({ detail: "Request too large." }, { status: 413 });
      }
      chunks.push(value);
    }
    body = new Uint8Array(length);
    let offset = 0;
    for (const chunk of chunks) {
      body.set(chunk, offset);
      offset += chunk.byteLength;
    }
  }
  try {
    const base = process.env.KNOWLEDGE_API_URL ?? "http://127.0.0.1:8000";
    const upstream = await fetch(`${base.replace(/\/$/, "")}/${resource}`, {
      method: request.method,
      headers,
      body: body as BodyInit | undefined,
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(150000),
    });
    const responseHeaders = new Headers({
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    });
    for (const key of ["content-type", "content-disposition", "set-cookie"]) {
      const value = upstream.headers.get(key);
      if (value) responseHeaders.set(key, value);
    }
    return new Response(upstream.body, {
      status: upstream.status,
      headers: responseHeaders,
    });
  } catch {
    return Response.json(
      {
        detail:
          "The document service is currently unavailable. Please try again shortly.",
      },
      { status: 503 },
    );
  }
}
export { proxy as GET, proxy as POST, proxy as DELETE };
