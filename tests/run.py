"""Runs Catalyst's end-to-end tests: real browser, real app, stand-in database and AI.

    python tests/run.py                 # everything (about 15 minutes)
    python tests/run.py --skip-offline  # skip the production build + offline test
    python tests/run.py --only logins   # one test (name without test_ / .py)

Nothing touches your real Supabase or Gemini: the app is started with tests/stand-in/standin.mjs, which
answers every database, storage and AI request from a local JSON file. See tests/README.md.
"""
import argparse, os, shutil, signal, subprocess, sys, time, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
DATA = os.path.join(HERE, ".data")
SNAPSHOT = os.path.join(HERE, "stand-in", "snapshot.json")
WIN = os.name == "nt"

# fresh: an empty demo (teachers, Neha, Riya, Arjun, Meera; no lessons yet)
# demo:  the data seed.sql makes, with class 7B's three days of history
SUITE = [
    ("two_weeks", "fresh"),
    ("logins", "fresh"),
    ("parent", "fresh"),
    ("chapters", "fresh"),
    ("demo_tools", "demo"),
    ("background_quiz", "demo"),
    ("answers", "demo"),
    ("read_aloud", "demo"),
    ("offline_save_status", "demo"),
]
OFFLINE = [("offline", "demo")]  # needs a production build (the service worker only runs there)

ENV = {
    **os.environ,
    # Values set here win over your .env.local, so the real keys are never used.
    "NODE_OPTIONS": "--import ./tests/stand-in/standin.mjs",
    "SUPABASE_URL": "https://mock.supabase.co",
    "SUPABASE_SECRET_KEY": "sb_secret_test_only",
    "GEMINI_API_KEY": "test-only",
    "GEMINI_MODEL": "mock",
    "GEMINI_FALLBACK_MODEL": "",
    "LOGIN_DEMO_CODE": "123456",
    "DEMO_HINTS": "on",
    "CATALYST_DATA": DATA,
    "NEXT_TELEMETRY_DISABLED": "1",
}


def reset(kind):
    os.makedirs(DATA, exist_ok=True)
    shutil.rmtree(os.path.join(DATA, "storage"), ignore_errors=True)
    store = os.path.join(DATA, "store.json")
    if kind == "demo":
        shutil.copyfile(SNAPSHOT, store)
    elif os.path.exists(store):
        os.remove(store)


def start(cmd, port):
    print(f"\n▶ {cmd}", flush=True)
    log = open(os.path.join(DATA, f"server-{port}.log"), "w")
    kw = {"creationflags": subprocess.CREATE_NEW_PROCESS_GROUP} if WIN else {"start_new_session": True}
    proc = subprocess.Popen(cmd, cwd=ROOT, env=ENV, shell=True, stdout=log, stderr=subprocess.STDOUT, **kw)
    url = f"http://localhost:{port}/api/health"
    for _ in range(180):
        try:
            if urllib.request.urlopen(url, timeout=5).status == 200:
                return proc
        except Exception:
            time.sleep(1)
    stop(proc)
    sys.exit(f"The app didn't start on port {port}. See tests/.data/server-{port}.log")


def stop(proc):
    if WIN:
        subprocess.run(f"taskkill /T /F /PID {proc.pid}", shell=True, capture_output=True)
    else:
        try:
            os.killpg(proc.pid, signal.SIGTERM)
        except ProcessLookupError:
            pass
    proc.wait(timeout=30)


def run(name, kind, port):
    reset(kind)
    # One request, so the stand-in makes its fresh data before the test reads it.
    urllib.request.urlopen(f"http://localhost:{port}/api/health", timeout=30).read()
    env = {**ENV, "CATALYST_URL": f"http://localhost:{port}"}
    t0 = time.time()
    out = subprocess.run([sys.executable, os.path.join(HERE, f"test_{name}.py")], env=env, capture_output=True, text=True, timeout=900)
    lines = (out.stdout + out.stderr).splitlines()
    passed = sum(l.startswith("PASS") for l in lines)
    failed = [l for l in lines if l.startswith("FAIL")]
    crashed = out.returncode != 0
    status = "✅" if not failed and not crashed and passed else "❌"
    print(f"{status} {name:<22} {passed:>3} passed  {len(failed)} failed  ({time.time() - t0:.0f}s)", flush=True)
    for l in failed:
        print("     " + l)
    if crashed:
        print("     crashed:\n       " + "\n       ".join(lines[-8:]))
    return passed, len(failed) + (1 if crashed or not passed else 0)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--only")
    ap.add_argument("--skip-offline", action="store_true")
    a = ap.parse_args()
    suite = [t for t in SUITE if not a.only or t[0] == a.only]
    offline = [] if a.skip_offline else [t for t in OFFLINE if not a.only or t[0] == a.only]
    total_pass = total_fail = 0

    if suite:
        reset("fresh")
        dev = start("npx next dev -p 3123", 3123)
        try:
            for name, kind in suite:
                p, f = run(name, kind, 3123)
                total_pass, total_fail = total_pass + p, total_fail + f
        finally:
            stop(dev)

    if offline:
        print("\n▶ npx next build  (the offline test needs a production build)", flush=True)
        build = subprocess.run("npx next build", cwd=ROOT, env=ENV, shell=True, capture_output=True, text=True)
        if build.returncode != 0:
            print(build.stdout[-2000:] + build.stderr[-2000:])
            sys.exit("Production build failed.")
        reset("demo")
        prod = start("npx next start -p 3124", 3124)
        try:
            for name, kind in offline:
                p, f = run(name, kind, 3124)
                total_pass, total_fail = total_pass + p, total_fail + f
        finally:
            stop(prod)

    print(f"\n{'✅' if total_fail == 0 else '❌'} {total_pass} checks passed, {total_fail} failed")
    sys.exit(1 if total_fail else 0)


if __name__ == "__main__":
    main()
