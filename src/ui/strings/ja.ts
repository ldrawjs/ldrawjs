import type { Strings } from "./en";

/** The interface in Japanese. The names of parts and colours come from the library, and stay as it has them. */
export const ja: Strings = {
  appName: "ldrawjs studio",

  topBar: {
    menus: {
      file: "ファイル",
      edit: "編集",
      view: "表示",
      window: "ウィンドウ",
      help: "ヘルプ",
    },
    file: {
      newModel: "新規",
      open: "開く…",
      save: "保存",
      saveAs: "名前を付けて保存…",
    },
    edit: {
      undo: "元に戻す",
      redo: "やり直す",
      turnLeft: "左に回転",
      turnRight: "右に回転",
    },
    view: {
      colorMode: "カラーモード",
      colorModes: {
        light: "ライト",
        dark: "ダーク",
        system: "システム",
      },
      grid: {
        show: "グリッドを表示",
        size: "グリッドのサイズ",
        sizes: {
          640: "32 スタッド",
          1280: "64 スタッド",
          2560: "128 スタッド",
          5120: "256 スタッド",
        },
        spacing: "グリッドの密度",
        spacings: {
          10: "1/2 スタッドごと",
          20: "1 スタッドごと",
          40: "2 スタッドごと",
          80: "4 スタッドごと",
          160: "8 スタッドごと",
        },
        color: "グリッドの色",
        colors: {
          auto: "自動",
          gray: "グレー",
          blue: "ブルー",
          green: "グリーン",
          red: "レッド",
          yellow: "イエロー",
          custom: "カスタム…",
        },
      },
    },
    help: {
      shortcuts: "キーボードとマウス",
      language: "言語",
      about: "ldrawjs studio について",
    },
  },

  snap: {
    title: "スナップ",
    steps: {
      20: "1 スタッド",
      10: "1/2 スタッド",
      5: "1/4 スタッド",
      1: "細かく",
    },
    unit: "LDU",
    toStuds: "スタッドにスナップ",
  },

  docks: {
    fold: "折りたたむ",
    unfold: "展開",
    close: "閉じる",
    resetLayout: "レイアウトをリセット",
  },

  parts: {
    title: "パーツ",
    searchPlaceholder: "パーツを検索",
    category: "カテゴリ",
    allCategories: "すべてのカテゴリ",
    showPatterns: "プリント",
    showStickers: "ステッカー",
    showSecondary: "別名",
    countOne: "個",
    countMany: "個",
    noMatches: "一致するパーツがありません。",
    loading: "パーツカタログを読み込み中…",
    failed: "パーツカタログを読み込めませんでした。",
  },

  viewport: {
    label: "3D ビュー",
    starting: "3D ビューを起動中…",
    failed: "3D ビューを起動できませんでした。",
  },

  files: {
    opened: "開いたファイル",
    saved: "保存したファイル",
    downloaded: "ダウンロードしたファイル",
    parts: "個のパーツ",
    submodelsMerged: "個のサブモデルを 1 つのモデルに統合",
    linesDropped: "行のサブモデル内容を破棄",
    partsUnknown: "個のパーツがライブラリにありません",
    failed: "うまくいきませんでした",
    discardChanges: "このモデルには保存されていない変更があります。破棄しますか？",
    studioFilesUnsupported:
      "Studio の .io ファイルは開けません。先にモデルを LDraw (.ldr) として書き出してください。",
    modified: "未保存",
  },

  startup: {
    failed: "Studio を起動できませんでした。",
  },

  colors: {
    title: "カラー",
    searchPlaceholder: "カラーを検索",
    noMatches: "一致するカラーがありません。",
    groups: {
      solid: "ソリッド",
      transparent: "透明",
      metallic: "メタリック",
      rubber: "ラバー",
      special: "特殊",
    },
  },

  model: {
    title: "モデル",
    empty: "モデルは空です。カタログでパーツを選び、3D ビューをクリックして配置します。",
    partsOne: "個",
    partsMany: "個",
    hide: "隠す",
    show: "表示",
    showAll: "すべて表示",
    hidden: "個を非表示",
    newGroup: "グループ 1",
    groupName: "グループ名",
  },

  menu: {
    label: "メニュー",
    rename: "名前を変更",
    group: "グループ化",
    ungroup: "グループ解除",
    duplicate: "複製",
    hide: "隠す",
    delete: "削除",
    selectAll: "すべて選択",
    showAll: "すべて表示",
  },

  dialog: {
    close: "閉じる",
  },

  about: {
    title: "このアプリについて",
    version: "バージョン",
    description:
      "ブラウザで動くブロックモデルエディタです。オープンな LDraw パーツライブラリをもとに作られています。インストールもアカウントもサーバーも不要で、ページを開けばすぐに組み立てられます。",
    privacy: "モデルはこのコンピュータから開き、このコンピュータに保存します。どこにも送信されません。",
    links: {
      source: "ソースコード",
      issues: "問題を報告",
      ldraw: "LDraw.org",
    },
    license:
      "コードは MIT ライセンスで公開されています。パーツの形状、名前、カラーは LDraw パーツライブラリのもので、LDraw コミュニティによる成果物です。CC BY 4.0 でライセンスされています。LDraw™ は Jessiman Estate が所有し、ライセンスを供与している商標です。",
    connections:
      "パーツの接続位置の情報は、Roland Melkert 氏と貢献者による LDCad Shadow Library のもので、CC BY-SA 4.0 でライセンスされています。",
    independent:
      "これは独立したコミュニティプロジェクトです。いかなる玩具メーカーとも提携しておらず、後援や承認も受けていません。",
    builtWith: "three.js、Solid、Vite で作られています。",
  },

  help: {
    title: "キーボードとマウス",
    layoutNote:
      "ショートカットは、キーが入力する文字ではなく、キーボード上の位置で決まります。そのため、どのキーボード言語でも同じように使えます。",
    tabs: {
      keyboard: "キーボード",
      mouse: "マウス",
      general: "一般",
    },
    sections: {
      file: "ファイル",
      edit: "編集",
      move: "移動と回転",
      help: "ヘルプ",
      mouse: "マウス（3D ビュー）",
      tree: "マウス（モデルリスト）",
      panels: "マウス（パネル）",
    },
    keys: {
      open: "モデルを開く",
      save: "保存",
      saveAs: "名前を付けて保存",
      undo: "元に戻す",
      redo: "やり直す",
      duplicate: "選択を複製",
      group: "選択をグループ化",
      ungroup: "グループ解除",
      selectAll: "すべて選択",
      delete: "選択を削除",
      cancel: "配置をやめる、ドラッグを取り消す、または選択を解除",
      turn: "選択したもの、または配置中のパーツを回転",
      tip: "奥または手前に倒す",
      move:
        "選択をスナップ 1 段分、画面上の左または右へ移動。何も選択していないときは W A S D で床をスライド",
      lift: "選択をプレート 1 枚分上下に移動",
      help: "このページを表示、または閉じる",
    },
    mouse: {
      click: "クリック",
      drag: "ドラッグ",
      dragPart: "パーツをドラッグ",
      dragEmpty: "何もない場所でドラッグ",
      rightClick: "右クリック",
      rightDrag: "右ドラッグ",
      middleDrag: "中ボタンでドラッグ",
      wheel: "ホイール",
      clickGroup: "グループをクリック",
      doubleClickGroup: "グループをダブルクリック",
      select: "パーツ、またはそれを含むグループを選択",
      selectMore: "選択に追加、または選択から外す",
      move: "選択したパーツを移動",
      marquee: "矩形で選択",
      menu: "メニューを開く",
      orbit: "カメラを回転",
      pan: "カメラをスライド",
      zoom: "カーソルに向かってズーム",
      clickSelected: "選択中のパーツをクリック",
      turnMode: "回転リングを表示、または隠す",
      dragRing: "リングをドラッグ",
      turn: "選択したパーツをそのリングの軸まわりに回転",
      turnSteps: "15° 刻みで回転",
      treeToggle: "グループを閉じる、または開く",
      treeRename: "グループの名前を変更",
      dragTab: "タブをドラッグ",
      dragBorder: "境界をドラッグ",
      panelMove: "パネルを移動：他のタブと並べる、またはパネルの上か下へ",
      panelResize: "両側のパネルを広げる、または狭める",
    },
  },

  properties: {
    title: "プロパティ",
    name: "名前",
    parts: "パーツ",
    hidden: "非表示",
    nothingSelected: "パーツを選択するとプロパティが表示されます。",
    part: "パーツ",
    color: "カラー",
    mixed: "混在",
    position: "位置",
    rotation: "回転",
    positionUnit: "LDU",
    rotationUnit: "度",
    notARotation: "このパーツは反転または拡大縮小されているため、回転を角度で表示できません。",
    selectedMany: "個を選択中",
  },

  status: {
    parts: "パーツ",
    selected: "選択",
    renderer: "レンダラー",
    placing: "クリックして配置",
    placingStop: "Esc で終了",
  },
};
