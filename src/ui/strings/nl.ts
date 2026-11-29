import type { Strings } from "./en";

/** The interface in Dutch. The names of parts and colours come from the library, and stay as it has them. */
export const nl: Strings = {
  appName: "ldrawjs studio",

  topBar: {
    menus: {
      file: "Bestand",
      edit: "Bewerken",
      view: "Weergave",
      window: "Venster",
      help: "Help",
    },
    file: {
      newModel: "Nieuw",
      open: "Openen…",
      save: "Opslaan",
      saveAs: "Opslaan als…",
    },
    edit: {
      undo: "Ongedaan maken",
      redo: "Opnieuw",
      turnLeft: "Linksom draaien",
      turnRight: "Rechtsom draaien",
    },
    view: {
      colorMode: "Kleurmodus",
      colorModes: {
        light: "Licht",
        dark: "Donker",
        system: "Systeem",
      },
      grid: {
        show: "Raster tonen",
        size: "Rastergrootte",
        sizes: {
          640: "32 noppen",
          1280: "64 noppen",
          2560: "128 noppen",
          5120: "256 noppen",
        },
        spacing: "Rasterdichtheid",
        spacings: {
          10: "Elke 1/2 nop",
          20: "Elke nop",
          40: "Elke 2 noppen",
          80: "Elke 4 noppen",
          160: "Elke 8 noppen",
        },
        color: "Rasterkleur",
        colors: {
          auto: "Automatisch",
          gray: "Grijs",
          blue: "Blauw",
          green: "Groen",
          red: "Rood",
          yellow: "Geel",
          custom: "Aangepast…",
        },
      },
    },
    help: {
      shortcuts: "Toetsenbord en muis",
      language: "Taal",
      about: "Over ldrawjs studio",
    },
  },

  snap: {
    title: "Vastklikken",
    steps: {
      20: "1 nop",
      10: "1/2 nop",
      5: "1/4 nop",
      1: "Fijn",
    },
    unit: "LDU",
    toStuds: "Vastklikken op noppen",
  },

  docks: {
    fold: "Inklappen",
    unfold: "Uitklappen",
    close: "Sluiten",
    resetLayout: "Indeling herstellen",
  },

  parts: {
    title: "Onderdelen",
    searchPlaceholder: "Onderdelen zoeken",
    category: "Categorie",
    allCategories: "Alle categorieën",
    showPatterns: "Bedrukt",
    showStickers: "Stickers",
    showSecondary: "Aliassen",
    countOne: "onderdeel",
    countMany: "onderdelen",
    noMatches: "Geen onderdelen gevonden.",
    loading: "Onderdelencatalogus laden…",
    failed: "De onderdelencatalogus kon niet worden geladen.",
  },

  viewport: {
    label: "3D-weergave",
    starting: "3D-weergave starten…",
    failed: "De 3D-weergave kon niet worden gestart.",
  },

  files: {
    opened: "Geopend",
    saved: "Opgeslagen",
    downloaded: "Gedownload",
    parts: "onderdelen",
    submodelsMerged: "submodellen samengevoegd tot één model",
    linesDropped: "regels in submodellen weggelaten",
    partsUnknown: "onderdelen niet in de bibliotheek",
    failed: "Dat is niet gelukt",
    discardChanges: "Dit model heeft wijzigingen die niet zijn opgeslagen. Verwerpen?",
    studioFilesUnsupported:
      "Studio-bestanden (.io) kunnen niet worden geopend. Exporteer het model eerst als LDraw (.ldr).",
    modified: "niet opgeslagen",
  },

  startup: {
    failed: "Studio kon niet worden gestart.",
  },

  colors: {
    title: "Kleuren",
    searchPlaceholder: "Kleuren zoeken",
    noMatches: "Geen kleuren gevonden.",
    groups: {
      solid: "Effen",
      transparent: "Transparant",
      metallic: "Metallic",
      rubber: "Rubber",
      special: "Speciaal",
    },
  },

  model: {
    title: "Model",
    empty: "Het model is leeg. Kies een onderdeel in de catalogus en klik in de 3D-weergave om het te plaatsen.",
    partsOne: "onderdeel",
    partsMany: "onderdelen",
    hide: "Verbergen",
    show: "Tonen",
    showAll: "Alles tonen",
    hidden: "verborgen",
    newGroup: "Groep 1",
    groupName: "Groepsnaam",
  },

  menu: {
    label: "Menu",
    rename: "Naam wijzigen",
    group: "Groeperen",
    ungroup: "Groep opheffen",
    duplicate: "Dupliceren",
    hide: "Verbergen",
    delete: "Verwijderen",
    selectAll: "Alles selecteren",
    showAll: "Alles tonen",
  },

  dialog: {
    close: "Sluiten",
  },

  about: {
    title: "Over",
    version: "Versie",
    description:
      "Een editor voor bouwsteenmodellen die in de browser draait, gebouwd op de open LDraw-onderdelenbibliotheek. Niets te installeren, geen account, geen server: open de pagina en bouw.",
    privacy: "Modellen worden vanaf deze computer geopend en erop opgeslagen. Er wordt niets van verstuurd.",
    links: {
      source: "Broncode",
      issues: "Probleem melden",
      ldraw: "LDraw.org",
    },
    license:
      "De code is vrijgegeven onder de MIT-licentie. De vormen, namen en kleuren van de onderdelen komen uit de LDraw-onderdelenbibliotheek, het werk van de LDraw-gemeenschap, met een CC BY 4.0-licentie. LDraw™ is een handelsmerk dat eigendom is van en in licentie wordt gegeven door de Jessiman Estate.",
    connections:
      "Waar onderdelen aan elkaar passen, komt uit de LDCad Shadow Library van Roland Melkert en de bijdragers, onder de licentie CC BY-SA 4.0.",
    independent:
      "Dit is een onafhankelijk gemeenschapsproject. Het is niet verbonden aan, gesponsord door of goedgekeurd door een speelgoedfabrikant.",
    builtWith: "Gemaakt met three.js, Solid en Vite.",
  },

  help: {
    title: "Toetsenbord en muis",
    layoutNote:
      "Sneltoetsen gaan uit van de plaats van een toets op het toetsenbord, niet van de letter die hij typt. Daardoor werken ze hetzelfde in elke toetsenbordtaal.",
    tabs: {
      keyboard: "Toetsenbord",
      mouse: "Muis",
      general: "Algemeen",
    },
    sections: {
      file: "Bestand",
      edit: "Bewerken",
      move: "Verplaatsen en draaien",
      help: "Help",
      mouse: "Muis, in de 3D-weergave",
      tree: "Muis, in de modellijst",
      panels: "Muis, op de panelen",
    },
    keys: {
      open: "Een model openen",
      save: "Opslaan",
      saveAs: "Opslaan als",
      undo: "Ongedaan maken",
      redo: "Opnieuw",
      duplicate: "De selectie dupliceren",
      group: "De selectie groeperen",
      ungroup: "Groep opheffen",
      selectAll: "Alles selecteren",
      delete: "De selectie verwijderen",
      cancel: "Stoppen met plaatsen, slepen annuleren of de selectie wissen",
      turn: "De selectie draaien, of het onderdeel dat wordt geplaatst",
      tip: "Naar achteren kantelen, of naar je toe",
      move:
        "De selectie één klikstap naar links of rechts verplaatsen, zoals op het scherm gezien. Zonder selectie verschuiven W A S D de vloer",
      lift: "De selectie één plaathoogte omhoog of omlaag verplaatsen",
      help: "Deze pagina tonen, of sluiten",
    },
    mouse: {
      click: "Klik",
      drag: "Slepen",
      dragPart: "Een onderdeel slepen",
      dragEmpty: "Slepen op lege ruimte",
      rightClick: "Rechtsklik",
      rightDrag: "Slepen met rechterknop",
      middleDrag: "Slepen met middelste knop",
      wheel: "Scrollwiel",
      clickGroup: "Klik op een groep",
      doubleClickGroup: "Dubbelklik op een groep",
      select: "Een onderdeel selecteren, of de groep waarin het zit",
      selectMore: "Aan de selectie toevoegen, of eruit halen",
      move: "De geselecteerde onderdelen verplaatsen",
      marquee: "Selecteren met een rechthoek",
      menu: "Het menu openen",
      orbit: "De camera draaien",
      pan: "De camera verschuiven",
      zoom: "Zoomen naar de cursor",
      clickSelected: "Klik op een geselecteerd onderdeel",
      turnMode: "De draairingen tonen, of weer verbergen",
      dragRing: "Een ring slepen",
      turn: "De geselecteerde onderdelen om de as van die ring draaien",
      turnSteps: "Ze in stappen van 15° draaien",
      treeToggle: "De groep sluiten, of openen",
      treeRename: "De groep een andere naam geven",
      dragTab: "Een tabblad slepen",
      dragBorder: "Een rand slepen",
      panelMove: "Het paneel verplaatsen: bij andere tabbladen, of boven of onder een paneel",
      panelResize: "De panelen aan weerszijden groter of kleiner maken",
    },
  },

  properties: {
    title: "Eigenschappen",
    name: "Naam",
    parts: "Onderdelen",
    hidden: "Verborgen",
    nothingSelected: "Selecteer een onderdeel om de eigenschappen te zien.",
    part: "Onderdeel",
    color: "Kleur",
    mixed: "Gemengd",
    position: "Positie",
    rotation: "Rotatie",
    positionUnit: "LDU",
    rotationUnit: "graden",
    notARotation: "Dit onderdeel is gespiegeld of geschaald, dus de rotatie kan niet als hoeken worden getoond.",
    selectedMany: "onderdelen geselecteerd",
  },

  status: {
    parts: "Onderdelen",
    selected: "Geselecteerd",
    renderer: "Renderer",
    placing: "Klik om te plaatsen",
    placingStop: "Esc om te stoppen",
  },
};
