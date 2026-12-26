/* ============================================================
 * test/ux1217-1600.test.js — bm-v1.214.0 (2026-12-17 16:00)
 *
 *   ① 배드민턴 AI › '복귀 위치 · 로테이션'(RECOVERY_ROTATION / recoveryRotationGuide)
 *      · 단식 프로필 → 타구 뒤 코트 중앙 복귀 / 복식·혼합복식 → 들어올리면 좌우, 내려 치면 전후
 *      · 켜지는 날: 오늘·최근 약점(풋워크·수비·드라이브·클리어·리시브) · 메모(복귀·센터·로테이션·전환)
 *        · 오늘 2경기 이상 · 강도 8+ 와 90분+ · 5일 연속(고부하는 4구 1세트로 자동 하향)
 *      · 오늘 하체 통증이면 카드가 서지 않고 '하체 드릴 쉼' 카드에 이름이 오른다(기존 안전 원칙)
 *   ② 배드민턴 AI › '네트 헤어핀 · 그립 전환'(NET_GRIP / netGripGuide)
 *      · 그립 힘 스매시의 40% · 임팩트 0.06초(뒤꿈치 닿는 순간) · 셔틀 높이 1.5m에서 라켓 헤드 세우기
 *      · 손목·팔꿈치·어깨 통증이면 그립 절반 + 짧은 푸시로 자동 완화(guarded)
 *   ③ 화면 — '자세히 보기' 안 인터벌 페이스 뒤에 두 카드가 접혀 서고, 카드 수 제목과 실제 카드 수가 같다
 *   ④ 진단(여섯 줄) — 오늘 통증·강도·몸 상태 줄을 밀어내지 않는다(pin 순위)
 *   ⑤ 근거·안전 — 실존 선수 이름·시트 ID 없음, 같은 입력이면 같은 결과(순수 함수)
 *   ⑥ 버전 — sw bm-v1.214.0 · app/push v1.214.0 · 3D REV 1.214.0 · TWA 1.214.0(193) · 테스트 목록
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
  function rec(off, extra) {
    var date = U.ymd(U.addDays(new Date(), off));
    return Object.assign({
      id: 'r' + off, type: '기록', date: date, createdAt: date + ' 19:00:00',
      nick: '나래', level: 'C조', discipline: '복식', userKey: 'u_1217_me',
      cond: 6, intensity: 6, minutes: 60, done: [], weakness: [], pain: [], games: []
    }, extra || {});
  }
  function analyze(draft, opts) {
    var o = opts || {};
    var d = Object.assign({ date: TODAY, note: '' }, draft || {});
    return AI.analyze({
      draft: d, records: o.records || [], level: o.level || 'C조',
      discipline: o.discipline || '복식', nick: '나래'
    });
  }
  function logState(an, draft, opts) {
    var o = opts || {};
    return {
      ready: true, mode: 'local',
      me: { key: 'u_1217_me', nick: '나래', level: o.level || 'C조',
        discipline: o.discipline || '복식', theme: { theme: 'th_def' } },
      rows: [],
      data: { records: o.records || [], idx: {}, hearts: { balance: 0 } },
      drafts: { log: Object.assign({ date: TODAY, cond: 6, intensity: 6, minutes: 60,
        done: [], pain: [], weakness: [], note: '' }, draft || {}) },
      ui: { tab: 'log' },
      analysis: an, stats: {}
    };
  }

  /* =========================================================
   * 0. 배선
   * ========================================================= */

  test('12-17 16시 배선: ai.js 가 두 가이드를 내보내고 화면이 카드로 부른다', function () {
    eq(typeof AI.recoveryRotationGuide, 'function', 'recoveryRotationGuide');
    eq(typeof AI.netGripGuide, 'function', 'netGripGuide');
    ok(!!AI.RECOVERY_ROTATION && !!AI.RECOVERY_ROTATION_STATS, 'RECOVERY_ROTATION 상수·stats');
    ok(!!AI.NET_GRIP && !!AI.NET_GRIP_STATS, 'NET_GRIP 상수·stats');
    eq(typeof AI.rotationTierOf, 'function', 'rotationTierOf');
    eq(typeof AI.netGripTierOf, 'function', 'netGripTierOf');
    if (!hasNode) return;
    var view = readRoot('js/views/log.js');
    includes(view, "addCard('복귀·로테이션', rotationBlock(", '카드 목록에 복귀·로테이션');
    includes(view, "addCard('네트 그립', netGripBlock(", '카드 목록에 네트 그립');
    includes(view, 'data-fold="rotation"', '로테이션 접기');
    includes(view, 'data-fold="net-grip"', '네트 그립 접기');
    includes(view, 'an.recoveryRotation', '분석 결과에서 카드를 읽는다');
    includes(view, 'an.netGrip', '분석 결과에서 카드를 읽는다');
    var ai = readRoot('js/ai.js');
    includes(ai, 'var rotation = recoveryRotationGuide(', 'analyze 가 복귀·로테이션을 계산');
    includes(ai, 'var netGrip = netGripGuide(', 'analyze 가 네트 그립을 계산');
    includes(ai, 'recoveryRotation: rotation', '결과에 담는다(복귀·로테이션)');
    includes(ai, 'netGrip: netGrip', '결과에 담는다(네트 그립)');
    includes(readRoot('test/run.js'), 'test/ux1217-1600.test.js', '이 시험이 실행 목록에 있다');
  });

  /* =========================================================
   * 1. 복귀 위치 · 로테이션
   * ========================================================= */

  test('복귀·로테이션: 평소 날(컨디션 6 · 강도 5 · 45분 · 기록 없음)에는 켜지지 않는다', function () {
    var an = analyze({ cond: 6, intensity: 5, minutes: 45 });
    eq(an.recoveryRotation.on, false, '평소 날은 쉼');
    eq(an.recoveryRotation.cue.length, 0, '문장도 남기지 않음');
    var html = BM.views.log.render(logState(an, { cond: 6, intensity: 5, minutes: 45 }));
    excludes(html, 'data-rotation=', '화면에도 카드 없음');
  });

  test('복귀·로테이션: 단식 프로필이면 타구 뒤 중앙 복귀 드릴이 선다', function () {
    var an = analyze({ cond: 6, intensity: 6, minutes: 60, weakness: ['풋워크'] }, { discipline: '단식' });
    var r = an.recoveryRotation;
    eq(r.on, true, '켜짐');
    eq(r.level, 'weak', '오늘 고른 약점으로');
    eq(r.mode, '단식', '단식 모드');
    eq(r.today, true, '오늘 적은 것');
    includes(r.label, '단식 중앙 복귀', '카드 이름');
    includes(r.drills[0].name, '센터 복귀', '첫 드릴은 중앙 복귀');
    ok(r.drills.length >= 3, '드릴 3개');
    includes(r.cue.join(' '), '중앙', '코치 포인트에 중앙');
    includes(r.line, '1m', '근거 수치(약 1m)');
    includes(r.line, '45', '근거 수치(약 45°)');
  });

  test('복귀·로테이션: 복식·혼합복식은 들어올리면 좌우 · 내려 치면 전후로 안내한다', function () {
    var d = analyze({ cond: 6, intensity: 6, minutes: 60, weakness: [] , note: '복귀가 늦어' });
    eq(d.recoveryRotation.mode, '복식', '기본 복식');
    includes(d.recoveryRotation.drills[0].name, '좌우', '첫 드릴은 좌우 전환');
    includes(d.recoveryRotation.line, '좌우', '원칙 줄에 좌우');
    includes(d.recoveryRotation.line, '전후', '원칙 줄에 전후');
    var m = analyze({ cond: 6, intensity: 6, minutes: 60, weakness: [], note: '로테이션이 안 맞아' }, { discipline: '혼합복식' });
    eq(m.recoveryRotation.mode, '복식', '혼합복식도 복식 안내');
    eq(m.recoveryRotation.level, 'note', '메모로 켜짐');
  });

  test('복귀·로테이션: 오늘 2경기면 경기 수로 켜지고, 1경기는 켜지 않는다', function () {
    var one = analyze({ cond: 6, intensity: 6, minutes: 60, games: [{ a: 21, b: 15 }] });
    eq(one.recoveryRotation.on, false, '1경기는 켜지 않음');
    var two = analyze({ cond: 6, intensity: 6, minutes: 60, games: [{ a: 21, b: 15 }, { a: 19, b: 21 }] });
    eq(two.recoveryRotation.on, true, '2경기는 켜짐');
    eq(two.recoveryRotation.level, 'match', '경기 수로 켜진 단계');
    includes(two.recoveryRotation.reason, '2경기', '이유에 경기 수');
  });

  test('복귀·로테이션: 강도 9·100분 고부하 날은 4구 1세트로 자동 하향한다(guarded)', function () {
    var d = analyze({ cond: 6, intensity: 9, minutes: 100, weakness: ['풋워크'] }, { discipline: '단식' });
    var r = d.recoveryRotation;
    eq(r.on, true, '켜짐');
    eq(r.guarded, true, '가드');
    ok(r.drills.length <= 2, '드릴은 줄어든다: ' + r.drills.length);
    eq(r.drills[0].sets, '4구 × 1세트', '세트도 줄어든다');
    ok(!!r.guardLine, '가드 안내 한 줄');
    includes(r.advice, '4', '오늘 이렇게에도 줄인 수치');
  });

  test('복귀·로테이션: 오늘 하체 통증이면 카드가 서지 않고 쉼 카드에 이름이 오른다', function () {
    var an = analyze({ cond: 6, intensity: 6, minutes: 60, weakness: ['풋워크'], pain: ['무릎'] });
    eq(an.recoveryRotation.on, true, '진단용으로는 계산됨');
    eq(an.recoveryRotation.paused, true, '쉼 표시');
    ok((an.pause.cards || []).join(' ').indexOf(AI.RECOVERY_ROTATION.title) >= 0, '쉼 카드 목록에 이름');
    var html = BM.views.log.render(logState(an, { cond: 6, intensity: 6, minutes: 60, weakness: ['풋워크'], pain: ['무릎'] }));
    excludes(html, 'data-rotation=', '화면에는 카드가 없다');
    includes(plain(html), '하체 드릴을 쉬어요', '쉼 카드 한 장이 안내');
  });

  test('복귀·로테이션: 급수에 따라 세트가 다르다(초심 6구 · 선수부 10구)', function () {
    var low = analyze({ cond: 6, intensity: 6, minutes: 50, weakness: ['풋워크'] }, { level: '초심', discipline: '단식' });
    eq(low.recoveryRotation.tier, 'low', '초심 = low');
    eq(low.recoveryRotation.drills[0].sets, '6구 × 2세트', '초심 세트');
    var high = analyze({ cond: 6, intensity: 6, minutes: 50, weakness: ['풋워크'] }, { level: '선수부', discipline: '단식' });
    eq(high.recoveryRotation.tier, 'high', '선수부 = high');
    eq(high.recoveryRotation.drills[0].sets, '10구 × 3세트', '선수부 세트');
    eq(high.recoveryRotation.tierLabel, 'A조·선수부·자강', '단계 이름');
  });

  test('복귀·로테이션: 지난 기록의 풋워크 약점만으로 켜진 날은 오늘 카드가 아니다(today=false)', function () {
    var an = analyze({ cond: 6, intensity: 6, minutes: 60 },
      { records: [rec(-3, { weakness: ['풋워크'] })] });
    eq(an.recoveryRotation.on, true, '지난 약점으로 켜짐');
    eq(an.recoveryRotation.level, 'weak', '약점 단계');
    eq(an.recoveryRotation.today, false, '오늘 적은 것은 아님');
  });

  /* =========================================================
   * 2. 네트 헤어핀 · 그립 전환
   * ========================================================= */

  test('네트 그립: 헤어핀 약점도 메모도 없으면 켜지지 않는다', function () {
    var an = analyze({ cond: 6, intensity: 6, minutes: 60, weakness: ['드라이브'], note: '풋워크가 늦어' });
    eq(an.netGrip.on, false, '평소 날은 쉼');
    var html = BM.views.log.render(logState(an, { cond: 6, intensity: 6, minutes: 60, weakness: ['드라이브'] }));
    excludes(html, 'data-net-grip=', '화면에도 카드 없음');
  });

  test('네트 그립: 헤어핀 약점이면 그립 40% · 0.06초 · 1.5m로 안내한다', function () {
    var an = analyze({ cond: 6, intensity: 7, minutes: 60, weakness: ['헤어핀'] });
    var g = an.netGrip;
    eq(g.on, true, '켜짐');
    eq(g.level, 'weak', '약점으로');
    eq(g.guarded, false, '통증 없으면 가드 아님');
    includes(g.brief, '40%', '그립 힘');
    includes(g.line, '0.06', '임팩트 구간');
    includes(g.line, '1.5m', '셔틀 높이');
    includes(g.brief, '1.5m', '셔틀 높이(요약)');
    includes(g.cue.join(' '), '백핸드는 엄지', '그립 전환');
    ok(g.drills.length === 3, '드릴 3개');
    includes(g.drills[0].name, '라켓 헤드', '첫 드릴은 라켓 헤드');
  });

  test('네트 그립: 메모(네트·그립)로도 켜지고 note 단계다', function () {
    var an = analyze({ cond: 6, intensity: 6, minutes: 60, weakness: [], note: '네트 앞에서 그립이 자꾸 돌아가' });
    eq(an.netGrip.on, true, '켜짐');
    eq(an.netGrip.level, 'note', '메모로 켜진 단계');
    includes(an.netGrip.reason, '메모', '이유에 메모');
  });

  test('네트 그립: 손목·팔꿈치 통증이면 그립 절반 · 짧은 푸시로 완화한다(guarded)', function () {
    ['손목', '팔꿈치', '어깨'].forEach(function (area) {
      var an = analyze({ cond: 5, intensity: 6, minutes: 60, weakness: ['헤어핀'], pain: [area] });
      eq(an.netGrip.guarded, true, area + ' 통증이면 가드');
      eq(an.netGrip.drills.length, 1, area + ' 가드 드릴 한 개');
      includes(an.netGrip.drills[0].name, '푸시', area + ' 가드 드릴은 짧은 푸시');
      ok(!!an.netGrip.guardLine, area + ' 가드 안내 한 줄');
      includes(an.netGrip.guardLine, area, area + ' 부위를 이름으로');
      includes(an.netGrip.advice, '절반', area + ' 그립은 절반');
    });
  });

  test('네트 그립: 급수별 개수(초심 8개 × 2세트 · 선수부 12개 × 3세트)', function () {
    var low = analyze({ cond: 6, intensity: 6, minutes: 50, weakness: ['헤어핀'] }, { level: '초심' });
    eq(low.netGrip.tier, 'low', '초심 = low');
    eq(low.netGrip.drills[0].sets, '8개 × 2세트', '초심 개수');
    var high = analyze({ cond: 6, intensity: 6, minutes: 50, weakness: ['헤어핀'] }, { level: 'A조' });
    eq(high.netGrip.tier, 'high', 'A조 = high');
    eq(high.netGrip.drills[0].sets, '12개 × 3세트', 'A조 개수');
  });

  /* =========================================================
   * 3. 화면 — 두 카드가 접혀 서고, 제목 숫자와 실제 카드 수가 같다
   * ========================================================= */

  test('12-17 16시 화면: 오늘 약점(헤어핀) 카드가 먼저 서고, 인터벌 → 복귀·로테이션 순서는 그대로', function () {
    var draft = { cond: 4, intensity: 7, minutes: 60, weakness: ['헤어핀', '풋워크'], note: '', pain: [] };
    var an = analyze(draft);
    ok(an.interval.on && an.recoveryRotation.on && an.netGrip.on, '세 카드 모두 켜짐');
    var html = BM.views.log.render(logState(an, draft));
    var ivAt = html.indexOf('data-interval=');
    var rotAt = html.indexOf('data-rotation=');
    var netAt = html.indexOf('data-net-grip=');
    /* 2026-12-21 18:00 점검 — 오늘 고른 약점(헤어핀) 카드인 네트 그립이 동작·드릴 맨 앞으로 올라갑니다 */
    ok(netAt >= 0 && ivAt > netAt, '오늘 약점(헤어핀) 카드인 네트 그립이 먼저');
    ok(ivAt >= 0 && rotAt > ivAt, '인터벌 다음이 복귀·로테이션');
    includes(html, 'data-fold="rotation"', '복귀·로테이션 접기');
    includes(html, 'data-fold="net-grip"', '네트 그립 접기');
    includes(html, '오늘 이렇게 — ', '한 줄 처방');
    ok(html.indexOf('undefined') < 0, 'undefined 없음');
    ok(html.indexOf('NaN') < 0, 'NaN 없음');
  });

  test('12-17 16시 화면: 제목의 동작·드릴 수가 실제 카드 수와 같다(새 카드 포함)', function () {
    var draft = { cond: 6, intensity: 6, minutes: 50, weakness: ['헤어핀'], note: '', pain: [] };
    var records = [rec(-3, { weakness: ['풋워크'] })];
    var an = analyze(draft, { records: records });
    ok(an.recoveryRotation.on && an.netGrip.on, '두 카드 모두 켜짐');
    var html = BM.views.log.render(logState(an, draft, { records: records }));
    var at = html.indexOf('data-fold="ai-detail"');
    var sum = plain(html.slice(at, at + 1600).match(/<small>([\s\S]*?)<\/small>/)[1]);
    var m = sum.match(/동작·드릴 (\d+)/);
    ok(m, '제목에 동작·드릴 수: ' + sum);
    var cards = (html.match(/<div class="planbox mt8" data-(?:pause|smash-point|landing|pushoff|serve-return|deception|backhand|split-step|lunge|rotation|net-grip|drive-backhand|backhand-elbow|serve-third-shot|ankle-balance|drop-clear|knee-patellar|smash-defense|hip-groin|hamstring|serve-return-press|elbow-lateral|net-play-transition|wrist-tfcc|drop-shot-disguise|plantar-fascia|doubles-rotation|lumbar-core|gaze-anticipation)=/g) || []).length;
    eq(Number(m[1]), cards, '제목 숫자 = 실제 카드 수');
    /* 2026-12-20 18:00 점검 — '자세히 보기' 요약은 카드가 많으면 앞 3개 + '외 N개'로 줄입니다 */
    includes(sum, '외 ', '카드가 많으면 외 N개로 줄임');
    includes(html, 'data-rotation=', '복귀·로테이션 카드');
    includes(html, 'data-net-grip=', '네트 그립 카드');
  });

  test('12-17 16시 화면: 단식 프로필 카드에는 중앙 복귀, 복식 카드에는 좌우·전후가 적힌다', function () {
    var an = analyze({ cond: 6, intensity: 6, minutes: 60, weakness: ['풋워크'] }, { discipline: '단식' });
    var html = plain(BM.views.log.render(logState(an, { cond: 6, intensity: 6, minutes: 60, weakness: ['풋워크'] }, { discipline: '단식' })));
    includes(html, '센터 복귀 6점 랠리', '단식 드릴');
    includes(html, '타구 뒤 센터 복귀', '단식 접기 제목');
    var an2 = analyze({ cond: 6, intensity: 6, minutes: 60, weakness: [], note: '로테이션' });
    var html2 = plain(BM.views.log.render(logState(an2, { cond: 6, intensity: 6, minutes: 60, note: '로테이션' })));
    includes(html2, '들어올리면 좌우 · 내려 치면 전후', '복식 한 줄 처방');
    includes(html2, '직선으로', '전환은 직선');
  });

  /* =========================================================
   * 4. 진단(여섯 줄) — 오늘 통증·강도 줄을 밀어내지 않는다
   * ========================================================= */

  test('12-17 16시 진단: 오늘 허리 통증 카드가 첫 줄을 지키고 진단은 여섯 줄 이하다', function () {
    var an = analyze({
      cond: 6, intensity: 5, minutes: 60, done: ['풋워크'], pain: ['허리'],
      weakness: ['풋워크', '헤어핀'], note: ''
    }, { records: [rec(-4, { intensity: 7, minutes: 90, done: ['스매시'], pain: ['어깨', '무릎'], weakness: ['스매시'] })] });
    var labels = an.insights.map(function (i) { return i.label; });
    /* 오늘 통증 줄이 먼저 서고, 몸통 코어(오늘 허리) 카드가 앞 두 줄 안에 옵니다 */
    ok(labels[0].indexOf('오늘 통증') === 0, '첫 줄은 오늘 통증: ' + labels.join(' | '));
    ok(labels.slice(0, 2).indexOf('몸통 코어 · 허리 보호') >= 0, '몸통 코어가 앞 두 줄: ' + labels.join(' | '));
    /* 여섯 줄이 다 찬 날에는 새 카드 줄이 들어가지 않는다 — 안전 줄(오늘 통증·몸통 코어)을 밀어내지 않는 게 목적 */
    ok(an.insights.length <= 6, '여섯 줄 이하: ' + an.insights.length);
    /* 자리가 있는 날에는 두 카드 줄이 실제로 진단에 선다(헤어핀은 원래 헤어핀·런지 카드가 함께 서는 날이 많음) */
    var noteDay = analyze({ cond: 6, intensity: 5, minutes: 40, weakness: [], note: '로테이션이 안 맞아', pain: [] });
    ok(noteDay.insights.map(function (i) { return i.label; }).indexOf(AI.RECOVERY_ROTATION.title) >= 0,
      '메모로 켜진 날 복귀·로테이션 줄: ' + noteDay.insights.map(function (i) { return i.label; }).join(' | '));
    var hairDay = analyze({ cond: 6, intensity: 5, minutes: 40, weakness: ['헤어핀'], note: '', pain: [] });
    ok(hairDay.insights.map(function (i) { return i.label; }).indexOf(AI.NET_GRIP.title) >= 0,
      '헤어핀 약점 날 네트 그립 줄: ' + hairDay.insights.map(function (i) { return i.label; }).join(' | '));
  });

  test('12-17 16시 진단: 고부하·2경기 날에도 컨디션·운동 줄이 먼저 선다', function () {
    var an = analyze({ cond: 3, intensity: 9, minutes: 100, games: [{ a: 21, b: 15 }, { a: 21, b: 19 }] });
    var labels = an.insights.map(function (i) { return i.label; });
    ok(an.insights.length <= 6, '여섯 줄 이하');
    ok(labels.some(function (l) { return l.indexOf('컨디션') === 0; }), '컨디션 줄 있음: ' + labels.join(' | '));
    ok(labels.some(function (l) { return l.indexOf('운동 ') === 0; }), '운동 시간 줄 있음');
  });

  /* =========================================================
   * 5. 근거 · 안전 · 순수 함수
   * ========================================================= */

  test('12-17 16시 근거: 두 카드의 출처에 공식·학술 자료가 적혀 있다', function () {
    var an = analyze({ cond: 6, intensity: 6, minutes: 60, weakness: ['헤어핀', '풋워크'] });
    includes(an.recoveryRotation.source, '10.3389/fspor.2026.1753118', 'Shishido 2026 DOI');
    includes(an.recoveryRotation.source, '10.1155/2022/6422442', 'Xie 2022 DOI');
    includes(an.recoveryRotation.source, 'BWF', 'BWF 교재');
    includes(an.recoveryRotation.sourceShort, '참고 논문', '근거 한 줄');
    includes(an.netGrip.source, '10.5103/KJSB.2012.22.4.387', '이행섭 2012 DOI');
    includes(an.netGrip.source, '10.1016/j.proeng.2010.04.185', 'Rossi 2010 DOI');
    includes(an.netGrip.sourceShort, '참고 논문', '근거 한 줄');
    eq(an.recoveryRotation.stats.centerShiftM, 1, 'stats 1m');
    eq(an.recoveryRotation.stats.centerRotateDeg, 45, 'stats 45°');
    eq(an.netGrip.stats.gripPct, 40, 'stats 40%');
    eq(an.netGrip.stats.impactSec, 0.06, 'stats 0.06초');
    eq(an.netGrip.stats.contactM, 1.5, 'stats 1.5m');
  });

  test('12-17 16시 안전: 새 카드 문구·근거에 실존 선수 이름과 시트 ID가 없다', function () {
    if (!hasNode) return;
    var names = ['김원호', '안세영', '서승재', '박주봉', '김동문', '나경민', '조환비'];
    var src = readRoot('js/ai.js');
    var at = src.indexOf('복귀 위치 · 로테이션 — 단식 중앙 복귀');
    var end = src.indexOf('점프 착지 발 각도 — 아킬레스건 부하', at);
    ok(at > 0 && end > at, '새 두 구간 찾음');
    var block = src.slice(at, end);
    names.forEach(function (n) { excludes(block, n, '새 근거에 ' + n + ' 없음'); });
    var view = readRoot('js/views/log.js');
    var vAt = view.indexOf('function rotationBlock(');
    var vEnd = view.indexOf('function girdBlock(', vAt);
    var vBlock = view.slice(vAt, vEnd);
    names.forEach(function (n) { excludes(vBlock, n, '카드 화면에 ' + n + ' 없음'); });
    includes(block, 'RECOVERY_ROTATION', '구간이 맞다');
  });

  test('12-17 16시 순수성: 같은 입력이면 같은 결과이고 입력을 바꾸지 않는다', function () {
    var draft = { date: TODAY, cond: 5, intensity: 7, minutes: 60, weakness: ['헤어핀', '풋워크'], note: '복귀가 늦어', pain: [] };
    var snapshot = JSON.stringify(draft);
    var a = analyze(draft);
    var b = analyze(draft);
    eq(JSON.stringify(draft), snapshot, '입력 그대로');
    eq(JSON.stringify(a.recoveryRotation), JSON.stringify(b.recoveryRotation), '복귀·로테이션 같은 결과');
    eq(JSON.stringify(a.netGrip), JSON.stringify(b.netGrip), '네트 그립 같은 결과');
  });

  test('12-17 16시 안전: 하체 통증 부위(발목·아킬레스건·종아리)도 복귀 카드를 쉬게 한다', function () {
    ['발목', '아킬레스건', '종아리', '무릎'].forEach(function (area) {
      var an = analyze({ cond: 6, intensity: 6, minutes: 60, weakness: ['풋워크'], pain: [area] });
      eq(an.recoveryRotation.paused, true, area + ' 통증이면 쉼');
      ok((an.pause.areas || []).indexOf(area) >= 0, area + ' 가 쉼 카드 부위에');
    });
  });

  /* =========================================================
   * 6. 실브라우저 점검 스크립트 · 버전
   * ========================================================= */

  test('12-17 16시 실브라우저 점검: verify-v1197.py 가 두 카드·320·390·겹침을 담는다', function () {
    if (!hasNode) return;
    ok(exists('test/verify-v1197.py'), '스크립트 있음');
    var py = readRoot('test/verify-v1197.py');
    includes(py, '(390, 844)', '390×844');
    includes(py, '(320, 568)', '320×568');
    includes(py, 'def overlap', '겹침 계산');
    includes(py, 'def overflow', '가로 넘침 계산');
    includes(py, 'data-rotation', '복귀·로테이션 카드');
    includes(py, 'data-net-grip', '네트 그립 카드');
    includes(py, 'SAMPLES', '시나리오 묶음');
    includes(py, "'doubles'", '복식 시나리오');
    includes(py, "'singles'", '단식 시나리오');
    includes(py, "'legpain'", '하체 통증 시나리오');
    includes(py, 'save-log', '기존 핵심 버튼(일지 저장)');
    includes(py, 'data-tab=', '기존 핵심 버튼(탭 이동)');
  });

  test('v1.197 버전: sw · app · push · 3D REV · 스타일 캐시 · TWA · README · 테스트 목록', function () {
    if (!hasNode) return;
    includes(readRoot('sw.js'), "var VERSION = 'bm-v1.231.0'", '서비스워커');
    includes(readRoot('app.js'), "version: 'v1.231.0'", '앱');
    includes(readRoot('js/push.js'), "version: 'v1.231.0'", '푸시');
    includes(readRoot('js/racket3d.js'), "var REV = '1.231.0'", '3D 모듈');
    var styles = readRoot('index.html').match(/styles\.css\?v=([0-9-]+)/g) || [];
    eq(styles.length, 1, '스타일 캐시 키는 한 곳');
    eq(styles[0], 'styles.css?v=20261227-2', '스타일 캐시 키(스타일 변경 없음)');
    var twa = JSON.parse(readRoot('twa-manifest.json'));
    eq(twa.appVersionName, '1.231.0', 'TWA 이름');
    eq(twa.appVersion, '1.231.0', 'TWA 버전');
    eq(twa.appVersionCode, 228, 'TWA 코드(직전 192 + 1)');
    includes(readRoot('README.md'), 'bm-v1.231.0', 'README');
    includes(readRoot('test/run.js'), 'test/ux1217-1600.test.js', '테스트 목록');
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
