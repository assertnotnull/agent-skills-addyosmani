import { dedupeCompletions } from "../domain/completions";
import type { Completion, Habit } from "../domain/types";
import { LATEST_SCHEMA_VERSION, type PersistedState } from "./schema";
import { toPersistedStateV1 } from "./validate";

export function migrateToLatest(
  fromVersion: number,
  habits: Habit[],
  completions: Completion[],
): PersistedState {
  let v = fromVersion;
  let c = completions;

  if (v < 1) {
    c = dedupeCompletions(c);
    v = 1;
  }

  if (v !== LATEST_SCHEMA_VERSION) {
    throw new Error(`Migration stopped at unsupported version ${v}`);
  }

  return toPersistedStateV1(habits, c);
}