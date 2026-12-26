/* ============================================================
 * test/ux1218-1600.test.js — bm-v1.214.0 (2026-12-18 16:00)
 *
 *   ① 배드민턴 AI › '드라이브 · 백핸드 전환'(DRIVE_BACKHAND / driveBackhandGuide)
 *      · 약점·메모·완료훈련에 드라이브·백핸드·푸시·전환·그립·평타가 있거나
 *        주력종목 복식/혼복 + 컨디션·강도 기록일 때 켜진다
 *      · 급수별: 초심·D조(엄지 그립 전환 + 짧은 푸시·드라이브 6구×2세트)
 *                 C조·B조(어깨→팔꿈치→손목 + 회내→회외 반구 콤보 8구×3세트)
 *                 A조 이상(좌우 랜덤 드라이브→전위 푸시 전환 10구×3세트)
 *      · 컨디션 4 이하·팔꿈치/손목/어깨 통증이면 세트·속도(60%) 자동 하향(guarded)
 *   ② 배드민턴 AI › '백핸드 엘보 · 어깨 보호'(BACKHAND_ELBOW / backhandElbowGuide)
 *      · 팔꿈치·손목·전완·어깨 통증이거나, 백핸드·하이클리어 약점 + 강도 8+·컨디션 5 이하
 *      · 오늘 백핸드 하이클리어·스매시 제한 + 라운드 더 헤드·백핸드 푸시/드라이브 대체
 *        + 리버스 손목컬·전완 스트레칭 루틴
 *   ③ 화면 — '자세히 보기' 안 네트 그립 뒤에 두 카드가 접혀 서고, 카드 수 제목과 실제 카드 수가 같다
 *   ④ 진단(여섯 줄) — 오늘 통증 줄을 밀어내지 않는다
 *   ⑤ 근거·안전 — 실존 선수 이름·시트 ID 없음, 같은 입력이면 같은 결과(순수 함수)
 *   ⑥ 버전 — sw bm-v1.214.0 · app/push v1.214.0 · 3D REV 1.214.0 · TWA 1.214.0(196) · 테스트 목록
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
      nick: '나래', level: 'C조', discipline: '단식', userKey: 'u_1218_me',
      cond: 6, intensity: 6, minutes: 60, done: [], weakness: [], pain: [], games: []
    }, extra || {});
  }
  function analyze(draft, opts) {
    var o = opts || {};
    var d = Object.assign({ date: TODAY, note: '' }, draft || {});
    return AI.analyze({
      draft: d, records: o.records || [], level: o.level || 'C조',
      discipline: o.discipline || '단식', nick: '나래'
    });
  }
  function logState(an, draft, opts) {
    var o = opts || {};
    return {
      ready: true, mode: 'local',
      me: { key: 'u_1218_me', nick: '나래', level: o.level || 'C조',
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
    var m = html.slice(at, at + 1600).match(/<small>([\s\S]*?)<\/small>/);
    return m ? plain(m[1]) : '';
  }

  /* =========================================================
   * 0. 배선
   * ========================================================= */

  test('12-18 16시 배선: ai.js 가 두 가이드를 내보내고 화면이 카드로 부른다', function () {
    eq(typeof AI.driveBackhandGuide, 'function', 'driveBackhandGuide');
    eq(typeof AI.backhandElbowGuide, 'function', 'backhandElbowGuide');
    ok(!!AI.DRIVE_BACKHAND && !!AI.DRIVE_BACKHAND_STATS, 'DRIVE_BACKHAND 상수·stats');
    ok(!!AI.BACKHAND_ELBOW && !!AI.BACKHAND_ELBOW_STATS, 'BACKHAND_ELBOW 상수·stats');
    eq(typeof AI.driveTierOf, 'function', 'driveTierOf');
    if (!hasNode) return;
    var view = readRoot('js/views/log.js');
    includes(view, "addCard('드라이브·백핸드', driveBackhandBlock(", '카드 목록에 드라이브·백핸드');
    includes(view, "addCard('백핸드 엘보', backhandElbowBlock(", '카드 목록에 백핸드 엘보');
    includes(view, 'data-fold="drive-backhand"', '드라이브 접기');
    includes(view, 'data-fold="backhand-elbow"', '백핸드 엘보 접기');
    includes(view, 'an.driveBackhand', '분석 결과에서 카드를 읽는다');
    includes(view, 'an.backhandElbow', '분석 결과에서 카드를 읽는다');
    var ai = readRoot('js/ai.js');
    includes(ai, 'var driveBackhand = driveBackhandGuide(', 'analyze 가 드라이브·백핸드를 계산');
    includes(ai, 'var backhandElbow = backhandElbowGuide(', 'analyze 가 백핸드 엘보를 계산');
    includes(ai, 'driveBackhand: driveBackhand', '결과에 담는다(드라이브·백핸드)');
    includes(ai, 'backhandElbow: backhandElbow', '결과에 담는다(백핸드 엘보)');
    includes(readRoot('test/run.js'), 'test/ux1218-1600.test.js', '이 시험이 실행 목록에 있다');
  });

  /* =========================================================
   * 1. 드라이브 · 백핸드 전환
   * ========================================================= */

  test('드라이브·백핸드: 단식 · 키워드 없음 · 컨디션 6 · 강도 5면 켜지지 않는다', function () {
    var an = analyze({ cond: 6, intensity: 5, minutes: 45, weakness: ['풋워크'], note: '가벼운 스트록', done: ['코어'] });
    eq(an.driveBackhand.on, false, '평소 날은 쉼');
    eq(an.driveBackhand.drills.length, 0, '드릴도 없음');
    var html = BM.views.log.render(logState(an, { cond: 6, intensity: 5, minutes: 45, weakness: ['풋워크'], note: '가벼운 스트록', done: ['코어'] }));
    excludes(html, 'data-drive-backhand=', '화면에도 카드 없음');
  });

  test('드라이브·백핸드: 약점 키워드 6가지가 모두 켜고 weak 단계다', function () {
    ['드라이브', '백핸드', '푸시', '전환', '그립', '평타'].forEach(function (w) {
      var an = analyze({ cond: 6, intensity: 5, minutes: 50, weakness: [w] }, { discipline: '단식' });
      eq(an.driveBackhand.on, true, w + ' 약점이면 켜짐');
      eq(an.driveBackhand.level, 'weak', w + ' = weak');
      includes(an.driveBackhand.why.join(' '), w, w + ' 이유에 이름');
    });
  });

  test('드라이브·백핸드: 메모·완료훈련 키워드로도 켜진다(note · train)', function () {
    var n = analyze({ cond: 6, intensity: 5, minutes: 50, note: '백핸드 그립 전환이 늦어' }, { discipline: '단식' });
    eq(n.driveBackhand.on, true, '메모로 켜짐');
    eq(n.driveBackhand.level, 'note', 'note 단계');
    includes(n.driveBackhand.reason, '메모', '이유에 메모');
    var tr = analyze({ cond: 6, intensity: 5, minutes: 50, done: ['드라이브'] }, { discipline: '단식' });
    eq(tr.driveBackhand.on, true, '완료훈련으로 켜짐');
    eq(tr.driveBackhand.level, 'train', 'train 단계');
    includes(tr.driveBackhand.reason, '완료훈련', '이유에 완료훈련');
  });

  test('드라이브·백핸드: 복식·혼복 주력 + 컨디션·강도 기록이면 keywords 없이도 켜진다', function () {
    var d = analyze({ cond: 6, intensity: 6, minutes: 50 }, { discipline: '복식' });
    eq(d.driveBackhand.on, true, '복식이면 켜짐');
    eq(d.driveBackhand.level, 'doubles', 'doubles 단계');
    includes(d.driveBackhand.why.join(' '), '복식', '이유에 복식');
    var m = analyze({ cond: 6, intensity: 6, minutes: 50 }, { discipline: '혼합복식' });
    eq(m.driveBackhand.on, true, '혼합복식도 켜짐');
    var noRec = analyze({ cond: null, intensity: null, minutes: 50 }, { discipline: '복식' });
    eq(noRec.driveBackhand.on, false, '컨디션·강도 기록이 없으면 켜지지 않음');
    var single = analyze({ cond: 6, intensity: 6, minutes: 50 }, { discipline: '단식' });
    eq(single.driveBackhand.on, false, '단식은 키워드 없으면 켜지지 않음');
  });

  test('드라이브·백핸드: 급수별 분기 — 초심·D조 / C조·B조 / A조 이상', function () {
    var low = analyze({ cond: 6, intensity: 6, minutes: 50, weakness: ['드라이브'] }, { level: '초심' });
    eq(low.driveBackhand.tier, 'low', '초심 = low');
    eq(low.driveBackhand.tierLabel, '초심·D조', 'low 이름');
    eq(low.driveBackhand.drills[0].sets, '10회 × 2세트', 'low 첫 드릴은 엄지 그립 전환');
    includes(low.driveBackhand.drills[0].name, '엄지 그립', '엄지 그립 전환');
    eq(low.driveBackhand.drills[1].sets, '6구 × 2세트', '짧은 푸시·드라이브 6구 × 2세트');
    includes(low.driveBackhand.advice, '0.3초', '팔로우스루 0.3초');
    var d = analyze({ cond: 6, intensity: 6, minutes: 50, weakness: ['드라이브'] }, { level: 'D조' });
    eq(d.driveBackhand.tier, 'low', 'D조 = low');

    var mid = analyze({ cond: 6, intensity: 6, minutes: 50, weakness: ['드라이브'] }, { level: 'C조' });
    eq(mid.driveBackhand.tier, 'mid', 'C조 = mid');
    eq(mid.driveBackhand.tierLabel, 'C조·B조', 'mid 이름');
    eq(mid.driveBackhand.drills[0].sets, '8구 × 3세트', 'mid 세트');
    includes(mid.driveBackhand.drills[0].name, '어깨 → 팔꿈치 → 손목', '분절 순서');
    includes(mid.driveBackhand.drills[1].name, '회내 → 회외', '회내→회외 콤보');
    includes(mid.driveBackhand.drills[1].how, '예비 스트레치', '백핸드 회내=예비 스트레치');
    var b = analyze({ cond: 6, intensity: 6, minutes: 50, weakness: ['드라이브'] }, { level: 'B조' });
    eq(b.driveBackhand.tier, 'mid', 'B조 = mid');

    var high = analyze({ cond: 6, intensity: 6, minutes: 50, weakness: ['드라이브'] }, { level: 'A조' });
    eq(high.driveBackhand.tier, 'high', 'A조 = high');
    eq(high.driveBackhand.tierLabel, 'A조 이상', 'high 이름');
    eq(high.driveBackhand.drills[0].sets, '10구 × 3세트', 'high 세트');
    includes(high.driveBackhand.drills[0].name, '좌우 랜덤', '좌우 랜덤 드라이브');
    includes(high.driveBackhand.drills[0].name, '전위 푸시', '전위 푸시 전환');
    var p = analyze({ cond: 6, intensity: 6, minutes: 50, weakness: ['드라이브'] }, { level: '선수부' });
    eq(p.driveBackhand.tier, 'high', '선수부도 high');
  });

  test('드라이브·백핸드: 컨디션 4 이하면 세트·속도(60%)를 자동으로 낮춘다', function () {
    var an = analyze({ cond: 4, intensity: 6, minutes: 50, weakness: ['드라이브'] }, { level: 'C조' });
    var g = an.driveBackhand;
    eq(g.on, true, '켜짐');
    eq(g.guarded, true, '가드');
    eq(g.drills.length, 1, '가드 드릴 한 개');
    eq(g.drills[0].sets, '8구 × 2세트', '세트 하향(3→2)');
    includes(g.drills[0].name, '60%', '속도 60%');
    includes(g.guardLine, '컨디션 4', '가드 안내에 컨디션');
    includes(g.advice, '60%', '오늘 이렇게에도 속도');
    ok(!!g.guardLine, '가드 한 줄');
    var okDay = analyze({ cond: 5, intensity: 6, minutes: 50, weakness: ['드라이브'] }, { level: 'C조' });
    eq(okDay.driveBackhand.guarded, false, '컨디션 5는 가드 아님');
    eq(okDay.driveBackhand.drills[0].sets, '8구 × 3세트', '평소 세트 유지');
    var low = analyze({ cond: 3, intensity: 5, minutes: 40, weakness: ['드라이브'] }, { level: '초심' });
    eq(low.driveBackhand.drills[0].sets, '6구 × 1세트', '초심 가드 세트');
    var high = analyze({ cond: 3, intensity: 5, minutes: 40, weakness: ['드라이브'] }, { level: '선수부' });
    eq(high.driveBackhand.drills[0].sets, '10구 × 2세트', '선수부 가드 세트');
  });

  test('드라이브·백핸드: 팔꿈치·손목·어깨 통증이면 가드로 세트·속도를 낮춘다', function () {
    ['팔꿈치', '손목', '어깨'].forEach(function (area) {
      var an = analyze({ cond: 6, intensity: 6, minutes: 50, weakness: ['드라이브'], pain: [area] }, { level: 'C조' });
      var g = an.driveBackhand;
      eq(g.guarded, true, area + ' 통증이면 가드');
      eq(g.drills[0].sets, '8구 × 2세트', area + ' 세트 하향');
      includes(g.guardLine, area, area + ' 부위 이름');
      includes(g.advice, '60%', area + ' 속도 60%');
    });
  });

  /* =========================================================
   * 2. 백핸드 엘보 · 어깨 보호
   * ========================================================= */

  test('백핸드 엘보: 통증 없음 · 약점 서브 · 컨디션 6 · 강도 6이면 켜지지 않는다', function () {
    var an = analyze({ cond: 6, intensity: 6, minutes: 50, weakness: ['서브'], pain: [] }, { discipline: '단식' });
    eq(an.backhandElbow.on, false, '평소 날은 쉼');
    var html = BM.views.log.render(logState(an, { cond: 6, intensity: 6, minutes: 50, weakness: ['서브'], pain: [] }));
    excludes(html, 'data-backhand-elbow=', '화면에도 카드 없음');
  });

  test('백핸드 엘보: 팔꿈치·손목·전완·어깨 통증이면 언제나 켜지고 pain 단계다', function () {
    ['팔꿈치', '손목', '전완', '어깨'].forEach(function (area) {
      var an = analyze({ cond: 6, intensity: 5, minutes: 50, weakness: ['서브'], pain: [area] }, { discipline: '단식' });
      var e = an.backhandElbow;
      eq(e.on, true, area + ' 통증이면 켜짐');
      eq(e.level, 'pain', area + ' = pain');
      eq(e.guarded, true, area + ' 가드');
      includes(e.guardLine, area, area + ' 이름이 안내에');
      includes(e.rules.join(' '), '백핸드 하이클리어', area + ' 제한 안내');
      includes(e.rules.join(' '), '스매시', area + ' 스매시 제한');
      includes(e.rules.join(' '), '라운드 더 헤드', area + ' 라운드 더 헤드 대체');
      includes(e.rules.join(' '), '드라이브', area + ' 드라이브 대체');
    });
  });

  test('백핸드 엘보: 백핸드·하이클리어 약점 + 강도 8 이상 또는 컨디션 5 이하이면 load로 켜진다', function () {
    var hard = analyze({ cond: 6, intensity: 8, minutes: 50, weakness: ['백핸드'] }, { discipline: '단식' });
    eq(hard.backhandElbow.on, true, '백핸드 약점 + 강도 8 = 켜짐');
    eq(hard.backhandElbow.level, 'load', 'load 단계');
    eq(hard.backhandElbow.guarded, false, '통증이 없으면 가드는 아님');
    includes(hard.backhandElbow.why.join(' '), '강도 8', '이유에 강도');
    var lowCond = analyze({ cond: 5, intensity: 5, minutes: 50, weakness: ['하이클리어'] }, { discipline: '단식' });
    eq(lowCond.backhandElbow.on, true, '하이클리어 약점 + 컨디션 5 = 켜짐');
    includes(lowCond.backhandElbow.why.join(' '), '컨디션 5', '이유에 컨디션');
    var mild = analyze({ cond: 6, intensity: 7, minutes: 50, weakness: ['백핸드'] }, { discipline: '단식' });
    eq(mild.backhandElbow.on, false, '강도 7 · 컨디션 6이면 꺼짐');
    var otherWeak = analyze({ cond: 3, intensity: 9, minutes: 50, weakness: ['서브'] }, { discipline: '단식' });
    eq(otherWeak.backhandElbow.on, false, '관련 약점이 없으면 꺼짐');
  });

  test('백핸드 엘보: 리버스 손목컬·전완 스트레칭 루틴과 대체 안내가 들어 있다', function () {
    var an = analyze({ cond: 5, intensity: 6, minutes: 50, pain: ['팔꿈치'] }, { discipline: '단식' });
    var e = an.backhandElbow;
    ok(e.routine.length >= 2, '루틴 2개 이상: ' + e.routine.length);
    var names = e.routine.map(function (r) { return r.name; }).join(' · ');
    includes(names, '리버스 손목컬', '리버스 손목컬');
    includes(names, '전완 스트레칭', '전완 스트레칭');
    var hows = e.routine.map(function (r) { return r.how; }).join(' ');
    includes(hows, '3/10', '통증 기준 3/10');
    includes(e.advice, '라운드 더 헤드', '한 줄 처방에 대체');
    includes(e.advice, '리버스 손목컬', '한 줄 처방에 루틴');
    includes(e.brief, '백핸드 하이클리어·스매시', '요약에 제한');
    includes(e.reason, '외측상과염', '이유에 테니스 엘보');
    includes(e.reason, '극상근', '이유에 회전근개');
  });

  /* =========================================================
   * 3. 직접 호출 시그니처 · 순수 함수
   * ========================================================= */

  test('12-18 16시 직접 호출: BM.ai.driveBackhandGuide(entry, profile) · backhandElbowGuide(entry, profile)', function () {
    var d = AI.driveBackhandGuide(
      { weakness: ['드라이브'], note: '', done: [], cond: 6, intensity: 6, pain: [] },
      { level: 'B조', discipline: '단식' }
    );
    eq(d.on, true, '드라이브·백핸드 켜짐');
    eq(d.tier, 'mid', 'B조 = mid');
    var e = AI.backhandElbowGuide(
      { weakness: [], note: '', done: [], cond: 6, intensity: 6, pain: ['손목'] },
      { level: 'C조', discipline: '단식' }
    );
    eq(e.on, true, '백핸드 엘보 켜짐');
    eq(e.level, 'pain', '손목 통증 = pain');
    var strProfile = AI.driveBackhandGuide({ weakness: ['드라이브'], cond: 6 }, 'A조');
    eq(strProfile.tier, 'high', '급수 문자열 하나도 받는다');
  });

  test('12-18 16시 순수성: 같은 입력이면 같은 결과이고 입력을 바꾸지 않는다', function () {
    var entry = { weakness: ['드라이브', '백핸드'], note: '그립 전환', done: ['드라이브'], cond: 5, intensity: 7, pain: ['팔꿈치'] };
    var profile = { level: 'C조', discipline: '복식' };
    var snapshot = JSON.stringify(entry) + JSON.stringify(profile);
    var d1 = AI.driveBackhandGuide(entry, profile), d2 = AI.driveBackhandGuide(entry, profile);
    var e1 = AI.backhandElbowGuide(entry, profile), e2 = AI.backhandElbowGuide(entry, profile);
    eq(JSON.stringify(entry) + JSON.stringify(profile), snapshot, '입력 그대로');
    eq(JSON.stringify(d1), JSON.stringify(d2), '드라이브·백핸드 같은 결과');
    eq(JSON.stringify(e1), JSON.stringify(e2), '백핸드 엘보 같은 결과');
  });

  /* =========================================================
   * 4. 화면 — 두 카드가 접혀 서고, 제목 숫자와 실제 카드 수가 같다
   * ========================================================= */

  test('12-18 16시 화면: 두 카드가 접혀 서고, 오늘 팔꿈치 통증 날은 맨 앞에 선다', function () {
    var draft = { cond: 5, intensity: 7, minutes: 60, weakness: ['드라이브', '헤어핀'], done: ['드라이브'], pain: ['팔꿈치'], note: '그립 전환' };
    var an = analyze(draft, { discipline: '복식' });
    ok(an.driveBackhand.on && an.backhandElbow.on, '두 카드 모두 켜짐');
    var html = BM.views.log.render(logState(an, draft, { discipline: '복식' }));
    var netAt = html.indexOf('data-net-grip=');
    var drAt = html.indexOf('data-drive-backhand=');
    var elAt = html.indexOf('data-backhand-elbow=');
    /* 2026-12-18 18:00 점검 — 오늘 팔꿈치·어깨 통증 날은 백핸드 엘보 → 드라이브·백핸드가 맨 앞 카드 */
    ok(elAt >= 0 && drAt > elAt, '백핸드 엘보 다음이 드라이브·백핸드');
    ok(netAt >= 0 && elAt < netAt, '오늘 통증 카드가 네트 그립보다 먼저');
    var firstCard = html.match(/data-(?:pause|smash-point|landing|pushoff|serve-return|deception|backhand|split-step|lunge|rotation|net-grip|drive-backhand|backhand-elbow|serve-third-shot|ankle-balance|drop-clear|knee-patellar|smash-defense|hip-groin|hamstring|serve-return-press|elbow-lateral|net-play-transition|wrist-tfcc|drop-shot-disguise|plantar-fascia|doubles-rotation|lumbar-core|gaze-anticipation)=/);
    ok(firstCard && firstCard[0] === 'data-backhand-elbow=', '첫 카드는 백핸드 엘보: ' + (firstCard && firstCard[0]));
    includes(html, 'data-fold="drive-backhand"', '드라이브 접기');
    includes(html, 'data-fold="backhand-elbow"', '백핸드 엘보 접기');
    excludes(html, '드라이브 · 백핸드 전환 · 드라이브·백핸드 전환', '카드 제목 중복 없음');
    includes(html, '분절 순서 · 회내→회외 · 약 9분', '드라이브 카드 이름표');
    includes(html, '하이클리어·스매시 제한 · 약 8분', '엘보 카드 이름표');
    includes(html, '오늘 이렇게 — ', '한 줄 처방');
    includes(html, '리버스 손목컬', '루틴 이름이 화면에');
    includes(html, '라운드 더 헤드', '대체 안내가 화면에');
    ok(html.indexOf('undefined') < 0, 'undefined 없음');
    ok(html.indexOf('NaN') < 0, 'NaN 없음');
  });

  test('12-18 16시 화면: 제목의 동작·드릴 수가 실제 카드 수와 같다(새 카드 포함)', function () {
    var draft = { cond: 6, intensity: 6, minutes: 50, weakness: ['헤어핀', '드라이브'], note: '', pain: ['팔꿈치'] };
    var an = analyze(draft, { discipline: '복식' });
    ok(an.driveBackhand.on && an.backhandElbow.on && an.netGrip.on, '카드들 켜짐');
    var html = BM.views.log.render(logState(an, draft, { discipline: '복식' }));
    var sum = detailSummary(html);
    var m = sum.match(/동작·드릴 (\d+)/);
    ok(m, '제목에 동작·드릴 수: ' + sum);
    var cards = (html.match(/<div class="planbox mt8" data-(?:pause|smash-point|landing|pushoff|serve-return|deception|backhand|split-step|lunge|rotation|net-grip|drive-backhand|backhand-elbow|serve-third-shot|ankle-balance|drop-clear|knee-patellar|smash-defense|hip-groin|hamstring|serve-return-press|elbow-lateral|net-play-transition|wrist-tfcc|drop-shot-disguise|plantar-fascia|doubles-rotation|lumbar-core|gaze-anticipation)=/g) || []).length;
    eq(Number(m[1]), cards, '제목 숫자 = 실제 카드 수');
    includes(sum, '팔꿈치 외측', '오늘 통증 카드 이름이 제목에');
    includes(sum, '백핸드 엘보', '오늘 통증 카드 이름이 제목에');
    includes(html, 'data-drive-backhand=', '드라이브·백핸드 카드는 그대로');
    includes(html, 'data-net-grip=', '네트 그립 카드는 그대로');
  });

  test('12-18 16시 화면: 급수·프로필에 따라 카드 본문이 갈린다', function () {
    var lowDraft = { cond: 6, intensity: 6, minutes: 50, weakness: ['드라이브'], note: '', pain: [] };
    var lowAn = analyze(lowDraft, { level: '초심', discipline: '단식' });
    var lowHtml = plain(BM.views.log.render(logState(lowAn, lowDraft, { level: '초심', discipline: '단식' })));
    includes(lowHtml, '엄지 그립 전환', '초심 화면 — 엄지 그립 전환');
    includes(lowHtml, '6구 × 2세트', '초심 화면 — 6구 × 2세트');
    var highDraft = { cond: 6, intensity: 6, minutes: 50, weakness: ['드라이브'], note: '', pain: [] };
    var highAn = analyze(highDraft, { level: '선수부', discipline: '단식' });
    var highHtml = plain(BM.views.log.render(logState(highAn, highDraft, { level: '선수부', discipline: '단식' })));
    includes(highHtml, '좌우 랜덤 드라이브', '선수부 화면 — 좌우 랜덤');
    includes(highHtml, '10구 × 3세트', '선수부 화면 — 10구 × 3세트');
  });

  /* =========================================================
   * 5. 진단(여섯 줄) — 오늘 통증 줄을 밀어내지 않는다
   * ========================================================= */

  test('12-18 16시 진단: 팔꿈치 통증 날은 진단이 여섯 줄 이하이고 첫 줄이 오늘 통증이다', function () {
    var an = analyze({
      cond: 5, intensity: 8, minutes: 70, done: ['스매시'], pain: ['팔꿈치'], weakness: ['드라이브', '백핸드'], note: ''
    }, { discipline: '복식' });
    var labels = an.insights.map(function (i) { return i.label; });
    ok(an.insights.length <= 6, '여섯 줄 이하: ' + an.insights.length);
    ok(labels[0].indexOf('오늘 통증') === 0, '첫 줄은 오늘 통증: ' + labels.join(' | '));
    ok(an.backhandElbow.on, '백핸드 엘보 카드는 켜짐');
    /* 자리가 있는 날엔 진단 줄이 실제로 서고, 여섯 줄이 이미 찬 날엔 카드로 보여 준다 */
    var short = analyze({ cond: 6, intensity: 5, minutes: 40, pain: ['팔꿈치'], weakness: ['서브'] }, { discipline: '단식' });
    var shortLabels = short.insights.map(function (i) { return i.label; });
    ok(short.insights.length <= 6, '짧은 날도 여섯 줄 이하');
    ok(shortLabels.indexOf('백핸드 엘보 · 어깨 보호') >= 0, '짧은 날 진단에 백핸드 엘보 줄: ' + shortLabels.join(' | '));
  });

  test('12-18 16시 진단: 복식 + 약점 드라이브 날에도 여섯 줄을 넘지 않는다', function () {
    var an = analyze({
      cond: 6, intensity: 6, minutes: 60, weakness: ['드라이브'], note: '그립 전환', pain: []
    }, { discipline: '복식' });
    ok(an.insights.length <= 6, '여섯 줄 이하: ' + an.insights.length);
    ok(an.insights.map(function (i) { return i.label; }).indexOf('드라이브 · 백핸드 전환') >= 0,
      '드라이브·백핸드 줄: ' + an.insights.map(function (i) { return i.label; }).join(' | '));
  });

  /* =========================================================
   * 6. 근거 · 안전 · 순수 함수
   * ========================================================= */

  test('12-18 16시 근거: 두 카드의 출처에 논문 DOI와 수치가 적혀 있다', function () {
    var an = analyze({ cond: 6, intensity: 6, minutes: 60, weakness: ['드라이브'], pain: ['팔꿈치'] }, { discipline: '단식' });
    var d = an.driveBackhand, e = an.backhandElbow;
    includes(d.source, '10.14529/hsm200212', 'Phomsoupha 2020 DOI');
    includes(d.source, '10.5103/kjsb.2009.19.1.077', 'Wei 2009 DOI');
    includes(d.source, '10.5763/kjsm.2020.38.1.37', '이건희·임비오 2020 DOI');
    includes(d.sourceShort, '참고 논문', '근거 한 줄');
    eq(d.stats.headPct, 16, 'stats 라켓 헤드 속도 +16%');
    eq(d.stats.angularPct, 70, 'stats 각속도 +70%');
    eq(d.stats.followSec, 0.3, 'stats 팔로우스루 0.3초');
    includes(d.reason, '16%', '본문 근거 수치 16%');
    includes(d.reason, '70%', '본문 근거 수치 70%');
    includes(e.source, '10.5763/kjsm.2020.38.1.37', '이건희·임비오 2020 DOI');
    includes(e.source, '10.54254/2753-8818/2025.au25371', 'Yang 2025 DOI');
    includes(e.sourceShort, '참고 논문', '근거 한 줄');
    eq(e.stats.pValue, 0.046, 'stats p=0.046');
    ok(e.advice.indexOf('p=') < 0, '본문에 p값 없음');
  });

  test('12-18 16시 안전: 새 카드 문구·근거에 실존 선수 이름과 시트 ID가 없다', function () {
    if (!hasNode) return;
    var names = ['김원호', '안세영', '서승재', '박주봉', '김동문', '나경민', '조환비'];
    var src = readRoot('js/ai.js');
    var at = src.indexOf('드라이브 · 백핸드 전환 — 팔뚝 회전');
    var end = src.indexOf('점프 착지 발 각도 — 아킬레스건 부하', at);
    ok(at > 0 && end > at, '새 두 구간 찾음');
    var block = src.slice(at, end);
    names.forEach(function (n) { excludes(block, n, '새 근거에 ' + n + ' 없음'); });
    excludes(block, '1sqxAM6esk', '시트 ID 없음');
    includes(block, 'DRIVE_BACKHAND', '구간이 맞다(드라이브)');
    includes(block, 'BACKHAND_ELBOW', '구간이 맞다(백핸드 엘보)');
    var view = readRoot('js/views/log.js');
    var vAt = view.indexOf('function driveBackhandBlock(');
    var vEnd = view.indexOf('function girdBlock(', vAt);
    ok(vAt > 0 && vEnd > vAt, '카드 화면 구간 찾음');
    var vBlock = view.slice(vAt, vEnd);
    names.forEach(function (n) { excludes(vBlock, n, '카드 화면에 ' + n + ' 없음'); });
    includes(vBlock, 'data-drive-backhand', '드라이브 카드');
    includes(vBlock, 'data-backhand-elbow', '백핸드 엘보 카드');
    var an = analyze({ cond: 5, intensity: 8, minutes: 60, weakness: ['드라이브', '백핸드'], pain: ['팔꿈치'], note: '그립 전환' }, { discipline: '복식' });
    var html = BM.views.log.render(logState(an, { cond: 5, intensity: 8, minutes: 60, weakness: ['드라이브', '백핸드'], pain: ['팔꿈치'], note: '그립 전환' }, { discipline: '복식' }));
    var text = plain(html);
    names.forEach(function (n) { excludes(text, n, '화면에 ' + n + ' 없음'); });
    ['DOI', 'p=', 'p<', '°/s', 'N/cm²'].forEach(function (w) { excludes(text, w, '화면에 ' + w + ' 없음'); });
  });

  test('12-18 16시 보존: 기존 네트 그립·복귀 로테이션 카드는 그대로 동작한다', function () {
    var draft = { cond: 6, intensity: 6, minutes: 60, weakness: ['헤어핀', '풋워크'], note: '', pain: [] };
    var an = analyze(draft, { discipline: '복식' });
    ok(an.netGrip.on, '네트 그립 그대로');
    ok(an.recoveryRotation.on, '복귀·로테이션 그대로');
    eq(an.netGrip.drills.length, 3, '네트 그립 드릴 3개 그대로');
    var html = BM.views.log.render(logState(an, draft, { discipline: '복식' }));
    includes(html, 'data-net-grip=', '네트 그립 카드 그대로');
    includes(html, 'data-rotation=', '복귀·로테이션 카드 그대로');
  });

  /* =========================================================
   * 7. 실브라우저 점검 스크립트 · 버전
   * ========================================================= */

  test('12-18 16시 실브라우저 점검: verify-v1200.py 가 두 카드·320·390·CSP를 담는다', function () {
    if (!hasNode) return;
    ok(exists('test/verify-v1200.py'), '스크립트 있음');
    var py = readRoot('test/verify-v1200.py');
    includes(py, '(390, 844)', '390×844');
    includes(py, '(320, 568)', '320×568');
    includes(py, 'def overlap', '겹침 계산');
    includes(py, 'def overflow', '가로 넘침 계산');
    includes(py, 'data-drive-backhand', '드라이브·백핸드 카드');
    includes(py, 'data-backhand-elbow', '백핸드 엘보 카드');
    includes(py, 'SAMPLES', '시나리오 묶음');
    includes(py, "'drive'", '드라이브 시나리오');
    includes(py, "'elbow'", '팔꿈치 통증 시나리오');
    includes(py, 'save-log', '기존 핵심 버튼(일지 저장)');
    includes(py, 'data-tab=', '기존 핵심 버튼(탭 이동)');
    includes(py, 'securitypolicyviolation', 'CSP 위반 감시');
  });

  test('v1.200 버전: sw · app · push · 3D REV · 스타일 캐시 · TWA · README · 테스트 목록', function () {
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
    eq(twa.appVersionCode, 228, 'TWA 코드(직전 195 + 1)');
    includes(readRoot('README.md'), 'bm-v1.231.0', 'README');
    includes(readRoot('test/run.js'), 'test/ux1218-1600.test.js', '테스트 목록');
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
