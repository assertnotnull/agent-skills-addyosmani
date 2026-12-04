import { dedupeCompletions } from "../domain/completions";
import { migrateToLatest } from "./migrate";
import {
  LATEST_SCHEMA_VERSION,
  STORAGE_KEY,
  createEmptyState,
  type LoadResult,
  type PersistedState,
} from "./schema";
import { parsePersistedDocument, toPersistedStateV1 } from "./validate";

export function load(storage: Storage = window.localStorage): LoadResult {
  const raw = storage.getItem(STORAGE_KEY);
  if (raw === null) {
    return { status: "empty", state: createEmptyState() };
  }

  let doc: unknown;
  try {
    doc = JSON.parse(raw);
  } catch {
    return {
      status: "recovered",
      reason: "invalid_json",
      state: createEmptyState(),
    };
  }

  if (!doc || typeof doc !== "object") {
    return {
      status: "recovered",
      reason: "invalid_shape",
      state: createEmptyState(),
    };
  }

  const parsed = parsePersistedDocument(doc as Record<string, unknown>);
  if (!parsed.ok) {
    return {
      status: "recovered",
      reason: "invalid_shape",
      state: createEmptyState(),
    };
  }

  const { schemaVersion, habits, completions } = parsed;

  if (schemaVersion > LATEST_SCHEMA_VERSION) {
    return {
      status: "recovered",
      reason: "unsupported_version",
      state: createEmptyState(),
    };
  }

  if (schemaVersion < LATEST_SCHEMA_VERSION) {
    const state = migrateToLatest(schemaVersion, habits, completions);
    return { status: "migrated", state, fromVersion: schemaVersion };
  }

  const state = toPersistedStateV1(habits, dedupeCompletions(completions));
  return { status: "ok", state };
}

export function save(
  storage: Storage = window.localStorage,
  state: PersistedState,
): void {
  if (state.schemaVersion !== LATEST_SCHEMA_VERSION) {
    throw new Error(
      `save: expected schemaVersion ${LATEST_SCHEMA_VERSION}, got ${state.schemaVersion}`,
    );
  }
  storage.setItem(STORAGE_KEY, JSON.stringify(state));
}