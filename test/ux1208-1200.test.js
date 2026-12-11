/* ============================================================
 * test/ux1208-1200.test.js — 12-08 12:00 동호인 사용성 점검 3건 (로컬 미리보기)
 *
 *   1) MY › 내 커스텀 라켓: 미해금 파츠 버튼이 "하트 2개로 열기"로만 적혀 있어
 *      '눌러서 3D에 먼저 대보는지 / 누르면 바로 하트가 빠지는지' 망설여졌습니다.
 *      → 잠긴 칸은 '미리보기 ❤ 2'로 적고, 첫 탭은 3D에만 얹어 보는 미리보기
 *        (저장·해금·하트 차감 없음)로 동작합니다. 실제 해금은 칸을 한 번 더 누르거나
 *        미리보기 줄의 [❤N개로 열기]로만 일어납니다 — 기존 하트 해금 로직은 그대로.
 *   2) 같은 시트: 3D 라켓 아래 '3D 라켓만 저장'·'기록 + 라켓 공유 카드'·'3D 랠리 치기'가
 *      세로로 큰 버튼 세 개를 차지해 파츠 탭·목록이 화면 아래로 밀렸습니다.
 *      → 저장/공유는 두 칸으로 나란히, 게임은 한 줄 컴팩트로 (파츠 고르는 자리를 위로).
 *   3) 체육관 지도 '예시' 배지가 "망원동예시"·"동네 동호인예시"처럼 앞 단어에 붙어 보였고,
 *      '새 메시지 없음'인데도 헤더 채팅 버튼의 aria-label 은 '안 읽은 메시지'로 남았습니다.
 *      → 마크업 공백 + 여백으로 띄우고, 헤더 라벨을 지금 숫자에 맞춰 함께 바꿉니다.
 *
 * 실행: node test/run.js
 * ============================================================ */
