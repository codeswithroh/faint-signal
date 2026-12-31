import { GlobeHemisphereWestIcon, WarningIcon } from "@phosphor-icons/react";
import type { OutsideId, OutsideSite } from "../../outside/outside-sites.ts";
import { isListedCheck } from "../../outside/outside-sites.ts";

export const OutsideStamp = () => <GlobeHemisphereWestIcon size={22} weight="fill" />;

export const OutsideTerms = ({ outside: [id, { name, returns }], request }: { outside: [OutsideId, OutsideSite]; request: string }) =>
  isListedCheck(id, request) ? (
    <>
      <dl><div><dt>Goes out</dt><dd>these words, and nothing about the case</dd></div><div><dt>Comes back</dt><dd>{returns}</dd></div></dl>
      <p className="outside-note">{name} is another team's site. This desk doesn't check its answers.</p>
    </>
  ) : (
    <p className="warning"><WarningIcon size={18} weight="fill" /> This is not one of the desk's own requests to {name}. Read it before you allow it.</p>
  );
