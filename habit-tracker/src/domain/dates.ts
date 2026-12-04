import type { LocalDate } from "./types";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function isLocalDate(value: string): value is LocalDate {
  return DATE_RE.test(value);
}

export function parseLocalDate(date: LocalDate): Date {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(y!, m! - 1, d!);
}

export function formatLocalDate(date: Date): LocalDate {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function todayLocal(clock = new Date()): LocalDate {
  return formatLocalDate(clock);
}

export function addDays(date: LocalDate, delta: number): LocalDate {
  const next = parseLocalDate(date);
  next.setDate(next.getDate() + delta);
  return formatLocalDate(next);
}

export function compareLocalDates(a: LocalDate, b: LocalDate): number {
  return a.localeCompare(b);
}

export function habitCreatedOnDate(habit: { createdAt: string }): LocalDate {
  return formatLocalDate(new Date(habit.createdAt));
}