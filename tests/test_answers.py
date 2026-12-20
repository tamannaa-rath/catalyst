"""Answers: two tabs answering one question (first answer counts, screen matches), a dropped connection on Finish."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import BASE, STORE_PATH, FILES, FIXTURES, SHOTS, launch  # noqa: E402
import json, re
from playwright.sync_api import sync_playwright
B=BASE; STORE=STORE_PATH
def st(): return json.load(open(STORE))
def ok(c,m): print(("PASS " if c else "FAIL ")+m)
with sync_playwright() as p:
    b=launch(p)
    T=b.new_context(viewport={"width":390,"height":844}); T.set_default_timeout(60000); t=T.new_page()
    t.goto(B+"/login"); t.wait_for_load_state("networkidle"); t.fill("input[name=phone]","99887 76655"); t.get_by_role("button",name="Continue").click()
    t.wait_for_selector("input[name=password]"); t.wait_for_load_state("networkidle"); t.fill("input[name=password]","chalk2026"); t.get_by_role("button",name="Log in").click(); t.wait_for_url("**/teacher")
    t.wait_for_load_state("networkidle"); t.select_option("select[name=classId]", label="Grade 7 · 7B"); t.fill("textarea[name=topic]","Respiration in plants")
    t.get_by_role("button", name="Make today's quiz").click(); t.wait_for_selector("text=Quiz ready!", timeout=60000)

    K=b.new_context(viewport={"width":390,"height":844}); K.set_default_timeout(60000); k=K.new_page()
    errs=[]; k.on("pageerror", lambda e: errs.append(str(e)))
    k.goto(B+"/login"); k.wait_for_load_state("networkidle"); k.fill("input[name=phone]","98765 43210"); k.get_by_role("button",name="Continue").click()
    k.wait_for_selector("input[name=code]"); k.wait_for_load_state("networkidle"); k.fill("input[name=code]","123456"); k.get_by_role("button",name="Continue").click()
    k.wait_for_load_state("networkidle"); k.wait_for_timeout(1500)
    if "/parent/pin" in k.url or k.get_by_text("parent PIN").count():
        pass
    k.get_by_role("link", name="Hand the phone to Riya").click(); k.wait_for_selector("text=Hi Riya!"); k.wait_for_load_state("networkidle")
    k.get_by_role("radio", name="Star").click()
    for d in "1111": k.get_by_role("button", name=d, exact=True).click()
    k.wait_for_url("**/student"); k.wait_for_load_state("networkidle"); k.get_by_role("button", name="Start").click(); k.wait_for_url("**/student/quiz"); k.wait_for_selector("text=Check")

    # Second tab, same quiz, same question
    k2=K.new_page(); k2.goto(B+"/student/quiz"); k2.wait_for_selector("text=Check")
    quiz=[q for q in st()["quizzes"] if q["quiz_date"]==[s for s in st()["settings"] if s["key"]=="demo_today"][0]["value"]][-1]
    q1=[q for q in st()["questions"] if q["id"]==quiz["question_ids"][0]][0]; right=q1["answer_index"]; wrong=(right+1)%4
    k.get_by_role("radio").nth(right).click(); k.get_by_role("button", name="Check").click(); k.wait_for_selector("text=Not quite, and that's okay, text=/Nice one|You got it|Brilliant|Spot on|Yes!/") if False else k.wait_for_selector("[aria-live=polite] h2")
    ok("Not quite" not in k.locator("[aria-live=polite]").inner_text(), "tab 1: right answer gets a cheer")
    k2.get_by_role("radio").nth(wrong).click(); k2.get_by_role("button", name="Check").click(); k2.wait_for_selector("[aria-live=polite] h2")
    txt=k2.locator("[aria-live=polite]").inner_text()
    wrong_shown=k2.locator("button[role=radio]").nth(wrong).inner_text(); right_shown=k2.locator("button[role=radio]").nth(right).inner_text()
    ok("Not quite" not in txt and "first answer counts" in txt, "tab 2: shows the first answer counts, with a cheer")
    ok("✓" in right_shown and "✗" not in wrong_shown, "tab 2: colours match the answer that counts (no red on the new tap)")
    k2.close()

    # Answer the rest, then drop the connection on Finish
    while True:
        k.wait_for_selector("[aria-live=polite] button")
        if k.get_by_role("button", name="Finish and keep my streak").count(): break
        k.locator("[aria-live=polite] button").last.click(); k.wait_for_selector("text=Check")
        k.get_by_role("radio").first.click(); k.get_by_role("button", name="Check").click(); k.wait_for_selector("[aria-live=polite] h2")
    k.route("**/student/quiz", lambda r: r.abort() if r.request.method=="POST" else r.continue_())
    k.get_by_role("button", name="Finish and keep my streak").click()
    k.wait_for_selector("text=Couldn't reach Catalyst"); ok("Something went wrong" not in k.locator("body").inner_text(), "dropped connection on Finish: friendly message, no error page")
    k.unroute("**/student/quiz")
    k.get_by_role("button", name="Finish and keep my streak").click(); k.wait_for_url("**/student/done"); k.wait_for_selector("text=/Streak kept|on fire|Perfect/")
    ok(True, "tapping Finish again works")
    ok(not errs, f"no page errors {errs[:2]}")
    b.close()
