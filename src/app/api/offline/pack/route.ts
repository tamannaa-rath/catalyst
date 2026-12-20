import { connection } from "next/server";
import { db, getToday } from "@/lib/db";
import { buildPack } from "@/lib/offlinePack";
import { getMe } from "@/lib/session";
import { cleanWhy } from "@/lib/why";

// GET: today's quiz for the child using the phone, to save for playing without signal.
export async function GET() {
  await connection();
  const me = await getMe();
  if (me?.role !== "child") return Response.json({ error: "Only a child's quiz can be saved." }, { status: 401 });

  try {
    const pack = await buildPack(me, await getToday(), async (id) => {
      const { data } = await db.from("questions").select("answer_index, why").eq("id", id).maybeSingle();
      return data ? { answer_index: data.answer_index, why: cleanWhy(data.why) } : null;
    });
    return Response.json({ pack }, { headers: { "cache-control": "no-store" } });
  } catch (e) {
    console.error("[offline/pack] failed:", e); // the details go to the server logs (Vercel → Logs)
    return Response.json({ error: "server error" }, { status: 500 });
  }
}
