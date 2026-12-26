/* ============================================================
 * test/ux1218-1800.test.js — 2026-12-18 18:00 동호인 사용성 점검 3건
 *
 *   ① 팔꿈치 통증 + 드라이브 약점 — AI 요약 태그·진단 상단
 *      · 통증으로 가드된 백핸드 하이클리어는 요약 태그·진단에 올리지 않는다
 *      · 오늘 통증(오늘 통증: 팔꿈치) · 백핸드 엘보·어깨 보호 · 드라이브·백핸드 전환이
 *        요약 태그(상위 3줄)에 먼저 선다. 지난 기록으로 켜진 기만 카드는 밀려난다.
 *      · '자세히 보기' 동작·드릴 카드에서 백핸드 엘보 → 드라이브·백핸드가 맨 앞에 온다
 *   ② 일지 저장 후 '메모 · 영상 선택' 접기 — 저장 성공 시 detailOpen 을 기본(null)으로 되돌리고 닫는다
 *   ③ 운동 시간 미입력 — 부하 점검에 '0배 · 적음' 대신 '시간 미입력' 안내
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
    var d = Object.assign({ date: TODAY, note: '', done: [], weakness: [], pain: [], games: [] }, draft || {});
    return AI.analyze({
      draft: d, records: o.records || [], level: o.level || 'C조',
      discipline: o.discipline || '복식', nick: '나래'
    });
  }
  function logState(an, draft, opts) {
    var o = opts || {};
    return {
      ready: true, mode: 'local',
      me: { key: 'u_1218_me', nick: '나래', level: o.level || 'C조',
        discipline: o.discipline || '복식', theme: { theme: 'th_def' } },
      rows: [],
      data: { records: o.records || [], idx: {}, hearts: { balance: 0 } },
      drafts: { log: Object.assign({ date: TODAY, cond: 6, intensity: null, minutes: null,
        done: [], pain: [], weakness: [], note: '' }, draft || {}) },
      ui: { tab: 'log' },
      analysis: an, stats: {}
    };
  }

  /* 1. 팔꿈치 통증 + 드라이브 — 지난 기록에 클리어 약점이 있어 백핸드 카드가 켜지는 상황 */
  var HISTORY = [
    rec(-3, { weakness: ['클리어'], minutes: null, intensity: 6 }),
    rec(-10, { weakness: ['클리어'], minutes: 60, intensity: 6 }),
    rec(-17, { weakness: ['드라이브'], minutes: 60, intensity: 6 }),
    rec(-24, { minutes: 60, intensity: 6 }),
    rec(-31, { minutes: 60, intensity: 6 }),
    rec(-38, { minutes: 60, intensity: 6 })
  ];
  var DRAFT = { cond: 6, intensity: null, minutes: null, pain: ['팔꿈치'], weakness: ['드라이브'], note: '' };

  test('12-18 18시 진단: 팔꿈치+드라이브 날 요약 태그·상단 진단에 오늘 통증·백핸드 엘보·드라이브가 선다', function () {
    var an = analyze(DRAFT, { records: HISTORY });
    ok(an.backhand.on && an.backhand.guarded, '백핸드 카드는 가드 상태로 켜짐');
    ok(an.backhandElbow.on && an.backhandElbow.level === 'pain', '백핸드 엘보 카드 pain');
    ok(an.driveBackhand.on && an.driveBackhand.guarded, '드라이브·백핸드 카드 가드');
    var labels = an.insights.map(function (i) { return i.label; });
    ok(an.insights.length <= 6, '진단 여섯 줄 이하: ' + an.insights.length);
    ok(labels.indexOf('백핸드 하이클리어') < 0, '가드된 백핸드 하이클리어는 진단에 없음: ' + labels.join(' | '));
    var top3 = labels.slice(0, 3);
    ok(top3[0].indexOf('오늘 통증') === 0, '첫 줄 오늘 통증: ' + labels.join(' | '));
    ok(top3.indexOf('백핸드 엘보 · 어깨 보호') >= 0, '요약 태그에 백핸드 엘보: ' + top3.join(' | '));
    ok(top3.indexOf('드라이브 · 백핸드 전환') >= 0, '요약 태그에 드라이브·백핸드: ' + top3.join(' | '));
    ok(labels.indexOf('기만 — 같은 자세, 다른 타구') < 0, '지난 기록으로 켜진 기만은 상단에서 밀림: ' + labels.join(' | '));
    var html = BM.views.log.render(logState(an, DRAFT, { records: HISTORY }));
    var text = plain(html);
    excludes(text, '0배 · 적음', '시간 미입력 날 0배 · 적음 없음');
    includes(html, 'data-backhand-elbow=', '백핸드 엘보 카드는 자세히 보기 안에 남음');
    includes(html, 'data-backhand-elbow-guard', '백핸드 엘보 가드 표시');
  });

  test('12-18 18시 화면: 오늘 팔꿈치 통증 날은 백핸드 엘보 → 드라이브·백핸드 카드가 동작·드릴 맨 앞', function () {
    var an = analyze(DRAFT, { records: HISTORY });
    var html = BM.views.log.render(logState(an, DRAFT, { records: HISTORY }));
    var elAt = html.indexOf('data-backhand-elbow=');
    var drAt = html.indexOf('data-drive-backhand=');
    var rotAt = html.indexOf('data-rotation=');
    ok(elAt >= 0 && drAt > elAt, '백핸드 엘보 다음이 드라이브·백핸드');
    ok(rotAt >= 0 && drAt < rotAt, '드라이브·백핸드가 다른 카드(복귀·로테이션)보다 먼저');
    var firstCard = html.match(/data-(?:pause|smash-point|landing|pushoff|serve-return|deception|backhand|split-step|lunge|rotation|net-grip|drive-backhand|backhand-elbow|serve-third-shot|ankle-balance|drop-clear|knee-patellar|smash-defense|hip-groin|hamstring|serve-return-press|elbow-lateral|net-play-transition|wrist-tfcc|drop-shot-disguise|plantar-fascia|doubles-rotation|lumbar-core|gaze-anticipation)=/);
    ok(firstCard && firstCard[0] === 'data-backhand-elbow=', '첫 카드는 백핸드 엘보: ' + (firstCard && firstCard[0]));
  });

  test('12-18 18시 보존: 통증 없는 클리어 약점 날은 백핸드 하이클리어 진단이 그대로 남는다', function () {
    var an = analyze({ cond: 6, intensity: 6, minutes: 60, weakness: ['클리어'], pain: [], note: '' });
    ok(an.backhand.on && !an.backhand.guarded, '가드 아님');
    ok(an.insights.map(function (i) { return i.label; }).indexOf('백핸드 하이클리어') >= 0,
      '진단에 백핸드 하이클리어: ' + an.insights.map(function (i) { return i.label; }).join(' | '));
  });

  /* 2. 저장 후 메모·영상 접기 — 화면 배선 */
  test('12-18 18시 저장 후 접기: 저장 성공을 돌려받아 detailOpen 을 되돌리고 접는다', function () {
    if (!hasNode) return;
    var view = readRoot('js/views/log.js');
    includes(view, 'var saveRes = ctx.saveLog(', '저장 결과를 받는다');
    includes(view, 'if (saveRes && saveRes.ok)', '저장 성공일 때만');
    includes(view, 'detailOpen = null;', 'detailOpen 기본 상태로');
    includes(view, 'if (savedFold) savedFold.open = false;', '접기 닫음');
    includes(view, 'data-fold="detail"', '메모·영상 접기 그대로');
    var app = readRoot('app.js');
    var at = app.indexOf('function saveLogWithFeedback(');
    var seg = app.slice(at, app.indexOf('/* ---------- 저장소 고르기', at));
    includes(seg, 'return res;', 'saveLogWithFeedback 이 결과를 돌려준다');
    includes(seg, 'if (!btn) return store.actions.saveLog();', '버튼 없이 불러도 결과를 돌려준다');
  });

  /* 3. 운동 시간 미입력 — 부하 점검 */
  test('12-18 18시 부하 점검: 운동 시간이 비어 있으면 0배·적음 대신 시간 미입력으로 안내한다', function () {
    var an = analyze(DRAFT, { records: HISTORY });
    eq(an.load.zone, 'missing', 'zone = missing');
    eq(an.load.ratio, 0, '비율은 0 그대로(숫자)');
    ok(an.load.tips.length === 0, '적음 안내 문구 없음');
    var html = BM.views.log.render(logState(an, DRAFT, { records: HISTORY }));
    var text = plain(html);
    includes(text, '부하 점검', '부하 점검 제목');
    includes(text, '시간 미입력', '시간 미입력 표시');
    includes(text, '운동 시간(분)을 적으면', '운동 시간을 적으면 계산한다는 안내');
    excludes(text, '0배 · 적음', '0배 · 적음 없음');
    excludes(text, '10% 이내로만 올리세요', '적음 조언 없음');
  });

  test('12-18 18시 부하 점검: 운동 시간이 있으면 예전처럼 배율·구간을 계산한다', function () {
    var an = analyze({ cond: 6, intensity: 6, minutes: 60, pain: ['팔꿈치'], weakness: ['드라이브'], note: '' }, { records: HISTORY });
    eq(an.load.zone, 'ok', '시간이 있으면 ok 구간: ' + an.load.zone + ' / ' + an.load.ratio);
    ok(an.load.tips.length >= 1, '구간 조언 있음');
    excludes(JSON.stringify(an), 'NaN', 'NaN 없음');
  });

  test('12-18 18시 부하 점검: 최근 기록도 없고 일지도 비었으면 예전처럼 0배·적음으로 둔다', function () {
    var past = [rec(-10, { minutes: 60 }), rec(-17, { minutes: 60 }), rec(-24, { minutes: 60 }), rec(-31, { minutes: 60 })];
    var an = AI.analyze({
      draft: { date: TODAY, cond: null, intensity: null, minutes: null, done: [], pain: [], weakness: [], note: '', games: [{ a: '', b: '' }] },
      records: past, level: 'C조', discipline: '복식'
    });
    eq(an.load.zone, 'low', '기록이 없으면 적음(0배)');
  });

  test('12-18 18시 배선: 12/18 저녁 점검 시험이 실행 목록에 있다', function () {
    if (!hasNode) return;
    includes(readRoot('test/run.js'), 'test/ux1218-1800.test.js', '실행 목록');
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
