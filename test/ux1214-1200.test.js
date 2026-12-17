/* ============================================================
 * test/ux1214-1200.test.js — 12-14 12:00 동호인 사용성 점검 3건 (로컬 미리보기)
 *
 *   ① 체육관 지도 '지도 안 게스트 모집' → 모집 글 쓰기에 '모집 급수' 칩이 없어
 *      지도에서 초심·C조 같은 조건을 적을 수 없었습니다.
 *      → 커뮤니티 › 게스트 모집과 같은 칩(무관·초심·D조·C조·B조 이상)을 원터치로,
 *        고른 급수는 모집 카드에도 '급수 C조'로 보입니다.
 *   ② 체육관 지도 목록 [전국 120곳 모두 보기] — aria-pressed 가 거꾸로였습니다.
 *      처음 5km만 보일 때 true, 눌러서 전국을 펼친 뒤 false.
 *      → 접힌 상태(전국 모두 보기) = false, 펼친 상태(반경 5km 이내만 보기) = true.
 *   ③ MY › 알림 · 편지지 — 브라우저 알림이 차단되면 같은 '폰 설정 > 사이트 설정'
 *      안내가 위(브라우저 알림)·아래(백그라운드 푸시) 두 번 나오고,
 *      요약·스위치·안내·'알림이 오는 길' 두 장 카드가 네 단으로 겹쳤습니다.
 *      → 세 길(새 메시지 알림 · 브라우저 알림 · 실시간 푸시 알림)을 스위치 목록
 *        한 줄씩으로 모으고, 차단 안내는 한 줄에서만 말합니다.
 *
 * 실행: node test/run.js
 * ============================================================ */
