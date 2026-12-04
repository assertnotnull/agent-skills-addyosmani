import { countCompletionsInRange } from "./completions";
import {
  endOfWeekSun,
  previousWeekStart,
  startOfWeekMon,
} from "./week";
import type { Completion, Habit, LocalDate } from "./types";

function weekMeetsTarget(
  habit: Habit,
  completions: Completion[],
  weekStart: LocalDate,
): boolean {
  if (habit.cadence.kind !== "weekly") return false;
  const weekEnd = endOfWeekSun(weekStart);
  const done = countCompletionsInRange(
    habit.id,
    completions,
    weekStart,
    weekEnd,
  );
  return done >= habit.cadence.targetCount;
}

/** Consecutive Mon–Sun weeks (inclusive) up through the week containing `today`. */
export function weeklyStreak(
  habit: Habit,
  completions: Completion[],
  today: LocalDate,
): number {
  if (habit.cadence.kind !== "weekly") return 0;

  let streak = 0;
  let weekStart = startOfWeekMon(today);

  while (weekMeetsTarget(habit, completions, weekStart)) {
    streak += 1;
    weekStart = previousWeekStart(weekStart);
  }

  return streak;
}