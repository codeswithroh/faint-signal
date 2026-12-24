import { createRoot } from "react-dom/client";
import { loadPartner } from "./answer-action.ts";
import { Desk } from "./desk-page.tsx";
import "@faint-signal/look/look.css";
import "./site.css";

const partner = await loadPartner();
document.title = `${partner.name}, signal desk`;
document.documentElement.style.setProperty("--accent", partner.accent);
createRoot(document.getElementById("root")!).render(<Desk partner={partner} />);
