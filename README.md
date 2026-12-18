# Catalyst

**5 minutes a day. Keep your streak lit.**

A daily quiz for Indian schools that works on one shared family phone, with no app to install.
The teacher logs the lesson in 30 seconds. Each child gets a 5-minute quiz on today's lesson, plus revision of their own past mistakes. Parents get a short weekly report in English and Hindi.

**Live demo:** _add your Vercel link here_ · **Video:** _add your video link here_

---

## The problem

In most Indian classrooms one teacher has 40+ children and no time to check who actually understood today's lesson. Homework apps assume every child has their own phone, an email address and a quiet hour. Most families have **one** smartphone, shared, often only in the evening, and parents who may not read English.

So the gap shows up weeks later, in the exam.

## What Catalyst does

| Who | Time | What happens |
|---|---|---|
| **Teacher** | 30 seconds | Types, **says** (Speak button) or **photographs the board**. Catalyst writes the questions from the class's own chapter PDF, and a second AI checks every question before it goes out. Share one WhatsApp link with the class. |
| **Child** | 5 minutes | Opens the link on the family phone, taps their **secret picture + 4-digit PIN** (no email, no password), and plays. Their own past mistakes come back as revision until they stick. Streaks and "flames lit" for the class. |
| **Parent** | Once a week | Sees what was learned, what's still shaky, and one thing to do at home, in **English and Hindi**. Manages several children on one phone. |
| **Teacher, next morning** | 1 minute | "24 / 32 practised. Most mixed up X. Reteach in 2 minutes: try opening with…", plus who hasn't practised for 3 days (seen only by the teacher). |

### What makes it different

- **Built for one shared phone.** The parent logs in once; each child "takes the phone" with a picture and PIN. Handing the phone back needs the parent's PIN, so children can't reach the parent's view.
- **Questions you can trust.** A second AI (the verifier) checks each question for a single right answer, grade-appropriate wording and match to the source, and fixes or flags it. Each question shows where it came from ("Chapter 1, p. 2").
- **Revision that targets the actual mistake.** A missed question comes back 2 days later as a reworded question that tests *the same fact*, with the same right answer (checked in code, not just trusted to the AI). Two right in a row and it's learned. Struggling twice in a row gets a simpler version.
- **Mistakes explained, not just marked.** Every wrong option carries the misconception behind it, which powers the child's feedback, the teacher's reteach tip and the parent's report.
- **Hindi where it matters.** The weekly report is written in both languages.

## Try it

Open the live demo and tap **Try it: demo accounts**. Texts aren't really sent, so every login code is **123456**.

| Account | Phone | Then |
|---|---|---|
| Ms. Rao (teacher) | +91 99887 76655 | password `chalk2026` |
| Mr. Khan (new teacher) | +91 91234 56789 | code, then he creates a password |
| Neha Sharma (parent) | +91 98765 43210 | code, then parent PIN `1234` |
| On Neha's phone | | Riya: ⭐ star + `1111` · Arjun: 🪁 kite + `2222` · Meera is new: Neha adds her |

The demo screens show these values in a yellow hint where they're needed.
Class 7B starts with **three school days of history**, so Ms. Rao's morning summary and Riya's revision have something to show straight away.

**A 3-minute tour:**

1. **Teacher** (normal browser window): log in as Ms. Rao → *Make today's quiz* for 7B (try the photo or Speak button) → review the questions → copy the WhatsApp link.
2. **Family phone** (private window): open the link → log in as Neha → hand the phone to Riya → play. One question is her revision of "cellulose vs starch" from earlier in the week.
3. **Next morning:** Demo tools → *Next day* → Ms. Rao's summary for 7B. Neha → Reports for the weekly report in English and Hindi.

Demo tools (`/demo`, after logging in) has the demo clock, *Replay the parent's first-time setup* and *Reset the demo*.

## How it works

```mermaid
flowchart LR
  subgraph Teacher
    A[Lesson: typed, spoken<br/>or board photo] --> B[Chapter PDF<br/>pages picked]
  end
  B --> W[Writer AI<br/>questions + misconception<br/>for each wrong option]
  W --> V[Verifier AI<br/>one right answer? grade level?<br/>matches source? fix or flag]
  V --> R[Teacher reviews<br/>edit / replace]
  R --> L[WhatsApp link]
  L --> C[Child plays on family phone<br/>today + revision]
  C --> M[(Revision memory<br/>per child, per fact)]
  M -->|due again in 2 days| X[Variant AI<br/>same fact, new wording,<br/>same answer, checked in code]
  X --> C
  C --> S[Morning summary AI<br/>reteach tip for teacher]
  C --> P[Weekly report AI<br/>English + Hindi for parent]
```

**Stack:** Next.js 16 (App Router, Server Actions, Partial Prerendering) · React 19 · Tailwind CSS 4 · Supabase (Postgres + Storage) · Google Gemini · deployed on Vercel.

**Security and privacy**

- All data access is on the server with Supabase's secret key. Row Level Security is on for every table, so the browser's keys can read nothing.
- Passwords and PINs are bcrypt-hashed. Sessions are random tokens stored hashed, in an httpOnly cookie. Five wrong tries lock the account for 5 minutes.
- Chapter PDFs go to a private storage bucket, straight from the phone, through a one-time upload link.
- The AI sees lesson content and answer counts. The only personal detail it gets is a child's first name, for the parent's report. No surnames, phone numbers or other children's results.
- Daily limits on AI actions per teacher protect the shared demo.
- Parent consent is recorded before any child data is shown. All data in the demo is made up.

## Run it yourself

You need Node.js 20+, a free [Supabase](https://supabase.com) project and a [Google AI Studio](https://aistudio.google.com) API key.

1. **Database.** In Supabase → SQL Editor, run the files in `supabase/` **in this order**:
   `schema.sql` → `login.sql` → `phase1.sql` → `phase2.sql` → `phase3.sql` → `phase4.sql` → `phase5.sql` → `phase6.sql` → `phase7.sql` → `seed.sql`
   Running `seed.sql` again at any time resets the demo.
2. **Settings.** Copy `.env.example` to `.env.local` and fill it in.
3. **Run:**
   ```bash
   npm install
   npm run dev
   ```
   Open http://localhost:3000. Check http://localhost:3000/api/health says `{"ok":true}`.

## Deploy on Vercel

1. Push the repo to GitHub. Make sure `.env.local` is **not** in it.
2. In Vercel: **Add New → Project** → import the repo. Framework: Next.js (detected).
3. **Environment Variables:** add every name from `.env.example` with your values.
4. **Deploy.** Then open `https://<your-app>.vercel.app/api/health` → `{"ok":true}`.
5. Log in with each demo account once to check.

## Limitations and next steps

- Login codes aren't really texted yet (every code is 123456). Next: an SMS or WhatsApp OTP provider.
- The class link is shared by hand on WhatsApp. Next: the WhatsApp Business API, plus the weekly report as a WhatsApp message.
- The "today" date is a demo clock, so judges can move through days. In real use it's the actual date.
- Children's quiz screens are in English; the parent report is English + Hindi. Next: Hindi and other Indian languages for the quiz.
- Next: **Carry the flame**, the same quiz as a running game.

## How this was built

_Confirm or edit this section before submitting:_ built by [@tamannaa-rath](https://github.com/tamannaa-rath) in December 2026. The idea, product design, wireframes and testing are mine. **AI assistance:** Claude (Anthropic) helped write much of the code, the SQL and this README, under my direction. Catalyst itself uses Google Gemini at runtime to write, check and reword questions and to write the summaries and reports.

All names, phone numbers and results in the demo are made up.
