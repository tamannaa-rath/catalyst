import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { ButtonLink } from "@/components/ui";
import { Flame } from "@/components/Flame";
import { Screen } from "@/components/ui";
import { getToday } from "@/lib/db";
import { familySession, setupStep } from "@/lib/family";
import { weekReport, type TopicStatus } from "@/lib/report";
import { ParentHeader } from "./ParentHeader";
import { ParentTabs } from "./ParentTabs";

// P7 · This week: a calm weekly report for one child at a time, in English or Hindi.
type Params = Promise<{ child?: string; lang?: string }>;

export default function ParentHome({ searchParams }: { searchParams: Params }) {
  return (
    <Screen>
      <Suspense fallback={<p className="pt-10 text-center font-semibold text-muted">Loading…</p>}>
        <Week searchParams={searchParams} />
      </Suspense>
    </Screen>
  );
}

const T = {
  en: {
    hi: "Hi", week: "This week", practised: (n: number) => `Practised ${n} of 5 days`, improving: (n: string) => `How ${n} is improving`,
    help: "ONE WAY TO HELP", never: "Catalyst never compares your child with classmates or shows a rank.",
    nothing: (n: string) => `${n} hasn't practised this week yet. A good time is right after school.`,
    notSet: (n: string) => `${n} isn't set up yet`, notSetBody: (n: string) => `${n} needs a secret picture and 4 numbers to start. Takes about a minute.`,
    setUp: "Set up now", hand: (n: string) => `Hand the phone to ${n}`, none: "No children are confirmed on this phone yet.",
    status: { practising: "Still practising", getting: "Getting there", improved: "Improved", steady: "Steady" } as Record<TopicStatus, string>,
  },
  hi: {
    hi: "नमस्ते", week: "यह हफ़्ता", practised: (n: number) => `5 में से ${n} दिन अभ्यास किया`, improving: (n: string) => `${n} कैसे सुधर रहे हैं`,
    help: "मदद का एक तरीका", never: "Catalyst आपके बच्चे की तुलना कभी दूसरे बच्चों से नहीं करता और न ही रैंक दिखाता है।",
    nothing: (n: string) => `${n} ने इस हफ़्ते अभी अभ्यास नहीं किया है। स्कूल के ठीक बाद अच्छा समय है।`,
    notSet: (n: string) => `${n} की लॉगिन अभी तैयार नहीं है`, notSetBody: (n: string) => `शुरू करने के लिए ${n} को एक गुप्त तस्वीर और 4 अंक चुनने हैं। लगभग एक मिनट लगेगा।`,
    setUp: "अभी तैयार करें", hand: (n: string) => `फ़ोन ${n} को दें`, none: "इस फ़ोन पर अभी कोई बच्चा जुड़ा नहीं है।",
    status: { practising: "अभी अभ्यास जारी", getting: "बेहतर हो रहा है", improved: "सुधार हुआ", steady: "पक्का है" } as Record<TopicStatus, string>,
  },
};

const PILL: Record<TopicStatus, string> = {
  practising: "bg-marigold-wash text-[#6E4A00]",
  getting: "bg-brand-soft text-brand",
  improved: "bg-mint-wash text-go-dark",
  steady: "bg-bg text-muted",
};

