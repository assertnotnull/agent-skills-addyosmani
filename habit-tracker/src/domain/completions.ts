import type { Completion, Habit, LocalDate } from "./types";

export function completionKey(habitId: string, date: LocalDate): string {
  return `${habitId}\0${date}`;
}

export function hasCompletion(
  habitId: string,
  date: LocalDate,
  completions: Completion[],
): boolean {
  return completions.some((c) => c.habitId === habitId && c.date === date);
}

export function toggleCompletion(
  habitId: string,
  date: LocalDate,
  completions: Completion[],
  completedAt: string,
): Completion[] {
  if (hasCompletion(habitId, date, completions)) {
    return completions.filter(
      (c) => !(c.habitId === habitId && c.date === date),
    );
  }
  return [...completions, { habitId, date, completedAt }];
}

export function countCompletionsInRange(
  habitId: string,
  completions: Completion[],
  from: LocalDate,
  to: LocalDate,
): number {
  return completions.filter(
    (c) =>
      c.habitId === habitId &&
      c.date >= from &&
      c.date <= to,
  ).length;
}

export function dedupeCompletions(completions: Completion[]): Completion[] {
  const map = new Map<string, Completion>();
  for (const c of completions) {
    map.set(completionKey(c.habitId, c.date), c);
  }
  return [...map.values()];
}

export function weeklyProgress(
  habit: Habit,
  completions: Completion[],
  weekStart: LocalDate,
  weekEnd: LocalDate,
): { done: number; target: number } | null {
  if (habit.cadence.kind !== "weekly") return null;
  const done = countCompletionsInRange(
    habit.id,
    completions,
    weekStart,
    weekEnd,
  );
  return { done, target: habit.cadence.targetCount };
}