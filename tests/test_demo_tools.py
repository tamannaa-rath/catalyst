"""Going public: health check, security headers, landing page, demo tools need a login, daily AI limits, demo reset, seeded history."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import BASE, STORE_PATH, FILES, FIXTURES, SHOTS, launch  # noqa: E402
import json, re, urllib.request
from playwright.sync_api import sync_playwright
B=BASE; STORE=STORE_PATH
def st(): return json.load(open(STORE))
def ok(c,m): print(("PASS " if c else "FAIL ")+m)
def shot(pg,n): pg.screenshot(path=f"{SHOTS}/p7_{n}.png", full_page=True)
def get(path):
    try:
        r=urllib.request.urlopen(B+path); return r.status, r.read().decode(), dict(r.headers)
    except urllib.error.HTTPError as e: return e.code, e.read().decode(), dict(e.headers)

s,body,h=get("/api/health"); ok(s==200 and json.loads(body)=={"ok":True}, f"/api/health ok ({s})")
ok(h.get("X-Frame-Options")=="DENY" and h.get("X-Content-Type-Options")=="nosniff", "security headers sent")
ok(get("/api/test-ai")[0]==404 and get("/api/test-db")[0]==404, "test-ai and test-db are gone")

with sync_playwright() as p:
    b=launch(p)
    T=b.new_context(viewport={"width":390,"height":844}); T.set_default_timeout(60000); t=T.new_page()
    K=b.new_context(viewport={"width":390,"height":844}); K.set_default_timeout(60000); k=K.new_page()
    errs=[]; [pg.on("pageerror", lambda e: errs.append(str(e))) for pg in (t,k)]

    t.goto(B+"/"); t.wait_for_selector("text=How")  if False else t.wait_for_selector("text=5 minutes")
    body=t.locator("body").inner_text()
    ok(all(x in body for x in ["Teacher","30 seconds","Child","Parent","English and Hindi","Try it with the demo accounts"]), "landing page explains the three roles")
    ok(t.evaluate("document.documentElement.scrollWidth")<=390, "landing fits 390px"); shot(t,"landing")

    t.goto(B+"/no-such-page"); t.wait_for_selector("text=We couldn't find that page"); ok(True,"friendly 404")

    t.goto(B+"/demo"); t.wait_for_url("**/login"); ok(True, "demo tools send logged-out visitors to login")

    # Teacher sees seeded history
    t.goto(B+"/login"); t.wait_for_load_state("networkidle"); t.fill("input[name=phone]","99887 76655"); t.get_by_role("button",name="Continue").click()
    t.wait_for_selector("input[name=password]"); t.wait_for_load_state("networkidle"); t.fill("input[name=password]","chalk2026"); t.get_by_role("button",name="Log in").click(); t.wait_for_url("**/teacher")
    t.wait_for_load_state("networkidle"); body=t.locator("body").inner_text(); shot(t,"teacher_home")
    print("  teacher home:", body[:500].replace("\n"," | "))
    cls=[c for c in st()["classes"] if c["name"]=="7B"][0]["id"]
    t.goto(B+f"/teacher/summary/{cls}"); t.wait_for_load_state("networkidle"); t.wait_for_timeout(2000)
    body=t.locator("body").inner_text(); shot(t,"summary")
    ok("Aarav" in body, "summary lists a child who hasn't practised (Aarav)")
    ok(re.search(r"2[34]\s*(/|of)\s*3[12]", body) is not None or "24" in body, "summary shows how many practised")
    print("  summary excerpt:", body[:600].replace("\n"," | "))

    # Child: Riya's revision is due today
    k.goto(B+"/login"); k.wait_for_load_state("networkidle"); k.fill("input[name=phone]","98765 43210"); k.get_by_role("button",name="Continue").click()
    k.wait_for_selector("input[name=code]"); k.wait_for_load_state("networkidle"); k.fill("input[name=code]","123456"); k.get_by_role("button",name="Continue").click()
    k.wait_for_load_state("networkidle"); k.wait_for_timeout(1500); print("  family url:", k.url)
    k.get_by_role("link", name="Hand the phone to Riya").click(); k.wait_for_selector("text=Hi Riya!"); k.wait_for_load_state("networkidle")
    k.get_by_role("radio", name="Star").click()
    for d in "1111": k.get_by_role("button", name=d, exact=True).click()
    k.wait_for_url("**/student", timeout=20000); k.wait_for_load_state("networkidle"); body=k.locator("body").inner_text(); shot(k,"riya_home")
    ok(re.search(r"\b3\b", body) is not None, "Riya's home shows a streak")
    print("  riya home:", body[:400].replace("\n"," | "))

    # Demo tools now visible; limits; reset
    t.goto(B+"/demo"); t.wait_for_load_state("networkidle")
    ok(t.get_by_role("button", name="Reset the demo").count()==1, "Reset button shown when logged in")
    s0=st(); s0["ai_usage"]=[{"id":i,"person_id":[x for x in s0["people"] if x["name"]=="Ms. Rao"][0]["id"],"kind":"lesson","created_at":"2099-01-01T00:00:00Z"} for i in range(25)]; json.dump(s0,open(STORE,"w"))
    t.goto(B+"/teacher"); t.wait_for_load_state("networkidle"); t.select_option("select[name=classId]", label="Grade 7 · 7B")
    t.fill("textarea[name=topic]","Respiration in plants"); t.get_by_role("button", name="Make today's quiz").click()
    t.wait_for_selector("text=today's limit", timeout=20000); ok(True, "daily AI limit message shown at 25 quizzes")
    ok(len(st()["lessons"])==3, "no lesson made over the limit")

    t.goto(B+"/demo"); t.wait_for_load_state("networkidle"); t.get_by_role("button", name="Reset the demo").click(); t.wait_for_url("**/login")
    s1=st(); ok(len(s1["ai_usage"])==0 and len(s1["lessons"])==3 and len(s1["sessions"])==0, "reset restores the demo and logs everyone out")
    t.goto(B+"/teacher"); t.wait_for_url("**/login"); ok(True, "teacher is logged out after reset")
    ok(not errs, f"no page errors {errs[:2]}")
    b.close()
