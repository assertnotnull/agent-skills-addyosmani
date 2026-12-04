import type { Component } from "solid-js";
import type { Habit } from "../domain/types";
import { StreakBadge } from "./StreakBadge";

export const HabitRow: Component<{
  habit: Habit;
  doneToday: boolean;
  streak: number;
  weekly: { done: number; target: number } | null;
  onToggleToday: () => void;
}> = (props) => {
  const inputId = () => `habit-today-${props.habit.id}`;

  return (
    <li class="habit-row">
      <div class="habit-row__main">
        <input
          id={inputId()}
          type="checkbox"
          class="habit-row__check"
          checked={props.doneToday}
          onChange={() => props.onToggleToday()}
        />
        <label class="habit-row__label" for={inputId()}>
          {props.habit.name}
          <span class="visually-hidden">
            {props.doneToday ? "completed today" : "not completed today"}
          </span>
        </label>
      </div>
      <div class="habit-row__meta">
        {props.weekly ? (
          <span class="habit-row__progress" aria-label={`This week: ${props.weekly.done} of ${props.weekly.target} completed`}>
            <span aria-hidden="true">{props.weekly.done}/{props.weekly.target}</span>
          </span>
        ) : null}
        <StreakBadge
          streak={props.streak}
          cadence={props.habit.cadence.kind === "daily" ? "daily" : "weekly"}
        />
      </div>
    </li>
  );
};