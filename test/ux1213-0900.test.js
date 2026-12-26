/* ============================================================
 * test/ux1213-0900.test.js — bm-v1.178.0 · 2026-12-13 오전 9시 정기 수정
 *
 *   ① 커스텀 라켓 — 신규 스텐실 `에메랄드 크레스트(emerald_crest)` 2❤ 레어
 *      · 짙은 에메랄드 방패 판 + 화이트 방패 테두리 + V자 날개 아크 두 겹
 *        (스텐실 10종 · 전체 98품목)
 *      · 2D 미니 라켓(SVG) · 3D 쇼룸 텍스처 · 3D 텍스처 없는 라켓 그림 · 공유 카드(캔버스)
 *        · 안드로이드 바탕화면(WallpaperConfig 팔레트·설정창 목록 10종, WallpaperArt 방패+날개)
 *      · 서버 가격표 supabase/heart-rpc-v1.196-all.sql(98품목)과 1:1
 *   ② Day 24(빈 상태 안내 & 행동 버튼)
 *      · 체육관 검색·필터 결과 0건 → 이유 한 줄 + [검색·필터 초기화](누르면 검색어·권역이 풀림)
 *      · 일지 '최근 기록' 0건 → [첫 일지 쓰기](입력 카드로 스크롤 + 첫 칸 커서)
 *      · 코치 빈 상태 두 곳(선수 기록·받은 피드백) → 이동 단추 1개
 *   ③ 버전 동기화 (sw · app · push · 3D rev · 스타일 캐시 · TWA · README · 테스트 목록)
 *
 *   실행: node test/run.js
 * ============================================================ */
