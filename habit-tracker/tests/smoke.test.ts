import { describe, expect, it } from "vitest";
import { APP_TITLE } from "../src/config";

describe("habit-tracker scaffold", () => {
  it("exposes the application title for shell and document", () => {
    expect(APP_TITLE).toBe("Habit Tracker");
  });
});