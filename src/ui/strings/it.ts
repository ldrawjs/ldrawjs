import type { Strings } from "./en";

/** The interface in Italian. The names of parts and colours come from the library, and stay as it has them. */
export const it: Strings = {
  appName: "ldrawjs studio",

  topBar: {
    menus: {
      file: "File",
      edit: "Modifica",
      view: "Vista",
      window: "Finestra",
      help: "Aiuto",
    },
    file: {
      newModel: "Nuovo",
      open: "Apri…",
      save: "Salva",
      saveAs: "Salva con nome…",
    },
    edit: {
      undo: "Annulla",
      redo: "Ripeti",
      turnLeft: "Ruota a sinistra",
      turnRight: "Ruota a destra",
    },
    view: {
      colorMode: "Modalità colore",
      colorModes: {
        light: "Chiaro",
        dark: "Scuro",
        system: "Sistema",
      },
      grid: {
        show: "Mostra griglia",
        size: "Dimensione della griglia",
        sizes: {
          640: "32 stud",
          1280: "64 stud",
          2560: "128 stud",
          5120: "256 stud",
        },
        spacing: "Densità della griglia",
        spacings: {
          10: "Ogni 1/2 stud",
          20: "Ogni stud",
          40: "Ogni 2 stud",
          80: "Ogni 4 stud",
          160: "Ogni 8 stud",
        },
        color: "Colore della griglia",
        colors: {
          auto: "Automatico",
          gray: "Grigio",
          blue: "Blu",
          green: "Verde",
          red: "Rosso",
          yellow: "Giallo",
          custom: "Personalizzato…",
        },
      },
    },
    help: {
      shortcuts: "Tastiera e mouse",
      language: "Lingua",
      about: "Informazioni su ldrawjs studio",
    },
  },

  snap: {
    title: "Aggancio",
    steps: {
      20: "1 stud",
      10: "1/2 stud",
      5: "1/4 di stud",
      1: "Fine",
    },
    unit: "LDU",
    toStuds: "Aggancia agli stud",
  },

  docks: {
    fold: "Comprimi",
    unfold: "Espandi",
    close: "Chiudi",
    resetLayout: "Ripristina layout",
  },

  parts: {
    title: "Pezzi",
    searchPlaceholder: "Cerca pezzi",
    category: "Categoria",
    allCategories: "Tutte le categorie",
    showPatterns: "Stampati",
    showStickers: "Adesivi",
    showSecondary: "Alias",
    countOne: "pezzo",
    countMany: "pezzi",
    noMatches: "Nessun pezzo corrisponde.",
    loading: "Caricamento del catalogo dei pezzi…",
    failed: "Impossibile caricare il catalogo dei pezzi.",
  },

  viewport: {
    label: "Vista 3D",
    starting: "Avvio della vista 3D…",
    failed: "Impossibile avviare la vista 3D.",
  },

  files: {
    opened: "Aperto",
    saved: "Salvato",
    downloaded: "Scaricato",
    parts: "pezzi",
    submodelsMerged: "sottomodelli uniti in un unico modello",
    linesDropped: "righe di sottomodelli scartate",
    partsUnknown: "pezzi non presenti nella libreria",
    failed: "Non ha funzionato",
    discardChanges: "Questo modello contiene modifiche non salvate. Scartarle?",
    studioFilesUnsupported:
      "I file .io di Studio non possono essere aperti. Esporta prima il modello come LDraw (.ldr).",
    modified: "non salvato",
  },

  startup: {
    failed: "Impossibile avviare Studio.",
  },

  colors: {
    title: "Colori",
    searchPlaceholder: "Cerca colori",
    noMatches: "Nessun colore corrisponde.",
    groups: {
      solid: "Opaco",
      transparent: "Trasparente",
      metallic: "Metallizzato",
      rubber: "Gomma",
      special: "Speciale",
    },
  },

  model: {
    title: "Modello",
    empty: "Il modello è vuoto. Scegli un pezzo nel catalogo e fai clic nella vista 3D per posizionarlo.",
    partsOne: "pezzo",
    partsMany: "pezzi",
    hide: "Nascondi",
    show: "Mostra",
    showAll: "Mostra tutto",
    hidden: "nascosti",
    newGroup: "Gruppo 1",
    groupName: "Nome del gruppo",
  },

  menu: {
    label: "Menu",
    rename: "Rinomina",
    group: "Raggruppa",
    ungroup: "Separa",
    duplicate: "Duplica",
    hide: "Nascondi",
    delete: "Elimina",
    selectAll: "Seleziona tutto",
    showAll: "Mostra tutto",
  },

  dialog: {
    close: "Chiudi",
  },

  about: {
    title: "Informazioni",
    version: "Versione",
    description:
      "Un editor di modelli a mattoncini che funziona nel browser, basato sulla libreria aperta di pezzi LDraw. Niente da installare, nessun account, nessun server: apri la pagina e costruisci.",
    privacy: "I modelli vengono aperti da questo computer e salvati su di esso. Nulla viene inviato altrove.",
    links: {
      source: "Codice sorgente",
      issues: "Segnala un problema",
      ldraw: "LDraw.org",
    },
    license:
      "Il codice è rilasciato con licenza MIT. Le forme, i nomi e i colori dei pezzi provengono dalla libreria di pezzi LDraw, opera della comunità LDraw, con licenza CC BY 4.0. LDraw™ è un marchio di proprietà del Jessiman Estate, che lo concede in licenza.",
    connections:
      "I punti di incastro delle parti provengono dalla LDCad Shadow Library, di Roland Melkert e dei suoi collaboratori, con licenza CC BY-SA 4.0.",
    independent:
      "Questo è un progetto indipendente della comunità. Non è affiliato ad alcun produttore di giocattoli, né sponsorizzato o approvato da alcuno di essi.",
    builtWith: "Realizzato con three.js, Solid e Vite.",
  },

  help: {
    title: "Tastiera e mouse",
    layoutNote:
      "Le scorciatoie dipendono dalla posizione del tasto sulla tastiera, non dalla lettera che scrive: funzionano quindi allo stesso modo con qualsiasi lingua di tastiera.",
    tabs: {
      keyboard: "Tastiera",
      mouse: "Mouse",
      general: "Generale",
    },
    sections: {
      file: "File",
      edit: "Modifica",
      move: "Spostare e ruotare",
      help: "Aiuto",
      mouse: "Mouse, nella vista 3D",
      tree: "Mouse, nell'elenco del modello",
      panels: "Mouse, sui pannelli",
    },
    keys: {
      open: "Apri un modello",
      save: "Salva",
      saveAs: "Salva con nome",
      undo: "Annulla",
      redo: "Ripeti",
      duplicate: "Duplica la selezione",
      group: "Raggruppa la selezione",
      ungroup: "Separa",
      selectAll: "Seleziona tutto",
      delete: "Elimina la selezione",
      cancel: "Smetti di posizionare, annulla un trascinamento o deseleziona",
      turn: "Ruota la selezione, o il pezzo che stai posizionando",
      tip: "Inclinala all'indietro, o verso di te",
      move:
        "Sposta la selezione di un passo di aggancio a sinistra o a destra, come appare sullo schermo. Senza selezione, W A S D fanno scorrere il pavimento",
      lift: "Sposta la selezione in alto o in basso dell'altezza di una piastra",
      help: "Mostra questa pagina, o chiudila",
    },
    mouse: {
      click: "Clic",
      drag: "Trascina",
      dragPart: "Trascina un pezzo",
      dragEmpty: "Trascina su uno spazio vuoto",
      rightClick: "Clic destro",
      rightDrag: "Trascina con il tasto destro",
      middleDrag: "Trascina con il tasto centrale",
      wheel: "Rotellina",
      clickGroup: "Clic su un gruppo",
      doubleClickGroup: "Doppio clic su un gruppo",
      select: "Seleziona un pezzo, o il gruppo che lo contiene",
      selectMore: "Aggiungi alla selezione, o togli da essa",
      move: "Sposta i pezzi selezionati",
      marquee: "Seleziona con un rettangolo",
      menu: "Apri il menu",
      orbit: "Ruota la camera",
      pan: "Fai scorrere la camera",
      zoom: "Zoom verso il cursore",
      clickSelected: "Clic su una parte selezionata",
      turnMode: "Mostra gli anelli per ruotarla, o nascondili",
      dragRing: "Trascina un anello",
      turn: "Ruota le parti selezionate attorno all'asse di quell'anello",
      turnSteps: "Ruotale a passi di 15°",
      treeToggle: "Chiudi il gruppo, o aprilo",
      treeRename: "Rinomina il gruppo",
      dragTab: "Trascina una scheda",
      dragBorder: "Trascina un bordo",
      panelMove: "Sposta il pannello: insieme ad altre schede, o sopra o sotto un pannello",
      panelResize: "Ingrandisci o riduci i pannelli ai due lati",
    },
  },

  properties: {
    title: "Proprietà",
    name: "Nome",
    parts: "Pezzi",
    hidden: "Nascosti",
    nothingSelected: "Seleziona un pezzo per vederne le proprietà.",
    part: "Pezzo",
    color: "Colore",
    mixed: "Misto",
    position: "Posizione",
    rotation: "Rotazione",
    positionUnit: "LDU",
    rotationUnit: "gradi",
    notARotation:
      "Questo pezzo è specchiato o scalato, quindi la sua rotazione non può essere mostrata come angoli.",
    selectedMany: "pezzi selezionati",
  },

  status: {
    parts: "Pezzi",
    selected: "Selezionati",
    renderer: "Renderer",
    placing: "Fai clic per posizionare",
    placingStop: "Esc per interrompere",
  },
};
