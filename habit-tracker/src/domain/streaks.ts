import { dailyStreak } from "./streak-daily";
import { weeklyStreak } from "./streak-weekly";
import type { Completion, Habit, LocalDate } from "./types";

export function currentStreak(
  habit: Habit,
  completions: Completion[],
  today: LocalDate,
): number {
  if (habit.cadence.kind === "daily") {
    return dailyStreak(habit, completions, today);
  }
  return weeklyStreak(habit, completions, today);
}