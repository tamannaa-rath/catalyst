"""No signal: the quiz saves to the phone, plays with the network cut, sends answers when it's back, signed tokens. Needs a production build."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import BASE, STORE_PATH, FILES, FIXTURES, SHOTS, launch  # noqa: E402
import json, re, time
from playwright.sync_api import sync_playwright
B=BASE; STORE=STORE_PATH
def st(): return json.load(open(STORE))
def ok(c,m): print(("PASS " if c else "FAIL ")+m, flush=True)
def demo_today(): return [s for s in st()["settings"] if s["key"]=="demo_today"][0]["value"]

def login_teacher(t):
    t.goto(B+"/login"); t.wait_for_load_state("networkidle"); t.fill("input[name=phone]","99887 76655"); t.get_by_role("button",name="Continue").click()
    t.wait_for_selector("input[name=password]"); t.wait_for_load_state("networkidle"); t.fill("input[name=password]","chalk2026"); t.get_by_role("button",name="Log in").click(); t.wait_for_url("**/teacher")
def make_lesson(t, topic):
    t.goto(B+"/teacher"); t.wait_for_load_state("networkidle"); t.select_option("select[name=classId]", label="Grade 7 · 7B"); t.fill("textarea[name=topic]", topic)
    t.get_by_role("button", name="Make today's quiz").click(); t.wait_for_selector("text=Quiz ready!", timeout=60000)
def riya_home(k):
    k.goto(B+"/login"); k.wait_for_load_state("networkidle"); k.fill("input[name=phone]","98765 43210"); k.get_by_role("button",name="Continue").click()
    k.wait_for_selector("input[name=code]"); k.wait_for_load_state("networkidle"); k.fill("input[name=code]","123456"); k.get_by_role("button",name="Continue").click()
    k.wait_for_load_state("networkidle"); k.wait_for_timeout(800)
    k.get_by_role("link", name="Hand the phone to Riya").click(); k.wait_for_selector("text=Hi Riya!"); k.wait_for_load_state("networkidle")
    k.get_by_role("radio", name="Star").click()
    for d in "1111": k.get_by_role("button", name=d, exact=True).click()
    k.wait_for_url("**/student")
def play_all(k, offline=True):
    n=0
    while True:
        k.wait_for_selector("[aria-live=polite] button")
        btn=k.locator("[aria-live=polite] button").last; label=btn.inner_text()
        if label.startswith("Check"):
            k.get_by_role("radio").first.click(); btn.click(); k.wait_for_selector("[aria-live=polite] h2"); n+=1; continue
        if "Finish" in label: btn.click(); return n
        btn.click()

with sync_playwright() as p:
    b=launch(p)
    T=b.new_context(viewport={"width":390,"height":844}); T.set_default_timeout(60000); t=T.new_page()
    login_teacher(t); make_lesson(t, "Respiration in plants")

    K=b.new_context(viewport={"width":390,"height":844}, service_workers="allow"); K.set_default_timeout(60000); k=K.new_page()
    errs=[]; k.on("pageerror", lambda e: errs.append(str(e)))
    riya_home(k)
    k.wait_for_selector("text=Saved on this phone", timeout=30000); ok(True, "home: today's quiz saves itself for offline")
    raw=k.evaluate("localStorage.getItem('catalyst:offline')"); data=json.loads(raw); saved=list(data.values())[0]; pack=saved["pack"]
    quiz=[q for q in st()["quizzes"] if q["id"]==pack["quizId"]][0]
    qs={q["id"]:q for q in st()["questions"]}
    leaks=[q for q in pack["questions"] if not q["answered"] and (qs[q["id"]]["why"][:25] in raw or "answer_index" in json.dumps(q))]
    ok(len(pack["questions"])==len(quiz["question_ids"]) and not leaks, f"saved quiz has {len(pack['questions'])} questions, no readable answers or explanations")

    # wait for the service worker to keep the offline page
    for _ in range(60):
        if k.evaluate("caches.match('/offline').then(r=>!!r)"): break
        k.wait_for_timeout(500)
    ok(k.evaluate("caches.match('/offline').then(r=>!!r)"), "phone keeps a copy of the offline page")

    # --- No signal at all ---
    K.set_offline(True)
    k.goto(B+"/student"); k.wait_for_selector("text=No signal right now", timeout=15000)
    ok("Riya's quiz" in k.locator("body").inner_text(), "no signal: opening Catalyst shows Riya's saved quiz")
    k.get_by_role("button", name=re.compile("Riya's quiz")).click()
    k.wait_for_selector("text=No signal needed")
    # check feedback is real: pick the right answer for Q1 and expect a cheer
    q1=qs[pack["questions"][0]["id"]]; k.get_by_role("radio").nth(q1["answer_index"]).click(); k.get_by_role("button", name="Check").click()
    k.wait_for_selector("[aria-live=polite] h2"); ok("Not quite" not in k.locator("[aria-live=polite]").inner_text(), "offline: right answer gets a cheer")
    why=k.locator("[aria-live=polite]").inner_text(); ok(q1["why"][:20].split()[0] in why, "offline: explanation unlocks after answering")
    k.locator("[aria-live=polite] button").last.click()
    # Q2: wrong answer
    q2=qs[pack["questions"][1]["id"]]; wrong=(q2["answer_index"]+1)%4
    k.get_by_role("radio").nth(wrong).click(); k.get_by_role("button", name="Check").click(); k.wait_for_selector("text=Not quite")
    ok(f"Right answer: {q2['options'][q2['answer_index']]}" in k.locator("[aria-live=polite]").inner_text(), "offline: wrong answer shows the right one")
    k.locator("[aria-live=polite] button").last.click()
    play_all(k)
    k.wait_for_selector("text=Well done, Riya!"); ok("as soon as there's signal" in k.locator("body").inner_text(), "offline: finish says answers are waiting to send")
    ok(len([a for a in st()["attempts"] if a["quiz_id"]==pack["quizId"]])==0, "nothing reached the server while offline")
    k.reload(); k.wait_for_selector("text=Waiting to send"); ok(True, "reload with no signal: still saved, marked waiting")

    # --- Signal back ---
    K.set_offline(False)
    for _ in range(40):
        at=[a for a in st()["attempts"] if a["quiz_id"]==pack["quizId"]]
        fq=[q for q in st()["quizzes"] if q["id"]==pack["quizId"]][0]
        if len(at)==len(pack["questions"]) and fq.get("finished_at"): break
        k.wait_for_timeout(500)
    ok(len(at)==len(pack["questions"]) and fq.get("finished_at"), f"signal back: {len(at)} answers sent and streak kept")
    a1=[a for a in at if a["question_id"]==q1["id"]][0]; a2=[a for a in at if a["question_id"]==q2["id"]][0]
    ok(a1["is_correct"] and not a2["is_correct"] and a2["chosen_index"]==wrong, "server marked them the same as the phone")
    ok(any(r["child_id"]==pack["childId"] and r["last_question_id"]==q2["id"] for r in st()["review_items"]), "missed question went into revision memory")
    k.wait_for_selector("text=Done", timeout=10000)

    # --- Can't send answers for someone else ---
    res=k.evaluate("""(p)=>fetch('/api/offline/sync',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({quizzes:[{childId:p.childId,quizId:p.quizId,token:'forged-token',answers:[],finished:true}]})}).then(r=>r.json())""", pack)
    ok(res["results"][0]["status"]=="rejected", "forged token rejected")

    # --- Signal drops in the middle of an online quiz ---
    t.goto(B+"/demo"); t.get_by_role("button", name=re.compile("Next day")).click(); t.wait_for_timeout(1500)
    make_lesson(t, "Transport in plants: xylem and phloem")
    k.goto(B+"/student"); k.wait_for_selector("text=Saved on this phone", timeout=30000)
    k.get_by_role("button", name="Start").click(); k.wait_for_url("**/student/quiz"); k.wait_for_selector("text=Check")
    k.get_by_role("radio").first.click(); k.get_by_role("button", name="Check").click(); k.wait_for_selector("[aria-live=polite] h2")
    k.locator("[aria-live=polite] button").last.click(); k.wait_for_selector("text=Check")
    K.set_offline(True)
    k.get_by_role("radio").first.click(); k.get_by_role("button", name="Check").click()
    k.wait_for_selector("text=Keep playing without signal"); ok(True, "signal drops mid-quiz: offers to keep playing")
    k.get_by_role("link", name="Keep playing without signal").click(); k.wait_for_selector("text=No signal needed")
    ok("2 of" in k.locator("body").inner_text(), "carries on from question 2 (question 1 already counted)")
    play_all(k); k.wait_for_selector("text=Well done, Riya!")
    K.set_offline(False)
    pack2=[s for s in json.loads(k.evaluate("localStorage.getItem('catalyst:offline')")).values() if s["pack"]["quizDate"]==demo_today()][0]["pack"]
    for _ in range(40):
        at=[a for a in st()["attempts"] if a["quiz_id"]==pack2["quizId"]]
        if len(at)==len(pack2["questions"]): break
        k.wait_for_timeout(500)
    ok(len(at)==len(pack2["questions"]) and len({a["question_id"] for a in at})==len(at), f"all {len(at)} answers saved once each")
    ok(not errs, f"no page errors {errs[:2]}")
    b.close()
