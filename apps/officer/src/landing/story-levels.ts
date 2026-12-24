import type { Level, PartnerId } from "@faint-signal/core";

interface StoryLevel {
  question: string;
  level: Level;
  says: string;
}

export const STORY_LEVELS: Record<PartnerId, StoryLevel> = {
  water: { question: "water.cloudiness.north", level: 3, says: "All it would say: the north zone is far cloudier than usual." },
  pharmacy: { question: "pharmacy.remedies.north", level: 3, says: "All it would say: remedies are far above usual." },
  school: { question: "school.absence.north", level: 2, says: "All it would say: absence is clearly above usual." },
  clinic: { question: "clinic.household.all", level: 0, says: "All it would say: catching it at home is no more common than usual." },
};
