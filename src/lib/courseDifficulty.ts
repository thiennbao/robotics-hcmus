export const COURSE_DIFFICULTIES = ["Dễ", "Trung bình", "Khó"] as const;

export function courseDifficultyBars(level: string): 1 | 2 | 3 | null {
  switch (level) {
    case "Dễ": return 1;
    case "Trung bình": return 2;
    case "Khó": return 3;
    default: return null;
  }
}
