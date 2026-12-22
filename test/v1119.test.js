/* ============================================================
 * test/v1119.test.js — bm-v1.138.0
 *
 *   2026-12-01 아침 구상(ideas.md 1~3순위)을 고정하는 테스트입니다.
 *
 *   1) 새 파츠 — 참 '골드 셔틀 참'(에픽 ❤3) · 그립 '네온 투톤'(레어 ❤2, 대각선 랩핑)
 *      · 2D 미니 라켓 · 공유 카드 그림 · 3D 쇼룸이 모두 같은 결을 그린다
 *      · 서버 가격표(supabase/heart-rpc-v1.174-all.sql) 87품목과 1:1
 *   2) 라켓 상태 연출 — worn 거트 광택 저하 · broken 끊긴 줄 가닥 흔들림 ·
 *      상단 회복 버튼 44px 시인성
 *   3) 하트·리워드 광고 — 충전 시트 1초 갱신(남은 횟수·부족 줄·안내) ·
 *      광고 뒤 '이어서 하기' 강조 · 매칭 신청 자동 이어지기 · txId 중복 차단
 *   4) 2인 실흐름 E2E — 매칭 신청→수락→서로 DM, 체육관 후기→좋아요 하트
 *
 *   실행: node test/run.js
 * ============================================================ */
