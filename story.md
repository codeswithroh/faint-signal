## Inspiration

In 1993 more than 400,000 people in Milwaukee fell ill from their drinking water. It was first noticed through absent workers and pupils and shops running out of remedies. The clues sat in different organisations, and those organisations still can't simply hand each other their records. In a US EPA pilot in Cincinnati, the provider of pharmacy sales data did not allow the health department to pass it on.

People in the field are asking for a way round this. The national association of US county and city health officials wants local health departments to have school health data for outbreak work, and says school privacy law stands in the way. In July 2026, experts convened by the US Government Accountability Office suggested a federated surveillance system, where each organisation stores and controls its own data.

## What it does

A public health officer opens one desk. Four organisations, each on its own website with its own agent, answer fixed questions with a level from 0 to 3. Faint Signal weighs four explanations: drinking water, shared food, person to person, and coincidence. It picks the next questions that should settle the most, argues against its own answer, shows what would change if one organisation were wrong, and writes a one page brief that says what is worth checking. It never declares an outbreak.

Judges can use all of it without a key. Press "Watch the agents solve it" on the first page. The investigator questions the four partner agents, the skeptic argues back, and a chart with buttons for the next step appears in the chat. With no AI model connected, fixed steps decide what each agent does. The agents, the four sites and the signed answers are the real ones. Add a key and a model takes over, so you can ask in your own words. You can also work the case by hand with "Ask these 4". To check the privacy claim, open Break in and try to get one real number out of the four live sites. Every request and reply is shown as it was sent.

Press Live and the desk works on New York's last full week, using food poisoning and tap water complaints fetched from the city's open 311 records on the spot.

You can also open a case of your own: join real partner sites by address, choose CSV files that never leave the tab, or work any week from four years of New York City public records.

Anyone can add an organisation. The kit page turns a CSV into a finished agent site inside the browser. The repository has the same thing as one command, and a skill that lets a coding agent do the job without reading the rows.

Every organisation also runs an MCP server, and so does the desk. Any assistant that takes MCP servers can plan a round, question the four organisations and have their signed answers weighed.

The town and its organisations are simulated, and labelled that way on every site. The New York records are real.

## How we built it

The officer's site and the four partner sites are on separate origins, and each publishes its manifest, links and network file. For the demo, one hosting project serves all five, and each partner's server function holds only its own records and signing key. All five use the challenge's open runtime. The investigator calls the four partner networks after the officer agrees. Each partner's agent has one action, which asks a private server function for a level. That function reads the records, works out the level and signs it. Signed receipts come back as private data between the agents, so the model never handles them.

Code does the arithmetic. It checks signatures, applies Bayes' rule and chooses questions. The model talks, calls the tools and explains. A second agent, the skeptic, looks for the answer that fits worst. The chart and the buttons in the chat are the runtime's CRUSE widgets, and the agent only says which one to show. The desk fills in the numbers, because in testing a small model once made them up.

The site is React, TypeScript and three.js. The town is one 3D ink drawing that stays behind every page.

## What we learned

We hid a cause in 6,000 simulated towns. The best single organisation found it 63% of the time. Four organisations sharing only levels found it 79% of the time, against 80% when they shared every number.

Then we laid the same simulated outbreaks over real New York City records of ambulance calls, absent pupils and tap water from 2015 to 2019. Four organisations sharing levels found 75%, against 64% for the best one alone.

Then we asked what happens when one organisation is wrong. With the clinic stuck on its top level, a desk that trusts everyone settled on the wrong cause in 85% of cases. So we gave every organisation a 1 in 20 chance of being broken, and that fell to 27%. The price is that it settles fewer cases, 40% instead of 59%, but it is right in 92% of those instead of 88%.

Running the agents on a small AI model taught us more. It planned two rounds in one message and hit the runtime's limit, it kept rewriting its brief, and it once drew a chart with numbers of its own. Every action now tells the agent what to do next.

We also expected levels to raise the alarm earlier. They didn't. One organisation watching its own numbers was faster, so we say so on the site and dropped the claim.

## Challenges

Four partners per message is the runtime's limit, so every round had to earn its four questions. Small groups were another problem, because a level about six patients can say too much. Partners decline in that case. Asking every day could also give a day's numbers away, so each desk answers only for its last full week and signs the week it means.

## What's next

No health department has used this tool or asked for it yet, so the first step is putting it in front of one. After that: trying it with real organisations, and getting better at illness that spreads between people, which is the weakest case today.

