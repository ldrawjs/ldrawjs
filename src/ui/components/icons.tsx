import type { Component } from "solid-js";

/**
 * The small pictures the interface uses. They are drawn in the colour of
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

/** The parts catalog: a brick. */
export const PartsIcon: Component = () => (
  <svg class="icon" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
    <path d="M2.5 6.5h11v6h-11zM4.5 6.5v-2H7v2M9 6.5v-2h2.5v2" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round" stroke-linecap="round" />
  </svg>
);

/** The colours: a drop of paint. */
export const ColorsIcon: Component = () => (
  <svg class="icon" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
    <path d="M8 2.2c2.3 2.9 3.8 5 3.8 7a3.8 3.8 0 0 1-7.6 0c0-2 1.5-4.1 3.8-7z" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round" stroke-linecap="round" />
  </svg>
);

/** The model tree: a line with two lines under it, set in. */
export const ModelIcon: Component = () => (
  <svg class="icon" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
    <path d="M2.5 3.5h6M4.5 5.5V12h2.5M4.5 8H7M9.5 8h4M9.5 12h4" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round" stroke-linecap="round" />
  </svg>
);

/** The timeline: steps one after another, each with more in it than the last. */
export const TimelineIcon: Component = () => (
  <svg class="icon" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
    <path d="M2.5 12.5h3v-3h3v-3h3v-3h2" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round" stroke-linecap="round" />
  </svg>
);

/** One step back or on, and all the way to an end: for the buttons that go between steps. */
export const StepIcon: Component<{ to: "first" | "previous" | "next" | "last" }> = (props) => (
  <svg class="icon step-icon" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
    <g
      fill="currentColor"
      // Drawn pointing back; the two that go on are the same pictures the other way round.
      transform={props.to === "next" || props.to === "last" ? "translate(16 0) scale(-1 1)" : undefined}
    >
      <path d={props.to === "first" || props.to === "last" ? "M12 3.5v9L6 8z" : "M10.5 3.5v9L4.5 8z"} />
      {props.to === "first" || props.to === "last" ? <rect x="4" y="3.5" width="1.6" height="9" /> : null}
    </g>
  </svg>
);

/** The properties: three sliders. */
export const PropertiesIcon: Component = () => (
  <svg class="icon" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
    <path d="M2.5 4.5h11M2.5 8h11M2.5 11.5h11" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round" stroke-linecap="round" />
    <circle cx="6" cy="4.5" r="1.7" fill="currentColor" />
    <circle cx="10.5" cy="8" r="1.7" fill="currentColor" />
    <circle cx="5" cy="11.5" r="1.7" fill="currentColor" />
  </svg>
);

/** A cross, for closing. */
export const CloseIcon: Component = () => (
  <svg class="icon" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
    <path d="M4.5 4.5l7 7M11.5 4.5l-7 7" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round" stroke-linecap="round" />
  </svg>
);
