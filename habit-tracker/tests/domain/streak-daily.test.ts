import { describe, expect, it } from "vitest";
import { dailyStreak } from "../../src/domain/streak-daily";
import type { Completion, Habit } from "../../src/domain/types";

const habit: Habit = {
  id: "h1",
  name: "Meds",
  cadence: { kind: "daily" },
  createdAt: "2026-12-01T00:00:00.000Z",
};

function c(date: string): Completion {
  return {
    habitId: "h1",
    date,
    completedAt: `${date}T12:00:00.000Z`,
  };
}

describe("dailyStreak", () => {
  it("counts consecutive days ending today when today is complete", () => {
    const completions = [c("2026-12-02"), c("2026-12-03"), c("2026-12-04")];
    expect(dailyStreak(habit, completions, "2026-12-04")).toBe(3);
  });

  it("ends at yesterday when today is not complete", () => {
    const completions = [c("2026-12-02"), c("2026-12-03")];
    expect(dailyStreak(habit, completions, "2026-12-04")).toBe(2);
  });

  it("hard-resets when there is a gap before the tail", () => {
    const completions = [c("2026-12-01"), c("2026-12-04")];
    expect(dailyStreak(habit, completions, "2026-12-04")).toBe(1);
  });

  it("returns zero when there are no completions", () => {
    expect(dailyStreak(habit, [], "2026-12-04")).toBe(0);
  });
});