---
name: share-only-a-level
description: Turn an organisation's private daily records into an open agentic website that answers fixed questions with a signed level from 0 to 3 and never shows a number. Use when asked to add a water utility, pharmacy, school district or clinic to Faint Signal, or to let an organisation say how unusual its week is without sharing its data.
---

# Share only a level

The result is a small website with its own agent, a private server function, an MCP server and a signing key. Anyone can ask it one of a few fixed questions. It answers with a level: 0 usual, 1 a little above, 2 clearly above, 3 far above.

## What you need

- Node.js 22 or newer, and a clone of https://github.com/codeswithroh/faint-signal with `npm install` done.
- The path to a file of records covering at least 63 days up to a Sunday. Never make one up.

## Keep the records out of the conversation

Anything you read may be sent to the company that runs your model. Ask the person to describe the columns, or read only the header line. Do every conversion with a script that prints counts and errors, never rows. If you must see a value to fix a problem, ask first.

## 1. Shape the records

Write a CSV with the columns below, one row per day, measure and zone. Read `docs/kit.md` for the details.

| Column | Meaning |
|---|---|
| `date` | `YYYY-MM-DD` |
| `measure` | One of the measures for this kind of organisation |
| `zone` | `north`, `south` or `all` |
| `value` | The day's total or reading |
| `whole` | Only for shares: the group that `value` is part of |

| Kind | Measures |
|---|---|
| `water` | `cloudiness`, `works` |
| `pharmacy` | `remedies` |
| `school` | `absence`, `onesite` |
| `clinic` | `visits`, `household`, `sharedmeal` |

Add up individual records into daily totals first. Leave out names, ages, addresses and anything else about a person. If the source has only one area, use `all`, and tell the person which questions their site can't answer.

## 2. Build the site

```bash
npm run partner -- --kind pharmacy --name "Lakeside Pharmacy" --csv records.csv --out ../lakeside
```

It prints every level the site would give this week. Show these to the person and ask if they look right before going on.

## 3. Deploy it

Publishing is the person's decision, so ask first. Then, inside the new folder:

1. Run `npx vercel`.
2. Save the text of `SIGNING_JWK.txt` as a secret named `SIGNING_JWK`, then delete the file. Don't print it, commit it or paste it anywhere.
3. Run `npx vercel --prod`.

## 4. Check it

- Open the site and ask each question once.
- `POST /api/answer` with `{ "question": "pharmacy.remedies.north", "caseRef": "records" }` returns a level and a signature. A question that is not on the list returns a reason and no level.
- Request `/private/records.csv`. It must not be found.
- Paste the address into **Test** on https://faint-signal.vercel.app/kit, then use it under **Your own** on the desk.

## Say this plainly

- A level is a hint about one week. It is not a diagnosis, and it does not mean there is an outbreak.
- A signature proves who sent a level. It can't prove the records are right.
- Many answers over many weeks still show a trend.
