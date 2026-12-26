/* ============================================================
 * test/ux1223-1600.test.js — bm-v1.230.0 (2026-12-23 16:00)
 *
 *   ① 배드민턴 AI › '팔꿈치 외측 보호 · 테니스 엘보 & 전완 신장성 강화'
 *      (ELBOW_LATERAL_LOAD / elbowLateralGuide)
 *      · prevent(기본): 6주 코스 · 매일 약 8분 — 신장성 손목 신전 15회(3초 내리기)·전완 스트레칭·
 *        그립 두께 점검·전완 스트랩/테니스 엘보 밴드, 급수 3단계(초심~D조 / C~B조 / A조~자강·선수부)
 *      · detail: 팔꿈치·외측·외측상과·테니스 엘보·전완·손목 신전·악력 키워드 4단계 상세 루틴
 *      · pain(guarded): 오늘 팔꿈치 통증·메모 통증 → 강한 스매시·백핸드 강타·풀파워 드라이브 제외,
 *        통증 3/10 이하 가벼운 신장성·스트레칭 (약 6분)
 *      · acute(guarded): 외측상과 욱신거림·물건 들기·악력 통증 → 오늘 훈련 중단·정형외과 진료
 *      · 컨디션 4 이하 가드 → 가벼운 신장성·스트레칭(강도 60%, 약 6분)
 *      · 근거: Söderberg, Grooten & Äng Scand J Med Sci Sports 2011
 *        (DOI 10.1111/j.1600-0838.2011.01317.x, PMID 21496112) ·
 *        Cullinane, Boocock & Trevelyan Clin Rehabil 2013
 *        (DOI 10.1177/0269215513491974, PMID 23881334) ·
 *        Rossi, Vigouroux, Barla & Berton Scand J Med Sci Sports 2014
 *        (DOI 10.1111/sms.12204, PMID 24646202)
 *   ② 배드민턴 AI › '네트 헤어핀 · 리프트 전환 & 전위 압박'
 *      (NET_PLAY_TRANSITION / netPlayTransitionGuide)
 *      · 급수 3단계 × 단식/복식. 전위 샷 3분류(능동·수동·전환)
 *      · 전위(n=8,205): 리프트 33.5%·타이트 드롭 20.0%·브러시 드롭 16.1%·푸시 14.7%·헤어핀/크로스 6.7%·
 *        네트 킬 4.6% · 미드코트(n=3,137): 블록 59.3%·드라이브 17.2%·리프트 9.7%
 *      · 마지막 3타: 리프트(22%·직전타 26%)·드롭 15%·네트 블록 10~14%·네트 샷 7~11%
 *      · 약점·메모·훈련계획 키워드 weak/note/plan, 없어도 base 기본 접힘 카드
 *      · 컨디션 4 이하·무릎·발목·아킬레스건 통증 guarded: 제자리·얕은 리프트 60%(깊은 전위 런지 없음)
 *      · 근거: Williams Cambridge Sport Science 2026 (DOI 10.62852/css/2026/223) ·
 *        Yuan, Wang, Yang & Yu PLOS ONE 2024 (DOI 10.1371/journal.pone.0312801, PMID 39541378, PMC11563442) ·
 *        Sheng et al. Scientific Reports 2025 (DOI 10.1038/s41598-025-87610-7, PMID 40148361, PMC11950166)
 *   ③ 화면 — 두 카드가 서브 리시브 바로 뒤에 기본 접힘으로 서고, 제목 숫자 = 실제 카드 수
 *   ④ 진단 — prevent·base 기본 카드는 진단 줄을 늘리지 않고 카드로만, 키워드·통증·급성·가드는 진단 줄
 *   ⑤ 보존 — bm-v1.218.0(109품목·크림슨 타월·Day 34 대비)·기존 AI 가이드 유지
 *   ⑥ 근거·안전 — DOI·PMID 명시, 실존 선수 이름·시트 ID 없음, 화면에 통계 기호·전문용어 없음
 *   ⑦ 버전 — sw bm-v1.230.0 · app/push v1.230.0 · 3D REV 1.230.0 · styles.css?v=20261226-1 ·
 *      TWA 1.230.0(214) · README · 테스트 목록 · verify-v1219.py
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
      me: { key: 'u_1223_me', nick: '나래', level: o.level || 'C조',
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

  test('12-23 16시 배선: ai.js 가 두 가이드를 내보내고 화면이 카드로 부른다', function () {
    eq(typeof AI.elbowLateralGuide, 'function', 'elbowLateralGuide');
    eq(typeof AI.netPlayTransitionGuide, 'function', 'netPlayTransitionGuide');
    ok(!!AI.ELBOW_LATERAL_LOAD && !!AI.ELBOW_LATERAL_LOAD_STATS, 'ELBOW_LATERAL_LOAD 상수·stats');
    ok(!!AI.NET_PLAY_TRANSITION && !!AI.NET_PLAY_TRANSITION_STATS, 'NET_PLAY_TRANSITION 상수·stats');
    eq(typeof AI.elbowLateralTierOf, 'function', 'elbowLateralTierOf');
    eq(typeof AI.netPlayTransitionTierOf, 'function', 'netPlayTransitionTierOf');
    eq(typeof AI.netPlayTransitionModeOf, 'function', 'netPlayTransitionModeOf');
    if (!hasNode) return;
    var view = readRoot('js/views/log.js');
    includes(view, "addCard('팔꿈치 외측', elbowLateralBlock(", '카드 목록에 팔꿈치 외측');
    includes(view, "addCard('네트 플레이', netPlayTransitionBlock(", '카드 목록에 네트 플레이');
    includes(view, 'data-fold="elbow-lateral"', '팔꿈치 외측 접기');
    includes(view, 'data-fold="net-play-transition"', '네트 플레이 접기');
    includes(view, 'an.elbowLateral', '분석 결과에서 팔꿈치 외측 카드를 읽는다');
    includes(view, 'an.netPlayTransition', '분석 결과에서 네트 플레이 카드를 읽는다');
    var ai = readRoot('js/ai.js');
    includes(ai, 'var elbowLateral = elbowLateralGuide(', 'analyze 가 팔꿈치 외측을 계산');
    includes(ai, 'var netPlayTransition = netPlayTransitionGuide(', 'analyze 가 네트 플레이를 계산');
    includes(ai, 'elbowLateral: elbowLateral', '결과에 담는다(팔꿈치 외측)');
    includes(ai, 'netPlayTransition: netPlayTransition', '결과에 담는다(네트 플레이)');
    includes(readRoot('test/run.js'), 'test/ux1223-1600.test.js', '이 시험이 실행 목록에 있다');
  });

  /* =========================================================
   * 1. 팔꿈치 외측 보호 · 테니스 엘보 & 전완 신장성 강화
   * ========================================================= */

  test('팔꿈치 외측: 일반 상태는 6주 코스 예방 루틴(prevent) — 신장성·스트레칭·그립 두께·밴드 4단계', function () {
    var g = AI.elbowLateralGuide(guideEntry({ weakness: ['드라이브'], note: '가벼운 스트록', done: ['코어'] }), 'C조');
    eq(g.on, true, '일반 상태에도 켜짐');
    eq(g.level, 'prevent', 'prevent 단계');
    eq(g.guarded, false, '가드 아님');
    eq(g.minutes, 8, 'C~B조 8분');
    eq(g.tier, 'mid', 'C조 = mid');
    eq(g.tierLabel, 'C~B조', '급수 라벨');
    eq(g.steps.length, 4, '예방 루틴 4단계');
    eq(g.label, '6주 코스 · 매일 약 8분', '이름표');
    eq(g.title, '팔꿈치 외측 보호 · 테니스 엘보 & 전완 신장성 강화', '제목');
    eq(g.why.length, 0, 'prevent 이유 없음');
    eq(g.perWeekLabel, '6주 코스', '주간 라벨');
    var names = g.steps.map(function (s) { return s.name; }).join(' ');
    includes(names, '신장성 손목 신전 15회 × 3세트 (0.5~1kg)', 'mid 신장성 손목 신전');
    includes(names, '전완 손목 굴곡·신전 스트레칭 30초 × 좌우 2세트', '전완 스트레칭');
    includes(names, '그립 두께 점검', '그립 두께 점검');
    includes(names, '전완 스트랩·테니스 엘보 밴드 점검', '밴드 점검');
    var cue = g.cue.join(' ');
    includes(cue, '3초에 걸쳐 천천히 내리기', '3초 내리기 큐');
    includes(cue, '6주 동안 매일', '6주 매일 큐');
    includes(cue, '그립 두께', '그립 두께 큐');
    includes(cue, '2~3cm', '밴드 위치 큐');
    includes(cue, '정형외과', '급성 진료 큐');
    includes(g.advice, '6주 코스', '한 줄 처방 6주 코스');
    includes(g.brief, '테니스 엘보 예방', '요약');
    var an = analyze({ cond: 7, intensity: 5, minutes: 50, weakness: ['헤어핀'], note: '가벼운 스트록', pain: [] });
    eq(an.elbowLateral.level, 'prevent', 'analyze prevent');
    eq(an.insights.map(function (i) { return i.label; }).indexOf('팔꿈치 외측 보호 · 테니스 엘보 & 전완 신장성 강화'), -1,
      'prevent 카드는 진단 줄을 늘리지 않는다');
    ok(!an.care.rehab.some(function (s) { return String(s).indexOf('테니스 엘보 예방') === 0; }), '회복 처방도 늘리지 않는다');
  });

  test('팔꿈치 외측: 급수 3분기(low 초심~D조 / mid C~B조 / high A조~자강·선수부) 맞춤 도구·세트', function () {
    var low = AI.elbowLateralGuide(guideEntry({}), { level: '초심', discipline: '복식' });
    eq(low.tier, 'low', '초심 = low');
    eq(low.tierLabel, '초심~D조', 'low 라벨');
    eq(low.minutes, 8, 'low 8분');
    includes(low.steps[0].name, '신장성 손목 신전 15회 × 2세트 (0.5L 물병)', 'low 0.5L 물병 15회 × 2세트');
    includes(low.steps[1].name, '20초 × 좌우 2회', 'low 스트레칭 20초');
    includes(low.cue.join(' '), '0.5L 물병', 'low 코치 포인트');
    eq(AI.elbowLateralGuide(guideEntry({}), 'D조').tier, 'low', 'D조 = low');

    var mid = AI.elbowLateralGuide(guideEntry({}), 'B조');
    eq(mid.tier, 'mid', 'B조 = mid');
    includes(mid.steps[0].name, '0.5~1kg', 'mid 0.5~1kg');
    includes(mid.steps[1].name, '30초 × 좌우 2세트', 'mid 스트레칭 30초');
    eq(AI.elbowLateralGuide(guideEntry({}), 'C조').tier, 'mid', 'C조 = mid');

    var high = AI.elbowLateralGuide(guideEntry({}), 'A조');
    eq(high.tier, 'high', 'A조 = high');
    eq(high.tierLabel, 'A조~자강·선수부', 'high 라벨');
    includes(high.steps[0].name, '1~1.5kg', 'high 1~1.5kg');
    includes(high.cue.join(' '), '리버스 손목컬', 'high 리버스 손목컬 큐');
    eq(AI.elbowLateralGuide(guideEntry({}), '선수부').tier, 'high', '선수부 = high');
    eq(AI.elbowLateralGuide(guideEntry({}), '자강').tier, 'high', '자강 = high');
    var highDetail = AI.elbowLateralGuide(guideEntry({ note: '팔꿈치 외측 루틴 알려줘' }), '선수부');
    eq(highDetail.level, 'detail', '선수부 상세');
    eq(highDetail.minutes, 10, '상세 10분');
    includes(highDetail.steps[0].name, '리버스 손목컬 15회 × 2세트', 'high 상세 리버스 손목컬');
  });

  test('팔꿈치 외측: 팔꿈치·외측상과·테니스 엘보·전완·손목 신전·악력 키워드는 4단계 상세(detail)', function () {
    ['팔꿈치', '외측상과', '테니스 엘보', '전완', '손목 신전', '악력', '그립 두께'].forEach(function (w) {
      var g = AI.elbowLateralGuide(guideEntry({ note: w + ' 루틴 알려줘' }), 'C조');
      eq(g.on, true, w + ' 켜짐');
      eq(g.level, 'detail', w + ' = detail');
      eq(g.guarded, false, w + ' 가드 아님');
      eq(g.steps.length, 4, w + ' 상세 4단계');
      eq(g.minutes, 10, w + ' 상세 10분');
      includes(g.steps[0].name, '신장성 손목 신전 15회 × 3세트 + 3초 내리기', w + ' 상세 1단계');
      includes(g.advice, '상세 루틴 4단계', w + ' 상세 처방');
      includes(g.label, '상세 안내', w + ' 상세 이름표');
      includes(g.why.join(' '), '메모', w + ' why 메모');
    });
    var past = AI.elbowLateralGuide(guideEntry({ pain: ['팔꿈치'], todayPains: [] }), 'C조');
    eq(past.level, 'detail', '지난 일지 팔꿈치 통증(오늘 아님) = detail');
    includes(past.why.join(' '), '최근 일지', '최근 일지 why');
    var weak = AI.elbowLateralGuide(guideEntry({ weakness: ['팔꿈치'] }), 'C조');
    eq(weak.level, 'detail', '약점 팔꿈치 = detail');
    includes(weak.why.join(' '), '약점', '약점 why');
    var plan = AI.elbowLateralGuide(guideEntry({ plan: '전완 신장성 10분' }), 'C조');
    eq(plan.level, 'detail', '훈련계획 = detail');
    var done = AI.elbowLateralGuide(guideEntry({ done: ['전완 스트레칭'] }), 'C조');
    eq(done.level, 'detail', '완료훈련 = detail');
    var anPlan = analyze({ cond: 7, intensity: 5, weakness: [], note: '', pain: [], pro: { '하체': '전완 신장성 보강' } });
    eq(anPlan.elbowLateral.level, 'detail', 'analyze 가 draft.pro 훈련계획 키워드를 읽는다');
  });

  test('팔꿈치 외측: 오늘 팔꿈치 통증·메모 통증은 pain(guarded) — 강한 스매시·백핸드·드라이브 제외, 6분', function () {
    [
      { note: '팔꿈치가 뻐근해요' },
      { note: '전완이 아파요' },
      { note: '팔꿈치 바깥에 통증이 있어요' },
      { pain: ['팔꿈치'], todayPains: ['팔꿈치'] }
    ].forEach(function (c, i) {
      var g = AI.elbowLateralGuide(guideEntry(Object.assign({ cond: 7, intensity: 5 }, c)), 'C조');
      eq(g.on, true, '통증 케이스 ' + i + ' 켜짐');
      eq(g.level, 'pain', '통증 케이스 ' + i + ' = pain');
      eq(g.guarded, true, '통증 케이스 ' + i + ' 가드');
      eq(g.minutes, 6, '통증 케이스 ' + i + ' 6분');
      eq(g.steps.length, 4, '통증 케이스 ' + i + ' 4단계');
      includes(g.label, '통증 — 가벼운 신장성·스트레칭', '통증 케이스 ' + i + ' 이름표');
      includes(g.brief, '팔꿈치 외측 통증', '통증 케이스 ' + i + ' 요약');
      var txt = g.guardLine + ' ' + g.steps.map(function (s) { return s.name + ' ' + s.how; }).join(' ') + ' ' + g.advice;
      includes(txt, '강한 스매시', '통증 케이스 ' + i + ' 강한 스매시 제외');
      includes(txt, '백핸드 강타', '통증 케이스 ' + i + ' 백핸드 강타 제외');
      includes(txt, '풀파워 드라이브', '통증 케이스 ' + i + ' 풀파워 드라이브 제외');
      includes(txt, '가벼운 신장성 손목 신전', '통증 케이스 ' + i + ' 가벼운 신장성');
      includes(txt, '전완 손목 굴곡·신전 스트레칭', '통증 케이스 ' + i + ' 전완 스트레칭');
      includes(txt, '3/10', '통증 케이스 ' + i + ' 통증 3/10 기준');
      excludes(g.steps.map(function (s) { return s.name; }).join(' '), '15회 × 3세트', '통증 날에는 3세트 신장성 없음');
    });
    var knee = AI.elbowLateralGuide(guideEntry({ note: '무릎이 뻐근해요' }), 'C조');
    eq(knee.level, 'prevent', '팔꿈치와 상관없는 뻐근함은 prevent');
    eq(knee.guarded, false, '팔꿈치와 상관없으면 가드 아님');
  });

  test('팔꿈치 외측: 외측상과 욱신거림·물건 들기·악력 통증은 acute(guarded) — 오늘 훈련 중단·정형외과', function () {
    [
      '팔꿈치 바깥이 욱신거려요',
      '팔꿈치가 아파서 물건 들기 힘들어요',
      '악력이 아파요',
      '팔꿈치 통증 때문에 주전자를 못 들어요',
      '팔꿈치가 아파서 문고리를 못 잡아요'
    ].forEach(function (note, i) {
      var g = AI.elbowLateralGuide(guideEntry({ note: note, cond: 7, intensity: 5 }), 'C조');
      eq(g.on, true, '급성 케이스 ' + i + ' 켜짐');
      eq(g.level, 'acute', '급성 케이스 ' + i + ' = acute');
      eq(g.guarded, true, '급성 케이스 ' + i + ' 가드');
      eq(g.minutes, 0, '급성 케이스 ' + i + ' 운동 시간 0');
      eq(g.steps.length, 4, '급성 케이스 ' + i + ' 4단계');
      includes(g.label, '급성', '급성 케이스 ' + i + ' 이름표');
      includes(g.brief, '팔꿈치 외측 급성', '급성 케이스 ' + i + ' 요약');
      var txt = g.steps.map(function (s) { return s.name + ' ' + s.how; }).join(' ') + ' ' + g.advice + ' ' + g.guardLine;
      includes(txt, '중단', '급성 케이스 ' + i + ' 즉시 중단');
      includes(txt, '정형외과', '급성 케이스 ' + i + ' 정형외과 진료');
      includes(txt, '물건 들기', '급성 케이스 ' + i + ' 물건 들기 안내');
      includes(txt, '악력', '급성 케이스 ' + i + ' 악력 안내');
    });
    var knee = AI.elbowLateralGuide(guideEntry({ note: '무릎이 욱신거려요', cond: 7, intensity: 5 }), 'C조');
    eq(knee.level, 'prevent', '팔꿈치와 상관없는 욱신거림은 급성이 아님');
    eq(knee.guarded, false, '팔꿈치와 상관없는 욱신거림으로 가드되지 않음');
  });

  test('팔꿈치 외측: 컨디션 4 이하 가드 — 가벼운 신장성·스트레칭 60%, 약 6분', function () {
    var c4 = AI.elbowLateralGuide(guideEntry({ cond: 4 }), 'C조');
    eq(c4.level, 'prevent', '단계는 prevent 유지');
    eq(c4.guarded, true, '컨디션 4 = 가드');
    eq(c4.minutes, 6, '가드 6분');
    eq(c4.steps.length, 4, '가드 4단계');
    includes(c4.label, '가드 · 가벼운 신장성·스트레칭', '가드 이름표');
    includes(c4.guardLine, '컨디션 4', '가드 줄에 컨디션');
    includes(c4.guardLine, '강한 스매시', '가드 줄 강한 스매시 제외');
    includes(c4.guardLine, '60%', '가드 줄 강도 60%');
    includes(c4.guardLine, '3/10', '가드 줄 3/10 기준');
    var txt = c4.steps.map(function (s) { return s.name + ' ' + s.how; }).join(' ');
    includes(txt, '가벼운 신장성 손목 신전 15회 × 2세트 (0.5L 물병 · 강도 60%)', '가벼운 신장성 60%');
    includes(txt, '전완 손목 굴곡·신전 스트레칭', '전완 스트레칭');
    includes(c4.advice, '가벼운 신장성 손목 신전', '오늘 이렇게 가드 안내');
    includes(c4.brief, '팔꿈치 외측 가드', '요약에 가드');
    excludes(c4.steps[0].name, '15회 × 3세트', '가드 날에는 3세트 신장성 없음');
    var c5 = AI.elbowLateralGuide(guideEntry({ cond: 5 }), 'C조');
    eq(c5.guarded, false, '컨디션 5는 가드 아님');
    includes(c5.steps[0].name, '신장성 손목 신전 15회 × 3세트', '컨디션 5는 예방 루틴');
  });

  test('팔꿈치 외측: 근거에 DOI 3편·PMID 3편과 수치가 적혀 있다', function () {
    ['10.1111/j.1600-0838.2011.01317.x', '10.1177/0269215513491974', '10.1111/sms.12204'].forEach(function (d) {
      includes(AI.ELBOW_LATERAL_LOAD.source, d, 'DOI ' + d);
    });
    ['21496112', '23881334', '24646202'].forEach(function (p) {
      includes(AI.ELBOW_LATERAL_LOAD.source, p, 'PMID ' + p);
    });
    var st = AI.ELBOW_LATERAL_LOAD_STATS;
    eq(st.minutes, 8, '8분');
    eq(st.detailMinutes, 10, '상세 10분');
    eq(st.painMinutes, 6, '통증 6분');
    eq(st.lightMinutes, 6, '가드 6분');
    eq(st.painSafeMax, 3, '통증 기준 3/10');
    eq(st.condGuardMax, 4, '컨디션 가드 4');
    eq(st.guardSpeedPct, 60, '가드 60%');
    eq(st.weeks, 6, '6주');
    eq(st.rctN, 42, 'RCT 42명');
    eq(st.completedN, 37, '완료 37명');
    eq(st.completedPct, 88, '완료 88%');
    eq(st.gripP, 0.025, '무통 악력 p = 0.025');
    eq(st.extensorP, 0.001, '신전근력 p = 0.001');
    eq(st.casesP, 0.035, '환자 비율 p = 0.035');
    eq(st.reviewStudies, 12, '고찰 12편');
    eq(st.reviewRcts, 8, 'RCT 8편');
    eq(st.reviewN, 334, 'n = 334');
    eq(st.eccentricReps, 15, '15회');
    eq(st.steps, 4, '예방 4단계');
    eq(st.detailSteps, 4, '상세 4단계');
    eq(st.painSteps, 4, '통증 4단계');
    eq(st.lightSteps, 4, '가드 4단계');
    eq(st.acuteSteps, 4, '급성 4단계');
    eq(st.tiers, 3, '급수 3단계');
    eq(st.doiCount, 3, 'DOI 3편');
    eq(st.pmidCount, 3, 'PMID 3편');
    var g = AI.elbowLateralGuide(guideEntry({}), 'C조');
    includes(g.line, '42명', '본문 42명');
    includes(g.line, '완료한 37명', '본문 완료 37명');
    includes(g.line, '무통 악력', '본문 무통 악력');
    includes(g.line, '손목 신전근력', '본문 손목 신전근력');
    includes(g.line, '12편', '본문 12편');
    includes(g.line, '334명', '본문 334명');
    includes(g.line, '그립 두께', '본문 그립 두께');
    includes(g.sourceShort, '참고 논문', '참고 논문 한 줄');
    includes(g.sourceShort, 'Söderberg 2011', 'Söderberg 2011 표기');
    includes(g.sourceShort, 'Cullinane 2013', 'Cullinane 2013 표기');
    includes(g.sourceShort, 'Rossi 2014', 'Rossi 2014 표기');
    excludes(g.line + g.sourceShort + g.cue.join(' '), 'p = 0.025', '화면 문구에 p값 없음');
  });

  /* =========================================================
   * 2. 네트 헤어핀 · 리프트 전환 & 전위 압박
   * ========================================================= */

  test('네트 플레이: 키워드가 없어도 base 단계 기본 접힘 카드로 켜진다', function () {
    var g = AI.netPlayTransitionGuide(guideEntry({ weakness: ['드라이브'], note: '가벼운 스트록', done: ['코어'] }),
      { level: 'C조', discipline: '복식' });
    eq(g.on, true, '기본 카드로 켜짐');
    eq(g.level, 'base', 'base 단계');
    eq(g.guarded, false, '가드 아님');
    eq(g.title, '네트 헤어핀 · 리프트 전환 & 전위 압박', '제목');
    eq(g.tier, 'mid', 'C조 = mid');
    eq(g.mode, 'doubles', '복식 = doubles');
    eq(g.minutes, 8, '복식 8분');
    eq(g.drills.length, 2, '기본 드릴 2개');
    eq(g.why.length, 0, 'base 이유 없음');
    includes(g.reason, '기본 네트 플레이 가이드', 'base 안내 문장');
    includes(g.label, '약 8분', '이름표에 시간');
    includes(g.brief, '네트 플레이', '요약');
    var an = analyze({ cond: 7, intensity: 5, weakness: ['드라이브'], note: '가벼운 스트록', done: [], pain: [] },
      { level: 'C조', discipline: '복식' });
    eq(an.netPlayTransition.level, 'base', 'analyze base');
    eq(an.insights.map(function (i) { return i.label; }).indexOf('네트 헤어핀 · 리프트 전환 & 전위 압박'), -1,
      'base 카드는 진단 줄을 늘리지 않는다');
    ok(!an.care.rehab.some(function (s) { return String(s).indexOf('네트 플레이 —') === 0; }), '회복 처방도 늘리지 않는다');
  });

  test('네트 플레이: 약점 키워드가 weak, 메모·훈련계획은 note·plan 단계다', function () {
    ['헤어핀', '리프트', '전위', '크로스 헤어핀', '브러시 드롭', '타이트 드롭', '네트 킬', '네트 블록'].forEach(function (w) {
      var g = AI.netPlayTransitionGuide(guideEntry({ weakness: [w] }), { level: 'C조', discipline: '복식' });
      eq(g.on, true, w + ' 약점이면 켜짐');
      eq(g.level, 'weak', w + ' = weak');
      eq(g.guarded, false, w + ' 통증·저컨디션 없으면 가드 아님');
      includes(g.why.join(' '), '약점', w + ' why 약점');
      eq(g.drills.length, 2, w + ' 드릴 2개');
    });
    var note = AI.netPlayTransitionGuide(guideEntry({ note: '네트에서 자꾸 뜬다' }), { level: 'C조', discipline: '단식' });
    eq(note.on, true, '메모로 켜짐');
    eq(note.level, 'note', 'note 단계');
    includes(note.why.join(' '), '메모', 'note why');
    var plan = AI.netPlayTransitionGuide(guideEntry({ plan: '네트 전환 드릴 10분' }), { level: 'C조', discipline: '단식' });
    eq(plan.on, true, '훈련계획으로 켜짐');
    eq(plan.level, 'plan', 'plan 단계');
    includes(plan.why.join(' '), '훈련계획', 'plan why');
    var anPlan = analyze({ cond: 7, intensity: 5, weakness: [], note: '', pain: [], pro: { '전술': '네트 전환 연습' } },
      { level: 'C조', discipline: '복식' });
    eq(anPlan.netPlayTransition.level, 'plan', 'analyze 가 draft.pro 훈련계획 키워드를 읽는다');
    eq(anPlan.netPlayTransition.tier, 'mid', '급수 유지');
    var plainWeak = AI.netPlayTransitionGuide(guideEntry({ weakness: ['서브'] }), { level: 'C조', discipline: '복식' });
    eq(plainWeak.level, 'base', '단순 서브 약점만으로는 base(서브·3구 주도권 카드와 겹치지 않음)');
  });

  test('네트 플레이: 급수 3분기 × 단식/복식 분기(세트·드릴·문구)', function () {
    var lowD = AI.netPlayTransitionGuide(guideEntry({ weakness: ['헤어핀'] }), { level: '초심', discipline: '복식' });
    eq(lowD.tier, 'low', '초심 = low');
    eq(lowD.tierLabel, '초심~D조', '초심 라벨');
    eq(lowD.mode, 'doubles', '복식 = doubles');
    eq(lowD.minutes, 8, '복식 8분');
    eq(lowD.drills[0].sets, '8개 × 2세트', '초심 복식 8개 × 2세트');
    var lowDtxt = lowD.cue.join(' ') + ' ' + lowD.line + ' ' + lowD.drills.map(function (x) { return x.name + ' ' + x.how; }).join(' ');
    includes(lowDtxt, '네트 위 10cm', '초심 네트 위 10cm');
    includes(lowDtxt, '얕은 리프트', '초심 얕은 리프트');
    includes(lowDtxt, '헤어핀', '초심 헤어핀');
    var lowS = AI.netPlayTransitionGuide(guideEntry({ weakness: ['리프트'] }), { level: 'D조', discipline: '단식' });
    eq(lowS.tier, 'low', 'D조 = low');
    eq(lowS.mode, 'singles', '단식 = singles');
    eq(lowS.minutes, 9, '단식 9분');
    eq(lowS.drills[0].sets, '8개 × 2세트', '초심 단식 8개 × 2세트');

    var midD = AI.netPlayTransitionGuide(guideEntry({ weakness: ['전위'] }), { level: 'B조', discipline: '복식' });
    eq(midD.tier, 'mid', 'B조 = mid');
    eq(midD.drills[0].sets, '10개 × 3세트', 'C~B조 복식 10개 × 3세트');
    var midDtxt = midD.line + ' ' + midD.reason + ' ' + midD.cue.join(' ') + ' ' + midD.drills.map(function (x) { return x.name + ' ' + x.how; }).join(' ');
    includes(midDtxt, '3분류', '전위 3분류');
    includes(midDtxt, '능동', '능동 분류');
    includes(midDtxt, '수동', '수동 분류');
    includes(midDtxt, '전환', '전환 분류');
    includes(midDtxt, '33.5%', '리프트 33.5%');
    includes(midDtxt, '20.0%', '타이트 드롭 20.0%');
    includes(midDtxt, '16.1%', '브러시 드롭 16.1%');
    includes(midDtxt, '14.7%', '푸시 14.7%');
    includes(midDtxt, '59.3%', '미드코트 블록 59.3%');
    includes(midDtxt, '17.2%', '미드코트 드라이브 17.2%');
    includes(midDtxt, '9.7%', '미드코트 리프트 9.7%');
    includes(midDtxt, '8,205', '전위 n=8,205');
    includes(midDtxt, '3,137', '미드코트 n=3,137');
    includes(midDtxt, '4구 후위 공격', '4구 후위 공격 연결');
    var midS = AI.netPlayTransitionGuide(guideEntry({ weakness: ['타이트 드롭'] }), { level: 'C조', discipline: '단식' });
    eq(midS.mode, 'singles', 'C조 단식 = singles');
    eq(midS.drills[0].sets, '10개 × 3세트', 'C~B조 단식 10개 × 3세트');
    includes(midS.line + ' ' + midS.cue.join(' '), '미드코트', '단식 미드코트 전환');

    var highD = AI.netPlayTransitionGuide(guideEntry({ weakness: ['크로스 헤어핀'] }), { level: 'A조', discipline: '복식' });
    eq(highD.tier, 'high', 'A조 = high');
    eq(highD.tierLabel, 'A조~자강·선수부', '고급 라벨');
    eq(highD.drills[0].sets, '12구 × 3세트', 'A조~선수부 복식 12구 × 3세트');
    var highDtxt = highD.line + ' ' + highD.reason + ' ' + highD.cue.join(' ') + ' ' + highD.drills.map(function (x) { return x.name + ' ' + x.how; }).join(' ');
    includes(highDtxt, '6.7%', '헤어핀/크로스 6.7%');
    includes(highDtxt, '4.6%', '네트 킬 4.6%');
    includes(highDtxt, '22%', '마지막 3타 리프트 22%');
    includes(highDtxt, '26%', '직전타 리프트 26%');
    includes(highDtxt, '15%', '드롭 15%');
    includes(highDtxt, '10~14%', '네트 블록 10~14%');
    includes(highDtxt, '7~11%', '네트 샷 7~11%');
    includes(highDtxt, '10경기', '단식 10경기 분석');
    includes(highDtxt, '303경기', '국제대회 303경기');
    var highS = AI.netPlayTransitionGuide(guideEntry({ weakness: ['브러시 드롭'] }), { level: '선수부', discipline: '단식' });
    eq(highS.tier, 'high', '선수부 = high');
    eq(highS.drills[0].sets, '12개 × 3세트', 'A조~선수부 단식 12개 × 3세트');
    eq(AI.netPlayTransitionGuide(guideEntry({}), { level: '자강', discipline: '단식' }).tier, 'high', '자강 = high');
    eq(AI.netPlayTransitionGuide(guideEntry({}), { level: 'C조', discipline: '혼합복식' }).mode, 'doubles', '혼합복식 = doubles');
    eq(AI.netPlayTransitionGuide(guideEntry({}), { level: 'C조', discipline: 'doubles' }).mode, 'doubles', '영문 doubles');
    eq(AI.netPlayTransitionGuide(guideEntry({}), { level: 'C조', discipline: 'singles' }).mode, 'singles', '영문 singles');
    eq(AI.netPlayTransitionGuide(guideEntry({}), { level: 'C조', discipline: '' }).mode, 'singles', '종목 없음 = singles');
  });

  test('네트 플레이: 컨디션 4 이하·무릎·발목·아킬레스건 통증이면 제자리·얕은 리프트 60% 가드', function () {
    var c4 = AI.netPlayTransitionGuide(guideEntry({ weakness: ['헤어핀'], cond: 4 }), { level: 'C조', discipline: '복식' });
    eq(c4.guarded, true, '컨디션 4 = 가드');
    eq(c4.drills.length, 1, '가드 드릴 1개');
    includes(c4.drills[0].name, '제자리 얕은 리프트만', '제자리 얕은 리프트');
    includes(c4.drills[0].name, '강도 60%', '강도 60%');
    includes(c4.drills[0].name, '깊은 전위 런지 없음', '깊은 전위 런지 없음');
    eq(c4.minutes, 5, '복식 가드 5분');
    eq(c4.drills[0].sets, '8개 × 1세트', 'mid 가드 8개 × 1세트');
    includes(c4.guardLine, '컨디션 4', '가드 줄에 컨디션');
    includes(c4.guardLine, '깊고 무리한 전위 런지', '깊은 전위 런지 제한');
    includes(c4.guardLine, '강한 네트 킬', '강한 네트 킬 제한');
    includes(c4.guardLine, '60%', '가드 줄 60%');
    includes(c4.advice, '제자리 얕은 리프트', '오늘 이렇게 가드 안내');
    includes(c4.brief, '강도 60%', '요약에 강도 60%');
    includes(c4.line, '제자리·얕은 리프트', '가드 본문 줄');
    excludes(c4.line, '10개 × 3세트', '가드 본문에 원래 세트 수 없음');
    ['무릎', '발목', '아킬레스건'].forEach(function (p) {
      var g = AI.netPlayTransitionGuide(guideEntry({ weakness: ['리프트'], pain: [p] }), { level: 'C조', discipline: '단식' });
      eq(g.guarded, true, p + ' 통증 = 가드');
      includes(g.guardLine, p, p + ' 가드 줄');
      eq(g.minutes, 6, p + ' 단식 가드 6분');
      includes(g.drills[0].name, '제자리 얕은 리프트만', p + ' 가드 드릴');
      includes(g.cue.join(' '), p, p + ' 코치 포인트 가드');
    });
    var memoPain = AI.netPlayTransitionGuide(guideEntry({ weakness: ['리프트'], note: '발목이 아파요' }), { level: 'C조', discipline: '복식' });
    eq(memoPain.guarded, true, '메모 발목 통증도 가드');
    eq(AI.netPlayTransitionGuide(guideEntry({ weakness: ['리프트'], cond: 4 }), { level: '초심', discipline: '복식' }).drills[0].sets, '6개 × 1세트', 'low 가드 6개 × 1세트');
    eq(AI.netPlayTransitionGuide(guideEntry({ weakness: ['리프트'], cond: 4 }), { level: '선수부', discipline: '복식' }).drills[0].sets, '10개 × 1세트', 'high 가드 10개 × 1세트');
    var notGuard = AI.netPlayTransitionGuide(guideEntry({ weakness: ['리프트'], cond: 5, pain: [] }), { level: 'C조', discipline: '복식' });
    eq(notGuard.guarded, false, '컨디션 5·통증 없음은 가드 아님');
    eq(notGuard.drills.length, 2, '가드 아닐 때 드릴 2개');
    var otherPain = AI.netPlayTransitionGuide(guideEntry({ weakness: ['리프트'], pain: ['손목'] }), { level: 'C조', discipline: '복식' });
    eq(otherPain.guarded, false, '무릎·발목·아킬레스가 아닌 통증은 가드 아님');
  });

  test('네트 플레이: 근거에 DOI 3편·PMID 2편·PMC 2편과 수치가 적혀 있다', function () {
    ['10.62852/css/2026/223', '10.1371/journal.pone.0312801', '10.1038/s41598-025-87610-7'].forEach(function (d) {
      includes(AI.NET_PLAY_TRANSITION.source, d, 'DOI ' + d);
    });
    ['39541378', '40148361', 'PMC11563442', 'PMC11950166'].forEach(function (p) {
      includes(AI.NET_PLAY_TRANSITION.source, p, 'PMID/PMC ' + p);
    });
    var st = AI.NET_PLAY_TRANSITION_STATS;
    eq(st.matches, 36, '36경기');
    eq(st.forecourtShots, 8205, '전위 8,205');
    eq(st.midcourtShots, 3137, '미드코트 3,137');
    eq(st.liftPct, 33.5, '리프트 33.5%');
    eq(st.tightDropPct, 20.0, '타이트 드롭 20.0%');
    eq(st.brushDropPct, 16.1, '브러시 드롭 16.1%');
    eq(st.pushPct, 14.7, '푸시 14.7%');
    eq(st.hairpinCrossPct, 6.7, '헤어핀/크로스 6.7%');
    eq(st.netKillPct, 4.6, '네트 킬 4.6%');
    eq(st.midBlockPct, 59.3, '미드코트 블록 59.3%');
    eq(st.midDrivePct, 17.2, '미드코트 드라이브 17.2%');
    eq(st.midLiftPct, 9.7, '미드코트 리프트 9.7%');
    eq(st.lastLiftPct, 22, '마지막 3타 리프트 22%');
    eq(st.penultLiftPct, 26, '직전타 리프트 26%');
    eq(st.lastDropPct, 15, '드롭 15%');
    eq(st.netBlockMinPct, 10, '네트 블록 10%');
    eq(st.netBlockMaxPct, 14, '네트 블록 14%');
    eq(st.netShotMinPct, 7, '네트 샷 7%');
    eq(st.netShotMaxPct, 11, '네트 샷 11%');
    eq(st.mlMatches, 303, '머신러닝 303경기');
    eq(st.mlMenMatches, 153, '남 153경기');
    eq(st.mlWomenMatches, 150, '여 150경기');
    eq(st.minutesSingles, 9, '단식 9분');
    eq(st.minutesDoubles, 8, '복식 8분');
    eq(st.guardMinutesSingles, 6, '단식 가드 6분');
    eq(st.guardMinutesDoubles, 5, '복식 가드 5분');
    eq(st.guardSpeedPct, 60, '가드 60%');
    eq(st.condGuardMax, 4, '컨디션 가드 4');
    eq(st.tiers, 3, '급수 3단계');
    eq(st.disciplines, 2, '단식/복식 2');
    eq(st.doiCount, 3, 'DOI 3편');
    eq(st.pmidCount, 2, 'PMID 2편');
    eq(st.pmcCount, 2, 'PMC 2편');
    var g = AI.netPlayTransitionGuide(guideEntry({ weakness: ['헤어핀'] }), { level: 'C조', discipline: '복식' });
    var evidence = g.line + ' ' + g.reason + ' ' + g.cue.join(' ') + ' ' + g.drills.map(function (d) { return d.name + ' ' + d.how; }).join(' ');
    includes(evidence, '능동', '능동');
    includes(evidence, '수동', '수동');
    includes(evidence, '전환', '전환');
    includes(evidence, '33.5%', '리프트 33.5%');
    includes(evidence, '59.3%', '블록 59.3%');
    includes(evidence, '17.2%', '드라이브 17.2%');
    includes(evidence, '303경기', '303경기');
    includes(g.sourceShort, '참고 논문', '참고 논문 한 줄');
    includes(g.sourceShort, 'Williams 2026', 'Williams 2026 표기');
    includes(g.sourceShort, 'Yuan 2024', 'Yuan 2024 표기');
    includes(g.sourceShort, 'Sheng 2025', 'Sheng 2025 표기');
  });

  /* =========================================================
   * 3. 직접 호출 · 순수성
   * ========================================================= */

  test('12-23 16시 직접 호출: 급수 문자열 하나·entry.discipline·순수성', function () {
    var n = AI.netPlayTransitionGuide({ weakness: ['헤어핀'], cond: 7 }, 'A조');
    eq(n.tier, 'high', '급수 문자열 하나도 받는다');
    var byEntry = AI.netPlayTransitionGuide({ weakness: ['헤어핀'], cond: 7, discipline: '복식' }, { level: 'C조' });
    eq(byEntry.mode, 'doubles', 'entry.discipline 으로도 복식 분기');
    var e = AI.elbowLateralGuide({ note: '팔꿈치가 뻐근해요' }, 'C조');
    eq(e.level, 'pain', '팔꿈치 외측 급수 문자열 하나도 받는다');
    var eStr = AI.elbowLateralGuide({ note: '팔꿈치 루틴' }, '초심');
    eq(eStr.level, 'detail', '팔꿈치 외측 문자열 프로필 detail');
    eq(eStr.tier, 'low', '팔꿈치 외측 문자열 프로필 tier');

    var entry = { weakness: ['헤어핀', '팔꿈치'], note: '팔꿈치가 뻐근해요', done: ['풋워크'], cond: 4, intensity: 7,
      pain: ['팔꿈치', '무릎'], todayPains: ['팔꿈치', '무릎'], plan: '네트 전환 연습', discipline: '복식' };
    var profile = { level: 'C조', discipline: '복식' };
    var snapshot = JSON.stringify(entry) + JSON.stringify(profile);
    var e1 = AI.elbowLateralGuide(entry, profile), e2 = AI.elbowLateralGuide(entry, profile);
    var n1 = AI.netPlayTransitionGuide(entry, profile), n2 = AI.netPlayTransitionGuide(entry, profile);
    eq(JSON.stringify(entry) + JSON.stringify(profile), snapshot, '입력 그대로');
    eq(JSON.stringify(e1), JSON.stringify(e2), '팔꿈치 외측 같은 결과');
    eq(JSON.stringify(n1), JSON.stringify(n2), '네트 플레이 같은 결과');
  });

  /* =========================================================
   * 4. 화면 — 두 카드가 서브 리시브 뒤에 기본 접힘으로 서고, 제목 숫자와 실제 카드 수가 같다
   * ========================================================= */

  test('12-23 16시 화면: 두 카드가 서브 리시브 뒤에 기본 접힘으로 서고, 카드 수 제목과 맞다', function () {
    var draft = { cond: 7, intensity: 5, minutes: 60, weakness: ['드라이브'], done: [], pain: [], note: '' };
    var an = analyze(draft, { level: 'C조', discipline: '복식' });
    ok(an.elbowLateral.on && an.elbowLateral.level === 'prevent', '팔꿈치 외측 prevent');
    ok(an.netPlayTransition.on && an.netPlayTransition.level === 'base', '네트 플레이 base');
    var html = BM.views.log.render(logState(an, draft, { level: 'C조', discipline: '복식' }));
    var srAt = html.indexOf('data-serve-return-press=');
    var elAt = html.indexOf('data-elbow-lateral=');
    var npAt = html.indexOf('data-net-play-transition=');
    ok(srAt >= 0 && elAt > srAt, '팔꿈치 외측 카드는 서브 리시브 뒤');
    ok(npAt > elAt, '네트 플레이 카드는 팔꿈치 외측 뒤');
    includes(html, 'data-fold="elbow-lateral"', '팔꿈치 외측 접기');
    includes(html, 'data-fold="net-play-transition"', '네트 플레이 접기');
    includes(html, 'data-elbow-lateral="prevent"', '팔꿈치 외측 prevent 속성');
    includes(html, 'data-elbow-lateral-tier="mid"', '팔꿈치 외측 급수 속성');
    includes(html, 'data-net-play-transition="base"', '네트 플레이 base 속성');
    includes(html, 'data-net-play-transition-mode="doubles"', '네트 플레이 종목 속성');
    includes(html, 'data-net-play-transition-tier="mid"', '네트 플레이 급수 속성');
    includes(html, '6주 코스 예방 루틴', '팔꿈치 외측 접기 요약');
    includes(html, '6주 코스 · 매일 약 8분 · C~B조 · 단계 4개', '팔꿈치 외측 접기 요약 상세');
    includes(html, '네트 플레이 · 전위 전환 기본', '네트 플레이 접기 요약');
    includes(html, 'C~B조 · 복식 · 드릴 2개', '네트 플레이 접기 요약 급수·종목·드릴');
    ok(!/<details class="fold fold--smash" data-fold="elbow-lateral" open>/.test(html), '팔꿈치 외측은 기본 접힘');
    ok(!/<details class="fold fold--smash" data-fold="net-play-transition" open>/.test(html), '네트 플레이는 기본 접힘');
    includes(html, '신장성 손목 신전 15회 × 3세트 (0.5~1kg)', '팔꿈치 외측 예방 1단계가 화면에');
    includes(html, '완료한 37명', '팔꿈치 외측 근거 수치가 화면에');
    includes(html, '33.5%', '네트 플레이 근거 수치가 화면에');
    ok(html.indexOf('undefined') < 0, 'undefined 없음');
    ok(html.indexOf('NaN') < 0, 'NaN 없음');
    var sum = detailSummary(html);
    var m = sum.match(/동작·드릴 (\d+)/);
    ok(m, '제목에 동작·드릴 수: ' + sum);
    eq(Number(m[1]), cardCount(html), '제목 숫자 = 실제 카드 수');
  });

  test('12-23 16시 화면: 급수·종목·가드·단계에 따라 카드 본문이 갈린다', function () {
    var d1 = { cond: 7, intensity: 5, weakness: ['헤어핀'], note: '', pain: [] };
    var an1 = analyze(d1, { level: '초심', discipline: '복식' });
    var html1 = BM.views.log.render(logState(an1, d1, { level: '초심', discipline: '복식' }));
    includes(html1, 'data-net-play-transition="weak"', '네트 플레이 weak 속성');
    includes(html1, '초심~D조', '초심 급수 라벨');
    includes(html1, '네트 위 10cm', '초심 네트 위 10cm');
    includes(html1, '8개 × 2세트', '초심 복식 8개 × 2세트');
    ok(!/<details class="fold fold--smash" data-fold="net-play-transition" open>/.test(html1), '네트 플레이 카드 기본 접힘');
    includes(html1, 'data-elbow-lateral="prevent"', '팔꿈치 외측 prevent 유지');

    var d2 = { cond: 4, intensity: 5, weakness: ['리프트'], note: '', pain: ['무릎'] };
    var an2 = analyze(d2, { level: '선수부', discipline: '단식' });
    var html2 = BM.views.log.render(logState(an2, d2, { level: '선수부', discipline: '단식' }));
    includes(html2, 'data-net-play-transition-guard="on"', '네트 플레이 가드 속성');
    includes(html2, 'data-net-play-transition-mode="singles"', '단식 속성');
    var text2 = plain(html2);
    includes(text2, '가드 — 제자리 얕은 리프트', '가드 접기 요약');
    includes(text2, '제자리 얕은 리프트만', '가드 드릴');
    includes(text2, '강도 60%', '가드 강도');
    includes(text2, '깊은 전위 런지 없음', '깊은 전위 런지 없음');
    includes(text2, '깊고 무리한 전위 런지', '전위 런지 제한');
    includes(text2, '강한 네트 킬', '강한 네트 킬 제한');
    includes(text2, '무릎 통증', '무릎 통증 가드 줄');
    includes(html2, 'data-elbow-lateral-guard="on"', '컨디션 4 팔꿈치 외측 가드 속성');

    var d3 = { cond: 7, intensity: 5, weakness: [], note: '팔꿈치 외측 루틴을 짜고 싶어요', pain: [] };
    var an3 = analyze(d3, { level: 'C조', discipline: '복식' });
    var html3 = BM.views.log.render(logState(an3, d3, { level: 'C조', discipline: '복식' }));
    includes(html3, 'data-elbow-lateral="detail"', '팔꿈치 외측 detail 속성');
    var text3 = plain(html3);
    includes(text3, '상세 안내', '팔꿈치 외측 상세 접기 요약');
    includes(text3, '상세 루틴', '팔꿈치 외측 상세 루틴 제목');
    includes(text3, '신장성 손목 신전 15회 × 3세트 + 3초 내리기', '팔꿈치 외측 상세 1단계');
    includes(text3, '그립 두께 점검', '팔꿈치 외측 그립 두께 점검');

    var d4 = { cond: 7, intensity: 5, weakness: [], note: '팔꿈치가 뻐근해요', pain: [] };
    var an4 = analyze(d4, { level: 'C조', discipline: '복식' });
    var html4 = BM.views.log.render(logState(an4, d4, { level: 'C조', discipline: '복식' }));
    includes(html4, 'data-elbow-lateral="pain"', '팔꿈치 외측 pain 속성');
    includes(html4, 'data-elbow-lateral-guard="on"', '팔꿈치 외측 pain 가드 속성');
    var text4 = plain(html4);
    includes(text4, '통증 — 가벼운 신장성·스트레칭', '팔꿈치 외측 pain 접기 요약');
    includes(text4, '강한 스매시', '팔꿈치 외측 pain 강한 스매시 제외');
    includes(text4, '가벼운 신장성 손목 신전', '팔꿈치 외측 pain 가벼운 신장성');

    var d5 = { cond: 7, intensity: 5, weakness: [], note: '팔꿈치 바깥이 욱신거려요', pain: [] };
    var an5 = analyze(d5, { level: 'C조', discipline: '복식' });
    var html5 = BM.views.log.render(logState(an5, d5, { level: 'C조', discipline: '복식' }));
    includes(html5, 'data-elbow-lateral="acute"', '팔꿈치 외측 acute 속성');
    includes(html5, 'data-elbow-lateral-guard="on"', '팔꿈치 외측 acute 가드 속성');
    var text5 = plain(html5);
    includes(text5, '급성 외측 팔꿈치 보호', '팔꿈치 외측 acute 접기 요약');
    includes(text5, '오늘 훈련 중단', '팔꿈치 외측 acute 중단');
    includes(text5, '정형외과 진료', '팔꿈치 외측 acute 진료');
    includes(text5, '물건 들기', '팔꿈치 외측 acute 물건 들기');
    includes(text5, '악력', '팔꿈치 외측 acute 악력');
  });

  test('12-23 16시 진단: 키워드·통증·급성·가드는 진단 줄을 서고, 여섯 줄을 넘지 않는다', function () {
    var anE = analyze({ cond: 7, intensity: 5, minutes: 50, weakness: [], note: '팔꿈치가 뻐근해요', pain: [] }, { discipline: '복식' });
    var labelsE = anE.insights.map(function (i) { return i.label; });
    ok(labelsE.indexOf('팔꿈치 외측 보호 · 테니스 엘보 & 전완 신장성 강화') >= 0, '팔꿈치 통증 줄: ' + labelsE.join(' | '));
    ok(anE.insights.length <= 6, '여섯 줄 이하: ' + anE.insights.length);
    includes(anE.elbowLateral.rehabLine, '팔꿈치 외측', '회복 처방 한 줄');

    var anA = analyze({ cond: 5, intensity: 7, minutes: 60, weakness: [], note: '팔꿈치 바깥이 욱신거려요', pain: [] }, { discipline: '복식' });
    var labelsA = anA.insights.map(function (i) { return i.label; });
    ok(labelsA.indexOf('팔꿈치 외측 보호 · 테니스 엘보 & 전완 신장성 강화') >= 0, '팔꿈치 급성 줄: ' + labelsA.join(' | '));
    var acuteRow = anA.insights.filter(function (i) { return i.label === '팔꿈치 외측 보호 · 테니스 엘보 & 전완 신장성 강화'; })[0];
    eq(acuteRow && acuteRow.icon, 'alert', '급성 줄 아이콘 alert');
    includes(acuteRow ? acuteRow.detail : '', '팔꿈치 외측 급성', '급성 줄 요약');
    ok(anA.insights.length <= 6, '여섯 줄 이하: ' + anA.insights.length);

    var anN = analyze({ cond: 7, intensity: 5, minutes: 45, weakness: ['전위'], note: '', pain: [] }, { discipline: '복식' });
    var labelsN = anN.insights.map(function (i) { return i.label; });
    ok(labelsN.indexOf('네트 헤어핀 · 리프트 전환 & 전위 압박') >= 0, '네트 플레이 약점 줄: ' + labelsN.join(' | '));
    ok(anN.insights.length <= 6, '여섯 줄 이하: ' + anN.insights.length);
    includes(anN.netPlayTransition.rehabLine, '네트 플레이', '네트 플레이 회복 처방 한 줄');
  });

  /* =========================================================
   * 5. 근거 · 안전 · 보존
   * ========================================================= */

  test('12-23 16시 안전: 새 카드 문구·근거에 실존 선수 이름과 시트 ID가 없다', function () {
    if (!hasNode) return;
    var names = ['김원호', '안세영', '서승재', '박주봉', '김동문', '나경민', '조환비'];
    names = names.concat([['리총', '웨이'].join(''), ['린', '단'].join(''), ['천', '롱'].join('')]);
    var src = readRoot('js/ai.js');
    var at = src.indexOf('팔꿈치 외측 보호 · 테니스 엘보 & 전완 신장성 강화 — 예방·상세·통증·급성 4분기');
    var end = src.indexOf('점프 착지 발 각도 — 아킬레스건 부하', at);
    ok(at > 0 && end > at, '새 두 구간 찾음');
    var block = src.slice(at, end);
    names.forEach(function (n) { excludes(block, n, '새 근거에 ' + n + ' 없음'); });
    excludes(block, '1sqxAM6esk', '시트 ID 없음');
    includes(block, 'ELBOW_LATERAL_LOAD', '구간이 맞다(팔꿈치 외측)');
    includes(block, 'NET_PLAY_TRANSITION', '구간이 맞다(네트 플레이)');
    var view = readRoot('js/views/log.js');
    var vAt = view.indexOf('function elbowLateralBlock(');
    var vEnd = view.indexOf('function girdBlock(', vAt);
    ok(vAt > 0 && vEnd > vAt, '카드 화면 구간 찾음');
    var vBlock = view.slice(vAt, vEnd);
    names.forEach(function (n) { excludes(vBlock, n, '카드 화면에 ' + n + ' 없음'); });
    includes(vBlock, 'data-elbow-lateral', '팔꿈치 외측 카드');
    includes(vBlock, 'data-net-play-transition', '네트 플레이 카드');
    includes(vBlock, '.map(function', '단계·드릴은 map 으로 그린다');
    var draft = { cond: 4, intensity: 7, weakness: ['전위'], pain: ['팔꿈치'], note: '팔꿈치가 뻐근해요', done: [] };
    var an = analyze(draft, { discipline: '복식' });
    var html = BM.views.log.render(logState(an, draft, { discipline: '복식' }));
    var text = plain(html);
    names.forEach(function (n) { excludes(text, n, '화면에 ' + n + ' 없음'); });
    ['DOI', 'p=', 'p<', 'SHAP', 'AUC', '기계학습', '머신러닝 정확도'].forEach(function (w) {
      excludes(text, w, '화면에 ' + w + ' 없음');
    });
    var srcText = AI.ELBOW_LATERAL_LOAD.source + ' ' + AI.NET_PLAY_TRANSITION.source;
    excludes(srcText, '1sqxAM6esk', '출처에 시트 ID 없음');
  });

  test('12-23 16시 보존: 기존 AI 카드와 bm-v1.218.0 기능은 그대로다', function () {
    if (!hasNode) return;
    var draft = { cond: 6, intensity: 6, minutes: 60, weakness: ['헤어핀', '드라이브', '서브'], pain: [], note: '' };
    var an = analyze(draft, { discipline: '복식' });
    ok(an.netGrip.on, '네트 그립 그대로');
    ok(an.driveBackhand.on, '드라이브·백핸드 그대로');
    ok(an.serveThirdShot.on, '서브·3구 주도권 그대로');
    eq(an.dropClearDisguise.on, false, '드롭·클리어 키워드가 없으면 꺼짐');
    eq(an.ankleBalance.on, false, '발목 키워드·저컨디션이 없으면 꺼짐');
    eq(an.kneePatellar.level, 'prevent', '무릎은 일반 예방 루틴');
    eq(an.smashDefense.level, 'base', '스매시 수비는 base 기본 카드');
    eq(an.hipGroinAdductor.level, 'prevent', '고관절·내전근은 prevent 기본 카드');
    eq(an.hamstringNordic.level, 'prevent', '햄스트링은 prevent 기본 카드');
    eq(an.serveReturnPress.level, 'base', '서브 리시브는 base 기본 카드');
    eq(an.elbowLateral.level, 'prevent', '팔꿈치 외측은 prevent 기본 카드');
    eq(an.netPlayTransition.level, 'weak', '네트 플레이는 헤어핀 약점에 weak');
    var html = BM.views.log.render(logState(an, draft, { discipline: '복식' }));
    includes(html, 'data-net-grip=', '네트 그립 카드 그대로');
    includes(html, 'data-drive-backhand=', '드라이브 카드 그대로');
    includes(html, 'data-serve-third-shot=', '서브·3구 카드 그대로');
    includes(html, 'data-knee-patellar="prevent"', '무릎 예방 카드 그대로');
    includes(html, 'data-smash-defense="base"', '스매시 수비 기본 카드');
    includes(html, 'data-hip-groin="prevent"', '고관절·내전근 예방 카드');
    includes(html, 'data-hamstring="prevent"', '햄스트링 예방 카드');
    includes(html, 'data-serve-return-press="base"', '서브 리시브 기본 카드');
    includes(html, 'data-elbow-lateral="prevent"', '팔꿈치 외측 기본 카드');
    includes(html, 'data-net-play-transition="weak"', '네트 플레이 약점 카드');

    /* v1.218.0 크림슨 타월 109품목 · heart-rpc-v1.229-all.sql · Day 34 대비 보존 */
    var RC = BM.racketcustom;
    var parts = 0;
    Object.keys(RC.PARTS).forEach(function (s) { parts += RC.itemsOf(s).length; });
    eq(parts, 105, '파츠 102 보존');
    eq(parts + Object.keys(RC.BODIES).length, 109, '전체 109품목 보존');
    ok(!!RC.itemOf('grip', 'crimson_towel'), '크림슨 타월 그립 보존');
    ok(!!RC.itemOf('charm', 'crimson_wing'), '크림슨 윙 참 보존');
    ok(exists('supabase/heart-rpc-v1.229-all.sql'), 'heart-rpc-v1.229-all.sql 보존');
    includes(readRoot('supabase/heart-rpc-v1.229-all.sql'), '109품목', '서버 가격표 109품목 보존');
    includes(readRoot('styles.css'), '/* bm-v1.218.0 (Day 34)', 'Day 34 대비 보정 주석 보존');
    includes(readRoot('styles.css'), 'color: #f2f6f3; cursor: pointer;', 'Day 34 .rkpart 고정 밝은 글자 보존');
    includes(readRoot('styles.css'), '.planbox__src { font-size: 10px; line-height: 1.4; color: var(--muted); opacity: 1; }', 'Day 34 .planbox__src 흐림 .72 → 4.5:1 이상');
    includes(readRoot('styles.css'), '[data-theme="th_night"] .planbox .planbox__v,\n[data-theme="th_night"] .planbox .planbox__src { color: #a7b6ae; }', 'Day 34 다크 .planbox 보조 글자 4.5:1 이상');
    includes(readRoot('js/views/letterfly.js'), 'is-open', '편지지 비행 가드 보존');
    includes(readRoot('js/wallpaper.js'), '1WQqBbuqXJgx0qMvyavTSp_GTlhUBXISL', '통합 앱 vc216 링크 보존');
  });

  /* =========================================================
   * 6. 실브라우저 점검 스크립트 · 버전
   * ========================================================= */

  test('12-23 16시 실브라우저 점검: verify-v1219.py 가 두 카드·320·390·대비·CSP·캡처를 담는다', function () {
    if (!hasNode) return;
    ok(exists('test/verify-v1219.py'), '스크립트 있음');
    var py = readRoot('test/verify-v1219.py');
    includes(py, '(390, 844)', '390×844');
    includes(py, '(320, 568)', '320×568');
    includes(py, 'def overlap', '겹침 계산');
    includes(py, 'def overflow', '가로 넘침 계산');
    includes(py, 'data-elbow-lateral', '팔꿈치 외측 카드');
    includes(py, 'data-net-play-transition', '네트 플레이 카드');
    includes(py, 'SAMPLES', '시나리오 묶음');
    includes(py, 'save-log', '기존 핵심 버튼(일지 저장)');
    includes(py, 'data-tab=', '기존 핵심 버튼(탭 이동)');
    includes(py, 'securitypolicyviolation', 'CSP 위반 감시');
    includes(py, 'elbow-open', '팔꿈치 외측 카드 펼침 캡처');
    includes(py, 'netplay-open', '네트 플레이 카드 펼침 캡처');
    includes(py, 'live-1223-219', '라이브 캡처 접두어');
    includes(py, 'nocache=219', '라이브 캐시 키');
    includes(py, 'th_night', '다크 테마 대비 측정');
    includes(py, 'ratio', '대비 비율 계산');
  });

  test('v1.230.0 버전: sw · app · push · 3D REV · 스타일 캐시 · TWA · README · 테스트 목록', function () {
    if (!hasNode) return;
    includes(readRoot('sw.js'), "var VERSION = 'bm-v1.230.0'", '서비스워커');
    includes(readRoot('app.js'), "version: 'v1.230.0'", '앱');
    includes(readRoot('js/push.js'), "version: 'v1.230.0'", '푸시');
    includes(readRoot('js/racket3d.js'), "var REV = '1.230.0'", '3D 모듈');
    var styles = readRoot('index.html').match(/styles\.css\?v=([0-9-]+)/g) || [];
    eq(styles.length, 1, '스타일 캐시 키는 한 곳');
    eq(styles[0], 'styles.css?v=20261226-1', '스타일 캐시 키');
    var twa = JSON.parse(readRoot('twa-manifest.json'));
    eq(twa.appVersionName, '1.230.0', 'TWA 이름');
    eq(twa.appVersion, '1.230.0', 'TWA 버전');
    eq(twa.appVersionCode, 227, 'TWA 코드(213 + 1)');
    includes(readRoot('README.md'), 'bm-v1.230.0', 'README');
    includes(readRoot('test/run.js'), 'test/ux1223-1600.test.js', '테스트 목록');
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
