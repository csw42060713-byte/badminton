/* ============================================================
 * test/ux1212-0900.test.js — bm-v1.175.0 · 2026-12-12 오전 9시 정기 수정
 *
 *   ① 커스텀 라켓 — 신규 참 `에메랄드 윙(wing_tag)` 2❤ 레어
 *      · 짙은 에메랄드 메탈 태그 + 화이트 깃털 날개 세 장씩(참 10종 · 전체 96품목)
 *      · 2D 미니 라켓(SVG) · 3D 쇼룸 · 3D 텍스처 없는 라켓 그림 · 공유 카드(캔버스)
 *        · 안드로이드 바탕화면(WallpaperConfig 팔레트·설정창 목록 10종, WallpaperArt 고리→태그→깃털)
 *      · 서버 가격표 supabase/heart-rpc-v1.174-all.sql(96품목)과 1:1
 *   ② Day 23(삭제·초기화 확인 & 되돌리기) — 점수판 `세트 초기화`·루틴 `체크 지우기`
 *      · 지우기 직전 상태를 들고 있다가 토스트의 [되돌리기] 한 번으로 그대로 복구
 *      · 토스트는 글자 + 단추 한 개(44px) · 단추가 붙은 토스트만 누를 수 있음
 *   ③ 버전 동기화 (sw · app · push · 3D rev · 스타일 캐시 · TWA · 테스트 목록)
 *
 *   실행: node test/run.js
 * ============================================================ */
