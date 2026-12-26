/* ============================================================
 * test/v1165.test.js — bm-v1.168.0 (2026-12-10 아침 동호인 사용성 점검 3건 미리보기)
 *
 *   ① 1:1 채팅 대화방 상단 — '매칭 오래전' 고정 & 보낸 뒤 이전 안내 잔존
 *      · chatPresenceOf: 방 안 마지막 말풍선이 내 것/상대 것, 언제인지로 '방금 보냄'·'어제 답장'
 *      · 상대가 지금 활동 중이면 활동 상태를 그대로 (답장을 약속하는 말은 쓰지 않는다)
 *      · 보낸 뒤에는 '메시지를 고친 뒤 보내 주세요' 토스트를 지우고 지금 사실로 바꾼다
 *   ② 코치 피드백 전송 후 체험 모드 안내
 *      · 코치 탭·코치 대화방에 '체험 모드라 실제 코치에게 가고 답장도 오지 않는다'를 한 줄로
 *   ③ MY › 내 라켓 · 스트링 — 한 번에 한 자루만 펼침 + [↑ 메인으로]로 순서 바꾸기
 *   ④ 버전(bm-v1.168.0 · styles v=20261210-3 · TWA 160)
 *
 *   실행: node test/run.js
 * ============================================================ */
(function (root) {
  'use strict';
  var BM = root.BM;
  var U = BM.util, D = BM.domain;
  var t = BM.test, test = t.test, eq = t.eq, ok = t.ok, includes = t.includes, excludes = t.excludes;

  function readRoot(file) {
    var fs = require('fs'), path = require('path');
    return fs.readFileSync(path.join(root.__REPO_ROOT__, file), 'utf8');
  }
  function readJson(file) { return JSON.parse(readRoot(file)); }

  var ME = 'u_1210_me';
  var OTHER = 'u_1210_bus';
  var NOW = new Date(2026, 11, 10, 8, 40, 0, 0);      /* 12-10 아침 08:40 */

  function stampAt(base, minsAgo) {
    var d = new Date(base.getTime() - minsAgo * 60000);
    var p2 = function (n) { return String(n).padStart(2, '0'); };
    return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()) + ' ' +
      p2(d.getHours()) + ':' + p2(d.getMinutes()) + ':00';
  }
  function ago(mins, base) { return stampAt(base || new Date(), mins); }

  /* opts.messages: [{ mine: true, mins: 2 }] · opts.activity: [{ mins: 1, type: '기록' }]
   * 기준 시각(base)에서 몇 분 전인지로 적어 두면, 계산 테스트는 NOW, 화면 테스트는 지금으로 돌립니다. */
  function rowsOf(opts) {
    opts = opts || {};
    var base = opts.base || new Date();
    var rows = [];
    rows.push(D.toRow({ id: 'pf_me_1210', type: '프로필', createdAt: stampAt(base, 60 * 24 * 40), nick: '조환비', userKey: ME,
      level: 'C조', discipline: '복식', theme: { theme: 'th_def', avatar: '🦋' } }));
    /* 상대 — 오래 전에 가입하고 남긴 행이 거의 없는 사람(예전 화면이 '오래전'으로 굳던 자리) */
    rows.push(D.toRow({ id: 'pf_bus_1210', type: '프로필', createdAt: stampAt(base, 60 * 24 * 40), nick: '셔틀버스', userKey: OTHER,
      level: 'C조', discipline: '복식', theme: { theme: 'th_def', avatar: '🚌' } }));
    rows.push(D.toRow({ id: 'mt_bus_1210', type: '매칭신청', createdAt: stampAt(base, 60 * 24 * 30), nick: '셔틀버스',
      userKey: OTHER, target: ME, status: '수락', payload: { status: '수락' } }));
    (opts.messages || []).forEach(function (m, i) {
      rows.push(D.toRow({ id: 'msg_1210_' + i, type: '매칭채팅', createdAt: stampAt(base, m.mins || 0), nick: m.mine ? '조환비' : '셔틀버스',
        userKey: m.mine ? ME : OTHER, target: m.mine ? OTHER : ME, team: 'mt_bus_1210', text: m.text || ('메시지 ' + i) }));
    });
    (opts.activity || []).forEach(function (a, i) {
      rows.push(D.toRow({ id: 'act_1210_' + i, type: a.type || '기록', createdAt: stampAt(base, a.mins || 0), userKey: OTHER, nick: '셔틀버스',
        date: stampAt(base, a.mins || 0).slice(0, 10), cond: 6, intensity: 6, minutes: 60 }));
    });
    return rows;
  }

  function stateOf(opts) {
    opts = opts || {};
    opts.base = opts.base || new Date();
    var rows = rowsOf(opts);
    var data = BM.store.derive(rows, ME);
    return {
      ready: true, mode: 'local', rows: rows, data: data,
      me: { key: ME, nick: '조환비', level: 'C조', discipline: '복식', theme: { theme: 'th_def' } },
      drafts: {}, queue: [], locks: {}, syncState: 'idle', syncError: null, lastSync: '',
      stats: { writes: 0, blocked: 0, failed: 0 }, prefs: {},
      ui: { tab: 'matching', chatRoom: 'mt_bus_1210', chatOther: OTHER, chatOpen: true, chatDraft: '',
        matchFilter: { level: '전체', region: '전체', discipline: '전체' } }
    };
  }

  /* 방 안 말풍선 배열 — state.data.threads 에서 그대로 꺼냅니다 */
  function messagesOf(state, roomId) {
    var th = (state.data.threads || []).filter(function (x) { return String(x.roomId) === String(roomId); })[0];
    return (th && th.messages) || [];
  }

  function pres(opts) {
    var state = stateOf(Object.assign({}, opts || {}, { base: NOW }));
    return D.chatPresenceOf(state.data.idx, OTHER, messagesOf(state, 'mt_bus_1210'), ME, NOW.getTime());
  }

  /* =========================================================
   * ① 대화방 상태 — 마지막 말풍선을 먼저 본다
   * ========================================================= */

  test('v1.165 채팅: 방금 보낸 내 말이 있으면 상단이 방금 보냄이 된다', function () {
    var p = pres({ messages: [{ mine: true, mins: 1 }] });
    eq(p.label, '방금 보냄', '문구');
    eq(p.state, 'sent', '보낸 쪽 표시');
    eq(p.mine, true, '내 말풍선');
  });

  test('v1.165 채팅: 보낸 지 몇 분·어제 지난 말도 그 시각으로 보여 준다', function () {
    eq(pres({ messages: [{ mine: true, mins: 45 }] }).label, '45분 전 보냄', '45분');
    eq(pres({ messages: [{ mine: true, mins: 60 * 26 }] }).label, '어제 보냄', '어제');
    eq(pres({ messages: [{ mine: true, mins: 60 * 24 * 3 }] }).label, '3일 전 보냄', '3일');
  });

  test('v1.165 채팅: 상대가 답한 방은 답장 시각으로 보여 준다', function () {
    var p = pres({ messages: [{ mine: true, mins: 60 }, { mine: false, mins: 30 }] });
    eq(p.label, '30분 전 답장', '최신 말이 상대 것');
    eq(p.state, 'minutes', '답장 상태');
    eq(pres({ messages: [{ mine: false, mins: 60 * 24 * 4 }] }).label, '4일 전 답장', '4일 전 답장');
    eq(pres({ messages: [{ mine: false, mins: 180 }] }).label, '오늘 답장', '같은 날 답장');
    /* 방금 답한 방은 그 사람이 곧 활동 중이라 활동 중으로 보입니다(같은 사실을 두 번 말하지 않음) */
    eq(pres({ messages: [{ mine: true, mins: 30 }, { mine: false, mins: 3 }] }).label, '활동 중', '방금 답장은 활동 중');
  });

  test('v1.165 채팅: 일주일을 넘긴 대화는 휴식 중으로만 적는다 (12-24 18시 점검)', function () {
    var p = pres({ messages: [{ mine: false, mins: 60 * 24 * 12 }] });
    eq(p.label, '휴식 중', '12일 — 매칭과 같은 말');
    eq(p.state, 'old', '옛 상태');
  });

  test('v1.165 채팅: 말풍선이 없으면 그 사람의 활동 상태를 그대로 쓴다', function () {
    eq(pres({}).label, '오래전', '30일 전 매칭 신청만 있으면 예전처럼 오래전');
    var state = stateOf({});
    eq(D.presenceOf(state.data.idx, 'u_1210_nobody').label, '활동 정보 없음', '남긴 행이 아예 없으면 활동 정보 없음');
  });

  test('v1.165 채팅: 상대가 지금 활동 중이면 활동 중을 먼저 보여 준다', function () {
    var p = pres({ messages: [{ mine: true, mins: 60 * 24 * 2 }], activity: [{ mins: 1 }] });
    eq(p.label, '활동 중', '지금 접속이면 활동 중');
    eq(p.state, 'on', '활동 중 상태');
  });

  test('v1.165 채팅: 대화방 상단이 방금 보냄이고 매칭 오래전이 남지 않는다', function () {
    var state = stateOf({ messages: [{ mine: true, mins: 2 }] });
    var html = BM.views.chat.roomHtml(state);
    includes(html, '방금 보냄', '상단 상태');
    excludes(html, '오래전', '오래전이 남지 않는다');
    includes(html, 'presence--head', '상단 상태 자리 그대로');
  });

  test('v1.165 채팅: 대화 목록 줄도 같은 규칙으로 적는다', function () {
    var state = stateOf({ messages: [{ mine: true, mins: 2 }] });
    var list = BM.views.chat.listHtml(state);
    includes(list, '방금 보냄', '목록 줄 상태');
    excludes(list, '오래전', '목록에도 오래전 없음');
  });

  test('v1.165 채팅: 예전 그대로 말풍선이 없으면 상단도 활동 상태를 쓴다', function () {
    var state = stateOf({ activity: [{ mins: 60 * 24 * 40 }] });
    var html = BM.views.chat.roomHtml(state);
    includes(html, '오래전', '말풍선이 없으면 그 사람 활동 그대로');
  });

  /* =========================================================
   * ①-b 보낸 뒤 안내 초기화 — 코치가 채워 둔 안내가 남지 않는다
   * ========================================================= */

  test('v1.165 채팅: 보내면 이전 안내를 지우고 코치 방은 지금 사실로 바꾼다', function () {
    var chat = readRoot('js/views/chat.js');
    includes(chat, 'UI.toastClear()', '보낸 뒤 이전 토스트를 지운다');
    includes(chat, '보냈어요 · 체험 모드라 실제 코치 답장은 오지 않아요', '체험 모드 코치 방 안내');
    var ui = readRoot('js/ui.js');
    includes(ui, 'function toastClear', '지우는 함수');
    includes(ui, 'toast: toast, toastClear: toastClear', '밖에서 쓸 수 있게');
    var coach = readRoot('js/views/coach.js');
    includes(coach, '일지 요약을 채웠어요 · 확인하고 보내기', '요청할 때 무엇을 해 둔 것인지');
    excludes(coach, "UI.toast('메시지를 고친 뒤 보내 주세요')", '예전 안내는 더 띄우지 않는다');
  });

  /* =========================================================
   * ② 코치 피드백 뒤 체험 모드 안내
   * ========================================================= */

  function withSession(sess, fn) {
    var prev = U.readJSON(BM.auth.SESSION_KEY, null);
    if (sess) U.writeJSON(BM.auth.SESSION_KEY, sess); else U.storage.removeItem(BM.auth.SESSION_KEY);
    try { return fn(); } finally {
      if (prev) U.writeJSON(BM.auth.SESSION_KEY, prev); else U.storage.removeItem(BM.auth.SESSION_KEY);
    }
  }

  function coachTabState() {
    var rows = rowsOf({});
    var base = new Date();
    rows.push(D.toRow({ id: 'pf_coach_1210', type: '프로필', createdAt: stampAt(base, 60 * 24 * 20), nick: '네트앞여우',
      userKey: 'u_1210_coach', level: '선수부', discipline: '단식', theme: { theme: 'th_def', avatar: '🦉' } }));
    rows.push(D.toRow({ id: 'mt_mentor_1210', type: '멘토신청', createdAt: stampAt(base, 60 * 24 * 15), nick: '네트앞여우',
      userKey: 'u_1210_coach', target: D.ADMIN_TARGET, status: '승인',
      payload: { status: '승인', type: '체육관 코치', affiliation: '나래울', level: '선수부', discipline: '단식' } }));
    rows.push(D.toRow({ id: 'rec_1210', type: '기록', createdAt: stampAt(base, 60 * 12), date: stampAt(base, 60 * 12).slice(0, 10),
      userKey: ME, nick: '조환비', cond: 6, intensity: 6, minutes: 70, done: ['스트록'], weakness: ['풋워크'],
      games: [{ a: 21, b: 18 }] }));
    var data = BM.store.derive(rows, ME);
    return {
      ready: true, mode: 'local', rows: rows, data: data,
      me: { key: ME, nick: '조환비', level: 'C조', discipline: '복식', theme: { theme: 'th_def' } },
      drafts: {}, queue: [], locks: {}, prefs: {},
      ui: { coachTab: 'find', chatRoom: null, chatOther: '', chatOpen: false, chatDraft: '' }
    };
  }

  test('v1.165 코치: 체험 모드에서는 코치 탭에서 미리 밝힌다', function () {
    withSession(null, function () {
      var html = BM.views.coach.playerCoachView(coachTabState());
      includes(html, 'data-coach-demo-note', '안내 자리');
      includes(html, '체험 모드예요', '체험 모드임을 밝힘');
      includes(html, '코치 소개 보기', '미리 볼 수 있는 길');
      includes(html, '로그인하면 열려요', '로그인하면 열린다');
    });
  });

  test('v1.165 코치: 로그인한 사람에게는 체험 안내를 띄우지 않는다', function () {
    withSession({ kind: 'email', email: 'hwanbi1210@example.com', name: '조환비' }, function () {
      var html = BM.views.coach.playerCoachView(coachTabState());
      excludes(html, 'data-coach-demo-note', '로그인 상태에는 안내 없음');
    });
  });

  test('v1.165 코치: 체험 모드 코치 대화방에는 방 안에서 한 번 더 알린다', function () {
    withSession(null, function () {
      var state = stateOf({ messages: [{ mine: true, mins: 1 }] });
      /* 코치 방 ID 규칙(coach_…)이면 방 종류를 몰라도 코치 방으로 그립니다 */
      state.ui.chatRoom = D.coachRoomId(ME, OTHER);
      var html = BM.views.chat.roomHtml(state);
      includes(html, 'data-dm-demo-note', '방 안내 자리');
      includes(html, '체험 모드예요', '방 안내 문구');
      includes(html, '한 줄 피드백을 받을 수 있어요', '로그인하면 받을 수 있다');
    });
  });

  test('v1.165 코치: 로그인 상태의 코치 방에는 방 안내가 없다', function () {
    withSession({ kind: 'email', email: 'hwanbi1210@example.com', name: '조환비' }, function () {
      var state = stateOf({ messages: [{ mine: true, mins: 1 }] });
      state.ui.chatRoom = D.coachRoomId(ME, OTHER);
      excludes(BM.views.chat.roomHtml(state), 'data-dm-demo-note', '로그인 상태에는 방 안내 없음');
    });
  });

  test('v1.165 코치: 코치 방 상단은 코치 피드백 배지를 지키고 매칭 활동 상태를 붙이지 않는다', function () {
    withSession(null, function () {
      var state = stateOf({ activity: [{ mins: 60 * 24 * 40 }] });
      state.ui.chatRoom = D.coachRoomId(ME, OTHER);
      var html = BM.views.chat.roomHtml(state);
      includes(html, '코치 피드백', '12/9 코치 배지 유지');
      includes(html, 'data-coach-note', '코치 안내 줄 유지');
      excludes(html, 'presence--head', '코치 방에는 매칭 활동 상태를 붙이지 않는다');
      excludes(html, '오래전', '오래전 없음');
    });
  });

  test('v1.165 채팅: 일반 1:1 방은 코치 배지 없이 방 안 말풍선 시각을 쓴다', function () {
    var state = stateOf({ messages: [{ mine: false, mins: 30 }] });
    var html = BM.views.chat.roomHtml(state);
    includes(html, '30분 전 답장', '받은 말은 답장 시각');
    excludes(html, 'data-coach-note', '일반 방에는 코치 안내 없음');
  });

  /* =========================================================
   * ③ 내 라켓 · 스트링 — 한 자루만 펼침 + 메인 전환
   * ========================================================= */

  var GEARS = [
    { racket: '아스트록스 88D 프로', string: 'BG80', tension: 26, strungAt: '2026-12-08', cycleDays: 60 },
    { racket: '아크세이버 11', string: 'BG65', tension: 24, strungAt: '2026-11-20', cycleDays: 60 },
    { racket: '블레이드 X', string: '엑스볼트63', tension: 25, strungAt: '2026-12-01', cycleDays: 45 }
  ];

  function gearMe(list) { return { theme: { gears: (list || GEARS).slice() } }; }
  function openFlags(html) {
    var out = [];
    String(html).replace(/data-gear-open="(\d)"/g, function (m, v) { out.push(v); return m; });
    return out;
  }

  test('v1.165 라켓: 여러 자루여도 한 번에 한 자루만 펼친다', function () {
    var html = BM.gear.sheetBody(gearMe());
    eq((html.match(/data-gear-item/g) || []).length, 3, '세 칸');
    eq(openFlags(html).join(','), '1,0,0', '첫 자루만 펼침');
    eq((html.match(/data-gear-body/g) || []).length, 3, '입력칸은 자루마다 그대로 있다');
  });

  test('v1.165 라켓: 접힌 줄에는 모델·스트링·장력·D+n 한 줄 요약이 선다', function () {
    var sum = BM.gear.summaryOf(GEARS[1]);
    includes(sum, '아크세이버 11', '모델');
    includes(sum, 'BG65', '스트링');
    includes(sum, '24 lbs', '장력');
    ok(/D\+\d+/.test(sum), '교체 경과일');
    var html = BM.gear.sheetBody(gearMe());
    includes(html, 'data-gear-sum', '요약 자리');
    includes(html, '아스트록스 88D 프로 · BG80 · 26 lbs', '값이 요약에 그대로');
    includes(BM.gear.summaryOf(BM.gear.blank()), '눌러서 적기', '빈 자루 안내');
  });

  test('v1.165 라켓: 서브 줄에만 [↑ 메인으로]가 붙는다', function () {
    var html = BM.gear.sheetBody(gearMe());
    excludes(html, 'data-gear-main="0"', '메인 자루에는 순서 바꾸기 없음');
    includes(html, 'data-gear-main="1"', '서브 1');
    includes(html, 'data-gear-main="2"', '서브 2');
    eq((html.match(/data-gear-main="/g) || []).length, 2, '두 서브에만');
    includes(html, 'aria-label="아크세이버 11 메인 라켓으로 올리기"', '읽어 주는 이름');
  });

  test('v1.165 라켓: 더하기로 열면 새 자루가 펼쳐지고 기존 자루는 접힌다', function () {
    var add = BM.gear.sheetBody(gearMe(), true);
    eq((add.match(/data-gear-item/g) || []).length, 4, '네 칸');
    eq(openFlags(add).join(','), '0,0,0,1', '새 자루만 펼침');
    includes(add, '눌러서 적기', '빈 자루 요약');
  });

  test('v1.165 라켓: 모두 접어도 입력값은 그대로 남는다(저장 값이 사라지지 않음)', function () {
    var html = BM.gear.blocksHtml(GEARS, -1);
    eq(openFlags(html).join(','), '0,0,0', '모두 접힘');
    includes(html, 'value="아스트록스 88D 프로"', '첫 자루 값');
    includes(html, 'value="아크세이버 11"', '둘째 자루 값');
    includes(html, 'value="엑스볼트63"', '셋째 스트링');
  });

  test('v1.165 라켓: 한 자루뿐이면 예전처럼 그 한 칸이 펼쳐진다', function () {
    var one = BM.gear.sheetBody(gearMe([GEARS[1]]));
    eq((one.match(/data-gear-item/g) || []).length, 1, '한 칸');
    eq(openFlags(one).join(','), '1', '펼친 채로');
    excludes(one, 'data-gear-main', '한 자루면 순서 바꾸기 없음');
  });

  test('v1.165 라켓: [↑ 메인으로]는 라켓 1과 자리를 맞바꾸고 저장을 안내한다', function () {
    var g = readRoot('js/gear.js');
    includes(g, 'data-gear-main', '버튼 배선');
    includes(g, 'list2.unshift(moved)', '맨 앞으로 올린다');
    includes(g, '을 메인으로 올렸어요 · 저장을 눌러 주세요', '저장 안내');
    includes(g, 'paintList(list2, 0)', '올린 자루를 펼친 채로');
    includes(g, 'data-gear-fold', '접기/펼치기 배선');
  });

  /* =========================================================
   * ④ 버전
   * ========================================================= */

  test('v1.165 버전: sw · app · push · 3D · 스타일 캐시 · TWA · README · 테스트 목록', function () {
    includes(readRoot('sw.js'), "var VERSION = 'bm-v1.231.0'", '서비스워커');
    includes(readRoot('app.js'), "version: 'v1.231.0'", '앱');
    includes(readRoot('js/push.js'), "version: 'v1.231.0'", '푸시');
    includes(readRoot('js/racket3d.js'), "var REV = '1.231.0'", '3D 모듈');
    includes(readRoot('index.html'), 'styles.css?v=20261227-1', '스타일 캐시');
    var twa = readJson('twa-manifest.json');
    eq(twa.appVersionName, '1.231.0', 'TWA 이름');
    eq(twa.appVersion, '1.231.0', 'TWA 버전');
    eq(twa.appVersionCode, 228, 'TWA 코드');
    includes(readRoot('README.md'), 'bm-v1.168.0', 'README');
    includes(readRoot('test/run.js'), 'test/v1165.test.js', '테스트 목록');
    /* 12/9 코치 방 표시(coachAsk)와 이번 1:1 활동 표시(chatPresenceOf)가 함께 서야 합니다 */
    var chat = readRoot('js/views/chat.js');
    includes(chat, "coachAsk ? '코치 피드백'", '코치 배지');
    includes(chat, '(coachAsk ? \'\' : UI.presence(D.chatPresenceOf(', '코치 방은 매칭 상태를 붙이지 않는다');
    includes(chat, 'mannerHtml(state, other, canChat, roomKind, messages, coachAsk, coachPerson)', '매너 카드 호출 그대로');
  });
})(this);
