/**
 * Every piece of text the interface shows, in English. This is the table the
 * others are translations of: its shape is what a translation must have.
 */
export const en = {
  appName: "ldrawjs studio",

  topBar: {
    menus: {
      file: "File",
      edit: "Edit",
      view: "View",
      window: "Window",
      help: "Help",
    },
    file: {
      newModel: "New",
      open: "Open…",
      save: "Save",
      saveAs: "Save As…",
      exportImage: "Export Image…",
    },
    edit: {
      undo: "Undo",
      redo: "Redo",
      turnLeft: "Turn Left",
      turnRight: "Turn Right",
    },
    view: {
      colorMode: "Color Mode",
      colorModes: {
        light: "Light",
        dark: "Dark",
        system: "System",
      },
      grid: {
        show: "Show Grid",
        size: "Grid Size",
        /** By the grid's width in LDU: 1280 is 64 studs. */
        sizes: {
          640: "32 Studs",
          1280: "64 Studs",
          2560: "128 Studs",
          5120: "256 Studs",
        },
        /** How close the lines are. The menu calls it density; the lists go by the gap between two lines, in LDU. */
        spacing: "Grid Density",
        spacings: {
          10: "Every 1/2 Stud",
          20: "Every Stud",
          40: "Every 2 Studs",
          80: "Every 4 Studs",
          160: "Every 8 Studs",
        },
        color: "Grid Color",
        /** "auto" is the colours that go with light or dark; "custom" opens the browser's colour picker. */
        colors: {
          auto: "Automatic",
          gray: "Gray",
          blue: "Blue",
          green: "Green",
          red: "Red",
          yellow: "Yellow",
          custom: "Custom…",
        },
      },
    },
    help: {
      shortcuts: "Keyboard and Mouse",
      language: "Language",
      about: "About ldrawjs studio",
    },
  },

  /** The step that parts move and snap by across the floor. */
  snap: {
    title: "Snap",
    /** By the size of the step in LDU: 20 is one stud. */
    steps: {
      20: "1 Stud",
      10: "1/2 Stud",
      5: "1/4 Stud",
      1: "Fine",
    },
    unit: "LDU",
    /** Whether a part held over the studs of another is pulled onto them. */
    toStuds: "Snap to Studs",
    /** The step that parts move by up and down, by its size in LDU: 8 is the height of a plate. */
    height: {
      title: "Height Step",
      steps: {
        24: "1 Brick",
        8: "1 Plate",
        4: "1/2 Plate",
        1: "Fine",
      },
    },
    /** The step the rings turn the selection by with Shift held. */
    angle: "Rotation Step",
  },

  /** The building steps of the model: the panel that lists them, and the commands that go between and change them. */
  timeline: {
    title: "Timeline",
    step: "Step",
    menu: "Steps",
    first: "First Step",
    previous: "Previous Step",
    next: "Next Step",
    last: "Last Step",
    insertBefore: "Insert Step Before",
    insertAfter: "Insert Step After",
    remove: "Remove Step",
    earlier: "Show Earlier",
    later: "Show Later",
    moveHere: "Move Selection Here",
  },

  docks: {
    fold: "Fold up",
    unfold: "Unfold",
    close: "Close",
    resetLayout: "Reset Layout",
  },

  parts: {
    title: "Parts",
    searchPlaceholder: "Search parts",
    category: "Category",
    allCategories: "All categories",
    showPatterns: "Printed",
    showStickers: "Stickers",
    showSecondary: "Aliases",
    countOne: "part",
    countMany: "parts",
    noMatches: "No parts match.",
    loading: "Loading the parts catalog…",
    failed: "The parts catalog could not be loaded.",
  },

  viewport: {
    label: "3D view",
    starting: "Starting the 3D view…",
    failed: "The 3D view could not start.",
  },

  files: {
    opened: "Opened",
    saved: "Saved",
    downloaded: "Downloaded",
    parts: "parts",
    submodelsMerged: "sub-models merged into one model",
    linesDropped: "lines inside sub-models dropped",
    partsUnknown: "parts not in the library",
    failed: "That did not work",
    discardChanges: "This model has changes that are not saved. Discard them?",
    studioFilesUnsupported: "Studio .io files cannot be opened. Export the model as LDraw (.ldr) first.",
    modified: "not saved",
  },

  startup: {
    failed: "Studio could not start.",
  },

  colors: {
    title: "Colors",
    searchPlaceholder: "Search colors",
    noMatches: "No colors match.",
    groups: {
      solid: "Solid",
      transparent: "Transparent",
      metallic: "Metallic",
      rubber: "Rubber",
      special: "Special",
    },
  },

  model: {
    title: "Model",
    empty: "The model is empty. Drag a part from the catalog into the 3D view to place it.",
    partsOne: "part",
    partsMany: "parts",
    hide: "Hide",
    show: "Show",
    showAll: "Show all",
    hidden: "hidden",
    /** What a new group is called; the number counts up. */
    newGroup: "Group 1",
    groupName: "Group name",
  },

  menu: {
    label: "Menu",
    rename: "Rename",
    group: "Group",
    ungroup: "Ungroup",
    duplicate: "Duplicate",
    hide: "Hide",
    delete: "Delete",
    selectAll: "Select All",
    showAll: "Show All",
  },

  dialog: {
    close: "Close",
  },

  about: {
    title: "About",
    version: "Version",
    description:
      "A brick model editor that runs in the browser, built on the open LDraw parts library. Nothing to install, no account, no server: open the page and build.",
    privacy: "Models are opened from this computer and saved to it. Nothing of them is sent anywhere.",
    links: {
      source: "Source code",
      issues: "Report a problem",
      ldraw: "LDraw.org",
    },
    license:
      "The code is released under the MIT license. The part shapes, names and colors come from the LDraw parts library, the work of the LDraw community, licensed under CC BY 4.0. LDraw™ is a trademark owned and licensed by the Jessiman Estate.",
    connections:
      "Where parts join comes from the LDCad Shadow Library, by Roland Melkert and its contributors, licensed under CC BY-SA 4.0.",
    independent:
      "This is an independent, community project. It is not affiliated with, sponsored by or endorsed by any toy manufacturer.",
    builtWith: "Built with three.js, Solid and Vite.",
  },

  help: {
    title: "Keyboard and mouse",
    layoutNote:
      "Shortcuts with Ctrl or ⌘ go by the letter on the key, on any keyboard: Z is undo wherever Z is. On a keyboard without Latin letters they go by where the key is. W A S D always go by where the keys are: the four under the left hand.",
    /** The pages the help is divided into. */
    tabs: {
      keyboard: "Keyboard",
      mouse: "Mouse",
      general: "General",
    },
    sections: {
      file: "File",
      edit: "Edit",
      move: "Move and turn",
      help: "Help",
      mouse: "Mouse, in the 3D view",
      tree: "Mouse, in the model list",
      panels: "Mouse, on the panels",
      steps: "Building steps",
      timeline: "Mouse, in the timeline",
    },
    keys: {
      open: "Open a model",
      save: "Save",
      saveAs: "Save as",
      exportImage: "Export an image of the model",
      undo: "Undo",
      redo: "Redo",
      duplicate: "Duplicate the selection",
      group: "Group the selection",
      ungroup: "Ungroup",
      selectAll: "Select everything",
      delete: "Delete the selection",
      cancel: "Stop placing, cancel a drag, or clear the selection",
      turn: "Turn the selection, or the part being placed",
      tip: "Tip it away, or towards you",
      move:
        "Move the selection one snap step left or right, as seen on screen. With nothing selected, W A S D slide the floor",
      lift: "Move the selection up or down one height step",
      step: "Go to the previous or the next building step",
      stepEnds: "Go to the first or the last step",
      help: "Show this page, or close it",
    },
    mouse: {
      click: "Click",
      drag: "Drag",
      dragFromCatalog: "Drag a part from the catalog",
      place: "Place it where it is let go",
      dragPart: "Drag a part",
      dragEmpty: "Drag on empty space",
      rightClick: "Right click",
      rightDrag: "Right drag",
      middleDrag: "Middle drag",
      wheel: "Wheel",
      clickGroup: "Click a group",
      doubleClickGroup: "Double-click a group",
      select: "Select a part, or the group it is in",
      selectMore: "Add to the selection, or take out of it",
      move: "Move the selected parts",
      marquee: "Select with a rectangle",
      menu: "Open the menu",
      orbit: "Turn the camera",
      pan: "Slide the camera",
      zoom: "Zoom towards the cursor",
      clickSelected: "Click a selected part",
      turnMode: "Bring out the rings that turn it, or put them away",
      dragRing: "Drag a ring",
      turn: "Turn the selected parts about that ring's axis",
      turnSteps: "Turn them in steps",
      dragHandle: "Drag an arrow or a square",
      slide: "Move the selected parts along that axis, or in that plane",
      clickStep: "Click a step",
      goToStep: "Show the model as it is at that step",
      dragToStep: "Drag a part onto a step",
      moveToStep: "Add it in that step instead",
      treeToggle: "Close the group, or open it",
      treeRename: "Rename the group",
      dragTab: "Drag a tab",
      dragBorder: "Drag a border",
      panelMove: "Move the panel: in with other tabs, or above or below a panel",
      panelResize: "Make the panels on either side of it larger or smaller",
    },
  },

  exporter: {
    title: "Export Image",
    starting: "Starting the viewer…",
    failed: "The viewer could not be started.",
    hint: "Drag to turn the view. Right drag slides it, the wheel zooms.",
    sections: {
      model: "Model",
      lighting: "Lighting",
      camera: "Camera",
      background: "Background",
      output: "Output",
    },
    /** With parts selected, show those alone. */
    selectionOnly: "Selected parts only",
    edges: "Edge lines",
    style: "Style",
    /** Soft light from all round; one strong lamp; the same light on every face. */
    lights: {
      studio: "Studio",
      sun: "Sun",
      flat: "Flat",
    },
    brightness: "Brightness",
    shadows: "Shadows",
    /** How strong the shadows are; under the setting that turns them on. */
    shadowStrength: "Strength",
    /** The heading of each lamp, with its number after it: Light 1. */
    lamp: "Light",
    /** Whether a lamp is lit. */
    lampOn: "On",
    lens: "Lens",
    depthOfField: "Depth of field",
    /** How much what is out of focus is blurred. */
    blur: "Blur",
    /** Where the camera is focused: nearer or further than the middle of the model. */
    focus: "Focus",
    backgrounds: {
      transparent: "Transparent",
      white: "White",
      gray: "Gray",
      black: "Black",
      custom: "Custom",
    },
    color: "Color",
    size: "Size",
    /** A size that is none of those listed. */
    customSize: "Custom",
    width: "Width",
    height: "Height",
    format: "Format",
    /** Moves the camera so that all of the model is in the picture. */
    fit: "Fit to Frame",
    export: "Export",
    exporting: "Exporting…",
  },

  properties: {
    title: "Properties",
    name: "Name",
    parts: "Parts",
    hidden: "Hidden",
    nothingSelected: "Select a part to see its properties.",
    part: "Part",
    color: "Color",
    mixed: "Mixed",
    position: "Position",
    rotation: "Rotation",
    positionUnit: "LDU",
    rotationUnit: "degrees",
    notARotation: "This part is mirrored or scaled, so its rotation cannot be shown as angles.",
    selectedMany: "parts selected",
  },

  status: {
    parts: "Parts",
    selected: "Selected",
    renderer: "Renderer",
    placing: "Release to place",
    placingStop: "Esc to cancel",
  },
};

/** What a table of the interface's text holds, whatever the language. */
export type Strings = typeof en;
