# Spec: Habit Tracker — V1

## Objective

Personal habit tracker that runs entirely in the browser on one device. The user defines habits with daily or flexible weekly cadences, logs completions for today or backfills within the current calendar week (Monday–Sunday), and sees streak counters that follow frequency-specific rules. No accounts, servers, or sync.

### User stories

| ID | Story | Acceptance |
|---|---|---|
| U1 | As the user, I add a habit with a name and cadence (daily or N× per week). | Habit appears in today’s view when due; persisted across reloads. |
| U2 | As the user, I mark a habit complete for today. | Completion recorded; daily/weekly progress and streaks update. |
| U3 | As the user, I backfill a completion for an earlier day in the current week. | Allowed Mon–Sun week only; streaks recalculate. |
| U4 | As the user, I see current streak per habit. | Daily: consecutive completed days. Weekly: consecutive weeks that met target. |
| U5 | As the user, I reload or close the browser and return later. | All habits, logs, and streaks unchanged (local persistence). |

### Reframed success criteria

- Opening the app shows which habits are due **today** and current streak per habit.
- Daily habit: missing any required calendar day **hard-resets** streak to 0 (after that day ends, or at evaluation boundary — see Data model).
- Weekly habit: only failing to reach N completions before **Sunday end** in local timezone breaks the weekly streak; mid-week empty days do not.
- No network requests required for core functionality after initial load (offline-capable static assets).
- Data never leaves the device via the application (no analytics, no remote API).

## Tech Stack

| Layer | Choice | Notes |
|---|---|---|
| Runtime | Modern evergreen browser | Linux workstation; ES2022+ |
| App shell | Vite + TypeScript + **vite-plugin-solid** | Fast dev, static build, no backend |
| UI | **SolidJS** (components + signals/stores) | Fine-grained reactivity; semantic HTML for a11y |
| Persistence | **IndexedDB** | Structured habits + completion events; survives reloads |
| Time | `Intl` / local timezone | Calendar week = Mon–Sun in **browser local** TZ |
| Tests | Vitest + **@solidjs/testing-library** (UI smoke) | Domain unit tests; optional component tests |
| Lint/format | ESLint + Prettier (Vite defaults) | |

**ASSUMPTIONS (correct in review if wrong):**

1. Single user, single browser profile on this machine.
2. UI language: English.
3. Week boundaries and “today” use the device’s local timezone.
4. IndexedDB is acceptable vs `localStorage` (better for append-only completion log).

## Commands

```bash
# Install (once)
npm install

# Development
npm run dev

# Production build
npm run build

# Preview production build
npm run preview

# Unit tests
npm test

# Lint
npm run lint
```

(Exact scripts wired in `package.json` during implementation.)

## Project Structure

```
habit-tracker/          # App root (sibling to spec/ or nested — decided at plan)
  src/
    domain/             # Habit, Completion, streak + week logic (pure functions)
    storage/            # IndexedDB adapter, migrations
    components/         # Solid UI: TodayList, HabitForm, WeekBackfill, StreakBadge
    stores/             # Solid stores wiring domain + storage (no streak logic here)
    App.tsx
    index.tsx           # render(() => <App />, document.getElementById('root')!)
  index.html
  tests/
    domain/             # Streak and week-boundary tests
  public/               # Static assets (if any)
spec/
  SPEC-habit-tracker.md # This document
docs/
  intent/
    habit-tracker.md    # Optional mirror of interview intent (not required for V1)
```

**V1 placement:** New app directory `habit-tracker/` at repo root unless you prefer a different folder name.

## Code Style

- **Pure domain logic** in `domain/` — no Solid imports, no IndexedDB.
- **Solid components** present only; habit/completion state in `stores/` or props; side effects in `onMount` / store actions.
- Prefer **`createStore`** for habit lists; **`createMemo`** for derived streaks (source of truth remains domain functions).
- ISO **date strings** `YYYY-MM-DD` in local calendar for completion keys (not UTC midnight surprises in UI).
- Explicit types; no `any`.
- Small functions; streak calculation testable without browser.

```typescript
/** Calendar date in local TZ, no time component. */
export type LocalDate = string; // YYYY-MM-DD

export type Cadence =
  | { kind: "daily" }
  | { kind: "weekly"; targetCount: number }; // 1–7, flexible days Mon–Sun

export interface Habit {
  id: string;
  name: string;
  cadence: Cadence;
  createdAt: string; // ISO instant
}

export interface Completion {
  habitId: string;
  date: LocalDate;
  completedAt: string; // ISO instant
}
```

Naming: `camelCase` functions/variables, `PascalCase` types/components, `streaks.ts` in domain, `HabitRow.tsx` in components.

```tsx
import { createMemo, type Component } from "solid-js";
import { currentDailyStreak } from "../domain/streaks";

export const StreakBadge: Component<{ habitId: string }> = (props) => {
  const streak = createMemo(() =>
    currentDailyStreak(props.habitId, /* completions, habits, today */),
  );
  return <span aria-label="Current streak">{streak()}</span>;
};
```

