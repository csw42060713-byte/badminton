/* ============================================================
 * test/v1132.test.js — bm-v1.138.0 (100회 테스트 후속 6건 · 로컬 미리보기)
 *
 *  ① MY → 내 커스텀 라켓 — 파츠를 바꾼 직후 5초 '방금 전으로 되돌리기'
 *  ② 일지 & AI — '지난 운동 그대로 채우기'가 완료 훈련까지 채운다
 *  ③ 일지 & AI — 쓰다 새로고침해도 초안(컨디션·시간·메모·훈련)이 남는다
 *  ④ MY → 내 커스텀 라켓 — '📸 내 라켓 자랑하기' 아래 '공유 카드로 만들기'
 *  ⑤ 1:1 채팅 → + — 내 친구 코드를 넣으면 '내 코드예요' 안내
 *  ⑥ 1:1 매칭 → 체육관 지도 — 후기에만 적힌 체육관 이름도 검색·후기 카드로
 *
 * 실행: node test/run.js
 * ============================================================ */
(function (root) {
  'use strict';
  var BM = root.BM;
  var U = BM.util, D = BM.domain;
  var RC = BM.racketcustom;
  var t = BM.test, test = t.test, eq = t.eq, ok = t.ok, includes = t.includes, excludes = t.excludes;

  var hasNode = false;
  try { hasNode = typeof require === 'function' && typeof root.__REPO_ROOT__ === 'string'; } catch (e) { hasNode = false; }

  function readRoot(file) {
    var fs = require('fs'), path = require('path');
    return fs.readFileSync(path.join(root.__REPO_ROOT__, file), 'utf8');
  }

  var NOW = '2026-12-02';
  var ME = BM.seed.ME;
  var KEYS = ['bm_rows_v1', 'bm_queue_v1', 'bm_dedupe_v1', 'bm_cache_v1', 'bm_seen_v1',
    'bm_me_v1', 'bm_mode_v1', 'bm_draft_v1'];

  function clearStorage() {
    KEYS.forEach(function (k) { U.storage.removeItem(k); });
  }

  function freshStore() {
    clearStorage();
    U.writeJSON('bm_rows_v1', BM.fixtures.demo());
    var api = BM.api.createLocal({ latency: 0 });
    var store = BM.store.createStore({ api: api });
    return store.actions.init().then(function () { return store; });
  }

  function emptyDraft() {
    return {
      date: U.ymd(), cond: null, intensity: null, minutes: null,
      done: [], gameMode: 21, games: [{ a: '', b: '' }], score: null, result: '',
      pain: [], weakness: [], note: '', partner: '', rival: '', video: '', videoNote: '', pro: {}
    };
  }

  /* 화면 함수는 상태 객체를 그대로 받습니다 (store 없이) */
  function stateOf(rows, extra) {
    var st = {
      ready: true, mode: 'local', rows: rows || [],
      me: { key: ME, nick: '나래', level: 'C조' },
      data: BM.store.derive(rows || [], ME),
      ui: { tab: 'log', matchFilter: { level: '', gender: '', region: '', discipline: '', query: '' }, composerGym: {} },
      drafts: { log: { date: NOW } }, stats: {}
    };
    if (extra) Object.keys(extra).forEach(function (k) { st[k] = extra[k]; });
    return st;
  }

  function reviewPost(id, nick, name, at, text, chips) {
    var g = { name: name };
    (chips || []).forEach(function (k) { g[k] = '좋아요'; });
    return { id: id, nick: nick, userKey: 'other_' + id, createdAt: at, date: at.slice(0, 10), text: text, gym: g };
  }

  /* ============================================================
   * ① 라켓 파츠 — 방금 바꾼 것 되돌리기
   * ============================================================ */

  test('v1.132 라켓: 바꾼 직후 5초 동안 되돌리기 줄이 보인다', function () {
    RC._clearSwap();
    eq(RC.swapBarHtml(), '', '처음에는 줄이 없다');
    eq(RC.SWAP_MS, 5000, '5초');
    var prev = RC.blankCustom();
    RC._noteSwap(prev, '골드 그립', '파츠');
    var html = RC.swapBarHtml();
    includes(html, 'data-rk-swapbar', '줄 표시');
    includes(html, 'data-rk-swap-undo="1"', '되돌리기 버튼');
    includes(html, '방금 전으로 되돌리기', '버튼 글자');
    includes(html, '골드 그립', '무엇을 바꿨는지');
    RC._clearSwap();
    eq(RC.swapBarHtml(), '', '5초가 지나면(또는 직접 지우면) 사라진다');
  });

  test('v1.132 라켓: 되돌리기를 누르면 바꾸기 전 조합 그대로 저장된다', function () {
    RC._clearSwap();
    var prev = RC.blankCustom();
    prev.grip = RC.PARTS.grip.items[0].id;
    prev.unlocked = RC.SLOTS.map(function (s) { return s + ':' + RC.freeId(s); });
    var calls = [];
    var state = { me: { key: ME, nick: '나래', theme: { gear: { custom: prev } } } };
    var ctx = {
      store: { state: state },
      actions: { setGear: function (p) { calls.push(p); return { ok: true }; } }
    };
    RC._noteSwap(prev, '네온 그립', '파츠');
    var res = RC.undoSwap(ctx);
    eq(res.ok, true, '되돌리기 성공');
    eq(res.name, '네온 그립', '바꿨던 이름');
    eq(calls.length, 1, '한 번에 이전 조합 저장');
    eq(calls[0].custom.grip, prev.grip, '그립이 이전 값으로');
    eq(RC._lastSwap(), null, '되돌린 뒤에는 기억을 비운다');
    eq(RC.swapBarHtml(), '', '줄도 사라진다');
    var again = RC.undoSwap(ctx);
    eq(again.ok, false, '두 번 되돌리지는 않는다');
  });

  test('v1.132 라켓: 시트·좁은 화면용 스타일과 고르는 창 위치', function () {
    if (!hasNode) return;
    var js = readRoot('js/racketcustom.js');
    includes(js, 'swapBarHtml() +', '고르는 창 안에 줄을 그린다');
    includes(js, 'paintSwapBar(host)', '전체를 다시 그리지 않고 줄만 덧붙인다');
    includes(js, 'data-rk-swap-undo', '버튼 처리');
    var css = readRoot('styles.css');
    includes(css, '.rkundo--swap', '스타일');
    includes(css, 'flex-wrap: wrap', '좁은 화면에서 두 줄');
  });

  /* ============================================================
   * ② 지난 운동 그대로 채우기 — 완료 훈련까지
   * ============================================================ */

  test('v1.132 채우기: 완료 훈련·시간·컨디션·강도·약점을 한 번에', function () {
    var patch = BM.views.log.fillPatchOf({
      id: 'r1', date: '2026-11-30', minutes: 75, cond: 6, intensity: 7,
      done: ['스트록', '풋워크'], weakness: ['풋워크']
    });
    eq((patch.done || []).join(','), '스트록,풋워크', '완료 훈련');
    eq(patch.minutes, 75, '시간');
    eq(patch.cond, 6, '컨디션');
    eq(patch.intensity, 7, '강도');
    eq(patch.weakness.join(','), '풋워크', '약점');
  });

  test('v1.132 채우기: 미리보기 한 줄에도 훈련 이름이 보인다', function () {
    var state = stateOf([], { data: { records: [{ id: 'x', date: '2026-12-01', minutes: 60, done: ['스트록', '풋워크', '게임'] }] } });
    var bar = BM.views.log.quickFillBar(state);
    includes(bar, '지난 운동 그대로 채우기', '버튼');
    includes(bar, '스트록·풋워크 +1', '훈련 이름과 나머지 수');
  });

  test('v1.132 채우기: 저장 → 채우기 → 저장이 초안에 그대로 이어진다', function () {
    return freshStore().then(function (store) {
      /* bm-v1.135.0 — '지난 운동'은 오늘 이전 일지에서 가져옵니다(같은 날 중복 저장 방지) */
      var yesterday = U.ymd(U.addDays(new Date(), -1));
      store.actions.setDraft({ date: yesterday, minutes: 60, cond: 8, done: ['스트록'], note: '첫 일지' });
      var saved = store.actions.saveLog();
      ok(saved && saved.ok, '첫 일지 저장');
      store.actions.resetDraft();
      var patch = BM.views.log.fillPatchOf(BM.views.log.lastFillSource(store.state));
      eq((patch.done || []).join(','), '스트록', '채울 훈련');
      store.actions.setDraft(patch);
      eq((store.state.drafts.log.done || []).join(','), '스트록', '초안에 훈련이 들어간다');
      eq(store.state.drafts.log.minutes, 60, '시간도');
      return store.flush();
    });
  });

  /* ============================================================
   * ③ 일지 임시저장 — 새로고침해도 초안이 남는다
   * ============================================================ */

  test('v1.132 초안: 글자를 치면 초안이 기기에 적힌다', function () {
    return freshStore().then(function (store) {
      store.actions.setDraft({ note: '쓰던 메모', minutes: 30, cond: 5, done: ['스트록'] });
      var c = U.readJSON('bm_draft_v1', null);
      ok(c && c.draft, '초안 저장됨');
      eq(c.draft.note, '쓰던 메모', '메모');
      eq(c.draft.minutes, 30, '시간');
      eq(String(c.me), String(ME), '내 계정');
      return store.flush();
    });
  });

  test('v1.132 초안: 앱을 다시 열면 쓰던 초안을 이어 쓴다', function () {
    return freshStore().then(function (store) {
      store.actions.setDraft({ note: '어제 쓰던 메모', minutes: 45, cond: 7, done: ['스트록'] });
      /* 새로고침 = 같은 기기 저장으로 스토어를 새로 만든다 */
      var api = BM.api.createLocal({ latency: 0 });
      var again = BM.store.createStore({ api: api });
      return again.actions.init().then(function () {
        eq(again.state.drafts.log.note, '어제 쓰던 메모', '메모 복원');
        eq(again.state.drafts.log.minutes, 45, '시간 복원');
        eq(again.state.drafts.log.cond, 7, '컨디션 복원');
        eq((again.state.drafts.log.done || []).join(','), '스트록', '훈련 복원');
      });
    });
  });

  test('v1.132 초안: 실제로 저장하면 초안을 비운다', function () {
    return freshStore().then(function (store) {
      store.actions.setDraft({ cond: 6, minutes: 40 });
      var res = store.actions.saveLog();
      ok(res && res.ok, '저장');
      eq(U.readJSON('bm_draft_v1', null), null, '초안 비움');
      var api = BM.api.createLocal({ latency: 0 });
      var again = BM.store.createStore({ api: api });
      return again.actions.init().then(function () {
        eq(again.state.drafts.log.note, '', '다시 열어도 빈 폼');
        eq(again.state.drafts.log.minutes, null, '시간도 빈 값');
      });
    });
  });

  test('v1.132 초안: 기록을 고치다 새로고침하면 그 일지 수정으로 돌아온다', function () {
    return freshStore().then(function (store) {
      store.actions.setDraft({ cond: 4, minutes: 60, note: '고칠 일지' });
      var saved = store.actions.saveLog();
      /* 저장이 기기에 쓰인 뒤(flush) 새로고침 — 그 사이에 끊기면 기록 자체가 없는 것과 같습니다 */
      return store.flush().then(function () {
        store.actions.startEditLog(saved.entity.id);
        var api = BM.api.createLocal({ latency: 0 });
        var again = BM.store.createStore({ api: api });
        return again.actions.init().then(function () {
          eq(String(again.state.ui.editLogId), String(saved.entity.id), '수정 중이던 일지');
          eq(again.state.drafts.log.note, '고칠 일지', '값도 그대로');
          eq(again.state.drafts.log.cond, 4, '컨디션도');
        });
      });
    });
  });

  test('v1.132 초안: 지워진 기록의 수정 상태는 되살리지 않는다', function () {
    return freshStore().then(function (store) {
      store.actions.setDraft({ cond: 4, minutes: 60 });
      var saved = store.actions.saveLog();
      return store.flush().then(function () {
        store.actions.startEditLog(saved.entity.id);
        /* 그 사이 다른 기기에서 지워진 상황 */
        store.actions.deleteLog(saved.entity.id);
        var api = BM.api.createLocal({ latency: 0 });
        var again = BM.store.createStore({ api: api });
        return again.actions.init().then(function () {
          eq(again.state.ui.editLogId, null, '없는 기록은 수정 모드로 열지 않는다');
        });
      });
    });
  });

  test('v1.132 초안: 다른 계정 초안·빈 초안은 쓰지 않는다', function () {
    return freshStore().then(function (store) {
      U.writeJSON('bm_draft_v1', { me: 'other_user_key', draft: { note: '남의 초안' }, editId: '', at: U.stamp() });
      var api = BM.api.createLocal({ latency: 0 });
      var again = BM.store.createStore({ api: api });
      return again.actions.init().then(function () {
        eq(again.state.drafts.log.note, '', '남의 초안은 무시');
        U.writeJSON('bm_draft_v1', { me: ME, draft: emptyDraft(), editId: '', at: U.stamp() });
        var api2 = BM.api.createLocal({ latency: 0 });
        var third = BM.store.createStore({ api: api2 });
        return third.actions.init().then(function () {
          eq(third.state.drafts.log.note, '', '빈 초안은 복원하지 않는다');
          eq(U.readJSON('bm_draft_v1', null), null, '빈 초안은 지운다');
        });
      });
    });
  });

  test('v1.132 초안: 초기화를 누르면 적어 둔 초안도 지운다', function () {
    return freshStore().then(function (store) {
      store.actions.setDraft({ note: '지울 초안' });
      store.actions.resetDraft();
      eq(store.state.drafts.log.note, '', '화면 비움');
      eq(U.readJSON('bm_draft_v1', null), null, '기기에도 남기지 않음');
      return store.flush();
    });
  });

  /* ============================================================
   * ④ 자랑하기 ↔ 공유 카드 연결
   * ============================================================ */

  test('v1.132 라켓: 자랑하기 카드 아래에 공유 카드 입구가 있다', function () {
    var html = RC.bragHtml();
    includes(html, 'data-rk-brag="1"', '자랑하기 그대로');
    includes(html, 'data-rk-share="1"', '공유 카드 입구');
    includes(html, '공유 카드로 만들기', '버튼 글자');
    var t1 = html.indexOf('내 라켓 자랑하기');
    var t2 = html.indexOf('공유 카드로 만들기');
    ok(t2 > t1, '자랑하기 아래에 온다');
  });

  test('v1.132 라켓: 공유 카드 입구는 인스타 공유 카드(라켓 옵션 포함)로 간다', function () {
    if (!hasNode) return;
    var js = readRoot('js/racketcustom.js');
    var at = js.indexOf("closest('[data-rk-share]')");
    ok(at > 0, '공유 카드 입구 처리');
    includes(js.slice(at, at + 420), 'BM.sharecard.open', '공유 카드 화면');
    includes(js.slice(at, at + 420), "mode: 'today'", '오늘 기록으로');
    var sc = readRoot('js/sharecard.js');
    includes(sc, 'racket: prefs.racket !== false', '내 3D 라켓 담기 옵션(기본 켜짐)');
    var css = readRoot('styles.css');
    includes(css, '.rkbrag__share', '보조 버튼 스타일');
  });

  /* ============================================================
   * ⑤ 내 친구 코드를 넣었을 때
   * ============================================================ */

  test('v1.132 친구 코드: 내 코드를 넣으면 내 코드라고 알려 준다', function () {
    var rows = BM.fixtures.demo();
    var st = stateOf(rows);
    var code = BM.views.friends.myCode(st);
    ok(code, '내 코드가 있다');
    var found = D.friendCodeFind(st.data.idx, '#' + code);
    eq(found.code, code, '코드를 읽는다');
    var html = BM.views.friends.resultHtml(st, found);
    includes(html, '내 코드예요', '안내');
    includes(html, '친구에게', '친구에게 알려 주세요');
    includes(html, '#' + code, '내 코드');
    includes(html, 'data-code-copy', '바로 복사');
    excludes(html, '찾지 못했어요', '더 이상 찾지 못했다고 하지 않는다');
  });

  test('v1.132 친구 코드: 남의 코드·없는 코드는 예전 그대로', function () {
    var rows = BM.fixtures.demo().concat([
      D.toRow({ type: '매칭프로필', id: 'mp_other', userKey: 'other_x', nick: '지호',
        createdAt: NOW + ' 10:00:00', payload: { region: '서울', level: 'C조', discipline: '복식' } })
    ]);
    var st = stateOf(rows);
    var otherCode = D.friendCodeOf('other_x');
    var mine = BM.views.friends.myCode(st);
    ok(otherCode && otherCode !== mine, '서로 다른 코드');
    var found = D.friendCodeFind(st.data.idx, otherCode);
    eq(found.matches.length, 1, '남의 코드는 찾는다');
    var html = BM.views.friends.resultHtml(st, found);
    includes(html, 'data-code-send', '남의 코드는 친구 요청');
    excludes(html, '내 코드예요', '내 코드 안내는 아님');

    /* 아무도 쓰지 않는 코드 — 디렉터리에 없는 4자리 */
    var used = {};
    D.friendCodeDirectory(st.data.idx).forEach(function (u) { used[u.code] = true; });
    var missing = '';
    var AL = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    for (var i = 0; i < 4 && !missing; i++) {
      for (var j = 0; j < AL.length && !missing; j++) {
        var c = AL.charAt(i) + AL.charAt(j) + AL.charAt(j) + AL.charAt(i);
        if (!used[c] && D.friendCodeParse(c)) missing = c;
      }
    }
    var nf = D.friendCodeFind(st.data.idx, missing);
    eq(nf.matches.length, 0, '없는 코드');
    var nfHtml = BM.views.friends.resultHtml(st, nf);
    includes(nfHtml, '찾지 못했어요', '없는 코드는 그대로 안내');
  });

  /* ============================================================
   * ⑥ 후기에 적은 체육관 이름 → 지도 검색
   * ============================================================ */

  var POSTS = [
    reviewPost('p1', '지호', '올림픽공원 배드민턴장', NOW + ' 09:00:00',
      '🏟️ 올림픽공원 배드민턴장\n바닥 좋아요\n코트가 넓고 조명이 밝아요', ['floor']),
    reviewPost('p2', '민호', '올림픽공원 배드민턴장', NOW + ' 10:00:00', '주차가 편했어요', ['parking']),
    reviewPost('p3', '나래', '광장동실내배드민턴장', NOW + ' 11:00:00', '역에서 가까워요', ['floor'])
  ];

  test('v1.132 지도: 후기에만 적힌 체육관을 이름별로 묶는다', function () {
    var list = BM.gyms.reviewGyms(POSTS);
    eq(list.length, 1, '목록(120곳)에 있는 곳은 빼고 한 곳');
    eq(list[0].name, '올림픽공원 배드민턴장', '이름');
    eq(list[0].count, 2, '후기 2건');
    eq(list[0].latest, NOW + ' 10:00:00', '최신 순 기준');
    eq(list[0].posts[0].id, 'p2', '최신 후기가 먼저');
    eq(BM.gyms.reviewGyms([]).length, 0, '후기가 없으면 빈 목록');
  });

  test('v1.132 지도: 검색어에 맞는 후기 체육관을 찾는다', function () {
    eq(BM.gyms.findReviewGyms(POSTS, '올림픽').length, 1, '이름 일부로 찾기');
    eq(BM.gyms.findReviewGyms(POSTS, '올림픽 공원').length, 1, '띄어쓰기가 달라도');
    eq(BM.gyms.findReviewGyms(POSTS, '망원').length, 0, '없는 이름은 빈 목록');
    eq(BM.gyms.findReviewGyms(POSTS, '올').length, 0, '한 글자로는 찾지 않는다');
    eq(BM.gyms.findReviewGyms(POSTS, '광장동').length, 0, '120곳에 있는 곳은 지도 핀으로');
  });

  test('v1.132 지도: 검색 후보에 "후기로 남은 곳"이 함께 나온다', function () {
    var html = BM.views.gyms.render({ scope: 'guest', posts: POSTS, query: '올림픽', suggestOpen: true });
    includes(html, 'data-gym-review-pick="올림픽공원 배드민턴장"', '후기 후보');
    includes(html, '후기로 남은 곳', '구분 줄');
    includes(html, '후기에서 적힌 곳 · 2건', '후기 수');
    includes(html, 'data-gymreviewhost', '안내 카드 자리');
  });

  test('v1.132 지도: 후기 체육관을 고르면 후기 카드가 열린다', function () {
    var html = BM.views.gyms.render({ scope: 'guest', posts: POSTS, reviewName: '올림픽공원 배드민턴장' });
    includes(html, 'data-gym-review-panel', '카드');
    includes(html, '지도 목록에 없는 곳 · 후기 2건', '설명');
    includes(html, '코트가 넓고 조명이 밝아요', '사람이 쓴 후기 본문');
    excludes(html, '🏟️ 올림픽공원 배드민턴장\n', '구조화 줄은 덜어 낸다');
    includes(html, '지호', '후기 쓴 사람');
    includes(html, '바닥 좋아요', '네 칸 요약');
    includes(html, 'data-gym-review-close', '목록으로 돌아가기');
  });

  test('v1.132 지도: 후기가 없어진 이름이면 카드를 그리지 않는다', function () {
    var html = BM.views.gyms.render({ scope: 'guest', posts: [], reviewName: '올림픽공원 배드민턴장' });
    excludes(html, 'data-gym-review-panel', '카드 없음');
  });

  test('v1.132 커뮤니티: 후기 이름에서 지도로 이어지는 링크', function () {
    includes(BM.views.gyms.reviewLink('올림픽공원 배드민턴장'), 'data-gym-review-open', '목록에 없으면 후기 링크');
    includes(BM.views.gyms.reviewLink('광장동실내배드민턴장'), 'data-gym-open', '목록에 있으면 지도 핀');
    eq(BM.views.gyms.reviewLink(''), '', '빈 이름은 링크 없음');

    var rows = [
      { type: '소셜', id: 'p1', userKey: 'other1', nick: '지호', text: '코트가 넓어요',
        createdAt: NOW + ' 09:00:00', plan: { topic: '체육관 후기', gym: { name: '올림픽공원 배드민턴장', floor: '좋아요' } } }
    ].map(function (e) { return D.toRow(e); });
    var st = {
      ready: true, mode: 'local', rows: rows,
      me: { key: ME, nick: '나래' },
      data: BM.store.derive(rows, ME),
      ui: { tab: 'community', composer: '', composerTopic: '체육관 후기', composerGym: {}, composerMeet: {} },
      drafts: { log: { date: NOW } }, stats: {}
    };
    var html = BM.views.community.render(st);
    includes(html, 'data-gym-review-open="올림픽공원 배드민턴장"', '후기 카드에서 지도로');
    var app = readRoot('app.js');
    includes(app, 'data-gym-review-open', '어느 화면에서든 눌러 지도');
    includes(app, 'BM.views.gyms.openReview', '후기 카드 열기');
    var css = readRoot('styles.css');
    includes(css, '.gymreviewpanel', '후기 카드 스타일');
    includes(css, '.gymsug__row--review', '후기 후보 스타일');
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
