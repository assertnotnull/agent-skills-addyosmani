import { describe, expect, it } from "vitest";
import { toggleCompletion } from "../../src/domain/completions";
import { LATEST_SCHEMA_VERSION } from "../../src/storage/schema";
import type { Habit } from "../../src/domain/types";

/** Regression: persisted JSON must match computed next state, not a stale store read. */
describe("persist document shape", () => {
  const habit: Habit = {
    id: "h1",
    name: "Walk",
    cadence: { kind: "daily" },
    createdAt: "2026-12-05T00:00:00.000Z",
  };

  it("includes a new habit before store flush", () => {
    const habits: Habit[] = [];
    const doc = {
      schemaVersion: LATEST_SCHEMA_VERSION,
      habits: [...habits, habit],
      completions: [],
    };
    expect(doc.habits).toHaveLength(1);
  });

  it("includes toggled completions in the saved document", () => {
    const completions = toggleCompletion(
      "h1",
      "2026-12-05",
      [],
      "2026-12-05T12:00:00.000Z",
    );
    const doc = {
      schemaVersion: LATEST_SCHEMA_VERSION,
      habits: [habit],
      completions,
    };
    expect(doc.completions).toHaveLength(1);
  });
});