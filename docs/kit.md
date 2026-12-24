# Turn a CSV into a partner site

The [kit page](https://faint-signal.vercel.app/kit) does all of this in your browser. Your file is never uploaded.

## 1. Prepare the file

One row per day, measure and zone. You need at least 63 days: 56 to learn what is usual and 7 to compare with it.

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

Drop the file on the page. It shows every level your site would give today. If a measure has no data for a zone, your site doesn't offer that question.

## 3. Download and deploy

1. Unzip the folder and run `npx vercel` inside it.
2. Save the text in `SIGNING_JWK.txt` as a secret named `SIGNING_JWK`, then delete the file.
3. Deploy once more with `npx vercel --prod` so the site can read the secret.

The folder holds:

```
public/               the page, its agent network and manifest
api/answer.mjs        reads the private file and returns one signed level
private/records.csv   your data, readable only by the function
private/partner.json  your questions and who may call the agent
SIGNING_JWK.txt       your signing key
```

## 4. Test it

Paste the new address into **Test** on the kit page. It reads your site's files, asks one question and checks the signature.

## The endpoint

```
POST /api/answer
{ "question": "pharmacy.remedies.north", "caseRef": "records" }
```

It returns a signed receipt. Anything other than a listed question is refused with a reason.
