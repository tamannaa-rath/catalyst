"""Quizzes made in the background: the page answers straight away, a slow or failed AI, Try again, a stuck lesson."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import BASE, STORE_PATH, FILES, FIXTURES, SHOTS, launch  # noqa: E402
import json, re, time
from playwright.sync_api import sync_playwright
B=BASE; STORE=STORE_PATH
def st(): return json.load(open(STORE))
def ok(c,m): print(("PASS " if c else "FAIL ")+m)
with sync_playwright() as p:
    b=launch(p)
    T=b.new_context(viewport={"width":390,"height":844}); T.set_default_timeout(60000); t=T.new_page()
    errs=[]; t.on("pageerror", lambda e: errs.append(str(e)))
    t.goto(B+"/login"); t.wait_for_load_state("networkidle"); t.fill("input[name=phone]","99887 76655"); t.get_by_role("button",name="Continue").click()
    t.wait_for_selector("input[name=password]"); t.wait_for_load_state("networkidle"); t.fill("input[name=password]","chalk2026"); t.get_by_role("button",name="Log in").click(); t.wait_for_url("**/teacher")

    def make(topic):
        t.goto(B+"/teacher"); t.wait_for_load_state("networkidle"); t.select_option("select[name=classId]", label="Grade 7 · 7B")
        t.fill("textarea[name=topic]", topic); t0=time.time(); t.get_by_role("button", name="Make today's quiz").click()
        t.wait_for_url(re.compile(r".*/teacher/lessons/[0-9a-f-]{36}$")); return time.time()-t0

    took=make("SLOWTEST Respiration in plants: how leaves breathe")
    ok(took < 8, f"lesson page opens straight away ({took:.1f}s, AI takes 10s)")
    t.wait_for_selector("text=Making today's quiz…"); ok(True, "shows 'Making today's quiz…'")
    lid=t.url.rsplit("/",1)[1]; L=[l for l in st()["lessons"] if l["id"]==lid][0]
    ok(L["status"]=="writing" and L["writing_since"], "lesson saved as writing")
    code=L["share_code"]
    # A child opening the link meanwhile: link not live yet
    K=b.new_context(); k=K.new_page(); k.goto(B+f"/q/{code}"); k.wait_for_load_state("networkidle")
    ok("This link doesn't work" in k.locator("body").inner_text(), "share link not live while writing")
    t.goto(B+f"/teacher/lessons/{lid}/review"); t.wait_for_url(f"**/teacher/lessons/{lid}"); ok(True, "review page sends back while writing")
    t.wait_for_selector("text=Quiz ready!", timeout=45000); ok(True, "page turns into 'Quiz ready!' by itself")
    L=[l for l in st()["lessons"] if l["id"]==lid][0]; qs=[q for q in st()["questions"] if q["lesson_id"]==lid]
    ok(L["status"]=="ready" and len(qs)==3, f"lesson ready with {len(qs)} questions")
    k.goto(B+f"/q/{code}"); k.wait_for_load_state("networkidle"); ok("This link doesn't work" not in k.locator("body").inner_text(), "share link works once ready")

    make("FAILTEST Diffusion"); t.wait_for_selector("text=Catalyst couldn't write the questions", timeout=30000); ok(True, "failed lesson shows Try again")
    fid=t.url.rsplit("/",1)[1]
    # retry: make the AI work now by changing the stored topic
    s=st(); [l.update(topic="Diffusion in leaves") for l in s["lessons"] if l["id"]==fid]; json.dump(s,open(STORE,"w"))
    t.get_by_role("button", name="Try again").click(); t.wait_for_selector("text=Quiz ready!", timeout=45000)
    ok(len([q for q in st()["questions"] if q["lesson_id"]==fid])==3, "Try again writes the questions")

    # stuck lesson (server died): writing for 7 minutes → shows Try again
    s=st(); [l.update(status="writing", writing_since="2020-01-01T00:00:00Z") for l in s["lessons"] if l["id"]==fid]; json.dump(s,open(STORE,"w"))
    t.goto(B+f"/teacher/lessons/{fid}"); t.wait_for_selector("text=Catalyst couldn't write the questions"); ok(True, "stuck lesson offers Try again")
    ok(t.evaluate("document.documentElement.scrollWidth")<=390, "fits 390px")
    ok(not errs, f"no page errors {errs[:2]}")
    b.close()
