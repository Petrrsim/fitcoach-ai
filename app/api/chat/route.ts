import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  const { message, sessionId } = await req.json();

  if (!message || typeof message !== "string") {
    return NextResponse.json({ error: "message is required" }, { status: 400 });
  }

  const webhookUrl = process.env.N8N_WEBHOOK_URL;
  if (!webhookUrl) {
    return NextResponse.json({ error: "webhook not configured" }, { status: 500 });
  }

  try {
    const res = await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message, sessionId }),
    });

    if (!res.ok) {
      const text = await res.text();
      console.error("n8n error:", res.status, text);
      return NextResponse.json({ error: "upstream error" }, { status: 502 });
    }

    const data = await res.json();
    return NextResponse.json({ output: data.output ?? "" });
  } catch (err) {
    console.error("fetch error:", err);
    return NextResponse.json({ error: "network error" }, { status: 503 });
  }
}
