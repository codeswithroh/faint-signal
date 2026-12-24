import { useSyncExternalStore } from "react";
import { CaseActions } from "./investigation/case-actions.ts";
import type { CaseState } from "./investigation/case-file.ts";
import { CaseFile } from "./investigation/case-file.ts";

export const caseFile = new CaseFile();
export const caseActions = new CaseActions(caseFile);

export const useCase = (): CaseState => useSyncExternalStore(caseFile.subscribe, caseFile.snapshot);
