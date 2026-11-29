import type { Strings } from "./en";

/**
 * The interface in Portuguese, as it is written in Brazil. The names of
 * parts and colours come from the library, and stay as it has them.
 */
export const pt: Strings = {
  appName: "ldrawjs studio",

  topBar: {
    menus: {
      file: "Arquivo",
      edit: "Editar",
      view: "Exibir",
      window: "Janela",
      help: "Ajuda",
    },
    file: {
      newModel: "Novo",
      open: "Abrir…",
      save: "Salvar",
      saveAs: "Salvar como…",
      exportImage: "Exportar imagem…",
    },
    edit: {
      undo: "Desfazer",
      redo: "Refazer",
      turnLeft: "Girar à esquerda",
      turnRight: "Girar à direita",
    },
    view: {
      colorMode: "Modo de cor",
      colorModes: {
        light: "Claro",
        dark: "Escuro",
        system: "Sistema",
      },
      grid: {
        show: "Mostrar grade",
        size: "Tamanho da grade",
        sizes: {
          640: "32 pinos",
          1280: "64 pinos",
          2560: "128 pinos",
          5120: "256 pinos",
        },
        spacing: "Densidade da grade",
        spacings: {
          10: "A cada 1/2 pino",
          20: "A cada pino",
          40: "A cada 2 pinos",
          80: "A cada 4 pinos",
          160: "A cada 8 pinos",
        },
        color: "Cor da grade",
        colors: {
          auto: "Automática",
          gray: "Cinza",
          blue: "Azul",
          green: "Verde",
          red: "Vermelho",
          yellow: "Amarelo",
          custom: "Personalizada…",
        },
      },
    },
    help: {
      shortcuts: "Teclado e mouse",
      language: "Idioma",
      about: "Sobre o ldrawjs studio",
    },
  },

  snap: {
    title: "Encaixe",
    steps: {
      20: "1 pino",
      10: "1/2 pino",
      5: "1/4 de pino",
      1: "Fino",
    },
    unit: "LDU",
    toStuds: "Encaixar nos pinos",
  },

  docks: {
    fold: "Recolher",
    unfold: "Expandir",
    close: "Fechar",
    resetLayout: "Redefinir layout",
  },

  parts: {
    title: "Peças",
    searchPlaceholder: "Buscar peças",
    category: "Categoria",
    allCategories: "Todas as categorias",
    showPatterns: "Impressas",
    showStickers: "Adesivos",
    showSecondary: "Apelidos",
    countOne: "peça",
    countMany: "peças",
    noMatches: "Nenhuma peça corresponde.",
    loading: "Carregando o catálogo de peças…",
    failed: "Não foi possível carregar o catálogo de peças.",
  },

  viewport: {
    label: "Vista 3D",
    starting: "Iniciando a vista 3D…",
    failed: "Não foi possível iniciar a vista 3D.",
  },

  files: {
    opened: "Aberto",
    saved: "Salvo",
    downloaded: "Baixado",
    parts: "peças",
    submodelsMerged: "submodelos mesclados em um único modelo",
    linesDropped: "linhas de submodelos descartadas",
    partsUnknown: "peças que não estão na biblioteca",
    failed: "Não funcionou",
    discardChanges: "Este modelo tem alterações não salvas. Descartá-las?",
    studioFilesUnsupported:
      "Arquivos .io do Studio não podem ser abertos. Exporte primeiro o modelo como LDraw (.ldr).",
    modified: "não salvo",
  },

  startup: {
    failed: "Não foi possível iniciar o Studio.",
  },

  colors: {
    title: "Cores",
    searchPlaceholder: "Buscar cores",
    noMatches: "Nenhuma cor corresponde.",
    groups: {
      solid: "Sólido",
      transparent: "Transparente",
      metallic: "Metálico",
      rubber: "Borracha",
      special: "Especial",
    },
  },

  model: {
    title: "Modelo",
    empty: "O modelo está vazio. Arraste uma peça do catálogo para a vista 3D para colocá-la.",
    partsOne: "peça",
    partsMany: "peças",
    hide: "Ocultar",
    show: "Mostrar",
    showAll: "Mostrar tudo",
    hidden: "ocultas",
    newGroup: "Grupo 1",
    groupName: "Nome do grupo",
  },

  menu: {
    label: "Menu",
    rename: "Renomear",
    group: "Agrupar",
    ungroup: "Desagrupar",
    duplicate: "Duplicar",
    hide: "Ocultar",
    delete: "Excluir",
    selectAll: "Selecionar tudo",
    showAll: "Mostrar tudo",
  },

  dialog: {
    close: "Fechar",
  },

  about: {
    title: "Sobre",
    version: "Versão",
    description:
      "Um editor de modelos de blocos que roda no navegador, construído sobre a biblioteca aberta de peças LDraw. Nada para instalar, sem conta, sem servidor: abra a página e construa.",
    privacy: "Os modelos são abertos a partir deste computador e salvos nele. Nada deles é enviado a lugar algum.",
    links: {
      source: "Código-fonte",
      issues: "Relatar um problema",
      ldraw: "LDraw.org",
    },
    license:
      "O código é distribuído sob a licença MIT. As formas, os nomes e as cores das peças vêm da biblioteca de peças LDraw, obra da comunidade LDraw, licenciada sob CC BY 4.0. LDraw™ é uma marca de propriedade do Jessiman Estate, que a licencia.",
    connections:
      "Os pontos de encaixe das peças vêm da LDCad Shadow Library, de Roland Melkert e colaboradores, licenciada sob CC BY-SA 4.0.",
    independent:
      "Este é um projeto comunitário independente. Não é afiliado a nenhum fabricante de brinquedos, nem patrocinado ou endossado por nenhum.",
    builtWith: "Feito com three.js, Solid e Vite.",
  },

  help: {
    title: "Teclado e mouse",
    layoutNote:
      "Os atalhos com Ctrl ou ⌘ seguem a letra da tecla, em qualquer teclado: Z desfaz, onde quer que esteja. Em um teclado sem letras latinas, seguem a posição da tecla. W A S D seguem sempre a posição: as quatro teclas sob a mão esquerda.",
    tabs: {
      keyboard: "Teclado",
      mouse: "Mouse",
      general: "Geral",
    },
    sections: {
      file: "Arquivo",
      edit: "Editar",
      move: "Mover e girar",
      help: "Ajuda",
      mouse: "Mouse, na vista 3D",
      tree: "Mouse, na lista do modelo",
      panels: "Mouse, nos painéis",
    },
    keys: {
      open: "Abrir um modelo",
      save: "Salvar",
      saveAs: "Salvar como",
      exportImage: "Exportar uma imagem do modelo",
      undo: "Desfazer",
      redo: "Refazer",
      duplicate: "Duplicar a seleção",
      group: "Agrupar a seleção",
      ungroup: "Desagrupar",
      selectAll: "Selecionar tudo",
      delete: "Excluir a seleção",
      cancel: "Parar de colocar, cancelar um arrasto ou limpar a seleção",
      turn: "Girar a seleção, ou a peça que está sendo colocada",
      tip: "Incliná-la para trás, ou na sua direção",
      move:
        "Mover a seleção um passo de encaixe para a esquerda ou para a direita, como visto na tela. Sem nada selecionado, W A S D deslizam o chão",
      lift: "Subir ou descer a seleção a altura de uma placa",
      help: "Mostrar esta página, ou fechá-la",
    },
    mouse: {
      click: "Clique",
      drag: "Arrastar",
      dragFromCatalog: "Arrastar uma peça do catálogo",
      place: "Colocá-la onde for solta",
      dragPart: "Arrastar uma peça",
      dragEmpty: "Arrastar em espaço vazio",
      rightClick: "Clique direito",
      rightDrag: "Arrastar com o botão direito",
      middleDrag: "Arrastar com o botão do meio",
      wheel: "Roda",
      clickGroup: "Clique em um grupo",
      doubleClickGroup: "Clique duplo em um grupo",
      select: "Selecionar uma peça, ou o grupo em que ela está",
      selectMore: "Adicionar à seleção, ou remover dela",
      move: "Mover as peças selecionadas",
      marquee: "Selecionar com um retângulo",
      menu: "Abrir o menu",
      orbit: "Girar a câmera",
      pan: "Deslizar a câmera",
      zoom: "Aproximar em direção ao cursor",
      clickSelected: "Clique em uma peça selecionada",
      turnMode: "Mostrar os anéis de giro, ou ocultá-los",
      dragRing: "Arrastar um anel",
      turn: "Girar as peças selecionadas em torno do eixo desse anel",
      turnSteps: "Girá-las em passos de 15°",
      treeToggle: "Fechar o grupo, ou abri-lo",
      treeRename: "Renomear o grupo",
      dragTab: "Arrastar uma aba",
      dragBorder: "Arrastar uma borda",
      panelMove: "Mover o painel: para junto de outras abas, ou acima ou abaixo de um painel",
      panelResize: "Aumentar ou diminuir os painéis de cada lado",
    },
  },

  exporter: {
    title: "Exportar imagem",
    starting: "Iniciando o visualizador…",
    failed: "Não foi possível iniciar o visualizador.",
    hint: "Arraste para girar a vista. O botão direito a desloca, e a roda aproxima.",
    sections: {
      model: "Modelo",
      lighting: "Iluminação",
      camera: "Câmera",
      background: "Fundo",
      output: "Saída",
    },
    selectionOnly: "Somente as peças selecionadas",
    edges: "Linhas de borda",
    style: "Estilo",
    lights: {
      studio: "Estúdio",
      sun: "Sol",
      flat: "Plana",
    },
    brightness: "Brilho",
    shadows: "Sombras",
    shadowStrength: "Intensidade",
    lamp: "Luz",
    lampOn: "Ligada",
    lens: "Lente",
    depthOfField: "Profundidade de campo",
    blur: "Desfoque",
    focus: "Foco",
    backgrounds: {
      transparent: "Transparente",
      white: "Branco",
      gray: "Cinza",
      black: "Preto",
      custom: "Personalizado",
    },
    color: "Cor",
    size: "Tamanho",
    customSize: "Personalizado",
    width: "Largura",
    height: "Altura",
    format: "Formato",
    fit: "Ajustar ao quadro",
    export: "Exportar",
    exporting: "Exportando…",
  },

  properties: {
    title: "Propriedades",
    name: "Nome",
    parts: "Peças",
    hidden: "Ocultas",
    nothingSelected: "Selecione uma peça para ver suas propriedades.",
    part: "Peça",
    color: "Cor",
    mixed: "Misto",
    position: "Posição",
    rotation: "Rotação",
    positionUnit: "LDU",
    rotationUnit: "graus",
    notARotation:
      "Esta peça está espelhada ou redimensionada, por isso sua rotação não pode ser mostrada como ângulos.",
    selectedMany: "peças selecionadas",
  },

  status: {
    parts: "Peças",
    selected: "Selecionadas",
    renderer: "Renderizador",
    placing: "Solte para colocar",
    placingStop: "Esc para cancelar",
  },
};
