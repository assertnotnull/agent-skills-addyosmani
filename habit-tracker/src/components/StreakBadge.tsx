import type { Component } from "solid-js";

export const StreakBadge: Component<{
  streak: number;
  cadence: "daily" | "weekly";
}> = (props) => {
  const unit = () => (props.cadence === "daily" ? "days" : "weeks");
  return (
    <span class="streak-badge" aria-label={`Current streak: ${props.streak} ${unit()}`}>
      <span class="streak-badge__value" aria-hidden="true">
        {props.streak}
      </span>
      <span class="streak-badge__unit">{unit()}</span>
    </span>
  );
};