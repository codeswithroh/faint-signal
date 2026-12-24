import { objectionFrom } from "@faint-signal/core";
import type { CaseFile } from "./case-file.ts";

export const strongestObjection = (file: CaseFile): string => objectionFrom(file.doubts());
