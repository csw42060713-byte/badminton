/* ============================================================
 * test/ux1219-1600.test.js — bm-v1.214.0 (2026-12-19 16:00)
 *
 *   ① 배드민턴 AI › '서브 · 3구 주도권'(SERVE_THIRD_SHOT / serveThirdShotGuide)
 *      · 약점·메모·완료훈련에 서브·3구·주도권·숏서브·롱서브가 있을 때 켜진다
 *      · 급수별: 초심~D조(8개/10개 × 2세트) · C~B조(10개/12개 × 3세트) · A조~자강·선수부(12개/12구 × 3세트)
 *      · 종목 분기: 복식(혼합복식·doubles 포함)=SI/SC 숏 서브 + 전위 3구 압박 · 약 7분
 *                    단식(singles 포함)=숏/롱 서브 섞기 + 리시브 후 중앙 복귀 · 약 9분
 *      · 컨디션 4 이하·어깨/손목/무릎 통증이면 세트·강도(60%) 폼 체크로 자동 하향(guarded)
 *   ② 배드민턴 AI › '발목 염좌 예방 · 균형 훈련'(ANKLE_BALANCE / ankleBalanceGuide)
 *      · 발목·아킬레스·염좌·접질림·착지·스텝 키워드, 최근 발목 통증, 컨디션 4 이하에 켜진다
 *      · 주 3회 · 5~10분 · 6주, 4단계 루틴을 데이터 배열 + map 으로 그린다(컨디션 낮음은 1~2단계 5분)
 *      · 급성 발목 통증·아킬레스 통증·붓기·접질림 직후 키워드는 guarded: true —
 *        점프·외발 균형 즉시 중단 + 냉찜질·거상·정형외과 진료로 분기
 *   ③ 화면 — 두 카드가 '자세히 보기' 안 백핸드 엘보 뒤에 접혀 서고, 제목 숫자와 실제 카드 수가 같다
 *   ④ 진단(여섯 줄) — 오늘 통증 줄을 밀어내지 않는다
 *   ⑤ 근거·안전 — DOI 7편 명시, 실존 선수 이름·시트 ID 없음, 같은 입력이면 같은 결과(순수 함수)
 *   ⑥ 버전 — sw bm-v1.214.0 · app/push v1.214.0 · 3D REV 1.214.0 · TWA 1.214.0(200) · 테스트 목록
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
      me: { key: 'u_1219_me', nick: '나래', level: o.level || 'C조',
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
    return Object.assign({ weakness: [], note: '', done: [], cond: 6, intensity: 6, pain: [], todayPains: [] }, extra || {});
  }

  /* =========================================================
   * 0. 배선
   * ========================================================= */

  test('12-19 16시 배선: ai.js 가 두 가이드를 내보내고 화면이 카드로 부른다', function () {
    eq(typeof AI.serveThirdShotGuide, 'function', 'serveThirdShotGuide');
    eq(typeof AI.ankleBalanceGuide, 'function', 'ankleBalanceGuide');
    ok(!!AI.SERVE_THIRD_SHOT && !!AI.SERVE_THIRD_SHOT_STATS, 'SERVE_THIRD_SHOT 상수·stats');
    ok(!!AI.ANKLE_BALANCE && !!AI.ANKLE_BALANCE_STATS, 'ANKLE_BALANCE 상수·stats');
    eq(typeof AI.serveThirdTierOf, 'function', 'serveThirdTierOf');
    eq(typeof AI.serveThirdModeOf, 'function', 'serveThirdModeOf');
    if (!hasNode) return;
    var view = readRoot('js/views/log.js');
    includes(view, "addCard('서브·3구 주도권', serveThirdShotBlock(", '카드 목록에 서브·3구 주도권');
    includes(view, "addCard('발목 균형', ankleBalanceBlock(", '카드 목록에 발목 균형');
    includes(view, 'data-fold="serve-third-shot"', '서브 접기');
    includes(view, 'data-fold="ankle-balance"', '발목 접기');
    includes(view, 'an.serveThirdShot', '분석 결과에서 서브 카드를 읽는다');
    includes(view, 'an.ankleBalance', '분석 결과에서 발목 카드를 읽는다');
    var ai = readRoot('js/ai.js');
    includes(ai, 'var serveThirdShot = serveThirdShotGuide(', 'analyze 가 서브·3구를 계산');
    includes(ai, 'var ankleBalance = ankleBalanceGuide(', 'analyze 가 발목 균형을 계산');
    includes(ai, 'serveThirdShot: serveThirdShot', '결과에 담는다(서브·3구)');
    includes(ai, 'ankleBalance: ankleBalance', '결과에 담는다(발목 균형)');
    includes(readRoot('test/run.js'), 'test/ux1219-1600.test.js', '이 시험이 실행 목록에 있다');
  });

  /* =========================================================
   * 1. 서브 · 3구 주도권
   * ========================================================= */

  test('서브·3구: 단식 · 키워드 없음 · 컨디션 6이면 켜지지 않는다', function () {
    var an = analyze({ cond: 6, intensity: 6, weakness: ['드라이브'], note: '가벼운 스트록', done: ['코어'] });
    eq(an.serveThirdShot.on, false, '평소 날은 쉼');
    eq(an.serveThirdShot.drills.length, 0, '드릴도 없음');
    var html = BM.views.log.render(logState(an, { cond: 6, intensity: 6, weakness: ['드라이브'], note: '가벼운 스트록' }));
    excludes(html, 'data-serve-third-shot=', '화면에도 카드 없음');
  });

  test('서브·3구: 약점 키워드 5종이 모두 켜고 weak 단계다', function () {
    ['서브', '3구', '주도권', '숏서브', '롱서브'].forEach(function (w) {
      var an = analyze({ cond: 6, intensity: 6, weakness: [w], note: '' });
      eq(an.serveThirdShot.on, true, w + ' 약점이면 켜짐');
      eq(an.serveThirdShot.level, 'weak', w + ' = weak');
      includes(an.serveThirdShot.why.join(' '), w, w + ' 이유에 이름');
    });
  });

  test('서브·3구: 메모·완료훈련 키워드로도 켜진다(note · train)', function () {
    var n = analyze({ cond: 6, intensity: 6, note: '숏 서브가 자꾸 뜬다' });
    eq(n.serveThirdShot.on, true, '메모로 켜짐');
    eq(n.serveThirdShot.level, 'note', 'note 단계');
    includes(n.serveThirdShot.reason, '메모', '이유에 메모');
    var tr = analyze({ cond: 6, intensity: 6, done: ['서브'] });
    eq(tr.serveThirdShot.on, true, '완료훈련으로 켜짐');
    eq(tr.serveThirdShot.level, 'train', 'train 단계');
    includes(tr.serveThirdShot.reason, '완료훈련', '이유에 완료훈련');
  });

  test('서브·3구: 급수 3분기 — 초심~D조 / C~B조 / A조~자강·선수부', function () {
    var low = analyze({ cond: 6, intensity: 6, weakness: ['서브'] }, { level: '초심', discipline: '복식' });
    eq(low.serveThirdShot.tier, 'low', '초심 = low');
    eq(low.serveThirdShot.tierLabel, '초심~D조', 'low 이름');
    eq(low.serveThirdShot.drills[0].sets, '8개 × 2세트', 'low 복식 서브 세트');
    eq(low.serveThirdShot.drills[1].sets, '8구 × 2세트', 'low 복식 3구 세트');
    includes(low.serveThirdShot.drills[0].name, 'T라인(SI)', 'low 복식 SI');
    includes(low.serveThirdShot.drills[0].name, '중앙(SC)', 'low 복식 SC');
    var d = analyze({ cond: 6, intensity: 6, weakness: ['서브'] }, { level: 'D조', discipline: '복식' });
    eq(d.serveThirdShot.tier, 'low', 'D조 = low');

    var mid = analyze({ cond: 6, intensity: 6, weakness: ['서브'] }, { level: 'C조', discipline: '복식' });
    eq(mid.serveThirdShot.tier, 'mid', 'C조 = mid');
    eq(mid.serveThirdShot.tierLabel, 'C~B조', 'mid 이름');
    eq(mid.serveThirdShot.drills[0].sets, '10개 × 3세트', 'mid 복식 서브 세트');
    includes(mid.serveThirdShot.drills[1].name, '전위 3구 압박', 'mid 복식 3구 압박');
    includes(mid.serveThirdShot.drills[1].name, '후위 전환', 'mid 복식 후위 전환');
    var b = analyze({ cond: 6, intensity: 6, weakness: ['서브'] }, { level: 'B조', discipline: '복식' });
    eq(b.serveThirdShot.tier, 'mid', 'B조 = mid');

    var high = analyze({ cond: 6, intensity: 6, weakness: ['서브'] }, { level: 'A조', discipline: '복식' });
    eq(high.serveThirdShot.tier, 'high', 'A조 = high');
    eq(high.serveThirdShot.tierLabel, 'A조~자강·선수부', 'high 이름');
    eq(high.serveThirdShot.drills[0].sets, '12구 × 3세트', 'high 복식 세트');
    includes(high.serveThirdShot.drills[0].name, '6~10초', 'high 6~10초 3구 패턴');
    var p = analyze({ cond: 6, intensity: 6, weakness: ['서브'] }, { level: '선수부', discipline: '복식' });
    eq(p.serveThirdShot.tier, 'high', '선수부도 high');
    var j = analyze({ cond: 6, intensity: 6, weakness: ['서브'] }, { level: '자강', discipline: '복식' });
    eq(j.serveThirdShot.tier, 'high', '자강도 high');
  });

  test('서브·3구: 종목 분기 — 복식은 SI/SC 숏 서브 + 3구 압박(7분), 단식은 숏/롱 + 중앙 복귀(9분)', function () {
    var dou = analyze({ cond: 6, intensity: 6, weakness: ['서브'] }, { level: 'C조', discipline: '복식' });
    eq(dou.serveThirdShot.mode, 'doubles', '복식 = doubles');
    eq(dou.serveThirdShot.disciplineLabel, '복식', '복식 이름표');
    eq(dou.serveThirdShot.minutes, 7, '복식 7분');
    includes(dou.serveThirdShot.label, 'SI·SC', '복식 한 줄 라벨');
    includes(dou.serveThirdShot.advice, '전위 3구 압박', '복식 오늘 이렇게');
    includes(dou.serveThirdShot.drills[0].how, 'T라인(SI)', '복식 서브 위치');
    includes(dou.serveThirdShot.drills[0].how, '중앙(SC)', '복식 서브 위치 2');

    var mix = analyze({ cond: 6, intensity: 6, weakness: ['서브'] }, { level: 'C조', discipline: '혼합복식' });
    eq(mix.serveThirdShot.mode, 'doubles', '혼합복식도 doubles');
    var engD = AI.serveThirdShotGuide(guideEntry({ weakness: ['서브'] }), { level: 'B조', discipline: 'doubles' });
    eq(engD.mode, 'doubles', 'doubles 문자열도 doubles');

    var sin = analyze({ cond: 6, intensity: 6, weakness: ['서브'] }, { level: 'C조', discipline: '단식' });
    eq(sin.serveThirdShot.mode, 'singles', '단식 = singles');
    eq(sin.serveThirdShot.disciplineLabel, '단식', '단식 이름표');
    eq(sin.serveThirdShot.minutes, 9, '단식 9분');
    includes(sin.serveThirdShot.label, '숏·롱 서브', '단식 한 줄 라벨');
    includes(sin.serveThirdShot.advice, '리시브 후 중앙 복귀', '단식 오늘 이렇게');
    includes(sin.serveThirdShot.drills[0].name, '숏·롱 서브', '단식 숏·롱 서브');
    includes(sin.serveThirdShot.drills[1].name, '리시브 후 중앙 복귀', '단식 중앙 복귀');
    var engS = AI.serveThirdShotGuide(guideEntry({ weakness: ['서브'] }), { level: 'B조', discipline: 'singles' });
    eq(engS.mode, 'singles', 'singles 문자열도 singles');
  });

  test('서브·3구: 컨디션 4 이하면 세트·강도(60%)를 자동으로 낮춘다', function () {
    var an = analyze({ cond: 4, intensity: 6, weakness: ['서브'] }, { level: 'C조', discipline: '복식' });
    var g = an.serveThirdShot;
    eq(g.on, true, '켜짐');
    eq(g.guarded, true, '가드');
    eq(g.drills.length, 1, '가드 드릴 한 개');
    eq(g.drills[0].sets, '8개 × 2세트', '세트 하향(3→2)');
    includes(g.drills[0].name, '60%', '강도 60%');
    includes(g.guardLine, '컨디션 4', '가드 안내에 컨디션');
    includes(g.advice, '60%', '오늘 이렇게에도 60%');
    includes(g.brief, '60%', '요약에도 60%');
    ok(!/^폼 체크 — 폼 체크/.test(g.advice), '폼 체크 문구 중복 없음');
    var okDay = analyze({ cond: 5, intensity: 6, weakness: ['서브'] }, { level: 'C조', discipline: '복식' });
    eq(okDay.serveThirdShot.guarded, false, '컨디션 5는 가드 아님');
    eq(okDay.serveThirdShot.drills[0].sets, '10개 × 3세트', '평소 세트 유지');
    var low = analyze({ cond: 3, intensity: 5, weakness: ['서브'] }, { level: '초심', discipline: '복식' });
    eq(low.serveThirdShot.drills[0].sets, '6개 × 1세트', '초심 가드 세트');
    var high = analyze({ cond: 3, intensity: 5, weakness: ['서브'] }, { level: '선수부', discipline: '복식' });
    eq(high.serveThirdShot.drills[0].sets, '10개 × 2세트', '선수부 가드 세트');
  });

  test('서브·3구: 어깨·손목·무릎 통증이면 가드로 세트·강도를 낮춘다', function () {
    ['어깨', '손목', '무릎'].forEach(function (area) {
      var an = analyze({ cond: 6, intensity: 6, weakness: ['서브'], pain: [area] }, { level: 'C조', discipline: '복식' });
      var g = an.serveThirdShot;
      eq(g.guarded, true, area + ' 통증이면 가드');
      eq(g.drills[0].sets, '8개 × 2세트', area + ' 세트 하향');
      includes(g.guardLine, area, area + ' 부위 이름');
      includes(g.advice, '60%', area + ' 강도 60%');
    });
    var other = analyze({ cond: 6, intensity: 6, weakness: ['서브'], pain: ['허리'] }, { level: 'C조', discipline: '복식' });
    eq(other.serveThirdShot.guarded, false, '허리 통증은 서브 가드 대상 아님');
  });

  test('서브·3구: 근거에 논문 DOI 3편과 수치가 적혀 있다', function () {
    var g = AI.serveThirdShotGuide(guideEntry({ weakness: ['서브'] }), { level: 'C조', discipline: '복식' });
    includes(g.source, '10.29011/2576-9596.100192', 'Liao 2022 DOI');
    includes(g.source, '10.32725/sk.2020.032', 'Carboch & Kolářová 2020 DOI');
    includes(g.source, '10.1080/24748668.2015.11868846', 'Gawin 2015 DOI');
    includes(g.sourceShort, '참고 논문', '근거 한 줄');
    eq(g.stats.shortServePct, 88, '숏 백핸드 서브 88%');
    eq(g.stats.leftAdvPct, 3, '왼쪽 코트 +3%');
    eq(g.stats.leftMenPct, 53.4, '남 53.4%');
    eq(g.stats.rightMenPct, 50.5, '남 50.5%');
    eq(g.stats.rallySecMin, 5.6, '랠리 5.6초');
    eq(g.stats.rallySecMax, 6.7, '랠리 6.7초');
    eq(g.stats.workPct, 20, '운동 비중 20%');
    eq(g.stats.drillSecMin, 6, '드릴 6초');
    eq(g.stats.drillSecMax, 10, '드릴 10초');
    includes(g.reason, '88%', '이유에 88%');
    includes(g.reason, '5.6~6.7초', '이유에 랠리 시간');
    includes(g.reason, '6~10초', '이유에 3구 드릴 시간');
    includes(g.cue.join(' '), 'T라인(SI)', '코치 포인트 SI');
    includes(g.cue.join(' '), '전위', '코치 포인트 전위');
  });

  /* =========================================================
   * 2. 발목 염좌 예방 · 균형 훈련
   * ========================================================= */

  test('발목 균형: 키워드 없음 · 컨디션 6이면 켜지지 않는다', function () {
    var an = analyze({ cond: 6, intensity: 6, weakness: ['드라이브'], note: '가벼운 스트록', pain: [] });
    eq(an.ankleBalance.on, false, '평소 날은 쉼');
    eq(an.ankleBalance.steps.length, 0, '단계도 없음');
    var html = BM.views.log.render(logState(an, { cond: 6, intensity: 6, weakness: ['드라이브'], note: '가벼운 스트록', pain: [] }));
    excludes(html, 'data-ankle-balance=', '화면에도 카드 없음');
  });

  test('발목 균형: 발목·아킬레스·염좌·접질·착지·스텝 키워드로 켜진다', function () {
    ['발목', '아킬레스', '염좌', '접질', '착지', '스텝'].forEach(function (w) {
      var an = analyze({ cond: 6, intensity: 6, note: w + ' 연습이 필요해' });
      eq(an.ankleBalance.on, true, w + ' 메모로 켜짐');
      eq(an.ankleBalance.level, 'keyword', w + ' = keyword');
    });
    var tr = analyze({ cond: 6, intensity: 6, done: ['착지'] });
    eq(tr.ankleBalance.on, true, '완료훈련 착지로 켜짐');
    var past = AI.ankleBalanceGuide(guideEntry({ pain: ['발목'], todayPains: [] }), {});
    eq(past.on, true, '최근 일지 발목 통증으로 켜짐');
    eq(past.level, 'keyword', '지난 통증은 keyword');
    eq(past.guarded, false, '지난 통증은 급성 가드 아님');
  });

  test('발목 균형: 컨디션 4 이하면 켜지고 1~2단계 5분으로 가볍게 줄인다', function () {
    var low = analyze({ cond: 4, intensity: 6, note: '' });
    eq(low.ankleBalance.on, true, '컨디션 4면 켜짐');
    eq(low.ankleBalance.level, 'lowcond', 'lowcond 단계');
    eq(low.ankleBalance.guarded, false, '가드는 아님');
    eq(low.ankleBalance.steps.length, 2, '1~2단계 두 개만');
    includes(low.ankleBalance.advice, '5분', '5분만');
    includes(low.ankleBalance.why.join(' '), '컨디션 4', '이유에 컨디션');
    var okDay = analyze({ cond: 5, intensity: 6, note: '' });
    eq(okDay.ankleBalance.on, false, '컨디션 5는 켜지지 않음');
    var kw = analyze({ cond: 4, intensity: 6, note: '발목 착지 이야기' });
    eq(kw.ankleBalance.level, 'keyword', '키워드가 있으면 keyword 가 우선');
    eq(kw.ankleBalance.steps.length, 4, '키워드 날은 4단계 유지');
  });

  test('발목 균형: 주 3회 5~10분 · 6주, 4단계 루틴을 배열로 돌려준다', function () {
    var g = AI.ankleBalanceGuide(guideEntry({ note: '발목 균형 예방' }), { level: 'C조' });
    eq(g.on, true, '켜짐');
    eq(g.guarded, false, '평소는 가드 아님');
    eq(g.minutes, 8, '약 8분');
    includes(g.label, '주 3회', '라벨 주 3회');
    includes(g.label, '5~10분', '라벨 5~10분');
    eq(g.steps.length, 4, '4단계');
    includes(g.steps.map(function (s) { return s.name; }).join(' · '), '한 발 서기 30초', '1단계');
    includes(g.steps.map(function (s) { return s.name; }).join(' · '), '눈 감고 한 발 서기', '2단계');
    includes(g.steps.map(function (s) { return s.name; }).join(' · '), '앞·옆·뒤로 뻗었다', '3단계');
    includes(g.steps.map(function (s) { return s.name; }).join(' · '), '밴드로 발목 바깥으로', '4단계');
    eq(g.stats.perWeek, 3, 'stats 주 3회');
    eq(g.stats.weeks, 6, 'stats 6주');
    eq(g.stats.durationMin, 5, 'stats 5분');
    eq(g.stats.durationMax, 10, 'stats 10분');
    eq(g.stats.steps, 4, 'stats 단계 4');
    includes(g.advice, '주 3회', '오늘 이렇게 주 3회');
    includes(g.brief, '38%', '요약에 38%');
  });

  test('발목 균형: 급성 발목 통증·아킬레스 통증·붓기·접질림 직후는 guarded로 중단·진료 분기', function () {
    ['발목', '아킬레스건'].forEach(function (area) {
      var g = AI.ankleBalanceGuide(guideEntry({ pain: [area], todayPains: [area] }), { level: 'C조' });
      eq(g.on, true, area + ' 오늘 통증이면 켜짐');
      eq(g.level, 'acute', area + ' = acute');
      eq(g.guarded, true, area + ' = guarded');
      includes(g.guardLine, area, area + ' 이름이 가드 안내에');
      includes(g.guardLine, '냉찜질', area + ' 냉찜질 안내');
      includes(g.guardLine, '정형외과', area + ' 정형외과 진료 안내');
      includes(g.brief, '점프·외발 균형', area + ' 점프·외발 균형 중단');
      includes(g.brief, '냉찜질', area + ' 냉찜질');
      includes(g.advice, '거상', area + ' 거상');
      includes(g.advice, '정형외과', area + ' 진료');
      eq(g.steps.length, 4, area + ' 급성 보호 4단계');
      includes(g.steps.map(function (s) { return s.name; }).join(' · '), '즉시 중단', area + ' 즉시 중단');
      includes(g.steps.map(function (s) { return s.name; }).join(' · '), '냉찜질', area + ' 냉찜질 단계');
      includes(g.steps.map(function (s) { return s.name; }).join(' · '), '거상', area + ' 거상 단계');
      includes(g.steps.map(function (s) { return s.name; }).join(' · '), '정형외과 진료', area + ' 진료 단계');
    });
    ['접질렀', '삐끗', '부었', '붓기'].forEach(function (w) {
      var g = AI.ankleBalanceGuide(guideEntry({ note: '오늘 ' + w + '어' }), { level: 'C조' });
      eq(g.on, true, w + ' 메모로 켜짐');
      eq(g.level, 'acute', w + ' = acute');
      eq(g.guarded, true, w + ' = guarded');
      includes(g.steps.map(function (s) { return s.name; }).join(' · '), '즉시 중단', w + ' 즉시 중단');
    });
    var acute = analyze({ cond: 6, intensity: 6, pain: ['발목'], note: '' });
    eq(acute.ankleBalance.guarded, true, 'analyze 경로에서도 급성 가드');
    var html = BM.views.log.render(logState(acute, { cond: 6, intensity: 6, pain: ['발목'], note: '' }));
    includes(html, 'data-ankle-balance="acute"', '화면에 급성 카드');
    includes(html, 'data-ankle-balance-guard="on"', '화면에 가드 표시');
  });

  test('발목 균형: 근거에 논문 DOI 4편과 수치가 적혀 있다', function () {
    var g = AI.ankleBalanceGuide(guideEntry({ note: '발목 균형' }), { level: 'C조' });
    includes(g.source, '10.18857/jkpt.2016.28.4.243', 'Park 2016 DOI');
    includes(g.source, '10.1177/0269215518788683', 'de Vasconcelos 2018 DOI');
    includes(g.source, '29996668', 'PMID 29996668');
    includes(g.source, '10.4085/1062-6050-52.11.16', 'Rivera 2017 DOI');
    includes(g.source, '10.15294/ajpesh.v1i1.46300', 'Sumartiningsih 2021 DOI');
    includes(g.sourceShort, '참고 논문', '근거 한 줄');
    eq(g.stats.incidenceDropPct, 38, '발생률 38% 감소');
    eq(g.stats.rr, 0.62, 'RR 0.62');
    eq(g.stats.ciLow, 0.43, 'CI 0.43');
    eq(g.stats.ciHigh, 0.90, 'CI 0.90');
    eq(g.stats.sebtPostLatCm, 4.22, 'SEBT 후외측 4.22cm');
    eq(g.stats.sebtPostMedCm, 3.65, 'SEBT 후내측 3.65cm');
    eq(g.stats.recurrenceRR, 0.64, '재발 RR 0.64');
    eq(g.stats.firstRR, 0.57, '초발 RR 0.57');
    eq(g.stats.metaN, 1722, '메타 n=1,722');
    eq(g.stats.reviewN, 3726, '체계적 고찰 n=3,726');
    eq(g.stats.rctN, 20, 'RCT n=20');
    includes(g.line, '38%', '본문 근거 수치 38%');
    includes(g.line, '36%', '본문 재발 36% 감소');
    includes(g.line, '43%', '본문 초발 43% 감소');
  });

  /* =========================================================
   * 3. 직접 호출 시그니처 · 순수 함수
   * ========================================================= */

  test('12-19 16시 직접 호출: BM.ai.serveThirdShotGuide(entry, profile) · ankleBalanceGuide(entry, profile)', function () {
    var s = AI.serveThirdShotGuide(
      { weakness: ['서브'], note: '', done: [], cond: 6, intensity: 6, pain: [] },
      { level: 'B조', discipline: '단식' }
    );
    eq(s.on, true, '서브·3구 켜짐');
    eq(s.tier, 'mid', 'B조 = mid');
    eq(s.mode, 'singles', '단식 = singles');
    var a = AI.ankleBalanceGuide(
      { weakness: [], note: '발목 접질 예방', done: [], cond: 6, intensity: 6, pain: [] },
      { level: 'C조', discipline: '단식' }
    );
    eq(a.on, true, '발목 균형 켜짐');
    eq(a.level, 'keyword', '키워드 = keyword');
    var strProfile = AI.serveThirdShotGuide({ weakness: ['서브'], cond: 6 }, 'A조');
    eq(strProfile.tier, 'high', '급수 문자열 하나도 받는다');
    var byEntry = AI.serveThirdShotGuide({ weakness: ['서브'], cond: 6, discipline: '복식' }, { level: 'C조' });
    eq(byEntry.mode, 'doubles', 'entry.discipline 으로도 복식 분기');
  });

  test('12-19 16시 순수성: 같은 입력이면 같은 결과이고 입력을 바꾸지 않는다', function () {
    var entry = { weakness: ['서브'], note: '발목 착지 불안', done: ['서브'], cond: 5, intensity: 7,
      pain: ['손목'], todayPains: ['손목'], discipline: '복식' };
    var profile = { level: 'C조', discipline: '복식' };
    var snapshot = JSON.stringify(entry) + JSON.stringify(profile);
    var s1 = AI.serveThirdShotGuide(entry, profile), s2 = AI.serveThirdShotGuide(entry, profile);
    var a1 = AI.ankleBalanceGuide(entry, profile), a2 = AI.ankleBalanceGuide(entry, profile);
    eq(JSON.stringify(entry) + JSON.stringify(profile), snapshot, '입력 그대로');
    eq(JSON.stringify(s1), JSON.stringify(s2), '서브·3구 같은 결과');
    eq(JSON.stringify(a1), JSON.stringify(a2), '발목 균형 같은 결과');
  });

  /* =========================================================
   * 4. 화면 — 두 카드가 접혀 서고, 제목 숫자와 실제 카드 수가 같다
   * ========================================================= */

  test('12-19 16시 화면: 두 카드가 백핸드 엘보 뒤에 접혀 서고, 카드 수 제목과 맞다', function () {
    var draft = { cond: 6, intensity: 6, minutes: 60, weakness: ['서브'], done: ['착지'],
      pain: [], note: '발목 스텝 이야기' };
    var an = analyze(draft, { level: 'C조', discipline: '복식' });
    ok(an.serveThirdShot.on && an.ankleBalance.on, '두 카드 모두 켜짐');
    var html = BM.views.log.render(logState(an, draft, { level: 'C조', discipline: '복식' }));
    var elAt = html.indexOf('data-backhand-elbow=');
    var svAt = html.indexOf('data-serve-third-shot=');
    var akAt = html.indexOf('data-ankle-balance=');
    ok(svAt >= 0 && akAt >= 0, '두 카드 data 속성');
    ok(svAt > elAt, '서브 카드는 백핸드 엘보 뒤');
    if (elAt >= 0) ok(akAt > svAt, '발목 균형은 서브 카드 뒤');
    includes(html, 'data-fold="serve-third-shot"', '서브 접기');
    includes(html, 'data-fold="ankle-balance"', '발목 접기');
    includes(html, '서브 위치 · 3구 패턴', '서브 접기 요약');
    includes(html, '균형 루틴', '발목 접기 요약');
    includes(html, 'SI·SC 숏 서브 · 3구 압박 · 약 7분', '서브 카드 이름표');
    includes(html, '주 3회 · 5~10분', '발목 카드 이름표');
    includes(html, '오늘 이렇게 — ', '한 줄 처방');
    includes(html, '한 발 서기 30초', '루틴 1단계가 화면에');
    includes(html, '밴드로 발목 바깥으로', '루틴 4단계가 화면에');
    ok(!/<details class="fold fold--smash" data-fold="serve-third-shot" open>/.test(html), '서브 카드는 기본 접힘');
    ok(!/<details class="fold fold--smash" data-fold="ankle-balance" open>/.test(html), '발목 카드는 기본 접힘');
    ok(html.indexOf('undefined') < 0, 'undefined 없음');
    ok(html.indexOf('NaN') < 0, 'NaN 없음');

    var sum = detailSummary(html);
    var m = sum.match(/동작·드릴 (\d+)/);
    ok(m, '제목에 동작·드릴 수: ' + sum);
    eq(Number(m[1]), cardCount(html), '제목 숫자 = 실제 카드 수');
    /* 2026-12-20 18:00 점검 — '자세히 보기' 요약은 카드가 많으면 앞 3개 + '외 N개'로 줄입니다 */
    includes(sum, '외 ', '카드가 많으면 외 N개로 줄임');
    includes(html, 'data-serve-third-shot=', '서브·3구 주도권 카드는 본문에');
    includes(html, 'data-ankle-balance=', '발목 균형 카드는 본문에');
  });

  test('12-19 16시 화면: 급수·종목에 따라 카드 본문이 갈린다', function () {
    var lowDraft = { cond: 6, intensity: 6, weakness: ['서브'], note: '', pain: [] };
    var lowAn = analyze(lowDraft, { level: '초심', discipline: '복식' });
    var lowHtml = plain(BM.views.log.render(logState(lowAn, lowDraft, { level: '초심', discipline: '복식' })));
    includes(lowHtml, '초심~D조', '초심 화면 — 급수 라벨');
    includes(lowHtml, 'T라인(SI)', '초심 화면 — 복식 SI');
    includes(lowHtml, '8개 × 2세트', '초심 화면 — 8개 × 2세트');
    var highDraft = { cond: 6, intensity: 6, weakness: ['서브'], note: '', pain: [] };
    var highAn = analyze(highDraft, { level: '선수부', discipline: '단식' });
    var highHtml = plain(BM.views.log.render(logState(highAn, highDraft, { level: '선수부', discipline: '단식' })));
    includes(highHtml, 'A조~자강·선수부', '선수부 화면 — 급수 라벨');
    includes(highHtml, '숏·롱 서브', '선수부 화면 — 단식 숏·롱');
    includes(highHtml, '12개 × 3세트', '선수부 화면 — 12개 × 3세트');
  });

  test('12-19 16시 화면: 급성 발목 통증 날은 급성 보호 단계가 화면에 선다', function () {
    var draft = { cond: 6, intensity: 6, weakness: [], note: '', pain: ['발목'] };
    var an = analyze(draft, { level: 'C조', discipline: '복식' });
    eq(an.ankleBalance.level, 'acute', '급성 단계');
    var html = plain(BM.views.log.render(logState(an, draft, { level: 'C조', discipline: '복식' })));
    includes(html, '급성 발목 보호', '급성 접기 요약');
    includes(html, '즉시 중단', '즉시 중단 단계');
    includes(html, '냉찜질', '냉찜질 단계');
    includes(html, '정형외과 진료', '정형외과 진료 단계');
    includes(html, '지금 이렇게', '급성 안내 제목');
    excludes(html, '주 3회 · 5~10분', '급성 날에는 균형 루틴 라벨 대신 보호 안내');
  });

  /* =========================================================
   * 5. 진단(여섯 줄) — 오늘 통증 줄을 밀어내지 않는다
   * ========================================================= */

  test('12-19 16시 진단: 급성 발목 통증 날은 첫 줄이 오늘 통증이고 여섯 줄 이하', function () {
    var an = analyze({
      cond: 5, intensity: 7, minutes: 60, weakness: ['서브', '드라이브'], pain: ['발목'], note: ''
    }, { discipline: '복식' });
    var labels = an.insights.map(function (i) { return i.label; });
    ok(an.insights.length <= 6, '여섯 줄 이하: ' + an.insights.length);
    ok(labels[0].indexOf('오늘 통증') === 0, '첫 줄은 오늘 통증: ' + labels.join(' | '));
    ok(an.ankleBalance.on && an.ankleBalance.guarded, '발목 급성 카드 켜짐');
    var short = analyze({ cond: 6, intensity: 5, minutes: 40, pain: ['발목'], weakness: [] }, { discipline: '단식' });
    ok(short.insights.length <= 6, '짧은 날도 여섯 줄 이하');
    ok(short.insights.map(function (i) { return i.label; }).indexOf('발목 염좌 예방 · 균형 훈련') >= 0,
      '짧은 날 진단에 발목 균형 줄: ' + short.insights.map(function (i) { return i.label; }).join(' | '));
  });

  test('12-19 16시 진단: 서브 약점 날 진단에 서브·3구 주도권 줄이 선다', function () {
    var an = analyze({
      cond: 6, intensity: 6, minutes: 60, weakness: ['서브'], note: '', pain: []
    }, { discipline: '복식' });
    ok(an.insights.length <= 6, '여섯 줄 이하: ' + an.insights.length);
    ok(an.insights.map(function (i) { return i.label; }).indexOf('서브 · 3구 주도권') >= 0,
      '서브·3구 줄: ' + an.insights.map(function (i) { return i.label; }).join(' | '));
  });

  /* =========================================================
   * 6. 근거 · 안전 · 보존
   * ========================================================= */

  test('12-19 16시 안전: 새 카드 문구·근거에 실존 선수 이름과 시트 ID가 없다', function () {
    if (!hasNode) return;
    var names = ['김원호', '안세영', '서승재', '박주봉', '김동문', '나경민', '조환비'];
    var src = readRoot('js/ai.js');
    var at = src.indexOf('서브 · 3구 주도권 — 숏 백핸드 서브 SI/SC');
    var end = src.indexOf('점프 착지 발 각도 — 아킬레스건 부하', at);
    ok(at > 0 && end > at, '새 두 구간 찾음');
    var block = src.slice(at, end);
    names.forEach(function (n) { excludes(block, n, '새 근거에 ' + n + ' 없음'); });
    excludes(block, '1sqxAM6esk', '시트 ID 없음');
    includes(block, 'SERVE_THIRD_SHOT', '구간이 맞다(서브)');
    includes(block, 'ANKLE_BALANCE', '구간이 맞다(발목)');
    var view = readRoot('js/views/log.js');
    var vAt = view.indexOf('function serveThirdShotBlock(');
    var vEnd = view.indexOf('function girdBlock(', vAt);
    ok(vAt > 0 && vEnd > vAt, '카드 화면 구간 찾음');
    var vBlock = view.slice(vAt, vEnd);
    names.forEach(function (n) { excludes(vBlock, n, '카드 화면에 ' + n + ' 없음'); });
    includes(vBlock, 'data-serve-third-shot', '서브 카드');
    includes(vBlock, 'data-ankle-balance', '발목 카드');
    includes(vBlock, '.map(function', '단계·드릴은 map 으로 그린다');
    var draft = { cond: 5, intensity: 7, weakness: ['서브'], pain: ['발목'], note: '붓기 있음', done: [] };
    var an = analyze(draft, { discipline: '복식' });
    var html = BM.views.log.render(logState(an, draft, { discipline: '복식' }));
    var text = plain(html);
    names.forEach(function (n) { excludes(text, n, '화면에 ' + n + ' 없음'); });
    ['DOI', 'p=', 'p<', '°/s', 'N/cm²'].forEach(function (w) { excludes(text, w, '화면에 ' + w + ' 없음'); });
    var srcText = AI.SERVE_THIRD_SHOT.source + ' ' + AI.ANKLE_BALANCE.source;
    excludes(srcText, '1sqxAM6esk', '출처에 시트 ID 없음');
  });

  test('12-19 16시 보존: 기존 네트 그립·드라이브·백핸드 엘보 카드는 그대로 동작한다', function () {
    var draft = { cond: 6, intensity: 6, minutes: 60, weakness: ['헤어핀', '드라이브'], pain: [], note: '' };
    var an = analyze(draft, { discipline: '복식' });
    ok(an.netGrip.on, '네트 그립 그대로');
    ok(an.driveBackhand.on, '드라이브·백핸드 그대로');
    eq(an.backhandElbow.on, false, '팔꿈치 통증이 없으면 백핸드 엘보는 꺼짐');
    eq(an.netGrip.drills.length, 3, '네트 그립 드릴 3개 그대로');
    var html = BM.views.log.render(logState(an, draft, { discipline: '복식' }));
    includes(html, 'data-net-grip=', '네트 그립 카드 그대로');
    includes(html, 'data-drive-backhand=', '드라이브 카드 그대로');
    excludes(html, 'data-serve-third-shot=', '서브 키워드가 없으면 서브 카드 없음');
    excludes(html, 'data-ankle-balance=', '발목 키워드·저컨디션이 없으면 발목 카드 없음');
    var painDraft = { cond: 6, intensity: 6, minutes: 60, weakness: ['헤어핀', '드라이브'], pain: ['팔꿈치'], note: '' };
    var painAn = analyze(painDraft, { discipline: '복식' });
    ok(painAn.backhandElbow.on, '팔꿈치 통증 날 백핸드 엘보 그대로');
    var painHtml = BM.views.log.render(logState(painAn, painDraft, { discipline: '복식' }));
    includes(painHtml, 'data-backhand-elbow=', '백핸드 엘보 카드 그대로');
    excludes(painHtml, 'data-serve-third-shot=', '통증 날에도 서브 카드 없음');
  });

  /* =========================================================
   * 7. 실브라우저 점검 스크립트 · 버전
   * ========================================================= */

  test('12-19 16시 실브라우저 점검: verify-v1203.py 가 두 카드·320·390·CSP를 담는다', function () {
    if (!hasNode) return;
    ok(exists('test/verify-v1203.py'), '스크립트 있음');
    var py = readRoot('test/verify-v1203.py');
    includes(py, '(390, 844)', '390×844');
    includes(py, '(320, 568)', '320×568');
    includes(py, 'def overlap', '겹침 계산');
    includes(py, 'def overflow', '가로 넘침 계산');
    includes(py, 'data-serve-third-shot', '서브·3구 카드');
    includes(py, 'data-ankle-balance', '발목 균형 카드');
    includes(py, "SAMPLES", '시나리오 묶음');
    includes(py, "save-log", '기존 핵심 버튼(일지 저장)');
    includes(py, "data-tab=", '기존 핵심 버튼(탭 이동)');
    includes(py, 'securitypolicyviolation', 'CSP 위반 감시');
    includes(py, 'serve3rd-open', '서브 카드 펼침 캡처');
    includes(py, 'ankle-open', '발목 카드 펼침 캡처');
  });

  test('v1.203 버전: sw · app · push · 3D REV · 스타일 캐시 · TWA · README · 테스트 목록', function () {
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
    eq(twa.appVersionCode, 228, 'TWA 코드(직전 198 + 1)');
    includes(readRoot('README.md'), 'bm-v1.231.0', 'README');
    includes(readRoot('test/run.js'), 'test/ux1219-1600.test.js', '테스트 목록');
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
