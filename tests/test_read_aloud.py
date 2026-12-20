"""Read aloud: what is read, in which voice, stop, and stopping when the question changes."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import BASE, STORE_PATH, FILES, FIXTURES, SHOTS, launch  # noqa: E402
import json
from playwright.sync_api import sync_playwright
B=BASE; STORE=STORE_PATH
def st(): return json.load(open(STORE))
def ok(c,m): print(("PASS " if c else "FAIL ")+m, flush=True)
SPY="""
window.__spoken=[]; window.__cancels=0;
const real = window.speechSynthesis;
Object.defineProperty(window,'speechSynthesis',{value:{
  speak(u){ window.__spoken.push({text:u.text, lang:u.lang, rate:u.rate}); window.__last=u; },
  cancel(){ window.__cancels++; },
  getVoices(){ return []; },
}, configurable:true});
"""
with sync_playwright() as p:
    b=launch(p)
    T=b.new_context(viewport={"width":390,"height":844}); T.set_default_timeout(60000); t=T.new_page()
    t.goto(B+"/login"); t.wait_for_load_state("networkidle"); t.fill("input[name=phone]","99887 76655"); t.get_by_role("button",name="Continue").click()
    t.wait_for_selector("input[name=password]"); t.wait_for_load_state("networkidle"); t.fill("input[name=password]","chalk2026"); t.get_by_role("button",name="Log in").click(); t.wait_for_url("**/teacher")
    t.wait_for_load_state("networkidle"); t.select_option("select[name=classId]", label="Grade 7 · 7B"); t.fill("textarea[name=topic]","Respiration in plants")
    t.get_by_role("button", name="Make today's quiz").click(); t.wait_for_selector("text=Quiz ready!", timeout=60000)

    K=b.new_context(viewport={"width":360,"height":740}); K.set_default_timeout(60000); K.add_init_script(SPY); k=K.new_page()
    errs=[]; k.on("pageerror", lambda e: errs.append(str(e)))
    k.goto(B+"/login"); k.wait_for_load_state("networkidle"); k.fill("input[name=phone]","98765 43210"); k.get_by_role("button",name="Continue").click()
    k.wait_for_selector("input[name=code]"); k.wait_for_load_state("networkidle"); k.fill("input[name=code]","123456"); k.get_by_role("button",name="Continue").click()
    k.wait_for_load_state("networkidle"); k.wait_for_timeout(800)
    k.get_by_role("link", name="Hand the phone to Riya").click(); k.wait_for_selector("text=Hi Riya!"); k.wait_for_load_state("networkidle")
    k.get_by_role("radio", name="Star").click()
    for d in "1111": k.get_by_role("button", name=d, exact=True).click()
    k.wait_for_url("**/student"); k.wait_for_load_state("networkidle"); k.get_by_role("button", name="Start").click(); k.wait_for_url("**/student/quiz"); k.wait_for_selector("text=Check")

    stem=k.locator("h1:visible").inner_text(); opts=[x.strip() for x in k.get_by_role("radio").all_inner_texts()]
    k.get_by_role("button", name="Read aloud").click()
    sp=k.evaluate("window.__spoken"); s=sp[-1]
    ok(stem in s["text"] and "Answer 1:" in s["text"] and "Answer 4:" in s["text"], "reads the question and all 4 answers")
    print("  spoken:", s["lang"], s["rate"]); ok(s["lang"]=="en-IN" and abs(s["rate"]-0.9)<0.001, "Indian English voice, a little slower")
    ok(k.get_by_role("button", name="Stop").count()==1, "button turns into Stop while reading")
    k.get_by_role("button", name="Stop").click(); ok(k.get_by_role("button", name="Read aloud").count()==1, "Stop stops it")
    k.get_by_role("button", name="Read aloud").click(); k.evaluate("window.__last.onend()"); k.wait_for_timeout(100)
    ok(k.get_by_role("button", name="Read aloud").count()==1, "button resets when reading ends")

    k.get_by_role("radio").first.click(); k.get_by_role("button", name="Check").click(); k.wait_for_selector("[aria-live=polite] h2")
    k.get_by_role("button", name="Read this").click(); r=k.evaluate("window.__spoken")[-1]["text"]
    ok(("right answer is" in r or "!" in r) and len(r) > 30, f"reads the result and explanation: {r[:70]}…")
    c0=k.evaluate("window.__cancels")
    k.locator("[aria-live=polite] button").last.click(); k.wait_for_selector("text=Check")
    ok(k.evaluate("window.__cancels")>c0, "moving to the next question stops reading")
    ok(k.evaluate("document.documentElement.scrollWidth")<=360, "fits a 360px phone")
    k.screenshot(path=f"{SHOTS}/tts_360.png")
    ok(not errs, f"no page errors {errs[:2]}")
    b.close()
