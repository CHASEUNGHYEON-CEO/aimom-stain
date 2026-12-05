// AI Mom 세탁·얼룩 사례 데이터 (초안)
// 모든 사례는 일반적인 가정용 세탁 상식을 바탕으로 작성한 초안이며, 아직 전문가 검토를 받지 않았다.
// 검토가 끝난 사례는 reviewed: true 로 바꾸고 reviewer/reviewedAt 을 채운다.
//
// 단계(step)의 needs 는 그 단계에 필요한 재료·처리다. 소재·색상·처리 이력에 따라 막힌 항목이 있으면
// 그 단계는 안내에서 빠지고, 왜 빠졌는지 사용자에게 보여준다.
//   oxy     산소계 표백제(과탄산소다 등)
//   enzyme  효소 세제(단백질 분해)
//   alcohol 소독용 에탄올
//   acid    레몬즙·구연산 같은 산
//   warm    따뜻한 물(40℃ 전후)
//   sun     햇볕에 말리기
//   soak    30분 이상 담가두기
//   rub     손가락으로 살살 비비기
//   freeze  얼음으로 굳히기

window.NEEDS_LABEL = {
  oxy: "산소계 표백제",
  enzyme: "효소 세제",
  alcohol: "소독용 에탄올",
  acid: "레몬즙·구연산",
  warm: "따뜻한 물",
  sun: "햇볕 건조",
  soak: "오래 담가두기",
  rub: "비비기",
  freeze: "얼음"
};

window.FABRICS = [
  { id: "cotton", label: "면·린넨", hint: "티셔츠, 셔츠, 수건", blocks: [] },
  { id: "synthetic", label: "폴리에스터·나일론", hint: "운동복, 블라우스, 패딩 겉감", blocks: [] },
  { id: "denim", label: "데님", hint: "청바지, 청재킷", blocks: [] },
  {
    id: "rayon",
    label: "레이온·아세테이트",
    hint: "찰랑거리는 블라우스, 안감",
    blocks: ["rub", "warm", "soak", "alcohol"],
    note: "젖으면 약해지는 소재라 비비기·오래 담그기·따뜻한 물·알코올은 뺐어요."
  },
  {
    id: "wool_silk",
    label: "울·실크·캐시미어",
    hint: "니트, 실크 블라우스, 코트",
    stop: true,
    note: "단백질 섬유라 효소 세제·표백제·비비기에 쉽게 상해요. 집에서는 눌러 흡수하는 데까지만 하고 세탁소에 맡기세요."
  },
  {
    id: "dryclean",
    label: "드라이클리닝 전용",
    hint: "라벨에 물세탁 금지 표시",
    stop: true,
    note: "물세탁 금지 옷은 물이 닿는 순간 줄거나 변형될 수 있어요. 세탁소에 맡기세요."
  },
  {
    id: "unknown",
    label: "모르겠어요",
    hint: "라벨이 없거나 안 보여요",
    blocks: ["oxy", "enzyme", "alcohol", "acid", "warm", "soak", "sun"],
    note: "소재를 모르면 확실히 안전한 단계만 안내해요. 옷 안쪽 라벨을 확인하면 더 많은 방법을 쓸 수 있어요."
  }
];

window.COLORS = [
  { id: "white", label: "흰색", hint: "흰 셔츠, 흰 티", blocks: [] },
  {
    id: "colored",
    label: "색깔·무늬 있음",
    hint: "검정, 남색, 프린트 등",
    blocks: ["sun", "acid"],
    note: "색이 바랠 수 있어서 햇볕 건조와 레몬즙은 뺐어요. 표백제는 반드시 안 보이는 곳에 먼저 시험하세요."
  }
];

window.TIMES = [
  { id: "fresh", label: "방금 (1시간 안)", hint: "아직 젖어 있어요" },
  { id: "today", label: "오늘", hint: "몇 시간 지났어요" },
  {
    id: "old",
    label: "하루 이상",
    hint: "말라붙었어요",
    note: "오래된 얼룩은 한 번에 안 빠질 수 있어요. 담그는 시간을 늘리고 2~3번 반복해 보세요."
  }
];

