/* ============================================================
 * test/v1163.test.js — bm-v1.168.0 (2026-12-10 오전 9시 정기 수정)
 *
 *   12-10 07:00 아이디어(ideas.md) 1~3순위를 고정합니다.
 *
 *   1) 신규 그립 '민트 쿠션(mintcushion)' — 레어 ❤2 · 말랑한 민트 논슬립 오버그립
 *      · 2D 미니 라켓(SVG) · 3D 쇼룸(쿠션 결) · 공유 카드/영상 · 폰 바탕화면 파츠 정의
 *      · 서버 가격표(heart-rpc-v1.164-all.sql) 94품목 1:1
 *      · 이미 있던 '파스텔 민트(mint)' 는 그대로(저장값·가격 보호)
 *   2) 320px 공통 상단 헤더(.hdr__left) 세로 깨짐 수정 — 한 줄 유지·말줄임
 *   3) 하트 부족 → 충전 → 즉시 파츠 해금/매칭 이어지기 전환 점검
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
   * 1. 신규 그립 — 민트 쿠션
   * ========================================================= */

  test('v1.164 파츠: 민트 쿠션(레어 ❤2 · 민트 논슬립)이 그립 20번째로 더해졌다', function () {
    var RC = BM.racketcustom;
    var list = RC.itemsOf('grip');
    eq(list.length, 23, '그립 23종');
    eq(list[list.length - 1].id, 'emerald_towel', '맨 끝은 bm-v1.231.0 에메랄드 타월');
    eq(list[list.length - 2].id, 'crimson_towel', '크림슨 타월은 그 앞(bm-v1.218.0)');
    eq(list[list.length - 3].id, 'cobalt_towel', '코발트 타월은 그 앞(bm-v1.192.0)');
    eq(list[list.length - 4].id, 'mintcushion', '민트 쿠션은 그 앞(기존 순서 그대로)');
    var it = RC.itemOf('grip', 'mintcushion');
    ok(!!it, 'mintcushion 실재');
    eq(it.name, '민트 쿠션', '이름');
    eq(it.heart, 2, '하트 2개');
    eq(RC.priceOf('grip', 'mintcushion'), 2, '가격 2❤');
    eq(it.rarity, 'rare', '등급 레어');
    eq(it.color, '#7fe3c4', '민트 대표색');
    eq(it.weave, 'towel', '말랑한 쿠션 결');
    includes(it.note || '', '논슬립', '특징 한 줄');
    /* 기본은 잠김 — 하트로 열면 그대로 유지됩니다 */
    eq(RC.isUnlocked(RC.blankCustom(), 'grip', 'mintcushion'), false, '기본 잠김');
    var c = RC.normalizeCustom({ grip: 'mintcushion', unlocked: ['grip:mintcushion'] });
    eq(c.grip, 'mintcushion', '연 뒤에는 그대로');
    /* 기존 '파스텔 민트(mint)' 는 손대지 않는다 — 저장값·가격 보호 */
    var old = RC.itemOf('grip', 'mint');
    eq(old.name, '파스텔 민트', '기존 민트 이름 그대로');
    eq(old.heart, 1, '기존 민트 1❤ 그대로');
    eq(old.rarity, 'common', '기존 민트 등급 그대로');
    eq(RC.normalizeCustom({ grip: 'mint', unlocked: ['grip:mint'] }).grip, 'mint', '예전 저장값(mint) 그대로 열린다');
    /* 기존 보호 */
    eq(RC.SLOTS.join(','), 'frame,string,grip,stencil,charm,effect', '파츠 6칸 그대로');
    eq(RC.itemsOf('grip').filter(function (x) { return x.free; }).length, 1, '그립 무료 1종(블랙) 그대로');
    eq(RC.priceOf('grip', 'royalaurora'), 4, '로열 오로라 4❤ 그대로');
    eq(RC.priceOf('grip', 'neon2tone'), 2, '네온 투톤 2❤ 그대로');
  });

  test('v1.164 파츠: 앱 전체 94품목 (파츠 90 + 모션 5 + 바디 4)', function () {
    var RC = BM.racketcustom;
    var total = 0;
    Object.keys(RC.PARTS).forEach(function (k) { total += RC.PARTS[k].items.length; });
    eq(total, 105, '파츠 92종(모션 포함)');
    eq(Object.keys(RC.BODIES).length, 4, '바디 4종');
    eq(RC.MOTIONS.length, 5, '모션 5종');
    eq(total + Object.keys(RC.BODIES).length, 109, '앱 96품목');
  });

  test('v1.164 2D: 미니 라켓(SVG)이 민트 쿠션 그립을 민트 결로 그린다', function () {
    var RC = BM.racketcustom;
    var svg = RC.svg({ grip: 'mintcushion', unlocked: ['grip:mintcushion'] });
    includes(svg, 'fill="#7fe3c4"', '민트 그립 채움');
    includes(svg, 'opacity="0.28"', '타월(쿠션) 결 줄');
    /* 기존 그립은 그대로 */
    includes(RC.svg({ grip: 'mint', unlocked: ['grip:mint'] }), 'fill="#a8e6cf"', '파스텔 민트 그대로');
    includes(RC.svg({ grip: 'royalaurora', unlocked: ['grip:royalaurora'] }), 'fill="#4b45b5"', '로열 오로라 그대로');
    /* 공유 카드·영상은 이 drawRacket 한 곳을 지나갑니다 */
    includes(readRoot('js/sharecard.js'), 'RC.drawRacket(', '공유 카드 → drawRacket');
    includes(readRoot('js/sharevideo.js'), 'RC.drawRacket(', '영상 카드 → drawRacket');
  });

  test('v1.164 3D: 쇼룸이 민트 쿠션 색·쿠션 결을 그대로 받는다', function () {
    var R3 = BM.racket3d;
    var st = {
      ready: true, me: { key: ME_KEY, nick: '나래', level: 'C조', discipline: '복식',
        gear: { custom: BM.racketcustom.normalizeCustom({ body: 'power77', frame: 'white', string: 'lime',
          grip: 'mintcushion', stencil: 'none', charm: 'none', effect: 'none', unlocked: ['grip:mintcushion'] }) } },
      data: { records: [], gear: null }
    };
    var look = R3.lookOf({ store: { state: st } });
    eq(look.grip.color, '#7fe3c4', '3D가 받는 민트');
    eq(look.grip.weave, 'towel', '3D가 받는 쿠션 결');
    var js = readRoot('js/racket3d.js');
    includes(js, "if (weave === 'towel') return towelTexture();", '쿠션 결 텍스처');
    includes(js, "roughness: towel ? 0.96 :", '보송한 질감(기존 타월 가지)');
    includes(js, '민트 쿠션(mintcushion)', '새 그립이 3D 에서 어떤 결로 그려지는지 적어 둔다');
  });

  test('v1.164 바탕화면: 팔레트·결·설정창 목록에 민트 쿠션이 들어간다', function () {
    var cfg = readRoot('android-wallpaper/v14/WallpaperConfig.java');
    includes(cfg, 'GRIPS.put("mintcushion", 0xFF7FE3C4);', '대표색 민트');
    includes(cfg, 'GRIP_WEAVE.put("mintcushion", "towel");', '쿠션 결');
    includes(cfg, '{"mintcushion", "민트 쿠션"}', '설정창 목록');
    includes(cfg, 'GRIPS.put("mint", 0xFFA8E6CF);', '기존 파스텔 민트 그대로');
    /* 바탕화면은 gripColor 를 그대로 칠합니다(새 색도 같은 길) */
    includes(readRoot('android-wallpaper/v14/WallpaperArt.java'), 'gripColor', '그립 색 그리기');
  });

  test('v1.164 SQL: heart-rpc-v1.164-all.sql — 앱 가격표 94품목과 1:1', function () {
    if (!hasNode) return;
    var RC = BM.racketcustom;
    var sql = readRoot('supabase/heart-rpc-v1.229-all.sql');
    includes(sql, 'heart-rpc-v1.229-all.sql — bm-v1.229.0', '파일 머리');
    includes(sql, '109품목', '품목 수');
    includes(sql, 'bm_racket_price', '가격표 함수');
    includes(sql, 'heart_balance', '잔액 함수 포함');
    includes(sql, 'grant execute on function public.heart_balance', '권한');
    excludes(sql, 'drop table', '표를 지우지 않는다');
    includes(sql, "when 'grip:mintcushion' then 2", '민트 쿠션 2❤');
    includes(sql, "when 'grip:mint'      then 1", '지난 파스텔 민트 그대로');
    includes(sql, "when 'grip:neon2tone' then 2", '지난 네온 투톤 그대로');
    includes(sql, "when 'string:orange'  then 2", '지난 네온 오렌지 그대로');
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
    eq(Object.keys(app).length, 109, '앱 96품목');
    eq(Object.keys(db).length, 109, '서버 96품목');
    Object.keys(app).forEach(function (key) { eq(db[key], app[key], key + ' 가격'); });
    Object.keys(db).forEach(function (key) { ok(app[key] != null, '서버에만 있는 품목 없음: ' + key); });
    /* 지난 파일은 그대로 — 되돌리기 쉽게 남겨 둡니다 */
    ok(readRoot('supabase/heart-rpc-v1.158-all.sql').indexOf('bm_racket_price') > 0, '지난 가격표 파일 유지');
  });

  /* =========================================================
   * 2. 320px 상단 헤더 — 한 줄 유지
   * ========================================================= */

  test('v1.164 320px: 상단 헤더가 한 줄을 지키고, 좁은 화면에서는 액션을 한 단계 줄인다', function () {
    var css = readRoot('styles.css');
    /* 왼쪽이 남는 폭을 먼저 가져가고, 넘칠 때만 제목이 말줄임 */
    includes(css, '.hdr__left { flex: 1 1 auto; }', '왼쪽이 유연한 폭');
    includes(css, '.hdr__titles { flex: 1 1 auto; }', '제목 칸도 유연하게');
    includes(css, '.hdr__left { display: flex; align-items: center; gap: 10px; min-width: 0; }', 'min-width: 0 유지(말줄임 전제)');
    includes(css, 'white-space: nowrap; overflow: hidden; text-overflow: ellipsis;', '제목 한 줄 + 말줄임 유지');
    /* 좁은 화면(320px, bm-v1.214.0 부터는 384px 이하) — 헤더 여백·간격과 오른쪽 네 액션을 줄여 제목 자리를 만든다 */
    var narrow = css.slice(css.indexOf('@media (max-width: 384px) {\n  .hdr {'));
    ok(narrow.indexOf('.hdr') >= 0, '좁은 화면 규칙');
    includes(narrow.slice(0, 1200), '.hdr { padding-left: 12px; padding-right: 12px; gap: 6px; }', '좌우 여백·간격 축소');
    includes(narrow.slice(0, 1200), '.hdr .matchpill { height: 26px;', '상태 배지 축소');
    includes(narrow.slice(0, 1200), '.hdr .iconbtn, .hdr .hdr__chat.iconbtn { width: 34px; height: 34px;', '채팅 버튼 축소(누를 수는 그대로)');
    includes(narrow.slice(0, 1200), '.hdr .heartchip { height: 30px;', '하트 칩 축소');
    includes(narrow.slice(0, 1200), '.hdr__right .hedracket { width: 34px; height: 34px;', '미니 라켓 축소');
    /* 고정 바 자리·다른 규칙은 그대로 */
    includes(css, 'height: calc(var(--hdr-h) + var(--safe-t));', '헤더 높이 그대로');
    includes(css, '.hdr__right { display: flex; align-items: center; gap: 10px; flex: none; }', '오른쪽 액션 줄은 그대로');
  });

  /* =========================================================
   * 3. 하트 부족 → 충전 → 바로 이어지기 (전환 점검)
   * ========================================================= */

  test('v1.164 하트: 충전 시트가 결과 전까지 단추를 잠그고, 닫히면 카운트다운을 멈춘다', function () {
    var ads = readRoot('js/ads.js');
    /* 연타 두 번째는 즉시 무시 · 예외에도 반드시 풀림 (v1.158 그대로) */
    includes(ads, "if (b.classList.contains('is-busy')) return;", '연타 차단');
    includes(ads, 'var releaseBusy = function () {', '풀기 한 곳');
    /* 쿨타임 카운트다운 — 1초마다 다시 쓰고, 닫히면 반드시 멈춘다 */
    includes(ads, 'if (s.nextAdInSec > 0) startTicker(w);', '쿨타임이 있을 때만 1초 타이머');
    includes(ads, 'if (sub) sub.textContent = adMeterText(s);', '남은 횟수·쿨타임 초를 1초마다');
    includes(ads, "if (wrap && typeof UI.onSheetClose === 'function') UI.onSheetClose(stop);", '닫히면 타이머 정지');
    /* 광고로 모자란 만큼 채워지면 그 시트에서 바로 이어서 할 버튼 */
    includes(ads, 'reopen(live().balance >= need);', '채워지면 이어서 버튼이 있는 시트로');
    includes(ads, 'escText(opts.continueLabel ||', '이어서 할 버튼 이름은 부른 쪽이 정한다');
    includes(ads, 'data-charge="continue"', '이어서 버튼');
    /* 서버 잔액과 화면 잔액이 다를 때만 한 번 맞춰 본다 */
    includes(ads, 'syncOnce = true;', '서버 잔액 확인은 시트 한 번에 한 번');
  });

  test('v1.164 하트: 파츠 해금에서 모자라면 그 파츠를 이어서 열도록 시트를 부른다', function () {
    var rc = readRoot('js/racketcustom.js');
    includes(rc, "continueLabel: name ? name + ' 바로 열기' : '바로 열기',", '이어서 할 버튼 = 그 파츠 열기');
    includes(rc, 'onContinue: function () {', '충전 뒤 원래 하던 일을 이어서');
    includes(rc, 'if (slot && id) buyPart(host, ctx, slot, id, name);', '충전 뒤 그 파츠를 이어서 연다');
    includes(rc, 'openAdCharge(host, ctx, slot, id, partIt.name, { need: needH, short: needH - balH });', '모자란 만큼을 그대로 전달');
    includes(rc, "BM.ui.toast('하트가 ' + short + '개 부족해요 · MY에서 충전해 주세요', 'error');", '광고 모듈이 없어도 안내만 하고 멈추지 않는다');
    /* 해금·입기 뒤에는 상단 하트·시트 보유 하트만 다시 그립니다(Day 14 부분 갱신) */
    includes(rc, 'paintHeader(ctx.store.state);', '상단 하트 잔액 갱신');
    includes(rc, 'syncHeartsIfOpen(host, ctx);', '시트 보유 하트만 부분 갱신');
  });

  test('v1.164 하트: 매칭·응원도 충전 뒤 원래 하던 일을 그 자리에서 다시 한다', function () {
    var m = readRoot('js/views/matching.js');
    includes(m, "continueLabel: '요청 다시 보내기',", '매칭 요청 이어 보내기');
    includes(m, 'onContinue: function () { releaseRequest(ctx, p, note, opts); }', '같은 요청을 이어서');
    includes(m, "continueLabel: p.nick + '님에게 응원 보내기',", '응원 이어 보내기');
    includes(m, 'onContinue: function () { cheerSend(ctx, p, opts); }', '같은 응원을 이어서');
    /* 하트 차감은 수락 때 — 보내는 것 자체는 돈이 들지 않는다는 안내 유지 */
    includes(m, '상대가 수락할 때 차감돼요.', '수락 때 차감 안내');
  });

  test('v1.164 하트: 파츠는 한 번만 차감되고, 모자라면 사지 않고 이유를 돌려준다', function () {
    return freshStore().then(function (store) {
      var bal0 = store.state.data.hearts.balance;
      /* 셀레스티얼 7❤ — 모자라면 하트를 건드리지 않고 이유만 돌려준다 */
      var short = store.actions.buyRacketPart('frame', 'celestia');
      return Promise.resolve(short).then(function (r) {
        if (bal0 < 7) {
          eq(r.reason, 'hearts', '모자라면 hearts');
          eq(store.state.data.hearts.balance, bal0, '하트 그대로(사지 않음)');
        }
        var bal = store.state.data.hearts.balance;
        ok(bal >= 1, '아크 화이트 그립(1❤)을 살 잔액: ' + bal);
        /* 1❤ 그립 — 로컬 모드는 하트를 먼저 빼고 프로필 저장을 시도합니다.
         * 저장이 잠깐 잠겨 있으면 paid_retry 로 돌려주고 같은 값으로 다시 적습니다(추가 차감 없음). */
        var first = store.actions.buyRacketPart('grip', 'white');
        return Promise.resolve(first).then(function (b) {
          ok(b && (b.ok || b.reason === 'paid_retry'), '첫 시도: ' + JSON.stringify(b));
          if (b.ok) { eq(b.purchased, true, '실제 구매'); eq(b.price, 1, '1❤'); }
          eq(store.state.data.hearts.balance, bal - 1, '잔액은 딱 1❤ 만 줄어든다');
          var afterFirst = store.state.data.hearts.balance;
          /* 두 번째 — 다시 차감하지 않는다(이미 열림: purchased false / 바로 잠김: locked) */
          var again = store.actions.buyRacketPart('grip', 'white');
          return Promise.resolve(again).then(function (a2) {
            ok(a2 && (a2.ok || a2.reason === 'locked'), '두 번째 시도: ' + JSON.stringify(a2));
            eq(store.state.data.hearts.balance, afterFirst, '잔액 그대로(중복 차감 없음)');
            if (a2.ok) { eq(a2.purchased, false, '두 번째는 구매 아님'); eq(a2.price, 0, '0❤'); }
            var list = (store.state.me.gear.custom || {}).unlocked || [];
            var held = list.filter(function (k) { return k === 'grip:white'; }).length;
            /* 저장이 잠겨 paid_retry 로 돌아온 경우에는 잠금이 풀린 뒤 같은 값으로 다시 적습니다 */
            eq(held, b.ok ? 1 : 0, '해금 목록에는 한 번만(' + (b.ok ? '저장됨' : '뒤에 저장') + ')');
          });
        });
      });
    });
  });

  test('v1.164 하트: 같은 광고(txId)는 두 번 적립되지 않고, 횟수·쿨타임도 그대로', function () {
    return freshStore().then(function (store) {
      var r1 = store.actions.watchAd({ verified: true, adUnit: 'heart_reward', txId: 'tx-v1164-a' });
      ok(r1 && r1.ok, '첫 적립: ' + JSON.stringify(r1));
      var used1 = store.state.data.hearts.adUsedToday;
      var bal1 = store.state.data.hearts.balance;
      var r2 = store.actions.watchAd({ verified: true, adUnit: 'heart_reward', txId: 'tx-v1164-a' });
      eq(r2.reason, 'duplicate', '같은 ID 두 번째는 duplicate');
      eq(store.state.data.hearts.balance, bal1, '잔액 그대로');
      eq(store.state.data.hearts.adUsedToday, used1, '오늘 본 횟수 그대로');
      /* 잠금에 걸리지 않고 중복을 먼저 알려 준다(연타로 잠금 → 한도 소모 방지) */
      var r3 = store.actions.watchAd({ verified: true, adUnit: 'heart_reward', txId: 'tx-v1164-a' });
      eq(r3.reason, 'duplicate', '잠금이 아니라 중복으로 답한다');
      /* 새 ID는 쿨타임 안내 */
      var r4 = store.actions.watchAd({ verified: true, adUnit: 'heart_reward', txId: 'tx-v1164-b' });
      /* 방금 적립한 잠금(1.2초) 또는 쿨타임(30초) — 어느 쪽이든 두 번째 적립은 막힌다 */
      ok(r4.reason === 'locked' || r4.reason === 'cooldown', '다른 ID도 바로는 두 번째 적립 없음: ' + r4.reason);
      eq(store.state.data.hearts.balance, bal1, '잔액은 그대로');
    });
  });

  /* =========================================================
   * 4. 보호
   * ========================================================= */

  test('v1.164 보호: 새 코드·문구에 실존 선수 이름이 없다', function () {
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
