/* ============================================================
 * test/v1144.test.js — bm-v1.162.0
 *
 *   2026-12-05 오전 9시 정기 수정(ideas.md 3순위)을 고정하는 테스트입니다.
 *
 *   1) 신규 스텐실 '스피드 윙'(wing · 레어 ❤2 · 은빛·금빛 날개 마크)
 *      · 2D 미니 라켓(SVG) · 2D 캔버스(공유 카드·라켓 그림) · 3D 거트 텍스처 · 바탕화면(Java 파츠 표)
 *      · 서버 가격표(supabase/heart-rpc-v1.174-all.sql) 89품목 1:1
 *   2) 하트 충전 시트(openHeartSheet) — 남은 횟수(K/5회) · 30초 쿨타임 1초 카운트다운 ·
 *      영구 부스트(+1) 표기 · 44px 터치 영역
 *   3) 광고 txId — 같은 시청 건 재전달 · 광고 중간 닫기 · 화면/네트워크 실패 시 중복 지급 차단
 *   4) 🎮 내 라켓으로 3D 랠리 치기 — wing 파츠도 ?c= 코드에 그대로 실린다
 *   5) 버전 · 배선 · 실존 선수 이름 금지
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

  var RC = BM.racketcustom;

  /* base64url → 글자 (앱 쪽 인코더와 짝을 맞춰 보는 테스트 전용 디코더) */
  function decodeB64url(s) {
    var B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
    var bits = 0, acc = 0, bytes = [];
    for (var i = 0; i < s.length; i++) {
      acc = (acc << 6) | B64.indexOf(s[i]);
      bits += 6;
      if (bits >= 8) {
        bits -= 8;
        bytes.push((acc >> bits) & 0xff);
      }
    }
    var out = '';
    for (i = 0; i < bytes.length;) {
      var b = bytes[i];
      if (b < 0x80) { out += String.fromCharCode(b); i++; }
      else if (b < 0xe0) { out += String.fromCharCode(((b & 31) << 6) | (bytes[i + 1] & 63)); i += 2; }
      else {
        out += String.fromCharCode(((b & 15) << 12) | ((bytes[i + 1] & 63) << 6) | (bytes[i + 2] & 63));
        i += 3;
      }
    }
    return out;
  }

  var ME = 'u_v1144_me';

  function clearStorage() {
    ['bm_rows_v1', 'bm_queue_v1', 'bm_queue_dead_v1', 'bm_dedupe_v1', 'bm_cache_v1', 'bm_seen_v1', 'bm_me_v1', 'bm_draft_v1']
      .forEach(function (k) { U.storage.removeItem(k); });
  }

  function freshStore() {
    clearStorage();
    U.writeJSON('bm_rows_v1', BM.fixtures.demo());
    var api = BM.api.createLocal({ latency: 0, meKey: ME, me: { nick: '나래', level: 'B조', discipline: '복식' } });
    var store = BM.store.createStore({ api: api });
    return store.actions.init().then(function () { return store; });
  }

  /* 캔버스 흉내 — 실제 2D 페인터가 wing 스텐실에서 예외 없이 그리는지 봅니다 */
  function mockCanvas() {
    var log = { fills: [], strokes: 0, ops: [], alphas: [] };
    function grad() { return { addColorStop: function () {} }; }
    var g = {
      fillStyle: '', strokeStyle: '', lineWidth: 1, font: '800 24px sans', textAlign: 'left',
      globalAlpha: 1, shadowColor: '', shadowBlur: 0, letterSpacing: '0px', lineCap: '', lineJoin: '',
      clearRect: function () {}, fillRect: function () {}, rect: function () {}, strokeRect: function () {},
      beginPath: function () {}, moveTo: function () {}, lineTo: function () {}, closePath: function () {},
      arc: function () {}, arcTo: function () {}, ellipse: function () {},
      quadraticCurveTo: function () { log.ops.push('q'); }, bezierCurveTo: function () {},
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
   * 1. 신규 스텐실 — 스피드 윙
   * ========================================================= */

  test('v1.142 파츠: 스피드 윙(레어 ❤2 · 은빛·금빛 날개)이 스텐실 8번째로 더해졌다', function () {
    var list = RC.itemsOf('stencil');
    eq(list.length, 13, '스텐실 13종(bm-v1.208.0 크림슨 크레스트까지)');
    var ids = list.map(function (it) { return it.id; }).join(',');
    eq(ids, 'none,x,bolt,crown,shuttle,star,wing,feather,starcrown,emerald_crest,cobalt_crest,crimson_crest,violet_crest', '순서(레전드는 맨 끝 그대로)');
    var wing = RC.itemOf('stencil', 'wing');
    ok(wing, 'wing 파츠');
    eq(wing.name, '스피드 윙', '이름');
    eq(RC.priceOf('stencil', 'wing'), 2, '2하트(레어)');
    eq(wing.rarity, 'rare', '등급 레어');
    eq(wing.color, '#e8c86a', '금빛 대표색');
    eq(wing.color2, '#dfe7ef', '은빛 보조색');
    includes(wing.note || '', '날개', '특징 한 줄');
    /* 기존 보호 — 여섯 칸·무료 1종·레전드 4하트 */
    eq(RC.SLOTS.join(','), 'frame,string,grip,stencil,charm,effect', '파츠 6칸 그대로');
    eq(list.filter(function (it) { return it.free; }).length, 1, '무료 1종 그대로');
    eq(RC.priceOf('stencil', 'starcrown'), 4, '스타 크라운 4하트 그대로');
    /* 열지 않은 사람은 입을 수 없고, 열면 그대로 유지됩니다 */
    eq(RC.isUnlocked(RC.blankCustom(), 'stencil', 'wing'), false, '기본은 잠김');
    var c = RC.normalizeCustom({ stencil: 'wing', unlocked: ['stencil:wing'] });
    eq(c.stencil, 'wing', '연 뒤에는 그대로');
  });

  test('v1.142 2D: 미니 라켓(SVG)이 헤드 양옆 날개를 금빛·은빛으로 그린다', function () {
    var svg = RC.svg({ stencil: 'wing', unlocked: ['stencil:wing'] });
    includes(svg, 'e8c86a', '금빛 깃');
    includes(svg, 'dfe7ef', '은빛 앞깃 선');
    /* 좌우 대칭 — 같은 깃이 왼쪽·오른쪽 두 번 그려집니다(미러) */
    var wingPaths = (svg.match(/M[\.\d-]+ [\.\d-]+Q/g) || []).length;
    ok(wingPaths >= 4, '깃 두 벌(좌우)이 채움+은빛 선으로: ' + wingPaths);
    includes(svg, 'Q', '곡선 깃');
    var plain = RC.svg({ stencil: 'none' });
    ok(svg.length > plain.length, '스텐실이 더해진다');
    /* 다른 스텐실은 그대로 (기존 보호) */
    includes(RC.svg({ stencil: 'crown', unlocked: ['stencil:crown'] }), 'M24 32L24 22', '왕관 그대로');
    includes(RC.svg({ stencil: 'starcrown', unlocked: ['stencil:starcrown'] }), 'M23.5 33.5', '스타 크라운 그대로');
  });

  test('v1.142 2D: 기록 공유 카드(캔버스 라켓)도 날개를 그린다 — 예외 없이', function () {
    var wing = mockCanvas();
    RC.drawRacket(wing.ctx, 200, 240, 320, { stencil: 'wing', unlocked: ['stencil:wing'] },
      { level: 'prime', rot: -0.4, alpha: 0.99, rim: true });
    var plain = mockCanvas();
    RC.drawRacket(plain.ctx, 200, 240, 320, { stencil: 'none' }, { level: 'prime', rot: -0.4, alpha: 0.99, rim: true });
    ok(wing.log.fills.length > plain.log.fills.length, '날개 면이 더 그려진다: ' + wing.log.fills.length + ' > ' + plain.log.fills.length);
    ok(wing.log.fills.indexOf('#e8c86a') >= 0, '금빛 면');
    /* 앞깃(0.82)과 뒷깃(0.52) 두 단계 — 은빛 선은 stroke 로 */
    ok(wing.log.alphas.indexOf(0.82) >= 0 && wing.log.alphas.indexOf(0.52) >= 0, '깃 두 단계 알파');
    ok(wing.log.strokes > plain.log.strokes, '은빛 앞깃 선이 더 그려진다');
    /* 그리기 뒤 알파는 반드시 1로 돌아옵니다(다른 파츠를 흐리게 만들지 않게) */
    eq(wing.ctx.globalAlpha, 1, '그리기 뒤 알파 복구');
  });

  test('v1.142 3D: 거트 텍스처에 wing 가지가 있고, 쇼룸 look 이 wing 을 받는다', function () {
    if (!hasNode) return;
    var r3 = readRoot('js/racket3d.js');
    includes(r3, "} else if (id === 'wing') {", '3D 스텐실 가지');
    includes(r3, 'var wingRows = [', '깃 좌표');
    includes(r3, 'var wk = { cx: 128, cy: 128', '텍스처 크기 매핑');
    includes(r3, "R0.itemOf('stencil', 'wing')", '은빛 색을 파츠 정의에서');
    includes(r3, "stencil: { id: c.stencil, color: stencilIt.color || '#f2c14e' }", 'look 매핑 그대로');
    includes(r3, "stencilTexture(look.stencil.id, look.stencil.color)", '텍스처 연결 그대로');
    /* 기존 보호 — 다른 스텐실 가지가 남아 있다 */
    ["'x'", "'bolt'", "'crown'", "'shuttle'", "'starcrown'"].forEach(function (id) {
      includes(r3, 'id === ' + id, '기존 스텐실 ' + id);
    });
  });

  test('v1.142 바탕화면: 웹 설정 JSON 과 Java 파츠 표가 wing 을 함께 안다', function () {
    var W = BM.wallpaper;
    var cfg = W.configOf(stateWith(RC.normalizeCustom({ stencil: 'wing', unlocked: ['stencil:wing'] })), 'spin');
    eq(cfg.stencil, 'wing', '설정에 wing');
    eq(cfg.stencilColor, '#e8c86a', '같은 금빛');
    if (!hasNode) return;
    var java = readRoot('android-wallpaper/v14/WallpaperConfig.java');
    includes(java, 'STENCILS.put("wing", 0xFFE8C86A);', 'Java 팔레트');
    includes(java, '{"wing", "스피드 윙"}', 'Java 설정창 목록');
    var art = readRoot('android-wallpaper/v14/WallpaperArt.java');
    includes(art, '"wing".equals(st)', 'Java 그림 가지');
    /* 웹 파츠 순서와 Java 설정창 순서가 같아야 같은 자리에서 찾습니다 */
    var webIds = RC.itemsOf('stencil').map(function (it) { return it.id; }).join(',');
    /* Java 설정창 목록 블록만 잘라 그 안의 순서를 봅니다(줄바꿈이 바뀌어도 같은 검사) */
    var atSt = java.indexOf('STENCIL_PRESETS = {');
    var javaOrder = atSt >= 0 ? java.slice(atSt, java.indexOf('};', atSt)) : '';
    ok(javaOrder.length > 50, 'Java 스텐실 목록 블록을 찾음');
    ['none', 'x', 'bolt', 'crown', 'shuttle', 'star', 'wing', 'starcrown'].forEach(function (id) {
      includes(javaOrder || java, '"' + id + '"', 'Java 순서 ' + id);
    });
    ok(javaOrder.indexOf('"wing"') > javaOrder.indexOf('"star"') &&
      javaOrder.indexOf('"wing"') < javaOrder.indexOf('"starcrown"'), 'Java 순서도 별 다음·레전드 앞');
    ok(webIds.indexOf('wing') > webIds.indexOf('star') && webIds.indexOf('wing') < webIds.indexOf('starcrown'), '웹 순서도 별 다음·레전드 앞');
  });

  test('v1.142 SQL: heart-rpc-v1.146-all.sql 이 앱 가격표 92품목과 1:1', function () {
    if (!hasNode) return;
    var sql = readRoot('supabase/heart-rpc-v1.229-all.sql');
    includes(sql, 'bm_racket_price', '가격표 함수');
    includes(sql, 'heart_balance', '잔액 함수 포함');
    includes(sql, 'grant execute on function public.heart_balance', '권한');
    excludes(sql, 'drop table', '표를 지우지 않는다');
    includes(sql, "when 'stencil:wing'   then 2", 'SQL 스피드 윙 2❤');
    includes(sql, "when 'string:titanium' then 2", '지난 티타늄 그레이도 그대로');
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
      (RC.PARTS[slot].items || []).forEach(function (it) {
        app[slot + ':' + it.id] = it.heart == null ? 0 : it.heart;
      });
    });
    Object.keys(RC.BODIES).forEach(function (id) {
      app['body:' + id] = RC.BODIES[id].heart == null ? 0 : RC.BODIES[id].heart;
    });
    eq(Object.keys(app).length, 109, '앱 96품목');
    Object.keys(app).forEach(function (key) { eq(db[key], app[key], key + ' 가격'); });
    Object.keys(db).forEach(function (key) { ok(app[key] != null, '서버에만 있는 품목 없음: ' + key); });
  });

  /* =========================================================
   * 2. 하트 충전 시트 — 남은 횟수 · 쿨타임 · 부스트 · 터치
   * ========================================================= */

  test('v1.142 하트 시트: 남은 횟수(N/5회)와 30초 쿨타임이 1초 단위로 바뀐다', function () {
    var A = BM.ads;
    var now = Date.now();
    var s = A.getStatus({ adLimit: 5, adUsedToday: 2, nextAdAt: now + 12000, adReward: 1 }, now);
    eq(s.adRemaining, 3, '남은 3회');
    eq(s.nextAdInSec, 12, '12초 남음');
    eq(s.canWatchAd, false, '쿨타임 중에는 못 봄');
    eq(A.adLeftText(s), '오늘 3/5회 남음', '남은 횟수 한 줄');
    eq(A.adMeterText(s), '남은 3/5회 · 다음 광고까지 12초', '광고 줄');
    eq(A.adText(s), '다음 광고까지 12초', '짧은 줄');

    /* 1초 뒤·쿨타임이 끝난 순간 — 같은 객체로 다시 계산해도 지금 값을 돌려줍니다 */
    var s2 = A.getStatus({ adLimit: 5, adUsedToday: 2, nextAdAt: now + 12000, adReward: 1 }, now + 1000);
    eq(s2.nextAdInSec, 11, '1초 줄어듦');
    var s3 = A.getStatus({ adLimit: 5, adUsedToday: 2, nextAdAt: now + 12000, adReward: 1 }, now + 12000);
    eq(s3.nextAdInSec, 0, '0초');
    eq(s3.canWatchAd, true, '끝나면 바로 볼 수 있다');
    includes(A.adMeterText(s3), '지금 바로 +1', '끝나면 지금 바로');
    eq(A.adLeftText(s3), '오늘 3/5회 남음', '남은 횟수는 그대로');

    /* 오늘 다 봤을 때 */
    var s4 = A.getStatus({ adLimit: 5, adUsedToday: 5, nextAdAt: 0, adReward: 1 }, now);
    eq(s4.canWatchAd, false, '남은 0회');
    includes(A.adMeterText(s4), '오늘 모두 받았어요', '다 봤다는 말');
    eq(A.adText(s4), '오늘 모두 받았어요', '짧은 줄도 같게');
  });

  test('v1.142 하트 시트: 영구 부스트(+1)와 오늘의 부스트가 다른 줄로 보인다', function () {
    var A = BM.ads;
    var boosted = A.getStatus({
      adLimit: 5, adUsedToday: 0, nextAdAt: 0, adReward: 2,
      boost: { equipped: true, bonus: 1 }, dailyBoostLeft: 1, dailyBoostAmount: 1, canCheckIn: true, checkinReward: 1
    });
    eq(A.boostText(boosted), '영구 하트 부스트 적용 중(+1) · 출석·광고 적립에 계속 붙어요', '영구 부스트 줄');
    includes(A.dailyBoostText(boosted), '오늘 첫 광고 보너스(무료)', '첫 광고 보너스는 다른 줄');
    includes(A.adMeterText(boosted), '광고 2 + 첫 광고 보너스 1', '나뉨을 괄호로');
    eq(A.boostText({ boost: { equipped: false, bonus: 1 } }), '', '안 켰으면 빈 줄');

    if (!hasNode) return;
    var ads = readRoot('js/ads.js');
    includes(ads, "var sub = wrap.querySelector('[data-ad-sub]');", '1초마다 광고 줄 다시 씀');
    includes(ads, "if (alt) alt.textContent = adLeftText(s);", '남은 횟수 줄도 다시 씀');
    includes(ads, "var dl = wrap.querySelector('[data-daily-boost]');", '오늘의 부스트 줄도');
    includes(ads, "if (s.nextAdInSec <= 0) stop();", '쿨타임이 끝나면 타이머를 멈춘다(누수 방지)');
    includes(ads, "if (!wrap || (typeof wrap.isConnected === 'boolean' && !wrap.isConnected)) return;", '닫힌 시트는 다시 그리지 않는다');
  });

  test('v1.142 하트 시트: 보조 버튼도 44px 터치 영역', function () {
    if (!hasNode) return;
    var css = readRoot('styles.css');
    includes(css, '.charge__row {', '충전 줄');
    includes(css, 'min-height: 54px;', '충전 줄 54px(44px 이상)');
    includes(css, '.sheet .linkbtn[data-charge="my"]', '시트 안 보조 링크');
    includes(css, 'min-height: 44px;', '보조 링크도 44px');
    var ads = readRoot('js/ads.js');
    includes(ads, 'data-charge="my"', 'MY 로 가는 길');
    includes(ads, 'data-charge="continue"', '이어서 하기');
  });

  /* =========================================================
   * 3. 광고 txId — 재전달·중간 닫기·실패
   * ========================================================= */

  test('v1.142 광고: 같은 txId 를 다시 보내도 두 번 적립되지 않는다', function () {
    return freshStore().then(function (store) {
      var before = store.state.data.hearts.balance;
      var r1 = store.actions.watchAd({ verified: true, adUnit: 'heart_reward', txId: 'tx-v1144-same' });
      ok(r1.ok, '첫 적립');
      store.state.locks = {};
      var r2 = store.actions.watchAd({ verified: true, adUnit: 'heart_reward', txId: 'tx-v1144-same' });
      eq(r2.ok, false, '같은 tx 재전달은 막힘');
      eq(r2.reason, 'duplicate', '이유 duplicate');
      eq(store.state.data.hearts.balance, before + r1.gained, '하트는 한 번만');
      /* 슬롯이 달라도 같은 시청 건이면 한 번 */
      store.state.locks = {};
      var r3 = store.actions.watchAd({ verified: true, adUnit: 'heart_boost', txId: 'tx-v1144-same' });
      eq(r3.reason, 'duplicate', '슬롯이 달라도 duplicate');
      eq(store.state.data.hearts.balance, before + r1.gained, '그대로');
      return store.flush();
    });
  });

  test('v1.142 광고: 중간에 닫거나 화면이 없으면 하트가 늘지 않는다', function () {
    var keepUi = BM.ui;
    return freshStore().then(function (store) {
      BM.app = BM.app || {};
      BM.app.ctx = { store: store };
      var before = store.state.data.hearts.balance;
      BM.ui = {
        hasDom: true,
        openSheet: function () { return null; },   /* 시트를 못 띄운 경우 */
        closeSheet: function () {},
        toast: function () {}
      };
      return BM.ads.watchForHeart({ store: store }, { unit: 'heart_reward', silent: true }).then(function (r) {
        ok(!r.ok, '보상 없음');
        eq(store.state.data.hearts.balance, before, '잔액 그대로');
        var adRows = store.state.rows.map(function (x) { return Array.isArray(x) ? D.fromRow(x) : x; })
          .filter(function (x) { return x.type === '광고하트' && x.userKey === ME; }).length;
        eq(adRows, 0, '광고하트 행이 생기지 않는다');
        BM.ui = keepUi;
        /* 화면이 아예 없는 환경(테스트)도 같은 결론 */
        return BM.ads.showRewarded({ unit: 'heart_reward' }).then(function (rr) {
          eq(rr.rewarded, false, '화면 없음');
          eq(rr.reason, 'no_dom', '이유 no_dom');
          eq(store.state.data.hearts.balance, before, '잔액 그대로(2)');
          return store.flush();
        });
      }, function (e) {
        BM.ui = keepUi;
        throw e;
      });
    }).then(function (v) { BM.ui = keepUi; return v; }, function (e) { BM.ui = keepUi; throw e; });
  });

  test('v1.142 광고: 한도·쿨타임·동시 실행 잠금과 안내 이유가 그대로다 (기존 보호)', function () {
    return freshStore().then(function (store) {
      var first = store.actions.watchAd({ verified: true, adUnit: 'heart_reward', txId: 'tx-v1144-a' });
      ok(first.ok, '첫 광고');
      store.state.locks = {};
      var cool = store.actions.watchAd({ verified: true, adUnit: 'heart_reward', txId: 'tx-v1144-b' });
      eq(cool.reason, 'cooldown', '30초 간격');
      eq(cool.retryAfter > 0, true, '남은 초 안내');
      /* 진행 중 잠금 */
      store.state.locks = {};
      var act = readRoot('js/ads.js');
      includes(act, 'if (inFlight) {', '동시 실행 잠금');
      includes(act, "reason: 'in_flight'", '잠금 이유');
      return store.flush();
    });
  });

  /* =========================================================
   * 4. 🎮 내 라켓으로 3D 랠리 치기 — wing 파츠
   * ========================================================= */

  test('v1.142 연결: ?c= 코드에 wing 스텐실이 그대로 실린다', function () {
    var c = RC.normalizeCustom({ stencil: 'wing', unlocked: ['stencil:wing'], body: 'power77' });
    eq(c.stencil, 'wing', 'wing 장착');
    var url = RC.play3dUrl(c);
    ok(url.indexOf(RC.GAME3D_URL + '?c=') === 0, '게임 주소 + ?c=');
    var code = url.slice((RC.GAME3D_URL + '?c=').length);
    ok(/^[A-Za-z0-9_-]+$/.test(code), 'base64url 문자만');
    var o = JSON.parse(decodeB64url(code));
    eq(o.stencil, 'wing', '게임이 읽는 8칸에 wing');
    eq(o.body, 'power77', '바디도 그대로');
    /* 게임 쪽 파츠 표에 wing 이 있어야 '모르는 파츠'로 빠지지 않습니다(배포본은 게임 저장소) */
    includes(RC.play3dCode(c), '"stencil":"wing"', 'JSON 에 그대로');
  });

  /* =========================================================
   * 5. 버전 · 배선
   * ========================================================= */

  test('v1.142 버전: sw · app · push · racket3d · 스타일 캐시 · TWA · README', function () {
    if (!hasNode) return;
    includes(readRoot('sw.js'), "var VERSION = 'bm-v1.231.0'", 'sw 버전');
    includes(readRoot('app.js'), "version: 'v1.231.0'", 'app 버전');
    includes(readRoot('js/push.js'), "version: 'v1.231.0'", 'push 버전');
    includes(readRoot('js/racket3d.js'), "var REV = '1.231.0'", 'racket3d REV');
    includes(readRoot('index.html'), 'styles.css?v=20261227-2', '스타일 캐시 키');
    var twa = JSON.parse(readRoot('twa-manifest.json'));
    eq(twa.appVersionName, '1.231.0', 'TWA 이름');
    eq(twa.appVersionCode, 228, 'TWA 코드(+1)');
    includes(readRoot('README.md'), 'bm-v1.168.0', 'README 변경 이력');
    includes(readRoot('test/run.js'), 'test/v1144.test.js', '테스트 목록');
  });

  test('v1.142 보호: 새 코드·문구에 실존 선수 이름이 없다', function () {
    if (!hasNode) return;
    var files = ['js/racketcustom.js', 'js/racket3d.js', 'supabase/heart-rpc-v1.196-all.sql',
      'android-wallpaper/v14/WallpaperConfig.java', 'android-wallpaper/v14/WallpaperArt.java', 'sw.js'];
    ['김원호', '안세영', '서승재'].forEach(function (n) {
      files.forEach(function (f) { excludes(readRoot(f), n, f + ' 에 ' + n + ' 없음'); });
    });
  });

})(typeof globalThis !== 'undefined' ? globalThis : this);
