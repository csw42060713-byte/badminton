/* ============================================================
 * test/ux1207-0600.test.js — 12-07 06:00 동호인 사용성 점검 3건 (로컬 미리보기)
 *
 *   1) MY 화면이 아무 조작 없이도 주기적으로 통째로 다시 그려졌습니다.
 *      store 가 값을 낼 때마다(새 소식 확인 45초 · 활동 시각 60초) view.update 가
 *      ctx.refresh() 로 main 을 갈아끼웠기 때문입니다. 화면에 보이는 값이 그대로면
 *      다시 그리지 않도록 '보이는 값 지문'으로 판단합니다.
 *   2) 프로필 꾸미기 시트 상단에 아직 비어 있는 매칭 항목(성별·플레이 스타일 등)을
 *      보여 주고 그 자리에서 고를 수 있게 했습니다(성별은 기본 '비공개'라 비어 있다는
 *      것도 드러나지 않았습니다).
 *   3) 내 라켓 · 스트링 교체 주기 칩에 '일' 단위, 주간·월간 리포트에 일지 바로가기.
 *
 * 실행: node test/run.js
 * ============================================================ */
(function (root) {
  'use strict';
  var BM = root.BM;
  var D = BM.domain, U = BM.util;
  var t = BM.test, test = t.test, eq = t.eq, ok = t.ok, includes = t.includes, excludes = t.excludes;

  /* MY 화면 상태 — 데모 시드에서 만든다 */
  function myState(patch) {
    var rows = BM.fixtures.demo();
    var st = {
      ready: true, mode: 'local',
      me: { key: 'demo_me', nick: '나래', level: 'C조', discipline: '복식', region: '경기', club: '나래울',
        theme: { theme: 'th_def', avatar: '🦋' } },
      rows: rows,
      data: BM.store.derive(rows, 'demo_me'),
      prefs: { notify: true, letter: true },
      ui: { tab: 'my' },
      lastSync: '2026-12-07 09:00:00', activityAt: '2026-12-07 09:00:00',
      stats: { writes: 0 }, queue: [], locks: {}
    };
    if (patch) Object.keys(patch).forEach(function (k) { st[k] = patch[k]; });
    return st;
  }

  /* update(root, state, ctx) 를 부를 수 있는 가짜 요소 */
  function fakeRoot() {
    var attrs = {};
    return {
      getAttribute: function (k) { return Object.prototype.hasOwnProperty.call(attrs, k) ? attrs[k] : null; },
      setAttribute: function (k, v) { attrs[k] = String(v); }
    };
  }

  /* =========================================================
   * 1. MY 화면 — 값이 그대로면 다시 그리지 않는다
   * ========================================================= */
  /* 같은 상태를 두 번 만들면 시드가 새 rowId 를 뽑아 지문이 달라집니다.
   *  점검 상황(같은 화면에 알림만 옴)을 그대로 보려고 한 상태를 복제해 씁니다. */
  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  test('12-07 아침 MY: 활동 시각·동기화 시각만 바뀌면 지문이 같다 (주기 재렌더 차단)', function () {
    var a = myState();
    var b = clone(a);
    b.activityAt = '2026-12-07 09:41:54';
    b.lastSync = '2026-12-07 09:41:54';
    b.data.matchProfiles = (b.data.matchProfiles || []).map(function (m) {
      m.lastActiveAt = '2026-12-07 09:41:54';
      return m;
    });
    eq(BM.views.my.signature(a), BM.views.my.signature(b), '보이는 값이 같으면 지문도 같다');
  });

  test('12-07 아침 MY: 광고 쿨타임 남은 초(1초마다 바뀌는 값)는 지문에 넣지 않는다', function () {
    var a = myState();
    var b = clone(a);
    b.data.hearts = Object.assign({}, b.data.hearts, { nextAdInSec: 17, canWatchAd: false });
    var c = clone(a);
    c.data.hearts = Object.assign({}, c.data.hearts, { nextAdInSec: 3, canWatchAd: false });
    eq(BM.views.my.signature(b), BM.views.my.signature(c), '남은 초만 다르면 지문이 같다');
    eq(BM.views.my.signature(a), BM.views.my.signature(b), '쿨타임 값 자체도 지문과 무관');
  });

  test('12-07 아침 MY: 보이는 값이 바뀌면 지문이 달라진다', function () {
    var base = myState();
    var sig = BM.views.my.signature(base);
    var hearts = clone(base);
    hearts.data.hearts = Object.assign({}, hearts.data.hearts, { balance: (hearts.data.hearts.balance || 0) + 3 });
    ok(BM.views.my.signature(hearts) !== sig, '하트 잔액이 바뀌면 지문이 달라진다');
    var nick = clone(base);
    nick.me = Object.assign({}, nick.me, { nick: '다른이름' });
    ok(BM.views.my.signature(nick) !== sig, '닉네임이 바뀌면 지문이 달라진다');
    var theme = clone(base);
    theme.me = Object.assign({}, theme.me, { theme: { theme: 'th_dark', avatar: '🦋' } });
    ok(BM.views.my.signature(theme) !== sig, '테마가 바뀌면 지문이 달라진다');
  });

  test('12-07 아침 MY: update — 지문이 같으면 ctx.refresh 를 부르지 않는다', function () {
    var st = myState();
    var root = fakeRoot();
    var called = 0;
    var ctx = { refresh: function () { called++; }, store: { state: st } };
    root.setAttribute('data-my-sig', BM.views.my.signature(st));   /* mount 가 남긴 지문 */
    BM.views.my.update(root, st, ctx);
    eq(called, 0, '값이 그대로면 다시 그리지 않는다');
  });

  test('12-07 아침 MY: update — 값이 바뀌면 한 번 다시 그린다', function () {
    var st = myState();
    var root = fakeRoot();
    var called = 0;
    var ctx = { refresh: function () { called++; }, store: { state: st } };
    root.setAttribute('data-my-sig', '옛 지문');
    BM.views.my.update(root, st, ctx);
    eq(called, 1, '값이 바뀌면 다시 그린다');
    BM.views.my.update(root, st, ctx);
    eq(called, 1, '같은 값으로 또 부르면 다시 그리지 않는다(지문을 갱신해 둔다)');
  });

  test('12-07 아침 MY: 예전에는 update 가 늘 ctx.refresh 를 불렀다(원인 재현)', function () {
    /* 이 테스트는 "예전 코드였다면 45초마다 다시 그렸다"는 점검 근거를 코드로 남깁니다. */
    var src = '';
    try {
      var fs = require('fs'), path = require('path');
      src = fs.readFileSync(path.join(root.__REPO_ROOT__, 'js/views/my.js'), 'utf8');
    } catch (e) { return; }
    includes(src, 'data-my-sig', 'update 는 지문으로 판단한다');
    excludes(src, "/* MY 화면은 값이 여러 곳에 흩어져 있어 통째로 다시 그립니다 */", '통째 재렌더 문구는 사라졌다');
  });

  /* =========================================================
   * 2. MY — 비어 있는 매칭 항목과 꾸미기 시트 상단
   * ========================================================= */
  test('12-07 아침 MY: 비어 있는 매칭 항목을 MY 카드와 같은 목록으로 찾는다', function () {
    var st = myState();
    st.me = { key: 'demo_me', nick: '나래', theme: { theme: 'th_def' } };
    st.data.matchProfiles = [];
    var miss = BM.views.my.missingOf(st);
    ok(miss.indexOf('성별') >= 0, '성별이 비었다');
    ok(miss.indexOf('플레이 스타일') >= 0, '플레이 스타일이 비었다');
  });

  test('12-07 아침 MY: 성별이 비공개면 비어 있는 것으로 본다', function () {
    var st = myState();
    st.me = { key: 'demo_me', nick: '나래', gender: '비공개', style: '공격형', theme: { theme: 'th_def' } };
    st.data.matchProfiles = [];
    var miss = BM.views.my.missingOf(st);
    ok(miss.indexOf('성별') >= 0, "'비공개'는 채운 값이 아니다");
  });

  test('12-07 아침 꾸미기: 시트 맨 위에 비어 있는 항목 카드가 먼저 보인다', function () {
    var st = myState();
    var draft = BM.views.my.decorateDraft(st);
    draft.gender = '비공개';
    draft.style = '';
    var html = BM.views.my.decorateBody(draft, st.me, st);
    includes(html, 'data-deco-fill', '상단 채우기 카드');
    var fillAt = html.indexOf('data-deco-fill');
    var stageAt = html.indexOf('decostudio__stage');
    ok(fillAt >= 0 && stageAt > fillAt, '미리보기보다 위에 놓인다');
    includes(html, '채우면 매칭이 더 잘 맞춰져요', '무엇을 채우면 되는지');
    includes(html, 'data-fill="gender"', '성별 줄');
    includes(html, 'data-fill="style"', '플레이 스타일 줄');
    /* 2026-12-29 12:00 점검 ① — 상단 카드는 항목 이름과 아래 칸으로 가는 [채우기]만 두고,
     *  선택 칩은 아래 본문에 한 번만 그린다(성별·플레이 스타일 중복 노출 제거). */
    var seg = html.slice(fillAt, stageAt);
    includes(seg, 'data-fill-go="gender"', '상단 성별 줄은 아래 성별 칸으로 가는 버튼');
    includes(seg, 'data-fill-go="style"', '상단 플레이 스타일 줄도 아래 칸으로 가는 버튼');
    excludes(seg, 'data-dfield=', '상단 카드에는 선택 칩이 없다');
    excludes(seg, 'data-dval=', '상단 카드에 선택지가 중복되지 않는다');
    var body = html.slice(stageAt);
    eq((body.match(/data-dfield="gender"/g) || []).length, D.VOCAB.genders.length, '성별 선택 칩은 아래 본문 한 묶음만');
    eq((body.match(/data-dfield="style"/g) || []).length, D.VOCAB.styles.length, '플레이 스타일 선택 칩도 아래 본문 한 묶음만');
    includes(body, 'data-dval="비공개"', '아래 성별 칸에 지금 고른 값(비공개)이 있다');
  });

  test('12-07 아침 꾸미기: 다 채우면 카드가 완료 한 줄로 바뀐다', function () {
    var st = myState();
    var draft = BM.views.my.decorateDraft(st);
    draft.level = 'C조'; draft.discipline = '복식'; draft.gender = '여성';
    draft.style = '공격형'; draft.region = '경기'; draft.club = '나래울';
    var html = BM.views.my.decorateBody(draft, st.me, st);
    includes(html, 'decofill__done', '완료 한 줄');
    includes(html, '매칭 추천 항목을 모두 채웠어요', '완료 문구');
    excludes(html, 'data-fill="gender"', '채운 항목 줄은 사라진다');
  });

  test('12-07 아침 꾸미기: 주 체육관은 시트 안 그 칸으로 데려다 준다', function () {
    var st = myState();
    var draft = BM.views.my.decorateDraft(st);
    draft.club = '';
    var html = BM.views.my.decorateBody(draft, st.me, st);
    includes(html, 'data-fill-go="club"', '체육관 고르기 버튼');
    includes(html, 'data-sec="club"', '시트 안 체육관 칸');
  });

  /* =========================================================
   * 3-1. 내 라켓 · 스트링 — 교체 주기 '일' 단위
   * ========================================================= */
  test('12-07 아침 라켓: 교체 주기 빠른 버튼이 30일·45일·60일·90일로 보인다', function () {
    var html = BM.gear.sheetBody({}, false);
    ['30', '45', '60', '90'].forEach(function (n) {
      includes(html, 'data-gear-pick="cycleDays" data-value="' + n + '"', n + '일 칩(값은 숫자 그대로)');
      var re = new RegExp('data-gear-pick="cycleDays" data-value="' + n + '"[^>]*>' + n + '<span class="gpick__unit">일</span>');
      ok(re.test(html), n + '일 — 숫자 뒤에 일 단위');
    });
  });

  test('12-07 아침 라켓: 장력·스트링 칩에는 단위를 붙이지 않는다', function () {
    var html = BM.gear.sheetBody({}, false);
    includes(html, 'data-gear-pick="tension"', '장력 칩은 그대로');
    var seg = html.slice(html.indexOf('data-gear-pick="tension"'), html.indexOf('data-gear-pick="cycleDays"'));
    excludes(seg, 'gpick__unit', '장력 칩에는 일 단위가 없다');
  });

  /* =========================================================
   * 3-2. 주간·월간 상세 리포트 — 일지 바로가기
   * ========================================================= */
  function rec(patch) {
    var base = { id: 'r' + Math.random().toString(36).slice(2, 7), type: '기록', createdAt: '2026-12-05 20:00:00',
      date: '2026-12-05', userKey: 'demo_me', nick: '나래', cond: 6, intensity: 6, minutes: 60,
      done: ['스트록'], weakness: ['스매시'], text: '스매시 연습' };
    Object.keys(patch || {}).forEach(function (k) { base[k] = patch[k]; });
    return base;     /* 리포트는 일지 객체(derive 결과)를 그대로 받습니다 */
  }

  var NOW1207 = new Date(2026, 11, 6, 18, 0, 0, 0);

  test('12-07 아침 리포트: 경기 점수가 없으면 안내 아래에 일지 바로가기 버튼', function () {
    var rows = [rec({ id: 'r1' }), rec({ id: 'r2', date: '2026-12-02' })];
    var r = BM.report.build(rows, { mode: 'week', now: NOW1207 });
    var html = BM.report.bodyHtml(r);
    includes(html, '경기 점수를 남기면 승률과 접전 승률이 같이 나와요', '안내 문구');
    includes(html, 'data-rpt-go-log="1"', '일지 바로가기 버튼');
    includes(html, '오늘 일지 남기기', '버튼 이름');
    var noteAt = html.indexOf('경기 점수를 남기면');
    var btnAt = html.indexOf('data-rpt-go-log="1"');
    ok(noteAt >= 0 && btnAt > noteAt, '안내 아래에 놓인다');
  });

  test('12-07 아침 리포트: 경기 점수가 있으면 안내도 버튼도 없다', function () {
    var rows = [rec({ id: 'r1', games: [{ a: 21, b: 19 }] })];
    var r = BM.report.build(rows, { mode: 'week', now: NOW1207 });
    var html = BM.report.bodyHtml(r);
    excludes(html, '경기 점수를 남기면', '경기가 있으면 안내하지 않는다');
    excludes(html, 'data-rpt-go-log', '버튼도 없다');
  });

  test('12-07 아침 리포트: 월간 탭에서도 같은 자리에 버튼이 있다', function () {
    var rows = [rec({ id: 'r1' }), rec({ id: 'r2', date: '2026-11-20' })];
    var r = BM.report.build(rows, { mode: 'month', now: NOW1207 });
    includes(BM.report.bodyHtml(r), 'data-rpt-go-log="1"', '월간도 같은 자리');
  });

  test('12-07 아침 리포트: 버튼을 누르면 패널을 닫고 일지 폼으로 간다', function () {
    var src = '';
    try {
      var fs = require('fs'), path = require('path');
      src = fs.readFileSync(path.join(root.__REPO_ROOT__, 'js/report.js'), 'utf8');
    } catch (e) { return; }
    includes(src, "data-rpt-go-log", '버튼은 같은 이름표를 쓴다(기존 닫기·이동 처리)');
    includes(src, "querySelector('[data-form=\"log\"]')", '일지 저장 폼을 찾아 간다');
    includes(src, "form.scrollIntoView", '폼까지 스크롤한다');
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
