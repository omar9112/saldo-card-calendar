// Says what needs doing: the next quarter of each program, and catalog cards that rotate but are in no program or choice.
// Usage: node check.mjs [YYYY-MM-DD]   (prints JSON; exit 0 whatever it finds)
import { readFileSync } from "node:fs";

const CATALOG = "https://cdn.jsdelivr.net/gh/thedavidweng/opencard-db@main/exports/cards-all.json";
const ROTATING = /quarterly|rotating/i;
/** A quarter is looked for this many days before it starts (issuers announce two to six weeks ahead). */
const LOOK_AHEAD_DAYS = 60;

export const quarterOf = (iso) => {
  const y = Number(iso.slice(0, 4));
  const q = Math.floor((Number(iso.slice(5, 7)) - 1) / 3);
  return { year: y, q: q + 1, key: `${y}-Q${q + 1}`, start: `${y}-${String(q * 3 + 1).padStart(2, "0")}-01` };
};
const addDays = (iso, n) => new Date(Date.parse(`${iso}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);

/** The quarters to have published as of a day: this one, and the next when it starts within the look-ahead. */
export function wanted(today) {
  const cur = quarterOf(today);
  const next = quarterOf(addDays(cur.start, 95));
  const out = [cur];
  if (next.start <= addDays(today, LOOK_AHEAD_DAYS)) out.push(next);
  return out;
}

export function report(calendar, sources, catalog, today) {
  const missing = [];
  for (const p of calendar.programs) {
    for (const q of wanted(today)) {
      if (!p.quarters.some((x) => x.quarter === q.key)) {
        const page = sources[p.id]?.pages?.[0]?.replace("{year}", q.year).replace("{quarter}", q.q);
        missing.push({ program: p.id, quarter: q.key, read: sources[p.id]?.read ?? null, page: page ?? null });
      }
    }
  }
  const covered = new Set([...calendar.programs, ...(calendar.choices ?? [])].flatMap((p) => p.cardIds));
  const uncovered = catalog
    .filter((c) => c.country === "us" && c.status === "active" && (c.rewards?.categories ?? []).some((r) => ROTATING.test(r.label ?? "")) && !covered.has(c.id))
    .map((c) => ({ id: c.id, name: c.name, issuer: c.issuer, label: c.rewards.categories.find((r) => ROTATING.test(r.label ?? "")).label }));
  return { today, missingQuarters: missing, uncoveredCards: uncovered };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const today = process.argv[2] ?? new Date().toISOString().slice(0, 10);
  const calendar = JSON.parse(readFileSync(new URL("./calendar.json", import.meta.url), "utf8"));
  const sources = JSON.parse(readFileSync(new URL("./sources.json", import.meta.url), "utf8"));
  const res = await fetch(CATALOG);
  if (!res.ok) {
    console.error(`The card catalog answered ${res.status}`);
    process.exit(1);
  }
  const data = await res.json();
  console.log(JSON.stringify(report(calendar, sources, Array.isArray(data) ? data : data.cards, today), null, 2));
}
