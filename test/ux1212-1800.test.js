/* ============================================================
 * test/ux1212-1800.test.js — 12-12 18:00 동호인 사용성 점검 3건 (로컬 미리보기)
 *
 *   1) MY → 내 커스텀 라켓 — '참' 등 부위 탭을 누르면 카드가 작게 붙으면서
 *      큰 화면의 '내 라켓으로 3D 랠리 치기'·'바닥 강타'가 사라졌습니다.
 *      → 붙박이 카드(.rkbar) 맨 앞에 같은 일을 하는 두 칩을 나란히 둡니다.
 *   2) 같은 화면 잠긴 파츠 미리보기 — 토스트는 '아래 [❤N개로 열기]'라고 했지만
 *      단추는 탭 줄 바로 아래(누른 칸보다 위)에 있었고, 모달 아래 파츠 요약 줄에는
 *      미리보기 중인 파츠 이름이 빠져 있었습니다. → '위'로 바로잡고 요약에 (미리보기)로 반영.
 *   3) 일지 & AI → 초보자 4주 루틴 — 펼치면 위 [오늘 일지 바로 쓰기]와
 *      아래 [오늘 일지 쓰러 가기]가 같은 일을 두 번 했습니다. → 한 곳만 남깁니다.
 *
 * 실행: node test/run.js
 * ============================================================ */
