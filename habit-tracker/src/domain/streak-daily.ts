import { addDays, compareLocalDates, habitCreatedOnDate } from "./dates";
import { hasCompletion } from "./completions";
import type { Completion, Habit, LocalDate } from "./types";

export function dailyStreak(
  habit: Habit,
  completions: Completion[],
  today: LocalDate,
): number {
  const created = habitCreatedOnDate(habit);
  let streak = 0;
  let cursor: LocalDate = today;

  if (!hasCompletion(habit.id, cursor, completions)) {
    cursor = addDays(today, -1);
  }

  while (compareLocalDates(cursor, created) >= 0) {
    if (hasCompletion(habit.id, cursor, completions)) {
      streak += 1;
      cursor = addDays(cursor, -1);
    } else {
      break;
    }
  }

  return streak;
}