import type { Completion, Habit } from "../domain/types";

/** Key written to `window.localStorage`. Bump only with a migration. */
export const STORAGE_KEY = "habit-tracker:data" as const;

/** Bump when the on-disk shape changes; wire a migration in `migrate.ts`. */
export const LATEST_SCHEMA_VERSION = 1 as const;

export type SchemaVersion = typeof LATEST_SCHEMA_VERSION;

/** Canonical persisted document (current version). */
export interface PersistedStateV1 {
  schemaVersion: SchemaVersion;
  habits: Habit[];
  completions: Completion[];
}

export type PersistedState = PersistedStateV1;

/** Raw JSON before validation / migration. */
export type UnknownPersistedDocument = Record<string, unknown>;

export function createEmptyState(): PersistedState {
  return {
    schemaVersion: LATEST_SCHEMA_VERSION,
    habits: [],
    completions: [],
  };
}

/**
 * ## localStorage module contract
 *
 * **Key:** `STORAGE_KEY` — single JSON value for the whole app state.
 *
 * **Shape:** `PersistedState` (`schemaVersion`, `habits[]`, `completions[]`).
 *
 * ### `load(storage)`
 * - **Missing key** → `status: "empty"`, `createEmptyState()` (nothing written until `save`).
 * - **Invalid JSON** → `status: "recovered"`, `reason: "invalid_json"`, empty state (does not overwrite disk).
 * - **Invalid shape** → `status: "recovered"`, `reason: "invalid_shape"`, empty state.
 * - **Older `schemaVersion`** → run migrations, `status: "migrated"`, `fromVersion` set.
 * - **Newer `schemaVersion` than app** → `status: "recovered"`, `reason: "unsupported_version"`, empty state (avoid corrupting unknown data).
 * - **Success** → `status: "ok"`.
 *
 * ### `save(storage, state)`
 * - Persists `JSON.stringify(state)` at `STORAGE_KEY`.
 * - Caller must pass a valid `PersistedState` at `LATEST_SCHEMA_VERSION` (enforced in tests).
 * - Throws `QuotaExceededError` if the browser rejects the write (caller may surface UI).
 *
 * ### Completions
 * - At most one record per `(habitId, date)`; duplicates normalized on load.
 */
export type LoadStatus = "ok" | "empty" | "migrated" | "recovered";

export type LoadReason = "invalid_json" | "invalid_shape" | "unsupported_version";

export type LoadResult =
  | { status: "ok"; state: PersistedState }
  | { status: "empty"; state: PersistedState }
  | { status: "migrated"; state: PersistedState; fromVersion: number }
  | { status: "recovered"; state: PersistedState; reason: LoadReason };