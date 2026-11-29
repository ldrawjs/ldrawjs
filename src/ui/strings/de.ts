import type { Strings } from "./en";

/** The interface in German. The names of parts and colours come from the library, and stay as it has them. */
export const de: Strings = {
  appName: "ldrawjs studio",

  topBar: {
    menus: {
      file: "Datei",
      edit: "Bearbeiten",
      view: "Ansicht",
      window: "Fenster",
      help: "Hilfe",
    },
    file: {
      newModel: "Neu",
      open: "Öffnen…",
      save: "Speichern",
      saveAs: "Speichern unter…",
      exportImage: "Bild exportieren…",
    },
    edit: {
      undo: "Rückgängig",
      redo: "Wiederholen",
      turnLeft: "Nach links drehen",
      turnRight: "Nach rechts drehen",
    },
    view: {
      colorMode: "Farbmodus",
      colorModes: {
        light: "Hell",
        dark: "Dunkel",
        system: "System",
      },
      grid: {
        show: "Raster anzeigen",
        size: "Rastergröße",
        sizes: {
          640: "32 Noppen",
          1280: "64 Noppen",
          2560: "128 Noppen",
          5120: "256 Noppen",
        },
        spacing: "Rasterdichte",
        spacings: {
          10: "Jede halbe Noppe",
          20: "Jede Noppe",
          40: "Alle 2 Noppen",
          80: "Alle 4 Noppen",
          160: "Alle 8 Noppen",
        },
        color: "Rasterfarbe",
        colors: {
          auto: "Automatisch",
          gray: "Grau",
          blue: "Blau",
          green: "Grün",
          red: "Rot",
          yellow: "Gelb",
          custom: "Eigene…",
        },
      },
    },
    help: {
      shortcuts: "Tastatur und Maus",
      language: "Sprache",
      about: "Über ldrawjs studio",
    },
  },

  snap: {
    title: "Einrasten",
    steps: {
      20: "1 Noppe",
      10: "1/2 Noppe",
      5: "1/4 Noppe",
      1: "Fein",
    },
    unit: "LDU",
    toStuds: "An Noppen einrasten",
  },

  docks: {
    fold: "Einklappen",
    unfold: "Ausklappen",
    close: "Schließen",
    resetLayout: "Layout zurücksetzen",
  },

  parts: {
    title: "Teile",
    searchPlaceholder: "Teile suchen",
    category: "Kategorie",
    allCategories: "Alle Kategorien",
    showPatterns: "Bedruckt",
    showStickers: "Aufkleber",
    showSecondary: "Aliasse",
    countOne: "Teil",
    countMany: "Teile",
    noMatches: "Keine passenden Teile.",
    loading: "Teilekatalog wird geladen…",
    failed: "Der Teilekatalog konnte nicht geladen werden.",
  },

  viewport: {
    label: "3D-Ansicht",
    starting: "3D-Ansicht wird gestartet…",
    failed: "Die 3D-Ansicht konnte nicht gestartet werden.",
  },

  files: {
    opened: "Geöffnet",
    saved: "Gespeichert",
    downloaded: "Heruntergeladen",
    parts: "Teile",
    submodelsMerged: "Untermodelle zu einem Modell zusammengeführt",
    linesDropped: "Zeilen in Untermodellen verworfen",
    partsUnknown: "Teile nicht in der Bibliothek",
    failed: "Das hat nicht funktioniert",
    discardChanges: "Dieses Modell enthält ungespeicherte Änderungen. Verwerfen?",
    studioFilesUnsupported:
      "Studio-Dateien (.io) können nicht geöffnet werden. Exportieren Sie das Modell zuerst als LDraw (.ldr).",
    modified: "nicht gespeichert",
  },

  startup: {
    failed: "Studio konnte nicht gestartet werden.",
  },

  colors: {
    title: "Farben",
    searchPlaceholder: "Farben suchen",
    noMatches: "Keine passenden Farben.",
    groups: {
      solid: "Deckend",
      transparent: "Transparent",
      metallic: "Metallisch",
      rubber: "Gummi",
      special: "Spezial",
    },
  },

  model: {
    title: "Modell",
    empty:
      "Das Modell ist leer. Wählen Sie ein Teil im Katalog und klicken Sie in die 3D-Ansicht, um es zu platzieren.",
    partsOne: "Teil",
    partsMany: "Teile",
    hide: "Ausblenden",
    show: "Einblenden",
    showAll: "Alle einblenden",
    hidden: "ausgeblendet",
    newGroup: "Gruppe 1",
    groupName: "Gruppenname",
  },

  menu: {
    label: "Menü",
    rename: "Umbenennen",
    group: "Gruppieren",
    ungroup: "Gruppierung aufheben",
    duplicate: "Duplizieren",
    hide: "Ausblenden",
    delete: "Löschen",
    selectAll: "Alles auswählen",
    showAll: "Alle einblenden",
  },

  dialog: {
    close: "Schließen",
  },

  about: {
    title: "Über",
    version: "Version",
    description:
      "Ein Editor für Klemmbaustein-Modelle, der im Browser läuft und auf der offenen LDraw-Teilebibliothek aufbaut. Keine Installation, kein Konto, kein Server: Seite öffnen und bauen.",
    privacy:
      "Modelle werden von diesem Computer geöffnet und auf ihm gespeichert. Nichts davon wird irgendwohin gesendet.",
    links: {
      source: "Quellcode",
      issues: "Problem melden",
      ldraw: "LDraw.org",
    },
    license:
      "Der Code steht unter der MIT-Lizenz. Formen, Namen und Farben der Teile stammen aus der LDraw-Teilebibliothek, dem Werk der LDraw-Community, lizenziert unter CC BY 4.0. LDraw™ ist eine Marke, die dem Jessiman Estate gehört und von ihm lizenziert wird.",
    connections:
      "Wo Teile zusammenpassen, stammt aus der LDCad Shadow Library von Roland Melkert und den Mitwirkenden, lizenziert unter CC BY-SA 4.0.",
    independent:
      "Dies ist ein unabhängiges Community-Projekt. Es steht in keiner Verbindung zu einem Spielzeughersteller und wird von keinem gesponsert oder unterstützt.",
    builtWith: "Erstellt mit three.js, Solid und Vite.",
  },

  help: {
    title: "Tastatur und Maus",
    layoutNote:
      "Tastenkürzel richten sich nach der Position einer Taste auf der Tastatur, nicht nach dem Buchstaben, den sie schreibt. So funktionieren sie mit jeder Tastatursprache gleich.",
    tabs: {
      keyboard: "Tastatur",
      mouse: "Maus",
      general: "Allgemein",
    },
    sections: {
      file: "Datei",
      edit: "Bearbeiten",
      move: "Bewegen und drehen",
      help: "Hilfe",
      mouse: "Maus, in der 3D-Ansicht",
      tree: "Maus, in der Modellliste",
      panels: "Maus, auf den Panels",
    },
    keys: {
      open: "Modell öffnen",
      save: "Speichern",
      saveAs: "Speichern unter",
      exportImage: "Ein Bild des Modells exportieren",
      undo: "Rückgängig",
      redo: "Wiederholen",
      duplicate: "Auswahl duplizieren",
      group: "Auswahl gruppieren",
      ungroup: "Gruppierung aufheben",
      selectAll: "Alles auswählen",
      delete: "Auswahl löschen",
      cancel: "Platzieren beenden, Ziehen abbrechen oder Auswahl aufheben",
      turn: "Auswahl drehen, oder das Teil, das gerade platziert wird",
      tip: "Nach hinten kippen, oder nach vorn",
      move:
        "Auswahl um einen Rasterschritt nach links oder rechts bewegen, wie auf dem Bildschirm gesehen. Ohne Auswahl verschieben W A S D den Boden",
      lift: "Auswahl um eine Plattenhöhe nach oben oder unten bewegen",
      help: "Diese Seite anzeigen, oder schließen",
    },
    mouse: {
      click: "Klick",
      drag: "Ziehen",
      dragPart: "Teil ziehen",
      dragEmpty: "Auf leerer Fläche ziehen",
      rightClick: "Rechtsklick",
      rightDrag: "Ziehen mit rechter Taste",
      middleDrag: "Ziehen mit mittlerer Taste",
      wheel: "Mausrad",
      clickGroup: "Klick auf Gruppe",
      doubleClickGroup: "Doppelklick auf Gruppe",
      select: "Teil auswählen, oder die Gruppe, in der es liegt",
      selectMore: "Zur Auswahl hinzufügen, oder daraus entfernen",
      move: "Ausgewählte Teile bewegen",
      marquee: "Mit einem Rechteck auswählen",
      menu: "Menü öffnen",
      orbit: "Kamera drehen",
      pan: "Kamera verschieben",
      zoom: "Zum Mauszeiger zoomen",
      clickSelected: "Klick auf ein ausgewähltes Teil",
      turnMode: "Die Drehringe einblenden oder wieder ausblenden",
      dragRing: "Ring ziehen",
      turn: "Die ausgewählten Teile um die Achse dieses Rings drehen",
      turnSteps: "In Schritten von 15° drehen",
      treeToggle: "Gruppe schließen, oder öffnen",
      treeRename: "Gruppe umbenennen",
      dragTab: "Tab ziehen",
      dragBorder: "Rand ziehen",
      panelMove: "Panel verschieben: zu anderen Tabs, oder über oder unter ein Panel",
      panelResize: "Die Panels zu beiden Seiten größer oder kleiner machen",
    },
  },

  exporter: {
    title: "Bild exportieren",
    starting: "Betrachter wird gestartet…",
    failed: "Der Betrachter konnte nicht gestartet werden.",
    hint: "Ziehen dreht die Ansicht. Rechts ziehen verschiebt sie, das Mausrad zoomt.",
    sections: {
      model: "Modell",
      lighting: "Beleuchtung",
      camera: "Kamera",
      background: "Hintergrund",
      output: "Ausgabe",
    },
    selectionOnly: "Nur ausgewählte Teile",
    edges: "Kantenlinien",
    style: "Stil",
    lights: {
      studio: "Studio",
      sun: "Sonne",
      flat: "Flach",
    },
    brightness: "Helligkeit",
    shadows: "Schatten",
    shadowStrength: "Stärke",
    lamp: "Licht",
    lampOn: "Ein",
    lens: "Objektiv",
    depthOfField: "Schärfentiefe",
    blur: "Unschärfe",
    focus: "Fokus",
    backgrounds: {
      transparent: "Transparent",
      white: "Weiß",
      gray: "Grau",
      black: "Schwarz",
      custom: "Eigene",
    },
    color: "Farbe",
    size: "Größe",
    customSize: "Eigene",
    width: "Breite",
    height: "Höhe",
    format: "Format",
    fit: "An Bild anpassen",
    export: "Exportieren",
    exporting: "Exportiere…",
  },

  properties: {
    title: "Eigenschaften",
    name: "Name",
    parts: "Teile",
    hidden: "Ausgeblendet",
    nothingSelected: "Wählen Sie ein Teil aus, um seine Eigenschaften zu sehen.",
    part: "Teil",
    color: "Farbe",
    mixed: "Gemischt",
    position: "Position",
    rotation: "Drehung",
    positionUnit: "LDU",
    rotationUnit: "Grad",
    notARotation:
      "Dieses Teil ist gespiegelt oder skaliert, daher lässt sich seine Drehung nicht als Winkel anzeigen.",
    selectedMany: "Teile ausgewählt",
  },

  status: {
    parts: "Teile",
    selected: "Ausgewählt",
    renderer: "Renderer",
    placing: "Klicken zum Platzieren",
    placingStop: "Esc zum Beenden",
  },
};
