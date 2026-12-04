# Habit Tracker

Local-only habit tracker (SolidJS + Vite). See `../spec/SPEC-habit-tracker.md`.

**Persistence:** `src/storage/schema.ts` documents the `localStorage` contract (`load` / `save`, schema version, migration, recovery).

```bash
npm install
npm run dev
npm test
npm run build
npm run lint
```