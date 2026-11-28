/**
 * Every piece of text the interface shows. Kept in one place so the
 * interface can be translated later without hunting through components.
 */
export const strings = {
  appName: "ldrawjs studio",

  toolbar: {
    file: "File",
    newModel: "New",
    open: "Open",
    save: "Save",
    saveAs: "Save as",
    edit: "Edit",
    undo: "Undo",
    redo: "Redo",
    duplicate: "Duplicate",
    delete: "Delete",
    turn: "Turn",
    turnLeft: "Turn left",
    turnRight: "Turn right",
    grid: "Grid",
    gridStepUnit: "LDU",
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
    empty: "The model is empty. Pick a part in the catalog and click in the 3D view to place it.",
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
    selectAll: "Select all",
    showAll: "Show all",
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
    grid: "Grid",
    renderer: "Renderer",
    placing: "Click to place",
    placingStop: "Esc to stop",
  },
} as const;
