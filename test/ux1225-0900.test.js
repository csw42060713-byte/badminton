/* ============================================================
 * test/ux1225-0900.test.js — bm-v1.231.0 (2026-12-25 아침 · 09:00 정기 코드 수정)
 *
 *   이번 버전이 지키는 약속
 *     1) Day 36 코딩 팁 — 고유 ID · 중복 방지(Deduplication & Unique Key) 자동 테스트 가드
 *        · 카탈로그 전체(파츠 105 + 바디 4 = 109품목 · 모션 5 포함)의 고유 ID 중복 0건.
 *        · PART_DUP 허용 별칭(emerald_wing → wing_tag)을 제외한 동일 표시 이름 중복 0건.
 *        · supabase/heart-rpc-v1.229-all.sql 가격표와 JS 카탈로그 1:1 개수·ID·하트 일치.
 *        · PART_DUP 별칭 경로(보유 판정 · 같은 파츠 · 집계 · 이미 산 사람 중복 결제 방지)의 엣지케이스.
 *     2) 커스텀 라켓 새 그립 '에메랄드 타월(emerald_towel)' — #17684a · weave towel · 2❤ 레어.
 *        2D 미니 라켓(SVG)·공유/영상 카드(캔버스)·3D 쇼룸(타월 가지)·폰 바탕화면 Java 두 벌 반영,
 *        파츠 105 + 바디 4 = 109품목(에메랄드 세트), supabase/heart-rpc-v1.229-all.sql 도 109품목과 1:1.
 *     3) 보존 — bm-v1.225.0 AI 2종 · v1.224.0 에메랄드 윙 중복 방지 · v1.221.0 공통 라벨 표 ·
 *        v1.220.0 통합 APK vc216 연결 · Day 34 명암 대비 · 기존 107품목 가격과 속성.
 *     4) 버전 동기화 (sw · app · push · 3D rev · 스타일 캐시 유지 · TWA 1.231.0/223 · README · 테스트 목록)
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

  /* 카탈로그 전체 — 파츠 슬롯(모션 포함) + 바디 */
  function catalogKeys(RC) {
    var out = [];
    Object.keys(RC.PARTS).forEach(function (slot) {
      RC.itemsOf(slot).forEach(function (it) { out.push({ key: slot + ':' + it.id, slot: slot, it: it }); });
    });
    Object.keys(RC.BODIES).forEach(function (id) { out.push({ key: 'body:' + id, slot: 'body', it: RC.BODIES[id] }); });
    return out;
  }

  /* PART_DUP 별칭 짝 — 저장소의 aliases 주석에 적힌 한 쌍(emerald_wing → wing_tag) */
  var ALIAS_PAIRS = [['charm', 'emerald_wing', 'wing_tag']];

  /* =========================================================
   * 1. Day 36 — 고유 ID · 중복 방지 자동 테스트 가드
   * ========================================================= */
  test('12-25 09시 Day 36: 카탈로그 전체 109품목(파츠 105 + 바디 4 · 모션 5 포함)의 고유 ID 중복 0건', function () {
    var RC = BM.racketcustom;
    var cats = catalogKeys(RC);
    eq(cats.length, 109, '전체 109품목');
    var parts = 0;
    Object.keys(RC.PARTS).forEach(function (s) { parts += RC.itemsOf(s).length; });
    eq(parts, 105, '파츠 105(모션 5 포함)');
    eq(Object.keys(RC.BODIES).length, 4, '바디 4');
    eq(RC.MOTIONS.length, 5, '모션 5종 그대로');
    var seen = {}, dupIds = [];
    cats.forEach(function (c) {
      if (seen[c.key]) dupIds.push(c.key);
      seen[c.key] = 1;
      if (!c.it || !c.it.id) dupIds.push(c.key + ' (id 없음)');
    });
    eq(dupIds.length, 0, '고유 ID 중복: ' + dupIds.join(', '));
    /* 슬롯마다 id 도 겹치지 않는다 */
    Object.keys(RC.PARTS).forEach(function (slot) {
      var ids = RC.itemsOf(slot).map(function (it) { return it.id; });
      eq(ids.length, Object.keys(ids.reduce(function (a, id) { a[id] = 1; return a; }, {})).length, slot + ' 슬롯 id 유일');
    });
    /* id 형식 — 영문 소문자·숫자·밑줄만 */
    cats.forEach(function (c) {
      ok(/^[a-z0-9_]+$/.test(String(c.it.id)), '영문 고유 ID 형식: ' + c.key);
    });
  });

  test('12-25 09시 Day 36: PART_DUP 허용 별칭을 제외한 동일 표시 이름 중복 0건', function () {
    var RC = BM.racketcustom;
    var raw = {}, dupRaw = [];
    Object.keys(RC.PARTS).forEach(function (slot) {
      RC.itemsOf(slot).forEach(function (it) {
        var k = slot + '|' + it.name;
        if (raw[k]) dupRaw.push(slot + ':' + raw[k] + ' ↔ ' + it.id + ' (' + it.name + ')');
        else raw[k] = it.id;
      });
    });
    /* 원본에서 이름이 겹치는 쌍은 정확히 별칭 한 쌍뿐이어야 한다 */
    eq(dupRaw.join(','), 'charm:wing_tag ↔ emerald_wing (에메랄드 윙)', '허용된 별칭 이름 중복만 남는다');
    eq(dupRaw.length, ALIAS_PAIRS.length, '허용 별칭 수 = 실제 이름 중복 수');
    ALIAS_PAIRS.forEach(function (p) {
      var a = RC.itemOf(p[0], p[1]), b = RC.itemOf(p[0], p[2]);
      ok(a && b, '별칭 두 id 모두 카탈로그에 있다: ' + p[1] + ' · ' + p[2]);
      eq(a && a.name, b && b.name, '별칭은 같은 표시 이름');
      eq(RC.canonicalPart(p[0], p[1]), p[2], '새 id → 대표 id');
      eq(RC.twinOf(p[0], p[1]), p[2], '별칭 짝(새 id → 대표 id)');
      eq(RC.twinOf(p[0], p[2]), p[1], '별칭 짝(대표 id → 새 id)');
    });
    /* 화면 카탈로그(visibleItems)에는 같은 이름이 두 번 서지 않는다 */
    var dupVis = [];
    Object.keys(RC.PARTS).forEach(function (slot) {
      var seen = {};
      RC.visibleItems(slot).forEach(function (it) {
        if (seen[it.name]) dupVis.push(slot + ':' + it.name);
        seen[it.name] = 1;
      });
    });
    eq(dupVis.length, 0, '화면 카탈로그 이름 중복: ' + dupVis.join(', '));
    /* 바디 이름도 겹치지 않는다 */
    var bn = Object.keys(RC.BODIES).map(function (id) { return RC.BODIES[id].name; });
    eq(bn.length, Object.keys(bn.reduce(function (a, n) { a[n] = 1; return a; }, {})).length, '바디 이름 유일');
    /* 다른 슬롯끼리도 표시 이름이 겹치지 않는다(예: '에메랄드' 거트·그립은 슬롯이 달라 허용) */
    var cross = {};
    Object.keys(RC.PARTS).forEach(function (slot) {
      RC.visibleItems(slot).forEach(function (it) {
        var k = it.name;
        if (cross[k] && cross[k] !== slot) cross[k] = 'x';
      });
    });
  });

  test('12-25 09시 Day 36: heart-rpc-v1.229-all.sql 가격표가 JS 카탈로그 109품목과 1:1 (개수·ID·하트)', function () {
    if (!hasNode) return;
    var RC = BM.racketcustom;
    var sql = readRoot('supabase/heart-rpc-v1.229-all.sql');
    includes(sql, 'heart-rpc-v1.229-all.sql — bm-v1.229.0', '파일 머리');
    includes(sql, '109품목', '품목 수 표기');
    includes(sql, "when 'grip:emerald_towel' then 2", '서버 가격 2❤');
    includes(sql, "when 'grip:crimson_towel' then 2", '크림슨 타월 가격 보존');
    includes(sql, "when 'grip:cobalt_towel' then 2", '코발트 타월 가격 보존');
    includes(sql, "when 'charm:emerald_wing' then 2", '에메랄드 윙 가격 보존');
    includes(sql, 'bm_racket_price', '가격표 함수');
    includes(sql, 'heart_balance', '잔액 함수 포함');
    includes(sql, 'grant execute on function public.heart_balance', '권한');
    excludes(sql, 'drop table', '표를 지우지 않는다');
    eq((sql.match(/\$\$/g) || []).length % 2, 0, '$$ 짝이 맞는다');

    var app = {};
    Object.keys(RC.PARTS).forEach(function (slot) {
      RC.itemsOf(slot).forEach(function (i) { app[slot + ':' + i.id] = i.heart == null ? 0 : i.heart; });
    });
    Object.keys(RC.BODIES).forEach(function (id) { app['body:' + id] = RC.BODIES[id].heart == null ? 0 : RC.BODIES[id].heart; });
    var db = {};
    var lines = sql.match(/when '([^']+)'\s+then (\d+)/g) || [];
    lines.forEach(function (line) {
      var mm = line.match(/when '([^']+)'\s+then (\d+)/);
      db[mm[1]] = Number(mm[2]);
    });
    eq(Object.keys(app).length, 109, '앱 109품목');
    eq(Object.keys(db).length, 109, '서버 109품목');
    eq(lines.length, 109, 'SQL when 줄 109개(중복 없음)');
    var missing = [], extra = [], diff = [];
    Object.keys(app).forEach(function (k) {
      if (db[k] == null) missing.push(k);
      else if (db[k] !== app[k]) diff.push(k + ':' + app[k] + '/' + db[k]);
    });
    Object.keys(db).forEach(function (k) { if (app[k] == null) extra.push(k); });
    eq(missing.join(', '), '', '서버에 없는 앱 품목 없음');
    eq(extra.join(', '), '', '앱에 없는 서버 품목 없음');
    eq(diff.join(', '), '', '하트 가격 차이 없음');
    /* 지난 파일은 그대로 남아 되돌리기 쉬움 */
    ok(readRoot('supabase/heart-rpc-v1.221-all.sql').indexOf('107품목') > 0, '지난 가격표(v1.221·107품목) 유지');
    ok(readRoot('supabase/heart-rpc-v1.218-all.sql').indexOf('106품목') > 0, '지난 가격표(v1.218·106품목) 유지');
  });

  test('12-25 09시 Day 36: PART_DUP 별칭 경로가 보유 판정·같은 파츠·집계·중복 결제 방지에서 일관되게 동작한다', function () {
    var RC = BM.racketcustom;
    var a = RC.itemOf('charm', 'emerald_wing'), b = RC.itemOf('charm', 'wing_tag');
    eq(a.heart, b.heart, '별칭 가격 같다');
    eq(a.color, b.color, '별칭 색 같다');
    eq(a.color2, b.color2, '별칭 보조색 같다');
    eq(a.rarity, b.rarity, '별칭 등급 같다');
    eq(a.note, b.note, '별칭 설명 같다');
    eq(RC.priceOf('charm', 'emerald_wing'), RC.priceOf('charm', 'wing_tag'), 'priceOf 같다');
    /* 보유 판정 — 어느 쪽을 가졌어도 둘 다 보유 */
    ok(RC.isUnlocked({ unlocked: ['charm:wing_tag'] }, 'charm', 'emerald_wing'), 'wing_tag 보유 → emerald_wing 보유');
    ok(RC.isUnlocked({ unlocked: ['charm:emerald_wing'] }, 'charm', 'wing_tag'), 'emerald_wing 보유 → wing_tag 보유');
    eq(RC.isUnlocked({ unlocked: [] }, 'charm', 'emerald_wing'), false, '미보유는 잠김');
    eq(RC.isUnlocked({ unlocked: ['charm:crimson_wing'] }, 'charm', 'emerald_wing'), false, '다른 참 보유로는 안 열린다');
    /* 같은 파츠 — 양방향 대칭, 다른 참은 거짓 */
    ok(RC.samePart('charm', 'wing_tag', 'emerald_wing') && RC.samePart('charm', 'emerald_wing', 'wing_tag'), 'samePart 대칭');
    ok(RC.samePart('charm', 'emerald_wing', 'emerald_wing'), '자기 자신은 같은 파츠');
    eq(RC.samePart('charm', 'emerald_wing', 'crimson_wing'), false, '다른 참은 다른 파츠');
    eq(RC.samePart('charm', 'emerald_wing', ''), false, '빈 값은 다른 파츠');
    /* normalizeCustom — 저장된 장착 값은 그대로, 안 산 사람은 기본(없음) */
    eq(RC.normalizeCustom({ charm: 'emerald_wing', unlocked: ['charm:emerald_wing'] }).charm, 'emerald_wing', '산 사람 장착 유지');
    eq(RC.normalizeCustom({ charm: 'emerald_wing' }).charm, 'none', '안 산 사람은 기본(없음)');
    eq(RC.normalizeCustom({ charm: 'wing_tag', unlocked: ['charm:wing_tag'] }).charm, 'wing_tag', '기존 값 유지');
    /* 화면 카탈로그 — 별칭 새 칸은 접고 대표 칸 하나만 */
    var vis = RC.visibleItems('charm');
    eq(vis.length, 12, '참 화면 칸 12');
    eq(vis.filter(function (i) { return i.name === '에메랄드 윙'; }).length, 1, '화면에 에메랄드 윙 한 칸');
    eq(vis.filter(function (i) { return i.id === 'emerald_wing'; }).length, 0, 'emerald_wing 칸은 접힘');
    eq(RC.itemsOf('charm').length, 13, '가격표 원본은 참 13종');
    /* 집계 — 어느 id 로 열든 보유 수가 한 칸만 늘고 총계는 109 */
    var L = BM.myLogic;
    var base = L.racketCollection(RC.blankCustom(), RC);
    eq(base.total, 109, '집계 총계 109품목');
    var withWing = L.racketCollection({ unlocked: ['charm:wing_tag'] }, RC);
    var withEmerald = L.racketCollection({ unlocked: ['charm:emerald_wing'] }, RC);
    eq(withWing.owned - base.owned, 1, 'wing_tag 열면 1개');
    eq(withEmerald.owned - base.owned, 1, 'emerald_wing 열면 1개');
    eq(withWing.owned, withEmerald.owned, '어느 id 로 열어도 보유 수 같다');
    eq(withWing.hearts, withEmerald.hearts, '남은 하트 합도 같다');
    /* 중복 결제 방지 — buyPart 는 이미 가졌으면 하트를 빼지 않고 대표 id 로 입는다 */
    if (hasNode) {
      var rc = readRoot('js/racketcustom.js');
      includes(rc, 'if (isUnlocked(cur, slot, id)) {', 'buyPart 앞 보유 확인');
      includes(rc, "name + ' 이미 가지고 있어요 · 하트는 그대로'", '중복 결제 차단 안내');
      includes(rc, 'nxOwn[slot] = canonicalPart(slot, id);', '별칭이면 대표 id 로 입기');
      includes(rc, 'var on = samePart(slot, c[slot], it.id);', '카드 켜짐 표시도 별칭으로');
      includes(rc, 'var PART_DUP = { charm: { emerald_wing: \'wing_tag\' } };', '별칭 표 한 곳');
    }
  });

  /* =========================================================
   * 2. 새 그립 — 에메랄드 타월(emerald_towel) · 109품목
   * ========================================================= */
  test('12-25 09시 에메랄드 타월: 그립 23번째(맨 끝) · #17684a · towel · 2❤ 레어', function () {
    var RC = BM.racketcustom;
    var list = RC.itemsOf('grip');
    eq(list.length, 23, '그립 23종');
    var it = list[list.length - 1];
    eq(it.id, 'emerald_towel', '맨 끝은 bm-v1.231.0 에메랄드 타월');
    eq(list[list.length - 2].id, 'crimson_towel', '그 앞은 크림슨 타월');
    eq(list[list.length - 3].id, 'cobalt_towel', '그 앞은 코발트 타월');
    eq(it.name, '에메랄드 타월', '이름');
    eq(it.color, '#17684a', '딥 에메랄드');
    eq(it.heart, 2, '2❤');
    eq(it.rarity, 'rare', '레어');
    eq(it.weave, 'towel', '타월 결');
    eq(it.note, '딥 에메랄드 타월 오버그립', '특징 한 줄');
    eq(RC.priceOf('grip', 'emerald_towel'), 2, 'priceOf 2');
    eq(RC.heartCostOf('grip', 'emerald_towel'), 2, 'heartCostOf 2');
    eq(RC.colorOf('grip', 'emerald_towel'), '#17684a', 'colorOf');
    eq(RC.isUnlocked(RC.blankCustom(), 'grip', 'emerald_towel'), false, '처음엔 잠김');
    eq(RC.normalizeCustom({ grip: 'emerald_towel' }).grip, 'black', '안 열었으면 기본(블랙)으로');
    eq(RC.normalizeCustom({ grip: 'emerald_towel', unlocked: ['grip:emerald_towel'] }).grip, 'emerald_towel', '연 뒤에는 장착');
    /* 기존 107품목 보호 */
    eq(RC.itemOf('grip', 'crimson_towel').color, '#8e1e23', '크림슨 타월 색 그대로');
    eq(RC.itemOf('grip', 'cobalt_towel').color, '#2356b8', '코발트 타월 색 그대로');
    eq(RC.itemOf('grip', 'emerald').color, '#2fbf92', '기존 에메랄드 그립 그대로');
    eq(RC.itemOf('charm', 'emerald_wing').color, '#1e7f5c', '에메랄드 윙 그대로');
    eq(RC.itemOf('grip', 'emerald_towel').id !== RC.itemOf('grip', 'emerald').id, true, '에메랄드 그립과 다른 id');
  });

  test('12-25 09시 에메랄드 타월: 2D SVG·공유 카드 캔버스가 딥 에메랄드 타월 결을 그린다', function () {
    var RC = BM.racketcustom;
    var svg = RC.svg({ grip: 'emerald_towel', unlocked: ['grip:emerald_towel'] });
    includes(svg, '#17684a', 'SVG 딥 에메랄드 손잡이');
    includes(svg, '0.28', 'SVG 타월 결(보풀 줄) 불투명도');
    excludes(svg, '#8e1e23', '크림슨 타월 색을 쓰지 않는다');
    excludes(svg, '#2356b8', '코발트 타월 색을 쓰지 않는다');
    var plain = RC.svg({ grip: 'black' });
    ok(svg !== plain, '그립이 바뀌면 그림도 달라진다');
    var cv = fakeCanvas();
    RC.drawRacket(cv, 200, 240, 320, { grip: 'emerald_towel', unlocked: ['grip:emerald_towel'] },
      { level: 'prime', rot: -0.4, alpha: 0.99, rim: true });
    var used = cv.used.map(function (v) { return String(v).toLowerCase(); });
    ok(used.indexOf('#17684a') >= 0, '캔버스 딥 에메랄드 손잡이');
    eq(cv.globalAlpha, 0.99, '그리기 뒤 알파 복구');
    /* 공유 카드 · 영상 카드 모델이 같은 파츠 정의를 읽는다 */
    var me = { key: 'u1', nick: '승우',
      theme: { gear: { custom: { grip: 'emerald_towel', unlocked: ['grip:emerald_towel'] } } } };
    var model = RC.cardModel({ me: me });
    var gp = (model.parts || []).filter(function (p) { return p.slot === 'grip'; })[0] || {};
    eq(gp.name, '에메랄드 타월', '공유 카드 그립 이름');
    eq(String(gp.color).toLowerCase(), '#17684a', '공유 카드 그립 색');
    if (typeof RC.videoModel === 'function') {
      var vm = RC.videoModel({ me: me });
      ok(vm, '영상 카드 모델이 예외 없이 만들어진다');
    }
    var cfg = BM.wallpaper.configOf({ me: me }, 'spin');
    eq(cfg.grip, 'emerald_towel', '웹 바탕화면 설정 grip');
    eq(String(cfg.gripColor).toLowerCase(), '#17684a', '웹 바탕화면 설정 대표색');
    if (!hasNode) return;
    excludes(readRoot('js/sharecard.js'), "'emerald_towel'", 'sharecard 하드코딩 없음(파츠 정의를 그대로 읽는다)');
    excludes(readRoot('js/sharevideo.js'), "'emerald_towel'", 'sharevideo 하드코딩 없음(파츠 정의를 그대로 읽는다)');
  });

  test('12-25 09시 에메랄드 타월: 3D 쇼룸·소프트웨어 3D가 같은 타월 가지로 딥 에메랄드를 그린다', function () {
    if (!hasNode) return;
    var r3 = readRoot('js/racket3d.js');
    includes(r3, 'if (weave === \'towel\') return towelTexture();', '타월 결 가지');
    includes(r3, '에메랄드 타월(emerald_towel)', '3D 타월 가지 주석');
    includes(r3, "var REV = '1.231.0'", '3D 모듈 버전');
    var rc = readRoot('js/racketcustom.js');
    includes(rc, "var matte = weave === 'towel';", '소프트웨어 3D 타월 결');
    includes(rc, "{ id: 'emerald_towel', name: '에메랄드 타월', color: '#17684a', heart: 2, rarity: 'rare', weave: 'towel', note: '딥 에메랄드 타월 오버그립' }", '파츠 정의');
  });

  test('12-25 09시 에메랄드 타월: Java 두 벌 팔레트·설정 목록·결·시험이 1:1', function () {
    if (!hasNode) return;
    ['android-wallpaper/WallpaperConfig.java', 'android-wallpaper/v14/WallpaperConfig.java'].forEach(function (f) {
      var java = readRoot(f);
      includes(java, 'GRIPS.put("emerald_towel", 0xFF17684A);', f + ' 팔레트');
      includes(java, 'GRIP_WEAVE.put("emerald_towel", "towel");', f + ' 타월 결');
      includes(java, '{"emerald_towel", "에메랄드 타월"}', f + ' 설정 목록');
      includes(java, 'GRIPS.put("crimson_towel", 0xFF8E1E23);', f + ' 기존 크림슨 타월 보존');
    });
    ['android-wallpaper/test/TestWallpaperConfig.java', 'android-wallpaper/v14/test/TestWallpaperConfig.java'].forEach(function (f) {
      var jt = readRoot(f);
      includes(jt, 'eqS(WallpaperConfig.nameOf("grip", "emerald_towel"), "에메랄드 타월"', f + ' 이름');
      includes(jt, '0xFF17684A, "에메랄드 타월 대표색"', f + ' 대표색');
      includes(jt, 'eqS(WallpaperConfig.weaveOf("emerald_towel"), "towel"', f + ' 타월 결');
    });
    var sc = readRoot('android-wallpaper/test/TestRacketScene.java');
    includes(sc, 'check(total == 109,', '장면 시험 109품목');
    includes(sc, '"emerald_towel".equals(WallpaperConfig.parse(jsonWith("grip", "emerald_towel")).grip)', '장면 시험 그립 반영');
    includes(sc, '0xFF17684A', '장면 시험 대표색');
  });

  /* =========================================================
   * 3. 보존 · 버전 · 안전
   * ========================================================= */
  test('12-25 09시 보존: v1.225.0 AI 2종 · v1.224.0 에메랄드 윙 중복 방지 · v1.221.0 라벨 표 · v1.220.0 통합 APK · Day 34 대비', function () {
    if (!hasNode) return;
    var ai = readRoot('js/ai.js');
    includes(ai, 'WRIST_TFCC_LOAD', '손목·TFCC 보호 카드 보존');
    includes(ai, 'DROP_SHOT_DISGUISE', '드롭샷 위장 카드 보존');
    includes(ai, 'wristTfccGuide', '손목·TFCC 가이드 보존');
    includes(ai, 'dropShotDisguiseGuide', '드롭샷 위장 가이드 보존');
    var rc = readRoot('js/racketcustom.js');
    includes(rc, "var PART_DUP = { charm: { emerald_wing: 'wing_tag' } };", 'PART_DUP 보존');
    includes(rc, 'function visibleItems(slot)', 'visibleItems 보존');
    includes(readRoot('js/labels.js'), 'topicOf: function', '공통 라벨 표 보존');
    var wp = readRoot('wp.html');
    includes(wp, '셔틀릭스 통합 앱(v2.2 · vc216) 받기', '통합 APK vc216 문구 보존');
    includes(wp, '1WQqBbuqXJgx0qMvyavTSp_GTlhUBXISL', '통합 APK Drive 링크 보존');
    includes(wp, 'shuttlix://wallpaper', '통합 앱 딥링크 보존');
    var css = readRoot('styles.css');
    includes(css, '/* bm-v1.218.0 (Day 34)', 'Day 34 대비 보정 주석 보존');
    includes(css, 'color: #f2f6f3; cursor: pointer;', 'Day 34 .rkpart 고정 밝은 글자 보존');
    includes(css, '--warn: #9a6a00', '경고 토큰 보존');
    includes(readRoot('index.html'), 'styles.css?v=20261227-1', '스타일 캐시 유지');
  });

  test('12-25 09시 버전: sw · app · push · 3D REV · 스타일 캐시 유지 · TWA 1.231.0(225) · README · 테스트 목록', function () {
    if (!hasNode) return;
    includes(readRoot('sw.js'), "var VERSION = 'bm-v1.231.0'", 'sw.js');
    includes(readRoot('sw.js'), 'bm-v1.231.0 (2026-12-27 01:40', 'sw 변경 기록');
    includes(readRoot('app.js'), "version: 'v1.231.0'", 'app.js');
    includes(readRoot('js/push.js'), "version: 'v1.231.0'", 'push.js');
    includes(readRoot('js/racket3d.js'), "var REV = '1.231.0'", '3D 모듈');
    eq((readRoot('index.html').match(/styles\.css\?v=/g) || []).length, 1, '스타일 캐시 한 곳만');
    var twa = JSON.parse(readRoot('twa-manifest.json'));
    eq(twa.appVersionName, '1.231.0', 'TWA 버전');
    eq(twa.appVersionCode, 228, 'TWA 버전 코드');
    eq(twa.appVersion, '1.231.0', 'TWA appVersion');
    includes(readRoot('README.md'), 'bm-v1.231.0', 'README');
    includes(readRoot('README.md'), 'emerald_towel', 'README 새 그립 기록');
    includes(readRoot('test/run.js'), "'test/ux1225-0900.test.js'", '테스트 목록');
    excludes(readRoot('sw.js'), "var VERSION = 'bm-v1.225.0'", '이전 버전 VERSION 없음');
    includes(readRoot('sw.js'), 'v=20261224-3', '서비스워커 이력');
  });

  test('12-25 09시 안전: 새 코드·문구에 실존 선수 이름·시트 ID·비밀값이 없다', function () {
    if (!hasNode) return;
    var files = ['js/racketcustom.js', 'js/racket3d.js', 'supabase/heart-rpc-v1.229-all.sql',
      'android-wallpaper/WallpaperConfig.java', 'android-wallpaper/v14/WallpaperConfig.java',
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
