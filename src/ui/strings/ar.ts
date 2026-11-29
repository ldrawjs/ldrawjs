import type { Strings } from "./en";

/** The interface in Arabic. The names of parts and colours come from the library, and stay as it has them. */
export const ar: Strings = {
  appName: "ldrawjs studio",

  topBar: {
    menus: {
      file: "ملف",
      edit: "تحرير",
      view: "عرض",
      window: "نافذة",
      help: "مساعدة",
    },
    file: {
      newModel: "جديد",
      open: "فتح…",
      save: "حفظ",
      saveAs: "حفظ باسم…",
    },
    edit: {
      undo: "تراجع",
      redo: "إعادة",
      turnLeft: "تدوير لليسار",
      turnRight: "تدوير لليمين",
    },
    view: {
      colorMode: "وضع الألوان",
      colorModes: {
        light: "فاتح",
        dark: "داكن",
        system: "حسب النظام",
      },
      grid: {
        show: "إظهار الشبكة",
        size: "حجم الشبكة",
        sizes: {
          640: "32 نتوءًا",
          1280: "64 نتوءًا",
          2560: "128 نتوءًا",
          5120: "256 نتوءًا",
        },
        spacing: "كثافة الشبكة",
        spacings: {
          10: "كل نصف نتوء",
          20: "كل نتوء",
          40: "كل نتوءين",
          80: "كل 4 نتوءات",
          160: "كل 8 نتوءات",
        },
        color: "لون الشبكة",
        colors: {
          auto: "تلقائي",
          gray: "رمادي",
          blue: "أزرق",
          green: "أخضر",
          red: "أحمر",
          yellow: "أصفر",
          custom: "مخصص…",
        },
      },
    },
    help: {
      shortcuts: "لوحة المفاتيح والفأرة",
      language: "اللغة",
      about: "حول ldrawjs studio",
    },
  },

  snap: {
    title: "المحاذاة",
    steps: {
      20: "نتوء واحد",
      10: "نصف نتوء",
      5: "ربع نتوء",
      1: "دقيق",
    },
    unit: "LDU",
    toStuds: "المحاذاة إلى النتوءات",
  },

  docks: {
    fold: "طيّ",
    unfold: "بسط",
    close: "إغلاق",
    resetLayout: "إعادة ضبط التخطيط",
  },

  parts: {
    title: "القطع",
    searchPlaceholder: "البحث عن قطع",
    category: "الفئة",
    allCategories: "كل الفئات",
    showPatterns: "مطبوعة",
    showStickers: "ملصقات",
    showSecondary: "أسماء بديلة",
    countOne: "قطعة",
    countMany: "قطعة",
    noMatches: "لا توجد قطع مطابقة.",
    loading: "جارٍ تحميل فهرس القطع…",
    failed: "تعذّر تحميل فهرس القطع.",
  },

  viewport: {
    label: "العرض ثلاثي الأبعاد",
    starting: "جارٍ تشغيل العرض ثلاثي الأبعاد…",
    failed: "تعذّر تشغيل العرض ثلاثي الأبعاد.",
  },

  files: {
    opened: "تم فتح",
    saved: "تم حفظ",
    downloaded: "تم تنزيل",
    parts: "قطعة",
    submodelsMerged: "نماذج فرعية دُمجت في نموذج واحد",
    linesDropped: "أسطر داخل نماذج فرعية حُذفت",
    partsUnknown: "قطعة غير موجودة في المكتبة",
    failed: "تعذّر تنفيذ العملية",
    discardChanges: "في هذا النموذج تغييرات لم تُحفظ. هل تريد تجاهلها؟",
    studioFilesUnsupported: "لا يمكن فتح ملفات io الخاصة ببرنامج Studio. صدّر النموذج أولًا بصيغة LDraw (ملف ldr).",
    modified: "غير محفوظ",
  },

  startup: {
    failed: "تعذّر تشغيل Studio.",
  },

  colors: {
    title: "الألوان",
    searchPlaceholder: "البحث عن ألوان",
    noMatches: "لا توجد ألوان مطابقة.",
    groups: {
      solid: "مصمت",
      transparent: "شفاف",
      metallic: "معدني",
      rubber: "مطاطي",
      special: "خاص",
    },
  },

  model: {
    title: "النموذج",
    empty: "النموذج فارغ. اختر قطعة من الفهرس وانقر في العرض ثلاثي الأبعاد لوضعها.",
    partsOne: "قطعة",
    partsMany: "قطعة",
    hide: "إخفاء",
    show: "إظهار",
    showAll: "إظهار الكل",
    hidden: "مخفية",
    newGroup: "مجموعة 1",
    groupName: "اسم المجموعة",
  },

  menu: {
    label: "قائمة",
    rename: "إعادة تسمية",
    group: "تجميع",
    ungroup: "فك التجميع",
    duplicate: "تكرار",
    hide: "إخفاء",
    delete: "حذف",
    selectAll: "تحديد الكل",
    showAll: "إظهار الكل",
  },

  dialog: {
    close: "إغلاق",
  },

  about: {
    title: "حول",
    version: "الإصدار",
    description:
      "محرر نماذج من المكعبات يعمل في المتصفح، مبني على مكتبة القطع المفتوحة LDraw. بلا تثبيت، بلا حساب، بلا خادم: افتح الصفحة وابدأ البناء.",
    privacy: "تُفتح النماذج من هذا الحاسوب وتُحفظ عليه. لا يُرسل شيء منها إلى أي مكان.",
    links: {
      source: "الشيفرة المصدرية",
      issues: "الإبلاغ عن مشكلة",
      ldraw: "LDraw.org",
    },
    license:
      "الشيفرة منشورة برخصة MIT. أشكال القطع وأسماؤها وألوانها مصدرها مكتبة قطع LDraw، وهي من عمل مجتمع LDraw، برخصة CC BY 4.0. العلامة LDraw™ علامة تجارية يملكها Jessiman Estate ويرخّصها.",
    connections:
      "معلومات مواضع اتصال القطع مأخوذة من LDCad Shadow Library، من عمل Roland Melkert والمساهمين فيها، بترخيص CC BY-SA 4.0.",
    independent: "هذا مشروع مجتمعي مستقل. لا يتبع أي شركة مصنّعة للألعاب، ولا يحظى برعايتها أو تأييدها.",
    builtWith: "بُني باستخدام three.js و Solid و Vite.",
  },

  help: {
    title: "لوحة المفاتيح والفأرة",
    layoutNote:
      "تعتمد الاختصارات على موضع المفتاح في لوحة المفاتيح لا على الحرف الذي يكتبه، ولذلك تعمل بالطريقة نفسها مع أي لغة للوحة المفاتيح.",
    tabs: {
      keyboard: "لوحة المفاتيح",
      mouse: "الفأرة",
      general: "عام",
    },
    sections: {
      file: "ملف",
      edit: "تحرير",
      move: "التحريك والتدوير",
      help: "مساعدة",
      mouse: "الفأرة، في العرض ثلاثي الأبعاد",
      tree: "الفأرة، في قائمة النموذج",
      panels: "الفأرة، على اللوحات",
    },
    keys: {
      open: "فتح نموذج",
      save: "حفظ",
      saveAs: "حفظ باسم",
      undo: "تراجع",
      redo: "إعادة",
      duplicate: "تكرار التحديد",
      group: "تجميع التحديد",
      ungroup: "فك التجميع",
      selectAll: "تحديد الكل",
      delete: "حذف التحديد",
      cancel: "إيقاف الوضع، أو إلغاء السحب، أو مسح التحديد",
      turn: "تدوير التحديد، أو القطعة الجاري وضعها",
      tip: "إمالتها بعيدًا عنك، أو نحوك",
      move:
        "تحريك التحديد خطوة محاذاة واحدة إلى اليسار أو اليمين، كما يظهر على الشاشة. إن لم يُحدَّد شيء، تحرّك W A S D الأرضية",
      lift: "تحريك التحديد إلى أعلى أو أسفل بارتفاع لوح",
      help: "إظهار هذه الصفحة، أو إغلاقها",
    },
    mouse: {
      click: "نقرة",
      drag: "سحب",
      dragPart: "سحب قطعة",
      dragEmpty: "سحب في مساحة فارغة",
      rightClick: "نقرة بالزر الأيمن",
      rightDrag: "سحب بالزر الأيمن",
      middleDrag: "سحب بالزر الأوسط",
      wheel: "العجلة",
      clickGroup: "نقرة على مجموعة",
      doubleClickGroup: "نقرة مزدوجة على مجموعة",
      select: "تحديد قطعة، أو المجموعة التي تنتمي إليها",
      selectMore: "الإضافة إلى التحديد، أو الإزالة منه",
      move: "تحريك القطع المحددة",
      marquee: "التحديد بمستطيل",
      menu: "فتح القائمة",
      orbit: "تدوير الكاميرا",
      pan: "تحريك الكاميرا",
      zoom: "التكبير نحو المؤشر",
      clickSelected: "النقر على قطعة محددة",
      turnMode: "إظهار حلقات التدوير، أو إخفاؤها",
      dragRing: "سحب حلقة",
      turn: "تدوير القطع المحددة حول محور تلك الحلقة",
      turnSteps: "تدويرها بخطوات من 15°",
      treeToggle: "إغلاق المجموعة، أو فتحها",
      treeRename: "إعادة تسمية المجموعة",
      dragTab: "سحب تبويب",
      dragBorder: "سحب حدّ",
      panelMove: "نقل اللوحة: بين تبويبات أخرى، أو فوق لوحة أو تحتها",
      panelResize: "تكبير اللوحات على جانبيه أو تصغيرها",
    },
  },

  properties: {
    title: "الخصائص",
    name: "الاسم",
    parts: "القطع",
    hidden: "المخفية",
    nothingSelected: "حدّد قطعة لعرض خصائصها.",
    part: "قطعة",
    color: "اللون",
    mixed: "مختلط",
    position: "الموضع",
    rotation: "الدوران",
    positionUnit: "LDU",
    rotationUnit: "درجة",
    notARotation: "هذه القطعة معكوسة أو مغيَّرة الحجم، ولذلك لا يمكن عرض دورانها كزوايا.",
    selectedMany: "قطعة محددة",
  },

  status: {
    parts: "القطع",
    selected: "المحدد",
    renderer: "محرك العرض",
    placing: "انقر للوضع",
    placingStop: "Esc للإيقاف",
  },
};
