# The quarterly task

This is what the scheduled run does. It runs on the owner's computer, which has a real browser, on the 1st, 16th and 23rd of March, June, September and December, when the issuers announce the next quarter, and it never publishes anything by itself: it opens a pull request, and merging it is the approval.

1. `node check.mjs` lists the quarters that should be in the calendar and aren't (`missingQuarters`), and catalog cards that rotate but are in no program or choice (`uncoveredCards`).
2. For each missing quarter, read the issuer's announcement named in `sources.json`:
   - `read: "fetch"`: `node read-page.mjs <page>`. Exit 3 means the issuer hasn't published it yet, and exit 4 means the page has nothing to read. Report that and change nothing.
   - `read: "browser"` (no program needs it today): open the page in the browser and read the quarter it shows. If it shows a different quarter, or you can't tell which categories belong to which quarter, report that and change nothing.
3. Write the quarter into `calendar.json` using only what the page says (see the README for the format):
   - rate, shared limit, dates, whether activation is needed, the categories in the issuer's words;
   - a kind from the list for each category that is one, a store name (`payees`) for a named merchant, `excludePayees` or `excludeKinds` for "excluding ...";
   - a category that fits no kind and no store can't be counted by Saldo: leave it out and say so in the pull request;
   - when only some merchants of a kind qualify (for example select streaming services), keep the kind and say so in `note`;
   - `source` is the page you read. Never fill in a quarter from memory, from a news site, or by guessing from earlier quarters.
4. Set `updated` to today, run `node validate.mjs` and `node --test`, and open one pull request per quarter, titled `Add <program> <quarter>`. The body quotes the sentences of the announcement the entry was made from, next to the entry, so the reviewer can compare in a minute.
5. For each `uncoveredCards` entry from an issuer that already has a program with the same offer (the same rotating 5% with activation), add its id to that program's `cardIds` in one pull request, quoting the catalog's label and the issuer's page for that card. For any other card, open an issue naming the card, the catalog's label and where its categories are published, and stop: a person decides whether it gets a program.
6. `choices` (cards whose cardholder picks the categories) have no quarters to add. A card belongs there only when the issuer's own page says the cardholder chooses; write the entry from that page and the card's terms (rates, how many are picked, the options, the limit, the default, and when a change takes effect: Saldo assumes the next calendar quarter, so anything else needs a person). Propose a new one as an issue, not in the quarterly pull request.
7. If nothing is missing, say so and stop. Report what you did, what you couldn't read, and the links.
