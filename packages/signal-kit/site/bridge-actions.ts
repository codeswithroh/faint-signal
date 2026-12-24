import { answerAction, loadPartner } from "./answer-action.ts";

interface Actions {
  register(definition: object): void;
}

export const registerActions = async (actions: Actions): Promise<void> => {
  const partner = await loadPartner();
  actions.register(answerAction(partner, { availability: "bridge", callerOrigins: partner.callers }));
};
