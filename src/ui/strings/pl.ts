import type { Strings } from "./en";

/**
 * The interface in Polish. The names of parts and colours come from the
 * library, and stay as it has them.
 *
 * A count is followed by "szt." (pieces) and not by the word for parts: that
 * word changes its ending with the number before it, in more ways than the
 * two the table has room for.
 */
export const pl: Strings = {
  appName: "ldrawjs studio",

  topBar: {
    menus: {
      file: "Plik",
      edit: "Edycja",
      view: "Widok",
      window: "Okno",
      help: "Pomoc",
    },
    file: {
      newModel: "Nowy",
      open: "Otwórz…",
      save: "Zapisz",
      saveAs: "Zapisz jako…",
      exportImage: "Eksportuj obraz…",
    },
    edit: {
      undo: "Cofnij",
      redo: "Ponów",
      turnLeft: "Obróć w lewo",
      turnRight: "Obróć w prawo",
    },
    view: {
      colorMode: "Tryb kolorów",
      colorModes: {
        light: "Jasny",
        dark: "Ciemny",
        system: "Systemowy",
      },
      grid: {
        show: "Pokaż siatkę",
        size: "Rozmiar siatki",
        sizes: {
          640: "32 wypustki",
          1280: "64 wypustki",
          2560: "128 wypustek",
          5120: "256 wypustek",
        },
        spacing: "Gęstość siatki",
        spacings: {
          10: "Co 1/2 wypustki",
          20: "Co wypustkę",
          40: "Co 2 wypustki",
          80: "Co 4 wypustki",
          160: "Co 8 wypustek",
        },
        color: "Kolor siatki",
        colors: {
          auto: "Automatyczny",
          gray: "Szary",
          blue: "Niebieski",
          green: "Zielony",
          red: "Czerwony",
          yellow: "Żółty",
          custom: "Własny…",
        },
      },
    },
    help: {
      shortcuts: "Klawiatura i mysz",
      language: "Język",
      about: "O ldrawjs studio",
    },
  },

  snap: {
    title: "Przyciąganie",
    steps: {
      20: "1 wypustka",
      10: "1/2 wypustki",
      5: "1/4 wypustki",
      1: "Dokładne",
    },
    unit: "LDU",
    toStuds: "Przyciągaj do wypustek",
    height: {
      title: "Krok wysokości",
      steps: {
        24: "1 klocek",
        8: "1 płytka",
        4: "1/2 płytki",
        1: "Dokładne",
      },
    },
    angle: "Krok obrotu",
  },

  timeline: {
    title: "Oś czasu",
    step: "Krok",
    menu: "Kroki",
    first: "Pierwszy krok",
    previous: "Poprzedni krok",
    next: "Następny krok",
    last: "Ostatni krok",
    insertBefore: "Wstaw krok przed",
    insertAfter: "Wstaw krok po",
    remove: "Usuń krok",
    earlier: "Pokaż wcześniej",
    later: "Pokaż później",
    moveHere: "Przenieś zaznaczenie tutaj",
  },

  docks: {
    fold: "Zwiń",
    unfold: "Rozwiń",
    close: "Zamknij",
    resetLayout: "Przywróć układ",
  },

  parts: {
    title: "Części",
    searchPlaceholder: "Szukaj części",
    category: "Kategoria",
    allCategories: "Wszystkie kategorie",
    showPatterns: "Z nadrukiem",
    showStickers: "Naklejki",
    showSecondary: "Aliasy",
    countOne: "szt.",
    countMany: "szt.",
    noMatches: "Brak pasujących części.",
    loading: "Wczytywanie katalogu części…",
    failed: "Nie udało się wczytać katalogu części.",
  },

  viewport: {
    label: "Widok 3D",
    starting: "Uruchamianie widoku 3D…",
    failed: "Nie udało się uruchomić widoku 3D.",
  },

  files: {
    opened: "Otwarto",
    saved: "Zapisano",
    downloaded: "Pobrano",
    parts: "szt.",
    submodelsMerged: "podmodeli scalono w jeden model",
    linesDropped: "wierszy w podmodelach pominięto",
    partsUnknown: "szt. spoza biblioteki",
    failed: "To się nie udało",
    discardChanges: "Ten model ma niezapisane zmiany. Odrzucić je?",
    studioFilesUnsupported:
      "Plików .io programu Studio nie można otworzyć. Najpierw wyeksportuj model jako LDraw (.ldr).",
    modified: "niezapisany",
  },

  startup: {
    failed: "Nie udało się uruchomić Studio.",
  },

  colors: {
    title: "Kolory",
    searchPlaceholder: "Szukaj kolorów",
    noMatches: "Brak pasujących kolorów.",
    groups: {
      solid: "Pełne",
      transparent: "Przezroczyste",
      metallic: "Metaliczne",
      rubber: "Gumowe",
      special: "Specjalne",
    },
  },

  model: {
    title: "Model",
    empty: "Model jest pusty. Przeciągnij część z katalogu do widoku 3D, aby ją umieścić.",
    partsOne: "szt.",
    partsMany: "szt.",
    hide: "Ukryj",
    show: "Pokaż",
    showAll: "Pokaż wszystko",
    hidden: "ukryto",
    newGroup: "Grupa 1",
    groupName: "Nazwa grupy",
  },

  menu: {
    label: "Menu",
    rename: "Zmień nazwę",
    group: "Grupuj",
    ungroup: "Rozgrupuj",
    duplicate: "Duplikuj",
    hide: "Ukryj",
    delete: "Usuń",
    selectAll: "Zaznacz wszystko",
    showAll: "Pokaż wszystko",
  },

  dialog: {
    close: "Zamknij",
  },

  about: {
    title: "O programie",
    version: "Wersja",
    description:
      "Edytor modeli z klocków działający w przeglądarce, oparty na otwartej bibliotece części LDraw. Bez instalacji, bez konta, bez serwera: otwórz stronę i buduj.",
    privacy: "Modele są otwierane z tego komputera i na nim zapisywane. Nic z nich nie jest nigdzie wysyłane.",
    links: {
      source: "Kod źródłowy",
      issues: "Zgłoś problem",
      ldraw: "LDraw.org",
    },
    license:
      "Kod jest udostępniany na licencji MIT. Kształty, nazwy i kolory części pochodzą z biblioteki części LDraw, dzieła społeczności LDraw, na licencji CC BY 4.0. LDraw™ jest znakiem towarowym należącym do Jessiman Estate i przez niego licencjonowanym.",
    connections:
      "Informacje o łączeniu części pochodzą z LDCad Shadow Library, autorstwa Rolanda Melkerta i współtwórców, na licencji CC BY-SA 4.0.",
    independent:
      "To niezależny projekt społecznościowy. Nie jest powiązany z żadnym producentem zabawek ani przez żadnego sponsorowany lub wspierany.",
    builtWith: "Zbudowano przy użyciu three.js, Solid i Vite.",
  },

  help: {
    title: "Klawiatura i mysz",
    layoutNote:
      "Skróty z Ctrl lub ⌘ zależą od litery na klawiszu, na każdej klawiaturze: Z cofa, gdziekolwiek jest. Na klawiaturze bez liter łacińskich zależą od położenia klawisza. W A S D zawsze zależą od położenia: cztery klawisze pod lewą ręką.",
    tabs: {
      keyboard: "Klawiatura",
      mouse: "Mysz",
      general: "Ogólne",
    },
    sections: {
      file: "Plik",
      edit: "Edycja",
      move: "Przesuwanie i obracanie",
      help: "Pomoc",
      mouse: "Mysz, w widoku 3D",
      tree: "Mysz, na liście modelu",
      panels: "Mysz, na panelach",
      steps: "Kroki budowy",
      timeline: "Mysz, na osi czasu",
    },
    keys: {
      open: "Otwórz model",
      save: "Zapisz",
      saveAs: "Zapisz jako",
      exportImage: "Eksportuj obraz modelu",
      undo: "Cofnij",
      redo: "Ponów",
      duplicate: "Duplikuj zaznaczenie",
      group: "Grupuj zaznaczenie",
      ungroup: "Rozgrupuj",
      selectAll: "Zaznacz wszystko",
      delete: "Usuń zaznaczenie",
      cancel: "Zakończ umieszczanie, anuluj przeciąganie lub wyczyść zaznaczenie",
      turn: "Obróć zaznaczenie albo umieszczaną część",
      tip: "Przechyl do tyłu albo do siebie",
      move:
        "Przesuń zaznaczenie o jeden krok przyciągania w lewo lub w prawo, tak jak widać na ekranie. Bez zaznaczenia W A S D przesuwają podłogę",
      lift: "Przesuń zaznaczenie w górę lub w dół o krok wysokości",
      step: "Przejdź do poprzedniego lub następnego kroku budowy",
      stepEnds: "Przejdź do pierwszego lub ostatniego kroku",
      help: "Pokaż tę stronę albo ją zamknij",
    },
    mouse: {
      click: "Kliknięcie",
      drag: "Przeciąganie",
      dragFromCatalog: "Przeciąganie części z katalogu",
      place: "Umieść ją tam, gdzie zostanie upuszczona",
      dragPart: "Przeciąganie części",
      dragEmpty: "Przeciąganie po pustym miejscu",
      rightClick: "Kliknięcie prawym przyciskiem",
      rightDrag: "Przeciąganie prawym przyciskiem",
      middleDrag: "Przeciąganie środkowym przyciskiem",
      wheel: "Kółko",
      clickGroup: "Kliknięcie grupy",
      doubleClickGroup: "Dwukrotne kliknięcie grupy",
      select: "Zaznacz część albo grupę, w której się znajduje",
      selectMore: "Dodaj do zaznaczenia albo usuń z niego",
      move: "Przesuń zaznaczone części",
      marquee: "Zaznacz prostokątem",
      menu: "Otwórz menu",
      orbit: "Obróć kamerę",
      pan: "Przesuń kamerę",
      zoom: "Przybliż w stronę kursora",
      clickSelected: "Kliknięcie zaznaczonej części",
      turnMode: "Pokaż pierścienie obrotu albo je ukryj",
      dragRing: "Przeciąganie pierścienia",
      turn: "Obróć zaznaczone części wokół osi tego pierścienia",
      turnSteps: "Obracaj je skokowo",
      dragHandle: "Przeciągnij strzałkę lub kwadrat",
      slide: "Przesuń zaznaczone części wzdłuż tej osi albo w tej płaszczyźnie",
      clickStep: "Kliknij krok",
      goToStep: "Pokaż model taki, jaki jest w tym kroku",
      dragToStep: "Przeciągnij część na krok",
      moveToStep: "Dodaj ją w tym kroku",
      treeToggle: "Zamknij grupę albo ją otwórz",
      treeRename: "Zmień nazwę grupy",
      dragTab: "Przeciąganie karty",
      dragBorder: "Przeciąganie krawędzi",
      panelMove: "Przenieś panel: do innych kart albo nad lub pod panel",
      panelResize: "Powiększ lub zmniejsz panele po obu stronach",
    },
  },

  exporter: {
    title: "Eksport obrazu",
    starting: "Uruchamianie podglądu…",
    failed: "Nie udało się uruchomić podglądu.",
    hint: "Przeciągnij, aby obrócić widok. Prawy przycisk go przesuwa, kółko przybliża.",
    sections: {
      model: "Model",
      lighting: "Oświetlenie",
      camera: "Kamera",
      background: "Tło",
      output: "Wynik",
    },
    selectionOnly: "Tylko zaznaczone części",
    edges: "Linie krawędzi",
    style: "Styl",
    lights: {
      studio: "Studio",
      sun: "Słońce",
      flat: "Płaskie",
    },
    brightness: "Jasność",
    shadows: "Cienie",
    shadowStrength: "Siła",
    lamp: "Światło",
    lampOn: "Włączone",
    lens: "Obiektyw",
    depthOfField: "Głębia ostrości",
    blur: "Rozmycie",
    focus: "Ostrość",
    backgrounds: {
      transparent: "Przezroczyste",
      white: "Białe",
      gray: "Szare",
      black: "Czarne",
      custom: "Własne",
    },
    color: "Kolor",
    size: "Rozmiar",
    customSize: "Własny",
    width: "Szerokość",
    height: "Wysokość",
    format: "Format",
    fit: "Dopasuj do kadru",
    export: "Eksportuj",
    exporting: "Eksportowanie…",
  },

  properties: {
    title: "Właściwości",
    name: "Nazwa",
    parts: "Części",
    hidden: "Ukryte",
    nothingSelected: "Zaznacz część, aby zobaczyć jej właściwości.",
    part: "Część",
    color: "Kolor",
    mixed: "Różne",
    position: "Położenie",
    rotation: "Obrót",
    positionUnit: "LDU",
    rotationUnit: "stopnie",
    notARotation: "Ta część jest odbita lub przeskalowana, więc jej obrotu nie da się pokazać jako kątów.",
    selectedMany: "szt. zaznaczono",
  },

  status: {
    parts: "Części",
    selected: "Zaznaczone",
    renderer: "Renderer",
    placing: "Upuść, aby umieścić",
    placingStop: "Esc anuluje",
  },
};
