import type { Result, Step, Turn } from "@faint-signal/look/agent/steps";
import { call, problemIn, say } from "@faint-signal/look/agent/steps";
import { OUTSIDE, foodRequest, germIn, placeIn } from "../../outside/outside-sites.ts";

interface Recall {
  report_date: string;
  classification: string;
  recalling_firm: string;
  product_description: string;
}

interface Alerts {
  coverage: string;
  alerts: { headline: string }[];
}

interface River {
  status: string;
  dischargeRatio: number;
}

export const RECALLS = "website_check_fda_food_recalls";
export const RIVER = "website_get_river_flood_risk";
const ALERTS = "website_get_official_alerts";
const MOST_RECALLS = 3;
const REAL_DATA = "This is real public data. It does not change this desk's percentages.";

const shorten = (text: string, most = 80): string => (text.length > most ? `${text.slice(0, most).trimEnd()}…` : text);
const readDate = (digits: string): string => digits.replace(/^(\d{4})(\d{2})(\d{2})$/, "$1-$2-$3");

const describeRecall = ({ report_date, classification, recalling_firm, product_description }: Recall): string =>
  `- ${readDate(report_date)}, ${classification}: ${shorten(product_description)} (${recalling_firm})`;

export const listRecalls = ({ request, results }: Turn): Step => {
  const germ = germIn(request);
  if (!germ) return say("Name one germ to look for.");
  const found = results.get(RECALLS);
  if (!found) return call(RECALLS, { query: germ, limit: MOST_RECALLS });
  const problem = problemIn(found);
  if (problem) return say(problem);
  const recalls = (found.recalls as Recall[] | undefined) ?? [];
  if (!recalls.length) return say(`No FDA food recall on record mentions ${germ}. That does not prove a food is safe.`);
  return say([`${found.totalMatches} FDA food recalls on record mention ${germ}. The newest are:`, ...recalls.map(describeRecall)].join("\n"));
};

const describeRiver = (found: Result): string => {
  const { status, dischargeRatio } = found as unknown as River;
  return problemIn(found) ?? `River: ${status.toLowerCase()}. The week's forecast peak is ${dischargeRatio}× the last month's median.`;
};

const describeAlerts = (found: Result): string => {
  const problem = problemIn(found);
  if (problem) return problem;
  const { coverage, alerts } = found as unknown as Alerts;
  if (coverage !== "US_COVERED") return "Weather: the National Weather Service could not be reached.";
  return alerts.length ? `Weather alerts now: ${alerts.map(({ headline }) => headline).join("; ")}.` : "Weather: no official alerts now.";
};

export const readRiver = ({ request, results }: Turn): Step => {
  const place = placeIn(request);
  if (!place) return say("Name a place by its latitude and longitude.");
  const [river, alerts] = [results.get(RIVER), results.get(ALERTS)];
  if (!river || !alerts) return { call: [RIVER, ALERTS].map((tool) => ({ tool, args: place })) };
  return say([describeRiver(river), describeAlerts(alerts)].join("\n"));
};

export const lookOutside = ({ request, results }: Turn): Step => {
  const { tool } = placeIn(request) ? OUTSIDE.river : OUTSIDE.food;
  const reply = results.get(tool);
  return reply ? say(String(reply.text ?? problemIn(reply))) : call(tool, { request });
};

const relay = (request: string, { results }: Turn): Step => {
  const reply = results.get("lookout");
  if (!reply) return call("lookout", { request });
  const text = String(reply.text);
  return say(problemIn(reply) || text.startsWith("Error") ? text : `${text}\n\n${REAL_DATA}`);
};

export const checkRecalls = (turn: Turn): Step => {
  const germ = germIn(turn.request);
  return germ ? relay(foodRequest(germ), turn) : say("Which germ? I can look up Salmonella, Listeria, E. coli or Norovirus.");
};

export const checkRiver = (turn: Turn): Step => {
  const open = turn.results.get("website_read_case");
  if (!open) return call("website_read_case");
  const request = open.river_request as string | null | undefined;
  return request ? relay(request, turn) : say("There is no river to check for this case. Only the live New York week has a real place and a current date.");
};
