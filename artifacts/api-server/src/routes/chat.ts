import { Router, type IRouter } from "express";
import OpenAI from "openai";
import { getSupabaseClient } from "../lib/supabase";

const router: IRouter = Router();

function getOpenAIClient() {
  const key = process.env.OPENAI_API_KEY;
  if (!key) throw new Error("OPENAI_API_KEY must be set");
  return new OpenAI({ apiKey: key });
}

function requireAuth(req: any, res: any): string | null {
  const userId = (req.session as any).userId;
  if (!userId) {
    res.status(401).json({ error: "Not authenticated" });
    return null;
  }
  return userId;
}

function stripHtml(html: string): string {
  return html
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, " ")
    .trim();
}

const SYSTEM_PROMPT = `You are a helpful AI assistant. Always respond using clean HTML markup only — no markdown, no plain text.
Use tags like <p>, <strong>, <em>, <ul>, <ol>, <li>, <h3>, <h4>, <code>, <pre><code> etc. as appropriate.
Keep responses clear, well-structured, and easy to read.`;

router.post("/message", async (req, res) => {
  try {
    const userId = requireAuth(req, res);
    if (!userId) return;

    const { message, sessionId } = req.body as { message: string; sessionId: string };

    if (!message || !sessionId) {
      res.status(400).json({ error: "message and sessionId are required" });
      return;
    }

    const supabase = getSupabaseClient();

    await supabase.from("chat_messages").insert({
      user_id: userId,
      session_id: sessionId,
      role: "user",
      content: message,
    });

    const { data: history } = await supabase
      .from("chat_messages")
      .select("role, content")
      .eq("session_id", sessionId)
      .order("created_at", { ascending: true });

    const openai = getOpenAIClient();
    const completion = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        ...(history ?? []).map((m: any) => ({
          role: m.role as "user" | "assistant",
          content: m.content,
        })),
      ],
    });

    const assistantHtml = completion.choices[0]?.message?.content ?? "";
    const assistantPlain = stripHtml(assistantHtml);

    const { data: saved } = await supabase
      .from("chat_messages")
      .insert({
        user_id: userId,
        session_id: sessionId,
        role: "assistant",
        content: assistantPlain,
      })
      .select()
      .single();

    res.json({
      message: {
        id: saved.id,
        role: saved.role,
        content: assistantHtml,
        sessionId: saved.session_id,
        createdAt: saved.created_at,
      },
    });
  } catch (err) {
    req.log.error({ err }, "Chat message error");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/history", async (req, res) => {
  try {
    const userId = requireAuth(req, res);
    if (!userId) return;

    const supabase = getSupabaseClient();

    const { data: messages } = await supabase
      .from("chat_messages")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: true });

    res.json({
      messages: (messages ?? []).map((m: any) => ({
        id: m.id,
        role: m.role,
        content: m.content,
        sessionId: m.session_id,
        createdAt: m.created_at,
      })),
    });
  } catch (err) {
    req.log.error({ err }, "Chat history error");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
