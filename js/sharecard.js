/* ============================================================
 * sharecard.js — 인스타 공유 카드 (오늘 운동 · 대회 인증) (bm-v1.71.0)
 *
 *  · 사진은 폰 안에서만 합성되고 서버로 보내지 않습니다
 *    (파일 선택 → 캔버스 → 저장·공유). 업로드 없음.
 *  · 인스타 비율 2종 — 피드 4:5(1080×1350) · 스토리 9:16(1080×1920).
 *    스토리는 위·아래 220px를 비워 프로필·답장창에 글씨가 가리지 않습니다.
 *  · 시트는 '3초 완성' 순서 (bm-v1.63.0 · 2026-12-15 아침 점검으로 다듬음) — 탭 → 한 줄 안내 → 미리보기 →
 *    📷 사진 넣기(+ 기본 배경 4종) → 카드 문구(입력칸 · 프리셋 5종 · 내 문구) → 스매시 카드·버스트 영상 →
 *    디자인·비율·사진 밝기 → 접기(색 · 내용) → 저장.
 *    저장 버튼은 시트 아래에 붙어 있어 스크롤을 되돌리지 않아도 됩니다.
 *  · 기본 배경 4종 (bm-v1.71.0 — 사진 없이 1탭)
 *      야경 코트 · 노을 체육관 · 다크 스튜디오 — assets/share-bg/ 의 1080×1350 실사 JPEG.
 *        시트를 열면 첫 배경이 자동으로 깔려 사진이 없어도 바로 화보 같은 카드가 됩니다.
 *        아직 로드 전·오프라인이면 예전 캔버스 아트(fallback)를 그려 절대 비지 않습니다.
 *      민턴 그라데이션 — 캔버스 그라데이션 1종.
 *  · 디자인 4종 (사람이 찍어 올린 카드처럼)
 *      매거진 — 사진 풀블리드. 아주 큰 숫자 1개 + 얇은 가로선 1개 + 짧은 한 줄 +
 *               맨 아래 날짜·장소. 그 위 작은 워드마크 하나. 박스·테두리·도장 없음.
 *      영수증 — (v1.71 신규) '오늘의 민턴 영수증'. 아래를 톱니로 찢은 크림 종이에
 *               날짜·운동시간·체육관·경기·컨디션 줄, TOTAL 큰 숫자, 바코드, 한 줄 코멘트.
 *      필름   — 따뜻한 오프화이트(#F7F5F0) 여백 프레임 안에 사진, 아래 여백에
 *               제목 → 모노 날짜·체육관 → 스탯 → 한 줄.
 *      스티커 — 배경 투명 PNG. 얇은 글씨 + 큰 숫자 + 셔틀콕 라인 아이콘만.
 *      (v1.67의 '글래스'는 칸에서 빠졌지만 레거시 값 보호용으로 그리는 방법은 남깁니다.)
 *  · 꾸밈 배지 (bm-v1.71.0) — 도장·자랑 배지·WIN 스탬프는 기본으로 그리지 않고,
 *    시트의 '꾸밈 배지'를 켰을 때만 마지막에 얹습니다(영수증 종이에는 얹지 않음).
 *  · 색은 5종(나이트·코트 블루·선셋·사쿠라·챔피언 골드)에서 포인트 1색만 씁니다.
 *  · 사진 밝기 3단계(원본·살짝 어둡게·감성 어둡게)로 밝은 체육관 사진에서도 글씨가 살아납니다.
 *  · 문구는 프리셋 5종(셔틀릭스 · 오늘도, 배드민턴 · 민턴기록 · 민턴성장기 · COURT TIME)에서
 *    한 번에 고르거나 '직접 쓰기'로 24자까지 씁니다. 고른 문구는 매거진 · 필름 · 스티커
 *    세 디자인 모두에 제목 줄로 들어가고, 마지막에 고른 디자인·비율·색·문구는
 *    이 기기(localStorage)에 가볍게 기억해 다음에 또 고르지 않아도 됩니다.
 *  · 문구·숫자 계산은 순수 함수(model*)로 두고, 그리기는 DOM 캔버스에서만 합니다
 *    (node 테스트에서는 문구 + 가짜 2D 컨텍스트로 그리기 호출을 확인합니다).
 *  · 사진 구도 (bm-v1.66.0) — 미리보기 사진을 손가락으로 끌어 위치를 옮기고
 *    −·+·슬라이더로 1.0×~2.5× 확대합니다(원래대로 한 번에 복구). 고른 값은
 *    화면뿐 아니라 저장 PNG(1080×1350 · 1080×1920)에 같은 비율·위치로 그려집니다.
 *    사진을 바꾸거나 빼면 기본값(가운데 · 1.0×)으로 돌아갑니다.
 *  · 글씨 위치 3단 (bm-v1.66.0) — 아래 · 가운데 · 위. 사진 속 인물·메달을 글씨가
 *    가리지 않도록 스크림과 글씨 묶음을 통째로 옮깁니다(기본은 기존과 같은 '아래').
 *  · bm-v1.67.0 — 승우 님 피드백("사진 넣으면 자동으로 이쁘게", "메달 색깔별 임팩트",
 *    "누구 이기면 도발 멘트") 반영:
 *      - 사진 필터 5종(자동 감성 · 필름 · 선명 · 흑백 · 원본). 사진을 넣으면 자동 감성이
 *        기본으로 붙고, 과한 검은 스크림을 크게 줄여 글씨 뒤 그림자 + 은은한 국소 비네트로
 *        사진 본연의 색을 살립니다.
 *      - 디자인 '글래스' 추가(4종) — 스트라바·러닝 앱 감성의 프로스트 유리 배지.
 *      - 대회 입상(우승·준우승·3위·출전)을 고르면 금·은·동·코트 라임 포인트 색, 광택,
 *        '1ST PLACE · GOLD' 메달 스탬프가 자동으로 바뀝니다(무료).
 *      - 도발·자랑 멘트 프리셋 6종 + 라이벌 이름이 들어간 맞춤 도발 멘트 1탭.
 *      - 숫자 숨기기(무드) — 땀샷·라켓샷 위에 날짜·체육관·짧은 한 줄만.
 *      - 자랑 하이라이트(오늘 전승 · 이번 달 N시간 · N일 연속)와 파트너·라이벌
 *        전적 한 줄("지호랑 콤비 3승 1패", "지호 상대 4연승") 자동/1탭.
 * ============================================================ */
