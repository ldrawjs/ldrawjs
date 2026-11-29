import type { Strings } from "./en";

/** The interface in Korean. The names of parts and colours come from the library, and stay as it has them. */
export const ko: Strings = {
  appName: "ldrawjs studio",

  topBar: {
    menus: {
      file: "파일",
      edit: "편집",
      view: "보기",
      window: "창",
      help: "도움말",
    },
    file: {
      newModel: "새로 만들기",
      open: "열기…",
      save: "저장",
      saveAs: "다른 이름으로 저장…",
    },
    edit: {
      undo: "실행 취소",
      redo: "다시 실행",
      turnLeft: "왼쪽으로 회전",
      turnRight: "오른쪽으로 회전",
    },
    view: {
      colorMode: "색상 모드",
      colorModes: {
        light: "라이트",
        dark: "다크",
        system: "시스템",
      },
      grid: {
        show: "격자 표시",
        size: "격자 크기",
        sizes: {
          640: "스터드 32개",
          1280: "스터드 64개",
          2560: "스터드 128개",
          5120: "스터드 256개",
        },
        spacing: "격자 밀도",
        spacings: {
          10: "스터드 1/2개마다",
          20: "스터드 1개마다",
          40: "스터드 2개마다",
          80: "스터드 4개마다",
          160: "스터드 8개마다",
        },
        color: "격자 색상",
        colors: {
          auto: "자동",
          gray: "회색",
          blue: "파란색",
          green: "초록색",
          red: "빨간색",
          yellow: "노란색",
          custom: "사용자 지정…",
        },
      },
    },
    help: {
      shortcuts: "키보드와 마우스",
      language: "언어",
      about: "ldrawjs studio 정보",
    },
  },

  snap: {
    title: "스냅",
    steps: {
      20: "스터드 1개",
      10: "스터드 1/2개",
      5: "스터드 1/4개",
      1: "미세",
    },
    unit: "LDU",
    toStuds: "스터드에 스냅",
  },

  docks: {
    fold: "접기",
    unfold: "펼치기",
    close: "닫기",
    resetLayout: "레이아웃 초기화",
  },

  parts: {
    title: "부품",
    searchPlaceholder: "부품 검색",
    category: "카테고리",
    allCategories: "모든 카테고리",
    showPatterns: "프린트",
    showStickers: "스티커",
    showSecondary: "별칭",
    countOne: "개",
    countMany: "개",
    noMatches: "일치하는 부품이 없습니다.",
    loading: "부품 카탈로그를 불러오는 중…",
    failed: "부품 카탈로그를 불러올 수 없습니다.",
  },

  viewport: {
    label: "3D 보기",
    starting: "3D 보기를 시작하는 중…",
    failed: "3D 보기를 시작할 수 없습니다.",
  },

  files: {
    opened: "열림",
    saved: "저장됨",
    downloaded: "다운로드됨",
    parts: "개 부품",
    submodelsMerged: "개 하위 모델을 하나의 모델로 병합함",
    linesDropped: "줄의 하위 모델 내용을 버림",
    partsUnknown: "개 부품이 라이브러리에 없음",
    failed: "작업에 실패했습니다",
    discardChanges: "이 모델에 저장하지 않은 변경 사항이 있습니다. 버릴까요?",
    studioFilesUnsupported: "Studio .io 파일은 열 수 없습니다. 먼저 모델을 LDraw(.ldr)로 내보내세요.",
    modified: "저장 안 됨",
  },

  startup: {
    failed: "Studio를 시작할 수 없습니다.",
  },

  colors: {
    title: "색상",
    searchPlaceholder: "색상 검색",
    noMatches: "일치하는 색상이 없습니다.",
    groups: {
      solid: "단색",
      transparent: "투명",
      metallic: "메탈릭",
      rubber: "고무",
      special: "특수",
    },
  },

  model: {
    title: "모델",
    empty: "모델이 비어 있습니다. 카탈로그에서 부품을 고른 다음 3D 보기를 클릭해 배치하세요.",
    partsOne: "개",
    partsMany: "개",
    hide: "숨기기",
    show: "표시",
    showAll: "모두 표시",
    hidden: "개 숨김",
    newGroup: "그룹 1",
    groupName: "그룹 이름",
  },

  menu: {
    label: "메뉴",
    rename: "이름 바꾸기",
    group: "그룹",
    ungroup: "그룹 해제",
    duplicate: "복제",
    hide: "숨기기",
    delete: "삭제",
    selectAll: "모두 선택",
    showAll: "모두 표시",
  },

  dialog: {
    close: "닫기",
  },

  about: {
    title: "정보",
    version: "버전",
    description:
      "브라우저에서 실행되는 브릭 모델 편집기로, 공개된 LDraw 부품 라이브러리를 기반으로 합니다. 설치도, 계정도, 서버도 필요 없습니다. 페이지를 열고 바로 조립하세요.",
    privacy: "모델은 이 컴퓨터에서 열고 이 컴퓨터에 저장합니다. 어디에도 전송되지 않습니다.",
    links: {
      source: "소스 코드",
      issues: "문제 신고",
      ldraw: "LDraw.org",
    },
    license:
      "코드는 MIT 라이선스로 공개됩니다. 부품의 모양, 이름, 색상은 LDraw 커뮤니티가 만든 LDraw 부품 라이브러리에서 가져온 것으로, CC BY 4.0 라이선스를 따릅니다. LDraw™는 Jessiman Estate가 소유하고 라이선스를 부여하는 상표입니다.",
    connections:
      "부품이 결합되는 위치 정보는 Roland Melkert와 기여자들의 LDCad Shadow Library에서 가져왔으며, CC BY-SA 4.0으로 라이선스됩니다.",
    independent:
      "이것은 독립적인 커뮤니티 프로젝트입니다. 어떤 완구 제조사와도 제휴하지 않았으며, 후원이나 승인도 받지 않았습니다.",
    builtWith: "three.js, Solid, Vite로 만들었습니다.",
  },

  help: {
    title: "키보드와 마우스",
    layoutNote:
      "단축키는 키가 입력하는 글자가 아니라 키보드에서의 위치로 정해집니다. 그래서 어떤 키보드 언어에서도 똑같이 작동합니다.",
    tabs: {
      keyboard: "키보드",
      mouse: "마우스",
      general: "일반",
    },
    sections: {
      file: "파일",
      edit: "편집",
      move: "이동과 회전",
      help: "도움말",
      mouse: "마우스: 3D 보기",
      tree: "마우스: 모델 목록",
      panels: "마우스: 패널",
    },
    keys: {
      open: "모델 열기",
      save: "저장",
      saveAs: "다른 이름으로 저장",
      undo: "실행 취소",
      redo: "다시 실행",
      duplicate: "선택 항목 복제",
      group: "선택 항목 그룹",
      ungroup: "그룹 해제",
      selectAll: "모두 선택",
      delete: "선택 항목 삭제",
      cancel: "배치 중지, 드래그 취소 또는 선택 해제",
      turn: "선택 항목 또는 배치 중인 부품 회전",
      tip: "뒤쪽 또는 앞쪽으로 기울이기",
      move:
        "선택 항목을 화면 기준 왼쪽 또는 오른쪽으로 스냅 한 단계 이동. 선택한 것이 없으면 W A S D로 바닥 이동",
      lift: "선택 항목을 플레이트 한 장 높이만큼 위아래로 이동",
      help: "이 페이지 표시 또는 닫기",
    },
    mouse: {
      click: "클릭",
      drag: "드래그",
      dragPart: "부품 드래그",
      dragEmpty: "빈 곳에서 드래그",
      rightClick: "오른쪽 클릭",
      rightDrag: "오른쪽 버튼 드래그",
      middleDrag: "가운데 버튼 드래그",
      wheel: "휠",
      clickGroup: "그룹 클릭",
      doubleClickGroup: "그룹 더블 클릭",
      select: "부품 또는 부품이 속한 그룹 선택",
      selectMore: "선택에 추가하거나 선택에서 제외",
      move: "선택한 부품 이동",
      marquee: "사각형으로 선택",
      menu: "메뉴 열기",
      orbit: "카메라 회전",
      pan: "카메라 이동",
      zoom: "커서 쪽으로 확대/축소",
      clickSelected: "선택한 부품 클릭",
      turnMode: "회전 링을 표시하거나 숨김",
      dragRing: "링 드래그",
      turn: "선택한 부품을 그 링의 축을 중심으로 회전",
      turnSteps: "15° 단위로 회전",
      treeToggle: "그룹 닫기 또는 열기",
      treeRename: "그룹 이름 바꾸기",
      dragTab: "탭 드래그",
      dragBorder: "경계 드래그",
      panelMove: "패널 이동: 다른 탭과 함께, 또는 패널의 위나 아래로",
      panelResize: "양쪽 패널을 넓히거나 좁히기",
    },
  },

  properties: {
    title: "속성",
    name: "이름",
    parts: "부품",
    hidden: "숨김",
    nothingSelected: "부품을 선택하면 속성이 표시됩니다.",
    part: "부품",
    color: "색상",
    mixed: "혼합",
    position: "위치",
    rotation: "회전",
    positionUnit: "LDU",
    rotationUnit: "도",
    notARotation: "이 부품은 뒤집히거나 크기가 조정되어 회전을 각도로 표시할 수 없습니다.",
    selectedMany: "개 선택됨",
  },

  status: {
    parts: "부품",
    selected: "선택됨",
    renderer: "렌더러",
    placing: "클릭하여 배치",
    placingStop: "Esc로 중지",
  },
};
