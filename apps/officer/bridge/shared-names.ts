export const SHARED_READS = ["list_questions", "weigh_levels"] as const;
export type SharedRead = (typeof SHARED_READS)[number];
