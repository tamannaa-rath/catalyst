// TEST ONLY. A stand-in for Supabase and Gemini, so the end-to-end tests run with no accounts, no keys
// and no cost. Loaded into the Next.js server with NODE_OPTIONS="--import ./tests/stand-in/standin.mjs"
// (tests/run.py does this). It answers the app's database, storage and AI requests from a JSON file.
// Never loaded by the real app.
import { randomUUID } from "node:crypto";
import { createRequire } from "node:module";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
const bcrypt = createRequire(join(process.cwd(), "package.json"))("bcryptjs");
const H = (x) => bcrypt.hashSync(x, 4);
import { readFileSync, writeFileSync, existsSync, mkdirSync, rmSync } from "node:fs";
import { dirname } from "node:path";

// The data: tests/.data/store.json (made fresh if missing). SNAPSHOT: the demo data seed.sql makes in real
// Postgres (exported from it), used by tests that need class 7B's three days of history.
const DATA = process.env.CATALYST_DATA ?? join(process.cwd(), "tests", ".data");
mkdirSync(DATA, { recursive: true });
const STORE = join(DATA, "store.json");
const SNAPSHOT = fileURLToPath(new URL("./snapshot.json", import.meta.url));
const load = () => (existsSync(STORE) ? JSON.parse(readFileSync(STORE, "utf8")) : seed());
const save = (s) => writeFileSync(STORE, JSON.stringify(s));

function seed() {
  const id = () => randomUUID();
  const rao = id(), khan = id(), parent = id();
  const classes = [3, 4, 5, 6, 7].map((g) => ({ id: id(), grade: g, name: g === 7 ? "7B" : `${g}A`, teacher_id: rao }));
  const c = (g) => classes.find((x) => x.grade === g).id;
  const base = { password_hash: null, pin_hash: null, secret_picture: null, consent_at: null, failed_tries: 0, locked_until: null, phone: null, parent_confirmed: false };
  const people = [
    { ...base, id: rao, role: "teacher", name: "Ms. Rao", phone: "+919988776655", password_hash: H("chalk2026"), class_id: null, parent_id: null },
    { ...base, id: khan, role: "teacher", name: "Mr. Khan", phone: "+919123456789", class_id: null, parent_id: null },
    { ...base, id: parent, role: "parent", name: "Neha Sharma", phone: "+919876543210", pin_hash: H("1234"), consent_at: new Date().toISOString(), class_id: null, parent_id: null },
    { ...base, id: id(), role: "child", name: "Riya", class_id: c(7), parent_id: parent, parent_confirmed: true, secret_picture: "star", pin_hash: H("1111") },
    { ...base, id: id(), role: "child", name: "Arjun", class_id: c(4), parent_id: parent, parent_confirmed: true, secret_picture: "kite", pin_hash: H("2222") },
    { ...base, id: id(), role: "child", name: "Meera", class_id: c(3), parent_id: parent },
    { ...base, id: id(), role: "child", name: "Aarav", class_id: c(7), parent_id: null },
  ];
  const s = { classes, people, lessons: [], questions: [], quizzes: [], attempts: [], review_items: [], insights: [], sessions: [], reports: [], documents: [], settings: [{ key: "demo_today", value: "2026-12-17" }] };
  save(s);
  return s;
}

let n = 0;
function fakeQuestions(count, prompt) {
  const topic = (prompt.match(/"""([\s\S]*?)"""/) || [, "the topic"])[1].slice(0, 40);
  return Array.from({ length: count }, () => {
    n++;
    return {
      stem: `Question ${n} about ${topic}: which pigment helps a leaf absorb sunlight?`,
      options: ["Chlorophyll", "Glucose", "Iodine", "Starch"],
      answer_index: 0,
      why: `WHYREF${n} Chlorophyll is the green pigment that captures sunlight.`,
      concept: `CONCEPTLABEL ${n}`,
      source_page: null,
      mistakes: { "1": "Mixes up the food made with the pigment.", "2": "Confuses the test chemical with the pigment.", "3": "Thinks the stored food absorbs light." },
    };
  });
}

