"""The 'saved for offline' line: saving, saved, and a visible failure."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import BASE, STORE_PATH, FILES, FIXTURES, SHOTS, launch  # noqa: E402
from playwright.sync_api import sync_playwright
B=BASE
def ok(c,m): print(("PASS " if c else "FAIL ")+m, flush=True)
with sync_playwright() as p:
    b=launch(p)
    T=b.new_context(); T.set_default_timeout(60000); t=T.new_page()
    t.goto(B+"/login"); t.wait_for_load_state("networkidle"); t.fill("input[name=phone]","99887 76655"); t.get_by_role("button",name="Continue").click()
    t.wait_for_selector("input[name=password]"); t.wait_for_load_state("networkidle"); t.fill("input[name=password]","chalk2026"); t.get_by_role("button",name="Log in").click(); t.wait_for_url("**/teacher")
    t.wait_for_load_state("networkidle"); t.select_option("select[name=classId]", label="Grade 7 · 7B"); t.fill("textarea[name=topic]","Agriculture")
    t.get_by_role("button", name="Make today's quiz").click(); t.wait_for_selector("text=Quiz ready!", timeout=60000)
    K=b.new_context(viewport={"width":390,"height":844}); K.set_default_timeout(60000); k=K.new_page()
    k.route("**/api/offline/pack", lambda r: (k.wait_for_timeout(1500), r.continue_()))
    k.goto(B+"/login"); k.wait_for_load_state("networkidle"); k.fill("input[name=phone]","98765 43210"); k.get_by_role("button",name="Continue").click()
    k.wait_for_selector("input[name=code]"); k.wait_for_load_state("networkidle"); k.fill("input[name=code]","123456"); k.get_by_role("button",name="Continue").click()
    k.wait_for_load_state("networkidle"); k.wait_for_timeout(800)
    k.get_by_role("link", name="Hand the phone to Riya").click(); k.wait_for_selector("text=Hi Riya!"); k.wait_for_load_state("networkidle")
    k.get_by_role("radio", name="Star").click()
    for d in "1111": k.get_by_role("button", name=d, exact=True).click()
    k.wait_for_url("**/student")
    k.wait_for_selector("text=Saving today's quiz on this phone"); ok(True, "shows 'Saving…' straight away")
    k.wait_for_selector("text=Saved on this phone"); ok(True, "then 'Saved on this phone'")
    k.screenshot(path=f"{SHOTS}/save_ok.png")
    k.unroute("**/api/offline/pack"); k.route("**/api/offline/pack", lambda r: r.fulfill(status=500, body='{"error":"server error"}', content_type="application/json"))
    k.reload(); k.wait_for_selector("text=Couldn't save today's quiz for offline"); ok("server error" in k.locator("body").inner_text(), "a failure is shown, with the reason")
    k.screenshot(path=f"{SHOTS}/save_fail.png")
    b.close()