(function (root) {
  'use strict';
  var BM = root.BM = root.BM || {};
  var U = BM.util;
  function dom() { return BM.domain; }

  var W = 1080, H = 1350;          /* 기본 = 피드 4:5 */
  var SAFE = 220;                  /* 스토리 위·아래 안전 여백(px) */
  var FONT = '"Pretendard","Noto Sans KR","Noto Sans CJK KR","Apple SD Gothic Neo",Roboto,"Malgun Gothic",system-ui,sans-serif';
  var MONO = '"SF Mono","JetBrains Mono","Roboto Mono",ui-monospace,SFMono-Regular,Menlo,"Noto Sans Mono","Nanum Gothic Coding",monospace';

  var MODES = [
    { id: 'today', name: '오늘 운동', note: '셔틀릭스 · 운동 기록' },
    { id: 'comp', name: '대회 인증', note: '메달 · 상장 사진 위에' }
  ];

  var RESULTS = ['우승', '준우승', '3위', '출전'];

  /* ---------- 카드 문구 프리셋 (bm-v1.61.0) ----------
   * 실제 배드민턴 동호인·선수 인스타 게시물에서 가장 많이 쓰는 짧은 문구만 골랐습니다.
   * '직접 쓰기'는 입력칸에 포커스만 옮기고, 타이핑한 문구가 그대로 카드에 들어갑니다. */
  var PHRASES = [
    { id: 'mintern', text: '셔틀릭스', note: '앱 이름으로' },
    { id: 'today', text: '오늘도, 배드민턴', note: '오늘 하루도' },
    { id: 'record', text: '민턴기록', note: '숫자로 남기기' },
    { id: 'growth', text: '민턴성장기', note: '느는 중' },
    { id: 'court', text: 'COURT TIME', note: '코트 위에서' }
  ];
  /* ---------- 대회 인증용 카드 문구 프리셋 (2026-12-21 12:00 점검) ----------
   * 대회 인증 탭에서도 '오늘 운동'용 프리셋(민턴기록·민턴성장기 …)이 그대로 남아
   * '우승 인증' 같은 대회 문구를 직접 쳐야 했습니다. 대회 탭에서는 대회 기록에 맞는
   * 문구만 따로 보여 주고, 기본 제목도 첫 대회 프리셋에서 시작합니다. */
  var PHRASES_COMP = [
    { id: 'win', text: '우승 인증', note: '우승 메달과 함께' },
    { id: 'award', text: '입상 기념', note: '입상한 순간을 남기기' },
    { id: 'finish', text: '대회 완주', note: '끝까지 코트에서' },
    { id: 'debut', text: '첫 대회 도전', note: '첫 무대를 기념' },
    { id: 'duo', text: '함께 뛴 대회', note: '파트너와 한 팀으로' }
  ];
  var PHRASE_MAX = 24;
  var DEFAULT_PHRASE = PHRASES[0].text;
  var DEFAULT_PHRASE_COMP = PHRASES_COMP[0].text;

  function phrasesFor(mode) { return mode === 'comp' ? PHRASES_COMP : PHRASES; }
  function defaultPhraseFor(mode) { return mode === 'comp' ? DEFAULT_PHRASE_COMP : DEFAULT_PHRASE; }

  /* 숫자 표시 옆 한 줄 설명 — 오늘은 운동 기록(시간·승패), 대회 인증은 대회 성적·종목 기준 */
  function numsHintText(mode, id) {
    var hide = numModeById(id).id === 'hide';
    if (mode === 'comp') return hide ? '사진·대회명·한 줄만' : '성적·종목까지';
    return hide ? '사진·날짜·한 줄만' : '시간·승패까지';
  }
  function numsNoteText(mode, id) {
    var n = numModeById(id);
    if (mode === 'comp' && n.id === 'show') return '성적·종목';
    return n.note;
  }
  /* 2026-12-24 06:00 점검 — 디자인 버튼 부제도 탭에 맞게: 대회 인증의 영수증은 카드에
   * '대회 인증 영수증'이라고 찍히는데 버튼 부제만 '오늘의 민턴 영수증'으로 남아 있었어요. */
  function designNoteText(mode, id) {
    if (mode === 'comp' && id === 'receipt') return '오늘의 대회 영수증';
    /* 2026-12-26 점심 점검 ② — 대회 인증의 매거진 카드는 큰 숫자가 아니라 대회명·성적이 주인공입니다.
     * 버튼 부제만 '사진 꽉 차게 · 큰 숫자'로 남아 대회 맥락과 어긋났습니다 → 대회 문구로. */
    if (mode === 'comp' && id === 'magazine') return '성적 크게 · 매거진 표지';
    var d = designById(id);
    return d ? d.note : '';
  }

  /* ---------- 스매시 카드 기본 색 (bm-v1.186.0) ---------- */
  var LIME_S = '#c6f24e', GOLD_S = '#f2c14e', INK_S = '#f7ffdf';

  /* ---------- 내 문구 여러 개 · 글씨 크기 4단 (bm-v1.186.0) ----------
   *  승우 님 (12/14): "직접 글을써서 넣을수도있게 여러개 만들면 좋을거 같아 글씨 크기 조정도 가능하고"
   *  · 첫 줄은 예전 '카드 문구' 그대로입니다 — 프리셋·직접 쓰기·도발 칩이 이 줄을 고칩니다.
   *  · [+ 문구 추가]로 3줄까지 더해 모두 4줄. 스매시 임팩트 카드와 버스트 영상에서는
   *    임팩트 중심에서 사방으로 퍼지고, 다른 디자인에서는 제목 줄에 이어 붙습니다.
   *  · 줄마다 크기 4단(작게·보통·크게·특대) — 고른 크기가 카드 글씨 크기가 됩니다. */
  var MAX_LINES = 4;
  var LINE_SIZES = [
    { id: 1, name: '작게', note: '곁들임', k: 0.66 },
    { id: 2, name: '보통', note: '기본', k: 0.86 },
    { id: 3, name: '크게', note: '눈에 띄게', k: 1.08 },
    { id: 4, name: '특대', note: '주인공처럼', k: 1.36 }
  ];
  var DEFAULT_LINE_SIZE = 3;

  function lineSizeById(id) {
    var v = Math.round(Number(id));
    for (var i = 0; i < LINE_SIZES.length; i++) if (LINE_SIZES[i].id === v) return LINE_SIZES[i];
    return LINE_SIZES[DEFAULT_LINE_SIZE - 1];
  }
  function sizeK(id) { return lineSizeById(id).k; }

  /* 저장된 '내 문구' 줄들 — 깨진 값·옛 값도 안전하게 (추가한 줄만 담습니다) */
  function linesOf(prefs) {
    var src = (prefs && prefs.lines) || null;
    var out = [];
    if (src && src.length) {
      for (var i = 0; i < src.length && out.length < MAX_LINES - 1; i++) {
        var it = src[i] || {};
        var text = phraseText(it.t != null ? it.t : it.text);
        if (!text) continue;
        out.push({ text: text, size: lineSizeById(it.s != null ? it.s : it.size).id });
      }
    }
    return out;
  }

  /* ---------- 비율 2종 (인스타) ---------- */
  var RATIOS = [
    { id: 'feed', name: '피드 4:5', note: '1080×1350', w: 1080, h: 1350, safe: 0 },
    { id: 'story', name: '스토리 9:16', note: '1080×1920 · 위아래 비움', w: 1080, h: 1920, safe: SAFE }
  ];

  /* ---------- 디자인(레이아웃) 4종 (bm-v1.71.0 — 영수증 추가) ----------
   *  매거진 — 풀블리드 사진 + 잡지 표지 타이포 (기본)
   *  영수증 — '오늘의 민턴 영수증' 종이 카드 (요즘 인스타에서 도는 그 모양)
   *  필름   — 폴라로이드 여백 + 모노 캡션
   *  스티커 — 배경 투명 PNG, 스토리에 얹기 */
  var DESIGNS = [
    { id: 'magazine', name: '매거진', note: '사진 꽉 차게 · 큰 숫자' },
    { id: 'receipt', name: '영수증', note: '오늘의 민턴 영수증' },
    { id: 'film', name: '필름', note: '폴라로이드 · 여백' },
    { id: 'sticker', name: '스티커', note: '투명 · 스토리에 붙이기' }
  ];
  /* v1.67 글래스는 칸에서 빠졌지만, 그리는 방법은 남겨 둡니다(레거시 값 보호). */
  var LEGACY_DESIGNS = [
    { id: 'glass',
      name: '글래스', note: '유리 배지 · 스트라바 감성' },
    /* bm-v1.80.0 — '스매시 임팩트'는 저장 직후 공유 흐름의 전용 템플릿입니다.
     * 디자인 칸(4개)은 그대로 두고, 공유 시트의 스매시 배너에서 켜고 끕니다. */
    { id: 'smash',
      name: '스매시 임팩트', note: '내 라켓이 터지며 오늘 운동이 퍼지는 카드' }
  ];
  var SMASH_DESIGN = 'smash';
  /* bm-v1.124.0 — 출시 전 축소 정리(기획 제안 ②)
   *  디자인 칸은 핵심 3종(사진형 매거진 · 영수증 · 스티커)만 바로 보이고,
   *  필름은 '세부 옵션' 접기 안으로 내립니다. DESIGNS 배열 자체는 그대로라
   *  예전에 고른 값·저장/그리기 함수는 하나도 깨지지 않습니다. */
  var CORE_DESIGNS = ['magazine', 'receipt', 'sticker'];

  /* ---------- 사진 필터 5종 (bm-v1.67.0) ----------
   * 사진을 넣으면 '자동 감성'이 기본으로 붙어 색·밝기가 살아납니다.
   *   css    — ctx.filter로 한 번에 거는 보정(지원하는 브라우저)
   *   layers — 합성 레이어. 필터를 못 쓰는 환경(구형·헤드리스 일부)에서도 같은 느낌.
   *   vignette — 사진 가장자리만 살짝 눌러 주는 정도(가운데는 그대로).
   * '원본'은 아무 보정도 하지 않습니다. */
  var PHOTO_FILTERS = [
    { id: 'auto', name: '자동 감성', note: '사진 넣으면 자동',
      css: 'saturate(1.12) contrast(1.04) brightness(1.05)',
      layers: [
        { op: 'soft-light', color: 'rgba(255,196,138,0.20)' },
        { op: 'screen', color: 'rgba(255,246,232,0.05)' }
      ],
      vignette: 0.16 },
    { id: 'film', name: '필름', note: '따뜻한 필름 톤',
      css: 'sepia(0.22) saturate(0.92) contrast(1.05) brightness(1.03)',
      layers: [
        { op: 'soft-light', color: 'rgba(226,170,104,0.26)' },
        { op: 'screen', color: 'rgba(255,232,196,0.06)' }
      ],
      vignette: 0.22 },
    { id: 'vivid', name: '선명', note: '색·대비 쨍하게',
      css: 'saturate(1.28) contrast(1.12) brightness(1.02)',
      layers: [{ op: 'overlay', color: 'rgba(140,160,255,0.07)' }],
      vignette: 0.10 },
    { id: 'mono', name: '흑백', note: '흑백 감성',
      css: 'grayscale(1) contrast(1.08) brightness(1.03)',
      layers: [], vignette: 0.20, mono: true },
    { id: 'original', name: '원본', note: '보정 없이', css: '', layers: [], vignette: 0 }
  ];

  function filterById(id) {
    for (var i = 0; i < PHOTO_FILTERS.length; i++) if (PHOTO_FILTERS[i].id === id) return PHOTO_FILTERS[i];
    return PHOTO_FILTERS[0];
  }

  /* ---------- 대회 메달 임팩트 (bm-v1.67.0) ----------
   * 입상 결과를 고르면 카드 포인트 색·광택·스탬프가 그 메달 색으로 자동으로 바뀝니다.
   * (유료 챔피언 프레임은 그대로 — 메달 임팩트는 누구나 쓰는 무료 핵심 매력입니다.) */
  var MEDALS = [
    { id: '우승', key: 'gold', name: '금메달',
      accent: '#FFD700', deep: '#D4AF37', ink: '#2a1f04',
      glow: 'rgba(255,215,0,0.34)', sparkle: 'rgba(255,236,170,0.92)',
      stamp: '1ST PLACE · GOLD', mark: '1' },
    { id: '준우승', key: 'silver', name: '은메달',
      accent: '#E2E8F0', deep: '#94A3B8', ink: '#141a22',
      glow: 'rgba(226,232,240,0.30)', sparkle: 'rgba(255,255,255,0.9)',
      stamp: '2ND PLACE · SILVER', mark: '2' },
    { id: '3위', key: 'bronze', name: '동메달',
      accent: '#E08E55', deep: '#B87333', ink: '#2b1608',
      glow: 'rgba(224,142,85,0.32)', sparkle: 'rgba(255,214,178,0.9)',
      stamp: '3RD PLACE · BRONZE', mark: '3' },
    { id: '출전', key: 'challenger', name: '출전',
      accent: '#A3E635', deep: '#65A30D', ink: '#12200a',
      glow: 'rgba(163,230,53,0.30)', sparkle: 'rgba(214,255,150,0.85)',
      stamp: 'CHALLENGER', mark: '' }
  ];

  function medalOf(result) {
    for (var i = 0; i < MEDALS.length; i++) if (MEDALS[i].id === result) return MEDALS[i];
    return MEDALS[3];
  }

  /* ---------- 승부 도발 · 자랑 멘트 (bm-v1.67.0) ----------
   * 승우 님 아이디어: "누구 이기면 도발멘트 같은것도 괜찮을거 같아"
   * 짧고 코트에서 바로 쓰는 말만 골랐습니다(카드 한 줄 24자). */
  var TAUNTS = [
    { id: 'taunt1', text: '오늘도 한 수 배워 가세요 🏸' },
    { id: 'taunt2', text: '연습 더 하고 오세요 😤' },
    { id: 'taunt3', text: '우리 콤비 못 뚫지' },
    { id: 'taunt4', text: '오늘 코트 지배함' },
    { id: 'taunt5', text: '다음엔 봐줄게요 ㅋㅋ' },
    { id: 'taunt6', text: '전승 퇴근합니다' }
  ];
  var TAUNT_MAX = 24;

  function tauntById(id) {
    for (var i = 0; i < TAUNTS.length; i++) if (TAUNTS[i].id === id) return TAUNTS[i];
    return null;
  }

  function isTauntPhrase(text) {
    var s = phraseText(text);
    for (var i = 0; i < TAUNTS.length; i++) if (TAUNTS[i].text === s) return true;
    return false;
  }

  /* 숫자 표시 — '숫자를 숨기고 사진·날짜·한 줄만' (bm-v1.67.0)
   * 땀샷·라켓샷처럼 사진이 주인공인 카드는 숫자를 빼야 인스타 감성이 삽니다. */
  var NUM_MODES = [
    { id: 'show', name: '숫자 보이기', note: '운동 시간·승패' },
    { id: 'hide', name: '숫자 숨기기', note: '감성만' }
  ];

  function numModeById(id) { return id === 'hide' ? NUM_MODES[1] : NUM_MODES[0]; }

  /* ---------- 사진 밝기 3단계 ---------- */
  var SHADES = [
    { id: 'original', name: '원본', note: '사진 그대로', dim: 0 },
    { id: 'soft', name: '살짝 어둡게', note: '글씨 또렷하게', dim: 0.26 },
    { id: 'deep', name: '감성 어둡게', note: '필름 톤', dim: 0.46 }
  ];

  /* ---------- 글씨 위치 3단 (bm-v1.66.0) ----------
   * 사진 속 인물·메달을 글씨가 가리지 않게, 스크림과 글씨 묶음을 통째로 옮깁니다.
   * 기본값은 예전과 똑같은 '아래'라서 이미 만들던 카드는 모양이 바뀌지 않습니다. */
  var TEXT_POS = [
    { id: 'bottom', name: '아래', note: '사진 아래쪽' },
    { id: 'middle', name: '가운데', note: '사진 한가운데' },
    { id: 'top', name: '위', note: '사진 위쪽' }
  ];

  function textPosById(id) {
    for (var i = 0; i < TEXT_POS.length; i++) if (TEXT_POS[i].id === id) return TEXT_POS[i];
    return TEXT_POS[0];
  }

  /* ---------- 사진 구도 — 위치 이동 · 확대 (bm-v1.66.0) ----------
   * photoX · photoY 는 남은 여백 대비 −1~1 비율(0 = 가운데), photoZoom 은 1.0~2.5배입니다.
   * 확대하면 사진이 프레임보다 커지고, 그 넘친 만큼만 끌어서 옮길 수 있습니다
   * (인스타 편집기와 같은 감각 — 1.0배에서는 넘친 곳이 없어 끌어도 움직이지 않습니다). */
  var ZOOM_MIN = 1;
  var ZOOM_MAX = 2.5;
  var ZOOM_STEP = 0.05;

  function clampNum(v, lo, hi) {
    v = Number(v);
    if (!isFinite(v)) v = lo;
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function zoomOf(v) { return clampNum(v, ZOOM_MIN, ZOOM_MAX); }

  function photoViewOf(spec) {
    return {
      x: clampNum(spec && spec.photoX, -1, 1),
      y: clampNum(spec && spec.photoY, -1, 1),
      zoom: zoomOf(spec && spec.photoZoom)
    };
  }

  /* 확대·이동을 반영한 사진이 놓이는 자리(캔버스 px) — 그리기와 끌기가 같은 계산을 씁니다 */
  function coverBox(img, x, y, w, h, view) {
    var iw = (img && img.width) || w, ih = (img && img.height) || h;
    var v = view || { x: 0, y: 0, zoom: 1 };
    var zoom = zoomOf(v.zoom);
    var base = Math.max(w / iw, h / ih) * zoom;
    var dw = iw * base, dh = ih * base;
    var maxX = Math.max(0, (dw - w) / 2), maxY = Math.max(0, (dh - h) / 2);
    return {
      left: x + (w - dw) / 2 + clampNum(v.x, -1, 1) * maxX,
      top: y + (h - dh) / 2 + clampNum(v.y, -1, 1) * maxY,
      w: dw, h: dh, maxX: maxX, maxY: maxY, zoom: zoom
    };
  }

  /* 사진이 실제로 그려지는 틀 — 디자인마다 다릅니다(매거진은 카드 전체, 필름은 인화지 안) */
  function photoFrameOf(spec) {
    var F = frameOf(spec || {});
    if (designById(spec && spec.design).id === 'film') return filmBox(F);
    return { x: 0, y: 0, w: F.W, h: F.H };
  }

  /* 끌기 — 화면에서 움직인 px을 사진 위치 비율로 바꿉니다.
   * 프레임보다 넘친 만큼(maxX·maxY)만 움직이고, 넘칠 곳이 없으면 그대로입니다. */
  function movePhotoBy(canvas, spec, dxCss, dyCss) {
    var photo = photoOf(spec);
    if (!photo || !canvas) return null;
    var rect = canvas.getBoundingClientRect ? canvas.getBoundingClientRect() : null;
    var k = (rect && rect.width) ? (canvas.width / rect.width) : 1;
    var box = photoFrameOf(spec);
    var view = photoViewOf(spec);
    var m = coverBox(photo, box.x, box.y, box.w, box.h, view);
    var nx = view.x, ny = view.y;
    if (m.maxX > 0 && dxCss) nx = clampNum(view.x + (dxCss * k) / m.maxX, -1, 1);
    if (m.maxY > 0 && dyCss) ny = clampNum(view.y + (dyCss * k) / m.maxY, -1, 1);
    return { x: nx, y: ny, moved: (nx !== view.x || ny !== view.y) };
  }

  /* ---------- 대회 카드 프레임 (bm-v1.64.0) ----------
   * 기본은 프레임 없음(무료). 대회 인증 카드에만 '챔피언 월계관/골드 프레임'을
   * 하트 2개로 한 번 열면 계속 씁니다(소유 기록은 꾸미기구매 target='card:champ').
   * 디자인·색·비율·문구는 그대로 무료라 바이럴을 막지 않습니다. */
  var FRAMES = [
    { id: 'none', label: '기본', hint: '프레임 없음', price: 0, deco: '' },
    { id: 'champ', label: '챔피언 골드', hint: '월계관 · 메탈릭 골드', price: 2, deco: 'card:champ' }
  ];

  function frameOptionById(id) {
    for (var i = 0; i < FRAMES.length; i++) if (FRAMES[i].id === id) return FRAMES[i];
    return FRAMES[0];
  }

  function frameDeco(id) {
    var f = frameOptionById(id);
    return f ? f.deco : '';
  }

  /* 이 기기 사용자가 챔피언 프레임을 열어 두었는지 */
  function ownsFrame(ctx, id) {
    var deco = frameDeco(id);
    if (!deco) return true;                 /* 기본 프레임은 늘 무료 */
    var st = ctx && ctx.store ? ctx.store.state : {};
    var me = st && st.me;
    var idx = st && st.idx;
    if (!me || !me.key || !idx || !BM.domain || !BM.domain.ownsDeco) return false;
    var streak = st.data && st.data.hearts ? (st.data.hearts.checkinStreak || 0) : 0;
    return BM.domain.ownsDeco(idx, me.key, deco, streak);
  }

  /* ---------- 색 5종 (포인트 1색) ----------
   * accent — 강조 글씨·단위·스탬프 / onAccent — 강조 바탕 위 글씨
   * bg     — 사진이 없을 때의 메쉬 그라데이션 바탕 / glow·glow2 — 그 위 은은한 빛
   * text·muted·soft — 사진 없이 만든 카드의 글씨
   * scrim  — 사진 아래를 어둡게 스며들게 하는 색(RGB) */
  var PALETTES = [
    { id: 'night', name: '나이트', note: '딥 그린 · 네온 라임',
      bg: ['#0d1a15', '#08120e', '#040a08'],
      glow: 'rgba(198,242,78,0.20)', glow2: 'rgba(67,223,160,0.10)',
      accent: '#c6f24e', onAccent: '#0a1410',
      text: '#f4f8f5', muted: 'rgba(168,186,175,0.92)', soft: 'rgba(255,255,255,0.86)',
      hair: 'rgba(255,255,255,0.16)', scrim: [4, 9, 7] },
    { id: 'court', name: '코트 블루', note: '코트 블루 · 스카이',
      bg: ['#0b2a45', '#07182b', '#030c17'],
      glow: 'rgba(122,214,255,0.22)', glow2: 'rgba(255,255,255,0.08)',
      accent: '#7ad6ff', onAccent: '#04182b',
      text: '#f5fbff', muted: 'rgba(186,214,232,0.92)', soft: 'rgba(255,255,255,0.9)',
      hair: 'rgba(255,255,255,0.2)', scrim: [3, 12, 22] },
    { id: 'sunset', name: '선셋', note: '버건디 · 웜 코랄',
      bg: ['#3a1119', '#1f080e', '#0b0204'],
      glow: 'rgba(255,122,89,0.24)', glow2: 'rgba(255,178,122,0.10)',
      accent: '#ff7a59', onAccent: '#2a0806',
      text: '#fff6f2', muted: 'rgba(232,196,184,0.92)', soft: 'rgba(255,255,255,0.9)',
      hair: 'rgba(255,255,255,0.2)', scrim: [16, 5, 7] },
    { id: 'sakura', name: '사쿠라', note: '로즈 · 마젠타',
      bg: ['#39122c', '#210b19', '#0f040b'],
      glow: 'rgba(255,143,199,0.24)', glow2: 'rgba(255,255,255,0.10)',
      accent: '#ff8fc7', onAccent: '#2a0a18',
      text: '#fff5fa', muted: 'rgba(236,200,220,0.92)', soft: 'rgba(255,255,255,0.9)',
      hair: 'rgba(255,255,255,0.2)', scrim: [18, 5, 12] },
    { id: 'gold', name: '챔피언 골드', note: '딥 블랙 · 메탈릭 골드',
      bg: ['#19150a', '#0c0a06', '#040403'],
      glow: 'rgba(232,194,106,0.26)', glow2: 'rgba(255,236,180,0.10)',
      accent: '#e8c26a', onAccent: '#17130a',
      text: '#fff9ec', muted: 'rgba(226,208,170,0.92)', soft: 'rgba(255,255,255,0.9)',
      hair: 'rgba(232,194,106,0.28)', scrim: [7, 6, 4] }
  ];

  /* 필름(종이) 카드의 잉크 — 색 3개 이하: 종이 · 잉크 · 포인트 */
  var PAPER = { bg0: '#FAF8F3', bg1: '#F7F5F0', bg2: '#EFEAE0', ink: '#1D1B18', ink2: '#6E685D', ink3: 'rgba(29,27,24,0.42)' };

  /* ---------- 기본 배경 4종 (bm-v1.71.0 — 고화질 실사 사진 3종 + 그라데이션 1종) ----------
   * 사진을 고르지 않아도 1탭으로 인스타 화보 같은 카드가 나옵니다.
   *   nightcourt     야경 코트     — 어두운 코트 위 라켓·셔틀콕 그림자 (실사 사진)
   *   sunsetshuttle  노을 체육관   — 노을 빛이 드는 체육관, 네트 위 셔틀콕 (실사 사진)
   *   darkstudio     다크 스튜디오 — 무채색 스튜디오의 라켓과 셔틀콕 (실사 사진)
   *   mintmesh       민턴 그라데이션 — 딥 네이비 · 민트 글로우 (캔버스)
   * 실사 사진은 assets/share-bg/ 에 1080×1350 JPEG(quality 88)로 넣어 두었고,
   * 카드를 열 때 한 번만 내려받아 브라우저·서비스워커 캐시에 남습니다.
   *   src      — 사진 경로(없으면 캔버스 배경)
   *   fallback — 사진이 아직 안 왔거나 오프라인일 때 그릴 예전 캔버스 아트
   *   tone     — 사진 위에 얹는 아주 옅은 어둡기(밝은 사진일수록 조금 더)
   * 내 갤러리 사진을 고르면 사진이 우선하고(배경은 비워짐), 스티커는 투명이 우선입니다. */
  var BGS = [
    { id: 'nightcourt',
      name: '야경 코트', note: '어두운 코트 · 라켓 그림자',
      src: 'assets/share-bg/night-court.jpg', fallback: 'courtnight', tone: 0.10 },
    { id: 'sunsetshuttle',
      name: '노을 체육관', note: '노을 빛 · 네트 위 셔틀콕',
      src: 'assets/share-bg/sunset-shuttle.jpg', fallback: 'sunsetcourt', tone: 0.26 },
    { id: 'darkstudio',
      name: '다크 스튜디오', note: '무채색 스튜디오 · 라켓',
      src: 'assets/share-bg/minimal-studio.jpg', fallback: 'shuttlelight', tone: 0.16 },
    { id: 'mintmesh',
      name: '민턴 그라데이션', note: '딥 네이비 · 민트 글로우',
      src: '', fallback: 'mintmesh', tone: 0 }
  ];

  /* 실사 배경 사진 — 한 번 받아 두고 계속 씁니다(폰 안 메모리).
   * 로드가 끝나면 열려 있는 카드만 다시 그려, 처음 열 때 잠깐 보이던
   * fallback 그림이 사진으로 바뀝니다. 서버로 보내는 값은 없습니다. */
  var BG_IMAGES = {};     /* id → Image */
  var BG_LOADING = {};    /* id → true (받는 중) */
  var BG_REPAINT = null;  /* 열린 시트의 다시 그리기 함수 */

  function canLoadImages() {
    return typeof Image !== 'undefined' && typeof document !== 'undefined' && !!document.createElement;
  }

  function bgImageOf(id) {
    var img = BG_IMAGES[id];
    return (img && img.width) ? img : null;
  }

  /* 배경 사진을 받아 둡니다. 다 받으면 done(true), 이미 다 있으면 done(false) */
  function preloadBgs(done) {
    if (!canLoadImages()) { if (typeof done === 'function') done(false); return; }
    var fresh = 0;
    BGS.forEach(function (b) {
      if (!b.src || BG_IMAGES[b.id] || BG_LOADING[b.id]) return;
      fresh++;
      BG_LOADING[b.id] = true;
      var img = new Image();
      img.onload = function () {
        BG_IMAGES[b.id] = img;
        BG_LOADING[b.id] = false;
        if (BG_REPAINT) BG_REPAINT(b.id);
      };
      img.onerror = function () { BG_LOADING[b.id] = false; };
      img.src = b.src;
    });
    if (typeof done === 'function') done(fresh > 0);
  }

  /* 배경 사진이 다 올 때까지(최대 1.2초) 기다렸다가 fn — 저장 직전에 씁니다.
   * 오프라인·실패·사진이 없으면 바로 fn 을 부릅니다(저장을 막지 않음). */
  function whenBgsReady(fn) {
    if (typeof fn !== 'function') return;
    if (!canLoadImages()) { fn(); return; }
    var tries = 0;
    (function check() {
      var pending = false;
      BGS.forEach(function (b) {
        if (!b.src) return;
        if (!BG_IMAGES[b.id] && BG_LOADING[b.id]) pending = true;
      });
      if (!pending) { fn(); return; }
      tries++;
      if (tries > 24 || typeof setTimeout !== 'function') { fn(); return; }
      setTimeout(check, 50);
    })();
  }

  /* 열린 시트가 배경 사진 로드에 맞춰 다시 그리도록 연결(시트를 닫으면 null) */
  function onBgLoad(fn) { BG_REPAINT = (typeof fn === 'function') ? fn : null; }

  /* 그릴 때 배경 사진이 아직 없으면 받기 시작합니다(그림은 fallback으로 먼저) */
  function ensureBgs() {
    var waiting = false;
    BGS.forEach(function (b) { if (b.src && !BG_IMAGES[b.id]) waiting = true; });
    if (waiting) preloadBgs();
  }

  function paletteById(id) {
    for (var i = 0; i < PALETTES.length; i++) if (PALETTES[i].id === id) return PALETTES[i];
    return PALETTES[0];
  }

  function bgById(id) {
    for (var i = 0; i < BGS.length; i++) if (BGS[i].id === id) return BGS[i];
    return { id: '', name: '', note: '' };
  }

  /* 카드에 실제로 깔릴 기본 배경 — 스티커(투명)에는 절대 깔지 않습니다 */
  function bgOf(spec) {
    if (!spec) return null;
    if (designById(spec.design).id === 'sticker') return null;
    var b = bgById(spec.bg);
    return b.id ? b : null;
  }

  function designById(id) {
    for (var i = 0; i < DESIGNS.length; i++) if (DESIGNS[i].id === id) return DESIGNS[i];
    /* 예전에 고른 '글래스'가 기기에 남아 있어도 카드가 깨지지 않게 그대로 그립니다 */
    for (var j = 0; j < LEGACY_DESIGNS.length; j++) if (LEGACY_DESIGNS[j].id === id) return LEGACY_DESIGNS[j];
    return DESIGNS[0];
  }

  /* 고를 수 있는 디자인(4종)만 — 예전 '글래스' 같은 레거시 값은 기본 매거진으로 */
  function presetDesignId(id) {
    if (id === SMASH_DESIGN) return SMASH_DESIGN;
    for (var i = 0; i < DESIGNS.length; i++) if (DESIGNS[i].id === id) return DESIGNS[i].id;
    return DESIGNS[0].id;
  }

  function ratioById(id) {
    for (var i = 0; i < RATIOS.length; i++) if (RATIOS[i].id === id) return RATIOS[i];
    return RATIOS[0];
  }

  function shadeById(id) {
    for (var i = 0; i < SHADES.length; i++) if (SHADES[i].id === id) return SHADES[i];
    return SHADES[0];
  }

  function dimsOf(ratio) {
    var r = ratioById(ratio);
    return { w: r.w, h: r.h, safe: r.safe };
  }

  /* ---------- 문구 다듬기 ----------
   * 카드에는 한 줄로만 그리므로 줄바꿈·제어문자는 공백으로 바꾸고, 앞뒤 공백을 지우고
   * 24자에서 자릅니다. HTML은 시트에서 U.esc로, 캔버스는 fillText라 그대로 안전합니다. */
  function phraseText(text) {
    if (typeof text !== 'string') return '';
    var s = text.replace(/[\u0000-\u001f\u007f-\u009f]/g, ' ').replace(/\s+/g, ' ').trim();
    if (s.length > PHRASE_MAX) s = s.slice(0, PHRASE_MAX).trim();
    return s;
  }

  /* mode('today' | 'comp')를 주면 그 탭의 프리셋에서만 찾습니다. 없으면 두 목록 모두 */
  function phraseById(id, mode) {
    var list = mode ? phrasesFor(mode) : PHRASES.concat(PHRASES_COMP);
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }

  function isPresetPhrase(text, mode) {
    var s = phraseText(text);
    var list = mode ? phrasesFor(mode) : PHRASES.concat(PHRASES_COMP);
    for (var i = 0; i < list.length; i++) if (list[i].text === s) return true;
    return false;
  }

  /* ---------- 마지막에 고른 값 기억 (이 기기에만 · bm-v1.61.0) ----------
   * localStorage가 없는 곳(테스트·사생활 보호 모드)에서는 조용히 아무것도 하지 않습니다. */
  var PREF_KEY = 'bm_share_prefs_v1';
  function readPrefs() {
    try {
      if (typeof localStorage === 'undefined' || !localStorage) return {};
      var raw = localStorage.getItem(PREF_KEY);
      if (!raw) return {};
      var v = JSON.parse(raw);
      return (v && typeof v === 'object') ? v : {};
    } catch (e) { return {}; }
  }
  function writePrefs(patch) {
    try {
      if (typeof localStorage === 'undefined' || !localStorage) return false;
      var cur = readPrefs();
      Object.keys(patch || {}).forEach(function (k) { cur[k] = patch[k]; });
      localStorage.setItem(PREF_KEY, JSON.stringify(cur));
      return true;
    } catch (e) { return false; }
  }

  function rgba(rgb, a) {
    var c = rgb || [0, 0, 0];
    return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')';
  }

  /* ---------- 순수 모델 ---------- */

  /* 날짜 → '11/23 (일)' */
  function dateLine(ymd) {
    var key = String(ymd || '').slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) return '';
    var m = Number(key.slice(5, 7)), d = Number(key.slice(8, 10));
    var wd = ['일', '월', '화', '수', '목', '금', '토'][new Date(key + 'T00:00:00').getDay()];
    return m + '/' + d + ' (' + wd + ')';
  }

  /* 게임 배열 → '2승 1패' · '21:18' · '' */
  function scoreLine(record) {
    var rec = record || {};
    var games = (rec.games && rec.games.length) ? rec.games : (rec.score ? [rec.score] : []);
    if (!games.length) return { value: '', label: '', unit: '' };
    if (games.length === 1) {
      var g = games[0];
      var res = (dom() && dom().resultFromScore) ? dom().resultFromScore(g) : '';
      return { value: g.a + ':' + g.b, label: res ? res + ' · 스코어' : '스코어', unit: '' };
    }
    var sum = (dom() && dom().gamesSummary) ? dom().gamesSummary(games) : null;
    if (!sum) return { value: games.length + '경기', label: '경기', unit: '' };
    var parts = [];
    if (sum.wins) parts.push(sum.wins + '승');
    if (sum.losses) parts.push(sum.losses + '패');
    if (sum.draws) parts.push(sum.draws + '무');
    return { value: parts.join(' ') || games.length + '경기', label: '경기', unit: '' };
  }

  /* 큰 숫자 2~3개: 운동 시간 · 승패/스코어(또는 AI 점수) · 연속 일수 */
  function todayBigs(record, opts) {
    opts = opts || {};
    var rec = record || {};
    var out = [];
    if (rec.minutes) out.push({ value: String(rec.minutes), unit: '분', label: '운동 시간' });
    var sc = scoreLine(rec);
    if (sc.value) out.push({ value: sc.value, unit: sc.unit, label: sc.label });
    else if (opts.aiScore) out.push({ value: String(opts.aiScore), unit: '점', label: 'AI 점수' });
    if (opts.streak && opts.streak >= 2) out.push({ value: String(opts.streak), unit: '일', label: '연속 기록', flame: true });
    return out.slice(0, 3);
  }

  /* 아래 작은 한 줄: 체육관 · 파트너/라이벌 · 날짜 (이모지 없이 얇게) */
  function todaySub(record, opts) {
    opts = opts || {};
    var rec = record || {};
    var meta = (dom() && dom().logMeta) ? dom().logMeta(rec) : {};
    var bits = [];
    if (opts.gym) bits.push(opts.gym);
    var people = [];
    if (opts.partner || meta.partner) people.push((opts.partner || meta.partner) + '와 함께');
    if (opts.rival || meta.rival) people.push('vs ' + (opts.rival || meta.rival));
    if (people.length) bits.push(people.join(' · '));
    var day = dateLine(rec.date || opts.date);
    if (day) bits.push(day);
    return bits.join(' · ');
  }

  function compModel(input) {
    input = input || {};
    var contest = String(input.contest || '').trim().slice(0, 24);
    var event = String(input.event || '').trim().slice(0, 20);
    var result = RESULTS.indexOf(input.result) >= 0 ? input.result : '출전';
    var partner = String(input.partner || '').trim().slice(0, 12);
    return {
      title: '대회 인증',
      contest: contest || '오늘의 대회',
      event: event,
      result: result,
      partner: partner,
      date: dateLine(input.date) || dateLine(U.ymd())
    };
  }

  /* 대회 카드 아래 한 줄: 종목 · 파트너 · 날짜 */
  function compSub(m) {
    var bits = [];
    if (m.event) bits.push(m.event);
    if (m.partner) bits.push('파트너 ' + m.partner);
    if (m.date) bits.push(m.date);
    return bits.join(' · ');
  }

  /* ---------- 자랑 하이라이트 · 파트너/라이벌 전적 한 줄 (bm-v1.67.0) ---------- */

  function gamesOf(rec) {
    if (!rec) return [];
    if (rec.games && rec.games.length) return rec.games;
    return rec.score ? [rec.score] : [];
  }

  /* 일지 하나의 전적 — 게임이 없으면 승/패 한 칸도 1경기로 읽습니다 */
  function recordTally(rec) {
    var games = gamesOf(rec);
    var sum = (dom() && dom().gamesSummary) ? dom().gamesSummary(games) : null;
    var out = { count: 0, wins: 0, losses: 0, draws: 0 };
    if (sum && sum.count) {
      out.count = sum.count; out.wins = sum.wins; out.losses = sum.losses; out.draws = sum.draws;
      return out;
    }
    var res = String((rec && rec.result) || '');
    if (res === '승') { out.count = 1; out.wins = 1; }
    else if (res === '패') { out.count = 1; out.losses = 1; }
    else if (res === '무') { out.count = 1; out.draws = 1; }
    return out;
  }

  /* 이번 달 운동 시간(분) — 일지 날짜가 이번 달인 것만 더합니다 */
  function monthMinutes(records, ymd) {
    var key = String(ymd || U.ymd()).slice(0, 7);
    var sum = 0;
    (records || []).forEach(function (r) {
      if (!r || String(r.date || '').slice(0, 7) !== key) return;
      sum += Number(r.minutes) || 0;
    });
    return sum;
  }

  /* 자랑할 만한 한 줄 — 오늘 전승 > 이번 달 N시간 > 연속 출석 순 */
  function highlightsOf(records, stats, rec, opts) {
    opts = opts || {};
    var out = [];
    var t = recordTally(rec);
    if (t.wins > 0 && t.losses === 0) out.push({ id: 'perfect', text: '오늘 ' + t.wins + '전 전승 🔥' });
    var mm = monthMinutes(records, opts.ymd);
    if (mm >= 600) out.push({ id: 'month', text: '이번 달 ' + Math.round(mm / 60) + '시간 돌파' });
    var streak = (stats && Number(stats.streak)) || 0;
    if (streak >= 3) out.push({ id: 'streak', text: streak + '일 연속 출석 🔥' });
    return out;
  }

  /* 파트너와의 전적 한 줄 — '지호랑 콤비 3승 1패' */
  function duoLine(records, partner) {
    var name = String(partner || '').trim();
    if (!name || !dom() || typeof dom().partnerStat !== 'function') return '';
    var st = dom().partnerStat(records, name);
    if (!st || !st.games) return '';
    return name + '랑 콤비 ' + st.wins + '승' + (st.draws ? ' ' + st.draws + '무' : '') + ' ' + st.losses + '패';
  }

  /* 라이벌에게 최근 몇 연승 중인지 — 일지를 날짜 순으로 놀고 끝에서부터 셉 */
  function rivalStreak(records, rival) {
    var name = String(rival || '').trim();
    if (!name || !dom() || typeof dom().logMeta !== 'function') return 0;
    var list = (records || []).filter(function (r) {
      return r && dom().logMeta(r).rival === name;
    }).sort(function (a, b) {
      var da = String(a.date || ''), db = String(b.date || '');
      return da < db ? -1 : da > db ? 1 : 0;
    });
    var seq = [];
    list.forEach(function (r) {
      var games = gamesOf(r);
      if (games.length) {
        games.forEach(function (game) { seq.push(dom().resultFromScore ? dom().resultFromScore(game) : ''); });
      } else if (r.result) seq.push(String(r.result));
    });
    var run = 0;
    for (var i = seq.length - 1; i >= 0; i--) {
      if (seq[i] === '승') run++;
      else break;
    }
    return run;
  }

  /* 라이벌 태그 한 줄 — '지호 상대 4연승' (연승이 없으면 전적) */
  function rivalTagLine(records, rival) {
    var name = String(rival || '').trim();
    if (!name || !dom() || typeof dom().rivalStat !== 'function') return '';
    var st = dom().rivalStat(records, name);
    if (!st || !st.games) return '';
    var run = rivalStreak(records, name);
    if (run >= 2) return name + ' 상대 ' + run + '연승';
    return name + ' 상대 ' + st.wins + '승 ' + st.losses + '패';
  }

  /* 라이벌 이름이 들어간 맞춤 도발 멘트 — 1탭 (카드 한 줄 24자) */
  function rivalTaunts(records, rival) {
    var name = String(rival || '').trim();
    if (!name) return [];
    var out = [
      phraseText(name + '야 연습 더 하고 와 ㅋㅋ'),
      phraseText(name + '한테 오늘도 이겼다')
    ];
    var run = rivalStreak(records, name);
    if (run >= 2) out.push(phraseText(name + ' 상대 ' + run + '연승 중'));
    else {
      var st = (dom() && typeof dom().rivalStat === 'function') ? dom().rivalStat(records, name) : null;
      if (st && st.games) out.push(phraseText(name + ' 상대 ' + st.wins + '승 ' + st.losses + '패'));
    }
    return out.filter(function (s, i) { return s && out.indexOf(s) === i; });
  }

  /* 저장 파일 이름 — badminton-share-YYYYMMDD-모드.png */
  function filename(mode, ymd) {
    var key = String(ymd || U.ymd()).replace(/[^0-9]/g, '').slice(0, 8);
    return 'badminton-share-' + key + '-' + (mode === 'comp' ? 'contest' : 'today') + '.png';
  }

  /* 화면에 보여 줄 카드 요약(접근성 문구) — 고른 디자인·비율·색도 함께 */
  function summaryOf(spec) {
    var s = spec || {};
    var text;
    if (s.mode === 'comp' && s.comp) {
      text = [s.phrase || '대회 인증', s.comp.contest, s.comp.result, compSub(s.comp)].filter(Boolean).join(' / ');
    } else {
      var big = s.big ? (s.big.value + (s.big.unit || '')) : '';
      var stats = (s.stats || []).map(function (b) { return b.value + (b.unit || ''); }).join(' · ');
      var tails = [s.meta, (s.tagLine && s.tagLine !== s.meta) ? s.tagLine : ''].filter(Boolean).join(' · ');
      text = [s.phrase, s.title, big, stats, tails].filter(Boolean).join(' / ');
    }
    var extra = [designById(s.design).name, ratioById(s.ratio).name];
    if (s.photo) extra.push(shadeById(s.shade).name);
    if (designById(s.design).id === 'sticker') extra.push('글씨 ' + inkById(s.ink).name);
    extra.push(paletteById(s.palette).name);
    return text + ' / ' + extra.join(' · ');
  }

  /* ---------- 캔버스 준비 ---------- */
  function hasCanvas() {
    return typeof document !== 'undefined' && !!document.createElement;
  }

  function font(size, weight, family) {
    return (weight || 800) + ' ' + Math.round(size) + 'px ' + (family || FONT);
  }

  /* 자간(letter-spacing) — 지원하는 브라우저에서만 살짝 풀거나 조입니다.
   * 지원하지 않는 곳에서는 조용히 무시되어 예전과 같이 그려집니다. */
  function tracking(g, px) {
    try { g.letterSpacing = (px || 0) + 'px'; } catch (e) { /* 무시 */ }
  }

  /* 글씨 테두리 — 스티커가 어떤 사진 위에서도 또렷하도록. 캔버스가 지원하지 않는 곳
   * (테스트용 가짜 컨텍스트 등)에서는 조용히 건너뜀니다. */
  function outlineText(g, text, x, y) {
    if (typeof g.strokeText !== 'function') return;
    try { g.strokeText(text, x, y); } catch (e) { /* 무시 */ }
  }

  function roundRect(g, x, y, w, h, r) {
    var rr = Math.min(r, w / 2, h / 2);
    g.beginPath();
    g.moveTo(x + rr, y);
    g.arcTo(x + w, y, x + w, y + h, rr);
    g.arcTo(x + w, y + h, x, y + h, rr);
    g.arcTo(x, y + h, x, y, rr);
    g.arcTo(x, y, x + w, y, rr);
    g.closePath();
  }

  /* 한 줄 글씨 — 폭에 맞춰 줄이고, 그래도 넘치면 말줄임. { size, text } */
  function fitText(g, text, maxW, size, weight, family, min) {
    var src = String(text == null ? '' : text);
    var s = size, floor = min || 20;
    g.font = font(s, weight, family);
    if (g.measureText(src).width <= maxW) return { size: s, text: src };
    while (s > floor) {
      s -= 2;
      g.font = font(s, weight, family);
      if (g.measureText(src).width <= maxW) return { size: s, text: src };
    }
    var cut = src;
    while (cut.length > 1 && g.measureText(cut + '…').width > maxW) cut = cut.slice(0, -1);
    return { size: s, text: cut + '…' };
  }

  function photoOf(spec) {
    return (spec && spec.photo && spec.photo.width) ? spec.photo : null;
  }

  function shadeDim(spec) {
    if (!photoOf(spec)) return 0;
    return shadeById(spec.shade).dim || 0;
  }

  function frameOf(spec) {
    var r = ratioById(spec && spec.ratio);
    return {
      W: r.w, H: r.h, ratio: r.id,
      safeTop: r.safe, safeBottom: r.safe,
      top: r.safe, bottom: r.h - r.safe,
      pad: 84, story: r.safe > 0
    };
  }

  /* ---------- 공통 그림 ---------- */

  /* 사진을 카드에 꽉 차게(cover) — view(위치·확대)가 있으면 그 구도로 그립니다 */
  function drawCover(g, img, x, y, w, h, view) {
    var m = coverBox(img, x, y, w, h, view || { x: 0, y: 0, zoom: 1 });
    g.drawImage(img, m.left, m.top, m.w, m.h);
    return m;
  }

  /* 사진이 없을 때 — 부드러운 메쉬 그라데이션 + 아주 옅은 셔틀콕 선화 */
  function paintMesh(g, p, F) {
    var base = g.createLinearGradient(0, 0, F.W * 0.3, F.H);
    base.addColorStop(0, p.bg[0]);
    base.addColorStop(0.55, p.bg[1]);
    base.addColorStop(1, p.bg[2]);
    g.fillStyle = base;
    g.fillRect(0, 0, F.W, F.H);

    var blobs = [
      { x: 0.16, y: 0.10, r: 0.62, c: p.glow },
      { x: 0.92, y: 0.44, r: 0.66, c: p.glow2 },
      { x: 0.30, y: 0.96, r: 0.72, c: 'rgba(255,255,255,0.05)' }
    ];
    blobs.forEach(function (b) {
      var cx = F.W * b.x, cy = F.H * b.y, r = F.W * b.r;
      var rad = g.createRadialGradient(cx, cy, 4, cx, cy, r);
      rad.addColorStop(0, b.c);
      rad.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = rad;
      g.fillRect(0, 0, F.W, F.H);
    });

    /* 제일 큰 셔틀콕 하나만 아주 옅게 (사람이 만든 여백 느낌) */
    paintShuttle(g, F.W * 0.76, F.H * 0.34, F.W * 0.36, 'rgba(255,255,255,0.055)');
  }

  /* 셔틀콕 라인 아이콘 — 깃털 3장 + 코르크. 스티커·필름 스탬프에 씁니다 */
  function paintShuttle(g, cx, cy, s, color) {
    g.save();
    g.strokeStyle = color;
    g.lineWidth = Math.max(2, s * 0.055);
    g.lineCap = 'round';
    g.lineJoin = 'round';
    /* 깃털 (위가 넓은 사다리꼴) */
    g.beginPath();
    g.moveTo(cx - s * 0.20, cy + s * 0.18);
    g.lineTo(cx - s * 0.44, cy - s * 0.42);
    g.lineTo(cx + s * 0.44, cy - s * 0.42);
    g.lineTo(cx + s * 0.20, cy + s * 0.18);
    g.stroke();
    /* 가운데 깃 */
    g.beginPath();
    g.moveTo(cx, cy + s * 0.16);
    g.lineTo(cx, cy - s * 0.40);
    g.stroke();
    /* 깃 끝 가로선 */
    g.beginPath();
    g.moveTo(cx - s * 0.30, cy - s * 0.22);
    g.lineTo(cx + s * 0.30, cy - s * 0.22);
    g.stroke();
    /* 코르크 */
    if (typeof g.ellipse === 'function') {
      g.beginPath();
      g.ellipse(cx, cy + s * 0.30, s * 0.22, s * 0.14, 0, 0, Math.PI * 2);
      g.stroke();
    } else {
      g.beginPath();
      g.arc(cx, cy + s * 0.30, s * 0.20, 0, Math.PI * 2);
      g.stroke();
    }
    g.restore();
  }

  /* ---------- 사진 필터 그림 (bm-v1.67.0) ----------
   * 캔버스가 ctx.filter를 지원하면 한 번에 걸고, 아니면 같은 느낌의 합성 레이어를 깝니다.
   * 두 방식 모두에서 결과가 비슷하도록 레이어는 항상 한 번 더 깔아 줍니다(은은한 색 보정). */
  function canFilter(g) { return !!g && typeof g.filter === 'string'; }

  function clipBox(g, box) {
    g.beginPath();
    /* rect()가 없는 가짜 컨텍스트(테스트)에서도 같은 사각형을 만듭니다 */
    if (typeof g.rect === 'function') g.rect(box.x, box.y, box.w, box.h);
    else {
      g.moveTo(box.x, box.y);
      g.lineTo(box.x + box.w, box.y);
      g.lineTo(box.x + box.w, box.y + box.h);
      g.lineTo(box.x, box.y + box.h);
      g.closePath();
    }
    g.clip();
  }

  /* 사진 위 색 보정 — 필터를 못 쓰는 환경에서도 흑백·필름 톤이 나오게 */
  function paintPhotoTone(g, box, id) {
    var f = filterById(id);
    if (!f || !box || !box.w || !box.h) return;
    if (!f.mono && !(f.layers && f.layers.length) && !f.vignette) return;
    g.save();
    clipBox(g, box);
    /* 흑백 — 'saturation' 합성에 회색을 얹으면 채도가 0이 됩니다(지원 브라우저) */
    if (f.mono) {
      g.globalCompositeOperation = 'saturation';
      if (g.globalCompositeOperation === 'saturation') {
        g.fillStyle = '#8a8a8a';
        g.fillRect(box.x, box.y, box.w, box.h);
      }
      g.globalCompositeOperation = 'source-over';
    }
    (f.layers || []).forEach(function (l) {
      g.globalCompositeOperation = l.op || 'soft-light';
      g.fillStyle = l.color;
      g.fillRect(box.x, box.y, box.w, box.h);
    });
    g.globalCompositeOperation = 'source-over';
    /* 매끈한 비네트 — 사진 가장자리만 살짝, 가운데는 그대로.
     * 안쪽을 0에서 시작해 두 단계로 늘어놓아 원형 경계가 보이지 않게 했습니다. */
    if (f.vignette) {
      var cx = box.x + box.w / 2, cy = box.y + box.h / 2;
      var rad = g.createRadialGradient(cx, cy, 0, cx, cy, Math.max(box.w, box.h) * 0.78);
      rad.addColorStop(0, 'rgba(0,0,0,0)');
      rad.addColorStop(0.55, 'rgba(0,0,0,0)');
      rad.addColorStop(1, 'rgba(0,0,0,' + f.vignette + ')');
      g.fillStyle = rad;
      g.fillRect(box.x, box.y, box.w, box.h);
    }
    g.restore();
  }

  /* 사진 한 장 — 구도(위치·확대) + 필터를 함께 */
  function drawPhotoBox(g, img, x, y, w, h, view, filterId) {
    var f = filterById(filterId);
    g.save();
    if (f.css && canFilter(g)) g.filter = f.css;
    var m = drawCover(g, img, x, y, w, h, view);
    g.restore();
    paintPhotoTone(g, { x: x, y: y, w: w, h: h }, filterId);
    return m;
  }

  /* 글씨 뒤에만 은은한 국소 비네트 — 사진 전체를 검게 덮지 않고 글씨 자리만 살짝 눌러 줍니다 */
  function paintTextVignette(g, F, top, bottom, p, strength) {
    var a = strength == null ? 0.30 : strength;
    var mid = (top + bottom) / 2;
    var r = Math.max(bottom - top, F.W * 0.52) * 0.86;
    var rad = g.createRadialGradient(F.W * 0.40, mid, 0, F.W * 0.40, mid, r);
    rad.addColorStop(0, rgba(p.scrim, a));
    rad.addColorStop(0.42, rgba(p.scrim, a * 0.78));
    rad.addColorStop(0.74, rgba(p.scrim, a * 0.32));
    rad.addColorStop(1, rgba(p.scrim, 0));
    g.fillStyle = rad;
    g.fillRect(0, Math.max(0, mid - r), F.W, Math.min(F.H, mid + r) - Math.max(0, mid - r));
  }

  /* 얇은 가로선 하나 (+ 왼쪽 짧은 포인트 선) */
  function paintRule(g, x, y, w, color, accent) {
    g.save();
    g.strokeStyle = color;
    g.lineWidth = 1.6;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + w, y);
    g.stroke();
    if (accent) {
      g.strokeStyle = accent;
      g.lineWidth = 3;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + 76, y);
      g.stroke();
    }
    g.restore();
  }

  /* ============================================================
   * 기본 감성 배경 4종 — 사진 없이도 바로 쓰는 캔버스 아트 (bm-v1.63.0)
   * 모두 box(절대 좌표 사각형) 안에 그립니다. 배경은 항상 사진보다 먼저,
   * 글씨는 그 위에 올라갑니다.
   * ============================================================ */

  function fillRadial(g, box, cx, cy, r0, r1, stops) {
    var rad = g.createRadialGradient(cx, cy, r0, cx, cy, r1);
    stops.forEach(function (s) { rad.addColorStop(s[0], s[1]); });
    g.fillStyle = rad;
    g.fillRect(box.x, box.y, box.w, box.h);
  }

  /* 큰 셔틀콕 실루엣 — 얇은 깃선으로 정교하게 (배경 아트용) */
  function paintShuttleArt(g, cx, cy, s, color, lw) {
    g.save();
    g.strokeStyle = color;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.lineWidth = lw || Math.max(1.6, s * 0.013);
    var topY = cy - s * 0.46, botY = cy + s * 0.20;
    var topW = s * 0.295, botW = s * 0.085;
    /* 깃 스커트 외곽 */
    g.beginPath();
    g.moveTo(cx - botW, botY);
    g.lineTo(cx - topW, topY);
    g.lineTo(cx + topW, topY);
    g.lineTo(cx + botW, botY);
    g.stroke();
    /* 깃 끝(위) 가로선 · 묶음 띠 2줄 */
    g.beginPath();
    g.moveTo(cx - topW, topY);
    g.lineTo(cx + topW, topY);
    g.stroke();
    [0.18, 0.56].forEach(function (t) {
      var by = topY + (botY - topY) * t;
      var bw = topW + (botW - topW) * t;
      g.beginPath();
      g.moveTo(cx - bw, by);
      g.lineTo(cx + bw, by);
      g.stroke();
    });
    /* 안쪽 깃선 5줄 — 부채살처럼 */
    [-0.72, -0.36, 0, 0.36, 0.72].forEach(function (k) {
      g.beginPath();
      g.moveTo(cx + botW * k * 0.9, botY - s * 0.005);
      g.lineTo(cx + topW * k * 0.96, topY + s * 0.005);
      g.stroke();
    });
    /* 코르크 — 깃 밑에 붙은 둥근 머리 */
    g.beginPath();
    if (typeof g.ellipse === 'function') {
      g.ellipse(cx, cy + s * 0.285, s * 0.098, s * 0.075, 0, 0, Math.PI * 2);
    } else {
      g.arc(cx, cy + s * 0.285, s * 0.09, 0, Math.PI * 2);
    }
    g.stroke();
    g.restore();
  }

  /* 1) 코트 야경 — 깊은 에메랄드 · 체육관 조명 · 원근 코트 라인
   *    카드 아래 3분의 1은 글씨 자리라 코트는 화면 위쪽 2/3에 앉힙니다. */
  function paintBgCourtNight(g, box) {
    var x = box.x, y = box.y, w = box.w, h = box.h;
    var base = g.createLinearGradient(x, y, x + w * 0.24, y + h);
    base.addColorStop(0, '#0a2a20');
    base.addColorStop(0.34, '#061a13');
    base.addColorStop(1, '#020907');
    g.fillStyle = base;
    g.fillRect(x, y, w, h);

    /* 천장 등 — 위에서 떨어지는 세 줄기 빛 (부드러운 원뿔) */
    [0.24, 0.5, 0.76].forEach(function (t, i) {
      fillRadial(g, box, x + w * t, y + h * 0.02, w * 0.01, w * (i === 1 ? 0.46 : 0.34),
        [[0, 'rgba(214,255,176,0.20)'], [0.42, 'rgba(180,240,120,0.05)'], [1, 'rgba(0,0,0,0)']]);
    });

    /* 코트 — 멀리(위) 좁게, 가까이(아래)는 화면 밖으로 벌어지게 */
    var farY = y + h * 0.40, nearY = y + h * 0.80;
    var farL = x + w * 0.285, farR = x + w * 0.715;
    var nearL = x - w * 0.12, nearR = x + w * 1.12;
    function at(t) {
      return { y: farY + (nearY - farY) * t, l: farL + (nearL - farL) * t, r: farR + (nearR - farR) * t };
    }
    /* 바닥 — 코트가 시작되는 곳부터 짙은 초록 */
    var floor = g.createLinearGradient(x, farY, x, y + h);
    floor.addColorStop(0, 'rgba(24,88,66,0.55)');
    floor.addColorStop(0.5, 'rgba(10,44,33,0.72)');
    floor.addColorStop(1, 'rgba(3,14,10,0.9)');
    g.fillStyle = floor;
    g.fillRect(x, farY, w, h - (farY - y));

    g.save();
    g.lineCap = 'round';
    g.lineJoin = 'round';
    /* 코트 외곽 — 아래로 갈수록 옅게(글씨 자리를 방해하지 않게) */
    var edge = g.createLinearGradient(x, farY, x, nearY);
    edge.addColorStop(0, 'rgba(226,255,232,0.30)');
    edge.addColorStop(0.5, 'rgba(226,255,232,0.16)');
    edge.addColorStop(1, 'rgba(226,255,232,0.08)');
    g.strokeStyle = edge;
    g.lineWidth = Math.max(2, w * 0.0032);
    g.beginPath();
    g.moveTo(farL, farY); g.lineTo(farR, farY);
    g.moveTo(farL, farY); g.lineTo(nearL, nearY);
    g.moveTo(farR, farY); g.lineTo(nearR, nearY);
    g.stroke();
    /* 서비스 라인 2줄 */
    [0.30, 0.66].forEach(function (t) {
      var a = at(t);
      g.strokeStyle = 'rgba(226,255,232,' + (0.16 - t * 0.09).toFixed(3) + ')';
      g.beginPath();
      g.moveTo(a.l, a.y);
      g.lineTo(a.r, a.y);
      g.stroke();
    });
    /* 센터 라인 */
    var mid = at(0.66);
    g.strokeStyle = 'rgba(226,255,232,0.09)';
    g.beginPath();
    g.moveTo((farL + farR) / 2, farY);
    g.lineTo((mid.l + mid.r) / 2, mid.y);
    g.stroke();
    /* 네트 — 빛을 머금은 한 줄 + 옅은 망 */
    var netL = farL - w * 0.06, netR = farR + w * 0.06;
    g.strokeStyle = 'rgba(12,20,16,0.55)';
    g.lineWidth = Math.max(1, w * 0.0016);
    var i;
    for (i = 1; i < 14; i++) {
      var gx = netL + (netR - netL) * (i / 14);
      g.beginPath();
      g.moveTo(gx, farY - h * 0.06);
      g.lineTo(gx, farY + h * 0.01);
      g.stroke();
    }
    for (i = 1; i < 4; i++) {
      var gy = farY - h * 0.06 + (h * 0.07) * (i / 4);
      g.beginPath();
      g.moveTo(netL, gy);
      g.lineTo(netR, gy);
      g.stroke();
    }
    g.strokeStyle = 'rgba(240,255,246,0.52)';
    g.lineWidth = Math.max(3, w * 0.0055);
    g.shadowColor = 'rgba(198,242,78,0.5)';
    g.shadowBlur = w * 0.035;
    g.beginPath();
    g.moveTo(netL, farY - h * 0.06);
    g.lineTo(netR, farY - h * 0.06);
    g.stroke();
    g.restore();

    /* 네트 아래 바닥에 번지는 빛 */
    fillRadial(g, box, x + w * 0.5, y + h * 0.52, w * 0.01, w * 0.52,
      [[0, 'rgba(198,242,78,0.10)'], [1, 'rgba(0,0,0,0)']]);

    /* 비네트 */
    fillRadial(g, box, x + w * 0.5, y + h * 0.42, Math.min(w, h) * 0.16, Math.max(w, h) * 0.8,
      [[0, 'rgba(0,0,0,0)'], [0.62, 'rgba(0,0,0,0.12)'], [1, 'rgba(0,0,0,0.58)']]);
  }

  /* 2) 셔틀콕 라이트 — 따뜻한 다크 스튜디오 · 보케 · 큰 셔틀콕 실루엣 */
  function paintBgShuttleLight(g, box) {
    var x = box.x, y = box.y, w = box.w, h = box.h;
    var base = g.createLinearGradient(x, y, x + w * 0.55, y + h);
    base.addColorStop(0, '#2d1c11');
    base.addColorStop(0.42, '#180e08');
    base.addColorStop(1, '#060403');
    g.fillStyle = base;
    g.fillRect(x, y, w, h);

    fillRadial(g, box, x + w * 0.26, y + h * 0.16, w * 0.02, w * 0.9,
      [[0, 'rgba(255,196,120,0.22)'], [0.45, 'rgba(255,150,80,0.07)'], [1, 'rgba(0,0,0,0)']]);

    /* 빛 번짐 보케 — 자리·크기가 고정이라 늘 같은 그림 */
    var bokeh = [
      [0.13, 0.13, 0.075, 0.22], [0.31, 0.07, 0.042, 0.15], [0.22, 0.33, 0.032, 0.11],
      [0.83, 0.17, 0.058, 0.17], [0.93, 0.34, 0.082, 0.09], [0.68, 0.06, 0.028, 0.12],
      [0.09, 0.50, 0.048, 0.09], [0.89, 0.60, 0.038, 0.07], [0.45, 0.04, 0.024, 0.13],
      [0.72, 0.44, 0.020, 0.08], [0.16, 0.68, 0.026, 0.06]
    ];
    bokeh.forEach(function (b) {
      fillRadial(g, box, x + w * b[0], y + h * b[1], 0, w * b[2],
        [[0, 'rgba(255,222,170,' + b[3] + ')'], [0.55, 'rgba(255,196,130,' + (b[3] * 0.35).toFixed(3) + ')'], [1, 'rgba(0,0,0,0)']]);
    });

    /* 비스듬히 내려오는 빛줄기 */
    var beam = g.createLinearGradient(x + w * 0.08, y, x + w * 0.92, y + h * 0.8);
    beam.addColorStop(0, 'rgba(255,226,180,0)');
    beam.addColorStop(0.44, 'rgba(255,226,180,0.10)');
    beam.addColorStop(0.62, 'rgba(255,226,180,0.04)');
    beam.addColorStop(1, 'rgba(255,226,180,0)');
    g.fillStyle = beam;
    g.fillRect(x, y, w, h);

    /* 큰 셔틀콕 실루엣 — 조명에 비친 한 개 (글씨 자리 위쪽에) */
    var s = Math.min(w, h) * 0.46;
    var cx = x + w * 0.52, cy = y + h * 0.33;
    fillRadial(g, box, cx, cy, w * 0.02, w * 0.4,
      [[0, 'rgba(255,196,128,0.14)'], [1, 'rgba(0,0,0,0)']]);
    g.save();
    g.shadowColor = 'rgba(255,214,150,0.40)';
    g.shadowBlur = w * 0.045;
    paintShuttleArt(g, cx, cy, s, 'rgba(255,246,230,0.34)', Math.max(2.4, s * 0.012));
    g.restore();
    paintShuttleArt(g, cx, cy, s, 'rgba(255,252,244,0.26)', Math.max(1.6, s * 0.008));

    /* 비네트 */
    fillRadial(g, box, x + w * 0.5, y + h * 0.42, Math.min(w, h) * 0.2, Math.max(w, h) * 0.8,
      [[0, 'rgba(0,0,0,0)'], [0.6, 'rgba(0,0,0,0.12)'], [1, 'rgba(0,0,0,0.62)']]);
  }

  /* 3) 노을 코트 — 노을 그라데이션 · 해 · 네트 실루엣 (지평선은 글씨 위로) */
  function paintBgSunsetCourt(g, box) {
    var x = box.x, y = box.y, w = box.w, h = box.h;
    var horizon = y + h * 0.585;
    var sky = g.createLinearGradient(x, y, x, horizon);
    sky.addColorStop(0, '#160e2b');
    sky.addColorStop(0.30, '#3a1844');
    sky.addColorStop(0.58, '#8b2f47');
    sky.addColorStop(0.82, '#d4603f');
    sky.addColorStop(1, '#f6ab63');
    g.fillStyle = sky;
    g.fillRect(x, y, w, horizon - y);

    /* 해 — 지평선 바로 위, 네트 뒤 */
    fillRadial(g, box, x + w * 0.5, y + h * 0.555, w * 0.01, w * 0.46,
      [[0, 'rgba(255,240,206,0.60)'], [0.24, 'rgba(255,190,124,0.22)'], [1, 'rgba(0,0,0,0)']]);
    g.save();
    g.fillStyle = 'rgba(255,246,218,0.94)';
    g.beginPath();
    g.arc(x + w * 0.5, y + h * 0.556, w * 0.05, 0, Math.PI * 2);
    g.fill();
    g.restore();

    /* 땅 */
    var ground = g.createLinearGradient(x, horizon, x, y + h);
    ground.addColorStop(0, '#2a1526');
    ground.addColorStop(0.30, '#140b18');
    ground.addColorStop(1, '#06040a');
    g.fillStyle = ground;
    g.fillRect(x, horizon, w, h - (horizon - y));

    /* 지평선 빛 번짐 */
    var haze = g.createLinearGradient(x, y + h * 0.52, x, y + h * 0.68);
    haze.addColorStop(0, 'rgba(255,170,110,0)');
    haze.addColorStop(0.45, 'rgba(255,170,110,0.28)');
    haze.addColorStop(1, 'rgba(255,170,110,0)');
    g.fillStyle = haze;
    g.fillRect(x, y + h * 0.52, w, h * 0.16);

    /* 네트 실루엣 — 지평선에 걸쳐 */
    var netTop = y + h * 0.475, netBot = y + h * 0.585;
    g.save();
    g.lineCap = 'round';
    g.strokeStyle = 'rgba(9,5,12,0.9)';
    g.lineWidth = Math.max(3, w * 0.005);
    g.beginPath();
    g.moveTo(x + w * 0.03, netTop);
    g.lineTo(x + w * 0.97, netTop);
    g.stroke();
    g.beginPath();
    g.moveTo(x + w * 0.055, netTop);
    g.lineTo(x + w * 0.055, netBot);
    g.moveTo(x + w * 0.945, netTop);
    g.lineTo(x + w * 0.945, netBot);
    g.stroke();
    g.lineWidth = Math.max(1, w * 0.0016);
    g.strokeStyle = 'rgba(10,6,13,0.34)';
    var i, j;
    for (i = 1; i < 26; i++) {
      var gx = x + w * (0.055 + (0.89 * i / 26));
      g.beginPath();
      g.moveTo(gx, netTop);
      g.lineTo(gx, netBot);
      g.stroke();
    }
    for (j = 1; j < 5; j++) {
      var gy = netTop + (netBot - netTop) * (j / 5);
      g.beginPath();
      g.moveTo(x + w * 0.055, gy);
      g.lineTo(x + w * 0.945, gy);
      g.stroke();
    }
    g.restore();

    /* 땅 위 코트 라인 — 지평선의 한 점으로 모이는 V + 가까운 라인 */
    g.save();
    g.lineCap = 'round';
    var nearLine = y + h * 0.93;
    var nearL = x + w * 0.00, nearR = x + w * 1.00;
    var vpX = x + w * 0.5, vpY = horizon;
    var fade = g.createLinearGradient(x, vpY, x, nearLine);
    fade.addColorStop(0, 'rgba(255,206,160,0.05)');
    fade.addColorStop(0.6, 'rgba(255,206,160,0.20)');
    fade.addColorStop(1, 'rgba(255,206,160,0.30)');
    g.strokeStyle = fade;
    g.lineWidth = Math.max(2, w * 0.003);
    g.beginPath();
    g.moveTo(vpX, vpY); g.lineTo(nearL, nearLine);
    g.moveTo(vpX, vpY); g.lineTo(nearR, nearLine);
    g.moveTo(nearL, nearLine); g.lineTo(nearR, nearLine);
    g.stroke();
    g.restore();
  }

  /* 4) 민턴 그라데이션 — 딥 네이비 · 민트 글로우 메쉬 */
  function paintBgMintMesh(g, box) {
    var x = box.x, y = box.y, w = box.w, h = box.h;
    var base = g.createLinearGradient(x, y, x + w * 0.4, y + h);
    base.addColorStop(0, '#06202a');
    base.addColorStop(0.45, '#04141f');
    base.addColorStop(1, '#030a12');
    g.fillStyle = base;
    g.fillRect(x, y, w, h);

    fillRadial(g, box, x + w * 0.14, y + h * 0.10, w * 0.01, w * 0.86,
      [[0, 'rgba(86,255,206,0.46)'], [0.42, 'rgba(60,215,180,0.16)'], [1, 'rgba(0,0,0,0)']]);
    fillRadial(g, box, x + w * 0.96, y + h * 0.24, w * 0.01, w * 0.72,
      [[0, 'rgba(70,152,255,0.34)'], [0.5, 'rgba(50,110,220,0.10)'], [1, 'rgba(0,0,0,0)']]);
    fillRadial(g, box, x + w * 0.22, y + h * 1.02, w * 0.01, w * 0.84,
      [[0, 'rgba(126,255,220,0.26)'], [1, 'rgba(0,0,0,0)']]);
    fillRadial(g, box, x + w * 0.84, y + h * 0.82, w * 0.01, w * 0.6,
      [[0, 'rgba(12,30,64,0.62)'], [1, 'rgba(0,0,0,0)']]);
    fillRadial(g, box, x + w * 0.52, y + h * 0.44, w * 0.01, w * 0.42,
      [[0, 'rgba(180,255,238,0.10)'], [1, 'rgba(0,0,0,0)']]);

    /* 아주 옅은 사선 빛 */
    var streak = g.createLinearGradient(x, y + h, x + w, y);
    streak.addColorStop(0, 'rgba(255,255,255,0)');
    streak.addColorStop(0.5, 'rgba(200,255,240,0.05)');
    streak.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = streak;
    g.fillRect(x, y, w, h);

    /* 아래쪽은 글씨 자리라 조금 더 차분하게 */
    var deep = g.createLinearGradient(x, y + h * 0.55, x, y + h);
    deep.addColorStop(0, 'rgba(2,10,16,0)');
    deep.addColorStop(1, 'rgba(2,10,16,0.45)');
    g.fillStyle = deep;
    g.fillRect(x, y + h * 0.55, w, h * 0.45);

    fillRadial(g, box, x + w * 0.5, y + h * 0.5, Math.min(w, h) * 0.24, Math.max(w, h) * 0.84,
      [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,0.30)']]);
  }

  /* 배경 id → 그림 (box 안에만)
   * 실사 사진이 준비돼 있으면 cover로 깔고 아주 옅은 톤을 얹습니다.
   * 아직 안 왔거나 오프라인이면 같은 느낌의 예전 캔버스 아트를 그려
   * 카드가 비거나 깨지지 않게 합니다(fallback). */
  function paintBg(g, id, box) {
    if (!box || !box.w || !box.h) return;
    var b = bgById(id);
    g.save();
    g.beginPath();
    g.rect(box.x, box.y, box.w, box.h);
    g.clip();
    var img = bgImageOf(b.id);
    if (img) {
      drawCover(g, img, box.x, box.y, box.w, box.h, null);
      if (b.tone) {
        g.fillStyle = 'rgba(4,8,7,' + b.tone + ')';
        g.fillRect(box.x, box.y, box.w, box.h);
      }
    } else {
      var fb = b.fallback || 'mintmesh';
      if (fb === 'courtnight') paintBgCourtNight(g, box);
      else if (fb === 'shuttlelight') paintBgShuttleLight(g, box);
      else if (fb === 'sunsetcourt') paintBgSunsetCourt(g, box);
      else paintBgMintMesh(g, box);
    }
    g.restore();
  }

  /* ============================================================
   * 매거진 — 풀블리드 사진 · 큰 숫자 하나 · 얇은 선 · 짧은 한 줄 (bm-v1.71.0)
   *   잡지 표지처럼 한 번에 시선이 꽂히게: 큰 숫자 1개 → 얇은 선 1개 →
   *   짧은 한 줄(전적·스탯) → 맨 아래 날짜·장소. 도장·자랑 배지·도발 멘트를
   *   한꺼번에 얹지 않고, '꾸밈 배지'를 켰을 때만 마지막에 조용히 더합니다.
   * ============================================================ */
  /* ============================================================
   * 내 3D 라켓 함께 담기 (bm-v1.112.0)
   *
   *  · 승우 님 1순위: 운동 일지를 인스타에 올릴 때 '내 커스텀 라켓'도
   *    같은 카드에 함께 보이게 — 공유 카드 시트의 토글로 켜고 끕니다.
   *  · 값은 BM.racketcustom.cardModel(state) 하나만 읽습니다(새 저장값 없음).
   *    → 장착 세트(발동 중이면 세트 이름·색) · 히든 발견 수 · 그립 각인 · 장착 파츠.
   *  · 그림은 2D 라켓 페인터(racketcustom.drawRacket)로 그립니다. 3D 캔버스 스냅샷과 달리
   *    언제 열어도(3D 를 한 번도 안 열어 봤어도) 같은 그림이 나옵니다.
   *  · 꺼 두면(false) 예전 카드와 완전히 똑같습니다 — 호출하는 곳에서 그리지 않습니다.
   * ============================================================ */
  function tagRgba(hex, a) {
    var h = String(hex || '').trim().replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    if (!/^[0-9a-fA-F]{6}$/.test(h)) h = 'c6f24e';
    var n = parseInt(h, 16);
    return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
  }

  /* 카드에 넣을 라켓 요약 — 없으면 null(그리지 않음) */
  function racketTagOf(state) {
    var RC = BM.racketcustom;
    if (!RC || typeof RC.cardModel !== 'function') return null;
    var m = null;
    try { m = RC.cardModel(state || {}); } catch (e) { m = null; }
    if (!m) return null;
    var badges = [];
    if (m.set) badges.push(m.set.emoji + ' ' + m.set.name + ' 세트');
    else if (m.body) badges.push(m.body + ' 바디');
    var hid = m.hidden || {};
    if (hid.total) badges.push('히든 ' + (hid.found || 0) + '/' + hid.total);
    /* 장착 파츠 — 같은 색 이름이 세 번 반복되면('골드 · 골드 · 골드') 읽기 어렵습니다.
     * 이름별로 묶어 '골드 프레임·거트·그립'처럼 한 번만 적습니다 (bm-v1.113.0) */
    var groups = [];
    (m.parts || []).forEach(function (p) {
      if (!p || !p.name) return;
      var hit = null;
      for (var i = 0; i < groups.length; i++) if (groups[i].name === p.name) hit = groups[i];
      if (!hit) { hit = { name: p.name, slots: [] }; groups.push(hit); }
      var label = SLOT_KO[p.slot] || '';
      if (label && hit.slots.indexOf(label) < 0) hit.slots.push(label);
    });
    var parts = groups.slice(0, 2).map(function (gp) {
      return gp.name + (gp.slots.length ? ' ' + gp.slots.join('·') : '');
    });
    /* 그립 각인은 셋째 줄(파츠 옆)에 — 배지 줄이 길어져 잘리지 않게 (bm-v1.112.0) */
    var tail = parts.join(' · ');
    if (m.ink) tail = (tail ? tail + ' · ' : '') + '✍️ ' + m.ink;
    return {
      title: '내 커스텀 라켓',
      badges: badges.join(' · '),
      parts: tail,
      ink: String(m.ink || ''),
      accent: (m.set && m.set.color) || '#c6f24e',
      accent2: (m.set && (m.set.color2 || m.set.color)) || '#f2c14e',
      set: !!m.set
    };
  }

  /* 장착 파츠의 짧은 우리말 이름 — 라켓 미니 카드 한 줄에 쓰려고 (bm-v1.113.0) */
  var SLOT_KO = { frame: '프레임', string: '거트', grip: '그립', stencil: '스텐실', charm: '참', effect: '이펙트' };

  /* 라켓 미니 카드가 놓일 자리 — 글씨 묶음(아래·가운데·위)을 가리지 않는 모서리
   *  · 글씨가 아래/가운데면 위-왼쪽, 글씨가 위면 아래-왼쪽(날짜 줄 위).
   *  · bm-v1.113.0 — 카드를 키우지 않고 손바닥만 한 크기로 줄여 사진을 가리지 않게. */
  function racketTagBox(F, spec) {
    var pad = F.pad;
    var w = Math.min(Math.round(F.W * 0.44), 476);
    var h = Math.round(w * 0.28);
    var pos = textPosById(spec && spec.textPos).id;
    var y = pos === 'top' ? (F.bottom - h - 70) : (F.safeTop + 26);
    return { x: pad, y: y, w: w, h: h };
  }

  /* 라켓 미니 카드 — 종이(영수증·인화지)에서는 먹색, 사진·어두운 배경에서는 흑백 유리톤 */
  function paintRacketTag(g, spec, F, box, opts) {
    opts = opts || {};
    var tag = spec && spec.racketTag;
    if (!tag || spec.showRacket === false) return null;
    var RC = BM.racketcustom;
    if (!RC || typeof RC.drawRacket !== 'function') return null;
    var paper = opts.tone === 'paper';
    var x = box.x, y = box.y, w = box.w, h = box.h;
    var r = Math.round(h * 0.16);

    /* 판 — 테두리 박스 대신 사진 위에 스며드는 유리 한 장 (bm-v1.113.0)
     *  · 위는 살짝 밝고 아래로 사라지는 그라데이션 + 맨 위 1px 하이라이트.
     *  · 꽉 찬 테두리·네모 상자를 없애 사진과 한 덩어리로 보이게 했습니다. */
    if (!opts.bare) {
      g.save();
      roundRect(g, x, y, w, h, r);
      var plate = g.createLinearGradient(x, y, x + w * 0.92, y);
      if (paper) {
        plate.addColorStop(0, 'rgba(29,27,24,0.07)');
        plate.addColorStop(0.62, 'rgba(29,27,24,0.035)');
        plate.addColorStop(1, 'rgba(29,27,24,0)');
      } else {
        plate.addColorStop(0, 'rgba(8,14,11,0.42)');
        plate.addColorStop(0.58, 'rgba(8,14,11,0.22)');
        plate.addColorStop(1, 'rgba(8,14,11,0)');
      }
      g.fillStyle = plate;
      g.fill();
      /* 맨 위 1px 하이라이트 — 유리 느낌 */
      g.beginPath();
      g.moveTo(x + r, y + 0.8);
      g.lineTo(x + w * 0.66, y + 0.8);
      g.strokeStyle = paper ? 'rgba(255,255,255,0.5)' : 'rgba(255,255,255,0.22)';
      g.lineWidth = 1.4;
      g.stroke();
      g.restore();
    }

    /* 라켓 — 왼쪽에 세로로 한 자루 */
    var artCx = x + Math.round(h * 0.36);
    var artCy = y + Math.round(h * 0.50);
    RC.drawRacket(g, artCx, artCy, Math.round(h * 1.02), spec.racket, {
      level: spec.racketLevel || 'prime', rot: -0.14, alpha: 1, rim: !paper
    });

    /* 오른쪽 글씨 — 제목 · 세트 배지 · 장착 파츠 (세 줄, 자간으로 결을 잡음) */
    var tx = x + Math.round(h * 0.70);
    var tw = w - (tx - x) - Math.round(h * 0.14);
    var inkSub = paper ? PAPER.ink2 : 'rgba(247,255,223,0.78)';
    g.textAlign = 'left';
    g.textBaseline = 'alphabetic';
    g.fillStyle = paper ? PAPER.ink3 : 'rgba(247,255,223,0.62)';
    g.font = font(Math.max(17, Math.round(h * 0.093)), 700, MONO);
    tracking(g, 3.2);
    g.fillText('MY RACKET', tx, y + Math.round(h * 0.235));
    tracking(g, 0);
    var bf = fitText(g, tag.badges, tw, Math.max(28, Math.round(h * 0.185)), 800, FONT, 20);
    g.fillStyle = paper ? (tag.set ? tag.accent : PAPER.ink) : tag.accent;
    g.font = font(bf.size, 800, FONT);
    tracking(g, -0.4);
    g.fillText(bf.text, tx, y + Math.round(h * 0.545));
    tracking(g, 0);
    if (tag.parts) {
      var pf = fitText(g, tag.parts, tw, Math.max(21, Math.round(h * 0.122)), 500, FONT, 16);
      g.fillStyle = inkSub;
      g.font = font(pf.size, 500, FONT);
      g.fillText(pf.text, tx, y + Math.round(h * 0.805));
    }
    return box;
  }

  function paintMagazine(g, spec, p, F) {
    var W = F.W, H = F.H, pad = F.pad, photo = photoOf(spec);
    /* 사진이 없으면 고른 기본 배경(실사 사진)을 깔고, 그것도 없으면 색 메쉬 */
    var art = photo ? null : bgOf(spec);

    if (photo) {
      try { drawPhotoBox(g, photo, 0, 0, W, H, photoViewOf(spec), spec.filter); }
      catch (e) { photo = null; }
      if (!photo && art) paintBg(g, art.id, { x: 0, y: 0, w: W, h: H });
      else if (!photo) paintMesh(g, p, F);
    } else if (art) {
      paintBg(g, art.id, { x: 0, y: 0, w: W, h: H });
    } else {
      paintMesh(g, p, F);
    }
    var img = !!photo || (!photo && !!art);

    /* ---------- 글씨 묶음 자리 (아래 → 위로 쌓기) ---------- */
    var maxW = W - pad * 2;
    var stats = spec.stats || [];
    var pos = textPosById(spec.textPos).id;

    var bitext = String((spec.big && spec.big.value) || '');
    var unit = String((spec.big && spec.big.unit) || '');
    var unitSize = Math.round(F.story ? 48 : 46);
    var unitW = unit ? (function () { g.font = font(unitSize, 700, FONT); return g.measureText(unit).width + 26; })() : 0;
    var fitted = fitText(g, bitext, maxW - unitW, F.story ? 236 : 212, 900, FONT, 58);
    var bigSize = fitted.size;
    if (spec.mode === 'comp' && bigSize > 176) {
      /* 대회 결과는 두 글자라 너무 커지지 않게 한 번 더 줄입니다 */
      fitted = fitText(g, bitext, maxW - unitW, 176, 900, FONT, 58);
      bigSize = fitted.size;
    }

    /* 짧은 한 줄 — 파트너·라이벌 전적이 있으면 그 줄, 없으면 스탯 한 줄.
     * bm-v1.113.0 — 날짜는 맨 아래에만 적습니다(예전엔 이 줄에도 날짜가 겹쳐 두 번 나왔습니다). */
    var shortLine = spec.tagLine || '';
    if (!shortLine && spec.mode === 'comp') {
      var cbits0 = [];
      var cEv = (spec.comp && spec.comp.event) || '';
      var cPa = (spec.comp && spec.comp.partner) || '';
      if (cEv) cbits0.push(cEv);
      if (cPa) cbits0.push('파트너 ' + cPa);
      /* 직접 쓴 제목은 짧은 한 줄 끝에 — 기본 문구(오늘 '셔틀릭스' · 대회 '우승 인증', 예전 대회 기본값 '셔틀릭스')는 카드에 넣지 않습니다 */
      if (spec.phrase && spec.phrase !== DEFAULT_PHRASE && spec.phrase !== DEFAULT_PHRASE_COMP) cbits0.push(spec.phrase);
      shortLine = cbits0.join('  ·  ');
    }
    if (!shortLine) {
      shortLine = stats.filter(function (s) { return s && s.value; }).map(function (s) {
        return s.label ? s.label + ' ' + s.value : String(s.value);
      }).join('  ·  ');
    }
    /* 그 줄이 날짜뿐이면(날짜 중복) 그리지 않습니다 */
    if (shortLine && spec.date && shortLine.replace(/\s/g, '').indexOf(String(spec.date).replace(/\s/g, '')) >= 0 &&
      shortLine.replace(/\s/g, '').length <= String(spec.date).replace(/\s/g, '').length + 2) {
      shortLine = '';
    }

    var dateY = F.bottom - 34;                          /* 맨 아래 날짜·장소 */
    var ruleY = dateY - 44;                             /* 얇은 가로선 */
    var lineY = ruleY - 34;                             /* 짧은 한 줄 */
    var bigBase = lineY - Math.round(bigSize * 0.20) - 40;   /* 큰 숫자 baseline */
    var phraseY = bigBase - Math.round(bigSize * 0.78) - 26;

    var blockTop = phraseY - 54;
    var blockBottom = dateY + 10;
    var dy = 0;
    var headBottom = F.safeTop + 96;
    if (pos === 'middle') dy = Math.round((F.safeTop + F.bottom) / 2 - (blockTop + blockBottom) / 2);
    else if (pos === 'top') dy = Math.round((headBottom + 56) - blockTop);
    if (blockBottom + dy > F.bottom - 14) dy = (F.bottom - 14) - blockBottom;
    if (blockTop + dy < F.safeTop + 18) dy = (F.safeTop + 18) - blockTop;
    dateY += dy; ruleY += dy; lineY += dy; bigBase += dy; phraseY += dy;
    blockTop += dy; blockBottom += dy;

    /* 사진 밝기 — 고른 단계만큼만 (원본은 그대로) */
    var dim = photo ? shadeDim(spec) : 0;
    if (dim > 0) {
      g.fillStyle = rgba(p.scrim, dim);
      g.fillRect(0, 0, W, H);
    }

    /* 스크림 — 사진을 칙칙하게 덮던 검은 막을 크게 줄였습니다(bm-v1.67.0).
     * bm-v1.113.0 — 밝은 체육관 사진에서도 흰 글씨가 살아나도록 아래쪽을 조금 더 눌렀습니다. */
    if (img) {
      if (pos === 'middle') {
        var bTop = Math.max(0, blockTop - 170), bBot = Math.min(H, blockBottom + 130);
        var band = g.createLinearGradient(0, bTop, 0, bBot);
        band.addColorStop(0, rgba(p.scrim, 0));
        band.addColorStop(0.30, rgba(p.scrim, 0.26));
        band.addColorStop(0.5, rgba(p.scrim, 0.54));
        band.addColorStop(0.70, rgba(p.scrim, 0.26));
        band.addColorStop(1, rgba(p.scrim, 0));
        g.fillStyle = band;
        g.fillRect(0, bTop, W, bBot - bTop);
      } else if (pos === 'top') {
        var tBot = Math.min(H, blockBottom + 130);
        var topScrim = g.createLinearGradient(0, 0, 0, tBot);
        topScrim.addColorStop(0, rgba(p.scrim, 0.78));
        topScrim.addColorStop(0.55, rgba(p.scrim, 0.62));
        topScrim.addColorStop(0.82, rgba(p.scrim, 0.42));
        topScrim.addColorStop(1, rgba(p.scrim, 0));
        g.fillStyle = topScrim;
        g.fillRect(0, 0, W, tBot);
      } else {
        var startY = Math.round(H * 0.50);
        var scrim = g.createLinearGradient(0, startY, 0, H);
        scrim.addColorStop(0, rgba(p.scrim, 0));
        scrim.addColorStop(0.22, rgba(p.scrim, 0.06));
        scrim.addColorStop(0.46, rgba(p.scrim, 0.18));
        scrim.addColorStop(0.68, rgba(p.scrim, 0.36));
        scrim.addColorStop(0.85, rgba(p.scrim, 0.52));
        scrim.addColorStop(1, rgba(p.scrim, 0.58));
        g.fillStyle = scrim;
        g.fillRect(0, startY, W, H - startY);
        /* 맨 위 한 줄(워드마크)도 읽히게 아주 옅은 그라데이션 */
        var topFade = g.createLinearGradient(0, 0, 0, Math.round(H * 0.17));
        topFade.addColorStop(0, rgba(p.scrim, 0.28));
        topFade.addColorStop(1, rgba(p.scrim, 0));
        g.fillStyle = topFade;
        g.fillRect(0, 0, W, Math.round(H * 0.17));
      }
      /* 글씨 뒤에만 은은한 국소 비네트 — 사진 전체를 덮지 않는 두 번째 안전장치 */
      paintTextVignette(g, F, blockTop, blockBottom, p, pos === 'bottom' ? 0.40 : 0.34);
    }

    var ink = img ? '#ffffff' : p.text;
    var soft = img ? 'rgba(255,255,255,0.88)' : p.muted;
    var lineColor = img ? 'rgba(255,255,255,0.30)' : p.hair;
    var shadow = img ? 'rgba(0,0,0,0.58)' : 'rgba(0,0,0,0)';
    var shadowBlur = img ? 22 : 0;

    /* 맨 위 오른쪽 — 아주 작은 워드마크 하나만 (잡지 마스트헤드 자리) */
    g.textAlign = 'right';
    g.fillStyle = soft;
    g.globalAlpha = 0.55;
    tracking(g, 4.6);
    g.font = font(18, 700, MONO);
    g.shadowColor = shadow;
    g.shadowBlur = img ? 12 : 0;
    g.fillText('SHUTTLIX', W - pad, F.safeTop + 74);
    g.shadowBlur = 0;
    g.globalAlpha = 1;
    tracking(g, 0);
    g.textAlign = 'left';

    /* 제목 줄 — 대회 카드는 대회명, 오늘 카드는 고른 문구 (자간으로 결을 잡은 라벨) */
    var headText = (spec.mode === 'comp' && spec.kicker) ? spec.kicker : (spec.phrase || '');
    if (headText) {
      /* 라벨 위 짧은 포인트 선 — 잡지의 러닝헤드 자리 */
      g.save();
      g.strokeStyle = p.accent;
      g.lineWidth = 3;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(pad + 2, phraseY - 30);
      g.lineTo(pad + 46, phraseY - 30);
      g.stroke();
      g.restore();
      tracking(g, 2.2);
      var pt = fitText(g, headText, maxW, 27, 700, FONT, 17);
      g.fillStyle = isTauntPhrase(headText) ? p.accent : soft;
      g.font = font(pt.size, 700, FONT);
      g.shadowColor = img ? 'rgba(0,0,0,0.66)' : shadow;
      g.shadowBlur = img ? shadowBlur + 6 : 0;
      g.fillText(pt.text, pad, phraseY);
      g.shadowBlur = 0;
      tracking(g, 0);
    }

    /* 큰 숫자 — 화면에서 가장 큰 목소리.
     * 대회 입상 카드는 메달 색 메탈릭 그라데이션으로 채워 임팩트를 더합니다. */
    g.textAlign = 'left';
    var bigFill = ink;
    if (p.medal && spec.mode === 'comp') {
      var metal = g.createLinearGradient(pad, bigBase - bigSize, pad, bigBase);
      metal.addColorStop(0, p.medal.accent);
      metal.addColorStop(0.42, p.medal.deep);
      metal.addColorStop(0.60, p.medal.accent);
      metal.addColorStop(1, p.medal.deep);
      bigFill = metal;
    }
    g.fillStyle = bigFill;
    tracking(g, -Math.round(bigSize * 0.035));
    g.font = font(bigSize, 900, FONT);
    g.shadowColor = p.medal ? 'rgba(0,0,0,0.4)' : 'rgba(0,0,0,0.40)';
    g.shadowBlur = img ? 34 : 0;
    g.fillText(fitted.text, pad, bigBase);
    var valueW = g.measureText(fitted.text).width;
    g.shadowBlur = 0;
    tracking(g, 0);
    if (unit) {
      g.font = font(unitSize, 700, FONT);
      g.fillStyle = p.accent;
      g.shadowColor = 'rgba(0,0,0,0.34)';
      g.shadowBlur = img ? 16 : 0;
      g.fillText(unit, pad + valueW + 22, bigBase - Math.round(bigSize * 0.04));
      g.shadowBlur = 0;
    }

    /* 얇은 가로선 1개 (+ 왼쪽 짧은 포인트 선) */
    paintRule(g, pad, ruleY, maxW, lineColor, p.accent);

    /* 짧은 한 줄 — 전적이 있으면 포인트 색, 스탯이면 차분하게 */
    if (shortLine) {
      var isTag = !!spec.tagLine;
      tracking(g, isTag ? 0.4 : 0.6);
      var m = fitText(g, shortLine, maxW, isTag ? 28 : 26, isTag ? 700 : 600, FONT, 18);
      g.fillStyle = isTag ? p.accent : soft;
      g.globalAlpha = isTag ? 0.98 : 0.84;
      g.font = font(m.size, isTag ? 700 : 600, FONT);
      g.shadowColor = shadow;
      g.shadowBlur = Math.round(shadowBlur * 0.8);
      g.fillText(m.text, pad, lineY);
      g.shadowBlur = 0;
      g.globalAlpha = 1;
      tracking(g, 0);
    }

    /* 맨 아래 — 모노스페이스 날짜 · 장소 한 줄 (+ 친구 코드, bm-v1.80.0) */
    if (spec.top || (spec.showCode !== false && spec.friendCode)) {
      tracking(g, 1.4);
      var topLine = [spec.top, (spec.showCode !== false && spec.friendCode) ? spec.friendCode : ''].filter(Boolean).join('  ·  ');
      var t = fitText(g, topLine, maxW, 22, 500, MONO, 16);
      g.fillStyle = soft;
      g.globalAlpha = 0.80;
      g.font = font(t.size, 500, MONO);
      g.shadowColor = shadow;
      g.shadowBlur = Math.round(shadowBlur * 0.7);
      g.fillText(t.text, pad, dateY);
      g.shadowBlur = 0;
      g.globalAlpha = 1;
      tracking(g, 0);
    }

    /* bm-v1.112.0 — '내 3D 라켓 함께 담기'가 켜져 있으면 카드 한 모서리에 라켓 미니 카드.
     *  · 글씨 묶음(아래·가운데·위)과 날짜 줄을 가리지 않는 자리(racketTagBox)에만 그립니다. */
    if (spec.showRacket !== false && spec.racketTag) {
      paintRacketTag(g, spec, F, racketTagBox(F, spec), {});
    }
  }

  /* ============================================================
   * 영수증 — '오늘의 민턴 영수증' (bm-v1.71.0)
   *   위는 반듯하고 아래는 톱니로 찢은 크림색 종이에 날짜·체육관·운동시간·
   *   전적·컨디션을 모노스페이스로 줄 맞춰 적고, 그 아래로 큰 숫자 → 바코드 →
   *   한 줄 코멘트를 흐르게 놓습니다. 사진 위에 얹으면 힙하고, 기본 배경
   *   위에 얹으면 매거진처럼 깔끔합니다. (박스·테두리·알약 배지 없음)
   * ============================================================ */

  /* 점선 — 영수증의 구분선 */
  function dashLine(g, x1, x2, y, color, dash, gap, lw) {
    g.save();
    g.strokeStyle = color;
    g.lineWidth = lw || 1.4;
    g.beginPath();
    var step = (dash || 6) + (gap || 5);
    var x = x1;
    while (x < x2) {
      g.moveTo(x, y);
      g.lineTo(Math.min(x + (dash || 6), x2), y);
      x += step;
    }
    g.stroke();
    g.restore();
  }

  /* 바코드 막대 — 날짜·시간·숫자를 씨앗으로 굵기가 다른 세로 줄을 만듭니다.
   * 난수를 쓰지 않아 같은 카드는 늘 같은 바코드가 나옵니다(장식용). */
  function barcodeBars(seed, count) {
    var text = String(seed || 'badminton');
    var h = 7;
    for (var i = 0; i < text.length; i++) h = (h * 31 + text.charCodeAt(i)) % 100003;
    var out = [];
    for (var k = 0; k < (count || 44); k++) {
      h = (h * 48271) % 2147483647;
      var v = h % 100;
      out.push({ w: v < 34 ? 3 : (v < 78 ? 6 : 10), gap: (v % 3 === 0) ? 5 : 4 });
    }
    return out;
  }

  /* 완료한 훈련 이름 — '풋워크' / '풋워크 · 스트록' / '풋워크 · 스트록 외 2' (bm-v1.72.0)
   * 운동 시간·점수가 없는 일지(예: 11/21 · 풋워크)도 영수증에서 무엇을 했는지 보이게 합니다. */
  function doneLine(rec) {
    var done = (rec && rec.done) || [];
    done = done.filter(function (x) { return String(x || '').trim(); });
    if (!done.length) return '';
    if (done.length <= 2) return done.join(' · ');
    return done.slice(0, 2).join(' · ') + ' 외 ' + (done.length - 2);
  }

  /* 일지에 적은 한 줄 메모 — 영수증에는 18자까지만 */
  function noteLineOf(rec) {
    var t = String((rec && (rec.text || rec.note)) || '').replace(/\s+/g, ' ').trim();
    return t ? U.truncate(t, 18) : '';
  }

  /* 영수증 줄 — 일지·대회 값 그대로. 값이 없으면 화면 글(날짜·장소)에서 나눕니다. */
  function receiptRows(spec) {
    var rows = [];
    function add(key, value) {
      var v = String(value == null ? '' : value).trim();
      if (v) rows.push({ key: key, value: v });
    }
    /* '11/24 (화) · 나래울체육관' → 날짜 / 장소 */
    var topBits = String(spec.top || '').split('·').map(function (s) { return s.trim(); });
    var day = spec.date || topBits[0] || '';
    var gym = spec.gymName || topBits[1] || '';

    if (spec.mode === 'comp') {
      var c = spec.comp || {};
      add('날짜', day);
      add('대회', c.contest || spec.kicker || '');
      add('종목', c.event || '');
      add('성적', c.result || (spec.big && spec.big.value) || '');
      add('파트너', c.partner || '');
      return rows;
    }
    add('날짜', day);
    add('운동시간', spec.minutes ? spec.minutes + '분' : '');
    /* 시간·점수가 없어도 완료한 훈련과 한 줄 메모는 영수증에 남깁니다 (bm-v1.72.0) */
    add('훈련', spec.doneText || '');
    add('체육관', gym);
    add('경기', spec.recordText || '');
    add('컨디션', spec.condText || '');
    add('한 줄', spec.noteText || '');
    add('함께', spec.partnerName || '');
    add('상대', spec.rivalName || '');
    /* bm-v1.112.0 — '내 3D 라켓 함께 담기'가 켜져 있으면 장착 세트·히든·각인을 한 줄로 */
    if (spec.showRacket !== false && spec.racketTag && spec.racketTag.badges) {
      add('라켓', spec.racketTag.badges);
    }
    return rows;
  }

  /* 항목 이름과 값 사이를 잇는 점선(리더) — 진짜 영수증처럼 줄을 맞춥니다 */
  function leaderDots(g, x1, x2, y, color) {
    if (x2 - x1 < 24) return;
    g.save();
    g.fillStyle = color;
    for (var x = x1; x < x2 - 4; x += 11) g.fillRect(x, y - 4, 3, 3);
    g.restore();
  }

  function paintReceipt(g, spec, p, F) {
    var W = F.W, H = F.H, photo = photoOf(spec);
    var art = photo ? null : bgOf(spec);

    /* 1) 바탕 — 내 사진(없으면 기본 배경 사진). 종이가 주인공이라 조금 눌러 둡니다 */
    if (photo) {
      try { drawPhotoBox(g, photo, 0, 0, W, H, photoViewOf(spec), spec.filter); }
      catch (e) { photo = null; }
      if (!photo && art) paintBg(g, art.id, { x: 0, y: 0, w: W, h: H });
      else if (!photo) paintMesh(g, p, F);
    } else if (art) {
      paintBg(g, art.id, { x: 0, y: 0, w: W, h: H });
    } else {
      paintMesh(g, p, F);
    }
    var img = !!photo || (!photo && !!art);
    if (img) {
      var dim = photo ? shadeDim(spec) : 0;
      var dark = (0.30 + dim * 0.5);
      g.fillStyle = 'rgba(6,9,8,' + (dark > 0.8 ? 0.8 : dark).toFixed(2) + ')';
      g.fillRect(0, 0, W, H);
    }

    var rows = receiptRows(spec);
    var medal = (spec.mode === 'comp') ? medalOf((spec.comp && spec.comp.result) || (spec.big && spec.big.value) || '') : null;
    var accentInk = medal ? medal.deep : PAPER.ink;

    /* 2) 종이 — 내용 길이에 맞춰 늘어나고, 화면이 모자라면 통째로 줄여 절대 넘치지 않게.
     *    (bm-v1.113.0 — 예전엔 줄이 많으면 종이 아래로 글씨가 삐져나왔습니다) */
    var paperW = Math.min(W - 120, 900);
    var areaTop = F.story ? F.safeTop + 76 : 92;
    var areaBottom = F.story ? F.bottom - 76 : H - 92;
    var rowH = 62;
    var headH = 150;
    var totalH = 210;
    var footH = 176;
    var need = headH + rows.length * rowH + totalH + footH;
    var avail = areaBottom - areaTop;
    var k = Math.min(1, avail / need);
    var pw = paperW, ph = need;
    var paperY = Math.round(areaTop + (avail - ph * k) / 2);
    var px = Math.round((W - pw * k) / 2);

    g.save();
    if (k < 1) {
      g.translate(px, paperY);
      if (typeof g.scale === 'function') g.scale(k, k);
      g.translate(-px, -paperY);
    }

    /* 종이 — 위는 반듯, 아래는 톱니로 찢은 모양 */
    var tooth = 10;
    g.save();
    g.shadowColor = 'rgba(0,0,0,0.36)';
    g.shadowBlur = 46;
    g.shadowOffsetX = 0;
    g.shadowOffsetY = 18;
    g.beginPath();
    g.moveTo(px, paperY);
    g.lineTo(px + pw, paperY);
    g.lineTo(px + pw, paperY + ph - tooth);
    var teeth = 22, step = pw / teeth;
    for (var i = 0; i < teeth; i++) {
      var xr = px + pw - step * i;
      g.lineTo(xr - step / 2, paperY + ph);
      g.lineTo(xr - step, paperY + ph - tooth);
    }
    g.closePath();
    g.fillStyle = 'rgba(250,246,237,0.97)';
    g.fill();
    g.restore();

    /* 종이 결 — 아주 옅은 대각 그라데이션 (톱니 위로는 칠하지 않음) */
    var tone = g.createLinearGradient(px, paperY, px + pw, paperY + ph);
    tone.addColorStop(0, 'rgba(255,255,255,0.55)');
    tone.addColorStop(0.55, 'rgba(255,255,255,0)');
    tone.addColorStop(1, 'rgba(196,180,150,0.18)');
    g.fillStyle = tone;
    g.fillRect(px, paperY, pw, ph - tooth);

    /* 3) 안쪽 글씨 */
    var ix = Math.round(px + 64), iw = pw - 128, cx = px + pw / 2;
    var y = paperY + 86;

    function centered(text, yy, size, weight, family, color, track) {
      g.textAlign = 'center';
      g.font = font(size, weight, family);
      g.fillStyle = color;
      tracking(g, track || 0);
      g.fillText(String(text), cx, yy);
      tracking(g, 0);
      g.textAlign = 'left';
    }

    /* 머리 */
    centered('SHUTTLIX RECEIPT', y, 26, 700, MONO, PAPER.ink, 6);
    y += 40;
    centered(spec.mode === 'comp' ? '대회 인증 영수증' : '오늘의 민턴 영수증', y, 19, 600, FONT, PAPER.ink3, 1.5);
    /* 종이 오른쪽 위에 작은 라켓 한 자루(제목·날짜 글씨는 가운데라 가리지 않음) */
    if (spec.showRacket !== false && spec.racketTag && BM.racketcustom && BM.racketcustom.drawRacket) {
      BM.racketcustom.drawRacket(g, px + pw - Math.round(pw * 0.10), paperY + 104, 128, spec.racket,
        { level: spec.racketLevel || 'prime', rot: -0.14, alpha: 1 });
    }
    y += 30;
    dashLine(g, ix, ix + iw, y, 'rgba(29,27,24,0.30)', 6, 5, 1.4);

    /* 항목 — 왼쪽 이름 · 점선 리더 · 오른쪽 값 (진짜 영수증처럼 줄 맞춤) */
    y += 44;
    rows.forEach(function (r) {
      g.textAlign = 'left';
      tracking(g, 0.4);
      g.font = font(22, 600, FONT);
      g.fillStyle = PAPER.ink3;
      g.fillText(r.key, ix, y);
      var keyW = g.measureText(r.key).width;
      tracking(g, 0);
      var v = fitText(g, r.value, iw - 168, 25, 700, MONO, 15);
      g.textAlign = 'right';
      g.font = font(v.size, 700, MONO);
      var valW = g.measureText(v.text).width;
      leaderDots(g, ix + keyW + 18, ix + iw - valW - 16, y - 7, 'rgba(29,27,24,0.22)');
      g.fillStyle = PAPER.ink;
      g.fillText(v.text, ix + iw, y);
      g.textAlign = 'left';
      y += rowH;
    });

    /* 점선 + 큰 숫자 (TOTAL) */
    dashLine(g, ix, ix + iw, y - 14, 'rgba(29,27,24,0.30)', 6, 5, 1.4);
    y += 40;
    centered('TOTAL', y, 16, 700, MONO, PAPER.ink3, 5);
    y += 104;
    var bitext = String((spec.big && spec.big.value) || '') + String((spec.big && spec.big.unit) || '');
    /* 숫자 대신 훈련 이름이 들어온 카드는 조금 작게 — 종이 위에서 눈에 편하게 */
    var bigMax = spec.mode === 'comp' ? 92 : (spec.big && spec.big.textOnly ? 74 : 104);
    var bigFit = fitText(g, bitext || '—', iw, bigMax, 900, FONT, 38);
    centered(bigFit.text, y, bigFit.size, 900, FONT, PAPER.ink, -2);

    /* 전적 한 줄 — 메달 색이면 그 색으로.
     * 위 표에 이미 같은 값(경기 2승 1패)이 있으면 같은 말을 두 번 쓰지 않습니다. */
    var totalLine = spec.mode === 'comp'
      ? ((spec.comp && spec.comp.partner) ? '파트너 ' + spec.comp.partner : '')
      : (spec.recordText || (spec.bigLine || ''));
    var dupVal = rows.some(function (r) { return r.value === totalLine; });
    if (totalLine && dupVal) totalLine = '';
    if (totalLine) {
      y += 42;
      centered(totalLine, y, 26, 700, MONO, accentInk, 1.2);
    }

    /* 4) 바코드 · 한 줄 코멘트 · 감사 인사 */
    y += 24;
    dashLine(g, ix, ix + iw, y, 'rgba(29,27,24,0.30)', 6, 5, 1.4);
    y += 44;
    var seed = [spec.date, spec.top, spec.minutes, bitext, spec.phrase].join('|');
    var bars = barcodeBars(seed, 42);
    var totalW = 0;
    bars.forEach(function (b) { totalW += b.w + b.gap; });
    var bcW = Math.min(iw, totalW);
    var bx = px + (pw - bcW) / 2;
    g.fillStyle = PAPER.ink;
    bars.forEach(function (b) {
      if (bx + b.w > px + pw - (pw - bcW) / 2) return;
      g.fillRect(bx, y - 42, b.w, 46);
      bx += b.w + b.gap;
    });
    y += 44;
    if (spec.phrase) centered(spec.phrase, y, 24, 700, FONT, PAPER.ink, 0.4);
    y += 32;
    centered('* THANK YOU FOR TODAY *', y, 16, 600, MONO, PAPER.ink3, 2);

    g.restore();
  }

  /* ============================================================
   * 무드 — 숫자 숨기기 (bm-v1.67.0)
   * 땀샷·라켓샷처럼 사진이 주인공인 카드. 운동 시간·승패 숫자를 빼고
   * 사진 위에 짧은 한 줄 + 체육관·날짜 도장만 얹어 인스타 감성으로 남깁니다.
   * ============================================================ */
  function paintMood(g, spec, p, F) {
    var W = F.W, H = F.H, pad = F.pad, photo = photoOf(spec);
    var art = photo ? null : bgOf(spec);
    if (photo) {
      try { drawPhotoBox(g, photo, 0, 0, W, H, photoViewOf(spec), spec.filter); }
      catch (e) { photo = null; }
    }
    if (!photo) {
      if (art) { g.save(); clipBox(g, { x: 0, y: 0, w: W, h: H }); paintBg(g, art.id, { x: 0, y: 0, w: W, h: H }); g.restore(); }
      else paintMesh(g, p, F);
    }
    var img = !!photo || !!art;
    var dim = photo ? shadeDim(spec) : 0;
    if (dim > 0) {
      g.fillStyle = rgba(p.scrim, dim);
      g.fillRect(0, 0, W, H);
    }

    var maxW = W - pad * 2;
    var pos = textPosById(spec.textPos).id;
    var phrase = spec.phrase || '';
    var pf = fitText(g, phrase, maxW, 64, 800, FONT, 30);

    /* 도장 글씨 — 오늘은 날짜 · 체육관, 대회는 대회명 · 급수 */
    var stampText = spec.top || '';
    if (spec.mode === 'comp') {
      var cs = [spec.comp && spec.comp.contest, spec.comp && spec.comp.event].filter(Boolean).join(' · ');
      if (cs) stampText = cs;
    }
    var tag = spec.tagLine || '';
    if (spec.mode === 'comp' && !tag) tag = [spec.comp && spec.comp.result, spec.partnerLine].filter(Boolean).join(' · ');

    var metaSize = 24;

    var blockH = pf.size + 30 + (stampText ? 46 : 0) + (tag ? 36 : 0) + 12;
    var top = F.bottom - blockH - 34;
    if (pos === 'middle') top = (F.safeTop + F.bottom) / 2 - blockH / 2;
    else if (pos === 'top') top = F.safeTop + 132 + (spec.badge ? 60 : 0) + (spec.hasStamp ? 66 : 0) + 20;
    var lo = F.safeTop + 120;
    if (top < lo) top = lo;
    if (top + blockH > F.bottom - 30) top = (F.bottom - 30) - blockH;

    /* 사진 위 — 글씨 자리만 아주 옅게 눌러 주고(검은 막 대신) 그림자로 띄웁니다 */
    if (img) paintTextVignette(g, F, top - 20, top + blockH, p, 0.36);

    var ink = img ? '#ffffff' : p.text;
    var soft = img ? 'rgba(255,255,255,0.86)' : p.muted;
    var shadow = img ? 'rgba(0,0,0,0.58)' : 'rgba(0,0,0,0)';
    var shadowBlur = img ? 22 : 0;

    /* 문구 — 카드의 주인공 */
    g.textAlign = 'left';
    tracking(g, -1.2);
    g.fillStyle = ink;
    g.font = font(pf.size, 800, FONT);
    g.shadowColor = shadow;
    g.shadowBlur = shadowBlur;
    g.fillText(pf.text, pad, top + pf.size);
    g.shadowBlur = 0;
    tracking(g, 0);

    /* 짧은 포인트 선 — 테두리·알약 없이 선 하나만 (bm-v1.71.0) */
    var ruleY = top + pf.size + 22;
    g.save();
    g.strokeStyle = p.accent;
    g.lineWidth = 3.4;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(pad + 2, ruleY);
    g.lineTo(pad + 64, ruleY);
    g.stroke();
    g.restore();

    /* 날짜 · 장소 — 실선 테두리 대신 모노스페이스 한 줄 */
    if (stampText) {
      tracking(g, 1.3);
      var mt = fitText(g, stampText, maxW, metaSize, 500, MONO, 16);
      g.fillStyle = soft;
      g.font = font(mt.size, 500, MONO);
      g.textAlign = 'left';
      g.shadowColor = shadow;
      g.shadowBlur = Math.round(shadowBlur * 0.7);
      g.fillText(mt.text, pad, ruleY + 44);
      g.shadowBlur = 0;
      tracking(g, 0);
    }

    if (tag) {
      var tg = fitText(g, tag, maxW, 24, 700, FONT, 16);
      g.fillStyle = p.accent;
      g.font = font(tg.size, 700, FONT);
      g.textAlign = 'left';
      g.shadowColor = shadow;
      g.shadowBlur = shadowBlur;
      g.fillText(tg.text, pad, ruleY + (stampText ? 84 : 44));
      g.shadowBlur = 0;
    }
  }

  /* ============================================================
   * 글래스 — 사진 위 반투명 프로스트 유리 배지 (bm-v1.67.0 신규)
   * 스트라바·러닝 앱 감성: 사진은 그대로 살리고, 유리 카드 한 장에
   * 핵심 스탯(90분 · 2승 1패)과 셔틀콕 아이콘만 깔끔하게 박습니다.
   * ============================================================ */
  function paintGlass(g, spec, p, F) {
    var W = F.W, H = F.H, pad = F.pad, photo = photoOf(spec);
    var art = photo ? null : bgOf(spec);
    if (photo) {
      try { drawPhotoBox(g, photo, 0, 0, W, H, photoViewOf(spec), spec.filter); }
      catch (e) { photo = null; }
    }
    if (!photo) {
      if (art) { g.save(); clipBox(g, { x: 0, y: 0, w: W, h: H }); paintBg(g, art.id, { x: 0, y: 0, w: W, h: H }); g.restore(); }
      else paintMesh(g, p, F);
    }
    var img = !!photo || !!art;
    var dim = photo ? shadeDim(spec) : 0;
    if (dim > 0) {
      g.fillStyle = rgba(p.scrim, dim);
      g.fillRect(0, 0, W, H);
    }
    /* 유리 카드를 또렷하게 — 아래쪽만 아주 얇게 눌러 줍니다(검은 막 아님) */
    if (img) {
      var dg = g.createLinearGradient(0, H * 0.58, 0, H);
      dg.addColorStop(0, 'rgba(0,0,0,0)');
      dg.addColorStop(1, rgba(p.scrim, 0.24));
      g.fillStyle = dg;
      g.fillRect(0, H * 0.58, W, H * 0.42);
    }

    var mood = spec.showNums === false;
    var pos = textPosById(spec.textPos).id;
    var innerX = pad + 26;
    var maxW = W - (pad + 26) * 2;
    /* 머리줄 — 오늘은 날짜·체육관, 대회는 대회명(종목) */
    var headText = (spec.mode === 'comp' ? (spec.metaLine || spec.top) : spec.top) || '';
    var headline = mood ? '' : (spec.bigLine || '');
    var hl = headline ? fitText(g, headline, maxW - 20, 46, 800, FONT, 24) : null;
    var pf = spec.phrase ? fitText(g, spec.phrase, maxW, 25, 600, FONT, 15) : null;
    var tag = spec.tagLine || '';

    var cardH = 106 + (hl ? 62 : 0) + (pf ? 40 : 0) + (tag ? 34 : 0);
    var cardX = pad, cardW = W - pad * 2;
    var headBottom = F.safeTop + 132 + (spec.badge ? 60 : 0) + (spec.hasStamp ? 66 : 0);
    var cardY = F.bottom - 76 - cardH;
    if (pos === 'middle') cardY = (F.safeTop + F.bottom) / 2 - cardH / 2;
    else if (pos === 'top') cardY = headBottom + 22;
    if (cardY < headBottom + 10) cardY = headBottom + 10;
    if (cardY + cardH > F.bottom - 30) cardY = (F.bottom - 30) - cardH;

    /* 유리 — 사진을 흐리게 비추는 프로스트 레이어 + 반투명 다크 + 1px 유리 테두리 */
    g.save();
    roundRect(g, cardX, cardY, cardW, cardH, 34);
    g.clip();
    if (photo && canFilter(g)) {
      g.filter = 'blur(26px) saturate(1.05)';
      try { drawCover(g, photo, 0, 0, W, H, photoViewOf(spec)); } catch (e2) { /* 무시 */ }
      g.filter = 'none';
    }
    var glass = g.createLinearGradient(0, cardY, 0, cardY + cardH);
    glass.addColorStop(0, 'rgba(16,22,20,0.46)');
    glass.addColorStop(0.5, 'rgba(10,14,13,0.52)');
    glass.addColorStop(1, 'rgba(6,9,8,0.60)');
    g.fillStyle = glass;
    g.fillRect(cardX, cardY, cardW, cardH);
    /* 유리 위쪽 빛 반사 한 줄 */
    var shine = g.createLinearGradient(0, cardY, 0, cardY + 70);
    shine.addColorStop(0, 'rgba(255,255,255,0.16)');
    shine.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = shine;
    g.fillRect(cardX, cardY, cardW, 70);
    g.restore();

    g.save();
    g.strokeStyle = 'rgba(255,255,255,0.34)';
    g.lineWidth = 1.4;
    roundRect(g, cardX, cardY, cardW, cardH, 34);
    g.stroke();
    g.strokeStyle = 'rgba(255,255,255,0.10)';
    g.lineWidth = 1;
    roundRect(g, cardX + 2, cardY + 2, cardW - 4, cardH - 4, 32);
    g.stroke();
    g.restore();

    /* 포인트 세로 막대 — 메달·카드 색을 유리 안으로 */
    g.save();
    g.fillStyle = p.accent;
    roundRect(g, cardX + 26, cardY + 30, 4, 30, 2);
    g.fill();
    g.restore();

    /* 머리줄 — 셔틀콕 아이콘 + 날짜 · 체육관 */
    paintShuttle(g, cardX + 62, cardY + 52, 34, 'rgba(255,255,255,0.9)');
    tracking(g, 0.8);
    var ht = fitText(g, headText, maxW - 80, 21, 600, MONO, 15);
    g.fillStyle = 'rgba(255,255,255,0.82)';
    g.font = font(ht.size, 600, MONO);
    g.textAlign = 'left';
    g.shadowColor = 'rgba(0,0,0,0.3)';
    g.shadowBlur = 10;
    g.fillText(ht.text, cardX + 90, cardY + 60);
    g.shadowBlur = 0;
    tracking(g, 0);

    var y = cardY + 98;
    /* 핵심 스탯 — 90분 · 2승 1패 (대회 카드는 메달 색 그라데이션) */
    if (hl) {
      tracking(g, -1);
      if (p.medal && spec.mode === 'comp') {
        var hiMetal = g.createLinearGradient(innerX, y, innerX, y + hl.size);
        hiMetal.addColorStop(0, p.medal.accent);
        hiMetal.addColorStop(0.55, p.medal.deep);
        hiMetal.addColorStop(1, p.medal.accent);
        g.fillStyle = hiMetal;
      } else {
        g.fillStyle = '#ffffff';
      }
      g.font = font(hl.size, 800, FONT);
      g.fillText(hl.text, innerX, y + hl.size * 0.72);
      tracking(g, 0);
      y += 62;
    }
    /* 한 줄 문구 */
    if (pf) {
      g.fillStyle = 'rgba(255,255,255,0.90)';
      g.font = font(pf.size, 600, FONT);
      g.fillText(pf.text, innerX, y + 18);
      y += 40;
    }
    /* 파트너·라이벌 전적 */
    if (tag) {
      var tg = fitText(g, tag, maxW, 21, 700, FONT, 14);
      g.fillStyle = p.accent;
      g.font = font(tg.size, 700, FONT);
      g.fillText(tg.text, innerX, y + 16);
    }

    /* 브랜드 — 유리 카드 오른쪽 위 아주 작게 */
    g.textAlign = 'right';
    tracking(g, 2.6);
    g.fillStyle = 'rgba(255,255,255,0.44)';
    g.font = font(15, 700, FONT);
    g.fillText('SHUTTLIX', cardX + cardW - 26, cardY + 60);
    tracking(g, 0);
    g.textAlign = 'left';
  }

  /* ============================================================
   * 필름 — 오프화이트 여백 프레임 + 모노스페이스 한 줄 + 셔틀콕 스탬프
   * ============================================================ */
  function filmBox(F) {
    var x = 64, w = F.W - 128;
    /* 스토리에서는 위 안전 여백 아래에 제목 한 줄 자리를 더 둡니다 */
    var y = F.story ? F.safeTop + 68 : 74;
    var bottom = F.story ? F.bottom - 236 : F.H - 268;
    return { x: x, y: y, w: w, h: bottom - y };
  }

  /* 필름 가장자리 구멍(퍼포레이션) — 35mm 필름 한 컷처럼 보이게 (bm-v1.113.0)
   *  · 위·아래 종이 여백에만 작게. 사진·글씨 자리는 건드리지 않습니다. */
  function filmHoles(g, F) {
    var w = 24, h = 15, gap = 17, margin = 44;
    var rows = [
      { y: F.story ? F.safeTop + 10 : 20 },
      { y: (F.story ? F.bottom : F.H) - 34 }
    ];
    g.save();
    g.fillStyle = 'rgba(29,27,24,0.13)';
    rows.forEach(function (r) {
      for (var x = margin; x + w <= F.W - margin; x += w + gap) {
        roundRect(g, x, r.y, w, h, 3);
        g.fill();
      }
    });
    g.restore();
  }

  function paintFilmPaper(g, F) {
    var paper = g.createLinearGradient(0, 0, F.W, F.H);
    paper.addColorStop(0, PAPER.bg0);
    paper.addColorStop(0.5, PAPER.bg1);
    paper.addColorStop(1, PAPER.bg2);
    g.fillStyle = paper;
    g.fillRect(0, 0, F.W, F.H);
    /* 종이 가장자리에 아주 옅게 스며드는 그늘 — 인화지 느낌 */
    var edge = g.createRadialGradient(F.W * 0.5, F.H * 0.46, Math.min(F.W, F.H) * 0.30,
      F.W * 0.5, F.H * 0.46, Math.max(F.W, F.H) * 0.78);
    edge.addColorStop(0, 'rgba(120,104,76,0)');
    edge.addColorStop(1, 'rgba(120,104,76,0.10)');
    g.fillStyle = edge;
    g.fillRect(0, 0, F.W, F.H);
    /* 필름 한 컷 감성 — 위·아래 퍼포레이션 */
    filmHoles(g, F);
  }

  /* 사진 없이 만든 필름 카드 — 빈 상자가 아니라 '코트를 그린 필름 한 장'처럼 */
  function paintCourtSketch(g, x, y, w, h, color) {
    var topL = [x + w * 0.17, y + h * 0.17], topR = [x + w * 0.83, y + h * 0.17];
    var botL = [x + w * 0.05, y + h * 0.88], botR = [x + w * 0.95, y + h * 0.88];
    function lerp(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; }
    g.save();
    g.strokeStyle = color;
    g.lineWidth = 3;
    g.lineCap = 'round';
    /* 외곽 */
    g.beginPath();
    g.moveTo(topL[0], topL[1]);
    g.lineTo(topR[0], topR[1]);
    g.lineTo(botR[0], botR[1]);
    g.lineTo(botL[0], botL[1]);
    g.closePath();
    g.stroke();
    /* 네트 */
    var nl = lerp(topL, botL, 0.5), nr = lerp(topR, botR, 0.5);
    g.beginPath();
    g.moveTo(nl[0], nl[1]);
    g.lineTo(nr[0], nr[1]);
    g.moveTo(nl[0], nl[1] - h * 0.03);
    g.lineTo(nr[0], nr[1] - h * 0.03);
    g.stroke();
    /* 숏 서비스 라인 · 롱 서비스 라인 */
    var t1 = lerp(topL, botL, 0.30), t2 = lerp(topR, botR, 0.30);
    var b1 = lerp(topL, botL, 0.72), b2 = lerp(topR, botR, 0.72);
    g.beginPath();
    g.moveTo(t1[0], t1[1]); g.lineTo(t2[0], t2[1]);
    g.moveTo(b1[0], b1[1]); g.lineTo(b2[0], b2[1]);
    g.stroke();
    /* 센터 라인 */
    g.beginPath();
    g.moveTo((nl[0] + nr[0]) / 2, nl[1]);
    g.lineTo((b1[0] + b2[0]) / 2, b1[1]);
    g.moveTo((nl[0] + nr[0]) / 2, nl[1]);
    g.lineTo((t1[0] + t2[0]) / 2, t1[1]);
    g.stroke();
    g.restore();
  }

  function paintFilmPlaceholder(g, box, p) {
    var grad = g.createLinearGradient(box.x, box.y, box.x + box.w, box.y + box.h);
    grad.addColorStop(0, '#F2EBDE');
    grad.addColorStop(0.5, '#E4DAC8');
    grad.addColorStop(1, '#CDBFa8');
    roundRect(g, box.x, box.y, box.w, box.h, 3);
    g.fillStyle = grad;
    g.fill();
    /* 왼쪽 위에서 스며드는 빛 */
    var lx = box.x + box.w * 0.24, ly = box.y + box.h * 0.16;
    var rad = g.createRadialGradient(lx, ly, 4, lx, ly, box.w * 0.75);
    rad.addColorStop(0, 'rgba(255,255,255,0.55)');
    rad.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = rad;
    g.fillRect(box.x, box.y, box.w, box.h);
    /* 코트 선을 옅게 — 사진 없는 카드도 '필름 한 장'처럼 */
    paintCourtSketch(g, box.x, box.y, box.w, box.h, 'rgba(255,255,255,0.5)');
    /* 오른쪽 아래 작은 셔틀콕 */
    paintShuttle(g, box.x + box.w * 0.82, box.y + box.h * 0.8, box.w * 0.1, 'rgba(255,255,255,0.55)');
  }

  function paintFilm(g, spec, p, F) {
    var W = F.W, H = F.H;
    paintFilmPaper(g, F);
    var box = filmBox(F), photo = photoOf(spec);
    var art = photo ? null : bgOf(spec);
    var pos = textPosById(spec.textPos).id;
    var cap = filmCaption(box, pos);

    if (photo || art) {
      /* 얇은 그림자 — 종이 위에 사진 한 장 */
      g.save();
      g.shadowColor = 'rgba(28,24,18,0.24)';
      g.shadowBlur = 36;
      g.shadowOffsetX = 0;
      g.shadowOffsetY = 14;
      roundRect(g, box.x, box.y, box.w, box.h, 3);
      g.fillStyle = '#ded6c8';
      g.fill();
      g.restore();

      g.save();
      roundRect(g, box.x, box.y, box.w, box.h, 3);
      g.clip();
      if (photo) {
        try { drawPhotoBox(g, photo, box.x, box.y, box.w, box.h, photoViewOf(spec), spec.filter); }
        catch (e) { photo = null; paintFilmPlaceholder(g, box, p); }
      }
      if (!photo) {
        if (art) paintBg(g, art.id, box);
        else paintFilmPlaceholder(g, box, p);
      }
      var dim = photo ? shadeDim(spec) : 0;
      if (dim > 0) {
        g.fillStyle = rgba([24, 19, 11], dim * 0.9);
        g.fillRect(box.x, box.y, box.w, box.h);
      }
      /* 사진 위에 글씨를 얹는 자리(가운데·위)에서만 부드러운 스크림 */
      if (cap.onPhoto) filmScrim(g, cap, p, cap.pos);
      g.restore();
    } else {
      paintFilmPlaceholder(g, box, p);
    }

    /* 얇은 테두리 (0~4px 둥근 모서리) */
    g.save();
    g.strokeStyle = 'rgba(30,26,20,0.16)';
    g.lineWidth = 2;
    roundRect(g, box.x, box.y, box.w, box.h, 3);
    g.stroke();
    g.strokeStyle = 'rgba(255,255,255,0.42)';
    g.lineWidth = 1;
    roundRect(g, box.x + 2, box.y + 2, box.w - 4, box.h - 4, 2);
    g.stroke();
    g.restore();

    /* 사진 위 필름 날짜 스탬프 — 필름 카메라로 찍은 것처럼 (bm-v1.113.0)
     *  · 사진 오른쪽 아래에 아주 작게 '11 30 '26' 형태로만 (시각은 일지에 없어 지어내지 않음) */
    if (photo && cap.pos === 'bottom') {
      var stamp = filmDateStamp(spec.date || spec.top);
      if (stamp) {
        g.save();
        g.textAlign = 'right';
        g.font = font(Math.max(20, Math.round(box.w * 0.021)), 700, MONO);
        tracking(g, 2);
        g.fillStyle = 'rgba(255,176,96,0.92)';
        g.shadowColor = 'rgba(60,24,0,0.55)';
        g.shadowBlur = 10;
        g.fillText(stamp, box.x + box.w - Math.round(box.w * 0.035), box.y + box.h - Math.round(box.h * 0.035));
        g.shadowBlur = 0;
        tracking(g, 0);
        g.textAlign = 'left';
        g.restore();
      }
    }

    /* 캡션 3줄 — '아래'는 여백에, '가운데'·'위'는 사진 위에 */
    filmCaptionText(g, spec, p, F, box, cap);

    /* bm-v1.112.0 — '내 3D 라켓 함께 담기'가 켜져 있으면 캡션 오른쪽 빈 자리에 작은 라켓.
     *  · '아래' 배치(인화지 여백)에서만 — 글씨 최대 폭(tw − 156) 밖이라 캡션을 가리지 않습니다. */
    if (spec.showRacket !== false && spec.racketTag && cap.pos === 'bottom' &&
      BM.racketcustom && BM.racketcustom.drawRacket) {
      BM.racketcustom.drawRacket(g, F.W - 118, cap.l1 + 32, 120, spec.racket,
        { level: spec.racketLevel || 'prime', rot: -0.12, alpha: 1 });
    }

    /* 브랜드 — 아주 작게 */
    g.textAlign = 'right';
    g.fillStyle = PAPER.ink3;
    tracking(g, 2.4);
    g.font = font(17, 700, FONT);
    g.fillText('SHUTTLIX', W - 64, F.story ? F.bottom - 8 : H - 38);
    tracking(g, 0);
    g.textAlign = 'left';
  }

  /* 필름 날짜 스탬프 글자 — '11/30 (월)' → '11 30 '26' */
  function filmDateStamp(text) {
    var m = /(\d{1,2})\s*\/\s*(\d{1,2})/.exec(String(text || ''));
    if (!m) return '';
    var mm = ('0' + m[1]).slice(-2), dd = ('0' + m[2]).slice(-2);
    var y = String(new Date().getFullYear()).slice(2);
    return mm + ' ' + dd + " '" + y;
  }

  /* 필름 캡션 3줄 — '아래'는 인화지 아래 여백, '가운데'·'위'는 사진 위에 얹습니다. */
  function filmCaption(box, pos) {
    var tx = box.x + 4, tw = box.w - 8;
    if (pos === 'middle') {
      var mid = box.y + box.h * 0.5 + 18;
      return {
        onPhoto: true, pos: pos, tx: tx, tw: tw,
        phraseY: mid - 136, l1: mid - 96, rule: mid - 80, l2: mid - 22, l3: mid + 24,
        bandTop: box.y + box.h * 0.5 - 210, bandBot: Math.min(box.y + box.h, box.y + box.h * 0.5 + 120)
      };
    }
    if (pos === 'top') {
      return {
        onPhoto: true, pos: pos, tx: tx, tw: tw,
        phraseY: box.y + 70, l1: box.y + 112, rule: box.y + 128, l2: box.y + 186, l3: box.y + 232,
        bandTop: box.y, bandBot: Math.min(box.y + box.h, box.y + 330)
      };
    }
    /* 아래 — 인화지 아래 여백에 제목 → 날짜 → 스탯 → 한 줄 */
    var b1 = box.y + box.h + 52;
    return { onPhoto: false, pos: 'bottom', tx: tx, tw: tw, phraseY: b1, l1: b1 + 40, rule: b1 + 56, l2: b1 + 114, l3: b1 + 160 };
  }

  /* 사진 위 캡션 스크림 — 가운데는 자리 위아래로 부드럽게, 위는 위에서 아래로 */
  function filmScrim(g, cap, p, pos) {
    var top = Math.max(0, cap.bandTop), bot = Math.max(top + 1, cap.bandBot);
    var grad = g.createLinearGradient(0, top, 0, bot);
    var dark = rgba([18, 15, 10], 0);
    if (pos === 'middle') {
      grad.addColorStop(0, dark);
      grad.addColorStop(0.22, rgba([18, 15, 10], 0.46));
      grad.addColorStop(0.5, rgba([18, 15, 10], 0.56));
      grad.addColorStop(0.78, rgba([18, 15, 10], 0.46));
      grad.addColorStop(1, dark);
    } else {
      grad.addColorStop(0, rgba([18, 15, 10], 0.60));
      grad.addColorStop(0.55, rgba([18, 15, 10], 0.36));
      grad.addColorStop(1, dark);
    }
    g.fillStyle = grad;
    g.fillRect(cap.tx - 4, top, cap.tw + 8, bot - top);
  }

  /* 필름 캡션 3줄 — 사진 밖이면 종이 잉크, 사진 위면 흰 글씨 */
  function filmCaptionText(g, spec, p, F, box, cap) {
    var tx = cap.tx, tw = cap.tw;
    var on = cap.onPhoto;
    var inkMain = on ? '#ffffff' : PAPER.ink;
    var inkSub = on ? 'rgba(255,255,255,0.88)' : PAPER.ink2;
    var ruleColor = on ? 'rgba(255,255,255,0.36)' : 'rgba(29,27,24,0.14)';

    /* 제목 — 고른 문구 */
    if (spec.phrase) {
      var pt = fitText(g, spec.phrase, tw - 60, 28, 700, FONT, 16);
      g.textAlign = 'left';
      g.fillStyle = inkMain;
      g.font = font(pt.size, 700, FONT);
      tracking(g, 1.2);
      g.fillText(pt.text, tx, cap.phraseY);
      tracking(g, 0);
    }

    /* 1줄 — 모노스페이스 날짜 · 체육관 */
    g.textAlign = 'left';
    if (spec.top) {
      tracking(g, 0.8);
      var t = fitText(g, spec.top, tw - 150, 23, 500, MONO, 17);
      g.fillStyle = inkSub;
      g.font = font(t.size, 500, MONO);
      g.fillText(t.text, tx, cap.l1);
      tracking(g, 0);
    }
    paintRule(g, tx, cap.rule, tw - 160, ruleColor, p.accent);

    /* 2줄 — 핵심 스탯 한 줄 (굵게). 숫자 숨기기(오늘 카드)에서는 이 줄을 비웁니다 */
    var line2 = (spec.mode === 'today' && spec.showNums === false) ? '' : (spec.bigLine || '');
    if (line2) {
      tracking(g, -0.8);
      var b = fitText(g, line2, tw - 156, 42, 800, FONT, 26);
      g.fillStyle = inkMain;
      g.font = font(b.size, 800, FONT);
      g.fillText(b.text, tx, cap.l2);
      tracking(g, 0);
    }

    /* 3줄 — 얇은 한 줄 (파트너·라이벌 전적이 있으면 그 줄이 먼저) */
    var third = spec.tagLine || spec.metaLine;
    if (third) {
      tracking(g, 0.2);
      var m = fitText(g, third, tw - 156, 26, 500, FONT, 17);
      g.fillStyle = inkSub;
      g.font = font(m.size, 500, FONT);
      g.fillText(m.text, tx, cap.l3);
      tracking(g, 0);
    }

    /* 오른쪽 아래 작은 포인트 선 — 셔틀콕 도장 대신 담백하게 (bm-v1.71.0) */
    if (!on) {
      g.save();
      g.strokeStyle = p.accent;
      g.lineWidth = 2;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(F.W - 152, cap.l2 - 8);
      g.lineTo(F.W - 104, cap.l2 - 8);
      g.stroke();
      g.restore();
    }
  }

  /* ============================================================
   * 스티커 — 배경 투명 · 얇은 글씨 + 큰 숫자 + 셔틀콕 라인
   * ============================================================ */

  /* 스티커 글씨 색 — 흰색(기본) · 라임 · 골드 3색 (bm-v1.73.0)
   *  · 내 사진 톤(어두운 코트·따뜻한 조명)에 맞춰 고르라고 넣었습니다.
   *  · 색은 기기(localStorage)에 기억하고, 투명 PNG에 그 색 그대로 그립니다. */
  var STICKER_INKS = [
    { id: 'white', name: '흰색', fill: '#ffffff' },
    { id: 'lime', name: '라임', fill: '#ccff4d' },
    { id: 'gold', name: '골드', fill: '#ffd166' }
  ];

  function inkById(id) {
    var v = String(id || '');
    for (var i = 0; i < STICKER_INKS.length; i++) if (STICKER_INKS[i].id === v) return STICKER_INKS[i];
    return STICKER_INKS[0];
  }

  /* 스티커 — 배경 투명 · 스토리에 얹는 한 덩어리 (bm-v1.113.0 리디자인)
   *  · 왼쪽 얇은 포인트 선 + 문구 → 큰 숫자 → 한 줄. 사진 위 어디에 얹어도 읽히게
   *    흰 글씨에 얇은 테두리·그림자를 함께 씁니다.
   *  · 투명 PNG 라 배경 사각형은 절대 칠하지 않습니다(테스트도 이걸 지킵니다). */
  function paintSticker(g, spec, p, F) {
    if (spec.showNums === false) { paintStickerMood(g, spec, p, F); return; }
    var ink = inkById(spec.ink);
    var inkFill = ink.fill;
    /* 흰색일 때는 예전 그대로(단위·포인트는 카드 색), 색을 고르면 글씨 전체가 그 색 */
    var inkOn = ink.id !== 'white';
    var pad = F.pad;
    var maxW = F.W - pad * 2;
    var tx = pad + 30;                       /* 포인트 선 오른쪽에서 글씨 시작 */
    var textW = maxW - 30;

    var bitext = String((spec.big && spec.big.value) || '');
    var unit = String((spec.big && spec.big.unit) || '');
    var unitSize = Math.round(F.story ? 52 : 48);
    var unitW = unit ? (function () { g.font = font(unitSize, 700, FONT); return g.measureText(unit).width + 16; })() : 0;
    var fitted = fitText(g, bitext, textW - unitW, F.story ? 208 : 192, 900, FONT, 54);
    var bigSize = fitted.size;

    var labelY = F.bottom - 46;
    var bigBase = labelY - Math.round(bigSize * 0.30) - 34;
    var phraseSize = 32;
    var phraseBase = bigBase - Math.round(bigSize * 0.80) - 14;

    /* 글씨 위치 3단 — 투명이라 사진 위 어디든 놓을 수 있습니다 */
    var pos = textPosById(spec.textPos).id;
    var blockTop = phraseBase - phraseSize - 56;   /* 위쪽 셔틀콕 자리까지 포함 */
    var blockBottom = labelY + 12;
    var dy = 0;
    if (pos === 'middle') dy = Math.round((F.safeTop + F.bottom) / 2 - (blockTop + blockBottom) / 2);
    else if (pos === 'top') dy = Math.round((F.safeTop + 150) - blockTop);
    if (blockTop + dy < F.safeTop + 40) dy = (F.safeTop + 40) - blockTop;
    if (blockBottom + dy > F.bottom - 8) dy = (F.bottom - 8) - blockBottom;
    labelY += dy; bigBase += dy; phraseBase += dy; blockTop += dy; blockBottom += dy;

    g.textAlign = 'left';
    g.lineJoin = 'round';

    /* 작은 셔틀콕 + 왼쪽 포인트 선 — 스티커 한 덩어리를 묶어 줍니다 */
    g.save();
    g.shadowColor = 'rgba(0,0,0,0.42)';
    g.shadowBlur = 14;
    paintShuttle(g, pad + 17, blockTop + 20, 30, p.accent);
    g.restore();
    g.save();
    g.strokeStyle = p.accent;
    g.lineWidth = 6;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(pad + 2, blockTop + 50);
    g.lineTo(pad + 2, labelY);
    g.stroke();
    g.restore();

    function stickerLine(text, x, y, size, weight, fill, alpha, track) {
      g.font = font(size, weight, FONT);
      tracking(g, track || 0);
      g.strokeStyle = 'rgba(0,0,0,0.28)';
      g.lineWidth = Math.max(3, size * 0.05);
      outlineText(g, text, x, y);
      g.fillStyle = fill;
      g.globalAlpha = alpha == null ? 1 : alpha;
      g.shadowColor = 'rgba(0,0,0,0.5)';
      g.shadowBlur = 22;
      g.fillText(text, x, y);
      g.shadowBlur = 0;
      g.globalAlpha = 1;
      tracking(g, 0);
    }

    /* 문구 — 작은 라벨 */
    if (spec.phrase) {
      var pt = fitText(g, spec.phrase, textW - 40, phraseSize, 700, FONT, 15);
      stickerLine(pt.text, tx, phraseBase, pt.size, 700, inkFill, 0.96, 1.4);
    }

    /* 큰 숫자 — 어떤 사진 위에 얹어도 또렷하게 */
    stickerLine(fitted.text, tx, bigBase, bigSize, 900, inkFill, 1, -Math.round(bigSize * 0.03));
    var valueW = (function () { g.font = font(bigSize, 900, FONT); return g.measureText(fitted.text).width; })();
    if (unit) {
      stickerLine(unit, tx + valueW + 16, bigBase - Math.round(bigSize * 0.04), unitSize, 700,
        inkOn ? inkFill : p.accent, 1, 0);
    }

    /* 맨 아래 한 줄 — 전적이 있으면 그 줄, 없으면 날짜 (같은 날짜를 두 번 쓰지 않음) */
    var third = spec.tagLine || spec.label || '';
    if (third) {
      var l = fitText(g, third, textW - 30, 24, 500, FONT, 16);
      stickerLine(l.text, tx, labelY, l.size, 500, inkOn ? inkFill : 'rgba(255,255,255,0.92)', 0.94, 0.6);
    }
  }

  /* 스티커 무드 — 숫자 없이 문구·날짜만 (땀샷·라켓샷 스토리용) */
  function paintStickerMood(g, spec, p, F) {
    var ink = inkById(spec.ink);
    var inkOn = ink.id !== 'white';
    var pad = F.pad, maxW = F.W - pad * 2;
    var tx = pad + 30, textW = maxW - 30;
    var pos = textPosById(spec.textPos).id;
    var pf = fitText(g, spec.phrase || '', textW - 36, 46, 800, FONT, 22);
    var stamp = spec.top || '';
    var tag = spec.tagLine || '';
    var blockH = pf.size + 26 + (stamp ? 32 : 0) + (tag ? 30 : 0);
    var top = F.bottom - blockH - 34;
    if (pos === 'middle') top = (F.safeTop + F.bottom) / 2 - blockH / 2;
    else if (pos === 'top') top = F.safeTop + 120;
    if (top < F.safeTop + 40) top = F.safeTop + 40;
    if (top + blockH > F.bottom - 10) top = (F.bottom - 10) - blockH;

    function stickerText(text, x, y, size, weight, fill, alpha) {
      g.font = font(size, weight, FONT);
      g.strokeStyle = 'rgba(0,0,0,0.30)';
      g.lineWidth = Math.max(3, size * 0.05);
      outlineText(g, text, x, y);
      g.fillStyle = fill;
      g.globalAlpha = alpha == null ? 1 : alpha;
      g.shadowColor = 'rgba(0,0,0,0.5)';
      g.shadowBlur = 22;
      g.fillText(text, x, y);
      g.shadowBlur = 0;
      g.globalAlpha = 1;
    }

    g.textAlign = 'left';
    g.lineJoin = 'round';
    /* 포인트 세로 선 */
    g.save();
    g.strokeStyle = p.accent;
    g.lineWidth = 6;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(pad + 2, top + 4);
    g.lineTo(pad + 2, top + blockH - 4);
    g.stroke();
    g.restore();

    stickerText(pf.text, tx, top + pf.size * 0.86, pf.size, 800, ink.fill, 1);
    var y = top + pf.size + 14;
    if (stamp) {
      tracking(g, 1);
      stickerText(stamp, tx, y + 10, 21, 600, inkOn ? ink.fill : 'rgba(255,255,255,0.9)', 0.92);
      tracking(g, 0);
    }
    if (tag) {
      stickerText(tag, tx, y + (stamp ? 42 : 10), 21, 700, inkOn ? ink.fill : p.accent, 0.96);
    }
  }

  /* 챔피언 골드 프레임 그리기 (bm-v1.64.0) — 대회 인증 카드 위에 마지막으로 덮습니다.
   * 메탈릭 골드 이중 테두리 + 네 모서리 월계관 잎. 사진·배경·필름 종이 위에서도 또렷합니다. */
  function paintLeaf(g, x, y, rot, len, color) {
    g.save();
    g.translate(x, y);
    g.rotate(rot);
    g.fillStyle = color;
    g.beginPath();
    if (typeof g.ellipse === 'function') g.ellipse(0, 0, len * 0.34, len, 0, 0, Math.PI * 2);
    else g.arc(0, 0, len * 0.5, 0, Math.PI * 2);
    g.fill();
    g.restore();
  }

  function paintChampFrame(g, F, p) {
    var gold = '#e8c26a';
    var goldSoft = 'rgba(232,194,106,0.62)';
    var inset = Math.round(F.W * 0.019);
    var inner = inset + Math.round(F.W * 0.011);
    var lw = Math.max(2, Math.round(F.W * 0.0035));
    g.save();
    /* 바깥 얇은 선 + 안쪽 금빛 선 — rect + stroke 로 그립니다(사각 박스 대신 프레임 선) */
    g.strokeStyle = goldSoft; g.lineWidth = Math.max(1.5, lw * 0.7);
    g.beginPath(); g.rect(inset, inset, F.W - inset * 2, F.H - inset * 2); g.stroke();
    g.strokeStyle = gold; g.lineWidth = lw * 1.7;
    g.beginPath(); g.rect(inner, inner, F.W - inner * 2, F.H - inner * 2); g.stroke();
    /* 네 모서리 월계관 — 가로·세로 가지에 잎 3장씩 */
    var s = Math.round(F.W * 0.046);
    var corners = [
      { x: inner, y: inner, dx: 1, dy: 1 },
      { x: F.W - inner, y: inner, dx: -1, dy: 1 },
      { x: inner, y: F.H - inner, dx: 1, dy: -1 },
      { x: F.W - inner, y: F.H - inner, dx: -1, dy: -1 }
    ];
    corners.forEach(function (c) {
      for (var i = 0; i < 3; i++) {
        var k = s * (0.66 + i * 0.64);
        var len = s * (0.52 - i * 0.07);
        paintLeaf(g, c.x + c.dx * k, c.y + c.dy * s * 0.17, Math.PI / 2, len, gold);
        paintLeaf(g, c.x + c.dx * s * 0.17, c.y + c.dy * k, 0, len, gold);
      }
    });
    g.restore();
  }

  /* ============================================================
   * 스탬프 · 메달 임팩트 · 하이라이트 배지 (bm-v1.67.0)
   * ============================================================ */

  /* 메달 색을 카드 포인트 색으로 — 규칙선·단위·스탬프가 한 번에 메달 색이 됩니다 */
  function medalPalette(p, medal) {
    if (!medal) return p;
    var out = {};
    Object.keys(p).forEach(function (k) { out[k] = p[k]; });
    out.accent = medal.accent;
    out.onAccent = medal.ink;
    out.hair = 'rgba(255,255,255,0.20)';
    out.glow = medal.glow;
    out.medal = medal;
    return out;
  }

  /* 메달 원반 — 메탈릭 그라데이션 + 안쪽 링 + 순위 숫자 */
  function paintMedalDisc(g, cx, cy, r, medal) {
    var grad = g.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
    grad.addColorStop(0, medal.accent);
    grad.addColorStop(0.52, medal.deep);
    grad.addColorStop(1, medal.accent);
    g.save();
    g.fillStyle = grad;
    g.beginPath();
    g.arc(cx, cy, r, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = 'rgba(255,255,255,0.62)';
    g.lineWidth = Math.max(1.1, r * 0.07);
    g.beginPath();
    g.arc(cx, cy, r * 0.84, 0, Math.PI * 2);
    g.stroke();
    if (medal.mark) {
      g.fillStyle = medal.ink;
      g.font = font(r * 1.02, 900, FONT);
      g.textAlign = 'center';
      g.fillText(medal.mark, cx, cy + r * 0.36);
      g.textAlign = 'left';
    }
    g.restore();
  }

  /* 반짝이 — 고정된 자리라 늘 같은 그림(카드마다 달라지지 않게) */
  function paintSparkles(g, F, medal) {
    var pts = [
      [0.74, 0.095, 8], [0.88, 0.05, 5], [0.66, 0.17, 3.6],
      [0.95, 0.15, 3.2], [0.81, 0.225, 2.8], [0.58, 0.075, 2.2],
      [0.92, 0.255, 2.0], [0.70, 0.28, 1.8]
    ];
    g.save();
    g.fillStyle = medal.sparkle;
    pts.forEach(function (pt, i) {
      var x = F.W * pt[0], y = F.safeTop + F.H * 0.06 + F.H * pt[1] * 0.5;
      var r = pt[2] * (medal.key === 'challenger' ? 0.8 : 1);
      g.globalAlpha = 0.82 - i * 0.06;
      /* 네 갈래 반짝이 */
      g.beginPath();
      g.moveTo(x, y - r);
      g.lineTo(x + r * 0.26, y - r * 0.26);
      g.lineTo(x + r, y);
      g.lineTo(x + r * 0.26, y + r * 0.26);
      g.lineTo(x, y + r);
      g.lineTo(x - r * 0.26, y + r * 0.26);
      g.lineTo(x - r, y);
      g.lineTo(x - r * 0.26, y - r * 0.26);
      g.closePath();
      g.fill();
    });
    g.restore();
  }

  /* 메달 광택 — 오른쪽 위에서 은은하게 번지는 빛 */
  function paintMedalGlow(g, F, medal) {
    var cx = F.W * 0.86, cy = F.safeTop + F.H * 0.09;
    var rad = g.createRadialGradient(cx, cy, 0, cx, cy, F.W * 0.52);
    rad.addColorStop(0, medal.glow);
    rad.addColorStop(0.55, medal.glow.replace(/[\d.]+\)$/, '0.10)'));
    rad.addColorStop(1, 'rgba(0,0,0,0)');
    g.save();
    g.globalCompositeOperation = 'screen';
    g.fillStyle = rad;
    g.fillRect(0, 0, F.W, F.H);
    g.restore();
  }

  /* 스탬프 알약 — 메달 원반 + '1ST PLACE · GOLD' / 'WIN' */
  function paintStampPill(g, F, text, medal, opts) {
    opts = opts || {};
    var size = opts.size || 19;
    var y = opts.y == null ? F.safeTop + 116 : opts.y;
    var right = opts.right == null ? F.W - F.pad : opts.right;
    var disc = medal ? 30 : 0;
    g.font = font(size, 800, FONT);
    tracking(g, 1.6);
    var textW = g.measureText(text).width;
    tracking(g, 0);
    var padX = 16;
    var w = textW + padX * 2 + (disc ? disc + 10 : 0);
    var h = 44;
    var x = right - w;
    g.save();
    roundRect(g, x, y, w, h, h / 2);
    g.fillStyle = 'rgba(8,11,10,0.52)';
    g.fill();
    g.strokeStyle = medal ? medal.accent : 'rgba(255,255,255,0.5)';
    g.lineWidth = 1.4;
    roundRect(g, x, y, w, h, h / 2);
    g.stroke();
    g.restore();
    if (medal) paintMedalDisc(g, x + padX + disc / 2, y + h / 2, disc / 2, medal);
    tracking(g, 1.6);
    g.fillStyle = medal ? medal.accent : '#ffffff';
    g.font = font(size, 800, FONT);
    g.textAlign = 'left';
    g.shadowColor = 'rgba(0,0,0,0.5)';
    g.shadowBlur = 12;
    g.fillText(text, x + padX + (disc ? disc + 10 : 0), y + h / 2 + size * 0.36);
    g.shadowBlur = 0;
    tracking(g, 0);
  }

  /* 하이라이트 배지 — '오늘 3전 전승 🔥' 같은 한 줄 자랑 */
  function paintHighlightBadge(g, F, text, p, opts) {
    opts = opts || {};
    var size = 21;
    var x = opts.x == null ? F.pad : opts.x;
    var y = opts.y == null ? F.safeTop + 116 : opts.y;
    g.font = font(size, 800, FONT);
    var w = Math.min(F.W - F.pad * 2, g.measureText(text).width + 46);
    var h = 42;
    g.save();
    roundRect(g, x, y, w, h, h / 2);
    g.fillStyle = 'rgba(8,11,10,0.56)';
    g.fill();
    g.strokeStyle = p.accent;
    g.lineWidth = 1.3;
    roundRect(g, x, y, w, h, h / 2);
    g.stroke();
    g.restore();
    g.fillStyle = p.accent;
    g.beginPath();
    g.arc(x + 18, y + h / 2, 4.2, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#ffffff';
    g.font = font(size, 800, FONT);
    g.textAlign = 'left';
    g.shadowColor = 'rgba(0,0,0,0.45)';
    g.shadowBlur = 10;
    g.fillText(text, x + 31, y + h / 2 + size * 0.35);
    g.shadowBlur = 0;
  }

  /* 대회 카드 메달 임팩트 — 포인트 색·광택·반짝이·스탬프를 메달 색으로 */
  function paintMedalImpact(g, spec, p, F) {
    if (!spec || spec.mode !== 'comp') return;
    var medal = medalOf((spec.comp && spec.comp.result) || (spec.big && spec.big.value));
    var film = designById(spec.design).id === 'film';
    var sticker = designById(spec.design).id === 'sticker';
    /* 필름(종이) 카드는 빛·반짝이 대신 메달 스탬프만 — 인화지 감성을 해치지 않게 */
    if (!film) {
      paintMedalGlow(g, F, medal);
      paintSparkles(g, F, medal);
    }
    paintStampPill(g, F, medal.stamp, medal, film
      ? { y: filmBox(F).y - 48, right: F.W - 64 }
      : (sticker ? { y: F.safeTop + 54 } : {}));
  }

  /* 승리 스탬프 — 'WIN' / 'GG' (bm-v1.67.0). 끄면 안 그립니다. */
  function paintWinStamp(g, spec, p, F) {
    if (!spec || !spec.stamp || spec.mode === 'comp') return;
    var film = designById(spec.design).id === 'film';
    var sticker = designById(spec.design).id === 'sticker';
    paintStampPill(g, F, spec.stamp, null, film
      ? { y: filmBox(F).y - 48, right: F.W - 64, size: 18 }
      : (sticker ? { y: F.safeTop + 54, size: 18 } : { size: 18 }));
  }

  /* ============================================================
   * 스매시 임팩트 — 내 커스텀 라켓이 터지며 오늘 운동이 퍼지는 카드 (bm-v1.80.0)
   *   · 캔버스 공유 카드(1080×1350 · 스토리 1080×1920)에 그대로 저장·공유됩니다.
   *   · 고른 프레임·스트링·그립·스텐실 색을 그대로 쓴 라켓 한 자루 + 충격파 링 · 빛줄기 파편 ·
   *     번개/크랙 라인. 주변으로 오늘의 수치(운동 시간·컨디션·강도·집중)가 타이포 칩으로 퍼지고,
   *     맨 아래에 SHUTTLIX + 내 친구 코드(이름#코드)를 박습니다.
   * ============================================================ */
  function wedge(g, cx, cy, a, spread, len, color, alpha) {
    var x1 = cx + Math.cos(a - spread) * len, y1 = cy + Math.sin(a - spread) * len;
    var x2 = cx + Math.cos(a + spread) * len, y2 = cy + Math.sin(a + spread) * len;
    g.beginPath(); g.moveTo(cx, cy); g.lineTo(x1, y1); g.lineTo(x2, y2); g.closePath();
    g.globalAlpha = alpha == null ? 1 : alpha;
    g.fillStyle = color; g.fill();
    g.globalAlpha = 1;
  }

  function shardQuad(g, cx, cy, a, r0, len, wid, color, alpha) {
    var ca = Math.cos(a), sa = Math.sin(a), px = -sa, py = ca;
    var x0 = cx + ca * r0, y0 = cy + sa * r0;
    var x1 = cx + ca * (r0 + len) + px * wid, y1 = cy + sa * (r0 + len) + py * wid;
    var x2 = cx + ca * (r0 + len + 14), y2 = cy + sa * (r0 + len + 14);
    var x3 = cx + ca * (r0 + len) - px * wid, y3 = cy + sa * (r0 + len) - py * wid;
    g.beginPath();
    g.moveTo(x0, y0); g.lineTo(x1, y1); g.lineTo(x2, y2); g.lineTo(x3, y3); g.closePath();
    g.globalAlpha = alpha == null ? 1 : alpha;
    g.fillStyle = color; g.fill();
    g.globalAlpha = 1;
  }

  function crackLine(g, cx, cy, a, len, jitter, color, lw) {
    var steps = 5;
    g.beginPath();
    for (var i = 0; i <= steps; i++) {
      var t = i / steps;
      var r = 26 + len * t;
      var off = i === 0 || i === steps ? 0 : Math.sin(i * 2.7 + a) * jitter;
      var x = cx + Math.cos(a + off * 0.004) * r;
      var y = cy + Math.sin(a + off * 0.004) * r;
      if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
    }
    g.strokeStyle = color;
    g.lineWidth = lw || 3;
    g.stroke();
  }

  /* ============================================================
   * 스매시 임팩트 — '터진 직후' 한 장 (bm-v1.186.0 전면 개편)
   *
   *  승우 님 (12/14)
   *   · "인스타 공유카드에 내라캣이공을 치고난후 다른 라캣이 나오는게 아니라
   *      내가 한 운동들이 멋있게 쫙 나오게하면 좋을거 같아"
   *   · "직접 글을써서 넣을수도있게 여러개 만들면 좋을거 같아 글씨 크기 조정도 가능하고"
   *
   *  → 화면 가운데 서 있던 라켓(과 라켓 미니 카드)을 걷어냈습니다. 버스트 영상에서는
   *    진짜 3D 라켓이 이미 셔틀을 때리는데 카드에서 또 다른 라켓이 나와 '방금 친 라켓'과
   *    겹쳐 보였기 때문입니다. 이제 카드는 **폭발 직후의 한 장**입니다 —
   *    중심에 내가 쓴 첫 문구가 가장 크게 앉고, 나머지 문구와 오늘 뛴 기록
   *    (운동 시간 · 전적 · 오늘 집중 · 컨디션 · 강도)이 사방으로 퍼져 정착합니다.
   *
   *  · 배치는 smashLayout() 한곳에서만 계산합니다 — 카드도, 버스트 영상도 같은 좌표를
   *    쓰므로 영상에서 팡 터진 글자가 그대로 카드 자리에 앉습니다(넘어갈 때 안 움직임).
   *  · 문구는 4줄까지(첫 줄 + 3줄), 줄마다 크기 4단(작게·보통·크게·특대).
   * ============================================================ */

  /* 첫 줄 + 추가한 줄 → 그릴 문구 목록 (빈 줄은 건너뜀) */
  function smashPhrases(spec) {
    var list = (spec && spec.phrases) || [];
    var out = [];
    for (var i = 0; i < list.length && out.length < MAX_LINES; i++) {
      var raw = list[i];
      var text = phraseText(raw && typeof raw === 'object' ? (raw.text != null ? raw.text : raw.t) : raw);
      if (!text) continue;
      out.push({ text: text, size: lineSizeById(raw && raw.size).id });
    }
    if (!out.length) out.push({ text: phraseText(spec && spec.phrase) || DEFAULT_PHRASE, size: DEFAULT_LINE_SIZE });
    return out;
  }

  /* 자리 계산에만 쓰는 글자 폭 어림(캔버스가 없을 때) — 한글 0.96 · 영문 0.58 */
  function estW(text, px) {
    var w = 0;
    String(text || '').split('').forEach(function (ch) {
      w += /[가-힣]/.test(ch) ? 0.96 : (/[A-Z]/.test(ch) ? 0.66 : 0.54);
    });
    return w * px;
  }

  /* 카드·영상이 함께 쓰는 배치. g 가 있으면 실제 글자 폭으로 크기를 맞춥니다. */
  function smashLayout(spec, F, g) {
    F = F || frameOf(spec);
    var W = F.W, H = F.H, pad = F.pad;
    var areaTop = F.safeTop, areaH = F.bottom - F.safeTop;
    var cx = Math.round(W / 2);
    var cy = Math.round(areaTop + areaH * 0.455);
    var phrases = smashPhrases(spec);
    var maxW = W - pad * 2;

    function fitWith(text, px, max, weight, min) {
      if (!g || typeof g.measureText !== 'function') {
        var est = estW(text, px);
        var s0 = px;
        while (s0 > min && est > max) { s0 -= Math.max(1, Math.round(s0 * 0.05)); est = estW(text, s0); }
        return { text: text, size: s0 };
      }
      return fitText(g, text, max, px, weight || 900, FONT, min);
    }

    /* ── 중심 문구(첫 줄) ── */
    var hero = phrases[0];
    var heroWant = Math.round((F.story ? 100 : 86) * sizeK(hero.size));
    var heroFit = fitWith(hero.text, heroWant, W * 0.80, 900, 40);
    var heroPx = heroFit.size;
    var heroY = Math.round(cy + heroPx * 0.34);
    var kickerY = Math.round(heroY - heroPx * 0.86 - 40);

    /* ── 사방에 떠 있는 문구 자리 (위 좌우 → 아래 좌우) ── */
    var slots = [
      { xf: 1, yf: 0.300, al: 'right', rot: 0.045 },
      { xf: 0, yf: 0.615, al: 'left', rot: 0.035 },
      { xf: 0, yf: 0.235, al: 'left', rot: -0.045 },
      { xf: 1, yf: 0.675, al: 'right', rot: -0.035 }
    ];

    var phraseColors = [LIME_S, GOLD_S, INK_S];
    var items = [];
    phrases.slice(1).forEach(function (p, i) {
      if (i >= slots.length) return;
      var sl = slots[i];
      var want = Math.round((F.story ? 58 : 48) * sizeK(p.size));
      var fit = fitWith(p.text, want, W - pad * 2 - 24, 900, 22);
      items.push({
        kind: 'phrase',
        text: fit.text,
        level: p.size,
        px: fit.size,
        x: sl.xf === 0 ? (pad + 4) : (W - pad - 4),
        y: Math.round(areaTop + areaH * sl.yf),
        align: sl.al,
        rot: sl.rot,
        color: phraseColors[i % phraseColors.length],
        track: -Math.round(fit.size * 0.028 * 10) / 10,
        h: fit.size * 1.24
      });
    });

    /* ── 오늘 기록 — 아래 한 줄 띠 (칸 3개 + 남는 기록은 한 줄 더) ── */
    var stats = [];
    (spec.smashItems || []).forEach(function (it) {
      if (!it || !it.k || it.v == null || it.v === '') return;
      stats.push({ k: String(it.k), v: String(it.v) });
    });
    var bandItems = stats.slice(0, 4).map(function (s, i) {
      var cols = Math.min(4, stats.length);
      var colW = Math.min(W - pad * 2, 912) / Math.max(1, Math.min(3, cols));
      var valWant = F.story ? 50 : 44;
      var vf = fitWith(s.v, valWant, colW - 24, 900, 20);
      return {
        kind: 'stat', k: s.k, v: vf.text, px: vf.size, kPx: F.story ? 17 : 15,
        col: i, cols: cols,
        color: i === 0 ? LIME_S : (i === 1 ? GOLD_S : LIME_S)
      };
    });
    /* 칸이 3개보다 적으면 가운데로 모아 — 한 칸만 있을 때 왼쪽에 붙어 비어 보이지 않게 */
    var bandW = Math.min(W - pad * 2, 912);
    var bandCols = Math.max(1, Math.min(4, stats.length));
    var slotW = bandCols >= 3 ? (bandW / bandCols) : (bandW / 3);
    if (bandCols < 3) bandW = slotW * bandCols;

    var bandTop = F.bottom - (F.story ? 330 : 320);
    var bandLabelY = bandTop + 56;
    var bandValueY = bandTop + 126;

    return {
      W: W, H: H, pad: pad, cx: cx, cy: cy,
      hero: { text: heroFit.text, px: heroPx, y: heroY, rot: -0.035, level: hero.size },
      kickerY: kickerY,
      items: items,
      band: {
        x: Math.round((W - bandW) / 2), w: bandW, top: bandTop,
        labelY: bandLabelY, valueY: bandValueY,
        items: bandItems
      },
      baseY: F.H - F.safeBottom - 74
    };
  }

  /* 문구 한 줄 — 위 짧은 선 + 큰 글씨 (포스터 타이포) */
  function smashPhraseLine(g, it, L) {
    var px = it.px;
    g.save();
    if (typeof g.translate === 'function') g.translate(it.x, it.y);
    if (it.rot && typeof g.rotate === 'function') g.rotate(it.rot);
    g.textAlign = it.align === 'right' ? 'right' : 'left';
    g.textBaseline = 'alphabetic';
    /* 위 짧은 포인트 선 — 라벨이 아니라 '속도선'처럼 */
    g.save();
    g.strokeStyle = it.color;
    g.globalAlpha = 0.85;
    g.lineWidth = 3.4;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(0, -Math.round(px * 0.90));
    g.lineTo(it.align === 'right' ? -Math.min(58, px * 1.05) : Math.min(58, px * 1.05), -Math.round(px * 0.90));
    g.stroke();
    g.restore();
    /* 글씨 — 어두운 코트 위에서도 살아나게 그림자 */
    g.font = font(px, 900, FONT);
    tracking(g, it.track || 0);
    g.shadowColor = 'rgba(0,0,0,0.66)';
    g.shadowBlur = 20;
    g.fillStyle = it.color;
    g.fillText(it.text, 0, 0);
    g.shadowBlur = 0;
    tracking(g, 0);
    g.restore();
  }

  /* 오늘 기록 띠 — 위 얇은 선 + 칸 사이 구분선 + 모노 라벨 + 큰 숫자
   *  opts — 영상 정착 연출용: dy(아래에서 올라오기) · alpha · p(구분선 자라기 0~1) */
  function paintSmashBand(g, L, F, opts) {
    var b = L.band;
    if (!b || !b.items.length) return;
    var W = F.W;
    var n = b.items.length;
    var colW = b.w / n;
    var dy = (opts && opts.dy) || 0;
    var p = opts && opts.p != null ? opts.p : 1;
    var alpha = opts && opts.alpha != null ? opts.alpha : 1;

    g.save();
    g.globalAlpha = alpha;
    if (dy && typeof g.translate === 'function') g.translate(0, dy);

    /* 띠 뒤에 아주 옅은 유리판 — 배경 궤적과 숫자가 섞이지 않게 */
    g.save();
    var plate = g.createLinearGradient(0, b.top - 26, 0, b.valueY + 30);
    plate.addColorStop(0, 'rgba(6,12,9,0)');
    plate.addColorStop(0.28, 'rgba(6,12,9,0.52)');
    plate.addColorStop(1, 'rgba(6,12,9,0.66)');
    g.fillStyle = plate;
    g.fillRect(0, b.top - 26, F.W, b.valueY + 30 - (b.top - 26));
    g.restore();

    /* 위 얇은 선 + 왼쪽 포인트 선 */
    g.save();
    g.strokeStyle = 'rgba(247,255,223,0.18)';
    g.lineWidth = 1.4;
    g.beginPath();
    g.moveTo(b.x, b.top);
    g.lineTo(b.x + b.w, b.top);
    g.stroke();
    g.strokeStyle = LIME_S;
    g.lineWidth = 4;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(b.x, b.top);
    g.lineTo(b.x + 72, b.top);
    g.stroke();
    /* 칸 구분선 — p 만큼만 자라 오름 */
    for (var d = 1; d < n; d++) {
      var dTop = b.top + 26;
      g.strokeStyle = 'rgba(247,255,223,0.12)';
      g.lineWidth = 1.2;
      g.beginPath();
      g.moveTo(b.x + colW * d, dTop);
      g.lineTo(b.x + colW * d, dTop + (b.valueY + 14 - dTop) * p);
      g.stroke();
    }
    g.restore();

    b.items.forEach(function (it) {
      var x0 = b.x + colW * it.col + (it.col === 0 ? 0 : 26);
      g.save();
      g.textAlign = 'left';
      g.textBaseline = 'alphabetic';
      /* 라벨 */
      g.fillStyle = it.color;
      g.globalAlpha = alpha * 0.94;
      g.font = font(it.kPx, 800, MONO);
      tracking(g, 2.6);
      g.fillText(it.k, x0, b.labelY);
      tracking(g, 0);
      g.globalAlpha = alpha;
      /* 숫자 */
      g.font = font(it.px, 900, FONT);
      tracking(g, -Math.round(it.px * 0.025));
      g.shadowColor = 'rgba(0,0,0,0.55)';
      g.shadowBlur = 16;
      g.fillStyle = INK_S;
      g.fillText(it.v, x0, b.valueY);
      g.shadowBlur = 0;
      tracking(g, 0);
      g.restore();
    });
    g.restore();
  }

  /* 퍼져 나온 자취 — 중심 쪽으로 짧은 속도선 3줄 */
  function smashTrail(g, it, L) {
    var ax = it.x, ay = it.y - (it.h || 40) * 0.34;
    var dx = L.cx - ax, dy = L.cy - ay;
    var len = Math.sqrt(dx * dx + dy * dy) || 1;
    var ux = dx / len, uy = dy / len;
    var nx = -uy, ny = ux;
    for (var i = 0; i < 3; i++) {
      var off = (i - 1) * 14;
      var l0 = 30 + i * 8, l1 = l0 + 58 + (i % 2) * 30;
      g.save();
      g.globalAlpha = 0.18 - i * 0.03;
      g.strokeStyle = it.color;
      g.lineWidth = 3 - i * 0.6;
      g.beginPath();
      g.moveTo(ax + ux * l0 + nx * off, ay + uy * l0 + ny * off);
      g.lineTo(ax + ux * l1 + nx * off, ay + uy * l1 + ny * off);
      g.stroke();
      g.restore();
    }
  }

  function paintSmashItem(g, it, L) {
    if (!it) return;
    if (it.kind === 'stat') return;   /* 기록은 paintSmashBand 가 띠로 그립니다 */
    smashPhraseLine(g, it, L);
  }

  /* 중심 문구(첫 줄) — 위 모노 라벨 + 큰 글씨 + 짧은 라임 선
   *  · 카드와 버스트 영상이 같은 함수를 씁니다(영상은 이 블록만 따로 키워 그립니다). */
  function paintSmashHero(g, spec, p, F, L) {
    var W = F.W, cx = L.cx, hero = L.hero;
    var accent = (p && p.accent) ? p.accent : LIME_S;
    g.save();
    g.textAlign = 'center';
    g.fillStyle = accent;
    g.font = font(20, 900, MONO);
    tracking(g, 6.5);
    g.fillText('SMASH DAY', cx, L.kickerY);
    tracking(g, 0);
    g.restore();
    g.save();
    if (typeof g.translate === 'function') g.translate(cx, hero.y);
    if (typeof g.rotate === 'function') g.rotate(hero.rot);
    g.textAlign = 'center';
    g.textBaseline = 'alphabetic';
    g.font = font(hero.px, 900, FONT);
    tracking(g, -Math.round(hero.px * 0.035 * 10) / 10);
    /* 네온처럼 은은한 라임 발광 + 아래쪽 얇은 그림자 */
    g.shadowColor = 'rgba(198,242,78,0.42)';
    g.shadowBlur = 46;
    g.fillStyle = INK_S;
    g.fillText(hero.text, 0, 0);
    g.shadowColor = 'rgba(0,0,0,0.55)';
    g.shadowBlur = 8;
    g.shadowOffsetY = 3;
    g.fillText(hero.text, 0, 0);
    g.shadowBlur = 0;
    g.shadowOffsetY = 0;
    tracking(g, 0);
    /* 아래 짧은 라임 선 — 사방에 문구가 없을 때만 (여러 줄이면 선이 겹쳐 지저분해집니다) */
    if (!(L.items && L.items.length)) {
      var uw = Math.min(hero.px * 2.4, W * 0.28);
      g.save();
      g.strokeStyle = accent;
      g.globalAlpha = 0.92;
      g.lineWidth = 6;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(-uw / 2, Math.round(hero.px * 0.46));
      g.lineTo(uw / 2, Math.round(hero.px * 0.46));
      g.stroke();
      g.restore();
    }
    g.restore();
  }

  /* 바탕 — 코트 위 스포트라이트 + 폭발 궤적 (문구 자리는 비워 둡니다) */
  function paintSmashBackdrop(g, spec, p, F, L) {
    var W = F.W, H = F.H;
    var accent = (p && p.accent) ? p.accent : LIME_S;
    var cx = L.cx, cy = L.cy;

    var bg = g.createLinearGradient(0, 0, W * 0.35, H);
    bg.addColorStop(0, '#0d1813');
    bg.addColorStop(0.55, '#070c0a');
    bg.addColorStop(1, '#04070a');
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);
    var glow = g.createRadialGradient(cx, cy, 12, cx, cy, W * 0.82);
    glow.addColorStop(0, 'rgba(198,242,78,0.22)');
    glow.addColorStop(0.38, 'rgba(198,242,78,0.06)');
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = glow;
    g.fillRect(0, 0, W, H);

    /* 코트 사선 — 아주 옅게 */
    g.save();
    g.strokeStyle = 'rgba(198,242,78,0.06)';
    g.lineWidth = 2;
    for (var c = 0; c < 5; c++) {
      g.beginPath();
      g.moveTo(-120 + c * 270, H);
      g.lineTo(200 + c * 270, 0);
      g.stroke();
    }
    g.restore();

    /* 폭발 궤적 — 가는 빛줄기만. 굵은 부채꼴은 배경을 칙칙하게 만들어 걷어냈습니다. */
    for (var r = 0; r < 24; r++) {
      var a = r * Math.PI * 2 / 24 + 0.09;
      var len0 = W * (0.40 + (r % 4) * 0.09);
      var len1 = W * (0.86 + (r % 3) * 0.10);
      g.save();
      g.globalAlpha = (r % 4 === 0) ? 0.16 : 0.09;
      g.strokeStyle = r % 5 === 0 ? GOLD_S : (r % 3 === 0 ? INK_S : accent);
      g.lineWidth = r % 4 === 0 ? 4 : 2;
      g.beginPath();
      g.moveTo(cx + Math.cos(a) * len0, cy + Math.sin(a) * len0 * 0.96);
      g.lineTo(cx + Math.cos(a) * len1, cy + Math.sin(a) * len1 * 0.96);
      g.stroke();
      g.restore();
    }

    /* 충격파 고리 2겹 — 문구 바깥을 지나갑니다 */
    var rings = [
      { r: Math.round(W * 0.47), w: 2.6, c: accent, al: 0.30 },
      { r: Math.round(W * 0.57), w: 1.6, c: 'rgba(247,255,223,0.9)', al: 0.16 }
    ];
    rings.forEach(function (ring) {
      g.save();
      g.beginPath();
      g.arc(cx, cy, ring.r, 0, Math.PI * 2);
      g.strokeStyle = ring.c;
      g.globalAlpha = ring.al;
      g.lineWidth = ring.w;
      g.stroke();
      g.restore();
    });

    /* 파편 — 고리 바깥에서만, 짧고 날카롭게 */
    for (var s = 0; s < 12; s++) {
      var sa = s * Math.PI * 2 / 12 + 0.19;
      shardQuad(g, cx, cy, sa, W * 0.64 + (s % 4) * 26, 30 + (s % 5) * 22, 4 + (s % 3) * 2.2,
        s % 3 === 0 ? GOLD_S : (s % 3 === 1 ? accent : '#f7ffdf'), 0.20 + (s % 3) * 0.09);
    }

    /* 가장자리를 살짝 눌러 시선이 가운데로 (비네트) */
    var vig = g.createRadialGradient(cx, cy, W * 0.34, cx, cy, W * 0.92);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(0,0,0,0.52)');
    g.fillStyle = vig;
    g.fillRect(0, 0, W, H);

    /* 중심 열점 — 폭발이 막 지나간 자리의 따뜻한 빛 */
    var core = g.createRadialGradient(cx, cy, 2, cx, cy, W * 0.40);
    core.addColorStop(0, 'rgba(255,255,255,0.22)');
    core.addColorStop(0.24, 'rgba(247,255,223,0.08)');
    core.addColorStop(1, 'rgba(247,255,223,0)');
    g.fillStyle = core;
    g.beginPath();
    g.arc(cx, cy, W * 0.40, 0, Math.PI * 2);
    g.fill();
  }

  function paintSmash(g, spec, p, F) {
    var W = F.W, H = F.H, pad = F.pad;
    var accent = (p && p.accent) ? p.accent : LIME_S;
    var L = smashLayout(spec, F, g);
    var cx = L.cx, hero = L.hero;

    paintSmashBackdrop(g, spec, p, F, L);

    /* 글씨 뒤만 살짝 눌러 둡니다(가운데 문구가 빛 위에서도 또렷하게) */
    g.save();
    if (g.translate && g.scale) {
      g.translate(cx, hero.y - hero.px * 0.26);
      g.scale(1, 0.46);
    }
    var pool = g.createRadialGradient(cx, hero.y - hero.px * 0.26, 10, cx, hero.y - hero.px * 0.26, Math.max(340, W * 0.44));
    pool.addColorStop(0, 'rgba(2,5,4,0.78)');
    pool.addColorStop(0.55, 'rgba(2,5,4,0.40)');
    pool.addColorStop(1, 'rgba(2,5,4,0)');
    g.fillStyle = pool;
    g.beginPath();
    g.arc(cx, hero.y - hero.px * 0.26, Math.max(340, W * 0.44), 0, Math.PI * 2);
    g.fill();
    g.restore();

    /* 퍼져 나온 자취 — 문구 뒤에만 아주 옅게 */
    L.items.forEach(function (it) { if (it.kind === 'phrase') smashTrail(g, it, L); });

    /* ── 중심 문구 ── */
    paintSmashHero(g, spec, p, F, L);

    /* ── 사방의 문구 ── */
    L.items.forEach(function (it) { paintSmashItem(g, it, L); });

    /* ── 오늘 기록 띠 ── */
    paintSmashBand(g, L, F);

    /* ── 상단 워드마크 · 날짜 · 라켓 이름 ── */
    g.save();
    g.textAlign = 'left';
    g.textBaseline = 'alphabetic';
    var brand = 'SHUTTLIX';
    g.fillStyle = 'rgba(247,255,223,0.72)';
    tracking(g, 7);
    g.font = font(24, 800, FONT);
    g.fillText(brand, pad, F.safeTop + 58);
    tracking(g, 0);
    /* 워드마크 아래 — 오늘 뛴 곳 (모노 한 줄) */
    if (spec.gymName) {
      g.fillStyle = 'rgba(247,255,223,0.40)';
      g.font = font(16, 600, MONO);
      tracking(g, 1.6);
      var gf = fitText(g, spec.gymName, W * 0.40, 16, 600, MONO, 11);
      g.fillText(gf.text, pad, F.safeTop + 88);
      tracking(g, 0);
    }
    g.textAlign = 'right';
    g.fillStyle = 'rgba(247,255,223,0.56)';
    g.font = font(21, 500, MONO);
    tracking(g, 1.4);
    g.fillText(spec.date || spec.top || '', W - pad, F.safeTop + 58);
    tracking(g, 0);
    /* 라켓 그림 대신 한 줄 — 어떤 라켓으로 쳤는지는 이름으로만 남깁니다 */
    var tag = spec.racketTag;
    if (spec.showRacket !== false && tag && tag.badges) {
      g.fillStyle = 'rgba(247,255,223,0.34)';
      g.font = font(15, 700, MONO);
      tracking(g, 1.2);
      var myFit = fitText(g, 'MY RACKET · ' + tag.badges, W * 0.52, 15, 700, MONO, 11);
      g.fillText(myFit.text, W - pad, F.safeTop + 88);
      tracking(g, 0);
    }
    g.restore();

    /* ── 맨 아래 — 얇은 선 + 친구 코드 · 브랜드 ── */
    var baseY = L.baseY;
    g.save();
    g.strokeStyle = 'rgba(247,255,223,0.16)';
    g.lineWidth = 1.4;
    g.beginPath();
    g.moveTo(pad, baseY - 66);
    g.lineTo(W - pad, baseY - 66);
    g.stroke();
    g.restore();

    var code = spec.showCode !== false ? (spec.friendCode || '') : '';
    var label = code || 'MINTON DAILY';
    g.save();
    g.textAlign = 'left';
    g.textBaseline = 'alphabetic';
    g.fillStyle = 'rgba(6,11,9,0.72)';
    g.font = font(32, 900, FONT);
    var lw2 = g.measureText(label).width;
    if (code) {
      roundRect(g, pad, baseY - 40, lw2 + 60, 72, 36);
      g.fill();
      g.strokeStyle = 'rgba(198,242,78,0.55)';
      g.lineWidth = 2;
      roundRect(g, pad, baseY - 40, lw2 + 60, 72, 36);
      g.stroke();
    }
    g.fillStyle = code ? INK_S : 'rgba(247,255,223,0.7)';
    g.fillText(label, pad + (code ? 30 : 0), baseY + 8);
    g.textAlign = 'right';
    g.fillStyle = 'rgba(247,255,223,0.5)';
    tracking(g, 5);
    g.font = font(19, 800, MONO);
    g.fillText(brand, W - pad, baseY + 6);
    tracking(g, 0);
    g.restore();
  }



  /* spec → 캔버스 (캔버스가 없으면 null) */
  function draw(canvas, spec, cb) {
    if (!canvas || !canvas.getContext) return null;
    var s = spec || {};
    var F = frameOf(s);
    var g = canvas.getContext('2d');
    if (canvas.width !== F.W) canvas.width = F.W;
    if (canvas.height !== F.H) canvas.height = F.H;
    g.clearRect(0, 0, F.W, F.H);
    if (bgOf(s)) ensureBgs();   /* 기본 배경 사진이 없으면 받아 둡니다(fallback 먼저) */
    var p = paletteById(s.palette);
    var d = designById(s.design).id;
    /* 대회 입상이면 포인트 색이 메달 색으로 (금·은·동·코트 라임) */
    var medal = s.mode === 'comp' ? medalOf((s.comp && s.comp.result) || (s.big && s.big.value)) : null;
    if (medal) p = medalPalette(p, medal);
    if (d === 'film') paintFilm(g, s, p, F);
    else if (d === 'smash') paintSmash(g, s, p, F);
    else if (d === 'sticker') paintSticker(g, s, p, F);
    else if (d === 'receipt') paintReceipt(g, s, p, F);
    else if (d === 'glass') paintGlass(g, s, p, F);
    else if (s.showNums === false) paintMood(g, s, p, F);
    else paintMagazine(g, s, p, F);
    /* 꾸밈 배지(도장·자랑·WIN) — 새 기본은 꺼짐(bm-v1.71.0).
     * 켜면 예전처럼 디자인 위에 마지막으로 얹고, 영수증 종이에는 얹지 않습니다.
     * spec에 deco 값이 없으면(직접 만든 카드) 예전처럼 그립니다. */
    var deco = s.deco !== false && d !== 'receipt';
    if (deco && medal) paintMedalImpact(g, s, p, F);
    if (deco) paintWinStamp(g, s, p, F);
    if (deco && s.badge) {
      var film = d === 'film';
      var fb = film ? filmBox(F) : null;
      paintHighlightBadge(g, F, s.badge, p, film
        ? { x: fb.x + 22, y: fb.y + 22 }
        : (d === 'sticker' ? { y: F.safeTop + 108 } : {}));
    }
    if (s.mode === 'comp' && frameOptionById(s.frame).id === 'champ') paintChampFrame(g, F, p);
    if (typeof cb === 'function') cb(canvas);
    return canvas;
  }

  /* ---------- 저장 · 공유 ---------- */
  function download(blob, name) {
    if (typeof document === 'undefined') return false;
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.rel = 'noopener';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () {
      try { document.body.removeChild(a); } catch (e) { /* 무시 */ }
      try { URL.revokeObjectURL(url); } catch (e) { /* 무시 */ }
    }, 400);
    return true;
  }

  /* PNG로 저장하거나, 공유 시트가 있으면 그쪽으로 (인스타 스토리로 바로)
   *  bm-v1.154.0 (Day 19) — toBlob·canShare·share 가 던지는 예외까지 막습니다.
   *  · 예전에는 브라우저/웹뷰가 중간에 예외를 던지면 Promise 가 끝나지 않아
   *    저장 단추가 '처리 중'으로 멈춘 채 아무 안내도 없었습니다.
   *  · 어느 길로 실패해도 { ok:false, reason:'…' } 로 반드시 끝나고, 화면은 그 값으로
   *    '잠시 뒤 다시 눌러 주세요'를 띄워 재시도 길을 남깁니다. */
  function saveOrShare(canvas, opts) {
    opts = opts || {};
    return new Promise(function (resolve) {
      var done = false;
      function finish(res) {
        if (done) return;
        done = true;
        resolve(res || { ok: false, reason: 'error' });
      }
      try {
        if (!canvas || !canvas.toBlob) { finish({ ok: false, reason: 'no_canvas' }); return; }
        canvas.toBlob(function (blob) {
          try {
            if (!blob) { finish({ ok: false, reason: 'no_blob' }); return; }
            var name = opts.name || filename(opts.mode);
            var file = null;
            try { file = new File([blob], name, { type: 'image/png' }); } catch (e) { file = null; }
            var canShare = false;
            try {
              canShare = !!(file && typeof navigator !== 'undefined' && navigator.share && navigator.canShare && navigator.canShare({ files: [file] }));
            } catch (e2) { canShare = false; }
            if (canShare) {
              navigator.share({ files: [file], title: opts.title || '배드민턴 공유 카드' })
                .then(function () { finish({ ok: true, shared: true }); })
                .catch(function (err) {
                  if (err && err.name === 'AbortError') { finish({ ok: true, canceled: true }); return; }
                  var saved = false;
                  try { saved = download(blob, name); } catch (e3) { saved = false; }
                  finish({ ok: saved, shared: false, reason: saved ? '' : 'save_failed' });
                });
              return;
            }
            var saved2 = false;
            try { saved2 = download(blob, name); } catch (e4) { saved2 = false; }
            finish({ ok: saved2, shared: false, reason: saved2 ? '' : 'save_failed' });
          } catch (e5) {
            finish({ ok: false, reason: 'error' });
          }
        }, 'image/png');
      } catch (e6) {
        finish({ ok: false, reason: 'error' });
      }
    });
  }

  /* ---------- 화면 상태 ---------- */
  var ui = null;   /* { mode, design, ratio, shade, palette, recordId, photo, gym, partner, rival, contest, event, result, compPartner, date } */
  var racketPref = null;   /* bm-v1.112.0 — 이번 실행의 '내 3D 라켓 함께 담기' 선택(켜짐/꺼짐) */

  function initialState(ctx, opts) {
    opts = opts || {};
    var state = ctx && ctx.store ? ctx.store.state : {};
    var records = (state.data && state.data.records) || [];
    var rec = opts.record || records[0] || null;
    var me = state.me || {};
    var mp = ((state.data && state.data.matchProfiles) || []).filter(function (m) { return m.userKey === me.key; })[0] || {};
    var meta = rec && dom().logMeta ? dom().logMeta(rec) : {};
    var prefs = readPrefs();
    var mode0 = opts.mode === 'comp' ? 'comp' : 'today';
    var design0 = presetDesignId(opts.design || prefs.design);
    /* 12/12 12:00 점검 — 대회 인증 카드는 '오늘 운동' 카드가 아니므로 스매시 카드로 열지 않습니다 */
    if (mode0 === 'comp' && design0 === SMASH_DESIGN) design0 = 'magazine';
    return {
      mode: mode0,
      /* bm-v1.80.0 — 저장 직후 '스매시 임팩트'로 바로 열 수 있습니다 */
      design: design0,
      ratio: ratioById(prefs.ratio).id,
      shade: shadeById(prefs.shade).id,
      /* 사진 필터 — 사진을 넣으면 '자동 감성'이 기본 (bm-v1.67.0) */
      filter: filterById(prefs.filter).id,
      /* 숫자 표시 · 승리 스탬프 · 자랑 배지 — 모두 기기에서 기억 */
      nums: numModeById(prefs.nums).id,
      win: prefs.win !== false,
      badge: prefs.badge !== false,
      /* 꾸밈 배지(도장·자랑·WIN) — 새 기본은 깔끔하게 꺼짐 (bm-v1.71.0) */
      deco: prefs.deco === true,
      /* bm-v1.80.0 — 내 커스텀 라켓과 친구 코드를 카드에 넣기(기본 켜짐) */
      racket: prefs.racket !== false,
      code: prefs.code !== false,
      palette: paletteById(prefs.palette).id,
      /* 기본 배경 — 고르지 않았으면 첫 실사 배경(야경 코트)으로 시작해
       * 사진이 없어도 바로 화보 같은 카드가 보입니다 (bm-v1.71.0) */
      bg: bgById(prefs.bg).id || BGS[0].id,
      frame: frameOptionById(prefs.frame).id,
      /* 스티커 글씨 색 — 마지막에 고른 색을 기억 (기본 흰색, bm-v1.73.0) */
      ink: inkById(prefs.ink).id,
      phrase: phraseText(prefs.phrase) || DEFAULT_PHRASE,
      phraseComp: phraseText(prefs.phraseComp) || DEFAULT_PHRASE_COMP,
      /* bm-v1.186.0 — 내 문구 여러 개: 첫 줄 크기 + 추가한 줄들(최대 3줄) */
      phraseSize: lineSizeById(prefs.phraseSize).id,
      /* bm-v1.187.0 — '내 문구 더 쓰기'도 시트를 열면 바로 보입니다 */
      lines: linesOf(prefs),
      /* 글씨 위치는 마지막에 고른 값을 기억합니다 (기본 '아래' = 예전과 같음) */
      textPos: textPosById(prefs.textPos).id,
      recordId: rec ? rec.id : '',
      /* bm-v1.152.0 — 🎬 버스트 영상 모드(저장은 하지 않음 — 열 때마다 카드로 시작) */
      video: false,
      photo: null,
      /* 사진 구도는 사진을 넣을 때마다 가운데 · 1.0배에서 시작합니다 */
      photoX: 0,
      photoY: 0,
      photoZoom: ZOOM_MIN,
      gym: me.club || mp.club || '',
      partner: (meta && meta.partner) || '',
      rival: (meta && meta.rival) || '',
      contest: '',
      event: '',
      result: '우승',
      compPartner: '',
      date: U.ymd()
    };
  }

  function recordById(ctx, id) {
    var state = ctx && ctx.store ? ctx.store.state : {};
    var list = (state.data && state.data.records) || [];
    if (!id) return list[0] || null;
    return list.filter(function (r) { return String(r.id) === String(id); })[0] || list[0] || null;
  }

  /* 일지 선택 목록 한 줄 (bm-v1.123.0)
   *  · 하루에 두 번 기록하면 드롭다운이 '12/1', '12/1'처럼 날짜만 보여 어느 일지인지
   *    누르기 전엔 알 수 없었습니다. 그래서 날짜 뒤에 그 일지의 핵심만 짧게 붙입니다.
   *  · 순서 — 운동 시간 → 컨디션 → (통증 | 승패 | 한 훈련) → 두 가지, 24자 안쪽.
   *    값이 없으면 그 칸은 건너뛰고 다음 값으로 채웁니다(예전 일지도 날짜만 남지 않게). */
  function logPickHead(r) {
    if (!r) return '';
    var day = U.shortDay(r.date) || '';
    var bits = [];
    if (r.minutes) bits.push(r.minutes + '분');
    if (r.cond != null && r.cond !== '') bits.push('컨디션 ' + r.cond);
    var pain = r.pain || [], done = r.done || [];
    if (pain.length) bits.push(pain[0] + ' 통증');
    else if (r.result) bits.push(r.result);
    else if (done.length) bits.push(done.slice(0, 2).join('·'));
    var out = day;
    for (var i = 0; i < bits.length; i++) {
      var next = out ? (out + ' · ' + bits[i]) : bits[i];
      if (next.length > 24) break;
      out = next;
    }
    return out || day;
  }

  /* 목록 전체의 한 줄들 — 그래도 똑같은 줄이 둘이면 기록한 시각(HH:MM)을 덧붙입니다 */
  function logPickTexts(records) {
    var list = records || [];
    var heads = list.map(logPickHead);
    var seen = {};
    heads.forEach(function (h) { seen[h] = (seen[h] || 0) + 1; });
    return list.map(function (r, i) {
      var head = heads[i];
      if (seen[head] > 1) {
        var hhmm = String(r.createdAt || '').split(' ')[1] || '';
        if (hhmm) head = head + ' · ' + hhmm.slice(0, 5);
      }
      return head;
    });
  }

  /* 카드 문구 목록 — 첫 줄(카드 문구) + 추가한 줄들 (bm-v1.186.0)
   *  대회 인증 카드는 제목이 하나뿐이라 첫 줄만 씁니다. */
  function lineListOf() {
    if (ui && ui.mode === 'comp') {
      return [{ text: phraseText(ui.phraseComp) || DEFAULT_PHRASE_COMP, size: DEFAULT_LINE_SIZE }];
    }
    var out = [{ text: phraseText(ui && ui.phrase) || DEFAULT_PHRASE, size: lineSizeById(ui && ui.phraseSize).id }];
    ((ui && ui.lines) || []).forEach(function (l) {
      var t = phraseText(l && l.text);
      if (t && out.length < MAX_LINES) out.push({ text: t, size: lineSizeById(l && l.size).id });
    });
    return out;
  }

  /* card spec — 그리기에 필요한 값만 (사진은 Image) */
  function specOf(ctx) {
    var state = ctx && ctx.store ? ctx.store.state : {};
    var rec = recordById(ctx, ui.recordId);
    var stats = (state.data && state.data.stats) || {};
    var design = designById(ui.design).id;
    var base = {
      design: design,
      ratio: ratioById(ui.ratio).id,
      shade: shadeById(ui.shade).id,
      palette: paletteById(ui.palette).id,
      bg: ui.bg || '',
      photo: ui.photo || null,
      /* 사진 구도 — 끌어서 옮긴 위치와 확대 배율 (bm-v1.66.0) */
      photoX: ui.photoX || 0,
      photoY: ui.photoY || 0,
      photoZoom: zoomOf(ui.photoZoom),
      /* 글씨 위치 — 아래 · 가운데 · 위 (bm-v1.66.0) */
      textPos: textPosById(ui.textPos).id,
      /* 카드 프레임은 대회 인증 카드에만 (bm-v1.64.0) */
      frame: ui.mode === 'comp' ? frameOptionById(ui.frame).id : 'none',
      /* 스티커 글씨 색 3종 (bm-v1.73.0) — 스티커에서만 그립니다 */
      ink: inkById(ui.ink).id,
      /* 사진 필터 (bm-v1.67.0) — 사진이 없으면 그릴 때 쓰지 않습니다 */
      filter: filterById(ui.filter).id,
      /* 숫자 표시 — 끄면 시간·승패 없이 문구·날짜만 (bm-v1.67.0) */
      showNums: numModeById(ui.nums).id !== 'hide',
      /* 꾸밈 배지 — 도장·자랑·WIN은 원할 때만 (기본 꺼짐, bm-v1.71.0) */
      deco: !!ui.deco,
      win: ui.win !== false,
      numMode: numModeById(ui.nums).id,
      /* bm-v1.80.0 — 내 커스텀 라켓·친구 코드 (스매시 임팩트·매거진 날짜줄에 사용) */
      showRacket: ui.racket !== false,
      showCode: ui.code !== false,
      racket: BM.racketcustom ? BM.racketcustom.customOf(state.me) : null,
      racketLevel: BM.racketcustom ? BM.racketcustom.conditionOf(state).level : 'ok',
      /* bm-v1.112.0 — 장착 세트·히든 발견 수·그립 각인을 한 덩어리로 (꺼져 있으면 그리지 않음) */
      racketTag: racketTagOf(state),
      /* bm-v1.186.0 — 내 문구 여러 개(첫 줄 포함) · 줄마다 크기 4단 */
      phrases: lineListOf(),
      phraseSize: lineSizeById(ui.phraseSize).id,
      friendCode: BM.racketcustom ? BM.racketcustom.shareInfo(state).label : '',
      pointsToday: BM.racketcustom ? BM.racketcustom.pointsToday(state) : 0
    };

    if (ui.mode === 'comp') {
      var m = compModel({ contest: ui.contest, event: ui.event, result: ui.result, partner: ui.compPartner, date: ui.date });
      var cstats = [];
      if (m.event) cstats.push({ label: '종목', value: m.event });
      if (m.partner) cstats.push({ label: '파트너', value: m.partner });
      var compTag = duoLine((state.data && state.data.records) || [], ui.compPartner);
      return mix(base, {
        mode: 'comp', title: '대회 인증',
        /* 영수증 줄 — 대회 정보 그대로 */
        phrase: phraseText(ui.phraseComp) || DEFAULT_PHRASE_COMP,
        top: m.date,
        kicker: m.contest,
        big: { value: m.result, unit: '', label: '성적' },
        bigLine: m.result + (m.event ? ' · ' + m.event : ''),
        stats: cstats,
        meta: '',
        metaLine: m.contest,
        label: m.contest + (m.event ? ' · ' + m.event : ''),
        /* 메달 스탬프가 머리줄 아래 자리를 씁니다 */
        hasStamp: true, stamp: '',
        badge: '', tagLine: compTag, partnerLine: m.partner ? '파트너 ' + m.partner : '',
        comp: m, sub: compSub(m), date: m.date
      });
    }

    var an = (state.analysis && state.analysis.recordId && rec && String(state.analysis.recordId) === String(rec.id)) ? state.analysis : null;
    var meta = (rec && dom().logMeta) ? dom().logMeta(rec) : {};
    var bigs = todayBigs(rec, { streak: stats.streak, aiScore: an ? an.score : (rec && rec.score) });
    var primary = bigs[0] || null;
    /* 시간·점수가 없는 일지도 카드 가운데가 비지 않게 — 완료한 훈련 → 한 줄 메모 순서 (bm-v1.72.0) */
    var doneText = doneLine(rec);
    var noteText = noteLineOf(rec);
    var fallbackBig = !primary && doneText
      ? { value: doneText, unit: '', label: '오늘의 훈련', textOnly: true }
      : (!primary && noteText ? { value: noteText, unit: '', label: '오늘의 한 줄', textOnly: true } : null);
    var day = dateLine(rec && rec.date);
    var gym = ui.gym || '';
    var topBits = [];
    if (day) topBits.push(day);
    if (gym) topBits.push(gym);
    var people = [];
    var partner = ui.partner || meta.partner || '';
    var rival = ui.rival || meta.rival || '';
    if (partner) people.push(partner + '와 함께');
    if (rival) people.push('vs ' + rival);
    var rest = bigs.slice(1).map(function (b) {
      return { label: b.label, value: b.value + (b.unit || '') };
    });
    var labelBits = [];
    if (bigs[1]) labelBits.push(bigs[1].value + (bigs[1].unit || ''));
    if (day) labelBits.push(day);
    var phrase = phraseText(ui.phrase) || DEFAULT_PHRASE;
    var records = (state.data && state.data.records) || [];
    /* 파트너·라이벌 전적 한 줄 — 이름이 있을 때만 (bm-v1.67.0) */
    var tagParts = [];
    var duo = duoLine(records, partner);
    var vs = rivalTagLine(records, rival);
    if (duo) tagParts.push(duo);
    if (vs) tagParts.push(vs);
    var tagLine = tagParts.join(' · ');
    /* 승리 스탬프 — 승 > 패일 때 WIN, 한 판도 안 지면 GG (끄기 가능) */
    var tally = recordTally(rec);
    var winText = '';
    if (ui.win !== false && tally.count && tally.wins > tally.losses) winText = tally.losses === 0 ? 'GG' : 'WIN';
    /* 자랑 하이라이트 — 오늘 전승 · 이번 달 N시간 · N일 연속 (끄기 가능) */
    var hl = (ui.badge === false) ? [] : highlightsOf(records, stats, rec, { ymd: U.ymd() });
    var condText = (function () {
      if (!rec || rec.cond == null || rec.cond === '') return '';
      var band = (dom() && dom().condBandOf) ? dom().condBandOf(rec.cond) : null;
      return band ? band.short : String(rec.cond);
    })();
    /* 숫자가 없는 일지는 큰 글씨(훈련 이름) 아래 한 줄을 날짜 대신 컨디션으로 */
    var underLine = labelBits.join(' · ');
    if (!primary) underLine = condText ? '컨디션 ' + condText : (day || '');

    /* bm-v1.80.0 — 스매시 임팩트 카드에 사방으로 퍼질 오늘의 기록
     * bm-v1.186.0 — 전적(2승 1패)을 '운동 시간' 바로 뒤에, 컨디션·강도는 뒤로. */
    var smashItems = [];
    if (rec && rec.minutes) smashItems.push({ k: '운동 시간', v: rec.minutes + '분' });
    var smashRecord = tally.count
      ? [tally.wins ? tally.wins + '승' : '', tally.losses ? tally.losses + '패' : '',
         tally.draws ? tally.draws + '무' : ''].filter(Boolean).join(' ')
      : '';
    if (smashRecord) smashItems.push({ k: '전적', v: smashRecord });
    var smashFocus = (rec && ((rec.weakness || [])[0] || (rec.done || [])[0])) || '';
    if (smashFocus) smashItems.push({ k: '오늘 집중', v: smashFocus });
    if (rec && rec.cond != null && rec.cond !== '') smashItems.push({ k: '컨디션', v: rec.cond + '점' });
    if (rec && rec.intensity) smashItems.push({ k: '강도', v: String(rec.intensity) });
    if (!smashItems.length) smashItems.push({ k: '오늘의 훈련', v: doneText || '배드민턴' });

    return mix(base, {
      mode: 'today', title: '오늘 운동',
      smashItems: smashItems.slice(0, 6),
      phrase: phrase,
      top: topBits.join(' · '),
      kicker: primary ? primary.label : (fallbackBig ? fallbackBig.label : ''),
      big: primary ? { value: String(primary.value), unit: primary.unit || '', label: primary.label }
        : (fallbackBig || { value: '', unit: '', label: '' }),
      bigLine: primary ? (primary.value + (primary.unit ? primary.unit : '') + (bigs[1] ? ' · ' + bigs[1].value + (bigs[1].unit || '') : '')) : '',
      stats: rest,
      meta: people.join(' · '),
      metaLine: [people.join(' · '), tagLine].filter(Boolean).join(' · '),
      label: underLine,
      /* 스탬프·배지·태그 (bm-v1.67.0) */
      stamp: winText, hasStamp: !!winText,
      badge: hl[0] ? hl[0].text : '',
      tagLine: tagLine,
      sub: todaySub(rec, { gym: gym, partner: ui.partner, rival: ui.rival }),
      date: day,
      /* 영수증 줄 — 일지에 적힌 값 그대로 (영수증 카드가 이 값으로 표를 그립니다) */
      gymName: gym,
      minutes: (rec && rec.minutes) ? rec.minutes : null,
      doneText: doneText,
      noteText: noteText,
      recordText: tally.count
        ? [tally.wins ? tally.wins + '승' : '', tally.losses ? tally.losses + '패' : '',
           tally.draws ? tally.draws + '무' : ''].filter(Boolean).join(' ')
        : '',
      condText: condText,
      partnerName: partner,
      rivalName: rival
    });
  }

  function mix(a, b) {
    var out = {};
    Object.keys(a).forEach(function (k) { out[k] = a[k]; });
    Object.keys(b).forEach(function (k) { out[k] = b[k]; });
    return out;
  }

  /* ---------- 시트(화면) ---------- */
  function field(label, name, value, opts) {
    opts = opts || {};
    return '<label class="flabel"><span>' + U.esc(label) + '</span>' +
      '<input type="text" data-sc-field="' + name + '" maxlength="' + (opts.max || 24) + '" ' +
      'placeholder="' + U.esc(opts.placeholder || '') + '" value="' + U.esc(value || '') + '"' +
      (opts.inputmode ? ' inputmode="' + opts.inputmode + '"' : '') + '></label>';
  }

  /* 날짜 입력 — 대회 인증 날짜를 직접 고릅니다 (bm-v1.72.0) */
  function dateField(label, name, value, opts) {
    opts = opts || {};
    var ymd = String(value || '').slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(ymd)) ymd = U.ymd();
    return '<label class="flabel sc__datefield"><span>' + U.esc(label) + '</span>' +
      '<input type="date" data-sc-field="' + name + '" value="' + U.esc(ymd) + '"' +
      ' aria-label="' + U.esc(label) + '">' +
      (opts.hint ? '<small class="hint">' + U.esc(opts.hint) + '</small>' : '') + '</label>';
  }

  /* 카드 문구 — 1탭 프리셋 5종 — bm-v1.61.0
   *  bm-v1.187.0 — 시트를 열면 미리보기 바로 아래에서 이 칸이 바로 보이고, 입력칸도 늘 열려 있습니다.
   *  (12/14 밤 승우 님 "셔틀릭스 저문구도 바꿀수있게" — 카드 가운데 크게 뜨는 '셔틀릭스'가 접힌
   *   '세부 옵션' 안에 숨어 있었고, 입력칸도 [직접 쓰기]를 눌러야 열려 바꿀 수 있다는 걸 알 수 없었습니다.)
   *  2026-12-15 06:00 점검 — 입력칸이 늘 열려 있는데 프리셋 줄에 [직접 쓰기] 칩이 남아 같은 일을
   *   두 번 권했습니다. 칩을 없애고, 직접 쓰는 길은 늘 열린 입력칸과 그 아래 한 줄 안내가 맡습니다. */
  function phraseBlock(mode) {
    var comp = mode === 'comp';
    var cur = phraseText(comp ? ui.phraseComp : ui.phrase) || defaultPhraseFor(mode);
    /* 2026-12-21 12:00 점검 — 대회 인증 탭은 대회용 프리셋만, 오늘 운동 탭은 그대로 5종 */
    var chips = phrasesFor(mode).map(function (p) {
      var on = p.text === cur;
      return '<button type="button" class="chip sc__phrasechip' + (on ? ' is-on' : '') + '" data-sc-phrase="' + p.id + '" ' +
        'aria-pressed="' + (on ? 'true' : 'false') + '">' + U.esc(p.text) + '</button>';
    }).join('');
    /* bm-v1.186.0 — 첫 줄 크기 4단 (스매시 카드에서 이 크기로 커집니다) */
    var sizeRow = comp ? '' : '<div class="sc__sizerow">' +
      '<span class="sc__sizelabel">첫 줄 크기</span>' +
      '<div class="chips sc__sizes" role="group" aria-label="첫 줄 글씨 크기">' +
      LINE_SIZES.map(function (z) {
        var on = lineSizeById(ui.phraseSize).id === z.id;
        return '<button type="button" class="chip sc__sizechip' + (on ? ' is-on' : '') + '"' +
          ' data-sc-linesize="-1" data-size="' + z.id + '" aria-pressed="' + (on ? 'true' : 'false') + '"' +
          ' title="' + U.esc(z.name + ' · ' + z.note) + '">' + U.esc(z.name) + '</button>';
      }).join('') + '</div></div>';
    return '<div class="field sc__phrase">' +
      '<div class="field__label"><span>' + (comp ? '카드 제목' : '카드 문구') + '</span>' +
      '<small data-sc-phrase-count>' + cur.length + '/' + PHRASE_MAX + '</small></div>' +
      /* bm-v1.187.0 — 입력칸을 맨 앞에 두고 늘 열어 둡니다(전에는 [직접 쓰기]를 눌러야 열렸습니다).
       * 카드를 보자마자 지우고 쓸 수 있고, 프리셋 칩은 바로 아래 1탭 지름길로 남깁니다. */
      '<input type="text" class="sc__phraseinput" data-sc-field="' + (comp ? 'phraseComp' : 'phrase') + '" ' +
      'maxlength="' + PHRASE_MAX + '" placeholder="카드에 넣을 문구 (24자까지)" ' +
      'aria-label="카드 문구 직접 입력" value="' + U.esc(cur) + '">' +
      '<p class="hint sc__phrasehint">카드 가운데 크게 뜨는 글자예요 · 지우고 바로 쓰면 미리보기에 바로 반영돼요.</p>' +
      /* 프리셋 5종 — 직접 쓰기는 위 입력칸이 맡습니다(중복 칩 없음, 12/15 아침 점검) */
      '<div class="chips chips--wrap sc__phrases" role="group" aria-label="카드 문구 프리셋">' + chips + '</div>' +
      sizeRow +
      '</div>';
  }

  /* 내 문구 여러 개 — [+ 문구 추가]로 3줄까지 (모두 4줄) · 줄마디 크기 4단 (bm-v1.186.0)
   *  · 첫 줄은 위 '카드 문구'에서 고치고, 여기서는 둘째 줄부터 더합니다.
   *  · 4줄이 차면 안내로 바꿔 더 누를 곳이 없다는 걸 바로 보이게 합니다(Day 24 빈 상태 습관). */
  function sizeChips(idx, cur) {
    return LINE_SIZES.map(function (z) {
      var on = cur === z.id;
      return '<button type="button" class="chip sc__sizechip' + (on ? ' is-on' : '') + '"' +
        ' data-sc-linesize="' + idx + '" data-size="' + z.id + '" aria-pressed="' + (on ? 'true' : 'false') + '"' +
        ' title="' + U.esc(z.name + ' · ' + z.note) + '">' + U.esc(z.name) + '</button>';
    }).join('');
  }

  function phraseLineRow(i, line) {
    var n = i + 2;
    return '<div class="sc__linerow" data-sc-linerow="' + i + '">' +
      '<span class="sc__linenum" aria-hidden="true">' + n + '</span>' +
      '<input type="text" class="sc__lineinput" data-sc-line="' + i + '" maxlength="' + PHRASE_MAX + '" ' +
        'value="' + U.esc(line.text || '') + '" placeholder="예: 오늘은 풋워크 3시간" aria-label="' + n + '번째 문구">' +
      '<div class="chips sc__linesizes" role="group" aria-label="' + n + '번째 문구 글씨 크기">' +
        sizeChips(i, lineSizeById(line.size).id) + '</div>' +
      '<button type="button" class="sc__linedel" data-sc-linedel="' + i + '" aria-label="' + n + '번째 문구 지우기">' + BM.ui.icon('trash') + '</button>' +
      '</div>';
  }

  function phraseLinesBlock() {
    if (ui.mode === 'comp') return '';
    var lines = ui.lines || [];
    var total = 1 + lines.length;
    var head = '<div class="field__label"><span>내 문구 더 쓰기</span>' +
      '<small>' + total + ' / ' + MAX_LINES + '줄 · 카드에서 사방으로 퍼져요</small></div>';
    var body = lines.length
      ? lines.map(function (l, i) { return phraseLineRow(i, l); }).join('')
      : '<p class="hint sc__lineempty">아직 더 쓴 문구가 없어요. <b>+ 문구 추가</b>로 오늘의 한마디를 얹어 보세요.</p>';
    var add = (lines.length + 1 < MAX_LINES)
      ? '<button type="button" class="sc__lineadd" data-sc-lineadd>' + BM.ui.icon('plus') + '<span>문구 추가</span></button>'
      : '<p class="hint sc__linefull">4줄까지 쓸 수 있어요 · 한 줄을 지우면 더 쓸 수 있어요.</p>';
    return '<div class="field sc__lines" data-sc-linesbox>' + head + body + add +
      '<p class="hint sc__lineshint">첫 줄은 위 <b>카드 문구</b>와 같아요 · 스매시 임팩트·버스트 영상에서 크기대로 퍼지고, 다른 디자인은 제목 줄에 이어 붙습니다.</p></div>';
  }

  /* 문구 줄 목록만 다시 그립니다 — 시트를 새로 그리지 않아 펼친 '세부 옵션'과 스크롤이 유지됩니다 */
  function syncLines(node) {
    if (!node) return;
    var box = node.querySelector('[data-sc-linesbox]');
    if (!box) return;
    var wrap = document.createElement('div');
    wrap.innerHTML = phraseLinesBlock();
    if (wrap.firstElementChild) box.parentNode.replaceChild(wrap.firstElementChild, box);
  }

  /* 스티커 글씨 색 3종 — 스티커(투명) 디자인에서만 (bm-v1.73.0) */
  function inkPicks() {
    var sticker = ui.design === 'sticker';
    var cur = inkById(ui.ink).id;
    return '<div class="field sc__inkbox" data-sc-inkbox' + (sticker ? '' : ' hidden') + '>' +
      '<div class="field__label"><span>스티커 글씨 색</span><small>내 사진 톤에 맞춰</small></div>' +
      '<div class="chips chips--wrap sc__inks" role="group" aria-label="스티커 글씨 색">' +
      STICKER_INKS.map(function (k) {
        var on = cur === k.id;
        return '<button type="button" class="chip sc__ink sc__ink--' + k.id + (on ? ' is-on' : '') + '"' +
          ' data-sc-ink="' + k.id + '" aria-pressed="' + (on ? 'true' : 'false') + '">' +
          '<i aria-hidden="true" style="background:' + k.fill + '"></i>' + U.esc(k.name) + '</button>';
      }).join('') + '</div>' +
      '<p class="hint">투명 PNG에 이 색으로 글씨가 그려져요.</p></div>';
  }

  /* 사진 필터 5종 — 사진이 들어갔을 때만 (bm-v1.67.0) */
  function filterPicks() {
    var on = !!ui.photo && ui.design !== 'sticker';
    return '<div class="field sc__filterbox"' + (on ? '' : ' hidden') + '>' +
      '<div class="field__label"><span>사진 필터</span><small>사진을 넣으면 자동 감성</small></div>' +
      '<div class="chips chips--wrap sc__filters" role="group" aria-label="사진 필터">' +
      PHOTO_FILTERS.map(function (f) {
        var sel = filterById(ui.filter).id === f.id;
        return '<button type="button" class="chip sc__filterchip' + (sel ? ' is-on' : '') + '"' +
          ' data-sc-filter="' + f.id + '" aria-pressed="' + (sel ? 'true' : 'false') + '"' +
          ' title="' + U.esc(f.note) + '">' + U.esc(f.name) + '</button>';
      }).join('') + '</div>' +
      '<p class="hint sc__filterhint">숫자까지 빼고 싶으면 아래 <b>숫자 숨기기</b>를 골라 보세요.</p></div>';
  }

  /* 숫자 표시 · 꾸밈 배지 (bm-v1.71.0 — 기본은 깔끔하게, 도장은 켤 때만) */
  function lookPicks() {
    var nums = numModeById(ui.nums).id;
    var seg = '<div class="seg seg--wide sc__nums" role="group" aria-label="숫자 표시">' + NUM_MODES.map(function (n) {
      var on = nums === n.id;
      return '<button type="button" class="seg__btn sc__numsbtn' + (on ? ' is-on' : '') + '"' +
        ' data-sc-nums="' + n.id + '" aria-pressed="' + (on ? 'true' : 'false') + '"' +
        ' title="' + U.esc(numsNoteText(ui.mode, n.id)) + '">' + U.esc(n.name) + '</button>';
    }).join('') + '</div>';

    /* 꾸밈 배지 — 켜면 자랑 배지·WIN 스탬프 칸이 아래에 함께 나옵니다 */
    var decoOn = !!ui.deco;
    var toggles = '<div class="chips chips--wrap sc__toggles" role="group" aria-label="카드 꾸밈">' +
      '<button type="button" class="chip sc__toggle' + (decoOn ? ' is-on' : '') + '" data-sc-decotoggle aria-pressed="' + (decoOn ? 'true' : 'false') + '"' +
      ' title="도장 · 자랑 배지 · WIN 스탬프를 카드에 얹어요">꾸밈 배지 ' + (decoOn ? '켜짐' : '꺼짐') + '</button>';
    /* bm-v1.80.0 — 내 커스텀 라켓 · 친구 코드(이름#코드)를 카드에
     * bm-v1.112.0 — 라켓을 켜면 세트/히든/각인 배지까지 함께 들어갑니다 */
    var rkOn = ui.racket !== false, cdOn = ui.code !== false;
    toggles += '<button type="button" class="chip sc__toggle' + (rkOn ? ' is-on' : '') + '" data-sc-rackettoggle aria-pressed="' + (rkOn ? 'true' : 'false') + '"' +
      ' title="내 3D 커스텀 라켓과 세트·히든·각인 배지를 카드에 넣어요">내 3D 라켓 함께 담기 ' + (rkOn ? '켜짐' : '꺼짐') + '</button>' +
      '<button type="button" class="chip sc__toggle' + (cdOn ? ' is-on' : '') + '" data-sc-codetoggle aria-pressed="' + (cdOn ? 'true' : 'false') + '"' +
      ' title="내 친구 코드(이름#코드)를 카드에 넣어요">친구 코드 ' + (cdOn ? '켜짐' : '꺼짐') + '</button>';
    if (decoOn && ui.mode !== 'comp') {
      var bOn = ui.badge !== false, wOn = ui.win !== false;
      toggles += '<button type="button" class="chip sc__toggle' + (bOn ? ' is-on' : '') + '" data-sc-badgetoggle aria-pressed="' + (bOn ? 'true' : 'false') + '">자랑 배지 ' + (bOn ? '켜짐' : '꺼짐') + '</button>' +
        '<button type="button" class="chip sc__toggle' + (wOn ? ' is-on' : '') + '" data-sc-wintoggle aria-pressed="' + (wOn ? 'true' : 'false') + '">WIN 스탬프 ' + (wOn ? '켜짐' : '꺼짐') + '</button>';
    }
    toggles += '</div>';
    return '<div class="field sc__look"><div class="field__label"><span>숫자 표시</span>' +
      '<small>' + numsHintText(ui.mode, nums) + '</small></div>' +
      seg + toggles + '</div>';
  }

  /* 파트너·라이벌 태그 후보 — 같은 계산을 화면과 클릭이 함께 씁니다 */
  function tagChoices(ctx) {
    var state = ctx && ctx.store ? ctx.store.state : {};
    var records = (state.data && state.data.records) || [];
    var rec = recordById(ctx, ui.recordId);
    var meta = (rec && dom().logMeta) ? dom().logMeta(rec) : {};
    var partner = ui.partner || meta.partner || '';
    var rival = ui.rival || meta.rival || '';
    var out = [];
    if (ui.mode === 'comp') {
      var duo = duoLine(records, ui.compPartner);
      if (duo) out.push({ id: 'duo', label: '콤비 전적', text: duo });
      return out;
    }
    var d = duoLine(records, partner);
    if (d) out.push({ id: 'duo', label: '콤비 전적', text: d });
    var v = rivalTagLine(records, rival);
    if (v) out.push({ id: 'rival', label: rival + ' 전적', text: v });
    if (rival) {
      out.push({ id: 'at', label: '@' + rival, text: phraseText('@' + rival + ' ' + (phraseText(ui.mode === 'comp' ? ui.phraseComp : ui.phrase) || '')) });
    }
    return out;
  }

  /* 자랑 한 줄 · 도발 멘트 · 태그 칩 (bm-v1.67.0) */
  function extraPhraseBlock(ctx) {
    var state = ctx && ctx.store ? ctx.store.state : {};
    var records = (state.data && state.data.records) || [];
    var stats = (state.data && state.data.stats) || {};
    var rec = recordById(ctx, ui.recordId);
    var key = ui.mode === 'comp' ? 'phraseComp' : 'phrase';
    var cur = phraseText(ui[key]) || defaultPhraseFor(ui.mode);
    var html = '';

    /* 1) 자랑 한 줄 — 일지·누적에서 자동 */
    if (ui.mode !== 'comp') {
      var hl = highlightsOf(records, stats, rec, { ymd: U.ymd() });
      if (hl.length) {
        html += '<div class="field sc__highlights"><div class="field__label"><span>자랑 한 줄</span>' +
          '<small>1탭으로 문구에</small></div><div class="chips chips--wrap" role="group" aria-label="자랑 한 줄">' +
          hl.map(function (h) {
            var on = h.text === cur;
            return '<button type="button" class="chip sc__hlchip' + (on ? ' is-on' : '') + '"' +
              ' data-sc-highlight="' + h.id + '" aria-pressed="' + (on ? 'true' : 'false') + '">' + U.esc(h.text) + '</button>';
          }).join('') + '</div></div>';
      }
    }

    /* 2) 도발 · 자랑 멘트 — 기본 6종 + 라이벌 이름 맞춤 */
    var rivalTauntList = ui.mode === 'comp' ? [] : rivalTaunts(records, ui.rival || '');
    html += '<div class="field sc__taunts"><div class="field__label"><span>도발 · 자랑 멘트</span>' +
      '<small>1탭으로 문구에</small></div><div class="chips chips--wrap" role="group" aria-label="도발 멘트">' +
      TAUNTS.map(function (t) {
        var on = t.text === cur;
        return '<button type="button" class="chip sc__tauntchip' + (on ? ' is-on' : '') + '"' +
          ' data-sc-taunt="' + t.id + '" aria-pressed="' + (on ? 'true' : 'false') + '">' + U.esc(t.text) + '</button>';
      }).join('') +
      rivalTauntList.map(function (text, i) {
        var on = text === cur;
        return '<button type="button" class="chip sc__tauntchip sc__tauntchip--mine' + (on ? ' is-on' : '') + '"' +
          ' data-sc-rtaunt="' + i + '" aria-pressed="' + (on ? 'true' : 'false') + '">' + U.esc(text) + '</button>';
      }).join('') +
      '</div></div>';

    /* 3) 파트너·라이벌 태그 / 전적 */
    var tags = tagChoices(ctx);
    if (tags.length) {
      html += '<div class="field sc__tags"><div class="field__label"><span>파트너 · 라이벌 태그</span>' +
        '<small>카드에 전적이 한 줄로</small></div><div class="chips chips--wrap" role="group" aria-label="태그">' +
        tags.map(function (t, i) {
          return '<button type="button" class="chip sc__tagchip' + (t.text === cur ? ' is-on' : '') + '"' +
            ' data-sc-tag="' + i + '">' + U.esc(t.label) + '</button>';
        }).join('') + '</div>' +
        '<p class="hint sc__taghint">@이름을 붙이면 인스타에서 인물 태그처럼 보여요</p></div>';
    }
    return html;
  }

  /* 기본 배경 칩 1개 — 썸네일은 같은 그림 함수로 그립니다(paintBgThumbs) */
  function bgChip(b) {
    var on = ui.bg === b.id && !ui.photo && ui.design !== 'sticker';
    return '<button type="button" class="sc__bg' + (on ? ' is-on' : '') + '" data-sc-bg="' + b.id + '" ' +
      'aria-pressed="' + (on ? 'true' : 'false') + '" title="' + U.esc(b.note) + '">' +
      '<canvas class="sc__bgthumb" width="84" height="105" data-sc-bgthumb="' + b.id + '" aria-hidden="true"></canvas>' +
      '<b>' + U.esc(b.name) + '</b></button>';
  }

  function hintOf(design, ratio) {
    if (design === 'sticker') return '투명 PNG라 내 사진·스토리 위에 그대로 붙일 수 있어요.';
    if (design === 'smash') return '내 라켓이 셔틀을 때린 직후 — 오늘 기록과 내 문구가 사방으로 퍼지는 카드예요 · 사진 없이도 꽉 차요.';
    if (ratio === 'story') return '스토리는 위·아래 220px를 비워 프로필·답장창에 가리지 않아요.';
    return '피드 4:5예요. 스토리에 올리려면 비율을 스토리로 바꿔 주세요.';
  }

  /* 대회 카드 프레임 칩 — 기본은 무료, 챔피언은 하트 2개로 한 번 열면 계속 (bm-v1.64.0) */
  function framePicks(ctx) {
    return '<div class="field" data-sc-framebox><div class="field__label"><span>카드 프레임</span>' +
      '<small>챔피언은 하트로 열어요</small></div>' +
      '<div class="chips chips--wrap" role="group" aria-label="대회 카드 프레임">' + FRAMES.map(function (f) {
        var owned = ownsFrame(ctx, f.id);
        var on = frameOptionById(ui.frame).id === f.id;
        return '<button type="button" class="chip sc__framechip' + (on ? ' is-on' : '') + (owned ? '' : ' is-locked') + '"' +
          ' data-sc-frame="' + f.id + '" aria-pressed="' + (on ? 'true' : 'false') + '"' +
          ' title="' + U.esc(f.label + ' · ' + f.hint + (owned ? '' : ' · 하트 ' + f.price + '개로 열기')) + '">' +
          U.esc(f.label) + (owned ? '' : ' · 하트 ' + f.price) + '</button>';
      }).join('') + '</div></div>';
  }

  /* 챔피언 프레임 열기 — 하트가 모자라면 공용 하트 시트로 이어집니다 */
  function unlockFrame(ctx, id, done) {
    var opt = frameOptionById(id);
    if (!opt.deco) { done(); return; }
    var actions = (ctx && ctx.actions) || {};
    var canBuy = typeof actions.buyDeco === 'function';
    var resRaw = canBuy ? actions.buyDeco('card', opt.id) : { ok: false, reason: 'no_store' };
    /* bm-v1.75.0 — Supabase 모드에서는 구매 결과가 서버 응답(Promise)으로 옵니다 */
    if (resRaw && typeof resRaw.then === 'function') {
      resRaw.then(function (r) { unlockFrameAfter(ctx, opt, r, done); },
        function () { BM.ui.toast('프레임을 열지 못했어요', 'error'); done(); });
      return;
    }
    unlockFrameAfter(ctx, opt, resRaw, done);
  }

  /* unlockFrame 의 뒷부분 — 결과를 받은 뒤 화면 처리(기기 저장·시트는 바로, 서버는 응답 뒤) */
  function unlockFrameAfter(ctx, opt, res, done) {
    var actions = (ctx && ctx.actions) || {};
    if (res && res.ok) {
      BM.ui.toast(res.purchased ? '하트 ' + res.price + '개로 ' + opt.label + ' 프레임을 열었어요' : '이미 열려 있어요');
      BM.ui.haptic(12);
      done();
      return;
    }
    if (res && res.reason === 'hearts' && BM.ads && BM.ads.openHeartSheet) {
      BM.ads.openHeartSheet(ctx, {
        need: opt.price,
        intro: function (s) {
          return '<p class="sheet__text">' + U.esc(opt.label) + ' 프레임 — <b>하트 ' + opt.price +
            '개</b>로 한 번 열면 계속 써요. 지금 <b>' + s.balance + '개</b> 있어요.' +
            (s.balance < opt.price ? ' <span class="warn">' + (opt.price - s.balance) + '개 부족</span>' : '') + '</p>';
        },
        continueLabel: '열기',
        onContinue: function () {
          var again = actions.buyDeco('card', opt.id);
          Promise.resolve(again).then(function (r) {
            if (r && r.ok) {
              BM.ui.toast(opt.label + ' 프레임을 열었어요');
              BM.ui.haptic(12);
            } else {
              BM.ui.toast((r && r.message) || '아직 하트가 모자라요', 'error');
            }
            done();
          });
        }
      });
      return;
    }
    if (res && res.reason === 'locked') { BM.ui.toast('잠시만요, 처리 중이에요'); return; }
    BM.ui.toast('챔피언 프레임은 하트 ' + opt.price + '개로 열 수 있어요', 'error');
  }

  /* 사진 구도 — 끌어서 위치 이동 + −·+·슬라이더 확대 (bm-v1.66.0)
   * 사진이 들어갔을 때만 나오고, '원래대로'는 위치·확대를 한 번에 복구합니다. */
  function zoomLabel(z) {
    return zoomOf(z).toFixed(2).replace(/0$/, '') + '×';
  }

  function zoomBox() {
    var on = !!ui.photo && ui.design !== 'sticker';
    return '<div class="sc__zoom" data-sc-zoombox' + (on ? '' : ' hidden') + '>' +
      '<div class="field__label"><span>사진 위치 · 확대</span>' +
        '<small data-sc-zoomlbl>' + zoomLabel(ui.photoZoom) + '</small></div>' +
      '<div class="sc__zoomrow">' +
        '<button type="button" class="sc__zoombtn" data-sc-zoomout aria-label="사진 작게">−</button>' +
        '<input type="range" class="sc__zoomslider" data-sc-zoom min="' + ZOOM_MIN + '" max="' + ZOOM_MAX + '" ' +
          'step="' + ZOOM_STEP + '" value="' + zoomOf(ui.photoZoom) + '" aria-label="사진 확대">' +
        '<button type="button" class="sc__zoombtn" data-sc-zoomin aria-label="사진 크게">+</button>' +
        '<button type="button" class="sc__zoomreset" data-sc-zoomreset>원래대로</button>' +
      '</div>' +
      '<p class="hint sc__dragghint">미리보기 사진을 손가락으로 끌면 구도를 옮길 수 있어요</p>' +
      '</div>';
  }

  /* 시트 — 초보자 기준 3초 완성 흐름 (bm-v1.63.0)
   *   탭 → 한 줄 안내 → 미리보기 → 📷 사진 넣기 (+ 기본 배경 4종) → 대회 입력(대회 탭)
   *   → 디자인 · 비율 · 사진 밝기 → 접기(문구 · 색 · 내용) → 저장
   * 가장 중요한 미리보기와 사진 버튼을 맨 위에 두고, 자주 안 고르는 옵션은 접었습니다. */
  function sheetBody(ctx) {
    var state = ctx && ctx.store ? ctx.store.state : {};
    var records = ((state.data && state.data.records) || []).slice(0, 5);
    var rec = recordById(ctx, ui.recordId);
    var dims = dimsOf(ui.ratio);
    var sticker = ui.design === 'sticker';
    var smash = ui.design === SMASH_DESIGN;
    var video = ui.video === true;   /* bm-v1.152.0 — 🎬 버스트 영상 모드 */

    var modeTabs = '<div class="seg seg--wide sc__modes" role="tablist">' + MODES.map(function (m) {
      return '<button type="button" class="seg__btn' + (ui.mode === m.id ? ' is-on' : '') + '" data-sc-mode="' + m.id + '" role="tab" ' +
        'aria-selected="' + (ui.mode === m.id ? 'true' : 'false') + '">' + U.esc(m.name) + '</button>';
    }).join('') + '</div>';

    /* bm-v1.152.0 — 🎬 버스트 영상 모드.
     *  · 기존 정적 공유 카드 화면은 한 줄도 바뀌지 않습니다. 이 모드에서만
     *    미리보기 대신 영상 캔버스(내 라켓이 셔틀을 때리는 순간 → 오늘 운동)를 끼웁니다.
     *  · 카드로 돌아가면 위에 있던 그 카드·설정 그대로입니다. */
    if (video) {
      var vguide = '<p class="sc__guide"><span><em>🎬</em>내 라켓이 셔틀을 때리는 순간</span>' +
        '<i aria-hidden="true">→</i><span><em>▶</em>팡! 오늘 운동 등장</span></p>';
      var vpanel = (BM.sharevideo && BM.sharevideo.panelHtml)
        ? BM.sharevideo.panelHtml(specOf(ctx))
        : '<p class="notice sc__notice">영상 미리보기를 불러오지 못했어요. 카드로 돌아가 주세요.</p>';
      /* bm-v1.153.0 — 영상 화면 안에서 바로 다른 일지로 바꿔 다시 만들 수 있게
       * (전에는 카드로 돌아가 세부 옵션을 거쳐야 했습니다 — 2026-12-08 06시 점검) */
      var vpick = '';
      if (records.length > 1) {
        var vtexts = logPickTexts(records);
        var vcur = (rec && rec.id) || (records[0] && records[0].id) || '';
        vpick = '<label class="flabel sc__vpick"><span>어느 일지로 만들까요</span>' +
          '<select data-sc-vrecord aria-label="영상으로 만들 일지">' +
          records.map(function (r, i) {
            return '<option value="' + U.esc(r.id) + '"' + (String(r.id) === String(vcur) ? ' selected' : '') + '>' +
              U.esc(vtexts[i]) + '</option>';
          }).join('') + '</select></label>';
      }
      var vbar = '<div class="sc__savebar">' +
        '<button type="button" class="btn btn--primary btn--big" data-sc-vsave>' +
        BM.ui.icon('send') + '<span>영상 저장 · 인스타 공유</span></button></div>';
      return modeTabs + vguide + vpick + vpanel + vbar;
    }

    /* 한 줄 안내 — 3초 안에 무엇을 할지 */
    var guide = smash
      ? '<p class="sc__guide"><span><em>⚡</em>내 라켓이 터지는 스매시 카드</span><i aria-hidden="true">→</i>' +
        '<span><em>2</em>저장 누르면 끝!</span></p>'
      : '<p class="sc__guide">' +
        '<span><em>1</em>사진 고르고</span><i aria-hidden="true">→</i>' +
        '<span><em>2</em>저장 누르면 끝!</span></p>';

    /* 미리보기 — 시트를 열면 가장 먼저 카드가 보입니다.
     * 2026-12-21 12:00 점검 — 상단 sticky 무대(.sc__stage)로 묶어, 하단 옵션(디자인·도발 멘트·카드 색…)을
     * 고르려고 스크롤해도 미리보기가 시야 밖으로 사라지지 않게 합니다(붙으면 미리보기가 조금 작아져 옵션 자리를 남김). */
    var preview = '<div class="sc__stage" data-sc-stage>' +
      '<div class="sc__preview' + (sticker ? ' is-sticker' : '') + (smash ? ' is-smash' : '') + '">' +
      '<canvas class="sc__canvas" width="' + dims.w + '" height="' + dims.h + '" aria-label="공유 카드 미리보기"></canvas></div>' +
      '<p class="sc__summary" data-sc-summary></p></div>';

    /* bm-v1.80.0 — 스매시 임팩트(내 라켓이 터지며 오늘 운동이 퍼지는 카드)
     *  12/12 12:00 점검 — 대회 인증 탭에서도 이 두 입구가 '오늘 운동' 문구 그대로 떠서
     *  탭 맥락과 어긋났습니다. 둘 다 오늘 일지 기록으로 만드는 카드·영상이라
     *  '오늘 운동' 탭에서만 보이고, 대회 인증 탭에서는 대회 입력칸만 남깁니다. */
    var smashPick = ui.mode !== 'today' ? '' : '<button type="button" class="sc__smashban' + (smash ? ' is-on' : '') + '" data-sc-smash="1" aria-pressed="' + (smash ? 'true' : 'false') + '">' +
      '<span class="sc__smashart" aria-hidden="true">' +
      (BM.racketcustom ? BM.racketcustom.svg(BM.racketcustom.customOf(state.me), { level: 'prime' }) : '') + '</span>' +
      '<span class="sc__smashtx"><b>스매시 임팩트 <i>NEW</i></b>' +
      '<small>터진 직후 — 오늘 기록과 내 문구가 사방으로 · 글씨 크기까지</small></span>' +
      '<span class="sc__smashsw" aria-hidden="true">' + (smash ? '켜짐' : '켜기') + '</span></button>';

    /* bm-v1.152.0 — 🎬 버스트 영상 (내 라켓이 셔틀을 때리는 순간 → 오늘 운동, 4초 9:16)
     *  대회 인증 탭에서는 띄우지 않습니다 (12/12 12:00 점검 — '오늘 운동이 떠요' 문구 불일치) */
    var videoPick = ui.mode !== 'today' ? '' : '<button type="button" class="sc__smashban sc__videoban" data-sc-video="1">' +
      '<span class="sc__smashart sc__videoart" aria-hidden="true">🎬</span>' +
      '<span class="sc__smashtx"><b>버스트 영상 <i>NEW</i></b>' +
      '<small>내 라켓이 정중앙 셔틀을 때리면 팡! 오늘 운동이 떠요 · 4초 9:16</small></span>' +
      '<span class="sc__smashsw" aria-hidden="true">만들기</span></button>';

    var picker = '';
    if (records.length > 1) {
      var pickTexts = logPickTexts(records);
      picker = '<label class="flabel"><span>어느 일지로 만들까요</span><select data-sc-field="recordId">' +
        records.map(function (r, i) {
          return '<option value="' + U.esc(r.id) + '"' + (String(r.id) === String(ui.recordId) ? ' selected' : '') + '>' +
            U.esc(pickTexts[i]) +
            '</option>';
        }).join('') + '</select></label>';
    }

    /* 오늘 운동 — 세부 입력은 접기 안으로 */
    var todayFields = picker +
      '<div class="sc__grid">' +
      field('체육관', 'gym', ui.gym, { max: 20, placeholder: '예: ○○체육관' }) +
      field('함께 친 파트너', 'partner', ui.partner, { max: 12, placeholder: '비워도 돼요' }) +
      '</div>' +
      field('상대(라이벌)', 'rival', ui.rival, { max: 12, placeholder: '비워도 돼요' });

    /* 대회 인증 — 대회 날짜·대회명·종목·성적·파트너는 접지 않고 바로 입력
     * 날짜는 오늘로 고정하지 않고 지난 대회 날짜로 바꿀 수 있게 합니다 (bm-v1.72.0) */
    var compFields = '<div class="sc__compbox">' +
      '<div class="field__label"><span>대회 정보</span><small>카드에 그대로 들어가요</small></div>' +
      dateField('대회 날짜', 'date', ui.date, { hint: '지난 대회 날짜로 바꿀 수 있어요' }) +
      field('대회명', 'contest', ui.contest, { max: 24, placeholder: '예: ○○시 오픈 배드민턴 대회' }) +
      field('급수 · 종목', 'event', ui.event, { max: 20, placeholder: '예: B조 복식' }) +
      '<div class="field"><div class="field__label"><span>성적</span></div>' +
      '<div class="chips chips--wrap" data-sc-results>' + RESULTS.map(function (r) {
        return '<button type="button" class="chip' + (ui.result === r ? ' is-on' : '') + '" data-sc-result="' + r + '" ' +
          'aria-pressed="' + (ui.result === r ? 'true' : 'false') + '">' + r + '</button>';
      }).join('') + '</div></div>' +
      field('파트너', 'compPartner', ui.compPartner, { max: 12, placeholder: '비워도 돼요' }) +
      '</div>' + framePicks(ctx);

    var emptyToday = ui.mode === 'today' && !rec;
    var emptyNote = emptyToday
      ? '<p class="notice sc__notice">일지가 아직 없어요. 일지를 저장하면 운동 시간 · 승패 · 연속 일수가 카드에 채워져요.</p>'
      : '';

    /* 사진 — 스티커(투명)에는 필요 없어 숨깁니다 */
    var photoBox = '<div class="field sc__photo"' + (sticker || smash ? ' hidden' : '') + '>' +
      '<div class="sc__shotrow">' +
        '<label class="sc__shot' + (ui.photo ? ' is-on' : '') + '">' +
          '<span class="sc__shotic">' + BM.ui.icon('camera') + '</span>' +
          '<span class="sc__shotxt"><b>' + (ui.photo ? '사진 바꾸기' : '사진 넣기') + '</b>' +
            '<small data-sc-photosub' + (ui.photo ? ' hidden' : '') + '>갤러리 · 카메라</small></span>' +
          '<input type="file" accept="image/*" data-sc-photo hidden>' +
        '</label>' +
        '<button type="button" class="sc__shotdel" data-sc-photoclear' + (ui.photo ? '' : ' hidden') + '>' +
          BM.ui.icon('trash') + '<span>사진 빼기</span></button>' +
      '</div>' +
      zoomBox() +
      filterPicks() +
      '<div class="sc__bgrow"><span class="sc__bglabel">기본 배경</span><i class="sc__bghint">사진 없이도 화보처럼</i></div>' +
      '<div class="sc__bgs" role="group" aria-label="기본 배경 4종">' + BGS.map(bgChip).join('') + '</div>' +
      '<p class="hint sc__photohint">사진은 폰 안에서만 합쳐져요 · 서버로 보내지 않아요</p></div>';

    /* 디자인 — 핵심 3종만 바로 (필름은 아래 '세부 옵션' 접기 안) */
    var designPicks = '<div class="field"' + (smash ? ' hidden' : '') + '><div class="field__label"><span>디자인</span></div>' +
      '<div class="sc__designs sc__designs--core">' + DESIGNS.filter(function (d) {
        return CORE_DESIGNS.indexOf(d.id) >= 0;
      }).map(function (d) {
        var on = ui.design === d.id;
        return '<button type="button" class="sc__design sc__design--' + d.id + (on ? ' is-on' : '') + '" data-sc-design="' + d.id + '" ' +
          'aria-pressed="' + (on ? 'true' : 'false') + '">' +
          '<i aria-hidden="true"></i><b>' + U.esc(d.name) + '</b><span>' + U.esc(designNoteText(ui.mode, d.id)) + '</span></button>';
      }).join('') + '</div></div>';

    /* 필름 — 접기 안으로 내린 네 번째 디자인(타일 모양은 그대로). */
    var filmId = 'film';
    var filmOn = ui.design === filmId;
    var filmPick = '<div class="field sc__filmbox"><div class="field__label"><span>다른 디자인</span>' +
      '<small>폴라로이드 감성</small></div>' +
      '<div class="sc__designs sc__designs--one">' +
      '<button type="button" class="sc__design sc__design--' + filmId + (filmOn ? ' is-on' : '') + '" data-sc-design="' + filmId + '" ' +
      'aria-pressed="' + (filmOn ? 'true' : 'false') + '">' +
      '<i aria-hidden="true"></i><b>필름</b><span>따뜻한 인화지 · 여백</span></button>' +
      '</div></div>';

    /* 비율 2종 + 그 비율에 맞는 한 줄 안내 */
    var ratioPicks = '<div class="field"><div class="field__label"><span>비율</span></div>' +
      '<div class="seg seg--wide sc__ratios" role="group" aria-label="카드 비율">' + RATIOS.map(function (r) {
        var on = ui.ratio === r.id;
        return '<button type="button" class="seg__btn sc__ratio sc__ratio--' + r.id + (on ? ' is-on' : '') + '" data-sc-ratio="' + r.id + '" ' +
          'aria-pressed="' + (on ? 'true' : 'false') + '"><i aria-hidden="true"></i><b>' + U.esc(r.name) + '</b></button>';
      }).join('') + '</div>' +
      '<p class="hint sc__ratiohint">' + hintOf(ui.design, ui.ratio) + '</p></div>';

    /* 글씨 위치 3단 (bm-v1.66.0) — 사진 속 인물·메달을 글씨가 가리지 않게
     * bm-v1.123.0 — 스매시 임팩트는 사진을 쓰지 않고 글씨 자리가 카드 안에서 정해져 있어
     *  이 선택이 아무것도 바꾸지 않습니다. 그런 모드에서는 칸 자체를 숨김니다. */
    var textPosPicks = '<div class="field sc__textposbox"' + (smash ? ' hidden' : '') + '><div class="field__label"><span>글씨 위치</span>' +
      '<small>인물·메달을 가리지 않게</small></div>' +
      '<div class="seg seg--three sc__textpos" role="group" aria-label="글씨 위치">' + TEXT_POS.map(function (t) {
        var on = textPosById(ui.textPos).id === t.id;
        return '<button type="button" class="seg__btn sc__textposbtn sc__textposbtn--' + t.id + (on ? ' is-on' : '') + '" ' +
          'data-sc-textpos="' + t.id + '" aria-pressed="' + (on ? 'true' : 'false') + '" ' +
          'title="' + U.esc(t.note) + '">' + U.esc(t.name) + '</button>';
      }).join('') + '</div></div>';

    /* 사진 밝기 3단계 — 사진이 있을 때만 */
    var shadePicks = '<div class="field sc__shadebox"' + (ui.photo && !sticker && !smash ? '' : ' hidden') + '>' +
      '<div class="field__label"><span>사진 밝기</span></div>' +
      '<div class="seg seg--three sc__shades" role="group" aria-label="사진 밝기">' + SHADES.map(function (s) {
        var on = ui.shade === s.id;
        return '<button type="button" class="seg__btn sc__shade' + (on ? ' is-on' : '') + '" data-sc-shade="' + s.id + '" ' +
          'aria-pressed="' + (on ? 'true' : 'false') + '">' + U.esc(s.name) + '</button>';
      }).join('') + '</div></div>';

    /* 색 5종 — 사진 위에서는 포인트 색 */
    var colorPicks = '<div class="field"><div class="field__label"><span>카드 색</span></div>' +
      '<div class="sc__pals" role="group" aria-label="카드 색">' + PALETTES.map(function (p) {
        var on = ui.palette === p.id;
        return '<button type="button" class="sc__pal sc__pal--' + p.id + (on ? ' is-on' : '') + '" data-sc-pal="' + p.id + '" ' +
          'aria-pressed="' + (on ? 'true' : 'false') + '" title="' + U.esc(p.note) + '">' +
          '<i aria-hidden="true"></i><b>' + U.esc(p.name) + '</b></button>';
      }).join('') + '</div></div>';

    /* 카드 문구 — 사진 다음 · 접지 않고 늘 보이게 (bm-v1.187.0 · 12/15 아침 점검으로 사진 아래로)
     *  12/14 밤 — 카드 가운데 크게 뜨는 '셔틀릭스' 문구를 시트를 열자마자 바로 고칠 수 있게,
     *  문구 칸과 '내 문구 더 쓰기'를 접힌 '세부 옵션' 밖으로 꺼냈습니다.
     *  12/15 06:00 점검 — 문구 입력 · 첫 줄 크기 · 내 문구 · 스매시 · 버스트까지 다섯 블록이
     *  '사진 넣기'보다 위를 길게 차지해 상단 안내('1 사진 고르고 → 2 저장')와 동선이 어긋났습니다.
     *  사진·기본 배경을 미리보기 바로 아래로 올리고, 문구 블록은 그 아래에 둡니다. */
    var phrasePicks = phraseBlock(ui.mode) + phraseLinesBlock();

    /* 접기 — 세부 옵션(글씨 위치·사진 밝기·다른 디자인) · 색 · 내용
     *  (기본은 닫힘, 평소 화면은 아주 깔끔하게) */
    var more = '<details class="sc__more">' +
      '<summary class="sc__moresum">' + BM.ui.icon('tune') +
        '<span>세부 옵션 · 색 · 내용 바꾸기</span>' +
        '<i class="sc__chev" aria-hidden="true"></i></summary>' +
      '<div class="sc__morebody">' +
        textPosPicks +
        shadePicks +
        filmPick +
        extraPhraseBlock(ctx) +
        (ui.mode === 'today' ? todayFields : '') +
        colorPicks +
      '</div></details>';

    var saveLabel = emptyToday ? '일지를 먼저 저장해 주세요'
      : (sticker ? '투명 PNG 저장 · 공유' : 'PNG 저장 · 공유');

    /* 저장 — 늘 화면 아래에 붙어 있어 스크롤을 되돌리지 않아도 됩니다 */
    var saveBar = '<div class="sc__savebar">' +
      '<button type="button" class="btn btn--primary btn--big" data-sc-save' + (emptyToday ? ' disabled' : '') + '>' +
      BM.ui.icon('send') + '<span>' + saveLabel + '</span></button></div>';

    /* 12/15 06:00 점검 — 사진 넣기를 문구 블록보다 위에 (1 사진 고르고 → 2 저장 순서 그대로) */
    return modeTabs + guide + emptyNote + preview + photoBox + phrasePicks + smashPick + videoPick +
      (ui.mode === 'comp' ? compFields : '') +
      designPicks + inkPicks() + lookPicks() + ratioPicks + more + saveBar;
  }

  function paintPreview(wrap, ctx) {
    if (ui && ui.video) return;   /* 영상 모드에서는 카드 미리보기를 그리지 않습니다 (bm-v1.152.0) */
    var canvas = wrap.querySelector('.sc__canvas');
    if (!canvas) return;
    var spec = specOf(ctx);
    draw(canvas, spec);
    /* 사진이 있으면 미리보기를 끌어 구도를 옮길 수 있다고 보여 줍니다 */
    var prev = canvas.parentNode;
    if (prev && prev.classList) prev.classList.toggle('is-drag', !!photoOf(spec) && ui.design !== 'sticker');
    var sum = wrap.querySelector('[data-sc-summary]');
    if (sum) sum.textContent = summaryOf(spec);
  }

  /* 컨트롤 표시를 현재 상태에 맞춥니다(사진 칸·기본 배경·밝기 칸·저장 버튼 이름 등) */
  function syncControls(node) {
    if (!node) return;
    var sticker = ui.design === 'sticker';
    var smash = ui.design === SMASH_DESIGN;
    var photoBox = node.querySelector('.sc__photo');
    if (photoBox) photoBox.hidden = sticker || smash;
    var shadeBox = node.querySelector('.sc__shadebox');
    if (shadeBox) shadeBox.hidden = !ui.photo || sticker || smash;
    /* 글씨 위치 — 스매시 카드는 사진도 없고 자리가 정해져 있어 숨깁니다 (bm-v1.123.0) */
    var tpb = node.querySelector('.sc__textposbox');
    if (tpb) tpb.hidden = smash;
    var preview = node.querySelector('.sc__preview');
    if (preview) {
      preview.classList.toggle('is-sticker', sticker);
      preview.classList.toggle('is-smash', smash);
    }
    var saveLabel = node.querySelector('[data-sc-save] span');
    if (saveLabel) {
      saveLabel.textContent = sticker ? '투명 PNG 저장 · 공유' : 'PNG 저장 · 공유';
    }
    /* 사진 버튼 — 사진이 들어갔는지에 따라 이름·보조줄·‘사진 빼기’가 바뀍니다 */
    var shot = node.querySelector('.sc__shot');
    if (shot) shot.classList.toggle('is-on', !!ui.photo);
    var lbl = node.querySelector('.sc__shotxt b');
    if (lbl) lbl.textContent = ui.photo ? '사진 바꾸기' : '사진 넣기';
    var sub = node.querySelector('[data-sc-photosub]');
    if (sub) sub.hidden = !!ui.photo;
    var del = node.querySelector('[data-sc-photoclear]');
    if (del) del.hidden = !ui.photo;
    /* 사진 위치·확대 — 사진이 들어갔을 때만 (스티커는 사진을 얹지 않아요) */
    var zb = node.querySelector('[data-sc-zoombox]');
    if (zb) zb.hidden = !ui.photo || sticker;
    var zl = node.querySelector('[data-sc-zoomlbl]');
    if (zl) zl.textContent = zoomLabel(ui.photoZoom);
    var zs = node.querySelector('[data-sc-zoom]');
    if (zs && String(zs.value) !== String(zoomOf(ui.photoZoom))) zs.value = zoomOf(ui.photoZoom);
    /* 사진 필터 — 사진이 들어갔을 때만 */
    var fb = node.querySelector('.sc__filterbox');
    if (fb) fb.hidden = !ui.photo || sticker;
    /* 스티커 글씨 색 — 스티커 디자인에서만 */
    var ib = node.querySelector('[data-sc-inkbox]');
    if (ib) ib.hidden = !sticker;
    syncInk(node);
    syncTextPos(node);
    syncLook(node);
    /* 기본 배경 4종 — 내 사진이 있으면 배경은 꺼진 상태 */
    Array.prototype.forEach.call(node.querySelectorAll('[data-sc-bg]'), function (b) {
      var on = !ui.photo && ui.bg === b.getAttribute('data-sc-bg');
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    var hint = node.querySelector('.sc__ratiohint');
    if (hint) hint.textContent = hintOf(ui.design, ui.ratio);
  }

  /* 숫자 표시 · 자랑 배지 · WIN 스탬프 칩 상태 */
  function syncLook(node) {
    if (!node) return;
    var nums = numModeById(ui.nums).id;
    var dt = node.querySelector('[data-sc-decotoggle]');
    if (dt) {
      var dOn = !!ui.deco;
      dt.classList.toggle('is-on', dOn);
      dt.setAttribute('aria-pressed', dOn ? 'true' : 'false');
      dt.textContent = '꾸밈 배지 ' + (dOn ? '켜짐' : '꺼짐');
    }
    Array.prototype.forEach.call(node.querySelectorAll('[data-sc-nums]'), function (b) {
      var on = b.getAttribute('data-sc-nums') === nums;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    var hint = node.querySelector('.sc__look .field__label small');
    if (hint) hint.textContent = numsHintText(ui.mode, nums);
    Array.prototype.forEach.call(node.querySelectorAll('[data-sc-nums]'), function (b) {
      b.setAttribute('title', numsNoteText(ui.mode, b.getAttribute('data-sc-nums')));
    });
    var bt = node.querySelector('[data-sc-badgetoggle]');
    if (bt) {
      var bOn = ui.badge !== false;
      bt.classList.toggle('is-on', bOn);
      bt.setAttribute('aria-pressed', bOn ? 'true' : 'false');
      bt.textContent = '자랑 배지 ' + (bOn ? '켜짐' : '꺼짐');
    }
    var wt = node.querySelector('[data-sc-wintoggle]');
    if (wt) {
      var wOn = ui.win !== false;
      wt.classList.toggle('is-on', wOn);
      wt.setAttribute('aria-pressed', wOn ? 'true' : 'false');
      wt.textContent = 'WIN 스탬프 ' + (wOn ? '켜짐' : '꺼짐');
    }
    /* bm-v1.80.0 — 내 라켓 · 친구 코드 토글 (bm-v1.112.0 — '내 3D 라켓 함께 담기') */
    var rt = node.querySelector('[data-sc-rackettoggle]');
    if (rt) {
      var rOn = ui.racket !== false;
      rt.classList.toggle('is-on', rOn);
      rt.setAttribute('aria-pressed', rOn ? 'true' : 'false');
      rt.textContent = '내 3D 라켓 함께 담기 ' + (rOn ? '켜짐' : '꺼짐');
    }
    var ct = node.querySelector('[data-sc-codetoggle]');
    if (ct) {
      var cOn = ui.code !== false;
      ct.classList.toggle('is-on', cOn);
      ct.setAttribute('aria-pressed', cOn ? 'true' : 'false');
      ct.textContent = '친구 코드 ' + (cOn ? '켜짐' : '꺼짐');
    }
  }

  /* 스티커 글씨 색 3종 — 고른 색만 켜 보입니다 */
  function syncInk(node) {
    if (!node) return;
    var cur = inkById(ui.ink).id;
    Array.prototype.forEach.call(node.querySelectorAll('[data-sc-ink]'), function (b) {
      var on = b.getAttribute('data-sc-ink') === cur;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  /* 글씨 위치 3단 — 고른 자리만 켜 보입니다 */
  function syncTextPos(node) {
    if (!node) return;
    var cur = textPosById(ui.textPos).id;
    Array.prototype.forEach.call(node.querySelectorAll('[data-sc-textpos]'), function (b) {
      var on = b.getAttribute('data-sc-textpos') === cur;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  /* 기본 배경 썸네일 — 카드와 같은 그림 함수로 작게 그려 늘 같은 결과 */
  function paintBgThumbs(node) {
    Array.prototype.forEach.call(node.querySelectorAll('[data-sc-bgthumb]'), function (cv) {
      if (!cv || !cv.getContext) return;
      var g = cv.getContext('2d');
      if (!g) return;
      var w = cv.width || 84, h = cv.height || 105;
      g.clearRect(0, 0, w, h);
      paintBg(g, cv.getAttribute('data-sc-bgthumb'), { x: 0, y: 0, w: w, h: h });
    });
  }

  /* 문구 칸 — bm-v1.187.0 부터 입력칸은 늘 열려 있습니다.
   *  프리셋·도발·자랑 칩을 눌러도 칸은 그대로 두고 값만 바꿉니다(입력하던 칸이 사라지지 않게). */
  function phraseInputOf(node) {
    return node ? node.querySelector('.sc__phraseinput') : null;
  }

  /* 문구 칩·글자 수 표시를 현재 상태에 맞춥니다 (입력 중에는 입력값을 건드리지 않음) */
  function syncPhraseChips(node, ctx) {
    if (!node) return;
    var cur = phraseText(ui.mode === 'comp' ? ui.phraseComp : ui.phrase) || defaultPhraseFor(ui.mode);
    Array.prototype.forEach.call(node.querySelectorAll('[data-sc-phrase]'), function (b) {
      var id = b.getAttribute('data-sc-phrase');
      var p = phraseById(id, ui.mode);
      var on = id === 'custom' ? !isPresetPhrase(cur, ui.mode) : !!(p && p.text === cur);
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    /* 도발 · 자랑 · 태그 칩도 같은 문구를 켜 보입니다 (bm-v1.67.0) */
    var state = (ctx && ctx.store) ? ctx.store.state : {};
    var records = (state.data && state.data.records) || [];
    var stats = (state.data && state.data.stats) || {};
    var hl = highlightsOf(records, stats, recordById(ctx, ui.recordId), { ymd: U.ymd() });
    var rt = ui.mode === 'comp' ? [] : rivalTaunts(records, ui.rival || '');
    var tags = ctx ? tagChoices(ctx) : [];
    function mark(sel, isOn) {
      Array.prototype.forEach.call(node.querySelectorAll(sel === 'hl' ? '[data-sc-highlight]' : sel === 'taunt' ? '[data-sc-taunt]' : sel === 'rtaunt' ? '[data-sc-rtaunt]' : '[data-sc-tag]'), function (b) {
        var on = isOn(b);
        b.classList.toggle('is-on', on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
    }
    mark('hl', function (b) {
      var h = hl.filter(function (x) { return x.id === b.getAttribute('data-sc-highlight'); })[0];
      return !!(h && h.text === cur);
    });
    mark('taunt', function (b) {
      var t = tauntById(b.getAttribute('data-sc-taunt'));
      return !!(t && t.text === cur);
    });
    mark('rtaunt', function (b) {
      return rt[Number(b.getAttribute('data-sc-rtaunt'))] === cur;
    });
    mark('tag', function (b) {
      var t = tags[Number(b.getAttribute('data-sc-tag'))];
      return !!(t && t.text === cur);
    });
    var cnt = node.querySelector('[data-sc-phrase-count]');
    if (cnt) cnt.textContent = cur.length + '/' + PHRASE_MAX;
  }

  /* 사진 파일을 폰 안에서만 읽어 캔버스에 (업로드 없음) */
  function readPhoto(file, done) {
    if (!file || typeof FileReader === 'undefined') return;
    var reader = new FileReader();
    reader.onload = function () {
      var img = new Image();
      img.onload = function () { done(img); };
      img.onerror = function () { done(null); };
      img.src = String(reader.result || '');
    };
    reader.onerror = function () { done(null); };
    reader.readAsDataURL(file);
  }

  /* 2026-12-21 12:00 점검 — 미리보기 sticky 무대.
   * 시트 본문(.sheet__body)을 내려 미리보기가 상단에 붙었을 때만 is-stuck 을 켜서
   * 미리보기를 조금 줄이고 아래 옵션 자리를 남깁니다(모바일·데스크톱 공통).
   * sticky 는 스크롤 컨테이너의 내용 상자(패딩 안쪽) 에 붙으므로 본문 padding-top 을 더해 판정합니다. */
  function syncSticky(node) {
    if (!node) return;
    var body = node.querySelector('.sheet__body');
    var stage = node.querySelector('[data-sc-stage]');
    if (!body || !stage) return;
    var br = body.getBoundingClientRect ? body.getBoundingClientRect() : null;
    var sr = stage.getBoundingClientRect ? stage.getBoundingClientRect() : null;
    var cs = (typeof getComputedStyle === 'function') ? getComputedStyle(body) : null;
    var padTop = cs ? (parseFloat(cs.paddingTop) || 0) : 0;
    var stuck = !!(br && sr && body.scrollTop > 4 && sr.top <= br.top + padTop + 1);
    if (stage.classList) stage.classList.toggle('is-stuck', stuck);
  }

  function open(ctx, opts) {
    if (!BM.ui || !BM.ui.openSheet) return null;
    ui = initialState(ctx, opts);
    if (!hasCanvas()) return null;
    /* bm-v1.152.0 — 시트를 닫으면 버스트 영상 재생도 함께 멈춥니다(배터리·녹화 정리) */
    if (BM.ui.onSheetClose && BM.sharevideo && BM.sharevideo.stop) {
      BM.ui.onSheetClose(function () { BM.sharevideo.stop(); });
    }
    var wrap = BM.ui.openSheet({
      title: '인스타 공유 카드',
      body: sheetBody(ctx),
      onMount: function (node) {
        if (ui.video) mountVideo();
        paintPreview(node, ctx);
        paintBgThumbs(node);
        syncSticky(node);
        node.addEventListener('scroll', function () { syncSticky(node); }, true);

        /* 기본 배경 사진 — 시트를 열 때 한 번 받아 두고, 도착하면 카드·썸네일을
         * 다시 그립니다(그 전까지는 같은 느낌의 캔버스 그림이 보입니다). */
        onBgLoad(function () {
          if (node.isConnected === false) return;
          paintPreview(node, ctx);
          paintBgThumbs(node);
        });
        preloadBgs();

        /* 미리보기 사진 끌기 — 손가락·마우스로 구도 옮기기 (bm-v1.66.0)
         * 시트 본문을 다시 그릴 때마다 캔버스가 새로 생기므로, 시트(node)에 걸어 둡니다. */
        var drag = null, rafId = 0;
        function scheduleRepaint() {
          if (typeof requestAnimationFrame !== 'function') { paintPreview(node, ctx); return; }
          if (rafId) return;
          rafId = requestAnimationFrame(function () { rafId = 0; paintPreview(node, ctx); });
        }
        node.addEventListener('pointerdown', function (ev) {
          var cv = ev.target && ev.target.closest ? ev.target.closest('.sc__canvas') : null;
          if (!cv || !ui.photo || ui.design === 'sticker') return;
          if (ev.button && ev.button !== 0) return;
          if (ev.preventDefault) ev.preventDefault();
          drag = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, cv: cv };
          cv.classList.add('is-grabbing');
          try { node.setPointerCapture(ev.pointerId); } catch (e) { /* 무시 */ }
        });
        node.addEventListener('pointermove', function (ev) {
          if (!drag || ev.pointerId !== drag.id) return;
          if (ev.preventDefault) ev.preventDefault();
          var r = movePhotoBy(drag.cv, specOf(ctx), ev.clientX - drag.x, ev.clientY - drag.y);
          drag.x = ev.clientX; drag.y = ev.clientY;
          if (!r) return;
          ui.photoX = r.x; ui.photoY = r.y;
          if (r.moved) scheduleRepaint();
        });
        function endDrag(ev) {
          if (!drag || (ev && ev.pointerId !== drag.id)) return;
          if (drag.cv) drag.cv.classList.remove('is-grabbing');
          try { node.releasePointerCapture(drag.id); } catch (e) { /* 무시 */ }
          drag = null;
        }
        node.addEventListener('pointerup', endDrag);
        node.addEventListener('pointercancel', endDrag);
        node.addEventListener('pointerleave', endDrag);

        function repaint() { paintPreview(node, ctx); }

        /* bm-v1.152.0 — 🎬 버스트 영상 패널을 붙이고 재생을 시작합니다 */
        function mountVideo() {
          if (!ui || !ui.video || !BM.sharevideo) return;
          var vc = node.querySelector('.sc__vcanvas');
          if (!vc) return;
          BM.sharevideo.mount(vc, specOf(ctx), { node: node });
        }

        /* 대회 프레임을 열거나 모드를 바꾼 뒤 — 시트 안쪽만 다시 그립니다 */
        function refresh() {
          var body = node.querySelector('.sheet__body');
          if (body) body.innerHTML = sheetBody(ctx);
          if (ui.video) { mountVideo(); return; }
          if (BM.sharevideo && BM.sharevideo.stop) BM.sharevideo.stop();
          paintPreview(node, ctx);
          paintBgThumbs(node);
          syncSticky(node);
        }

        node.addEventListener('click', function (ev) {
          /* bm-v1.152.0 — 🎬 버스트 영상: 시트 안에서 바로 재생 · 저장 */
          if (ev.target.closest('[data-sc-video]')) {
            ev.preventDefault();
            ui.video = true;
            BM.ui.haptic(8);
            refresh();
            return;
          }
          if (ev.target.closest('[data-sc-vcardback]')) {
            ev.preventDefault();
            ui.video = false;
            if (BM.sharevideo && BM.sharevideo.stop) BM.sharevideo.stop();
            BM.ui.haptic(6);
            refresh();
            return;
          }
          if (ev.target.closest('[data-sc-vreplay]')) {
            ev.preventDefault();
            BM.ui.haptic(6);
            if (BM.sharevideo && BM.sharevideo.replay) BM.sharevideo.replay();
            return;
          }
          if (ev.target.closest('[data-sc-vsave]')) {
            ev.preventDefault();
            var vbtn = ev.target.closest('[data-sc-vsave]');
            if (vbtn.dataset.busy === '1') return;
            BM.sharevideo.saveVideo(node, specOf(ctx), vbtn);
            return;
          }
          /* bm-v1.80.0 — 스매시 임팩트 카드 켜기/끄기 */
          if (ev.target.closest('[data-sc-smash]')) {
            ev.preventDefault();
            if (ui.design === SMASH_DESIGN) ui.design = presetDesignId(readPrefs().design);
            else ui.design = SMASH_DESIGN;
            BM.ui.haptic(8);
            refresh();
            return;
          }
          if (ev.target.closest('[data-sc-rackettoggle]')) {
            ev.preventDefault();
            ui.racket = (ui.racket === false);
            BM.ui.haptic(6);
            syncLook(node);
            writePrefs({ racket: ui.racket });
            repaint();
            return;
          }
          if (ev.target.closest('[data-sc-codetoggle]')) {
            ev.preventDefault();
            ui.code = (ui.code === false);
            BM.ui.haptic(6);
            syncLook(node);
            writePrefs({ code: ui.code });
            repaint();
            return;
          }
          /* 대회 인증 카드 프레임 (bm-v1.64.0) */
          var fr = ev.target.closest('[data-sc-frame]');
          if (fr) {
            ev.preventDefault();
            var fid = frameOptionById(fr.getAttribute('data-sc-frame')).id;
            if (!ownsFrame(ctx, fid)) { unlockFrame(ctx, fid, function () { ui.frame = 'champ'; writePrefs({ frame: ui.frame }); refresh(); }); return; }
            ui.frame = fid;
            Array.prototype.forEach.call(node.querySelectorAll('[data-sc-frame]'), function (b) {
              var on = frameOptionById(b.getAttribute('data-sc-frame')).id === ui.frame;
              b.classList.toggle('is-on', on);
              b.setAttribute('aria-pressed', on ? 'true' : 'false');
            });
            BM.ui.haptic(6);
            writePrefs({ frame: ui.frame });
            repaint();
            return;
          }
          /* bm-v1.186.0 — 내 문구 여러 개: 추가 · 삭제 · 줄마다 크기 4단 */
          if (ev.target.closest('[data-sc-lineadd]')) {
            ev.preventDefault();
            ui.lines = (ui.lines || []).slice();
            if (ui.lines.length + 1 < MAX_LINES) {
              ui.lines.push({ text: '', size: DEFAULT_LINE_SIZE });
              writePrefs({ lines: ui.lines });
            }
            BM.ui.haptic(8);
            syncLines(node);
            repaint();
            return;
          }
          var delLine = ev.target.closest('[data-sc-linedel]');
          if (delLine) {
            ev.preventDefault();
            var dli = Number(delLine.getAttribute('data-sc-linedel'));
            ui.lines = (ui.lines || []).slice();
            if (isNaN(dli) === false) ui.lines.splice(dli, 1);
            writePrefs({ lines: ui.lines });
            BM.ui.haptic(10);
            syncLines(node);
            repaint();
            return;
          }
          var sizeBtn = ev.target.closest('[data-sc-linesize]');
          if (sizeBtn) {
            ev.preventDefault();
            var szi = Number(sizeBtn.getAttribute('data-sc-linesize'));
            var szd = lineSizeById(sizeBtn.getAttribute('data-size')).id;
            if (szi < 0) {
              ui.phraseSize = szd;
              writePrefs({ phraseSize: szd });
            } else {
              ui.lines = (ui.lines || []).slice();
              if (ui.lines[szi]) {
                ui.lines[szi] = { text: ui.lines[szi].text, size: szd };
                writePrefs({ lines: ui.lines });
              }
            }
            BM.ui.haptic(6);
            /* 같은 그룹의 칩 상태만 바꿔 — 입력 포커스를 잃지 않게 */
            var grp = sizeBtn.parentNode;
            if (grp && grp.querySelectorAll) {
              Array.prototype.forEach.call(grp.querySelectorAll('[data-sc-linesize]'), function (b) {
                var onz = lineSizeById(b.getAttribute('data-size')).id === szd;
                b.classList.toggle('is-on', onz);
                b.setAttribute('aria-pressed', onz ? 'true' : 'false');
              });
            }
            repaint();
            return;
          }
          var ph = ev.target.closest('[data-sc-phrase]');
          if (ph) {
            ev.preventDefault();
            var pid = ph.getAttribute('data-sc-phrase');
            var key = ui.mode === 'comp' ? 'phraseComp' : 'phrase';
            var input = phraseInputOf(node);
            var preset = phraseById(pid, ui.mode);
            if (preset) {
              ui[key] = preset.text;
              if (input) input.value = preset.text;
              writePrefs(key === 'phraseComp' ? { phraseComp: ui.phraseComp } : { phrase: ui.phrase });
            } else if (input) {
              /* 직접 쓰기 — 늘 열려 있는 입력칸으로 커서만 옮깁니다 (시트를 다시 그리지 않아
               * 펼쳐 둔 '세부 옵션'과 스크롤이 그대로입니다) */
              input.focus();
              try { input.setSelectionRange(0, input.value.length); } catch (e) { /* 무시 */ }
            }
            BM.ui.haptic(6);
            syncPhraseChips(node, ctx);
            repaint();
            return;
          }
          /* 도발 멘트 · 라이벌 맞춤 도발 · 태그 · 자랑 배지 (bm-v1.67.0) */
          var tn = ev.target.closest('[data-sc-taunt]');
          var rtn = ev.target.closest('[data-sc-rtaunt]');
          var tagb = ev.target.closest('[data-sc-tag]');
          var hlb = ev.target.closest('[data-sc-highlight]');
          if (tn || rtn || tagb || hlb) {
            ev.preventDefault();
            var tkey = ui.mode === 'comp' ? 'phraseComp' : 'phrase';
            var tin = phraseInputOf(node);
            var ttext = '';
            var state0 = ctx.store ? ctx.store.state : {};
            var recs0 = (state0.data && state0.data.records) || [];
            if (tn) { var t0 = tauntById(tn.getAttribute('data-sc-taunt')); ttext = t0 ? t0.text : ''; }
            else if (rtn) ttext = rivalTaunts(recs0, ui.rival || '')[Number(rtn.getAttribute('data-sc-rtaunt'))] || '';
            else if (tagb) { var tc = tagChoices(ctx)[Number(tagb.getAttribute('data-sc-tag'))]; ttext = tc ? tc.text : ''; }
            else {
              var h0 = highlightsOf(recs0, (state0.data && state0.data.stats) || {}, recordById(ctx, ui.recordId), { ymd: U.ymd() })
                .filter(function (x) { return x.id === hlb.getAttribute('data-sc-highlight'); })[0];
              ttext = h0 ? h0.text : '';
            }
            if (ttext) {
              ui[tkey] = ttext;
              if (tin) tin.value = ttext;
              writePrefs(tkey === 'phraseComp' ? { phraseComp: ui.phraseComp } : { phrase: ui.phrase });
            }
            BM.ui.haptic(8);
            syncPhraseChips(node, ctx);
            repaint();
            return;
          }
          /* 숫자 표시 — 숫자를 숨기고 감성만 */
          var nm = ev.target.closest('[data-sc-nums]');
          if (nm) {
            ev.preventDefault();
            ui.nums = numModeById(nm.getAttribute('data-sc-nums')).id;
            BM.ui.haptic(6);
            syncLook(node);
            writePrefs({ nums: ui.nums });
            repaint();
            return;
          }
          if (ev.target.closest('[data-sc-decotoggle]')) {
            ev.preventDefault();
            ui.deco = !ui.deco;
            BM.ui.haptic(6);
            writePrefs({ deco: !!ui.deco });
            /* 칩 구성이 바뀌므로 시트 안쪽만 다시 그립니다 */
            refresh();
            return;
          }
          if (ev.target.closest('[data-sc-badgetoggle]')) {
            ev.preventDefault();
            ui.badge = (ui.badge === false);
            BM.ui.haptic(6);
            syncLook(node);
            writePrefs({ badge: ui.badge });
            repaint();
            return;
          }
          if (ev.target.closest('[data-sc-wintoggle]')) {
            ev.preventDefault();
            ui.win = (ui.win === false);
            BM.ui.haptic(6);
            syncLook(node);
            writePrefs({ win: ui.win });
            repaint();
            return;
          }
          /* 사진 필터 — 자동 감성 · 필름 · 선명 · 흑백 · 원본 */
          var flt = ev.target.closest('[data-sc-filter]');
          if (flt) {
            ev.preventDefault();
            ui.filter = filterById(flt.getAttribute('data-sc-filter')).id;
            Array.prototype.forEach.call(node.querySelectorAll('[data-sc-filter]'), function (b) {
              var on = filterById(b.getAttribute('data-sc-filter')).id === ui.filter;
              b.classList.toggle('is-on', on);
              b.setAttribute('aria-pressed', on ? 'true' : 'false');
            });
            BM.ui.haptic(6);
            writePrefs({ filter: ui.filter });
            repaint();
            return;
          }
          var mode = ev.target.closest('[data-sc-mode]');
          if (mode) {
            ev.preventDefault();
            if (ui.mode === mode.getAttribute('data-sc-mode')) return;
            ui.mode = mode.getAttribute('data-sc-mode');
            /* 12/12 12:00 점검 — 오늘 운동 탭에서 켠 '스매시 임팩트'를 그대로 둔 채 대회 인증으로
             * 오면 대회 입력칸이 가려진 채 스매시 카드가 그려졌습니다. 탭을 옮기면 되돌립니다. */
            if (ui.design === SMASH_DESIGN) ui.design = 'magazine';
            /* bm-v1.152.0 — 모드를 바꾸면 카드 화면으로 돌아갑니다(영상 재생 정지) */
            if (ui.video) {
              ui.video = false;
              if (BM.sharevideo && BM.sharevideo.stop) BM.sharevideo.stop();
            }
            BM.ui.haptic(6);
            /* 시트를 닫았다 열지 않고 안쪽만 다시 그립니다 — 고른 사진·입력값 그대로 */
            var body = node.querySelector('.sheet__body');
            if (body) body.innerHTML = sheetBody(ctx);
            paintPreview(node, ctx);
            paintBgThumbs(node);
            syncSticky(node);
            return;
          }
          var dg = ev.target.closest('[data-sc-design]');
          if (dg) {
            ev.preventDefault();
            ui.design = dg.getAttribute('data-sc-design');
            Array.prototype.forEach.call(node.querySelectorAll('[data-sc-design]'), function (b) {
              var on = b.getAttribute('data-sc-design') === ui.design;
              b.classList.toggle('is-on', on);
              b.setAttribute('aria-pressed', on ? 'true' : 'false');
            });
            BM.ui.haptic(6);
            syncControls(node);
            writePrefs({ design: ui.design });
            repaint();
            return;
          }
          /* 스티커 글씨 색 3종 (bm-v1.73.0) */
          var ik = ev.target.closest('[data-sc-ink]');
          if (ik) {
            ev.preventDefault();
            ui.ink = inkById(ik.getAttribute('data-sc-ink')).id;
            BM.ui.haptic(6);
            syncInk(node);
            writePrefs({ ink: ui.ink });
            repaint();
            return;
          }
          var rt = ev.target.closest('[data-sc-ratio]');
          if (rt) {
            ev.preventDefault();
            ui.ratio = rt.getAttribute('data-sc-ratio');
            Array.prototype.forEach.call(node.querySelectorAll('[data-sc-ratio]'), function (b) {
              var on = b.getAttribute('data-sc-ratio') === ui.ratio;
              b.classList.toggle('is-on', on);
              b.setAttribute('aria-pressed', on ? 'true' : 'false');
            });
            BM.ui.haptic(6);
            syncControls(node);
            writePrefs({ ratio: ui.ratio });
            repaint();
            return;
          }
          /* 글씨 위치 3단 — 아래 · 가운데 · 위 (bm-v1.66.0) */
          var tp = ev.target.closest('[data-sc-textpos]');
          if (tp) {
            ev.preventDefault();
            ui.textPos = textPosById(tp.getAttribute('data-sc-textpos')).id;
            BM.ui.haptic(6);
            syncTextPos(node);
            writePrefs({ textPos: ui.textPos });
            repaint();
            return;
          }
          /* 사진 구도 — − · + · 원래대로 (bm-v1.66.0) */
          var zi = ev.target.closest('[data-sc-zoomin]');
          var zo = ev.target.closest('[data-sc-zoomout]');
          if (zi || zo) {
            ev.preventDefault();
            var next = zoomOf(ui.photoZoom) + (zi ? ZOOM_STEP : -ZOOM_STEP);
            ui.photoZoom = Math.round(zoomOf(next) * 100) / 100;
            BM.ui.haptic(6);
            syncControls(node);
            repaint();
            return;
          }
          if (ev.target.closest('[data-sc-zoomreset]')) {
            ev.preventDefault();
            ui.photoX = 0; ui.photoY = 0; ui.photoZoom = ZOOM_MIN;
            BM.ui.haptic(8);
            syncControls(node);
            repaint();
            return;
          }
          /* 기본 감성 배경 4종 — 한 번 누르면 그 배경으로, 다시 누르면 사진 없이(색 바탕)로 */
          var bgb = ev.target.closest('[data-sc-bg]');
          if (bgb) {
            ev.preventDefault();
            var bid = bgb.getAttribute('data-sc-bg');
            ui.bg = (!ui.photo && ui.bg === bid) ? '' : bid;
            if (ui.bg) ui.photo = null;   /* 기본 배경을 고르면 내 사진보다 먼저 보입니다 */
            BM.ui.haptic(6);
            syncControls(node);
            writePrefs({ bg: ui.bg });
            repaint();
            return;
          }
          if (ev.target.closest('[data-sc-photoclear]')) {
            ev.preventDefault();
            ui.photo = null;
            ui.photoX = 0; ui.photoY = 0; ui.photoZoom = ZOOM_MIN;   /* 구도도 기본값으로 */
            BM.ui.haptic(6);
            syncControls(node);
            repaint();
            return;
          }
          var sd = ev.target.closest('[data-sc-shade]');
          if (sd) {
            ev.preventDefault();
            ui.shade = sd.getAttribute('data-sc-shade');
            Array.prototype.forEach.call(node.querySelectorAll('[data-sc-shade]'), function (b) {
              var on = b.getAttribute('data-sc-shade') === ui.shade;
              b.classList.toggle('is-on', on);
              b.setAttribute('aria-pressed', on ? 'true' : 'false');
            });
            BM.ui.haptic(6);
            writePrefs({ shade: ui.shade });
            repaint();
            return;
          }
          var pal = ev.target.closest('[data-sc-pal]');
          if (pal) {
            ev.preventDefault();
            ui.palette = pal.getAttribute('data-sc-pal');
            Array.prototype.forEach.call(node.querySelectorAll('[data-sc-pal]'), function (b) {
              var on = b.getAttribute('data-sc-pal') === ui.palette;
              b.classList.toggle('is-on', on);
              b.setAttribute('aria-pressed', on ? 'true' : 'false');
            });
            BM.ui.haptic(6);
            writePrefs({ palette: ui.palette });
            repaint();
            return;
          }
          var chip = ev.target.closest('[data-sc-result]');
          if (chip) {
            ev.preventDefault();
            ui.result = chip.getAttribute('data-sc-result');
            Array.prototype.forEach.call(node.querySelectorAll('[data-sc-result]'), function (b) {
              var on = b.getAttribute('data-sc-result') === ui.result;
              b.classList.toggle('is-on', on);
              b.setAttribute('aria-pressed', on ? 'true' : 'false');
            });
            BM.ui.haptic(6);
            repaint();
            return;
          }
          if (ev.target.closest('[data-sc-save]')) {
            ev.preventDefault();
            var btn = ev.target.closest('[data-sc-save]');
            if (btn.dataset.busy === '1' || btn.disabled) return;
            btn.dataset.busy = '1';
            var canvas = node.querySelector('.sc__canvas');
            /* bm-v1.170.0 (Day 22) — 누르자마자 잠그고 '저장 중…'을 먼저 그립니다.
             *  · canvas.toBlob·공유창은 1초 넘게 걸릴 수 있어, 그동안 먹통으로 보이지 않게 합니다.
             *  · 성공·실패·예외 어느 쪽이든 finally(release)에서 단추와 원래 문구를 되돌립니다.
             *  · 웹뷰가 toBlob 콜백을 끝내 주지 않아도 15초 뒤 단추만 풀리는 안전장치를 둡니다. */
            var saveLabelEl = btn.querySelector('span');
            var saveLabel0 = saveLabelEl ? saveLabelEl.textContent : '';
            btn.disabled = true;
            btn.setAttribute('aria-busy', 'true');
            if (saveLabelEl) saveLabelEl.textContent = '저장 중…';
            var released = false;
            var watchdog = null;
            var release = function () {
              if (released) return;
              released = true;
              if (watchdog && typeof clearTimeout === 'function') clearTimeout(watchdog);
              btn.dataset.busy = '0';
              if (btn.isConnected === false) return;   /* 이미 다른 시트로 바뀌었으면 그대로 */
              btn.disabled = false;
              btn.removeAttribute('aria-busy');
              if (saveLabelEl && saveLabelEl.isConnected !== false) saveLabelEl.textContent = saveLabel0;
            };
            if (typeof setTimeout === 'function') watchdog = setTimeout(release, 15000);
            paintPreview(node, ctx);
            /* 배경 사진이 아직 안 왔으면 저장 직전에 잠깐 기다립니다(PNG에 fallback이
             * 찍히지 않게). 오프라인·실패면 기다리지 않고 그대로 저장합니다. */
            whenBgsReady(function () {
              paintPreview(node, ctx);
              Promise.resolve()
                .then(function () {
                  return saveOrShare(canvas, { name: filename(ui.mode, U.ymd().replace(/-/g, '')), mode: ui.mode });
                })
                .then(function (res) {
                  if (res && res.ok) {
                    BM.ui.haptic(12);
                    BM.ui.toast(res.shared ? '공유 창을 열었어요' : '카드를 저장했어요');
                  } else if (!(res && res.canceled)) {
                    /* bm-v1.154.0 (Day 19) — 조용한 실패 금지: 어떻게 다시 하면 되는지 함께 */
                    BM.ui.toast(res && res.reason === 'no_canvas'
                      ? '이 화면에서는 저장이 안 돼요 · 폰 브라우저에서 다시 시도해 주세요'
                      : '카드를 저장하지 못했어요 · 잠시 뒤 저장을 다시 눌러 주세요', 'error');
                  }
                })
                .catch(function () {
                  /* bm-v1.170.0 (Day 22) — 예상 밖 예외에도 단추는 반드시 풀립니다 */
                  BM.ui.toast('카드를 저장하지 못했어요 · 잠시 뒤 저장을 다시 눌러 주세요', 'error');
                })
                .then(release, release);
            });
            return;
          }
        });

        node.addEventListener('input', function (ev) {
          /* 영상 화면의 일지 고르기 — 'change'에서 한 번만 처리합니다 */
          if (ev.target.closest('[data-sc-vrecord]')) return;
          /* 사진 확대 슬라이더 — 끄는 동안 바로 따라 그립니다 */
          var zr = ev.target.closest('[data-sc-zoom]');
          if (zr) {
            ui.photoZoom = zoomOf(zr.value);
            var zl = node.querySelector('[data-sc-zoomlbl]');
            if (zl) zl.textContent = zoomLabel(ui.photoZoom);
            repaint();
            return;
          }
          var f = ev.target.closest('[data-sc-field]');
          /* bm-v1.186.0 — 내 문구 줄 입력을 그대로 반영 (글자에는 손대지 않음) */
          var lineIn = ev.target.closest('[data-sc-line]');
          if (lineIn) {
            var lii = Number(lineIn.getAttribute('data-sc-line'));
            ui.lines = (ui.lines || []).slice();
            if (ui.lines[lii]) {
              ui.lines[lii] = { text: lineIn.value, size: ui.lines[lii].size };
            }
            repaint();
            return;
          }
          if (!f) return;
          var name = f.getAttribute('data-sc-field');
          ui[name] = f.value;
          if (name === 'recordId') {
            var rec = recordById(ctx, f.value);
            if (rec) { ui.recordId = f.value; }
          }
          if (name === 'phrase' || name === 'phraseComp') {
            syncPhraseChips(node, ctx);
            writePrefs(name === 'phraseComp' ? { phraseComp: phraseText(f.value) } : { phrase: phraseText(f.value) });
          }
          repaint();
        });

        node.addEventListener('change', function (ev) {
          /* bm-v1.153.0 — 버스트 영상 화면에서 일지를 바꾸면 그 기록으로 영상을 다시 만듭니다 */
          var vsel = ev.target.closest('[data-sc-vrecord]');
          if (vsel) {
            var vid = vsel.value;
            if (String(ui.recordId || '') === String(vid)) return;
            ui.recordId = vid;
            if (BM.ui && BM.ui.haptic) BM.ui.haptic(8);
            refresh();
            return;
          }
          /* bm-v1.186.0 — 내 문구 줄은 입력을 마칠 때 기기에 저장 */
          if (ev.target.closest('[data-sc-line]')) {
            writePrefs({ lines: ui.lines || [] });
            return;
          }
          /* 파트너·라이벌 이름이 정해지면 전적·맞춤 도발 칩을 새로 만듭니다 */
          var nf = ev.target.closest('[data-sc-field]');
          var nname = nf ? nf.getAttribute('data-sc-field') : '';
          if (nname === 'rival' || nname === 'partner' || nname === 'compPartner') {
            refresh();
            return;
          }
          var file = ev.target.closest('[data-sc-photo]');
          if (!file || !file.files || !file.files[0]) return;
          var input = file;
          readPhoto(input.files[0], function (img) {
            if (!img) { BM.ui.toast('사진을 읽지 못했어요', 'error'); return; }
            ui.photo = img;
            ui.bg = '';          /* 내 사진이 기본 배경보다 먼저 */
            /* 사진을 바꾸면 구도(위치·확대)는 가운데 · 1.0배로 돌아갑니다 */
            ui.photoX = 0; ui.photoY = 0; ui.photoZoom = ZOOM_MIN;
            writePrefs({ bg: '' });
            syncControls(node);
            repaint();
            BM.ui.haptic(10);
          });
        });
      }
    });
    return wrap;
  }

  BM.sharecard = {
    W: W, H: H, MODES: MODES, RESULTS: RESULTS,
    DESIGNS: DESIGNS, RATIOS: RATIOS, SHADES: SHADES, PALETTES: PALETTES, BGS: BGS,
    PHOTO_FILTERS: PHOTO_FILTERS, filterById: filterById,
    MEDALS: MEDALS, medalOf: medalOf, medalPalette: medalPalette,
    TAUNTS: TAUNTS, tauntById: tauntById, isTauntPhrase: isTauntPhrase, TAUNT_MAX: TAUNT_MAX,
    NUM_MODES: NUM_MODES, numModeById: numModeById,
    highlightsOf: highlightsOf, monthMinutes: monthMinutes, recordTally: recordTally,
    duoLine: duoLine, rivalTagLine: rivalTagLine, rivalStreak: rivalStreak, rivalTaunts: rivalTaunts,
    paintGlass: paintGlass, paintMood: paintMood, paintStickerMood: paintStickerMood,
    paintReceipt: paintReceipt, receiptRows: receiptRows, barcodeBars: barcodeBars,
    paintMagazine: paintMagazine, dashLine: dashLine,
    /* bm-v1.113.0 — 필름 캡션 자리(구분선이 스탯 줄을 가로지르지 않는지 테스트) */
    filmCaption: filmCaption, paintFilm: paintFilm, paintSticker: paintSticker, paintSmash: paintSmash,
    /* bm-v1.112.0 — '내 3D 라켓 함께 담기': 카드 시트와 일지 저장 스트립이 같은 설정을 씁니다 */
    paintRacketTag: paintRacketTag, racketTagOf: racketTagOf, racketTagBox: racketTagBox,
    /* bm-v1.186.0 — 내 문구 여러 개 · 크기 4단 · 스매시 배치(카드와 영상이 함께 씀) */
    LINE_SIZES: LINE_SIZES, MAX_LINES: MAX_LINES, DEFAULT_LINE_SIZE: DEFAULT_LINE_SIZE,
    lineSizeById: lineSizeById, sizeK: sizeK, linesOf: linesOf, lineListOf: lineListOf,
    smashPhrases: smashPhrases, smashLayout: smashLayout, paintSmashItem: paintSmashItem,
    paintSmashBackdrop: paintSmashBackdrop, paintSmashBand: paintSmashBand, paintSmashHero: paintSmashHero,
    racketOn: function () {
      /* bm-v1.112.0 — 이번 실행에서 한 번이라도 켜고 꼈으면 그 값을 먼저 신뢰합니다
       * (localStorage 를 못 쓰는 화면·미리보기에서도 토글이 바로 반영되게) */
      if (racketPref != null) return racketPref;
      return readPrefs().racket !== false;
    },
    setRacketOn: function (on) {
      var v = on !== false;
      racketPref = v;
      writePrefs({ racket: v });
      if (ui) ui.racket = v;
      return v;
    },
    preloadBgs: preloadBgs, onBgLoad: onBgLoad, bgImageOf: bgImageOf, whenBgsReady: whenBgsReady,
    _setBgImage: function (id, img) { BG_IMAGES[id] = img; },
    _clearBgImages: function () { BG_IMAGES = {}; BG_LOADING = {}; },
    presetDesignId: presetDesignId, LEGACY_DESIGNS: LEGACY_DESIGNS,
    /* bm-v1.123.0 — 일지 선택 목록 한 줄(날짜 + 짧은 요약) */
    logPickHead: logPickHead, logPickTexts: logPickTexts,
    paintMedalImpact: paintMedalImpact, paintHighlightBadge: paintHighlightBadge, paintWinStamp: paintWinStamp,
    paintPhotoTone: paintPhotoTone, drawPhotoBox: drawPhotoBox,
    FRAMES: FRAMES, frameOptionById: frameOptionById, ownsFrame: ownsFrame,
    unlockFrame: unlockFrame, paintChampFrame: paintChampFrame,
    PHRASES: PHRASES, PHRASES_COMP: PHRASES_COMP, PHRASE_MAX: PHRASE_MAX, DEFAULT_PHRASE: DEFAULT_PHRASE,
    DEFAULT_PHRASE_COMP: DEFAULT_PHRASE_COMP, phrasesFor: phrasesFor, defaultPhraseFor: defaultPhraseFor,
    numsHintText: numsHintText, numsNoteText: numsNoteText, designNoteText: designNoteText,
    designById: designById, ratioById: ratioById, shadeById: shadeById, paletteById: paletteById,
    bgById: bgById, bgOf: bgOf, paintBg: paintBg,
    phraseById: phraseById, phraseText: phraseText, isPresetPhrase: isPresetPhrase,
    dimsOf: dimsOf,
    TEXT_POS: TEXT_POS, textPosById: textPosById,
    /* bm-v1.73.0 — 스티커 글씨 색 3종 */
    STICKER_INKS: STICKER_INKS, inkById: inkById,
    ZOOM_MIN: ZOOM_MIN, ZOOM_MAX: ZOOM_MAX, ZOOM_STEP: ZOOM_STEP,
    zoomOf: zoomOf, zoomLabel: zoomLabel,
    photoViewOf: photoViewOf, coverBox: coverBox, photoFrameOf: photoFrameOf, movePhotoBy: movePhotoBy,
    open: open,
    draw: draw,
    saveOrShare: saveOrShare,
    download: download,
    todayBigs: todayBigs,
    todaySub: todaySub,
    scoreLine: scoreLine,
    compModel: compModel,
    compSub: compSub,
    dateLine: dateLine,
    filename: filename,
    summaryOf: summaryOf,
    _specOf: specOf,
    _sheetBody: sheetBody,
    _setState: function (o) { ui = o; },
    _state: function () { return ui; },
    _writePrefs: writePrefs,
    _readPrefs: readPrefs,
    _initialState: initialState
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
