import { beforeEach, describe, expect, it } from "vitest";
import type { Habit } from "../../src/domain/types";
import { load, save } from "../../src/storage/local-storage";
import {
  LATEST_SCHEMA_VERSION,
  STORAGE_KEY,
  createEmptyState,
} from "../../src/storage/schema";

function makeStorage(): Storage {
  const map = new Map<string, string>();
  return {
    get length() {
      return map.size;
    },
    clear() {
      map.clear();
    },
    getItem(key: string) {
      return map.get(key) ?? null;
    },
    setItem(key: string, value: string) {
      map.set(key, value);
    },
    removeItem(key: string) {
      map.delete(key);
    },
    key(index: number) {
      return [...map.keys()][index] ?? null;
    },
  };
}

const sampleHabit: Habit = {
  id: "h1",
  name: "Water",
  cadence: { kind: "daily" },
  createdAt: "2026-12-01T12:00:00.000Z",
};

describe("localStorage contract: load", () => {
  let storage: Storage;

  beforeEach(() => {
    storage = makeStorage();
  });

  it("returns empty state when the key is missing", () => {
    const result = load(storage);
    expect(result.status).toBe("empty");
    expect(result.state).toEqual(createEmptyState());
    expect(storage.getItem(STORAGE_KEY)).toBeNull();
  });

  it("returns ok when stored data matches the current schema", () => {
    const state = {
      schemaVersion: LATEST_SCHEMA_VERSION,
      habits: [sampleHabit],
      completions: [
        {
          habitId: "h1",
          date: "2026-12-04",
          completedAt: "2026-12-04T08:00:00.000Z",
        },
      ],
    };
    storage.setItem(STORAGE_KEY, JSON.stringify(state));

    const result = load(storage);
    expect(result.status).toBe("ok");
    expect(result.state.habits).toHaveLength(1);
    expect(result.state.completions).toHaveLength(1);
  });

  it("migrates legacy documents without schemaVersion", () => {
    storage.setItem(
      STORAGE_KEY,
      JSON.stringify({ habits: [sampleHabit], completions: [] }),
    );

    const result = load(storage);
    expect(result.status).toBe("migrated");
    if (result.status === "migrated") {
      expect(result.fromVersion).toBe(0);
      expect(result.state.schemaVersion).toBe(LATEST_SCHEMA_VERSION);
      expect(result.state.habits).toEqual([sampleHabit]);
    }
  });

  it("recovers with empty state when JSON is invalid", () => {
    storage.setItem(STORAGE_KEY, "{not-json");

    const result = load(storage);
    expect(result.status).toBe("recovered");
    if (result.status === "recovered") {
      expect(result.reason).toBe("invalid_json");
      expect(result.state).toEqual(createEmptyState());
    }
    expect(storage.getItem(STORAGE_KEY)).toBe("{not-json");
  });

  it("recovers when schemaVersion is newer than this app supports", () => {
    storage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        schemaVersion: 99,
        habits: [sampleHabit],
        completions: [],
      }),
    );

    const result = load(storage);
    expect(result.status).toBe("recovered");
    if (result.status === "recovered") {
      expect(result.reason).toBe("unsupported_version");
      expect(result.state.habits).toEqual([]);
    }
  });

  it("deduplicates completions for the same habit and date on load", () => {
    storage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        schemaVersion: LATEST_SCHEMA_VERSION,
        habits: [sampleHabit],
        completions: [
          {
            habitId: "h1",
            date: "2026-12-04",
            completedAt: "2026-12-04T08:00:00.000Z",
          },
          {
            habitId: "h1",
            date: "2026-12-04",
            completedAt: "2026-12-04T09:00:00.000Z",
          },
        ],
      }),
    );

    const result = load(storage);
    expect(result.state.completions).toHaveLength(1);
    expect(result.state.completions[0]?.completedAt).toBe(
      "2026-12-04T09:00:00.000Z",
    );
  });
});

describe("localStorage contract: save", () => {
  it("persists round-trip habits and completions", () => {
    const storage = makeStorage();
    const state = {
      schemaVersion: LATEST_SCHEMA_VERSION,
      habits: [sampleHabit],
      completions: [],
    };

    save(storage, state);
    const raw = storage.getItem(STORAGE_KEY);
    expect(raw).toBeTruthy();

    const again = load(storage);
    expect(again.status).toBe("ok");
    expect(again.state).toEqual(state);
  });

  it("rejects state not at the latest schema version", () => {
    const storage = makeStorage();
    expect(() =>
      save(storage, {
        schemaVersion: 0,
        habits: [],
        completions: [],
      } as unknown as Parameters<typeof save>[1]),
    ).toThrow(/schemaVersion/);
  });
});