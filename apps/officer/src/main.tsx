import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./app.tsx";
import { caseActions } from "./session.ts";
import "./styles/tokens.css";
import "./ui/button.css";

Object.assign(window, { faintSignal: { registerActions: caseActions.register } });

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
