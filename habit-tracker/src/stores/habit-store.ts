import {
  createMemo,
  createRoot,
  createStore,
  type Accessor,
} from "solid-js";
import { toggleCompletion as toggleCompletionDomain } from "../domain/completions";
import { todayLocal } from "../domain/dates";
import { createId } from "../domain/ids";
import { currentStreak } from "../domain/streaks";
import { endOfWeekSun, startOfWeekMon } from "../domain/week";
import { weeklyProgress } from "../domain/completions";
import type { Cadence, Completion, Habit, LocalDate } from "../domain/types";
import { load, save } from "../storage";
import {
  LATEST_SCHEMA_VERSION,
  type LoadResult,
  type PersistedState,
} from "../storage/schema";

export type StorageNotice =
  | { kind: "migrated"; fromVersion: number }
  | { kind: "recovered"; reason: string };

export interface HabitStoreState {
  habits: Habit[];
  completions: Completion[];
  today: LocalDate;
  ready: boolean;
  notice: StorageNotice | null;
}

function applyLoadResult(result: LoadResult): {
  habits: Habit[];
  completions: Completion[];
  notice: StorageNotice | null;
} {
  let notice: StorageNotice | null = null;
  if (result.status === "migrated") {
    notice = { kind: "migrated", fromVersion: result.fromVersion };
  } else if (result.status === "recovered") {
    notice = { kind: "recovered", reason: result.reason };
  }
  return {
    habits: result.state.habits,
    completions: result.state.completions,
    notice,
  };
}

export interface HabitStore {
  state: HabitStoreState;
  habitViews: Accessor<
    Array<{
      habit: Habit;
      doneToday: boolean;
      streak: number;
      weekly: { done: number; target: number } | null;
    }>
  >;
  loadFromDisk: () => void;
  addHabit: (name: string, cadence: Cadence) => void;
  toggleToday: (habitId: string) => void;
}

function createHabitStore(): HabitStore {
  const [state, setState] = createStore<HabitStoreState>({
    habits: [],
    completions: [],
    today: todayLocal(),
    ready: false,
    notice: null,
  });

  const loadFromDisk = () => {
    const result = load();
    const applied = applyLoadResult(result);
    setState((s) => {
      s.habits = applied.habits;
      s.completions = applied.completions;
      s.today = todayLocal();
      s.ready = true;
      s.notice = applied.notice;
    });
    if (result.status === "migrated") {
      save(undefined, result.state);
    }
  };

  const addHabit = (name: string, cadence: Cadence) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    const habit: Habit = {
      id: createId(),
      name: trimmed,
      cadence,
      createdAt: new Date().toISOString(),
    };
    const doc: PersistedState = {
      schemaVersion: LATEST_SCHEMA_VERSION,
      habits: [...state.habits, habit],
      completions: [...state.completions],
    };
    setState((s) => {
      s.habits.push(habit);
    });
    save(undefined, doc);
  };

  const toggleToday = (habitId: string) => {
    const next = toggleCompletionDomain(
      habitId,
      state.today,
      [...state.completions],
      new Date().toISOString(),
    );
    const doc: PersistedState = {
      schemaVersion: LATEST_SCHEMA_VERSION,
      habits: [...state.habits],
      completions: next,
    };
    setState((s) => {
      s.completions = next;
    });
    save(undefined, doc);
  };

  const habitViews = createMemo(() => {
    const habits = state.habits;
    const completions = state.completions;
    const today = state.today;
    return habits.map((habit) => ({
      habit,
      doneToday: completions.some(
        (c) => c.habitId === habit.id && c.date === today,
      ),
      streak: currentStreak(habit, completions, today),
      weekly: (() => {
        if (habit.cadence.kind !== "weekly") return null;
        const start = startOfWeekMon(today);
        const end = endOfWeekSun(today);
        return weeklyProgress(habit, completions, start, end);
      })(),
    }));
  });

  return {
    state,
    habitViews,
    loadFromDisk,
    addHabit,
    toggleToday,
  };
}

let store: HabitStore | undefined;

export function getHabitStore(): HabitStore {
  if (!store) {
    store = createRoot(createHabitStore);
  }
  return store;
}