## Data Model & Rules

### Habit cadence

- **Daily:** must be completed on each calendar day to extend daily streak.
- **Weekly:** user sets `targetCount` (integer 1–7). Any days Mon–Sun count toward target; no pinned weekdays.

### Logging

- **Today:** toggle or mark complete for `today` (local date).
- **Backfill:** user may add/remove completion for any `LocalDate` within the **current** Mon–Sun week only. Older weeks: read-only for display if needed; **no edit** in V1.

### Streak evaluation

**Daily streak:** length of current run of consecutive calendar days ending at the most recent day where the habit was required and completed, such that a **required but incomplete day** breaks the run (hard reset). “Required” = every calendar day for daily habits.

**Weekly streak:** count of consecutive **calendar weeks** (Mon–Sun) immediately preceding the current week, plus the current week if on track, where each week has `completions >= targetCount`. If a week ends with `completions < targetCount`, that week breaks the streak (hard reset for weekly streak). Mid-week days with zero completions do not break the weekly streak until week end.

**Edge cases (must match tests):**

- Create habit mid-week: daily streak starts from first completion day; weekly target applies to **full** Mon–Sun week (partial week still needs `targetCount` by Sunday).
- Remove backfill completion in current week: recalculate streaks.
- Duplicate completion same habit + date: idempotent (one logical completion per habit per day).

### Persistence schema (conceptual)

- Store `habits[]` and `completions[]` (or normalized tables) in IndexedDB.
- Version key for future migrations (`dbVersion: 1`).

## Testing Strategy

| Concern | Level | Where |
|---|---|---|
| Week boundaries (Mon–Sun) | Unit | `tests/domain/week.test.ts` |
| Daily streak / hard reset | Unit | `tests/domain/streak-daily.test.ts` |
| Weekly streak / week target | Unit | `tests/domain/streak-weekly.test.ts` |
| Backfill window guard | Unit | `tests/domain/backfill.test.ts` |
| IndexedDB round-trip | Integration (optional V1) | `tests/storage/` |
| Solid components (critical paths) | Component (optional V1) | `tests/components/` with `@solidjs/testing-library` |
| UI smoke | Manual | Browser checklist |

**Coverage:** 100% line coverage on `src/domain/**` streak/week modules (small surface).

## Boundaries

- **Always:** run unit tests before merge; keep domain pure; no external network for app logic; validate `targetCount` range; use local calendar dates for completions.
- **Ask first:** adding npm dependencies beyond Solid/Vite/Vitest toolchain; changing persistence format; replacing Solid with another UI framework; PWA/service worker.
- **Never:** send habit data to a server; store secrets in repo; allow backfill outside current week; silently change streak rules without updating tests and spec.

## UI (V1 scope)

Minimal single-page experience:

1. **Today** — list habits due today (daily always; weekly shown every day until week target met, or always with progress `2/3` — **see Open Questions**).
2. **Streak** — numeric badge per habit.
3. **Add/edit habit** — name, cadence type, weekly target when applicable.
4. **This week** — simple way to toggle completions for Mon–Sun (backfill UI).

No charts, no multi-month calendar, no themes beyond readable defaults.

## Success Criteria (V1 done)

- [ ] User can CRUD habits (create, edit name/cadence, delete).
- [ ] Completions persist in IndexedDB across reload.
- [ ] Daily and weekly streaks match rules in **Data Model & Rules** (covered by unit tests).
- [ ] Backfill restricted to current Mon–Sun week; attempts outside rejected in UI and domain.
- [ ] App runs via `npm run dev` and `npm run build` with no backend.
- [ ] Core domain tests pass via `npm test`.

## Out of Scope (Deferred)

| Item | Why deferred |
|---|---|
| Cloud sync / multi-device | Conflicts with local-only constraint |
| Accounts / auth | Not needed for single-user local app |
| Push / email reminders | User did not require; adds permission complexity |
| Pinned weekdays for weekly habits | Flexible count only in V1 |
| Edit completions in past weeks | Explicitly excluded in interview |
| Data export/import JSON | Useful backup; V2 unless promoted in review |
| Native / installable wrapper | Browser storage is the chosen surface |
| Streak “freeze” or grace days | User chose hard reset rules |

## Open Questions

1. **Weekly habit on today list:** show every day until target met, or only on days user hasn’t “finished” the week? (Recommendation: show all week with `x/N` until Sunday or target met.)
2. **Delete habit:** soft-delete keep history vs hard-delete wipe completions? (Recommendation: hard-delete habit + its completions for simplicity.)
3. **App folder name / monorepo:** `habit-tracker/` at repo root OK in this skills learning repo?
4. **Mid-week new weekly habit:** full `targetCount` due by first Sunday, or prorated target? (Recommendation: **full target** — simpler; document clearly.)

---

**Status:** proposed — awaiting human approval before Plan (Phase 2).