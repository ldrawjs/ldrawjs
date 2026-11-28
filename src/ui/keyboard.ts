import type { Editor } from "./editor";
import type { FileActions } from "./files";

/**
 * The editor's keyboard shortcuts.
 *
 * Keys are matched by their position on the keyboard (`event.code`), not by
 * the character they type, so that the shortcuts stay put on keyboards set
 * to another language.
 *
 * Returns true if the key was used, in which case the browser's own action
 * for it should be suppressed.
 */
export function handleKey(editor: Editor, event: KeyboardEvent, files?: FileActions): boolean {
  const command = event.ctrlKey || event.metaKey;

  if (command) {
    switch (event.code) {
      case "KeyZ":
        if (event.shiftKey) editor.redo();
        else editor.undo();
        return true;
      case "KeyY":
        editor.redo();
        return true;
      case "KeyD":
        editor.duplicate();
        return true;
      case "KeyG":
        if (event.shiftKey) editor.ungroup();
        else editor.group();
        return true;
      case "KeyA":
        editor.selectAll();
        return true;
      case "KeyS":
        if (!files) return false;
        void (event.shiftKey ? files.saveAs() : files.save());
        return true;
      case "KeyO":
        if (!files) return false;
        void files.open();
        return true;
      default:
        return false;
    }
  }
  if (event.altKey) return false;

  switch (event.code) {
    case "Escape":
      editor.cancel();
      return true;
    case "Delete":
    case "Backspace":
      editor.deleteSelection();
      return true;

    // The arrows turn; the letters around W move. As in other brick editors.
    case "ArrowLeft":
      editor.turn(1);
      return true;
    case "ArrowRight":
      editor.turn(-1);
      return true;
    case "ArrowUp":
      editor.tip(1);
      return true;
    case "ArrowDown":
      editor.tip(-1);
      return true;

    case "KeyW":
      editor.nudge("forward");
      return true;
    case "KeyS":
      editor.nudge("back");
      return true;
    case "KeyA":
      editor.nudge("left");
      return true;
    case "KeyD":
      editor.nudge("right");
      return true;
    case "PageUp":
      editor.nudge("up");
      return true;
    case "PageDown":
      editor.nudge("down");
      return true;

    default:
      return false;
  }
}
