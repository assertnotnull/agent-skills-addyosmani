import { isLocalDate } from "../domain/dates";
import type { Cadence, Completion, Habit } from "../domain/types";
import {
  LATEST_SCHEMA_VERSION,
  type PersistedState,
  type UnknownPersistedDocument,
} from "./schema";

function isCadence(value: unknown): value is Cadence {
  if (!value || typeof value !== "object") return false;
  const v = value as { kind?: unknown; targetCount?: unknown };
  if (v.kind === "daily") return true;
  if (v.kind === "weekly") {
    return (
      typeof v.targetCount === "number" &&
      v.targetCount >= 1 &&
      v.targetCount <= 7
    );
  }
  return false;
}

function isHabit(value: unknown): value is Habit {
  if (!value || typeof value !== "object") return false;
  const h = value as Habit;
  return (
    typeof h.id === "string" &&
    typeof h.name === "string" &&
    h.name.length > 0 &&
    typeof h.createdAt === "string" &&
    isCadence(h.cadence)
  );
}

function isCompletion(value: unknown): value is Completion {
  if (!value || typeof value !== "object") return false;
  const c = value as Completion;
  return (
    typeof c.habitId === "string" &&
    isLocalDate(c.date) &&
    typeof c.completedAt === "string"
  );
}

export function parsePersistedDocument(
  doc: UnknownPersistedDocument,
): { ok: true; schemaVersion: number; habits: Habit[]; completions: Completion[] } | { ok: false } {
  const habitsRaw = doc.habits;
  const completionsRaw = doc.completions;
  if (!Array.isArray(habitsRaw) || !Array.isArray(completionsRaw)) {
    return { ok: false };
  }
  if (!habitsRaw.every(isHabit) || !completionsRaw.every(isCompletion)) {
    return { ok: false };
  }
  const schemaVersion =
    typeof doc.schemaVersion === "number" ? doc.schemaVersion : 0;
  return {
    ok: true,
    schemaVersion,
    habits: habitsRaw,
    completions: completionsRaw,
  };
}

export function toPersistedStateV1(
  habits: Habit[],
  completions: Completion[],
): PersistedState {
  return {
    schemaVersion: LATEST_SCHEMA_VERSION,
    habits,
    completions,
  };
}