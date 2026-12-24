import { PARTNERS } from "@faint-signal/core";
import { z } from "zod";

export const levelShape = z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(3), z.null()]);

export const receiptShape = z.object({
  version: z.literal(2),
  partner: z.enum(PARTNERS),
  question: z.string().max(60),
  caseRef: z.string().max(40),
  weekEnding: z.string().max(10),
  level: levelShape,
  signature: z.string().max(200),
});
