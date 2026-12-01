import { BadgeCheck, Flag, Flower2, Layers, Mountain, MountainSnow, PenLine, Snowflake, Trophy, type LucideIcon } from "lucide-react";

// Achievement.icon values used in prisma/seed.ts. Unknown names fall back to a trophy.
const ICONS: Record<string, LucideIcon> = {
  summit: Mountain,
  ridge: MountainSnow,
  stack: Layers,
  flower: Flower2,
  snow: Snowflake,
  flag: Flag,
  check: BadgeCheck,
  pen: PenLine,
};

const TONE = {
  verified: "bg-grad-brand text-green-ink shadow-glow",
  earned: "bg-grad-sun text-orange-ink shadow-sun",
  locked: "bg-surface text-muted",
};

/** Verified achievements get the brand gradient, self-reported ones the sun gradient. */
export function AchievementIcon({ name, tone }: { name: string; tone: keyof typeof TONE }) {
  const Icon = ICONS[name] ?? Trophy;
  return (
    <span aria-hidden="true" className={`grid h-12 w-12 shrink-0 place-items-center rounded-xl ${TONE[tone]}`}>
      <Icon className="h-6 w-6" />
    </span>
  );
}
