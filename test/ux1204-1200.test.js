/* ============================================================
 * test/ux1204-1200.test.js — 12-04 12:00 사용성 점검 3건 (로컬 미리보기)
 *
 *   1) MY → 알림 · 편지지 — 네 줄이 연달아 늘어나고 "브라우저 알림이 차단되어 있어요"가
 *      두 번 겹치며, 새 메시지 알림은 켬인데 '실시간 알림 (앱 켜짐)'은 꺼짐으로 보이던 문제
 *   2) MY → 데이터 · 자동 저장 — JSON 내보내기만 있고 복원이 없던 문제,
 *      체험 모드에서 "기록은 저장되는 대로 서버에 올라갑니다"가 뜨던 문제
 *   3) 내 커스텀 라켓 — '📸 내 라켓 자랑하기'와 '공유 카드로 만들기'가 나란히 있어
 *      무엇이 다른지 한눈에 안 들어오던 문제
 *
 * 실행: node test/run.js
 * ============================================================ */
(function (root) {
  'use strict';
  var BM = root.BM;
  var U = BM.util, D = BM.domain;
  var t = BM.test, test = t.test, eq = t.eq, ok = t.ok, includes = t.includes, excludes = t.excludes;
  var MY = BM.views.my, RC = BM.racketcustom;
  var ME = BM.seed.ME;

  var hasNode = false;
  try { hasNode = typeof require === 'function' && typeof root.__REPO_ROOT__ === 'string'; } catch (e) { hasNode = false; }

  function readRoot(file) {
    var fs = require('fs'), path = require('path');
    return fs.readFileSync(path.join(root.__REPO_ROOT__, file), 'utf8');
  }

  function stateOf(patch) {
    var st = {
      mode: 'supabase', me: { key: ME, nick: '나래' }, prefs: {}, realtime: 'live',
      lastSync: '2026-12-04 12:00:00', syncState: 'idle', queue: [],
      data: { isAdmin: false, blocks: [] }
    };
    Object.keys(patch || {}).forEach(function (k) { st[k] = patch[k]; });
    return st;
  }

  /* 브라우저 알림 권한을 바꿔 가며 화면을 그립니다(테스트 뒤 되돌림) */
  function withPerm(perm, fn) {
    var had = Object.prototype.hasOwnProperty.call(root, 'Notification');
    var orig = root.Notification;
    root.Notification = { permission: perm };
    try { return fn(); } finally {
      if (had) root.Notification = orig; else { try { delete root.Notification; } catch (e) { root.Notification = undefined; } }
    }
  }

  function countOf(text, needle) {
    return String(text).split(needle).length - 1;
  }

  var KEYS = ['bm_rows_v1', 'bm_queue_v1', 'bm_dedupe_v1', 'bm_cache_v1', 'bm_seen_v1',
    'bm_me_v1', 'bm_mode_v1', 'bm_draft_v1'];

  function freshStore() {
    KEYS.forEach(function (k) { U.storage.removeItem(k); });
    U.writeJSON('bm_rows_v1', BM.fixtures.demo());
    var api = BM.api.createLocal({ latency: 0 });
    var store = BM.store.createStore({ api: api });
    return store.actions.init().then(function () { return store; });
  }

  /* =========================================================
   * 1. 알림 · 편지지 — 중복 문구 · 상태 표기
   * ========================================================= */

  test('ux1204-1200 알림: 차단 안내는 한 번만 나온다', function () {
    var panel = withPerm('denied', function () { return MY.alarmPanel(stateOf()); });
    eq(countOf(panel, '브라우저 알림이 차단되어 있어요'), 1, '겹쳐 나오지 않음');
    includes(panel, 'data-notify-perm="denied"', '권한 줄 한 곳');
    includes(panel, '지금 알림 받는 중', '맨 위 한 줄 요약');
  });

  test('ux1204-1200 알림: 새 메시지 알림이 켜져 있어도 브라우저 알림을 받는 것처럼 말하지 않는다', function () {
    var panel = withPerm('denied', function () {
      return MY.alarmPanel(stateOf({ prefs: { notify: true, push: false } }));
    });
    includes(panel, '앱 안 배너 · 짧은 진동', '요약에 실제로 오는 길');
    excludes(panel, '앱 안 배너 · 짧은 진동 · 브라우저 알림', '막혔는데 브라우저 알림을 약속하지 않음');
    includes(panel, '지금은 앱을 열어 둔 동안만 알려 드려요', '지금 상태를 한 줄로');
    includes(panel, 'data-act="toggle-notify"', '새 메시지 알림 스위치는 켜진 그대로');
  });

  test('ux1204-1200 알림: 끄면 요약과 스위치가 함께 꺼짐으로 맞는다', function () {
    var panel = withPerm('granted', function () {
      return MY.alarmPanel(stateOf({ prefs: { notify: false } }));
    });
    includes(panel, '지금 알림 꺼짐', '요약');
    includes(panel, '받는 알림 없음', '오는 길 없음');
    includes(panel, 'data-act="toggle-notify"', '새 메시지 알림 스위치');
    includes(panel, 'aria-label="새 메시지 알림 켜기"', '스위치가 꺼짐으로 서 있음');
    includes(panel, 'data-notify-perm="granted"', '브라우저 허용 상태는 그대로 알려 줌');
  });

  test('ux1204-1200 알림: 스위치·버튼 세 줄은 그대로다', function () {
    var panel = withPerm('default', function () { return MY.alarmPanel(stateOf({ prefs: {} })); });
    ['toggle-notify', 'toggle-push', 'toggle-letter', 'allow-notify'].forEach(function (act) {
      includes(panel, 'data-act="' + act + '"', act + ' 유지');
    });
    includes(panel, '실시간 푸시 알림', '푸시 스위치 이름');
    includes(panel, 'data-push-status', '푸시 상태 표시');
    includes(panel, '브라우저 알림', '브라우저 권한 줄');
    includes(panel, '편지지 형식 사용', '편지지 설정');
    includes(panel, '이 기기에만 저장돼요', '저장 위치 안내');
  });

  test('ux1204-1200 알림: 접힌 제목 요약에도 브라우저 차단이 드러난다', function () {
    var denied = withPerm('denied', function () { return MY.alarmSummary(stateOf({ prefs: { notify: true } })); });
    includes(denied, '브라우저 차단', '차단 이유를 제목에서 한눈에');
    var granted = withPerm('granted', function () { return MY.alarmSummary(stateOf({ prefs: { notify: true } })); });
    excludes(granted, '브라우저 차단', '허용이면 붙지 않음');
    includes(granted, '알림 켬', '기존 요약 유지');
  });

  /* =========================================================
   * 2. 데이터 · 자동 저장 — JSON 복원 · 체험 모드 문구
   * ========================================================= */

  test('ux1204-1200 데이터: JSON 가져오기(복원)가 내보내기와 같은 자리에 있다', function () {
    var html = MY.dataPanel(stateOf());
    var fold = html.indexOf('data-adv="sheets"');
    var imp = html.indexOf('data-act="import"');
    ok(fold > -1, '고급 접기');
    ok(imp > fold, '복원 버튼은 고급 접기 안');
    includes(html, 'JSON 가져오기(복원)', '버튼 글자');
    includes(html, 'data-act="export"', '내보내기 그대로');
    includes(html, '같은 기록은 두 번 들어가지 않아요', '중복 안내');
  });

  test('ux1204-1200 데이터: 체험 모드에서는 서버로 올라간다고 하지 않는다', function () {
    var guest = MY.dataPanel(stateOf({ mode: 'local' }));
    includes(guest, '이 기기에만 저장돼요', '기기 저장 안내로 통일');
    excludes(guest, '서버에 올라갑니다', '체험 모드에 서버 안내 없음');
    var live = MY.dataPanel(stateOf({ mode: 'supabase' }));
    includes(live, '서버에 올라갑니다', '서버 모드 문구는 그대로');
  });

  test('ux1204-1200 복원: 내보낸 JSON을 검사해 쓸 수 있는 행만 골라 낸다', function () {
    var rows = [D.toRow({ id: 'r1', type: '기록', date: '2026-12-04', nick: '나래' })];
    var good = JSON.stringify({ exportedAt: '2026-12-04 12:00:00', columns: D.COLS, rows: rows });
    var res = MY.parseBackup(good);
    ok(res.ok, '내보내기 형식 통과');
    eq(res.count, 1, '건수');
    eq(res.exportedAt, '2026-12-04 12:00:00', '내보낸 시각');
    includes(res.question, '기록 1건', '확인 문구에 건수');
    includes(res.question, '두 번 들어가지 않아요', '안전 안내');

    eq(MY.parseBackup('{').ok, false, '깨진 JSON은 거절');
    eq(MY.parseBackup('{"hello":1}').ok, false, '백업 형식이 아니면 거절');
    eq(MY.parseBackup('[]').ok, false, '빈 목록은 거절');
    eq(MY.parseBackup('null').ok, false, 'null 거절');

    /* rows 배열만 있는 파일도 받고, 형식이 다른 줄은 건너뜁니다 */
    var mixed = JSON.stringify({ rows: rows.concat([[''], { a: 1 }, 'nope']) });
    var r2 = MY.parseBackup(mixed);
    ok(r2.ok, '쓸 수 있는 행이 하나라도 있으면 통과');
    eq(r2.count, 1, '정상 행만');
    eq(r2.bad, 3, '형식이 다른 줄은 건너뜀');
    includes(r2.question, '건너뜀', '건너뛴 건수 안내');
  });

  test('ux1204-1200 복원: 같은 ID는 두 번 들어가지 않고 새 기록만 더한다', function () {
    if (!hasNode) return;
    return freshStore().then(function (store) {
      var before = store.state.rows.length;
      var cells = D.toRow({ id: 'imp_1', type: '기록', date: '2026-12-04', nick: '나래', userKey: store.state.me.key, cond: 7 });
      var dup = store.state.rows[0].slice(0);
      var out = store.actions.importRows([cells, dup]);
      eq(out.ok, true, '성공');
      eq(out.added, 1, '새 행 1건');
      eq(out.skipped, 1, '이미 있는 ID 1건');
      eq(store.state.rows.length, before + 1, '한 줄만 늘어남');
      return store.flush().then(function () {
        var saved = U.readJSON('bm_rows_v1', []);
        var mine = saved.filter(function (r) { return String(r[0]) === 'imp_1'; });
        eq(mine.length, 1, '기기에도 한 번만 저장');
        eq(store.actions.importRows([]).added, 0, '빈 배열은 아무 일도 없음');
      });
    });
  });

  /* =========================================================
   * 3. 내 커스텀 라켓 — 공유 버튼 두 가지 구분
   * ========================================================= */

  test('ux1204-1200 라켓: 자랑 카드와 공유 카드가 목적·담기는 것으로 갈린다', function () {
    var html = RC.bragHtml();
    includes(html, 'data-rk-brag="1"', '자랑 카드 버튼');
    includes(html, 'data-rk-share="1"', '공유 카드 버튼');
    includes(html, '3D 라켓만 저장', '첫 버튼 목적');
    includes(html, '기록 + 라켓 공유 카드', '둘째 버튼 목적');
    includes(html, '기록은 빠져요', '첫 버튼에 무엇이 없는지');
    includes(html, '친구 코드까지', '둘째 버튼에 무엇이 더 담기는지');
    ok(html.indexOf('3D 라켓만 저장') < html.indexOf('기록 + 라켓 공유 카드'), '3D 전용이 위');
    /* 두 버튼 모두 인스타로 저장된다는 공통 안내는 한 줄 */
    includes(html, 'rkbrag__hint', '아래 공통 안내');
  });

  test('ux1204-1200 라켓: 두 버튼 모양이 서로 다르게 그려진다(스타일 배선)', function () {
    var css = readRoot('styles.css');
    includes(css, '.rkbrag__lbl', '제목 줄 스타일');
    includes(css, '.rkbrag__sub', '설명 줄 스타일');
    includes(css, '.rkbrag__share { margin-top: 0; }', '두 버튼 사이 간격은 grid 가 맡는다');
    includes(css, '.nnow__v', '알림 요약 스타일');
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
