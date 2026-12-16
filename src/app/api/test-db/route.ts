import { connection } from "next/server";
import bcrypt from "bcryptjs";
import { db, getToday } from "@/lib/db";

export async function GET() {
  await connection(); // always run this at request time, never at build time

  try {
    const [classes, children, today, rao] = await Promise.all([
      db.from("classes").select("name, grade").order("grade"),
      db.from("people").select("id", { count: "exact", head: true }).eq("role", "child"),
      getToday(),
      db.from("people").select("password_hash").eq("phone", "+919988776655").single(),
    ]);
    if (classes.error) throw classes.error;
    if (children.error) throw children.error;
    if (rao.error) throw new Error(`Ms. Rao not found (did login.sql and seed.sql run?): ${rao.error.message}`);

    // The seed hashes chalk2026 in Postgres; this checks the app can verify it.
    const login = rao.data.password_hash && (await bcrypt.compare("chalk2026", rao.data.password_hash))
      ? "ok"
      : "Ms. Rao's password does not match: re-run seed.sql";

    return Response.json({ today, classes: classes.data, children: children.count, login });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 500 });
  }
}