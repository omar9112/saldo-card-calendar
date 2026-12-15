import { readFileSync } from "node:fs";

const KINDS = ["groceries", "dining", "gas", "travel", "transit", "online", "drugstores", "streaming", "wholesale", "entertainment", "utilities", "home-improvement", "department-stores", "phone-internet", "fitness"];
const problems = [];
const bad = (where, msg) => problems.push(`${where}: ${msg}`);
const doc = JSON.parse(readFileSync(new URL("./calendar.json", import.meta.url), "utf8"));
const date = /^\d{4}-\d{2}-\d{2}$/;
if (doc.version !== 1) bad("calendar", "version must be 1");
if (!date.test(doc.updated ?? "")) bad("calendar", "updated must be a date");
const kindsOk = (where, c) => {
  if (!c.label) bad(where, "a category has no label");
  if (!(c.kinds?.length || c.payees?.length)) bad(where, `${c.label}: needs kinds or payees`);
  for (const k of [...(c.kinds ?? []), ...(c.excludeKinds ?? [])]) if (!KINDS.includes(k)) bad(where, `${c.label}: unknown kind ${k}`);
};
const id = /^[a-z0-9-]{1,60}$/;
const capOk = (cap) => cap === null || (Number.isInteger(cap?.amount) && cap.amount > 0 && ["month", "quarter", "year"].includes(cap.period));
for (const p of doc.programs ?? []) {
  const at = `program ${p.id}`;
  if (!/^[a-z0-9-]{1,60}$/.test(p.id ?? "")) bad(at, "id must be lowercase letters, digits and dashes");
  if (!p.name) bad(at, "name is missing");
  if (!Array.isArray(p.cardIds) || p.cardIds.length === 0) bad(at, "cardIds is missing");
  let last = "";
  for (const q of p.quarters ?? []) {
    const w = `${at} ${q.quarter}`;
    if (!/^\d{4}-Q[1-4]$/.test(q.quarter ?? "")) bad(w, "quarter must look like 2027-Q1");
    if (!date.test(q.start ?? "") || !date.test(q.end ?? "") || q.start > q.end) bad(w, "start and end must be dates, start first");
    if (q.start <= last) bad(w, "quarters must be oldest first");
    last = q.start ?? last;
    if (!Number.isInteger(q.rateBps) || q.rateBps < 1 || q.rateBps > 10000) bad(w, "rateBps must be a whole number of hundredths of a percent");
    if (q.cap !== null && !(Number.isInteger(q.cap?.amount) && q.cap.amount > 0 && ["month", "quarter", "year"].includes(q.cap.period))) bad(w, "cap must be null or { amount in cents, period }");
    if (!Array.isArray(q.categories) || q.categories.length === 0) bad(w, "needs categories");
    for (const c of q.categories ?? []) kindsOk(w, c);
    if (typeof q.activation !== "boolean") bad(w, "activation must be true or false");
    if (!q.source) bad(w, "add the issuer's announcement as source");
  }
}
for (const ch of doc.choices ?? []) {
  const at = `choice ${ch.id}`;
  if (!id.test(ch.id ?? "")) bad(at, "id must be lowercase letters, digits and dashes");
  if ((doc.programs ?? []).some((p) => p.id === ch.id)) bad(at, "id is already a program's");
  if (!ch.name) bad(at, "name is missing");
  if (!Array.isArray(ch.cardIds) || ch.cardIds.length === 0) bad(at, "cardIds is missing");
  if (!ch.source) bad(at, "add the issuer's page as source");
  if (!Array.isArray(ch.tiers) || ch.tiers.length === 0) bad(at, "needs tiers");
  const tiers = new Set();
  for (const t of ch.tiers ?? []) {
    const w = `${at} ${t.id}`;
    if (!id.test(t.id ?? "") || tiers.has(t.id)) bad(w, "tier ids must be different, lowercase letters, digits and dashes");
    tiers.add(t.id);
    if (!Number.isInteger(t.rateBps) || t.rateBps < 1 || t.rateBps > 10000) bad(w, "rateBps must be a whole number of hundredths of a percent");
    if (!capOk(t.cap)) bad(w, "cap must be null or { amount in cents, period }");
    const options = new Set();
    for (const o of t.options ?? []) {
      if (!id.test(o.id ?? "") || options.has(o.id)) bad(w, "option ids must be different, lowercase letters, digits and dashes");
      options.add(o.id);
      kindsOk(w, o);
    }
    if (!Number.isInteger(t.pick) || t.pick < 1 || t.pick > options.size) bad(w, "pick must be between 1 and the number of options");
    if (!Array.isArray(t.default) || (t.default.length !== 0 && t.default.length !== t.pick) || t.default.some((d) => !options.has(d))) bad(w, "default must be empty, or as many option ids as pick");
  }
}
if (problems.length) {
  console.error(problems.join("\n"));
  process.exit(1);
}
console.log("calendar.json is valid");
