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

export function AchievementIcon({ name, earned }: { name: string; earned: boolean }) {
  const Icon = ICONS[name] ?? Trophy;
  return (
    <span
      aria-hidden="true"
      className={`grid h-12 w-12 shrink-0 place-items-center rounded-2xl ${earned ? "bg-orange-soft text-orange" : "bg-surface text-muted"}`}
    >
      <Icon className="h-6 w-6" />
    </span>
  );
}
