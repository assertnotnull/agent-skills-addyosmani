import { Show, type Component } from "solid-js";
import { getHabitStore } from "../stores/habit-store";

export const StorageNotice: Component = () => {
  const store = getHabitStore();
  const notice = () => store.state.notice;

  const message = () => {
    const n = notice();
    if (!n) return "";
    if (n.kind === "migrated") {
      return `Updated saved data from an older format (v${n.fromVersion}).`;
    }
    return `Could not read saved data (${n.reason}). Starting fresh.`;
  };

  return (
    <Show when={notice()}>
      <div class="storage-notice" role="status">
        {message()}
      </div>
    </Show>
  );
};