import type { View } from "../route.ts";

export const Skeleton = ({ view }: { view: View }) => (view === "story" ? null : <div className="skeleton" role="status" aria-label="Loading"><i /><i /></div>);
