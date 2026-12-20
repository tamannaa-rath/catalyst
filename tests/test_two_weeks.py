"""Two school weeks in class 7B: lessons, quizzes, streaks, revision of the exact mistake, catch-up, the teacher's morning summary."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import BASE, STORE_PATH, FILES, FIXTURES, SHOTS, launch  # noqa: E402
import json, re, time
from playwright.sync_api import sync_playwright
B=BASE; STORE=STORE_PATH
def st(): return json.load(open(STORE))
def set_day(d):
    s=st(); s["settings"][0]["value"]=d; json.dump(s,open(STORE,"w"))
def ok(cond,msg): print(("PASS " if cond else "FAIL ")+msg)
def shot(pg,name,full=False): pg.screenshot(path=f"{SHOTS}/p3_{name}.png", full_page=full)
CHEER="text=/Nice one|You got it|Brilliant|Spot on|Yes!|Not quite/"

with sync_playwright() as p:
    b=launch(p)
    T=b.new_context(viewport={"width":390,"height":844}); T.set_default_timeout(90000); t=T.new_page()
    K=b.new_context(viewport={"width":390,"height":844}); K.set_default_timeout(90000); k=K.new_page()
    errs=[]; [pg.on("pageerror", lambda e: errs.append(str(e))) for pg in (t,k)]
    set_day("2026-12-14")
    def login_phone(pg, num):
        pg.goto(B+"/login"); pg.wait_for_selector("text=Welcome to Catalyst"); pg.wait_for_load_state("networkidle")
        pg.fill("input[name=phone]", num); pg.get_by_role("button", name="Continue").click()
    def login_code(pg):
        pg.wait_for_selector("input[name=code]"); pg.wait_for_load_state("networkidle"); pg.fill("input[name=code]", "123456"); pg.get_by_role("button", name="Continue").click()
    login_phone(t, "99887 76655"); t.wait_for_selector("input[name=password]"); t.wait_for_load_state("networkidle")
    t.fill("input[name=password]", "chalk2026"); t.get_by_role("button", name="Log in").click(); t.wait_for_url("**/teacher")

    def make_lesson():
        t.goto(B+"/teacher"); t.wait_for_load_state("networkidle"); t.select_option("select[name=classId]", label="Grade 7 · 7B")
        t.fill("textarea[name=topic]", "Photosynthesis: chlorophyll, sunlight, glucose"); t.get_by_role("button", name="Make today's quiz").click()
        t.wait_for_selector("text=Quiz ready!", timeout=30000)
        return re.search(r"G7-[A-Z0-9]{4}", t.locator("body").inner_text()).group(0)
    def next_day():
        t.goto(B+"/demo"); t.wait_for_load_state("networkidle"); t.get_by_role("button", name="Next day →").click(); t.wait_for_timeout(1500)
        return st()["settings"][0]["value"]
    def answer(right):
        if right: k.get_by_role("radio", name=re.compile("Chlorophyll")).click()
        else: k.get_by_role("radio").filter(has_not_text="Chlorophyll").first.click()
        k.get_by_role("button", name="Check").click(); k.wait_for_selector(CHEER)
    def take(picks, shots_at=None):
        k.goto(B+"/student"); k.wait_for_load_state("networkidle"); k.get_by_role("button", name="Start").click(); k.wait_for_url("**/student/quiz")
        tags=[]
        for i,r in enumerate(picks):
            tags.append(k.locator("text=/\\d of \\d · (Today|Revision|Catch-up)/").inner_text())
            if shots_at==i: shot(k,"quiz_revision")
            answer(r)
            if i < len(picks)-1: k.get_by_role("button", name=re.compile("Continue|Got it, next")).click()
        k.get_by_role("button", name="Finish and keep my streak").click(); k.wait_for_url("**/student/done")
        return tags

    # ---------- Mon 14
    code=make_lesson(); body=t.locator("body").inner_text()
    ok("Every question checked by Catalyst · 1 reworded" in body, "T6: verifier ran, 1 question reworded"); shot(t,"t6")
    t.get_by_role("link", name="Review questions").click(); t.wait_for_selector("text=Q1 · TODAY")
    ok(t.locator("text=Reworded by Catalyst: the first draft had two correct answers.").count()==1, "T7 shows the verifier's note"); shot(t,"t7",True)
    k.goto(B+"/q/"+code); k.wait_for_url(re.compile(r"/login\?next=/q/")); k.wait_for_load_state("networkidle")
    k.fill("input[name=phone]", "98765 43210"); k.get_by_role("button", name="Continue").click(); login_code(k)
    k.wait_for_url("**/q/"+code); k.wait_for_selector("text=Tap your name."); k.wait_for_load_state("networkidle")
    k.get_by_role("link", name=re.compile("Riya")).click(); k.wait_for_selector("text=Hi Riya!"); k.wait_for_load_state("networkidle")
    k.get_by_role("radio", name="Star").click()
    for d in "1111": k.get_by_role("button", name=d, exact=True).click()
    k.wait_for_url("**/student"); k.wait_for_selector("text=Hi, Riya!")
    ok("3 new ·" in k.locator("body").inner_text() and "revision" not in k.locator("body").inner_text().split("TODAY'S QUIZ")[1][:80], "Mon home: 3 new, no revision yet")
    tags=take([False,True,True]); time.sleep(3)
    s=st(); riya=[x for x in s["people"] if x["name"]=="Riya"][0]["id"]
    items=[r for r in s["review_items"] if r["child_id"]==riya]
    ok(len(items)==1 and items[0]["status"]=="due" and items[0]["due_on"]=="2026-12-16", f"wrong answer -> revision item due Wed: {[(i['concept'],i['due_on']) for i in items]}")
    v=[q for q in s["questions"] if q.get("origin")=="variant"]
    ok(len(v)==1 and v[0]["based_on_question_id"]==items[0]["last_question_id"] and v[0]["checked"], "reworded question written in background and checked")
    k.get_by_role("link", name=re.compile("flames")).click(); k.wait_for_selector("text=This week's regulars")
    ok("Riya" in k.locator("ul").inner_text() and "Aarav" not in k.locator("body").inner_text(), "S6: Riya a regular, Aarav not named"); shot(k,"s6_mon")

    # ---------- Tue 15
    d=next_day(); ok(d=="2026-12-15", f"Next day -> {d}")
    t.goto(B+"/teacher"); t.wait_for_selector("text=Yesterday's results"); ok("1 of 2 flames lit" in t.locator("body").inner_text(), "T4 shows yesterday's results card"); shot(t,"t4_results",True)
    t.get_by_role("link", name=re.compile("7B")).click(); t.wait_for_selector("text=Yesterday in 7B", timeout=30000)
    body=t.locator("body").inner_text()
    ok("1 / 2" in body and "Most of the class mixed up" in body and "Try opening with" in body and "Q1:" in body, "T8: lit, reteach, opener, most-missed Q1")
    ok("NO PRACTICE" not in body, "T8: no 'no practice' list before 3 lesson days"); shot(t,"t8_tue",True)
    t.get_by_role("link", name="Log today's lesson").click(); t.wait_for_url(re.compile("/teacher\\?class="))
    t.wait_for_load_state("networkidle"); ok(t.input_value("select[name=classId]")==[c for c in st()["classes"] if c["name"]=="7B"][0]["id"], "Log today's lesson pre-selects 7B")
    make_lesson()
    k.goto(B+"/student"); k.wait_for_selector("text=/new/"); ok("3 new ·" in k.locator("body").inner_text(), "Tue: revision not due yet (3 new)")
    take([True,True,True])

    # ---------- Wed 16
    next_day(); make_lesson()
    k.goto(B+"/student"); k.wait_for_selector("text=TODAY'S QUIZ"); k.wait_for_selector("text=/new/"); home=k.locator("body").inner_text(); ok("3 new + 1 revision" in home, "Wed home: 3 new + 1 revision"); shot(k,"home_wed")
    tags=take([True,True,True,False], shots_at=3)
    ok(tags[3]=="4 of 4 · Revision", f"4th question is revision, tag shows no label: {tags[3]}")
    ok(tags[0]=="1 of 4 · Today · Photosynthesis", f"today's tag shows the lesson topic: {tags[0]}")
    ok(not any("CONCEPTLABEL" in t for t in tags), "no concept label in any tag")
    s=st(); q4=s["quizzes"][-1]["question_ids"][3]; q4row=[q for q in s["questions"] if q["id"]==q4][0]
    ok(q4row["stem"].startswith("VARIANT"), "revision uses the reworded question, not the original")
    ok(q4row["options"][q4row["answer_index"]]=="Chlorophyll", "reworded question kept the same right answer (drifted draft rejected)")
    time.sleep(3); s=st(); item=[r for r in s["review_items"] if r["child_id"]==riya][0]
    ok(item["wrong_streak"]==2 and item["due_on"]=="2026-12-18", f"missed again: wrong_streak 2, due Fri ({item['wrong_streak']}, {item['due_on']})")
    ok(any(q.get("simpler") and q.get("based_on_question_id")==q4 for q in s["questions"]), "an easier reworded question was written")

    # ---------- Thu 17
    next_day(); t.goto(B+"/teacher/summary/"+[c for c in st()["classes"] if c["name"]=="7B"][0]["id"]); t.wait_for_selector("text=Yesterday in 7B", timeout=30000)
    body=t.locator("body").inner_text(); ok("NO PRACTICE FOR 3 DAYS" in body and "Aarav" in body and "Riya" not in body.split("NO PRACTICE")[1], "T8 Thu: Aarav listed as not practising, Riya not")
    ok("No parent number" in body, "Aarav has no parent number -> no nudge button"); shot(t,"t8_thu",True)
    make_lesson(); k.goto(B+"/student"); k.wait_for_selector("text=/new/"); ok("3 new ·" in k.locator("body").inner_text(), "Thu: nothing due (3 new)"); take([True,True,True])

    # ---------- Fri 18
    next_day(); make_lesson(); k.goto(B+"/student"); k.wait_for_selector("text=/new/"); ok("3 new + 1 revision" in k.locator("body").inner_text(), "Fri: revision due again")
    tags=take([True,True,True,True]); s=st(); q4=s["quizzes"][-1]["question_ids"][3]
    ok([q for q in s["questions"] if q["id"]==q4][0]["stem"].startswith("VARIANT SIMPLER"), "Fri revision is the easier version")
    item=[r for r in st()["review_items"] if r["child_id"]==riya][0]; ok(item["right_streak"]==1 and item["status"]=="due", "one right: still due, comes back later")
    k.goto(B+"/student/class"); k.wait_for_selector("text=This week's regulars"); body=k.locator("body").inner_text(); ok("You · 5 of 5 days" in body and "You're a regular this week!" in body, "S6 Fri: 5 of 5, regular"); shot(k,"s6_fri",True)

    # ---------- weekend skip, a skipped day, catch-up
    d=next_day(); ok(d=="2026-12-21", f"Fri + Next day skips the weekend -> {d}"); shot(t,"demo_clock")
    make_lesson()   # Mon 21: Riya skips it
    next_day(); make_lesson()   # Tue 22
    k.goto(B+"/student"); k.wait_for_selector("text=/new/"); home=k.locator("body").inner_text()
    ok("3 new + 1 revision + 1 catch-up" in home, "Tue after a skipped Monday: 3 new + 1 revision + 1 catch-up")
    tags=take([True,True,True,True,True], shots_at=4)
    ok(tags[3].endswith("Revision") and tags[4].endswith("Catch-up"), f"revision then catch-up: {tags[3:]}")
    cls7=[c for c in st()["classes"] if c["name"]=="7B"][0]["id"]
    k.goto(B+"/teacher/summary/"+cls7); k.wait_for_url("**/student"); ok(True,"child can't open the teacher summary")
    t.goto(B+"/account"); t.wait_for_load_state("networkidle"); t.get_by_role("button", name="Log out").click(); t.wait_for_url("**/login")
    login_phone(t, "91234 56789"); login_code(t); t.wait_for_selector("input[name=pw1]"); t.wait_for_load_state("networkidle")
    t.fill("input[name=pw1]", "catalyst1"); t.fill("input[name=pw2]", "catalyst1"); t.get_by_role("button", name="Save password").click(); t.wait_for_url("**/login/welcome")
    t.goto(B+"/teacher/summary/"+cls7); t.wait_for_timeout(1500); ok("Yesterday in" not in t.locator("body").inner_text() and "Aarav" not in t.locator("body").inner_text(), "another teacher can't see 7B's summary")
    s=st(); ok(len(s["insights"])>=2 and all(i["body"]["ai"] for i in s["insights"]), f"summaries saved: {len(s['insights'])}")
    print("page errors:", errs)
    b.close()
