"""Parent: first-time setup and consent, adding a child, pass-the-phone, the weekly report in English and Hindi."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import BASE, STORE_PATH, FILES, FIXTURES, SHOTS, launch  # noqa: E402
import json, re
from playwright.sync_api import sync_playwright
B=BASE; STORE=STORE_PATH
def st(): return json.load(open(STORE))
def set_day(d):
    s=st(); s["settings"][0]["value"]=d; json.dump(s,open(STORE,"w"))
def ok(c,m): print(("PASS " if c else "FAIL ")+m)
def shot(pg,n,full=False): pg.screenshot(path=f"{SHOTS}/p5_{n}.png", full_page=full)
def body(pg): return pg.locator("body").inner_text()
CHEER="text=/Nice one|You got it|Brilliant|Spot on|Yes!|Not quite/"

with sync_playwright() as p:
    b=launch(p); errs=[]
    def ctx():
        c=b.new_context(viewport={"width":390,"height":844}); c.set_default_timeout(60000); pg=c.new_page(); pg.on("pageerror", lambda e: errs.append(str(e))); return pg
    def login(pg, phone, secret=None):
        pg.goto(B+"/login"); pg.wait_for_selector("text=Welcome to Catalyst"); pg.wait_for_load_state("networkidle")
        pg.fill("input[name=phone]", phone); pg.get_by_role("button", name="Continue").click()
        if secret:
            pg.wait_for_selector("input[name=password]"); pg.wait_for_load_state("networkidle"); pg.fill("input[name=password]", secret); pg.get_by_role("button", name="Log in").click()
        else:
            pg.wait_for_selector("input[name=code]"); pg.wait_for_load_state("networkidle"); pg.fill("input[name=code]", "123456"); pg.get_by_role("button", name="Continue").click()
    def pad(pg, digits):
        pg.wait_for_selector("[aria-label='0 of 4 digits entered']")
        for d in digits: pg.get_by_role("button", name=d, exact=True).click()
    def parent_pin(pg):
        pg.wait_for_url("**/switch"); pg.wait_for_load_state("networkidle")
        try: pg.get_by_role("button", name="I'm the parent").click(timeout=15000)
        except Exception:
            print("DEBUG url", pg.url, "body", body(pg)[:300].replace("\n"," | ")); shot(pg,"debug"); raise
        pad(pg,"1234"); pg.wait_for_url(re.compile("/parent$|/parent\\?"))

    set_day("2026-12-14")
    t=ctx(); login(t, "99887 76655", "chalk2026"); t.wait_for_url("**/teacher")
    t.select_option("select[name=classId]", label="Grade 7 · 7B"); t.fill("textarea[name=topic]","Photosynthesis: chlorophyll, sunlight, glucose")
    t.get_by_role("button", name="Make today's quiz").click(); t.wait_for_selector("text=Quiz ready!")

    k=ctx(); login(k, "98765 43210"); k.wait_for_url(re.compile("/parent")); k.wait_for_selector("text=Hi Neha!")
    ok("Practised 0 of 5 days" in body(k) and "hasn't practised this week yet" in body(k), "P7 Riya: nothing yet this week")
    ok(k.locator("[role=tab]").count()==2 and "Meera" not in k.locator("[role=tablist]").inner_text(), "report chips: Riya + Arjun only (Meera not confirmed yet)")

    # ---- P8: Meera is NEW → add her → set up (P4–P6)
    k.get_by_role("link", name="Children").click(); k.wait_for_selector("text=Your children"); shot(k,"children")
    ok("NEW" in body(k) and "Is Meera your child?" in body(k), "Children tab: Meera NEW, 'Is Meera your child?'")
    k.get_by_role("button", name="Yes, add Meera").click(); k.wait_for_selector("text=Pass the phone to Meera"); ok("Set up Meera" in body(k), "adding Meera goes straight to her setup"); shot(k,"handover_intro")
    k.get_by_role("button", name="I'm Meera, let's go!").click(); k.wait_for_selector("text=Meera, pick a secret picture")
    k.get_by_role("radio", name="Fish").click(); k.get_by_role("button", name="Next", exact=True).click(); pad(k,"3333"); k.wait_for_selector("text=Type the same 4 numbers again"); pad(k,"3333")
    k.wait_for_selector("text=Nice, Meera!"); shot(k,"handover_done"); ok("Start today's quiz" in body(k) and "Give the phone back" in body(k), "P6: Start today's quiz / Give the phone back")
    k.get_by_role("button", name="Give the phone back").click(); k.wait_for_url("**/switch"); k.wait_for_selector("text=Who's using the phone?"); ok("using the phone now" in body(k), "giving the phone back keeps Meera logged in until the parent PIN")
    k.get_by_role("button", name="I'm the parent").click(); pad(k,"1234"); k.wait_for_url(re.compile("/parent"))
    s=st(); meera=[x for x in s["people"] if x["name"]=="Meera"][0]; ok(meera["parent_confirmed"] and meera["secret_picture"]=="fish", "Meera confirmed with picture + PIN")

    # ---- Riya practises (one wrong) → report
    k.goto(B+"/parent?child="+[x for x in s["people"] if x["name"]=="Riya"][0]["id"]); k.wait_for_selector("text=Hi Neha!"); k.wait_for_load_state("networkidle")
    k.get_by_role("link", name="Hand the phone to Riya").click(); k.wait_for_selector("text=Hi Riya!"); k.wait_for_load_state("networkidle")
    k.get_by_role("radio", name="Star").click(); pad(k,"1111"); k.wait_for_url("**/student")
    k.wait_for_load_state("networkidle"); k.get_by_role("button", name="Start").click(); k.wait_for_url("**/student/quiz")
    for i,right in enumerate([False,True,True]):
        if right: k.get_by_role("radio", name=re.compile("Chlorophyll")).click()
        else: k.get_by_role("radio").filter(has_not_text="Chlorophyll").first.click()
        k.get_by_role("button", name="Check").click(); k.wait_for_selector(CHEER)
        if i<2: k.get_by_role("button", name=re.compile("Continue|Got it, next")).click()
    k.get_by_role("button", name="Finish and keep my streak").click(); k.wait_for_url("**/student/done")
    k.goto(B+"/parent"); k.wait_for_url("**/student"); ok(True,"child can't open the parent report without the PIN")
    k.goto(B+"/switch"); parent_pin(k); k.wait_for_selector("text=Practised 1 of 5 days")
    bd=body(k); ok("Still practising" in bd and "Steady" in bd, "report shows Still practising + Steady topics")
    tip=re.search(r"TIPREF\d+", bd); ok("ONE WAY TO HELP" in bd and tip is not None, "report shows the AI tip"); shot(k,"report_en",True)
    k.get_by_role("link", name="हिंदी").click(); k.wait_for_selector("text=5 में से 1 दिन अभ्यास किया"); bd=body(k)
    ok("मदद का एक तरीका" in bd and "रात के खाने पर" in bd and "हिंदी विषय 1" in bd and "अभी अभ्यास जारी" in bd, "Hindi: labels, tip and topic names"); shot(k,"report_hi",True)
    k.get_by_role("link", name="EN").click(); k.wait_for_selector("text=Practised 1 of 5 days"); ok(tip is not None and tip.group(0) in body(k), "report reused, not rewritten (same AI tip)")
    r=st()["reports"]; ok(len(r)==1 and r[0]["body"]["ai"] and r[0]["text_hi"].startswith("रात"), "one saved report with English + Hindi")

    # ---- P9: reset Arjun's login
    k.get_by_role("link", name="Children").click(); k.get_by_role("link", name=re.compile("Arjun")).click(); k.wait_for_selector("text=ARJUN'S LOGIN"); shot(k,"child_detail")
    k.get_by_role("link", name="Reset login").click(); k.wait_for_selector("text=New picture + PIN")
    k.get_by_role("button", name="I'm Arjun, let's go!").click(); k.get_by_role("radio", name="Leaf").click(); k.get_by_role("button", name="Next", exact=True).click()
    pad(k,"5555"); k.wait_for_selector("text=Type the same 4 numbers again"); pad(k,"5555"); k.wait_for_selector("text=New login saved, Arjun!")
    k.get_by_role("button", name="Give the phone back").click(); parent_pin(k)
    k.goto(B+"/student/login/"+[x for x in st()["people"] if x["name"]=="Arjun"][0]["id"]); k.wait_for_selector("text=Hi Arjun!"); k.wait_for_load_state("networkidle")
    k.get_by_role("radio", name="Leaf").click(); pad(k,"5555"); k.wait_for_url("**/student"); ok(True,"Arjun logs in with his new leaf + 5555")

    # ---- Replay first-time setup: P2 with Not mine, P3 PIN, P4–P6 with a skip
    k.goto(B+"/demo"); k.wait_for_load_state("networkidle"); k.get_by_role("button", name="Replay first-time setup").click(); k.wait_for_timeout(1500)
    k.goto(B+"/parent"); k.wait_for_url("**/login"); ok(True,"replay logs Neha out")
    login(k, "98765 43210"); k.wait_for_url("**/parent/setup"); k.wait_for_selector("text=Are these your children?"); shot(k,"p2")
    ok(all(n in body(k) for n in ["Riya","Arjun","Meera"]), "P2 lists all three")
    k.locator("label", has_text="Meera").click(); ok("Not mine" in k.locator("label", has_text="Meera").inner_text(), "tap Meera -> Not mine")
    btn=k.get_by_role("button", name="Tick the box to continue"); ok(btn.is_disabled(), "button says 'Tick the box to continue' until consent")
    k.locator("input[name=consent]").check(); k.get_by_role("button", name="Confirm 2 children").click()
    k.wait_for_url("**/parent/pin"); k.wait_for_selector("text=Set a parent PIN"); shot(k,"p3")
    pad(k,"1234"); k.wait_for_selector("text=Type the same 4 numbers again"); pad(k,"1239"); k.wait_for_selector("text=Those didn't match"); ok(True,"P3 mismatch -> choose again")
    pad(k,"1234"); k.wait_for_selector("text=Type the same 4 numbers again"); pad(k,"1234")
    k.wait_for_url(re.compile("/parent/handover")); k.wait_for_selector("text=Child 1 of 2"); ok("Pass the phone to Riya" in body(k), "P4: Child 1 of 2, pass the phone to Riya")
    k.get_by_role("button", name="I'm Riya, let's go!").click(); k.get_by_role("radio", name="Star").click(); k.get_by_role("button", name="Next", exact=True).click()
    pad(k,"1111"); k.wait_for_selector("text=Type the same 4 numbers again"); pad(k,"1111"); k.wait_for_selector("text=Nice, Riya!")
    k.get_by_role("button", name="Pass the phone to Arjun").click(); k.wait_for_selector("text=Child 2 of 2")
    k.get_by_role("button", name="Skip, set up later").click(); parent_pin(k); ok(True,"skipping Arjun after Riya held the phone -> parent PIN needed")
    s=st(); meera=[x for x in s["people"] if x["name"]=="Meera"][0]; ok(meera["parent_id"] is None, "Not mine: Meera unlinked from Neha's phone")
    k.goto(B+"/parent?child="+[x for x in s["people"] if x["name"]=="Arjun"][0]["id"]); k.wait_for_selector("text=Arjun isn't set up yet"); ok(True,"skipped Arjun shows 'isn't set up yet' + Set up now")
    print("page errors:", errs)
    b.close()
