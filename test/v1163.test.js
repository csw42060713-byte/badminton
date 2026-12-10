/* ============================================================
 * test/v1163.test.js — bm-v1.164.0 (2026-12-10 오전 9시 정기 수정)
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

  /* =========================================================
   * 1. 신규 그립 — 민트 쿠션
   * ========================================================= */

  test('v1.164 파츠: 민트 쿠션(레어 ❤2 · 민트 논슬립)이 그립 20번째로 더해졌다', function () {
    var RC = BM.racketcustom;
    var list = RC.itemsOf('grip');
    eq(list.length, 20, '그립 20종');
    eq(list[list.length - 1].id, 'mintcushion', '맨 끝에 더한다(기존 순서 그대로)');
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
    eq(total, 90, '파츠 90종(모션 포함)');
    eq(Object.keys(RC.BODIES).length, 4, '바디 4종');
    eq(RC.MOTIONS.length, 5, '모션 5종');
    eq(total + Object.keys(RC.BODIES).length, 94, '앱 94품목');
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
    var cfg = readRoot('android-wallpaper/WallpaperConfig.java');
    includes(cfg, 'GRIPS.put("mintcushion", 0xFF7FE3C4);', '대표색 민트');
    includes(cfg, 'GRIP_WEAVE.put("mintcushion", "towel");', '쿠션 결');
    includes(cfg, '{"mintcushion", "민트 쿠션"}', '설정창 목록');
    includes(cfg, 'GRIPS.put("mint", 0xFFA8E6CF);', '기존 파스텔 민트 그대로');
    /* 바탕화면은 gripColor 를 그대로 칠합니다(새 색도 같은 길) */
    includes(readRoot('android-wallpaper/WallpaperArt.java'), 'gripColor', '그립 색 그리기');
  });

  test('v1.164 SQL: heart-rpc-v1.164-all.sql — 앱 가격표 94품목과 1:1', function () {
    if (!hasNode) return;
    var RC = BM.racketcustom;
    var sql = readRoot('supabase/heart-rpc-v1.164-all.sql');
    includes(sql, 'heart-rpc-v1.164-all.sql — bm-v1.164.0', '파일 머리');
    includes(sql, '94품목', '품목 수');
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
    eq(Object.keys(app).length, 94, '앱 94품목');
    eq(Object.keys(db).length, 94, '서버 94품목');
    Object.keys(app).forEach(function (key) { eq(db[key], app[key], key + ' 가격'); });
    Object.keys(db).forEach(function (key) { ok(app[key] != null, '서버에만 있는 품목 없음: ' + key); });
    /* 지난 파일은 그대로 — 되돌리기 쉽게 남겨 둡니다 */
    ok(readRoot('supabase/heart-rpc-v1.158-all.sql').indexOf('bm_racket_price') > 0, '지난 가격표 파일 유지');
  });

  /* =========================================================
   * 4. 보호
   * ========================================================= */

  test('v1.164 보호: 새 코드·문구에 실존 선수 이름이 없다', function () {
    var files = ['js/racketcustom.js', 'js/racket3d.js', 'js/ads.js', 'js/domain.js', 'supabase/heart-rpc-v1.164-all.sql',
      'android-wallpaper/WallpaperConfig.java', 'app.js'];
    files.forEach(function (f) {
      var src = readRoot(f);
      ['김원호', '안세영', '서승재'].forEach(function (n) {
        excludes(src, n, f + ' 에 ' + n + ' 없음');
      });
    });
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