window.PRIORS = [
  { id: "none", label: "아직 아무것도 안 했어요" },
  { id: "water", label: "물로 헹궜어요" },
  {
    id: "hot",
    label: "뜨거운 물을 썼어요",
    note: "뜨거운 물은 피·우유 같은 단백질 얼룩을 굳힐 수 있어요. 지금부터는 찬물로 하세요.",
    heat: true
  },
  {
    id: "dryer",
    label: "건조기·다림질을 했어요",
    note: "열을 받은 얼룩은 섬유에 고정돼서 완전히 빠지지 않을 수 있어요. 기대를 조금 낮추고 시작해요.",
    heat: true
  },
  {
    id: "bleach",
    label: "락스(염소계 표백제)를 썼어요",
    blocks: ["acid", "alcohol"],
    note: "락스가 남아 있을 때 산(레몬·식초)이나 알코올을 섞으면 유독 가스가 생길 수 있어요. 깨끗한 물로 충분히 헹군 뒤에만 다음 단계를 하세요.",
    rinseFirst: true
  },
  { id: "rubbed", label: "세게 문질렀어요", note: "세게 문지르면 얼룩이 넓게 퍼지고 표면이 보풀날 수 있어요. 지금부터는 눌러서 흡수하세요." }
];

// 공통 단계
const BLOT = { text: "마른 키친타월로 얼룩을 꾹꾹 눌러 흡수해요. 문지르지 마세요.", needs: [] };
const SCRAPE = { text: "숟가락이나 카드 모서리로 위에 남은 덩어리를 살살 걷어내요.", needs: [] };
const COLD_BACK = { text: "얼룩 뒷면에서 찬물을 흘려 보내 바깥쪽으로 밀어내요.", needs: [] };
const DISH = { text: "주방세제를 한 방울 얹고 손가락으로 살살 두드려 5분 둬요.", needs: [] };
const DISH_RUB = { text: "주방세제를 한 방울 얹고 손가락으로 살살 비벼 5분 둬요.", needs: ["rub"] };
const OXY_SOAK = {
  text: "따뜻한 물에 산소계 표백제를 제품 설명대로 풀고 30분~1시간 담가요.",
  needs: ["oxy", "warm", "soak"]
};
const OXY_SOAK_COLD = {
  text: "찬물에 산소계 표백제를 제품 설명대로 풀고 1시간 담가요.",
  needs: ["oxy", "soak"]
};
const ENZYME_SOAK = {
  text: "찬물에 효소 세제(라벨에 '효소' 표시)를 풀어 30분 담가요.",
  needs: ["enzyme", "soak"]
};
const SUN = { text: "남은 얼룩이 있으면 햇볕에 말려요. 붉은·노란 색소가 옅어질 수 있어요.", needs: ["sun"] };
const WASH_CHECK = {
  text: "평소대로 세탁한 뒤, 건조기에 넣기 전에 얼룩이 빠졌는지 꼭 확인해요.",
  needs: [],
  final: true
};