(function (root) {
  'use strict';
  var BM = root.BM;
  var U = BM.util;
  var t = BM.test, test = t.test, eq = t.eq, ok = t.ok, includes = t.includes, excludes = t.excludes;

  var hasNode = false;
  try { hasNode = typeof require === 'function' && typeof root.__REPO_ROOT__ === 'string'; } catch (e) { hasNode = false; }

  function readRoot(file) {
    var fs = require('fs'), path = require('path');
    return fs.readFileSync(path.join(root.__REPO_ROOT__, file), 'utf8');
  }

  function count(hay, needle) { return String(hay).split(needle).length - 1; }

  /* 라켓 시트를 그릴 수 있는 최소 state — 참은 하나도 열지 않은 기본 상태 */
  function rcState(patch) {
    var c = {
      body: 'power77', frame: 'frame_carbon', string: 'string_bg80', grip: 'grip_white',
      stencil: '', charm: '', effect: '', initial: '',
      unlocked: ['body_power77', 'frame_carbon', 'string_bg80', 'grip_white']
    };
    return {
      me: { key: BM.seed.ME, nick: '나래', level: 'C조', discipline: '복식',
        theme: { theme: 'th_def', gear: { racket: '아스트록스 88D 프로', string: 'BG80', tension: 26,
          strungAt: U.ymd(), cycleDays: 60, custom: c } },
        gear: { racket: '아스트록스 88D 프로', string: 'BG80', tension: 26, strungAt: U.ymd(), cycleDays: 60, custom: c } },
      rows: [], data: { records: [], idx: {}, hearts: { balance: 14 } },
      drafts: { log: { date: U.ymd(), pain: [], weakness: [], done: [] } },
      ui: { tab: 'my', lastSavedLog: null }, stats: {}
    };
  }

  /* =========================================================
   * 1. 붙박이 카드에서도 3D 랠리 · 바닥 강타가 남는다
   * ========================================================= */

  test('12-12 라켓: 붙박이 카드 줄에 바닥 강타·3D 랠리가 함께 있다', function () {
    var RC = BM.racketcustom;
    var html = RC.miniStripHtml(rcState({}));
    includes(html, 'data-rk-mini-bar', '붙박이 카드 조작 줄');
    includes(html, 'data-rk-smash="1"', '스매시는 그대로');
    includes(html, 'data-rk-slam="1"', '바닥 강타');
    includes(html, '바닥 강타', '바닥 강타 글자');
    includes(html, 'data-rk-play3d="1"', '3D 랠리 치기');
    includes(html, '3D 랠리', '3D 랠리 글자');
    /* 큰 화면 단추와 같은 안내(읽어 주기)를 그대로 씁니다 */
    includes(html, 'aria-label="바닥 강타 연출 · 라켓이 코트를 내려찍고 부서져요"', '바닥 강타 읽어 주기');
    includes(html, 'aria-label="지금 라켓 그대로 3D 랠리 게임으로 이동하기"', '3D 랠리 읽어 주기');
    /* 세 단추가 다른 칩 속성과 섞이지 않는다 */
    eq((html.match(/data-rk-smash="1"/g) || []).length, 1, '스매시 한 번');
    eq((html.match(/data-rk-slam="1"/g) || []).length, 1, '바닥 강타 한 번');
    eq((html.match(/data-rk-play3d="1"/g) || []).length, 1, '3D 랠리 한 번');
  });

  test('12-12 라켓: 세 단추는 붙박이 카드의 첫 줄, 바디·모션 줄은 그대로 둘째 줄', function () {
    var RC = BM.racketcustom;
    var html = RC.miniStripHtml(rcState({}));
    var rows = html.split('<div class="rkbar__row">');
    eq(rows.length, 3, '두 줄');
    includes(rows[1], 'data-rk-slam="1"', '첫 줄에 바닥 강타');
    includes(rows[1], 'data-rk-play3d="1"', '첫 줄에 3D 랠리');
    includes(rows[1], 'data-rk-mini-body=', '첫 줄에 바디 칩');
    includes(rows[2], 'data-rk-mini-motion=', '둘째 줄에 모션 칩');
    excludes(rows[2], 'data-rk-slam', '둘째 줄에는 바닥 강타 없음');
  });

  test('12-12 라켓: 붙박이 카드의 두 단추는 큰 화면과 같은 동작으로 이어진다', function () {
    if (!hasNode) return;
    var js = readRoot('js/racketcustom.js');
    includes(js, "ev.target.closest('[data-rk-slam]')", '바닥 강타 위임(그대로)');
    includes(js, "ev.target.closest('[data-rk-play3d]')", '3D 랠리 위임(그대로)');
    includes(js, 'data-rk-slam="1"', '붙박이 줄도 같은 속성');
    includes(js, 'data-rk-play3d="1"', '붙박이 줄도 같은 속성');
    var css = readRoot('styles.css');
    includes(css, '.rkbar__go--slam', '바닥 강타 칩 모양');
    includes(css, '.rkbar__go--play', '3D 랠리 칩 모양');
    /* 큰 단추(.rkplay)·큰 스매시 줄(.rkstage)은 그대로 감춰 두고, 붙박이 칩이 같은 일을 한다 */
    includes(css, '.rk3d.is-mini .rkplay,', '큰 게임 단추는 잘린 영역이라 감춤');
    includes(css, '.rk3d.is-mini .rkstage,', '큰 스매시 줄도 감춤');
    includes(css, '.rk3d.is-mini .rkbar {', '붙박이 칩 줄은 보임');
  });

  test('12-12 라켓: 붙박이 카드는 240px 안에 두 줄이 다 들어간다(높이 계산)', function () {
    /* 캔버스 148 + 줄 두 개(32×2) + 간격·여백 = 231px — 잘리는 높이 240px 안 */
    var css = readRoot('styles.css');
    includes(css, '-webkit-clip-path: inset(0 0 calc(100% - 240px) 0 round 20px);', '모바일 잘림 높이 240px');
    includes(css, '.rk3d.is-mini .rk3d__cv { height: 148px;', '캔버스 148px');
    includes(css, 'min-height: 32px', '칩 높이 32px');
    eq(148 + 6 + 32 + 5 + 32 + 8, 231, '합 231 ≤ 240');
  });

  /* =========================================================
   * 2. 미리보기 안내 위치(위) · 파츠 요약 반영
   * ========================================================= */

  test('12-12 라켓: 잠긴 파츠 미리보기 토스트는 실제 단추 위치(위)를 가리킨다', function () {
    if (!hasNode) return;
    var js = readRoot('js/racketcustom.js');
    includes(js, "'개로 열려면 위 [❤ ' + needH + '개로 열기]'", '파츠: 위쪽 미리보기 줄');
    excludes(js, "'개로 열려면 아래 [❤ ' + needH + '개로 열기]'", '파츠: 아래 안내는 없음');
    /* 바디 칩은 미리보기 줄보다 위에 있으므로 '아래'가 그대로 맞습니다 */
    includes(js, "'개로 열려면 아래 [❤ ' + bneed + '개로 열기]'", '바디는 아래 그대로');
    /* [❤N개로 열기] 단추는 탭 줄 바로 아래(파츠 칸보다 위)에 있습니다 */
    var sheet = js.indexOf('tryBarHtml(state) +');
    var cells = js.indexOf('SLOTS.map(function (slot) { return partHtml(state, slot); })');
    ok(sheet > 0 && cells > sheet, '미리보기 줄이 파츠 칸보다 위에 그려진다');
  });

  test('12-12 라켓: 모달 아래 파츠 요약 줄이 한 줄(말줄임)이라 미리보기 이름을 앞에 둔다', function () {
    var RC = BM.racketcustom;
    var c = BM.racketcustom.customOf(rcState({}).me);
    var plain = RC.specText(c);
    excludes(plain, '미리보기', '평소 요약에는 미리보기 표시가 없다');
    includes(plain, '매트 블랙', '저장된 파츠 요약은 그대로');
    if (!hasNode) return;
    var css = readRoot('styles.css');
    includes(css, 'text-overflow: ellipsis;', '요약 줄은 한 줄 말줄임');
    includes(css, '.rkhero__pv', '미리보기 이름 강조');
  });

  test('12-12 라켓: 시트 아래 파츠 요약 줄이 미리보기 중인 파츠를 보여 준다', function () {
    var RC = BM.racketcustom;
    var st = rcState({});
    var before = RC.sheetBody(st);
    includes(before, 'rkhero__r', '파츠 요약 줄');
    excludes(before, '(미리보기)', '미리보기 전에는 표시 없음');
    RC._beginTryOn('charm', 'medal');
    var after = RC.sheetBody(st);
    var line = after.slice(after.indexOf('rkhero__r'));
    line = line.slice(0, line.indexOf('</p>'));
    includes(line, '<b class="rkhero__pv">체전 메달(미리보기)</b>', '미리보기 중인 참이 줄 맨 앞에');
    var pv = line.indexOf('체전 메달(미리보기)');
    var saved = line.indexOf('매트 블랙');
    ok(pv >= 0 && saved > pv, '말줄임에 가리지 않게 저장된 파츠보다 앞');
    includes(line, '아스트록스 88D 프로', '라켓·스트링 줄은 그대로');
    RC._endTryOn();
    excludes(RC.sheetBody(st), '(미리보기)', '미리보기를 그만두면 원래대로');
  });

  test('12-12 라켓: 미리보기는 저장값을 건드리지 않는다(하트·해금 그대로)', function () {
    var RC = BM.racketcustom;
    var st = rcState({});
    var bal = RC.heartNow(st);
    RC._beginTryOn('charm', 'medal');
    var c = RC.customOf(st.me);
    eq(c.charm, 'none', '입고 있는 참은 그대로(없음)');
    ok(c.unlocked.indexOf('charm:medal') < 0, '해금 목록에 들어가지 않는다');
    eq(RC.heartNow(st), bal, '하트 그대로');
    eq(RC.tryOnCustom(c).charm, 'medal', '3D에는 얹어 보인다');
    RC._endTryOn();
    eq(RC.tryOnCustom(c).charm, 'none', '그만 보면 원래 라켓');
  });

  /* =========================================================
   * 3. 초보자 4주 루틴 — 일지 쓰기 단추 한 곳
   * ========================================================= */

  function logState() {
    var rows = BM.fixtures ? BM.fixtures.demo() : BM.seed.build();
    var me = {
      key: BM.seed.ME, nick: '나래', level: 'C조', discipline: '복식',
      bio: '소개', region: '경기', club: '나래울', theme: { theme: 'th_night' }
    };
    var draft = {
      date: U.ymd(), cond: null, intensity: null, minutes: null, done: [],
      gameMode: 21, games: [{ a: '', b: '' }], score: null, result: '',
      weakness: [], pain: [], note: ''
    };
    return {
      me: me, rows: rows, data: BM.domain.index(rows.map(BM.domain.fromRow)),
      drafts: { log: draft }, ui: { tab: 'log', logOpen: true }, routineOpen: true,
      routinePref: true, routine: {}, stats: {}
    };
  }

  test('12-12 루틴: 펼친 루틴의 일지 쓰기 단추는 한 곳뿐이다', function () {
    var html = BM.views.log.render(logState());
    eq(count(html, 'data-act="jump-log"'), 1, '한 곳');
    includes(html, '오늘 일지 바로 쓰기', '남긴 단추 이름');
    excludes(html, '오늘 일지 쓰러 가기', '목록 끝 중복 단추 없음');
  });

  test('12-12 루틴: 남긴 단추는 펼치자마자 보이는 안쪽 위에 있다', function () {
    var html = BM.views.log.render(logState());
    var bodyStart = html.indexOf('rtn__body');
    var jump = html.indexOf('data-act="jump-log"');
    var list = html.indexOf('rtn__list');
    var close = html.indexOf('</details>');
    ok(bodyStart >= 0 && jump > bodyStart, '펼친 내용 안');
    ok(list > jump, '주차 목록보다 위');
    ok(close > jump, '접히면 감춰지는 안쪽');
  });

  test('12-12 루틴: 건너가기 동작·도착 표시는 예전 그대로', function () {
    if (!hasNode) return;
    var js = readRoot('js/views/log.js');
    includes(js, "if (ev.target.closest('[data-act=\"jump-log\"]'))", '클릭 연결');
    includes(js, 'function jumpToLogForm(root)', '건너가기 함수');
    var css = readRoot('styles.css');
    includes(css, '.card[data-form="log"].is-jump', '도착 애니메이션');
  });

  test('12-12 루틴: 접힌 루틴에서는 여전히 단추가 보이지 않는다', function () {
    var html = BM.views.log.render(logState());
    var open = html.indexOf('class="rtn"');
    var jump = html.indexOf('data-act="jump-log"');
    ok(open >= 0 && jump > open, '루틴 카드 안');
    ok(html.indexOf('</details>') > jump, 'details 안쪽(접으면 감춤)');
  });

  test('12-12 테스트 목록: run.js 에 이 파일이 들어 있다', function () {
    if (!hasNode) return;
    includes(readRoot('test/run.js'), 'test/ux1212-1800.test.js', 'run.js 목록');
  });
})(typeof window !== 'undefined' ? window : this);
