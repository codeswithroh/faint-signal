import { CaseActions } from "./investigation/case-actions.ts";
import { CaseFile } from "./investigation/case-file.ts";
import { askRoundByHand } from "./agent/by-hand.ts";
import { bootRuntime } from "./agent/runtime.ts";

const file = new CaseFile();
const actions = new CaseActions(file);
Object.assign(window, { faintSignal: { registerActions: actions.register, file, ask: () => askRoundByHand(file, actions) } });
void bootRuntime("#agent-app");