(function (root) {
  'use strict';
  var BM = root.BM;
  var U = BM.util;
  var RC = BM.racketcustom;
  var SB = BM.scoreboard;
  var R = BM.routine;
  var t = BM.test, test = t.test, eq = t.eq, ok = t.ok, includes = t.includes, excludes = t.excludes;

  var hasNode = false;
  try { hasNode = typeof require === 'function' && typeof root.__REPO_ROOT__ === 'string'; } catch (e) { hasNode = false; }

  function clearStorage() {
    ['bm_rows_v1', 'bm_queue_v1', 'bm_dedupe_v1', 'bm_cache_v1', 'bm_seen_v1', 'bm_me_v1', 'bm_mode_v1',
      'bm_routine_v1::demo_me'].forEach(function (k) { U.storage.removeItem(k); });
  }

  function freshStore(keepRoutine) {
    if (!keepRoutine) clearStorage();
    var rows = BM.fixtures ? BM.fixtures.demo() : BM.seed.build();
    U.writeJSON('bm_rows_v1', rows);
    var api = BM.api.createLocal({ latency: 0 });
    var store = BM.store.createStore({ api: api });
    return store.actions.init().then(function () { return store; });
  }

  function readRoot(file) {
    var fs = require('fs'), path = require('path');
    return fs.readFileSync(path.join(root.__REPO_ROOT__, file), 'utf8');
  }

  /* 캔버스 흉내 — 실제 2D 페인터가 새 참에서 예외 없이 그리는지 봅니다 */
  function mockCanvas() {
    var log = { fills: [], strokes: [], lines: 0, alphas: [] };
    function grad() { return { addColorStop: function () {} }; }
    var g = {
      fillStyle: '', strokeStyle: '', lineWidth: 1, font: '800 24px sans', textAlign: 'left',
      globalAlpha: 1, shadowColor: '', shadowBlur: 0, letterSpacing: '0px', lineCap: '', lineJoin: '',
      clearRect: function () {}, fillRect: function () {}, rect: function () {}, strokeRect: function () {},
      beginPath: function () {}, moveTo: function () {}, lineTo: function () { log.lines++; }, closePath: function () {},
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
   * 1. 신규 참 — 에메랄드 윙
   * ========================================================= */

  test('v1.174 파츠: 에메랄드 윙(레어 ❤2 · 에메랄드 태그 + 화이트 깃털)이 참 10번째로 더해졌다', function () {
    var list = RC.itemsOf('charm');
    eq(list.length, 13, '참 13종');
    eq(list.map(function (it) { return it.id; }).join(','),
      'none,medal,attend30,streak,ace,pearl,comet,goldshuttle,bolt_tag,wing_tag,cobalt_wing,crimson_wing,emerald_wing', '순서(기존 참은 그대로, 새 참은 맨 뒤)');
    var it = RC.itemOf('charm', 'wing_tag');
    ok(it, 'wing_tag 파츠');
    eq(it.name, '에메랄드 윙', '이름');
    eq(it.heart, 2, '2하트(레어)');
    eq(RC.priceOf('charm', 'wing_tag'), 2, '가격표 2하트');
    eq(it.rarity, 'rare', '등급 레어');
    eq(it.color, '#1e7f5c', '에메랄드 태그');
    eq(it.color2, '#e9fff6', '화이트 깃털');
    includes(it.note || '', '깃털', '특징 한 줄');
    eq(RC.colorOf('charm', 'wing_tag'), '#1e7f5c', '대표색은 에메랄드');
    /* 기존 보호 — 여섯 칸 · 기존 참 가격 그대로 */
    eq(RC.SLOTS.join(','), 'frame,string,grip,stencil,charm,effect', '파츠 6칸 그대로');
    eq(RC.priceOf('charm', 'bolt_tag'), 2, '번개 태그 2하트 그대로');
    eq(RC.priceOf('charm', 'goldshuttle'), 3, '골드 셔틀 참 3하트 그대로');
    eq(RC.isUnlocked(RC.blankCustom(), 'charm', 'wing_tag'), false, '기본은 잠김');
    eq(RC.normalizeCustom({ charm: 'wing_tag', unlocked: ['charm:wing_tag'] }).charm, 'wing_tag', '연 뒤에는 그대로');
    eq(RC.normalizeCustom({ charm: '없는참' }).charm !== '없는참', true, '모르는 참은 기본값으로');
  });

  test('v1.174 파츠: 앱 전체 98품목 (파츠 93 + 바디 4)', function () {
    var parts = 0;
    Object.keys(RC.PARTS).forEach(function (k) { parts += RC.PARTS[k].items.length; });
    eq(parts, 105, '파츠 94종(bm-v1.180.0 에메랄드 크레스트까지 · 모션 5 포함)');
    eq(RC.MOTIONS.length, 5, '모션 5종 그대로');
    eq(parts + Object.keys(RC.BODIES).length, 109, '앱 99품목');
  });

  test('v1.174 2D: 미니 라켓(SVG)이 에메랄드 태그·화이트 깃털 여섯 장·고리를 그린다', function () {
    var svg = RC.svg({ charm: 'wing_tag', unlocked: ['charm:wing_tag'] });
    includes(svg, '1e7f5c', '에메랄드 태그');
    includes(svg, 'e9fff6', '화이트 깃털');
    includes(svg, '<rect x="37.6" y="63.1" width="6.8" height="8.6"', '둥근 사각 태그');
    includes(svg, 'M37.8 65.6L34 62.6', '왼쪽 첫 깃털');
    includes(svg, 'M44.2 68.8L47.8 70.6', '오른쪽 마지막 깃털');
    eq((svg.match(/M3[0-9.]+ [0-9.]+L/g) || []).length >= 2, true, '깃털 선이 여러 장');
    var plain = RC.svg({ charm: 'none' });
    ok(svg.length > plain.length, '참이 더해진다');
    /* 기존 참은 그대로 */
    includes(RC.svg({ charm: 'bolt_tag', unlocked: ['charm:bolt_tag'] }), 'M41.6 63.3', '번개 태그 그대로');
    includes(RC.svg({ charm: 'goldshuttle', unlocked: ['charm:goldshuttle'] }), 'M36.1 61.4', '골드 셔틀 참 그대로');
    includes(RC.svg({ charm: 'comet', unlocked: ['charm:comet'] }), 'M40 60.4', '프리즘 코멧 그대로');
  });

  test('v1.174 공유 카드: 캔버스 라켓도 에메랄드 태그와 흰 깃털을 그린다 — 예외 없이', function () {
    var tag = mockCanvas();
    RC.drawRacket(tag.ctx, 200, 240, 320, { charm: 'wing_tag', unlocked: ['charm:wing_tag'] },
      { level: 'prime', rot: -0.4, alpha: 0.99, rim: true });
    var plain = mockCanvas();
    RC.drawRacket(plain.ctx, 200, 240, 320, { charm: 'none' }, { level: 'prime', rot: -0.4, alpha: 0.99, rim: true });
    ok(tag.log.fills.length > plain.log.fills.length, '참 면이 더 그려진다: ' + tag.log.fills.length + ' > ' + plain.log.fills.length);
    ok(tag.log.fills.indexOf('#1e7f5c') >= 0, '에메랄드 태그 면');
    ok(tag.log.strokes.indexOf('#e9fff6') >= 0, '화이트 깃털 선');
    ok(tag.log.lines >= 6, '깃털 여섯 장(선 여섯 개): ' + tag.log.lines);
    eq(tag.ctx.globalAlpha, 0.99, '그리기 뒤 알파 복구(넘긴 값 그대로)');
  });

  test('v1.174 3D: 쇼룸이 금속 태그 + 흰 깃털 여섯 장으로 그리고, 두 색을 받는다', function () {
    if (!hasNode) return;
    var r3 = readRoot('js/racket3d.js');
    includes(r3, "look.charm.id === 'wing_tag' || look.charm.id === 'cobalt_wing' || look.charm.id === 'crimson_wing'", '3D 참 가지');
    includes(r3, "var wingWhite3 = look.charm.color2 || '#e9fff6';", '화이트 보조색');
    includes(r3, 'new T.BoxGeometry(6.2, 8.4, 0.9)', '에메랄드 태그 판');
    includes(r3, 'new T.TorusGeometry(1.25, 0.34, 8, 18)', '고리');
    includes(r3, 'new T.BoxGeometry(5.6, 0.9, 0.36)', '깃 한 장');
    includes(r3, '[[2.2, 0.36], [-0.1, 0.0], [-2.4, -0.34]].forEach(function (pr) {', '깃 세 장씩 부챗살');
    includes(r3, 'feather.rotation.z = side * pr[1];', '좌우 대칭 기울기');
    includes(r3, "charm: { id: c.charm, color: charmIt.color || '#f2c14e', color2: charmIt.color2 || '' },", 'look 이 두 색을 넘긴다');
    /* 3D 텍스처가 없는 환경의 라켓 그림 — 같은 깃 모양 */
    var rc = readRoot('js/racketcustom.js');
    includes(rc, 'var WING_TAG_FEATHERS = [', '깃 좌표 한 벌');
    includes(rc, "if (kind === 'wing_tag' || kind === 'cobalt_wing' || kind === 'crimson_wing' || kind === 'emerald_wing') {", '소프트웨어 3D 태그 가지');
    includes(rc, "if (c.charm === 'wing_tag' || c.charm === 'cobalt_wing' || c.charm === 'crimson_wing' || c.charm === 'emerald_wing') {", '소프트웨어 3D 깃 가지');
    /* 기존 보호 */
    ["'medal'", "'attend30'", "'streak'", "'comet'", "'goldshuttle'", "'bolt_tag'"].forEach(function (id) {
      includes(r3, 'look.charm.id === ' + id, '기존 3D 참 ' + id);
    });
  });

  test('v1.174 바탕화면: 웹 설정 JSON 과 Java 파츠 표가 wing_tag 를 함께 안다', function () {
    var W = BM.wallpaper;
    var cfg = W.configOf(stateWith(RC.normalizeCustom({ charm: 'wing_tag', unlocked: ['charm:wing_tag'] })), 'spin');
    eq(cfg.charm, 'wing_tag', '설정에 wing_tag');
    eq(cfg.charmColor, '#1e7f5c', '같은 에메랄드 대표색');
    if (!hasNode) return;
    var java = readRoot('android-wallpaper/v14/WallpaperConfig.java');
    includes(java, 'CHARMS.put("wing_tag", 0xFF1E7F5C);', 'Java 팔레트');
    includes(java, '{"wing_tag", "에메랄드 윙"}', 'Java 설정창 목록');
    var art = readRoot('android-wallpaper/v14/WallpaperArt.java');
    includes(art, '"wing_tag".equals(id)', 'Java 그림 가지');
    includes(art, 'int feather = "crimson_wing".equals(id) ? 0xFFFFE4E6', '깃 색은 파츠별(에메랄드 화이트민트 · 코발트 아이스 실버 · 크림슨 핑크 실버)');
    var jt = readRoot('android-wallpaper/v14/test/TestWallpaperConfig.java');
    includes(jt, 'WallpaperConfig.CHARM_PRESETS.length == 13', 'Java 시험 11종(코발트 윙)');
    includes(jt, 'WallpaperConfig.parse("{\\"charm\\":\\"wing_tag\\"}").charmColor, 0xFF1E7F5C', 'Java 시험 팔레트');
    /* 웹과 Java 목록 순서가 같아야 같은 자리에서 찾습니다 */
    var at = java.indexOf('CHARM_PRESETS = {');
    var javaOrder = at >= 0 ? java.slice(at, java.indexOf('};', at)) : '';
    ok(javaOrder.length > 50, 'Java 참 목록 블록');
    RC.itemsOf('charm').forEach(function (it) {
      includes(javaOrder, '"' + it.id + '"', 'Java 순서 ' + it.id);
    });
  });

  test('v1.174 SQL: 가격표(최신 heart-rpc-v1.196-all.sql)가 앱 가격표 98품목과 1:1', function () {
    if (!hasNode) return;
    var sql = readRoot('supabase/heart-rpc-v1.229-all.sql');
    includes(sql, 'heart-rpc-v1.229-all.sql — bm-v1.229.0', '파일 머리');
    includes(sql, '109품목', '품목 수');
    includes(sql, 'bm_racket_price', '가격표 함수');
    includes(sql, 'heart_balance', '잔액 함수 포함');
    includes(sql, 'grant execute on function public.heart_balance', '권한');
    excludes(sql, 'drop table', '표를 지우지 않는다');
    includes(sql, "when 'charm:wing_tag' then 2", 'SQL 에메랄드 윙 2❤');
    includes(sql, "when 'charm:bolt_tag' then 2", '지난 참 가격 그대로');
    includes(sql, "when 'frame:forest'   then 2", '포레스트 카본 그대로');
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
    eq(Object.keys(db).length, 109, '서버 96품목');
    Object.keys(app).forEach(function (key) { eq(db[key], app[key], key + ' 가격'); });
    Object.keys(db).forEach(function (key) { ok(app[key] != null, '서버에만 있는 품목 없음: ' + key); });
    /* 지난 파일은 그대로 — 되돌리기 쉽게 남겨 둡니다 */
    ok(readRoot('supabase/heart-rpc-v1.170-all.sql').indexOf('bm_racket_price') > 0, '지난 가격표 파일 유지');
  });

  /* =========================================================
   * 2. Day 23 — 실수 방지 되돌리기
   * ========================================================= */

  test('v1.174 점수판: 세트 초기화는 지우기 직전 점수를 토스트 [되돌리기]로 그대로 돌린다', function () {
    if (!hasNode) return;
    var log = readRoot('js/views/log.js');
    includes(log, "if (ev.target.closest('[data-sb-reset]')) {", '초기화 단추 처리');
    includes(log, 'var prevSet = SB.copy(sbState);', '지우기 직전 점수 보관');
    includes(log, 'var hadSet = !!(prevSet.a || prevSet.b || prevSet.over);', '지울 게 있을 때만 안내');
    includes(log, "UI.toast('세트를 초기화했어요', 'info', {", '안내 토스트');
    includes(log, "label: '되돌리기',", '되돌리기 단추');
    includes(log, 'sbState = SB.copy(prevSet);', '되돌리면 그대로 복구');
    includes(log, "UI.toast('세트 점수를 되돌렸어요');", '되돌렸다는 안내');
    /* 점수판 모듈은 이전 상태를 이미 들고 있습니다(되돌리기 후 다시 지울 수 있음) */
    var st = SB.create();
    st = SB.point(st, 'a');                       // 1:0
    st = SB.point(st, 'a');                       // 2:0
    var before = SB.copy(st);
    var cleared = SB.resetSet(st);
    eq(cleared.a + ':' + cleared.b, '0:0', '초기화는 0:0');
    eq(before.a + ':' + before.b, '2:0', '직전 점수는 그대로 보관');
    /* 기존 −1 되돌리기와도 이어집니다(초기화 직후 −1 = 초기화 전 점수) */
    eq(SB.undo(cleared).a, 2, '초기화 직후 −1 은 2점');
  });

  test('v1.174 루틴: 체크 지우기는 확인창 + 토스트 [되돌리기]로 체크·주차를 되돌린다', function () {
    if (!hasNode) return;
    var log = readRoot('js/views/log.js');
    includes(log, "if (ev.target.closest('[data-act=\"routine-reset\"]')) {", '체크 지우기 단추 처리');
    includes(log, "UI.confirm('체크한 내용을 모두 지울까요?', '지우기')", '확인 단계는 그대로');
    includes(log, 'var prevMap = st.routine ? JSON.parse(JSON.stringify(st.routine)) : {};', '지우기 직전 체크 보관');
    includes(log, 'var prevWeek = st.ui ? st.ui.routineWeek : 0;', '지우기 직전 주차 보관');
    includes(log, "UI.toast('체크를 지웠어요', 'info', {", '안내 토스트');
    includes(log, 'ctx.actions.restoreRoutine(prevMap, prevWeek);', '되돌리기 연결');
    var store = readRoot('js/store.js');
    includes(store, 'restoreRoutine: function (map, week) {', 'store 에 되돌리기 액션');
    includes(store, 'state.routine = BM.routine.normalize(map);', '아는 항목만 되살린다');
    includes(store, 'if (n >= 1 && n <= 4) state.ui.routineWeek = n;', '주차도 함께(1~4만)');
  });

  test('v1.174 루틴: restoreRoutine 이 체크·주차를 실제로 되살린다', function () {
    var map = { w1_grip: true, w2_hairpin: true, '없는항목': true };
    var back = R.normalize(map);
    eq(back.w1_grip, true, '체크 유지');
    eq(back.w2_hairpin, true, '체크 유지');
    eq(back['없는항목'], undefined, '모르는 항목은 버림');
    return freshStore().then(function (s) {
      s.actions.toggleRoutine('w1_grip');
      s.actions.toggleRoutine('w1_warmup');
      s.actions.setRoutineWeek(3);
      var prev = JSON.parse(JSON.stringify(s.state.routine));
      eq(R.stats(prev).done, 2, '지우기 전 2개');
      s.actions.resetRoutine();
      s.actions.setRoutineWeek(1);
      eq(R.stats(s.state.routine).done, 0, '지운 뒤 0개');
      ok(typeof s.actions.restoreRoutine === 'function', '되돌리기 액션');
      s.actions.restoreRoutine(prev, 3);
      eq(R.stats(s.state.routine).done, 2, '되돌린 뒤 2개');
      eq(s.state.ui.routineWeek, 3, '주차도 3주차로');
      /* 기기에도 남아 새 store(새로고침)에서 그대로 */
      return freshStore(true).then(function (s2) {
        eq(R.stats(s2.state.routine).done, 2, '새로고침해도 2개');
      });
    });
  });

  test('v1.174 토스트: 글자 + 되돌리기 단추 한 개, 예전 토스트는 그대로', function () {
    if (!hasNode) return;
    var ui = readRoot('js/ui.js');
    includes(ui, 'function toast(msg, kind, opts) {', '토스트가 옵션을 받는다');
    includes(ui, "if (kind && typeof kind === 'object') { opts = kind; kind = ''; }", '두 번째 인자로도 옵션');
    includes(ui, "var act = opts.action && opts.action.label ? opts.action : null;", '단추는 하나만');
    includes(ui, "msgEl.className = 'toast__msg';", '글자 칸');
    includes(ui, "btn.className = 'toast__act';", '단추 칸');
    includes(ui, "btn.setAttribute('data-toast-act', '1');", '누른 단추 표시');
    includes(ui, 'toastClear();', '누르면 먼저 토스트를 닫고');
    includes(ui, 'if (typeof act.onAct === \'function\') { try { act.onAct(); } catch (e) { /* 무시 */ } }', '되돌리기는 예외가 나도 앱을 멈추지 않는다');
    includes(ui, "node.classList.toggle('has-act', !!act);", '단추가 붙은 토스트만 누를 수 있게');
    includes(ui, "var ms = opts.ms || (act ? 5200 : kind === 'error' ? 3600 : 2400);", '되돌릴 시간 5.2초');
    /* 예전 호출(toast(msg, kind))은 그대로 — 실패 안내·안내 문구 */
    includes(ui, "node.dataset.kind = kind || 'info';", '종류 표시 그대로');
    var css = readRoot('styles.css');
    includes(css, '.toast .toast__act {', '단추 스타일');
    includes(css, '.toast.has-act { pointer-events: none; }', 'bm-v1.231.0 Day 37 — 단추가 붙어도 토스트 상자는 클릭을 통과');
    includes(css, 'pointer-events: auto;', '내부 [되돌리기] 단추(.toast__act)만 누를 수 있게');
    includes(css, 'min-height: 44px; min-width: 44px;', '44px 터치 영역');
    includes(css, '.toast .toast__msg { min-width: 0; flex: 1 1 auto;', '320px에서도 넘치지 않게');
  });

  test('v1.174 보호: 기존 확인창·삭제 흐름은 그대로', function () {
    if (!hasNode) return;
    var log = readRoot('js/views/log.js');
    var ui = readRoot('js/ui.js');
    includes(ui, 'function confirmSheet(message, okLabel) {', '확인 시트 그대로');
    includes(log, "if (ev.target.closest('[data-sb-undo]')) {", '−1 되돌리기 그대로');
    includes(log, "if (ev.target.closest('[data-act=\"cancel-edit\"]')) {", '수정 취소 그대로');
    includes(log, 'function scoreboardHtml(src, options) {', '점수판 그리기 그대로');
    includes(ui, 'function toastClear() {', '토스트 닫기 그대로');
  });

  /* =========================================================
   * 3. 버전 · 보호
   * ========================================================= */

  test('v1.174 버전: sw · app · push · 3D rev · 스타일 캐시 · TWA · 테스트 목록', function () {
    if (!hasNode) return;
    includes(readRoot('sw.js'), "var VERSION = 'bm-v1.231.0'", 'sw 버전');
    includes(readRoot('app.js'), "version: 'v1.231.0'", 'app 버전');
    includes(readRoot('js/push.js'), "version: 'v1.231.0'", 'push 버전');
    includes(readRoot('js/racket3d.js'), "var REV = '1.231.0'", '3D rev');
    includes(readRoot('index.html'), 'styles.css?v=20261227-2', '스타일 캐시 키');
    var twa = JSON.parse(readRoot('twa-manifest.json'));
    eq(twa.appVersionName, '1.231.0', 'TWA 이름');
    eq(twa.appVersionCode, 228, 'TWA 코드');
    includes(readRoot('test/run.js'), 'test/ux1212-0900.test.js', '테스트 목록');
  });

  test('v1.174 보호: 새 코드·문구에 실존 선수 이름이 없다', function () {
    if (!hasNode) return;
    ['js/racketcustom.js', 'js/racket3d.js', 'js/ui.js', 'js/views/log.js', 'js/store.js', 'styles.css',
      'android-wallpaper/v14/WallpaperConfig.java', 'android-wallpaper/v14/WallpaperArt.java',
      'supabase/heart-rpc-v1.196-all.sql'].forEach(function (f) {
      var src = readRoot(f);
      ['김원호', '안세영', '서승재'].forEach(function (n) { excludes(src, n, f + ' 에 ' + n + ' 없음'); });
    });
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
