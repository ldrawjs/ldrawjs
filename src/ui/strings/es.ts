import type { Strings } from "./en";

/** The interface in Spanish. The names of parts and colours come from the library, and stay as it has them. */
export const es: Strings = {
  appName: "ldrawjs studio",

  topBar: {
    menus: {
      file: "Archivo",
      edit: "Edición",
      view: "Ver",
      window: "Ventana",
      help: "Ayuda",
    },
    file: {
      newModel: "Nuevo",
      open: "Abrir…",
      save: "Guardar",
      saveAs: "Guardar como…",
    },
    edit: {
      undo: "Deshacer",
      redo: "Rehacer",
      turnLeft: "Girar a la izquierda",
      turnRight: "Girar a la derecha",
    },
    view: {
      colorMode: "Modo de color",
      colorModes: {
        light: "Claro",
        dark: "Oscuro",
        system: "Sistema",
      },
      grid: {
        show: "Mostrar cuadrícula",
        size: "Tamaño de la cuadrícula",
        sizes: {
          640: "32 espigas",
          1280: "64 espigas",
          2560: "128 espigas",
          5120: "256 espigas",
        },
        spacing: "Densidad de la cuadrícula",
        spacings: {
          10: "Cada 1/2 espiga",
          20: "Cada espiga",
          40: "Cada 2 espigas",
          80: "Cada 4 espigas",
          160: "Cada 8 espigas",
        },
        color: "Color de la cuadrícula",
        colors: {
          auto: "Automático",
          gray: "Gris",
          blue: "Azul",
          green: "Verde",
          red: "Rojo",
          yellow: "Amarillo",
          custom: "Personalizado…",
        },
      },
    },
    help: {
      shortcuts: "Teclado y ratón",
      language: "Idioma",
      about: "Acerca de ldrawjs studio",
    },
  },

  snap: {
    title: "Ajuste",
    steps: {
      20: "1 espiga",
      10: "1/2 espiga",
      5: "1/4 espiga",
      1: "Fino",
    },
    unit: "LDU",
    toStuds: "Ajustar a las espigas",
  },

  docks: {
    fold: "Plegar",
    unfold: "Desplegar",
    close: "Cerrar",
    resetLayout: "Restablecer disposición",
  },

  parts: {
    title: "Piezas",
    searchPlaceholder: "Buscar piezas",
    category: "Categoría",
    allCategories: "Todas las categorías",
    showPatterns: "Impresas",
    showStickers: "Pegatinas",
    showSecondary: "Alias",
    countOne: "pieza",
    countMany: "piezas",
    noMatches: "Ninguna pieza coincide.",
    loading: "Cargando el catálogo de piezas…",
    failed: "No se pudo cargar el catálogo de piezas.",
  },

  viewport: {
    label: "Vista 3D",
    starting: "Iniciando la vista 3D…",
    failed: "No se pudo iniciar la vista 3D.",
  },

  files: {
    opened: "Abierto",
    saved: "Guardado",
    downloaded: "Descargado",
    parts: "piezas",
    submodelsMerged: "submodelos fusionados en un solo modelo",
    linesDropped: "líneas de submodelos descartadas",
    partsUnknown: "piezas que no están en la biblioteca",
    failed: "No ha funcionado",
    discardChanges: "Este modelo tiene cambios sin guardar. ¿Descartarlos?",
    studioFilesUnsupported:
      "Los archivos .io de Studio no se pueden abrir. Exporta primero el modelo como LDraw (.ldr).",
    modified: "sin guardar",
  },

  startup: {
    failed: "Studio no pudo iniciarse.",
  },

  colors: {
    title: "Colores",
    searchPlaceholder: "Buscar colores",
    noMatches: "Ningún color coincide.",
    groups: {
      solid: "Sólido",
      transparent: "Transparente",
      metallic: "Metálico",
      rubber: "Goma",
      special: "Especial",
    },
  },

  model: {
    title: "Modelo",
    empty: "El modelo está vacío. Elige una pieza en el catálogo y haz clic en la vista 3D para colocarla.",
    partsOne: "pieza",
    partsMany: "piezas",
    hide: "Ocultar",
    show: "Mostrar",
    showAll: "Mostrar todo",
    hidden: "ocultas",
    newGroup: "Grupo 1",
    groupName: "Nombre del grupo",
  },

  menu: {
    label: "Menú",
    rename: "Renombrar",
    group: "Agrupar",
    ungroup: "Desagrupar",
    duplicate: "Duplicar",
    hide: "Ocultar",
    delete: "Eliminar",
    selectAll: "Seleccionar todo",
    showAll: "Mostrar todo",
  },

  dialog: {
    close: "Cerrar",
  },

  about: {
    title: "Acerca de",
    version: "Versión",
    description:
      "Un editor de modelos de ladrillos que funciona en el navegador, construido sobre la biblioteca abierta de piezas LDraw. Sin instalar nada, sin cuenta, sin servidor: abre la página y construye.",
    privacy: "Los modelos se abren desde este ordenador y se guardan en él. Nada de ellos se envía a ninguna parte.",
    links: {
      source: "Código fuente",
      issues: "Informar de un problema",
      ldraw: "LDraw.org",
    },
    license:
      "El código se publica bajo la licencia MIT. Las formas, los nombres y los colores de las piezas proceden de la biblioteca de piezas LDraw, obra de la comunidad LDraw, con licencia CC BY 4.0. LDraw™ es una marca propiedad de Jessiman Estate, que concede su licencia.",
    connections:
      "Los puntos de unión de las piezas provienen de la LDCad Shadow Library, de Roland Melkert y sus colaboradores, con licencia CC BY-SA 4.0.",
    independent:
      "Este es un proyecto comunitario independiente. No está afiliado a ningún fabricante de juguetes, ni patrocinado ni respaldado por ninguno.",
    builtWith: "Hecho con three.js, Solid y Vite.",
  },

  help: {
    title: "Teclado y ratón",
    layoutNote:
      "Los atajos dependen de la posición de la tecla en el teclado, no de la letra que escribe, así que funcionan igual con cualquier idioma de teclado.",
    tabs: {
      keyboard: "Teclado",
      mouse: "Ratón",
      general: "General",
    },
    sections: {
      file: "Archivo",
      edit: "Edición",
      move: "Mover y girar",
      help: "Ayuda",
      mouse: "Ratón, en la vista 3D",
      tree: "Ratón, en la lista del modelo",
      panels: "Ratón, en los paneles",
    },
    keys: {
      open: "Abrir un modelo",
      save: "Guardar",
      saveAs: "Guardar como",
      undo: "Deshacer",
      redo: "Rehacer",
      duplicate: "Duplicar la selección",
      group: "Agrupar la selección",
      ungroup: "Desagrupar",
      selectAll: "Seleccionar todo",
      delete: "Eliminar la selección",
      cancel: "Dejar de colocar, cancelar un arrastre o borrar la selección",
      turn: "Girar la selección, o la pieza que se está colocando",
      tip: "Inclinarla hacia atrás, o hacia ti",
      move:
        "Mover la selección un paso de ajuste a la izquierda o a la derecha, tal como se ve en pantalla. Sin nada seleccionado, W A S D deslizan el suelo",
      lift: "Subir o bajar la selección la altura de una placa",
      help: "Mostrar esta página, o cerrarla",
    },
    mouse: {
      click: "Clic",
      drag: "Arrastrar",
      dragPart: "Arrastrar una pieza",
      dragEmpty: "Arrastrar en un espacio vacío",
      rightClick: "Clic derecho",
      rightDrag: "Arrastrar con el botón derecho",
      middleDrag: "Arrastrar con el botón central",
      wheel: "Rueda",
      clickGroup: "Clic en un grupo",
      doubleClickGroup: "Doble clic en un grupo",
      select: "Seleccionar una pieza, o el grupo en el que está",
      selectMore: "Añadir a la selección, o quitar de ella",
      move: "Mover las piezas seleccionadas",
      marquee: "Seleccionar con un rectángulo",
      menu: "Abrir el menú",
      orbit: "Girar la cámara",
      pan: "Deslizar la cámara",
      zoom: "Acercar hacia el cursor",
      clickSelected: "Clic en una pieza seleccionada",
      turnMode: "Mostrar los anillos para girarla, u ocultarlos",
      dragRing: "Arrastrar un anillo",
      turn: "Girar las piezas seleccionadas alrededor del eje de ese anillo",
      turnSteps: "Girarlas en pasos de 15°",
      treeToggle: "Cerrar el grupo, o abrirlo",
      treeRename: "Renombrar el grupo",
      dragTab: "Arrastrar una pestaña",
      dragBorder: "Arrastrar un borde",
      panelMove: "Mover el panel: junto a otras pestañas, o encima o debajo de un panel",
      panelResize: "Agrandar o reducir los paneles a ambos lados",
    },
  },

  properties: {
    title: "Propiedades",
    name: "Nombre",
    parts: "Piezas",
    hidden: "Ocultas",
    nothingSelected: "Selecciona una pieza para ver sus propiedades.",
    part: "Pieza",
    color: "Color",
    mixed: "Mixto",
    position: "Posición",
    rotation: "Rotación",
    positionUnit: "LDU",
    rotationUnit: "grados",
    notARotation: "Esta pieza está reflejada o escalada, por lo que su rotación no se puede mostrar como ángulos.",
    selectedMany: "piezas seleccionadas",
  },

  status: {
    parts: "Piezas",
    selected: "Seleccionadas",
    renderer: "Renderizador",
    placing: "Haz clic para colocar",
    placingStop: "Esc para detener",
  },
};
