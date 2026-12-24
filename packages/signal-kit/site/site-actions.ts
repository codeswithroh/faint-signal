import { answerAction, loadPartner } from "./answer-action.ts";

interface Actions {
  register(definition: object): void;
}

export const registerActions = async (actions: Actions): Promise<void> => {
  actions.register(answerAction(await loadPartner()));
};
