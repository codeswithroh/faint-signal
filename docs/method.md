# The method

## Questions

Partners answer fixed questions only.

| Partner | Question |
|---|---|
| Water | Was treated water in the north zone cloudier than usual this week? |
| Water | Was treated water in the south zone cloudier than usual this week? |
| Water | Was there any unplanned treatment or pipe work in the last two weeks? |
| Pharmacy | Did shops in the north zone sell more stomach remedies than usual this week? |
| Pharmacy | Did shops in the south zone sell more stomach remedies than usual this week? |
| School | Were more pupils absent than usual in the north zone this week? |
| School | Were more pupils absent than usual in the south zone this week? |
| School | Is the absence more concentrated in a single school than usual? |
| Clinic | Were there more stomach illness visits than usual from the north zone this week? |
| Clinic | Were there more stomach illness visits than usual from the south zone this week? |
| Clinic | Do more patients than usual say someone at home was ill first? |
| Clinic | Do more patients than usual name the same meal or event? |

## Levels

The last full week is compared with the 56 days before them. The gap is divided by the usual spread between weeks.

| Level | Gap | In words |
|---|---|---|
| 0 | under 1 | usual for this time |
| 1 | 1 to 2 | a little above usual |
| 2 | 2 to 3.5 | clearly above usual |
| 3 | 3.5 or more | far above usual |

Only finished weeks count, Monday to Sunday. Asking again on Tuesday gives Monday's answer, so nobody can watch a level move day by day and work out the numbers behind it. The week is part of the signed answer, and the desk rejects an answer about any other week.

A partner gives no level when fewer than 5 events a week are expected, or when a share would describe fewer than 10 people. For planned work the answer is 0 or 3.

## Causes

There are four: drinking water, shared food, person to person and coincidence. Before any answer they start at 15%, 15%, 25% and 45%, and you can change that on the desk.

For each cause, simulated towns tell us how often a partner gives each level. Those tables were made from separate towns, not from the ones used in the tests. Each answer then updates the four causes with Bayes' rule. A case is settled past 80%.

Every organisation also has a 1 in 20 chance of being broken. Half of that is answering at random, a quarter is stuck at level 3 and a quarter is stuck at level 0. When one organisation's answers fit "broken" better than they fit any cause, they count for less. Past 30%, the brief asks the officer to ring them first.

The desk picks the next questions by how much each is expected to reduce the uncertainty that is left.

## Results

Each figure comes from 6,000 simulated towns, 1,500 for each cause. The range is a 95% interval.

| Who is looking | Right cause | Range |
|---|---:|---:|
| Water alone, own full numbers | 42.4% | 41.2 to 43.7 |
| Pharmacy alone, own full numbers | 41.8% | 40.5 to 43.0 |
| School alone, own full numbers | 45.5% | 44.2 to 46.8 |
| Clinic alone, own full numbers | 62.7% | 61.4 to 63.9 |
| All four, levels only | 78.6% | 77.5 to 79.6 |
| All four, full numbers | 79.6% | 78.6 to 80.6 |

**Choosing questions.** Three planned questions find the cause 66.6% of the time. Seven random ones reach 67.0%.

**Working a case to the end.** With the four causes mixed as the desk expects, it names the right one 78.6% of the time after about 7 questions. It settles 39% of cases, and 91.2% of those are right.

**Towns unlike the ones it learned from.** Accuracy drops to 73.9% when the towns are built with different settings.

### On real records

Simulated towns are as tidy as the person who wrote them, so we also tried the method on public records from New York City, September 2015 to June 2019, week by week from Monday to Sunday. The Bronx stands in for the north zone and Brooklyn for the south.

| Record | Source |
|---|---|
| Ambulance calls for abdominal pain, in place of clinic visits | [EMS Incident Dispatch Data](https://data.cityofnewyork.us/d/76xm-jjuj) |
| Pupils absent | Daily attendance, [2015 to 2018](https://data.cityofnewyork.us/d/3y5p-x48f) and [2018 to 2019](https://data.cityofnewyork.us/d/x3bb-kg5j) |
| Cloudiness of tap water, in NTU | [Drinking Water Quality Distribution Monitoring](https://data.cityofnewyork.us/d/bkwf-xfky) |

**Ordinary weeks.** We turned 1,140 weeks of records into levels with the rules above, unchanged. 9 came out at level 3 and 78 at level 2. Two kinds of record were at level 2 or more in the same week only 6 times in 190 weeks.

**The desk, replayed.** With those three records and nothing else, the desk would not have settled on anything other than coincidence in any of the 190 weeks. The strongest lean was 77%, to drinking water. We don't know whether that week held real illness, because the records don't say. You can [open any of these weeks on the desk](https://faint-signal.vercel.app/evidence) and work it yourself.

**Outbreaks hidden in real weeks.** We then laid simulated outbreaks over those records, scaled to the size of our town, 6,000 times. The tables were still the ones learned from simulated towns.

| Who is looking | Right cause | Range |
|---|---:|---:|
| Clinic alone, own full numbers | 63.7% | 62.4 to 64.9 |
| All four, levels only | 74.5% | 73.4 to 75.6 |
| All four, full numbers | 74.1% | 73.0 to 75.2 |

Accuracy fell by four points, mostly because school holidays make absence hard to read. The gap between one organisation and four stayed. Pharmacy sales, planned works and what patients say about meals and family are not public by day, so those stayed simulated.

### When one organisation is wrong

We broke one organisation at a time in 3,333 simulated cases and compared the desk with one that trusts everyone. The figure is the share of cases settled on the wrong cause.

| Broken organisation | Stuck at level 3 | One level too high | At random |
|---|---:|---:|---:|
| Water utility | 64.7% to 8.4% | 11.2% to 1.5% | 21.2% to 8.0% |
| Pharmacy | 5.5% to 7.8% | 2.9% to 2.8% | 5.4% to 4.3% |
| Schools | 63.4% to 22.9% | 4.0% to 1.9% | 21.1% to 8.2% |
| Clinic | 85.0% to 27.3% | 7.3% to 6.1% | 34.1% to 24.9% |

The first number trusts everyone and the second is the desk. "One level too high" is a fault the desk was not told to expect.

The allowance has a price. With nothing broken, the desk settles 39.9% of cases instead of 58.9%, and is right in 92.0% of those instead of 87.7%. It also doesn't fix everything. A broken clinic still misleads it in about a quarter of cases, because the clinic knows the most. A pharmacy stuck at level 3 misleads it slightly more often than before. The warning to ring someone first appears in 22% to 63% of cases with an organisation stuck at level 3, and rarely when the fault is subtle.

We picked 1 in 20 on a separate set of towns.

### What did not work

**Earlier alarms.** We hoped shared levels would spot trouble sooner. In quiet towns, the best single organisation raised the alarm within ten days 91.9% of the time and levels 78.7%. When local spikes were frequent, the figures fell to 43.8% and 7.8%. We dropped the claim.

**Person to person.** 60 of 833 of these cases, 7%, are called coincidence, and 54% stay unsettled.

**Overconfidence.** When causes are equally common, a claim of about 77% is right 63% of the time. The starting percentages matter, which is why the desk lets you change them.

## Run it again

```bash
npm run backtest
```

The results are written to `packages/backtest/results`. The experiments are in `packages/backtest/src`.
