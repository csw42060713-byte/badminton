/* ============================================================
 * labels.js — 공통 라벨 표 (Day 35 · bm-v1.221.0)
 *
 *   화면마다 따로 적던 상태·분류·필터 이름을 여기 한 곳에서 꺼내 씁니다.
 *   · 말머리 이름표(후기 → 경기 후기 등)와 설명 한 줄
 *   · 매칭 필터 이름(급수·지역·종목·성별)
 *   · 활동이 오래된 사람의 배지·안내 문구(휴식 중 하나로 통일 · N일 기준)
 *   · 비어 있을 때 쓰는 짧은 글자(미입력 · 급수 미입력)
 *   저장 값(예: 말머리 '후기', 필터 키 'level')은 바꾸지 않고 화면 글자만 모읍니다.
 * ============================================================ */
(function (root) {
  'use strict';
  var BM = root.BM = root.BM || {};

  /* 말머리 — 저장 값은 그대로, 화면에 보이는 이름표만 다릅니다. */
  var TOPIC = {
    '후기': '경기 후기',
    '용품': '용품',
    '체육관 후기': '🏟️ 체육관 후기',
    '번개 모임': '⚡ 번개'
  };

  /* 말머리 아래 한 줄 — '경기 후기'와 '용품'이 어떻게 다른지 그 자리에서 알려 줍니다 */
  var TOPIC_HINT = {
    '자유': '배드민턴 이야기 아무거나 한 줄',
    '후기': '오늘 친 경기 이야기',
    '용품': '써 본 라켓·스트링·그립 이야기 (광고 말고 후기만)',
    '체육관 후기': '바닥·조명·주차 같은 구장 정보',
    '게스트 모집': '게스트 모집 한마디 (비워 두어도 올라가요)',
    '번개 모임': '오늘 가볍게 칠 사람 구하기 · 시간·장소만 한 줄',
    '일지': '오늘 훈련 일지 공유'
  };

  /* 상태 배지 — 여러 화면이 같은 말을 쓰도록 한 곳에 둡니다. */
  var STATUS = {
    /* 2026-12-23 저녁 점검 ① — 같은 '14일 넘게 새 활동 없음' 상태가 기본 추천에선 '오래전',
     *  전체 선수 보기에선 '휴식 중'으로 달라 보였습니다. 매칭 배지는 이제 어느 목록에서나
     *  rest('휴식 중') 하나만 쓰고, quiet('오래전')는 활동 시각 표시(presence)에만 남겨 둡니다. */
    rest: '휴식 중',
    quiet: '오래전',
    closed: '마감',
    ended: '종료',
    open: '모집 중',
    activityNone: '활동 정보 없음'
  };

  /* 매칭 필터 이름 — 버튼·줄 이름·토스트가 모두 이 표를 읽습니다. */
  var FILTER = { level: '급수', region: '지역', discipline: '종목', gender: '성별' };
  var FILTER_KEYS = ['level', 'region', 'discipline', 'gender'];

  var L = BM.labels = {
    topic: TOPIC,
    topicHint: TOPIC_HINT,
    status: STATUS,
    filter: FILTER,
    filterKeys: FILTER_KEYS,
    all: '전체',
    missing: '미입력',
    gradeMissing: '급수 미입력',
    regionMissing: '지역 미입력',
    keptTitle: '친구 · 대화 중인 분',
    keptSub: '활동이 오래돼도 함께 보여요',
    keptNote: '친구·대화 중인 분은 활동이 오래돼도 함께 보여요',

    /* 말머리 이름표 — 표에 없으면 저장 값을 그대로 보여 줍니다. */
    topicOf: function (t) { return TOPIC[t] || t; },
    topicHintOf: function (t) { return TOPIC_HINT[t] || TOPIC_HINT['자유']; },
    filterOf: function (key) { return FILTER[key] || key; },

    /* 활동이 오래된 사람 — 기준 일수(D.INACTIVE_HIDE_DAYS)를 인자로 받아 문구를 한 곳에서 만듭니다. */
    restTitle: function (days) { return '최근 ' + days + '일 넘게 새 활동이 없어요'; },
    quietTitle: function (days) { return days + '일 넘게 새 활동이 없지만 친구·대화 중이라 함께 보여요'; },
    recentOnly: function (days) { return '최근 ' + days + '일 안에 활동한 분들만 보여 드려요'; },
    recentEmpty: function (days) { return '최근 ' + days + '일 안에 활동한 분들만 보여 드려요. 상대가 다시 활동하면 여기에 나타나요.'; },
    restHidden: function (n) { return '오래 쉬고 있는 ' + n + '명은 이름 옆에 휴식 중 표시가 붙어요'; },
    keptHidden: function (n) { return '쉬고 있는 ' + n + '명은 잠시 감춰 뒀어요'; }
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
