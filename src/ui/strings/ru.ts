import type { Strings } from "./en";

/**
 * The interface in Russian. The names of parts and colours come from the
 * library, and stay as it has them.
 *
 * A count is followed by "шт." (pieces) and not by the word for parts: that
 * word changes its ending with the number before it, in more ways than the
 * two the table has room for.
 */
export const ru: Strings = {
  appName: "ldrawjs studio",

  topBar: {
    menus: {
      file: "Файл",
      edit: "Правка",
      view: "Вид",
      window: "Окно",
      help: "Справка",
    },
    file: {
      newModel: "Новый",
      open: "Открыть…",
      save: "Сохранить",
      saveAs: "Сохранить как…",
      exportImage: "Экспорт изображения…",
    },
    edit: {
      undo: "Отменить",
      redo: "Повторить",
      turnLeft: "Повернуть влево",
      turnRight: "Повернуть вправо",
    },
    view: {
      colorMode: "Цветовой режим",
      colorModes: {
        light: "Светлый",
        dark: "Тёмный",
        system: "Системный",
      },
      grid: {
        show: "Показывать сетку",
        size: "Размер сетки",
        sizes: {
          640: "32 шипа",
          1280: "64 шипа",
          2560: "128 шипов",
          5120: "256 шипов",
        },
        spacing: "Плотность сетки",
        spacings: {
          10: "Каждые 1/2 шипа",
          20: "Каждый шип",
          40: "Каждые 2 шипа",
          80: "Каждые 4 шипа",
          160: "Каждые 8 шипов",
        },
        color: "Цвет сетки",
        colors: {
          auto: "Автоматически",
          gray: "Серый",
          blue: "Синий",
          green: "Зелёный",
          red: "Красный",
          yellow: "Жёлтый",
          custom: "Другой…",
        },
      },
    },
    help: {
      shortcuts: "Клавиатура и мышь",
      language: "Язык",
      about: "О программе ldrawjs studio",
    },
  },

  snap: {
    title: "Привязка",
    steps: {
      20: "1 шип",
      10: "1/2 шипа",
      5: "1/4 шипа",
      1: "Точно",
    },
    unit: "LDU",
    toStuds: "Привязка к шипам",
  },

  docks: {
    fold: "Свернуть",
    unfold: "Развернуть",
    close: "Закрыть",
    resetLayout: "Сбросить расположение",
  },

  parts: {
    title: "Детали",
    searchPlaceholder: "Поиск деталей",
    category: "Категория",
    allCategories: "Все категории",
    showPatterns: "С печатью",
    showStickers: "Наклейки",
    showSecondary: "Псевдонимы",
    countOne: "шт.",
    countMany: "шт.",
    noMatches: "Подходящих деталей нет.",
    loading: "Загрузка каталога деталей…",
    failed: "Не удалось загрузить каталог деталей.",
  },

  viewport: {
    label: "3D-вид",
    starting: "Запуск 3D-вида…",
    failed: "Не удалось запустить 3D-вид.",
  },

  files: {
    opened: "Открыто",
    saved: "Сохранено",
    downloaded: "Скачано",
    parts: "шт.",
    submodelsMerged: "подмоделей объединено в одну модель",
    linesDropped: "строк в подмоделях пропущено",
    partsUnknown: "шт. нет в библиотеке",
    failed: "Не получилось",
    discardChanges: "В этой модели есть несохранённые изменения. Отбросить их?",
    studioFilesUnsupported: "Файлы Studio (.io) открыть нельзя. Сначала экспортируйте модель в LDraw (.ldr).",
    modified: "не сохранено",
  },

  startup: {
    failed: "Не удалось запустить Studio.",
  },

  colors: {
    title: "Цвета",
    searchPlaceholder: "Поиск цветов",
    noMatches: "Подходящих цветов нет.",
    groups: {
      solid: "Сплошные",
      transparent: "Прозрачные",
      metallic: "Металлик",
      rubber: "Резина",
      special: "Особые",
    },
  },

  model: {
    title: "Модель",
    empty: "Модель пуста. Перетащите деталь из каталога в 3D-вид, чтобы поставить её.",
    partsOne: "шт.",
    partsMany: "шт.",
    hide: "Скрыть",
    show: "Показать",
    showAll: "Показать все",
    hidden: "скрыто",
    newGroup: "Группа 1",
    groupName: "Имя группы",
  },

  menu: {
    label: "Меню",
    rename: "Переименовать",
    group: "Сгруппировать",
    ungroup: "Разгруппировать",
    duplicate: "Дублировать",
    hide: "Скрыть",
    delete: "Удалить",
    selectAll: "Выбрать все",
    showAll: "Показать все",
  },

  dialog: {
    close: "Закрыть",
  },

  about: {
    title: "О программе",
    version: "Версия",
    description:
      "Редактор моделей из кубиков, работающий в браузере и построенный на открытой библиотеке деталей LDraw. Ничего не нужно устанавливать, ни учётной записи, ни сервера: откройте страницу и стройте.",
    privacy: "Модели открываются с этого компьютера и сохраняются на нём. Ничего из них никуда не отправляется.",
    links: {
      source: "Исходный код",
      issues: "Сообщить о проблеме",
      ldraw: "LDraw.org",
    },
    license:
      "Код распространяется по лицензии MIT. Формы, названия и цвета деталей взяты из библиотеки деталей LDraw, созданной сообществом LDraw, по лицензии CC BY 4.0. LDraw™ является товарным знаком, которым владеет и который лицензирует Jessiman Estate.",
    connections:
      "Сведения о соединении деталей взяты из LDCad Shadow Library Роланда Мелкерта и других участников, по лицензии CC BY-SA 4.0.",
    independent:
      "Это независимый проект сообщества. Он не связан ни с одним производителем игрушек, не спонсируется и не одобряется ими.",
    builtWith: "Сделано с помощью three.js, Solid и Vite.",
  },

  help: {
    title: "Клавиатура и мышь",
    layoutNote:
      "Сочетания клавиш определяются положением клавиши на клавиатуре, а не буквой, которую она вводит, поэтому они работают одинаково при любой раскладке.",
    tabs: {
      keyboard: "Клавиатура",
      mouse: "Мышь",
      general: "Общее",
    },
    sections: {
      file: "Файл",
      edit: "Правка",
      move: "Перемещение и поворот",
      help: "Справка",
      mouse: "Мышь, в 3D-виде",
      tree: "Мышь, в списке модели",
      panels: "Мышь, на панелях",
    },
    keys: {
      open: "Открыть модель",
      save: "Сохранить",
      saveAs: "Сохранить как",
      exportImage: "Экспортировать изображение модели",
      undo: "Отменить",
      redo: "Повторить",
      duplicate: "Дублировать выделенное",
      group: "Сгруппировать выделенное",
      ungroup: "Разгруппировать",
      selectAll: "Выбрать все",
      delete: "Удалить выделенное",
      cancel: "Прекратить установку, отменить перетаскивание или снять выделение",
      turn: "Повернуть выделенное или устанавливаемую деталь",
      tip: "Наклонить от себя или к себе",
      move:
        "Сдвинуть выделенное на один шаг привязки влево или вправо, как видно на экране. Если ничего не выделено, W A S D сдвигают пол",
      lift: "Сдвинуть выделенное вверх или вниз на высоту пластины",
      help: "Показать эту страницу или закрыть её",
    },
    mouse: {
      click: "Щелчок",
      drag: "Перетаскивание",
      dragFromCatalog: "Перетаскивание детали из каталога",
      place: "Поставить её там, где её отпустят",
      dragPart: "Перетаскивание детали",
      dragEmpty: "Перетаскивание по пустому месту",
      rightClick: "Щелчок правой кнопкой",
      rightDrag: "Перетаскивание правой кнопкой",
      middleDrag: "Перетаскивание средней кнопкой",
      wheel: "Колесо",
      clickGroup: "Щелчок по группе",
      doubleClickGroup: "Двойной щелчок по группе",
      select: "Выбрать деталь или группу, в которую она входит",
      selectMore: "Добавить к выделению или убрать из него",
      move: "Переместить выбранные детали",
      marquee: "Выделить прямоугольником",
      menu: "Открыть меню",
      orbit: "Повернуть камеру",
      pan: "Сдвинуть камеру",
      zoom: "Приблизить к курсору",
      clickSelected: "Щелчок по выбранной детали",
      turnMode: "Показать кольца поворота или скрыть их",
      dragRing: "Перетаскивание кольца",
      turn: "Повернуть выбранные детали вокруг оси этого кольца",
      turnSteps: "Поворачивать с шагом 15°",
      treeToggle: "Закрыть группу или открыть её",
      treeRename: "Переименовать группу",
      dragTab: "Перетаскивание вкладки",
      dragBorder: "Перетаскивание границы",
      panelMove: "Переместить панель: к другим вкладкам, либо выше или ниже панели",
      panelResize: "Увеличить или уменьшить панели по обе стороны",
    },
  },

  exporter: {
    title: "Экспорт изображения",
    starting: "Запуск просмотра…",
    failed: "Не удалось запустить просмотр.",
    hint: "Перетаскивайте, чтобы повернуть вид. Правая кнопка сдвигает его, колесо приближает.",
    sections: {
      model: "Модель",
      lighting: "Освещение",
      camera: "Камера",
      background: "Фон",
      output: "Вывод",
    },
    selectionOnly: "Только выбранные детали",
    edges: "Линии рёбер",
    style: "Стиль",
    lights: {
      studio: "Студия",
      sun: "Солнце",
      flat: "Ровный",
    },
    brightness: "Яркость",
    shadows: "Тени",
    shadowStrength: "Сила",
    lamp: "Свет",
    lampOn: "Включён",
    lens: "Объектив",
    depthOfField: "Глубина резкости",
    blur: "Размытие",
    focus: "Фокус",
    backgrounds: {
      transparent: "Прозрачный",
      white: "Белый",
      gray: "Серый",
      black: "Чёрный",
      custom: "Другой",
    },
    color: "Цвет",
    size: "Размер",
    customSize: "Другой",
    width: "Ширина",
    height: "Высота",
    format: "Формат",
    fit: "Вписать в кадр",
    export: "Экспорт",
    exporting: "Экспорт…",
  },

  properties: {
    title: "Свойства",
    name: "Имя",
    parts: "Детали",
    hidden: "Скрыто",
    nothingSelected: "Выберите деталь, чтобы увидеть её свойства.",
    part: "Деталь",
    color: "Цвет",
    mixed: "Разные",
    position: "Положение",
    rotation: "Поворот",
    positionUnit: "LDU",
    rotationUnit: "градусы",
    notARotation: "Эта деталь отражена или масштабирована, поэтому её поворот нельзя показать в виде углов.",
    selectedMany: "шт. выбрано",
  },

  status: {
    parts: "Детали",
    selected: "Выбрано",
    renderer: "Рендерер",
    placing: "Отпустите, чтобы поставить",
    placingStop: "Esc — отменить",
  },
};
