"""Chapters: PDF upload and errors, questions from the chosen pages with page labels, the board photo."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import BASE, STORE_PATH, FILES, FIXTURES, SHOTS, launch  # noqa: E402
import json, re, os
from playwright.sync_api import sync_playwright
B=BASE; STORE=STORE_PATH
def st(): return json.load(open(STORE))
def ok(c,m): print(("PASS " if c else "FAIL ")+m)
def shot(pg,n,full=False): pg.screenshot(path=f"{SHOTS}/p6_{n}.png", full_page=full)
def body(pg): return pg.locator("body").inner_text()

with sync_playwright() as p:
    b=launch(p); errs=[]
    c=b.new_context(viewport={"width":390,"height":844}); c.set_default_timeout(60000); t=c.new_page(); t.on("pageerror", lambda e: errs.append(str(e)))
    uploads=[]; chosen={"path": None}
    # The browser's direct upload to Storage: save the PDF where the stand-in serves it from.
    def put(route):
        req=route.request; path=re.search(r"/object/upload/sign/(.+?)\?", req.url).group(1)
        # Chrome doesn't hand test tools the bytes of a File inside FormData, so store the file the teacher picked.
        data=open(chosen["path"],"rb").read()
        f=os.path.join(FILES, path); os.makedirs(os.path.dirname(f), exist_ok=True); open(f,"wb").write(data); uploads.append(path)
        route.fulfill(status=200, content_type="application/json", body=json.dumps({"Key": path}))
    c.route("https://mock.supabase.co/storage/v1/object/upload/sign/**", put)

    t.goto(B+"/login"); t.wait_for_load_state("networkidle"); t.fill("input[name=phone]","99887 76655"); t.get_by_role("button", name="Continue").click()
    t.wait_for_selector("input[name=password]"); t.wait_for_load_state("networkidle"); t.fill("input[name=password]","chalk2026"); t.get_by_role("button", name="Log in").click(); t.wait_for_url("**/teacher")
    t.select_option("select[name=classId]", label="Grade 7 · 7B"); t.wait_for_selector("text=No chapters for 7B yet"); ok(True,"T4: no chapters yet for 7B")
    ok(t.get_by_role("button", name="Speak instead").count()==1, "Speak instead shows (this browser has speech recognition)")
    t.get_by_role("link", name="Add a chapter").click(); t.wait_for_selector("text=Class library"); t.wait_for_load_state("networkidle")
    ok(t.locator("[role=tab][aria-selected=true]").inner_text().strip()=="7B", "library opens on 7B")

    # bad file types
    t.locator("input[accept='application/pdf,.pdf']").set_input_files({"name":"notes.pdf","mimeType":"text/plain","buffer":b"hello"})
    t.get_by_role("button", name="Add chapter").click(); t.wait_for_selector("text=Only PDF files can be added."); ok(True,"not a PDF -> refused before upload")
    chosen["path"]=FIXTURES+"/fake.pdf"; t.locator("input[accept='application/pdf,.pdf']").set_input_files(FIXTURES+"/fake.pdf"); t.fill("input[placeholder*='Plants']","Broken file")
    t.get_by_role("button", name="Add chapter").click(); t.wait_for_selector("text=Couldn't read that PDF. Is it a real PDF file?"); ok(True,"fake PDF -> friendly 'couldn't read' message")

    # the real chapter
    chosen["path"]=FIXTURES+"/ch3_plants.pdf"; t.locator("input[accept='application/pdf,.pdf']").set_input_files(FIXTURES+"/ch3_plants.pdf")
    ok(t.input_value("input[placeholder*='Plants']")=="Broken file", "a name the teacher typed isn't overwritten by the next file")
    t.fill("input[placeholder*='Plants']","Ch 3 · Plants around us"); shot(t,"library_pick")
    t.get_by_role("button", name="Add chapter").click(); t.wait_for_selector("text=Added \"Ch 3 · Plants around us\": 4 pages ready.")
    t.wait_for_selector("text=4 pages · ready · 1 scanned page skipped"); ok(len(uploads)==2, f"PDFs went straight to storage ({len(uploads)} uploads)"); shot(t,"library",True)
    d=[x for x in st()["documents"] if x["title"]=="Ch 3 · Plants around us"][0]
    ok(d["status"]=="ready" and d["pages"][1]["text"].startswith("How plants store food") and d["empty_pages"]==1, "pages read into the database (page 2 = 'How plants store food')")
    ok(any(x["status"]=="failed" for x in st()["documents"]), "broken file kept as failed with a reason")
    t.locator("form", has=t.locator("input[value='%s']" % [x for x in st()["documents"] if x["status"]=="failed"][0]["id"])).get_by_role("button").click()
    t.wait_for_timeout(1500); ok(not any(x["status"]=="failed" for x in st()["documents"]), "Remove deletes the broken one")

    # quiz from the chapter
    t.get_by_role("link", name=re.compile("Log a lesson")).click(); t.wait_for_selector("text=What did you teach today?"); t.wait_for_load_state("networkidle")
    ok(t.input_value("select[name=classId]")==d["class_id"], "back on T4 with 7B chosen")
    t.get_by_role("checkbox", name=re.compile("Ch 3")).check()
    t.locator("input[type=file][accept='image/*']").set_input_files(FIXTURES+"/board.jpg")
    t.wait_for_selector("text=Read from your board photo"); ok(t.input_value("textarea[name=topic]").startswith("BOARDREAD"), "board photo -> topic line filled for the teacher to edit"); shot(t,"t4",True)
    t.get_by_role("button", name="Make today's quiz").click(); t.wait_for_selector("text=Quiz ready!")
    ok("From: Ch 3 · Plants around us" in body(t), "T6 says which chapter the quiz came from")
    t.get_by_role("link", name="Review questions").click(); t.wait_for_selector("text=Q1 · TODAY"); bd=body(t)
    ok("From Ch 3 · Plants around us · p.2" in bd, "T7: question from page 2 says so")
    ok("From your topic line" in bd, "T7: a made-up page (99) isn't shown; falls back to 'topic line'"); shot(t,"t7",True)
    s=st(); les=s["lessons"][-1]; ok(les["document_ids"]==[d["id"]] and les["document_id"]==d["id"], "lesson remembers its chapter")
    qs=[q for q in s["questions"] if q["lesson_id"]==les["id"]]; ok(sum(1 for q in qs if q.get("source_doc_id")==d["id"])==2 and all((q.get("source_page") in (None,2,3)) for q in qs), "questions store chapter + page; bad page dropped")
    print("page errors:", errs)
    b.close()
