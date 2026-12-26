# Work a case over MCP

Faint Signal runs five [MCP](https://modelcontextprotocol.io) servers. They speak the 2026-07-28 version of the protocol and the 2025 versions before it, over HTTP, with no account and no key.

| Server | Address | Tools |
|---|---|---|
| The officer's desk | `https://faint-signal.vercel.app/api/mcp` | `list_organisations`, `plan_round`, `weigh_answers` |
| Tarrow Water | `https://tarrow-water-desk.vercel.app/api/mcp` | `list_questions`, `ask_level` |
| Quay Street Pharmacy | `https://tarrow-pharmacy-desk.vercel.app/api/mcp` | the same two |
| Tarrow Schools | `https://tarrow-schools-desk.vercel.app/api/mcp` | the same two |
| Riverside Clinic | `https://tarrow-clinic-desk.vercel.app/api/mcp` | the same two |

The [kit page](https://faint-signal.vercel.app/kit) has a button that copies settings for all five.

## A round

1. `list_organisations` gives the five practice cases and the address of each desk.
2. `plan_round` takes the receipts so far, or none, and returns the question from each organisation that should narrow the causes most.
3. `ask_level` on each organisation's own server returns a level and a signed receipt.
4. `weigh_answers` takes every receipt, checks each signature and returns how likely each cause is, the strongest objection, what would lead without each organisation, which one to ring first if its answers look broken, and what to do next.

The assistant carries receipts from one server to the next. The officer's server never contacts an organisation, and no organisation learns what another one said.

## What the servers refuse

- A question that is not on the organisation's list.
- A receipt whose level, week or case was changed after signing. One bad receipt stops the whole weighing.
- Receipts from two different cases or weeks.
- The same question twice.

## Your own organisations

Every site from [the kit](kit.md) has the same server at `/api/mcp`. To weigh its answers, pass the `publicKey` from its `partner.json` in `publicKeys`:

```json
{
  "receipts": ["…every receipt, as ask_level returned it"],
  "publicKeys": { "pharmacy": { "kty": "EC", "crv": "P-256", "x": "…", "y": "…" } }
}
```
