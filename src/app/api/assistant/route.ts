import { answerQuestion } from "@/lib/services";
export async function POST(request: Request) {
  if (Number(request.headers.get("content-length")) > 8192)
    return Response.json({ error: "Request too large." }, { status: 413 });
  try {
    const raw = await request.text();
    if (raw.length > 8192)
      return Response.json({ error: "Request too large." }, { status: 413 });
    const body: unknown = JSON.parse(raw);
    if (
      !body ||
      typeof body !== "object" ||
      !("message" in body) ||
      typeof body.message !== "string" ||
      !body.message.trim() ||
      body.message.length > 1000
    )
      return Response.json(
        { error: "Enter a question between 1 and 1,000 characters." },
        { status: 400 },
      );
    if ("language" in body && body.language !== "en" && body.language !== "ne")
      return Response.json({ error: "Unsupported language." }, { status: 400 });
    return Response.json(
      answerQuestion(
        body.message.trim(),
        "language" in body && body.language === "ne" ? "ne" : "en",
      ),
    );
  } catch {
    return Response.json(
      { error: "Send a valid JSON request." },
      { status: 400 },
    );
  }
}
