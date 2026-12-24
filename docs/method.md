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

**Choosing questions.** Three planned questions find the cause 67.4% of the time. It takes seven random ones to reach 67.1%.

**Working a case to the end.** With the four causes mixed as the desk expects, it names the right one 78.8% of the time after about 7 questions. It settles 59% of cases, and 86.8% of those are right.

**Towns unlike the ones it learned from.** Accuracy drops to 74.5% when the towns are built with different settings.

### On real records

Simulated towns are as tidy as the person who wrote them, so we also tried the method on public records from New York City, September 2015 to June 2019, week by week from Monday to Sunday. The Bronx stands in for the north zone and Brooklyn for the south.

| Record | Source |
|---|---|
| Ambulance calls for abdominal pain, in place of clinic visits | [EMS Incident Dispatch Data](https://data.cityofnewyork.us/d/76xm-jjuj) |
| Pupils absent | Daily attendance, [2015 to 2018](https://data.cityofnewyork.us/d/3y5p-x48f) and [2018 to 2019](https://data.cityofnewyork.us/d/x3bb-kg5j) |
| Cloudiness of tap water, in NTU | [Drinking Water Quality Distribution Monitoring](https://data.cityofnewyork.us/d/bkwf-xfky) |

**Ordinary weeks.** We turned 1,140 weeks of records into levels with the rules above, unchanged. 9 came out at level 3 and 78 at level 2. Two kinds of record were at level 2 or more in the same week only 6 times in 190 weeks.

**The desk, replayed.** With those three records and nothing else, the desk would have settled on something other than coincidence in 3 of the 190 weeks, each time on drinking water. We don't know whether any of them held real illness, because the records don't say. You can [open any of these weeks on the desk](https://faint-signal.vercel.app/evidence) and work it yourself.

**Outbreaks hidden in real weeks.** We then laid simulated outbreaks over those records, scaled to the size of our town, 6,000 times. The tables were still the ones learned from simulated towns.

| Who is looking | Right cause | Range |
|---|---:|---:|
| Clinic alone, own full numbers | 63.7% | 62.4 to 64.9 |
| All four, levels only | 74.5% | 73.4 to 75.6 |
| All four, full numbers | 74.1% | 73.0 to 75.2 |

Accuracy fell by four points, mostly because school holidays make absence hard to read. The gap between one organisation and four stayed. Pharmacy sales, planned works and what patients say about meals and family are not public by day, so those stayed simulated.

### What did not work

**Earlier alarms.** We hoped shared levels would spot trouble sooner. In quiet towns, the best single organisation raised the alarm within ten days 91.9% of the time and levels 78.7%. When local spikes were frequent, the figures fell to 43.8% and 7.8%. We dropped the claim.

**Person to person.** 157 of 833 of these cases, 19%, are called coincidence, and 41% stay unsettled.

**Overconfidence.** When causes are equally common, a claim of about 82% is right 71% of the time. The starting percentages matter, which is why the desk lets you change them.

## Run it again

```bash
npm run backtest
```

The results are written to `packages/backtest/results`. The experiments are in `packages/backtest/src`.
