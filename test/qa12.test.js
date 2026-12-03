/* ============================================================
 * test/qa12.test.js — bm-v1.134.0
 *   12개 테스트 계정(qa12_01~qa12_12)으로 전 기능을 실제 앱 코드(store·domain)로
 *   돌려 보는 회귀 테스트. 계정마다 급수·역할·하트 잔액을 달리 두고,
 *   한 사람이 쓴 행을 다른 사람이 읽는 '같은 서버'를 메모리에 두어
 *   친구·매칭·DM·후기·게스트 모집처럼 두 사람이 얽히는 흐름을 검사합니다.
 *
 *   · 실제 Supabase 대신 메모리 서버를 쓰므로 계정을 만들지 않습니다
 *     (정리할 계정·행이 남지 않음). 서버 RPC(하트 함수·RLS 트리거)는
 *     supabase/*.sql 테스트가 따로 확인합니다.
 *   · 화면 문구·버튼은 390×844 브라우저 점검(test/qa12-live.py)이 확인합니다.
 * 실행: node test/run.js
 * ============================================================ */
(function (root) {
  'use strict';
  var BM = root.BM;
  var U = BM.util, D = BM.domain;
  var t = BM.test, test = t.test, eq = t.eq, ok = t.ok, includes = t.includes;

  /* ---------- 12 계정 ---------- */
  var USERS = [
    { key: 'qa12_01', nick: '콕처음', level: '초심', gender: '여성', region: '경기', club: '나래울', role: '초보', discipline: '복식', extra: 0 },
    { key: 'qa12_02', nick: '민턴새내기', level: 'D조', gender: '남성', region: '경기', club: '망포', role: '동호인', discipline: '복식', extra: 1 },
    { key: 'qa12_03', nick: '클리어장인', level: 'C조', gender: '남성', region: '서울', club: '양천', role: '동호인', discipline: '단식', extra: 2 },
    { key: 'qa12_04', nick: '드라이브여우', level: 'B조', gender: '여성', region: '인천', club: '부평', role: '동호인', discipline: '혼합복식', extra: 4 },
    { key: 'qa12_05', nick: '풋워크형', level: 'A조', gender: '남성', region: '경기', club: '수원', role: '동호인', discipline: '복식', extra: 6 },
    { key: 'qa12_06', nick: '전지훈련생', level: '선수부', gender: '남성', region: '경기', club: '매원고', role: '선수', discipline: '단식', extra: 3 },
    { key: 'qa12_07', nick: '자강조', level: '자강', gender: '여성', region: '대전', club: '둔산', role: '동호인', discipline: '복식', extra: 5 },
    { key: 'qa12_08', nick: '코트코치', level: 'B조', gender: '남성', region: '서울', club: '강서', role: '코치', discipline: '복식', extra: 2 },
    { key: 'qa12_09', nick: '하트부자', level: 'C조', gender: '남성', region: '경기', club: '영통', role: '동호인', discipline: '복식', extra: 9 },
    { key: 'qa12_10', nick: '하트빈털', level: 'D조', gender: '여성', region: '경기', club: '나래울', role: '동호인', discipline: '복식', extra: 0 },
    { key: 'qa12_11', nick: '라켓수집가', level: 'A조', gender: '남성', region: '부산', club: '해운대', role: '동호인', discipline: '혼합복식', extra: 7 },
    { key: 'qa12_12', nick: '복귀동호인', level: 'C조', gender: '여성', region: '경기', club: '칠보', role: '동호인', discipline: '복식', extra: 1 }
  ];

  function pastDate(days) { return U.ymd(U.addDays(new Date(), -days)); }

  function seedRows() {
    var rows = [];
    USERS.forEach(function (u, i) {
      rows.push(D.toRow({
        id: 'p_' + u.key, type: '프로필', createdAt: '2026-11-0' + ((i % 9) + 1) + ' 09:00:00', date: '2026-11-01',
        nick: u.nick, level: u.level, discipline: u.discipline, userKey: u.key, bio: u.nick + '입니다',
        theme: { theme: 'th_def', role: u.role }
      }));
      rows.push(D.toRow({
        id: 'm_' + u.key, type: '매칭프로필', createdAt: '2026-11-02 09:00:00', date: '2026-11-02',
        nick: u.nick, level: u.level, discipline: u.discipline, userKey: u.key,
        payload: {
          region: u.region, club: u.club, level: u.level, discipline: u.discipline,
          gender: u.gender, availability: '주말', experience: u.role === '초보' ? '1년 미만' : '2~5년', bio: u.nick
        }
      }));
      /* 하트 잔액을 계정마다 다르게 — 서로 떨어진 날의 출석(연속 보너스 없음) */
      for (var k = 0; k < u.extra; k++) {
        rows.push(D.toRow({
          id: 'h_' + u.key + '_' + k, type: '출석하트',
          createdAt: pastDate(30 - k * 4) + ' 07:00:00', date: pastDate(30 - k * 4),
          nick: u.nick, userKey: u.key, likes: 1
        }));
      }
    });
    return rows;
  }

  /* ---------- 12계정이 함께 보는 메모리 서버 ---------- */
  function makeServer() {
    var rows = seedRows();
    var dedupe = {};
    function clone(r) { return r.slice(); }
    function find(id) { for (var i = 0; i < rows.length; i++) if (String(rows[i][0]) === String(id)) return rows[i]; return null; }
    function accept(clientId) {
      if (clientId && dedupe[clientId]) return false;
      if (clientId) dedupe[clientId] = 1;
      return true;
    }
    var server = {
      rows: function () { return rows; },
      forUser: function (u) {
        return {
          mode: 'local',
          bootstrap: function () {
            return Promise.resolve({
              me: {
                key: u.key, email: u.key + '@qa12.test', nick: u.nick, level: u.level,
                discipline: u.discipline, bio: u.nick + '입니다', region: u.region, club: u.club,
                availability: '주말', theme: { theme: 'th_def', role: u.role }
              },
              rows: rows.map(clone), syncedAt: U.stamp()
            });
          },
          login: function () { return Promise.resolve({ token: 'qa' }); },
          logout: function () { return Promise.resolve(); },
          append: function (row, clientId) {
            if (!accept(clientId)) return Promise.resolve({ id: row[0], duplicate: true });
            var c = clone(row); if (!c[0]) c[0] = U.uid();
            rows.push(c);
            return Promise.resolve({ id: c[0] });
          },
          update: function (id, cells, clientId) {
            if (!accept(clientId)) return Promise.resolve({ duplicate: true });
            var hit = find(id);
            if (!hit) { var e = new Error('없는 기록'); e.code = 'not_found'; e.retryable = false; return Promise.reject(e); }
            Object.keys(cells || {}).forEach(function (name) {
              var c = D.COL[name];
              if (c != null) hit[c] = String(cells[name]);
            });
            return Promise.resolve({ id: id });
          },
          remove: function (id, clientId) {
            if (!accept(clientId)) return Promise.resolve({ duplicate: true });
            for (var i = rows.length - 1; i >= 0; i--) if (String(rows[i][0]) === String(id)) rows.splice(i, 1);
            return Promise.resolve({ id: id });
          },
          resetDemo: function () { return Promise.resolve({ ok: true }); },
          deleteAccount: function () { return Promise.resolve({ ok: true }); }
        };
      }
    };
    return server;
  }

  /* 12계정을 함께 띄운다 — 각 계정은 같은 서버의 행을 본다 */
  function world() {
    var server = makeServer();
    var S = {}, keys = Object.keys(USERS).map(function (i) { return USERS[i].key; });
    var api = BM.store.createStore({ api: server.forUser(USERS[0]) });
    /* 한 번에 하나씩 init 하고, 끝나면 모두 최신 행으로 다시 읽습니다 */
    var chain = Promise.resolve();
    USERS.forEach(function (u) {
      chain = chain.then(function () {
        var st = BM.store.createStore({ api: server.forUser(u) });
        S[u.key] = st;
        return st.actions.init();
      });
    });
    return chain.then(function () { return reload(S); }).then(function () {
      /* 탭 사이의 실제 시간(연타 잠금 TTL 0.3~1.6초)은 테스트에서 기다리지 않고 잠금만 풉니다.
       * 연타 방지 자체는 store 의 tryLock 이 맡고, 여기서는 '한 번 누른 결과'를 봅니다. */
      Object.keys(S).forEach(function (k) {
        S[k].state.locks = new Proxy({}, { get: function () { return 0; }, set: function () { return true; } });
      });
      return {
        S: S, server: server, keys: keys,
        reload: function () { return reload(S); },
        /* 실제로는 사람이 누르는 사이 시간이 흐릅니다 — 테스트에서는 그 시간을 잠금 해제로 대신합니다 */
        unlock: function (key) { Object.keys(S).forEach(function (k) { S[k].state.locks = {}; }); }
      };
    });
  }
  function reload(S) {
    return Promise.all(Object.keys(S).map(function (k) { return S[k].actions.reload(); }));
  }
  function any(S, key) { return S[key]; }

  /* ---------- 1. 온보딩 · 프로필 · 친구 코드 ---------- */
  test('qa12 12계정: 온보딩·매칭 카드·친구 코드가 서로 구분된다', function () {
    return world().then(function (w) {
      var S = w.S;
      USERS.forEach(function (u) {
        var st = S[u.key];
        eq(st.state.me.nick, u.nick, u.key + ' 닉네임');
        eq(st.state.me.level, D.normalizeGrade(u.level), u.key + ' 급수');
      });
      var codes = {};
      w.keys.forEach(function (k) { codes[D.friendCodeOf(k)] = (codes[D.friendCodeOf(k)] || 0) + 1; });
      eq(Object.keys(codes).length, 12, '12계정의 친구 코드는 모두 달라야 합니다');
      eq(S.qa12_01.state.data.matchProfiles.length, 12, '12명의 매칭 카드가 모두 보입니다');
      eq(S.qa12_01.state.data.matchProfiles.filter(function (m) { return m.userKey === 'qa12_01'; }).length, 1, '내 카드도 한 장');
      eq(S.qa12_01.state.data.hearts.base, D.HEART_RULES.BASE, '기본 하트');
      ok(S.qa12_09.state.data.hearts.balance > S.qa12_01.state.data.hearts.balance, '계정마다 하트 잔액이 다르게 준비됩니다');
      /* 온보딩 저장이 다른 계정의 카드에 반영되는지 */
      var pr = S.qa12_10.actions.saveProfile({ nick: '하트빈털', level: 'D조', discipline: '복식', bio: 'QA12 프로필 수정', availability: '평일 저녁' });
      ok(pr && pr.ok, '프로필 저장');
      return S.qa12_10.flush().then(w.reload).then(function () {
        var prof = D.profileOf(S.qa12_01.state.data.idx, 'qa12_10');
        eq(prof.bio, 'QA12 프로필 수정', '다른 계정 화면에 새 프로필이 보입니다');
      });
    });
  });

  /* ---------- 2. 친구 코드 → 요청 → 수락 / 거절 / 취소 ---------- */
  test('qa12 친구: 코드로 요청→수락, 하트 그대로 · 잘못 보낸 요청은 취소된다', function () {
    return world().then(function (w) {
      var S = w.S;
      var before = S.qa12_01.state.data.hearts.balance;
      var codeA = D.friendCodeOf('qa12_01');
      var r = S.qa12_02.actions.sendFriendRequestByCode('#' + codeA);
      ok(r && r.ok, 'B→A 코드 요청: ' + JSON.stringify(r));
      return S.qa12_02.flush().then(w.reload).then(function () {
        eq(S.qa12_01.state.data.friendRequests.length, 1, 'A에게 받은 친구 요청 1건');
        var req = S.qa12_01.state.data.friendRequests[0];
        return S.qa12_01.actions.respondFriendRequest(req.id, true);
      }).then(S.qa12_01.flush).then(w.reload).then(function () {
        ok(S.qa12_01.state.data.friends.some(function (f) { return f.key === 'qa12_02'; }), 'A 친구 목록');
        ok(S.qa12_02.state.data.friends.some(function (f) { return f.key === 'qa12_01'; }), 'B 친구 목록');
        eq(S.qa12_01.state.data.hearts.balance, before, '친구 추가는 하트를 쓰지 않습니다');
        eq(S.qa12_02.actions.sendFriendRequestByCode(codeA).reason, 'already', '이미 친구면 다시 요청하지 않습니다');
        eq(S.qa12_02.actions.sendFriendRequestByCode(D.friendCodeOf('qa12_02')).reason, 'self', '내 코드는 거부');
        eq(S.qa12_02.actions.sendFriendRequestByCode('ZZZZ').reason, 'notfound', '없는 코드는 거부');
        /* 취소 — 다른 짝으로 */
        w.unlock();
        var send = S.qa12_03.actions.sendFriendRequestByCode(D.friendCodeOf('qa12_05'));
        ok(send && send.ok, 'C→E 친구 요청');
        return S.qa12_03.flush().then(w.reload).then(function () {
          ok(S.qa12_05.state.data.friendRequests.some(function (f) { return f.key === 'qa12_03'; }), 'E가 받은 요청에 보임');
          w.unlock();
          var c = S.qa12_03.actions.cancelFriendRequest('qa12_05');
          ok(c && c.ok, '보낸 친구 요청 취소: ' + JSON.stringify(c));
          return S.qa12_03.flush().then(w.reload);
        }).then(function () {
          eq(S.qa12_05.state.data.friendRequests.length, 0, '취소하면 상대의 받은 요청에서 사라집니다');
          eq(S.qa12_03.state.data.idx.byType['친구요청'].filter(function (x) { return x.userKey === 'qa12_03' && x.target === 'qa12_05'; }).length, 0, '내가 보낸 요청 행도 정리');
          w.unlock();
          ok(S.qa12_03.actions.sendFriendRequestByCode(D.friendCodeOf('qa12_05')).ok, '취소 뒤 다시 요청할 수 있습니다');
        });
      });
    });
  });

  /* ---------- 3. 1:1 매칭 — 수락 시 2하트 · 거절 · 짧은 잔액 ---------- */
  test('qa12 매칭: 요청→수락에서만 하트 2개, 거절은 그대로 · 중복 수락 방지', function () {
    return world().then(function (w) {
      var S = w.S;
      var c0 = S.qa12_03.state.data.hearts.balance;
      var d0 = S.qa12_04.state.data.hearts.balance;
      var req = S.qa12_03.actions.requestMatch('qa12_04', '토요일 오전 나래울 어때요?');
      ok(req && req.ok, 'C→D 요청');
      eq(S.qa12_03.state.data.hearts.balance, c0, '요청만으로는 하트가 빠지지 않습니다(수락 때 차감)');
      return S.qa12_03.flush().then(w.reload).then(function () {
        var inbox = S.qa12_04.state.data.requests || [];
        eq(inbox.length, 1, 'D 받은 요청 1건');
        eq(inbox[0].status, '대기', '대기 상태');
        var acc = S.qa12_04.actions.respondMatch(req.roomId, '수락');
        ok(acc && acc.ok, 'D 수락');
        eq(acc.charged, 2, '수락 때 보낸 사람 하트 2개 차감');
        eq(S.qa12_04.state.data.hearts.balance, d0, '받은 사람 하트는 그대로');
        eq(S.qa12_04.actions.respondMatch(req.roomId, '수락').reason, 'done', '같은 요청을 두 번 수락하지 않습니다');
        return S.qa12_04.flush().then(w.reload).then(function () {
          eq(S.qa12_03.state.data.hearts.balance, c0 - 2, '보낸 사람 화면 하트 -2(동기화 뒤)');
        });
      }).then(function () {
        eq(S.qa12_03.state.data.hearts.balance, c0 - 2, '새로고침(재동기화) 뒤에도 하트 -2 유지');
        var st = (S.qa12_04.state.data.requests || []).filter(function (x) { return x.id === req.roomId; })[0];
        eq(st.status, '수락', '새로고침 뒤에도 수락 상태 유지');
        ok(D.canChatWith(S.qa12_03.state.data.idx, 'qa12_03', 'qa12_04'), '매칭 성사 뒤 1:1 대화 가능');
        /* 거절 */
        w.unlock();
        var r2 = S.qa12_05.actions.requestMatch('qa12_06', '한 게임 해요');
        ok(r2 && r2.ok, 'E→F 요청');
        var e0 = S.qa12_05.state.data.hearts.balance;
        return S.qa12_05.flush().then(w.reload).then(function () {
          var rej = S.qa12_06.actions.respondMatch(r2.roomId, '거절');
          ok(rej && rej.ok, 'F 거절');
          eq(S.qa12_05.state.data.hearts.balance, e0, '거절은 하트를 쓰지 않습니다');
          return S.qa12_06.flush().then(w.reload);
        }).then(function () {
          eq(S.qa12_05.state.data.hearts.balance, e0, '거절 뒤 새로고침에도 하트 그대로');
          /* 짧은 잔액 — 요청 때는 2개 있었지만 수락 전에 1개만 남은 경우 */
          w.unlock();
          var r3 = S.qa12_10.actions.requestMatch('qa12_12', '한 판');
          ok(r3 && r3.ok, 'J→L 요청');
          return S.qa12_10.flush().then(w.reload).then(function () {
            w.unlock();
            S.qa12_10.actions.giftHeart('qa12_02', '고마워요');
            return S.qa12_10.flush();
          }).then(function () {
            w.unlock();
            S.qa12_10.actions.giftHeart('qa12_03', '고마워요');
            return S.qa12_10.flush().then(w.reload);
          }).then(function () {
            var bal = S.qa12_10.state.data.hearts.balance;
            eq(bal, 1, '수락 전에 하트를 써서 1개만 남음');
            var acc2 = S.qa12_12.actions.respondMatch(r3.roomId, '수락');
            ok(acc2 && acc2.ok, '잔액이 모자라도 수락은 됩니다');
            eq(acc2.charged, 1, '있는 만큼만 차감');
            eq(acc2.short, 1, '모자란 1개를 알려 줍니다');
            ok(S.qa12_10.state.data.hearts.balance >= 0, '잔액이 음수가 되지 않습니다');
          });
        });
      });
    });
  });

  /* ---------- 4. 보낸 매칭 요청 취소 (bm-v1.134.0) ---------- */
  test('qa12 매칭: 잘못 보낸 요청을 취소할 수 있다 · 남의 요청은 못 건드린다', function () {
    return world().then(function (w) {
      var S = w.S;
      var b0 = S.qa12_07.state.data.hearts.balance;
      var req = S.qa12_07.actions.requestMatch('qa12_12', '한 판 어때요');
      ok(req && req.ok, 'G→L 요청');
      return S.qa12_07.flush().then(w.reload).then(function () {
        eq(S.qa12_12.state.data.requests.length, 1, 'L 받은 요청 1건');
        w.unlock();
        var c = S.qa12_07.actions.cancelMatch(req.roomId);
        ok(c && c.ok, '보낸 요청 취소: ' + JSON.stringify(c));
        eq(c.target, 'qa12_12', '누구에게 보낸 요청인지');
        return S.qa12_07.flush().then(w.reload);
      }).then(function () {
        var row = (S.qa12_07.state.data.idx.byType['매칭신청'] || []).filter(function (x) { return x.id === req.roomId; })[0];
        eq(row.status, '취소', '행은 남기고 상태만 취소');
        ok(!(S.qa12_12.state.data.requests || []).some(function (x) { return x.status === '대기'; }), '상대의 받은 요청(대기)에서는 빠집니다');
        eq(S.qa12_07.state.data.hearts.balance, b0, '취소는 하트를 쓰지 않습니다(차감 전)');
        eq(S.qa12_07.actions.cancelMatch(req.roomId).reason, 'done', '이미 취소한 요청은 다시 취소하지 않습니다');
        /* 남의 요청 취소 차단 — 받은 사람이 보낸 사람 요청 ID로 취소 시도 */
        w.unlock();
        var r2 = S.qa12_05.actions.requestMatch('qa12_11', '게임해요');
        return S.qa12_05.flush().then(w.reload).then(function () {
        var bad = S.qa12_11.actions.cancelMatch(r2.roomId);
        eq(bad.reason, 'not_mine', '받은 사람은 남의 요청을 취소할 수 없습니다');
        eq(S.qa12_11.actions.cancelMatch('nope').reason, 'notfound', '없는 요청');
        /* 취소한 상대에게 다시 요청 */
        w.unlock();
        var again = S.qa12_07.actions.requestMatch('qa12_12', '다시 한 판');
        ok(again && again.ok, '취소한 상대에게 다시 요청할 수 있습니다');
        return S.qa12_07.flush().then(w.reload).then(function () {
          eq((S.qa12_12.state.data.requests || []).filter(function (x) { return x.status === '대기'; }).length, 1, '다시 받은 요청이 대기로 보입니다');
        });
        });
      });
    });
  });

  /* ---------- 5. DM — 발송·안 읽음·읽음·권한·신고·차단 ---------- */
  test('qa12 DM: 메시지·안 읽음·읽음·신고·차단이 양쪽 화면에 맞게 반영된다', function () {
    return world().then(function (w) {
      var S = w.S;
      var req = S.qa12_03.actions.requestMatch('qa12_04', '안녕하세요');
      return S.qa12_03.flush().then(w.reload).then(function () {
        S.qa12_04.actions.respondMatch(req.roomId, '수락');
        return S.qa12_04.flush().then(w.reload);
      }).then(function () {
        var send = S.qa12_03.actions.sendChat(req.roomId, 'qa12_04', '토요일 몇 시가 좋으세요?');
        ok(send && send.ok, 'C 메시지 발송');
        eq(S.qa12_03.actions.sendChat(req.roomId, 'qa12_04', '   ').reason, 'empty', '빈 메시지는 안 보냄');
        eq(S.qa12_01.actions.sendChat(req.roomId, 'qa12_04', '끼어들기').reason, 'not_allowed', '매칭·친구가 아니면 대화 불가');
        return S.qa12_03.flush().then(w.reload);
      }).then(function () {
        var th = (S.qa12_04.state.data.threads || []).filter(function (x) { return x.other === 'qa12_03'; })[0];
        ok(th, 'D 대화 목록에 방');
        eq(th.messages.length, 1, '메시지 1건');
        ok(th.unread >= 1, '안 읽음 표시');
        S.qa12_04.actions.markChatRead(req.roomId, 'qa12_03');
        return S.qa12_04.flush().then(w.reload);
      }).then(function () {
        var th = (S.qa12_04.state.data.threads || []).filter(function (x) { return x.other === 'qa12_03'; })[0];
        eq(th.unread, 0, '읽으면 안 읽음이 사라집니다');
        w.unlock();
        var rep = S.qa12_04.actions.reportContent({ kind: 'chat', targetUser: 'qa12_03', reason: '욕설', text: '욕설' });
        ok(rep && rep.ok, '1:1 대화 신고');
        w.unlock();
        var blk = S.qa12_04.actions.blockUser('qa12_03');
        ok(blk && blk.ok, '차단');
        ok(!(S.qa12_04.state.data.threads || []).some(function (x) { return x.other === 'qa12_03'; }), '차단하면 대화 목록에서 사라짐');
        S.qa12_03.actions.sendChat(req.roomId, 'qa12_04', '있나요');
        return S.qa12_03.flush().then(w.reload);
      }).then(function () {
        ok(!(S.qa12_04.state.data.threads || []).some(function (x) { return x.other === 'qa12_03'; }), '차단한 사람 화면에서는 계속 숨겨집니다');
        w.unlock();
        S.qa12_04.actions.unblockUser('qa12_03');
        return S.qa12_04.flush().then(w.reload);
      }).then(function () {
        ok((S.qa12_04.state.data.threads || []).some(function (x) { return x.other === 'qa12_03'; }), '차단 해제 뒤 대화 복구');
      });
    });
  });

  /* ---------- 6. 게스트 모집 ---------- */
  test('qa12 게스트: 모집 → 신청 → 수락 → 단체방 · 정원이 차면 마감', function () {
    return world().then(function (w) {
      var S = w.S;
      var gp = S.qa12_09.actions.createPost('토요일 2명 구해요', '게스트 모집', { when: '토요일 19:00', place: '나래울 배드민턴장', cap: '2', fee: '5천원' }, null);
      ok(gp && gp.ok, '모집 글');
      return S.qa12_09.flush().then(w.reload).then(function () {
        var post = (S.qa12_12.state.data.posts || []).filter(function (p) { return p.userKey === 'qa12_09' && p.meet; })[0];
        ok(post, '다른 계정 화면에 모집 글이 보입니다');
        var apply = S.qa12_12.actions.applyGuest(post.id, '저요!');
        ok(apply && apply.ok, '게스트 신청');
        return S.qa12_12.flush().then(w.reload);
      }).then(function () {
        var app = (S.qa12_09.state.data.idx.byType['게스트신청'] || []).filter(function (x) { return x.userKey === 'qa12_12'; })[0];
        ok(app, '글쓴이에게 신청이 보입니다');
        var res = S.qa12_09.actions.respondGuest(app.id, true);
        ok(res && res.ok, '글쓴이 수락');
        return S.qa12_09.flush().then(w.reload);
      }).then(function () {
        var post = (S.qa12_12.state.data.posts || []).filter(function (p) { return p.userKey === 'qa12_09' && p.meet; })[0];
        var chat = S.qa12_12.actions.sendChat(post.id, '', '토요일에 뵐게요');
        ok(chat && chat.ok && chat.group, '수락된 게스트는 단체방에서 말할 수 있습니다');
        var closed = S.qa12_01.actions.applyGuest(post.id, '자리 있나요');
        eq(closed.reason, 'closed', '정원이 차면 신청을 받지 않습니다');
        return S.qa12_12.flush().then(w.reload);
      }).then(function () {
        var post = (S.qa12_09.state.data.posts || []).filter(function (p) { return p.userKey === 'qa12_09' && p.meet; })[0];
        var leave = S.qa12_12.actions.leaveGuest(post.id);
        ok(leave && leave.ok, '게스트 나가기');
        return S.qa12_12.flush().then(w.reload);
      }).then(function () {
        var post = (S.qa12_01.state.data.posts || []).filter(function (p) { return p.userKey === 'qa12_09' && p.meet; })[0];
        var again = S.qa12_01.actions.applyGuest(post.id, '이제 자리 있나요');
        ok(again && again.ok, '자리가 비면 다시 모집 중이라 신청할 수 있습니다');
      });
    });
  });

  /* ---------- 7. 일지 — 분석·저장·수정·삭제·사진 ---------- */
  test('qa12 일지: AI 분석·저장·수정·삭제·사진 첨부가 이어진다', function () {
    return world().then(function (w) {
      var S = w.S;
      var B = S.qa12_02;
      B.actions.setDraft({ minutes: 60, cond: 4, intensity: 3, done: ['스트록', '풋워크'], weakness: ['스매시'], pain: ['무릎'], note: 'QA12 첫 일지' });
      var an = B.actions.analyze();
      ok(an && an.score != null, '급수·약점·통증에 맞춘 AI 분석이 만들어집니다');
      ok(an.headline && an.headline.length > 0, 'AI 한 줄 코칭');
      var save = B.actions.saveLog({});
      ok(save && save.ok, '저장');
      return B.flush().then(w.reload).then(function () {
        eq(B.state.data.records.length, 1, '내 일지 1건');
        w.unlock();
        var id = B.state.data.records[0].id;
        B.actions.startEditLog(id);
        B.actions.setDraft({ minutes: 75, note: 'QA12 수정' });
        return B.actions.updateLog();
      }).then(function (up) {
        ok(up && up.ok, '수정');
        eq(B.state.data.records[0].minutes, 75, '수정한 시간이 반영');
        w.unlock();
        return B.actions.deleteLog(B.state.data.records[0].id);
      }).then(function (del) {
        ok(del && del.ok, '삭제');
        eq(B.state.data.records.length, 0, '삭제 뒤 목록 0건');
        w.unlock();
        var img = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
        B.actions.setDraft({ note: '사진 첨부', photo: img, minutes: 30 });
        return B.actions.saveLog({});
      }).then(function (sp) {
        ok(sp && sp.ok, '사진이 있는 일지도 저장됩니다');
        return B.flush().then(w.reload);
      }).then(function () {
        eq(B.state.data.records.length, 1, '사진 일지 1건');
      });
    });
  });

  /* ---------- 8. 체육관 후기 좋아요 → 작성자 하트 (하루 3개) ---------- */
  test('qa12 후기: 좋아요 하트는 본인 글·중복 제외, 하루 3개까지만', function () {
    return world().then(function (w) {
      var S = w.S;
      var post = S.qa12_08.actions.createPost('바닥 미끄럽지 않고 좋아요', '체육관 후기', null,
        { name: '나래울 배드민턴장', floor: '좋음', light: '보통', parking: '좋음', shower: '보통' });
      ok(post && post.ok, '체육관 후기 작성');
      return S.qa12_08.flush().then(w.reload).then(function () {
        var p = (S.qa12_01.state.data.posts || []).filter(function (x) { return x.userKey === 'qa12_08'; })[0];
        ok(p && p.gym, '후기 카드(체육관 정보)가 다른 계정에 보입니다');
        var base = S.qa12_08.state.data.hearts.balance;
        var likers = ['qa12_01', 'qa12_02', 'qa12_03', 'qa12_04', 'qa12_05'];
        var chain = Promise.resolve();
        likers.forEach(function (k) {
          chain = chain.then(function () {
            w.unlock();
            var r = S[k].actions.toggleLike(p.id);
            ok(r && r.ok, k + ' 좋아요');
            return S[k].flush().then(w.reload);
          });
        });
        return chain.then(function () {
          var bal = S.qa12_08.state.data.hearts.balance;
          eq(bal, base + 3, '5명이 눌러도 하루 3개까지만 하트가 붙습니다');
          eq(S.qa12_08.state.data.hearts.reviewLike.today, 3, '오늘 후기 좋아요 3개');
          /* 본인 글에는 하트가 붙지 않습니다 */
          w.unlock();
          var mine = S.qa12_08.actions.toggleLike(p.id);
          var grant = (mine && mine.reviewHeart) || {};
          eq(grant.given, false, '본인 후기 좋아요에는 하트 보상 없음');
          /* 좋아요를 취소해도 이미 받은 하트는 그대로 */
          w.unlock();
          S.qa12_01.actions.toggleLike(p.id);
          return S.qa12_01.flush().then(w.reload);
        }).then(function () {
          eq(S.qa12_08.state.data.hearts.balance, S.qa12_08.state.data.hearts.base + 2 + 3, '취소해도 받은 하트는 회수하지 않습니다');
        });
      });
    });
  });

  /* ---------- 9. 커스텀 라켓 — 구매·잔액 부족·상태 ---------- */
  test('qa12 라켓: 파츠 구매에 하트가 쓰이고, 모자라면 막히고, 상태 연출이 이어진다', function () {
    return world().then(function (w) {
      var S = w.S;
      var K = S.qa12_11;
      var before = K.state.data.hearts.balance;
      var buy = K.actions.buyRacketPart('frame', 'carbon');
      ok(buy && buy.ok && buy.purchased, '프레임 구매');
      eq(buy.balance, before - 2, '2하트 차감');
      ok((buy.gear.custom.unlocked || []).indexOf('frame:carbon') >= 0, '산 파츠가 장착 목록에 들어갑니다');
      return K.flush().then(w.reload).then(function () {
        w.unlock();
        var poor = S.qa12_10;
        eq(poor.state.data.hearts.balance, 3, '하트 3개 계정');
        /* 2개를 선물로 써서 1개만 남긴 뒤, 2하트 파츠는 막힙니다 */
        poor.actions.giftHeart('qa12_01', '고마워');
        return poor.flush();
      }).then(function () {
        w.unlock();
        S.qa12_10.actions.giftHeart('qa12_02', '고마워');
        return S.qa12_10.flush().then(w.reload);
      }).then(function () {
        var poor = S.qa12_10;
        eq(poor.state.data.hearts.balance, 1, '하트 1개');
        w.unlock();
        var denied = poor.actions.buyRacketPart('frame', 'carbon');
        eq(denied.ok, false, '하트가 모자라면 구매 불가');
        eq(denied.reason, 'hearts', '이유: 하트 부족');
        /* 상태 연출 — 오래 쉬면 worn, 더 오래 쉬면 broken */
        ok(BM.racketcustom && BM.racketcustom.conditionOf, '라켓 상태 계산기');
        var now = new Date();
        var state = { me: { theme: { gear: { racket: '내 라켓', string: '게이지', tension: 26, strungAt: U.ymd(U.addDays(now, -3)), cycleDays: 30, memo: '' } } }, data: { records: [] } };
        var cond = BM.racketcustom.conditionOf(state, now);
        ok(cond && cond.level, '상태를 계산합니다: ' + (cond && cond.level));
        var state2 = { me: { theme: { gear: { racket: '내 라켓', string: '게이지', tension: 26, strungAt: U.ymd(U.addDays(now, -10)), cycleDays: 30, memo: '' } } }, data: { records: [] } };
        var cond2 = BM.racketcustom.conditionOf(state2, now);
        ok(cond2 && cond2.level, '더 오래 쉰 상태도 계산: ' + (cond2 && cond2.level));
      });
    });
  });

  /* ---------- 10. 요청 카드의 '함께 치기 좋은 때' (bm-v1.134.0) ---------- */
  test('qa12 궁합 힌트: 같은 시간대·체육관이면 한 줄로 겹쳐 보여 준다', function () {
    return world().then(function (w) {
      var S = w.S;
      var idx = S.qa12_01.state.data.idx;
      var same = D.matchOverlap(idx, 'qa12_01', 'qa12_02', { availability: '주말', club: '나래울', region: '경기' });
      ok(same.shared.indexOf('주말') >= 0, '둘 다 주말이면 공통 시간');
      includes(same.text, '둘 다 주말', '한 줄 문구');
      eq(same.tone, 'good', '겹치면 좋은 톤');
      var diff = D.matchOverlap(idx, 'qa12_01', 'qa12_02', { availability: '평일 저녁', club: '나래울', region: '경기' });
      eq(diff.shared.length, 0, '주말·평일 저녁은 겹치지 않음');
      eq(diff.tone, 'diff', '다르면 다른 톤');
      includes(diff.text, '시간대가 달라요', '다를 때 문구');
      eq(diff.sameClub, false, '체육관이 다르면 같은 체육관 아님');
      var any = D.matchOverlap(idx, 'qa12_01', 'qa12_02', { availability: '무관', club: '나래울', region: '경기' });
      eq(any.shared.length, 1, '무관이면 상대가 되는 시간대(주말)가 겹칩니다');
      eq(any.shared[0], '주말', '무관 × 주말 = 주말');
      /* 화면 코드가 이 값을 그리는지 */
      var src = require('fs').readFileSync(require('path').join(root.__REPO_ROOT__, 'js/views/matching.js'), 'utf8');
      includes(src, 'overlapLine', '요청 카드가 궁합 힌트를 그립니다');
      includes(src, 'data-cancel-match', '보낸 요청 취소 버튼이 있습니다');
    });
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