const json = (body, status = 200, headers = {}) =>
  new Response(body === null ? null : JSON.stringify(body), { status, headers: { "content-type": "application/json", ...headers } });

function filterRows(rows, params) {
  for (const [k, raw] of params) {
    if (["select", "order", "limit", "columns", "offset", "on_conflict"].includes(k)) continue;
    const v = decodeURIComponent(raw);
    if (v.startsWith("eq.")) rows = rows.filter((r) => String(r[k]) === v.slice(3));
    else if (v.startsWith("lte.")) rows = rows.filter((r) => r[k] <= v.slice(4));
    else if (v.startsWith("gte.")) rows = rows.filter((r) => r[k] >= v.slice(4));
    else if (v.startsWith("lt.")) rows = rows.filter((r) => r[k] < v.slice(3));
    else if (v.startsWith("neq.")) rows = rows.filter((r) => String(r[k]) !== v.slice(4));
    else if (v === "is.null") rows = rows.filter((r) => r[k] == null);
    else if (v === "not.is.null") rows = rows.filter((r) => r[k] != null);
    else if (v.startsWith("in.(")) { const set = new Set(v.slice(4, -1).split(",").map((x) => x.replace(/^"|"$/g, ""))); rows = rows.filter((r) => set.has(String(r[k]))); }
    else throw new Error("mock: unsupported filter " + k + "=" + v);
  }
  return rows;
}

