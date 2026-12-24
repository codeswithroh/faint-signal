export interface Drill {
  id: string;
  week: string;
  endDate: string;
  title: string;
  opening: string;
}

export const DRILLS: readonly Drill[] = [
  { id: "drill-1", week: "Week 10", endDate: "2026-03-08", title: "A busy clinic", opening: "The clinic says its waiting room is fuller than usual. Nobody else has called." },
  { id: "drill-2", week: "Week 17", endDate: "2026-04-26", title: "After the bank holiday", opening: "Two parents emailed about sick children on the same morning." },
  { id: "drill-3", week: "Week 23", endDate: "2026-06-07", title: "Empty desks", opening: "A head teacher asks whether something is going round." },
  { id: "drill-4", week: "Week 31", endDate: "2026-08-02", title: "Shelves running low", opening: "A shop assistant posted that stomach remedies are selling fast." },
  { id: "drill-5", week: "Week 44", endDate: "2026-11-01", title: "A bit of everything", opening: "Three small complaints arrived this week. They may have nothing to do with each other." },
];

export const DRILL_IDS: readonly string[] = DRILLS.map((drill) => drill.id);
