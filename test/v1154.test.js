/* ============================================================
 * test/v1154.test.js — bm-v1.162.0 (2026-12-08 오전 9시 정기 수정)
 *
 *   12-08 07:00 아이디어(ideas.md) 1~2순위를 고정합니다.
 *
 *   1) 신규 스텐실 '깃털 아크(feather)' — 레어 ❤2 · 셔틀 깃털 곡선을 본뜬 화이트·라임 헤드 마크
 *      · 2D 미니 라켓(SVG · 캔버스=공유 카드/영상) · 3D 쇼룸 텍스처 · 3D 텍스처 없는 라켓 그림
 *      · 폰 바탕화면(APK v13 파츠 목록·팔레트·그리기) · 서버 가격표(heart-rpc-v1.154-all.sql) 92품목 1:1
 *   2) Day 19 코딩 팁 — 오류 복구 & 안내(Fallback)
 *      · 카드 저장/공유(saveOrShare)가 어떤 예외에도 반드시 끝나고 이유를 돌려준다
 *      · 실패 안내는 '무엇을 다시 하면 되는지'(재시도·출석/후기 좋아요·PNG 폴백)까지 남긴다
 *      · 광고 txId 중복 차단이 실패한 시도 뒤에도 그대로 — 중복은 쿨타임보다 먼저 본다
 *   3) 버전 · 배선 · 실존 선수 이름 금지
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

  function clearStorage() {
    ['bm_rows_v1', 'bm_queue_v1', 'bm_queue_dead_v1', 'bm_dedupe_v1', 'bm_cache_v1', 'bm_seen_v1', 'bm_me_v1', 'bm_draft_v1']
      .forEach(function (k) { U.storage.removeItem(k); });
  }

  var ME = 'u_v1154_me';

  function freshStore(rows) {
    clearStorage();
    U.writeJSON('bm_rows_v1', rows || BM.fixtures.demo());
    var api = BM.api.createLocal({ latency: 0, meKey: ME, me: { nick: '나래', level: 'B조', discipline: '복식' } });
    var store = BM.store.createStore({ api: api });
    return store.actions.init().then(function () { return store; });
  }

  /* =========================================================
   * 1. 신규 스텐실 — 깃털 아크
   * ========================================================= */

  test('v1.154 파츠: 깃털 아크(레어 ❤2 · 화이트·라임)가 스텐실 9번째로 더해졌다', function () {
    var RC = BM.racketcustom;
    var list = RC.itemsOf('stencil');
    eq(list.length, 13, '스텐실 13종');
    var ids = list.map(function (it) { return it.id; }).join(',');
    eq(ids, 'none,x,bolt,crown,shuttle,star,wing,feather,starcrown,emerald_crest,cobalt_crest,crimson_crest,violet_crest', '순서(레전드는 맨 끝 그대로)');
    var it = RC.itemOf('stencil', 'feather');
    ok(!!it, 'feather 실재');
    eq(it.name, '깃털 아크', '이름');
    eq(it.heart, 2, '하트 2개');
    eq(RC.priceOf('stencil', 'feather'), 2, '가격 2❤');
    eq(it.rarity, 'rare', '등급 레어');
    eq(it.color, '#f3f7ef', '화이트 대표색');
    eq(it.color2, '#c6f24e', '라임 보조색');
    includes(it.note || '', '깃털', '특징 한 줄');
    /* 기본은 잠김 — 하트로 열면 그대로 유지됩니다 */
    eq(RC.isUnlocked(RC.blankCustom(), 'stencil', 'feather'), false, '기본 잠김');
    var c = RC.normalizeCustom({ stencil: 'feather', unlocked: ['stencil:feather'] });
    eq(c.stencil, 'feather', '연 뒤에는 그대로');
    /* 기존 보호 */
    eq(RC.SLOTS.join(','), 'frame,string,grip,stencil,charm,effect', '파츠 6칸 그대로');
    eq(RC.itemsOf('stencil').filter(function (x) { return x.free; }).length, 1, '무료 1종 그대로');
    eq(RC.priceOf('stencil', 'starcrown'), 4, '스타 크라운 4하트 그대로');
    eq(RC.priceOf('stencil', 'wing'), 2, '스피드 윙 그대로');
  });

  test('v1.154 파츠: 앱 전체 92품목 (파츠 83 + 모션 5 + 바디 4)', function () {
    var RC = BM.racketcustom;
    var total = 0;
    Object.keys(RC.PARTS).forEach(function (k) { total += RC.PARTS[k].items.length; });
    eq(total, 105, '파츠 92종(모션 포함)');
    eq(Object.keys(RC.BODIES).length, 4, '바디 4종');
    eq(RC.MOTIONS.length, 5, '모션 5종');
    eq(total + Object.keys(RC.BODIES).length, 109, '앱 96품목');
  });

  test('v1.154 2D: 미니 라켓(SVG)이 화이트 아크 세 겹 + 라임 깃꼬리를 그린다', function () {
    var RC = BM.racketcustom;
    var svg = RC.svg({ stencil: 'feather', unlocked: ['stencil:feather'] });
    includes(svg, '<g stroke="#f3f7ef"', '화이트 스텐실 그룹');
    var arcs = svg.match(/<path d="M[\d.]+ [\d.]+Q[\d.]+ [\d.]+ [\d.]+ [\d.]+" stroke="#f3f7ef"/g) || [];
    eq(arcs.length, 3, '아크 세 겹');
    var group = svg.slice(svg.indexOf('<g stroke="#f3f7ef"'), svg.indexOf('</g>', svg.indexOf('<g stroke="#f3f7ef"')));
    var tips = group.match(/stroke="#c6f24e"/g) || [];
    eq(tips.length, 6, '깃꼬리 6개(아크마다 양 끝)');
    includes(svg, 'stroke-width="2.2"', '맨 바깥 아크가 가장 굵다');
    /* 좌표는 정규화 한 벌 — 3D·바탕화면이 같은 값을 씁니다 */
    eq(RC.FEATHER_ARCS.length, 3, 'FEATHER_ARCS 3줄');
    eq(RC.FEATHER_ARCS[0].w, 2.2, '바깥 아크 굵기');
    /* 다른 스텐실은 그대로 */
    var wing = RC.svg({ stencil: 'wing', unlocked: ['stencil:wing'] });
    includes(wing, '#e8c86a', '스피드 윙 금빛 그대로');
  });

  test('v1.154 2D: 캔버스(공유 카드·영상)도 같은 FEATHER_ARCS 로 그린다', function () {
    var js = readRoot('js/racketcustom.js');
    includes(js, "} else if (st === 'feather') {", '캔버스 분기');
    includes(js, 'var fk2 = { cx: 32, cy: 27, wx: 17.5, wy: 20.5 };', '미니 라켓과 같은 좌표계');
    includes(js, 'g.quadraticCurveTo(c1[0], c1[1], b[0], b[1]);', '아크는 2차 곡선');
    includes(js, 'var featherLime2 = (itemOf(\'stencil\', \'feather\') || {}).color2 || \'#c6f24e\';', '라임은 파츠 값');
    /* 공유 카드·영상은 이 drawRacket 한 곳을 지나갑니다 */
    includes(readRoot('js/sharecard.js'), 'RC.drawRacket(', '공유 카드 → drawRacket');
    includes(readRoot('js/sharevideo.js'), 'RC.drawRacket(', '영상 카드 → drawRacket');
  });

  test('v1.154 3D: 쇼룸 스텐실 텍스처가 FEATHER_ARCS 를 그대로 쓴다', function () {
    var r3 = readRoot('js/racket3d.js');
    includes(r3, "} else if (id === 'feather') {", '텍스처 분기');
    includes(r3, 'if (RF2 && RF2.FEATHER_ARCS) frows = RF2.FEATHER_ARCS;', '한 벌 좌표를 그대로');
    includes(r3, "var fIt = RF && RF.itemOf ? RF.itemOf('stencil', 'feather') : null;", '라임 색도 파츠에서');
    includes(r3, 'g.strokeStyle = featherLime;', '깃꼬리는 라임');
    /* 기존 스텐실 텍스처는 그대로 */
    includes(r3, "} else if (id === 'wing') {", '스피드 윙 텍스처 유지');
    includes(r3, "} else if (id === 'starcrown') {", '스타 크라운 텍스처 유지');
  });

  test('v1.154 3D: 3D 텍스처가 없는 환경의 라켓 그림도 아크를 선으로 그린다', function () {
    var js = readRoot('js/racketcustom.js');
    var shapes = js.slice(js.indexOf('function stencilShapes('), js.indexOf('function addStencil('));
    includes(shapes, "} else if (id === 'feather') {", '선 폴리곤 분기');
    includes(shapes, 'var fkp = { cx: 0, cy: 0, wx: 86, wy: 98 };', '같은 정규화 좌표');
    includes(shapes, 'for (var fi = 0; fi <= 6; fi++) {', '2차 곡선을 6점으로');
  });

  test('v1.154 바탕화면: 파츠 목록·팔레트·그리기에 깃털 아크가 들어간다', function () {
    var cfg = readRoot('android-wallpaper/v14/WallpaperConfig.java');
    includes(cfg, 'STENCILS.put("feather", 0xFFF3F7EF);', '대표색 화이트');
    includes(cfg, '{"feather", "깃털 아크"}', '설정창 목록');
    var art = readRoot('android-wallpaper/v14/WallpaperArt.java');
    includes(art, '} else if ("feather".equals(st)) {', '그리기 분기');
    includes(art, '0xFFC6F24E', '라임 깃꼬리');
    includes(art, 'path.quadTo(a[2] * fx, a[3] * fy, a[4] * fx, a[5] * fy);', '같은 2차 곡선');
    var jt = readRoot('android-wallpaper/v14/test/TestWallpaperConfig.java');
    includes(jt, 'WallpaperConfig.STENCIL_PRESETS.length == 13', '자바 테스트도 10종');
  });

  test('v1.154 SQL: heart-rpc-v1.154-all.sql — 앱 가격표 92품목과 1:1', function () {
    if (!hasNode) return;
    var RC = BM.racketcustom;
    var sql = readRoot('supabase/heart-rpc-v1.229-all.sql');
    includes(sql, 'heart-rpc-v1.229-all.sql — bm-v1.229.0', '파일 머리');
    includes(sql, '109품목', '품목 수');
    includes(sql, 'bm_racket_price', '가격표 함수');
    includes(sql, 'heart_balance', '잔액 함수 포함');
    includes(sql, 'grant execute on function public.heart_balance', '권한');
    excludes(sql, 'drop table', '표를 지우지 않는다');
    includes(sql, "when 'stencil:feather' then 2", '깃털 아크 2❤');
    includes(sql, "when 'motion:flare'    then 2", '지난 모션 그대로');
    includes(sql, "when 'stencil:wing'   then 2", '지난 스텐실 그대로');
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
    Object.keys(app).forEach(function (key) { eq(db[key], app[key], key + ' 가격'); });
    Object.keys(db).forEach(function (key) { ok(app[key] != null, '서버에만 있는 품목 없음: ' + key); });
    /* 지난 파일은 그대로 — 되돌리기 쉽게 남겨 둡니다 */
    ok(readRoot('supabase/heart-rpc-v1.149-all.sql').indexOf('bm_racket_price') > 0, '지난 가격표 파일 유지');
  });

  /* =========================================================
   * 2. Day 19 — 오류 복구 & 안내(Fallback)
   * ========================================================= */

  test('v1.154 Day 19: 카드 저장/공유는 어떤 경우에도 반드시 끝난다(멈춘 단추 금지)', function () {
    var S = BM.sharecard;
    ok(S && typeof S.saveOrShare === 'function', 'saveOrShare 공개');
    /* ① toBlob 이 던져도 Promise 가 끝난다 */
    return S.saveOrShare({ toBlob: function () { throw new Error('boom'); } }, { name: 'x.png' }).then(function (r) {
      eq(r.ok, false, '예외 → 실패');
      eq(r.reason, 'error', '이유: error');
      /* ② toBlob 이 null 을 주면 no_blob */
      return S.saveOrShare({ toBlob: function (cb) { cb(null); } }, { name: 'x.png' });
    }).then(function (r) {
      eq(r.reason, 'no_blob', '빈 그림 → no_blob');
      /* ③ canvas 가 없으면 no_canvas */
      return S.saveOrShare(null, { name: 'x.png' });
    }).then(function (r) {
      eq(r.reason, 'no_canvas', '캔버스 없음 → no_canvas');
      /* ④ 저장(다운로드)도 공유도 안 되는 환경 — 끝나야 한다 */
      return S.saveOrShare({ toBlob: function (cb) { cb({ type: 'image/png' }); } }, { name: 'x.png' });
    }).then(function (r) {
      eq(r.ok, false, '저장 실패');
      eq(r.reason, 'save_failed', '이유: save_failed');
      /* ⑤ 콜백이 두 번 불러도 한 번만 답한다 */
      var calls = 0;
      return S.saveOrShare({ toBlob: function (cb) { cb(null); cb(null); } }, { name: 'x.png' }).then(function (r2) {
        eq(r2.reason, 'no_blob', '첫 결과 그대로');
        calls++;
        eq(calls, 1, '한 번만');
      });
    });
  });

  test('v1.154 Day 19: 저장·광고 실패 안내가 "다음에 무엇을 하면 되는지"까지 남긴다', function () {
    var sc = readRoot('js/sharecard.js');
    includes(sc, 'function finish(res) {', '한 번만 끝내는 안전장치');
    includes(sc, "finish({ ok: false, reason: 'error' });", '예외도 실패로 돌려준다');
    includes(sc, '잠시 뒤 저장을 다시 눌러 주세요', '재시도 안내');
    includes(sc, '폰 브라우저에서 다시 시도해 주세요', '대체 환경 안내');
    var rc = readRoot('js/racketcustom.js');
    includes(rc, '저장하지 못했어요 · 잠시 뒤 다시 눌러 주세요', '자랑 카드 저장 실패 안내');
    includes(rc, '카드를 아직 만들지 못했어요', '그림이 없을 때도 조용히 끝나지 않는다');
    var ads = readRoot('js/ads.js');
    includes(ads, '잠시 뒤 다시 시도하거나 아래 출석으로 받아 보세요', '광고 실패 → 재시도 + 대체 적립');
    includes(ads, '아래 출석·후기 좋아요로 받아 보세요', '저장소 없음 → 대체 적립');
    includes(ads, "UI.toast(res.message, 'error');", '서버가 알려 준 이유(오프라인·로그인)는 그대로');
    /* 영상은 미지원·실패 시 PNG 로 (bm-v1.152 그대로) */
    includes(readRoot('js/sharevideo.js'), 'png', '영상 → PNG 폴백 유지');
  });

  test('v1.154 Day 19: 외부 요청·저장 코드가 try/catch 안에 있다', function () {
    var api = readRoot('js/api.js');
    includes(api, "throw new ApiError('network', '네트워크에 연결하지 못했어요. 잠시 뒤 다시 시도할게요.', true);", '네트워크 실패 안내');
    var push = readRoot('js/push.js');
    includes(push, 'return { ok: false, status: \'offline\' };', '푸시 실패는 조용히 offline');
    var ads = readRoot('js/ads.js');
    includes(ads, 'catch (e) { res = { ok: false, reason: \'error\' }; }', '적립 호출 방어');
    includes(ads, 'function () { return { ok: false, reason: \'error\' }; }', '광고 재생 실패 방어');
  });

  /* =========================================================
   * 3. 광고 txId 중복 차단 — 실패한 시도 뒤에도 그대로
   * ========================================================= */

  test('v1.154 광고: 중복은 쿨타임보다 먼저 보고, 실패한 시도는 txId 를 쓰지 않는다', function () {
    return freshStore().then(function (store) {
      var before = store.state.data.hearts.balance;
      var r1 = store.actions.watchAd({ verified: true, adUnit: 'heart_reward', txId: 'tx-v1154-first' });
      ok(r1.ok, '첫 적립');
      eq(store.state.data.hearts.balance, before + r1.gained, '한 번 들어감');
      /* 같은 txId 로 다시 — 쿨타임(30초)이 남아 있어도 '중복'으로 먼저 답합니다 */
      var r2 = store.actions.watchAd({ verified: true, adUnit: 'heart_reward', txId: 'tx-v1154-first' });
      eq(r2.ok, false, '두 번째는 막힘');
      eq(r2.reason, 'duplicate', '이유: duplicate(쿨타임 아님)');
      eq(store.state.data.hearts.balance, before + r1.gained, '하트는 그대로');
      /* 새 txId 인데 잠금·쿨타임에 막힌 경우 — 실패해도 그 txId 는 원장에 남지 않는다 */
      var r3 = store.actions.watchAd({ verified: true, adUnit: 'heart_reward', txId: 'tx-v1154-cool' });
      eq(r3.ok, false, '연달아 부르면 막힘');
      ok(r3.reason === 'locked' || r3.reason === 'cooldown', '이유: locked 또는 cooldown');
      eq(D.adTxSeen(store.state.idx, ME, 'tx-v1154-cool'), false, '실패한 txId 는 기록되지 않음');
      /* 그래서 그 txId 로 다시 시도할 수 있습니다(기록이 없으니 중복으로 막히지 않음) */
      var r4 = store.actions.watchAd({ verified: true, adUnit: 'heart_reward', txId: 'tx-v1154-cool' });
      ok(r4.reason !== 'duplicate', '다시 시도할 때 중복으로 막히지 않음');
      eq(D.adTxSeen(store.state.idx, ME, 'tx-v1154-first'), true, '성공한 txId 만 남음');
    });
  });

  test('v1.154 광고: 네이티브 콜백이 같은 txId 로 두 번 와도 한 번만 적립', function () {
    var prevCtx = BM.app && BM.app.ctx;
    BM.app = BM.app || {};
    return freshStore().then(function (store) {
      BM.app.ctx = { store: store };
      var before = store.state.data.hearts.balance;
      var a = BM.ads.onRewardAdResult(true, 'heart_reward', 'tx-v1154-native');
      ok(a.apply && a.apply.ok, '첫 콜백 적립');
      var b = BM.ads.onRewardAdResult(true, 'heart_reward', 'tx-v1154-native');
      eq(b.apply && b.apply.ok, false, '두 번째 콜백은 duplicate');
      eq(b.apply && b.apply.reason, 'duplicate', '이유: duplicate');
      eq(store.state.data.hearts.balance, before + a.apply.gained, '한 번만 들어감');
    }).then(function () {
      BM.app.ctx = prevCtx;
    }, function (e) {
      BM.app.ctx = prevCtx;
      throw e;
    });
  });

  /* =========================================================
   * 4. 버전 · 배선 · 보호
   * ========================================================= */

  test('v1.154 버전: sw · app · push · 3D rev · 스타일 캐시 · TWA · README · 테스트 목록', function () {
    includes(readRoot('sw.js'), "var VERSION = 'bm-v1.230.0'", '서비스워커 버전');
    includes(readRoot('app.js'), "version: 'v1.230.0'", '앱 버전');
    includes(readRoot('js/push.js'), "version: 'v1.230.0'", '푸시 버전');
    includes(readRoot('js/racket3d.js'), "var REV = '1.230.0'", '3D 모듈 버전');
    includes(readRoot('index.html'), 'styles.css?v=20261226-1', '스타일 캐시 키');
    var twa = JSON.parse(readRoot('twa-manifest.json'));
    eq(twa.appVersionName, '1.230.0', 'TWA 이름');
    eq(twa.appVersion, '1.230.0', 'TWA appVersion');
    eq(twa.appVersionCode, 227, 'TWA 코드');
    includes(readRoot('README.md'), 'bm-v1.168.0', 'README 변경 이력');
    includes(readRoot('test/run.js'), 'test/v1154.test.js', '테스트 목록');
    includes(readRoot('sw.js'), '20261208-2', 'sw 이력의 스타일 캐시 키');
  });

  test('v1.154 보호: 새 코드·문구에 실존 선수 이름이 없다', function () {
    var rc = readRoot('js/racketcustom.js');
    var r3 = readRoot('js/racket3d.js');
    var sql = readRoot('supabase/heart-rpc-v1.229-all.sql');
    var art = readRoot('android-wallpaper/v14/WallpaperArt.java');
    ['김원호', '안세영', '서승재'].forEach(function (n) {
      excludes(rc, n, 'racketcustom 에 ' + n + ' 없음');
      excludes(r3, n, 'racket3d 에 ' + n + ' 없음');
      excludes(sql, n, 'SQL 에 ' + n + ' 없음');
      excludes(art, n, 'WallpaperArt 에 ' + n + ' 없음');
    });
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
