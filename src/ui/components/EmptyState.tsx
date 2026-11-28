import type { Component } from "solid-js";

/** A quiet line of text for a panel that has nothing to show yet. */
export const EmptyState: Component<{ text: string }> = (props) => (
  <p class="empty-state">{props.text}</p>
);