(function (root) {
  'use strict';
  var BM = root.BM;
  var U = BM.util;
  var RC = BM.racketcustom;
  var t = BM.test, test = t.test, eq = t.eq, ok = t.ok, includes = t.includes, excludes = t.excludes;

  var hasNode = false;
  try { hasNode = typeof require === 'function' && typeof root.__REPO_ROOT__ === 'string'; } catch (e) { hasNode = false; }

  function readRoot(file) {
    var fs = require('fs'), path = require('path');
    return fs.readFileSync(path.join(root.__REPO_ROOT__, file), 'utf8');
  }

  /* 캔버스 흉내 — 실제 2D 페인터가 새 스텐실에서 예외 없이 그리는지 봅니다 */
  function mockCanvas() {
    var log = { fills: [], strokes: [], lines: 0, alphas: [], paths: 0 };
    function grad() { return { addColorStop: function () {} }; }
    var g = {
      fillStyle: '', strokeStyle: '', lineWidth: 1, font: '800 24px sans', textAlign: 'left',
      globalAlpha: 1, shadowColor: '', shadowBlur: 0, letterSpacing: '0px', lineCap: '', lineJoin: '',
      clearRect: function () {}, fillRect: function () {}, rect: function () {}, strokeRect: function () {},
      beginPath: function () { log.paths++; }, moveTo: function () {}, lineTo: function () { log.lines++; },
      closePath: function () {},
      arc: function () {}, arcTo: function () {}, ellipse: function () {},
      quadraticCurveTo: function () {}, bezierCurveTo: function () {},
      rotate: function () {}, translate: function () {}, scale: function () {},
      save: function () {}, restore: function () {}, clip: function () {},
      fill: function () { log.fills.push(g.fillStyle); log.alphas.push(g.globalAlpha); },
      stroke: function () { log.strokes.push(g.strokeStyle); },
      createLinearGradient: function () { return grad(); },
      createRadialGradient: function () { return grad(); },
      measureText: function (text) { return { width: String(text).length * 18 }; },
      fillText: function () {}, drawImage: function () {}
    };
    return { canvas: { width: 0, height: 0, getContext: function () { return g; } }, ctx: g, log: log };
  }

  function stateWith(custom) {
    var me = {
      key: BM.seed.ME, nick: '나래', level: 'C조', discipline: '복식', bio: '소개',
      region: '경기', club: '나래울', theme: { theme: 'th_night', avatar: '🦋', gear: { custom: custom } }
    };
    return {
      ready: true, mode: 'local', me: me, rows: [],
      data: BM.store.derive([], BM.seed.ME),
      drafts: { log: { date: U.ymd(), cond: null } },
      ui: { tab: 'my', matchFilter: { level: '전체', region: '전체', discipline: '전체' } },
      analysis: null, queue: [], locks: {}, syncState: 'idle', syncError: null, lastSync: '',
      stats: { writes: 0, blocked: 0, failed: 0 }
    };
  }

  /* =========================================================
   * 1. 신규 스텐실 — 에메랄드 크레스트
   * ========================================================= */

  test('v1.178 파츠: 에메랄드 크레스트(레어 ❤2 · 에메랄드 방패 + 화이트 V자 날개 아크)가 스텐실 10번째로 더해졌다', function () {
    var list = RC.itemsOf('stencil');
    eq(list.length, 13, '스텐실 13종');
    eq(list.map(function (it) { return it.id; }).join(','),
      'none,x,bolt,crown,shuttle,star,wing,feather,starcrown,emerald_crest,cobalt_crest,crimson_crest,violet_crest', '순서(기존 스텐실은 그대로, 새 스텐실은 맨 뒤)');
    var it = RC.itemOf('stencil', 'emerald_crest');
    ok(it, 'emerald_crest 파츠');
    eq(it.name, '에메랄드 크레스트', '이름');
    eq(it.heart, 2, '2하트(레어)');
    eq(RC.priceOf('stencil', 'emerald_crest'), 2, '가격표 2하트');
    eq(it.rarity, 'rare', '등급 레어');
    eq(it.color, '#1e7f5c', '에메랄드 방패 판');
    eq(it.color2, '#e9fff6', '화이트 테두리·날개');
    includes(it.note || '', '방패', '특징 한 줄');
    eq(RC.colorOf('stencil', 'emerald_crest'), '#1e7f5c', '대표색은 에메랄드');
    /* 기존 보호 — 여섯 칸 · 기존 스텐실 이름·가격 그대로 */
    eq(RC.SLOTS.join(','), 'frame,string,grip,stencil,charm,effect', '파츠 6칸 그대로');
    eq(RC.itemOf('stencil', 'feather').name, '깃털 아크', '깃털 아크 그대로');
    eq(RC.priceOf('stencil', 'feather'), 2, '깃털 아크 2하트 그대로');
    eq(RC.priceOf('stencil', 'starcrown'), 4, '스타 크라운 4하트 그대로');
    eq(RC.priceOf('stencil', 'wing'), 2, '스피드 윙 2하트 그대로');
    eq(RC.isUnlocked(RC.blankCustom(), 'stencil', 'emerald_crest'), false, '기본은 잠김');
    eq(RC.normalizeCustom({ stencil: 'emerald_crest', unlocked: ['stencil:emerald_crest'] }).stencil,
      'emerald_crest', '연 뒤에는 그대로');
    eq(RC.normalizeCustom({ stencil: '없는스텐실' }).stencil, 'none', '모르는 스텐실은 기본값으로');
    /* 좌표 한 벌 — 방패 판 7점 · V자 날개 아크 2겹 */
    ok(RC.EMERALD_CREST, 'EMERALD_CREST 공개');
    eq(RC.EMERALD_CREST.plate.length, 7, '방패 판 7점');
    eq(RC.EMERALD_CREST.wings.length, 2, 'V자 날개 아크 2겹');
    eq(RC.EMERALD_CREST.wings[0].p.length, 3, '날개 아크는 3점 꺾임(V자)');
  });

  test('v1.178 파츠: 앱 전체 98품목 (파츠 93 + 바디 4)', function () {
    var parts = 0;
    Object.keys(RC.PARTS).forEach(function (k) { parts += RC.PARTS[k].items.length; });
    eq(parts, 105, '파츠 94종(모션 5 포함)');
    eq(RC.MOTIONS.length, 5, '모션 5종 그대로');
    eq(parts + Object.keys(RC.BODIES).length, 109, '앱 99품목');
  });

  test('v1.178 2D: 미니 라켓(SVG)이 에메랄드 방패 판·화이트 테두리·V자 날개 아크를 그린다', function () {
    var svg = RC.svg({ stencil: 'emerald_crest', unlocked: ['stencil:emerald_crest'] });
    includes(svg, '1e7f5c', '에메랄드 방패 판');
    includes(svg, 'e9fff6', '화이트 테두리·날개');
    includes(svg, 'fill-opacity="0.86"', '판은 살짝 비치게 채운다');
    /* 방패 판 경로 — 위 평평 · 아래 꼭짓점 (정규화 좌표를 미니 크기로) */
    includes(svg, RC.crestPlateSvg({ cx: 32, cy: 27, wx: 19, wy: 22 }), '방패 판 경로');
    includes(svg, 'M23.64 16.00', '방패 왼쪽 위 꼭짓점');
    includes(svg, 'L32.00 38.44', '방패 아래 꼭짓점');
    /* V자 날개 아크 두 겹 */
    eq((svg.match(/e9fff6/g) || []).length >= 3, true, '테두리 + 날개 두 겹');
    var plain = RC.svg({ stencil: 'none' });
    ok(svg.length > plain.length, '스텐실이 더해진다');
    /* 기존 스텐실은 그대로 */
    includes(RC.svg({ stencil: 'feather', unlocked: ['stencil:feather'] }), 'c6f24e', '깃털 아크 그대로');
    includes(RC.svg({ stencil: 'starcrown', unlocked: ['stencil:starcrown'] }), 'M23.5 33.5', '스타 크라운 그대로');
    includes(RC.svg({ stencil: 'wing', unlocked: ['stencil:wing'] }), 'dfe7ef', '스피드 윙 그대로');
  });

  test('v1.178 공유 카드: 캔버스 라켓도 에메랄드 방패와 흰 V자 날개를 그린다 — 예외 없이', function () {
    var crest = mockCanvas();
    RC.drawRacket(crest.ctx, 200, 240, 320, { stencil: 'emerald_crest', unlocked: ['stencil:emerald_crest'] },
      { level: 'prime', rot: -0.4, alpha: 0.99, rim: true });
    var plain = mockCanvas();
    RC.drawRacket(plain.ctx, 200, 240, 320, { stencil: 'none' }, { level: 'prime', rot: -0.4, alpha: 0.99, rim: true });
    ok(crest.log.fills.length > plain.log.fills.length, '방패 판 면이 더 그려진다: ' + crest.log.fills.length + ' > ' + plain.log.fills.length);
    ok(crest.log.fills.indexOf('#1e7f5c') >= 0, '에메랄드 방패 판 면');
    ok(crest.log.strokes.indexOf('#e9fff6') >= 0, '화이트 테두리·날개 선');
    ok(crest.log.lines >= 8, '방패 판 + V자 날개 점들(선): ' + crest.log.lines);
    eq(crest.ctx.globalAlpha, 0.99, '그리기 뒤 알파 복구(넘긴 값 그대로)');
  });

  test('v1.178 3D: 쇼룸 텍스처가 방패 판 + 흰 V자 날개로 그리고, 두 색·같은 좌표를 받는다', function () {
    if (!hasNode) return;
    var r3 = readRoot('js/racket3d.js');
    includes(r3, "} else if (id === 'emerald_crest' || id === 'cobalt_crest' || id === 'crimson_crest' || id === 'violet_crest') {", '3D 스텐실 텍스처 가지');
    includes(r3, "var ecIt = REc && REc.itemOf ? REc.itemOf('stencil', id) : null;", '화이트 보조색을 파츠에서 읽는다');
    includes(r3, 'if (REc && REc.EMERALD_CREST) crest = REc.EMERALD_CREST;', '같은 좌표 한 벌을 쓴다');
    includes(r3, 'var ck3 = { cx: 128, cy: 128, wx: 112, wy: 120 };', '텍스처 크기로 키우는 자');
    includes(r3, 'g.globalAlpha = 0.86;', '판은 살짝 비치게');
    /* 3D 텍스처가 없는 환경의 라켓 그림 — 같은 방패·날개 */
    var rc = readRoot('js/racketcustom.js');
    includes(rc, 'var EMERALD_CREST = {', '좌표 한 벌');
    includes(rc, "} else if (id === 'emerald_crest' || id === 'cobalt_crest' || id === 'crimson_crest' || id === 'violet_crest') {", '소프트웨어 3D 스텐실 가지');
    includes(rc, 'function crestPt(p, k)', '좌표 변환 함수');
    /* 기존 3D 스텐실 가지는 그대로 */
    ["'x'", "'bolt'", "'crown'", "'star'", "'starcrown'", "'shuttle'", "'wing'", "'feather'"].forEach(function (id) {
      includes(r3, 'id === ' + id, '기존 3D 스텐실 ' + id);
    });
  });

  test('v1.178 바탕화면: 웹 설정 JSON 과 Java 파츠 표가 emerald_crest 를 함께 안다', function () {
    var W = BM.wallpaper;
    var cfg = W.configOf(stateWith(RC.normalizeCustom({ stencil: 'emerald_crest', unlocked: ['stencil:emerald_crest'] })), 'spin');
    eq(cfg.stencil, 'emerald_crest', '설정에 emerald_crest');
    eq(cfg.stencilColor, '#1e7f5c', '같은 에메랄드 대표색');
    if (!hasNode) return;
    var java = readRoot('android-wallpaper/v14/WallpaperConfig.java');
    includes(java, 'STENCILS.put("emerald_crest", 0xFF1E7F5C);', 'Java 팔레트');
    includes(java, '{"emerald_crest", "에메랄드 크레스트"}', 'Java 설정창 목록');
    var art = readRoot('android-wallpaper/v14/WallpaperArt.java');
    includes(art, '"emerald_crest".equals(st)', 'Java 그림 가지');
    includes(art, 'int col = k.stencilColor == 0 ? 0xFFF2C14E : k.stencilColor;', '그림도 대표색을 쓴다');
    includes(art, 'withAlpha(crestLight, 245)', '밝은 테두리·날개 색');
    includes(art, 'float[][] wings = {', 'V자 날개 좌표');
    var jt = readRoot('android-wallpaper/v14/test/TestWallpaperConfig.java');
    includes(jt, 'WallpaperConfig.STENCIL_PRESETS.length == 13', 'Java 시험도 10종');
    includes(jt, 'WallpaperConfig.parse("{\\"stencil\\":\\"emerald_crest\\"}").stencilColor, 0xFF1E7F5C', 'Java 시험 팔레트');
    /* 웹과 Java 목록 순서가 같아야 같은 자리에서 찾습니다 */
    var at = java.indexOf('STENCIL_PRESETS = {');
    var javaOrder = at >= 0 ? java.slice(at, java.indexOf('};', at)) : '';
    ok(javaOrder.length > 50, 'Java 스텐실 목록 블록');
    RC.itemsOf('stencil').forEach(function (it) {
      includes(javaOrder, '"' + it.id + '"', 'Java 순서 ' + it.id);
    });
  });

  test('v1.178 SQL: heart-rpc-v1.196-all.sql 이 앱 가격표 98품목과 1:1', function () {
    if (!hasNode) return;
    var sql = readRoot('supabase/heart-rpc-v1.229-all.sql');
    includes(sql, 'heart-rpc-v1.229-all.sql — bm-v1.229.0', '파일 머리');
    includes(sql, '109품목', '품목 수');
    includes(sql, 'bm_racket_price', '가격표 함수');
    includes(sql, 'heart_balance', '잔액 함수 포함');
    includes(sql, 'grant execute on function public.heart_balance', '권한');
    excludes(sql, 'drop table', '표를 지우지 않는다');
    includes(sql, "when 'stencil:emerald_crest' then 2", 'SQL 에메랄드 크레스트 2❤');
    includes(sql, "when 'stencil:feather' then 2", '지난 스텐실 가격 그대로');
    includes(sql, "when 'charm:wing_tag' then 2", '에메랄드 윙 참 가격 그대로');
    eq((sql.match(/\$\$/g) || []).length % 2, 0, '$$ 짝이 맞는다');
    /* 실존 선수 이름·시트 ID 같은 민감값이 공개 SQL 에 없다 */
    ['김원호', '안세영', '서승재'].forEach(function (n) { excludes(sql, n, n + ' 없음'); });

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
    eq(Object.keys(app).length, 109, '앱 99품목');
    eq(Object.keys(db).length, 109, '서버 98품목');
    Object.keys(app).forEach(function (key) { eq(db[key], app[key], key + ' 가격'); });
    Object.keys(db).forEach(function (key) { ok(app[key] != null, '서버에만 있는 품목 없음: ' + key); });
    /* 지난 파일은 그대로 — 되돌리기 쉽게 남겨 둡니다 */
    ok(readRoot('supabase/heart-rpc-v1.174-all.sql').indexOf('bm_racket_price') > 0, '지난 가격표 파일 유지');
  });

  /* =========================================================
   * 2. Day 24 — 빈 상태 안내 & 행동 버튼
   * ========================================================= */

  test('v1.178 체육관: 검색 결과 0건이면 이유 한 줄 + [검색·필터 초기화] 단추가 선다', function () {
    var G = BM.gyms;
    try { G.resetFavorites('demo_me'); } catch (e) { /* 무시 */ }
    var html = BM.views.gyms.render({ scope: 'demo_me', query: '없는체육관zzz', radiusAll: true });
    includes(html, '검색 결과가 없어요', '이유 한 줄');
    includes(html, '없는체육관zzz', '무엇으로 찾았는지 함께');
    includes(html, 'data-gym-reset="1"', '초기화 단추');
    includes(html, '검색·필터 초기화', '단추 글자');
    excludes(html, 'data-gym-card=', '카드 없음');
    /* 권역 때문에 비었을 때도 같은 안내와 단추 */
    var byRegion = BM.views.gyms.render({ scope: 'demo_me', region: '제주', query: '서울한강', radiusAll: true });
    includes(byRegion, 'data-gym-reset="1"', '권역+검색도 초기화 단추');
    /* 즐겨찾기만 보기에서 비었을 때는 예전 그대로 [전체 체육관 보기] */
    var fav = BM.views.gyms.render({ scope: 'demo_me', onlyFav: true });
    includes(fav, '즐겨찾기한 체육관이 없어요', '즐겨찾기 빈 안내 그대로');
    includes(fav, 'data-gym-filter="all"', '전체 체육관 보기 그대로');
    excludes(fav, 'data-gym-reset="1"', '즐겨찾기 빈 화면에는 초기화 단추 없음');
    /* 단추를 실제로 눌렀을 때 — 검색어·권역이 함께 풀린다 (bm-v1.186.0 — 지우기는 clearSearchFilters 한 곳) */
    if (!hasNode) return;
    var src = readRoot('js/views/gyms.js');
    includes(src, "if (ev.target.closest('[data-gym-reset]')) {", '클릭 처리');
    includes(src, 'clearSearchFilters(model);', '검색어·권역·체육관을 함께 풀기');
    includes(src, "UI.toast('검색·필터를 풀었어요');", '풀었다는 안내');
  });

  test('v1.178 체육관: 초기화 뒤에는 목록이 다시 나온다 (filter/render 로 확인)', function () {
    var G = BM.gyms;
    var all = G.filter(G.all(), { onlyFav: false, favorites: [], query: '없는체육관zzz', region: 'all' });
    eq(all.length, 0, '없는 이름으로는 0곳');
    var back = G.filter(G.all(), { onlyFav: false, favorites: [], query: '', region: 'all' });
    eq(back.length, G.count(), '풀면 전국 목록 그대로');
    ok(G.count() > 0, '체육관 목록이 있다');
  });

  test('v1.178 일지: 최근 기록 0건이면 [첫 일지 쓰기] 단추가 서고, 누르면 입력 카드로 스크롤·커서', function () {
    var state = stateWith(RC.blankCustom());
    state.rows = [];
    state.data = BM.store.derive([], BM.seed.ME);
    state.ui.tab = 'log';
    var html = BM.views.log.render(state);
    includes(html, '아직 기록이 없어요', '이유 한 줄 그대로');
    includes(html, 'data-act="log-start"', '첫 일지 쓰기 단추');
    includes(html, '첫 일지 쓰기', '단추 글자');
    /* 기록이 있으면 단추는 없다 */
    var withRec = stateWith(RC.blankCustom());
    withRec.rows = BM.fixtures.demo();
    withRec.data = BM.store.derive(BM.fixtures.demo(), BM.seed.ME);
    withRec.ui.tab = 'log';
    var html2 = BM.views.log.render(withRec);
    ok((withRec.data.records || []).length > 0, '기록이 있는 상태');
    excludes(html2, 'data-act="log-start"', '기록이 있으면 단추 없음');
    if (!hasNode) return;
    var src = readRoot('js/views/log.js');
    includes(src, 'function recentEmptyHtml() {', '빈 상태 한 곳에서 만든다');
    includes(src, "if (ev.target.closest('[data-act=\"log-start\"]')) {", '클릭 처리');
    includes(src, 'var started = jumpToLogForm(root);', '입력 카드로 스크롤');
    includes(src, "form.querySelector('[data-field=\"minutes\"]')", '첫 칸으로 커서');
    includes(src, 'first.focus({ preventScroll: true })', '스크롤은 부드럽게 한 번만');
    /* 두 자리(처음 그리기·부분 갱신) 모두 같은 빈 상태를 쓴다 */
    eq((src.match(/recentEmptyHtml\(\)/g) || []).length >= 3, true, '두 자리 모두 같은 빈 상태');
  });

  test('v1.178 코치: 빈 상태 두 곳에 다음 행동 단추가 붙는다 (선수 기록·받은 피드백)', function () {
    if (!hasNode) return;
    var src = readRoot('js/views/coach.js');
    includes(src, "'선수 기록이 아직 없어요'", '선수 기록 빈 안내');
    includes(src, "'받은 피드백이 아직 없어요'", '받은 피드백 빈 안내');
    includes(src, 'data-act="go-log">\' + UI.icon(\'log\') + \'내 일지 먼저 남기기', '선수 기록 빈 상태 단추');
    includes(src, 'data-act="go-log">\' + UI.icon(\'log\') + \'오늘 일지 남기기', '받은 피드백 빈 상태 단추');
    includes(src, 'if (ev.target.closest(\'[data-act="go-log"]\')) {', '단추가 실제로 움직인다');
    /* 기존 빈 상태(멘토 신청)는 그대로 — 관리자에게는 다음 행동이 없습니다 */
    includes(src, "'도착한 멘토 신청이 없어요'", '멘토 신청 빈 안내 그대로');
    /* 44px 터치 — 빈 상태 단추는 공통 btn--sm + mt8 규칙 */
    var css = readRoot('styles.css');
    includes(css, '.empty__acts {', '빈 상태 단추 묶음 스타일');
  });

  /* =================================────────────────────────
   * 3. 버전 · 보호
   * ========================================================= */

  test('v1.178 버전: sw · app · push · 3D rev · 스타일 캐시 · TWA · README · 테스트 목록', function () {
    if (!hasNode) return;
    includes(readRoot('sw.js'), "var VERSION = 'bm-v1.231.0'", 'sw 버전');
    includes(readRoot('app.js'), "version: 'v1.231.0'", 'app 버전');
    includes(readRoot('js/push.js'), "version: 'v1.231.0'", 'push 버전');
    includes(readRoot('js/racket3d.js'), "var REV = '1.231.0'", '3D rev');
    includes(readRoot('index.html'), 'styles.css?v=20261227-1', '스타일 캐시 키');
    var twa = JSON.parse(readRoot('twa-manifest.json'));
    eq(twa.appVersionName, '1.231.0', 'TWA 이름');
    eq(twa.appVersionCode, 228, 'TWA 코드');
    includes(readRoot('README.md'), 'bm-v1.189.0', 'README 변경 이력');
    includes(readRoot('test/run.js'), 'test/ux1213-0900.test.js', '테스트 목록');
  });

  test('v1.178 보호: 새 코드·문구에 실존 선수 이름이 없다', function () {
    if (!hasNode) return;
    ['js/racketcustom.js', 'js/racket3d.js', 'js/views/gyms.js', 'js/views/log.js', 'js/views/coach.js',
      'android-wallpaper/v14/WallpaperConfig.java', 'android-wallpaper/v14/WallpaperArt.java',
      'android-wallpaper/v14/test/TestWallpaperConfig.java', 'supabase/heart-rpc-v1.196-all.sql'].forEach(function (f) {
      var src = readRoot(f);
      ['김원호', '안세영', '서승재'].forEach(function (n) { excludes(src, n, f + ' 에 ' + n + ' 없음'); });
    });
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
