import { addDays, formatLocalDate, parseLocalDate } from "./dates";
import type { LocalDate } from "./types";

/** Monday of the week containing `date` (local calendar). */
export function startOfWeekMon(date: LocalDate): LocalDate {
  const d = parseLocalDate(date);
  const day = d.getDay(); // 0 Sun .. 6 Sat
  const mondayOffset = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + mondayOffset);
  return formatLocalDate(d);
}

export function endOfWeekSun(date: LocalDate): LocalDate {
  return addDays(startOfWeekMon(date), 6);
}

export function datesInWeekMonSun(anchor: LocalDate): LocalDate[] {
  const start = startOfWeekMon(anchor);
  return Array.from({ length: 7 }, (_, i) => addDays(start, i));
}

export function previousWeekStart(weekStart: LocalDate): LocalDate {
  return addDays(weekStart, -7);
}