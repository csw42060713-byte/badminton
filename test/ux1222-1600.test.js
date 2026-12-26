/* ============================================================
 * test/ux1222-1600.test.js — bm-v1.215.0 (2026-12-22 16:00)
 *
 *   ① 배드민턴 AI › '햄스트링 보호 · 노르딕 편심'(HAMSTRING_NORDIC / hamstringNordicGuide)
 *      · prevent(기본): 주 2회 10~12분 예방 루틴 — 노르딕 햄스트링 편심·엉덩이 브리지 아이소메트릭·
 *        햄스트링 스트레칭·스프린트, 급수 3단계(초심~D조 / C~B조 / A조~자강·선수부)
 *      · detail: 햄스트링·허벅지 뒤·엉덩이·좌상 키워드 4단계 상세 루틴
 *      · pain(guarded): 통증·뻐근·당김 → 고강도 스프린트·풀 노르딕 제외, 가벼운 브리지 아이소메트릭·스트레칭
 *      · acute(guarded): ‘뚝’·찢어짐·걷기 힘듦·갑작스러운 붓기·멍 → 즉시 중단·냉찜질·압박·거상·정형외과 진료
 *      · 컨디션 4 이하도 가드 → 가벼운 브리지·스트레칭 전환(통증 3/10 초과 시 중단)
 *      · 근거: Karakaş et al. BIOtecnia 2025 (DOI 10.18633/biotecnia.v27.2554) ·
 *        Stepper et al. BMJ Open Sport & Exercise Medicine 2025 (DOI 10.1136/bmjsem-2024-002127, PMID 39897988, PMC11781153) ·
 *        Xiao, Duan & Weng Research in Sports Medicine 2026 (DOI 10.1080/15438627.2026.2680707, PMID 42217216)
 *   ② 배드민턴 AI › '서브 리시브 · 4구 압박 & 전환점'(SERVE_RETURN_PRESS / serveReturnPressGuide)
 *      · 급수 3단계 × 단식/복식. 짧은 서브를 띄우지 않고 네트 앞 샷·푸시·플랫 드라이브로 먼저 압박
 *        (단식: 네트 앞 긍정적 전환→상대 띄움 유도 / 복식: 높은 타점 직선 리시브→4구 후위 공격 연결)
 *      · 약점·메모·훈련계획 키워드 weak/note/plan, 없어도 base 기본 접힘 카드
 *      · 컨디션 4 이하·관절 통증(무릎·발목·허리·손목·어깨·팔꿈치·아킬레스건) guarded: 제자리 네트 리시브 60%
 *      · 근거: Gawin et al. IJPAS 2013 (DOI 10.1080/24748668.2013.11868694) ·
 *        Carboch & Smoček 2020 (DOI 10.34256/ijpefs2014) · Hammes & Link J Sports Sci 2024 (DOI 10.1080/02640414.2024.2323327, PMID 38477311)
 *   ③ 화면 — 두 카드가 고관절·내전근 바로 뒤에 기본 접힘으로 서고, 제목 숫자 = 실제 카드 수
 *   ④ 진단 — prevent·base 기본 카드는 진단 줄을 늘리지 않고 카드로만, 키워드·통증·급성·가드는 진단 줄
 *   ⑤ 보존 — bm-v1.214.0(109품목·크림슨 윙·heart-rpc-v1.229-all.sql·편지지 가드)·기존 AI 가이드 유지
 *   ⑥ 근거·안전 — DOI·PMID 명시, 실존 선수 이름·시트 ID 없음, 화면에 통계 기호·전문용어 없음
 *   ⑦ 버전 — sw bm-v1.215.0 · app/push v1.215.0 · 3D REV 1.215.0 · styles.css?v=20261222-3 ·
 *      TWA 1.215.0(210) · README · 테스트 목록 · verify-v1215.py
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
      me: { key: 'u_1222_me', nick: '나래', level: o.level || 'C조',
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
  function cardSeg(html, attr, val) {
    var at = html.indexOf('data-' + attr + '="' + val + '"');
    if (at < 0) return '';
    var start = html.lastIndexOf('<div class="planbox mt8"', at);
    var end = html.indexOf('</details></div>', at);
    return plain(html.slice(start < 0 ? at : start, end < 0 ? undefined : end + 14));
  }

  /* =========================================================
   * 0. 배선
   * ========================================================= */

  test('12-22 16시 배선: ai.js 가 두 가이드를 내보내고 화면이 카드로 부른다', function () {
    eq(typeof AI.hamstringNordicGuide, 'function', 'hamstringNordicGuide');
    eq(typeof AI.serveReturnPressGuide, 'function', 'serveReturnPressGuide');
    ok(!!AI.HAMSTRING_NORDIC && !!AI.HAMSTRING_NORDIC_STATS, 'HAMSTRING_NORDIC 상수·stats');
    ok(!!AI.SERVE_RETURN_PRESS && !!AI.SERVE_RETURN_PRESS_STATS, 'SERVE_RETURN_PRESS 상수·stats');
    eq(typeof AI.hamstringNordicTierOf, 'function', 'hamstringNordicTierOf');
    eq(typeof AI.serveReturnPressTierOf, 'function', 'serveReturnPressTierOf');
    eq(typeof AI.serveReturnPressModeOf, 'function', 'serveReturnPressModeOf');
    if (!hasNode) return;
    var view = readRoot('js/views/log.js');
    includes(view, "addCard('햄스트링 보호', hamstringNordicBlock(", '카드 목록에 햄스트링 보호');
    includes(view, "addCard('서브 리시브', serveReturnPressBlock(", '카드 목록에 서브 리시브');
    includes(view, 'data-fold="hamstring-nordic"', '햄스트링 접기');
    includes(view, 'data-fold="serve-return-press"', '서브 리시브 접기');
    includes(view, 'an.hamstringNordic', '분석 결과에서 햄스트링 카드를 읽는다');
    includes(view, 'an.serveReturnPress', '분석 결과에서 서브 리시브 카드를 읽는다');
    var ai = readRoot('js/ai.js');
    includes(ai, 'var hamstringNordic = hamstringNordicGuide(', 'analyze 가 햄스트링을 계산');
    includes(ai, 'var serveReturnPress = serveReturnPressGuide(', 'analyze 가 서브 리시브를 계산');
    includes(ai, 'hamstringNordic: hamstringNordic', '결과에 담는다(햄스트링)');
    includes(ai, 'serveReturnPress: serveReturnPress', '결과에 담는다(서브 리시브)');
    includes(readRoot('test/run.js'), 'test/ux1222-1600.test.js', '이 시험이 실행 목록에 있다');
  });

  /* =========================================================
   * 1. 햄스트링 보호 · 노르딕 편심
   * ========================================================= */

  test('햄스트링: 일반 상태는 주 2회 10~12분 예방 루틴(prevent) — 노르딕·브리지·스트레칭·스프린트 4단계', function () {
    var g = AI.hamstringNordicGuide(guideEntry({ weakness: ['드라이브'], note: '가벼운 스트록', done: ['코어'] }), 'C조');
    eq(g.on, true, '일반 상태에도 켜짐');
    eq(g.level, 'prevent', 'prevent 단계');
    eq(g.guarded, false, '가드 아님');
    eq(g.minutes, 10, 'C~B조 10분');
    eq(g.tier, 'mid', 'C조 = mid');
    eq(g.tierLabel, 'C~B조', '급수 라벨');
    eq(g.steps.length, 4, '예방 루틴 4단계');
    eq(g.label, '주 2회 · 10~12분', '이름표');
    eq(g.title, '햄스트링 보호 · 노르딕 편심', '제목');
    eq(g.why.length, 0, 'prevent 이유 없음');
    var names = g.steps.map(function (s) { return s.name; }).join(' ');
    includes(names, '노르딕 햄스트링 편심 5회 × 2세트', 'mid 노르딕 5회 × 2세트');
    includes(names, '엉덩이 브리지 아이소메트릭', '브리지 아이소메트릭');
    includes(names, '햄스트링 스트레칭', '스트레칭');
    includes(names, '10m 가속 스프린트 4~6회', '10m 스프린트');
    var cue = g.cue.join(' ');
    includes(cue, '어깨~무릎을 일직선', '노르딕 핵심 큐 일직선');
    includes(cue, '허리 과신전', '허리 과신전 최소화');
    includes(cue, '엉덩이 굽힘', '엉덩이 굽힘 최소화');
    includes(cue, '천천히 내려가고', '제어 가능한 범위 천천히');
    includes(cue, '10초 휴식', '세트 사이 10초 휴식');
    includes(cue, '주 2회', '주 2회');
    includes(cue, '10~12분', '10~12분');
    includes(g.advice, '주 2회', '한 줄 처방 주 2회');
    includes(g.brief, '주 2회 10~12분', '요약 주 2회 10~12분');
    var an = analyze({ cond: 7, intensity: 5, minutes: 50, weakness: ['헤어핀'], note: '가벼운 스트록', pain: [] });
    eq(an.hamstringNordic.level, 'prevent', 'analyze prevent');
    eq(an.insights.map(function (i) { return i.label; }).indexOf('햄스트링 보호 · 노르딕 편심'), -1,
      'prevent 카드는 진단 줄을 늘리지 않는다');
    ok(!an.care.rehab.some(function (s) { return String(s).indexOf('햄스트링 —') === 0; }), '회복 처방도 늘리지 않는다');
  });

  test('햄스트링: 급수 3분기(low 초심~D조 / mid C~B조 / high A조~자강·선수부) 맞춤 세트·난이도', function () {
    var low = AI.hamstringNordicGuide(guideEntry({}), { level: '초심', discipline: '복식' });
    eq(low.tier, 'low', '초심 = low');
    eq(low.tierLabel, '초심~D조', 'low 라벨');
    eq(low.minutes, 10, 'low 10분');
    includes(low.steps[0].name, '노르딕 햄스트링 편심 3회 × 2세트', 'low 3회 × 2세트');
    includes(low.steps[3].name, '10m 가벼운 스텝·달리기 4회', 'low 가벼운 스텝·달리기');
    includes(low.cue.join(' '), '3회 × 2세트', 'low 코치 포인트');
    eq(AI.hamstringNordicGuide(guideEntry({}), 'D조').tier, 'low', 'D조 = low');

    var mid = AI.hamstringNordicGuide(guideEntry({}), 'B조');
    eq(mid.tier, 'mid', 'B조 = mid');
    includes(mid.steps[0].name, '5회 × 2세트', 'mid 5회 × 2세트');
    includes(mid.steps[3].name, '10m 가속 스프린트 4~6회', 'mid 10m 스프린트');
    eq(AI.hamstringNordicGuide(guideEntry({}), 'C조').tier, 'mid', 'C조 = mid');

    var high = AI.hamstringNordicGuide(guideEntry({}), 'A조');
    eq(high.tier, 'high', 'A조 = high');
    eq(high.tierLabel, 'A조~자강·선수부', 'high 라벨');
    eq(high.minutes, 12, 'high 12분');
    includes(high.steps[0].name, '5~6회 × 3세트', 'high 5~6회 × 3세트');
    includes(high.steps[1].name, '12회 × 2세트', 'high 브리지 12회');
    includes(high.steps[3].name, '10m 가속 스프린트 6회 + T-test 민첩성 3회', 'high T-test 민첩성');
    includes(high.cue.join(' '), 'T-test 민첩성', 'high 코치 포인트');
    eq(AI.hamstringNordicGuide(guideEntry({}), '선수부').tier, 'high', '선수부 = high');
    eq(AI.hamstringNordicGuide(guideEntry({}), '자강').tier, 'high', '자강 = high');
  });

  test('햄스트링: 햄스트링·허벅지 뒤·엉덩이·좌상 키워드는 4단계 상세(detail)', function () {
    ['햄스트링', '허벅지 뒤', '허벅지뒤', '엉덩이', '좌상'].forEach(function (w) {
      var g = AI.hamstringNordicGuide(guideEntry({ note: w + ' 루틴 알려줘' }), 'C조');
      eq(g.on, true, w + ' 켜짐');
      eq(g.level, 'detail', w + ' = detail');
      eq(g.guarded, false, w + ' 가드 아님');
      eq(g.steps.length, 4, w + ' 상세 4단계');
      includes(g.steps[0].name, '노르딕 햄스트링 편심 5회 × 3세트', w + ' 상세 1단계');
      includes(g.advice, '상세 루틴 4단계', w + ' 상세 처방');
      includes(g.label, '상세 안내', w + ' 상세 이름표');
      includes(g.why.join(' '), '메모', w + ' why 메모');
    });
    var lowDetail = AI.hamstringNordicGuide(guideEntry({ note: '햄스트링 루틴' }), '초심');
    includes(lowDetail.steps[0].name, '4회 × 3세트', 'low 상세 4회 × 3세트');
    var past = AI.hamstringNordicGuide(guideEntry({ pain: ['허벅지'], todayPains: [] }), 'C조');
    eq(past.level, 'detail', '지난 일지 허벅지 뒤 통증(오늘 아님) = detail');
    includes(past.why.join(' '), '최근 일지', '최근 일지 why');
    var weak = AI.hamstringNordicGuide(guideEntry({ weakness: ['햄스트링'] }), 'C조');
    eq(weak.level, 'detail', '약점 햄스트링 = detail');
    includes(weak.why.join(' '), '약점', '약점 why');
    var plan = AI.hamstringNordicGuide(guideEntry({ plan: '햄스트링 보강 10분' }), 'C조');
    eq(plan.level, 'detail', '훈련계획 = detail');
    var done = AI.hamstringNordicGuide(guideEntry({ done: ['햄스트링 스트레칭'] }), 'C조');
    eq(done.level, 'detail', '완료훈련 = detail');
    var anPlan = analyze({ cond: 7, intensity: 5, weakness: [], note: '', pain: [], pro: { '하체': '햄스트링 보강' } });
    eq(anPlan.hamstringNordic.level, 'detail', 'analyze 가 draft.pro 훈련계획 키워드를 읽는다');
  });

  test('햄스트링: 통증·뻐근·당김은 pain(guarded) — 고강도 스프린트·풀 노르딕 제외, 가벼운 브리지·스트레칭', function () {
    [
      { note: '햄스트링이 뻐근해요' },
      { note: '허벅지 뒤가 아파요' },
      { note: '엉덩이 통증이 있어요' },
      { note: '좌상 당김이 있어요' },
      { pain: ['햄스트링'], todayPains: ['햄스트링'] },
      { pain: ['허벅지'], todayPains: ['허벅지'] }
    ].forEach(function (c, i) {
      var g = AI.hamstringNordicGuide(guideEntry(Object.assign({ cond: 7, intensity: 5 }, c)), 'C조');
      eq(g.on, true, '통증 케이스 ' + i + ' 켜짐');
      eq(g.level, 'pain', '통증 케이스 ' + i + ' = pain');
      eq(g.guarded, true, '통증 케이스 ' + i + ' 가드');
      eq(g.minutes, 6, '통증 케이스 ' + i + ' 6분');
      eq(g.steps.length, 4, '통증 케이스 ' + i + ' 4단계');
      includes(g.label, '통증 — 가벼운 브리지·스트레칭', '통증 케이스 ' + i + ' 이름표');
      includes(g.brief, '햄스트링 통증', '통증 케이스 ' + i + ' 요약');
      var txt = g.guardLine + ' ' + g.steps.map(function (s) { return s.name + ' ' + s.how; }).join(' ') + ' ' + g.advice;
      includes(txt, '고강도 스프린트', '통증 케이스 ' + i + ' 고강도 스프린트 제외');
      includes(txt, '풀 노르딕', '통증 케이스 ' + i + ' 풀 노르딕 제외');
      includes(txt, '브리지 아이소메트릭', '통증 케이스 ' + i + ' 가벼운 브리지');
      includes(txt, '스트레칭', '통증 케이스 ' + i + ' 스트레칭');
      includes(txt, '3/10', '통증 케이스 ' + i + ' 통증 3/10 기준');
    });
    excludes(AI.hamstringNordicGuide(guideEntry({ note: '햄스트링이 뻐근해요' }), 'C조').steps.map(function (s) { return s.name + ' ' + s.how; }).join(' '),
      '노르딕 햄스트링 편심 5회', '통증 날에는 풀 노르딕 드릴이 없다');
  });

  test('햄스트링: 급성 의심(‘뚝’·찢어짐·걷기 힘듦·갑작스러운 붓기·멍)은 acute(guarded)', function () {
    [
      '햄스트링에서 뚝 소리가 났어요',
      '허벅지 뒤가 찢어지는 느낌이에요',
      '햄스트링이 찢어졌어요',
      '햄스트링 때문에 걷기 힘들어요',
      '허벅지 뒤에 갑작스러운 붓기가 있어요',
      '엉덩이에 멍이 들었어요'
    ].forEach(function (note, i) {
      var g = AI.hamstringNordicGuide(guideEntry({ note: note, cond: 7, intensity: 5 }), 'C조');
      eq(g.on, true, '급성 케이스 ' + i + ' 켜짐');
      eq(g.level, 'acute', '급성 케이스 ' + i + ' = acute');
      eq(g.guarded, true, '급성 케이스 ' + i + ' 가드');
      eq(g.minutes, 0, '급성 케이스 ' + i + ' 운동 시간 0');
      eq(g.steps.length, 4, '급성 케이스 ' + i + ' 4단계');
      includes(g.label, '급성', '급성 케이스 ' + i + ' 이름표');
      includes(g.brief, '햄스트링 급성', '급성 케이스 ' + i + ' 요약');
      var txt = g.steps.map(function (s) { return s.name + ' ' + s.how; }).join(' ') + ' ' + g.advice;
      includes(txt, '즉시 중단', '급성 케이스 ' + i + ' 즉시 중단');
      includes(txt, '냉찜질', '급성 케이스 ' + i + ' 냉찜질');
      includes(txt, '압박', '급성 케이스 ' + i + ' 압박');
      includes(txt, '거상', '급성 케이스 ' + i + ' 거상');
      includes(txt, '정형외과', '급성 케이스 ' + i + ' 정형외과 진료');
    });
    var knee = AI.hamstringNordicGuide(guideEntry({ note: '무릎이 붓고 잠겨요', cond: 7, intensity: 5 }), 'C조');
    eq(knee.level, 'prevent', '햄스트링과 상관없는 붓기는 급성이 아님');
    eq(knee.guarded, false, '햄스트링과 상관없는 붓기로 가드되지 않음');
  });

  test('햄스트링: 컨디션 4 이하 가드 — 고강도 스프린트·풀 노르딕 제외, 가벼운 브리지·스트레칭 6분', function () {
    var c4 = AI.hamstringNordicGuide(guideEntry({ cond: 4 }), 'C조');
    eq(c4.level, 'prevent', '단계는 prevent 유지');
    eq(c4.guarded, true, '컨디션 4 = 가드');
    eq(c4.minutes, 6, '가드 6분');
    eq(c4.steps.length, 4, '가드 4단계');
    includes(c4.label, '가드 · 가벼운 브리지·스트레칭', '가드 이름표');
    includes(c4.guardLine, '컨디션 4', '가드 줄에 컨디션');
    includes(c4.guardLine, '고강도 스프린트', '고강도 스프린트 제외');
    includes(c4.guardLine, '풀 노르딕', '풀 노르딕 제외');
    includes(c4.guardLine, '3/10', '3/10 기준');
    var txt = c4.steps.map(function (s) { return s.name + ' ' + s.how; }).join(' ');
    includes(txt, '브리지 아이소메트릭', '가벼운 브리지 아이소메트릭');
    includes(txt, '스트레칭', '스트레칭');
    includes(c4.advice, '가벼운 엉덩이 브리지', '오늘 이렇게 가드 안내');
    includes(c4.brief, '가드', '요약에 가드');
    excludes(c4.steps[0].name, '노르딕 햄스트링 편심 5회', '가드 날에는 풀 노르딕 없음');
    var c5 = AI.hamstringNordicGuide(guideEntry({ cond: 5 }), 'C조');
    eq(c5.guarded, false, '컨디션 5는 가드 아님');
    eq(c5.steps[0].name.indexOf('노르딕 햄스트링 편심'), 0, '컨디션 5는 예방 루틴');
  });

  test('햄스트링: 근거에 DOI 3편·PMID 2편·PMC 1편과 수치가 적혀 있다', function () {
    ['10.18633/biotecnia.v27.2554', '10.1136/bmjsem-2024-002127', '10.1080/15438627.2026.2680707'].forEach(function (d) {
      includes(AI.HAMSTRING_NORDIC.source, d, 'DOI ' + d);
    });
    ['39897988', '42217216', 'PMC11781153'].forEach(function (p) {
      includes(AI.HAMSTRING_NORDIC.source, p, 'PMID/PMC ' + p);
    });
    var st = AI.HAMSTRING_NORDIC_STATS;
    eq(st.maleAthletes, 11, '남 11명');
    eq(st.femaleAthletes, 6, '여 6명');
    eq(st.athletes, 17, '총 17명');
    eq(st.agilityR, -0.806, 'T-test r = -0.806');
    eq(st.agilityP, 0.001, 'T-test p = 0.001');
    eq(st.sprint10mR, -0.778, '10m 스프린트 r = -0.778');
    eq(st.sprint10mP, 0.001, '10m 스프린트 p = 0.001');
    eq(st.reviews, 19, '부상 19편');
    eq(st.lowerLimbInjuryMinPct, 41, '하지 부상 41%');
    eq(st.lowerLimbInjuryMaxPct, 92, '하지 부상 92%');
    eq(st.strainMinPct, 11, '근육 좌상 11%');
    eq(st.strainMaxPct, 64, '근육 좌상 64%');
    eq(st.overuseMinPct, 25, '과사용 25%');
    eq(st.overuseMaxPct, 74, '과사용 74%');
    eq(st.perWeek, 2, '주 2회');
    eq(st.minutes, 10, '10분');
    eq(st.highMinutes, 12, '12분');
    eq(st.painMinutes, 6, '통증 6분');
    eq(st.painSafeMax, 3, '통증 기준 3/10');
    eq(st.condGuardMax, 4, '컨디션 가드 4');
    eq(st.steps, 4, '예방 4단계');
    eq(st.detailSteps, 4, '상세 4단계');
    eq(st.painSteps, 4, '통증 4단계');
    eq(st.lightSteps, 4, '가드 4단계');
    eq(st.acuteSteps, 4, '급성 4단계');
    eq(st.doiCount, 3, 'DOI 3편');
    eq(st.pmidCount, 2, 'PMID 2편');
    eq(st.pmcCount, 1, 'PMC 1편');
    var g = AI.hamstringNordicGuide(guideEntry({}), 'C조');
    includes(g.line, 'T-test r = -0.806', '본문 T-test r');
    includes(g.line, '10m 스프린트(r = -0.778)', '본문 10m 스프린트 r');
    includes(g.line, '남 11명·여 6명', '본문 남 11·여 6');
    includes(g.line, '41~92%', '본문 하지 부상 41~92%');
    includes(g.line, '11~64%', '본문 근육 좌상 11~64%');
    includes(g.line, '25~74%', '본문 과사용 25~74%');
    includes(g.line, '19편', '본문 19편');
    includes(g.sourceShort, '참고 논문', '참고 논문 한 줄');
    includes(g.sourceShort, 'Karakaş 2025', 'Karakaş 2025 표기');
    includes(g.sourceShort, 'Stepper 2025', 'Stepper 2025 표기');
    includes(g.sourceShort, 'Xiao 2026', 'Xiao 2026 표기');
    includes(g.sourceShort, 'r = -0.806', '참고 논문 r 값');
  });

  /* =========================================================
   * 2. 서브 리시브 · 4구 압박 & 전환점
   * ========================================================= */

  test('서브 리시브: 키워드가 없어도 base 단계 기본 접힘 카드로 켜진다', function () {
    var g = AI.serveReturnPressGuide(guideEntry({ weakness: ['헤어핀'], note: '가벼운 스트록', done: ['코어'] }),
      { level: 'C조', discipline: '복식' });
    eq(g.on, true, '기본 카드로 켜짐');
    eq(g.level, 'base', 'base 단계');
    eq(g.guarded, false, '가드 아님');
    eq(g.title, '서브 리시브 · 4구 압박 & 전환점', '제목');
    eq(g.tier, 'mid', 'C조 = mid');
    eq(g.mode, 'doubles', '복식 = doubles');
    eq(g.minutes, 8, '복식 8분');
    eq(g.drills.length, 2, '기본 드릴 2개');
    eq(g.why.length, 0, 'base 이유 없음');
    includes(g.reason, '기본 서브 리시브 가이드', 'base 안내 문장');
    includes(g.label, '약 8분', '이름표에 시간');
    includes(g.brief, '서브 리시브', '요약');
    var an = analyze({ cond: 7, intensity: 5, weakness: ['헤어핀'], note: '가벼운 스트록', done: [], pain: [] },
      { level: 'C조', discipline: '복식' });
    eq(an.serveReturnPress.level, 'base', 'analyze base');
    eq(an.insights.map(function (i) { return i.label; }).indexOf('서브 리시브 · 4구 압박 & 전환점'), -1,
      'base 카드는 진단 줄을 늘리지 않는다');
    ok(!an.care.rehab.some(function (s) { return String(s).indexOf('서브 리시브 —') === 0; }), '회복 처방도 늘리지 않는다');
  });

  test('서브 리시브: 약점 키워드 8종이 weak, 메모·훈련계획은 note·plan 단계다', function () {
    ['리시브', '서브 리시브', '4구', '전환', '네트 샷', '푸시', '플랫 드라이브', '짧은 서브'].forEach(function (w) {
      var g = AI.serveReturnPressGuide(guideEntry({ weakness: [w] }), { level: 'C조', discipline: '복식' });
      eq(g.on, true, w + ' 약점이면 켜짐');
      eq(g.level, 'weak', w + ' = weak');
      eq(g.guarded, false, w + ' 통증·저컨디션 없으면 가드 아님');
      includes(g.why.join(' '), '약점', w + ' why 약점');
      eq(g.drills.length, 2, w + ' 드릴 2개');
    });
    var note = AI.serveReturnPressGuide(guideEntry({ note: '짧은 서브 리시브가 자꾸 로브로 뜬다' }), { level: 'C조', discipline: '단식' });
    eq(note.on, true, '메모로 켜짐');
    eq(note.level, 'note', 'note 단계');
    includes(note.why.join(' '), '메모', 'note why');
    var plan = AI.serveReturnPressGuide(guideEntry({ plan: '4구 압박 드릴 10분' }), { level: 'C조', discipline: '단식' });
    eq(plan.on, true, '훈련계획으로 켜짐');
    eq(plan.level, 'plan', 'plan 단계');
    includes(plan.why.join(' '), '훈련계획', 'plan why');
    var anPlan = analyze({ cond: 7, intensity: 5, weakness: [], note: '', pain: [], pro: { '전술': '4구 압박 연습' } },
      { level: 'C조', discipline: '복식' });
    eq(anPlan.serveReturnPress.level, 'plan', 'analyze 가 draft.pro 훈련계획 키워드를 읽는다');
    eq(anPlan.serveReturnPress.tier, 'mid', '급수 유지');
    var plainServe = AI.serveReturnPressGuide(guideEntry({ weakness: ['서브'] }), { level: 'C조', discipline: '복식' });
    eq(plainServe.level, 'base', '단순 서브 약점만으로는 base(서브·3구 주도권 카드와 겹치지 않음)');
  });

  test('서브 리시브: 급수 3분기 × 단식/복식 분기(세트·드릴·문구)', function () {
    var lowD = AI.serveReturnPressGuide(guideEntry({ weakness: ['리시브'] }), { level: '초심', discipline: '복식' });
    eq(lowD.tier, 'low', '초심 = low');
    eq(lowD.tierLabel, '초심~D조', '초심 라벨');
    eq(lowD.mode, 'doubles', '복식 = doubles');
    eq(lowD.minutes, 8, '복식 8분');
    eq(lowD.drills[0].sets, '8개 × 2세트', '초심 복식 8개 × 2세트');
    var lowDtxt = lowD.cue.join(' ') + ' ' + lowD.line + ' ' + lowD.drills.map(function (x) { return x.name + ' ' + x.how; }).join(' ');
    includes(lowDtxt, '로브', '로브 대신 압박');
    includes(lowDtxt, '네트 앞 샷', '네트 앞 샷');
    includes(lowDtxt, '푸시', '푸시');
    includes(lowDtxt, '네트 위 10cm', '초심 네트 위 10cm');
    var lowS = AI.serveReturnPressGuide(guideEntry({ weakness: ['리시브'] }), { level: 'D조', discipline: '단식' });
    eq(lowS.tier, 'low', 'D조 = low');
    eq(lowS.mode, 'singles', '단식 = singles');
    eq(lowS.minutes, 9, '단식 9분');
    eq(lowS.drills[0].sets, '8개 × 2세트', '초심 단식 8개 × 2세트');

    var midD = AI.serveReturnPressGuide(guideEntry({ weakness: ['4구'] }), { level: 'B조', discipline: '복식' });
    eq(midD.tier, 'mid', 'B조 = mid');
    eq(midD.drills[0].sets, '10개 × 3세트', 'C~B조 복식 10개 × 3세트');
    var midDtxt = midD.line + ' ' + midD.cue.join(' ') + ' ' + midD.drills.map(function (x) { return x.name + ' ' + x.how; }).join(' ');
    includes(midDtxt, '높은 타점', '높은 타점');
    includes(midDtxt, '두 발로 폭발적으로 출발', '두 발 폭발적 출발');
    includes(midDtxt, '팔을 셔틀 쪽으로 곧게 뻗고', '팔 직선');
    includes(midDtxt, '플랫 드라이브', '플랫 드라이브');
    includes(midDtxt, '4구 후위 공격', '4구 후위 공격 연결');
    includes(midDtxt, '4~5%', '로브 4~5% 낮음');
    includes(midDtxt, '51.2%', '네트샷 51.2%');
    includes(midDtxt, '46.3%', '로브 46.3%');
    includes(midDtxt, '63.2%', '드라이브 63.2%');
    var midS = AI.serveReturnPressGuide(guideEntry({ weakness: ['네트 샷'] }), { level: 'C조', discipline: '단식' });
    eq(midS.mode, 'singles', 'C조 단식 = singles');
    eq(midS.drills[0].sets, '10개 × 3세트', 'C~B조 단식 10개 × 3세트');
    includes(midS.line + ' ' + midS.cue.join(' '), '미드코트', '단식 미드코트 4구');
    includes(midS.line + ' ' + midS.cue.join(' '), '네트 앞', '단식 네트 앞 전환');

    var highD = AI.serveReturnPressGuide(guideEntry({ weakness: ['전환'] }), { level: 'A조', discipline: '복식' });
    eq(highD.tier, 'high', 'A조 = high');
    eq(highD.tierLabel, 'A조~자강·선수부', '고급 라벨');
    eq(highD.drills[0].sets, '12구 × 3세트', 'A조~선수부 복식 12구 × 3세트');
    var highDtxt = highD.line + ' ' + highD.cue.join(' ') + ' ' + highD.drills.map(function (x) { return x.name + ' ' + x.how; }).join(' ');
    includes(highDtxt, '두 발 폭발적 출발', 'A조 이상 두 발 폭발적 출발');
    includes(highDtxt, '직선·대각', '직선·대각 방향 전환');
    includes(highDtxt, '4구 후위 공격', '4구 후위 공격 연결');
    includes(highDtxt, '전환점', '전환점 만들기');
    var highS = AI.serveReturnPressGuide(guideEntry({ weakness: ['푸시'] }), { level: '선수부', discipline: '단식' });
    eq(highS.tier, 'high', '선수부 = high');
    eq(highS.drills[0].sets, '12구 × 3세트', 'A조~선수부 단식 12구 × 3세트');
    var highStxt = highS.line + ' ' + highS.reason + ' ' + highS.cue.join(' ');
    includes(highStxt, '30.1%', '긍정적 전환 30.1%');
    includes(highStxt, '45.5%', '직접 득점 스매시 45.5%');
    includes(highStxt, '56.4%', '미드코트 실수 56.4%');
    includes(highStxt, '40.0%', '백코트 부정 전환 40.0%');
    eq(AI.serveReturnPressGuide(guideEntry({}), { level: '자강', discipline: '단식' }).tier, 'high', '자강 = high');
    eq(AI.serveReturnPressGuide(guideEntry({}), { level: 'C조', discipline: '혼합복식' }).mode, 'doubles', '혼합복식 = doubles');
    eq(AI.serveReturnPressGuide(guideEntry({}), { level: 'C조', discipline: 'doubles' }).mode, 'doubles', '영문 doubles');
    eq(AI.serveReturnPressGuide(guideEntry({}), { level: 'C조', discipline: 'singles' }).mode, 'singles', '영문 singles');
    eq(AI.serveReturnPressGuide(guideEntry({}), { level: 'C조', discipline: '' }).mode, 'singles', '종목 없음 = singles');
  });

  test('서브 리시브: 컨디션 4 이하·관절 통증이면 제자리 안정된 네트 리시브 60% 가드', function () {
    var c4 = AI.serveReturnPressGuide(guideEntry({ weakness: ['리시브'], cond: 4 }), { level: 'C조', discipline: '복식' });
    eq(c4.guarded, true, '컨디션 4 = 가드');
    eq(c4.drills.length, 1, '가드 드릴 1개');
    includes(c4.drills[0].name, '제자리 안정된 네트 리시브', '제자리 안정된 네트 리시브');
    includes(c4.drills[0].name, '60%', '강도 60%');
    includes(c4.drills[0].name, '전위 점프 없음', '전위 점프 없음');
    eq(c4.minutes, 5, '복식 가드 5분');
    eq(c4.drills[0].sets, '8개 × 1세트', 'mid 가드 8개 × 1세트');
    includes(c4.guardLine, '컨디션 4', '가드 줄에 컨디션');
    includes(c4.guardLine, '폭발적 전위 점프', '폭발적 전위 점프 제한');
    includes(c4.guardLine, '강한 드라이브', '강한 드라이브 제한');
    includes(c4.guardLine, '60%', '가드 줄 60%');
    includes(c4.advice, '제자리 안정된 네트 리시브', '오늘 이렇게 가드 안내');
    includes(c4.line, '제자리 안정된 네트 리시브', '가드 본문 줄');
    excludes(c4.line, '10개 × 3세트', '가드 본문에 원래 세트 수 없음');
    ['무릎', '발목', '허리', '손목', '어깨', '팔꿈치', '아킬레스건'].forEach(function (p) {
      var g = AI.serveReturnPressGuide(guideEntry({ weakness: ['리시브'], pain: [p] }), { level: 'C조', discipline: '단식' });
      eq(g.guarded, true, p + ' 통증 = 가드');
      includes(g.guardLine, p, p + ' 가드 줄');
      eq(g.minutes, 6, p + ' 단식 가드 6분');
      includes(g.drills[0].name, '제자리 안정된 네트 리시브', p + ' 가드 드릴');
      includes(g.cue.join(' '), p, p + ' 코치 포인트 가드');
    });
    var memoPain = AI.serveReturnPressGuide(guideEntry({ weakness: ['리시브'], note: '무릎이 아파요' }), { level: 'C조', discipline: '복식' });
    eq(memoPain.guarded, true, '메모 무릎 통증도 가드');
    eq(AI.serveReturnPressGuide(guideEntry({ weakness: ['리시브'], cond: 4 }), { level: '초심', discipline: '복식' }).drills[0].sets, '6개 × 1세트', 'low 가드 6개 × 1세트');
    eq(AI.serveReturnPressGuide(guideEntry({ weakness: ['리시브'], cond: 4 }), { level: '선수부', discipline: '복식' }).drills[0].sets, '10개 × 1세트', 'high 가드 10개 × 1세트');
    var notGuard = AI.serveReturnPressGuide(guideEntry({ weakness: ['리시브'], cond: 5, pain: [] }), { level: 'C조', discipline: '복식' });
    eq(notGuard.guarded, false, '컨디션 5·통증 없음은 가드 아님');
    eq(notGuard.drills.length, 2, '가드 아닐 때 드릴 2개');
  });

  test('서브 리시브: 근거에 DOI 3편·PMID 1편과 수치가 적혀 있다', function () {
    ['10.1080/24748668.2013.11868694', '10.34256/ijpefs2014', '10.1080/02640414.2024.2323327'].forEach(function (d) {
      includes(AI.SERVE_RETURN_PRESS.source, d, 'DOI ' + d);
    });
    includes(AI.SERVE_RETURN_PRESS.source, '38477311', 'PMID 38477311');
    var st = AI.SERVE_RETURN_PRESS_STATS;
    eq(st.matches, 30, '30경기');
    eq(st.menRallies, 1241, '남 1,241 랠리');
    eq(st.womenRallies, 1251, '여 1,251 랠리');
    eq(st.netShotMenPct, 51.2, '남성 네트샷 51.2%');
    eq(st.lobMenPct, 46.3, '남성 로브 46.3%');
    eq(st.driveMenPct, 63.2, '남성 드라이브 63.2%');
    eq(st.lobGapPctMin, 4, '로브 4% 낮음');
    eq(st.lobGapPctMax, 5, '로브 5% 낮음');
    eq(st.smashPointPct, 45.5, '직접 득점 45.5% 스매시');
    eq(st.netPositiveTransitionPct, 30.1, '긍정적 전환 30.1% 네트 샷');
    eq(st.midcourtErrorPct, 56.4, '직접 실수 56.4% 미드코트');
    eq(st.backcourtNegativePct, 40.0, '부정적 전환 40.0% 백코트');
    eq(st.minutesSingles, 9, '단식 9분');
    eq(st.minutesDoubles, 8, '복식 8분');
    eq(st.guardMinutesSingles, 6, '단식 가드 6분');
    eq(st.guardMinutesDoubles, 5, '복식 가드 5분');
    eq(st.guardSpeedPct, 60, '가드 60%');
    eq(st.condGuardMax, 4, '컨디션 가드 4');
    eq(st.tiers, 3, '급수 3단계');
    eq(st.disciplines, 2, '단식/복식 2');
    eq(st.doiCount, 3, 'DOI 3편');
    eq(st.pmidCount, 1, 'PMID 1편');
    var g = AI.serveReturnPressGuide(guideEntry({ weakness: ['리시브'] }), { level: 'C조', discipline: '복식' });
    var evidence = g.line + ' ' + g.reason + ' ' + g.cue.join(' ');
    includes(evidence, '남 1,241·여 1,251', '본문 랠리 수');
    includes(evidence, '30경기', '본문 30경기');
    includes(evidence, '4~5%', '본문 로브 4~5% 낮음');
    includes(evidence, '51.2%', '본문 네트샷 51.2%');
    includes(evidence, '46.3%', '본문 로브 46.3%');
    includes(evidence, '63.2%', '본문 드라이브 63.2%');
    includes(evidence, '45.5%', '본문 스매시 45.5%');
    includes(evidence, '30.1%', '본문 네트 샷 전환 30.1%');
    includes(evidence, '56.4%', '본문 미드코트 실수 56.4%');
    includes(evidence, '40.0%', '본문 백코트 부정 전환 40.0%');
    includes(evidence, '두 발로 폭발적으로 출발', '본문 두 발 폭발적 출발');
    includes(evidence, '직선으로 뻗어', '본문 팔 직선 리시브');
    includes(g.sourceShort, '참고 논문', '참고 논문 한 줄');
    includes(g.sourceShort, 'Gawin 2013', 'Gawin 2013 표기');
    includes(g.sourceShort, 'Carboch & Smoček 2020', 'Carboch & Smoček 2020 표기');
    includes(g.sourceShort, 'Hammes & Link 2024', 'Hammes & Link 2024 표기');
  });

  /* =========================================================
   * 3. 직접 호출 · 순수성
   * ========================================================= */

  test('12-22 16시 직접 호출: 급수 문자열 하나·entry.discipline·순수성', function () {
    var s = AI.serveReturnPressGuide({ weakness: ['리시브'], cond: 7 }, 'A조');
    eq(s.tier, 'high', '급수 문자열 하나도 받는다');
    var byEntry = AI.serveReturnPressGuide({ weakness: ['리시브'], cond: 7, discipline: '복식' }, { level: 'C조' });
    eq(byEntry.mode, 'doubles', 'entry.discipline 으로도 복식 분기');
    var h = AI.hamstringNordicGuide({ note: '햄스트링이 뻐근해요' }, 'C조');
    eq(h.level, 'pain', '햄스트링 급수 문자열 하나도 받는다');
    var hStr = AI.hamstringNordicGuide({ note: '햄스트링 루틴' }, '초심');
    eq(hStr.level, 'detail', '햄스트링 문자열 프로필 detail');
    eq(hStr.tier, 'low', '햄스트링 문자열 프로필 tier');

    var entry = { weakness: ['리시브', '햄스트링'], note: '햄스트링이 뻐근해요', done: ['풋워크'], cond: 4, intensity: 7,
      pain: ['무릎'], todayPains: ['무릎'], plan: '4구 압박 연습', discipline: '복식' };
    var profile = { level: 'C조', discipline: '복식' };
    var snapshot = JSON.stringify(entry) + JSON.stringify(profile);
    var d1 = AI.serveReturnPressGuide(entry, profile), d2 = AI.serveReturnPressGuide(entry, profile);
    var h1 = AI.hamstringNordicGuide(entry, profile), h2 = AI.hamstringNordicGuide(entry, profile);
    eq(JSON.stringify(entry) + JSON.stringify(profile), snapshot, '입력 그대로');
    eq(JSON.stringify(d1), JSON.stringify(d2), '서브 리시브 같은 결과');
    eq(JSON.stringify(h1), JSON.stringify(h2), '햄스트링 같은 결과');
  });

  /* =========================================================
   * 4. 화면 — 두 카드가 고관절 뒤에 기본 접힘으로 서고, 제목 숫자와 실제 카드 수가 같다
   * ========================================================= */

  test('12-22 16시 화면: 두 카드가 고관절·내전근 뒤에 기본 접힘으로 서고, 카드 수 제목과 맞다', function () {
    var draft = { cond: 7, intensity: 5, minutes: 60, weakness: ['헤어핀'], done: [], pain: [], note: '' };
    var an = analyze(draft, { level: 'C조', discipline: '복식' });
    ok(an.hamstringNordic.on && an.hamstringNordic.level === 'prevent', '햄스트링 prevent');
    ok(an.serveReturnPress.on && an.serveReturnPress.level === 'base', '서브 리시브 base');
    var html = BM.views.log.render(logState(an, draft, { level: 'C조', discipline: '복식' }));
    var hgAt = html.indexOf('data-hip-groin=');
    var hmAt = html.indexOf('data-hamstring=');
    var srAt = html.indexOf('data-serve-return-press=');
    ok(hgAt >= 0 && hmAt > hgAt, '햄스트링 카드는 고관절·내전근 뒤');
    ok(srAt > hmAt, '서브 리시브 카드는 햄스트링 뒤');
    includes(html, 'data-fold="hamstring-nordic"', '햄스트링 접기');
    includes(html, 'data-fold="serve-return-press"', '서브 리시브 접기');
    includes(html, 'data-hamstring="prevent"', '햄스트링 prevent 속성');
    includes(html, 'data-hamstring-tier="mid"', '햄스트링 급수 속성');
    includes(html, 'data-serve-return-press="base"', '서브 리시브 base 속성');
    includes(html, 'data-serve-return-press-mode="doubles"', '서브 리시브 종목 속성');
    includes(html, 'data-serve-return-press-tier="mid"', '서브 리시브 급수 속성');
    includes(html, '주 2회 예방 루틴', '햄스트링 접기 요약');
    includes(html, '주 2회 · 10~12분 · C~B조 · 단계 4개', '햄스트링 접기 요약 상세');
    includes(html, '서브 리시브 · 4구 기본', '서브 리시브 접기 요약');
    includes(html, 'C~B조 · 복식 · 드릴 2개', '서브 리시브 접기 요약 급수·종목·드릴');
    ok(!/<details class="fold fold--smash" data-fold="hamstring-nordic" open>/.test(html), '햄스트링은 기본 접힘');
    ok(!/<details class="fold fold--smash" data-fold="serve-return-press" open>/.test(html), '서브 리시브는 기본 접힘');
    includes(html, '노르딕 햄스트링 편심 5회 × 2세트', '햄스트링 예방 1단계가 화면에');
    includes(html, 'T-test r = -0.806', '햄스트링 근거 수치가 화면에');
    includes(html, '51.2%', '서브 리시브 근거 수치가 화면에');
    ok(html.indexOf('undefined') < 0, 'undefined 없음');
    ok(html.indexOf('NaN') < 0, 'NaN 없음');
    var sum = detailSummary(html);
    var m = sum.match(/동작·드릴 (\d+)/);
    ok(m, '제목에 동작·드릴 수: ' + sum);
    eq(Number(m[1]), cardCount(html), '제목 숫자 = 실제 카드 수');
  });

  test('12-22 16시 화면: 급수·종목·가드·햄스트링 단계에 따라 카드 본문이 갈린다', function () {
    var d1 = { cond: 7, intensity: 5, weakness: ['리시브'], note: '', pain: [] };
    var an1 = analyze(d1, { level: '초심', discipline: '복식' });
    var html1 = BM.views.log.render(logState(an1, d1, { level: '초심', discipline: '복식' }));
    includes(html1, 'data-serve-return-press="weak"', '서브 리시브 weak 속성');
    includes(html1, '초심~D조', '초심 급수 라벨');
    includes(html1, '네트 위 10cm', '초심 네트 위 10cm');
    includes(html1, '8개 × 2세트', '초심 복식 8개 × 2세트');
    ok(!/<details class="fold fold--smash" data-fold="serve-return-press" open>/.test(html1), '서브 리시브 카드 기본 접힘');

    var d2 = { cond: 4, intensity: 5, weakness: ['리시브'], note: '', pain: ['무릎'] };
    var an2 = analyze(d2, { level: '선수부', discipline: '단식' });
    var html2 = BM.views.log.render(logState(an2, d2, { level: '선수부', discipline: '단식' }));
    includes(html2, 'data-serve-return-press-guard="on"', '서브 리시브 가드 속성');
    includes(html2, 'data-serve-return-press-mode="singles"', '단식 속성');
    var text2 = plain(html2);
    includes(text2, '가드 — 제자리 네트 리시브', '가드 접기 요약');
    includes(text2, '제자리 안정된 네트 리시브', '가드 드릴');
    includes(text2, '강도 60%', '가드 강도');
    includes(text2, '폭발적 전위 점프', '전위 점프 제한');
    includes(text2, '강한 드라이브', '강한 드라이브 제한');
    includes(text2, '무릎 통증', '무릎 통증 가드 줄');
    includes(html2, 'data-hamstring-guard="on"', '컨디션 4 햄스트링 가드 속성');

    var d3 = { cond: 7, intensity: 5, weakness: [], note: '햄스트링 루틴을 짜고 싶어요', pain: [] };
    var an3 = analyze(d3, { level: 'C조', discipline: '복식' });
    var html3 = BM.views.log.render(logState(an3, d3, { level: 'C조', discipline: '복식' }));
    includes(html3, 'data-hamstring="detail"', '햄스트링 detail 속성');
    var text3 = plain(html3);
    includes(text3, '상세 안내', '햄스트링 상세 접기 요약');
    includes(text3, '상세 루틴', '햄스트링 상세 루틴 제목');
    includes(text3, '노르딕 햄스트링 편심 5회 × 3세트', '햄스트링 상세 1단계');
    includes(text3, '10m 가속 스프린트 4~6회', '햄스트링 상세 스프린트');

    var d4 = { cond: 7, intensity: 5, weakness: [], note: '햄스트링이 뻐근해요', pain: [] };
    var an4 = analyze(d4, { level: 'C조', discipline: '복식' });
    var html4 = BM.views.log.render(logState(an4, d4, { level: 'C조', discipline: '복식' }));
    includes(html4, 'data-hamstring="pain"', '햄스트링 pain 속성');
    includes(html4, 'data-hamstring-guard="on"', '햄스트링 pain 가드 속성');
    var text4 = plain(html4);
    includes(text4, '통증 — 브리지·스트레칭 위주', '햄스트링 pain 접기 요약');
    includes(text4, '고강도 스프린트', '햄스트링 pain 고강도 스프린트 제외');
    includes(text4, '브리지 아이소메트릭', '햄스트링 pain 브리지');

    var d5 = { cond: 7, intensity: 5, weakness: [], note: '햄스트링에서 뚝 소리가 났어요', pain: [] };
    var an5 = analyze(d5, { level: 'C조', discipline: '복식' });
    var html5 = BM.views.log.render(logState(an5, d5, { level: 'C조', discipline: '복식' }));
    includes(html5, 'data-hamstring="acute"', '햄스트링 acute 속성');
    includes(html5, 'data-hamstring-guard="on"', '햄스트링 acute 가드 속성');
    var text5 = plain(html5);
    includes(text5, '급성 햄스트링 보호', '햄스트링 acute 접기 요약');
    includes(text5, '즉시 중단', '햄스트링 acute 즉시 중단');
    includes(text5, '냉찜질', '햄스트링 acute 냉찜질');
    includes(text5, '압박', '햄스트링 acute 압박');
    includes(text5, '거상', '햄스트링 acute 거상');
    includes(text5, '정형외과 진료', '햄스트링 acute 정형외과');
  });

  test('12-22 16시 진단: 키워드·통증·급성·가드는 진단 줄을 서고, 여섯 줄을 넘지 않는다', function () {
    var anH = analyze({ cond: 7, intensity: 5, minutes: 50, weakness: [], note: '햄스트링이 뻐근해요', pain: [] }, { discipline: '복식' });
    var labelsH = anH.insights.map(function (i) { return i.label; });
    ok(labelsH.indexOf('햄스트링 보호 · 노르딕 편심') >= 0, '햄스트링 통증 줄: ' + labelsH.join(' | '));
    ok(anH.insights.length <= 6, '여섯 줄 이하: ' + anH.insights.length);
    includes(anH.hamstringNordic.rehabLine, '햄스트링', '회복 처방 한 줄');

    var anA = analyze({ cond: 5, intensity: 7, minutes: 60, weakness: [], note: '햄스트링에서 뚝 소리가 났어요', pain: [] }, { discipline: '복식' });
    var labelsA = anA.insights.map(function (i) { return i.label; });
    ok(labelsA.indexOf('햄스트링 보호 · 노르딕 편심') >= 0, '햄스트링 급성 줄: ' + labelsA.join(' | '));
    var acuteRow = anA.insights.filter(function (i) { return i.label === '햄스트링 보호 · 노르딕 편심'; })[0];
    eq(acuteRow && acuteRow.icon, 'alert', '급성 줄 아이콘 alert');
    includes(acuteRow ? acuteRow.detail : '', '햄스트링 급성', '급성 줄 요약');
    ok(anA.insights.length <= 6, '여섯 줄 이하: ' + anA.insights.length);

    var anS = analyze({ cond: 7, intensity: 5, minutes: 45, weakness: ['4구'], note: '', pain: [] }, { discipline: '복식' });
    var labelsS = anS.insights.map(function (i) { return i.label; });
    ok(labelsS.indexOf('서브 리시브 · 4구 압박 & 전환점') >= 0, '서브 리시브 약점 줄: ' + labelsS.join(' | '));
    ok(anS.insights.length <= 6, '여섯 줄 이하: ' + anS.insights.length);
    includes(anS.serveReturnPress.rehabLine, '서브 리시브', '서브 리시브 회복 처방 한 줄');
  });

  /* =========================================================
   * 5. 근거 · 안전 · 보존
   * ========================================================= */

  test('12-22 16시 안전: 새 카드 문구·근거에 실존 선수 이름과 시트 ID가 없다', function () {
    if (!hasNode) return;
    var names = ['김원호', '안세영', '서승재', '박주봉', '김동문', '나경민', '조환비'];
    var src = readRoot('js/ai.js');
    var at = src.indexOf('햄스트링 보호 · 노르딕 편심 — 예방·상세·통증·급성 4분기');
    var end = src.indexOf('점프 착지 발 각도 — 아킬레스건 부하', at);
    ok(at > 0 && end > at, '새 두 구간 찾음');
    var block = src.slice(at, end);
    names.forEach(function (n) { excludes(block, n, '새 근거에 ' + n + ' 없음'); });
    excludes(block, '1sqxAM6esk', '시트 ID 없음');
    includes(block, 'HAMSTRING_NORDIC', '구간이 맞다(햄스트링)');
    includes(block, 'SERVE_RETURN_PRESS', '구간이 맞다(서브 리시브)');
    var view = readRoot('js/views/log.js');
    var vAt = view.indexOf('function hamstringNordicBlock(');
    var vEnd = view.indexOf('function girdBlock(', vAt);
    ok(vAt > 0 && vEnd > vAt, '카드 화면 구간 찾음');
    var vBlock = view.slice(vAt, vEnd);
    names.forEach(function (n) { excludes(vBlock, n, '카드 화면에 ' + n + ' 없음'); });
    includes(vBlock, 'data-hamstring', '햄스트링 카드');
    includes(vBlock, 'data-serve-return-press', '서브 리시브 카드');
    includes(vBlock, '.map(function', '단계·드릴은 map 으로 그린다');
    var draft = { cond: 4, intensity: 7, weakness: ['리시브', '햄스트링'], pain: ['무릎'], note: '햄스트링이 뻐근해요', done: [] };
    var an = analyze(draft, { discipline: '복식' });
    var html = BM.views.log.render(logState(an, draft, { discipline: '복식' }));
    var text = plain(html);
    names.forEach(function (n) { excludes(text, n, '화면에 ' + n + ' 없음'); });
    ['DOI', 'p=', 'p<', '°/s', 'N/cm²', '원심성', '모멘트', '생체역학', '신경근'].forEach(function (w) {
      excludes(text, w, '화면에 ' + w + ' 없음');
    });
    var srcText = AI.HAMSTRING_NORDIC.source + ' ' + AI.SERVE_RETURN_PRESS.source;
    excludes(srcText, '1sqxAM6esk', '출처에 시트 ID 없음');
  });

  test('12-22 16시 보존: 기존 AI 카드와 bm-v1.214.0 기능은 그대로다', function () {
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
    var html = BM.views.log.render(logState(an, draft, { discipline: '복식' }));
    includes(html, 'data-net-grip=', '네트 그립 카드 그대로');
    includes(html, 'data-drive-backhand=', '드라이브 카드 그대로');
    includes(html, 'data-serve-third-shot=', '서브·3구 카드 그대로');
    includes(html, 'data-knee-patellar="prevent"', '무릎 예방 카드 그대로');
    includes(html, 'data-smash-defense="base"', '스매시 수비 기본 카드');
    includes(html, 'data-hip-groin="prevent"', '고관절·내전근 예방 카드');
    includes(html, 'data-hamstring="prevent"', '햄스트링 예방 카드');
    includes(html, 'data-serve-return-press="base"', '서브 리시브 기본 카드');

    /* v1.214.0 크림슨 윙 109품목 · heart-rpc-v1.229-all.sql · 편지지 비행 가드 · v1.213.0 v2.2 링크 보존 */
    var RC = BM.racketcustom;
    var parts = 0;
    Object.keys(RC.PARTS).forEach(function (s) { parts += RC.itemsOf(s).length; });
    eq(parts, 105, '파츠 102 보존');
    eq(parts + Object.keys(RC.BODIES).length, 109, '전체 109품목 보존');
    ok(!!RC.itemOf('charm', 'crimson_wing'), '크림슨 윙 참 보존');
    ok(exists('supabase/heart-rpc-v1.229-all.sql'), 'heart-rpc-v1.229-all.sql 보존');
    includes(readRoot('supabase/heart-rpc-v1.229-all.sql'), '109품목', '서버 가격표 109품목 보존');
    includes(readRoot('js/views/letterfly.js'), 'is-open', '편지지 비행 가드 보존');
    includes(readRoot('js/wallpaper.js'), '1WQqBbuqXJgx0qMvyavTSp_GTlhUBXISL', '통합 앱 vc216 링크 보존');
  });

  /* =========================================================
   * 6. 실브라우저 점검 스크립트 · 버전
   * ========================================================= */

  test('12-22 16시 실브라우저 점검: verify-v1215.py 가 두 카드·320·390·CSP·캡처를 담는다', function () {
    if (!hasNode) return;
    ok(exists('test/verify-v1215.py'), '스크립트 있음');
    var py = readRoot('test/verify-v1215.py');
    includes(py, '(390, 844)', '390×844');
    includes(py, '(320, 568)', '320×568');
    includes(py, 'def overlap', '겹침 계산');
    includes(py, 'def overflow', '가로 넘침 계산');
    includes(py, 'data-hamstring', '햄스트링 카드');
    includes(py, 'data-serve-return-press', '서브 리시브 카드');
    includes(py, 'SAMPLES', '시나리오 묶음');
    includes(py, 'save-log', '기존 핵심 버튼(일지 저장)');
    includes(py, 'data-tab=', '기존 핵심 버튼(탭 이동)');
    includes(py, 'securitypolicyviolation', 'CSP 위반 감시');
    includes(py, 'hamstring-open', '햄스트링 카드 펼침 캡처');
    includes(py, 'serve-return-open', '서브 리시브 카드 펼침 캡처');
    includes(py, 'live-1222-215', '라이브 캡처 접두어');
    includes(py, 'nocache=215', '라이브 캐시 키');
  });

  test('v1.231.0 버전: sw · app · push · 3D REV · 스타일 캐시 · TWA · README · 테스트 목록', function () {
    if (!hasNode) return;
    includes(readRoot('sw.js'), "var VERSION = 'bm-v1.231.0'", '서비스워커');
    includes(readRoot('app.js'), "version: 'v1.231.0'", '앱');
    includes(readRoot('js/push.js'), "version: 'v1.231.0'", '푸시');
    includes(readRoot('js/racket3d.js'), "var REV = '1.231.0'", '3D 모듈');
    var styles = readRoot('index.html').match(/styles\.css\?v=([0-9-]+)/g) || [];
    eq(styles.length, 1, '스타일 캐시 키는 한 곳');
    eq(styles[0], 'styles.css?v=20261227-1', '스타일 캐시 키');
    var twa = JSON.parse(readRoot('twa-manifest.json'));
    eq(twa.appVersionName, '1.231.0', 'TWA 이름');
    eq(twa.appVersion, '1.231.0', 'TWA 버전');
    eq(twa.appVersionCode, 228, 'TWA 코드(209 + 1)');
    includes(readRoot('README.md'), 'bm-v1.231.0', 'README');
    includes(readRoot('test/run.js'), 'test/ux1222-1600.test.js', '테스트 목록');
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
