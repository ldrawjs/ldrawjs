import type { Strings } from "./en";

/** The interface in Hebrew. The names of parts and colours come from the library, and stay as it has them. */
export const he: Strings = {
  appName: "ldrawjs studio",

  topBar: {
    menus: {
      file: "קובץ",
      edit: "עריכה",
      view: "תצוגה",
      window: "חלון",
      help: "עזרה",
    },
    file: {
      newModel: "חדש",
      open: "פתיחה…",
      save: "שמירה",
      saveAs: "שמירה בשם…",
    },
    edit: {
      undo: "ביטול",
      redo: "ביצוע חוזר",
      turnLeft: "סיבוב שמאלה",
      turnRight: "סיבוב ימינה",
    },
    view: {
      colorMode: "מצב צבע",
      colorModes: {
        light: "בהיר",
        dark: "כהה",
        system: "לפי המערכת",
      },
      grid: {
        show: "הצג רשת",
        size: "גודל הרשת",
        sizes: {
          640: "32 סטאדים",
          1280: "64 סטאדים",
          2560: "128 סטאדים",
          5120: "256 סטאדים",
        },
        spacing: "צפיפות הרשת",
        spacings: {
          10: "כל חצי סטאד",
          20: "כל סטאד",
          40: "כל 2 סטאדים",
          80: "כל 4 סטאדים",
          160: "כל 8 סטאדים",
        },
        color: "צבע הרשת",
        colors: {
          auto: "אוטומטי",
          gray: "אפור",
          blue: "כחול",
          green: "ירוק",
          red: "אדום",
          yellow: "צהוב",
          custom: "מותאם אישית…",
        },
      },
    },
    help: {
      shortcuts: "מקלדת ועכבר",
      language: "שפה",
      about: "אודות ldrawjs studio",
    },
  },

  snap: {
    title: "הצמדה",
    steps: {
      20: "סטאד אחד",
      10: "חצי סטאד",
      5: "רבע סטאד",
      1: "עדין",
    },
    unit: "LDU",
    toStuds: "הצמדה לסטאדים",
  },

  docks: {
    fold: "קיפול",
    unfold: "פתיחה",
    close: "סגירה",
    resetLayout: "איפוס הפריסה",
  },

  parts: {
    title: "חלקים",
    searchPlaceholder: "חיפוש חלקים",
    category: "קטגוריה",
    allCategories: "כל הקטגוריות",
    showPatterns: "מודפסים",
    showStickers: "מדבקות",
    showSecondary: "כינויים",
    countOne: "חלק",
    countMany: "חלקים",
    noMatches: "אין חלקים תואמים.",
    loading: "טוען את קטלוג החלקים…",
    failed: "לא ניתן היה לטעון את קטלוג החלקים.",
  },

  viewport: {
    label: "תצוגת תלת־ממד",
    starting: "מפעיל את תצוגת התלת־ממד…",
    failed: "לא ניתן היה להפעיל את תצוגת התלת־ממד.",
  },

  files: {
    opened: "נפתח",
    saved: "נשמר",
    downloaded: "הורד",
    parts: "חלקים",
    submodelsMerged: "תת־מודלים מוזגו למודל אחד",
    linesDropped: "שורות בתוך תת־מודלים הושמטו",
    partsUnknown: "חלקים שאינם בספרייה",
    failed: "הפעולה נכשלה",
    discardChanges: "במודל יש שינויים שלא נשמרו. לוותר עליהם?",
    studioFilesUnsupported: "לא ניתן לפתוח קובצי io של Studio. יש לייצא קודם את המודל כקובץ LDraw (סיומת ldr).",
    modified: "לא נשמר",
  },

  startup: {
    failed: "לא ניתן היה להפעיל את Studio.",
  },

  colors: {
    title: "צבעים",
    searchPlaceholder: "חיפוש צבעים",
    noMatches: "אין צבעים תואמים.",
    groups: {
      solid: "אטום",
      transparent: "שקוף",
      metallic: "מתכתי",
      rubber: "גומי",
      special: "מיוחד",
    },
  },

  model: {
    title: "מודל",
    empty: "המודל ריק. בחרו חלק בקטלוג ולחצו בתצוגת התלת־ממד כדי להציב אותו.",
    partsOne: "חלק",
    partsMany: "חלקים",
    hide: "הסתרה",
    show: "הצגה",
    showAll: "הצגת הכול",
    hidden: "מוסתרים",
    newGroup: "קבוצה 1",
    groupName: "שם הקבוצה",
  },

  menu: {
    label: "תפריט",
    rename: "שינוי שם",
    group: "קיבוץ",
    ungroup: "פירוק קבוצה",
    duplicate: "שכפול",
    hide: "הסתרה",
    delete: "מחיקה",
    selectAll: "בחירת הכול",
    showAll: "הצגת הכול",
  },

  dialog: {
    close: "סגירה",
  },

  about: {
    title: "אודות",
    version: "גרסה",
    description:
      "עורך מודלים מלבנים שרץ בדפדפן, מבוסס על ספריית החלקים הפתוחה LDraw. בלי התקנה, בלי חשבון ובלי שרת: פותחים את הדף ובונים.",
    privacy: "המודלים נפתחים מהמחשב הזה ונשמרים בו. דבר מהם אינו נשלח לשום מקום.",
    links: {
      source: "קוד המקור",
      issues: "דיווח על בעיה",
      ldraw: "LDraw.org",
    },
    license:
      "הקוד משוחרר ברישיון MIT. צורות החלקים, שמותיהם וצבעיהם מגיעים מספריית החלקים של LDraw, פרי עבודתה של קהילת LDraw, ברישיון CC BY 4.0. הסימן LDraw™ הוא סימן מסחרי בבעלות Jessiman Estate וברישיונה.",
    connections:
      "המידע על המקומות שבהם חלקים מתחברים מגיע מ-LDCad Shadow Library, מאת Roland Melkert והתורמים לה, ברישיון CC BY-SA 4.0.",
    independent: "זהו פרויקט קהילתי עצמאי. הוא אינו קשור לאף יצרן צעצועים, אינו ממומן על ידו ואינו זוכה לחסותו.",
    builtWith: "נבנה בעזרת three.js, Solid ו־Vite.",
  },

  help: {
    title: "מקלדת ועכבר",
    layoutNote:
      "קיצורי המקשים נקבעים לפי מיקום המקש במקלדת ולא לפי האות שהוא מקליד, ולכן הם פועלים באותו אופן בכל שפת מקלדת.",
    tabs: {
      keyboard: "מקלדת",
      mouse: "עכבר",
      general: "כללי",
    },
    sections: {
      file: "קובץ",
      edit: "עריכה",
      move: "הזזה וסיבוב",
      help: "עזרה",
      mouse: "עכבר, בתצוגת התלת־ממד",
      tree: "עכבר, ברשימת המודל",
      panels: "עכבר, על החלוניות",
    },
    keys: {
      open: "פתיחת מודל",
      save: "שמירה",
      saveAs: "שמירה בשם",
      undo: "ביטול",
      redo: "ביצוע חוזר",
      duplicate: "שכפול הבחירה",
      group: "קיבוץ הבחירה",
      ungroup: "פירוק קבוצה",
      selectAll: "בחירת הכול",
      delete: "מחיקת הבחירה",
      cancel: "הפסקת ההצבה, ביטול גרירה או ניקוי הבחירה",
      turn: "סיבוב הבחירה, או החלק שמוצב",
      tip: "הטיה הרחק ממך, או לכיוונך",
      move:
        "הזזת הבחירה צעד הצמדה אחד ימינה או שמאלה, כפי שרואים על המסך. כשדבר לא נבחר, W A S D מזיזים את הרצפה",
      lift: "הזזת הבחירה למעלה או למטה בגובה פלטה",
      help: "הצגת הדף הזה, או סגירתו",
    },
    mouse: {
      click: "לחיצה",
      drag: "גרירה",
      dragPart: "גרירת חלק",
      dragEmpty: "גרירה בשטח ריק",
      rightClick: "לחיצה ימנית",
      rightDrag: "גרירה ימנית",
      middleDrag: "גרירה בלחצן האמצעי",
      wheel: "גלגלת",
      clickGroup: "לחיצה על קבוצה",
      doubleClickGroup: "לחיצה כפולה על קבוצה",
      select: "בחירת חלק, או הקבוצה שהוא בה",
      selectMore: "הוספה לבחירה, או הסרה ממנה",
      move: "הזזת החלקים שנבחרו",
      marquee: "בחירה במלבן",
      menu: "פתיחת התפריט",
      orbit: "סיבוב המצלמה",
      pan: "הזזת המצלמה",
      zoom: "התקרבות לכיוון הסמן",
      clickSelected: "לחיצה על חלק נבחר",
      turnMode: "הצגת טבעות הסיבוב שלו, או הסתרתן",
      dragRing: "גרירת טבעת",
      turn: "סיבוב החלקים הנבחרים סביב הציר של הטבעת",
      turnSteps: "סיבוב בצעדים של 15°",
      treeToggle: "סגירת הקבוצה, או פתיחתה",
      treeRename: "שינוי שם הקבוצה",
      dragTab: "גרירת לשונית",
      dragBorder: "גרירת גבול",
      panelMove: "הזזת החלונית: אל בין לשוניות אחרות, או מעל חלונית או מתחתיה",
      panelResize: "הגדלה או הקטנה של החלוניות שמשני צדדיו",
    },
  },

  properties: {
    title: "מאפיינים",
    name: "שם",
    parts: "חלקים",
    hidden: "מוסתרים",
    nothingSelected: "בחרו חלק כדי לראות את מאפייניו.",
    part: "חלק",
    color: "צבע",
    mixed: "מעורב",
    position: "מיקום",
    rotation: "סיבוב",
    positionUnit: "LDU",
    rotationUnit: "מעלות",
    notARotation: "החלק הזה משוקף או שגודלו שונה, ולכן אי אפשר להציג את הסיבוב שלו כזוויות.",
    selectedMany: "חלקים נבחרו",
  },

  status: {
    parts: "חלקים",
    selected: "נבחרו",
    renderer: "מנוע תצוגה",
    placing: "לחצו כדי להציב",
    placingStop: "Esc לעצירה",
  },
};
