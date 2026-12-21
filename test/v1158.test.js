/* ============================================================
 * test/v1158.test.js — bm-v1.162.0 (2026-12-09 오전 9시 정기 수정)
 *
 *   12-09 07:00 아이디어(ideas.md) 1~3순위를 고정합니다.
 *
 *   1) 신규 거트 '네온 오렌지(orange)' — 레어 ❤2 · 형광 오렌지 고반발 스트링
 *      · 2D 미니 라켓(SVG) · 3D 쇼룸 재질(finish: 'neon') · 폰 바탕화면 팔레트·목록
 *      · 서버 가격표(heart-rpc-v1.158-all.sql) 93품목 1:1
 *   2) 수익화 1순위 점검 — 하트 충전 시트(openHeartSheet) 320×568 · 390×844
 *      · 광고 줄 잠금 표시(is-busy · '광고 준비 중…')와 320px 줄바꿈 규칙
 *      · 결과(성공·실패·예외) 어느 쪽이든 잠금이 풀린다
 *      · 5/5 소진 대체 적립 · 쿨타임 초 · 부스트 +1 표시가 그대로 계산된다
 *   3) 1:1 매칭 신청/취소/수락 직후 하트 잔액·알림 배지 — 한 곳(domain.chromeCounts)에서
 *      세고, 상태가 바뀌면 새로고침 없이 두 배지가 같은 숫자를 가리킨다
 *   4) 버전 · 배선 · 실존 선수 이름 금지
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

  var ME_KEY = BM.seed.ME;

  function clearStorage() {
    ['bm_rows_v1', 'bm_queue_v1', 'bm_queue_dead_v1', 'bm_dedupe_v1', 'bm_cache_v1', 'bm_seen_v1', 'bm_me_v1', 'bm_draft_v1', 'bm_mode_v1']
      .forEach(function (k) { U.storage.removeItem(k); });
  }

  function freshStore(extra) {
    clearStorage();
    var rows = BM.fixtures.demo();
    (extra || []).forEach(function (e) { rows.push(Array.isArray(e) ? e : D.toRow(e)); });
    U.writeJSON('bm_rows_v1', rows);
    var api = BM.api.createLocal({ latency: 0 });
    var store = BM.store.createStore({ api: api });
    return store.actions.init().then(function () { return store; });
  }

  /* =========================================================
   * 1. 신규 거트 — 네온 오렌지
   * ========================================================= */

  test('v1.158 파츠: 네온 오렌지(레어 ❤2 · 형광 오렌지)가 거트 15번째로 더해졌다', function () {
    var RC = BM.racketcustom;
    var list = RC.itemsOf('string');
    eq(list.length, 16, '거트 16종');
    eq(list.map(function (it) { return it.id; }).join(','),
      'lime,white,gold,cobalt,pink,crimson,black,ice,violet,emerald,aqua,copper,titanium,orange,emerald_nano,starlight',
      '순서(레전드 스타라이트는 맨 끝 그대로 · bm-v1.189.0 에메랄드 나노는 그 앞)');
    var it = RC.itemOf('string', 'orange');
    ok(!!it, 'orange 실재');
    eq(it.name, '네온 오렌지', '이름');
    eq(it.heart, 2, '하트 2개');
    eq(RC.priceOf('string', 'orange'), 2, '가격 2❤');
    eq(it.rarity, 'rare', '등급 레어');
    eq(it.color, '#ff7a1a', '형광 오렌지 대표색');
    eq(it.finish, 'neon', '3D 형광 마감');
    includes(it.note || '', '형광', '특징 한 줄');
    /* 기본은 잠김 — 하트로 열면 그대로 유지됩니다 */
    eq(RC.isUnlocked(RC.blankCustom(), 'string', 'orange'), false, '기본 잠김');
    var c = RC.normalizeCustom({ string: 'orange', unlocked: ['string:orange'] });
    eq(c.string, 'orange', '연 뒤에는 그대로');
    /* 기존 보호 */
    eq(RC.SLOTS.join(','), 'frame,string,grip,stencil,charm,effect', '파츠 6칸 그대로');
    eq(RC.itemsOf('string').filter(function (x) { return x.free; }).length, 1, '무료 1종(형광 라임) 그대로');
    eq(RC.priceOf('string', 'starlight'), 4, '스타라이트 프리즘 4하트 그대로');
    eq(RC.priceOf('string', 'titanium'), 2, '티타늄 그레이 그대로');
  });

  test('v1.158 파츠: 앱 전체 93품목 (파츠 84 + 모션 5 + 바디 4)', function () {
    var RC = BM.racketcustom;
    var total = 0;
    Object.keys(RC.PARTS).forEach(function (k) { total += RC.PARTS[k].items.length; });
    eq(total, 100, '파츠 92종(모션 포함)');
    eq(Object.keys(RC.BODIES).length, 4, '바디 4종');
    eq(RC.MOTIONS.length, 5, '모션 5종');
    eq(total + Object.keys(RC.BODIES).length, 104, '앱 96품목');
  });

  test('v1.158 2D: 미니 라켓(SVG)이 네온 오렌지 줄을 그린다', function () {
    var RC = BM.racketcustom;
    var svg = RC.svg({ string: 'orange', unlocked: ['string:orange'] });
    includes(svg, 'stroke="#ff7a1a"', '형광 오렌지 스트로크');
    var lines = svg.match(/stroke="#ff7a1a"/g) || [];
    eq(lines.length, 12, '세로 5 + 가로 7줄');
    /* 다른 거트는 그대로 */
    includes(RC.svg({ string: 'titanium', unlocked: ['string:titanium'] }), 'stroke="#b9c2cc"', '티타늄 그레이 그대로');
    /* 공유 카드·영상은 이 drawRacket 한 곳을 지나갑니다 */
    includes(readRoot('js/sharecard.js'), 'RC.drawRacket(', '공유 카드 → drawRacket');
    includes(readRoot('js/sharevideo.js'), 'RC.drawRacket(', '영상 카드 → drawRacket');
  });

  test('v1.158 3D: 거트 재질이 finish(neon)를 받아 형광으로 빛난다', function () {
    var R3 = BM.racket3d;
    var st = {
      ready: true, me: { key: ME_KEY, nick: '나래', level: 'C조', discipline: '복식',
        gear: { custom: BM.racketcustom.normalizeCustom({ body: 'power77', frame: 'onyx', string: 'orange',
          grip: 'black', stencil: 'none', charm: 'none', effect: 'none', unlocked: ['string:orange'] }) } },
      data: { records: [], gear: null }
    };
    var look = R3.lookOf({ store: { state: st } });
    eq(look.string.color, '#ff7a1a', '3D가 받는 형광 오렌지');
    eq(look.string.finish, 'neon', '3D가 받는 finish');
    var js = readRoot('js/racket3d.js');
    includes(js, "var neon = finish === 'neon' && !loose;", '네온 분기');
    includes(js, 'mat.emissiveIntensity = 0.78;', '발광을 높인다');
    includes(js, 'mat.roughness = 0.41;', '거친 정도를 낮춘다');
    /* 기존 거트 연출(worn·broken · metal)은 그대로 */
    includes(js, "var metal = finish === 'metal' && !loose;", '금속 분기 유지');
    includes(js, 'roughness: metal ? 0.34 : (loose ? 0.68 : 0.50),', 'worn 은 여전히 더 거칠게');
    includes(js, 'if (neon) {', '금속·느슨함 계산 뒤에 덧칠(기존 값 보존)');
  });

  test('v1.158 바탕화면: 팔레트·목록에 네온 오렌지(그리고 빠져 있던 티타늄 그레이)가 들어간다', function () {
    var cfg = readRoot('android-wallpaper/v14/WallpaperConfig.java');
    includes(cfg, 'STRINGS.put("orange", 0xFFFF7A1A);', '대표색 형광 오렌지');
    includes(cfg, '{"orange", "네온 오렌지"}', '설정창 목록');
    includes(cfg, 'STRINGS.put("titanium", 0xFFB9C2CC);', '빠져 있던 티타늄 그레이 보강');
    includes(cfg, '{"titanium", "티타늄 그레이"}', '티타늄 그레이 목록');
    /* 바탕화면은 stringColor 를 그대로 칠합니다(새 색도 같은 길) */
    includes(readRoot('android-wallpaper/v14/WallpaperArt.java'), 'p.setColor(withAlpha(k.stringColor, 175));', '거트 색 그리기');
  });

  test('v1.158 SQL: heart-rpc-v1.158-all.sql — 앱 가격표 93품목과 1:1', function () {
    if (!hasNode) return;
    var RC = BM.racketcustom;
    var sql = readRoot('supabase/heart-rpc-v1.208-all.sql');
    includes(sql, 'heart-rpc-v1.208-all.sql — bm-v1.208.0', '파일 머리');
    includes(sql, '104품목', '품목 수');
    includes(sql, 'bm_racket_price', '가격표 함수');
    includes(sql, 'heart_balance', '잔액 함수 포함');
    includes(sql, 'grant execute on function public.heart_balance', '권한');
    excludes(sql, 'drop table', '표를 지우지 않는다');
    includes(sql, "when 'string:orange'  then 2", '네온 오렌지 2❤');
    includes(sql, "when 'string:titanium' then 2", '지난 티타늄 그레이 그대로');
    includes(sql, "when 'stencil:feather' then 2", '지난 깃털 아크 그대로');
    includes(sql, "when 'motion:flare'    then 2", '지난 모션 그대로');
    eq((sql.match(/\$\$/g) || []).length % 2, 0, '$$ 짝이 맞는다');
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
    eq(Object.keys(app).length, 104, '앱 96품목');
    eq(Object.keys(db).length, 104, '서버 96품목');
    Object.keys(app).forEach(function (key) { eq(db[key], app[key], key + ' 가격'); });
    Object.keys(db).forEach(function (key) { ok(app[key] != null, '서버에만 있는 품목 없음: ' + key); });
    /* 지난 파일은 그대로 — 되돌리기 쉽게 남겨 둡니다 */
    ok(readRoot('supabase/heart-rpc-v1.154-all.sql').indexOf('bm_racket_price') > 0, '지난 가격표 파일 유지');
  });

  /* =========================================================
   * 2. 하트 충전 시트 — 320×568 · 390×844 점검
   * ========================================================= */

  test('v1.158 하트 시트: 광고 줄이 결과 전까지 잠기고, 예외에도 반드시 풀린다', function () {
    var ads = readRoot('js/ads.js');
    includes(ads, "if (b.classList.contains('is-busy')) return;", '연타 두 번째는 즉시 무시');
    includes(ads, "b.classList.add('is-busy');", '누르면 잠금');
    includes(ads, "b.setAttribute('aria-busy', 'true');", '읽어 주는 화면에도 알림');
    includes(ads, "b.textContent = '광고 준비 중…';", '진행 문구(큰 버튼)');
    includes(ads, "busySub.textContent = '광고 준비 중…';", '진행 문구(줄)');
    includes(ads, 'var releaseBusy = function () {', '풀기 한 곳');
    includes(ads, "b.classList.remove('is-busy');", '잠금 해제');
    includes(ads, "if (b.hasAttribute('data-ad-fill')) b.innerHTML = busyHtml;", '원래 문구 복원');
    includes(ads, "}, function () {\n          /* bm-v1.158.0 — 예상 밖 예외가 나도 단추는 풀리고 화면은 멈추지 않습니다 */\n          releaseBusy();", '예외에도 잠금 해제');
    /* 광고 재생은 누를 때 한 번만 — 중복 호출 없음 */
    var body = ads.slice(ads.indexOf("if (kind === 'ad' || kind === 'ad-fill') {"), ads.indexOf('function open(filled)'));
    eq((body.match(/watchForHeart\(/g) || []).length, 1, '한 번 누를 때 watchForHeart 1회');
    /* 기존 안내(잠금·준비 중·취소)는 그대로 */
    includes(body, "res.reason === 'locked'", '잠금 안내 유지');
    includes(body, "res.reason === 'busy'", '준비 중 안내 유지');
    includes(body, "res.reason === 'cancel'", '끝까지 보기 안내 유지');
  });

  test('v1.158 하트 시트: 320px 에서 이름·+N 은 줄바꿈 없이, 안내만 접힌다(CSS)', function () {
    var css = readRoot('styles.css');
    includes(css, '.charge__row.is-busy { opacity: 0.62; }', '잠긴 줄 표시');
    includes(css, '.charge__t, .charge__n { flex: none; }', '이름·+N 은 찌그러지지 않음');
    includes(css, '.charge__d { min-width: 0; overflow-wrap: anywhere; }', '안내만 줄바꿈 허용');
    includes(css, '.charge__row[disabled] { opacity: 0.45; }', '기존 잠금 표시 유지');
    includes(css, '.altcharge__row {', '대체 적립 줄 그대로');
  });

  test('v1.158 하트 시트: 5/5 소진 · 쿨타임 초 · 부스트 +1 표시가 그대로 계산된다', function () {
    var A = BM.ads;
    var full = { balance: 1, adLimit: 5, adUsedToday: 5, adReward: 1, adCooldownSec: 30, nextAdInSec: 0,
      canCheckIn: false, checkedInToday: true, checkinReward: 1, dailyBoostLeft: 0 };
    var s1 = A.getStatus(full);
    eq(s1.adRemaining, 0, '남은 광고 0');
    eq(s1.canWatchAd, false, '광고 줄 잠김');
    eq(A.adMeterText(s1), '남은 0/5회 · 오늘 모두 받았어요', '남은 횟수 문구');
    ok(A.altEarnHtml(s1).indexOf('data-alt-earn') > 0, '5/5 소진 → 대체 적립 안내');
    includes(A.altEarnHtml(s1), '오늘 광고 5/5회를 다 봤어요', '대체 안내 머리');

    var cool = { balance: 1, adLimit: 5, adUsedToday: 2, adReward: 1, adCooldownSec: 30, nextAdInSec: 27,
      canCheckIn: false, checkedInToday: true, checkinReward: 1, dailyBoostLeft: 1 };
    var s2 = A.getStatus(cool);
    eq(s2.nextAdInSec, 27, '쿨타임 초');
    eq(s2.canWatchAd, false, '쿨타임 동안 잠김');
    includes(A.adMeterText(s2), '다음 광고까지 27초', '1초 카운트다운 문구');
    eq(A.altEarnHtml(s2), '', '아직 남았으면 대체 안내 없음');

    var warm = { balance: 0, adLimit: 5, adUsedToday: 0, adReward: 1, adCooldownSec: 30, nextAdInSec: 0,
      canCheckIn: true, checkedInToday: false, checkinReward: 1, dailyBoostLeft: 1 };
    var s3 = A.getStatus(warm);
    eq(s3.canWatchAd, true, '바로 볼 수 있음');
    includes(A.adMeterText(s3), '지금 바로 +2', '부스트(+1)가 버튼 숫자에 더해진다');
    includes(A.adMeterText(s3), '(광고 1 + 첫 광고 보너스 1)', '부스트 내역');
    eq(A.altEarnHtml(s3), '', '보통 상태에는 대체 안내 없음');
    /* 영구 부스트(+1) 안내는 장착했을 때만 */
    includes(A.boostText({ boost: { equipped: true, bonus: 1 } }), '영구 하트 부스트 적용 중(+1)', '영구 부스트 줄');
    eq(A.boostText({}), '', '없으면 빈 줄');
  });

  /* =========================================================
   * 3. 매칭 신청/취소/수락 직후 — 하트 잔액 · 알림 배지
   * ========================================================= */

  test('v1.158 배지: chromeCounts 가 상단 채팅·하단 매칭 탭 숫자를 한 곳에서 센다', function () {
    var st = {
      me: { key: 'me1' },
      data: {
        unread: 2,
        friendRequests: [{ key: 'f1' }],
        requests: [
          { userKey: 'me1', target: 'other', status: '대기' },   /* 내가 보낸 — 배지에 세지 않음 */
          { userKey: 'other', target: 'me1', status: '대기' },    /* 받은 대기 — 센다 */
          { userKey: 'other2', target: 'me1', status: '수락' },   /* 이미 답한 요청 — 세지 않음 */
          { userKey: 'other3', target: 'me1', status: '취소' }
        ]
      }
    };
    var c = D.chromeCounts(st);
    eq(c.pending, 1, '받은 대기 1');
    eq(c.unread, 2, '안 읽은 메시지 2');
    eq(c.friendReq, 1, '친구 요청 1');
    eq(c.nav, 3, '매칭 탭 = 2 + 1');
    eq(c.chat, 4, '채팅 배지 = 2 + 1 + 1');
    var empty = D.chromeCounts(null);
    eq(empty.nav + empty.chat, 0, '빈 상태는 0');
    /* 화면(paintChrome)이 이 함수를 씁니다 */
    var app = readRoot('app.js');
    eq((app.match(/D\.chromeCounts\(state\)/g) || []).length, 2, '매칭 탭·채팅 배지 두 곳');
  });

  test('v1.158 매칭: 신청 직후 — 하트는 그대로(수락 때 차감), 받은 대기 수·배지는 그대로', function () {
    return freshStore().then(function (store) {
      var before = store.state.data.hearts.balance;
      var c0 = D.chromeCounts(store.state);
      var res = store.actions.requestMatch('demo_chi', '토요일 오전 어때요?');
      ok(res && res.ok, '요청 보냄');
      eq(store.state.data.hearts.balance, before, '보내는 것만으로는 차감 없음');
      var c1 = D.chromeCounts(store.state);
      eq(c1.nav, c0.nav, '배지는 그대로(보낸 요청은 세지 않음)');
      eq(c1.chat, c0.chat, '채팅 배지도 그대로');
      eq(c1.pending, c0.pending, '내가 받은 대기 그대로');
      var sent = (store.state.data.requests || []).filter(function (r) { return r.userKey === ME_KEY && r.status === '대기'; });
      eq(sent.length, 1, '보낸 대기 요청 1건');
      eq(sent[0].status, '대기', '대기 상태');
      eq(sent[0].payload.payOn, 'accept', '하트는 수락 때 차감');
    });
  });

  test('v1.158 매칭: 취소 직후 — 상태만 취소, 하트·배지 그대로(새로고침 없이)', function () {
    return freshStore().then(function (store) {
      var before = store.state.data.hearts.balance;
      var res = store.actions.requestMatch('demo_chi', '한 게임 해요');
      var c0 = D.chromeCounts(store.state);
      var c = store.actions.cancelMatch(res.roomId);
      ok(c && c.ok, '취소 성공: ' + JSON.stringify(c));
      var row = (store.state.data.requests || []).filter(function (r) { return r.id === res.roomId; })[0];
      eq(row.status, '취소', '상태가 취소로');
      eq(store.state.data.hearts.balance, before, '하트는 그대로');
      var c1 = D.chromeCounts(store.state);
      eq(c1.nav, c0.nav, '배지 그대로');
      eq(c1.pending, c0.pending, '받은 대기 그대로');
      /* 이미 답한 요청은 취소되지 않습니다 */
      eq(store.actions.cancelMatch(res.roomId).reason, 'done', '두 번 취소하지 않음');
    });
  });

  test('v1.158 매칭: 수락 직후 — 받은 대기 0(배지에서 바로 빠짐), 수락자 잔액 그대로, 보낸 사람만 -2', function () {
    var stamp = U.ymd(U.addDays(new Date(), -3));
    var extra = [
      /* 보낸 사람에게 하트 2개 — 수락할 때 그 원장에서 차감되는지 보려고 */
      { id: 'v1158_h1', type: '광고하트', createdAt: stamp + ' 07:00:00', date: stamp, nick: '받은사람', userKey: 'demo_v1158', likes: 1 },
      { id: 'v1158_h2', type: '광고하트', createdAt: U.ymd(U.addDays(new Date(), -26)) + ' 07:00:00',
        date: U.ymd(U.addDays(new Date(), -26)), nick: '받은사람', userKey: 'demo_v1158', likes: 1 },
      /* 아직 답하지 않은 1:1 매칭 요청(하트는 수락 때 차감되는 새 형식) */
      { id: 'v1158_req', type: '매칭신청', createdAt: stamp + ' 21:00:00', date: stamp, nick: '받은사람',
        userKey: 'demo_v1158', target: ME_KEY, status: '대기',
        payload: { note: '토요일 오전 어때요?', heartCost: 2, payOn: 'accept' } }
    ];
    return freshStore(extra).then(function (store) {
      var incoming = (store.state.data.requests || []).filter(function (r) {
        return r.target === ME_KEY && r.status === '대기' && r.userKey === 'demo_v1158';
      })[0];
      ok(!!incoming, '받은 대기 요청이 있다');
      var mine0 = store.state.data.hearts.balance;
      var sender0 = D.heartStatus(store.state.data.idx, 'demo_v1158').balance;
      ok(sender0 >= 2, '보낸 사람 잔액 2 이상: ' + sender0);
      var c0 = D.chromeCounts(store.state);
      ok(c0.pending >= 1, '수락 전 받은 대기 ' + c0.pending + ' → 배지에 함께');
      ok(c0.nav >= 1 && c0.chat >= 1, '두 배지에 함께');

      var res = store.actions.respondMatch(incoming.id, '수락');
      ok(res && res.ok, '수락 성공');
      eq(res.charged, 2, '보낸 사람 하트 2개 차감');
      eq(res.short, 0, '모자라지 않음');
      eq(store.state.data.hearts.balance, mine0, '수락자(나) 잔액은 그대로');
      eq(D.heartStatus(store.state.data.idx, 'demo_v1158').balance, sender0 - 2, '보낸 사람 원장에서 -2');
      var c1 = D.chromeCounts(store.state);
      eq(c1.pending, c0.pending - 1, '수락 직후 받은 대기 -1');
      eq(c1.nav, c0.nav - 1, '매칭 탭 배지 -1(새로고침 없이)');
      eq(c1.chat, c0.chat - 1, '채팅 배지도 -1');
      eq(c1.unread, c0.unread, '안 읽은 메시지는 그대로');
      var again = store.actions.respondMatch(incoming.id, '수락');
      ok(again.reason === 'done' || again.reason === 'locked', '두 번 수락하지 않음(' + again.reason + ')');
    });
  });

  /* =========================================================
   * 4. 버전 · 배선 · 보호
   * ========================================================= */

  test('v1.158 버전: sw · app · push · 3D rev · 스타일 캐시 · TWA · README · 테스트 목록', function () {
    includes(readRoot('sw.js'), "var VERSION = 'bm-v1.212.0'", '서비스워커 버전');
    includes(readRoot('app.js'), "version: 'v1.212.0'", '앱 버전');
    includes(readRoot('js/push.js'), "version: 'v1.212.0'", '푸시 버전');
    includes(readRoot('js/racket3d.js'), "var REV = '1.212.0'", '3D 모듈 버전');
    includes(readRoot('index.html'), 'styles.css?v=20261222-1', '스타일 캐시 키');
    var twa = JSON.parse(readRoot('twa-manifest.json'));
    eq(twa.appVersionName, '1.212.0', 'TWA 이름');
    eq(twa.appVersion, '1.212.0', 'TWA appVersion');
    eq(twa.appVersionCode, 207, 'TWA 코드');
    includes(readRoot('README.md'), 'bm-v1.168.0', 'README 변경 이력');
    includes(readRoot('test/run.js'), 'test/v1158.test.js', '테스트 목록');
    includes(readRoot('sw.js'), '20261209-6', 'sw 이력의 스타일 캐시 키');
  });

  test('v1.158 보호: 새 코드·문구에 실존 선수 이름이 없다', function () {
    var files = ['js/racketcustom.js', 'js/racket3d.js', 'js/ads.js', 'js/domain.js', 'supabase/heart-rpc-v1.196-all.sql',
      'android-wallpaper/v14/WallpaperConfig.java', 'app.js'];
    files.forEach(function (f) {
      var src = readRoot(f);
      ['김원호', '안세영', '서승재'].forEach(function (n) {
        excludes(src, n, f + ' 에 ' + n + ' 없음');
      });
    });
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
