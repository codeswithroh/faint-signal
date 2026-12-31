import type { CaseState } from "./case-file.ts";

export const LIVE_TITLE = "New York, live";

export const isLiveCase = ({ drill, panel }: Pick<CaseState, "drill" | "panel">): boolean => panel.own && drill.title === LIVE_TITLE;
