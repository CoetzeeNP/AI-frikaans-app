import { Router, type IRouter } from "express";
import { getSupabaseClient } from "../lib/supabase";

const router: IRouter = Router();

function requireAuth(req: any, res: any): string | null {
  const userId = (req.session as any).userId;
  if (!userId) {
    res.status(401).json({ error: "Not authenticated" });
    return null;
  }
  return userId;
}

router.get("/data", async (req, res) => {
  try {
    const userId = requireAuth(req, res);
    if (!userId) return;

    const supabase = getSupabaseClient();

    const [{ data: messages }, { data: interactions }] = await Promise.all([
      supabase.from("chat_messages").select("*").order("created_at", { ascending: false }),
      supabase.from("chat_interactions").select("*").order("created_at", { ascending: false }),
    ]);

    res.json({
      messages: (messages ?? []).map((m: any) => ({
        id: m.id,
        userId: m.user_id,
        sessionId: m.session_id,
        role: m.role,
        content: m.content,
        createdAt: m.created_at,
      })),
      interactions: (interactions ?? []).map((i: any) => ({
        id: i.id,
        userId: i.user_id,
        sessionId: i.session_id,
        messageId: i.message_id,
        interactionType: i.interaction_type,
        clarificationNeeded: i.clarification_needed ?? null,
        tutorReason: i.tutor_reason ?? null,
        createdAt: i.created_at,
      })),
    });
  } catch (err) {
    req.log.error({ err }, "Admin data error");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
