"""Logins: passwords, codes, new teachers, wrong tries and lockout, parent PIN, children's picture + PIN, forgot flows."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import BASE, STORE_PATH, FILES, FIXTURES, SHOTS, launch  # noqa: E402
import json, re
from playwright.sync_api import sync_playwright
B=BASE; STORE=STORE_PATH
def st(): return json.load(open(STORE))
def ok(c,m): print(("PASS " if c else "FAIL ")+m)
def shot(pg,n,full=False): pg.screenshot(path=f"{SHOTS}/p4_{n}.png", full_page=full)
def body(pg): return pg.locator("body").inner_text()

with sync_playwright() as p:
    b=launch(p)
    def ctx():
        c=b.new_context(viewport={"width":390,"height":844}); c.set_default_timeout(60000); pg=c.new_page()
        pg.on("pageerror", lambda e: errs.append(str(e))); return c,pg
    errs=[]
    T,t=ctx()

    def phone(pg, num, nxt=None):
        pg.goto(B+"/login"+(f"?next={nxt}" if nxt else "")); pg.wait_for_selector("text=Welcome to Catalyst"); pg.wait_for_load_state("networkidle")
        pg.fill("input[name=phone]", num); pg.get_by_role("button", name="Continue").click()
    def code(pg, c="123456"):
        pg.wait_for_selector("input[name=code]"); pg.wait_for_load_state("networkidle"); pg.fill("input[name=code]", c); pg.get_by_role("button", name="Continue").click()
    def password(pg, pw):
        pg.wait_for_selector("input[name=password]"); pg.wait_for_load_state("networkidle"); pg.fill("input[name=password]", pw); pg.get_by_role("button", name="Log in").click()
    def logout(pg):
        pg.goto(B+"/account"); pg.wait_for_selector("text=Log out"); pg.wait_for_load_state("networkidle"); pg.get_by_role("button", name="Log out").click(); pg.wait_for_url("**/login")

    # ---- guards before login
    t.goto(B+"/teacher"); t.wait_for_url("**/login"); ok(True,"/teacher without login -> /login")
    shot(t,"login",True)
    phone(t,"12345 67890"); t.wait_for_selector("text=Type a 10-digit mobile number"); ok(True,"bad number -> friendly error")
    phone(t,"91111 11111"); t.wait_for_selector("text=isn't linked to a school yet"); ok(True,"unknown number -> ask your school admin")

    # ---- Ms. Rao: password, wrong once, then right
    phone(t,"99887 76655"); t.wait_for_url("**/login/password"); t.wait_for_selector("text=Welcome back, Ms. Rao"); shot(t,"password")
    password(t,"wrong-pass1"); t.wait_for_selector("text=4 tries left before a short wait"); ok(True,"wrong password -> 4 tries left")
    password(t,"chalk2026"); t.wait_for_url("**/teacher"); t.wait_for_selector("text=What did you teach today?"); ok(True,"Ms. Rao logs in with password")
    s=st(); sess=[x for x in s["sessions"]]; ok(len(sess)==1 and len(sess[0]["token_hash"])==64 and sess[0]["stage"]=="ready", "one session, token stored only as a 64-char hash")
    cookie=[c for c in T.cookies() if c["name"]=="catalyst_session"][0]; ok(cookie["httpOnly"] and cookie["value"]!=sess[0]["token_hash"], "cookie is httpOnly and isn't the stored hash")
    # make a quiz for the family test
    t.select_option("select[name=classId]", label="Grade 7 · 7B"); t.fill("textarea[name=topic]", "Photosynthesis: chlorophyll, sunlight, glucose")
    t.get_by_role("button", name="Make today's quiz").click(); t.wait_for_selector("text=Quiz ready!")
    qcode=re.search(r"G7-[A-Z0-9]{4}", body(t)).group(0)
    logout(t); ok(len(st()["sessions"])==0, "log out deletes the session")
    t.goto(B+"/teacher"); t.wait_for_url("**/login"); ok(True,"after log out, /teacher -> /login")

    # ---- Mr. Khan: code then create password, then next time password
    phone(t,"91234 56789"); t.wait_for_url("**/login/code"); t.wait_for_selector("text=+91 ••••• 56789"); shot(t,"code")
    code(t,"111111"); t.wait_for_selector("text=That code isn't right"); ok(True,"wrong code -> error")
    code(t); t.wait_for_url("**/login/new-password"); t.wait_for_selector("text=Create your password")
    t.fill("input[name=pw1]","short"); t.fill("input[name=pw2]","short"); ok(t.get_by_role("button", name="Save password").is_disabled(), "weak password: Save stays disabled"); shot(t,"newpw")
    t.fill("input[name=pw1]","catalyst1"); t.fill("input[name=pw2]","catalyst1"); t.get_by_role("button", name="Save password").click()
    t.wait_for_url("**/login/welcome"); t.wait_for_selector("text=You're in, Mr. Khan!"); shot(t,"welcome")
    t.get_by_role("link", name="Go to my classes").click(); t.wait_for_selector("text=You don't have any classes yet"); ok(True,"Mr. Khan: code -> create password -> you're in -> classes")
    logout(t); phone(t,"91234 56789"); t.wait_for_url("**/login/password"); password(t,"catalyst1"); t.wait_for_url("**/teacher"); ok(True,"Mr. Khan next time: password only")
    logout(t)

    # ---- Ms. Rao forgot password, then lockout
    phone(t,"99887 76655"); t.wait_for_url("**/login/password"); t.wait_for_load_state("networkidle"); t.get_by_role("button", name="Forgot password?").click()
    t.wait_for_url("**/login/code"); t.wait_for_selector("text=Reset your password"); code(t); t.wait_for_selector("text=Choose a new password")
    t.fill("input[name=pw1]","newchalk22"); t.fill("input[name=pw2]","newchalk22"); t.get_by_role("button", name="Save password").click(); t.wait_for_url("**/login/welcome")
    logout(t); phone(t,"99887 76655"); password(t,"chalk2026"); t.wait_for_selector("text=tries left"); ok(True,"old password no longer works")
    password(t,"newchalk22"); t.wait_for_url("**/teacher"); ok(True,"forgot password -> code -> new password works"); logout(t)
    phone(t,"99887 76655")
    for i, expect in enumerate(["4 tries left", "3 tries left", "2 tries left", "1 try left", "Too many tries"]):
        password(t,"bad-pass-%d"%i); t.wait_for_selector("text="+expect)
    ok("Too many tries" in body(t), "5 wrong passwords -> short wait")
    password(t,"newchalk22"); t.wait_for_selector("text=Too many tries"); ok(True,"even the right password waits during the lockout")

    # ---- Family phone via the quiz link
    F,k=ctx()
    k.goto(B+"/q/"+qcode); k.wait_for_url(re.compile(r"/login\?next=/q/")); ok(True,"quiz link without login -> login, coming back after")
    phone(k,"98765 43210", f"/q/{qcode}"); k.wait_for_url(re.compile("/login/code")); code(k)
    k.wait_for_url("**/q/"+qcode); k.wait_for_selector("text=Who's taking today's quiz?"); names=[x.split("\n")[0] for x in k.locator("main a[href^='/student/login/']").all_inner_texts()]
    ok([n.strip()[-5:].strip() for n in names] and "Aarav" not in body(k) and all(n in body(k) for n in ["Riya","Arjun"]) and "Meera" not in body(k), "parent's phone shows only her confirmed children")
    k.get_by_role("link", name=re.compile("Riya")).click(); k.wait_for_selector("text=Hi Riya!"); k.wait_for_load_state("networkidle"); shot(k,"s2")
    k.get_by_role("radio", name="Kite").click()
    for d in "1111": k.get_by_role("button", name=d, exact=True).click()
    k.wait_for_selector("text=That's not it. 4 tries left"); ok(True,"wrong picture -> not it, 4 tries left"); shot(k,"s2_wrong")
    k.get_by_role("button", name="1", exact=True).click(); k.wait_for_timeout(100)
    ok(k.evaluate("()=>document.querySelector('[aria-label$=\"digits entered\"]').getAttribute('aria-label')") in ("0 of 4 digits entered","1 of 4 digits entered"), "an extra tap right after a full PIN doesn't resend it")
    k.wait_for_selector("[aria-label='0 of 4 digits entered'], [aria-label='1 of 4 digits entered']")
    if k.locator("[aria-label='1 of 4 digits entered']").count(): k.get_by_role("button", name="Delete").click()
    k.get_by_role("radio", name="Star").click()
    for i, d in enumerate("1111"):
        try: k.get_by_role("button", name=d, exact=True).click(timeout=8000)
        except Exception:
            print("DEBUG click", i, "url", k.url, "dots", k.evaluate("()=>[...document.querySelectorAll('[aria-label$=\"digits entered\"]')].map(e=>e.getAttribute('aria-label'))"), "body", body(k)[-200:].replace("\n"," | ")); shot(k,"debug"); raise
    k.wait_for_url("**/student"); k.wait_for_selector("text=Hi, Riya!"); ok(True,"Riya: star + 1111 -> her home")

    # guards while a child is using the phone
    k.goto(B+"/teacher"); k.wait_for_url("**/student"); ok(True,"child on /teacher -> back to /student")
    k.goto(B+"/parent"); k.wait_for_url("**/student"); ok(True,"child on /parent -> back to /student (needs parent PIN)")

    # switch to Arjun, then back to parent with PIN
    k.goto(B+"/switch"); k.wait_for_selector("text=Who's using the phone?"); shot(k,"switch")
    k.get_by_role("link", name=re.compile("Arjun")).click(); k.wait_for_selector("text=Hi Arjun!"); k.wait_for_load_state("networkidle")
    k.get_by_role("radio", name="Kite").click()
    for d in "2222": k.get_by_role("button", name=d, exact=True).click()
    k.wait_for_url("**/student"); k.wait_for_selector("text=Hi, Arjun!"); ok(True,"switch to Arjun with his picture + PIN")
    k.goto(B+"/switch"); k.wait_for_load_state("networkidle"); k.get_by_role("button", name="I'm the parent").click()
    for d in "9999": k.get_by_role("button", name=d, exact=True).click()
    k.wait_for_selector("text=That's not the parent PIN"); ok(True,"wrong parent PIN refused"); k.wait_for_selector("[aria-label='0 of 4 digits entered']")
    for d in "1234": k.get_by_role("button", name=d, exact=True).click()
    k.wait_for_url(re.compile("/parent")); k.wait_for_selector("text=Hi Neha!"); ok(True,"parent PIN 1234 -> parent home"); shot(k,"parent")

    # Arjun forgot: grown-up PIN, new picture + PIN
    k.goto(B+"/student/login/"+[x for x in st()["people"] if x["name"]=="Arjun"][0]["id"]); k.wait_for_selector("text=Hi Arjun!"); k.wait_for_load_state("networkidle")
    k.get_by_role("button", name="Forgot? Ask a grown-up").click(); k.wait_for_selector("text=Help Arjun log in"); shot(k,"gate")
    for d in "1234": k.get_by_role("button", name=d, exact=True).click()
    k.wait_for_selector("text=pick a secret picture"); k.get_by_role("radio", name="Sun").click(); k.get_by_role("button", name="Next", exact=True).click()
    for d in "4444": k.get_by_role("button", name=d, exact=True).click()
    k.wait_for_selector("text=Type the same 4 numbers again"); k.wait_for_selector("[aria-label='0 of 4 digits entered']")
    for d in "4445": k.get_by_role("button", name=d, exact=True).click()
    k.wait_for_selector("text=Those didn't match"); ok(True,"mismatched new PIN -> choose again"); k.wait_for_selector("[aria-label='0 of 4 digits entered']")
    for d in "4444": k.get_by_role("button", name=d, exact=True).click()
    k.wait_for_selector("text=Type the same 4 numbers again"); k.wait_for_selector("[aria-label='0 of 4 digits entered']")
    for d in "4444": k.get_by_role("button", name=d, exact=True).click()
    k.wait_for_url("**/student"); k.wait_for_selector("text=Hi, Arjun!"); ok(True,"Arjun reset: parent PIN -> new picture sun + 4444 -> her home")
    meera=[x for x in st()["people"] if x["name"]=="Arjun"][0]; ok(meera["secret_picture"]=="sun" and meera["pin_hash"].startswith("$2"), "new picture saved, PIN saved only as a hash")

    # parent session can't be used to log a child in on another family's phone; teacher session can't open S2
    riya=[x for x in st()["people"] if x["name"]=="Riya"][0]["id"]
    t.goto(B+"/login"); t.wait_for_load_state("networkidle")
    t.goto(B+"/student/login/"+riya); t.wait_for_url("**/login"); ok(True,"a non-family phone can't open a child's login")
    k.goto(B+"/login"); k.wait_for_url("**/student"); ok(True,"logged-in family phone skips the login page")
    print("page errors:", errs)
    b.close()
