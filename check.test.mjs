import assert from "node:assert/strict";
import test from "node:test";
import { quarterOf, report, wanted } from "./check.mjs";
import { isMissing, toText } from "./read-page.mjs";

const q = (quarter) => ({ quarter });
const calendar = { programs: [{ id: "p1", cardIds: ["a"], quarters: [q("2026-Q4")] }] };
const sources = { p1: { read: "fetch", pages: ["https://issuer.example/{year}-q{quarter}"] } };

test("finds the quarter", () => {
  assert.equal(quarterOf("2026-12-15").key, "2026-Q4");
  assert.equal(quarterOf("2027-01-01").start, "2027-01-01");
});

test("looks for the next quarter only when it starts within sixty days", () => {
  assert.deepEqual(wanted("2026-10-20").map((x) => x.key), ["2026-Q4"]);
  assert.deepEqual(wanted("2026-12-15").map((x) => x.key), ["2026-Q4", "2027-Q1"]);
});

test("reports a missing quarter with the page to read, and cards that rotate but are in no program", () => {
  const catalog = [
    { id: "a", country: "us", status: "active", rewards: { categories: [{ label: "Rotating quarterly categories" }] } },
    { id: "b", name: "Other", issuer: "X", country: "us", status: "active", rewards: { categories: [{ label: "Quarterly bonus" }] } },
    { id: "c", country: "us", status: "active", rewards: { categories: [{ label: "Dining" }] } },
    { id: "d", country: "ca", status: "active", rewards: { categories: [{ label: "Quarterly bonus" }] } },
  ];
  const r = report(calendar, sources, catalog, "2026-12-15");
  assert.deepEqual(r.missingQuarters, [{ program: "p1", quarter: "2027-Q1", read: "fetch", page: "https://issuer.example/2027-q1" }]);
  assert.deepEqual(r.uncoveredCards.map((c) => c.id), ["b"]);
});

test("a card the cardholder picks categories for counts as covered", () => {
  const catalog = [{ id: "e", country: "us", status: "active", rewards: { categories: [{ label: "3% Spend Category (quarterly choice)" }] } }];
  const r = report({ ...calendar, choices: [{ id: "c1", cardIds: ["e"] }] }, sources, catalog, "2026-12-15");
  assert.deepEqual(r.uncoveredCards, []);
});

test("reads a page as text, and knows a page that isn't there even when it answers 200", () => {
  assert.equal(toText("<p>Hello&nbsp;<b>world</b></p><script>x()</script>"), "Hello \nworld");
  assert.equal(isMissing(200, "PAGE NOT FOUND | Example We regret to inform you"), true);
  assert.equal(isMissing(404, "anything"), true);
  assert.equal(isMissing(200, "Chase Freedom announces the categories"), false);
});
