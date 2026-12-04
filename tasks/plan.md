# Implementation Plan: Habit Tracker V1

Source spec: `spec/SPEC-habit-tracker.md` (approved 2026-12-04)

**Tasks tracked in GitHub Issues** ([label `habit-tracker`](https://github.com/assertnotnull/agent-skills-addyosmani/issues?q=label%3Ahabit-tracker)): #1–#13. Local checklist: `tasks/todo.md`.

| Task | Issue |
|------|-------|
| 1 Scaffold | [#1](https://github.com/assertnotnull/agent-skills-addyosmani/issues/1) |
| 2 Domain week/types | [#2](https://github.com/assertnotnull/agent-skills-addyosmani/issues/2) |
| 3 Backfill helpers | [#3](https://github.com/assertnotnull/agent-skills-addyosmani/issues/3) |
| 4 Daily streaks | [#4](https://github.com/assertnotnull/agent-skills-addyosmani/issues/4) |
| 5 Weekly streaks | [#5](https://github.com/assertnotnull/agent-skills-addyosmani/issues/5) |
| 6 localStorage | [#6](https://github.com/assertnotnull/agent-skills-addyosmani/issues/6) |
| 7 Store | [#7](https://github.com/assertnotnull/agent-skills-addyosmani/issues/7) |
| 8 Add habit UI | [#8](https://github.com/assertnotnull/agent-skills-addyosmani/issues/8) |
| 9 Mark today UI | [#9](https://github.com/assertnotnull/agent-skills-addyosmani/issues/9) |
| 10 Streak badges | [#10](https://github.com/assertnotnull/agent-skills-addyosmani/issues/10) |
| 11 Stats | [#11](https://github.com/assertnotnull/agent-skills-addyosmani/issues/11) |
| 12 Week backfill | [#12](https://github.com/assertnotnull/agent-skills-addyosmani/issues/12) |
| 13 Polish/a11y | [#13](https://github.com/assertnotnull/agent-skills-addyosmani/issues/13) |

## Overview

Build `habit-tracker/` as a Vite + SolidJS SPA. Pure `domain/` modules own calendar weeks (Mon–Sun), completions, and streak math. A **localStorage** adapter persists habits and completions; Solid `stores/` expose CRUD, mark-day-done, and derived streaks/stats. UI delivers: **add habit**, **mark day done** (today + current-week backfill), **streak badges**, and a **stats** summary per habit. No backend.

**Plan delta vs spec:** Spec table lists IndexedDB; **this plan uses `localStorage`** per build request. Streak/`x/N` rules unchanged. Spec excludes charts; **stats** here means derived numbers from stored completions (streak, week progress, counts)—not a multi-month analytics dashboard.

## Architecture Decisions

| Decision | Rationale |
|---|---|
| **Domain purity** | Streak/week edge cases are testable without Solid or storage. |
| **localStorage single document** | Key e.g. `habit-tracker:v1` → JSON `{ habits, completions, schemaVersion }`; `JSON.parse`/`stringify` on each mutation (fine for personal scale). |
| **One completion per habit per `LocalDate`** | Domain idempotency; storage stores flat `completions[]`. |
| **Stats = derived, not stored** | `createMemo` + domain helpers; recompute on load/toggle. |
| **Weekly on Today** | Always show with `x/N` until target met or week ends (spec). |
| **Delete habit** | Hard-delete habit and filter out its completions before save. |

## Dependency Graph

```
Task 1 Scaffold
    └── Task 2 Domain (dates, week, types)
            ├── Task 3 Backfill + completion helpers
            ├── Task 4 Daily streaks
            └── Task 5 Weekly streaks
            └── Task 6 localStorage adapter
                    └── Task 7 Store (CRUD + toggle)
                            ├── Task 8 Add habit (UI)
                            ├── Task 9 Mark day done (UI)
                            ├── Task 10 Wire streak computation
                            ├── Task 11 Show stats (UI)
                            └── Task 12 Week backfill (UI)
                                    └── Task 13 Polish / a11y
```

## Task List (summary)

| # | Title | Depends on |
|---|---|---|
| 1 | Scaffold | — |
| 2 | Domain types & calendar week | 1 |
| 3 | Backfill & completion helpers | 2 |
| 4 | Compute daily streaks | 2, 3 |
| 5 | Compute weekly streaks | 2, 3 |
| 6 | Persist to localStorage | 2 |
| 7 | Habit store (add / toggle / delete) | 4, 5, 6 |
| 8 | Add a habit (UI) | 7 |
| 9 | Mark a day done — today (UI) | 7 |
| 10 | Streak memos + badges | 7 |
| 11 | Show stats | 10 |
| 12 | Mark days — current-week backfill | 9 |
| 13 | Polish & a11y | 8–12 |

Detailed tasks below. Checklist copy: `tasks/todo.md`.

---

## Task 1: Vite + Solid + Vitest scaffold

**Description:** Create `habit-tracker/` with Vite, `vite-plugin-solid`, TypeScript, Vitest. Placeholder `App` proves the toolchain.

**Acceptance criteria:**
- [ ] `npm run dev`, `build`, `test`, `lint` scripts exist and run
- [ ] Solid mounts to `#root`

**Verification:**
- [ ] `cd habit-tracker && npm run build`
- [ ] `cd habit-tracker && npm test`

**Dependencies:** None

**Files likely touched:** `habit-tracker/package.json`, `vite.config.ts`, `index.html`, `src/index.tsx`, `src/App.tsx`

**Estimated scope:** Medium

---

## Task 2: Domain types, local dates, Mon–Sun week

**Description:** Implement `LocalDate`, `Habit`, `Cadence`, `Completion` and helpers: `formatLocalDate`, `todayLocal`, `weekRangeMonSun`, `datesInWeek`, `isDateInCurrentWeek`.

**Acceptance criteria:**
- [ ] Types match `spec/SPEC-habit-tracker.md` data model
- [ ] Week boundaries are Mon–Sun in local timezone
- [ ] Unit tests cover month/year edges

**Verification:**
- [ ] `npm test` — `tests/domain/dates.test.ts`, `tests/domain/week.test.ts`

**Dependencies:** Task 1

**Files likely touched:** `src/domain/types.ts`, `dates.ts`, `week.ts`, `tests/domain/*`

**Estimated scope:** Small

---

## Task 3: Backfill window and completion helpers

**Description:** `canEditDate(date, today)`, count completions in week, `hasCompletion`, immutable add/remove completion in arrays.

**Acceptance criteria:**
- [ ] Only current Mon–Sun week is editable
- [ ] Duplicate habit+date handled idempotently

**Verification:**
- [ ] `npm test` — `tests/domain/backfill.test.ts`, `tests/domain/completions.test.ts`

**Dependencies:** Task 2

**Files likely touched:** `src/domain/backfill.ts`, `completions.ts`

**Estimated scope:** Small

---

## Task 4: Compute daily streaks

**Description:** `dailyStreak(habit, completions, today)` per spec — consecutive calendar days, hard reset on any missed required day.

**Acceptance criteria:**
- [ ] Missed day breaks streak to 0
- [ ] Fixtures cover gap, today incomplete, new habit

**Verification:**
- [ ] `npm test` — `tests/domain/streak-daily.test.ts`

**Dependencies:** Task 2, Task 3

**Files likely touched:** `src/domain/streak-daily.ts`

**Estimated scope:** Small

---

## Task 5: Compute weekly streaks

**Description:** `weeklyStreak(habit, completions, today)` — consecutive Mon–Sun weeks meeting `targetCount`; full target on first partial week.

**Acceptance criteria:**
- [ ] Under-target week at Sunday end breaks weekly streak
- [ ] Mid-week empty days do not break weekly streak

**Verification:**
- [ ] `npm test` — `tests/domain/streak-weekly.test.ts`

**Dependencies:** Task 2, Task 3

**Files likely touched:** `src/domain/streak-weekly.ts`

**Estimated scope:** Small

---

### Checkpoint: Domain & streak math

- [ ] All `tests/domain/*` pass
- [ ] No storage or UI required yet

---

## Task 6: Persist to localStorage

**Description:** `loadState()` / `saveState({ habits, completions })` using one versioned JSON blob in `localStorage`. Validate shape on load; empty default if missing.

**Acceptance criteria:**
- [ ] Habits and completions survive `location.reload()`
- [ ] Corrupt JSON fails gracefully (empty state + console error or user-visible message)
- [ ] `schemaVersion: 1` field for future migrations

**Verification:**
- [ ] `npm test` — `tests/storage/local-storage.test.ts` (mock `localStorage`)
- [ ] Manual: DevTools → Application → Local Storage after save

**Dependencies:** Task 2

**Files likely touched:** `src/storage/local-storage.ts`, `src/storage/schema.ts`

**Estimated scope:** Small

---

## Task 7: Habit store — add habit, mark done, delete

**Description:** Solid store: `onMount` → `loadState`; `addHabit`, `updateHabit`, `deleteHabit` (cascade completions), `toggleCompletion(habitId, date)` guarded by `canEditDate`; every mutation `saveState`.

**Acceptance criteria:**
- [ ] **Add a habit** persists and appears in reactive state
- [ ] **Mark a day done** toggles completion for today and persists
- [ ] Delete removes habit and all its completions from storage
- [ ] Toggle rejected outside current week (no-op or explicit error)

**Verification:**
- [ ] `npm test` — domain tests still green
- [ ] Manual: add habit + toggle today → reload → state intact

**Dependencies:** Task 4, Task 5, Task 6

**Files likely touched:** `src/stores/habit-store.ts`

**Estimated scope:** Medium

---

### Checkpoint: Core persistence flows

- [ ] Add habit + mark today without UI beyond devtools/store smoke
- [ ] localStorage contains updated JSON after mutations

---

## Task 8: Add a habit (UI)

**Description:** `HabitForm`: name, daily vs weekly, weekly target 1–7; create and edit; delete with confirm. Calls store actions from Task 7.

**Acceptance criteria:**
- [ ] New habit shows on main view after submit
- [ ] Validation: non-empty name, target in range
- [ ] Edit and hard-delete work end-to-end

**Verification:**
- [ ] `npm run build`
- [ ] Manual: create daily and weekly habits, reload, still listed

**Dependencies:** Task 7

**Files likely touched:** `src/components/HabitForm.tsx`, `src/App.tsx`

**Estimated scope:** Medium

---

## Task 9: Mark a day done — today (UI)

**Description:** `TodayList` / `HabitRow`: checkbox for **today** per habit; daily habits always listed; weekly with `x/N` progress.

**Acceptance criteria:**
- [ ] Checking box calls `toggleCompletion` for today’s `LocalDate`
- [ ] Uncheck removes completion and updates `x/N`
- [ ] `aria-label` includes habit name

**Verification:**
- [ ] Manual: toggle daily/weekly today, reload, state matches
- [ ] `npm run build`

**Dependencies:** Task 7

**Files likely touched:** `src/components/TodayList.tsx`, `HabitRow.tsx`

**Estimated scope:** Medium

---

## Task 10: Compute streaks in UI

**Description:** Store memos (or `createMemo` in components) call Tasks 4–5 per habit; `StreakBadge` shows current streak (daily vs weekly cadence).

**Acceptance criteria:**
- [ ] Streak updates immediately after toggle without reload
- [ ] Daily and weekly habits use correct streak function
- [ ] Display matches domain unit test fixtures for shared scenarios

**Verification:**
- [ ] `npm test` — domain streak tests
- [ ] Manual: build streak over consecutive days (backfill Task 12) and see badge increment/reset

**Dependencies:** Task 7, Task 9 (badge surfaced on rows)

**Files likely touched:** `src/stores/habit-store.ts` (memos), `src/components/StreakBadge.tsx`

**Estimated scope:** Small

---

## Task 11: Show stats

**Description:** `HabitStats` section or panel: per habit (derived, not persisted): **current streak**, **this week `completions/target`** (weekly) or **completed today Y/N** (daily), **total lifetime completions** for that habit. Optional aggregate line: habit count, completions logged this week (all habits).

**Acceptance criteria:**
- [ ] Stats read from same store data as streaks (single source of truth)
- [ ] Updates reactively on toggle/add/delete
- [ ] No network calls; no charts (tables/lists only)

**Verification:**
- [ ] Manual: add completions → stats counts and streak match badges
- [ ] `npm run build`

**Dependencies:** Task 10

**Files likely touched:** `src/domain/stats.ts` (pure aggregations), `src/components/HabitStats.tsx`

**Estimated scope:** Medium

---

## Task 12: Mark days done — current-week backfill (UI)

**Description:** `WeekBackfill`: Mon–Sun toggles for current week per habit; respects `canEditDate`; disabled/hidden for dates outside current week.

**Acceptance criteria:**
- [ ] Backfill earlier day in same week updates streaks and stats
- [ ] Cannot toggle last week or future weeks
- [ ] Matches spec U3

**Verification:**
- [ ] Manual: backfill Tuesday on Thursday; streak/stats update
- [ ] `npm test` — `tests/domain/backfill.test.ts`

**Dependencies:** Task 9

**Files likely touched:** `src/components/WeekBackfill.tsx`

**Estimated scope:** Medium

---

## Task 13: Polish and accessibility

**Description:** Layout, focus rings, heading hierarchy, keyboard-friendly forms and checkboxes.

**Acceptance criteria:**
- [ ] Operable without pointer only
- [ ] Visible focus indicators
- [ ] One clear `h1` and landmark structure

**Verification:**
- [ ] Manual keyboard pass on add habit, today toggle, backfill, stats
- [ ] `npm run build`

**Dependencies:** Tasks 8–12

**Estimated scope:** Small

---

### Checkpoint: V1 complete

- [ ] Spec success criteria met (persistence via localStorage instead of IndexedDB)
- [ ] `cd habit-tracker && npm test && npm run build`
- [ ] Flows: add habit → mark day → streak + stats → reload → backfill this week

## Risks and Mitigations

| Risk | Impact | Mitigation |
|---|---|---|
| localStorage quota / sync write cost | Low | Small JSON; debounce save optional if perf issue |
| UTC vs local date bugs | High | Local getters only; inject `today` in tests |
| Stats diverge from streak badges | Med | Both call shared domain functions |
| Plan/storage mismatch with spec text | Low | Delta spec or spec edit before release |

## Open Questions

- [ ] Confirm **localStorage** over IndexedDB for V1 implementation (this plan assumes yes).
- [ ] **Stats scope:** is lifetime total completions enough, or also “best ever streak” (requires historical scan)? Default: current streak + week progress + lifetime count only.

## Parallelization

- Tasks 4 and 5 parallel after Task 3.
- Task 6 parallel with Tasks 4–5 after Task 2.
- Tasks 8 and 9 can proceed in parallel after Task 7 if two agents coordinate on store API.