window.STAINS = [
  {
    id: "kimchi",
    name: "김치·고춧가루 양념",
    group: "음식",
    icon: "🌶️",
    kind: "기름 + 붉은 색소",
    steps: [SCRAPE, COLD_BACK, DISH_RUB, OXY_SOAK, SUN, WASH_CHECK],
    avoid: ["뜨거운 물부터 붓기", "얼룩이 남은 채로 건조기 돌리기", "락스 쓰기 (유색 옷은 탈색)"],
    pro: "실크·울이거나 세 번 반복해도 주황빛이 그대로면 세탁소에 맡기세요."
  },
  {
    id: "coffee",
    name: "커피",
    group: "음료",
    icon: "☕",
    kind: "탄닌 색소 (우유가 들었다면 단백질도)",
    steps: [BLOT, COLD_BACK, DISH, OXY_SOAK, WASH_CHECK],
    avoid: ["라떼 얼룩에 뜨거운 물 쓰기 (우유 단백질이 굳어요)", "비누(고형 세탁비누)부터 문지르기"],
    pro: "흰 실크 셔츠라면 바로 세탁소에 맡기세요."
  },
  {
    id: "tea",
    name: "녹차·홍차",
    group: "음료",
    icon: "🍵",
    kind: "탄닌 색소",
    steps: [BLOT, COLD_BACK, DISH, OXY_SOAK, WASH_CHECK],
    avoid: ["비누(고형 세탁비누)부터 문지르기", "건조기"],
    pro: "드라이클리닝 전용이면 세탁소에 맡기세요."
  },
  {
    id: "wine",
    name: "레드와인",
    group: "음료",
    icon: "🍷",
    kind: "탄닌 + 안토시아닌 색소",
    steps: [BLOT, COLD_BACK, DISH, OXY_SOAK_COLD, WASH_CHECK],
    avoid: ["뜨거운 물", "세게 문지르기", "건조기"],
    pro: "넓게 쏟았거나 정장·코트라면 바로 세탁소에 맡기는 게 가장 확실해요."
  },
  {
    id: "juice",
    name: "과일 주스",
    group: "음료",
    icon: "🧃",
    kind: "과일 색소 + 당분",
    steps: [BLOT, COLD_BACK, DISH, OXY_SOAK, WASH_CHECK],
    avoid: ["뜨거운 물", "건조기"],
    pro: "색이 진한 포도·석류 주스가 실크에 묻었다면 세탁소에 맡기세요."
  },
  {
    id: "blood",
    name: "피",
    group: "몸",
    icon: "🩸",
    kind: "단백질",
    steps: [
      BLOT,
      { text: "반드시 찬물로, 얼룩 뒷면에서 흘려 헹궈요.", needs: [] },
      ENZYME_SOAK,
      { text: "남은 자국은 주방세제를 살살 비벼 다시 찬물로 헹궈요.", needs: ["rub"] },
      OXY_SOAK_COLD,
      WASH_CHECK
    ],
    avoid: ["뜨거운 물 (단백질이 익어서 고정돼요)", "건조기·다리미"],
    pro: "말라붙은 지 오래됐거나 매트리스·소파처럼 빨 수 없는 곳이면 전문 업체에 맡기세요."
  },
  {
    id: "sweat",
    name: "땀 (누런 겨드랑이·목둘레)",
    group: "몸",
    icon: "💧",
    kind: "땀 단백질 + 피지 + 데오도란트",
    steps: [
      { text: "누런 부분에 주방세제를 바르고 칫솔로 살살 문질러 10분 둬요.", needs: ["rub"] },
      ENZYME_SOAK,
      OXY_SOAK,
      WASH_CHECK
    ],
    avoid: ["락스 (땀 단백질과 반응해 더 누레질 수 있어요)", "뜨거운 다리미로 바로 다리기"],
    pro: "실크 블라우스·정장 셔츠라면 세탁소에 '땀 얼룩'이라고 말하고 맡기세요."
  },
  {
    id: "oil",
    name: "식용유·삼겹살 기름",
    group: "음식",
    icon: "🍳",
    kind: "기름",
    steps: [
      BLOT,
      { text: "베이킹소다나 전분 가루를 얼룩에 덮고 15분 기다렸다 털어내요.", needs: [] },
      DISH_RUB,
      { text: "라벨이 허락하는 가장 따뜻한 물로 헹궈요.", needs: ["warm"] },
      WASH_CHECK
    ],
    avoid: ["물부터 붓기 (기름이 넓게 번져요)", "얼룩이 남은 채로 건조기 (기름 자국이 고정돼요)"],
    pro: "가죽·스웨이드·실크라면 집에서 하지 말고 세탁소에 맡기세요."
  },
  {
    id: "lipstick",
    name: "립스틱",
    group: "화장품",
    icon: "💄",
    kind: "기름 + 색소",
    steps: [
      SCRAPE,
      { text: "얼룩 아래에 키친타월을 깔고, 주방세제를 얹어 위에서 두드려 색을 아래로 옮겨요.", needs: [] },
      { text: "남은 색은 소독용 에탄올을 묻힌 면봉으로 톡톡 두드려요.", needs: ["alcohol"] },
      COLD_BACK,
      WASH_CHECK
    ],
    avoid: ["문지르기 (색이 넓게 번져요)", "뜨거운 물"],
    pro: "흰 실크·울 니트라면 세탁소에 맡기세요."
  },
  {
    id: "foundation",
    name: "파운데이션·선크림",
    group: "화장품",
    icon: "🧴",
    kind: "기름 + 안료",
    steps: [
      BLOT,
      { text: "클렌징 오일 또는 주방세제를 얹고 손가락으로 두드려 5분 둬요.", needs: [] },
      COLD_BACK,
      OXY_SOAK,
      WASH_CHECK
    ],
    avoid: ["물티슈로 문지르기 (번져요)", "건조기"],
    pro: "셔츠 깃처럼 반복된 얼룩이 누렇게 굳었으면 세탁소에 맡기세요."
  },
  {
    id: "pen",
    name: "볼펜 잉크",
    group: "생활",
    icon: "🖊️",
    kind: "유성 잉크",
    steps: [
      { text: "얼룩 아래에 수건을 여러 번 접어 깔아요.", needs: [] },
      { text: "소독용 에탄올을 묻힌 면봉으로 톡톡 두드려 잉크를 아래 수건으로 옮겨요. 수건 위치를 바꿔가며 반복해요.", needs: ["alcohol"] },
      DISH,
      COLD_BACK,
      WASH_CHECK
    ],
    avoid: ["물부터 묻히기 (잉크가 번져요)", "문지르기"],
    pro: "알코올을 쓸 수 없는 소재거나 잉크가 넓게 퍼졌다면 세탁소에 맡기세요."
  },
  {
    id: "tomato",
    name: "토마토소스·케첩",
    group: "음식",
    icon: "🍅",
    kind: "기름 + 붉은 색소",
    steps: [SCRAPE, COLD_BACK, DISH_RUB, OXY_SOAK, SUN, WASH_CHECK],
    avoid: ["뜨거운 물", "건조기"],
    pro: "실크·울이면 세탁소에 맡기세요."
  },
  {
    id: "curry",
    name: "카레",
    group: "음식",
    icon: "🍛",
    kind: "기름 + 강황 색소",
    steps: [
      SCRAPE,
      COLD_BACK,
      DISH_RUB,
      { text: "세제가 닿아 얼룩이 붉게 변해도 정상이에요(강황 성질). 헹구면 다시 노래져요.", needs: [] },
      OXY_SOAK,
      { text: "남은 노란 자국은 햇볕에 말려요. 강황 색소는 햇빛에 잘 옅어져요.", needs: ["sun"] },
      WASH_CHECK
    ],
    avoid: ["뜨거운 물", "얼룩이 남은 채로 건조기"],
    pro: "흰 실크·울이면 세탁소에 맡기세요."
  },
  {
    id: "chocolate",
    name: "초콜릿",
    group: "음식",
    icon: "🍫",
    kind: "기름 + 단백질 + 색소",
    steps: [SCRAPE, COLD_BACK, DISH_RUB, ENZYME_SOAK, WASH_CHECK],
    avoid: ["뜨거운 물 (녹아서 더 스며들어요)", "건조기"],
    pro: "실크·울이면 세탁소에 맡기세요."
  },
  {
    id: "milk",
    name: "우유·아이스크림",
    group: "음료",
    icon: "🥛",
    kind: "단백질 + 지방",
    steps: [SCRAPE, COLD_BACK, ENZYME_SOAK, DISH, WASH_CHECK],
    avoid: ["뜨거운 물 (단백질이 굳어요)", "건조기"],
    pro: "울 니트라면 효소 세제를 쓰지 말고 세탁소에 맡기세요."
  },
  {
    id: "mud",
    name: "진흙",
    group: "생활",
    icon: "🟤",
    kind: "흙 입자",
    steps: [
      { text: "젖은 진흙은 건드리지 말고 완전히 마를 때까지 기다려요.", needs: [] },
      { text: "마르면 솔로 털어 흙 알갱이를 최대한 떼어내요.", needs: [] },
      DISH_RUB,
      COLD_BACK,
      WASH_CHECK
    ],
    avoid: ["젖은 상태에서 닦기 (섬유 속으로 밀려 들어가요)"],
    pro: "흰 바지에 붉은 황토가 깊게 뱄다면 세탁소에 맡기세요."
  },
  {
    id: "grass",
    name: "풀물 (잔디)",
    group: "생활",
    icon: "🌿",
    kind: "엽록소 색소",
    steps: [
      { text: "소독용 에탄올을 면봉에 묻혀 톡톡 두드려요.", needs: ["alcohol"] },
      ENZYME_SOAK,
      OXY_SOAK,
      WASH_CHECK
    ],
    avoid: ["뜨거운 물", "비누(고형 세탁비누)로 박박 문지르기"],
    pro: "유니폼처럼 넓게 밴 경우 세탁소 상담을 받아보세요."
  },
  {
    id: "rust",
    name: "녹물",
    group: "생활",
    icon: "🔩",
    kind: "산화철",
    steps: [
      { text: "레몬즙(또는 구연산 물)을 얼룩에 적시고 10분 둬요.", needs: ["acid"] },
      { text: "레몬즙을 적신 채로 햇볕에 30분 말려요.", needs: ["acid", "sun"] },
      COLD_BACK,
      WASH_CHECK
    ],
    avoid: ["락스 (녹 얼룩이 더 진해져요)", "산과 락스를 함께 쓰기 (유독 가스)"],
    pro: "유색 옷이거나 레몬즙을 쓸 수 없으면 시판 녹 제거제나 세탁소를 이용하세요."
  },
  {
    id: "gum",
    name: "껌",
    group: "생활",
    icon: "🫧",
    kind: "고무 + 당분",
    steps: [
      { text: "비닐에 얼음을 넣어 껌 위에 10분 올려 딱딱하게 굳혀요.", needs: ["freeze"] },
      { text: "굳은 껌을 카드 모서리로 톡 떼어내요.", needs: [] },
      DISH,
      COLD_BACK,
      WASH_CHECK
    ],
    avoid: ["말랑할 때 떼기 (더 늘어붙어요)", "다리미로 녹이기"],
    pro: "니트처럼 털이 긴 옷은 세탁소에 맡기세요."
  },
  {
    id: "mold",
    name: "곰팡이 (검은 점)",
    group: "생활",
    icon: "🦠",
    kind: "곰팡이",
    steps: [
      { text: "마스크를 쓰고 밖에서 마른 솔로 털어내요.", needs: [] },
      OXY_SOAK,
      { text: "빨고 나서 햇볕에 바짝 말려요.", needs: ["sun"] },
      WASH_CHECK
    ],
    avoid: ["실내에서 털기 (포자가 날려요)", "락스와 다른 세제 섞기 (유독 가스)", "덜 마른 채로 옷장에 넣기"],
    pro: "울·가죽·패딩이거나 넓게 번졌다면 세탁소에 맡기세요."
  }
];

