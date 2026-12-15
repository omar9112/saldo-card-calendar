# Saldo card calendar

A public calendar of the bonus categories of credit cards whose rate changes every quarter (Discover's 5%, Chase Freedom Flex's 5% and similar), and of cards whose cardholder picks them (TD Cash). [Saldo](https://github.com/omar9112/saldo), a self-hosted budgeting app, downloads `calendar.json` about once a day and uses it to make a card's dated cashback rules for this quarter and the next. If this file is unreachable, Saldo uses the copy that came with its release.

A quarter that isn't in the file is "not published yet" in Saldo. Nothing is guessed: only add a quarter once the issuer has announced it, and put the issuer's page in `source`.

## Format

`calendar.json` is `{ "version": 1, "updated": "YYYY-MM-DD", "programs": [...], "choices": [...] }`.

A **program** is one issuer offer that covers one or more cards:

| field | meaning |
|---|---|
| `id` | lowercase letters, digits and dashes, for example `discover-5` |
| `name` | what a person sees |
| `cardIds` | ids from the [OpenCard DB](https://github.com/thedavidweng/opencard-db) catalog that Saldo uses (for example `us-chase-freedom-flex`) |
| `quarters` | the quarters, oldest first |

A **quarter**:

| field | meaning |
|---|---|
| `quarter`, `start`, `end` | `2027-Q1`, `2027-01-01`, `2027-03-31` |
| `rateBps` | the bonus rate in hundredths of a percent (`500` is 5%) |
| `cap` | the most spend at the bonus rate, in cents, shared by all the categories: `{ "amount": 150000, "period": "quarter" }`, or `null` |
| `categories` | at least one, see below |
| `activation` | `true` when the cardholder has to activate the quarter with the bank |
| `note`, `source` | optional: a short note, and the issuer's announcement |

A **category** has a `label` in the issuer's words and at least one of `kinds` (kinds of purchase Saldo knows: `groceries`, `dining`, `gas`, `travel`, `transit`, `online`, `drugstores`, `streaming`, `wholesale`, `entertainment`, `utilities`, `home-improvement`, `department-stores`, `phone-internet`, `fitness`) or `payees` (store names, for example `American Red Cross`). `excludeKinds` and `excludePayees` leave things out of that category, for example groceries except Walmart.

A **choice** is a card whose cardholder picks which categories earn the bonus rates, changeable each calendar quarter. There are no quarters to publish: Saldo asks the person for their picks and keeps them until they change them.

| field | meaning |
|---|---|
| `id`, `name`, `cardIds` | as for a program; the id is not shared with a program |
| `tiers` | one or more, highest rate first; a category can be picked in one tier only |
| `note` | optional: what a person should know, such as what never earns the bonus |
| `source`, `terms` | the issuer's card page, and optionally its terms |

A **tier**:

| field | meaning |
|---|---|
| `id` | lowercase letters, digits and dashes; saved picks refer to it, so don't rename it |
| `rateBps` | the tier's rate in hundredths of a percent |
| `pick` | how many categories the cardholder picks |
| `cap` | the most spend at this rate, shared by the tier's picks, or `null` |
| `options` | what can be picked: `id` (don't rename it), `label`, and `kinds`, `payees`, `excludeKinds`, `excludePayees` as for a category |
| `default` | the option ids the issuer starts a new card with, or `[]`. Saldo shows them as the default and counts nothing until the person saves |

Run `node validate.mjs` before you commit. A program, quarter or choice that doesn't validate is ignored by Saldo, so one slip doesn't take the rest away.

## Credit and license

The categories are public facts announced by the card issuers; each quarter and choice links to the issuer's page. This calendar is released under [CC0 1.0](LICENSE): copy it, use it, no credit needed. Card ids refer to the [OpenCard DB](https://github.com/thedavidweng/opencard-db) (CC BY 4.0).

This is not financial advice, and it is not affiliated with any card issuer. Check your card's own terms.
