/* ============================================================
 * test/ux1223-0900.test.js — bm-v1.218.0 (2026-12-23 아침 · 09:00 정기 코드 수정)
 *
 *   이번 버전이 지키는 약속
 *     1) Day 34 코딩 팁 — 명암 대비(Color Contrast) · 테마 분리
 *        · 늘 어두운 3D 스튜디오(.rk3d)·선택창(.rkpick) 안 글자는 테마 변수 대신 고정 밝은 색.
 *        · 라이트 테마 --muted(#596b64) · --heart-ink(#b3284a) · .sc__notice(#8a5e00) 보정.
 *        · 편지지 종이 위 보조 글자(#6f5b37 · #6b5c47) · 수락 버튼 그라데이션(#237a58→#176647).
 *        · 기존 보정 .rkparts .rkmore #f2ffe0 와 기존 토큰 --warn #9a6a00 는 그대로 보존.
 *     2) 커스텀 라켓 새 그립 '크림슨 타월(crimson_towel)' — 딥 크림슨 #8e1e23 · 2❤ 레어 · weave towel.
 *        2D 미니 라켓(SVG)·공유/영상 카드(같은 drawRacket)·3D 쇼룸·폰 바탕화면 Java 두 벌 반영,
 *        파츠 102 + 바디 4 = 108품목(크림슨 타월 5종 세트 완성), supabase/heart-rpc-v1.226-all.sql 도 108품목과 1:1.
 *     3) 기존 105품목의 가격·속성·해금 로직은 그대로(코발트 타월·크림슨 윙 보존).
 *     4) 버전 동기화 (sw · app · push · 3D rev · 스타일 캐시 20261224-3 · TWA 1.226.0/214 · README · 테스트 목록)
 *     5) 안전 — 새 코드·문구에 실존 선수 이름과 시트 ID 가 없습니다.
 *
 *   실행: node test/run.js
 * ============================================================ */
