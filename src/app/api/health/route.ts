import { connection } from "next/server";
import { db } from "@/lib/db";

// For checking a deployment: is the app up and can it reach the database? Says nothing else.
export async function GET() {
  await connection();
  const { error } = await db.from("settings").select("key").eq("key", "demo_today").maybeSingle();
  return Response.json({ ok: !error }, { status: error ? 503 : 200, headers: { "cache-control": "no-store" } });
}
