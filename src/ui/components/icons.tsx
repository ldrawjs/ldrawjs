import type { Component } from "solid-js";

/**
 * The small pictures the model tree uses. They are drawn in the colour of
 * the text around them (`currentColor`), on a 16 x 16 grid.
 */

/** An eye for something that is shown, an eye with a line through it for something hidden. */
export const EyeIcon: Component<{ open: boolean }> = (props) => (
  <svg class="icon" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
    <path
      d="M1.5 8c1.6-2.7 3.8-4 6.5-4s4.9 1.3 6.5 4c-1.6 2.7-3.8 4-6.5 4s-4.9-1.3-6.5-4z"
      fill="none"
      stroke="currentColor"
      stroke-width="1.3"
      stroke-linejoin="round"
    />
    <circle cx="8" cy="8" r="1.9" fill="currentColor" />
    <path
      d="M3 13 13 3"
      stroke="currentColor"
      stroke-width="1.3"
      stroke-linecap="round"
      style={{ display: props.open ? "none" : "inline" }}
    />
  </svg>
);

/** The arrow beside a group: pointing down when the group is open, right when it is closed. */
export const DisclosureIcon: Component<{ open: boolean }> = (props) => (
  <svg class={["icon", "disclosure", { open: props.open }]} viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
    <path d="M6 4.5 10 8l-4 3.5z" fill="currentColor" />
  </svg>
);

/** A group: a box with a lid. */
export const GroupIcon: Component = () => (
  <svg class="icon" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
    <path
      d="M2.5 5.5h11v7h-11zM2.5 5.5l1.5-2h8l1.5 2M6.5 8h3"
      fill="none"
      stroke="currentColor"
      stroke-width="1.3"
      stroke-linejoin="round"
      stroke-linecap="round"
    />
  </svg>
);