function embed(s, table, rows, select) {
  // Generic "alias:fk_column (cols)" embeds, e.g. classes:class_id (name), questions:question_id (concept).
  const embeds = [...(select || "").matchAll(/(\w+):(\w+)\s*\(/g)].map((m) => ({ alias: m[1], fk: m[2] }));
  return rows.map((r) => {
    const out = { ...r };
    for (const { alias, fk } of embeds) {
      const hit = (s[alias] || []).find((x) => x.id === r[fk]);
      out[alias] = hit ? { ...hit } : null;
    }
    return out;
  });
}

async function supabase(url, init) {
  const s = load();
  const table = url.pathname.replace("/rest/v1/", "");
  if (table === "rpc/reset_demo") {
    // Same data reset_demo() makes in real Postgres (exported from it).
    writeFileSync(STORE, readFileSync(SNAPSHOT));
    return json(null, 204);
  }
  const method = (init?.method || "GET").toUpperCase();
  const headers = new Headers(init?.headers);
  const single = (headers.get("accept") || "").includes("vnd.pgrst.object");
  const select = url.searchParams.get("select");
  const rowsOf = () => s[table] || [];
  const out = (rows) => {
    rows = embed(s, table, rows, select);
    if (single) return rows.length ? json(rows[0]) : json({ code: "PGRST116", message: "no rows" }, 406);
    return json(rows);
  };

  if (method === "HEAD") {
    const rows = filterRows(rowsOf(), url.searchParams);
    return new Response(null, { status: 200, headers: { "content-range": `0-${Math.max(rows.length - 1, 0)}/${rows.length}` } });
  }
  if (method === "GET") {
    let rows = filterRows(rowsOf(), url.searchParams);
    const order = url.searchParams.get("order");
    if (order) {
      const keys = order.split(",").map((o) => [o.split(".")[0], o.includes(".desc") ? -1 : 1]);
      rows = [...rows].sort((a, b) => { for (const [k, d] of keys) { if (a[k] < b[k]) return -d; if (a[k] > b[k]) return d; } return 0; });
    }
    const limit = url.searchParams.get("limit");
    if (limit) rows = rows.slice(0, Number(limit));
    return out(rows);
  }
  if (method === "POST") {
    const body = JSON.parse(init.body);
    const list = Array.isArray(body) ? body : [body];
    const added = [];
    const prefer = headers.get("prefer") || "";
    if (prefer.includes("merge-duplicates")) {
      const keys = (url.searchParams.get("on_conflict") || (table === "review_items" ? "child_id,concept" : "id")).split(",");
      for (const r of list) {
        const hit = rowsOf().find((x) => keys.every((k) => String(x[k]) === String(r[k])));
        if (hit) { Object.assign(hit, r); added.push(hit); }
        else { const row = { id: randomUUID(), created_at: new Date().toISOString(), right_streak: 0, wrong_streak: 1, status: "due", ...r }; (s[table] ||= []).push(row); added.push(row); }
      }
      save(s);
      return out(added);
    }
    for (const r of list) {
      if (table === "lessons" && s.lessons.some((l) => l.share_code === r.share_code))
        return json({ code: "23505", message: "duplicate key" }, 409);
      if (table === "attempts" && s.attempts.some((a) => a.quiz_id === r.quiz_id && a.question_id === r.question_id))
        return json({ code: "23505", message: "duplicate key" }, 409);
      if (table === "quizzes" && s.quizzes.some((a) => a.child_id === r.child_id && a.quiz_date === r.quiz_date))
        return json({ code: "23505", message: "duplicate key" }, 409);
      const row = { id: randomUUID(), created_at: new Date(Date.now() + added.length).toISOString(), ...(table === "questions" ? { edited: false } : {}), ...(table === "attempts" ? { answered_at: new Date().toISOString() } : {}), ...(table === "quizzes" ? { finished_at: null } : {}), ...r };
      (s[table] ||= []).push(row); added.push(row);
    }
    save(s);
    return out(added);
  }
  if (method === "PATCH") {
    const body = JSON.parse(init.body);
    const hit = filterRows(rowsOf(), url.searchParams);
    hit.forEach((r) => Object.assign(r, body));
    save(s);
    return out(hit);
  }
  if (method === "DELETE") {
    const hit = new Set(filterRows(rowsOf(), url.searchParams));
    s[table] = rowsOf().filter((r) => !hit.has(r));
    save(s);
    return json(null, 204);
  }
  return json({ message: "unsupported" }, 400);
}

// Storage: files live under tests/.data/storage. The browser's PUT is handled by the test (page.route).
const FILES = join(DATA, "storage");
async function storage(url, init) {
  const m = url.pathname.replace("/storage/v1/", "");
  const method = (init?.method || "GET").toUpperCase();
  if (m.startsWith("object/upload/sign/") && method === "POST") {
    const path = m.replace("object/upload/sign/", "");
    return json({ url: `/object/upload/sign/${path}?token=TESTTOKEN` });
  }
  if (m.startsWith("object/documents/") && method === "GET") {
    const f = `${FILES}/documents/${m.replace("object/documents/", "")}`;
    if (!existsSync(f)) return json({ statusCode: "404", error: "not_found", message: "Object not found" }, 400);
    return new Response(readFileSync(f), { status: 200, headers: { "content-type": "application/pdf" } });
  }
  if (m === "object/documents" && method === "DELETE") {
    const { prefixes } = JSON.parse(init.body);
    for (const x of prefixes) rmSync(`${FILES}/documents/${x}`, { force: true });
    return json(prefixes.map((name) => ({ name })));
  }
  return json({ message: "mock storage: unsupported " + method + " " + m }, 400);
}
globalThis.__mockFiles = FILES;

const realFetch = globalThis.fetch;
globalThis.fetch = async (input, init) => {
  const url = new URL(typeof input === "string" ? input : input.url ?? String(input));
  if (url.hostname === "mock.supabase.co" && url.pathname.startsWith("/storage/v1/")) return storage(url, init);
  if (url.hostname === "mock.supabase.co") return supabase(url, init);
  if (url.hostname === "generativelanguage.googleapis.com") {
    const prompt = JSON.parse(init.body).contents[0].parts.find((x) => x.text).text;
    if (prompt.includes("FAILTEST")) return json({ error: { message: "bad" } }, 400);
    if (prompt.includes("SLOWTEST")) await new Promise((r) => setTimeout(r, 10000));
    const parts = JSON.parse(init.body).contents[0].parts;
    if (prompt.includes("blackboard or whiteboard")) {
      const img = parts.find((x) => x.inlineData);
      globalThis.__boardImageBytes = img ? img.inlineData.data.length : 0;
      return json({ candidates: [{ content: { parts: [{ text: JSON.stringify(img ? { readable: true, topic: "BOARDREAD Photosynthesis: chlorophyll and the iodine leaf test" } : { readable: false, topic: "" }) }] } }] });
    }
    const reply = (obj) => json({ candidates: [{ content: { parts: [{ text: JSON.stringify(obj) }] } }] });
    if (prompt.includes("Questions to check:")) {
      const qs = JSON.parse(prompt.slice(prompt.indexOf("Questions to check:") + 19));
      // Pretend the 2nd question of a lesson had two right answers, and fix it.
      return reply({ checks: qs.map((q, i) => i === 1 && qs.length > 1
        ? { ok: false, problem: "the first draft had two correct answers", fixed: { ...q, stem: "FIXED " + q.stem, why: "Fixed why.", source_page: null, mistakes: {} } }
        : { ok: true, problem: null, fixed: null }) });
    }
    if (prompt.includes("A child got this question wrong")) {
      n++;
      const simpler = prompt.includes("EASIER");
      // First draft drifts to a different fact (answer Glucose); the retry after rejection keeps the same answer.
      const drift = !prompt.includes("was rejected");
      globalThis.__variantDrafts = (globalThis.__variantDrafts || 0) + 1;
      return reply({ questions: [{ stem: `VARIANT${simpler ? " SIMPLER" : ""} ${n}: which green pigment lets a leaf use light?`, options: ["Chlorophyll", "Glucose", "Iodine", "Starch"], answer_index: drift ? 1 : 0, why: `WHYREF${n} Chlorophyll again.`, concept: "x", source_page: null, mistakes: {} }] });
    }
    if (prompt.includes("You write one short, warm tip")) {
      globalThis.__reportCalls = (globalThis.__reportCalls || 0) + 1;
      const names = JSON.parse(prompt.slice(prompt.indexOf("same order: ") + 12, prompt.indexOf("]", prompt.indexOf("same order: ")) + 1));
      return reply({ tip_en: "At dinner, ask Riya which part of a leaf makes food, and why leaves are green. TIPREF" + globalThis.__reportCalls,
        tip_hi: "रात के खाने पर रिया से पूछिए कि पत्ती का कौन सा हिस्सा खाना बनाता है।", topics_hi: names.map((x, i) => "हिंदी विषय " + (i + 1)) });
    }
    if (prompt.includes('"reteach"')) {
      return reply({ reteach: "Most of the class mixed up chlorophyll with glucose, the food it helps make.", opener: "If a leaf is green, what is making it green?" });
    }
    const count = Number((prompt.match(/Write exactly (\d+)/) || [, 1])[1]);
    const fromChapters = prompt.includes("=== Chapter 1:");
    await new Promise((r) => setTimeout(r, 800));
    let qs = fakeQuestions(count, prompt);
    // From chapters: page 2 is real; page 99 doesn't exist and must be dropped by the app.
    if (fromChapters) qs = qs.map((q, i) => ({ ...q, source_doc: 1, source_page: i === 0 ? 2 : i === 2 ? 99 : 3 }));
    globalThis.__lastPromptHadChapters = fromChapters;
    return json({ candidates: [{ content: { parts: [{ text: JSON.stringify({ questions: qs }) }] } }] });
  }
  return realFetch(input, init);
};
