/** Calendar date in local TZ, `YYYY-MM-DD`. */
export type LocalDate = string;

export type Cadence =
  | { kind: "daily" }
  | { kind: "weekly"; targetCount: number };

export interface Habit {
  id: string;
  name: string;
  cadence: Cadence;
  /** ISO instant */
  createdAt: string;
}

export interface Completion {
  habitId: string;
  date: LocalDate;
  /** ISO instant */
  completedAt: string;
}