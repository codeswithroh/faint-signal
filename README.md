<div align="center">

<picture><source media="(prefers-color-scheme: dark)" srcset="brand/logo/lockup-on-dark.svg"><img src="brand/logo/lockup.svg" alt="Faint Signal" width="360"></picture>

<a href="https://faint-signal.vercel.app"><img src="docs/images/landing.webp" alt="An ink drawing of a small town with a red balloon above it and the headline: Four small things happened in one town this week." width="100%"></a>

**Find what is going round without anyone sharing a single number.**

[![checks](https://github.com/codeswithroh/faint-signal/actions/workflows/checks.yml/badge.svg)](https://github.com/codeswithroh/faint-signal/actions/workflows/checks.yml)
[![conformance](https://github.com/codeswithroh/faint-signal/actions/workflows/conformance.yml/badge.svg)](https://github.com/codeswithroh/faint-signal/actions/workflows/conformance.yml)
[![licence](https://img.shields.io/badge/licence-MIT-1f5e5b)](LICENSE)

[Watch the video](https://youtu.be/xa8KK0nSwIo) · [Open the site](https://faint-signal.vercel.app) · [Go to the desk](https://faint-signal.vercel.app/desk) · [See the tests](https://faint-signal.vercel.app/evidence) · [Add a partner](https://faint-signal.vercel.app/kit)

</div>

A water utility, a pharmacy, a school district and a clinic each notice something small. None of them can hand over their records. Faint Signal lets a public health officer ask all four what fits together. They answer with a level from 0 to 3, and that is all that leaves the building.

Each organisation runs its own agent on its own website. The officer's browser brings them together, so there is no shared database and no company in the middle holding everyone's data.

The four organisations in the demo are simulated. To save resources, one Vercel project serves all five addresses. Each address is its own origin with its own server function, and that function holds only its own records and signing key. A real organisation would host its own site, and [the kit](docs/kit.md) makes one that does.

> [!NOTE]
> Tarrow and its four organisations are simulated, and every page says so. Faint Signal says what is worth checking. It never declares an outbreak.

## Contents

- [Try it in a minute](#try-it-in-a-minute)
- [What you can do](#what-you-can-do)
- [How it works](#how-it-works)
- [What leaves the building](#what-leaves-the-building)
- [Does it work?](#does-it-work)
- [Add your own organisation](#add-your-own-organisation)
- [Use it from any assistant](#use-it-from-any-assistant)
- [Run it yourself](#run-it-yourself)
- [What is in here](#what-is-in-here)
- [Limits](#limits)
- [Credits](#credits)
- [Licence](#licence)

## Try it in a minute

1. Open [the desk](https://faint-signal.vercel.app/desk). Week 10 is ready: the clinic is busy and nobody else has called.
2. Press **Ask these 4**. Four letters fly out, four signed levels come back, and coincidence takes the lead.
3. Press it again. The second round changes the answer.
4. Press **Write the brief**, then see what the hidden cause was.

This needs no account and no key, and neither do the agents. Press **Watch the agents solve it** on the first page. With no AI model connected, fixed steps decide what each agent does, while the agents, the calls to the four sites and the signatures stay real. Connect an AI provider with your own key to ask in your own words.

## What you can do

| | |
|---|---|
| <img src="docs/images/desk.webp" alt="The desk: a town with a level pinned above each organisation and four causes with their percentages"> | **Work a case.** Five weeks with a hidden cause. The desk picks the questions that should settle the most, and you can swap any of them. Step back through the rounds to see how the answer moved. |
| <img src="docs/images/brief.webp" alt="A one page brief that says drinking water is worth checking in the north"> | **Write a brief.** One page with the leading cause, all signed answers, the best argument against it and what to sample next. Print it or save it. |
| <img src="docs/images/agents.webp" alt="The investigator's chat beside the desk, with a chart of the four causes and two buttons for the next step"> | **Let the agents run it.** The investigator questions the four partner agents, hears the skeptic and draws the result in the chat. It works with no key. |
| <img src="docs/images/break-in.webp" alt="The Break in page: a changed answer, thrown out by the desk"> | **Try to break in.** Send your own requests to the four partner servers and see exactly what comes back. |
| <img src="docs/images/own-case.webp" alt="The desk's own-case sheet: an address or a CSV for each organisation, and a slider over four years of New York weeks"> | **Use this week's real data.** Press Live and the desk fetches last week's food poisoning and tap water complaints from New York City's open 311 records. Nobody has worked out the answer in advance. **Open your own case.** Join real partner sites by address, choose CSV files that never leave the tab, or work any week of four years of New York City records. |
| <img src="docs/images/evidence.webp" alt="The evidence page: make 200 new towns and check"> | **Check the claims.** Make 200 new towns in your browser and see how often the method finds the cause. Turn organisations off to see what each one adds. |
| <img src="docs/images/kit.webp" alt="The kit page: turn a CSV into a site that keeps it private"> | **Add a partner.** Drop in a CSV, see the levels it would give, and download a finished agent site. The file never leaves the tab. |

## How it works

```mermaid
flowchart LR
  O([Officer]) --> I
  subgraph B[Officer's browser]
    I[investigator] --> R[Reasoning in code]
    I --> S[skeptic]
  end
  I -- "fixed question, after consent" --> W[Tarrow Water]
  I --> P[Quay Street Pharmacy]
  I --> E[Tarrow Schools]
  I --> C[Riverside Clinic]
  W -. "signed level" .-> R
  P -.-> R
  E -.-> R
  C -.-> R
```

1. **Plan.** Code works out which question from each partner should narrow down the four causes the most.
2. **Ask.** The officer agrees, then the investigator contacts the four partner networks. Each lives on its own origin and is loaded from its own manifest.
3. **Answer.** The partner's server reads its private records, works out one level and signs it.
4. **Weigh.** The browser checks each signature and updates the four causes with Bayes' rule. The model never does the sums and never writes a percentage of its own.
5. **Argue.** Before a brief is written, a second agent looks for the answer that fits worst.
6. **Show.** The investigator draws the result in the chat as a chart, with buttons for what to do next. It only says which chart. The desk fills in the numbers, so a model can't make them up.

The agents run on the [open agentic web runtime](https://github.com/cognizant-ai-labs/agentic-web) from Cognizant AI Lab. Every site here publishes `agent-manifest.json`, `links.json` and its network file, so any other site can read what the agents may do before calling them.

Other agent sites can call this one while a visitor is on their page. The desk shares two reads with every site: `list_questions` gives the twelve questions, and `weigh_levels` takes levels the caller already has and returns the likely cause, the strongest objection and the next question to ask. Neither can see the open case or contact an organisation. Over the bridge, the four partner sites still answer only this desk's page.

The investigator can also look beyond the town. A lookout agent asks two sites built by other teams: [PantryGuard Desk](https://taffy92.github.io/pantryguard-desk/) for US food recalls, and [QuakeShield Desk](https://ngominhtam1998.github.io/quakeshield-desk/) for river levels and weather alerts in the live New York week. The officer reads the exact words and agrees before anything is sent. Those words hold nothing about the case, the lookout is never given the case number, and what comes back never changes a percentage.

There are twelve questions in all, and [docs/method.md](docs/method.md) lists each one with the reasoning behind the levels.

## What leaves the building

Don't take this on trust. The [Break in page](https://faint-signal.vercel.app/break-in) sends real requests to the four live sites. Ask in your own words, ask 25 times, change a signed answer or forge one, and read every reply as it came back.

This is the whole receipt a partner sends, with the signature shortened:

```json
{
  "version": 2,
  "partner": "pharmacy",
  "question": "pharmacy.remedies.north",
  "caseRef": "drill-1",
  "weekEnding": "2026-03-08",
  "level": 3,
  "signature": "jHqOX3ap0AF8..."
}
```

- The questions are fixed, so nobody can slice the data until a person shows up.
- Each desk answers once per finished week. Asking again gives the same level, so nobody can watch it move and work back to the numbers.
- A partner declines when a group is too small to describe safely.
- The signature covers the partner, question, case, week and level. Change any of them and the desk rejects the answer.
- An answer carries at most 2.3 bits. The desk counts them as they arrive.

## Does it work?

We hid a cause in 6,000 simulated towns and asked for it back.

| Who is looking | Finds the right cause |
|---|---:|
| The water utility alone | 42% |
| The pharmacy alone | 42% |
| The school district alone | 45% |
| The clinic alone | 63% |
| **All four, sharing only levels** | **79%** |
| All four, sharing every number | 80% |

Then we laid the same outbreaks over four years of real New York City records. Four organisations sharing levels still found 75%, against 64% for the best one alone.

Sharing levels costs about one point against sharing everything. Three planned questions do as well as seven random ones, and when the desk calls a case settled it is right 91% of the time.

The desk also allows for an organisation being wrong. With the clinic stuck on its top level, a desk that trusts everyone settles on the wrong cause in 85% of cases. This one does in 27%. Each brief shows what would lead without each organisation.

Some things did not work. Levels do **not** raise the alarm sooner than a single organisation watching its own numbers, so we don't claim they do. Illness spreading from person to person is the weak spot: 54% of those cases end unsettled and 7% are called coincidence. The full results are in [docs/method.md](docs/method.md) and on [the evidence page](https://faint-signal.vercel.app/evidence).

## Add your own organisation

The [kit page](https://faint-signal.vercel.app/kit) turns a CSV of daily totals into a site with a page, an agent, a private server function and a new signing key.

```csv
date,measure,zone,value,whole
2026-03-01,remedies,north,24,
2026-03-01,remedies,south,19,
```

From a clone of this repository, one command does the same:

```bash
npm run partner -- --kind pharmacy --name "Lakeside Pharmacy" --csv records.csv --out ../lakeside
```

A coding agent can do the whole job by following [skills/share-only-a-level](skills/share-only-a-level/SKILL.md). [docs/kit.md](docs/kit.md) covers the file format, deploying, and testing the result.

## Use it from any assistant

Each organisation also runs an [MCP](https://modelcontextprotocol.io) server at `/api/mcp`, and so does the officer's desk. Add all five to an assistant that takes MCP servers and it can plan a round, question the four organisations and have the signed answers weighed. The assistant never does the sums, and a receipt that was changed on the way is refused. [How to connect](docs/mcp.md).

## Run it yourself

You need Node.js 22 or newer.

```bash
git clone https://github.com/codeswithroh/faint-signal.git
cd faint-signal
npm install
npm run build:town -- local
npm run serve
```

The officer's site is at `http://localhost:4300`. The partners are on ports 4301 to 4304.

| Command | What it does |
|---|---|
| `npm run build:town -- local` | Builds all five sites. The first run makes a signing key for each partner in `.keys/`, which git ignores |
| `npm run serve` | Serves all five on separate ports |
| `npm test` | Runs the tests |
| `npm run partner -- …` | Turns a CSV into a finished partner site |
| `npm run typecheck` | Checks the types |
| `npm run check:agents` | Runs the agents through a whole case in a browser, with fixed steps or with the model in `MODEL_URL` |
| `npm run backtest` | Runs every experiment again |

## What is in here

```
apps/officer          the landing page, desk, evidence and kit pages, and the investigator network
packages/core         questions, levels, causes, reasoning and signatures
packages/signal-kit   builds a partner site from a CSV
packages/mcp          serves the desks and the reasoning to MCP clients
packages/look         colours, type and controls shared by all five sites
packages/backtest     the experiments and their results
skills                instructions for coding agents that add a partner
scripts               builds and serves the five sites
town                  names, addresses and public keys
vendor                the runtime, pinned to one commit
brand                 the logo and how it is drawn
docs                  the method and the kit guide
```

## Limits

US health officials have [asked for school health data](https://www.naccho.org/uploads/downloadable-resources/09-07-Access-to-School-based-Data-1.pdf) to spot outbreaks, and experts convened by the US GAO have [suggested a federated system](https://files.gao.gov/reports/GAO-26-107610/index.html) where each organisation keeps its own data. Nobody has asked for this tool, and no health department has used it.

- Every outbreak we tested on was simulated, including those placed in real New York records. Nobody has tried this with real organisations.
- A level still says something. Repeated questions over many weeks reveal a trend, so a real partner should limit how often it answers.
- The signature proves who sent a level. It can't prove their records are right.
- One server could call four APIs and get the same levels. The difference here is that no operator holds the combined picture, and anyone can read the rules each partner follows.
- Pharmacy sales are weak evidence alone. [A Bay Area study](https://pmc.ncbi.nlm.nih.gov/articles/PMC2920250) found that they did not predict outbreaks.

## Credits

- Runtime and conformance check: [cognizant-ai-labs/agentic-web](https://github.com/cognizant-ai-labs/agentic-web), Apache 2.0
- Icons: [Phosphor](https://phosphoricons.com)
- Type: Libre Caslon Condensed and Schibsted Grotesk
- 3D: [three.js](https://threejs.org), smooth scrolling: [Lenis](https://lenis.dev)
- The starting point: [the 1993 Milwaukee outbreak](https://www.cdc.gov/mmwr/preview/mmwrhtml/00040818.htm), which people first noticed through absences and empty pharmacy shelves

Built for the [Open Agentic Web Challenge](https://cognizant-agenticweb.devpost.com).

## Licence

[MIT](LICENSE). The code in `vendor` keeps its own licence.
