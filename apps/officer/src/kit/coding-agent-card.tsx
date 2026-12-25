import { CopyButton } from "@faint-signal/look/copy-button";

const REPO = "https://github.com/codeswithroh/faint-signal";
const REQUEST = `Read skills/share-only-a-level/SKILL.md in ${REPO} and follow it to turn my daily records into a site that answers only in levels. Ask me for the name and the path of the file, and don’t read its rows. Show me the levels before you deploy anything.`;

export const CodingAgentCard = () => (
  <section className="assistant-card">
    <h2>Or let your coding agent do it.</h2>
    <p>The repository has a skill that takes an agent from your spreadsheet to a finished site. The skill tells it to convert the file with a script and never read the rows, so they stay out of the chat.</p>
    <blockquote>{REQUEST}</blockquote>
    <CopyButton text={REQUEST} label="Copy the request for your coding agent">Copy the request</CopyButton>
  </section>
);
