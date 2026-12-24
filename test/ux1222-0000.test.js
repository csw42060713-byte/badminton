/* ============================================================
 * test/ux1222-0000.test.js — bm-v1.214.0 (2026-12-22 00:00)
 *
 *   ① v2.1 바탕화면 APK 라이브 반영 — js/wallpaper.js APK_URL · wp.html #apk ·
 *      js/racketcustom.js 폴백이 모두 새 Drive 링크(v2.2), 안내 문구 「앱(v2.2) 받기」
 *   ② Day 33 코딩 팁 — 기한 만료·상태 정리(Expire & Archive)
 *      · 지난 날짜('종료') 모집 글이 활성 개수·대기 배지·신청·수락·약속 응답에 섞이지 않는지
 *        (과거 날짜 테스트 픽스처 포함)
 *   ③ 1:1 매칭 편지지 — 날아오기·보내기 미리보기·받은 편지지 점검에서 고친 것들
 *      (메모 좌우 여백·한국어 단어 경계 줄바꿈·320 카드 이름 줄·크림 종이 톤·보낸 초안 정리)
 *   ④ 버전 동기화 — sw bm-v1.214.0 · app/push v1.214.0 · 3D REV 1.214.0 ·
 *      styles.css?v=20261222-3 · TWA 1.214.0(207) · README · 테스트 목록
 *
 *   실행: node test/run.js
 * ============================================================ */
