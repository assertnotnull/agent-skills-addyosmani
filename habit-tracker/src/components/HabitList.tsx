import { For, Show, type Component } from "solid-js";
import { getHabitStore } from "../stores/habit-store";
import { HabitRow } from "./HabitRow";

export const HabitList: Component = () => {
  const store = getHabitStore();
  const views = () => store.habitViews();

  return (
    <section class="habit-list" aria-labelledby="today-heading">
      <h2 id="today-heading">Today</h2>
      <Show
        when={views().length > 0}
        fallback={<p class="habit-list__empty">No habits yet. Add one below.</p>}
      >
        <ul class="habit-list__items">
          <For each={views()}>
            {(row) => (
              <HabitRow
                habit={row.habit}
                doneToday={row.doneToday}
                streak={row.streak}
                weekly={row.weekly}
                onToggleToday={() => store.toggleToday(row.habit.id)}
              />
            )}
          </For>
        </ul>
      </Show>
    </section>
  );
};