async function Week({ searchParams }: { searchParams: Params }) {
  const f = await familySession();
  if (!f) redirect("/login");
  if (f.session.acting) redirect("/student");
  const step = setupStep(f);
  if (step) redirect(step);

  const { child: wanted, lang } = await searchParams;
  const hi = lang === "hi";
  const t = hi ? T.hi : T.en;
  const me = f.session.owner;
  const kid = f.children.find((c) => c.id === wanted) ?? f.children[0];
  const q = (params: Record<string, string | undefined>) =>
    "/parent?" + new URLSearchParams(Object.entries({ child: kid?.id, lang: hi ? "hi" : undefined, ...params }).filter(([, v]) => v) as [string, string][]).toString();

  return (
    <>
      <ParentHeader name={me.name} />
      <div className="flex items-start justify-between gap-3">
        <h1 className="text-[32px] leading-tight font-extrabold">{t.hi} {me.name.split(" ")[0]}!</h1>
        {/* Language switch: the whole report, AI tip included, in English or Hindi */}
        <div className="flex shrink-0 rounded-full bg-white p-1 shadow-[0_3px_0_var(--color-line)]" role="group" aria-label="Language">
          <Link href={q({ lang: undefined })} className={`min-h-9 rounded-full px-3 py-1.5 text-sm font-extrabold no-underline ${!hi ? "bg-brand text-white" : "text-muted"}`}>EN</Link>
          <Link href={q({ lang: "hi" })} lang="hi" className={`min-h-9 rounded-full px-3 py-1.5 text-sm font-extrabold no-underline ${hi ? "bg-brand text-white" : "text-muted"}`}>हिंदी</Link>
        </div>
      </div>

      {!kid ? (
        <p className="rounded-2xl bg-marigold-wash p-4 font-semibold">{t.none}</p>
      ) : (
        <>
          {f.children.length > 1 && (
            <div className="flex gap-2 overflow-x-auto" role="tablist">
              {f.children.map((c) => (
                <Link key={c.id} href={q({ child: c.id })} role="tab" aria-selected={c.id === kid.id}
                  className={`flex min-h-11 items-center gap-2 rounded-full px-4 font-extrabold no-underline ${c.id === kid.id ? "bg-brand text-white" : "bg-white text-ink shadow-[0_3px_0_var(--color-line)]"}`}>
                  {c.name}
                </Link>
              ))}
            </div>
          )}
          <Suspense fallback={<p className="font-semibold text-muted">…</p>}>
            <Report kid={kid} hi={hi} />
          </Suspense>
        </>
      )}
      <ParentTabs active="week" hi={hi} />
    </>
  );
}

async function Report({ kid, hi }: { kid: { id: string; name: string; grade: number; ready: boolean }; hi: boolean }) {
  const t = hi ? T.hi : T.en;
  if (!kid.ready) {
    return (
      <div className="flex flex-col gap-3 rounded-[22px] bg-white p-4 shadow-[0_4px_0_var(--color-line)]">
        <h2 className="text-xl font-extrabold">{t.notSet(kid.name)}</h2>
        <p className="font-semibold text-muted">{t.notSetBody(kid.name)}</p>
        <ButtonLink href={`/parent/handover?kids=${kid.id}`}>{t.setUp}</ButtonLink>
      </div>
    );
  }
  const r = await weekReport(kid, await getToday());
  return (
    <div lang={hi ? "hi" : "en"} className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 rounded-[22px] bg-white p-4 shadow-[0_4px_0_var(--color-line)]">
        <h2 className="text-xl font-extrabold">{t.practised(r.practised)}</h2>
        <div className="flex justify-between">
          {r.days.map((d) => (
            <span key={d.date} className={`flex size-12 items-center justify-center rounded-full ${d.lit ? "bg-marigold-wash" : "bg-bg"} ${d.isToday ? "ring-3 ring-brand-light" : ""}`}>
              <Flame size={26} lit={d.lit} />
            </span>
          ))}
        </div>
      </div>

      {r.topics.length ? (
        <div className="flex flex-col gap-3 rounded-[22px] bg-white p-4 shadow-[0_4px_0_var(--color-line)]">
          <h2 className="text-xl font-extrabold">{t.improving(kid.name)}</h2>
          <ul className="flex flex-col gap-2">
            {r.topics.map((tp) => (
              <li key={tp.concept} className="flex items-center justify-between gap-3">
                <span className="font-bold">{hi && tp.conceptHi ? tp.conceptHi : tp.concept}</span>
                <span className={`shrink-0 rounded-full px-3 py-1 text-[13px] font-extrabold ${PILL[tp.status]}`}>{t.status[tp.status]}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <p className="rounded-[22px] bg-white p-4 font-semibold text-muted shadow-[0_4px_0_var(--color-line)]">{t.nothing(kid.name)}</p>
      )}

      {r.tip && (
        <div className="flex flex-col gap-2 rounded-[22px] bg-mint-wash p-4 shadow-[0_4px_0_var(--color-mint-soft)]">
          <span className="text-[12px] font-extrabold tracking-wide text-go-dark">{t.help}</span>
          <p className="text-lg leading-snug font-extrabold">{hi ? r.tip.hi : r.tip.en}</p>
        </div>
      )}

      <p className="text-center text-[13px] font-bold text-muted">{t.never}</p>
      <ButtonLink href={`/student/login/${kid.id}`} tone="plain">{t.hand(kid.name)}</ButtonLink>
    </div>
  );
}
