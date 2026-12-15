import { connection } from "next/server";
import { db, getToday } from "@/lib/db";

export async function GET() {
  await connection(); // always run this at request time, never at build time

  try {
    const [classes, children, today] = await Promise.all([
      db.from("classes").select("name, grade").order("grade"),
      db.from("people").select("id", { count: "exact", head: true }).eq("role", "child"),
      getToday(),
    ]);
    if (classes.error) throw classes.error;
    if (children.error) throw children.error;
    return Response.json({ today, classes: classes.data, children: children.count });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 500 });
  }
}