(function (root) {
  'use strict';
  var BM = root.BM;
  var U = BM.util;
  var t = BM.test, test = t.test, eq = t.eq, ok = t.ok, includes = t.includes, excludes = t.excludes;
  var RC = BM.racketcustom;

  var hasNode = false;
  try { hasNode = typeof require === 'function' && typeof root.__REPO_ROOT__ === 'string'; } catch (e) { hasNode = false; }

  function readRoot(file) {
    var fs = require('fs'), path = require('path');
    return fs.readFileSync(path.join(root.__REPO_ROOT__, file), 'utf8');
  }

  var ME = 'demo_me';

  /* 무료 프레임 + 하트 10개 — 12:00 점검이 본 그 상태 */
  function stateOf(patch) {
    var st = {
      ready: true, mode: 'local',
      me: { key: ME, nick: '조환비', level: 'C조', region: '서울', club: '나래울',
        theme: { theme: 'th_def', gear: { custom: { frame: 'matte', unlocked: [] } } } },
      rows: [], drafts: {}, ui: { tab: 'my' }, hearts: { balance: 10 },
      data: { isAdmin: false, hearts: { balance: 10 }, blocks: [] }
    };
    Object.keys(patch || {}).forEach(function (k) { st[k] = patch[k]; });
    return st;
  }

  function groupOf(html, slot) {
    var at = html.indexOf('data-rk-group="' + slot + '"');
    if (at < 0) return '';
    var end = html.indexOf('data-rk-group="', at + 20);
    return html.slice(at, end < 0 ? undefined : end);
  }

  var CARBON = '프레임 스텔스 카본';   /* 잠긴 레어 프레임 · 하트 2개 */

  /* =========================================================
   * ① 잠긴 파츠: 미리보기 vs 하트 차감을 칸 안에서 구분
   * ========================================================= */

  test('12-08 12:00 ① 잠긴 파츠 칸: 하트 값보다 "미리보기"를 먼저 적는다', function () {
    var html = RC.sheetBody(stateOf());
    var frame = groupOf(html, 'frame');
    includes(frame, CARBON, '잠긴 프레임 칸이 그려졌다');
    includes(frame, '<i class="rkpart__pv">미리보기</i> ❤ 2', '칸 안에서 미리보기임을 밝힌다');
    excludes(frame, '>❤ 2</span>', '가격만 덩그러니 남지 않는다');
    includes(frame, '미리보기 (하트는 그대로) · ❤2개로 열기', '읽어 주는 이름도 미리보기부터');
    excludes(frame, '· 하트 2개로 열기', '누르면 바로 차감되는 것처럼 읽히지 않는다');
    /* '미리보기' 글자는 가격(분홍)과 다른 색으로 두어 한 덩어리로 읽히지 않게 */
    if (!hasNode) return;
    var css = readRoot('styles.css');
    includes(css, '.rkpart__pv { font-style: normal; font-weight: 700; color: var(--muted); }', '미리보기 라벨 스타일');
  });

  test('12-08 12:00 ① 잠긴 칸이 있는 탭에만 미리보기 규칙 한 줄', function () {
    var html = RC.sheetBody(stateOf());
    includes(groupOf(html, 'frame'), 'data-rk-pv-hint', '잠긴 칸이 있는 프레임 탭에 안내');
    includes(groupOf(html, 'frame'), '첫 탭 = 3D 미리보기(하트 그대로)', '무엇이 먼저인지 한 줄로');
    /* 이미 다 연 파츠만 있는 탭에는 붙이지 않습니다 */
    var open = stateOf();
    var all = ['frame:carbon', 'frame:white', 'frame:navy', 'frame:red', 'frame:onyx', 'frame:gold',
      'frame:ice', 'frame:emerald', 'frame:violet', 'frame:rose', 'frame:teal', 'frame:copper',
      'frame:silver', 'frame:forest', 'frame:celestia'];
    open.me.theme.gear.custom.unlocked = all;
    var html2 = RC.sheetBody(open);
    /* 프레임 말고 다른 탭(거트)도 전부 연 상태로 만들어야 하므로 여기선 프레임만 확인 */
    excludes((html2.match(/data-rk-group="frame"[\s\S]*?data-rk-group="/) || [''])[0], 'data-rk-pv-hint',
      '모두 연 탭에는 안내 없음');
  });

  test('12-08 12:00 ① 미리보기: 3D에만 얹고 저장값·해금 목록은 그대로', function () {
    var base = RC.customOf(stateOf().me);
    eq(base.frame, 'matte', '원래 입은 프레임');
    eq(RC.isUnlocked(base, 'frame', 'carbon'), false, '아직 잠김');

    RC._beginTryOn('frame', 'carbon');
    var shown = RC.tryOnCustom(base);
    eq(shown.frame, 'carbon', '3D에 얹어 보는 프레임');
    eq(base.frame, 'matte', '원본(저장값)은 그대로');
    eq(shown.unlocked.length, base.unlocked.length, '해금 목록은 그대로');
    eq(RC.isUnlocked(shown, 'frame', 'carbon'), false, '미리보기로 열리지 않는다');

    /* 미리보기 줄 — 여기서만 하트가 빠집니다 */
    var bar = RC.tryBarHtml(stateOf());
    includes(bar, 'data-rk-try-buy="1"', '지금 열기 버튼');
    includes(bar, '❤ 2개로 열기', '얼마인지 버튼에');
    includes(bar, 'data-rk-try-cancel="1"', '그만 보기 버튼');
    includes(bar, '하트는 그대로', '차감되지 않았음을 밝힌다');
    includes(RC.sheetBody(stateOf()), 'data-rk-try-buy', '시트 안 미리보기 줄');
    includes(RC.sheetBody(stateOf()), 'is-try', '미리보는 칸 표시');

    RC._endTryOn();
    eq(RC.tryOnCustom(base), base, '그만 보면 원래 라켓으로');
    excludes(RC.tryBarHtml(stateOf()), 'data-rk-try-buy', '미리보기 줄은 사라진다');
  });

  test('12-08 12:00 ① 첫 탭 = 미리보기, 실제 해금은 한 번 더/열기 버튼에서만', function () {
    if (!hasNode) return;
    var src = readRoot('js/racketcustom.js');
    var first = src.indexOf("if (pendingBuy !== keyH) {");
    ok(first > 0, '잠긴 파츠 첫 탭 분기');
    var block = src.slice(first, src.indexOf('clearPick();', first));
    includes(block, 'beginTryOn(slot, id)', '첫 탭은 미리보기만');
    excludes(block, 'buyPart(', '첫 탭에서 하트를 빼지 않는다');

    var buyAt = src.indexOf("if (ev.target.closest('[data-rk-try-buy]'))");
    ok(buyAt > 0, '미리보기 줄의 열기 버튼');
    includes(src.slice(buyAt, buyAt + 420), 'buyPart(', '열기 버튼에서만 구매');

    /* 시트를 닫거나 다른 탭으로 옮기면 미리보기·구매 대기는 걷힙니다 */
    includes(src, 'function clearPick() { endTryOn(); pendingBuy = \'\'; }', '한곳에서 정리');
    ok((src.match(/clearPick\(\);/g) || []).length >= 4, '닫기·탭 이동·모드 전환·장착에서 정리');
  });

  test('12-08 12:00 ① 3D 화면(2D·Three.js)이 같은 미리보기를 그린다', function () {
    if (!hasNode) return;
    var rc = readRoot('js/racketcustom.js');
    includes(rc, 'var c = tryOnCustom(customOf(ctx.store.state.me));', '2D 캔버스');
    includes(rc, 'geomOf(tryOnCustom(customOf(ctx.store.state.me)))', '2D 화면 맞춤');
    var r3 = readRoot('js/racket3d.js');
    includes(r3, 'if (typeof R.tryOnCustom === \'function\') c = R.tryOnCustom(c);', 'Three.js 쪽도 같은 값');
  });

  /* =========================================================
   * ② 3D 아래 저장·공유·게임 버튼 — 한 줄 컴팩트
   * ========================================================= */

  test('12-08 12:00 ② 세 버튼은 그대로 있고, 화면에서는 두 칸 + 한 줄로 줄어든다', function () {
    var html = RC.sheetBody(stateOf());
    includes(html, '3D 라켓만 저장', '저장 버튼 유지');
    includes(html, '기록 + 라켓 공유 카드', '공유 카드 버튼 유지');
    includes(html, '내 라켓으로 3D 랠리 치기', '게임 버튼 유지');
    ok(html.indexOf('3D 라켓만 저장') < html.indexOf('기록 + 라켓 공유 카드'), '저장이 왼쪽');
    ok(html.indexOf('rkbrag') < html.indexOf('data-rk-pick'), '버튼 다음이 파츠 고르기');

    if (!hasNode) return;
    var css = readRoot('styles.css');
    includes(css, '.rkbrag {\n  display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 6px;',
      '저장/공유는 나란히 두 칸');
    includes(css, '.rkbrag__go, .rkbrag__share {\n  min-height: 40px;', '큰 버튼(52px)에서 40px로');
    includes(css, '.rkplay__go {\n  min-height: 46px;', '게임 버튼도 한 줄로(짧은 화면 46px)');
    /* 두 줄 설명은 화면에서만 접고 읽어 주는 이름에 남깁니다 */
    includes(css, '.rkbrag__sub {\n  position: absolute; width: 1px; height: 1px;', '설명은 화면에서 접음');
    includes(css, '.rkbrag__hint { grid-column: 1 / -1;', '안내는 두 칸 아래 한 줄로');
    includes(html, '내 라켓 자랑하기', '읽어 주는 이름은 그대로');
  });

  /* =========================================================
   * ③ 체육관 지도 '예시' 배지 · 헤더 채팅 라벨
   * ========================================================= */

  test('12-08 12:00 ③ 체육관 지도: 예시 배지가 앞 단어에 붙지 않는다', function () {
    var html = BM.views.gyms.render({ scope: ME, radiusAll: true });
    includes(html, '동네 동호인 <span class="near__demo">예시</span>', '반경 5km 동네 동호인 · 예시');
    excludes(html, '동네 동호인<span class="near__demo">예시</span>', '붙여 쓰지 않는다');
    includes(html, '망원동 <span class="gymhome__demo">예시</span>', '내 집(망원동) · 예시');
    excludes(html, '망원동<span class="gymhome__demo">예시</span>', '붙여 쓰지 않는다');
    if (!hasNode) return;
    var css = readRoot('styles.css');
    includes(css, '.gymhome__demo, .near__demo { margin-left: 5px; }', '배지 여백도 함께');
  });

  test('12-08 12:00 ③ 헤더 채팅 버튼 라벨이 지금 숫자에 맞춰 바뀐다', function () {
    var index = readRoot('index.html');
    includes(index, 'aria-label="1:1 채팅 · 새 메시지 없음 · 열기"', '처음 그린 상태부터 화면과 같은 말');
    excludes(index, '1:1 채팅, 안 읽은 메시지', '늘 안 읽은 메시지로 남지 않는다');
    var app = readRoot('app.js');
    includes(app, "if (unreadNow) chatWhy.push('안 읽은 메시지 ' + unreadNow + '개');", '지금 미읽음 수');
    includes(app, "if (friendReq) chatWhy.push('친구 요청 ' + friendReq + '건');", '친구 요청');
    includes(app, "if (pendingMatch) chatWhy.push('받은 매칭 요청 ' + pendingMatch + '개');", '받은 요청');
    includes(app, "chatWhy.length ? ' · ' + chatWhy.join(' · ') : ' · 새 메시지 없음'", '없으면 새 메시지 없음');
    includes(app, "chatBtn.setAttribute('aria-label', '1:1 채팅' +", '배지와 같은 계산으로 라벨');
  });
})(this);
