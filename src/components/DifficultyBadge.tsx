import { DIFFICULTY_LABEL, type Difficulty } from "@/lib/types";

const DOT: Record<Difficulty, string> = { 1: "bg-green", 2: "bg-orange", 3: "bg-ink" };

/** Pill with a coloured dot: green easy, orange moderate, dark hard. Glass when it sits on a photo. */
export function DifficultyBadge({ level, onImage = false }: { level: Difficulty; onImage?: boolean }) {
  return (
    <span className={`chip ${onImage ? "glass text-ink" : "bg-surface text-ink"}`}>
      <span className={`h-2 w-2 rounded-full ${DOT[level]}`} aria-hidden="true" />
      {DIFFICULTY_LABEL[level]}
    </span>
  );
}