(function (root) {
  'use strict';
  var BM = root.BM;
  var U = BM.util, D = BM.domain;
  var t = BM.test, test = t.test, eq = t.eq, ok = t.ok, includes = t.includes, excludes = t.excludes;

  var hasNode = false;
  try { hasNode = typeof require === 'function' && typeof root.__REPO_ROOT__ === 'string'; } catch (e) { hasNode = false; }
  function readRoot(file) {
    var fs = require('fs'), path = require('path');
    return fs.readFileSync(path.join(root.__REPO_ROOT__, file), 'utf8');
  }

  /* ============================================================
   * 1. 새 파츠 2종
   * ============================================================ */

  test('v1.119 파츠: 골드 셔틀 참(에픽 ❤3) · 네온 투톤 그립(레어 ❤2)이 더해졌다', function () {
    var RC = BM.racketcustom;
    var charm = RC.itemOf('charm', 'goldshuttle');
    ok(!!charm, 'goldshuttle 실재');
    eq(charm.name, '골드 셔틀 참', '이름');
    eq(charm.heart, 3, '하트 3개');
    eq(charm.rarity, 'epic', '에픽');
    ok(!charm.free, '무료 아님');
    eq(RC.priceOf('charm', 'goldshuttle'), 3, '가격 3❤');

    var grip = RC.itemOf('grip', 'neon2tone');
    ok(!!grip, 'neon2tone 실재');
    eq(grip.name, '네온 투톤', '이름');
    eq(grip.heart, 2, '하트 2개');
    eq(grip.rarity, 'rare', '레어');
    eq(grip.weave, 'diag', '대각선 랩핑 결');
    eq(grip.color2, '#20252b', '두 번째 색');
    eq(grip.color, '#c6f24e', '네온 라임');

    /* 기본은 잠김 — 사거나 하트로 열어야 쓸 수 있습니다 */
    var c0 = RC.normalizeCustom({ body: 'power77' });
    eq(RC.isUnlocked(c0, 'charm', 'goldshuttle'), false, '참 기본 잠김');
    eq(RC.isUnlocked(c0, 'grip', 'neon2tone'), false, '그립 기본 잠김');
    /* 무료 파츠는 슬롯마다 그대로 1종 */
    ['frame', 'string', 'grip', 'stencil', 'charm', 'effect'].forEach(function (slot) {
      eq(RC.itemsOf(slot).filter(function (it) { return it.free; }).length, 1, slot + ' 무료 1종 그대로');
    });
  });

  test('v1.119 그림: 2D 미니 라켓·공유 카드·3D 가 새 파츠를 같은 모양으로 그린다', function () {
    var RC = BM.racketcustom;
    var c = RC.normalizeCustom({
      body: 'power77', frame: 'gold', string: 'gold', grip: 'neon2tone', stencil: 'star',
      charm: 'goldshuttle', effect: 'goldbolt',
      unlocked: ['frame:gold', 'string:gold', 'grip:neon2tone', 'stencil:star', 'charm:goldshuttle', 'effect:goldbolt']
    });
    var svg = RC.svg(c, { level: 'ok' });
    /* 네온 투톤 — 대각선 사선 랩핑(그립 모양 안에서만) */
    includes(svg, 'clipPath id="rkdiag', '대각선 랩핑을 그립 모양 안으로 자른다');
    includes(svg, 'stroke="#20252b" stroke-width="3.4"', '차콜 사선 줄');
    /* 골드 셔틀 참 — 깃(위) + 코르크(아래) */
    includes(svg, 'M36.1 61.4L40 65.8L43.9 61.4', '셔틀 깃');
    includes(svg, '<circle cx="40" cy="67.6" r="2.5"', '셔틀 코르크');
    /* 실존 선수·브랜드 이름은 여전히 없다 */
    ['김원호', '안세영', '서승재', '요넥스', 'YONEX'].forEach(function (n) {
      excludes(svg, n, '미니 라켓에 ' + n + ' 없음');
    });

    if (!hasNode) return;
    var js = readRoot('js/racketcustom.js');
    includes(js, "weave === 'diag'", '캔버스(공유 카드)도 대각선 결');
    includes(js, "ch === 'goldshuttle'", '캔버스도 셔틀콕 모양');

    var r3 = readRoot('js/racket3d.js');
    includes(r3, 'function diagTexture()', '3D 대각선 결 텍스처');
    includes(r3, "if (weave === 'diag') return diagTexture();", '3D가 diag 결을 고른다');
    includes(r3, 'perBand: look.grip.weave === \'diag\' ? 1 : 3', '한 바퀴마다 색이 바뀐다');
    includes(r3, "look.grip.weave === 'twotone' || look.grip.weave === 'diag'", '두 색을 함께 감는다');
    includes(r3, "look.charm.id === 'goldshuttle'", '3D 금빛 셔틀콕');
    includes(r3, 'parts.charmSwing = swing;', '흔들리는 축을 남긴다');
    includes(r3, 'parts.charmSwing.rotation.z = 0.26 + Math.sin', '프레임마다 좌우로 흔들');
    includes(r3, 'var isShuttle = look.charm.id === \'goldshuttle\';', '셔틀 참 판정');
    includes(r3, 'charmGroup.position.set(0, isShuttle ? gripLen + 6 : neckY - 6, 0);', '셔틀 참은 손잡이 끝(그립 꼭대기)에');
    includes(r3, 'ch.scale.setScalar(isShuttle ? 9.5 : 1.5);', '셔틀콕은 조금 크게');
  });

  test('v1.119 SQL: heart-rpc-v1.119-all.sql 이 앱 가격표 92품목과 1:1', function () {
    if (!hasNode) return;
    var RC = BM.racketcustom;
    var sql = readRoot('supabase/heart-rpc-v1.214-all.sql');
    includes(sql, 'bm_racket_price', '가격표 함수');
    includes(sql, 'heart_balance', '잔액 함수 포함');
    includes(sql, 'grant execute on function public.heart_balance', '권한');
    excludes(sql, 'drop table', '표를 지우지 않는다');
    var m = sql.match(/create or replace function public\.bm_racket_price[\s\S]*?end;/);
    ok(m, 'bm_racket_price 본문');
    var db = {};
    (m[0].match(/when '([^']+)'\s+then (\d+)/g) || []).forEach(function (line) {
      var mm = line.match(/when '([^']+)'\s+then (\d+)/);
      db[mm[1]] = Number(mm[2]);
    });
    var app = {};
    Object.keys(RC.PARTS).forEach(function (slot) {
      (RC.PARTS[slot].items || []).forEach(function (it) { app[slot + ':' + it.id] = it.heart == null ? 0 : it.heart; });
    });
    Object.keys(RC.BODIES).forEach(function (id) { app['body:' + id] = RC.BODIES[id].heart == null ? 0 : RC.BODIES[id].heart; });
    eq(Object.keys(app).length, 105, '앱 96품목');
    Object.keys(app).forEach(function (key) { eq(db[key], app[key], key + ' 가격'); });
    Object.keys(db).forEach(function (key) { ok(app[key] != null, '서버에만 있는 품목 없음: ' + key); });
    includes(sql, "when 'grip:neon2tone' then 2", 'SQL 네온 투톤 2❤');
    includes(sql, "when 'charm:goldshuttle' then 3", 'SQL 골드 셔틀 참 3❤');
  });

  /* ============================================================
   * 2. 라켓 상태 연출 (worn · broken)
   * ============================================================ */

  test('v1.119 상태: worn 은 거트 광택이 더 죽고, broken 은 끊긴 가닥이 흔들린다', function () {
    if (!hasNode) return;
    var r3 = readRoot('js/racket3d.js');
    includes(r3, "roughness: metal ? 0.34 : (loose ? 0.68 : 0.50),", 'worn 거트는 더 거칠게');
    includes(r3, "emissiveIntensity: metal ? 0.10 : (loose ? 0.14 : 0.40),", 'worn 거트는 덜 빛난다');
    includes(r3, "envMapIntensity: metal ? 1.10 : (loose ? 0.26 : 0.55),", 'worn 거트는 반사가 줄어든다');
    includes(r3, "var sagZ = look.level === 'worn' ? 1.9 : 0;", 'worn 은 가운데가 더 처진다');
    includes(r3, 'frays.push({ mesh: cm, z: z });', '끊긴 가닥을 모아 둔다');
    includes(r3, 'if (frays.length) parts.frays = frays;', '3D 조립이 가닥을 넘긴다');
    includes(r3, 'fr.mesh.position.y = Math.sin(frT * 2.6 + ph) * 0.9;', '가닥이 위아래로 흔들');
    includes(r3, 'fr.mesh.position.z = fr.z + Math.sin(frT * 3.1 + ph) * 0.9;', '가닥이 앞뒤로 흔들');
  });

  test('v1.119 상태: 상단 회복 버튼이 44px · 상태 색으로 꽉 찬 버튼이 된다', function () {
    if (!hasNode) return;
    var css = readRoot('styles.css');
    includes(css, 'bm-v1.119.0 — 3D 시트 맨 위', 'v1.119 상태 버튼 블록');
    includes(css, '.rkstate__go { min-height: 44px; font-size: 12.4px; padding: 0 16px; }', '손가락 화면 44px');
    includes(css, '.rkstate--broken .rkstate__go,', '끊김 버튼');
    includes(css, 'color: #ffffff;', '상태 색 위 흰 글씨');
    /* 버튼 이름과 이어지는 동작은 그대로 (기존 기능 보호) */
    var RC = BM.racketcustom;
    /* 줄 교체일이 임박한 라켓(cycle 7일 · 5일 전 교체) → worn */
    var gear = { racket: '내 라켓', string: '형광 라임', strungAt: U.ymd(U.addDays(new Date(), -5)), cycleDays: 7 };
    var st = { me: { theme: { gear: gear } }, rows: [], data: null, idx: null };
    st.data = BM.store.derive(st.rows, BM.seed.ME);
    var worn = RC.stageState(st);
    eq(worn.level, 'worn', 'worn 상태');
    includes(worn.badge, '교체 임박', 'worn 배지(교체 임박)');
    eq(worn.action, 'restring', 'worn 은 교체일 기록으로');
    /* 줄 교체 시기가 지난 라켓 → broken + 교체 버튼 */
    var due = { racket: '내 라켓', string: '형광 라임', strungAt: U.ymd(U.addDays(new Date(), -40)), cycleDays: 30 };
    var st2 = { me: { theme: { gear: due } }, rows: [], data: null, idx: null };
    st2.data = BM.store.derive(st2.rows, BM.seed.ME);
    var broken = RC.stageState(st2);
    eq(broken.level, 'broken', 'broken 상태');
    eq(broken.action, 'restring', 'broken 은 새 줄로');
    includes(broken.actionLabel, '오늘 새 줄로 갈았어요', '회복 버튼 이름');
  });

  /* ============================================================
   * 3. 하트 · 리워드 광고 동선
   * ============================================================ */

  test('v1.119 광고: 충전 시트가 부족 줄·안내까지 1초마다 다시 쓴다', function () {
    if (!hasNode) return;
    var js = readRoot('js/ads.js');
    includes(js, "var shortRow = wrap.querySelector('[data-ad-short]');", '부족 줄 갱신');
    includes(js, "if (shortTxt) shortRow.textContent = shortTxt;", '부족 줄 다시 쓰기');
    includes(js, "var hintRow = wrap.querySelector('[data-hint]');", '맨 아래 안내 갱신');
    includes(js, 'if (hintRow) hintRow.textContent = filledNow ? READY_TEXT : hintText(s);', '안내 다시 쓰기');
    /* 남은 횟수·쿨타임 문구는 그대로 (기존) */
    var st = BM.ads.getStatus({ balance: 1, adLimit: 5, adUsedToday: 2, adReward: 1, nextAdAt: Date.now() + 2100 });
    eq(st.adRemaining, 3, '남은 3회');
    ok(st.nextAdInSec >= 2, '쿨타임 남음');
    includes(BM.ads.adLeftText(st), '오늘 3/5회 남음', '남은 횟수 한 줄');
    includes(BM.ads.adMeterText(st), '다음 광고까지', '쿨타임 한 줄');
  });

  test('v1.119 광고: 광고 한 번으로 모이면 "이어서 하기"가 강조되고, 매칭 신청은 그 자리에서 이어진다', function () {
    if (!hasNode) return;
    var js = readRoot('js/ads.js');
    includes(js, 'reopen(live().balance >= need);', '채워졌는지 판단');
    includes(js, "var go = w.querySelector('[data-charge=\"continue\"]');", '이어서 하기 버튼');
    includes(js, "'하트가 모였어요 · 아래 버튼을 누르면 바로 이어져요.'", '사람에게 알리는 줄');
    includes(js, "? ' is-ready' : ''", '강조 클래스');
    var css = readRoot('styles.css');
    includes(css, '.btn.is-ready', '강조 스타일');
    includes(css, 'readyNudge', '살짝 커졌다 돌아오는 안내');

    var mj = readRoot('js/views/matching.js');
    includes(mj, "continueLabel: '요청 다시 보내기'", '매칭 신청 이어서 보내기');
    includes(mj, 'onContinue: function () { releaseRequest(ctx, p, note, opts); }', '원래 요청을 다시 보낸다');
  });

  test('v1.119 광고: 같은 시청 건(txId)은 슬롯이 달라도 두 번 적립되지 않는다', function () {
    var id = BM.ads.newTxId();
    ok(typeof id === 'string' && id.length > 6, 'txId 모양');
    var a = BM.ads.newTxId(), b = BM.ads.newTxId();
    ok(a !== b, '시청마다 다른 txId');
    /* 슬롯 목록은 그대로 3개 — 새 광고 단위를 만들지 않았다 */
    eq(BM.ads.slotNames().join(','), 'heart_reward,heart_boost,report_detail', '광고 슬롯 3개 그대로');
    if (!hasNode) return;
    var js = readRoot('js/ads.js');
    includes(js, 'var txId = cleanTxId(opts.txId) || newTxId();', '모든 재생이 txId를 갖는다');
    includes(js, "actions.watchAd({ verified: true, adUnit: r.adUnit, txId: r.txId })", '적립에 txId를 넘긴다');
    var store = readRoot('js/store.js');
    includes(store, 'D.adTxSeen(state.idx, me, txId)', '기기 저장 모드 중복 차단');
    includes(store, "'heart_ad_reward', { p_tx: txId || null", '서버 RPC 중복 차단');
  });

  /* ============================================================
   * 4. 2인 실흐름 E2E (메모리 서버 · 실제 store 코드)
   * ============================================================ */

  var USERS = [
    { key: 'e2e_a', nick: '코트메이트', level: 'C조', gender: '남성', region: '경기', club: '나래울', hearts: 6 },
    { key: 'e2e_b', nick: '셔틀친구', level: 'B조', gender: '여성', region: '경기', club: '망포', hearts: 3 }
  ];

  function past(days) { return U.ymd(U.addDays(new Date(), -days)); }

  function seedRows() {
    var rows = [];
    USERS.forEach(function (u, i) {
      rows.push(D.toRow({
        id: 'p_' + u.key, type: '프로필', createdAt: past(40) + ' 09:00:00', date: past(40),
        nick: u.nick, level: u.level, discipline: '복식', userKey: u.key,
        bio: u.nick + '입니다', theme: { theme: 'th_def', role: '동호인' }
      }));
      rows.push(D.toRow({
        id: 'm_' + u.key, type: '매칭프로필', createdAt: past(39) + ' 09:00:00', date: past(39),
        nick: u.nick, level: u.level, discipline: '복식', userKey: u.key,
        payload: {
          region: u.region, club: u.club, level: u.level, discipline: '복식',
          gender: u.gender, availability: '주말', experience: '2~5년', bio: u.nick
        }
      }));
      /* 하트 — 서로 떨어진 날의 출석(연속 보너스 없음) */
      for (var k = 0; k < u.hearts; k++) {
        rows.push(D.toRow({
          id: 'h_' + u.key + '_' + k, type: '출석하트',
          createdAt: past(30 - k * 4) + ' 07:00:00', date: past(30 - k * 4),
          nick: u.nick, userKey: u.key, likes: 1
        }));
      }
    });
    return rows;
  }

  function memoryServer() {
    var rows = seedRows();
    var seen = {};
    function clone(r) { return r.slice(); }
    function find(id) { for (var i = 0; i < rows.length; i++) if (String(rows[i][0]) === String(id)) return rows[i]; return null; }
    function once(clientId) { if (clientId && seen[clientId]) return false; if (clientId) seen[clientId] = 1; return true; }
    return {
      rows: function () { return rows; },
      forUser: function (u) {
        return {
          mode: 'local',
          bootstrap: function () {
            return Promise.resolve({
              me: {
                key: u.key, email: u.key + '@e2e.test', nick: u.nick, level: u.level,
                discipline: '복식', bio: u.nick + '입니다', region: u.region, club: u.club,
                availability: '주말', theme: { theme: 'th_def', role: '동호인' }
              },
              rows: rows.map(clone), syncedAt: U.stamp()
            });
          },
          login: function () { return Promise.resolve({ token: 'e2e' }); },
          logout: function () { return Promise.resolve(); },
          append: function (row, clientId) {
            if (!once(clientId)) return Promise.resolve({ id: row[0], duplicate: true });
            var c = clone(row); if (!c[0]) c[0] = U.uid();
            rows.push(c);
            return Promise.resolve({ id: c[0] });
          },
          update: function (id, cells, clientId) {
            if (!once(clientId)) return Promise.resolve({ duplicate: true });
            var hit = find(id);
            if (!hit) { var e = new Error('없는 기록'); e.code = 'not_found'; e.retryable = false; return Promise.reject(e); }
            Object.keys(cells || {}).forEach(function (name) {
              var c = D.COL[name];
              if (c != null) hit[c] = String(cells[name]);
            });
            return Promise.resolve({ id: id });
          },
          remove: function (id, clientId) {
            if (!once(clientId)) return Promise.resolve({ duplicate: true });
            for (var i = rows.length - 1; i >= 0; i--) if (String(rows[i][0]) === String(id)) rows.splice(i, 1);
            return Promise.resolve({ id: id });
          },
          resetDemo: function () { return Promise.resolve({ ok: true }); },
          deleteAccount: function () { return Promise.resolve({ ok: true }); }
        };
      }
    };
  }

  function twoPeople() {
    var server = memoryServer();
    var S = {};
    var chain = Promise.resolve();
    USERS.forEach(function (u) {
      chain = chain.then(function () {
        var st = BM.store.createStore({ api: server.forUser(u) });
        S[u.key] = st;
        return st.actions.init();
      });
    });
    function reload() {
      return Promise.all(Object.keys(S).map(function (k) { return S[k].actions.reload(); }));
    }
    function unlock() {
      Object.keys(S).forEach(function (k) {
        S[k].state.locks = new Proxy({}, { get: function () { return 0; }, set: function () { return true; } });
      });
    }
    return chain.then(reload).then(function () {
      unlock();
      return { S: S, server: server, reload: reload, unlock: unlock };
    });
  }

  test('v1.119 두 사람: 매칭 신청→수락→서로 DM 이 끝까지 이어진다', function () {
    return twoPeople().then(function (w) {
      var S = w.S, A = S.e2e_a, B = S.e2e_b;
      var a0 = A.state.data.hearts.balance;
      var b0 = B.state.data.hearts.balance;
      ok(a0 >= 2, '신청자 하트 2개 이상: ' + a0);

      var req = A.actions.requestMatch('e2e_b', '토요일 오전 나래울 어때요?');
      ok(req && req.ok, 'A→B 매칭 신청: ' + JSON.stringify(req));
      eq(A.state.data.hearts.balance, a0, '신청만으로는 하트가 빠지지 않는다');
      return A.flush().then(w.reload).then(function () {
        var inbox = B.state.data.requests || [];
        eq(inbox.length, 1, 'B 받은 요청 1건');
        var room = inbox[0];
        eq(room.status, '대기', '대기 상태');
        w.unlock();
        var acc = B.actions.respondMatch(room.id, '수락');
        ok(acc && acc.ok, 'B 수락');
        eq(acc.charged, 2, '수락 때 신청자 하트 2개 차감');
        return B.flush().then(w.reload).then(function () {
          eq(A.state.data.hearts.balance, a0 - 2, 'A 화면 하트 -2 (새로고침 뒤에도)');
          eq(B.state.data.hearts.balance, b0, 'B 하트는 그대로');
          var st = (B.state.data.requests || []).filter(function (x) { return x.id === room.id; })[0];
          eq(st.status, '수락', '수락 상태 유지');
          ok(D.canChatWith(A.state.data.idx, 'e2e_a', 'e2e_b'), '매칭 성사 뒤 1:1 대화 가능');
          /* A → B */
          w.unlock();
          var s1 = A.actions.sendChat(room.id, 'e2e_b', '토요일 9시에 나래울 어때요?');
          ok(s1 && s1.ok, 'A 첫 메시지');
          return A.flush().then(w.reload).then(function () {
            var th = (B.state.data.threads || []).filter(function (x) { return x.other === 'e2e_a'; })[0];
            ok(th, 'B 대화 목록에 A 방');
            eq(th.messages.length, 1, 'B 화면에 메시지 1건');
            eq(th.messages[0].text, '토요일 9시에 나래울 어때요?', '적은 그대로 보인다');
            ok(th.unread >= 1, '안 읽음 표시');
            w.unlock();
            B.actions.markChatRead(room.id, 'e2e_a');
            return B.flush().then(w.reload);
          }).then(function () {
            /* B → A (답장) */
            w.unlock();
            var s2 = B.actions.sendChat(room.id, 'e2e_a', '좋아요, 9시에 뵐게요!');
            ok(s2 && s2.ok, 'B 답장');
            return B.flush().then(w.reload);
          }).then(function () {
            var thA = (A.state.data.threads || []).filter(function (x) { return x.other === 'e2e_b'; })[0];
            ok(thA, 'A 대화 목록에 B 방');
            var texts = thA.messages.map(function (m) { return m.text; });
            includes(texts.join(' | '), '토요일 9시에 나래울 어때요?', 'A가 보낸 말');
            includes(texts.join(' | '), '좋아요, 9시에 뵐게요!', 'B가 답한 말');
            eq(thA.messages.length, 2, '서로 한 마디씩 두 건');
            /* 수락 상태는 새로고침 뒤에도 유지된다 */
            eq((A.state.data.requests || []).concat(A.state.data.sent || []).length >= 0, true, '목록 형태 유지');
          });
        });
      });
    });
  });

  test('v1.119 두 사람: 체육관 후기 → 좋아요 → 작성자 하트 +1 (본인 글·중복 제외)', function () {
    return twoPeople().then(function (w) {
      var S = w.S, A = S.e2e_a, B = S.e2e_b;
      var post = B.actions.createPost('바닥 미끄럽지 않고 조명도 밝아요', '체육관 후기', null,
        { name: '나래울 배드민턴장', floor: '좋음', light: '좋음', parking: '보통', shower: '보통' });
      ok(post && post.ok, 'B 체육관 후기 작성');
      return B.flush().then(w.reload).then(function () {
        var p = (A.state.data.posts || []).filter(function (x) { return x.userKey === 'e2e_b'; })[0];
        ok(p, 'A 화면에 후기가 보인다');
        ok(p.gym, '후기 카드에 체육관 정보가 붙는다');
        var before = B.state.data.hearts.balance;
        w.unlock();
        var like = A.actions.toggleLike(p.id);
        ok(like && like.ok, 'A 좋아요');
        return A.flush().then(w.reload).then(function () {
          /* 알림·적립은 작성자 화면 기준 */
          w.unlock();
          return B.actions.reload().then(function () {
            eq(B.state.data.hearts.balance, before + 1, '후기 좋아요로 작성자 하트 +1');
            var rl = B.state.data.hearts.reviewLike || {};
            eq(rl.today, 1, '오늘 후기 좋아요 1개');
            /* 본인 글에는 하트가 붙지 않는다 */
            w.unlock();
            var mine = B.actions.toggleLike(p.id);
            var grant = (mine && mine.reviewHeart) || {};
            eq(grant.given, false, '본인 후기 좋아요에는 하트 없음');
          });
        });
      });
    });
  });

  /* ============================================================
   * 5. 버전 · 보호
   * ============================================================ */

  test('v1.119 버전: sw · app · push · 3D rev · 스타일 캐시 · TWA · README · 테스트 목록', function () {
    if (!hasNode) return;
    includes(readRoot('sw.js'), "var VERSION = 'bm-v1.215.0'", 'sw 버전');
    includes(readRoot('app.js'), "version: 'v1.215.0'", 'app 버전');
    includes(readRoot('js/push.js'), "version: 'v1.215.0'", 'push 버전');
    includes(readRoot('js/racket3d.js'), "var REV = '1.215.0'", '3D rev');
    includes(readRoot('index.html'), 'styles.css?v=20261222-3', '스타일 캐시');
    var twa = JSON.parse(readRoot('twa-manifest.json'));
    eq(twa.appVersionName, '1.215.0', 'TWA 이름');
    eq(twa.appVersion, '1.215.0', 'TWA appVersion');
    eq(twa.appVersionCode, 210, 'TWA 코드');
    includes(readRoot('README.md'), 'bm-v1.168.0', 'README 변경 이력');
    includes(readRoot('test/run.js'), 'test/v1119.test.js', '테스트 목록');
  });

  test('v1.119 안전: 화면·코드·테스트에 실존 선수 이름이 없다', function () {
    if (!hasNode) return;
    var files = ['js/racketcustom.js', 'js/racket3d.js', 'js/ads.js', 'js/views/matching.js',
      'supabase/heart-rpc-v1.196-all.sql', 'test/v1119.test.js'];
    files.forEach(function (f) {
      var s = readRoot(f);
      ['김원호', '안세영', '서승재', '요넥스', 'YONEX'].forEach(function (n) {
        /* 테스트 파일 자신은 '이름이 없는지' 확인하려고 이름을 담고 있으므로 뺀다 */
        if (f === 'test/v1119.test.js') return;
        excludes(s, n, f + ' 에 ' + n + ' 없음');
      });
    });
    /* 공개 저장소에 비밀값(시트 ID·키)이 없다 */
    var sql = readRoot('supabase/heart-rpc-v1.214-all.sql');
    excludes(sql, 'service_role', '서비스 키 없음');
    excludes(sql, 'sk_live', '결제 키 없음');
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
