import type { Strings } from "./en";

/** The interface in French. The names of parts and colours come from the library, and stay as it has them. */
export const fr: Strings = {
  appName: "ldrawjs studio",

  topBar: {
    menus: {
      file: "Fichier",
      edit: "Édition",
      view: "Affichage",
      window: "Fenêtre",
      help: "Aide",
    },
    file: {
      newModel: "Nouveau",
      open: "Ouvrir…",
      save: "Enregistrer",
      saveAs: "Enregistrer sous…",
    },
    edit: {
      undo: "Annuler",
      redo: "Rétablir",
      turnLeft: "Tourner à gauche",
      turnRight: "Tourner à droite",
    },
    view: {
      colorMode: "Mode de couleur",
      colorModes: {
        light: "Clair",
        dark: "Sombre",
        system: "Système",
      },
      grid: {
        show: "Afficher la grille",
        size: "Taille de la grille",
        sizes: {
          640: "32 tenons",
          1280: "64 tenons",
          2560: "128 tenons",
          5120: "256 tenons",
        },
        spacing: "Densité de la grille",
        spacings: {
          10: "Chaque demi-tenon",
          20: "Chaque tenon",
          40: "Tous les 2 tenons",
          80: "Tous les 4 tenons",
          160: "Tous les 8 tenons",
        },
        color: "Couleur de la grille",
        colors: {
          auto: "Automatique",
          gray: "Gris",
          blue: "Bleu",
          green: "Vert",
          red: "Rouge",
          yellow: "Jaune",
          custom: "Personnalisée…",
        },
      },
    },
    help: {
      shortcuts: "Clavier et souris",
      language: "Langue",
      about: "À propos de ldrawjs studio",
    },
  },

  snap: {
    title: "Aimantation",
    steps: {
      20: "1 tenon",
      10: "1/2 tenon",
      5: "1/4 tenon",
      1: "Fin",
    },
    unit: "LDU",
    toStuds: "Aimanter aux tenons",
  },

  docks: {
    fold: "Replier",
    unfold: "Déplier",
    close: "Fermer",
    resetLayout: "Réinitialiser la disposition",
  },

  parts: {
    title: "Pièces",
    searchPlaceholder: "Rechercher des pièces",
    category: "Catégorie",
    allCategories: "Toutes les catégories",
    showPatterns: "Imprimées",
    showStickers: "Autocollants",
    showSecondary: "Alias",
    countOne: "pièce",
    countMany: "pièces",
    noMatches: "Aucune pièce ne correspond.",
    loading: "Chargement du catalogue de pièces…",
    failed: "Le catalogue de pièces n'a pas pu être chargé.",
  },

  viewport: {
    label: "Vue 3D",
    starting: "Démarrage de la vue 3D…",
    failed: "La vue 3D n'a pas pu démarrer.",
  },

  files: {
    opened: "Ouvert",
    saved: "Enregistré",
    downloaded: "Téléchargé",
    parts: "pièces",
    submodelsMerged: "sous-modèles fusionnés en un seul modèle",
    linesDropped: "lignes de sous-modèles ignorées",
    partsUnknown: "pièces absentes de la bibliothèque",
    failed: "Cela n'a pas fonctionné",
    discardChanges: "Ce modèle contient des modifications non enregistrées. Les abandonner ?",
    studioFilesUnsupported:
      "Les fichiers .io de Studio ne peuvent pas être ouverts. Exportez d'abord le modèle au format LDraw (.ldr).",
    modified: "non enregistré",
  },

  startup: {
    failed: "Studio n'a pas pu démarrer.",
  },

  colors: {
    title: "Couleurs",
    searchPlaceholder: "Rechercher des couleurs",
    noMatches: "Aucune couleur ne correspond.",
    groups: {
      solid: "Opaque",
      transparent: "Transparent",
      metallic: "Métallique",
      rubber: "Caoutchouc",
      special: "Spécial",
    },
  },

  model: {
    title: "Modèle",
    empty: "Le modèle est vide. Choisissez une pièce dans le catalogue et cliquez dans la vue 3D pour la placer.",
    partsOne: "pièce",
    partsMany: "pièces",
    hide: "Masquer",
    show: "Afficher",
    showAll: "Tout afficher",
    hidden: "masquées",
    newGroup: "Groupe 1",
    groupName: "Nom du groupe",
  },

  menu: {
    label: "Menu",
    rename: "Renommer",
    group: "Grouper",
    ungroup: "Dégrouper",
    duplicate: "Dupliquer",
    hide: "Masquer",
    delete: "Supprimer",
    selectAll: "Tout sélectionner",
    showAll: "Tout afficher",
  },

  dialog: {
    close: "Fermer",
  },

  about: {
    title: "À propos",
    version: "Version",
    description:
      "Un éditeur de modèles en briques qui fonctionne dans le navigateur, construit sur la bibliothèque ouverte de pièces LDraw. Rien à installer, pas de compte, pas de serveur : ouvrez la page et construisez.",
    privacy:
      "Les modèles sont ouverts depuis cet ordinateur et enregistrés sur celui-ci. Rien n'en est envoyé où que ce soit.",
    links: {
      source: "Code source",
      issues: "Signaler un problème",
      ldraw: "LDraw.org",
    },
    license:
      "Le code est publié sous licence MIT. Les formes, les noms et les couleurs des pièces proviennent de la bibliothèque de pièces LDraw, œuvre de la communauté LDraw, sous licence CC BY 4.0. LDraw™ est une marque détenue et concédée sous licence par le Jessiman Estate.",
    connections:
      "Les points d'assemblage des pièces viennent de la LDCad Shadow Library, de Roland Melkert et de ses contributeurs, sous licence CC BY-SA 4.0.",
    independent:
      "Ceci est un projet communautaire indépendant. Il n'est affilié à aucun fabricant de jouets, ni parrainé ou approuvé par l'un d'eux.",
    builtWith: "Réalisé avec three.js, Solid et Vite.",
  },

  help: {
    title: "Clavier et souris",
    layoutNote:
      "Les raccourcis dépendent de la position de la touche sur le clavier, pas de la lettre qu'elle saisit : ils fonctionnent donc de la même façon quelle que soit la langue du clavier.",
    tabs: {
      keyboard: "Clavier",
      mouse: "Souris",
      general: "Général",
    },
    sections: {
      file: "Fichier",
      edit: "Édition",
      move: "Déplacer et tourner",
      help: "Aide",
      mouse: "Souris, dans la vue 3D",
      tree: "Souris, dans la liste du modèle",
      panels: "Souris, sur les panneaux",
    },
    keys: {
      open: "Ouvrir un modèle",
      save: "Enregistrer",
      saveAs: "Enregistrer sous",
      undo: "Annuler",
      redo: "Rétablir",
      duplicate: "Dupliquer la sélection",
      group: "Grouper la sélection",
      ungroup: "Dégrouper",
      selectAll: "Tout sélectionner",
      delete: "Supprimer la sélection",
      cancel: "Arrêter le placement, annuler un glissement ou effacer la sélection",
      turn: "Tourner la sélection, ou la pièce en cours de placement",
      tip: "La basculer vers l'arrière, ou vers vous",
      move:
        "Déplacer la sélection d'un pas d'aimantation vers la gauche ou la droite, tel que vu à l'écran. Sans sélection, W A S D font glisser le sol",
      lift: "Monter ou descendre la sélection d'une hauteur de plaque",
      help: "Afficher cette page, ou la fermer",
    },
    mouse: {
      click: "Clic",
      drag: "Glisser",
      dragPart: "Glisser une pièce",
      dragEmpty: "Glisser dans le vide",
      rightClick: "Clic droit",
      rightDrag: "Glisser avec le bouton droit",
      middleDrag: "Glisser avec le bouton central",
      wheel: "Molette",
      clickGroup: "Clic sur un groupe",
      doubleClickGroup: "Double-clic sur un groupe",
      select: "Sélectionner une pièce, ou le groupe qui la contient",
      selectMore: "Ajouter à la sélection, ou en retirer",
      move: "Déplacer les pièces sélectionnées",
      marquee: "Sélectionner avec un rectangle",
      menu: "Ouvrir le menu",
      orbit: "Tourner la caméra",
      pan: "Faire glisser la caméra",
      zoom: "Zoomer vers le curseur",
      clickSelected: "Clic sur une pièce sélectionnée",
      turnMode: "Afficher les anneaux de rotation, ou les masquer",
      dragRing: "Faire glisser un anneau",
      turn: "Faire tourner les pièces sélectionnées autour de l'axe de cet anneau",
      turnSteps: "Les faire tourner par pas de 15°",
      treeToggle: "Fermer le groupe, ou l'ouvrir",
      treeRename: "Renommer le groupe",
      dragTab: "Glisser un onglet",
      dragBorder: "Glisser une bordure",
      panelMove: "Déplacer le panneau : parmi d'autres onglets, ou au-dessus ou en dessous d'un panneau",
      panelResize: "Agrandir ou réduire les panneaux de part et d'autre",
    },
  },

  properties: {
    title: "Propriétés",
    name: "Nom",
    parts: "Pièces",
    hidden: "Masquées",
    nothingSelected: "Sélectionnez une pièce pour voir ses propriétés.",
    part: "Pièce",
    color: "Couleur",
    mixed: "Mixte",
    position: "Position",
    rotation: "Rotation",
    positionUnit: "LDU",
    rotationUnit: "degrés",
    notARotation:
      "Cette pièce est en miroir ou mise à l'échelle : sa rotation ne peut pas être affichée sous forme d'angles.",
    selectedMany: "pièces sélectionnées",
  },

  status: {
    parts: "Pièces",
    selected: "Sélection",
    renderer: "Moteur de rendu",
    placing: "Cliquez pour placer",
    placingStop: "Esc pour arrêter",
  },
};
