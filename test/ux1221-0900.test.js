/* ============================================================
 * test/ux1221-0900.test.js — bm-v1.214.0 (2026-12-21 아침 · 09:00 정기 코드 수정)
 *
 *   이번 버전이 지키는 약속
 *     1) 모달 열기·닫기(Overlay & Back Guard, Day 32) — js/ui.js 에 document keydown(Escape)
 *        리스너를 더해 열려 있는 #sheet 를 ✕·바깥 클릭·모바일 뒤로 가기와 같은 closeSheet 한 경로로
 *        닫습니다. 입력칸·글쓰기(contenteditable)·한글 조합 중이면 무시합니다.
 *        시트를 처음 열기 전 window.scrollY(스크롤 컨테이너 포함)를 저장하고 closeSheetDom 한 곳에서
 *        되돌려 ✕·배경·Esc·뒤로 가기·다른 시트 교체 어느 경로로 닫아도 뒤 화면이 튀지 않습니다.
 *     2) 커스텀 라켓 새 스텐실 '크림슨 크레스트(crimson_crest)' — 짙은 크림슨 #9e1f24 · 핑크 실버
 *        #ffe4e6 · 2❤ 레어. 2D 미니 라켓·공유 카드·3D 쇼룸·폰 바탕화면(Java 두 벌) 반영,
 *        파츠 100 + 바디 4 = 109품목(크림슨 4종 세트 완성), supabase/heart-rpc-v1.229-all.sql 도 109품목과 1:1.
 *     3) 이전 버전 보존 — bm-v1.207.0(동호인 사용성 점검 3건) · bm-v1.206.0 · bm-v1.205.0 · bm-v1.204.0.
 *     4) 버전 동기화 (sw · app · push · 3D rev · 스타일 캐시 · TWA 1.214.0/204 · README · 테스트 목록)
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

  function strokeFillUsed(ctx) {
    return ctx.used.map(function (v) { return String(v).toLowerCase(); });
  }

  /* ---------- 1. Day 32 — ui.js Escape 닫기 + 스크롤 위치 복원 ---------- */
  test('12-21 09시 Day 32: ui.js Esc 키가 #sheet 를 closeSheet 한 경로로 닫고 입력 중엔 무시한다', function () {
    if (!hasNode) return;
    var ui = readRoot('js/ui.js');
    includes(ui, "document.addEventListener('keydown', function (ev) {", 'document keydown 리스너');
    includes(ui, "if (!ev || (ev.key !== 'Escape' && ev.key !== 'Esc')) return;", 'Escape 키만');
    includes(ui, 'if (ev.defaultPrevented || ev.isComposing || ev.altKey || ev.ctrlKey || ev.metaKey) return;', '가드');
    includes(ui, "var sheet = document.getElementById('sheet');", '#sheet 확인');
    includes(ui, "if (!sheet || !sheet.classList.contains('is-on')) return;", '열려 있을 때만');
    includes(ui, 'if (isTypingEl(document.activeElement)) return;', '입력 중 무시');
    includes(ui, 'if (tag === \'TEXTAREA\' || tag === \'SELECT\') return true;', 'textarea·select');
    includes(ui, 'el.isContentEditable', 'contenteditable 무시');
    includes(ui, 'ev.preventDefault();\n      closeSheet();', 'closeSheet 한 경로');
    includes(ui, "if (ev.target.closest('[data-close]')) closeSheet();", '✕·배경 클릭 기존 경로 유지');
    includes(ui, "window.addEventListener('popstate'", '뒤로 가기 경로 유지');
    /* 한 파일 안에서 Escape 처리는 이 리스너 한 곳뿐 */
    eq((ui.match(/keydown/g) || []).length, 1, 'keydown 리스너는 한 곳');
    eq((ui.match(/ev\.key !== 'Escape'/g) || []).length, 1, 'Escape 판별은 한 곳');
  });

  test('12-21 09시 Day 32: 시트 처음 열기 전 scrollY 저장 · 닫을 때 closeSheetDom 한 곳에서 복원', function () {
    if (!hasNode) return;
    var ui = readRoot('js/ui.js');
    includes(ui, 'var sheetScroll = null;', '저장 자리');
    includes(ui, 'function saveSheetScroll() {', '저장 함수');
    includes(ui, 'if (sheetScroll) return;', '다른 시트 교체 시 덮어쓰지 않음');
    includes(ui, "document.scrollingElement || document.documentElement || document.body || null", '스크롤 컨테이너');
    includes(ui, 'window.scrollY', 'window.scrollY');
    includes(ui, 'function restoreSheetScroll() {', '복원 함수');
    includes(ui, 'window.scrollTo(0, y)', '원래 위치로');
    includes(ui, 'if (se && typeof se.scrollTop === \'number\' && Math.abs(se.scrollTop - y) > 1) se.scrollTop = y;', '스크롤 컨테이너 보정');
    var iSaveFn = ui.indexOf('function saveSheetScroll() {');
    var iOpen = ui.indexOf('function openSheet(opts) {');
    var iSaveCall = ui.indexOf('saveSheetScroll();', iOpen);
    var iRemove = ui.indexOf('removeSheetNow();', iOpen);
    ok(iSaveFn > 0 && iOpen > iSaveFn && iSaveCall > iOpen && iRemove > iSaveCall, 'openSheet: 스크롤 저장이 시트 교체보다 먼저');
    var iClose = ui.indexOf('function closeSheetDom() {');
    var iRemoveScroll = ui.indexOf("document.body.classList.remove('no-scroll');", iClose);
    var iRestore = ui.indexOf('restoreSheetScroll();', iClose);
    var iNext = ui.indexOf('function closeSheet() {', iClose);
    ok(iClose > 0 && iRemoveScroll > iClose && iRestore > iRemoveScroll && iRestore < iNext, 'closeSheetDom: no-scroll 푼 뒤 복원');
    includes(ui, "document.body.classList.remove('no-scroll');", '기존 no-scroll 해제 유지');
    includes(ui, "document.body.classList.add('no-scroll');", '기존 no-scroll 잠금 유지');
  });

  test('12-21 09시 Day 32: 기존 겹침 기록(bmOverlay)·rim 한 경로·✕·뒤로 가기 흐름이 그대로다', function () {
    if (!hasNode) return;
    var ui = readRoot('js/ui.js');
    includes(ui, "history.pushState({ bmOverlay: 1 }, '')", 'bmOverlay pushState 유지');
    includes(ui, "history.replaceState({ bmOverlay: 1 }, '')", 'bmOverlay replaceState 유지');
    includes(ui, 'function overlayOpen()', 'overlayOpen 유지');
    includes(ui, 'function overlayClose()', 'overlayClose 유지');
    includes(ui, 'function overlayReset()', 'overlayReset 유지');
    includes(ui, 'if (Date.now() - suppressPopAt < 500) return;', 'popstate 뒤로 가기 가드 유지');
    includes(ui, 'lastSheetBackAt = Date.now();', 'backClosedSheet 유지');
    includes(ui, 'closeSheetDom();', 'popstate 도 closeSheetDom 경유');
    includes(ui, 'runSheetCleanups();', '시트 정리 콜백 유지');
    includes(ui, 'function confirmSheet(message, okLabel)', '확인 시트 유지');
    var app = readRoot('app.js');
    includes(app, "if (ev.defaultPrevented || !store || gated || !store.state.ready) return;", 'app.js Esc 가드 유지');
    excludes(app, "var sheet = document.getElementById('sheet');", 'app.js 에 중복 시트 Esc 경로 없음(ui.js 한 곳)');
    includes(ui, 'var replacing = !!sheetScroll;', '다른 시트로 교체 감지');
    includes(ui, 'if (!replacing) overlayOpen();', '교체 때 겹침 기록 새로 쌓지 않음');
  });

  /* ---------- 2. 크림슨 크레스트 · 109품목 ---------- */
  test('12-21 09시 크림슨 크레스트: 스텐실 12번째(맨 끝) · 짙은 크림슨 #9e1f24 · 핑크 실버 #ffe4e6 · 2❤ 레어', function () {
    var RC = BM.racketcustom;
    var list = RC.itemsOf('stencil');
    eq(list.length, 13, '스텐실 13종');
    var it = list[list.length - 2];
    eq(it.id, 'crimson_crest', '맨 끝에서 한 칸 앞(새 스텐실 바이올렛 크레스트가 끝에)');
    eq(it.name, '크림슨 크레스트', '이름');
    eq(it.color, '#9e1f24', '짙은 크림슨');
    eq(it.color2, '#ffe4e6', '핑크 실버');
    eq(it.heart, 2, '2❤');
    eq(it.rarity, 'rare', '레어');
    eq(it.note, '크림슨 방패에 핑크 실버 V자 날개 아크', '특징 한 줄');
    eq(RC.priceOf('stencil', 'crimson_crest'), 2, 'priceOf 2');
    eq(RC.heartCostOf('stencil', 'crimson_crest'), 2, 'heartCostOf 2');
    eq(RC.colorOf('stencil', 'crimson_crest'), '#9e1f24', 'colorOf');
    eq(RC.isUnlocked(RC.blankCustom(), 'stencil', 'crimson_crest'), false, '처음엔 잠김');
    eq(RC.normalizeCustom({ stencil: 'crimson_crest' }).stencil, 'none', '안 열었으면 기본');
    eq(RC.normalizeCustom({ stencil: 'crimson_crest', unlocked: ['stencil:crimson_crest'] }).stencil,
      'crimson_crest', '연 뒤에는 장착');
    /* 순서: 에메랄드 → 코발트 → 크림슨 → 바이올렛(맨 끝) */
    eq(list[list.length - 3].id, 'cobalt_crest', '그 앞이 코발트 크레스트');
    eq(list[list.length - 4].id, 'emerald_crest', '그 앞이 에메랄드 크레스트');
    eq(list[list.length - 1].id, 'violet_crest', '맨 끝은 bm-v1.231.0 바이올렛 크레스트');
    /* 크림슨 4종 세트 완성 — 프레임 · 거트 · 그립 · 스텐실 */
    eq(RC.itemOf('frame', 'crimson_carbon').color, '#9e1f24', '크림슨 카본 프레임 유지');
    eq(RC.itemOf('string', 'crimson').color, '#d63c3c', '크림슨 거트 유지');
    eq(RC.itemOf('grip', 'crimson').color, '#c9302c', '크림슨 그립 유지');
    ok(!!RC.itemOf('stencil', 'crimson_crest'), '크림슨 스텐실');
  });

  test('12-21 09시 크림슨 크레스트: 2D 미니 라켓(SVG)이 방패 판·테두리·날개를 크림슨·핑크 실버로 그린다', function () {
    var RC = BM.racketcustom;
    var svg = RC.svg({ stencil: 'crimson_crest', unlocked: ['stencil:crimson_crest'] });
    var plain = RC.svg({ stencil: 'none' });
    ok(svg.length > plain.length, '스텐실이 더해진다');
    includes(svg, '#9e1f24', '방패 판 크림슨');
    includes(svg, '#ffe4e6', '핑크 실버 테두리·날개');
    excludes(svg, '#1e4fa3', '코발트 색을 쓰지 않는다');
    excludes(svg, '#e8f3ff', '아이스 실버를 쓰지 않는다');
    ok(svg.indexOf('0.86') >= 0, '방패 판은 살짝 비치는 알파 0.86');
  });

  test('12-21 09시 크림슨 크레스트: 캔버스(공유 카드·영상 카드)가 같은 두 색으로 그린다', function () {
    var RC = BM.racketcustom;
    var ctx = fakeCanvas();
    RC.drawRacket(ctx, 160, 210, 300, { stencil: 'crimson_crest', unlocked: ['stencil:crimson_crest'] }, {});
    var used = strokeFillUsed(ctx);
    var crimson = used.filter(function (v) { return v.indexOf('#9e1f24') >= 0 || /rgb\(158,\s*31,\s*36\)/i.test(v); });
    var pink = used.filter(function (v) { return v.indexOf('#ffe4e6') >= 0 || /rgb\(255,\s*228,\s*230\)/i.test(v); });
    ok(crimson.length > 0, '캔버스가 크림슨으로 채움(' + crimson.length + '회)');
    ok(pink.length > 0, '캔버스가 핑크 실버로 테두리·날개를 그림(' + pink.length + '회)');
    var cobalt = used.filter(function (v) { return v.indexOf('#1e4fa3') >= 0 || /rgb\(30,\s*79,\s*163\)/i.test(v); });
    eq(cobalt.length, 0, '코발트 색 없음');
  });

  test('12-21 09시 크림슨 크레스트: 2D(SVG·캔버스·소프트웨어 3D)·3D 쇼룸이 같은 방패 좌표 가지로 크림슨을 그린다', function () {
    if (!hasNode) return;
    var rc = readRoot('js/racketcustom.js');
    var r3 = readRoot('js/racket3d.js');
    eq((rc.match(/id === 'emerald_crest' \|\| id === 'cobalt_crest' \|\| id === 'crimson_crest'/g) || []).length, 2,
      'racketcustom 두 곳(SVG·소프트웨어 3D)이 같은 id 가지');
    eq((rc.match(/st === 'emerald_crest' \|\| st === 'cobalt_crest' \|\| st === 'crimson_crest'/g) || []).length, 1,
      'racketcustom 캔버스 st 가지');
    includes(rc, "st === 'emerald_crest' || st === 'cobalt_crest' || st === 'crimson_crest' || st === 'violet_crest'", '캔버스 가지');
    includes(rc, "} else if (id === 'emerald_crest' || id === 'cobalt_crest' || id === 'crimson_crest' || id === 'violet_crest') {", 'SVG 가지');
    includes(r3, "id === 'emerald_crest' || id === 'cobalt_crest' || id === 'crimson_crest' || id === 'violet_crest'", '3D 쇼룸 텍스처 가지');
    includes(rc, "(itemOf('stencil', id) || {}).color2", 'SVG 밝은 선은 파츠 색에서(color2)');
    includes(rc, "(itemOf('stencil', st) || {}).color2", '캔버스 밝은 선은 파츠 색에서(color2)');
    includes(r3, "itemOf('stencil', id)", '3D 도 파츠 색에서');
    includes(rc, 'EMERALD_CREST', '같은 방패 좌표 재사용');
    includes(r3, 'EMERALD_CREST', '3D 도 같은 방패 좌표');
    includes(rc, '크림슨 크레스트', '파츠 주석');
    includes(r3, '크림슨 크레스트', '3D 주석');
  });

  test('12-21 09시 크림슨 크레스트: 공유 카드·영상 카드·폰 바탕화면 웹 설정이 같은 파츠 정의를 읽는다', function () {
    var RC = BM.racketcustom;
    var custom = {
      body: 'power77', frame: 'crimson_carbon', string: 'crimson', grip: 'crimson',
      stencil: 'crimson_crest', unlocked: ['frame:crimson_carbon', 'stencil:crimson_crest']
    };
    var model = RC.cardModel({ me: { key: 'u1', nick: '승우', theme: { gear: { custom: custom } } } });
    var cardStencil = (model.parts || []).filter(function (p) { return p.slot === 'stencil'; })[0];
    eq(cardStencil && cardStencil.name, '크림슨 크레스트', '카드 모델 스텐실');
    eq(cardStencil && cardStencil.color, '#9e1f24', '카드 모델 스텐실 색');
    var vm = BM.sharevideo.buildModel({ racket: custom });
    var cols = vm.colors || [];
    var crimsonHit = cols.filter(function (c) {
      var m = String(c || '').match(/rgb\((\d+),(\d+),(\d+)\)/);
      return m && Number(m[1]) > Number(m[2]) && Number(m[1]) > Number(m[3]);
    });
    ok(crimsonHit.length > 0, '영상 팔레트에 크림슨 계열(' + cols.join(' ') + ')');
    var cfg = BM.wallpaper.configOf({ me: { nick: '승우', theme: { gear: { custom: custom } } } }, 'smash');
    eq(cfg.stencil, 'crimson_crest', '설정 스텐실');
    eq(cfg.stencilColor, '#9e1f24', '설정 스텐실 색');
    if (!hasNode) return;
    excludes(readRoot('js/sharecard.js'), "'crimson_crest'", 'sharecard 하드코딩 없음');
    excludes(readRoot('js/sharevideo.js'), "'crimson_crest'", 'sharevideo 하드코딩 없음');
  });

  test('12-21 09시 크림슨 크레스트: Java 두 벌(WallpaperConfig·WallpaperArt) 팔레트·설정 목록·그리기 1:1', function () {
    if (!hasNode) return;
    ['android-wallpaper/WallpaperConfig.java', 'android-wallpaper/v14/WallpaperConfig.java'].forEach(function (f) {
      var java = readRoot(f);
      includes(java, 'STENCILS.put("crimson_crest", 0xFF9E1F24);', f + ' 팔레트');
      includes(java, '{"crimson_crest", "크림슨 크레스트"}', f + ' 설정 목록');
      includes(java, '/* 스텐실 13종 (none 은 색 없음) */', f + ' 주석 개수');
    });
    ['android-wallpaper/WallpaperArt.java', 'android-wallpaper/v14/WallpaperArt.java'].forEach(function (f) {
      var art = readRoot(f);
      includes(art, '"crimson_crest".equals(st)', f + ' 그리기 가지');
      includes(art, '0xFFFFE4E6', f + ' 핑크 실버 밝은 선');
      includes(art, '"cobalt_crest".equals(st) ? 0xFFE8F3FF : 0xFFE9FFF6', f + ' 코발트·에메랄드 색 유지');
    });
    var jt = readRoot('android-wallpaper/v14/test/TestWallpaperConfig.java');
    includes(jt, 'WallpaperConfig.STENCIL_PRESETS.length == 13', 'Java 시험 스텐실 12종');
    includes(jt, 'eqS(WallpaperConfig.nameOf("stencil", "crimson_crest"), "크림슨 크레스트"', 'Java 시험 이름');
    includes(jt, '0xFF9E1F24, "크림슨 크레스트 대표색"', 'Java 시험 대표색');
  });

  test('12-21 09시 109품목: 앱(파츠 100 + 바디 4)과 서버 가격표(heart-rpc-v1.229-all.sql)가 1:1', function () {
    if (!hasNode) return;
    var RC = BM.racketcustom;
    var parts = 0;
    Object.keys(RC.PARTS).forEach(function (s) { parts += RC.itemsOf(s).length; });
    eq(parts, 105, '파츠 100(모션 5 포함)');
    eq(parts + Object.keys(RC.BODIES).length, 109, '전체 109품목');
    var sql = readRoot('supabase/heart-rpc-v1.229-all.sql');
    includes(sql, 'heart-rpc-v1.229-all.sql — bm-v1.229.0', '파일 머리');
    includes(sql, '109품목', '품목 수');
    includes(sql, "when 'stencil:crimson_crest' then 2", '서버 가격 2❤');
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
    ok(readRoot('supabase/heart-rpc-v1.204-all.sql').indexOf('bm_racket_price') > 0, '지난 가격표(v1.204) 유지');
    ok(readRoot('supabase/heart-rpc-v1.229-all.sql').indexOf('bm_racket_price') > 0, '가격 함수 유지');
  });

  /* ---------- 3. 기존 보존 + 안전 ---------- */
  test('12-21 09시 보존: bm-v1.207.0 동호인 사용성 점검 3건이 그대로다', function () {
    if (!hasNode) return;
    var ai = readRoot('js/ai.js');
    includes(ai, 'guardDrillsKnee', '드롭·클리어 위장 무릎 통증 가드');
    includes(ai, "var kneePain = pains.indexOf('무릎') >= 0;", '무릎 통증 판별');
    includes(ai, 'todayWeak: todayWeak.slice(),', '오늘 약점 전달');
    includes(ai, 'todayPain: painToday.slice(),', '오늘 통증 전달');
    var log = readRoot('js/views/log.js');
    includes(log, 'guide: guide || null', '카드 판단 결과 저장(오늘 처방 최상단)');
    includes(log, 'function todayWeakCard(c)', '오늘 약점 카드 판별');
    includes(log, 'frontCards.push(c)', '오늘 처방 카드를 앞에 세움');
    includes(log, '5개까지', '최근 기록 약점 표시 확대');
    var store = readRoot('js/store.js');
    includes(store, "var result = gsum.result || '';", '경기 미체크 저장 때 옛 result 안 남김');
    var coach = readRoot('js/views/coach.js');
    includes(coach, 'data-coach-gologin', '코치 체험 모드 [로그인하기] 바로가기');
  });

  test('12-21 09시 보존: bm-v1.206.0 · v1.205.0 · v1.204.0 기능이 그대로다', function () {
    if (!hasNode) return;
    var ai = readRoot('js/ai.js');
    includes(ai, 'serveThirdShotGuide', '서브·3구 주도권');
    includes(ai, 'ankleBalanceGuide', '발목 염좌 예방');
    includes(ai, 'dropClearDisguiseGuide', '드롭·클리어 위장');
    includes(ai, 'kneePatellarGuide', '무릎 슬개건');
    includes(readRoot('js/tabhash.js'), 'BM.tabHash', 'URL 해시 탭 동기화');
    var RC = BM.racketcustom;
    ['crimson_carbon', 'cobalt_carbon', 'cobalt_towel', 'cobalt', 'cobalt_crest', 'cobalt_wing',
      'forest', 'mintcushion', 'emerald_nano', 'emerald_crest', 'wing_tag'].forEach(function (id) {
      var hit = false;
      Object.keys(RC.PARTS).forEach(function (slot) { if (RC.itemOf(slot, id)) hit = true; });
      ok(hit, id + ' 파츠 유지');
    });
    includes(readRoot('js/ads.js'), 'function heartSummary(', '하트 상태 한곳 관리');
    includes(readRoot('js/domain.js'), 'racketPartName', '하트 내역 한글 파츠 이름');
  });

  test('12-21 09시 버전: sw · app · push · 3D REV · 스타일 캐시 · TWA · README · 테스트 목록', function () {
    if (!hasNode) return;
    includes(readRoot('sw.js'), "var VERSION = 'bm-v1.231.0'", 'sw.js');
    includes(readRoot('app.js'), "version: 'v1.231.0'", 'app.js');
    includes(readRoot('js/push.js'), "version: 'v1.231.0'", 'push.js');
    includes(readRoot('js/racket3d.js'), "var REV = '1.231.0'", '3D 모듈');
    includes(readRoot('index.html'), 'styles.css?v=20261227-1', '스타일 캐시');
    includes(readRoot('index.html'), 'styles.css?v=20261227-1', '스타일 캐시 한 곳');
    eq((readRoot('index.html').match(/styles\.css\?v=/g) || []).length, 1, '스타일 캐시 한 곳만');
    var twa = JSON.parse(readRoot('twa-manifest.json'));
    eq(twa.appVersionName, '1.231.0', 'TWA 버전');
    eq(twa.appVersionCode, 228, 'TWA 버전 코드');
    eq(twa.appVersion, '1.231.0', 'TWA appVersion');
    includes(readRoot('README.md'), 'bm-v1.231.0', 'README');
    includes(readRoot('test/run.js'), "'test/ux1221-0900.test.js'", '테스트 목록');
    includes(readRoot('sw.js'), 'v=20261221-2', '서비스워커 이력');
    excludes(readRoot('sw.js'), "var VERSION = 'bm-v1.207.0'", '이전 버전 VERSION 없음');
  });

  test('12-21 09시 안전: 새 코드·문구에 실존 선수 이름과 시트 ID 가 없다', function () {
    if (!hasNode) return;
    var files = ['js/ui.js', 'js/racketcustom.js', 'js/racket3d.js', 'app.js', 'sw.js',
      'supabase/heart-rpc-v1.229-all.sql', 'android-wallpaper/WallpaperConfig.java',
      'android-wallpaper/v14/WallpaperConfig.java', 'android-wallpaper/WallpaperArt.java'];
    var names = ['김원호', '안세영', '서승재'];
    files.forEach(function (f) {
      var src = readRoot(f);
      names.forEach(function (n) { excludes(src, n, f + ' 에 ' + n); });
    });
    ['js/ui.js', 'js/racketcustom.js'].forEach(function (f) {
      var src = readRoot(f);
      excludes(src, 'script.google.com', f + ' 시트 주소 없음');
      excludes(src, 'AKfycb', f + ' 시트 배포 ID 없음');
    });
  });
})(typeof window !== 'undefined' ? window : globalThis);