// 검색 별칭 (선택 필드 aliases). 기존 id·필드는 그대로 두고, 사람들이 실제로 치는 말만 덧붙인다.
// 같은 성분(종류)의 얼룩만 묶는다. 처리법이 다를 수 있는 것은 넣지 않는다.
(function () {
  const ALIASES = {
    kimchi: ["김치", "고춧가루", "고추장", "떡볶이", "김칫국물", "양념", "김장", "짬뽕", "라면국물"],
    coffee: ["라떼", "카페라떼", "아메리카노", "커피믹스", "에스프레소", "카푸치노"],
    tea: ["녹차", "홍차", "보리차"],
    wine: ["와인", "포도주", "적포도주"],
    juice: ["주스", "쥬스", "오렌지주스", "포도주스", "과즙", "음료수"],
    blood: ["코피", "생리혈", "혈흔", "상처"],
    sweat: ["땀얼룩", "겨드랑이", "목때", "누런얼룩", "황변", "와이셔츠깃", "데오도란트"],
    oil: ["기름", "삼겹살", "고기기름", "튀김", "치킨", "식용유", "참기름", "들기름", "버터"],
    lipstick: ["립", "틴트", "립글로스"],
    foundation: ["선크림", "썬크림", "자외선차단제", "비비크림", "쿠션", "파데", "화장품"],
    pen: ["볼펜", "잉크", "볼펜똥", "펜"],
    tomato: ["케첩", "케찹", "토마토", "파스타소스", "피자소스"],
    curry: ["카레", "커리", "강황"],
    chocolate: ["초코", "초코렛", "코코아", "핫초코"],
    milk: ["우유", "아이스크림", "분유", "요거트", "생크림"],
    mud: ["흙", "진흙", "흙탕물", "황토"],
    grass: ["잔디", "풀", "풀물"],
    rust: ["녹", "쇠녹", "녹물"],
    gum: ["껌", "풍선껌"],
    mold: ["곰팡이", "검은점", "곰팡내"]
  };
  window.STAINS.forEach(function (s) {
    if (!Array.isArray(s.aliases)) s.aliases = ALIASES[s.id] || [];
  });
})();

// 30초 응급처치 화면에서 쓰는 공통 문장. 새 세탁 정보를 만들지 않고 위의 공통 단계 문장을 그대로 다시 쓴다.
window.FIRST_AID = {
  blot: BLOT.text,
  scrape: SCRAPE.text,
  coldBack: COLD_BACK.text,
  washCheck: WASH_CHECK.text
};
