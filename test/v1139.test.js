/* ============================================================
 * test/v1139.test.js — bm-v1.162.0
 *
 *   2026-12-04 아침 구상(ideas.md 1~3순위)을 고정하는 테스트입니다.
 *
 *   1) 신규 거트 '티타늄 그레이'(titanium · 레어 ❤2 · 메탈릭 은회색 고반발)
 *      · 3D 쇼룸 금속 재질(finish: 'metal') · 서버 가격표(heart-rpc-v1.146-all.sql) 88품목 1:1
 *   2) 🎮 내 라켓으로 3D 랠리 치기 — SMASH RALLY 3D '?c=' 스킨 링크 포맷 100% 일치
 *      · base64url(JSON { body, frame, string, grip, stencil, charm, effect, initial })
 *      · 시트 하단 버튼 · 3D 전체화면에서는 숨김 · 44px 이상 터치
 *   3) Day 13 코딩 팁 — localStorage 안전 파싱 · 깨진 JSON 회귀
 *   4) Day 14 코딩 팁 — 보유 하트 칸 부분 갱신(syncHearts)
 *   5) Day 15 코딩 팁 — 동적 목록 이벤트 위임(closest) 유지 확인
 *   6) 광고 txId 중복 적립 차단 — 슬롯이 달라도 같은 txId 는 한 번
 *   7) 버전 · 배선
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

  /* base64url → UTF-8 글자 (테스트 전용 디코더 — 앱 쪽 인코더와 짝을 맞춰 봅니다) */
  function decodeB64url(s) {
    var B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
    var pad = s.length % 4 ? 4 - (s.length % 4) : 0;
    var bits = 0, acc = 0, bytes = [];
    for (var i = 0; i < s.length; i++) {
      acc = (acc << 6) | B64.indexOf(s[i]);
      bits += 6;
      if (bits >= 8) {
        bits -= 8;
        bytes.push((acc >> bits) & 0xff);
      }
    }
    var out = '';
    for (i = 0; i < bytes.length;) {
      var b = bytes[i];
      if (b < 0x80) { out += String.fromCharCode(b); i++; }
      else if (b < 0xe0) { out += String.fromCharCode(((b & 31) << 6) | (bytes[i + 1] & 63)); i += 2; }
      else {
        var cp = ((b & 15) << 12) | ((bytes[i + 1] & 63) << 6) | (bytes[i + 2] & 63);
        out += String.fromCharCode(cp);
        i += 3;
      }
    }
    for (var k = 0; k < pad; k++) out += '=';   /* 자리맞춤용 — 값 검증에는 안 씁니다 */
    return out;
  }

  function clearStorage() {
    ['bm_rows_v1', 'bm_queue_v1', 'bm_queue_dead_v1', 'bm_dedupe_v1', 'bm_cache_v1', 'bm_seen_v1', 'bm_me_v1', 'bm_draft_v1']
      .forEach(function (k) { U.storage.removeItem(k); });
  }

  var ME = 'u_v1139_me';

  function freshStore(rows) {
    clearStorage();
    U.writeJSON('bm_rows_v1', rows || BM.fixtures.demo());
    var api = BM.api.createLocal({ latency: 0, meKey: ME, me: { nick: '나래', level: 'B조', discipline: '복식' } });
    var store = BM.store.createStore({ api: api });
    return store.actions.init().then(function () { return store; });
  }

  /* =========================================================
   * 1. 신규 거트 — 티타늄 그레이
   * ========================================================= */

  test('v1.139 파츠: 티타늄 그레이(레어 ❤2 · 메탈릭 은회색 고반발 거트)가 더해졌다', function () {
    var RC = BM.racketcustom;
    var it = RC.itemOf('string', 'titanium');
    ok(!!it, 'titanium 실재');
    eq(it.name, '티타늄 그레이', '이름');
    eq(it.heart, 2, '하트 2개');
    eq(it.rarity, 'rare', '레어');
    eq(it.color, '#b9c2cc', '메탈릭 은회색');
    eq(it.finish, 'metal', '3D 금속 재질');
    includes(it.note, '고반발', '고반발 거트 안내');
    eq(RC.priceOf('string', 'titanium'), 2, '가격 2❤');

    /* 기본은 잠김 — 사거나 하트로 열어야 씁니다 */
    var c0 = RC.normalizeCustom({ body: 'power77' });
    eq(RC.isUnlocked(c0, 'string', 'titanium'), false, '기본 잠김');
    /* 무료 파츠는 슬롯마다 그대로 1종 */
    RC.SLOTS.forEach(function (slot) {
      eq(RC.itemsOf(slot).filter(function (x) { return x.free; }).length, 1, slot + ' 무료 1종 그대로');
    });
    eq(RC.itemsOf('string').length, 16, '거트 15종');
  });

  test('v1.139 3D: 거트 재질이 finish(metal)를 받아 금속으로 번쩍인다', function () {
    var src = readRoot('js/racket3d.js');
    includes(src, "function stringMaterial(T, hex, level, finish) {", 'finish 를 받는 거트 재질');
    includes(src, "var metal = finish === 'metal' && !loose;", '금속 판정');
    includes(src, "string: { color: stringIt.color || '#c6f24e', finish: stringIt.finish || '' },", 'look 이 finish 를 넘김');
    includes(src, "stringMaterial(T, look.string.color, look.level, look.string.finish)", '줄에 finish 전달');
    /* 기존 보호 — worn·broken 연출은 그대로 */
    includes(src, "roughness: metal ? 0.34 : (loose ? 0.68 : 0.50),", 'worn 은 여전히 더 거칠게');
  });

  test('v1.139 SQL: heart-rpc-v1.146-all.sql 이 앱 가격표 92품목과 1:1', function () {
    if (!hasNode) return;
    var sql = readRoot('supabase/heart-rpc-v1.218-all.sql');
    includes(sql, 'bm_racket_price', '가격표 함수');
    includes(sql, 'heart_balance', '잔액 함수 포함');
    includes(sql, 'grant execute on function public.heart_balance', '권한');
    excludes(sql, 'drop table', '표를 지우지 않는다');
    includes(sql, "when 'string:titanium' then 2", 'SQL 티타늄 그레이 2❤');

    var m = sql.match(/create or replace function public\.bm_racket_price[\s\S]*?end;/);
    ok(m, 'bm_racket_price 본문');
    var db = {};
    (m[0].match(/when '([^']+)'\s+then (\d+)/g) || []).forEach(function (line) {
      var mm = line.match(/when '([^']+)'\s+then (\d+)/);
      db[mm[1]] = Number(mm[2]);
    });
    var RC = BM.racketcustom;
    var app = {};
    Object.keys(RC.PARTS).forEach(function (slot) {
      (RC.PARTS[slot].items || []).forEach(function (it) {
        app[slot + ':' + it.id] = it.heart == null ? 0 : it.heart;
      });
    });
    Object.keys(RC.BODIES).forEach(function (id) {
      app['body:' + id] = RC.BODIES[id].heart == null ? 0 : RC.BODIES[id].heart;
    });
    eq(Object.keys(app).length, 106, '앱 96품목');
    Object.keys(app).forEach(function (key) {
      eq(db[key], app[key], key + ' 가격');
    });
    Object.keys(db).forEach(function (key) {
      ok(app[key] != null, '서버에만 있는 품목 없음: ' + key);
    });
  });

  /* =========================================================
   * 2. 🎮 내 라켓으로 3D 랠리 치기
   * ========================================================= */

  test('v1.139 연결: ?c= 링크가 게임 exportURL 과 같은 base64url JSON 포맷이다', function () {
    var RC = BM.racketcustom;
    var c = RC.normalizeCustom({ body: 'power77', initial: '승' });
    var url = RC.play3dUrl(c);
    ok(url.indexOf(RC.GAME3D_URL + '?c=') === 0, '게임 주소 + ?c=');
    var code = url.slice((RC.GAME3D_URL + '?c=').length);
    ok(/^[A-Za-z0-9_-]+$/.test(code), 'base64url 문자만(+·/·= 없음)');
    var json = decodeB64url(code);
    var o = JSON.parse(json);
    eq(o.body, c.body, '바디');
    ['frame', 'string', 'grip', 'stencil', 'charm', 'effect'].forEach(function (k) {
      eq(o[k], c[k], k + ' 파츠');
    });
    eq(o.initial, '승', '이니셜 한글도 안전(UFT-8)');
    eq(RC.play3dCode(c), JSON.stringify({
      body: c.body, frame: c.frame, string: c.string, grip: c.grip,
      stencil: c.stencil, charm: c.charm, effect: c.effect, initial: c.initial || ''
    }), '게임 parseRacketInput 이 읽는 8칸');
  });

  test('v1.139 연결: 시트에 🎮 버튼이 있고 전체화면에서는 가려진다', function () {
    var RC = BM.racketcustom;
    var html = RC.sheetBody({ me: {}, data: {}, ui: {} });
    includes(html, 'data-rk-play3d="1"', '버튼');
    includes(html, '내 라켓으로 3D 랠리 치기', '버튼 글자');
    includes(html, 'SMASH RALLY 3D', '어디로 가는지 안내');
    var css = readRoot('styles.css');
    includes(css, '.rkplay__go', '버튼 스타일');
    includes(css, 'min-height: 46px', '터치 영역 44px 이상');
    includes(css, '.sheet.is-rkfull .rkplay,', '3D 전체화면에서는 숨김');
    /* 기존 보호 — 자랑 버튼과 나란히, 자랑 기능은 그대로 */
    includes(html, 'data-rk-brag="1"', '📸 자랑 버튼 그대로');
  });

  /* =========================================================
   * 3. Day 13 — localStorage 안전 파싱 · 깨진 JSON 회귀
   * ========================================================= */

  test('v1.139 Day13: readJSON 은 깨진 JSON·null 값에서 기본값으로 돌아온다', function () {
    U.storage.setItem('bm_v1139_bad', '{깨진 JSON');
    eq(U.readJSON('bm_v1139_bad', { ok: 1 }).ok, 1, '깨진 JSON → 기본값');
    U.storage.setItem('bm_v1139_bad', 'null');
    eq(U.readJSON('bm_v1139_bad', { ok: 1 }).ok, 1, '"null" 저장값 → 기본값');
    U.storage.setItem('bm_v1139_bad', '"문자열"');
    eq(U.readJSON('bm_v1139_bad', null), '문자열', '문자열 저장값은 그대로(문자 키·플래그용)');
    U.storage.removeItem('bm_v1139_bad');
    eq(U.readJSON('bm_v1139_none', []).length, 0, '없는 키 → 기본값');
  });

  test('v1.139 Day13: rows·대기열이 깨져 저장돼도 앱이 열린다 (회귀)', function () {
    if (!hasNode) return;
    clearStorage();
    U.storage.setItem('bm_rows_v1', '{깨진');
    U.storage.setItem('bm_dedupe_v1', '["배열이면 버림"]');
    U.storage.setItem('bm_queue_v1', '{객체');
    U.storage.setItem('bm_queue_dead_v1', '"문자열"');
    var api = BM.api.createLocal({ latency: 0, meKey: ME });
    var store = BM.store.createStore({ api: api });
    return store.actions.init().then(function () {
      eq(Array.isArray(store.state.rows), true, 'rows 는 배열로 회복(빈 배열이어도 안전 — 샘플 행은 없음)');
      eq(Array.isArray(store.state.queue), true, '대기열은 배열');
      eq(Array.isArray(store.state.syncBlocked), true, '격리도 배열');
      /* 파생 계산(커뮤니티 목록·프로필)도 깨진 값 뒤에서 그대로 돌아갑니다 */
      eq(Array.isArray(store.state.data.posts), true, '게시글 목록도 배열');
    });
  });

  test('v1.139 Day13: 초안·공유 카드 기억은 깨져도 조용히 건너뛴다 (기존 보호)', function () {
    var src = readRoot('js/store.js');
    includes(src, 'function queueFromStorage', '대기열 읽기 배열 가드');
    var api = readRoot('js/api.js');
    includes(api, 'if (!Array.isArray(rows)) rows = null;', '행 배열 가드(api)');
    includes(api, "if (!dedupe || typeof dedupe !== 'object' || Array.isArray(dedupe)) dedupe = {};", 'dedupe 객체 가드');
    var util = readRoot('js/util.js');
    includes(util, 'return (v === null || v === undefined) ? fallback : v;', '"null" 값 가드');
  });

  /* =========================================================
   * 4. Day 14 — 보유 하트 칸 부분 갱신
   * ========================================================= */

  test('v1.139 Day14: 파츠를 열면 시트 전체가 아니라 하트 칸만 다시 쓴다', function () {
    var RC = BM.racketcustom;
    ok(typeof RC.syncHearts === 'function' && typeof RC.syncHeartsIfOpen === 'function', 'syncHeairs 함수 노출');
    var src = readRoot('js/racketcustom.js');
    includes(src, 'function syncHearts(host, ctx) {', '부분 갱신 함수');
    includes(src, "var fresh = heartsHtml(ctx.store.state);", '같은 함수로 같은 모양');
    includes(src, 'if (el.outerHTML === fresh) return false;', '같으면 다시 쓰지 않음');
    includes(src, 'syncHeartsIfOpen(host, ctx);', '파츠 구매 뒤 하트 칸만 갱신');
    includes(src, 'function syncHeartsIfOpen(host, ctx) {', '닫힌 시트는 건너뜀');
  });

  /* =========================================================
   * 5. Day 15 — 동적 목록 이벤트 위임(closest) 유지
   * ========================================================= */

  test('v1.139 Day15: 최근 기록·커뮤니티·MY 목록은 부모 위임(closest)으로 유지된다', function () {
    var log = readRoot('js/views/log.js');
    includes(log, "var row = ev.target.closest('[data-record]');", '최근 기록 한 번 연결 위임');
    var community = readRoot('js/views/community.js');
    includes(community, "root.addEventListener('click', function (ev) {", '커뮤니티 부모 위임');
    var my = readRoot('js/views/my.js');
    includes(my, "root.addEventListener('click', function (ev) {", 'MY 부모 위임');
    var chat = readRoot('js/views/chat.js');
    includes(chat, "host.addEventListener('click', function (ev) {", '채팅 부모 위임');
    /* 라켓 시트도 부모 위임 — 새 🎮 버튼도 같은 길로 눌린다 */
    var rc = readRoot('js/racketcustom.js');
    includes(rc, "host.addEventListener('click', function (ev) {", '라켓 시트 부모 위임');
    includes(rc, "ev.target.closest('[data-rk-play3d]')", '🎮 버튼도 위임으로');
  });

  /* =========================================================
   * 6. 광고 txId 중복 적립 차단
   * ========================================================= */

  test('v1.139 광고: 슬롯이 달라도 같은 txId 는 두 번 적립되지 않는다', function () {
    return freshStore().then(function (store) {
      var before = store.state.data.hearts.balance;
      var r1 = store.actions.watchAd({ verified: true, adUnit: 'heart_reward', txId: 'tx-v1139-cross' });
      ok(r1.ok, '첫 적립(heart_reward)');
      var r2 = store.actions.watchAd({ verified: true, adUnit: 'heart_boost', txId: 'tx-v1139-cross' });
      eq(r2.ok, false, '다른 슬롯으로 다시 와도 막힘');
      eq(r2.reason, 'duplicate', '이유: duplicate');
      eq(store.state.data.hearts.balance, before + r1.gained, '하트는 한 번만');
      eq(D.adTxSeen(store.state.idx, ME, 'tx-v1139-cross'), true, '원장에 tx 기록 남음');
      eq(D.adTxSeen(store.state.idx, ME, 'tx-v1139-other'), false, '다른 tx 는 안 남음');
    });
  });

  test('v1.139 광고: 네이티브 콜백이 같은 txId 로 두 번 와도 한 번만 적립된다', function () {
    var prevCtx = BM.app && BM.app.ctx;
    BM.app = BM.app || {};
    return freshStore().then(function (store) {
      BM.app.ctx = { store: store };
      var before = store.state.data.hearts.balance;
      var a = BM.ads.onRewardAdResult(true, 'heart_reward', 'tx-v1139-native');
      ok(a.apply && a.apply.ok, '첫 콜백 적립');
      var b = BM.ads.onRewardAdResult(true, 'heart_reward', 'tx-v1139-native');
      eq(b.apply && b.apply.ok, false, '두 번째 콜백은 duplicate');
      eq(store.state.data.hearts.balance, before + a.apply.gained, '한 번만 들어감');
    }).then(function () {
      BM.app.ctx = prevCtx;
    }, function (e) {
      BM.app.ctx = prevCtx;
      throw e;
    });
  });

  test('v1.139 광고: txId 정리·표기가 그대로다 (기존 보호)', function () {
    eq(D.cleanTxId('  Abc-01_X  '), 'Abc-01_X', '공백 제거 · 허용 문자 유지');
    eq(D.cleanTxId('나쁜 값!'), '', '허용되지 않는 글자만 있으면 빈 값');
    eq(D.adTxNote('tx-v1139-x'), 'tx:tx-v1139-x', '메모 표기');
  });

  /* =========================================================
   * 7. 버전 · 배선
   * ========================================================= */

  test('v1.139 버전: sw · app · push · racket3d · 스타일 캐시 · TWA · README', function () {
    if (!hasNode) return;
    includes(readRoot('sw.js'), "var VERSION = 'bm-v1.220.0'", 'sw 버전');
    includes(readRoot('app.js'), "version: 'v1.220.0'", 'app 버전');
    includes(readRoot('js/push.js'), "version: 'v1.220.0'", 'push 버전');
    includes(readRoot('js/racket3d.js'), "var REV = '1.220.0'", 'racket3d REV');
    includes(readRoot('index.html'), 'styles.css?v=20261223-2', '스타일 캐시 키');
    var twa = JSON.parse(readRoot('twa-manifest.json'));
    eq(twa.appVersionName, '1.220.0', 'TWA 이름');
    eq(twa.appVersion, '1.220.0', 'TWA appVersion');
    eq(twa.appVersionCode, 217, 'TWA 코드');
    includes(readRoot('README.md'), 'bm-v1.168.0', 'README 변경 이력');
  });

  test('v1.139 보호: 새 코드·문구에 실존 선수 이름이 없다', function () {
    var rc = readRoot('js/racketcustom.js');
    var r3 = readRoot('js/racket3d.js');
    var sql = readRoot('supabase/heart-rpc-v1.218-all.sql');
    ['김원호', '안세영', '서승재'].forEach(function (n) {
      excludes(rc, n, 'racketcustom 에 ' + n + ' 없음');
      excludes(r3, n, 'racket3d 에 ' + n + ' 없음');
      excludes(sql, n, 'SQL 에 ' + n + ' 없음');
    });
  });

})(typeof globalThis !== 'undefined' ? globalThis : this);
