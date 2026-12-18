import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { TeacherBar } from "@/components/TeacherBar";
import { Screen } from "@/components/ui";
import { classDocuments } from "@/lib/documents";
import { requireRole } from "@/lib/session";
import { teacherClasses } from "@/lib/teacher";
import { deleteDocument } from "./actions";
import { Uploader } from "./Uploader";

// T5 · Class library: the chapters a class's quizzes can be written from.
export default function LibraryPage({ searchParams }: { searchParams: Promise<{ class?: string }> }) {
  return (
    <Screen>
      <Suspense fallback={<p className="pt-10 text-center font-semibold text-muted">Loading the library…</p>}>
        <Library searchParams={searchParams} />
      </Suspense>
    </Screen>
  );
}

async function Library({ searchParams }: { searchParams: Promise<{ class?: string }> }) {
  const me = await requireRole("teacher");
  const classes = await teacherClasses(me.id);
  if (!classes.length) redirect("/teacher");
  const wanted = (await searchParams).class;
  const cls = classes.find((c) => c.id === wanted) ?? classes[classes.length - 1];
  const docs = await classDocuments([cls.id]);

  return (
    <>
      <TeacherBar name={me.name} back={{ href: `/teacher?class=${cls.id}`, label: "Log a lesson" }} />
      <div>
        <h1 className="text-[32px] leading-tight font-extrabold">Class library</h1>
        <p className="font-semibold text-muted">Chapters Catalyst can write questions from. Pick them when you log a lesson.</p>
      </div>

      <div className="flex gap-2 overflow-x-auto" role="tablist" aria-label="Class">
        {classes.map((c) => (
          <Link key={c.id} href={`/teacher/library?class=${c.id}`} role="tab" aria-selected={c.id === cls.id}
            className={`flex min-h-11 shrink-0 items-center rounded-full px-4 font-extrabold no-underline ${c.id === cls.id ? "bg-brand text-white" : "bg-white text-ink shadow-[0_3px_0_var(--color-line)]"}`}>
            {c.name}
          </Link>
        ))}
      </div>

      <Uploader key={cls.id} classId={cls.id} className={cls.name} />

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-extrabold">{cls.name} chapters</h2>
        {docs.length === 0 && <p className="rounded-2xl bg-white p-4 font-semibold text-muted shadow-[0_4px_0_var(--color-line)]">No chapters yet. Add one above.</p>}
        {docs.map((d) => (
          <div key={d.id} className="flex items-center gap-3 rounded-[22px] bg-white p-4 shadow-[0_4px_0_var(--color-line)]">
            <span aria-hidden="true" className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-brand-soft font-heading text-lg font-extrabold">PDF</span>
            <div className="flex min-w-0 flex-1 flex-col">
              <span className="truncate font-extrabold">{d.title}</span>
              <span className={`text-[13px] font-bold ${d.status === "failed" ? "text-oops-ink" : d.status === "ready" ? "text-go-dark" : "text-muted"}`}>
                {d.status === "ready"
                  ? `${d.page_count} pages · ready${d.empty_pages ? ` · ${d.empty_pages} scanned page${d.empty_pages === 1 ? "" : "s"} skipped` : ""}`
                  : d.status === "failed" ? d.error ?? "Couldn't read it" : d.status === "reading" ? "Still reading…" : "Upload didn't finish"}
              </span>
            </div>
            <form action={deleteDocument}>
              <input type="hidden" name="docId" value={d.id} />
              <button type="submit" aria-label={`Remove ${d.title}`} className="min-h-11 rounded-xl px-3 font-extrabold text-muted">Remove</button>
            </form>
          </div>
        ))}
      </section>
    </>
  );
}
