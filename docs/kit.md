# Turn a CSV into a partner site

The [kit page](https://faint-signal.vercel.app/kit) does all of this in your browser. Your file is never uploaded.

From a clone of the repository, `npm run partner -- --kind pharmacy --name "Lakeside Pharmacy" --csv records.csv --out ../lakeside` makes the same folder and prints the levels. A coding agent can follow [the skill](../skills/share-only-a-level/SKILL.md).

## 1. Prepare the file

One row per day, measure and zone. You need at least 63 days up to the last Sunday in the file: 56 to learn what is usual and 7 to compare with it.

Your site answers for the last full week, Monday to Sunday. Rows after that Sunday wait until their own week is complete, so asking every day reveals nothing about a single day.

| Column | Needed | Meaning |
|---|---|---|
| `date` | yes | `YYYY-MM-DD` |
| `value` | yes | The day's total or reading, zero or more |
| `measure` | no | One of the measures below. Left out, it is taken to be the main one |
| `zone` | no | `north`, `south` or `all` |
| `whole` | for shares | The group that `value` is a part of, such as 4 of 31 patients |

| Kind of organisation | Measures |
|---|---|
| Water utility | `cloudiness`, `works` |
| Pharmacy group | `remedies` |
| School district | `absence`, `onesite` |
| Community clinic | `visits`, `household`, `sharedmeal` |

Use daily totals. Don't put names or anything about a person in the file.

## 2. Check the levels

Drop the file on the page. It shows every level your site would give for that week. If a measure has no data for a zone, your site doesn't offer that question.

## 3. Download and deploy

1. Unzip the folder and run `npx vercel` inside it.
2. Save the text in `SIGNING_JWK.txt` as a secret named `SIGNING_JWK`, then delete the file.
3. Deploy once more with `npx vercel --prod` so the site can read the secret.

The folder holds:

```
public/               the page, its agent network and manifest
api/answer.mjs        reads the private file and returns one signed level
api/mcp.mjs           the same answers for any MCP client
private/records.csv   your data, readable only by the function
private/partner.json  your questions and who may call the agent
SIGNING_JWK.txt       your signing key
```

## 4. Test it

Paste the new address into **Test** on the kit page. It reads your site's files, asks one question and checks the signature.

## 5. Work a case with it

On [the desk](https://faint-signal.vercel.app/desk), press **Your own**. For each organisation, paste the address of its site or choose a CSV. A CSV stays in the browser and is signed there with a key made for that visit. One organisation is enough to start.

- The case is about the latest week that any of them has finished. A site that is a week behind is marked, because its answers would be refused.
- The investigator can work these cases too. The site itself contacts your organisations, because the officer's network is closed and lists only the four Tarrow agents.

## The endpoint

```
POST /api/answer
{ "question": "pharmacy.remedies.north", "caseRef": "records" }
```

It returns a signed receipt that names the partner, the question, the case and the Sunday the week ended on. Anything other than a listed question is refused with a reason.
