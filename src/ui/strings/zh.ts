import type { Strings } from "./en";

/**
 * The interface in Chinese, in simplified characters. The names of parts and
 * colours come from the library, and stay as it has them.
 */
export const zh: Strings = {
  appName: "ldrawjs studio",

  topBar: {
    menus: {
      file: "文件",
      edit: "编辑",
      view: "视图",
      window: "窗口",
      help: "帮助",
    },
    file: {
      newModel: "新建",
      open: "打开…",
      save: "保存",
      saveAs: "另存为…",
    },
    edit: {
      undo: "撤销",
      redo: "重做",
      turnLeft: "向左旋转",
      turnRight: "向右旋转",
    },
    view: {
      colorMode: "颜色模式",
      colorModes: {
        light: "浅色",
        dark: "深色",
        system: "跟随系统",
      },
      grid: {
        show: "显示网格",
        size: "网格大小",
        sizes: {
          640: "32 个凸点",
          1280: "64 个凸点",
          2560: "128 个凸点",
          5120: "256 个凸点",
        },
        spacing: "网格密度",
        spacings: {
          10: "每 1/2 个凸点",
          20: "每个凸点",
          40: "每 2 个凸点",
          80: "每 4 个凸点",
          160: "每 8 个凸点",
        },
        color: "网格颜色",
        colors: {
          auto: "自动",
          gray: "灰色",
          blue: "蓝色",
          green: "绿色",
          red: "红色",
          yellow: "黄色",
          custom: "自定义…",
        },
      },
    },
    help: {
      shortcuts: "键盘和鼠标",
      language: "语言",
      about: "关于 ldrawjs studio",
    },
  },

  snap: {
    title: "吸附",
    steps: {
      20: "1 个凸点",
      10: "1/2 个凸点",
      5: "1/4 个凸点",
      1: "精细",
    },
    unit: "LDU",
    toStuds: "吸附到凸点",
  },

  docks: {
    fold: "折叠",
    unfold: "展开",
    close: "关闭",
    resetLayout: "重置布局",
  },

  parts: {
    title: "零件",
    searchPlaceholder: "搜索零件",
    category: "类别",
    allCategories: "所有类别",
    showPatterns: "印刷件",
    showStickers: "贴纸",
    showSecondary: "别名",
    countOne: "个零件",
    countMany: "个零件",
    noMatches: "没有匹配的零件。",
    loading: "正在加载零件目录…",
    failed: "无法加载零件目录。",
  },

  viewport: {
    label: "3D 视图",
    starting: "正在启动 3D 视图…",
    failed: "无法启动 3D 视图。",
  },

  files: {
    opened: "已打开",
    saved: "已保存",
    downloaded: "已下载",
    parts: "个零件",
    submodelsMerged: "个子模型已合并为一个模型",
    linesDropped: "行子模型中的内容已丢弃",
    partsUnknown: "个零件不在零件库中",
    failed: "操作失败",
    discardChanges: "此模型有未保存的更改。要放弃这些更改吗？",
    studioFilesUnsupported: "无法打开 Studio 的 .io 文件。请先将模型导出为 LDraw (.ldr) 格式。",
    modified: "未保存",
  },

  startup: {
    failed: "Studio 无法启动。",
  },

  colors: {
    title: "颜色",
    searchPlaceholder: "搜索颜色",
    noMatches: "没有匹配的颜色。",
    groups: {
      solid: "实色",
      transparent: "透明",
      metallic: "金属",
      rubber: "橡胶",
      special: "特殊",
    },
  },

  model: {
    title: "模型",
    empty: "模型是空的。在目录中选择一个零件，然后在 3D 视图中点击以放置。",
    partsOne: "个零件",
    partsMany: "个零件",
    hide: "隐藏",
    show: "显示",
    showAll: "全部显示",
    hidden: "个已隐藏",
    newGroup: "组 1",
    groupName: "组名",
  },

  menu: {
    label: "菜单",
    rename: "重命名",
    group: "编组",
    ungroup: "取消编组",
    duplicate: "创建副本",
    hide: "隐藏",
    delete: "删除",
    selectAll: "全选",
    showAll: "全部显示",
  },

  dialog: {
    close: "关闭",
  },

  about: {
    title: "关于",
    version: "版本",
    description:
      "一款在浏览器中运行的积木模型编辑器，基于开放的 LDraw 零件库。无需安装，无需账号，无需服务器：打开网页即可搭建。",
    privacy: "模型从这台电脑打开，并保存在这台电脑上，不会发送到任何地方。",
    links: {
      source: "源代码",
      issues: "报告问题",
      ldraw: "LDraw.org",
    },
    license:
      "代码以 MIT 许可证发布。零件的形状、名称和颜色来自 LDraw 零件库，这是 LDraw 社区的成果，采用 CC BY 4.0 许可。LDraw™ 是 Jessiman Estate 拥有并授权的商标。",
    connections:
      "零件连接位置的信息来自 Roland Melkert 及其贡献者的 LDCad Shadow Library，以 CC BY-SA 4.0 授权。",
    independent: "这是一个独立的社区项目，与任何玩具制造商均无关联，也未获得其赞助或认可。",
    builtWith: "使用 three.js、Solid 和 Vite 构建。",
  },

  help: {
    title: "键盘和鼠标",
    layoutNote: "快捷键按按键在键盘上的位置识别，而不是按它输入的字符，因此在任何键盘语言下用法都一样。",
    tabs: {
      keyboard: "键盘",
      mouse: "鼠标",
      general: "常规",
    },
    sections: {
      file: "文件",
      edit: "编辑",
      move: "移动和旋转",
      help: "帮助",
      mouse: "鼠标：在 3D 视图中",
      tree: "鼠标：在模型列表中",
      panels: "鼠标：在面板上",
    },
    keys: {
      open: "打开模型",
      save: "保存",
      saveAs: "另存为",
      undo: "撤销",
      redo: "重做",
      duplicate: "为所选内容创建副本",
      group: "将所选内容编组",
      ungroup: "取消编组",
      selectAll: "全选",
      delete: "删除所选内容",
      cancel: "停止放置、取消拖动或清除选择",
      turn: "旋转所选内容，或正在放置的零件",
      tip: "向远离你或朝向你的方向翻转",
      move:
        "将所选内容按屏幕上的方向向左或向右移动一个吸附步长。未选择任何内容时，W A S D 平移地面",
      lift: "将所选内容上移或下移一块薄板的高度",
      help: "显示或关闭此页面",
    },
    mouse: {
      click: "单击",
      drag: "拖动",
      dragPart: "拖动零件",
      dragEmpty: "在空白处拖动",
      rightClick: "右键单击",
      rightDrag: "右键拖动",
      middleDrag: "中键拖动",
      wheel: "滚轮",
      clickGroup: "单击组",
      doubleClickGroup: "双击组",
      select: "选择一个零件，或它所在的组",
      selectMore: "添加到选择，或从中移除",
      move: "移动所选零件",
      marquee: "用矩形框选",
      menu: "打开菜单",
      orbit: "旋转相机",
      pan: "平移相机",
      zoom: "朝光标位置缩放",
      clickSelected: "单击已选中的零件",
      turnMode: "显示旋转圆环，或将其隐藏",
      dragRing: "拖动圆环",
      turn: "绕该圆环的轴旋转所选零件",
      turnSteps: "以 15° 为步长旋转",
      treeToggle: "关闭或打开该组",
      treeRename: "重命名该组",
      dragTab: "拖动标签页",
      dragBorder: "拖动边框",
      panelMove: "移动面板：与其他标签页合并，或放到某个面板的上方或下方",
      panelResize: "调整其两侧面板的大小",
    },
  },

  properties: {
    title: "属性",
    name: "名称",
    parts: "零件",
    hidden: "已隐藏",
    nothingSelected: "选择一个零件以查看其属性。",
    part: "零件",
    color: "颜色",
    mixed: "混合",
    position: "位置",
    rotation: "旋转",
    positionUnit: "LDU",
    rotationUnit: "度",
    notARotation: "此零件经过镜像或缩放，因此无法用角度显示其旋转。",
    selectedMany: "个零件已选中",
  },

  status: {
    parts: "零件",
    selected: "已选",
    renderer: "渲染器",
    placing: "点击放置",
    placingStop: "按 Esc 停止",
  },
};
