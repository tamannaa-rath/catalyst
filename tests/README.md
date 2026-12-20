# End-to-end tests

Real browser, real app, **stand-in database and AI.** Each test clicks through Catalyst the way a teacher, parent or child would, and checks what appears on screen and what gets saved.

The app runs with [`stand-in/standin.mjs`](stand-in/standin.mjs) loaded. It answers every Supabase (database and storage) and Gemini request from a local JSON file, so the tests need **no accounts, no API keys and no internet**, cost nothing, and never touch real data. The AI stand-in also lets tests force the hard cases: a slow AI, a failing AI, or a broken PDF.

## What's covered

| Test | What it checks |
|---|---|
| `test_two_weeks.py` | Two school weeks in class 7B: lessons, quizzes, streaks, revision that brings back the exact mistake, catch-up, and the teacher's morning summary |
| `test_logins.py` | Passwords, login codes, new teachers, wrong tries and lockout, the parent PIN, children's picture + PIN, and the "forgot" flows |
| `test_parent.py` | First-time setup and consent, adding a child, pass-the-phone, and the weekly report in English and Hindi |
| `test_chapters.py` | Chapter PDF upload (and broken or wrong files), questions from the chosen pages with page labels, and the board photo |
| `test_demo_tools.py` | Health check, security headers, landing page, demo tools needing a login, daily AI limits, demo reset, and the seeded history |
| `test_background_quiz.py` | Quizzes made in the background: the page answers straight away, a slow or failed AI, Try again, and a stuck lesson |
| `test_answers.py` | Two tabs answering one question (the first answer counts, and the screen matches it), and a dropped connection on Finish |
| `test_read_aloud.py` | What is read aloud and in which voice, Stop, and stopping when the question changes |
| `test_offline_save_status.py` | The "saved for offline" line: saving, saved, and a visible failure |
| `test_offline.py` | No signal: the quiz saves to the phone, plays with the network cut, answers are sent when it's back and counted once, and forged tokens are rejected. Runs on a production build. |

## Run them

You need Node.js 20+ (as for the app) and Python 3.10+.

```bash
npm install
pip install playwright
python -m playwright install chromium

python tests/run.py                  # everything, about 15–20 minutes
python tests/run.py --skip-offline   # skip the production build and offline test
python tests/run.py --only logins    # one test
```

The runner starts the app on ports 3123 (dev) and 3124 (production), resets the stand-in's data before each test, and prints a summary. Screenshots and server logs go to `tests/.data/`, which git ignores.

Environment values the runner sets win over your `.env.local`, so your real Supabase and Gemini keys are never used during a test run.

## Limits

- The AI stand-in returns fixed, made-up questions. These tests check how the app *handles* AI answers, not how good real Gemini questions are. Question quality is checked by the verifier AI at runtime and by hand.
- The stand-in imitates the parts of Supabase the app uses. The SQL itself (`supabase/*.sql`, including `reset_demo()`) was tested separately on a real Postgres.
- Browsers are Chromium only. No real phones, screen readers or old Android versions yet.
