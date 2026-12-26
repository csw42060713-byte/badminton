/* ============================================================
 * test/ux1224-1600.test.js — bm-v1.231.0 (2026-12-24 16:00 · 배드민턴 AI 신규 2종)
 *
 *   ① 배드민턴 AI › '손목·TFCC 보호 · 척측 지지 & 전완 안정화'
 *      (WRIST_TFCC_LOAD / wristTfccGuide)
 *      · prevent(기본): 4단계 예방 루틴(약 10분) — 척측 지지·부하 제한 → DRUJ 동적 안정근 강화 →
 *        상지 유연성 루틴(웜업/쿨다운) → 단계별 복귀 기준, 급수 3단계(초심~D조 / C~B조 / A조~자강·선수부)
 *      · detail: 손목·손·TFCC·척측·손바닥·손등 키워드 4단계 상세 루틴(약 12분)
 *      · pain(guarded): 오늘 손목 통증·메모 통증 → 강한 스매시·백핸드 강타·손목 비틀기·무거운 그립 제외,
 *        척측 지지 + 가벼운 안정근·유연성(약 8분)
 *      · acute(guarded): 욱신거림·붓기·비틀기/쥐기 불가 → 오늘 훈련 중단·척측 보조기 고정 준비·정형외과 진료
 *      · 컨디션 4 이하 가드 → 가벼운 안정근·유연성(강도 60%, 약 8분)
 *      · 근거: Abdelmegeed, Lohman, Daher, Kume & Syed 2019 J Sport Rehabil
 *        (DOI 10.1123/jsr.2018-0095, PMID 30676202) · Teh, Pang, Tai, Tan & Lee 2026
 *        J Hand Surg (Asian-Pacific Volume) (DOI 10.1142/s2424835526500451) ·
 *        Senadheera, Mayooran & Dissanayake 2019 Am J Sports Sci Med (DOI 10.12691/ajssm-7-1-3)
 *   ② 배드민턴 AI › '드롭샷 · 리버스 슬라이스 감각 & 준비 자세 통일'
 *      (DROP_SHOT_DISGUISE / dropShotDisguiseGuide)
 *      · 급수 3단계(초심·D조 / C조·B조 / A조~자강·선수부) × 단식/복식
 *      · 약점·메모·훈련계획에 드롭·슬라이스·커트·드롭샷·컷·페이크·속임수 → weak/note/plan,
 *        없어도 base 기본 접힘 카드
 *      · 컨디션 4 이하·어깨·팔꿈치·손목 통증 guarded: 풀파워 스매시·오버헤드 스윙 대신 폼 체크(강도 60%)
 *      · 근거: Liao, Pan, Hsueh & Tsai 2014 ISBS (엘리트 남자 8명 300Hz 3D: 리버스 슬라이스 드롭은
 *        어깨 외전↑·스매시 준비와 유사·라켓면 각도 차이) · Korean Journal of Sport Biomechanics 2005
 *        (DOI 10.5103/kjsb.2005.15.1.221) · Chen & Ku 2011 Sports & Exercise Research
 *        (DOI 10.5297/ser.1304.006) · Tsai, Huang, Lin & Chang 2000 ISBS
 *   ③ 화면 — 두 카드가 네트 플레이 바로 뒤에 기본 접힘으로 서고, 제목 동작·드릴 수 = 실제 카드 수
 *   ④ 진단 — prevent·base 기본 카드는 진단 줄을 늘리지 않고 카드로만, 키워드·통증·급성·가드는 진단 줄
 *   ⑤ 보존 — bm-v1.224.0·bm-v1.219.0 카드·109품목·Day 34 대비 그대로
 *   ⑥ 근거·안전 — DOI·PMID 명시, 실존 선수 이름·시트 ID 없음, 화면에 통계 기호·전문용어 없음
 *   ⑦ 버전 — sw bm-v1.231.0 · app/push v1.231.0 · 3D REV 1.231.0 · styles.css?v=20261227-2 ·
 *      TWA 1.231.0(225) · README · 테스트 목록 · verify-v1225.py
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
      me: { key: 'u_1224_me', nick: '나래', level: o.level || 'C조',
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
    return Object.assign({ weakness: [], note: '', plan: '', done: [], cond: 7, intensity: 5, pain: [], todayPains: [] }, extra || {});
  }

  /* =========================================================
   * 0. 배선
   * ========================================================= */

  test('12-24 16시 배선: ai.js 가 두 가이드를 내보내고 화면이 카드로 부른다', function () {
    eq(typeof AI.wristTfccGuide, 'function', 'wristTfccGuide');
    eq(typeof AI.dropShotDisguiseGuide, 'function', 'dropShotDisguiseGuide');
    ok(!!AI.WRIST_TFCC_LOAD && !!AI.WRIST_TFCC_LOAD_STATS, 'WRIST_TFCC_LOAD 상수·stats');
    ok(!!AI.DROP_SHOT_DISGUISE && !!AI.DROP_SHOT_DISGUISE_STATS, 'DROP_SHOT_DISGUISE 상수·stats');
    eq(typeof AI.wristTfccTierOf, 'function', 'wristTfccTierOf');
    eq(typeof AI.dropShotTierOf, 'function', 'dropShotTierOf');
    eq(typeof AI.dropShotModeOf, 'function', 'dropShotModeOf');
    if (!hasNode) return;
    var view = readRoot('js/views/log.js');
    includes(view, "addCard('손목·TFCC', wristTfccBlock(", '카드 목록에 손목·TFCC');
    includes(view, "addCard('드롭샷 위장', dropShotDisguiseBlock(", '카드 목록에 드롭샷 위장');
    includes(view, 'data-fold="wrist-tfcc"', '손목·TFCC 접기');
    includes(view, 'data-fold="drop-shot-disguise"', '드롭샷 위장 접기');
    includes(view, 'an.wristTfcc', '분석 결과에서 손목·TFCC 카드를 읽는다');
    includes(view, 'an.dropShotDisguise', '분석 결과에서 드롭샷 위장 카드를 읽는다');
    var ai = readRoot('js/ai.js');
    includes(ai, 'var wristTfcc = wristTfccGuide(', 'analyze 가 손목·TFCC를 계산');
    includes(ai, 'var dropShotDisguise = dropShotDisguiseGuide(', 'analyze 가 드롭샷 위장을 계산');
    includes(ai, 'wristTfcc: wristTfcc', '결과에 담는다(손목·TFCC)');
    includes(ai, 'dropShotDisguise: dropShotDisguise', '결과에 담는다(드롭샷 위장)');
    includes(readRoot('test/run.js'), 'test/ux1224-1600.test.js', '이 시험이 실행 목록에 있다');
  });

  /* =========================================================
   * 1. 손목·TFCC 보호 · 척측 지지 & 전완 안정화
   * ========================================================= */

  test('손목·TFCC: 일반 상태는 4단계 예방 루틴(prevent) — 척측 지지·DRUJ 안정근·상지 유연성·복귀 기준', function () {
    var g = AI.wristTfccGuide(guideEntry({ weakness: ['드라이브'], note: '가벼운 스트록', done: ['코어'] }), 'C조');
    eq(g.on, true, '일반 상태에도 켜짐');
    eq(g.level, 'prevent', 'prevent 단계');
    eq(g.guarded, false, '가드 아님');
    eq(g.minutes, 10, 'C~B조 10분');
    eq(g.tier, 'mid', 'C조 = mid');
    eq(g.tierLabel, 'C~B조', '급수 라벨');
    eq(g.steps.length, 4, '예방 루틴 4단계');
    eq(g.title, '손목·TFCC 보호 · 척측 지지 & 전완 안정화', '제목');
    eq(g.label, '4주 지지 → 3~4주 안정화 → 4주 재훈련', '이름표');
    eq(g.why.length, 0, 'prevent 이유 없음');
    eq(g.perWeekLabel, '4주 지지 → 3~4주 안정화 → 4주 재훈련', '단계 라벨');
    var names = g.steps.map(function (s) { return s.name; }).join(' ');
    includes(names, '척측 지지 보조기 4주', '1단계 척측 지지');
    includes(names, 'DRUJ 동적 안정근', '2단계 DRUJ 동적 안정근');
    includes(names, '상지 유연성', '3단계 상지 유연성');
    includes(names, '복귀 기준', '4단계 복귀 기준');
    var hows = g.steps.map(function (s) { return s.how; }).join(' ');
    includes(hows, '통증 3/10 이하', '통증 3/10 기준');
    includes(hows, '전완 근육', '상지 유연성 스트레칭');
    includes(hows, '4주 지지(보조기) → 3~4주 DRUJ 동적 안정근 강화 → 4주 협응 재훈련', '단계별 순서');
    var cue = g.cue.join(' ');
    includes(cue, '척측 지지 보조기', '척측 지지 큐');
    includes(cue, 'DRUJ', 'DRUJ 큐');
    includes(cue, '상지 유연성', '유연성 큐');
    includes(cue, '4주 지지 → 3~4주 DRUJ 동적 안정근 → 4주 협응 재훈련', '단계 순서 큐');
    includes(g.advice, '4단계 예방', '한 줄 처방');
    includes(g.brief, '손목·TFCC 예방', '요약');
    var an = analyze({ cond: 7, intensity: 5, minutes: 50, weakness: ['헤어핀'], note: '가벼운 스트록', pain: [] });
    eq(an.wristTfcc.level, 'prevent', 'analyze prevent');
    eq(an.insights.map(function (i) { return i.label; }).indexOf('손목·TFCC 보호 · 척측 지지 & 전완 안정화'), -1,
      'prevent 카드는 진단 줄을 늘리지 않는다');
    ok(!an.care.rehab.some(function (s) { return String(s).indexOf('손목·TFCC 예방') === 0; }), '회복 처방도 늘리지 않는다');
  });

  test('손목·TFCC: 급수 3분기(초심~D조 / C~B조 / A조~자강·선수부) 맞춤 도구·세트', function () {
    var low = AI.wristTfccGuide(guideEntry({}), { level: '초심', discipline: '복식' });
    eq(low.tier, 'low', '초심 = low');
    eq(low.tierLabel, '초심~D조', 'low 라벨');
    eq(low.minutes, 10, 'low 10분');
    includes(low.steps[0].name, '척측 지지 보조기 4주', 'low 척측 지지');
    includes(low.steps[1].name, '손목 중립 버티기 5초 × 8회 × 2세트', 'low 맨손·물병 5초 × 8회 × 2세트');
    includes(low.cue.join(' '), '0.5L 물병', 'low 코치 포인트');
    eq(AI.wristTfccGuide(guideEntry({}), 'D조').tier, 'low', 'D조 = low');

    var mid = AI.wristTfccGuide(guideEntry({}), 'B조');
    eq(mid.tier, 'mid', 'B조 = mid');
    includes(mid.steps[1].name, '0.5kg 손목 버티기·회전 저항 5초 × 10회 × 3세트', 'mid 0.5kg 5초 × 10회 × 3세트');
    includes(mid.steps[2].name, '30초 × 좌우 2세트', 'mid 스트레칭 30초');
    eq(AI.wristTfccGuide(guideEntry({}), 'C조').tier, 'mid', 'C조 = mid');

    var high = AI.wristTfccGuide(guideEntry({}), 'A조');
    eq(high.tier, 'high', 'A조 = high');
    eq(high.tierLabel, 'A조~자강·선수부', 'high 라벨');
    includes(high.steps[1].name, '1kg 손목 버티기·회전 저항 5초 × 12회 × 3세트', 'high 1kg 회전 저항');
    includes(high.steps[1].name, '손목 신근 편심 15회 × 3세트', 'high 손목 신근 편심');
    includes(high.cue.join(' '), '1~1.5kg', 'high 코치 포인트');
    eq(AI.wristTfccGuide(guideEntry({}), '선수부').tier, 'high', '선수부 = high');
    eq(AI.wristTfccGuide(guideEntry({}), '자강').tier, 'high', '자강 = high');
    var highDetail = AI.wristTfccGuide(guideEntry({ note: '손목 TFCC 루틴 알려줘' }), '선수부');
    eq(highDetail.level, 'detail', '선수부 상세');
    eq(highDetail.minutes, 12, '상세 12분');
    includes(highDetail.steps[1].name, '1~1.5kg 회전 저항 5초 × 12회 × 3세트', 'high 상세 회전 저항');
    includes(highDetail.steps[1].name, '협응 재훈련', 'high 상세 협응 재훈련');
  });

  test('손목·TFCC: 손목·TFCC·척측·손바닥·손등·손가락 키워드는 4단계 상세(detail)', function () {
    ['손목', 'TFCC', '척측', '손바닥', '손등', '손가락', '새끼손가락'].forEach(function (w) {
      var g = AI.wristTfccGuide(guideEntry({ note: w + ' 루틴 알려줘' }), 'C조');
      eq(g.on, true, w + ' 켜짐');
      eq(g.level, 'detail', w + ' = detail');
      eq(g.guarded, false, w + ' 가드 아님');
      eq(g.steps.length, 4, w + ' 상세 4단계');
      eq(g.minutes, 12, w + ' 상세 12분');
      includes(g.label, '상세 안내', w + ' 상세 이름표');
      includes(g.why.join(' '), '메모', w + ' why 메모');
      includes(g.advice, '상세 루틴 4단계', w + ' 상세 처방');
    });
    var past = AI.wristTfccGuide(guideEntry({ pain: ['손목'], todayPains: [] }), 'C조');
    eq(past.level, 'detail', '지난 일지 손목 통증(오늘 아님) = detail');
    includes(past.why.join(' '), '최근 일지', '최근 일지 why');
    var weak = AI.wristTfccGuide(guideEntry({ weakness: ['손목'] }), 'C조');
    eq(weak.level, 'detail', '약점 손목 = detail');
    includes(weak.why.join(' '), '약점', '약점 why');
    var plan = AI.wristTfccGuide(guideEntry({ plan: '손목 안정화 10분' }), 'C조');
    eq(plan.level, 'detail', '훈련계획 = detail');
    var done = AI.wristTfccGuide(guideEntry({ done: ['손목 스트레칭'] }), 'C조');
    eq(done.level, 'detail', '완료훈련 = detail');
    var anPlan = analyze({ cond: 7, intensity: 5, weakness: [], note: '', pain: [], pro: { '하체': '손목 안정화 보강' } });
    eq(anPlan.wristTfcc.level, 'detail', 'analyze 가 draft.pro 훈련계획 키워드를 읽는다');
  });

  test('손목·TFCC: 오늘 손목 통증·메모 통증은 pain(guarded) — 강한 스매시·백핸드·손목 비틀기 제외, 8분', function () {
    [
      { note: '손목이 뻐근해요' },
      { note: '손목이 아파요' },
      { note: 'TFCC가 아파요' },
      { note: '척측이 아파요' },
      { note: '손바닥이 아파요' },
      { note: '손등에 통증이 있어요' },
      { pain: ['손목'], todayPains: ['손목'] }
    ].forEach(function (c, i) {
      var g = AI.wristTfccGuide(guideEntry(Object.assign({ cond: 7, intensity: 5 }, c)), 'C조');
      eq(g.on, true, '통증 케이스 ' + i + ' 켜짐');
      eq(g.level, 'pain', '통증 케이스 ' + i + ' = pain');
      eq(g.guarded, true, '통증 케이스 ' + i + ' 가드');
      eq(g.minutes, 8, '통증 케이스 ' + i + ' 8분');
      eq(g.steps.length, 4, '통증 케이스 ' + i + ' 4단계');
      includes(g.label, '통증 — 가벼운 안정근·유연성', '통증 케이스 ' + i + ' 이름표');
      includes(g.brief, '손목·TFCC 통증', '통증 케이스 ' + i + ' 요약');
      var txt = g.guardLine + ' ' + g.steps.map(function (s) { return s.name + ' ' + s.how; }).join(' ') + ' ' + g.advice;
      includes(txt, '강한 스매시', '통증 케이스 ' + i + ' 강한 스매시 제외');
      includes(txt, '백핸드 강타', '통증 케이스 ' + i + ' 백핸드 강타 제외');
      includes(txt, '손목 비틀기', '통증 케이스 ' + i + ' 손목 비틀기 제외');
      includes(txt, '무거운 그립', '통증 케이스 ' + i + ' 무거운 그립 제외');
      includes(txt, '척측 지지', '통증 케이스 ' + i + ' 척측 지지');
      includes(txt, '3/10', '통증 케이스 ' + i + ' 통증 3/10 기준');
      excludes(g.steps.map(function (s) { return s.name; }).join(' '), '15회 × 3세트', '통증 날에는 3세트 강화 없음');
    });
    var knee = AI.wristTfccGuide(guideEntry({ note: '무릎이 뻐근해요' }), 'C조');
    eq(knee.level, 'prevent', '손목과 상관없는 뻐근함은 prevent');
    eq(knee.guarded, false, '손목과 상관없으면 가드 아님');
  });

  test('손목·TFCC: 욱신거림·붓기·비틀기/쥐기 불가는 acute(guarded) — 오늘 훈련 중단·척측 보조기 고정 준비·정형외과', function () {
    [
      '손목이 욱신거려요',
      '손목이 부었어요',
      '손목이 아파서 비틀기 힘들어요',
      '손목 통증 때문에 주전자를 못 들어요',
      '손목이 아파서 문고리를 못 잡아요',
      'TFCC가 아파서 물건 들기 힘들어요'
    ].forEach(function (note, i) {
      var g = AI.wristTfccGuide(guideEntry({ note: note, cond: 7, intensity: 5 }), 'C조');
      eq(g.on, true, '급성 케이스 ' + i + ' 켜짐');
      eq(g.level, 'acute', '급성 케이스 ' + i + ' = acute');
      eq(g.guarded, true, '급성 케이스 ' + i + ' 가드');
      eq(g.minutes, 0, '급성 케이스 ' + i + ' 운동 시간 0');
      eq(g.steps.length, 4, '급성 케이스 ' + i + ' 4단계');
      includes(g.label, '급성', '급성 케이스 ' + i + ' 이름표');
      includes(g.brief, '손목·TFCC 급성', '급성 케이스 ' + i + ' 요약');
      var txt = g.steps.map(function (s) { return s.name + ' ' + s.how; }).join(' ') + ' ' + g.advice + ' ' + g.guardLine;
      includes(txt, '중단', '급성 케이스 ' + i + ' 즉시 중단');
      includes(txt, '정형외과', '급성 케이스 ' + i + ' 정형외과 진료');
      includes(txt, '4주 고정', '급성 케이스 ' + i + ' 4주 고정 준비');
      includes(txt, '척측 지지 보조기', '급성 케이스 ' + i + ' 척측 지지 보조기');
      includes(txt, '냉찜질', '급성 케이스 ' + i + ' 냉찜질 안내');
    });
    var knee = AI.wristTfccGuide(guideEntry({ note: '무릎이 욱신거려요', cond: 7, intensity: 5 }), 'C조');
    eq(knee.level, 'prevent', '손목과 상관없는 욱신거림은 급성이 아님');
    eq(knee.guarded, false, '손목과 상관없는 욱신거림으로 가드되지 않음');
  });

  test('손목·TFCC: 컨디션 4 이하 가드 — 가벼운 안정근·유연성 60%, 약 8분', function () {
    var c4 = AI.wristTfccGuide(guideEntry({ cond: 4 }), 'C조');
    eq(c4.level, 'prevent', '단계는 prevent 유지');
    eq(c4.guarded, true, '컨디션 4 = 가드');
    eq(c4.minutes, 8, '가드 8분');
    eq(c4.steps.length, 4, '가드 4단계');
    includes(c4.label, '가드 · 가벼운 안정근·유연성', '가드 이름표');
    includes(c4.guardLine, '컨디션 4', '가드 줄에 컨디션');
    includes(c4.guardLine, '강한 스매시', '가드 줄 강한 스매시 제외');
    includes(c4.guardLine, '60%', '가드 줄 강도 60%');
    includes(c4.guardLine, '3/10', '가드 줄 3/10 기준');
    var txt = c4.steps.map(function (s) { return s.name + ' ' + s.how; }).join(' ');
    includes(txt, '손목 중립 버티기 5초 × 8회 × 2세트 (강도 60%)', '가벼운 안정근 60%');
    includes(txt, '상지 유연성', '유연성 스트레칭');
    includes(c4.advice, '손목 중립 버티기 5초 × 8회 × 2세트', '오늘 이렇게 가드 안내');
    includes(c4.brief, '손목·TFCC 가드', '요약에 가드');
    excludes(c4.steps[0].name, '4주', '가드 날에는 4주 지지 코스 없음');
    var c5 = AI.wristTfccGuide(guideEntry({ cond: 5 }), 'C조');
    eq(c5.guarded, false, '컨디션 5는 가드 아님');
    includes(c5.steps[0].name, '척측 지지 보조기 4주', '컨디션 5는 예방 루틴');
  });

  test('손목·TFCC: 근거에 DOI 3편·PMID 30676202와 수치가 적혀 있다', function () {
    ['10.1123/jsr.2018-0095', '10.1142/s2424835526500451', '10.12691/ajssm-7-1-3'].forEach(function (d) {
      includes(AI.WRIST_TFCC_LOAD.source, d, 'DOI ' + d);
    });
    includes(AI.WRIST_TFCC_LOAD.source, '30676202', 'PMID 30676202');
    includes(AI.WRIST_TFCC_LOAD.source, 'Abdelmegeed', 'Abdelmegeed');
    includes(AI.WRIST_TFCC_LOAD.source, 'Teh', 'Teh');
    includes(AI.WRIST_TFCC_LOAD.source, 'Senadheera', 'Senadheera');
    var st = AI.WRIST_TFCC_LOAD_STATS;
    eq(st.minutes, 10, '10분');
    eq(st.detailMinutes, 12, '상세 12분');
    eq(st.painMinutes, 8, '통증 8분');
    eq(st.lightMinutes, 8, '가드 8분');
    eq(st.painSafeMax, 3, '통증 기준 3/10');
    eq(st.condGuardMax, 4, '컨디션 가드 4');
    eq(st.guardSpeedPct, 60, '가드 60%');
    eq(st.braceWeeks, 4, '4주 고정');
    eq(st.drujWeeksMin, 3, 'DRUJ 3주');
    eq(st.drujWeeksMax, 4, 'DRUJ 4주');
    eq(st.neuromuscWeeks, 4, '재훈련 4주');
    eq(st.nprsDrop, 4, '통증 평균 4점 감소');
    eq(st.surgeryCases, 0, '1년 내 수술 0건');
    eq(st.followUpMonths, 12, '1년 추적');
    eq(st.upperLimbTendinopathyPct, 28, '상지 건병증 28%');
    eq(st.wristPct, 4, '손목 4%');
    eq(st.handPct, 4, '손 4%');
    eq(st.pThreshold, 0.05, 'p < 0.05');
    eq(st.steps, 4, '예방 4단계');
    eq(st.detailSteps, 4, '상세 4단계');
    eq(st.painSteps, 4, '통증 4단계');
    eq(st.lightSteps, 4, '가드 4단계');
    eq(st.acuteSteps, 4, '급성 4단계');
    eq(st.tiers, 3, '급수 3단계');
    eq(st.doiCount, 3, 'DOI 3편');
    eq(st.pmidCount, 1, 'PMID 1편');
    var g = AI.wristTfccGuide(guideEntry({}), 'C조');
    includes(g.line, '척측 지지 보조기 단독', '본문 보조기 단독');
    includes(g.line, '보조기 + 강화운동', '본문 보조기+강화운동');
    includes(g.line, '통증·기능·악력', '본문 통증·기능·악력');
    includes(g.line, '4주 고정', '본문 4주 고정');
    includes(g.line, '3~4주 DRUJ 동적 안정근 강화', '본문 3~4주 DRUJ');
    includes(g.line, '4주 협응 재훈련', '본문 4주 협응 재훈련');
    includes(g.line, '평균 4점', '본문 평균 4점');
    includes(g.line, '1년 안에 수술로 이어진 경우가 없었습니다', '본문 수술 0건');
    includes(g.line, '28%(손목 4%·손 4%)', '본문 28%·손목 4%·손 4%');
    includes(g.line, '상지 유연성 루틴', '본문 상지 유연성');
    includes(g.sourceShort, '참고 논문', '참고 논문 한 줄');
    includes(g.sourceShort, 'Abdelmegeed 2019', 'Abdelmegeed 2019 표기');
    includes(g.sourceShort, 'Teh 2026', 'Teh 2026 표기');
    includes(g.sourceShort, 'Senadheera 2019', 'Senadheera 2019 표기');
    excludes(g.line + g.sourceShort + g.cue.join(' '), 'p < 0.05', '화면 문구에 p값 없음');
    excludes(g.line + g.sourceShort + g.cue.join(' '), '신경근', '화면 문구에 전문용어 신경근 없음');
  });

  /* =========================================================
   * 2. 드롭샷 · 리버스 슬라이스 감각 & 준비 자세 통일
   * ========================================================= */

  test('드롭샷 위장: 키워드가 없어도 base 단계 기본 접힘 카드로 켜진다', function () {
    var g = AI.dropShotDisguiseGuide(guideEntry({ weakness: ['드라이브'], note: '가벼운 스트록', done: ['코어'] }),
      { level: 'C조', discipline: '복식' });
    eq(g.on, true, '기본 카드로 켜짐');
    eq(g.level, 'base', 'base 단계');
    eq(g.guarded, false, '가드 아님');
    eq(g.title, '드롭샷 · 리버스 슬라이스 감각 & 준비 자세 통일', '제목');
    eq(g.tier, 'mid', 'C조 = mid');
    eq(g.tierLabel, 'C조·B조', '급수 라벨');
    eq(g.mode, 'doubles', '복식 = doubles');
    eq(g.minutes, 8, '복식 8분');
    eq(g.drills.length, 2, '기본 드릴 2개');
    eq(g.why.length, 0, 'base 이유 없음');
    includes(g.reason, '기본 드롭샷 가이드', 'base 안내 문장');
    includes(g.label, '약 8분', '이름표에 시간');
    includes(g.brief, '드롭샷 위장', '요약');
    var an = analyze({ cond: 7, intensity: 5, weakness: ['드라이브'], note: '가벼운 스트록', done: [], pain: [] },
      { level: 'C조', discipline: '복식' });
    eq(an.dropShotDisguise.level, 'base', 'analyze base');
    eq(an.insights.map(function (i) { return i.label; }).indexOf('드롭샷 · 리버스 슬라이스 감각 & 준비 자세 통일'), -1,
      'base 카드는 진단 줄을 늘리지 않는다');
    ok(!an.care.rehab.some(function (s) { return String(s).indexOf('드롭샷·리버스 슬라이스 —') === 0; }), '회복 처방도 늘리지 않는다');
  });

  test('드롭샷 위장: 약점 키워드가 weak, 메모·훈련계획은 note·plan 단계다', function () {
    ['드롭샷', '드롭', '리버스 슬라이스', '슬라이스', '커트', '컷', '페이크', '속임수'].forEach(function (w) {
      var g = AI.dropShotDisguiseGuide(guideEntry({ weakness: [w] }), { level: 'C조', discipline: '복식' });
      eq(g.on, true, w + ' 약점이면 켜짐');
      eq(g.level, 'weak', w + ' = weak');
      eq(g.guarded, false, w + ' 통증·저컨디션 없으면 가드 아님');
      includes(g.why.join(' '), '약점', w + ' why 약점');
      eq(g.drills.length, 2, w + ' 드릴 2개');
    });
    var note = AI.dropShotDisguiseGuide(guideEntry({ note: '리버스 슬라이스가 안 된다' }), { level: 'C조', discipline: '단식' });
    eq(note.on, true, '메모로 켜짐');
    eq(note.level, 'note', 'note 단계');
    includes(note.why.join(' '), '메모', 'note why');
    var plan = AI.dropShotDisguiseGuide(guideEntry({ plan: '드롭샷 위장 드릴 10분' }), { level: 'C조', discipline: '단식' });
    eq(plan.on, true, '훈련계획으로 켜짐');
    eq(plan.level, 'plan', 'plan 단계');
    includes(plan.why.join(' '), '훈련계획', 'plan why');
    var anPlan = analyze({ cond: 7, intensity: 5, weakness: [], note: '', pain: [], pro: { '전술': '드롭샷 연습' } },
      { level: 'C조', discipline: '복식' });
    eq(anPlan.dropShotDisguise.level, 'plan', 'analyze 가 draft.pro 훈련계획 키워드를 읽는다');
    eq(anPlan.dropShotDisguise.tier, 'mid', '급수 유지');
    var plainWeak = AI.dropShotDisguiseGuide(guideEntry({ weakness: ['서브'] }), { level: 'C조', discipline: '복식' });
    eq(plainWeak.level, 'base', '단순 서브 약점만으로는 base');
  });

  test('드롭샷 위장: 급수 3분기 × 단식/복식 분기(세트·드릴·문구)', function () {
    var lowD = AI.dropShotDisguiseGuide(guideEntry({ weakness: ['드롭샷'] }), { level: '초심', discipline: '복식' });
    eq(lowD.tier, 'low', '초심 = low');
    eq(lowD.tierLabel, '초심·D조', '초심 라벨');
    eq(lowD.mode, 'doubles', '복식 = doubles');
    eq(lowD.minutes, 8, '복식 8분');
    eq(lowD.drills[0].sets, '8개 × 2세트', '초심·D조 복식 8개 × 2세트');
    var lowDtxt = lowD.cue.join(' ') + ' ' + lowD.line + ' ' + lowD.drills.map(function (x) { return x.name + ' ' + x.how; }).join(' ');
    includes(lowDtxt, '라켓면 각도', '초심 라켓면 각도');
    includes(lowDtxt, '같은 준비 자세', '초심 같은 준비 자세');
    includes(lowDtxt, '손목 힘을 빼고', '초심 손목 힘 빼기');
    var lowS = AI.dropShotDisguiseGuide(guideEntry({ weakness: ['슬라이스'] }), { level: 'D조', discipline: '단식' });
    eq(lowS.tier, 'low', 'D조 = low');
    eq(lowS.mode, 'singles', '단식 = singles');
    eq(lowS.minutes, 10, '단식 10분');
    eq(lowS.drills[0].sets, '8개 × 2세트', '초심·D조 단식 8개 × 2세트');
    var lowStxt = lowS.line + ' ' + lowS.cue.join(' ') + ' ' + lowS.drills.map(function (x) { return x.name + ' ' + x.how; }).join(' ');
    includes(lowStxt, '준비 높이', '초심 단식 준비 높이');
    includes(lowStxt, '상체 각도', '초심 단식 상체 각도');

    var midD = AI.dropShotDisguiseGuide(guideEntry({ weakness: ['리버스 슬라이스'] }), { level: 'B조', discipline: '복식' });
    eq(midD.tier, 'mid', 'B조 = mid');
    eq(midD.tierLabel, 'C조·B조', 'C조·B조 라벨');
    eq(midD.drills[0].sets, '10구 × 3세트', 'C조·B조 복식 10구 × 3세트');
    var midDtxt = midD.line + ' ' + midD.reason + ' ' + midD.cue.join(' ') + ' ' + midD.drills.map(function (x) { return x.name + ' ' + x.how; }).join(' ');
    includes(midDtxt, '어깨 외전', '어깨 외전');
    includes(midDtxt, '스매시', '스매시 유사 준비');
    includes(midDtxt, '라켓면 각도', '라켓면 각도');
    includes(midDtxt, '수직(상하)', '수직 움직임 협응');
    includes(midDtxt, '상체 각도', '상체 각도');
    includes(midDtxt, '라켓 헤드', '라켓 헤드 속도');
    var midS = AI.dropShotDisguiseGuide(guideEntry({ weakness: ['커트'] }), { level: 'C조', discipline: '단식' });
    eq(midS.mode, 'singles', 'C조 단식 = singles');
    eq(midS.drills[0].sets, '10개 × 3세트', 'C조·B조 단식 10개 × 3세트');
    includes(midS.reason + ' ' + midS.cue.join(' '), '구간 소요시간', '단식 구간 소요시간');
    includes(midS.drills.map(function (x) { return x.name + ' ' + x.how; }).join(' '), '중심을 살짝 낮추고', '단식 중심 하강');

    var highD = AI.dropShotDisguiseGuide(guideEntry({ weakness: ['페이크'] }), { level: 'A조', discipline: '복식' });
    eq(highD.tier, 'high', 'A조 = high');
    eq(highD.tierLabel, 'A조~자강·선수부', '고급 라벨');
    eq(highD.drills[0].sets, '12구 × 3세트', 'A조~선수부 복식 12구 × 3세트');
    var highDtxt = highD.line + ' ' + highD.reason + ' ' + highD.cue.join(' ') + ' ' + highD.drills.map(function (x) { return x.name + ' ' + x.how; }).join(' ');
    includes(highDtxt, '손목 신근', '손목 신근');
    includes(highDtxt, '편심', '손목 신근 편심');
    includes(highDtxt, '스매시·클리어·드롭', '스매시·클리어·드롭');
    includes(highDtxt, '페이크', '페이크');
    var highS = AI.dropShotDisguiseGuide(guideEntry({ weakness: ['컷'] }), { level: '선수부', discipline: '단식' });
    eq(highS.tier, 'high', '선수부 = high');
    eq(highS.drills[0].sets, '12개 × 3세트', 'A조~선수부 단식 12개 × 3세트');
    eq(AI.dropShotDisguiseGuide(guideEntry({}), { level: '자강', discipline: '단식' }).tier, 'high', '자강 = high');
    eq(AI.dropShotDisguiseGuide(guideEntry({}), { level: 'C조', discipline: '혼합복식' }).mode, 'doubles', '혼합복식 = doubles');
    eq(AI.dropShotDisguiseGuide(guideEntry({}), { level: 'C조', discipline: 'doubles' }).mode, 'doubles', '영문 doubles');
    eq(AI.dropShotDisguiseGuide(guideEntry({}), { level: 'C조', discipline: 'singles' }).mode, 'singles', '영문 singles');
    eq(AI.dropShotDisguiseGuide(guideEntry({}), { level: 'C조', discipline: '' }).mode, 'singles', '종목 없음 = singles');
  });

  test('드롭샷 위장: 컨디션 4 이하·어깨·팔꿈치·손목 통증이면 폼 체크 60% 가드', function () {
    var c4 = AI.dropShotDisguiseGuide(guideEntry({ weakness: ['드롭샷'], cond: 4 }), { level: 'C조', discipline: '복식' });
    eq(c4.guarded, true, '컨디션 4 = 가드');
    eq(c4.drills.length, 1, '가드 드릴 1개');
    includes(c4.drills[0].name, '폼 체크', '폼 체크');
    includes(c4.drills[0].name, '강도 60%', '강도 60%');
    eq(c4.minutes, 5, '복식 가드 5분');
    eq(c4.drills[0].sets, '8개 × 2세트', 'mid 가드 8개 × 2세트');
    includes(c4.guardLine, '컨디션 4', '가드 줄에 컨디션');
    includes(c4.guardLine, '풀파워 스매시', '풀파워 스매시 제한');
    includes(c4.guardLine, '오버헤드 스윙', '오버헤드 스윙 제한');
    includes(c4.guardLine, '60%', '가드 줄 60%');
    includes(c4.advice, '폼 체크', '오늘 이렇게 가드 안내');
    includes(c4.brief, '강도 60%', '요약에 강도 60%');
    includes(c4.line, '가벼운 드롭샷 폼 체크', '가드 본문 줄');
    excludes(c4.line, '12구 × 3세트', '가드 본문에 원래 세트 수 없음');
    ['어깨', '팔꿈치', '손목'].forEach(function (p) {
      var g = AI.dropShotDisguiseGuide(guideEntry({ weakness: ['드롭'], pain: [p] }), { level: 'C조', discipline: '단식' });
      eq(g.guarded, true, p + ' 통증 = 가드');
      includes(g.guardLine, p, p + ' 가드 줄');
      eq(g.minutes, 6, p + ' 단식 가드 6분');
      includes(g.drills[0].name, '폼 체크', p + ' 가드 드릴');
      includes(g.cue.join(' '), p, p + ' 코치 포인트 가드');
    });
    var memoPain = AI.dropShotDisguiseGuide(guideEntry({ weakness: ['드롭'], note: '어깨가 아파요' }), { level: 'C조', discipline: '복식' });
    eq(memoPain.guarded, true, '메모 어깨 통증도 가드');
    eq(AI.dropShotDisguiseGuide(guideEntry({ weakness: ['드롭'], cond: 4 }), { level: '초심', discipline: '복식' }).drills[0].sets, '6개 × 1세트', 'low 가드 6개 × 1세트');
    eq(AI.dropShotDisguiseGuide(guideEntry({ weakness: ['드롭'], cond: 4 }), { level: '선수부', discipline: '복식' }).drills[0].sets, '10개 × 2세트', 'high 가드 10개 × 2세트');
    var notGuard = AI.dropShotDisguiseGuide(guideEntry({ weakness: ['드롭'], cond: 5, pain: [] }), { level: 'C조', discipline: '복식' });
    eq(notGuard.guarded, false, '컨디션 5·통증 없음은 가드 아님');
    eq(notGuard.drills.length, 2, '가드 아닐 때 드릴 2개');
    var otherPain = AI.dropShotDisguiseGuide(guideEntry({ weakness: ['드롭'], pain: ['무릎'] }), { level: 'C조', discipline: '복식' });
    eq(otherPain.guarded, false, '어깨·팔꿈치·손목이 아닌 통증은 가드 아님');
  });

  test('드롭샷 위장: 근거에 DOI 2편·ISBS 2편과 수치가 적혀 있다', function () {
    ['10.5103/kjsb.2005.15.1.221', '10.5297/ser.1304.006'].forEach(function (d) {
      includes(AI.DROP_SHOT_DISGUISE.source, d, 'DOI ' + d);
    });
    includes(AI.DROP_SHOT_DISGUISE.source, 'Liao', 'Liao');
    includes(AI.DROP_SHOT_DISGUISE.source, 'ISBS', 'ISBS');
    includes(AI.DROP_SHOT_DISGUISE.source, 'Tsai', 'Tsai');
    var st = AI.DROP_SHOT_DISGUISE_STATS;
    eq(st.minutesSingles, 10, '단식 10분');
    eq(st.minutesDoubles, 8, '복식 8분');
    eq(st.guardMinutesSingles, 6, '단식 가드 6분');
    eq(st.guardMinutesDoubles, 5, '복식 가드 5분');
    eq(st.guardSpeedPct, 60, '가드 60%');
    eq(st.condGuardMax, 4, '컨디션 가드 4');
    eq(st.eliteN, 8, '엘리트 남자 8명');
    eq(st.samplingHz, 300, '300Hz');
    eq(st.liaoYear, 2014, 'Liao 2014');
    eq(st.kjsbYear, 2005, '한국운동역학회지 2005');
    eq(st.chenYear, 2011, 'Chen & Ku 2011');
    eq(st.tsaiYear, 2000, 'Tsai 2000');
    eq(st.tiers, 3, '급수 3단계');
    eq(st.disciplines, 2, '단식/복식 2');
    eq(st.doiCount, 2, 'DOI 2편');
    eq(st.isbsCount, 2, 'ISBS 2편');
    var g = AI.dropShotDisguiseGuide(guideEntry({ weakness: ['리버스 슬라이스'] }), { level: 'C조', discipline: '복식' });
    var evidence = g.line + ' ' + g.reason + ' ' + g.cue.join(' ') + ' ' + g.drills.map(function (d) { return d.name + ' ' + d.how; }).join(' ');
    includes(evidence, '엘리트 남자 8명', '엘리트 남자 8명');
    includes(evidence, '300Hz', '300Hz');
    includes(evidence, '어깨 외전', '어깨 외전');
    includes(evidence, '라켓면 각도', '라켓면 각도');
    includes(evidence, '한국운동역학회지 2005', '한국운동역학회지 2005');
    includes(evidence, '중심', '중심 하강');
    includes(evidence, '라켓 헤드', '라켓 헤드 속도');
    includes(evidence, '수직(상하)', '수직(상하) 움직임');
    includes(evidence, '상체 각도', '상체 각도');
    includes(evidence, '손목 신근', '손목 신근');
    includes(evidence, '편심', '편심 수축');
    includes(g.sourceShort, '참고 논문', '참고 논문 한 줄');
    includes(g.sourceShort, 'Liao 2014', 'Liao 2014 표기');
    includes(g.sourceShort, '한국운동역학회지 2005', '한국운동역학회지 2005 표기');
    includes(g.sourceShort, 'Chen & Ku 2011', 'Chen & Ku 2011 표기');
    includes(g.sourceShort, 'Tsai 2000', 'Tsai 2000 표기');
  });

  /* =========================================================
   * 3. 직접 호출 · 순수성
   * ========================================================= */

  test('12-24 16시 직접 호출: 급수 문자열 하나·entry.discipline·순수성', function () {
    var n = AI.dropShotDisguiseGuide({ weakness: ['드롭샷'], cond: 7 }, 'A조');
    eq(n.tier, 'high', '급수 문자열 하나도 받는다');
    var byEntry = AI.dropShotDisguiseGuide({ weakness: ['드롭샷'], cond: 7, discipline: '복식' }, { level: 'C조' });
    eq(byEntry.mode, 'doubles', 'entry.discipline 으로도 복식 분기');
    var e = AI.wristTfccGuide({ note: '손목이 뻐근해요' }, 'C조');
    eq(e.level, 'pain', '손목·TFCC 급수 문자열 하나도 받는다');
    var eStr = AI.wristTfccGuide({ note: '손목 루틴' }, '초심');
    eq(eStr.level, 'detail', '손목·TFCC 문자열 프로필 detail');
    eq(eStr.tier, 'low', '손목·TFCC 문자열 프로필 tier');

    var entry = { weakness: ['드롭샷', '손목'], note: '손목이 뻐근해요', done: ['풋워크'], cond: 4, intensity: 7,
      pain: ['손목', '무릎'], todayPains: ['손목', '무릎'], plan: '드롭샷 위장 10분', discipline: '복식' };
    var profile = { level: 'C조', discipline: '복식' };
    var snapshot = JSON.stringify(entry) + JSON.stringify(profile);
    var e1 = AI.wristTfccGuide(entry, profile), e2 = AI.wristTfccGuide(entry, profile);
    var n1 = AI.dropShotDisguiseGuide(entry, profile), n2 = AI.dropShotDisguiseGuide(entry, profile);
    eq(JSON.stringify(entry) + JSON.stringify(profile), snapshot, '입력 그대로');
    eq(JSON.stringify(e1), JSON.stringify(e2), '손목·TFCC 같은 결과');
    eq(JSON.stringify(n1), JSON.stringify(n2), '드롭샷 위장 같은 결과');
  });

  /* =========================================================
   * 4. 화면 — 두 카드가 네트 플레이 뒤에 기본 접힘으로 서고, 제목 숫자와 실제 카드 수가 같다
   * ========================================================= */

  test('12-24 16시 화면: 두 카드가 네트 플레이 뒤에 기본 접힘으로 서고, 카드 수 제목과 맞다', function () {
    var draft = { cond: 7, intensity: 5, minutes: 60, weakness: ['드라이브'], done: [], pain: [], note: '' };
    var an = analyze(draft, { level: 'C조', discipline: '복식' });
    ok(an.wristTfcc.on && an.wristTfcc.level === 'prevent', '손목·TFCC prevent');
    ok(an.dropShotDisguise.on && an.dropShotDisguise.level === 'base', '드롭샷 위장 base');
    var html = BM.views.log.render(logState(an, draft, { level: 'C조', discipline: '복식' }));
    var npAt = html.indexOf('data-net-play-transition=');
    var wtAt = html.indexOf('data-wrist-tfcc=');
    var dsAt = html.indexOf('data-drop-shot-disguise=');
    ok(npAt >= 0 && wtAt > npAt, '손목·TFCC 카드는 네트 플레이 뒤');
    ok(dsAt > wtAt, '드롭샷 위장 카드는 손목·TFCC 뒤');
    includes(html, 'data-fold="wrist-tfcc"', '손목·TFCC 접기');
    includes(html, 'data-fold="drop-shot-disguise"', '드롭샷 위장 접기');
    includes(html, 'data-wrist-tfcc="prevent"', '손목·TFCC prevent 속성');
    includes(html, 'data-wrist-tfcc-tier="mid"', '손목·TFCC 급수 속성');
    includes(html, 'data-drop-shot-disguise="base"', '드롭샷 위장 base 속성');
    includes(html, 'data-drop-shot-disguise-mode="doubles"', '드롭샷 위장 종목 속성');
    includes(html, 'data-drop-shot-disguise-tier="mid"', '드롭샷 위장 급수 속성');
    includes(html, '예방 루틴', '손목·TFCC 접기 요약');
    includes(html, '약 10분 · C~B조 · 단계 4개', '손목·TFCC 접기 요약 상세');
    includes(html, '드롭샷 위장 · 준비 자세 기본', '드롭샷 위장 접기 요약');
    includes(html, 'C조·B조 · 복식 · 드릴 2개', '드롭샷 위장 접기 요약 급수·종목·드릴');
    ok(!/<details class="fold fold--smash" data-fold="wrist-tfcc" open>/.test(html), '손목·TFCC는 기본 접힘');
    ok(!/<details class="fold fold--smash" data-fold="drop-shot-disguise" open>/.test(html), '드롭샷 위장은 기본 접힘');
    includes(html, '0.5kg 손목 버티기·회전 저항 5초 × 10회 × 3세트', '손목·TFCC 예방 2단계가 화면에');
    includes(html, '평균 4점', '손목·TFCC 근거 수치가 화면에');
    includes(html, '어깨 외전', '드롭샷 위장 근거가 화면에');
    ok(html.indexOf('undefined') < 0, 'undefined 없음');
    ok(html.indexOf('NaN') < 0, 'NaN 없음');
    var sum = detailSummary(html);
    var m = sum.match(/동작·드릴 (\d+)/);
    ok(m, '제목에 동작·드릴 수: ' + sum);
    eq(Number(m[1]), cardCount(html), '제목 숫자 = 실제 카드 수');
  });

  test('12-24 16시 화면: 급수·종목·가드·단계에 따라 카드 본문이 갈린다', function () {
    var d1 = { cond: 7, intensity: 5, weakness: ['리버스 슬라이스'], note: '', pain: [] };
    var an1 = analyze(d1, { level: '초심', discipline: '복식' });
    var html1 = BM.views.log.render(logState(an1, d1, { level: '초심', discipline: '복식' }));
    includes(html1, 'data-drop-shot-disguise="weak"', '드롭샷 위장 weak 속성');
    includes(html1, '초심·D조', '초심·D조 급수 라벨');
    includes(html1, '라켓면 각도', '초심 라켓면 각도');
    includes(html1, '8개 × 2세트', '초심·D조 복식 8개 × 2세트');
    ok(!/<details class="fold fold--smash" data-fold="drop-shot-disguise" open>/.test(html1), '드롭샷 위장 카드 기본 접힘');
    includes(html1, 'data-wrist-tfcc="prevent"', '손목·TFCC prevent 유지');

    var d2 = { cond: 4, intensity: 5, weakness: ['드롭샷'], note: '', pain: ['어깨'] };
    var an2 = analyze(d2, { level: '선수부', discipline: '단식' });
    var html2 = BM.views.log.render(logState(an2, d2, { level: '선수부', discipline: '단식' }));
    includes(html2, 'data-drop-shot-disguise-guard="on"', '드롭샷 위장 가드 속성');
    includes(html2, 'data-drop-shot-disguise-mode="singles"', '단식 속성');
    var text2 = plain(html2);
    includes(text2, '가드 — 폼 체크 60%', '가드 접기 요약');
    includes(text2, '폼 체크', '가드 드릴');
    includes(text2, '강도 60%', '가드 강도');
    includes(text2, '풀파워 스매시', '풀파워 스매시 제한');
    includes(text2, '오버헤드 스윙', '오버헤드 스윙 제한');
    includes(text2, '어깨 통증', '어깨 통증 가드 줄');
    includes(html2, 'data-wrist-tfcc-guard="on"', '컨디션 4 손목·TFCC 가드 속성');

    var d3 = { cond: 7, intensity: 5, weakness: [], note: '손목 TFCC 루틴을 짜고 싶어요', pain: [] };
    var an3 = analyze(d3, { level: 'C조', discipline: '복식' });
    var html3 = BM.views.log.render(logState(an3, d3, { level: 'C조', discipline: '복식' }));
    includes(html3, 'data-wrist-tfcc="detail"', '손목·TFCC detail 속성');
    var text3 = plain(html3);
    includes(text3, '상세 안내', '손목·TFCC 상세 접기 요약');
    includes(text3, '상세 루틴', '손목·TFCC 상세 루틴 제목');
    includes(text3, '0.5~1kg 손목 버티기·회전 저항 5초 × 12회 × 3세트', '손목·TFCC 상세 2단계');
    includes(text3, '상지 유연성', '손목·TFCC 상지 유연성');

    var d4 = { cond: 7, intensity: 5, weakness: [], note: '손목이 뻐근해요', pain: [] };
    var an4 = analyze(d4, { level: 'C조', discipline: '복식' });
    var html4 = BM.views.log.render(logState(an4, d4, { level: 'C조', discipline: '복식' }));
    includes(html4, 'data-wrist-tfcc="pain"', '손목·TFCC pain 속성');
    includes(html4, 'data-wrist-tfcc-guard="on"', '손목·TFCC pain 가드 속성');
    var text4 = plain(html4);
    includes(text4, '통증 — 가벼운 안정근·유연성', '손목·TFCC pain 접기 요약');
    includes(text4, '강한 스매시', '손목·TFCC pain 강한 스매시 제외');
    includes(text4, '손목 비틀기', '손목·TFCC pain 손목 비틀기 제외');

    var d5 = { cond: 7, intensity: 5, weakness: [], note: '손목이 욱신거려요', pain: [] };
    var an5 = analyze(d5, { level: 'C조', discipline: '복식' });
    var html5 = BM.views.log.render(logState(an5, d5, { level: 'C조', discipline: '복식' }));
    includes(html5, 'data-wrist-tfcc="acute"', '손목·TFCC acute 속성');
    includes(html5, 'data-wrist-tfcc-guard="on"', '손목·TFCC acute 가드 속성');
    var text5 = plain(html5);
    includes(text5, '급성 손목·TFCC 보호', '손목·TFCC acute 접기 요약');
    includes(text5, '오늘 훈련 중단', '손목·TFCC acute 중단');
    includes(text5, '정형외과 진료', '손목·TFCC acute 진료');
    includes(text5, '4주 고정', '손목·TFCC acute 4주 고정');
    includes(text5, '냉찜질', '손목·TFCC acute 냉찜질');
  });

  test('12-24 16시 진단: 키워드·통증·급성·가드는 진단 줄에 서고, 여섯 줄을 넘지 않는다', function () {
    var anP = analyze({ cond: 7, intensity: 5, minutes: 50, weakness: [], note: '손목이 뻐근해요', pain: [] }, { discipline: '복식' });
    var labelsP = anP.insights.map(function (i) { return i.label; });
    ok(labelsP.indexOf('손목·TFCC 보호 · 척측 지지 & 전완 안정화') >= 0, '손목 통증 줄: ' + labelsP.join(' | '));
    ok(anP.insights.length <= 6, '여섯 줄 이하: ' + anP.insights.length);
    includes(anP.wristTfcc.rehabLine, '손목·TFCC', '회복 처방 한 줄');

    var anA = analyze({ cond: 5, intensity: 7, minutes: 60, weakness: [], note: '손목이 욱신거려요', pain: [] }, { discipline: '복식' });
    var labelsA = anA.insights.map(function (i) { return i.label; });
    ok(labelsA.indexOf('손목·TFCC 보호 · 척측 지지 & 전완 안정화') >= 0, '손목 급성 줄: ' + labelsA.join(' | '));
    var acuteRow = anA.insights.filter(function (i) { return i.label === '손목·TFCC 보호 · 척측 지지 & 전완 안정화'; })[0];
    eq(acuteRow && acuteRow.icon, 'alert', '급성 줄 아이콘 alert');
    includes(acuteRow ? acuteRow.detail : '', '손목·TFCC 급성', '급성 줄 요약');
    ok(anA.insights.length <= 6, '여섯 줄 이하: ' + anA.insights.length);

    var anD = analyze({ cond: 7, intensity: 5, minutes: 45, weakness: ['리버스 슬라이스'], note: '', pain: [] }, { discipline: '복식' });
    var labelsD = anD.insights.map(function (i) { return i.label; });
    ok(labelsD.indexOf('드롭샷 · 리버스 슬라이스 감각 & 준비 자세 통일') >= 0, '드롭샷 약점 줄: ' + labelsD.join(' | '));
    ok(anD.insights.length <= 6, '여섯 줄 이하: ' + anD.insights.length);
    includes(anD.dropShotDisguise.rehabLine, '드롭샷·리버스 슬라이스', '드롭샷 회복 처방 한 줄');
  });

  /* =========================================================
   * 5. 근거 · 안전 · 보존
   * ========================================================= */

  test('12-24 16시 안전: 새 카드 문구·근거에 실존 선수 이름과 시트 ID가 없다', function () {
    if (!hasNode) return;
    var names = ['김원호', '안세영', '서승재', '박주봉', '김동문', '나경민', '조환비'];
    names = names.concat([['리총', '웨이'].join(''), ['린', '단'].join(''), ['천', '롱'].join('')]);
    var src = readRoot('js/ai.js');
    var at = src.indexOf('손목·TFCC·척측 통증 보호 & 전완·손목 안정화 — 예방·상세·통증·급성 4분기');
    var end = src.indexOf('점프 착지 발 각도 — 아킬레스건 부하', at);
    ok(at > 0 && end > at, '새 두 구간 찾음');
    var block = src.slice(at, end);
    names.forEach(function (n) { excludes(block, n, '새 근거에 ' + n + ' 없음'); });
    excludes(block, '1sqxAM6esk', '시트 ID 없음');
    includes(block, 'WRIST_TFCC_LOAD', '구간이 맞다(손목·TFCC)');
    includes(block, 'DROP_SHOT_DISGUISE', '구간이 맞다(드롭샷 위장)');
    var view = readRoot('js/views/log.js');
    var vAt = view.indexOf('function wristTfccBlock(');
    var vEnd = view.indexOf('function girdBlock(', vAt);
    ok(vAt > 0 && vEnd > vAt, '카드 화면 구간 찾음');
    var vBlock = view.slice(vAt, vEnd);
    names.forEach(function (n) { excludes(vBlock, n, '카드 화면에 ' + n + ' 없음'); });
    includes(vBlock, 'data-wrist-tfcc', '손목·TFCC 카드');
    includes(vBlock, 'data-drop-shot-disguise', '드롭샷 위장 카드');
    includes(vBlock, '.map(function', '단계·드릴은 map 으로 그린다');
    var draft = { cond: 4, intensity: 7, weakness: ['리버스 슬라이스'], pain: ['손목'], note: '손목이 뻐근해요', done: [] };
    var an = analyze(draft, { discipline: '복식' });
    var html = BM.views.log.render(logState(an, draft, { discipline: '복식' }));
    var text = plain(html);
    names.forEach(function (n) { excludes(text, n, '화면에 ' + n + ' 없음'); });
    ['DOI', 'p=', 'p<', 'SHAP', 'AUC', '기계학습', '머신러닝 정확도', '신경근', '원심성', '생체역학'].forEach(function (w) {
      excludes(text, w, '화면에 ' + w + ' 없음');
    });
    var srcText = AI.WRIST_TFCC_LOAD.source + ' ' + AI.DROP_SHOT_DISGUISE.source;
    excludes(srcText, '1sqxAM6esk', '출처에 시트 ID 없음');
  });

  test('12-24 16시 보존: 기존 AI 카드와 bm-v1.224.0·109품목 기능은 그대로다', function () {
    if (!hasNode) return;
    var draft = { cond: 6, intensity: 6, minutes: 60, weakness: ['헤어핀', '드라이브', '서브'], pain: [], note: '' };
    var an = analyze(draft, { discipline: '복식' });
    ok(an.netGrip.on, '네트 그립 그대로');
    ok(an.driveBackhand.on, '드라이브·백핸드 그대로');
    ok(an.serveThirdShot.on, '서브·3구 주도권 그대로');
    eq(an.kneePatellar.level, 'prevent', '무릎은 일반 예방 루틴');
    eq(an.smashDefense.level, 'base', '스매시 수비는 base 기본 카드');
    eq(an.hipGroinAdductor.level, 'prevent', '고관절·내전근은 prevent 기본 카드');
    eq(an.hamstringNordic.level, 'prevent', '햄스트링은 prevent 기본 카드');
    eq(an.serveReturnPress.level, 'base', '서브 리시브는 base 기본 카드');
    eq(an.elbowLateral.level, 'prevent', '팔꿈치 외측은 prevent 기본 카드');
    eq(an.netPlayTransition.level, 'weak', '네트 플레이는 헤어핀 약점에 weak');
    eq(an.wristTfcc.level, 'prevent', '손목·TFCC는 prevent 기본 카드');
    eq(an.dropShotDisguise.level, 'base', '드롭샷 위장은 base 기본 카드');
    var html = BM.views.log.render(logState(an, draft, { discipline: '복식' }));
    includes(html, 'data-net-grip=', '네트 그립 카드 그대로');
    includes(html, 'data-elbow-lateral="prevent"', '팔꿈치 외측 기본 카드');
    includes(html, 'data-net-play-transition="weak"', '네트 플레이 약점 카드');
    includes(html, 'data-wrist-tfcc="prevent"', '손목·TFCC 기본 카드');
    includes(html, 'data-drop-shot-disguise="base"', '드롭샷 위장 기본 카드');

    var RC = BM.racketcustom;
    var parts = 0;
    Object.keys(RC.PARTS).forEach(function (s) { parts += RC.itemsOf(s).length; });
    eq(parts + Object.keys(RC.BODIES).length, 109, '전체 109품목 보존');
    includes(readRoot('supabase/heart-rpc-v1.229-all.sql'), '109품목', '서버 가격표 109품목 보존');
    includes(readRoot('styles.css'), '/* bm-v1.218.0 (Day 34)', 'Day 34 대비 보정 주석 보존');
    includes(readRoot('styles.css'), '.planbox__src { font-size: 10px; line-height: 1.4; color: var(--muted); opacity: 1; }', 'Day 34 .planbox__src 흐림 .72 → 4.5:1 이상');
    includes(readRoot('js/wallpaper.js'), '1WQqBbuqXJgx0qMvyavTSp_GTlhUBXISL', '통합 앱 vc216 링크 보존');
    includes(readRoot('js/views/my.js'), 'missingOf', 'MY 빈 항목 안내 보존');
  });

  /* =========================================================
   * 6. 실브라우저 점검 스크립트 · 버전
   * ========================================================= */

  test('12-24 16시 실브라우저 점검: verify-v1225.py 가 두 카드·320·390·대비·CSP·캡처를 담는다', function () {
    if (!hasNode) return;
    ok(exists('test/verify-v1225.py'), '스크립트 있음');
    var py = readRoot('test/verify-v1225.py');
    includes(py, '(390, 844)', '390×844');
    includes(py, '(320, 568)', '320×568');
    includes(py, 'def overlap', '겹침 계산');
    includes(py, 'def overflow', '가로 넘침 계산');
    includes(py, 'data-wrist-tfcc', '손목·TFCC 카드');
    includes(py, 'data-drop-shot-disguise', '드롭샷 위장 카드');
    includes(py, 'SAMPLES', '시나리오 묶음');
    includes(py, 'save-log', '기존 핵심 버튼(일지 저장)');
    includes(py, 'data-tab=', '기존 핵심 버튼(탭 이동)');
    includes(py, 'securitypolicyviolation', 'CSP 위반 감시');
    includes(py, 'wrist-open', '손목·TFCC 카드 펼침 캡처');
    includes(py, 'drop-open', '드롭샷 위장 카드 펼침 캡처');
    includes(py, 'live-1225-225', '라이브 캡처 접두어');
    includes(py, 'nocache=225', '라이브 캐시 키');
    includes(py, 'th_night', '다크 테마 대비 측정');
    includes(py, 'ratio', '대비 비율 계산');
  });

  test('v1.231.0 버전: sw · app · push · 3D REV · 스타일 캐시 · TWA · README · 테스트 목록', function () {
    if (!hasNode) return;
    includes(readRoot('sw.js'), "var VERSION = 'bm-v1.231.0'", '서비스워커');
    includes(readRoot('app.js'), "version: 'v1.231.0'", '앱');
    includes(readRoot('js/push.js'), "version: 'v1.231.0'", '푸시');
    includes(readRoot('js/racket3d.js'), "var REV = '1.231.0'", '3D 모듈');
    var styles = readRoot('index.html').match(/styles\.css\?v=([0-9-]+)/g) || [];
    eq(styles.length, 1, '스타일 캐시 키는 한 곳');
    eq(styles[0], 'styles.css?v=20261227-2', '스타일 캐시 키');
    var twa = JSON.parse(readRoot('twa-manifest.json'));
    eq(twa.appVersionName, '1.231.0', 'TWA 이름');
    eq(twa.appVersion, '1.231.0', 'TWA 버전');
    eq(twa.appVersionCode, 228, 'TWA 코드(221 + 1)');
    includes(readRoot('README.md'), 'bm-v1.231.0', 'README');
    includes(readRoot('test/run.js'), 'test/ux1224-1600.test.js', '테스트 목록');
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