(function (root) {
  'use strict';
  var BM = root.BM;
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

  /* =========================================================
   * 1. 새 그립 — 크림슨 타월(crimson_towel)
   * ========================================================= */
  test('12-23 09시 크림슨 타월: 딥 크림슨(#8e1e23) · 2❤ 레어 · 타월 결 · 그립 22번째', function () {
    var RC = BM.racketcustom;
    var list = RC.itemsOf('grip');
    eq(list.length, 23, '그립 23종');
    eq(list[list.length - 1].id, 'emerald_towel', '맨 끝은 bm-v1.226.0 에메랄드 타월');
    eq(list[list.length - 2].id, 'crimson_towel', '크림슨 타월은 그 앞(bm-v1.218.0)');
    eq(list[list.length - 3].id, 'cobalt_towel', '코발트 타월은 그 앞(기존 순서 그대로)');
    var it = RC.itemOf('grip', 'crimson_towel');
    ok(!!it, 'crimson_towel 실재');
    eq(it.name, '크림슨 타월', '이름');
    eq(it.color, '#8e1e23', '딥 크림슨');
    eq(it.heart, 2, '하트 2개');
    eq(it.rarity, 'rare', '레어');
    eq(it.weave, 'towel', '타월 결');
    includes(it.note || '', '크림슨', '특징 한 줄');
    eq(RC.priceOf('grip', 'crimson_towel'), 2, '가격 2❤');
    eq(RC.colorOf('grip', 'crimson_towel'), '#8e1e23', '대표색');
    eq(RC.isUnlocked(RC.blankCustom(), 'grip', 'crimson_towel'), false, '기본은 잠김');
    eq(RC.normalizeCustom({ grip: 'crimson_towel', unlocked: ['grip:crimson_towel'] }).grip, 'crimson_towel', '연 뒤에는 입을 수 있다');
    eq(RC.normalizeCustom({ grip: 'crimson_towel' }).grip, 'black', '안 열었으면 기본 그립으로');
    /* 기존 그립 보호 — 가격·속성 그대로 */
    eq(RC.itemOf('grip', 'cobalt_towel').color, '#2356b8', '코발트 타월 색 그대로');
    eq(RC.priceOf('grip', 'cobalt_towel'), 2, '코발트 타월 가격 그대로');
    eq(RC.priceOf('grip', 'mintcushion'), 2, '민트 쿠션 그대로');
    eq(RC.priceOf('grip', 'royalaurora'), 4, '로열 오로라 그대로');
    eq(RC.itemOf('grip', 'towel').weave, 'towel', '타월 베이지 결 그대로');
    eq(RC.itemOf('grip', 'crimson').name, '크림슨', '기존 크림슨 그립 이름 그대로');
    eq(RC.itemOf('grip', 'crimson').color, '#c9302c', '기존 크림슨 그립 색 그대로');
  });

  test('12-23 09시 크림슨 타월 2D: 미니 라켓(SVG)과 공유/영상 카드 캔버스가 같은 크림슨으로 그린다', function () {
    var RC = BM.racketcustom;
    var svg = RC.svg({ grip: 'crimson_towel', unlocked: ['grip:crimson_towel'] });
    includes(svg, '#8e1e23', 'SVG 크림슨');
    ok(svg.length > 0, 'SVG 가 그려진다');
    var cv = fakeCanvas();
    RC.drawRacket(cv, 200, 240, 320, { grip: 'crimson_towel', unlocked: ['grip:crimson_towel'] },
      { level: 'prime', rot: -0.4, alpha: 0.99, rim: true });
    var used = cv.used.map(function (v) { return String(v).toLowerCase(); });
    ok(used.indexOf('#8e1e23') >= 0, '캔버스 크림슨');
    eq(cv.globalAlpha, 0.99, '그리기 뒤 알파 복구');
  });

  test('12-23 09시 크림슨 타월 공유 카드 모델: 그립 이름·색이 크림슨 타월 #8e1e23 로 들어간다', function () {
    var RC = BM.racketcustom;
    var model = RC.cardModel({ me: { key: 'u1', nick: '승우',
      theme: { gear: { custom: { grip: 'crimson_towel', frame: 'crimson_carbon',
        unlocked: ['grip:crimson_towel', 'frame:crimson_carbon'] } } } } });
    var g = (model.parts || []).filter(function (p) { return p.slot === 'grip'; })[0] || {};
    eq(g.name, '크림슨 타월', '공유 카드 그립 이름');
    eq(String(g.color).toLowerCase(), '#8e1e23', '공유 카드 그립 색');
  });

  test('12-23 09시 크림슨 타월 바탕화면: 웹 config 와 Java 두 벌(팔레트·결·설정 목록)이 함께 안다', function () {
    var RC = BM.racketcustom;
    var W = BM.wallpaper;
    var me = { theme: { gear: { custom: RC.normalizeCustom({ grip: 'crimson_towel', unlocked: ['grip:crimson_towel'] }) } } };
    var cfg = W.configOf({ me: me }, 'spin');
    eq(cfg.grip, 'crimson_towel', '설정에 crimson_towel');
    eq(cfg.gripColor, '#8e1e23', '같은 크림슨 대표색');
    if (!hasNode) return;
    ['android-wallpaper/v14/WallpaperConfig.java', 'android-wallpaper/WallpaperConfig.java'].forEach(function (f) {
      var java = readRoot(f);
      includes(java, 'GRIPS.put("crimson_towel", 0xFF8E1E23);', f + ' 팔레트');
      includes(java, 'GRIP_WEAVE.put("crimson_towel", "towel");', f + ' 타월 결');
      includes(java, '{"crimson_towel", "크림슨 타월"}', f + ' 설정 목록');
      var at = java.indexOf('GRIP_PRESETS = {');
      var order = at >= 0 ? java.slice(at, java.indexOf('};', at)) : '';
      ok(order.length > 50, f + ' 그립 목록 블록');
      RC.itemsOf('grip').forEach(function (it) { includes(order, '"' + it.id + '"', f + ' 순서 ' + it.id); });
    });
  });

  test('12-23 09시 Java 시험 두 벌: 크림슨 타월 이름·대표색·타월 결 확인을 심어 두었다', function () {
    if (!hasNode) return;
    ['android-wallpaper/test/TestWallpaperConfig.java', 'android-wallpaper/v14/test/TestWallpaperConfig.java'].forEach(function (f) {
      var jt = readRoot(f);
      includes(jt, 'WallpaperConfig.nameOf("grip", "crimson_towel"), "크림슨 타월"', f + ' 이름 시험');
      includes(jt, '0xFF8E1E23, "크림슨 타월 대표색"', f + ' 대표색 시험');
      includes(jt, 'WallpaperConfig.weaveOf("crimson_towel"), "towel"', f + ' 타월 결 시험');
    });
    var sc = readRoot('android-wallpaper/test/TestRacketScene.java');
    includes(sc, 'check(total == 108,', '장면 시험 108품목');
    includes(sc, '"crimson_towel".equals(WallpaperConfig.parse(jsonWith("grip", "crimson_towel")).grip)', '장면 시험 그립 반영');
  });

  /* =========================================================
   * 2. 108품목 · 서버 가격표 1:1
   * ========================================================= */
  test('12-23 09시 108품목: 앱(파츠 102 + 바디 4)과 서버 가격표(heart-rpc-v1.226-all.sql)가 1:1', function () {
    if (!hasNode) return;
    var RC = BM.racketcustom;
    var parts = 0;
    Object.keys(RC.PARTS).forEach(function (s) { parts += RC.itemsOf(s).length; });
    eq(parts, 104, '파츠 102(모션 5 포함)');
    eq(parts + Object.keys(RC.BODIES).length, 108, '전체 108품목');
    var sql = readRoot('supabase/heart-rpc-v1.226-all.sql');
    includes(sql, 'heart-rpc-v1.226-all.sql — bm-v1.226.0', '파일 머리');
    includes(sql, '108품목', '품목 수');
    includes(sql, "when 'grip:crimson_towel' then 2", '서버 가격 2❤');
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
    eq(Object.keys(app).length, 108, '앱 108품목');
    eq(Object.keys(db).length, 108, '서버 108품목');
    Object.keys(app).forEach(function (k) { eq(db[k], app[k], k + ' 가격'); });
    Object.keys(db).forEach(function (k) { ok(app[k] != null, '서버에만 있는 품목 없음: ' + k); });
    /* 지난 파일은 그대로 남아 되돌리기 쉬움 */
    ok(readRoot('supabase/heart-rpc-v1.214-all.sql').indexOf('105품목') > 0, '지난 가격표(v1.214·105품목) 유지');
  });

  test('12-23 09시 3D 모듈(racket3d.js): 크림슨 타월도 타월 가지로 그린다(파츠 목록을 따로 두지 않음)', function () {
    if (!hasNode) return;
    var r3 = readRoot('js/racket3d.js');
    includes(r3, 'crimson_towel', '3D 모듈 주석에 크림슨 타월');
    includes(r3, "if (weave === 'towel') return towelTexture();", '타월 결 분기 유지');
    includes(r3, 'roughness: towel ? 0.96', '타월 거칠기 유지');
    excludes(r3, "'crimson_towel'", '파츠 id 를 3D 모듈에 하드코딩하지 않는다');
  });

  /* =========================================================
   * 3. Day 34 코딩 팁 — 명암 대비 · 테마 분리
   * ========================================================= */
  test('12-23 09시 Day 34: 늘 어두운 스튜디오(.rk3d)·선택창(.rkpick) 안 글자는 테마 변수 대신 고정 밝은 색', function () {
    if (!hasNode) return;
    var css = readRoot('styles.css');
    includes(css, 'background: rgba(255,255,255,0.055);', '.rkpart 고정 어두운 카드');
    includes(css, 'font: inherit; color: #f2f6f3; cursor: pointer;', '.rkpart 고정 밝은 글자');
    includes(css, '.rk3d__tab.is-on {\n  /* bm-v1.218.0 (Day 34)', '.rk3d__tab.is-on 고정 라임');
    includes(css, 'background: #c6f24e; border-color: #c6f24e; color: #08130a;', '.rk3d__tab.is-on 색');
    includes(css, 'color: #08130a; background: #c6f24e; padding: 2px 7px;', '.rkhead__now 고정 라임');
    includes(css, '.rkgroup.is-active .rkhead b { color: #c6f24e; }', '.rkhead b 고정 라임');
    includes(css, '.rkhead span { font-size: 10.8px; font-weight: 700; color: rgba(247,255,223,0.72); }', '.rkhead span 고정 밝은 색');
    includes(css, '.rkpick .rkfilter__c { border-color: rgba(255,255,255,0.16); color: rgba(247,255,223,0.82); }', '등급 거르기 칩 고정 색');
    includes(css, '.rkpart .rkpart__pv,\n.rkpart .rkpart__p,\n.rkpart .rkpart__d { color: rgba(247,255,223,0.74); }', '.rkpart 보조 글자 고정 색');
    includes(css, '.rkpart .rkpart__p.is-cost { color: #c6f24e; }', '.rkpart 가격 고정 라임');
    excludes(css, '.rkpart__p.is-cost { color: var(--accent); }', '밝은 테마 --accent 누수 제거');
  });

  test('12-23 09시 Day 34: 흐림(opacity)으로 4.5:1 아래로 내려가던 잠금·비밀 표시를 걷었다', function () {
    if (!hasNode) return;
    var css = readRoot('styles.css');
    excludes(css, '.rkset__row.is-secret { opacity: 0.7;', '비밀 줄 opacity 0.7 제거');
    excludes(css, '.rkset__c { grid-column: 1 / -1; font-style: normal; font-size: 9.8px; font-weight: 700; color: var(--muted); opacity: 0.82;', '도감 설명 opacity 0.82 제거');
    excludes(css, '.rkset__chip i { font-style: normal; opacity: 0.65; }', '칩 i opacity 0.65 제거');
    excludes(css, '.rkbody__chip.is-lock { opacity: 0.74; }', '바디 잠금 opacity 0.74 제거');
    excludes(css, '.rkpart.is-lock { opacity: 0.86; }', '파츠 잠금 opacity 0.86 제거');
    includes(css, '.rkbody__chip.is-lock { }', '잠금 표시는 🔒 로 유지');
    includes(css, '.rkpart__lock { position: absolute; top: 4px; right: 4px; font-size: 8px; }', '자물쇠 흐림 제거');
  });

  test('12-23 09시 Day 34: 라이트 테마 토큰 보정 — --muted #596b64 · --heart-ink #b3284a · 사쿠라 --muted #84506a', function () {
    if (!hasNode) return;
    var css = readRoot('styles.css');
    includes(css, '--muted: #596b64;', '라이트 muted 4.5:1 이상');
    excludes(css, '--muted: #74867e;', '기존 라이트 muted 없음');
    includes(css, '--heart-ink: #b3284a;', '라이트 하트 강조색');
    includes(css, '--heart-ink: #ff7a8c;', '다크 하트 강조색 유지');
    includes(css, '--muted: #84506a;', '사쿠라 muted');
    includes(css, '[data-theme="th_def"] .sc__notice,\n[data-theme="th_sakura"] .sc__notice { color: #8a5e00; }', '공유 카드 안내색');
    includes(css, '--warn: #9a6a00;', '기존 경고 토큰은 그대로 보존');
    includes(css, '.charge__n { margin-left: auto; font-size: 14px; font-weight: 800; color: var(--accent); }', '하트 적립 숫자');
    includes(css, '.spendrow__n { margin-left: 4px; font-size: 12.5px; font-weight: 800; color: var(--accent);', '소모처 숫자');
    includes(css, '.sc__guide i { font-style: normal; color: var(--muted); font-size: 11px; }', '공유 가이드 화살표 opacity 제거');
    includes(css, '.sc__design span {\n  font-size: 9.5px; font-weight: 600; color: var(--text-2);', '공유 카드 디자인 설명 text-2');
    includes(css, '.sc__shotxt small { font-size: 10.5px; font-weight: 600; color: var(--text-2);', '사진 넣기 설명 text-2');
  });

  test('12-23 09시 Day 34: 편지지 종이 위 보조 글자·수락 버튼·3D 랜리 줄 대비 보정, .rkmore 는 보존', function () {
    if (!hasNode) return;
    var css = readRoot('styles.css');
    includes(css, 'color: #6f5b37;', '편지지 보조 갈색 #6f5b37');
    includes(css, 'color: #6b5c47;', '편지지 비용 글자 #6b5c47');
    excludes(css, 'color: #9a835f;', '기존 #9a835f 없음');
    excludes(css, 'font-size: 11px; line-height: 1.45; color: #8b7c63;', '편지지 비용 기존 색 없음');
    excludes(css, '.lfly__note.is-empty { color: #8b7c63;', '빈 메모 기존 색 없음');
    includes(css, 'background: linear-gradient(180deg, #237a58, #176647);', '편지지 수락 버튼 그라데이션');
    includes(css, '.rkplay__sub { font-size: 11.5px; font-weight: 700; color: rgba(4,34,15,0.86);', '3D 랠리 보조 글자');
    includes(css, '.rkplay__car { flex: none; font-size: 20px; font-weight: 900; color: rgba(4,34,15,0.86); }', '3D 랠리 화살표');
    includes(css, '.rkparts .rkmore {', '기존 .rkmore 보존');
    includes(css, 'color: #f2ffe0;', '기존 .rkmore 밝은 대비 #f2ffe0 보존');
    includes(css, 'background: rgba(247, 255, 223, 0.12);', '기존 .rkmore 반투명 배경 보존');
    includes(css, '.rkhearts__ad {\n  margin: 0; font-size: 10.8px; font-weight: 900; color: var(--heart-ink);', '하트 안내 강조색');
    includes(css, '.rkset__hp { color: color-mix(in srgb, var(--heart-ink) 60%, var(--text-2)); }', '세트 남은 하트');
  });

  test('12-23 09시 Day 34: rkset 색 섞기는 흰색 고정 대신 var(--text) — 라이트 카드에서도 읽힌다', function () {
    if (!hasNode) return;
    var css = readRoot('styles.css');
    includes(css, 'color: color-mix(in srgb, var(--sc, #c6f24e) 70%, var(--text));', '세트 제목');
    includes(css, 'color: color-mix(in srgb, var(--sc, #c6f24e) 78%, var(--text));', '세트 태그·적용');
    includes(css, 'color: color-mix(in srgb, var(--sc, #c6f24e) 68%, var(--text));', 'is-got 칩');
    includes(css, 'color: color-mix(in srgb, var(--sc, #c6f24e) 62%, var(--text));', '도감 요약 b');
    includes(css, '[data-theme="th_def"] .rkset__tg,', '라이트 테마 세트 색 보정');
  });

  /* =========================================================
   * 4. 보존 · 버전 · 안전
   * ========================================================= */
  test('12-23 09시 보존: bm-v1.214.0 크림슨 윙 · bm-v1.192.0 코발트 타월 · bm-v1.199.0 코발트 크레스트가 그대로다', function () {
    var RC = BM.racketcustom;
    ['crimson_wing', 'crimson_crest', 'crimson_carbon', 'cobalt_towel', 'cobalt_wing', 'cobalt_crest',
      'cobalt_carbon', 'mintcushion', 'emerald_nano', 'forest'].forEach(function (id) {
      var hit = false;
      Object.keys(RC.PARTS).forEach(function (slot) { if (RC.itemOf(slot, id)) hit = true; });
      ok(hit, id + ' 파츠 유지');
    });
    eq(RC.itemOf('charm', 'crimson_wing').color, '#9e1f24', '크림슨 윙 색 그대로');
    eq(RC.priceOf('charm', 'crimson_wing'), 2, '크림슨 윙 가격 그대로');
    eq(Object.keys(RC.BODIES).length, 4, '바디 4종 그대로');
  });

  test('12-23 09시 버전: sw · app · push · 3D REV · 스타일 캐시 · TWA · README · 테스트 목록', function () {
    if (!hasNode) return;
    includes(readRoot('sw.js'), "var VERSION = 'bm-v1.226.0'", 'sw.js');
    includes(readRoot('app.js'), "version: 'v1.226.0'", 'app.js');
    includes(readRoot('js/push.js'), "version: 'v1.226.0'", 'push.js');
    includes(readRoot('js/racket3d.js'), "var REV = '1.226.0'", '3D 모듈');
    includes(readRoot('index.html'), 'styles.css?v=20261224-3', '스타일 캐시');
    eq((readRoot('index.html').match(/styles\.css\?v=/g) || []).length, 1, '스타일 캐시 한 곳만');
    var twa = JSON.parse(readRoot('twa-manifest.json'));
    eq(twa.appVersionName, '1.226.0', 'TWA 버전');
    eq(twa.appVersionCode, 223, 'TWA 버전 코드');
    eq(twa.appVersion, '1.226.0', 'TWA appVersion');
    includes(readRoot('README.md'), 'bm-v1.226.0', 'README');
    includes(readRoot('test/run.js'), "'test/ux1223-0900.test.js'", '테스트 목록');
    includes(readRoot('sw.js'), 'v=20261224-3', '서비스워커 파일 주석');
  });

  test('12-23 09시 안전: 새 코드·문구에 실존 선수 이름·시트 ID·토큰이 없다', function () {
    if (!hasNode) return;
    var files = ['js/racketcustom.js', 'js/racket3d.js', 'styles.css', 'supabase/heart-rpc-v1.226-all.sql'];
    files.forEach(function (f) {
      var src = readRoot(f);
      excludes(src, '김원호', f + ' 선수 이름 없음');
      excludes(src, '안세영', f + ' 선수 이름 없음');
      excludes(src, '서승재', f + ' 선수 이름 없음');
    });
    var sql = readRoot('supabase/heart-rpc-v1.226-all.sql');
    excludes(sql, 'script.google.com', '시트 URL 없음');
    excludes(sql, 'bearer ', '토큰 없음(소문자)');
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
