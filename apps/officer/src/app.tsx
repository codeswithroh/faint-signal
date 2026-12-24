import { Suspense, lazy } from "react";
import { AssistantDrawer } from "./agent/assistant-drawer.tsx";
import { AssistantProvider } from "./agent/assistant.tsx";
import { Header } from "./header.tsx";
import { Opening } from "./landing/opening.tsx";
import type { View } from "./route.ts";
import { useView } from "./route.ts";
import { TownCanvas } from "./scene/town-canvas.tsx";
import { Skeleton } from "./ui/skeleton.tsx";
import "./app.css";

const VIEWS: Record<View, ReturnType<typeof lazy>> = {
  story: lazy(() => import("./landing/story.tsx")),
  desk: lazy(() => import("./desk/desk.tsx")),
  evidence: lazy(() => import("./evidence/evidence.tsx")),
  "break-in": lazy(() => import("./break-in/break-in.tsx")),
  kit: lazy(() => import("./kit/kit.tsx")),
};

export const App = () => {
  const view = useView();
  const Page = VIEWS[view];
  return (
    <TownCanvas>
      <AssistantProvider>
        <Opening quick={view !== "story"} />
        <Header view={view} />
        <main className={`view view-${view}`} key={view}>
          <Suspense fallback={<Skeleton view={view} />}>
            <Page />
          </Suspense>
        </main>
        <AssistantDrawer />
      </AssistantProvider>
    </TownCanvas>
  );
};
