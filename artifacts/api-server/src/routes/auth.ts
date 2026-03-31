import { Router, type IRouter } from "express";
import { createClient } from "@supabase/supabase-js";

const router: IRouter = Router();

function getSupabaseClient() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_ANON_KEY;
  if (!url || !key) {
    throw new Error("SUPABASE_URL and SUPABASE_ANON_KEY must be set");
  }
  return createClient(url, key);
}

router.post("/login", async (req, res) => {
  try {
    const { username, password } = req.body as { username: string; password: string };

    if (!username || !password) {
      res.status(400).json({ error: "Username and password are required" });
      return;
    }

    const supabase = getSupabaseClient();

    const { data, error } = await supabase
      .from("custom_users")
      .select("id, username, password")
      .eq("username", username)
      .single();

    if (error || !data) {
      res.status(401).json({ error: "Invalid username or password" });
      return;
    }

    if (data.password !== password) {
      res.status(401).json({ error: "Invalid username or password" });
      return;
    }

    (req.session as any).userId = data.id;
    (req.session as any).username = data.username;

    res.json({
      success: true,
      user: {
        id: data.id,
        username: data.username,
      },
    });
  } catch (err) {
    req.log.error({ err }, "Login error");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/logout", (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      req.log.error({ err }, "Logout error");
      res.status(500).json({ error: "Failed to logout" });
      return;
    }
    res.json({ success: true, message: "Logged out" });
  });
});

router.get("/me", (req, res) => {
  const session = req.session as any;
  if (!session.userId) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }
  res.json({
    user: {
      id: session.userId,
      username: session.username,
    },
  });
});

export default router;