(function (root) {
  'use strict';
  var BM = root.BM;
  var D = BM.domain;
  var t = BM.test, test = t.test, eq = t.eq, ok = t.ok, includes = t.includes, excludes = t.excludes;
  var MY = BM.views.my;
  var ME = BM.seed.ME;

  var hasNode = false;
  try { hasNode = typeof require === 'function' && typeof root.__REPO_ROOT__ === 'string'; } catch (e) { hasNode = false; }

  function readRoot(file) {
    var fs = require('fs'), path = require('path');
    return fs.readFileSync(path.join(root.__REPO_ROOT__, file), 'utf8');
  }

  function countOf(text, needle) {
    return String(text).split(needle).length - 1;
  }

  /* =========================================================
   * ① 지도 안 게스트 모집 — 모집 급수 칩
   * ========================================================= */

  function recruitForm(draft) {
    return BM.views.gyms.render({ scope: 'guest', recruitOpen: true, draft: draft || null });
  }

  test('ux1214-1200 지도 모집: 모집 글 쓰기에 급수 칩이 있다 (커뮤니티와 같은 6개)', function () {
    var html = recruitForm();
    includes(html, 'data-gymrecform', '모집 글 쓰기 폼');
    includes(html, 'data-gymrec-level', '급수 칩 줄');
    includes(html, "<p class=\"rform__lab\">" + D.MEET.levelLabel + '</p>', '칩 이름은 모집 급수');
    eq(countOf(html, 'data-gymrec-levelval='), D.MEET.levelChips.length + D.MEET.levelRanges.length, '커뮤니티와 같은 칩 수(단일 + 범위)');
    D.MEET.levelChips.forEach(function (lv) {
      includes(html, '>' + lv + '</button>', '칩 ' + lv);
    });
    includes(html, 'data-gymrec-levelval="C조"', 'C조 칩');
    eq(countOf(html, 'data-gymrec-levelval="C조" aria-pressed="true"'), 0, '처음에는 아무것도 안 켜짐');
  });

  test('ux1214-1200 지도 모집: 고른 급수만 켜진다 (무관은 빈 값)', function () {
    var html = recruitForm({ place: '', when: '', cap: '', fee: '', level: 'C조' });
    eq(countOf(html, 'data-gymrec-levelval="C조" aria-pressed="true"'), 1, 'C조만 켜짐');
    eq(countOf(html, 'data-gymrec-levelval="초심" aria-pressed="true"'), 0, '다른 칩은 꺼짐');
    includes(html, 'data-gymrec-levelval="" aria-pressed="false"', '무관은 빈 값으로 꺼져 있음');
    /* 커뮤니티와 같은 규칙 — 아무것도 안 고르면 '무관'이 켜진 기본값입니다 */
    var none = recruitForm({ place: '', when: '', cap: '', fee: '', level: '' });
    eq(countOf(none, 'data-gymrec-levelval="" aria-pressed="true"'), 1, '무관 칩이 기본으로 켜짐');
    eq(countOf(none, 'data-gymrec-levelval="C조" aria-pressed="true"'), 0, '급수를 고르면 무관은 꺼짐');
  });

  test('ux1214-1200 지도 모집: 올린 급수가 모집 카드에도 보인다', function () {
    var post = {
      id: 'ux1214-post', userKey: 'other', nick: '동호인', createdAt: '2026-12-14 12:00:00', text: '',
      meet: { when: '오늘 20:30', place: '', cap: '4', fee: '', level: 'C조' }
    };
    var html = BM.views.gyms.render({ scope: 'guest', posts: [post], farOpen: true });
    includes(html, 'data-gym-recruit-card="ux1214-post"', '모집 카드');
    includes(html, '급수 C조', '카드에 급수 한 줄');
    includes(html, '>오늘 20:30<', '일시는 그대로');
    eq(countOf(html, '급수 C조'), 1, '급수는 한 번만');
  });

  test('ux1214-1200 지도 모집: 칩을 누르면 한 개만 켜지고 같은 칩을 다시 누르면 풀린다', function () {
    if (!hasNode) return;
    var src = readRoot('js/views/gyms.js');
    includes(src, "closest('[data-gymrec-levelval]')", '칩 클릭 배선');
    includes(src, "model.draft.level = (String(model.draft.level || '') === lv) ? '' : lv;", '다시 누르면 풀림');
    includes(src, "aria-pressed', on ? 'true' : 'false'", 'aria-pressed 도 함께');
    includes(src, 'level: String(d.level || \'\').trim()', '올릴 때 meet.level 로');
    includes(src, 'D.MEET.levelChips', '커뮤니티와 같은 목록');
  });

  /* =========================================================
   * ② 목록 범위 토글 aria-pressed
   * ========================================================= */

  function resetHome() { if (BM.nearby && BM.nearby.resetHome) BM.nearby.resetHome('demo_me'); }

  test('ux1214-1200 지도 토글: 처음(반경 5km만)에는 aria-pressed=false', function () {
    resetHome();
    var html = BM.views.gyms.render({ scope: 'demo_me' });
    eq(countOf(html, 'data-gym-radius'), 1, '토글 하나');
    includes(html, 'data-gym-radius aria-pressed="false"', '접힌 상태는 false');
    includes(html, '전국 ' + BM.gyms.count() + '곳 모두 보기', '누르면 펼쳐진다고 적힌다');
    eq(countOf(html, 'data-gym-radius aria-pressed="true"'), 0, '처음부터 눌린 상태로 보이지 않음');
  });

  test('ux1214-1200 지도 토글: 전국을 펼치면 aria-pressed=true', function () {
    resetHome();
    var html = BM.views.gyms.render({ scope: 'demo_me', radiusAll: true });
    eq(countOf(html, 'data-gym-radius'), 1, '토글 하나');
    includes(html, 'data-gym-radius aria-pressed="true"', '펼친 상태는 true');
    includes(html, '반경 5km 이내만 보기', '누르면 좁힌다고 적힌다');
    eq(countOf(html, 'data-gym-radius aria-pressed="false"'), 0, '펼쳤는데 false 로 남지 않음');
  });

  /* =========================================================
   * ③ MY › 알림 · 편지지 — 안내 한 번 · 네 단 정리
   * ========================================================= */

  function stateOf(patch) {
    var st = {
      mode: 'supabase', me: { key: ME, nick: '나래' }, prefs: {}, realtime: 'live',
      lastSync: '2026-12-14 12:00:00', syncState: 'idle', queue: [],
      data: { isAdmin: false, blocks: [] }
    };
    Object.keys(patch || {}).forEach(function (k) { st[k] = patch[k]; });
    return st;
  }

  function withPerm(perm, fn) {
    var had = Object.prototype.hasOwnProperty.call(root, 'Notification');
    var orig = root.Notification;
    root.Notification = { permission: perm };
    try { return fn(); } finally {
      if (had) root.Notification = orig; else { try { delete root.Notification; } catch (e) { root.Notification = undefined; } }
    }
  }

  test('ux1214-1200 알림: 차단 안내(폰 설정 > 사이트 설정)는 한 번만 나온다', function () {
    var panel = withPerm('denied', function () { return MY.alarmPanel(stateOf({ prefs: { notify: true } })); });
    eq(countOf(panel, '폰 설정 &gt; 사이트 설정'), 1, '사이트 설정 안내는 한 줄에서만');
    eq(countOf(panel, '폰 설정'), 1, '폰 설정이라는 말도 한 번');
    eq(countOf(panel, '브라우저 알림이 차단되어 있어요'), 1, '차단 문구도 한 번');
    includes(panel, 'data-notify-perm="denied"', '브라우저 권한 줄은 그대로');
  });

  test('ux1214-1200 알림: 네 단으로 겹치지 않고 스위치 목록 한 줄씩이다', function () {
    var panel = withPerm('denied', function () { return MY.alarmPanel(stateOf({ prefs: { notify: true } })); });
    excludes(panel, 'data-push-steps', '두 장짜리 "알림이 오는 길" 카드 없음');
    excludes(panel, 'pushsteps', '"알림이 오는 길" 묶음 없음');
    excludes(panel, '실시간 알림 (앱 켜짐)', '앱 켜짐 카드 없음');
    excludes(panel, '백그라운드 푸시 (앱 닫힘)', '앱 닫힘 카드 없음');
    eq(countOf(panel, 'class="prefrow"'), 2, '스위치 줄 두 개(새 메시지·편지지)');
    eq(countOf(panel, 'class="prefrow prefrow--push"'), 1, '실시간 푸시 줄 하나');
    eq(countOf(panel, 'class="prefrow prefrow--perm"'), 1, '브라우저 알림 줄 하나');
    eq(countOf(panel, '<div class="nnow'), 1, '맨 위 요약 하나');
    /* 순서: 요약 → 새 메시지 알림 → 브라우저 알림 → 실시간 푸시 알림 → 편지지 */
    var order = ['data-alarm-now', 'data-pref-row="notify"', 'data-notify-perm=', 'data-pref-row="push"', 'data-pref-row="letter"'];
    var at = order.map(function (k) { return panel.indexOf(k); });
    ok(at.every(function (v) { return v >= 0; }), '다섯 자리가 모두 있다');
    ok(at.join(',') === at.slice().sort(function (a, b) { return a - b; }).join(','), '위에서 아래로 앱 켜짐 → 브라우저 → 앱 닫힘 순서');
  });

  test('ux1214-1200 알림: 차단 상태는 스위치 이름과 무관하게 한 줄로 읽힌다', function () {
    var panel = withPerm('denied', function () { return MY.alarmPanel(stateOf({ prefs: { notify: true } })); });
    includes(panel, '지금 알림 받는 중', '요약은 켜짐');
    includes(panel, '앱 안 배너 · 짧은 진동', '지금 오는 길');
    includes(panel, '지금은 앱을 열어 둔 동안만 알려 드려요', '왜 앱 안에서만인지');
    includes(panel, 'data-notify-perm-state>차단됨', '브라우저 줄의 상태 칩');
    includes(panel, 'data-push-status>앱 설치 전', '앱 닫힘 줄은 모자란 것만');
    eq(countOf(panel, '>차단됨<'), 1, '차단됨은 한 번(브라우저 줄의 상태 칩)만');
    eq(countOf(panel, 'data-notify-perm-state>차단됨'), 1, '브라우저 차단 한 번');
  });

  test('ux1214-1200 알림: 허용·미설정 상태에서는 그 줄이 다르게 말한다', function () {
    var granted = withPerm('granted', function () { return MY.alarmPanel(stateOf({ prefs: {} })); });
    includes(granted, 'data-notify-perm="granted"', '허용 상태');
    includes(granted, 'data-notify-perm-state>허용됨', '허용됨 칩');
    excludes(granted, '폰 설정', '허용이면 사이트 설정 안내 없음');

    var ask = withPerm('default', function () { return MY.alarmPanel(stateOf({ prefs: {} })); });
    includes(ask, 'data-notify-perm="default"', '미설정 상태');
    includes(ask, 'data-act="allow-notify"', '허용 단추');
    includes(ask, '허용하기', '단추 이름');
    eq(countOf(ask, 'data-act="allow-notify"'), 1, '허용 단추는 하나');
  });

  test('ux1214-1200 알림: 접힌 제목 요약·저장 위치 안내는 그대로', function () {
    var denied = withPerm('denied', function () { return MY.alarmSummary(stateOf({ prefs: { notify: true } })); });
    includes(denied, '브라우저 차단', '요약에 차단 이유');
    var panel = withPerm('denied', function () { return MY.alarmPanel(stateOf({})); });
    includes(panel, '이 기기에만 저장돼요', '저장 위치 안내');
    includes(panel, 'data-act="toggle-push"', '푸시 스위치');
    includes(panel, 'data-act="toggle-letter"', '편지지 스위치');
  });

  test('ux1214-1200 알림: 스타일도 한 목록에 맞게 정리됐다', function () {
    if (!hasNode) return;
    var css = readRoot('styles.css');
    includes(css, '.prefrow--perm', '브라우저 권한 줄');
    excludes(css, '.pushsteps', '옛 두 장 카드 스타일은 걷어냄');
    excludes(css, '.pushstep {', '옛 카드 스타일은 걷어냄');
    includes(css, '.pushstatus--denied', '상태 칩은 그대로');
    includes(css, '.nnow', '맨 위 요약은 그대로');
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
