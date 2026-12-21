<div align="center">

# 🔥 Catalyst

**5 minutes a day. Keep your streak lit.**

A daily quiz for Indian schools that runs on one shared family phone, with no app to install.

**[Open the live site →](https://catalyst-inky-eight.vercel.app/)** 

**[Watch the demo video ▶](https://www.youtube.com/watch?v=rTqqQrS8dtI)**

Next.js 16 · React 19 · Tailwind CSS 4 · Supabase · Google Gemini · Vercel

<table width="100%">
  <tr>
    <td align="center" width="33%"><img src="docs/screenshots/1-teacher-quiz-ready.png" width="240" alt="Teacher: quiz ready with a WhatsApp link"><br><b>Teacher</b><br>Lesson in, checked quiz out</td>
    <td align="center" width="33%"><img src="docs/screenshots/2-child-quiz.png" width="240" alt="Child: a quiz question with Read aloud"><br><b>Child</b><br>5 minutes on the family phone</td>
    <td align="center" width="33%"><img src="docs/screenshots/3-parent-report-hindi.png" width="240" alt="Parent: weekly report in Hindi"><br><b>Parent</b><br>A weekly report in Hindi</td>
  </tr>
</table>

</div>

---

## Contents

- [The problem](#the-problem)
- [What Catalyst does](#what-catalyst-does)
- [Screens](#screens)
- [Try it](#try-it)
- [How it works](#how-it-works)
- [Data model](#data-model)
- [Security and privacy](#security-and-privacy)
- [Testing](#testing)
- [Run it yourself](#run-it-yourself)
- [Deploy on Vercel](#deploy-on-vercel)
- [Project structure](#project-structure)
- [Limitations and next steps](#limitations-and-next-steps)
- [Built by](#built-by)

---

## The problem

One teacher in an Indian classroom often has 40 or more children and no time to check who understood today's lesson. Homework apps assume each child has a phone, an email address and a quiet hour. Most families have **one** smartphone, shared, often only in the evening. The parents may not read English.

So the gaps show up weeks later, in the exam.

## What Catalyst does

| Who | Time | What happens |
|---|---|---|
| 👩‍🏫 **Teacher** | 30 seconds | Logs the lesson: type it, **say it** with the Speak button, or **photograph the board**. Catalyst writes questions from the class's own chapter PDF, and a second AI checks each one. One WhatsApp link goes to the class. |
| 🧒 **Child** | 5 minutes | Opens the link on the family phone, taps a **secret picture and a 4-digit PIN** (no email, no password) and plays. Their past mistakes come back as revision until they stick. |
| 👪 **Parent** | Once a week | Gets a short report in **English and Hindi**: what was learned, what's still shaky, and one thing to try at home. One login covers all their children. |
| ☀️ **Teacher, next morning** | 1 minute | Sees "24 / 32 practised", the question most children got wrong, a 2-minute reteach idea, and who hasn't practised for 3 days. |

### What makes it different

- **Built for one shared phone.** The parent logs in once. Each child "takes the phone" with their picture and PIN. Taking the phone back needs the parent's PIN, so children can't open the parent's view.
- **Questions you can trust.** A second AI (the *verifier*) checks every question: exactly one right answer, the right level for the grade, and a match to the source. It fixes or flags any that fail. Each question shows its source, like *Chapter 1, p. 2*.
- **Revision that targets the actual mistake.** A missed question comes back two days later, reworded but testing **the same fact**, with the same right answer. Code checks the answer; the AI isn't just trusted. Two right in a row and it counts as learned.
- **Mistakes explained, not just marked.** Each wrong option records the misconception behind it. That one piece of data drives the child's feedback, the teacher's reteach tip and the parent's report.
- **Hindi where it matters.** The parent's weekly report comes in English and Hindi.
- **🔊 Read aloud.** Every question, answer and explanation can be read out in an Indian English voice, for children still learning to read. It uses the phone's own voice, so it works offline too.
- **Works without signal.** Today's quiz saves itself on the phone. With no signal, the child still plays it, and the answers are sent automatically when the signal comes back.

---

## Screens

<table width="100%">
  <tr>
    <td align="center" width="33%"><img src="docs/screenshots/4-child-feedback.png" width="240" alt="A wrong answer: the right answer and why"><br><b>Mistakes explained</b><br>The right answer and why, then revision later</td>
    <td align="center" width="33%"><img src="docs/screenshots/5-morning-summary.png" width="240" alt="Teacher's morning summary for class 7B"><br><b>Next morning</b><br>Who practised, what confused them, a reteach idea</td>
    <td align="center" width="33%"><img src="docs/screenshots/6-offline.png" width="240" alt="No signal: saved quiz still plays"><br><b>Ready for no signal</b><br>Today's quiz saves to the phone and plays offline</td>
  </tr>
</table>

---

## Try it

Open **[catalyst-inky-eight.vercel.app](https://catalyst-inky-eight.vercel.app/)** and tap **Try it with the demo accounts**.
No texts are actually sent, so every login code is **`123456`**.

| Account | Phone | Then |
|---|---|---|
| Ms. Rao, teacher | `+91 99887 76655` | password `chalk2026` |
| Mr. Khan, new teacher | `+91 91234 56789` | code, then he sets a password |
| Neha Sharma, parent | `+91 98765 43210` | code, then parent PIN `1234` |
| Children on Neha's phone | | Riya ⭐ star `1111` · Arjun 🪁 kite `2222` · Meera is new, so Neha adds her |

The demo screens show these values in a yellow hint where you need them. Class **7B already has three school days of history**, so the morning summary and revision have something to show straight away.

> **Tip:** use a normal browser window for the teacher and a private (incognito) window for the family phone.

<details>
<summary><b>A 3-minute tour</b></summary>

1. **Teacher:** log in as Ms. Rao → **Make today's quiz** for 7B (try the photo or Speak button) → review the questions → copy the WhatsApp link.
2. **Family phone:** open the link → log in as Neha → hand the phone to Riya → play. One question is Riya's revision of *cellulose vs starch* from earlier in the week.
3. **Next morning:** tap your initials → **Demo tools → Next day** → open Ms. Rao's summary for 7B. Then, as Neha, open **Reports** for the weekly report in English and Hindi.

**Demo tools** (tap your initials once logged in) has the demo clock (**Next day**), **Replay the parent's first-time setup** and **Reset the demo**.

</details>

---

## How it works

### The daily loop

```mermaid
flowchart LR
    T["👩‍🏫 Teacher<br/>logs today's lesson"] --> Q["🤖 Questions written<br/>and checked"]
    Q --> W["💬 One WhatsApp link<br/>to the class"]
    W --> C["🧒 Child plays<br/>5 minutes, evening"]
    C --> M[("🧠 Revision memory")]
    M -->|"mistakes come back"| C
    C --> S["☀️ Morning summary<br/>for the teacher"]
    C --> P["👪 Weekly report<br/>for the parent"]
    S -->|"reteach in 2 min"| T
```

### From lesson to quiz: the AI chain

Several AI steps run one after another, and each checks the one before it. Code checks the result too.

```mermaid
flowchart TD
    subgraph IN["Teacher input"]
        A1["⌨️ Typed topic"]
        A2["🎙️ Speak button"]
        A3["📷 Board photo"] --> R["Board reader AI<br/>photo → topic"]
        D["📄 Chapter PDF<br/>uploaded once"] --> X["Text read page by page"]
    end

    A1 & A2 & R --> TOPIC["Lesson topic"]
    TOPIC & X --> WR["✍️ Writer AI<br/>questions + why + the misconception<br/>behind each wrong option + source page"]
    WR --> VF{"🔍 Verifier AI<br/>One right answer?<br/>Right for the grade?<br/>Matches the source?"}
    VF -->|"passes"| OK["✅ Checked"]
    VF -->|"problem"| FIX["🛠️ Fixed, with a note<br/>for the teacher"]
    OK & FIX --> CODE["Code checks<br/>4 options · valid answer · real page numbers"]
    CODE --> REV["Teacher reviews<br/>edit or replace any question"]
    REV --> LINK["🔗 Share code, e.g. G7-B3NV"]
```

### On the family phone

```mermaid
sequenceDiagram
    autonumber
    actor P as Parent
    actor K as Child
    participant App as Catalyst
    participant DB as Supabase

    P->>App: Opens the WhatsApp link
    App->>P: Login with phone + code (once a month)
    P->>App: Hands the phone to a child
    K->>App: Taps secret picture + 4-digit PIN
    App->>DB: Builds today's quiz<br/>(today's lesson + due revision)
    loop Each question
        K->>App: Picks an answer
        App->>DB: Saves the attempt, updates revision memory
        App->>K: A cheer, or the right answer and why
    end
    App->>K: 🔥 Streak lit, "Give the phone back"
    K->>App: Gives the phone back
    App->>P: Parent PIN needed to see the parent view
```

Each quiz mixes **today's lesson** with **revision**:

| Quiz size | Today | Revision |
|---|---|---|
| 5 | 3 | 2 |
| 10 | 6 | 4 |
| 15 | 9 | 6 |

The quiz opens at 4 PM and closes at 9 PM. A child who missed earlier days gets **catch-up** questions from those lessons.

### Without signal

Many families have patchy mobile data, so the quiz doesn't depend on it:

```mermaid
flowchart LR
    A["📶 Child opens Catalyst<br/>with signal"] --> B["📥 Today's quiz saves<br/>itself on the phone"]
    B --> C{"Signal later?"}
    C -->|"yes"| D["Plays online as usual"]
    C -->|"no, or drops mid-quiz"| E["📴 Plays the saved copy<br/>answers checked on the phone"]
    E --> F["Answers wait on the phone"]
    F -->|"signal back"| G["✅ Sent automatically<br/>streak, revision, teacher summary"]
```

- **How:** a service worker keeps a copy of a small "play without signal" page. Opening Catalyst with no signal shows the quizzes saved on that phone. If the signal drops in the middle of a quiz, a *Keep playing without signal* link carries on from the same question.
- **Answers stay hidden.** The saved copy holds no readable answers, only a fingerprint (sha256) of the right option. The phone learns whether a pick was right only after the child picks. Each explanation is locked (AES-GCM) with a key made from the right answer, so it opens only after answering. Someone determined could work it out with developer tools; nothing is visible in the page.
- **Counts the same.** Answers sent later go through the same code as online answers: first answer counts, revision memory, streaks and the teacher's summary.
- **Can't be faked.** Each saved quiz carries a signed token (HMAC), so answers can only be sent in for the child who downloaded it. Answers more than 3 days late don't count.

### Revision memory

Every fact a child gets wrong is tracked on its own, per child.

```mermaid
stateDiagram-v2
    direction LR
    [*] --> Due: answered wrong<br/>back in 2 days
    Due --> Improving: right<br/>back in 3 days
    Improving --> Learned: right again
    Improving --> Due: wrong<br/>back in 2 days
    Due --> Due: wrong again<br/>simpler version next time
    Learned --> [*]
```

When a fact comes back, the **Variant AI** rewrites the question with different wording but the same fact and the same right answer. Code rejects any variant whose answer doesn't match. After two wrong answers in a row, the child gets a simpler version.

### Login

Teachers and parents log in with a phone number. Each session has a *stage*, so a half-finished login can't open any page.

```mermaid
stateDiagram-v2
    direction LR
    [*] --> Phone
    Phone --> Password: returning teacher
    Phone --> Code: parent, or new teacher
    Password --> Ready
    Password --> Code: forgot password
    Code --> NewPassword: new teacher / reset
    Code --> Ready: parent
    NewPassword --> Ready
    Ready --> [*]: 30-day session
```

After 5 wrong tries, the account is locked for 5 minutes. Children never get a session of their own. They act on the parent's session (`acting_child_id`), which is why taking the phone back asks for the parent's PIN.

### Architecture

```mermaid
flowchart LR
    subgraph Phone["📱 Browser"]
        UI["Pages<br/>React 19 + Tailwind"]
    end
    subgraph Vercel["▲ Vercel"]
        SA["Server Components<br/>+ Server Actions"]
        AF["Background work<br/>after()"]
    end
    subgraph Supabase["Supabase"]
        PG[("Postgres<br/>RLS on every table")]
        ST[("Storage<br/>private 'documents' bucket")]
    end
    G["Google Gemini<br/>main + backup model"]

    UI <-->|"httpOnly session cookie"| SA
    SA <-->|"secret key, server only"| PG
    UI -->|"one-time signed upload link"| ST
    SA --> ST
    SA <--> G
    AF --> G
    AF --> PG
```

- **Server only.** Every database call runs on the server. The browser never gets a database key.
- **Background work.** Revision variants are written with `after()` while the child keeps playing, so they don't slow the quiz.
- **Resilient AI.** `lib/ai.ts` retries when the model is busy, then falls back to a backup model. Every AI reply is checked against a zod schema.
- **Large files go direct.** Chapter PDFs upload straight from the phone to private storage, so they skip Vercel's request size limit.

---

## Data model

```mermaid
erDiagram
    classes ||--o{ people : "children in"
    people  ||--o{ classes : "teaches"
    people  ||--o{ people : "parent of"
    classes ||--o{ documents : "chapters"
    classes ||--o{ lessons : "has"
    people  ||--o{ lessons : "logged by"
    documents |o--o{ lessons : "source for"
    lessons ||--o{ questions : "has"
    documents |o--o{ questions : "source page from"
    questions |o--o{ questions : "variant of"
    people  ||--o{ quizzes : "plays"
    quizzes ||--o{ attempts : "has"
    questions ||--o{ attempts : "answered in"
    people  ||--o{ review_items : "revises"
    questions |o--o{ review_items : "last asked"
    classes ||--o{ insights : "morning summary"
    people  ||--o{ reports : "weekly report"
    people  ||--o{ sessions : "logged in"
    people  ||--o{ ai_usage : "uses AI"

    classes {
        uuid id PK
        int grade
        text name
        uuid teacher_id FK
    }
    people {
        uuid id PK
        text role "teacher, parent, child"
        text name
        text phone "unique"
        uuid class_id FK "children"
        uuid parent_id FK "children"
        text secret_picture "children"
        text pin_hash "bcrypt"
        text password_hash "bcrypt"
        timestamptz consent_at "parents"
    }
    documents {
        uuid id PK
        uuid class_id FK
        text title
        text storage_path
        jsonb pages "text per page"
        text status
    }
    lessons {
        uuid id PK
        uuid class_id FK
        uuid teacher_id FK
        text topic
        date lesson_date
        int question_count "5, 10, 15"
        text difficulty
        text share_code "unique"
    }
    questions {
        uuid id PK
        uuid lesson_id FK
        uuid source_doc_id FK
        uuid based_on_question_id FK
        text concept "never shown to children"
        text stem
        jsonb options
        int answer_index
        text why
        jsonb mistakes "misconception per option"
        text origin "lesson, variant"
        boolean simpler
        boolean checked
    }
    quizzes {
        uuid id PK
        uuid child_id FK
        date quiz_date
        uuid_array question_ids
        timestamptz finished_at
    }
    attempts {
        uuid id PK
        uuid quiz_id FK
        uuid question_id FK
        uuid child_id FK
        int chosen_index
        boolean is_correct
    }
    review_items {
        uuid child_id PK
        text concept PK
        uuid last_question_id FK
        date due_on
        int right_streak
        int wrong_streak
        text status "due, learned"
    }
    insights {
        uuid id PK
        uuid class_id FK
        date for_date
        jsonb body
    }
    reports {
        uuid id PK
        uuid child_id FK
        date week_start
        text text_en
        text text_hi
    }
    sessions {
        uuid id PK
        text token_hash "sha256"
        uuid person_id FK
        uuid acting_child_id FK
        text stage
        timestamptz expires_at
    }
    ai_usage {
        bigint id PK
        uuid person_id FK
        text kind
        timestamptz created_at
    }
```

A few things to know:

- **One `people` table** holds teachers, parents and children. `role` tells them apart; a child points to its class and its parent.
- **`review_items`** is the revision memory: one row per child per fact (`concept`).
- **`insights`** and **`reports`** are cached AI output, so each summary and report is written only once.
- **`settings`** holds `demo_today`, the demo clock. **`reset_demo()`** (in `seed.sql`) rebuilds all the demo data. Only the server can run it.

---

## Security and privacy

- 🔒 **Row Level Security is on for every table.** The browser's keys can read nothing. All access goes through the server with Supabase's secret key.
- 🔑 **Passwords and PINs** are hashed with bcrypt. **Sessions** are random tokens, stored only as sha256 hashes, in an httpOnly cookie.
- 🚫 **Lockout:** 5 wrong tries lock the login for 5 minutes.
- 📄 **Chapter PDFs** go to a private bucket, through a one-time upload link.
- 🧒 **Children's data:** the AI sees lesson content and answer counts. The only personal detail it gets is a child's first name, for the parent's report. Children never see a question's concept label, so the label can't give away the answer.
- ✅ **Consent:** a parent's consent is recorded before any child data is shown.
- ⏱️ **Daily AI limits** per teacher protect the shared demo's quota.
- 🛡️ **Headers:** `X-Frame-Options: DENY`, `nosniff`, a strict referrer policy, and camera and microphone allowed only for this site.
- 📴 **Offline answers** are signed per child and quiz, so nobody can send in answers for someone else.
- 🎭 **All demo data is made up.**

---

## Testing

**170 automated end-to-end checks** in [`tests/`](tests/). A real browser clicks through Catalyst as a teacher, parent and child, against a stand-in database and AI, so the tests need no keys and touch no real data.

| Area | What's checked |
|---|---|
| Teacher | Lessons, chapter PDFs and broken files, board photos, background quiz-making with a slow, failed or stuck AI, daily AI limits |
| Child | Picture + PIN login and lockout, two weeks of quizzes, streaks, revision of the exact mistake, catch-up, read-aloud |
| Parent | Setup and consent, adding a child, pass-the-phone, the weekly report in English and Hindi |
| Reliability | Dropped connections on Check and Finish, two tabs answering one question, **playing with the network cut and syncing later**, forged offline tokens |
| Going public | Health check, security headers, demo tools need a login, demo reset |

```bash
pip install playwright && python -m playwright install chromium
python tests/run.py
```

The SQL (`supabase/*.sql`, including `reset_demo()`) was tested separately on a real Postgres.

**Not tested yet:** real classrooms and families, very old Android phones, screen readers such as TalkBack, and the quality of real Gemini questions at scale (the verifier AI checks each one at runtime).

---

## Run it yourself

**You need:** Node.js 20+, a free [Supabase](https://supabase.com) project, and a [Google AI Studio](https://aistudio.google.com) API key.

**1. Get the code**

```bash
git clone https://github.com/tamannaa-rath/catalyst.git
cd catalyst
npm install
```

**2. Set up the database.** In Supabase → **SQL Editor**, run each file from `supabase/` in this order:

```mermaid
flowchart LR
    A[schema.sql] --> B[login.sql] --> C[phase1.sql] --> D[phase2.sql] --> E[phase3.sql]
    E --> F[phase4.sql] --> G[phase5.sql] --> H[phase6.sql] --> I[phase7.sql] --> K[phase8.sql] --> J["seed.sql 🌱"]
```

Run `seed.sql` again at any time to reset the demo.

**3. Add your settings.** Copy `.env.example` to `.env.local` and fill it in:

| Variable | What it is |
|---|---|
| `SUPABASE_URL` | Supabase → Project Settings → API → Project URL |
| `SUPABASE_SECRET_KEY` | Supabase **secret** key. Server only; never commit it. |
| `GEMINI_API_KEY` | From Google AI Studio |
| `GEMINI_MODEL` | A Gemini model your key can use |
| `GEMINI_FALLBACK_MODEL` | *Optional.* Used when the main model is busy. |
| `LOGIN_DEMO_CODE` | The login code, since texts aren't sent. Default `123456`. |
| `DEMO_HINTS` | Set to `off` to hide the yellow demo hints. |

To see which models your key can use:

```bash
curl "https://generativelanguage.googleapis.com/v1beta/models?key=YOUR_KEY"
```

**4. Run it**

```bash
npm run dev
```

Open <http://localhost:3000>. <http://localhost:3000/api/health> should say `{"ok":true}`.

---

## Deploy on Vercel

1. Push to GitHub, and check that `.env.local` **isn't** committed.
2. On Vercel: **Add New → Project → Import** your repo. Next.js is detected.
3. Under **Environment Variables**, add every variable from the table above.
4. Click **Deploy**. Skip the Supabase integration: your existing project already has the data.
5. Check `https://<your-app>.vercel.app/api/health`.

After that, every push to `main` deploys automatically.

---

## Project structure

```
catalyst/
├── supabase/              SQL: schema, one file per phase, seed + reset_demo()
└── src/
    ├── app/
    │   ├── login/         phone → password or code → new password
    │   ├── teacher/       log a lesson, review questions, chapter library, morning summary
    │   ├── q/[code]/      the WhatsApp link a class receives
    │   ├── parent/        first-time setup, PIN, children, pass-the-phone, weekly report
    │   ├── student/       home, quiz, done, review, class flames
    │   ├── switch/        "Who's using the phone?"
    │   ├── demo/          demo clock, replay setup, reset
    │   └── api/health/    deployment check
    ├── components/        buttons, cards, PIN pad, secret pictures, flame
    └── lib/
        ├── ai.ts          Gemini calls: retries, backup model, schema checks
        ├── quiz.ts        writer + verifier + variant AIs
        ├── revision.ts    revision memory rules
        ├── insights.ts    teacher's morning summary
        ├── report.ts      parent's weekly report (English + Hindi)
        ├── documents.ts   chapter PDFs
        ├── session.ts     sessions and login stages
        ├── auth.ts        passwords, PINs, codes, lockout
        └── limits.ts      daily AI limits
```

---

## Limitations and next steps

- **Login codes aren't texted yet.** Every code is `123456`. Next: an SMS or WhatsApp code provider.
- **The class link is shared by hand** on WhatsApp. Next: the WhatsApp Business API, with the weekly report sent as a message.
- **The demo clock.** "Today" is a setting, so you can move through the days. Real use would follow the actual date.
- **Language.** The child's quiz is in English; the parent's report is in English and Hindi. Next: quizzes in Hindi and other Indian languages.
- **Offline needs one visit with signal.** The quiz has to be saved once (any time that day). The teacher's side and the weekly report still need a connection. Not yet tested on very old Android phones.
- **Carry the flame.** The same quiz, as a running game.

---

## Built By

[Tamanna Rath](https://github.com/tamannaa-rath) 🌷
