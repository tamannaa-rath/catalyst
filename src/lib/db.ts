import "server-only"; // build fails if this file is ever imported into browser code
import { createClient } from "@supabase/supabase-js";

const url = process.env.SUPABASE_URL;
const secret = process.env.SUPABASE_SECRET_KEY;
if (!url || !secret) throw new Error("Missing SUPABASE_URL or SUPABASE_SECRET_KEY in .env.local");

export const db = createClient(url, secret, { auth: { persistSession: false } });

// "Today" for the whole app. Comes from the database so the Next day button can move it.
export async function getToday(): Promise<string> {
  const { data, error } = await db.from("settings").select("value").eq("key", "demo_today").single();
  if (error) throw new Error(`Could not read demo_today: ${error.message}`);
  return data.value;
}