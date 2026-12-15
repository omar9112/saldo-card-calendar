import { readFileSync } from "node:fs";

const KINDS = ["groceries", "dining", "gas", "travel", "transit", "online", "drugstores", "streaming", "wholesale", "entertainment", "utilities", "home-improvement", "department-stores", "phone-internet", "fitness"];
const problems = [];
const bad = (where, msg) => problems.push(`${where}: ${msg}`);
const doc = JSON.parse(readFileSync(new URL("./calendar.json", import.meta.url), "utf8"));
const date = /^\d{4}-\d{2}-\d{2}$/;
if (doc.version !== 1) bad("calendar", "version must be 1");
if (!date.test(doc.updated ?? "")) bad("calendar", "updated must be a date");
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
    for (const c of q.categories ?? []) {
      if (!c.label) bad(w, "a category has no label");
      if (!(c.kinds?.length || c.payees?.length)) bad(w, `${c.label}: needs kinds or payees`);
      for (const k of [...(c.kinds ?? []), ...(c.excludeKinds ?? [])]) if (!KINDS.includes(k)) bad(w, `${c.label}: unknown kind ${k}`);
    }
    if (typeof q.activation !== "boolean") bad(w, "activation must be true or false");
    if (!q.source) bad(w, "add the issuer's announcement as source");
  }
}
if (problems.length) {
  console.error(problems.join("\n"));
  process.exit(1);
}
console.log("calendar.json is valid");
