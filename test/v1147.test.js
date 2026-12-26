/* ============================================================
 * test/v1147.test.js — bm-v1.146.0 · 2026-12-06 09:00 정기 수정
 *
 *   ① 커스텀 라켓 — 신규 참 `번개 태그(bolt_tag)` 2❤ 레어
 *      · 금빛 메탈 태그 + 라임 번개, 손잡이 끝에서 흔들리는 참(참 9종 · 전체 90품목)
 *      · 2D 미니 라켓(SVG) · 3D 쇼룸 · 3D 텍스처 없는 라켓 그림 · 공유 카드(캔버스)
 *        · 안드로이드 바탕화면(WallpaperConfig 팔레트·목록, WallpaperArt 고리→태그→번개)
 *      · 서버 가격표 supabase/heart-rpc-v1.174-all.sql(90품목)과 1:1
 *   ② 하트 충전 시트 — 오늘 광고 5회를 다 봤을 때의 대체 적립 경로
 *      · 실제로 하트가 들어오는 길만: 출석 체크 · 내 체육관 후기 ❤ 좋아요(하루 3개) · 연속 출석 보너스
 *      · 지인 코드는 친구만 추가되고 하트가 지급되지 않아 적지 않는다(사실대로)
 *      · 줄마다 44px 이상 · 320px 폭에서 줄바꿈
 *   ③ v7 바탕화면 복원 뒤 남아 있던 테스트 30건 정리 — 이번 파일과 함께 전체 통과
 *   ④ 버전 동기화 (sw · app · push · 3D rev · 스타일 캐시 · TWA · README · 테스트 목록)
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

  /* 캔버스 흉내 — 실제 2D 페인터가 새 참에서 예외 없이 그리는지 봅니다 */
  function mockCanvas() {
    var log = { fills: [], strokes: 0, alphas: [] };
    function grad() { return { addColorStop: function () {} }; }
    var g = {
      fillStyle: '', strokeStyle: '', lineWidth: 1, font: '800 24px sans', textAlign: 'left',
      globalAlpha: 1, shadowColor: '', shadowBlur: 0, letterSpacing: '0px', lineCap: '', lineJoin: '',
      clearRect: function () {}, fillRect: function () {}, rect: function () {}, strokeRect: function () {},
      beginPath: function () {}, moveTo: function () {}, lineTo: function () {}, closePath: function () {},
      arc: function () {}, arcTo: function () {}, ellipse: function () {},
      quadraticCurveTo: function () {}, bezierCurveTo: function () {},
      rotate: function () {}, translate: function () {}, scale: function () {},
      save: function () {}, restore: function () {}, clip: function () {},
      fill: function () { log.fills.push(g.fillStyle); log.alphas.push(g.globalAlpha); },
      stroke: function () { log.strokes++; },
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
   * 1. 신규 참 — 번개 태그
   * ========================================================= */

  test('v1.145 파츠: 번개 태그(레어 ❤2 · 금빛 태그 + 라임 번개)가 참 9번째로 더해졌다', function () {
    var list = RC.itemsOf('charm');
    eq(list.length, 13, '참 13종(에메랄드 윙까지)');
    eq(list.map(function (it) { return it.id; }).join(','), 'none,medal,attend30,streak,ace,pearl,comet,goldshuttle,bolt_tag,wing_tag,cobalt_wing,crimson_wing,emerald_wing', '순서(기존 참은 그대로, 새 참은 맨 뒤)');
    var it = RC.itemOf('charm', 'bolt_tag');
    ok(it, 'bolt_tag 파츠');
    eq(it.name, '번개 태그', '이름');
    eq(it.heart, 2, '2하트(레어)');
    eq(RC.priceOf('charm', 'bolt_tag'), 2, '가격표 2하트');
    eq(it.rarity, 'rare', '등급 레어');
    eq(it.color, '#f2c14e', '금빛 태그');
    eq(it.color2, '#c6f24e', '라임 번개');
    includes(it.note || '', '번개', '특징 한 줄');
    /* 기존 보호 — 여섯 칸 · 무료 1종 · 기존 참 가격 그대로 */
    eq(RC.SLOTS.join(','), 'frame,string,grip,stencil,charm,effect', '파츠 6칸 그대로');
    eq(RC.priceOf('charm', 'goldshuttle'), 3, '골드 셔틀 참 3하트 그대로');
    eq(RC.priceOf('charm', 'comet'), 6, '프리즘 코멧 6하트 그대로');
    eq(RC.isUnlocked(RC.blankCustom(), 'charm', 'bolt_tag'), false, '기본은 잠김');
    eq(RC.normalizeCustom({ charm: 'bolt_tag', unlocked: ['charm:bolt_tag'] }).charm, 'bolt_tag', '연 뒤에는 그대로');
  });

  test('v1.145 2D: 미니 라켓(SVG)이 금빛 태그·라임 번개·고리를 그린다', function () {
    var svg = RC.svg({ charm: 'bolt_tag', unlocked: ['charm:bolt_tag'] });
    includes(svg, 'f2c14e', '금빛 태그');
    includes(svg, 'c6f24e', '라임 번개');
    includes(svg, '<rect x="36.1" y="62.2"', '둥근 사각 태그');
    includes(svg, 'M41.6 63.3', '번개 폴리곤');
    var plain = RC.svg({ charm: 'none' });
    ok(svg.length > plain.length, '참이 더해진다');
    /* 기존 참은 그대로 */
    includes(RC.svg({ charm: 'goldshuttle', unlocked: ['charm:goldshuttle'] }), 'M36.1 61.4', '골드 셔틀 참 그대로');
    includes(RC.svg({ charm: 'comet', unlocked: ['charm:comet'] }), 'M40 60.4', '프리즘 코멧 그대로');
  });

  test('v1.145 공유 카드: 캔버스 라켓도 태그와 번개를 그린다 — 예외 없이', function () {
    var tag = mockCanvas();
    RC.drawRacket(tag.ctx, 200, 240, 320, { charm: 'bolt_tag', unlocked: ['charm:bolt_tag'] },
      { level: 'prime', rot: -0.4, alpha: 0.99, rim: true });
    var plain = mockCanvas();
    RC.drawRacket(plain.ctx, 200, 240, 320, { charm: 'none' }, { level: 'prime', rot: -0.4, alpha: 0.99, rim: true });
    ok(tag.log.fills.length > plain.log.fills.length, '참 면이 더 그려진다: ' + tag.log.fills.length + ' > ' + plain.log.fills.length);
    ok(tag.log.fills.indexOf('#f2c14e') >= 0, '금빛 태그 면');
    ok(tag.log.fills.indexOf('#c6f24e') >= 0, '라임 번개 면');
    eq(tag.ctx.globalAlpha, 0.99, '그리기 뒤 알파 복구(넘긴 값 그대로)');
  });

  test('v1.145 3D: 쇼룸이 금속 태그 + 라임 번개 세 마디로 그리고, 색 두 개를 받는다', function () {
    if (!hasNode) return;
    var r3 = readRoot('js/racket3d.js');
    includes(r3, "} else if (look.charm.id === 'bolt_tag') {", '3D 참 가지');
    includes(r3, "var tagLime = look.charm.color2 || '#c6f24e';", '라임 보조색');
    includes(r3, 'new T.BoxGeometry(7.2, 8.8, 0.95)', '금속 태그 판');
    includes(r3, 'new T.TorusGeometry(1.25, 0.34, 8, 18)', '고리');
    includes(r3, 'var boltSeg = [', '번개 세 마디 좌표');
    includes(r3, 'emissiveIntensity: 0.55', '번개 은은한 발광');
    includes(r3, "charm: { id: c.charm, color: charmIt.color || '#f2c14e', color2: charmIt.color2 || '' },", 'look 이 두 색을 넘긴다');
    /* 3D 텍스처가 없는 환경의 라켓 그림 — 같은 번개 폴리곤 */
    var rc = readRoot('js/racketcustom.js');
    includes(rc, 'function boltTagBoltPts(', '번개 폴리곤 한 벌');
    includes(rc, "if (kind === 'bolt_tag') {", '소프트웨어 3D 참 가지');
    includes(rc, "pts: boltTagBoltPts(end.x, end.y, endZ + 1.2", '태그 위 번개');
    /* 기존 보호 */
    ["'medal'", "'attend30'", "'streak'", "'comet'", "'goldshuttle'"].forEach(function (id) {
      includes(r3, 'look.charm.id === ' + id, '기존 3D 참 ' + id);
    });
  });

  test('v1.145 바탕화면: 웹 설정 JSON 과 Java 파츠 표가 bolt_tag 를 함께 안다', function () {
    var W = BM.wallpaper;
    var cfg = W.configOf(stateWith(RC.normalizeCustom({ charm: 'bolt_tag', unlocked: ['charm:bolt_tag'] })), 'spin');
    eq(cfg.charm, 'bolt_tag', '설정에 bolt_tag');
    eq(cfg.charmColor, '#f2c14e', '같은 금빛 대표색');
    if (!hasNode) return;
    var java = readRoot('android-wallpaper/v14/WallpaperConfig.java');
    includes(java, 'CHARMS.put("bolt_tag", 0xFFF2C14E);', 'Java 팔레트');
    includes(java, '{"bolt_tag", "번개 태그"}', 'Java 설정창 목록');
    var art = readRoot('android-wallpaper/v14/WallpaperArt.java');
    includes(art, '"bolt_tag".equals(id)', 'Java 그림 가지');
    includes(art, 'int lime = 0xFFC6F24E;', '라임 번개 색');
    /* 웹과 Java 목록 순서가 같아야 같은 자리에서 찾습니다 */
    var webIds = RC.itemsOf('charm').map(function (it) { return it.id; }).join(',');
    var at = java.indexOf('CHARM_PRESETS = {');
    var javaOrder = at >= 0 ? java.slice(at, java.indexOf('};', at)) : '';
    ok(javaOrder.length > 50, 'Java 참 목록 블록');
    RC.itemsOf('charm').forEach(function (it) {
      includes(javaOrder, '"' + it.id + '"', 'Java 순서 ' + it.id);
    });
    ok(webIds.indexOf('bolt_tag') > webIds.indexOf('goldshuttle'), '웹 순서도 골드 셔틀 뒤');
    ok(webIds.indexOf('wing_tag') > webIds.indexOf('bolt_tag'), '웹 순서도 번개 태그 뒤');
  });

  test('v1.145 SQL: heart-rpc-v1.146-all.sql 이 앱 가격표 92품목과 1:1', function () {
    if (!hasNode) return;
    var sql = readRoot('supabase/heart-rpc-v1.229-all.sql');
    includes(sql, 'heart-rpc-v1.229-all.sql — bm-v1.229.0', '파일 머리');
    includes(sql, 'bm_racket_price', '가격표 함수');
    includes(sql, 'heart_balance', '잔액 함수 포함');
    includes(sql, 'grant execute on function public.heart_balance', '권한');
    excludes(sql, 'drop table', '표를 지우지 않는다');
    includes(sql, "when 'charm:bolt_tag' then 2", 'SQL 번개 태그 2❤');
    includes(sql, "when 'charm:goldshuttle' then 3", '지난 참 가격 그대로');
    includes(sql, "when 'stencil:wing'   then 2", '지난 스피드 윙 그대로');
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
    ok(readRoot('supabase/heart-rpc-v1.154-all.sql').indexOf('bm_racket_price') > 0, '지난 가격표 파일 유지');
  });

  /* =========================================================
   * 2. 하트 충전 시트 — 광고 한도 소진 시 대체 적립 경로
   * ========================================================= */

  var exhausted = {
    balance: 1, adLimit: 5, adUsedToday: 5, adRemaining: 0, nextAdAt: 0, adReward: 1,
    canCheckIn: false, checkinReward: 1, checkedInToday: true,
    checkinStreak: 5, streakBonus: { left: 2, amount: 2 },
    reviewLike: { today: 1, perDay: 3, gain: 1 }
  };

  test('v1.145 하트 시트: 광고가 남아 있으면 대체 경로 블록은 없다(있을 때만)', function () {
    var A = BM.ads;
    var live = A.getStatus({ adLimit: 5, adUsedToday: 2, nextAdAt: 0, adReward: 1, canCheckIn: true, checkinReward: 1 });
    eq(A.altEarnRows(live).length, 0, '남은 광고가 있으면 빈 목록');
    eq(A.altEarnHtml(live), '', '블록도 빈 글자');
    eq(A.altEarnText(live), '', '한 줄 요약도 없음');
  });

  test('v1.145 하트 시트: 하루 5회를 다 봤으면 실제 적립 경로 세 줄이 선다', function () {
    var A = BM.ads;
    var live = A.getStatus(exhausted, Date.now());
    var rows = A.altEarnRows(live);
    eq(rows.length, 3, '출석 · 후기 좋아요 · 연속 보너스');
    eq(rows.map(function (r) { return r.k; }).join(','), 'checkin,review,streak', '순서');
    includes(rows[0].d, '오늘 완료', '출석은 오늘 완료를 사실대로');
    includes(rows[1].d, '좋아요', '후기 좋아요 설명');
    includes(rows[1].d, '1/3', '오늘 1/3');
    includes(rows[1].d, '최대 2개', '남은 좋아요 수');
    includes(rows[2].d, '5일 연속', '연속 출석');
    eq(rows[2].n, '+2', '보너스 +2');

    var html = A.altEarnHtml(live);
    includes(html, 'data-alt-earn', '블록 표시');
    includes(html, '오늘 광고 5/5회를 다 봤어요', '한도 소진을 분명히');
    includes(html, 'data-alt="review"', '후기 줄');
    includes(html, '내일 0시 이후 광고 5회가 다시 채워져요', '내일 길 안내');
    /* 지인 코드는 하트가 지급되지 않으므로 약속하지 않습니다 */
    excludes(html, '지인', '없는 적립 경로는 적지 않는다');
    excludes(html, '친구 코드', '친구 코드는 하트가 아니다');
    includes(A.altEarnText(live), '출석·후기 좋아요로 더 모아요', 'MY 카드 한 줄');
  });

  test('v1.145 하트 시트: 광고가 꺼진 환경(한도 0)도 대체 경로를 보여 준다', function () {
    var A = BM.ads;
    var live = A.getStatus({ adLimit: 0, adUsedToday: 0, adRemaining: 0, adReward: 1, canCheckIn: true, checkinReward: 1 });
    var rows = A.altEarnRows(live);
    ok(rows.length >= 2, '출석·후기 좋아요는 남는다');
    includes(A.altEarnHtml(live), '이렇게 더 모아요', '블록');
  });

  test('v1.145 하트 시트: 블록은 본문에 붙고, 마지막 광고 뒤 그 자리에서 나타난다', function () {
    if (!hasNode) return;
    var ads = readRoot('js/ads.js');
    includes(ads, "'<div class=\"charge\">' + rowsHtml(s) + '</div>' +\n        /* bm-v1.146.0", '충전 줄 바로 아래');
    includes(ads, 'altEarnHtml(s) +', '본문에 블록');
    includes(ads, "var oldAlt = wrap.querySelector('[data-alt-earn]');", '1초 타이머가 블록을 확인');
    includes(ads, "if (charge && charge.insertAdjacentHTML) charge.insertAdjacentHTML('afterend', altHtml);", '그 자리에서 붙인다');
    /* getStatus 가 후기 좋아요 상태를 넘긴다 */
    includes(ads, 'reviewLike: h.reviewLike || null', '후기 좋아요 상태 전달');
    var my = readRoot('js/views/my.js');
    includes(my, 'BM.ads.altEarnText(sum)', 'MY 하트 카드 한 줄');
    includes(my, 'data-alt-earn', 'MY 카드 표시');
  });

  test('v1.145 터치: 대체 경로 줄도 44px 이상 · 320px에서 줄바꿈', function () {
    if (!hasNode) return;
    var css = readRoot('styles.css');
    includes(css, '.altcharge {', '블록 스타일');
    includes(css, '.altcharge__row {', '줄');
    includes(css, 'min-height: 44px;', '44px 이상');
    includes(css, 'flex-wrap: wrap;', '좁은 폭에서 줄바꿈');
    includes(css, 'min-width: 0;', '가로 넘침 방지');
    includes(css, '.charge__row {', '기존 충전 줄');
    includes(css, 'min-height: 54px;', '기존 충전 줄 54px');
  });

  test('v1.145 txId 보호: 같은 시청 건은 두 번 적립되지 않는다(기존 방어 그대로)', function () {
    if (!hasNode) return;
    var ads = readRoot('js/ads.js');
    var store = readRoot('js/store.js');
    includes(ads, 'actions.watchAd({ verified: true, adUnit: r.adUnit, txId: r.txId })', '결과 → 적립에 txId 를 넘긴다');
    includes(ads, 'actions.watchAd({ verified: true, adUnit: unit, txId: id })', '네이티브 콜백도 txId');
    includes(store, 'duplicate', '중복 사유');
    var dom = readRoot('js/domain.js');
    includes(dom, 'cleanTxId', 'txId 정리 규칙');
  });

  /* =========================================================
   * 3. 버전 · 금지어
   * ========================================================= */

  test('v1.145 버전: sw · app · push · 3D rev · 스타일 캐시 · TWA · README · 테스트 목록', function () {
    if (!hasNode) return;
    includes(readRoot('sw.js'), "var VERSION = 'bm-v1.231.0'", 'sw 버전');
    includes(readRoot('app.js'), "version: 'v1.231.0'", 'app 버전');
    includes(readRoot('js/push.js'), "version: 'v1.231.0'", 'push 버전');
    includes(readRoot('js/racket3d.js'), "var REV = '1.231.0'", '3D rev');
    includes(readRoot('index.html'), 'styles.css?v=20261227-2', '스타일 캐시 키');
    var twa = JSON.parse(readRoot('twa-manifest.json'));
    eq(twa.appVersionName, '1.231.0', 'TWA 이름');
    eq(twa.appVersionCode, 228, 'TWA 코드');
    includes(readRoot('README.md'), 'bm-v1.168.0', 'README 이력');
    includes(readRoot('test/run.js'), 'test/v1147.test.js', '테스트 목록');
    includes(readRoot('js/wallpaper.js'), 'bm-v1.133.0', 'wallpaper.js 버전 표기(그대로)');
  });

  test('v1.145 보호: 새 코드·문구에 실존 선수 이름이 없다', function () {
    if (!hasNode) return;
    ['js/racketcustom.js', 'js/racket3d.js', 'js/ads.js', 'js/views/my.js', 'styles.css',
      'android-wallpaper/v14/WallpaperConfig.java', 'android-wallpaper/v14/WallpaperArt.java',
      'supabase/heart-rpc-v1.196-all.sql'].forEach(function (f) {
      var src = readRoot(f);
      ['김원호', '안세영', '서승재'].forEach(function (n) { excludes(src, n, f + ' 에 ' + n + ' 없음'); });
    });
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
