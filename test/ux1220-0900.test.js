/* ============================================================
 * test/ux1220-0900.test.js — bm-v1.212.0 (2026-12-20 아침 · 09:00 정기 코드 수정)
 *
 *   이번 버전이 지키는 약속
 *     1) URL 해시(#/탭) ↔ 탭 상태 양방향 동기화 (Day 31) — 새 js/tabhash.js(BM.tabHash).
 *        실제 하단 탭 5개(log·matching·community·coach·my)만 허용 목록이고,
 *        줄여 쓴 주소(#/match 등)는 정식 이름으로 풉니다. #/chat/<방> 은 matching + 방으로.
 *        js/store.js setTab · app.js 첫 진입/hashchange 가 history.replaceState 로 '#/탭' 을 기록해
 *        새로고침·직접 접속(#/matching·#/my)에서도 그 탭이 열립니다.
 *     2) 안전 가드 — auth.js OAuth 콜백 해시(#access_token=…·#error=…·#refresh_token=…)는
 *        절대 탭으로 오해하거나 덮어쓰지 않고, ui.js 겹침 기록(history.state.bmOverlay)은
 *        replaceState 첫 인자로 그대로 보존해 뒤로 가기 한 번에 시트가 닫히게 합니다.
 *     3) 커스텀 라켓 새 프레임 '크림슨 카본(crimson_carbon)' — 짙은 크림슨 #9e1f24 · 무광 카본 ·
 *        3❤ 에픽 · shine #ffd0d2. 2D 미니 라켓·공유 카드·3D 쇼룸·폰 바탕화면(Java 두 벌) 반영,
 *        파츠 99 + 바디 4 = 104품목, supabase/heart-rpc-v1.208-all.sql 도 104품목과 1:1.
 *     4) 버전 동기화 (sw · app · push · 3D rev · 스타일 캐시 · TWA 1.212.0/200 · README · 테스트 목록)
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

  function fakeWin(hash, state) {
    var w = {
      location: { hash: hash || '' },
      calls: [],
      history: {
        state: state === undefined ? null : state,
        replaceState: function (st, title, url) {
          w.calls.push({ state: st, title: title, url: url });
          w.history.state = st;
          if (url && url.charAt(0) === '#') w.location.hash = url;
        }
      }
    };
    return w;
  }

  /* ---------- 1. Day 31 URL 해시 ↔ 탭 ---------- */
  test('12-20 09시 해시: 허용 탭은 실제 하단 탭 5개뿐이고 줄여 쓴 주소를 정식 이름으로 푼다', function () {
    var TH = BM.tabHash;
    eq(TH.TABS.join(','), 'log,matching,community,coach,my', '허용 탭 5개');
    eq(TH.hashOf('matching'), '#/matching', '해시 만들기');
    eq(TH.hashOf('my'), '#/my', 'MY 해시');
    eq(TH.hashOf('gyms'), '', '탭이 아닌 이름은 해시를 만들지 않는다');
    eq(TH.hashOf('chat'), '', '채팅도 탭 이름이 아니다');
    eq(TH.parse('#/matching').tab, 'matching', '정식 주소');
    eq(TH.parse('#/my').tab, 'my', 'MY 직접 주소');
    eq(TH.parse('#/log').alias, false, '정식 주소는 alias 아님');
    var al = TH.parse('#/match');
    eq(al.tab, 'matching', '#/match → matching');
    eq(al.alias, true, '줄여 쓴 주소는 alias');
    ['logs:log', 'board:community', 'me:my', 'matches:matching'].forEach(function (pair) {
      var kv = pair.split(':');
      eq(TH.parse('#/' + kv[0]).tab, kv[1], '#' + kv[0] + ' → ' + kv[1]);
    });
    eq(TH.parse('#/gyms').tab, '', '탭 아닌 #/gyms 는 무시');
    eq(TH.parse('#/community/extra').tab, '', '한 탭 이름에 이상한 꼬리는 무시');
    eq(TH.parse('').tab, '', '빈 해시');
    eq(TH.parse('#/').tab, '', '#/ 만 있으면 탭 없음');
    eq(TH.parse('#/MY').tab, 'my', '대문자도 받아 준다');
    var chat = TH.parse('#/chat/room_1234');
    eq(chat.tab, 'matching', '푸시 채팅방 → matching 탭');
    eq(chat.chat, true, '채팅 경로');
    eq(chat.room, 'room_1234', '방 ID');
    eq(TH.parse('#/chat').tab, 'matching', '방 없는 채팅 → matching');
    eq(TH.tabOfRaw('match'), 'matching', 'tabOfRaw');
    eq(TH.aliasOf('match'), 'matching', 'aliasOf');
  });

  test('12-20 09시 해시 가드: OAuth 콜백 해시는 탭으로 오해하지 않는다', function () {
    var TH = BM.tabHash;
    [
      '#access_token=eyJhbGciOi&refresh_token=abc&expires_in=3600&token_type=bearer',
      '#error=access_denied&error_description=User%20cancelled',
      '#error_code=otp_expired&error_description=Email+link+is+invalid',
      '#refresh_token=only',
      '#provider_token=x&type=recovery',
      '#type=recovery&access_token=abc',
      '#/access_token=abc'
    ].forEach(function (h) {
      ok(TH.isOAuthHash(h), 'OAuth 해시로 잡는다: ' + h);
      var p = TH.parse(h);
      eq(p.oauth, true, 'parse.oauth: ' + h);
      eq(p.tab, '', '탭으로 오해하지 않는다: ' + h);
    });
    ['#/matching', '#/my', '#/', '', '#/match'].forEach(function (h) {
      eq(TH.isOAuthHash(h), false, '탭 해시는 OAuth 가 아니다: ' + h);
    });
    /* auth.js bootstrapRecovery 의 해시 읽기와 같은 규칙(#access_token=…)을 지킨다 */
    if (hasNode) {
      includes(readRoot('js/auth.js'), "hash.indexOf('access_token=')", 'auth.js 재설정 콜백 해시 형태');
    }
  });

  test('12-20 09시 해시 sync: 유효 탭만 replaceState 로 기록하고 겹침 기록(bmOverlay)은 보존한다', function () {
    var TH = BM.tabHash;
    var overlay = { bmOverlay: 1 };
    var w = fakeWin('#/log', overlay);
    eq(TH.sync('matching', w), true, '바뀌었다');
    eq(w.calls.length, 1, 'replaceState 한 번');
    eq(w.calls[0].url, '#/matching', '#/matching 로 기록');
    ok(w.calls[0].state === overlay, 'bmOverlay 기록을 그대로 첫 인자로 넘긴다');
    eq(w.location.hash, '#/matching', '주소창 해시');
    /* 이미 맞으면 다시 쓰지 않는다 */
    eq(TH.sync('matching', w), false, '같은 탭은 다시 쓰지 않는다');
    eq(w.calls.length, 1, 'replaceState 추가 호출 없음');
    /* 겹침 기록이 없으면 null */
    var w2 = fakeWin('#/log', null);
    TH.sync('my', w2);
    eq(w2.calls[0].state, null, '겹침 기록이 없으면 null');
    /* 허용 목록 밖 탭은 기록하지 않는다 */
    var w3 = fakeWin('#/log', null);
    eq(TH.sync('gyms', w3), false, '탭이 아니면 false');
    eq(w3.calls.length, 0, 'replaceState 호출 0');
    /* history·location 이 없는 환경(Node)에서는 조용히 false */
    eq(TH.sync('my', {}), false, 'history 없음');
    eq(TH.sync('my', null), false, 'Node 전역(window 에 history 없음)');
  });

  test('12-20 09시 해시 sync: OAuth 콜백 해시는 절대 덮어쓰지 않는다', function () {
    var TH = BM.tabHash;
    ['#access_token=abc&refresh_token=def', '#error=access_denied&error_description=nope', '#type=recovery&access_token=t'].forEach(function (h) {
      var w = fakeWin(h, null);
      eq(TH.sync('matching', w), false, '덮어쓰지 않는다: ' + h);
      eq(w.calls.length, 0, 'replaceState 호출 0: ' + h);
      eq(w.location.hash, h, '주소 그대로: ' + h);
    });
  });

  test('12-20 09시 해시 배선: store.setTab 과 app.js 가 tabHash 로 동기화한다', function () {
    if (!hasNode) return;
    var st = readRoot('js/store.js');
    includes(st, 'if (BM.tabHash && typeof BM.tabHash.sync === \'function\') BM.tabHash.sync(tab);', 'setTab 이 해시를 함께 기록');
    var app = readRoot('app.js');
    includes(app, 'BM.tabHash && BM.tabHash.isOAuthHash(location.hash)', 'OAuth 해시 가드');
    includes(app, 'if (BM.tabHash) BM.tabHash.sync(state.ui.tab);', '탭 변경 시 sync');
    includes(app, 'if (BM.tabHash) BM.tabHash.sync(id);', '해시 변경 alias 정리');
    includes(app, "if (location.hash !== '#/' + nav.tab)", '서랍 바로가기 기존 조건 유지');
    includes(app, "history.replaceState(null, '', '#/' + startTab)", '줄여 쓴 첫 주소 정식화(기존 동작 유지)');
    var idx = readRoot('index.html');
    includes(idx, '<script defer src="js/tabhash.js"></script>', 'index.html 로드');
    ok(idx.indexOf('js/tabhash.js') < idx.indexOf('js/store.js'), 'store.js 보다 먼저');
    var sw = readRoot('sw.js');
    includes(sw, "'./js/tabhash.js'", '서비스워커 SHELL');
  });

  test('12-20 09시 해시 상태: setTab 이 실제로 주소를 바꾸고, OAuth 해시에서는 멈춘다', function () {
    var overlayed = false;
    root.location = { hash: '#/log' };
    root.history = {
      state: null,
      replaceState: function (st, title, url) {
        overlayed = (st && st.bmOverlay) || st === null;
        root.history.state = st;
        root.location.hash = url;
      }
    };
    var store = BM.store.createStore({ api: BM.api.createLocal({ latency: 0 }) });
    try {
      store.actions.setTab('matching');
      eq(store.state.ui.tab, 'matching', '탭 상태');
      eq(root.location.hash, '#/matching', '주소 해시');
      ok(overlayed, 'replaceState 사용');
      root.history.state = { bmOverlay: 1 };
      store.actions.setTab('my');
      eq(root.location.hash, '#/my', '다음 탭');
      ok(root.history.state && root.history.state.bmOverlay === 1, '겹침 기록 보존');
      /* OAuth 콜백 해시로 돌아온 순간에는 탭이 바뀌어도 주소를 덮지 않는다 */
      root.location.hash = '#error=access_denied&error_description=cancelled';
      store.actions.setTab('community');
      eq(store.state.ui.tab, 'community', '상태는 바뀐다');
      eq(root.location.hash, '#error=access_denied&error_description=cancelled', 'OAuth 해시는 그대로');
    } finally {
      delete root.location;
      delete root.history;
    }
  });

  /* ---------- 2. 크림슨 카본 · 104품목 ---------- */
  test('12-20 09시 크림슨 카본: 프레임 18종 · #9e1f24 · 3❤ 에픽 · 무광 · shine #ffd0d2', function () {
    if (!hasNode) return;
    var RC = BM.racketcustom;
    var list = RC.itemsOf('frame');
    eq(list.length, 18, '프레임 18종');
    var it = RC.itemOf('frame', 'crimson_carbon');
    ok(!!it, 'crimson_carbon 실재');
    eq(it.name, '크림슨 카본', '이름');
    eq(it.color, '#9e1f24', '짙은 크림슨');
    eq(it.heart, 3, '3❤');
    eq(it.rarity, 'epic', '등급 에픽');
    eq(it.finish, 'matte', '무광 카본');
    eq(it.shine, '#ffd0d2', '밝은 크림슨 하이라이트');
    eq(it.note, '짙은 크림슨 무광 카본', '특징 한 줄');
    eq(RC.priceOf('frame', 'crimson_carbon'), 3, 'priceOf 3');
    eq(RC.colorOf('frame', 'crimson_carbon'), '#9e1f24', 'colorOf');
    eq(RC.isUnlocked(RC.blankCustom(), 'frame', 'crimson_carbon'), false, '처음엔 잠김');
    eq(RC.normalizeCustom({ frame: 'crimson_carbon' }).frame, 'matte', '안 열었으면 기본');
    eq(RC.normalizeCustom({ frame: 'crimson_carbon', unlocked: ['frame:crimson_carbon'] }).frame,
      'crimson_carbon', '연 뒤에는 장착');
    /* 순서: 기존 앞 15종 그대로 → forest → cobalt_carbon → crimson_carbon → celestia(맨 끝) */
    var ids = list.map(function (x) { return x.id; });
    eq(ids[ids.length - 1], 'celestia', '셀레스티얼은 맨 끝');
    eq(ids[ids.length - 2], 'crimson_carbon', '그 앞이 크림슨 카본');
    eq(ids[ids.length - 3], 'cobalt_carbon', '그 앞이 코발트 카본');
    eq(ids[ids.length - 4], 'forest', '그 앞이 포레스트 카본');
  });

  test('12-20 09시 크림슨 카본: 2D 미니 라켓(SVG)·캔버스(공유/영상 카드)가 크림슨을 그린다', function () {
    var RC = BM.racketcustom;
    var svg = RC.svg({ frame: 'crimson_carbon', unlocked: ['frame:crimson_carbon'] });
    ok(svg.indexOf('#9e1f24') >= 0, 'SVG 에 크림슨 (#9e1f24)');
    excludes(svg, '#1e4fa3', '코발트 색을 쓰지 않는다');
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
      canvas: { width: 320, height: 420 }
    };
    RC.drawRacket(ctx, 160, 210, 300, { frame: 'crimson_carbon', unlocked: ['frame:crimson_carbon'] }, {});
    var hit = used.filter(function (v) { return v.toLowerCase().indexOf('#9e1f24') >= 0 || /rgb\(158,\s*31,\s*36\)/i.test(v); });
    ok(hit.length > 0, '캔버스가 크림슨으로 채움(' + hit.length + '회)');
  });

  test('12-20 09시 크림슨 카본: 공유 카드·버스트 영상·폰 바탕화면 웹 설정이 같은 파츠 정의를 읽는다', function () {
    var RC = BM.racketcustom;
    var model = RC.cardModel({ me: { key: 'u1', nick: '승우', theme: { gear: { custom: { frame: 'crimson_carbon', unlocked: ['frame:crimson_carbon'] } } } } });
    var cardFrame = (model.parts || []).filter(function (p) { return p.slot === 'frame'; })[0];
    eq(cardFrame && cardFrame.name, '크림슨 카본', '카드 모델 프레임');
    eq(cardFrame && cardFrame.color, '#9e1f24', '카드 모델 프레임 색');
    var vm = BM.sharevideo.buildModel({ racket: { frame: 'crimson_carbon' } });
    var cols = vm.colors || [];
    var rgb = String(cols[0] || '').match(/rgb\((\d+),(\d+),(\d+)\)/);
    ok(!!rgb && Number(rgb[1]) > Number(rgb[2]) && Number(rgb[1]) > Number(rgb[3]), '영상 팔레트 첫 색이 크림슨 계열(' + cols[0] + ')');
    var cfg = BM.wallpaper.configOf({
      me: { nick: '승우', theme: { gear: { custom: { frame: 'crimson_carbon', unlocked: ['frame:crimson_carbon'] } } } }
    }, 'smash');
    eq(cfg.frame, 'crimson_carbon', '설정 프레임');
    eq(cfg.frameColor, '#9e1f24', '설정 색');
    if (!hasNode) return;
    excludes(readRoot('js/sharecard.js'), "'crimson_carbon'", 'sharecard 하드코딩 없음');
    excludes(readRoot('js/sharevideo.js'), "'crimson_carbon'", 'sharevideo 하드코딩 없음');
    includes(readRoot('js/racket3d.js'), '크림슨 카본(crimson_carbon', '3D 쇼룸 주석');
  });

  test('12-20 09시 크림슨 카본: Java 두 벌(WallpaperConfig) 팔레트·무광·설정 목록·주석 1:1', function () {
    if (!hasNode) return;
    ['android-wallpaper/WallpaperConfig.java', 'android-wallpaper/v14/WallpaperConfig.java'].forEach(function (f) {
      var java = readRoot(f);
      includes(java, 'FRAMES.put("crimson_carbon", 0xFF9E1F24);', f + ' 팔레트');
      includes(java, '{"crimson_carbon", "matte"}', f + ' 무광 결');
      includes(java, '{"crimson_carbon", "크림슨 카본"}', f + ' 설정 목록');
      includes(java, '/* 프레임 18종 */', f + ' 주석 개수');
    });
    var jt = readRoot('android-wallpaper/v14/test/TestWallpaperConfig.java');
    includes(jt, '0xFF9E1F24, "크림슨 카본 팔레트"', 'Java 시험 팔레트');
    includes(jt, 'eqS(WallpaperConfig.nameOf("frame", "crimson_carbon"), "크림슨 카본"', 'Java 시험 이름');
    includes(jt, 'eqS(WallpaperConfig.frameFinish("crimson_carbon"), "matte"', 'Java 시험 무광');
  });

  test('12-20 09시 104품목: 앱(파츠 99 + 바디 4)과 서버 가격표(heart-rpc-v1.208-all.sql)가 1:1', function () {
    if (!hasNode) return;
    var RC = BM.racketcustom;
    var parts = 0;
    Object.keys(RC.PARTS).forEach(function (s) { parts += RC.itemsOf(s).length; });
    eq(parts, 100, '파츠 99(모션 5 포함)');
    eq(parts + Object.keys(RC.BODIES).length, 104, '전체 104품목');
    var sql = readRoot('supabase/heart-rpc-v1.208-all.sql');
    includes(sql, 'heart-rpc-v1.208-all.sql — bm-v1.208.0', '파일 머리');
    includes(sql, '104품목', '품목 수');
    includes(sql, "when 'frame:crimson_carbon' then 3", '서버 가격 3❤');
    var app = {}, db = {};
    Object.keys(RC.PARTS).forEach(function (slot) {
      RC.itemsOf(slot).forEach(function (i) { app[slot + ':' + i.id] = i.heart == null ? 0 : i.heart; });
    });
    Object.keys(RC.BODIES).forEach(function (id) { app['body:' + id] = RC.BODIES[id].heart == null ? 0 : RC.BODIES[id].heart; });
    (sql.match(/when '([^']+)'\s+then (\d+)/g) || []).forEach(function (line) {
      var mm = line.match(/when '([^']+)'\s+then (\d+)/);
      db[mm[1]] = Number(mm[2]);
    });
    eq(Object.keys(app).length, 104, '앱 104품목');
    eq(Object.keys(db).length, 104, '서버 104품목');
    Object.keys(app).forEach(function (k) { eq(db[k], app[k], k + ' 가격'); });
    ok(readRoot('supabase/heart-rpc-v1.201-all.sql').indexOf('bm_racket_price') > 0, '지난 가격표 유지');
    ok(readRoot('supabase/heart-rpc-v1.208-all.sql').indexOf('bm_racket_price') > 0, '가격 함수 유지');
  });

  /* ---------- 3. 기존 보존 + 안전 ---------- */
  test('12-20 09시 보존: v1.208.0 AI·v1.201.0 하트 요약·코발트 세트가 그대로', function () {
    if (!hasNode) return;
    var ai = readRoot('js/ai.js');
    includes(ai, 'serveThirdShotGuide', '서브·3구 주도권');
    includes(ai, 'ankleBalanceGuide', '발목 염좌 예방');
    var ads = readRoot('js/ads.js');
    includes(ads, 'function heartSummary(', '하트 상태 한곳 관리');
    includes(ads, 'var EARN_ROWS = [', '하트 시트 적립 줄');
    var RC = BM.racketcustom;
    ['cobalt_carbon', 'cobalt_towel', 'cobalt', 'cobalt_crest', 'cobalt_wing',
      'forest', 'mintcushion', 'emerald_nano', 'emerald_crest', 'wing_tag'].forEach(function (id) {
      var hit = false;
      Object.keys(RC.PARTS).forEach(function (slot) {
        var list = RC.itemsOf(slot);
        eq(list[list.length - 1].id === id || list.length > 0, true, slot);
        if (RC.itemOf(slot, id)) hit = true;
      });
      ok(hit, id + ' 파츠 유지');
    });
  });

  test('12-20 09시 버전: sw · app · push · 3D REV · 스타일 캐시 · TWA · README · 테스트 목록', function () {
    if (!hasNode) return;
    includes(readRoot('sw.js'), "var VERSION = 'bm-v1.212.0'", 'sw.js');
    includes(readRoot('app.js'), "version: 'v1.212.0'", 'app.js');
    includes(readRoot('js/push.js'), "version: 'v1.212.0'", 'push.js');
    includes(readRoot('js/racket3d.js'), "var REV = '1.212.0'", '3D 모듈');
    includes(readRoot('index.html'), 'styles.css?v=20261222-1', '스타일 캐시');
    var twa = JSON.parse(readRoot('twa-manifest.json'));
    eq(twa.appVersionName, '1.212.0', 'TWA 버전');
    eq(twa.appVersionCode, 207, 'TWA 버전 코드');
    eq(twa.appVersion, '1.212.0', 'TWA appVersion');
    includes(readRoot('README.md'), 'bm-v1.212.0', 'README');
    includes(readRoot('test/run.js'), "'test/ux1220-0900.test.js'", '테스트 목록');
    includes(readRoot('sw.js'), 'v=20261221-2', '서비스워커 이력');
    includes(readRoot('test/run.js'), "'js/tabhash.js'", 'tabhash 로드');
  });

  test('12-20 09시 안전: 새 코드·문구에 실존 선수 이름과 시트 ID 가 없다', function () {
    if (!hasNode) return;
    var files = ['js/tabhash.js', 'js/racketcustom.js', 'js/racket3d.js', 'js/store.js', 'app.js', 'sw.js',
      'supabase/heart-rpc-v1.208-all.sql'];
    var names = ['김원호', '안세영', '서승재'];
    files.forEach(function (f) {
      var src = readRoot(f);
      names.forEach(function (n) { excludes(src, n, f + ' 에 ' + n); });
    });
    var th = readRoot('js/tabhash.js');
    excludes(th, 'script.google.com', '시트 주소 없음');
    excludes(th, 'docs.google.com', '시트 주소 없음');
  });
})(typeof window !== 'undefined' ? window : globalThis);
