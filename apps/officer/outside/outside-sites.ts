export type OutsideId = "food" | "river";

export interface OutsideSite {
  name: string;
  page: string;
  network: string;
  tool: string;
  returns: string;
}

const outsideSite = (name: string, page: string, network: string, returns: string): OutsideSite => {
  const url = new URL(network, page);
  return { name, page, network: url.href, tool: url.pathname.slice(1).replace(/\W/g, "_"), returns };
};

export const OUTSIDE: Record<OutsideId, OutsideSite> = {
  food: outsideSite("PantryGuard Desk", "https://taffy92.github.io/pantryguard-desk/", "pantryguard_desk", "public FDA recall records"),
  river: outsideSite("QuakeShield Desk", "https://ngominhtam1998.github.io/quakeshield-desk/", "quakeshield_desk", "public river and weather readings"),
};

export const OUTSIDE_SITES: readonly OutsideSite[] = Object.values(OUTSIDE);

export const GERMS = ["Salmonella", "Listeria", "E. coli", "Norovirus"] as const;
export type Germ = (typeof GERMS)[number];

const NEW_YORK = { lat: 40.7, lon: -74 };

export const foodRequest = (germ: Germ): string => `Check US food recalls for ${germ}`;
export const RIVER_REQUEST = `Check river flow and weather alerts near ${NEW_YORK.lat}, ${NEW_YORK.lon} in New York City`;

const REQUESTS: Record<OutsideId, readonly string[]> = { food: GERMS.map(foodRequest), river: [RIVER_REQUEST] };

const bare = (text: string): string => text.trim().replace(/\.$/, "");

export const outsideAt = (address: string): [OutsideId, OutsideSite] | undefined =>
  (Object.entries(OUTSIDE) as [OutsideId, OutsideSite][]).find(([, { page }]) => new URL(page).origin === address || new URL(page).host === address);

export const isListedCheck = (id: OutsideId, request: string): boolean => REQUESTS[id].includes(bare(request));

export const germIn = (request: string): Germ | undefined => GERMS.find((germ) => request.toLowerCase().includes(germ.toLowerCase()));

export const placeIn = (request: string): { lat: number; lon: number } | null => {
  const [, lat, lon] = /(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)/.exec(request) ?? [];
  return lat && lon ? { lat: Number(lat), lon: Number(lon) } : null;
};
