/* ============================================================
 * test/ux1226-1600.test.js — bm-v1.231.0 (2026-12-27 01:40 · 배드민턴 AI 신규 2종)
 *
 *   ① 배드민턴 AI › '허리·요추 과부하 보호 · 코어 안정화 & 회전 지구력'
 *      (LUMBAR_CORE_LOAD / lumbarCoreGuide)
 *      · 3단계: 급성 완화 → 코어 안정화·회전 균형 → 코트 복귀
 *      · 주 3회 40분 코어 안정화 + 스트레칭 병행(총 6주) 기준
 *      · 좌·우 측면 플랭크·굴곡-회전 지구력 비대칭 체크(약한 쪽 1세트 더)
 *      · 예측 가능한 멀티피드만으로는 경기 때 허리 하중을 대비할 수 없음 →
 *        복귀 단계에서 불규칙(랜덤) 피딩 30% → 50% → 70% 점진 도입
 *      · 빨간불(다리 저림·방사통·수면 중 통증·전방 굴곡 시 급성 악화) → 즉시 중단·병원 진료
 *      · prevent(기본) / detail(허리·요통·요추·허리통증·디스크·골반·척추·등허리 키워드) /
 *        load(점프·스매시·과신전 고부하·편측 회전 불균형 신호) / pain(통증 — 급성 완화, guarded) /
 *        acute(빨간불 — 오늘 훈련 중단·병원 진료, guarded) · 컨디션 4 이하 가드(강도 60%)
 *      · 근거: Satra & Bhurke 2025 IOSR-JSPE (DOI 10.9790/6737-1205010612) ·
 *        Smith, Jessop, Grimes & Baczala 2023 Int J Racket Sports Sci (DOI 10.30827/ijrss.33234) ·
 *        Shaharudin, Che Muhamed & Yusof 2025 Res Sports Med (DOI 10.1080/15438627.2025.2596737) ·
 *        Feng & Wang 2023 Rev Bras Med Esporte (DOI 10.1590/1517-8692202329012022_0255 · SciELO PCH35GrCYHVnLZzmzMbgrZq)
 *   ② 배드민턴 AI › '상대 시선·타구음 예측 & 반응 속도'
 *      (GAZE_ANTICIPATION / gazeAnticipationGuide)
 *      · 플레이 암(어깨·팔꿈치·손목) + 라켓각 고정 주시(임팩트 100~200ms 전 단서)
 *      · 타구음(청각 단서) 병행 — 반응은 약 0.3초 느리지만 방향·코스 판별 정확도를 높이는 보조 단서
 *      · 급수 3단계(초심~D조 / C조~B조 / A조~자강·선수부) + 짧은 오클루전·랜덤 피딩 드릴
 *      · 약점·메모·훈련계획에 반응·예측·시선·타이밍·늦음·페인트·속음·리시브·서브·눈·타구음·스타트 →
 *        weak/note/plan, 없어도 base 기본 접힘 카드 · 컨디션 4 이하·관절 통증 가드(강도 60%)
 *      · 근거: Alder, Ford, Causer & Williams 2014 Hum Mov Sci (DOI 10.1016/j.humov.2014.07.002, PMID 25222127) ·
 *        Lan, Shi, Gao, Zhou & Yang 2026 Behav Sci (DOI 10.3390/bs16071203) ·
 *        Robertson, De Waelle, Deconinck & Lenoir 2021 Int J Sports Sci Coach (DOI 10.1177/17479541211046910) ·
 *        Abernethy & Russell 1987 J Sport Psychol (DOI 10.1123/jsp.9.4.326)
 *   ③ 화면 — 두 카드가 복식 로테이션 바로 뒤에 기본 접힘으로 서고, 제목 동작·드릴 수 = 실제 카드 수
 *   ④ 진단 — prevent·base 기본 카드는 진단 줄을 늘리지 않고 카드로만, 키워드·통증·급성·가드는 진단 줄
 *   ⑤ 보존 — bm-v1.229.0 Day 37 비간섭 토스트·바이올렛 크레스트 109품목 · bm-v1.228.0 AI 2종 그대로
 *   ⑥ 근거·안전 — DOI·PMID 명시, 실존 선수 이름·시트 ID 없음, 화면에 통계 기호·전문용어 없음
 *   ⑦ 버전 — sw bm-v1.231.0 · app/push v1.231.0 · 3D REV 1.231.0 · styles.css?v=20261227-2 ·
 *      TWA 1.231.0(227) · README · 테스트 목록 · verify-v1230.py
 *
 *   실행: node test/run.js
 * ============================================================ */
