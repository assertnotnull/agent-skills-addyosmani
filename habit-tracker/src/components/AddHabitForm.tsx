import { createSignal, type Component } from "solid-js";
import type { Cadence } from "../domain/types";
import { getHabitStore } from "../stores/habit-store";

export const AddHabitForm: Component = () => {
  const store = getHabitStore();
  const [name, setName] = createSignal("");
  const [cadenceKind, setCadenceKind] = createSignal<"daily" | "weekly">("daily");
  const [weeklyTarget, setWeeklyTarget] = createSignal(3);

  const onSubmit = (event: Event) => {
    event.preventDefault();
    const cadence: Cadence =
      cadenceKind() === "daily"
        ? { kind: "daily" }
        : { kind: "weekly", targetCount: weeklyTarget() };
    store.addHabit(name(), cadence);
    setName("");
  };

  return (
    <section class="add-habit" aria-labelledby="add-habit-heading">
      <h2 id="add-habit-heading">Add habit</h2>
      <form class="add-habit__form" onSubmit={onSubmit}>
        <div class="field">
          <label for="habit-name">Name</label>
          <input
            id="habit-name"
            name="name"
            type="text"
            required
            maxlength={80}
            autocomplete="off"
            value={name()}
            onInput={(e) => setName(e.currentTarget.value)}
          />
        </div>
        <fieldset class="field">
          <legend>Frequency</legend>
          <label class="radio">
            <input
              type="radio"
              name="cadence"
              value="daily"
              checked={cadenceKind() === "daily"}
              onChange={() => setCadenceKind("daily")}
            />
            Every day
          </label>
          <label class="radio">
            <input
              type="radio"
              name="cadence"
              value="weekly"
              checked={cadenceKind() === "weekly"}
              onChange={() => setCadenceKind("weekly")}
            />
            Times per week
          </label>
        </fieldset>
        {cadenceKind() === "weekly" ? (
          <div class="field">
            <label for="weekly-target">Target per week (1–7)</label>
            <input
              id="weekly-target"
              type="number"
              min={1}
              max={7}
              value={weeklyTarget()}
              onInput={(e) => setWeeklyTarget(Number(e.currentTarget.value))}
            />
          </div>
        ) : null}
        <button type="submit" class="btn-primary">
          Add habit
        </button>
      </form>
    </section>
  );
};