(function (root) {
  'use strict';
  var BM = root.BM;
  var U = BM.util, D = BM.domain;
  var t = BM.test, test = t.test, eq = t.eq, ok = t.ok, includes = t.includes, excludes = t.excludes;
  var COM = BM.views.community, CH = BM.views.chat;

  var hasNode = false;
  try { hasNode = typeof require === 'function' && typeof root.__REPO_ROOT__ === 'string'; } catch (e) { hasNode = false; }

  function readRoot(file) {
    var fs = require('fs'), path = require('path');
    return fs.readFileSync(path.join(root.__REPO_ROOT__, file), 'utf8');
  }

  var APK_URL = 'https://drive.google.com/file/d/1WQqBbuqXJgx0qMvyavTSp_GTlhUBXISL/view?usp=drivesdk';
  var ME = { key: BM.seed.ME, nick: '나래', level: 'C조', discipline: '복식', region: '경기', club: '나래울', theme: { theme: 'th_night', avatar: '🦋' } };
  var GUEST = { key: 'u_day33_guest', nick: '신청자', level: 'C조', discipline: '복식', style: '공격형' };

  function copyOf(o) { return JSON.parse(JSON.stringify(o)); }
  function clearStorage() {
    ['bm_rows_v1', 'bm_queue_v1', 'bm_dedupe_v1', 'bm_cache_v1', 'bm_seen_v1', 'bm_me_v1', 'bm_mode_v1', 'bm_draft_v1']
      .forEach(function (k) { U.storage.removeItem(k); });
  }

  /* 날짜가 붙은 모집 일시 — 오늘 기준 앞날/지난날 */
  function whenDays(off, start, end) {
    return D.meetWhen.compose(U.ymd(U.addDays(new Date(), off)), start || '19:00', end || '21:00');
  }

  function meetRow(opts) {
    opts = opts || {};
    var meet = { when: opts.when || whenDays(7), place: '나래울 배드민턴장', cap: opts.cap || '4', level: 'C조', fee: '' };
    if (opts.closed) meet.closed = true;
    return D.toRow({
      id: opts.id || 'day33-post', type: '소셜', createdAt: U.stamp(), date: U.ymd(),
      nick: opts.nick || '모집왕', text: opts.text || '같이 치실 분 구해요', userKey: opts.userKey || 'u_day33_owner',
      plan: { topic: '게스트 모집', meet: meet }
    });
  }

  function guestRow(opts) {
    opts = opts || {};
    return D.toRow({
      id: opts.id || ('day33-app-' + Math.random().toString(36).slice(2, 7)),
      type: D.GUEST.type, createdAt: U.stamp(), date: U.ymd(),
      nick: opts.nick || GUEST.nick, userKey: opts.user || GUEST.key, target: opts.target || 'u_day33_owner',
      team: opts.post || 'day33-post',
      payload: { kind: opts.kind || D.GUEST.apply, note: opts.note || '같이 치고 싶어요', nick: opts.nick || GUEST.nick, level: 'C조', style: '공격형' }
    });
  }

  function profileRows() {
    return [
      D.toRow({ id: 'day33-pf-me', type: '프로필', createdAt: U.stamp(), date: U.ymd(), nick: '나래', userKey: ME.key, level: 'C조', discipline: '복식', theme: { theme: 'th_night', avatar: '🦋' } }),
      D.toRow({ id: 'day33-pf-owner', type: '프로필', createdAt: U.stamp(), date: U.ymd(), nick: '모집왕', userKey: 'u_day33_owner', level: 'B조', discipline: '복식' }),
      D.toRow({ id: 'day33-pf-guest', type: '프로필', createdAt: U.stamp(), date: U.ymd(), nick: GUEST.nick, userKey: GUEST.key, level: 'C조', discipline: '복식' })
    ];
  }

  function stateOf(rows, me, patch) {
    var st = {
      ready: true, mode: 'local', me: copyOf(me || ME), rows: rows,
      data: BM.store.derive(rows, (me || ME).key),
      drafts: { log: { date: U.ymd(), cond: 6, intensity: 6, minutes: 60, done: [], games: [{ a: '', b: '' }], pain: [], weakness: [], note: '' } },
      ui: {
        tab: 'community', chatRoom: null, chatOther: '', chatDraft: '', chatOpen: true,
        matchFilter: { level: '', region: '', discipline: '', query: '' }, matchTab: 'in',
        composer: '', composerTopic: '자유', composerMeet: {}, composerBolt: {}, replyTo: null
      },
      queue: [], locks: {}, stats: { writes: 0, blocked: 0, failed: 0 }, prefs: {}
    };
    if (patch) {
      Object.keys(patch).forEach(function (k) {
        if (k === 'ui') st.ui = Object.assign({}, st.ui, patch.ui);
        else st[k] = patch[k];
      });
    }
    return st;
  }

  function storeWith(rows, me) {
    clearStorage();
    U.writeJSON('bm_rows_v1', rows);
    var who = me || ME;
    var api = BM.api.createLocal({ latency: 0, meKey: who.key, me: { nick: who.nick, level: who.level || 'C조', discipline: who.discipline || '복식' } });
    var store = BM.store.createStore({ api: api });
    return store.actions.init().then(function () { return store; });
  }

  /* =========================================================
   * ① v2.1 바탕화면 APK 라이브 반영
   * ========================================================= */

  test('12-22 v2.1: wallpaper APK_URL · wp.html #apk · racketcustom 폴백이 모두 새 Drive 링크(v2.2)', function () {
    if (!hasNode) return;
    eq(BM.wallpaper.APK_URL, APK_URL, 'wallpaper.js APK_URL');
    var wp = readRoot('wp.html');
    var tag = (wp.match(/<a id="apk"[^>]*>/) || [''])[0];
    ok(tag.length > 0, 'wp.html #apk 링크 태그');
    includes(tag, 'href="' + APK_URL + '"', '#apk href = v2.1 Drive 링크');
    includes(wp, '⬇️ 셔틀릭스 통합 앱(v2.2 · vc216) 받기', '안내 문구 통합 앱 vc216');
    excludes(wp, '배경화면 앱(v2) 받기', '예전 v2 문구 없음');
    includes(readRoot('js/racketcustom.js'), "|| '" + APK_URL + "'", 'racketcustom.js 폴백도 같은 링크');
  });

  test('12-22 v2.1: 카드의 「배경화면 앱 받기」 링크도 같은 주소이고 v2.1 문구다', function () {
    var W = BM.wallpaper;
    var oldApp = W.appEnv, oldUA = root.navigator;
    try {
      W.appEnv = function () { return false; };
      root.navigator = { userAgent: 'Mozilla/5.0 (Linux; Android 14; SM-S918N) AppleWebKit/537.36 Chrome/131.0 Mobile Safari/537.36' };
      var html = BM.racketcustom.sheetBody({
        ready: true, mode: 'local', me: { key: BM.seed.ME, nick: '나래', theme: { theme: 'th_def', avatar: '🏸', role: 'club', gear: { custom: {} } }, gear: { custom: {} } },
        data: { records: [], idx: {}, hearts: { balance: 0 } },
        drafts: { log: {} }, ui: { tab: 'log', lastSavedLog: null }, routine: {}, stats: {}
      });
      var a = (html.match(/<a[^>]*rkwp__link--apk[^>]*>[^<]*<\/a>/) || [''])[0];
      includes(a, 'href="' + APK_URL + '"', '시트 카드 링크 주소');
      includes(a, '통합 앱 받기', '링크 이름은 통합 앱');
    } finally {
      W.appEnv = oldApp;
      if (oldUA === undefined) { try { delete root.navigator; } catch (e) { root.navigator = undefined; } } else root.navigator = oldUA;
    }
  });

  /* =========================================================
   * ② Day 33 — 과거 날짜 모집·약속은 활성 개수·신청·수락에서 빠진다
   * ========================================================= */

  test('12-22 Day 33: 과거 날짜 픽스처 — 어제 모집은 종료, 앞날 모집은 진행 중', function () {
    var past = meetRow({ id: 'p-past', when: whenDays(-1) });
    var next = meetRow({ id: 'p-next', when: whenDays(7) });
    var st = stateOf(profileRows().concat([past, next]));
    eq(D.meetStatus(st.data.idx, st.data.idx.byId['p-past'], ME.key).ended, true, '어제 모집 → 종료');
    eq(D.meetStatus(st.data.idx, st.data.idx.byId['p-next'], ME.key).ended, false, '앞날 모집 → 진행 중');
    eq(D.meetEnded({ when: '12/10(목) 19:00~21:00' }, new Date(2026, 11, 22, 0, 5)), true, '지난 날짜 문자열도 종료');
  });

  test('12-22 Day 33: 받은 게스트 신청(신청함)은 지난 모집의 신청을 빼고 센다', function () {
    var rows = profileRows().concat([
      meetRow({ id: 'p-past', when: whenDays(-2) }),
      meetRow({ id: 'p-next', when: whenDays(7) }),
      guestRow({ id: 'ap-past', post: 'p-past', user: 'u_day33_guest2', nick: '어제신청' }),
      guestRow({ id: 'ap-next', post: 'p-next', user: GUEST.key, nick: GUEST.nick })
    ]);
    var owner = { key: 'u_day33_owner', nick: '모집왕', level: 'B조', discipline: '복식', theme: { theme: 'th_night', avatar: '🏸' } };
    var st = stateOf(rows, owner);
    var inbox = D.guestInbox(st.data.idx, owner.key);
    eq(inbox.length, 1, '활성 신청함 1건(지난 모집 신청 제외)');
    eq(inbox[0].postId, 'p-next', '앞날 모집 신청만 남음');
    /* 채팅 목록의 받은 게스트 신청 신청함 */
    var list = CH.listHtml(st);
    includes(list, GUEST.nick, '활성 신청은 채팅 목록에 보임');
    excludes(list, '어제신청', '지난 모집의 신청은 신청함에 뜨지 않음');
    excludes(list, 'data-guest-apply="ap-past"', '지난 모집의 수락/거절 편지지 없음');
  });

  test('12-22 Day 33: 지난 모집 카드·단체방의 활성 신청 개수에서 지난 신청을 뺀다', function () {
    var rows = profileRows().concat([
      meetRow({ id: 'p-past', when: whenDays(-2) }),
      guestRow({ id: 'ap-past', post: 'p-past', user: GUEST.key, nick: GUEST.nick })
    ]);
    var st = stateOf(rows, { key: 'u_day33_owner', nick: '모집왕', level: 'B조', discipline: '복식', theme: { theme: 'th_night', avatar: '🏸' } });
    var card = COM.render(st);
    includes(card, 'pill--ended', '종료 배지');
    excludes(card, '신청 1건', '종료 글 카드에는 활성 신청 개수 없음');
    includes(card, 'data-vite-members="p-past"', '명단 보기 입구는 남음');
    /* 단체방 모집 현황 줄 */
    st.ui.chatRoom = 'p-past';
    var room = CH.roomHtml(st);
    includes(room, 'data-ended="1"', '단체방 종료 표시');
    excludes(room, 'dm__meetbar-n', '종료 단체방 모집 현황의 활성 신청 개수 없음');
  });

  test('12-22 Day 33: 지난 모집 명단 시트에서는 신청을 수락/거절하지 않고 지난 기록으로만 보여 준다', function () {
    var rows = profileRows().concat([
      meetRow({ id: 'p-past', when: whenDays(-2) }),
      guestRow({ id: 'ap-past', post: 'p-past', user: GUEST.key, nick: GUEST.nick, note: '지난주에 신청했어요' })
    ]);
    var st = stateOf(rows, { key: 'u_day33_owner', nick: '모집왕', level: 'B조', discipline: '복식', theme: { theme: 'th_night', avatar: '🏸' } });
    var sheet = COM._membersBody(st, 'p-past');
    includes(sheet, 'members__req--ended', '지난 신청 줄 모양');
    includes(sheet, 'data-guest-ended="1"', '지난 모집 안내 줄');
    includes(sheet, '지난 모집 · 답하지 않은 신청이에요', '왜 단추가 없는지 한 줄');
    excludes(sheet, 'data-guest-accept', '수락 단추 없음');
    excludes(sheet, 'data-guest-reject', '거절 단추 없음');
    includes(sheet, '지난 모집의 신청', '구역 이름은 지난 신청으로');
    excludes(sheet, '답 기다리는 신청', '활성 대기 개수에 넣지 않음');
    includes(sheet, '지난주에 신청했어요', '남긴 한마디는 기록으로 남음');
  });

  test('12-22 Day 33: 진행 중 모집의 명단 시트는 예전처럼 수락/거절 단추와 대기 개수를 보여 준다', function () {
    var rows = profileRows().concat([
      meetRow({ id: 'p-next', when: whenDays(7) }),
      guestRow({ id: 'ap-next', post: 'p-next', user: GUEST.key, nick: GUEST.nick })
    ]);
    var st = stateOf(rows, { key: 'u_day33_owner', nick: '모집왕', level: 'B조', discipline: '복식', theme: { theme: 'th_night', avatar: '🏸' } });
    var sheet = COM._membersBody(st, 'p-next');
    includes(sheet, 'data-guest-accept', '수락 단추');
    includes(sheet, 'data-guest-reject', '거절 단추');
    includes(sheet, '답 기다리는 신청 1건', '대기 개수');
    includes(sheet, '받은 게스트 신청 <b>1건</b>', '받은 신청 구역');
    excludes(sheet, 'members__req--ended', '지난 신청 모양 아님');
  });

  test('12-22 Day 33: store.applyGuest — 지난 모집에는 참여 신청이 닿지 않는다(화면 단추는 이미 잠김)', function () {
    var rows = profileRows().concat([meetRow({ id: 'p-past', when: whenDays(-2) })]);
    return storeWith(rows, GUEST).then(function (store) {
      var res = store.actions.applyGuest('p-past', '신청합니다');
      eq(res.ok, false, '지난 모집 신청 거절');
      eq(res.reason, 'ended', '이유: 지난 모집');
      eq(D.guestState(store.state.idx, 'p-past', GUEST.key).status, '', '행이 생기지 않음');
      return store.flush();
    });
  });

  test('12-22 Day 33: store.respondGuest — 지난 모집의 신청은 수락되지 않는다', function () {
    var rows = profileRows().concat([
      meetRow({ id: 'p-past', when: whenDays(-2) }),
      guestRow({ id: 'ap-past', post: 'p-past', user: GUEST.key, nick: GUEST.nick })
    ]);
    return storeWith(rows, { key: 'u_day33_owner', nick: '모집왕', level: 'B조', discipline: '복식' }).then(function (store) {
      var res = store.actions.respondGuest('ap-past', true);
      eq(res.ok, false, '지난 모집 수락 거절');
      eq(res.reason, 'ended', '이유: 지난 모집');
      eq(D.guestState(store.state.idx, 'p-past', GUEST.key).status, '대기', '상태 그대로');
      return store.flush();
    });
  });

  test('12-22 Day 33: 지도 안 게스트 모집 — 활성 개수는 진행 중만, 지난 모집은 접어 둔 지난 기록으로', function () {
    var G = BM.gyms;
    function post(id, place, when) {
      return {
        id: id, type: '소셜', userKey: 'u_day33_owner', nick: '모집왕', createdAt: '2026-12-20 10:00:00',
        text: '', topic: '게스트 모집', meet: { when: when, place: place, cap: '4', fee: '' }
      };
    }
    var active = post('gp-next', '마포구민체육센터', whenDays(5));
    var ended = post('gp-past', '마포구민체육센터', whenDays(-3));
    var html = BM.views.gyms.render({ scope: 'demo_me', now: new Date(), posts: [active, ended] });
    includes(html, '반경 5km 안 모집 <b>1건</b>', '활성 모집 1건');
    includes(html, '지난 모집 1건', '지난 모집 따로 셈');
    includes(html, 'data-recruit-past', '접어 둔 지난 모집');
    includes(html, 'data-gym-recruit-open="gp-next"', '활성 모집은 열기 단추');
    excludes(html, 'data-gym-recruit-open="gp-past"', '지난 모집은 참여 문의 없음');
    includes(html, 'data-gym-recruit-ended="gp-past"', '지난 모집은 종료 표시');
    includes(html, 'pill--ended', '종료 배지');
    /* 체육관 카드 배지는 진행 중만 센다 — 2건이 아니라 1건 */
    includes(html, '모집 1', '체육관 카드 모집 배지 1');
    excludes(html, '모집 2', '지난 모집을 배지에 더하지 않음');
    includes(html, '이 체육관에서 게스트 모집 · 1건', '카드 버튼 문구 1건');
    void G;
  });

  test('12-22 Day 33: 코트 약속 — 이미 지난 약속은 지난 약속으로 구분하고 좋아요/시간 조정·새 지난 약속을 막는다', function () {
    var now = new Date();
    var past = U.ymd(U.addDays(now, -2));
    var future = U.ymd(U.addDays(now, 5));
    eq(D.apptPast({ date: past, time: '19:00' }, now), true, '이틀 전 약속은 지남');
    eq(D.apptPast({ date: future, time: '19:00' }, now), false, '닷새 뒤 약속은 아님');
    eq(D.apptPast({ date: U.ymd(now), time: '00:00' }, new Date(now.getTime() + 60000)), true, '오늘 이른 시간은 지남');
    eq(D.apptPast({ date: '이상한날', time: '19:00' }, now), false, '날짜를 못 읽으면 단정하지 않음');
    eq(D.apptPast(null, now), false, 'null 안전');

    /* 대화방에 지난 약속 카드 → 버튼 없이 지난 약속 */
    var pastMsgs = [{ id: 'm1', userKey: 'u_other33', nick: '상대', text: D.apptText({ id: 'ap-past', gym: '나래울체육관', date: past, time: '19:00' }), createdAt: '2026-12-18 09:00:00' }];
    var st = stateOf(profileRows(), ME, {});
    st.data = { idx: D.index(profileRows().concat([
      D.toRow({ id: 'mm33', type: '매칭신청', createdAt: U.stamp(), userKey: ME.key, target: 'u_other33', status: '수락', payload: { heartCost: 2, payOn: 'accept', charged: 0 } })
    ]).map(D.fromRow)), threads: [{ roomId: 'r33', other: 'u_other33', kind: 'match', messages: pastMsgs, last: pastMsgs[0], unread: 0 }], matchProfiles: [] };
    st.ui.chatRoom = 'r33'; st.ui.chatOther = 'u_other33';
    var html = CH.roomHtml(st);
    includes(html, 'aptcard--past', '지난 약속 카드');
    includes(html, '지난 약속', '지난 약속 표시');
    excludes(html, 'data-apt-ok="ap-past"', '좋아요 단추 없음');
    excludes(html, 'data-apt-adjust="ap-past"', '시간 조정 단추 없음');

    /* 앞날 약속 카드는 예전처럼 좋아요/시간 조정 */
    var futMsgs = [{ id: 'm2', userKey: 'u_other33', nick: '상대', text: D.apptText({ id: 'ap-fut', gym: '나래울체육관', date: future, time: '19:00' }), createdAt: '2026-12-21 09:00:00' }];
    st.data.threads[0].messages = futMsgs; st.data.threads[0].last = futMsgs[0];
    var futHtml = CH.roomHtml(st);
    includes(futHtml, 'data-apt-ok="ap-fut"', '앞날 약속 좋아요 단추');
    includes(futHtml, 'data-apt-adjust="ap-fut"', '앞날 약속 시간 조정 단추');
    excludes(futHtml, 'aptcard--past', '앞날 약속은 지난 약속 아님');
    /* 기본값이 지난 시간이 되지 않는다 */
    var def = CH.apptDefaults(st, 'u_other33');
    eq(D.apptPast(def, now), false, '약속 시트 기본값은 지나지 않은 시각');
  });

  test('12-22 Day 33: store.sendAppt · respondAppt — 지난 날짜 약속은 보내지도, 답하지도 않는다', function () {
    var rows = profileRows().concat([
      D.toRow({ id: 'p-other33', type: '프로필', createdAt: U.stamp(), date: U.ymd(), nick: '상대', userKey: 'u_other33', level: 'C조', discipline: '복식' }),
      D.toRow({ id: 'mm33', type: '매칭신청', createdAt: U.stamp(), date: U.ymd(), nick: '나래', userKey: ME.key, target: 'u_other33', status: '수락', payload: { heartCost: 2, payOn: 'accept', charged: 0 } })
    ]);
    var pastDate = U.ymd(U.addDays(new Date(), -2));
    var futDate = U.ymd(U.addDays(new Date(), 5));
    return storeWith(rows, ME).then(function (store) {
      var bad = store.actions.sendAppt('mm33', 'u_other33', { gym: '나래울체육관', date: pastDate, time: '19:00' });
      eq(bad.ok, false, '지난 날짜 약속 전송 거절');
      eq(bad.reason, 'past', '이유: 지난 날짜');
      store.state.locks = {};
      var good = store.actions.sendAppt('mm33', 'u_other33', { gym: '나래울체육관', date: futDate, time: '19:00' });
      ok(good.ok, '앞날 약속 전송');
      return store.flush();
    }).then(function () {
      /* 대화에 이미 남아 있는 지난 약속 카드에는 답하지 않는다 */
      var rows2 = rows.concat([
        D.toRow({ id: 'm-past-card', type: '매칭채팅', createdAt: U.stamp(), date: U.ymd(), nick: '상대', userKey: 'u_other33',
          target: ME.key, team: 'mm33', text: D.apptText({ id: 'ap-old', gym: '나래울체육관', date: pastDate, time: '19:00' }) })
      ]);
      return storeWith(rows2, ME);
    }).then(function (store2) {
      var res = store2.actions.respondAppt('mm33', 'u_other33', 'ap-old', 'ok');
      eq(res.ok, false, '지난 약속 카드에 답하지 않음');
      eq(res.reason, 'past', '이유: 지난 약속');
      store2.state.locks = {};
      var adj = store2.actions.respondAppt('mm33', 'u_other33', 'ap-old', 'adjust');
      eq(adj.reason, 'past', '시간 조정도 답하지 않음');
      return store2.flush();
    });
  });

  /* =========================================================
   * ③ 1:1 매칭 편지지 — 고친 것들
   * ========================================================= */

  test('12-22 편지지: 날아오는 편지지 메모(blockquote) 좌우 여백을 걷고 한국어 단어 경계로 줄바꿈한다', function () {
    if (!hasNode) return;
    var css = readRoot('styles.css');
    var m = css.match(/\.lfly__note\s*\{[^}]*\}/);
    ok(m, '.lfly__note 규칙');
    includes(m[0], 'margin: 12px 0 0;', 'blockquote 기본 좌우 40px 여백 제거');
    includes(m[0], 'word-break: keep-all', '한국어 단어 경계 줄바꿈');
    includes(css, '.lfly:not(.is-open):not(.is-static) .lfly__paper { pointer-events: none; }', '펼치기 전 편지지가 클릭을 가로채지 않음');
    includes(css, '.lettermail__note, .letter__note, .env__note', '상세 편지지·카드·봉투 미리보기에도 keep-all');
  });

  test('12-22 편지지: 보내는 봉투 미리보기는 받는 편지와 같은 크림 종이 톤이다', function () {
    if (!hasNode) return;
    var css = readRoot('styles.css');
    var m = css.match(/\.env\s*\{[^}]*\}/);
    ok(m, '.env 규칙');
    includes(m[0], '--env-paper: #fdf7e8', '날아오는 편지(--paper)와 같은 크림 톤');
    includes(m[0], 'linear-gradient(180deg, var(--env-paper), var(--env-paper-2))', '종이 그라데이션');
    includes(css, '.env__stamp', '우표');
    includes(css, 'color: var(--env-wax)', '우표는 밀랍 인장 색');
  });

  test('12-22 편지지: 목록 카드는 지도 링크 없이 짧은 한 줄 정보 · 320px 이름 줄 정리', function () {
    var rows = profileRows().concat([
      D.toRow({ id: 'day33-mp-guest', type: '매칭프로필', createdAt: U.stamp(), userKey: GUEST.key, nick: GUEST.nick,
        payload: { level: 'C조', discipline: '복식', region: '경기', club: '나래울 배드민턴장', availability: '주말', experience: '2~5년', style: '공격형', gender: '남성', avatar: '🐧' } }),
      D.toRow({ id: 'req-day33', type: '매칭신청', createdAt: U.stamp(), date: U.ymd(), nick: GUEST.nick, userKey: GUEST.key, target: ME.key, status: '대기', payload: { note: '토요일 오전 어떠세요?', heartCost: 2, payOn: 'accept' } })
    ]);
    var st = stateOf(rows, ME, { ui: { matchTab: 'in' } });
    var r = (st.data.requests || []).filter(function (x) { return x.id === 'req-day33'; })[0];
    var html = BM.views.matching.letterHtml(st, r);
    includes(html, '<p class="letter__meta">경기 · 나래울 배드민턴장 · 복식 · 주말</p>', '짧은 한 줄 정보');
    excludes(html.slice(html.indexOf('letter__top'), html.indexOf('letter__note')), 'views.gyms.link', '카드에 지도 링크 없음');
    excludes(html.slice(html.indexOf('letter__top'), html.indexOf('letter__note')), '지도', '카드에 지도 칩 없음');
    var css = readRoot('styles.css');
    includes(css, '@media (max-width: 350px)', '320px 미디어쿼리');
    includes(css, '.letter__who { flex: 1 1 auto; }', '320px 이름 칸이 내용 폭을 가짐');
    includes(css, '.letter__stamp { order: 3; margin-left: auto;', '320px 우표는 이름 아래 줄');
  });

  test('12-22 편지지: 보낸 한마디 초안은 전송 성공 뒤 지워지고, 빈 한마디·XSS 도 그대로 안전하다', function () {
    if (!hasNode) return;
    var src = readRoot('js/views/matching.js');
    includes(src, 'delete noteDrafts[p.userKey]', '전송 성공 시 임시 저장 삭제');
    includes(src, '한마디 없이 보낸 요청이에요', '빈 한마디 안내');
    var rows = profileRows().concat([
      D.toRow({ id: 'req-xss', type: '매칭신청', createdAt: U.stamp(), date: U.ymd(), nick: '상대', userKey: GUEST.key, target: ME.key, status: '대기',
        payload: { note: '<img src=x onerror=window.__xss=1>', heartCost: 2, payOn: 'accept' } })
    ]);
    var st = stateOf(rows, ME, { ui: { matchTab: 'in' } });
    var r = (st.data.requests || []).filter(function (x) { return x.id === 'req-xss'; })[0];
    var html = BM.views.matching.letterHtml(st, r);
    excludes(html, '<img src=x', '한마디는 태그로 열리지 않음');
    includes(html, '&lt;img src=x', '이스케이프된 글자');
    var lf = BM.letterFly.paperHtml(st, r, { extra: 1 });
    excludes(lf, '<img src=x', '날아오는 편지지도 이스케이프');
    includes(lf, '외 1건의 새 요청이 더 있어요', '추가 새 요청 안내');
  });

  test('12-22 편지지: 보내기 → 중복 차단 → 취소 → 상대 수락(대화 열림) 흐름이 그대로다', function () {
    var rows = profileRows().concat([
      D.toRow({ id: 'day33-mp-a', type: '매칭프로필', createdAt: U.stamp(), userKey: 'u_day33_a', nick: '콕집사',
        payload: { level: 'B조', discipline: '복식', region: '경기', club: '나래울', availability: '주말', experience: '2~5년', style: '공격형', gender: '남성', avatar: '🐧' } })
    ]);
    return storeWith(rows, ME).then(function (store) {
      var sent = store.actions.requestMatch('u_day33_a', '토요일 오전 10시에 같이 쳐요');
      ok(sent && sent.ok, '편지지 요청 전송');
      store.state.locks = {};
      eq(store.actions.requestMatch('u_day33_a', '또 보내기').reason, 'already', '중복 전송 차단');
      var req = (store.state.data.requests || []).filter(function (r) { return r.userKey === ME.key && r.target === 'u_day33_a'; })[0];
      ok(req, '보낸 요청 행');
      eq(req.status, '대기', '대기 상태');
      eq(req.payload.note, '토요일 오전 10시에 같이 쳐요', '한마디 저장');
      store.state.locks = {};
      var cancel = store.actions.cancelMatch(req.id);
      ok(cancel && cancel.ok, '보낸 요청 취소');
      eq(D.fromRow(store.state.rows.filter(function (x) { return x[D.COL['ID']] === req.id; })[0]).status, '취소', '취소 상태 보존(행 유지)');
      /* 취소 뒤 같은 상대에게 다시 보낼 수 있다 */
      store.state.locks = {};
      var again = store.actions.requestMatch('u_day33_a', '다시 보내요');
      ok(again && again.ok, '취소 뒤 재전송 가능');
      var againReq = (store.state.data.requests || []).filter(function (r) { return r.userKey === ME.key && r.target === 'u_day33_a' && r.status === '대기'; })[0];
      ok(againReq, '새 대기 요청');
      return store.flush().then(function () { return { store: store, reqId: againReq.id }; });
    }).then(function (x) {
      /* 받는 사람(콕집사)의 저장소에서 수락하면 대화방이 열린다 */
      var rows2 = x.store.state.rows.slice();
      return storeWith(rows2, { key: 'u_day33_a', nick: '콕집사', level: 'B조', discipline: '복식' }).then(function (recv) {
        var res = recv.actions.respondMatch(x.reqId, '수락');
        ok(res && res.ok, '상대가 수락');
        ok(D.canChatWith(recv.state.idx, 'u_day33_a', ME.key), '수락하면 대화 가능');
        return recv.flush();
      });
    });
  });

  /* =========================================================
   * ④ 버전 동기화
   * ========================================================= */

  test('12-22 버전: sw · app · push · 3D REV · 스타일 캐시 · TWA · README · 테스트 목록', function () {
    if (!hasNode) return;
    includes(readRoot('sw.js'), "var VERSION = 'bm-v1.223.0'", 'sw.js');
    includes(readRoot('app.js'), "version: 'v1.223.0'", 'app.js');
    includes(readRoot('js/push.js'), "version: 'v1.223.0'", 'push.js');
    includes(readRoot('js/racket3d.js'), "var REV = '1.223.0'", '3D 모듈');
    includes(readRoot('index.html'), 'styles.css?v=20261224-2', '스타일 캐시');
    eq((readRoot('index.html').match(/styles\.css\?v=/g) || []).length, 1, '스타일 캐시 한 곳만');
    var twa = JSON.parse(readRoot('twa-manifest.json'));
    eq(twa.appVersionName, '1.223.0', 'TWA 버전');
    eq(twa.appVersionCode, 220, 'TWA 버전 코드(206 + 1)');
    eq(twa.appVersion, '1.223.0', 'TWA appVersion');
    includes(readRoot('README.md'), 'bm-v1.223.0', 'README');
    includes(readRoot('test/run.js'), "'test/ux1222-0000.test.js'", '테스트 목록');
    includes(readRoot('sw.js'), 'v=20261222-2', '서비스워커 이력');
    excludes(readRoot('sw.js'), "var VERSION = 'bm-v1.211.0'", '이전 버전 VERSION 없음');
  });

  test('12-22 보존: 107품목·서버 가격표·AI 카드·wallpaper 모듈·기존 기능은 그대로', function () {
    if (!hasNode) return;
    var RC0 = BM.racketcustom;
    var parts = 0;
    Object.keys(RC0.PARTS).forEach(function (s) { parts += RC0.itemsOf(s).length; });
    eq(parts + Object.keys(RC0.BODIES).length, 107, '107품목');
    includes(readRoot('supabase/heart-rpc-v1.221-all.sql'), '107품목', '서버 가격표 107품목');
    includes(readRoot('js/ai.js'), 'smashDefenseGuide', '스매시 수비 가이드 유지');
    includes(readRoot('js/ai.js'), 'hipGroinAdductorGuide', '고관절·내전근 가이드 유지');
    eq(BM.wallpaper.SCHEME, 'shuttlix', '통합 앱 스킴');
    eq(BM.wallpaper.PKG, 'io.github.csw42060713_byte.badminton', '통합 앱 패키지');
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