(function (root) {
  'use strict';
  var BM = root.BM;
  var U = BM.util;
  var AI = BM.ai;
  var t = BM.test, test = t.test, eq = t.eq, ok = t.ok, includes = t.includes, excludes = t.excludes;

  var hasNode = false;
  try { hasNode = typeof require === 'function' && typeof root.__REPO_ROOT__ === 'string'; } catch (e) { hasNode = false; }

  function readRoot(file) {
    var fs = require('fs'), path = require('path');
    return fs.readFileSync(path.join(root.__REPO_ROOT__, file), 'utf8');
  }
  function exists(file) {
    var fs = require('fs'), path = require('path');
    return fs.existsSync(path.join(root.__REPO_ROOT__, file));
  }
  function plain(html) { return String(html).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' '); }

  var TODAY = U.ymd();
  function analyze(draft, opts) {
    var o = opts || {};
    var d = Object.assign({ date: TODAY, note: '', weakness: [], pain: [], done: [] }, draft || {});
    return AI.analyze({
      draft: d, records: o.records || [], level: o.level || 'C조',
      discipline: o.discipline || '단식', nick: '나래'
    });
  }
  function logState(an, draft, opts) {
    var o = opts || {};
    return {
      ready: true, mode: 'local',
      me: { key: 'u_1226_me', nick: '나래', level: o.level || 'C조',
        discipline: o.discipline || '단식', theme: { theme: 'th_def' } },
      rows: [],
      data: { records: o.records || [], idx: {}, hearts: { balance: 0 } },
      drafts: { log: Object.assign({ date: TODAY, cond: 6, intensity: 6, minutes: 60,
        done: [], pain: [], weakness: [], note: '' }, draft || {}) },
      ui: { tab: 'log' },
      analysis: an, stats: {}
    };
  }
  function detailSummary(html) {
    var at = html.indexOf('data-fold="ai-detail"');
    if (at < 0) return '';
    var m = html.slice(at, at + 2400).match(/<small>([\s\S]*?)<\/small>/);
    return m ? plain(m[1]) : '';
  }
  function cardCount(html) {
    return (html.match(/<div class="planbox mt8" data-(?:pause|smash-point|landing|pushoff|serve-return|deception|backhand|split-step|lunge|rotation|net-grip|drive-backhand|backhand-elbow|serve-third-shot|ankle-balance|drop-clear|knee-patellar|smash-defense|hip-groin|hamstring|serve-return-press|elbow-lateral|net-play-transition|wrist-tfcc|drop-shot-disguise|plantar-fascia|doubles-rotation|lumbar-core|gaze-anticipation)=/g) || []).length;
  }
  function guideEntry(extra) {
    return Object.assign({ weakness: [], note: '', plan: '', done: [], cond: 7, intensity: 5, minutes: 60, pain: [], todayPains: [] }, extra || {});
  }
  function allText(g) {
    return [g.line, (g.cue || []).join(' '), g.reason, g.advice, g.brief, g.note, g.guardLine,
      (g.steps || []).map(function (s) { return s.name + ' ' + s.how; }).join(' '),
      (g.drills || []).map(function (s) { return s.name + ' ' + s.how; }).join(' ')].join(' ');
  }

  /* =========================================================
   * 0. 배선
   * ========================================================= */

  test('12-26 16시 배선: ai.js 가 두 가이드를 내보내고 화면이 카드로 부른다', function () {
    eq(typeof AI.lumbarCoreGuide, 'function', 'lumbarCoreGuide');
    eq(typeof AI.gazeAnticipationGuide, 'function', 'gazeAnticipationGuide');
    ok(!!AI.LUMBAR_CORE_LOAD && !!AI.LUMBAR_CORE_LOAD_STATS, 'LUMBAR_CORE_LOAD 상수·stats');
    ok(!!AI.GAZE_ANTICIPATION && !!AI.GAZE_ANTICIPATION_STATS, 'GAZE_ANTICIPATION 상수·stats');
    eq(typeof AI.lumbarCoreTierOf, 'function', 'lumbarCoreTierOf');
    eq(typeof AI.gazeAnticipationTierOf, 'function', 'gazeAnticipationTierOf');
    if (!hasNode) return;
    var view = readRoot('js/views/log.js');
    includes(view, "addCard('허리·코어', lumbarCoreBlock(", '카드 목록에 허리·코어');
    includes(view, "addCard('시선·타구음 예측', gazeAnticipationBlock(", '카드 목록에 시선·타구음 예측');
    includes(view, 'data-fold="lumbar-core"', '허리·코어 접기');
    includes(view, 'data-fold="gaze-anticipation"', '시선·타구음 예측 접기');
    includes(view, 'an.lumbarCore', '분석 결과에서 허리·코어 카드를 읽는다');
    includes(view, 'an.gazeAnticipation', '분석 결과에서 시선·타구음 예측 카드를 읽는다');
    var ai = readRoot('js/ai.js');
    includes(ai, 'var lumbarCore = lumbarCoreGuide(', 'analyze 가 허리·코어를 계산');
    includes(ai, 'var gazeAnticipation = gazeAnticipationGuide(', 'analyze 가 시선·타구음 예측을 계산');
    includes(ai, 'lumbarCore: lumbarCore', '결과에 담는다(허리·코어)');
    includes(ai, 'gazeAnticipation: gazeAnticipation', '결과에 담는다(시선·타구음 예측)');
    includes(readRoot('test/run.js'), 'test/ux1226-1600.test.js', '이 시험이 실행 목록에 있다');
  });

  /* =========================================================
   * 1. 허리·요추 과부하 보호 · 코어 안정화 & 회전 지구력
   * ========================================================= */

  test('허리·코어: 일반 상태는 prevent 3단계 — 급성 완화 → 코어 안정화·회전 균형 → 코트 복귀', function () {
    var g = AI.lumbarCoreGuide(guideEntry({ weakness: ['드라이브'], note: '가벼운 스트록', done: ['코어'] }), 'C조');
    eq(g.on, true, '일반 상태에도 켜짐');
    eq(g.level, 'prevent', 'prevent 단계');
    eq(g.guarded, false, '가드 아님');
    eq(g.minutes, 40, '주 3회 40분 기준');
    eq(g.tier, 'mid', 'C조 = mid');
    eq(g.tierLabel, 'C~B조', '급수 라벨');
    eq(g.steps.length, 3, '3단계');
    eq(g.title, '허리·요추 과부하 보호 · 코어 안정화 & 회전 지구력', '제목');
    eq(g.label, '3단계 코어 안정화 · 주 3회 40분(6주)', '이름표');
    eq(g.why.length, 0, 'prevent 이유 없음');
    eq(g.perWeekLabel, '주 3회 × 40분 코어 안정화 + 스트레칭 (총 6주)', '주간 라벨');
    var names = g.steps.map(function (s) { return s.name; }).join(' ');
    includes(names, '1단계 급성 완화', '1단계 급성 완화');
    includes(names, '2단계 코어 안정화·회전 균형', '2단계 코어 안정화·회전 균형');
    includes(names, '3단계 코트 복귀', '3단계 코트 복귀');
    includes(names, '측면 플랭크 30초 × 좌우 3세트', 'C~B조 측면 플랭크');
    includes(names, '굴곡-회전 12회 × 좌우 2세트', 'C~B조 굴곡-회전');
    var hows = g.steps.map(function (s) { return s.how; }).join(' ');
    includes(hows, '주 3회 40분 코어 안정화 + 스트레칭을 6주 병행', '주 3회 40분 6주');
    includes(hows, '좌·우 측면 플랭크와 좌·우 굴곡-회전 지구력', '좌우 지구력');
    includes(hows, '20% 넘게 차이 나면 그쪽을 1세트 더', '비대칭 20% 체크');
    includes(hows, '일반 코어만 반복하지 말고', '일반 코어만 말라');
    includes(names + ' ' + hows, '불규칙(랜덤) 피딩', '불규칙 랜덤 피딩');
    includes(hows + ' ' + g.cue.join(' '), '30% → 50% → 70%', '랜덤 피딩 30→50→70');
    includes(hows, '예측 가능한 멀티피드만으로는 경기 때 허리 하중을 대비할 수 없습니다', '멀티피드 한계');
    includes(hows, '다리 저림·방사통·수면 중 통증·앞으로 숙일 때 급성 악화', '빨간불 4종');
    includes(hows + ' ' + g.cue.join(' '), '정형외과·재활의학과', '병원 진료');
    var cue = g.cue.join(' ');
    includes(cue, '과신전', 'cue — 과신전');
    includes(cue, '30% → 50% → 70%', 'cue — 랜덤 피딩');
    includes(cue, '빨간불', 'cue — 빨간불');
    includes(cue, '주 3회 40분(6주)', 'cue — 급수');
    includes(g.advice, '3단계 예방', '한 줄 처방');
    includes(g.brief, '허리·코어 예방', '요약');
    var an = analyze({ cond: 7, intensity: 5, minutes: 60, weakness: ['드라이브'], note: '가벼운 스트록', pain: [] });
    eq(an.lumbarCore.level, 'prevent', 'analyze prevent');
    eq(an.insights.map(function (i) { return i.label; }).indexOf('허리·요추 과부하 보호 · 코어 안정화 & 회전 지구력'), -1,
      'prevent 카드는 진단 줄을 늘리지 않는다');
    ok(!an.care.rehab.some(function (s) { return String(s).indexOf('허리·코어 예방') === 0; }), '회복 처방도 늘리지 않는다');
  });

  test('허리·코어: 키워드가 있으면 detail — 허리·요통·요추·허리통증·디스크·골반·척추·등허리', function () {
    ['허리 코어 루틴 알려줘', '요통 관리 루틴', '요추 안정화 운동',
      '디스크 예방 루틴', '골반 안정화 연습', '척추 회전 균형', '등허리 스트레칭'].forEach(function (note) {
      var g = AI.lumbarCoreGuide(guideEntry({ note: note }), 'C조');
      eq(g.on, true, note + ' 켜짐');
      eq(g.level, 'detail', note + ' = detail');
      eq(g.guarded, false, note + ' 가드 아님');
      eq(g.minutes, 40, note + ' 40분');
      eq(g.steps.length, 3, note + ' 3단계');
      includes(g.label, '3단계 상세', note + ' 상세 라벨');
      includes(g.brief, '허리·코어 상세', note + ' 요약');
      includes(g.why.join(' '), '메모', note + ' why 메모');
    });
    var 통증 = AI.lumbarCoreGuide(guideEntry({ note: '허리통증 관리 루틴' }), 'C조');
    eq(통증.on, true, '허리통증 켜짐');
    eq(통증.level, 'pain', '허리통증은 통증 단어라 pain 가드');
    includes(통증.why.join(' '), '메모 ‘허리’', '허리통증 why');
    var w = AI.lumbarCoreGuide(guideEntry({ weakness: ['허리'] }), 'C조');
    eq(w.level, 'detail', '약점 허리 = detail');
    includes(w.why.join(' '), '약점 허리', 'detail 약점 why');
    var p = AI.lumbarCoreGuide(guideEntry({ plan: '요추 코어 안정화 6주' }), 'C조');
    eq(p.level, 'detail', '훈련계획 키워드 = detail');
    includes(p.why.join(' '), '훈련계획', 'detail plan why');
    eq(AI.lumbarCoreGuide(guideEntry({ note: '허리 뻐근함 관리' }), 'C조').level, 'pain', '뻐근 = pain');
  });

  test('허리·코어: 급수 3단계 — 초심~D조 15초·8회 / C~B조 30초·12회 / A조~자강·선수부 45초·15회', function () {
    var low = AI.lumbarCoreGuide(guideEntry({}), '초심');
    eq(low.tier, 'low', '초심 = low');
    eq(low.tierLabel, '초심~D조', '초심~D조 라벨');
    eq(low.minutes, 40, '초심 40분');
    includes(low.steps.map(function (s) { return s.name; }).join(' '), '측면 플랭크 15초 × 좌우 2세트', 'low 측면 플랭크');
    includes(low.steps.map(function (s) { return s.name; }).join(' '), '굴곡-회전 8회 × 좌우 1세트', 'low 굴곡-회전');
    includes(low.steps.map(function (s) { return s.how; }).join(' '), '데드버그 8회 × 2세트', 'low 데드버그');
    eq(AI.lumbarCoreGuide(guideEntry({}), 'D조').tier, 'low', 'D조 = low');
    var mid = AI.lumbarCoreGuide(guideEntry({}), 'B조');
    eq(mid.tier, 'mid', 'B조 = mid');
    eq(mid.tierLabel, 'C~B조', 'C~B조 라벨');
    includes(mid.steps.map(function (s) { return s.name; }).join(' '), '측면 플랭크 30초 × 좌우 3세트', 'mid 측면 플랭크');
    includes(mid.steps.map(function (s) { return s.name; }).join(' '), '굴곡-회전 12회 × 좌우 2세트', 'mid 굴곡-회전');
    var high = AI.lumbarCoreGuide(guideEntry({}), '선수부');
    eq(high.tier, 'high', '선수부 = high');
    eq(high.tierLabel, 'A조~자강·선수부', 'A조~자강·선수부 라벨');
    eq(high.minutes, 40, '선수부 40분');
    includes(high.steps.map(function (s) { return s.name; }).join(' '), '측면 플랭크 45초 × 좌우 3세트', 'high 측면 플랭크');
    includes(high.steps.map(function (s) { return s.name; }).join(' '), '굴곡-회전 15회 × 좌우 3세트', 'high 굴곡-회전');
    includes(high.cue.join(' '), '마지막 세트에서 약한 쪽이 먼저 무너지는지', 'high 큐');
    eq(AI.lumbarCoreGuide(guideEntry({}), '자강').tier, 'high', '자강 = high');
  });

  test('허리·코어: 오늘·메모 통증은 pain(guarded, 12분) — 스매시·점프 스매시·과신전 제외, 급성 완화', function () {
    var g = AI.lumbarCoreGuide(guideEntry({ note: '허리가 아파요' }), 'C조');
    eq(g.level, 'pain', 'pain 단계');
    eq(g.guarded, true, 'guarded');
    eq(g.minutes, 12, '12분');
    eq(g.steps.length, 4, '통증 4단계');
    includes(g.label, '통증 — 급성 완화 · 가벼운 코어 안정화', '통증 라벨');
    includes(g.brief, '허리·코어 통증', '통증 요약');
    includes(g.brief, '약 12분', '통증 시간');
    var texts = g.guardLine + ' ' + g.steps.map(function (s) { return s.name + ' ' + s.how; }).join(' ');
    includes(texts, '스매시', '스매시 제외');
    includes(texts, '점프 스매시', '점프 스매시 제외');
    includes(texts, '과신전', '과신전 제외');
    includes(texts, '급성 완화', '급성 완화');
    includes(texts, '무릎 대고', '무릎 대고 버티기');
    includes(texts, '3/10', '3/10 기준');
    includes(texts, '다리 저림·방사통·수면 중 통증', '빨간불');
    includes(texts, '병원 진료', '병원 진료');
    var byChip = AI.lumbarCoreGuide(guideEntry({ todayPains: ['허리'] }), 'C조');
    eq(byChip.level, 'pain', '허리 통증 값 = pain');
    includes(byChip.why.join(' '), '오늘 허리 통증', '오늘 허리 통증 why');
    includes(byChip.guardLine, '오늘 허리 통증으로', '오늘 허리 guardLine');
    var past = AI.lumbarCoreGuide(guideEntry({ pain: ['허리'], todayPains: [] }), 'C조');
    eq(past.level, 'detail', '최근 일지 허리 통증만 있으면 detail');
    includes(past.why.join(' '), '최근 일지 허리 통증', '최근 일지 허리 why');
  });

  test('허리·코어: 빨간불은 acute(guarded, 0분) — 다리 저림·방사통·수면 중 통증·전방 굴곡 시 급성 악화 → 즉시 중단·병원', function () {
    ['허리가 아프고 다리가 저려요', '허리 통증에 방사통이 있어요', '허리 수면 중 통증으로 깨요',
      '허리 앞으로 숙이면 급성 악화돼요', '허리 전방 굴곡 시 통증'].forEach(function (note) {
      var g = AI.lumbarCoreGuide(guideEntry({ note: note }), 'C조');
      eq(g.on, true, note + ' 켜짐');
      eq(g.level, 'acute', note + ' = acute');
      eq(g.guarded, true, note + ' guarded');
      eq(g.minutes, 0, note + ' 0분');
      eq(g.steps.length, 4, note + ' 4단계');
      includes(g.brief, '허리·코어 급성', note + ' 급성 요약');
      var txt = g.advice + ' ' + g.steps.map(function (s) { return s.name + ' ' + s.how; }).join(' ');
      includes(txt, '중단', note + ' 훈련 중단');
      includes(txt, '병원', note + ' 병원 진료');
    });
    var a = AI.lumbarCoreGuide(guideEntry({ note: '허리가 아프고 다리가 저려요' }), 'C조');
    includes(a.brief, '정형외과·재활의학과', '진료과 안내');
    includes(a.steps.map(function (s) { return s.name + ' ' + s.how; }).join(' '), '다리 저림·방사통·수면 중 통증·전방 굴곡 시 급성 악화', '빨간불 4종');
    includes(a.line, '허리', '본문 허리');
  });

  test('허리·코어: 점프·스매시·과신전 부하가 높거나 편측 회전 불균형 신호면 load — 2단계 코어 안정화 강조', function () {
    var g1 = AI.lumbarCoreGuide(guideEntry({ done: ['스매시'], intensity: 9, minutes: 60 }), 'C조');
    eq(g1.level, 'load', '스매시 강도 9 = load');
    eq(g1.guarded, false, 'load 비가드');
    eq(g1.minutes, 40, '40분');
    eq(g1.steps.length, 3, '3단계');
    includes(g1.label, '부하 주의', 'load 라벨');
    includes(g1.brief, '허리·코어 부하 주의', 'load 요약');
    includes(g1.reason, '점프·스매시·과신전 부하', 'load 이유');
    includes(g1.advice, '2단계 코어 안정화·회전 균형', 'load 처방');
    includes(g1.why.join(' '), '강도 9', 'load why 강도');
    var g2 = AI.lumbarCoreGuide(guideEntry({ done: ['점프'], intensity: 6, minutes: 95 }), 'C조');
    eq(g2.level, 'load', '점프 95분 = load');
    includes(g2.why.join(' '), '95분', 'load why 95분');
    var g3 = AI.lumbarCoreGuide(guideEntry({ note: '회전할 때 한쪽만 안 돼요' }), 'C조');
    eq(g3.level, 'load', '편측 회전 불균형 = load');
    includes(g3.why.join(' '), '한쪽', 'imbalance why');
    includes(g3.reason, '회전이 한쪽으로 치우치는 신호', 'imbalance 이유');
    var g4 = AI.lumbarCoreGuide(guideEntry({ note: '과신전 자세 교정' }), 'C조');
    eq(g4.level, 'load', '과신전 메모 = load');
    eq(AI.lumbarCoreGuide(guideEntry({ done: ['스매시'], intensity: 6, minutes: 60 }), 'C조').level, 'prevent',
      '스매시 평소 강도·시간은 prevent');
  });

  test('허리·코어: 컨디션 4 이하 가드 — 가벼운 코어 안정화·스트레칭 12분(강도 60%)', function () {
    var g = AI.lumbarCoreGuide(guideEntry({ cond: 4 }), 'C조');
    eq(g.level, 'prevent', 'level 은 prevent 유지');
    eq(g.guarded, true, 'guarded');
    eq(g.minutes, 12, '12분');
    eq(g.steps.length, 4, '가드 4단계');
    includes(g.label, '가드 · 가벼운 코어 안정화·스트레칭', '가드 라벨');
    includes(g.guardLine, '컨디션 4', '가드 줄 컨디션');
    includes(g.guardLine, '스매시·과신전', '가드 줄 제외 동작');
    includes(g.guardLine, '60%', '강도 60%');
    includes(g.steps.map(function (s) { return s.name + ' ' + s.how; }).join(' '), '강도 60%', '단계에 강도 60%');
    includes(g.why.join(' '), '컨디션 4', 'why 컨디션');
    eq(AI.lumbarCoreGuide(guideEntry({ cond: 5 }), 'C조').guarded, false, '컨디션 5는 가드 아님');
  });

  test('허리·코어: 논문 출처 4편(DOI 3 + SciELO)·통계값·참고 논문 한 줄 — p값·DOI·전문용어는 화면에 없다', function () {
    var S = AI.LUMBAR_CORE_LOAD.source, SS = AI.LUMBAR_CORE_LOAD.sourceShort, ST = AI.LUMBAR_CORE_LOAD_STATS;
    ['10.9790/6737-1205010612', '10.30827/ijrss.33234', '10.1080/15438627.2025.2596737', '10.1590/1517-8692202329012022_0255'].forEach(function (d) {
      includes(S, d, 'DOI ' + d);
    });
    includes(S, 'PCH35GrCYHVnLZzmzMbgrZq', 'SciELO ID');
    includes(S, 'Satra', 'Satra'); includes(S, 'Smith', 'Smith'); includes(S, 'Shaharudin', 'Shaharudin'); includes(S, 'Feng', 'Feng');
    includes(SS, '참고 논문', '참고 논문 한 줄');
    includes(SS, 'Satra & Bhurke 2025', 'Satra 표기'); includes(SS, 'Smith 2023', 'Smith 표기');
    includes(SS, 'Shaharudin 2025', 'Shaharudin 표기'); includes(SS, 'Feng & Wang 2023', 'Feng 표기');
    includes(SS, '128명', '여자 동호인 128명'); includes(SS, '19명', '선수 19명'); includes(SS, '60명', '60명 RCT');
    eq(ST.minutes, 40, '40분'); eq(ST.perWeek, 3, '주 3회'); eq(ST.rehabWeeks, 6, '6주');
    eq(ST.painMinutes, 12, '통증 12분'); eq(ST.lightMinutes, 12, '가드 12분'); eq(ST.painSafeMax, 3, '3/10');
    eq(ST.condGuardMax, 4, '컨디션 4'); eq(ST.guardSpeedPct, 60, '강도 60%'); eq(ST.asymPct, 20, '비대칭 20%');
    eq(ST.hardIntensity, 8, '고부하 강도 8'); eq(ST.longMinutes, 90, '장시간 90분');
    ok(ST.randomFeedPct.join(',') === '30,50,70', '랜덤 피딩 30·50·70');
    eq(ST.nLbp, 128, 'n=128'); eq(ST.rctN, 60, 'n=60'); eq(ST.nImu, 19, 'n=19'); eq(ST.reviewN, 11, '11편');
    eq(ST.steps, 3, '3단계'); eq(ST.painSteps, 4, '통증 4단계'); eq(ST.lightSteps, 4, '가드 4단계'); eq(ST.acuteSteps, 4, '급성 4단계');
    eq(ST.tiers, 3, '급수 3단계'); eq(ST.doiCount, 4, 'DOI 4편'); eq(ST.scieloCount, 1, 'SciELO 1편');
    var g = AI.lumbarCoreGuide(guideEntry({ note: '허리가 아파요' }), 'C조');
    var shown = allText(g) + ' ' + g.sourceShort;
    ['p<', 'p <', 'PMID', 'DOI', '신경질', '원심성', '생체역학', 'IMU'].forEach(function (w) {
      excludes(shown, w, '화면 문구에 ' + w + ' 없음');
    });
  });

  test('허리·코어: analyze 가 통증·가드를 진단 줄과 회복 처방에 연결한다', function () {
    var anP = analyze({ cond: 7, intensity: 5, minutes: 60, weakness: [], note: '허리가 아파요', pain: [] });
    eq(anP.lumbarCore.level, 'pain', '통증 = pain');
    var rowP = anP.insights.filter(function (i) { return i.label === '허리·요추 과부하 보호 · 코어 안정화 & 회전 지구력'; })[0];
    ok(!!rowP, '통증 줄 서 있음: ' + anP.insights.map(function (i) { return i.label; }).join(' | '));
    eq(rowP && rowP.icon, 'alert', '통증 줄 아이콘 alert');
    includes(rowP ? rowP.detail : '', '허리·코어 통증', '통증 줄 요약');
    ok(anP.care.rehab.indexOf(anP.lumbarCore.rehabLine) >= 0, '회복 처방에 허리·코어 줄');
    ok(anP.insights.length <= 6, '여섯 줄 이하: ' + anP.insights.length);

    var anD = analyze({ cond: 7, intensity: 5, minutes: 60, weakness: [], note: '허리 코어 루틴', pain: [] });
    eq(anD.lumbarCore.level, 'detail', '키워드 = detail');
    ok(anD.insights.some(function (i) { return i.label === '허리·요추 과부하 보호 · 코어 안정화 & 회전 지구력'; }), 'detail 줄 서 있음');
    ok(anD.care.rehab.indexOf(anD.lumbarCore.rehabLine) >= 0, 'detail 회복 처방에 들어감');

    var anA = analyze({ cond: 7, intensity: 5, minutes: 60, weakness: [], note: '허리가 아프고 다리가 저려요', pain: [] });
    eq(anA.lumbarCore.level, 'acute', '빨간불 = acute');
    ok(anA.care.rehab.some(function (s) { return String(s).indexOf('허리·코어 급성') === 0; }), '급성 처방 줄');
  });

  /* =========================================================
   * 2. 상대 시선·타구음 예측 & 반응 속도
   * ========================================================= */

  test('시선·타구음: 기본은 base — 급수별 3드릴 · 플레이 암 + 라켓각 고정 주시(100~200ms 전 단서)', function () {
    var g = AI.gazeAnticipationGuide(guideEntry({ weakness: ['드라이브'], note: '가벼운 스트록' }), { level: 'C조', discipline: '단식' });
    eq(g.on, true, '일반 상태에도 켜짐');
    eq(g.level, 'base', 'base 단계');
    eq(g.guarded, false, '가드 아님');
    eq(g.tier, 'mid', 'C조 = mid');
    eq(g.tierLabel, 'C조~B조', '급수 라벨');
    eq(g.minutes, 12, '12분');
    eq(g.drills.length, 3, '드릴 3개');
    eq(g.title, '상대 시선·타구음 예측 & 반응 속도', '제목');
    includes(g.reason, '기본 예측 가이드', 'base 이유');
    var names = g.drills.map(function (d) { return d.name; }).join(' ');
    includes(names, '플레이 암 고정 주시', '드릴 1 플레이 암');
    includes(names, '타구음 병행', '드릴 2 타구음');
    includes(names, '오클루전 100ms + 랜덤 피딩 30%', '드릴 3 오클루전·랜덤');
    eq(g.drills[0].sets, '12구 × 3세트', 'C~B조 12구 × 3세트');
    var hows = g.drills.map(function (d) { return d.how; }).join(' ');
    includes(hows, '어깨·팔꿈치·손목과 라켓각', '어깨·팔꿈치·손목·라켓각');
    includes(hows, '임팩트 100~200ms 전 단서', '100~200ms 전 단서');
    includes(hows, '약 0.3초 느리지만', '타구음 0.3초');
    includes(hows, '방향·코스 판별 정확도를 높이는 보조 단서', '보조 단서');
    includes(hows, '불규칙(랜덤) 피딩', '랜덤 피딩');
    var cue = g.cue.join(' ');
    includes(cue, '플레이 암(어깨·팔꿈치·손목)과 라켓각', 'cue 플레이 암');
    includes(cue, '임팩트 100~200ms 전', 'cue 100~200ms');
    includes(cue, '약 0.3초 느리지만', 'cue 0.3초');
    includes(cue, '30% → 50% → 70%', 'cue 랜덤 30→50→70');
    includes(cue, '40ms → 100ms → 200ms', 'cue 오클루전 단계');
    var an = analyze({ cond: 7, intensity: 5, minutes: 60, weakness: ['드라이브'], note: '가벼운 스트록', pain: [] });
    eq(an.gazeAnticipation.level, 'base', 'analyze base');
    eq(an.insights.map(function (i) { return i.label; }).indexOf('상대 시선·타구음 예측 & 반응 속도'), -1,
      'base 카드는 진단 줄을 늘리지 않는다');
    ok(!an.care.rehab.some(function (s) { return String(s).indexOf('시선·타구음 예측') === 0; }), '회복 처방도 늘리지 않는다');
  });

  test('시선·타구음: 약점·메모·훈련계획 키워드 12종 → weak/note/plan', function () {
    ['반응', '예측', '시선', '타이밍', '늦음', '페인트', '속음', '리시브', '서브', '눈', '타구음', '스타트'].forEach(function (k) {
      var gw = AI.gazeAnticipationGuide(guideEntry({ weakness: [k] }), 'C조');
      eq(gw.level, 'weak', '약점 ' + k + ' = weak');
      includes(gw.why.join(' '), '약점 ' + k, '약점 why ' + k);
      var gn = AI.gazeAnticipationGuide(guideEntry({ note: k + ' 관련 훈련' }), 'C조');
      eq(gn.level, 'note', '메모 ' + k + ' = note');
      var gp = AI.gazeAnticipationGuide(guideEntry({ plan: k + ' 드릴 계획' }), 'C조');
      eq(gp.level, 'plan', '훈련계획 ' + k + ' = plan');
    });
    var g = AI.gazeAnticipationGuide(guideEntry({ note: '반응이 늦어요' }), 'C조');
    includes(g.brief, '시선·타구음 예측', '요약');
    includes(g.label, '플레이 암 고정 주시·타구음 병행', '라벨');
    eq(g.drills.length, 3, '키워드 드릴 3개');
    var w = AI.gazeAnticipationGuide(guideEntry({ weakness: ['리시브'] }), 'C조');
    includes(w.reason, '오늘 약점으로 ‘리시브’', 'weak 이유');
    includes(w.advice, '12구 × 3세트', 'advice 드릴 세트');
  });

  test('시선·타구음: 급수 3단계 — 초심~D조 10분·10구·40ms / C~B조 12분·12구·100ms / A조~자강·선수부 15분·15구·200ms·50→70%', function () {
    var low = AI.gazeAnticipationGuide(guideEntry({}), '초심');
    eq(low.tier, 'low', '초심 = low'); eq(low.tierLabel, '초심~D조', '초심~D조');
    eq(low.minutes, 10, '10분'); eq(low.drills[0].sets, '10구 × 2세트', '10구 × 2세트');
    var lowtxt = low.drills.map(function (d) { return d.name + ' ' + d.how; }).join(' ');
    includes(lowtxt, '40ms', 'low 40ms 오클루전');
    includes(lowtxt, '타구음 듣기', 'low 타구음');
    eq(AI.gazeAnticipationGuide(guideEntry({}), 'D조').tier, 'low', 'D조 = low');
    var mid = AI.gazeAnticipationGuide(guideEntry({}), 'B조');
    eq(mid.tier, 'mid', 'B조 = mid'); eq(mid.tierLabel, 'C조~B조', 'C조~B조');
    eq(mid.minutes, 12, '12분'); eq(mid.drills[0].sets, '12구 × 3세트', '12구 × 3세트');
    includes(mid.drills.map(function (d) { return d.name; }).join(' '), '100ms', 'mid 100ms');
    includes(mid.drills.map(function (d) { return d.name + d.how; }).join(' '), '랜덤 피딩 30%', 'mid 랜덤 30%');
    var high = AI.gazeAnticipationGuide(guideEntry({}), '선수부');
    eq(high.tier, 'high', '선수부 = high'); eq(high.tierLabel, 'A조~자강·선수부', 'A조~자강·선수부');
    eq(high.minutes, 15, '15분'); eq(high.drills[0].sets, '15구 × 3세트', '15구 × 3세트');
    var hightxt = high.drills.map(function (d) { return d.name + ' ' + d.how; }).join(' ');
    includes(hightxt, '200ms', 'high 200ms');
    includes(hightxt, '50% → 70%', 'high 50→70%');
    includes(hightxt, '인게임 스트로크와 서브', 'high 인게임·서브 구분');
    includes(hightxt, '방향은 물론 길이', 'high 방향·길이');
    eq(AI.gazeAnticipationGuide(guideEntry({}), '자강').tier, 'high', '자강 = high');
  });

  test('시선·타구음: 컨디션 4 이하·관절 통증이면 가드 — 제자리 시선 고정·타구음 듣기 6분(강도 60%)', function () {
    var g = AI.gazeAnticipationGuide(guideEntry({ weakness: ['리시브'], cond: 4, pain: ['무릎'] }), 'C조');
    eq(g.level, 'weak', 'level 은 weak 유지');
    eq(g.guarded, true, 'guarded');
    eq(g.minutes, 6, '6분');
    eq(g.drills.length, 1, '가드 드릴 1개');
    includes(g.label, '가드 · 제자리 시선 고정·타구음 60%', '가드 라벨');
    includes(g.drills[0].name, '제자리 시선 고정·타구음 듣기', '가드 드릴 이름');
    includes(g.drills[0].name, '강도 60%', '가드 드릴 60%');
    eq(g.drills[0].sets, '8구 × 1세트', 'C~B조 8구 × 1세트');
    includes(g.guardLine, '무릎 통증', '가드 줄 통증');
    includes(g.guardLine, '큰 스텝과 랜덤 피딩을 줄이고', '가드 줄 제한');
    includes(g.guardLine, '60%', '가드 줄 60%');
    includes(g.line, '제자리에서 어깨·손목·라켓각 고정 주시', '가드 본문');
    includes(g.why.join(' '), '컨디션 4', 'why 컨디션');
    var g2 = AI.gazeAnticipationGuide(guideEntry({ note: '타이밍이 늦음', cond: 6 }), '초심');
    eq(g2.guarded, false, '컨디션 6·통증 없음은 가드 아님');
    eq(g2.tier, 'low', '초심 = low');
  });

  test('시선·타구음: 논문 출처 4편(DOI 4 + PMID 25222127)·통계값·참고 논문 한 줄 — 화면에 통계 기호·전문용어 없다', function () {
    var S = AI.GAZE_ANTICIPATION.source, SS = AI.GAZE_ANTICIPATION.sourceShort, ST = AI.GAZE_ANTICIPATION_STATS;
    ['10.1016/j.humov.2014.07.002', '10.3390/bs16071203', '10.1177/17479541211046910', '10.1123/jsp.9.4.326'].forEach(function (d) {
      includes(S, d, 'DOI ' + d);
    });
    includes(S, '25222127', 'PMID 25222127');
    includes(S, 'Alder', 'Alder'); includes(S, 'Lan', 'Lan'); includes(S, 'Robertson', 'Robertson'); includes(S, 'Abernethy', 'Abernethy');
    includes(SS, '참고 논문', '참고 논문 한 줄');
    includes(SS, 'Alder 2014', 'Alder 표기'); includes(SS, 'Lan 2026', 'Lan 표기');
    includes(SS, 'Robertson 2021', 'Robertson 표기'); includes(SS, 'Abernethy & Russell 1987', 'Abernethy 표기');
    eq(ST.minutesLow, 10, '10분'); eq(ST.minutesMid, 12, '12분'); eq(ST.minutesHigh, 15, '15분');
    eq(ST.guardMinutes, 6, '가드 6분'); eq(ST.cueLeadMsMin, 100, '100ms'); eq(ST.cueLeadMsMax, 200, '200ms');
    eq(ST.auditoryLagSec, 0.3, '0.3초'); eq(ST.occlusionMs, 40, '40ms'); eq(ST.occlusionMsMax, 200, '200ms');
    ok(ST.randomFeedPct.join(',') === '30,50,70', '랜덤 피딩 30·50·70');
    eq(ST.condGuardMax, 4, '컨디션 4'); eq(ST.guardSpeedPct, 60, '강도 60%');
    eq(ST.alderN, 16, '16명'); eq(ST.alderExpertCorrect, 54, '숙련 54'); eq(ST.alderNoviceCorrect, 39, '초심 39');
    eq(ST.alderTrials, 72, '72구'); eq(ST.lanN, 66, '66명'); eq(ST.robertsonN, 58, '58명');
    eq(ST.abernethyN, 55, '55명'); eq(ST.tiers, 3, '급수 3단계'); eq(ST.drills, 3, '드릴 3개');
    eq(ST.doiCount, 4, 'DOI 4편'); eq(ST.pmidCount, 1, 'PMID 1');
    var g = AI.gazeAnticipationGuide(guideEntry({ note: '반응이 늦어요' }), '선수부');
    var shown = allText(g) + ' ' + g.sourceShort;
    ['p<', 'p <', 'PMID', 'DOI', '신경질', '원심성', '생체역학', 'HDDM', '드리프트'].forEach(function (w) {
      excludes(shown, w, '화면 문구에 ' + w + ' 없음');
    });
  });

  test('시선·타구음: analyze 가 약점·가드를 진단 줄과 회복 처방에 연결한다', function () {
    var anW = analyze({ cond: 7, intensity: 5, minutes: 60, weakness: ['시선'], note: '', pain: [] });
    eq(anW.gazeAnticipation.level, 'weak', '약점 시선 = weak');
    var rowW = anW.insights.filter(function (i) { return i.label === '상대 시선·타구음 예측 & 반응 속도'; })[0];
    ok(!!rowW, '약점 줄 서 있음: ' + anW.insights.map(function (i) { return i.label; }).join(' | '));
    eq(rowW && rowW.icon, 'weak', '약점 줄 아이콘 weak');
    includes(rowW ? rowW.detail : '', '시선·타구음 예측', '약점 줄 요약');
    ok(anW.care.rehab.indexOf(anW.gazeAnticipation.rehabLine) >= 0, '회복 처방에 시선·타구음 줄');
    ok(anW.insights.length <= 6, '여섯 줄 이하: ' + anW.insights.length);

    var anG = analyze({ cond: 4, intensity: 5, minutes: 60, weakness: ['시선'], note: '', pain: [] });
    eq(anG.gazeAnticipation.guarded, true, '가드 = guarded');
    var rowG = anG.insights.filter(function (i) { return i.label === '상대 시선·타구음 예측 & 반응 속도'; })[0];
    ok(!!rowG, '가드 줄 서 있음: ' + anG.insights.map(function (i) { return i.label; }).join(' | '));
    eq(rowG && rowG.icon, 'alert', '가드 줄 아이콘 alert');
  });

  /* =========================================================
   * 3. 직접 호출 · 순수성
   * ========================================================= */

  test('12-26 16시 직접 호출: 급수 문자열 하나·순수성 — 두 가이드 모두 같은 입력이면 같은 결과', function () {
    var l = AI.lumbarCoreGuide({ note: '허리 코어 루틴', cond: 7 }, 'A조');
    eq(l.tier, 'high', '급수 문자열 하나도 받는다');
    var lLow = AI.lumbarCoreGuide({ note: '요추 안정화' }, '초심');
    eq(lLow.tier, 'low', '문자열 프로필 tier');
    eq(lLow.level, 'detail', '문자열 프로필 detail');
    var g = AI.gazeAnticipationGuide({ weakness: ['반응'], cond: 7 }, 'A조');
    eq(g.tier, 'high', '시선 급수 문자열 하나도 받는다');

    var entry = { weakness: ['허리', '리시브'], note: '허리가 아파요 · 반응이 늦어요', done: ['스매시', '코어'], cond: 4,
      intensity: 7, minutes: 100, pain: ['허리', '무릎'], todayPains: ['허리', '무릎'], plan: '요추 코어 6주' };
    var profile = { level: 'C조', discipline: '단식' };
    var snapshot = JSON.stringify(entry) + JSON.stringify(profile);
    var l1 = AI.lumbarCoreGuide(entry, profile), l2 = AI.lumbarCoreGuide(entry, profile);
    var g1 = AI.gazeAnticipationGuide(entry, profile), g2 = AI.gazeAnticipationGuide(entry, profile);
    eq(JSON.stringify(entry) + JSON.stringify(profile), snapshot, '입력 그대로');
    eq(JSON.stringify(l1), JSON.stringify(l2), '허리·코어 같은 결과');
    eq(JSON.stringify(g1), JSON.stringify(g2), '시선·타구음 같은 결과');
    eq(l1.level, 'pain', '허리 통증 우선');
    eq(g1.level, 'weak', '약점 우선');
    eq(g1.guarded, true, '컨디션 4·통증 가드');
  });

  /* =========================================================
   * 4. 화면 — 두 카드가 복식 로테이션 뒤에 기본 접힘으로 서고, 제목 숫자와 실제 카드 수가 같다
   * ========================================================= */

  test('12-26 16시 화면: 두 카드가 복식 로테이션 뒤에 기본 접힘으로 서고, 카드 수 제목과 맞다', function () {
    var draft = { cond: 7, intensity: 5, minutes: 60, weakness: ['드라이브'], done: [], pain: [], note: '' };
    var an = analyze(draft, { level: 'C조', discipline: '단식' });
    ok(an.lumbarCore.on && an.lumbarCore.level === 'prevent', '허리·코어 prevent');
    ok(an.gazeAnticipation.on && an.gazeAnticipation.level === 'base', '시선·타구음 base');
    var html = BM.views.log.render(logState(an, draft, { level: 'C조', discipline: '단식' }));
    var drAt = html.indexOf('data-doubles-rotation=');
    var lcAt = html.indexOf('data-lumbar-core=');
    var gaAt = html.indexOf('data-gaze-anticipation=');
    ok(drAt >= 0 && lcAt > drAt, '허리·코어 카드는 복식 로테이션 뒤');
    ok(gaAt > lcAt, '시선·타구음 카드는 허리·코어 뒤');
    includes(html, 'data-fold="lumbar-core"', '허리·코어 접기');
    includes(html, 'data-fold="gaze-anticipation"', '시선·타구음 접기');
    includes(html, 'data-lumbar-core="prevent"', '허리·코어 prevent 속성');
    includes(html, 'data-lumbar-core-tier="mid"', '허리·코어 급수 속성');
    includes(html, 'data-gaze-anticipation="base"', '시선·타구음 base 속성');
    includes(html, 'data-gaze-anticipation-tier="mid"', '시선·타구음 급수 속성');
    includes(html, '3단계 허리·코어 안정화', '허리·코어 접기 요약');
    includes(html, '주 3회 40분(6주)', '허리·코어 접기 요약 상세');
    includes(html, '시선·타구음 예측 기본', '시선·타구음 접기 요약');
    includes(html, 'C조~B조 · 드릴 3개', '시선·타구음 접기 요약 급수·드릴');
    ok(!/<details class="fold fold--smash" data-fold="lumbar-core" open>/.test(html), '허리·코어는 기본 접힘');
    ok(!/<details class="fold fold--smash" data-fold="gaze-anticipation" open>/.test(html), '시선·타구음은 기본 접힘');
    includes(html, '측면 플랭크 30초 × 좌우 3세트', '허리·코어 2단계가 화면에');
    includes(html, '불규칙(랜덤) 피딩', '허리·코어 복귀 단계가 화면에');
    includes(html, '어깨·팔꿈치·손목', '시선·타구음 본문이 화면에');
    includes(html, '약 0.3초', '타구음 0.3초가 화면에');
    ok(html.indexOf('undefined') < 0, 'undefined 없음');
    ok(html.indexOf('NaN') < 0, 'NaN 없음');
    var sum = detailSummary(html);
    var m = sum.match(/동작·드릴 (\d+)/);
    ok(m, '제목에 동작·드릴 수: ' + sum);
    eq(Number(m[1]), cardCount(html), '제목 숫자 = 실제 카드 수');
  });

  test('12-26 16시 화면: 급수·가드·단계에 따라 두 카드 본문이 갈린다', function () {
    var d1 = { cond: 7, intensity: 5, minutes: 60, weakness: [], note: '허리 코어 루틴 · 반응이 늦어요', pain: [] };
    var an1 = analyze(d1, { level: '초심', discipline: '단식' });
    eq(an1.lumbarCore.level, 'detail', '허리 코어 루틴 = detail');
    eq(an1.gazeAnticipation.level, 'note', '반응이 늦어요 = note');
    var html1 = BM.views.log.render(logState(an1, d1, { level: '초심', discipline: '단식' }));
    includes(html1, 'data-lumbar-core="detail"', '허리·코어 detail 속성');
    includes(html1, 'data-lumbar-core-tier="low"', '허리·코어 low 속성');
    includes(html1, '3단계 상세 안내', '허리·코어 상세 접기 요약');
    includes(html1, '측면 플랭크 15초 × 좌우 2세트', 'low 측면 플랭크 화면');
    includes(html1, 'data-gaze-anticipation="note"', '시선·타구음 note 속성');
    includes(html1, 'data-gaze-anticipation-tier="low"', '시선·타구음 low 속성');
    includes(html1, '초심~D조 · 드릴 3개', '시선·타구음 low 접기 요약');
    includes(html1, '40ms', 'low 40ms 화면');
    ok(!/<details class="fold fold--smash" data-fold="lumbar-core" open>/.test(html1), '허리·코어 카드 기본 접힘');
    ok(!/<details class="fold fold--smash" data-fold="gaze-anticipation" open>/.test(html1), '시선·타구음 카드 기본 접힘');

    var d2 = { cond: 7, intensity: 5, minutes: 60, weakness: [], note: '허리가 아파요', pain: [] };
    var an2 = analyze(d2, { level: '선수부', discipline: '단식' });
    var html2 = BM.views.log.render(logState(an2, d2, { level: '선수부', discipline: '단식' }));
    includes(html2, 'data-lumbar-core="pain"', '허리·코어 pain 속성');
    includes(html2, 'data-lumbar-core-guard="on"', '허리·코어 pain 가드 속성');
    var text2 = plain(html2);
    includes(text2, '통증 — 급성 완화·가벼운 코어 안정화', '허리·코어 pain 접기 요약');
    includes(text2, '스매시·점프 스매시·과신전 제외', '허리·코어 pain 요약 상세');
    includes(text2, 'A조~자강·선수부 · 단계 4개', '허리·코어 pain 급수·단계');
    includes(text2, '무릎 대고', '허리·코어 pain 단계');
    includes(text2, '허리 통증', '허리 메모는 시선·타구음에도 허리 통증 가드로 읽힌다');
    includes(html2, 'data-gaze-anticipation="base"', '허리 메모만 있으면 시선·타구음은 base 그대로');
    includes(html2, 'data-gaze-anticipation-guard="on"', '허리 통증이면 시선·타구음 큰 스텝·랜덤 피딩 가드');

    var d3 = { cond: 7, intensity: 5, minutes: 60, weakness: [], note: '허리가 아프고 다리가 저려요', pain: [] };
    var an3 = analyze(d3, { level: 'C조', discipline: '단식' });
    var html3 = BM.views.log.render(logState(an3, d3, { level: 'C조', discipline: '단식' }));
    includes(html3, 'data-lumbar-core="acute"', '허리·코어 acute 속성');
    includes(html3, 'data-lumbar-core-guard="on"', '허리·코어 acute 가드 속성');
    var text3 = plain(html3);
    includes(text3, '급성 허리 보호', 'acute 접기 요약');
    includes(text3, '오늘 훈련 중단 · 병원 진료', 'acute 요약 상세');
    includes(text3, '정형외과·재활의학과', 'acute 진료과');

    var d4 = { cond: 7, intensity: 9, minutes: 60, weakness: [], note: '', done: ['스매시'], pain: [] };
    var an4 = analyze(d4, { level: 'C조', discipline: '단식' });
    eq(an4.lumbarCore.level, 'load', '스매시 강도 9 = load');
    var html4 = BM.views.log.render(logState(an4, d4, { level: 'C조', discipline: '단식' }));
    includes(html4, 'data-lumbar-core="load"', '허리·코어 load 속성');
    includes(plain(html4), '부하 주의 · 코어 안정화·회전 균형', 'load 접기 요약');

    var d5 = { cond: 4, intensity: 5, minutes: 60, weakness: ['리시브'], note: '', pain: ['무릎'] };
    var an5 = analyze(d5, { level: 'C조', discipline: '단식' });
    var html5 = BM.views.log.render(logState(an5, d5, { level: 'C조', discipline: '단식' }));
    includes(html5, 'data-lumbar-core-guard="on"', '컨디션 4 허리·코어 가드');
    includes(html5, 'data-gaze-anticipation-guard="on"', '컨디션 4 시선·타구음 가드');
    var text5 = plain(html5);
    includes(text5, '가드 — 가벼운 코어 안정화·스트레칭', '허리·코어 가드 요약');
    includes(text5, '가드 — 제자리 시선 고정·타구음 60%', '시선·타구음 가드 요약');
    includes(text5, '제자리 시선 고정·타구음 듣기', '시선·타구음 가드 드릴');
    includes(text5, '무릎 통증', '무릎 통증 가드 줄');
    var m5 = detailSummary(html5).match(/동작·드릴 (\d+)/);
    ok(m5 && Number(m5[1]) === cardCount(html5), '가드 날에도 제목 숫자 = 실제 카드 수');
  });

  /* =========================================================
   * 5. 보존 · 버전 · 안전
   * ========================================================= */

  test('12-26 16시 보존: bm-v1.229.0 Day 37 토스트·바이올렛 크레스트 109품목 · bm-v1.228.0 AI 2종 그대로', function () {
    if (!hasNode) return;
    var css = readRoot('styles.css');
    includes(css, '.toast.has-act { pointer-events: none; }', 'Day 37 비간섭 토스트 보존');
    var rc = readRoot('js/racketcustom.js');
    includes(rc, "id: 'violet_crest'", '바이올렛 크레스트 보존');
    var RC = BM.racketcustom;
    var parts = 0;
    Object.keys(RC.PARTS).forEach(function (s) { parts += RC.itemsOf(s).length; });
    eq(parts + Object.keys(RC.BODIES).length, 109, '전체 109품목 보존');
    includes(readRoot('supabase/heart-rpc-v1.229-all.sql'), '109품목', '서버 가격표 109품목 보존');
    var ai = readRoot('js/ai.js');
    includes(ai, 'PLANTAR_FASCIA_LOAD', '족저근막 가이드 보존');
    includes(ai, 'DOUBLES_ROTATION_SHIFT', '복식 로테이션 가이드 보존');
    includes(ai, 'plantarFasciaGuide', 'plantarFasciaGuide 보존');
    includes(ai, 'doublesRotationGuide', 'doublesRotationGuide 보존');
    includes(readRoot('js/smashsound.js'), 'var VOLUME = 0.72;', '소리 상향 보존');
    includes(readRoot('js/labels.js'), 'topicOf: function', '공통 라벨 표 보존');
    includes(readRoot('js/wallpaper.js'), '1WQqBbuqXJgx0qMvyavTSp_GTlhUBXISL', '통합 앱 vc216 링크 보존');
    includes(css, '/* bm-v1.218.0 (Day 34)', 'Day 34 대비 보정 주석 보존');
    var draft = { cond: 6, intensity: 6, minutes: 60, weakness: ['헤어핀'], pain: [], note: '' };
    var an = analyze(draft);
    ok(an.plantarFascia && an.doublesRotation, '기존 두 카드 그대로 계산');
    ok(an.lumbarCore && an.gazeAnticipation, '새 두 카드 함께 계산');
  });

  test('12-26 16시 버전: sw · app · push · 3D REV · styles.css?v=20261227-2 · TWA 1.231.0(227) · README · 테스트 목록', function () {
    if (!hasNode) return;
    includes(readRoot('sw.js'), "var VERSION = 'bm-v1.231.0'", 'sw.js');
    includes(readRoot('sw.js'), 'bm-v1.231.0 (2026-12-27 01:40', 'sw 변경 기록');
    includes(readRoot('app.js'), "version: 'v1.231.0'", 'app.js');
    includes(readRoot('js/push.js'), "version: 'v1.231.0'", 'push.js');
    includes(readRoot('js/racket3d.js'), "var REV = '1.231.0'", '3D 모듈');
    var idx = readRoot('index.html');
    eq(idx.match(/styles\.css\?v=[0-9-]+/g).join(','), 'styles.css?v=20261227-2', '스타일 캐시 한 곳 = 20261227-2(CSS 변경 없음)');
    var twa = JSON.parse(readRoot('twa-manifest.json'));
    eq(twa.appVersionName, '1.231.0', 'TWA 이름');
    eq(twa.appVersionCode, 228, 'TWA 버전 코드');
    eq(twa.appVersion, '1.231.0', 'TWA appVersion');
    var readme = readRoot('README.md');
    includes(readme, 'bm-v1.231.0', 'README 버전');
    includes(readme, 'LUMBAR_CORE_LOAD', 'README 허리·코어 기록');
    includes(readme, 'GAZE_ANTICIPATION', 'README 시선·타구음 기록');
    includes(readme, 'PCH35GrCYHVnLZzmzMbgrZq', 'README SciELO ID');
    includes(readRoot('test/run.js'), "'test/ux1226-1600.test.js'", '테스트 목록');
    excludes(readRoot('sw.js'), "var VERSION = 'bm-v1.229.0'", '이전 버전 VERSION 없음');
    ok(exists('test/verify-v1230.py'), 'verify-v1230.py 있음');
  });

  test('12-26 16시 verify-v1230.py: 두 카드 펼침 캡처·390/320·대비·콘솔/CSP 0·라이브 nocache=230 을 담는다', function () {
    if (!hasNode) return;
    var py = readRoot('test/verify-v1230.py');
    includes(py, 'verify-1226-230', '결과 JSON 접두어');
    includes(py, 'local-1226-230', '로컬 캡처 접두어');
    includes(py, 'live-1226-230', '라이브 캡처 접두어');
    includes(py, 'lumbar-open', '허리·코어 펼침 캡처');
    includes(py, 'gaze-open', '시선·타구음 펼침 캡처');
    includes(py, 'nocache=230', '라이브 캐시 키');
    includes(py, 'data-lumbar-core', '허리·코어 카드');
    includes(py, 'data-gaze-anticipation', '시선·타구음 카드');
    includes(py, 'SAMPLES', '시나리오 묶음');
    includes(py, 'def overflow', '가로 넘침 계산');
    includes(py, 'securitypolicyviolation', 'CSP 위반 감시');
    includes(py, 'th_night', '다크 테마 대비 측정');
    includes(py, 'ratio', '대비 비율 계산');
    includes(py, 'save-log', '기존 핵심 버튼(일지 저장)');
    includes(py, 'data-tab=', '기존 핵심 버튼(탭 이동)');
  });

  test('12-26 16시 안전: 새 코드·문구에 실존 선수 이름·시트 ID·비밀값이 없다', function () {
    if (!hasNode) return;
    var files = ['js/ai.js', 'js/views/log.js', 'sw.js', 'test/verify-v1230.py'];
    var names = ['김원호', '안세영', '서승재'];
    files.forEach(function (f) {
      var s = readRoot(f);
      names.forEach(function (n) { excludes(s, n, f + ' → ' + n + ' 없음'); });
      excludes(s, '1sqxAM6esk', f + ' → 시트 ID 없음');
      excludes(s, 'mwgpakntlollndfluwgg', f + ' → Supabase 프로젝트 ID 없음');
      excludes(s, 'service_role', f + ' → service_role 키 없음');
      excludes(s, 'BEGIN PRIVATE KEY', f + ' → 개인키 없음');
    });
    var block = (function () {
      var s = readRoot('js/ai.js');
      var a = s.indexOf('var LUMBAR_CORE_LOAD = {');
      var b = s.indexOf('/* ---------- 점프 착지 발 각도');
      return s.slice(a, b);
    })();
    ok(block.length > 5000, '새 모듈 블록 길이');
    excludes(block, '김원호', '새 모듈에 실존 선수 이름 없음');
    excludes(block, '1sqxAM6esk', '새 모듈에 시트 ID 없음');
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
