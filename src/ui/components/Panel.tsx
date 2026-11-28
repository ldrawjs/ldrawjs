import type { ParentComponent } from "solid-js";

/**
 * The frame every side panel shares: a title bar and a body.
 *
 * The body normally pads and scrolls its content. With `fill`, the content
 * gets the whole body and arranges its own scrolling.
 */
export const Panel: ParentComponent<{ title: string; fill?: boolean }> = (props) => (
  <section class="panel" aria-label={props.title}>
    <header class="panel-title">{props.title}</header>
    <div class={["panel-body", { fill: props.fill === true }]}>{props.children}</div>
  </section>
);
