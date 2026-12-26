/* ============================================================
 * test/ux1226-0900.test.js — bm-v1.231.0 (2026-12-27 01:40 아침 · 09:00 정기 코드 수정)
 *
 *   이번 버전이 지키는 약속
 *     1) Day 37 코딩 팁 — 비간섭 토스트(Non-blocking Toast · pointer-events)
 *        · styles.css: .toast.has-act 는 pointer-events: none, .toast__msg 도 none,
 *          내부 [되돌리기] 단추(.toast .toast__act)만 pointer-events: auto (44×44 터치 영역 유지).
 *        · js/ui.js toastLift: 하단 고정 막대(.submit-wrap.savebar · .sc__savebar · .deco__savebar ·
 *          .sb__tools · .sb__foot · .dm__composer · .chat__input)와 겹치면 그 막대 위로 토스트를 띄운다.
 *        · toastClear 는 인라인 bottom 까지 비운다.
 *     2) 커스텀 라켓 새 스텐실 '바이올렛 크레스트(violet_crest)' — #4a3aa8 · #ede8ff · 2❤ 레어.
 *        2D 미니 라켓(SVG)·공유/영상 카드(캔버스)·3D 쇼룸(크레스트 가지)·폰 바탕화면 Java 두 벌 반영,
 *        파츠 105 + 바디 4 = 109품목, supabase/heart-rpc-v1.229-all.sql 도 109품목과 1:1(stencil:violet_crest 2❤).
 *     3) Day 36 중복 방지 가드 유지 — 109품목 고유 ID 중복 0건 · 의도치 않은 이름 중복 0건 · SQL 109:109.
 *     4) 보존 — bm-v1.228.0 AI 2종(PLANTAR_FASCIA_LOAD · DOUBLES_ROTATION_SHIFT) · bm-v1.227.0 소리 상향 ·
 *        bm-v1.226.0 emerald_towel · Day 34 명암 대비 · PART_DUP 별칭.
 *     5) 버전 동기화 (sw bm-v1.231.0 · app/push v1.231.0 · 3D REV 1.231.0 · styles.css?v=20261227-1 ·
 *        TWA 1.231.0/226 · README · 테스트 목록 · verify-v1229.py)
 *     6) 안전 — 새 코드·문구에 실존 선수 이름과 시트 ID 가 없습니다.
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

  function catalogKeys(RC) {
    var out = [];
    Object.keys(RC.PARTS).forEach(function (slot) {
      RC.itemsOf(slot).forEach(function (it) { out.push({ key: slot + ':' + it.id, slot: slot, it: it }); });
    });
    Object.keys(RC.BODIES).forEach(function (id) { out.push({ key: 'body:' + id, slot: 'body', it: RC.BODIES[id] }); });
    return out;
  }

  /* =========================================================
   * 1. Day 36 중복 방지 가드 유지 — 109품목
   * ========================================================= */
  test('12-26 09시 Day 36 가드: 카탈로그 109품목(파츠 105 + 바디 4) 고유 ID 중복 0건 · 바이올렛 크레스트 포함', function () {
    var RC = BM.racketcustom;
    var cats = catalogKeys(RC);
    eq(cats.length, 109, '전체 109품목');
    var parts = 0;
    Object.keys(RC.PARTS).forEach(function (s) { parts += RC.itemsOf(s).length; });
    eq(parts, 105, '파츠 105(모션 5 포함)');
    eq(Object.keys(RC.BODIES).length, 4, '바디 4');
    var seen = {}, dup = [];
    cats.forEach(function (c) {
      if (seen[c.key]) dup.push(c.key);
      seen[c.key] = 1;
      ok(/^[a-z0-9_]+$/.test(String(c.it.id)), '영문 고유 ID 형식: ' + c.key);
    });
    eq(dup.length, 0, '고유 ID 중복 0건: ' + dup.join(', '));
    eq(seen['stencil:violet_crest'], 1, 'stencil:violet_crest 가 카탈로그에 한 번 있다');
    eq(seen['stencil:crimson_crest'], 1, '기존 크림슨 크레스트 보존');
  });

  test('12-26 09시 Day 36 가드: 의도치 않은 표시 이름 중복 0건 (허용 별칭 emerald_wing→wing_tag 한 쌍만)', function () {
    var RC = BM.racketcustom;
    var raw = {}, dupRaw = [];
    Object.keys(RC.PARTS).forEach(function (slot) {
      RC.itemsOf(slot).forEach(function (it) {
        var k = slot + '|' + it.name;
        if (raw[k]) dupRaw.push(slot + ':' + raw[k] + ' ↔ ' + it.id + ' (' + it.name + ')');
        else raw[k] = it.id;
      });
    });
    eq(dupRaw.join(','), 'charm:wing_tag ↔ emerald_wing (에메랄드 윙)', '이름 중복은 허용 별칭 한 쌍뿐');
    var dupVis = [];
    Object.keys(RC.PARTS).forEach(function (slot) {
      var seen = {};
      RC.visibleItems(slot).forEach(function (it) { if (seen[it.name]) dupVis.push(slot + ':' + it.name); seen[it.name] = 1; });
    });
    eq(dupVis.length, 0, '화면 카탈로그 이름 중복 0건');
    eq(RC.itemsOf('stencil').filter(function (i) { return i.name === '바이올렛 크레스트'; }).length, 1, '바이올렛 크레스트 이름 한 번');
  });

  test('12-26 09시 SQL: heart-rpc-v1.229-all.sql 109:109 일치 · stencil:violet_crest 2❤', function () {
    if (!hasNode) return;
    var RC = BM.racketcustom;
    var sql = readRoot('supabase/heart-rpc-v1.229-all.sql');
    includes(sql, 'heart-rpc-v1.229-all.sql — bm-v1.229.0', '파일 머리');
    includes(sql, '109품목', '109품목 표기');
    includes(sql, "when 'stencil:violet_crest' then 2", 'stencil:violet_crest 2❤');
    includes(sql, "when 'stencil:crimson_crest' then 2", '크림슨 크레스트 가격 보존');
    includes(sql, "when 'grip:emerald_towel' then 2", '에메랄드 타월 가격 보존');
    includes(sql, 'bm_racket_price', '가격표 함수');
    includes(sql, 'heart_balance', '잔액 함수');
    excludes(sql, 'drop table', '표를 지우지 않는다');
    eq((sql.match(/\$\$/g) || []).length % 2, 0, '$$ 짝');
    var app = {};
    Object.keys(RC.PARTS).forEach(function (slot) {
      RC.itemsOf(slot).forEach(function (i) { app[slot + ':' + i.id] = i.heart == null ? 0 : i.heart; });
    });
    Object.keys(RC.BODIES).forEach(function (id) { app['body:' + id] = RC.BODIES[id].heart == null ? 0 : RC.BODIES[id].heart; });
    var db = {}, lines = sql.match(/when '([^']+)'\s+then (\d+)/g) || [];
    lines.forEach(function (line) { var m = line.match(/when '([^']+)'\s+then (\d+)/); db[m[1]] = Number(m[2]); });
    eq(Object.keys(app).length, 109, '앱 109품목');
    eq(Object.keys(db).length, 109, '서버 109품목');
    eq(lines.length, 109, 'SQL when 줄 109개');
    var missing = [], extra = [], diff = [];
    Object.keys(app).forEach(function (k) { if (db[k] == null) missing.push(k); else if (db[k] !== app[k]) diff.push(k); });
    Object.keys(db).forEach(function (k) { if (app[k] == null) extra.push(k); });
    eq(missing.join(','), '', '빠진 품목 없음');
    eq(extra.join(','), '', '남는 품목 없음');
    eq(diff.join(','), '', '하트 차이 없음');
    eq(db['stencil:violet_crest'], 2, '서버 가격 2❤');
    ok(readRoot('supabase/heart-rpc-v1.226-all.sql').indexOf('108품목') > 0, '지난 가격표(v1.226·108품목) 유지');
  });

  /* =========================================================
   * 2. 새 스텐실 — 바이올렛 크레스트(violet_crest) · 109품목
   * ========================================================= */
  test('12-26 09시 바이올렛 크레스트: 스텐실 13번째(맨 끝) · #4a3aa8 · #ede8ff · 2❤ 레어', function () {
    var RC = BM.racketcustom;
    var list = RC.itemsOf('stencil');
    eq(list.length, 13, '스텐실 13종');
    var it = list[list.length - 1];
    eq(it.id, 'violet_crest', '맨 끝은 bm-v1.231.0 바이올렛 크레스트');
    eq(list[list.length - 2].id, 'crimson_crest', '그 앞은 크림슨 크레스트');
    eq(list[list.length - 3].id, 'cobalt_crest', '그 앞은 코발트 크레스트');
    eq(list[list.length - 4].id, 'emerald_crest', '그 앞은 에메랄드 크레스트');
    eq(it.name, '바이올렛 크레스트', '이름');
    eq(it.color, '#4a3aa8', '바이올렛 방패');
    eq(it.color2, '#ede8ff', '연보라 실버');
    eq(it.heart, 2, '2❤');
    eq(it.rarity, 'rare', '레어');
    eq(it.note, '바이올렛 방패에 연보라 실버 V자 날개 아크', '특징 한 줄');
    eq(RC.priceOf('stencil', 'violet_crest'), 2, 'priceOf 2');
    eq(RC.heartCostOf('stencil', 'violet_crest'), 2, 'heartCostOf 2');
    eq(RC.colorOf('stencil', 'violet_crest'), '#4a3aa8', 'colorOf');
    eq(RC.isUnlocked(RC.blankCustom(), 'stencil', 'violet_crest'), false, '처음엔 잠김');
    eq(RC.normalizeCustom({ stencil: 'violet_crest' }).stencil, 'none', '안 열었으면 기본');
    eq(RC.normalizeCustom({ stencil: 'violet_crest', unlocked: ['stencil:violet_crest'] }).stencil, 'violet_crest', '연 뒤에는 장착');
    /* 기존 108품목 보호 */
    eq(RC.itemOf('stencil', 'crimson_crest').color, '#9e1f24', '크림슨 크레스트 색 그대로');
    eq(RC.itemOf('stencil', 'cobalt_crest').color, '#1e4fa3', '코발트 크레스트 색 그대로');
    eq(RC.itemOf('stencil', 'emerald_crest').color, '#1e7f5c', '에메랄드 크레스트 색 그대로');
    eq(RC.itemOf('frame', 'violet').color, '#4a3aa8', '미드나잇 바이올렛 프레임과 같은 바이올렛');
    eq(RC.itemOf('grip', 'emerald_towel').color, '#17684a', '에메랄드 타월 그대로');
  });

  test('12-26 09시 바이올렛 크레스트: 2D SVG·공유 카드 캔버스가 방패 판·테두리·V자 날개를 바이올렛·연보라 실버로 그린다', function () {
    var RC = BM.racketcustom;
    var svg = RC.svg({ stencil: 'violet_crest', unlocked: ['stencil:violet_crest'] });
    var plain = RC.svg({ stencil: 'none' });
    ok(svg.length > plain.length, '스텐실이 더해진다');
    includes(svg, '#4a3aa8', '방패 판 바이올렛');
    includes(svg, '#ede8ff', '연보라 실버 테두리·날개');
    excludes(svg, '#9e1f24', '크림슨 색을 쓰지 않는다');
    excludes(svg, '#1e4fa3', '코발트 색을 쓰지 않는다');
    excludes(svg, '#1e7f5c', '에메랄드 색을 쓰지 않는다');
    ok(svg.indexOf('0.86') >= 0, '방패 판은 살짝 비치는 알파 0.86');
    var cv = fakeCanvas();
    RC.drawRacket(cv, 160, 210, 300, { stencil: 'violet_crest', unlocked: ['stencil:violet_crest'] }, {});
    var used = cv.used.map(function (v) { return String(v).toLowerCase(); });
    ok(used.some(function (v) { return v.indexOf('#4a3aa8') >= 0 || /rgb\(74,\s*58,\s*168\)/i.test(v); }), '캔버스 바이올렛 채움');
    ok(used.some(function (v) { return v.indexOf('#ede8ff') >= 0 || /rgb\(237,\s*232,\s*255\)/i.test(v); }), '캔버스 연보라 실버 선');
    eq(used.filter(function (v) { return v.indexOf('#9e1f24') >= 0; }).length, 0, '캔버스 크림슨 색 없음');
    /* 공유 카드 · 영상 카드 모델이 같은 파츠 정의를 읽는다 */
    var me = { key: 'u1', nick: '승우',
      theme: { gear: { custom: { stencil: 'violet_crest', unlocked: ['stencil:violet_crest'] } } } };
    var model = RC.cardModel({ me: me });
    var st = (model.parts || []).filter(function (p) { return p.slot === 'stencil'; })[0] || {};
    eq(st.name, '바이올렛 크레스트', '공유 카드 스텐실 이름');
    eq(String(st.color).toLowerCase(), '#4a3aa8', '공유 카드 스텐실 색');
    var cfg = BM.wallpaper.configOf({ me: me }, 'spin');
    eq(cfg.stencil, 'violet_crest', '웹 바탕화면 설정 stencil');
    eq(String(cfg.stencilColor).toLowerCase(), '#4a3aa8', '웹 바탕화면 설정 대표색');
    if (!hasNode) return;
    excludes(readRoot('js/sharecard.js'), "'violet_crest'", 'sharecard 하드코딩 없음(파츠 정의를 그대로 읽는다)');
    excludes(readRoot('js/sharevideo.js'), "'violet_crest'", 'sharevideo 하드코딩 없음(파츠 정의를 그대로 읽는다)');
  });

  test('12-26 09시 바이올렛 크레스트: 2D(SVG·캔버스·소프트웨어 3D)·3D 쇼룸이 같은 방패 좌표 가지로 바이올렛을 그린다', function () {
    if (!hasNode) return;
    var rc = readRoot('js/racketcustom.js');
    var r3 = readRoot('js/racket3d.js');
    eq((rc.match(/id === 'emerald_crest' \|\| id === 'cobalt_crest' \|\| id === 'crimson_crest' \|\| id === 'violet_crest'/g) || []).length, 2,
      'racketcustom 두 곳(SVG·소프트웨어 3D)이 같은 id 가지');
    eq((rc.match(/st === 'emerald_crest' \|\| st === 'cobalt_crest' \|\| st === 'crimson_crest' \|\| st === 'violet_crest'/g) || []).length, 1,
      'racketcustom 캔버스 st 가지');
    includes(rc, "} else if (id === 'emerald_crest' || id === 'cobalt_crest' || id === 'crimson_crest' || id === 'violet_crest') {", 'SVG 가지');
    includes(r3, "id === 'emerald_crest' || id === 'cobalt_crest' || id === 'crimson_crest' || id === 'violet_crest'", '3D 쇼룸 텍스처 가지');
    includes(rc, 'EMERALD_CREST', '같은 방패 좌표 재사용');
    includes(r3, 'EMERALD_CREST', '3D 도 같은 방패 좌표');
    includes(rc, "color: '#4a3aa8', color2: '#ede8ff', heart: 2, rarity: 'rare'", '파츠 정의 두 색');
    includes(rc, '바이올렛 크레스트', '파츠 주석');
    includes(r3, '바이올렛 크레스트', '3D 주석');
    includes(r3, "var REV = '1.231.0'", '3D 모듈 버전');
  });

  test('12-26 09시 바이올렛 크레스트: Java 두 벌(WallpaperConfig·WallpaperArt) 팔레트·설정 목록·그리기·시험이 1:1', function () {
    if (!hasNode) return;
    ['android-wallpaper/WallpaperConfig.java', 'android-wallpaper/v14/WallpaperConfig.java'].forEach(function (f) {
      var java = readRoot(f);
      includes(java, 'STENCILS.put("violet_crest", 0xFF4A3AA8);', f + ' 팔레트');
      includes(java, '{"violet_crest", "바이올렛 크레스트"}', f + ' 설정 목록');
      includes(java, '/* 스텐실 13종 (none 은 색 없음) */', f + ' 스텐실 13종 주석');
      includes(java, 'STENCILS.put("crimson_crest", 0xFF9E1F24);', f + ' 기존 크림슨 크레스트 보존');
      includes(java, '/* bm-v1.229.0 — 바이올렛 크레스트', f + ' 버전 주석');
    });
    ['android-wallpaper/WallpaperArt.java', 'android-wallpaper/v14/WallpaperArt.java'].forEach(function (f) {
      var art = readRoot(f);
      includes(art, '"violet_crest".equals(st)', f + ' 그리기 가지');
      includes(art, 'if ("violet_crest".equals(st)) crestLight = 0xFFEDE8FF;', f + ' 연보라 실버 밝은 선');
      includes(art, '"cobalt_crest".equals(st) ? 0xFFE8F3FF : 0xFFE9FFF6', f + ' 코발트·에메랄드 색 유지');
      includes(art, '0xFFFFE4E6', f + ' 크림슨 밝은 선 유지');
    });
    ['android-wallpaper/test/TestWallpaperConfig.java', 'android-wallpaper/v14/test/TestWallpaperConfig.java'].forEach(function (f) {
      var jt = readRoot(f);
      includes(jt, 'WallpaperConfig.STENCIL_PRESETS.length == 13', f + ' 스텐실 13종');
      includes(jt, 'eqS(WallpaperConfig.nameOf("stencil", "violet_crest"), "바이올렛 크레스트"', f + ' 이름');
      includes(jt, '0xFF4A3AA8, "바이올렛 크레스트 대표색"', f + ' 대표색');
    });
    var sc = readRoot('android-wallpaper/test/TestRacketScene.java');
    includes(sc, 'check(total == 109,', '장면 시험 109품목');
    includes(sc, '"violet_crest".equals(WallpaperConfig.parse(jsonWith("stencil", "violet_crest")).stencil)', '장면 시험 스텐실 반영');
    includes(sc, '0xFF4A3AA8', '장면 시험 대표색');
  });

  /* =========================================================
   * 3. Day 37 — 비간섭 토스트(Non-blocking Toast · pointer-events)
   * ========================================================= */
  test('12-26 09시 Day 37: 토스트 상자·글자 칸은 pointer-events: none, [되돌리기] 단추만 auto', function () {
    if (!hasNode) return;
    var css = readRoot('styles.css');
    includes(css, '.toast.has-act { pointer-events: none; }', 'has-act 도 클릭 통과');
    excludes(css, '.toast.has-act { pointer-events: auto; }', '예전 has-act 전체 auto 규칙 없음');
    includes(css, '.toast .toast__msg { min-width: 0; flex: 1 1 auto; text-align: center; padding: 0 1px; pointer-events: none; }',
      '글자 칸 통과');
    var actBlock = css.slice(css.indexOf('.toast .toast__act {'), css.indexOf('.toast .toast__act:active'));
    includes(actBlock, 'pointer-events: auto;', '내부 단추만 누를 수 있음');
    includes(actBlock, 'min-height: 44px; min-width: 44px;', '44px 터치 영역 유지');
    /* 기본 .toast 규칙도 여전히 none */
    includes(css.slice(css.indexOf('.toast {\n  position: fixed;'), css.indexOf('.toast.is-on')), 'pointer-events: none;', '기본 토스트 통과');
    includes(css, 'bm-v1.174.0 — Day 23 되돌리기 토스트 · bm-v1.229.0 Day 37 비간섭 토스트', 'Day 37 주석');
  });

  test('12-26 09시 Day 37: toastLift 가 하단 고정 막대 위로 토스트를 띄우고 toastClear 가 인라인 bottom 을 비운다', function () {
    if (!hasNode) return;
    var ui = readRoot('js/ui.js');
    includes(ui, 'function toastLift(node) {', 'toastLift 함수');
    includes(ui, 'function toast(msg, kind, opts) {', '토스트 함수');
    includes(ui, '    toastLift(node);\n', '토스트를 띄운 뒤 위치 보정');
    includes(ui, '.submit-wrap.savebar', '일지 저장 바');
    includes(ui, '.sheet.is-on .sc__savebar', '공유 카드 시트 저장 바');
    includes(ui, '.sheet.is-on .deco__savebar', '꾸미기 시트 저장 바');
    includes(ui, '.sbfull.is-on .sb__tools', '전체 점수판 도구 줄');
    includes(ui, '.sbfull.is-on .sb__foot', '전체 점수판 아래 줄');
    includes(ui, '.dm__composer', '채팅 입력줄');
    includes(ui, '.chat__input', '1:1 대화 입력줄');
    includes(ui, "document.querySelector('.sbfull.is-on') || document.querySelector('.sheet.is-on')", '오버레이가 열려 있으면 그 안의 막대만 본다');
    includes(ui, "if (need > base) node.style.bottom = Math.round(need) + 'px';", '막대 위로 올리기');
    includes(ui, "node.classList.remove('is-on'); node.classList.remove('has-act'); node.style.bottom = '';", 'toastClear 가 인라인 bottom 도 비운다');
    includes(ui, 'node.style.bottom = \'\';', 'toastLift 시작 시 기본 위치로 되돌림');
    /* 예전 동작 보존 — 단추 하나·되돌리기 시간 5.2초·예외 무시 */
    includes(ui, "var act = opts.action && opts.action.label ? opts.action : null;", '단추는 하나만');
    includes(ui, "var ms = opts.ms || (act ? 5200 : kind === 'error' ? 3600 : 2400);", '되돌릴 시간 5.2초');
    includes(ui, "btn.className = 'toast__act';", '단추 칸 유지');
  });

  test('12-26 09시 Day 37 배선: verify-v1229.py 가 클릭 통과·되돌리기 44px·390/320 겹침 0·캡처를 담는다', function () {
    if (!hasNode) return;
    var fs = require('fs'), path = require('path');
    ok(fs.existsSync(path.join(root.__REPO_ROOT__, 'test/verify-v1229.py')), '스크립트 있음');
    var py = readFileSafe('test/verify-v1229.py');
    includes(py, 'verify-1226-229', '결과 JSON 접두어');
    includes(py, 'local-1226-229', '로컬 캡처 접두어');
    includes(py, 'live-1226-229', '라이브 캡처 접두어');
    includes(py, 'nocache=229', '라이브 캐시 키');
    includes(py, 'elementFromPoint', '클릭 통과 실측(아래 요소가 잡힌다)');
    includes(py, 'toast__act', '되돌리기 단추 실측');
    includes(py, '44', '44px 터치 영역 확인');
    includes(py, 'violet_crest', '바이올렛 크레스트 확인');
    includes(py, 'toastLift', 'toastLift 확인');
    function readFileSafe(f) { return readRoot(f); }
  });

  /* =========================================================
   * 4. 보존 · 버전 · 안전
   * ========================================================= */
  test('12-26 09시 보존: bm-v1.228.0 AI 2종 · bm-v1.227.0 소리 상향 · emerald_towel · PART_DUP · Day 34 대비', function () {
    if (!hasNode) return;
    var ai = readRoot('js/ai.js');
    includes(ai, 'PLANTAR_FASCIA_LOAD', '족저근막 카드 보존');
    includes(ai, 'DOUBLES_ROTATION_SHIFT', '복식 로테이션 카드 보존');
    includes(ai, 'plantarFasciaGuide', '족저근막 가이드 보존');
    includes(ai, 'doublesRotationGuide', '복식 로테이션 가이드 보존');
    includes(readRoot('js/smashsound.js'), 'VOLUME = 0.72', '스매시 음량 상향 보존');
    includes(readRoot('app.js'), '0.22', '알림 삽 소리 상향 보존');
    var rc = readRoot('js/racketcustom.js');
    includes(rc, "{ id: 'emerald_towel', name: '에메랄드 타월', color: '#17684a', heart: 2, rarity: 'rare', weave: 'towel', note: '딥 에메랄드 타월 오버그립' }", '에메랄드 타월 보존');
    includes(rc, "var PART_DUP = { charm: { emerald_wing: 'wing_tag' } };", 'PART_DUP 보존');
    includes(readRoot('js/labels.js'), 'topicOf: function', '공통 라벨 표 보존');
    var wp = readRoot('wp.html');
    includes(wp, '셔틀릭스 통합 앱(v2.2 · vc216) 받기', '통합 APK vc216 문구 보존');
    includes(readRoot('styles.css'), '/* bm-v1.218.0 (Day 34)', 'Day 34 대비 보정 주석 보존');
  });

  test('12-26 09시 버전: sw · app · push · 3D REV · styles.css?v=20261227-1 · TWA 1.231.0(226) · README · 테스트 목록', function () {
    if (!hasNode) return;
    includes(readRoot('sw.js'), "var VERSION = 'bm-v1.231.0'", 'sw.js');
    includes(readRoot('sw.js'), 'bm-v1.231.0 (2026-12-27 01:40', 'sw 변경 기록');
    includes(readRoot('app.js'), "version: 'v1.231.0'", 'app.js');
    includes(readRoot('js/push.js'), "version: 'v1.231.0'", 'push.js');
    includes(readRoot('js/racket3d.js'), "var REV = '1.231.0'", '3D 모듈');
    var idx = readRoot('index.html');
    eq(idx.match(/styles\.css\?v=[0-9-]+/g).join(','), 'styles.css?v=20261227-1', '스타일 캐시 한 곳 = 20261227-1(CSS 변경)');
    var twa = JSON.parse(readRoot('twa-manifest.json'));
    eq(twa.appVersionName, '1.231.0', 'TWA 버전');
    eq(twa.appVersionCode, 228, 'TWA 버전 코드');
    eq(twa.appVersion, '1.231.0', 'TWA appVersion');
    var readme = readRoot('README.md');
    includes(readme, 'bm-v1.231.0', 'README 버전');
    includes(readme, 'violet_crest', 'README 새 스텐실 기록');
    includes(readme, 'toastLift', 'README 토스트 기록');
    includes(readRoot('test/run.js'), "'test/ux1226-0900.test.js'", '테스트 목록');
    excludes(readRoot('sw.js'), "var VERSION = 'bm-v1.228.0'", '이전 버전 VERSION 없음');
  });

  test('12-26 09시 안전: 새 코드·문구에 실존 선수 이름·시트 ID·비밀값이 없다', function () {
    if (!hasNode) return;
    var files = ['js/racketcustom.js', 'js/racket3d.js', 'js/ui.js', 'styles.css', 'supabase/heart-rpc-v1.229-all.sql',
      'android-wallpaper/WallpaperConfig.java', 'android-wallpaper/v14/WallpaperConfig.java',
      'android-wallpaper/WallpaperArt.java', 'android-wallpaper/v14/WallpaperArt.java',
      'android-wallpaper/test/TestWallpaperConfig.java', 'android-wallpaper/v14/test/TestWallpaperConfig.java',
      'android-wallpaper/test/TestRacketScene.java'];
    var names = ['김원호', '안세영', '서승재'];
    files.forEach(function (f) {
      var s = readRoot(f);
      names.forEach(function (n) { excludes(s, n, f + ' → ' + n + ' 없음'); });
      excludes(s, 'mwgpakntlollndfluwgg', f + ' → Supabase 프로젝트 ID 없음');
      excludes(s, 'service_role', f + ' → service_role 키 없음');
      excludes(s, 'BEGIN PRIVATE KEY', f + ' → 개인키 없음');
    });
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
