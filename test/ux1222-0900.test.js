/* ============================================================
 * test/ux1222-0900.test.js — bm-v1.214.0 (2026-12-22 아침 · 09:00 정기 코드 수정)
 *
 *   이번 버전이 지키는 약속
 *     1) 커스텀 라켓 새 참 '크림슨 윙(crimson_wing)' — 짙은 크림슨 #9e1f24 · 핑크 실버 #ffe4e6 · 2❤ 레어.
 *        2D 미니 라켓(SVG)·공유 카드·영상 카드·3D 쇼룸·소프트웨어 3D·폰 바탕화면(Java 두 벌) 반영,
 *        파츠 102 + 바디 4 = 109품목(크림슨 5종 세트 완성), supabase/heart-rpc-v1.229-all.sql 도 109품목과 1:1.
 *     2) 1:1 매칭 편지지 날아오기 0.8초 가드 — 봉투가 날아와 착지·펼침(is-open) 전에는 바깥 어두운 배경(scrim)
 *        탭으로 닫히지 않습니다. 펼친 뒤에는 배경·✕·나중에 보기가 정상 동작(모션 줄이기 is-static 은 예외).
 *     3) 하트 적립 엣지 회귀 — txId 중복(다음 날·공백 정규화·한도보다 우선) · 30초 쿨타임 ·
 *        하루 5회 한도 · 실패한 시도는 txId 를 남기지 않음 · 연타 잠금.
 *     4) 이전 버전 보존 — bm-v1.213.0(v2.2 바탕화면 링크) · v1.212.0(Day 33·편지지) · v1.208.0(크림슨 크레스트).
 *     5) 버전 동기화 (sw · app · push · 3D rev · 스타일 캐시 · TWA 1.214.0/209 · README · 테스트 목록)
 *     6) 안전 — 새 코드·문구에 실존 선수 이름과 시트 ID 가 없습니다.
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

  function fakeCanvas() {
    var used = [];
    function grad() { return { addColorStop: function () {} }; }
    var ctx = {
      fillStyle: '', strokeStyle: '', lineWidth: 1, font: '800 24px sans', textAlign: 'left',
      globalAlpha: 1, shadowColor: '', shadowBlur: 0, letterSpacing: '0px', lineCap: '', lineJoin: '',
      clearRect: function () {}, fillRect: function () {}, rect: function () {}, strokeRect: function () {},
      beginPath: function () {}, moveTo: function () {}, lineTo: function () {}, closePath: function () {},
      arc: function () {}, arcTo: function () {}, ellipse: function () {},
      quadraticCurveTo: function () {}, bezierCurveTo: function () {},
      rotate: function () {}, translate: function () {}, scale: function () {},
      save: function () {}, restore: function () {}, clip: function () {},
      fill: function () { used.push(String(this.fillStyle)); },
      stroke: function () { used.push(String(this.strokeStyle)); },
      createLinearGradient: grad, createRadialGradient: grad, createPattern: function () { return null; },
      measureText: function (s) { return { width: String(s).length * 8 }; },
      fillText: function () {}, strokeText: function () {}, setLineDash: function () {},
      drawImage: function () {}, putImageData: function () {}, getImageData: function () { return { data: [] }; },
      canvas: { width: 320, height: 420 },
      used: used
    };
    return ctx;
  }

  function strokeFillUsed(ctx) {
    return ctx.used.map(function (v) { return String(v).toLowerCase(); });
  }

  /* ---------- 광고 적립 테스트용 작은 저장소 ---------- */
  var ME = 'u_v214_me';
  function clearStorage() {
    ['bm_rows_v1', 'bm_queue_v1', 'bm_dedupe_v1', 'bm_cache_v1', 'bm_seen_v1', 'bm_me_v1', 'bm_mode_v1']
      .forEach(function (k) { U.storage.removeItem(k); });
  }
  function storeWith(rows) {
    clearStorage();
    var out = [];
    (rows || []).forEach(function (e) { out.push(Array.isArray(e) ? e : D.toRow(e)); });
    U.writeJSON('bm_rows_v1', out);
    var api = BM.api.createLocal({ latency: 0, meKey: ME });
    var store = BM.store.createStore({ api: api });
    return store.actions.init().then(function () { return store; });
  }

  /* =========================================================
   * 1. 크림슨 윙 · 109품목
   * ========================================================= */
  test('12-22 09시 크림슨 윙: 참 12번째(맨 끝) · 짙은 크림슨 #9e1f24 · 핑크 실버 #ffe4e6 · 2❤ 레어', function () {
    var RC = BM.racketcustom;
    var list = RC.itemsOf('charm');
    eq(list.length, 13, '참 13종');
    var it = list[list.length - 2];
    eq(it.id, 'crimson_wing', '크림슨 윙(뒤에 에메랄드 윙이 더해짐)');
    eq(it.name, '크림슨 윙', '이름');
    eq(it.color, '#9e1f24', '짙은 크림슨');
    eq(it.color2, '#ffe4e6', '핑크 실버');
    eq(it.heart, 2, '2❤');
    eq(it.rarity, 'rare', '레어');
    eq(it.note, '크림슨 메탈 태그에 핑크 실버 깃털 날개', '특징 한 줄');
    eq(RC.priceOf('charm', 'crimson_wing'), 2, 'priceOf 2');
    eq(RC.heartCostOf('charm', 'crimson_wing'), 2, 'heartCostOf 2');
    eq(RC.colorOf('charm', 'crimson_wing'), '#9e1f24', 'colorOf');
    eq(RC.isUnlocked(RC.blankCustom(), 'charm', 'crimson_wing'), false, '처음엔 잠김');
    eq(RC.normalizeCustom({ charm: 'crimson_wing' }).charm, 'none', '안 열었으면 기본(없음)으로');
    eq(RC.normalizeCustom({ charm: 'crimson_wing', unlocked: ['charm:crimson_wing'] }).charm,
      'crimson_wing', '연 뒤에는 장착');
    /* 순서: 에메랄드 윙 → 코발트 윙 → 크림슨 윙 → 에메랄드 윙(emerald_wing · 맨 끝) */
    eq(list[list.length - 3].id, 'cobalt_wing', '그 앞이 코발트 윙');
    eq(list[list.length - 4].id, 'wing_tag', '그 앞이 에메랄드 윙');
    eq(list[list.length - 1].id, 'emerald_wing', '맨 끝은 bm-v1.231.0 에메랄드 윙');
    /* 크림슨 5종 세트 완성 — 프레임 · 거트 · 그립 · 스텐실 · 참 */
    eq(RC.itemOf('frame', 'crimson_carbon').color, '#9e1f24', '크림슨 카본 프레임 유지');
    eq(RC.itemOf('string', 'crimson').color, '#d63c3c', '크림슨 거트 유지');
    eq(RC.itemOf('grip', 'crimson').color, '#c9302c', '크림슨 그립 유지');
    ok(!!RC.itemOf('stencil', 'crimson_crest'), '크림슨 크레스트 스텐실');
    ok(!!RC.itemOf('charm', 'crimson_wing'), '크림슨 윙 참');
  });

  test('12-22 09시 크림슨 윙: 2D 미니 라켓(SVG)이 태그·테두리·깃을 크림슨·핑크 실버·짙은 크림슨 테두리로 그린다', function () {
    var RC = BM.racketcustom;
    var svg = RC.svg({ charm: 'crimson_wing', unlocked: ['charm:crimson_wing'] });
    var plain = RC.svg({ charm: 'none' });
    ok(svg.length > plain.length, '참이 더해진다');
    includes(svg, '#9e1f24', '크림슨 태그');
    includes(svg, '#ffe4e6', '핑크 실버 깃털');
    includes(svg, '#5e0f14', '짙은 크림슨 테두리');
    excludes(svg, '#1e4fa3', '코발트 색을 쓰지 않는다');
    excludes(svg, '#e8f3ff', '아이스 실버를 쓰지 않는다');
    excludes(svg, '#0e2a5c', '코발트 테두리를 쓰지 않는다');
    /* 코발트 윙은 예전 그대로 */
    var cobalt = RC.svg({ charm: 'cobalt_wing', unlocked: ['charm:cobalt_wing'] });
    includes(cobalt, '#1e4fa3', '코발트 태그 유지');
    includes(cobalt, '#0e2a5c', '코발트 테두리 유지');
    excludes(cobalt, '#5e0f14', '크림슨 테두리는 쓰지 않는다');
  });

  test('12-22 09시 크림슨 윙: 캔버스(공유 카드·영상 카드)가 같은 세 색으로 그린다', function () {
    var RC = BM.racketcustom;
    var ctx = fakeCanvas();
    RC.drawRacket(ctx, 160, 210, 300, { charm: 'crimson_wing', unlocked: ['charm:crimson_wing'] }, {});
    var used = strokeFillUsed(ctx);
    var crimson = used.filter(function (v) { return v.indexOf('#9e1f24') >= 0 || /rgb\(158,\s*31,\s*36\)/i.test(v); });
    var pink = used.filter(function (v) { return v.indexOf('#ffe4e6') >= 0 || /rgb\(255,\s*228,\s*230\)/i.test(v); });
    var edge = used.filter(function (v) { return v.indexOf('#5e0f14') >= 0 || /rgb\(94,\s*15,\s*20\)/i.test(v); });
    ok(crimson.length > 0, '캔버스가 크림슨 태그로 채움(' + crimson.length + '회)');
    ok(pink.length > 0, '캔버스가 핑크 실버 깃털을 그림(' + pink.length + '회)');
    ok(edge.length > 0, '캔버스가 짙은 크림슨 테두리를 그림(' + edge.length + '회)');
    var cobalt = used.filter(function (v) { return v.indexOf('#1e4fa3') >= 0 || /rgb\(30,\s*79,\s*163\)/i.test(v); });
    eq(cobalt.length, 0, '코발트 색 없음');
  });

  test('12-22 09시 크림슨 윙: 소프트웨어 3D(addCharm)가 같은 태그·테두리·깃 여섯 장을 그린다', function () {
    var RC = BM.racketcustom;
    var gm = RC.geomOf({ body: 'power77', charm: 'crimson_wing', unlocked: ['charm:crimson_wing'] });
    var v = { yaw: 0, pitch: 0, k: 1, cx: 0, cy: 0, mid: gm.mid };
    var prims = [];
    RC._parts.charm(prims, gm, v, { charm: 'crimson_wing', unlocked: ['charm:crimson_wing'] });
    var fills = prims.map(function (p) { return String(p.fill).toLowerCase(); });
    ok(fills.indexOf('#9e1f24') >= 0, '태그 크림슨');
    ok(fills.indexOf('#5e0f14') >= 0, '테두리 짙은 크림슨');
    var feathers = prims.filter(function (p) { return String(p.fill).toLowerCase() === '#ffe4e6'; });
    eq(feathers.length, 6, '깃 여섯 장(핑크 실버)');
    eq(fills.indexOf('#1e4fa3'), -1, '코발트 없음');
  });

  test('12-22 09시 크림슨 윙: 2D(SVG·캔버스·소프트웨어 3D)·3D 쇼룸이 같은 윙 가지로 크림슨을 그린다', function () {
    if (!hasNode) return;
    var rc = readRoot('js/racketcustom.js');
    var r3 = readRoot('js/racket3d.js');
    eq((rc.match(/id === 'wing_tag' \|\| id === 'cobalt_wing' \|\| id === 'crimson_wing'/g) || []).length, 1,
      'racketcustom SVG 가지');
    includes(rc, "} else if (ch === 'wing_tag' || ch === 'cobalt_wing' || ch === 'crimson_wing' || ch === 'emerald_wing') {", '캔버스 가지');
    includes(rc, "if (kind === 'wing_tag' || kind === 'cobalt_wing' || kind === 'crimson_wing' || kind === 'emerald_wing') {", '소프트웨어 3D 태그');
    includes(rc, "if (c.charm === 'wing_tag' || c.charm === 'cobalt_wing' || c.charm === 'crimson_wing' || c.charm === 'emerald_wing') {", '소프트웨어 3D 깃');
    includes(rc, "id === 'crimson_wing' ? '#5e0f14'", 'SVG 테두리 색');
    includes(rc, "ch === 'crimson_wing' ? '#5e0f14'", '캔버스 테두리 색');
    includes(rc, "c.charm === 'crimson_wing' ? '#5e0f14'", '소프트웨어 3D 테두리 색');
    includes(r3, "look.charm.id === 'wing_tag' || look.charm.id === 'cobalt_wing' || look.charm.id === 'crimson_wing'", '3D 쇼룸 참 가지');
    includes(rc, "var wingWhite = (itemOf('charm', id) || {}).color2", 'SVG 깃 색은 파츠 color2');
    includes(rc, "var wingC = (itemOf('charm', ch) || {}).color2", '캔버스 깃 색은 파츠 color2');
    includes(rc, "var wingCol = (itemOf('charm', c.charm) || {}).color2", '소프트웨어 3D 깃 색은 파츠 color2');
    includes(r3, 'var wingWhite3 = look.charm.color2', '3D 깃 색은 파츠 color2');
    includes(rc, '크림슨 윙', '파츠 주석');
    includes(r3, '크림슨 윙', '3D 주석');
    includes(r3, "var REV = '1.231.0'", '3D REV 1.214.0');
  });

  test('12-22 09시 크림슨 윙: 공유 카드·영상 카드·폰 바탕화면 웹 설정이 같은 파츠 정의를 읽는다', function () {
    var RC = BM.racketcustom;
    var custom = {
      body: 'power77', frame: 'crimson_carbon', string: 'crimson', grip: 'crimson',
      stencil: 'crimson_crest', charm: 'crimson_wing',
      unlocked: ['frame:crimson_carbon', 'stencil:crimson_crest', 'charm:crimson_wing']
    };
    var model = RC.cardModel({ me: { key: 'u1', nick: '승우', theme: { gear: { custom: custom } } } });
    var cardCharm = (model.parts || []).filter(function (p) { return p.slot === 'charm'; })[0];
    eq(cardCharm && cardCharm.name, '크림슨 윙', '카드 모델 참');
    eq(cardCharm && cardCharm.color, '#9e1f24', '카드 모델 참 색');
    var vm = BM.sharevideo.buildModel({ racket: custom });
    var cols = vm.colors || [];
    var crimsonHit = cols.filter(function (c) {
      var m = String(c || '').match(/rgb\((\d+),(\d+),(\d+)\)/);
      return m && Number(m[1]) > Number(m[2]) && Number(m[1]) > Number(m[3]);
    });
    ok(crimsonHit.length > 0, '영상 팔레트에 크림슨 계열(' + cols.join(' ') + ')');
    var cfg = BM.wallpaper.configOf({ me: { nick: '승우', theme: { gear: { custom: custom } } } }, 'smash');
    eq(cfg.charm, 'crimson_wing', '설정 참');
    eq(cfg.charmColor, '#9e1f24', '설정 참 대표색');
    if (!hasNode) return;
    excludes(readRoot('js/sharecard.js'), "'crimson_wing'", 'sharecard 하드코딩 없음');
    excludes(readRoot('js/sharevideo.js'), "'crimson_wing'", 'sharevideo 하드코딩 없음');
  });

  test('12-22 09시 크림슨 윙: Java 두 벌(WallpaperConfig·WallpaperArt) 팔레트·설정 목록·그리기 1:1', function () {
    if (!hasNode) return;
    ['android-wallpaper/WallpaperConfig.java', 'android-wallpaper/v14/WallpaperConfig.java'].forEach(function (f) {
      var java = readRoot(f);
      includes(java, 'CHARMS.put("crimson_wing", 0xFF9E1F24);', f + ' 팔레트');
      includes(java, '{"crimson_wing", "크림슨 윙"}', f + ' 설정 목록');
      includes(java, 'CHARMS.put("cobalt_wing", 0xFF1E4FA3);', f + ' 코발트 윙 유지');
      includes(java, '/* 참 13종 (none 은 색 없음)', f + ' 주석 개수');
    });
    ['android-wallpaper/WallpaperArt.java', 'android-wallpaper/v14/WallpaperArt.java'].forEach(function (f) {
      var art = readRoot(f);
      includes(art, '"wing_tag".equals(id) || "cobalt_wing".equals(id) || "crimson_wing".equals(id)', f + ' 그리기 가지');
      includes(art, '"crimson_wing".equals(id) ? 0xFFFFE4E6', f + ' 핑크 실버 깃');
      includes(art, '"crimson_wing".equals(id) ? 0xFF5E0F14', f + ' 짙은 크림슨 테두리');
      includes(art, '"cobalt_wing".equals(id) ? 0xFFE8F3FF', f + ' 코발트 윙 유지');
      includes(art, '"cobalt_wing".equals(id) ? 0xFF0E2A5C', f + ' 코발트 테두리 유지');
    });
    ['android-wallpaper/test/TestWallpaperConfig.java', 'android-wallpaper/v14/test/TestWallpaperConfig.java'].forEach(function (f) {
      var jt = readRoot(f);
      includes(jt, 'WallpaperConfig.CHARM_PRESETS.length == 13', f + ' Java 시험 참 12종');
      includes(jt, 'eqS(WallpaperConfig.nameOf("charm", "crimson_wing"), "크림슨 윙"', f + ' Java 시험 이름');
      includes(jt, '0xFF9E1F24, "크림슨 윙 대표색"', f + ' Java 시험 대표색');
    });
  });

  test('12-22 09시 109품목: 앱(파츠 102 + 바디 4)과 서버 가격표(heart-rpc-v1.229-all.sql)가 1:1', function () {
    if (!hasNode) return;
    var RC = BM.racketcustom;
    var parts = 0;
    Object.keys(RC.PARTS).forEach(function (s) { parts += RC.itemsOf(s).length; });
    eq(parts, 105, '파츠 102(모션 5 포함)');
    eq(parts + Object.keys(RC.BODIES).length, 109, '전체 109품목');
    var sql = readRoot('supabase/heart-rpc-v1.229-all.sql');
    includes(sql, 'heart-rpc-v1.229-all.sql — bm-v1.229.0', '파일 머리');
    includes(sql, '109품목', '품목 수');
    includes(sql, "when 'charm:crimson_wing' then 2", '서버 가격 2❤');
    includes(sql, 'bm_racket_price', '가격표 함수');
    includes(sql, 'heart_balance', '잔액 함수 포함');
    includes(sql, 'grant execute on function public.heart_balance', '권한');
    excludes(sql, 'drop table', '표를 지우지 않는다');
    eq((sql.match(/\$\$/g) || []).length % 2, 0, '$$ 짝이 맞는다');
    var app = {}, db = {};
    Object.keys(RC.PARTS).forEach(function (slot) {
      RC.itemsOf(slot).forEach(function (i) { app[slot + ':' + i.id] = i.heart == null ? 0 : i.heart; });
    });
    Object.keys(RC.BODIES).forEach(function (id) { app['body:' + id] = RC.BODIES[id].heart == null ? 0 : RC.BODIES[id].heart; });
    (sql.match(/when '([^']+)'\s+then (\d+)/g) || []).forEach(function (line) {
      var mm = line.match(/when '([^']+)'\s+then (\d+)/);
      db[mm[1]] = Number(mm[2]);
    });
    eq(Object.keys(app).length, 109, '앱 109품목');
    eq(Object.keys(db).length, 109, '서버 109품목');
    Object.keys(app).forEach(function (k) { eq(db[k], app[k], k + ' 가격'); });
    Object.keys(db).forEach(function (k) { ok(app[k] != null, '서버에만 있는 품목 없음: ' + k); });
    ok(readRoot('supabase/heart-rpc-v1.208-all.sql').indexOf('bm_racket_price') > 0, '지난 가격표(v1.208) 유지');
    ok(readRoot('supabase/heart-rpc-v1.208-all.sql').indexOf("when 'stencil:crimson_crest' then 2") > 0, 'v1.208 가격 유지');
  });

  /* =========================================================
   * 2. 편지지 날아오기 0.8초 중 바깥 클릭 가드
   * ========================================================= */
  test('12-22 09시 편지지: 날아오는 초기(is-open 전)에는 바깥 scrim 클릭을 무시하고, ✕·나중에 보기는 그대로 닫는다', function () {
    if (!hasNode) return;
    var lf = readRoot('js/views/letterfly.js');
    includes(lf, "var onScrim = !!ev.target.closest('.lfly__scrim');", 'scrim 판별');
    includes(lf, "if (onScrim && node && !node.classList.contains('is-open') && !node.classList.contains('is-static')) return;", '비행 중 가드');
    var iScrim = lf.indexOf('var onScrim');
    var iClose = lf.indexOf('close();', iScrim);
    ok(iScrim > 0 && iClose > iScrim, '가드가 close 보다 먼저');
    /* 가드는 scrim 에만 — data-lfly-close 를 쓰는 ✕·나중에 보기(종이 안)는 그대로 close() */
    includes(lf, 'data-lfly-close aria-label="편지지 닫기"', '✕ 단추');
    includes(lf, 'class="lfly__later" data-lfly-close', '나중에 보기 단추');
    includes(lf, "if (ev.target.closest('[data-lfly-close]')) {", '닫기 처리 한 곳');
    includes(lf, 'node.classList.add(\'is-open\')', '펼침 상태');
    includes(lf, "else setTimeout(function () { if (node) node.classList.add('is-open'); }, 800);", '0.8초 뒤 펼침');
    includes(lf, "if (reduced) node.classList.add('is-open');", '모션 줄이기면 바로 펼침(is-static)');
    includes(lf, "node.classList.toggle('is-static', reduced);", 'is-static 표시');
    includes(lf, "function shellHtml(state, r, opts) {", 'shell 템플릿 유지');
    includes(lf, '<div class="lfly__scrim" data-lfly-close></div>', 'scrim 은 그대로 data-lfly-close');
    /* 펼친 뒤 배경으로 닫는 동작 자체는 유지(가드는 is-open 전에만) */
    ok(lf.indexOf('node.classList.contains(\'is-open\')') < lf.indexOf('close();', iScrim), 'is-open 이면 close() 도달');
    var css = readRoot('styles.css');
    includes(css, '.lfly:not(.is-open):not(.is-static) .lfly__paper { pointer-events: none; }', '펼치기 전 종이 클릭 가로채기 없음 유지');
    includes(css, '.lfly.is-open .lfly__paper { opacity: 1; transform: none; }', '펼침 상태 유지');
  });

  /* =========================================================
   * 3. 하트 적립 엣지 회귀 — txId 중복 · 쿨타임 · 하루 5회 한도
   * ========================================================= */
  test('12-22 09시 하트 적립: 같은 txId 는 다음 날에도 duplicate 이고, 공백이 붙어도 같은 시청 건이다', function () {
    var y = U.ymd(U.addDays(new Date(), -1));
    return storeWith([
      D.toRow({ id: 'ad_yesterday', type: '광고하트', createdAt: y + ' 09:00:00', date: y, userKey: ME, likes: 1, target: 'heart_reward', text: D.adTxNote('tx-old-1') })
    ]).then(function (store) {
      var before = store.state.data.hearts.balance;
      var dup = store.actions.watchAd({ verified: true, adUnit: 'heart_reward', txId: 'tx-old-1' });
      eq(dup.ok, false, '어제 쓴 txId 는 오늘도 막힘');
      eq(dup.reason, 'duplicate', '이유 duplicate');
      eq(store.state.data.hearts.balance, before, '잔액 그대로');
      store.state.locks = {};
      var fresh = store.actions.watchAd({ verified: true, adUnit: 'heart_reward', txId: '  tx-new-2  ' });
      ok(fresh.ok, '새 txId 는 적립');
      eq(fresh.txId, 'tx-new-2', '공백을 정리한 ID');
      store.state.locks = {};
      var dup2 = store.actions.watchAd({ verified: true, adUnit: 'heart_reward', txId: 'tx-new-2' });
      eq(dup2.reason, 'duplicate', '정리한 ID 와 같은 시청 건은 중복');
    });
  });

  test('12-22 09시 하트 적립: 연타 잠금 · 30초 쿨타임 · 실패한 시도는 txId 를 남기지 않는다', function () {
    return storeWith([]).then(function (store) {
      var r1 = store.actions.watchAd({ verified: true, adUnit: 'heart_reward', txId: 'tx-a' });
      ok(r1.ok, '첫 적립');
      ok((r1.retryAfter == null) && r1.nextAdInSec === 30, '다음 광고까지 30초');
      var locked = store.actions.watchAd({ verified: true, adUnit: 'heart_reward', txId: 'tx-b' });
      eq(locked.reason, 'locked', '연타는 잠금에 막힘');
      eq(D.adTxSeen(store.state.idx, ME, 'tx-b'), false, '잠금에 막힌 시도는 txId 를 남기지 않음');
      store.state.locks = {};
      var cool = store.actions.watchAd({ verified: true, adUnit: 'heart_reward', txId: 'tx-b' });
      eq(cool.reason, 'cooldown', '30초 안에는 cooldown');
      ok(cool.retryAfter > 0 && cool.retryAfter <= 30, '남은 초 안내: ' + cool.retryAfter);
      eq(D.adTxSeen(store.state.idx, ME, 'tx-b'), false, '쿨타임에 막힌 시도도 txId 를 남기지 않음');
      store.state.locks = {};
      var dup = store.actions.watchAd({ verified: true, adUnit: 'heart_reward', txId: 'tx-a' });
      eq(dup.reason, 'duplicate', '중복은 쿨타임보다 먼저 답한다');
      /* 잠금을 풀고 쿨타임이 지난 상태(nextAdInSec 0) — 같은 tx-b 로 다시 시도하면 정상 적립 */
      store.state.locks = {};
      store.state.data.hearts.nextAdInSec = 0;
      var retry = store.actions.watchAd({ verified: true, adUnit: 'heart_reward', txId: 'tx-b' });
      ok(retry.ok, '쿨타임이 지나면 실패했던 txId 로 다시 적립');
      eq(retry.txId, 'tx-b', '그 txId 그대로');
    });
  });

  test('12-22 09시 하트 적립: 하루 5회 한도 · 6번째는 새 txId 여도 limit, 같은 txId 는 먼저 duplicate', function () {
    return storeWith([]).then(function (store) {
      var got = 0;
      for (var i = 0; i < 5; i++) {
        store.state.locks = {};
        store.state.data.hearts.nextAdInSec = 0;
        var r = store.actions.watchAd({ verified: true, adUnit: 'heart_reward', txId: 'tx-limit-' + i });
        if (r.ok) got++;
      }
      eq(got, 5, '오늘 5회 적립');
      eq(store.state.data.hearts.adUsedToday, 5, '오늘 5회');
      store.state.locks = {};
      var over = store.actions.watchAd({ verified: true, adUnit: 'heart_reward', txId: 'tx-limit-6' });
      eq(over.ok, false, '6번째는 막힘');
      eq(over.reason, 'limit', '이유: limit');
      eq(over.limit, 5, '하루 5회');
      eq(over.remaining, 0, '남은 0회');
      var dupOver = store.actions.watchAd({ verified: true, adUnit: 'heart_reward', txId: 'tx-limit-0' });
      eq(dupOver.reason, 'duplicate', '한도가 찬 뒤에도 같은 txId 는 duplicate');
      eq(store.state.rows.filter(function (row) { return row[D.COL['유형']] === '광고하트'; }).length, 5, '행은 5개 그대로');
    });
  });

  test('12-22 09시 하트 시트: 광고 적립은 watchForHeart 한 길로 가고 결과 이유를 모두 안내한다', function () {
    if (!hasNode) return;
    var ads = readRoot('js/ads.js');
    includes(ads, "actions.watchAd({ verified: true, adUnit: r.adUnit, txId: r.txId })", '재생 결과 → watchAd(txId)');
    includes(ads, "actions.watchAd({ verified: true, adUnit: unit, txId: id })", '네이티브 콜백 → watchAd(txId)');
    includes(ads, "else if (res && (res.reason === 'limit'))", '한도 안내');
    includes(ads, "else if (res && res.reason === 'cooldown')", '쿨타임 안내');
    includes(ads, "else if (res && res.reason === 'duplicate')", '중복 안내');
    includes(ads, "else if (res && res.reason === 'locked')", '잠금 안내');
    includes(ads, "if (b.classList.contains('is-busy')) return;", '연타 잠금');
    var st = readRoot('js/store.js');
    includes(st, "if (txId && me && D.adTxSeen(state.idx, me, txId)) {", '중복 검사를 잠금보다 먼저');
    includes(st, "if (status.adUsedToday >= D.HEART_RULES.AD_PER_DAY) {", '하루 5회 한도');
    includes(st, "if (status.nextAdInSec > 0) {", '30초 쿨타임');
  });

  /* ---------- 4. 기존 보존 + 안전 ---------- */
  test('12-22 09시 보존: bm-v1.213.0 바탕화면 v2.2 링크와 v1.212.0 Day 33 · 편지지 기능이 그대로다', function () {
    if (!hasNode) return;
    ['js/wallpaper.js', 'wp.html', 'js/racketcustom.js'].forEach(function (f) {
      includes(readRoot(f), '1WQqBbuqXJgx0qMvyavTSp_GTlhUBXISL', f + ' 통합 앱 vc216 링크 유지');
    });
    includes(readRoot('android-wallpaper/test/RenderShuttle.java'), 'RenderShuttle', 'RenderShuttle 유지');
    includes(readRoot('js/domain.js'), 'guestInbox', 'Day 33 guestInbox');
    includes(readRoot('js/store.js'), 'ended', 'Day 33 지난 모집 거절');
    includes(readRoot('styles.css'), '.lfly__note { word-break: keep-all;', '편지지 한마디 줄바꿈 유지');
    includes(readRoot('supabase/heart-rpc-v1.208-all.sql'), '104품목', 'v1.208 가격표 보존');
  });

  test('12-22 09시 보존: bm-v1.208.0 크림슨 크레스트 · bm-v1.201.0 코발트 윙 기능이 그대로다', function () {
    if (!hasNode) return;
    var RC = BM.racketcustom;
    ['crimson_carbon', 'crimson_crest', 'cobalt_carbon', 'cobalt_towel', 'cobalt', 'cobalt_crest', 'cobalt_wing',
      'forest', 'mintcushion', 'emerald_nano', 'emerald_crest', 'wing_tag'].forEach(function (id) {
      var hit = false;
      Object.keys(RC.PARTS).forEach(function (slot) { if (RC.itemOf(slot, id)) hit = true; });
      ok(hit, id + ' 파츠 유지');
    });
    includes(readRoot('js/ui.js'), 'function saveSheetScroll() {', 'Day 32 모달 스크롤 가드 유지');
    includes(readRoot('js/ads.js'), 'function heartSummary(', '하트 상태 한곳 관리 유지');
  });

  test('12-22 09시 버전: sw · app · push · 3D REV · 스타일 캐시 · TWA · README · 테스트 목록', function () {
    if (!hasNode) return;
    includes(readRoot('sw.js'), "var VERSION = 'bm-v1.231.0'", 'sw.js');
    includes(readRoot('app.js'), "version: 'v1.231.0'", 'app.js');
    includes(readRoot('js/push.js'), "version: 'v1.231.0'", 'push.js');
    includes(readRoot('js/racket3d.js'), "var REV = '1.231.0'", '3D 모듈');
    includes(readRoot('index.html'), 'styles.css?v=20261227-1', '스타일 캐시');
    eq((readRoot('index.html').match(/styles\.css\?v=/g) || []).length, 1, '스타일 캐시 한 곳만');
    var twa = JSON.parse(readRoot('twa-manifest.json'));
    eq(twa.appVersionName, '1.231.0', 'TWA 버전');
    eq(twa.appVersionCode, 228, 'TWA 버전 코드');
    eq(twa.appVersion, '1.231.0', 'TWA appVersion');
    includes(readRoot('README.md'), 'bm-v1.231.0', 'README');
    includes(readRoot('test/run.js'), "'test/ux1222-0900.test.js'", '테스트 목록');
    includes(readRoot('sw.js'), 'v=20261222-2', '서비스워커 이력');
    excludes(readRoot('sw.js'), "var VERSION = 'bm-v1.213.0'", '이전 버전 VERSION 없음');
  });

  test('12-22 09시 안전: 새 코드·문구에 실존 선수 이름과 시트 ID 가 없다', function () {
    if (!hasNode) return;
    var files = ['js/racketcustom.js', 'js/racket3d.js', 'js/views/letterfly.js', 'app.js', 'sw.js',
      'supabase/heart-rpc-v1.229-all.sql', 'android-wallpaper/WallpaperConfig.java',
      'android-wallpaper/v14/WallpaperConfig.java', 'android-wallpaper/WallpaperArt.java',
      'android-wallpaper/v14/WallpaperArt.java'];
    var names = ['김원호', '안세영', '서승재'];
    files.forEach(function (f) {
      var src = readRoot(f);
      names.forEach(function (n) { excludes(src, n, f + ' 에 ' + n); });
    });
    ['js/racketcustom.js', 'js/views/letterfly.js'].forEach(function (f) {
      var src = readRoot(f);
      excludes(src, 'script.google.com', f + ' 시트 주소 없음');
      excludes(src, 'AKfycb', f + ' 시트 배포 ID 없음');
    });
  });
})(typeof window !== 'undefined' ? window : globalThis);
