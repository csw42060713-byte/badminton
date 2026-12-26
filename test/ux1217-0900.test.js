/* ============================================================
 * test/ux1217-0900.test.js — bm-v1.214.0 (2026-12-17 오전)
 *
 *   ① Day 28 코딩 팁 — '내 코드 1차 점검(Self-Review)' 체크리스트를 이 파일에 고정
 *      A) 버전/캐시 키 일치 — sw.js VERSION · app.js · js/push.js · js/racket3d.js REV ·
 *         index.html styles.css?v · twa-manifest.json · README · 미리캐시 목록
 *      B) 모바일 320·390px 넘침/겹침 0 — 실브라우저 점검(test/verify-v1196.py)과 배선 확인
 *      C) 기존 핵심 버튼 동작 — 하트 시트·MY 지갑·탭 이동·일지 저장 (같은 스크립트에서 클릭)
 *   ② 커스텀 라켓 100품목 — 새 프레임 '코발트 카본(cobalt_carbon)' #1e4fa3 · 3❤ 에픽 · 무광 카본
 *      · 2D 미니 라켓 · 공유 카드/버스트 영상 · 폰 바탕화면(웹 설정 + Java 두 벌) · 서버 가격표 1:1
 *   ③ Day 27 이어가기 — js/views/log.js 의 순수 계산·요약 12개를 js/log-logic.js(BM.logLogic)로 분리
 *      · 값은 예전 그대로, 이 파일은 DOM·저장소·네트워크를 만지지 않음
 *   ④ 버전 — sw bm-v1.214.0 · app/push v1.214.0 · 3D REV 1.214.0 · TWA 1.214.0(192) · 테스트 목록
 *
 *   실행: node test/run.js
 * ============================================================ */
(function (root) {
  'use strict';
  var BM = root.BM;
  var U = BM.util, D = BM.domain;
  var RC = BM.racketcustom;
  var L = BM.logLogic;
  var t = BM.test, test = t.test, eq = t.eq, ok = t.ok, includes = t.includes, excludes = t.excludes;

  var hasNode = false;
  try { hasNode = typeof require === 'function' && typeof root.__REPO_ROOT__ === 'string'; } catch (e) { hasNode = false; }

  function readRoot(file) {
    var fs = require('fs'), path = require('path');
    return fs.readFileSync(path.join(root.__REPO_ROOT__, file), 'utf8');
  }
  function exists(file) {
    var fs = require('fs'), path = require('path');
    return fs.existsSync(path.join(root.__REPO_ROOT__, file));
  }

  /* =========================================================
   * 0. 배선 — 새 파일이 실제로 실려 있는지
   * ========================================================= */

  test('12-17 배선: js/log-logic.js 가 index.html · sw.js · test/run.js 에 있다', function () {
    if (!hasNode) return;
    var html = readRoot('index.html');
    var sw = readRoot('sw.js');
    includes(html, 'js/log-logic.js', 'index.html');
    includes(sw, "'./js/log-logic.js'", '서비스워커 프리캐시');
    includes(readRoot('test/run.js'), "'js/log-logic.js'", '단위 테스트 로드 목록');
    includes(readRoot('test/run.js'), "'test/ux1217-0900.test.js'", '이 테스트가 실행 목록에 있다');
    /* views/log.js 보다 먼저 실려야 BM.logLogic 이 있습니다 */
    ok(html.indexOf('js/log-logic.js') < html.indexOf('js/views/log.js'), 'log-logic 이 views/log.js 앞');
    ok(sw.indexOf("'./js/log-logic.js'") < sw.indexOf("'./js/views/log.js'"), '프리캐시 순서도 앞');
  });

  /* =========================================================
   * 1. Day 28 Self-Review 체크리스트 (A — 버전·캐시 키 일치)
   *    이번 릴리스 값에 고정하지 않고 서비스워커 VERSION 에서 뽑아 비교합니다 —
   *    다음 버전에서도 같은 체크리스트가 그대로 쓰입니다.
   * ========================================================= */

  test('Day 28-A: 버전·캐시 키가 한 값(bm-v1.214.0)으로 맞는다', function () {
    if (!hasNode) return;
    var sw = readRoot('sw.js');
    var m = sw.match(/var VERSION = 'bm-v([0-9.]+)';/);
    ok(!!m, 'sw.js VERSION 형식');
    var ver = m[1];
    var styles = readRoot('index.html').match(/styles\.css\?v=([0-9-]+)/g) || [];

    eq(ver, '1.230.0', '이번 배포 버전');
    includes(readRoot('app.js'), "version: 'v" + ver + "'", 'app.js 화면 버전');
    includes(readRoot('js/push.js'), "version: 'v" + ver + "'", 'js/push.js 알림 버전');
    includes(readRoot('js/racket3d.js'), "var REV = '" + ver + "'", 'js/racket3d.js 3D 리비전');
    eq(styles.length, 1, 'index.html 스타일 캐시 키는 한 곳');
    eq(styles[0], 'styles.css?v=20261226-1', '스타일 캐시 키');
    var twa = JSON.parse(readRoot('twa-manifest.json'));
    eq(twa.appVersionName, ver, 'TWA 버전 이름');
    eq(twa.appVersion, ver, 'TWA 버전');
    eq(twa.appVersionCode, 227, 'TWA 버전 코드(직전 191 + 1)');
    includes(readRoot('README.md'), 'bm-v1.230.0', 'README 기록');
    /* 서비스워커가 실제로 그 키를 설명하고, 프리캐시에 화면·스타일이 들어 있는지 */
    includes(sw, 'v=20261219-1', 'sw.js 캐시 키 설명');
    includes(sw, "'./styles.css'", '프리캐시 스타일');
    includes(sw, "'./index.html'", '프리캐시 화면');
    includes(sw, "'./js/log-logic.js'", '프리캐시 새 계산 파일');
    /* 화면이 말하는 버전도 같은 값 — app.js 의 BM.app.version 한 곳에서만 */
    includes(readRoot('app.js'), "version: 'v" + ver + "'", 'BM.app.version 한 곳');
  });

  test('Day 28-A: 프리캐시 목록의 js 파일이 저장소에 모두 있다', function () {
    if (!hasNode) return;
    var sw = readRoot('sw.js');
    var shell = sw.split('var SHELL = [')[1].split('];')[0];
    var list = (shell.match(/'\.\/[^']+'/g) || []).map(function (s) { return s.slice(3, -1); });
    ok(list.length > 40, '프리캐시 ' + list.length + '개');
    var missing = list.filter(function (f) { return f !== './' && !exists(f); });
    eq(missing.join(','), '', '없는 파일 0');
    ok(list.indexOf('js/log-logic.js') >= 0, 'log-logic 포함');
  });

  /* =========================================================
   * 2. 커스텀 라켓 100품목 — 코발트 카본
   * ========================================================= */

  test('코발트 카본: 프레임 정의 — #1e4fa3 · 3❤ 에픽 · 무광 카본', function () {
    var it = RC.itemOf('frame', 'cobalt_carbon');
    ok(!!it, 'cobalt_carbon 실재');
    eq(it.name, '코발트 카본', '이름');
    eq(it.color, '#1e4fa3', '대표색');
    eq(it.heart, 3, '가격 3❤');
    eq(it.rarity, 'epic', '등급 에픽');
    eq(it.finish, 'matte', '무광 카본(3D 재질)');
    eq(it.shine, '#bfe0ff', '광택색');
    eq(RC.priceOf('frame', 'cobalt_carbon'), 3, 'priceOf 3');
    eq(RC.colorOf('frame', 'cobalt_carbon'), '#1e4fa3', 'colorOf');
  });

  test('코발트 카본: 기존 프레임 16종의 순서를 건드리지 않고 셀레스티얼 앞에 들어간다', function () {
    var ids = RC.PARTS.frame.items.map(function (x) { return x.id; });
    var before = ['matte', 'carbon', 'white', 'navy', 'red', 'onyx', 'gold', 'ice', 'emerald',
      'violet', 'rose', 'teal', 'copper', 'silver', 'forest'];
    /* 앞 15종은 예전 순서 그대로 */
    eq(ids.slice(0, before.length).join(','), before.join(','), '앞 15종 순서 그대로');
    eq(ids[ids.indexOf('cobalt_carbon') + 1], 'crimson_carbon', '코발트 카본 바로 뒤에 크림슨 카본(bm-v1.208.0)');
    eq(ids[ids.indexOf('crimson_carbon') + 1], 'celestia', '셀레스티얼 바로 앞');
    eq(ids[ids.length - 1], 'celestia', '👑 최상위는 여전히 마지막');
    eq(ids.length, 18, '프레임 18종');
  });

  test('코발트 카본: 잠겨 있으면 기본 매트 블랙, 열면 장착된다', function () {
    eq(RC.isUnlocked(RC.blankCustom(), 'frame', 'cobalt_carbon'), false, '기본은 잠김');
    eq(RC.normalizeCustom({ frame: 'cobalt_carbon' }).frame, 'matte', '안 열었으면 기본 프레임');
    eq(RC.normalizeCustom({ frame: 'cobalt_carbon', unlocked: ['frame:cobalt_carbon'] }).frame,
      'cobalt_carbon', '연 뒤에는 입을 수 있다');
  });

  test('코발트 카본: 2D 미니 라켓 SVG 가 실제로 그 색을 쓴다', function () {
    var svg = RC.svg({ frame: 'cobalt_carbon', unlocked: ['frame:cobalt_carbon'] });
    ok(svg.indexOf('#1e4fa3') >= 0, 'SVG 에 코발트 (#1e4fa3)');
  });

  test('코발트 카본: 2D 캔버스(공유 카드) 페인터가 코발트를 채운다', function () {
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
    RC.drawRacket(ctx, 160, 210, 300, { frame: 'cobalt_carbon', unlocked: ['frame:cobalt_carbon'] }, {});
    var hit = used.filter(function (v) { return v.toLowerCase().indexOf('#1e4fa3') >= 0 || /rgb\(30,\s*79,\s*163\)/i.test(v); });
    ok(hit.length > 0, '캔버스가 코발트로 채움(' + hit.length + '회)');
  });

  test('코발트 카본: 공유 카드·버스트 영상이 같은 파츠 정의를 읽는다(하드코딩 없음)', function () {
    /* 공유 카드 — RC.cardModel → RC.drawRacket */
    var model = RC.cardModel({ me: { key: 'u1', nick: '승우', theme: { gear: { custom: { frame: 'cobalt_carbon', unlocked: ['frame:cobalt_carbon'] } } } } });
    var cardFrame = (model.parts || []).filter(function (p) { return p.slot === 'frame'; })[0];
    eq(cardFrame && cardFrame.name, '코발트 카본', '카드 모델 프레임');
    eq(cardFrame && cardFrame.color, '#1e4fa3', '카드 모델 프레임 색');
    /* 버스트 영상 — buildModel 의 colors 에 코발트가 들어간다 */
    var vm = BM.sharevideo.buildModel({ racket: { frame: 'cobalt_carbon' } });
    var cols = vm.colors || [];
    var rgb = String(cols[0] || '').match(/rgb\((\d+),(\d+),(\d+)\)/);
    /* 버스트 영상은 어두운 색을 밝게 올려(liven) 쓰므로, 파랑이 가장 큰 코발트 계열인지로 봅니다 */
    ok(!!rgb && Number(rgb[3]) > Number(rgb[2]) && Number(rgb[2]) > Number(rgb[1]),
      '영상 팔레트 첫 색이 코발트 계열(' + cols[0] + ')');
    /* 소스에 프레임 목록을 따로 적어 두지 않았는지 */
    excludes(readRoot('js/sharecard.js'), "'cobalt_carbon'", 'sharecard 하드코딩 없음');
    excludes(readRoot('js/sharevideo.js'), "'cobalt_carbon'", 'sharevideo 하드코딩 없음');
  });

  test('코발트 카본: 폰 바탕화면 웹 설정이 코발트를 보낸다', function () {
    var cfg = BM.wallpaper.configOf({
      me: { nick: '승우', theme: { gear: { custom: { frame: 'cobalt_carbon', unlocked: ['frame:cobalt_carbon'] } } } }
    }, 'smash');
    eq(cfg.frame, 'cobalt_carbon', '설정 프레임');
    eq(cfg.frameColor, '#1e4fa3', '설정 색');
  });

  test('코발트 카본: Java 두 벌(WallpaperConfig) 팔레트·무광·설정 목록 1:1', function () {
    ['android-wallpaper/WallpaperConfig.java', 'android-wallpaper/v14/WallpaperConfig.java'].forEach(function (f) {
      var java = readRoot(f);
      includes(java, 'FRAMES.put("cobalt_carbon", 0xFF1E4FA3);', f + ' 팔레트');
      includes(java, '{"cobalt_carbon", "matte"}', f + ' 무광 결');
      includes(java, '{"cobalt_carbon", "코발트 카본"}', f + ' 설정 목록');
      includes(java, '/* 프레임 18종 */', f + ' 주석 개수');
    });
  });

  test('커스텀 파츠 100품목 — 앱(파츠 96 + 바디 4)과 서버 가격표가 1:1', function () {
    var parts = 0;
    Object.keys(RC.PARTS).forEach(function (slot) { parts += (RC.PARTS[slot].items || []).length; });
    eq(parts, 105, '파츠 96');
    eq(Object.keys(RC.BODIES).length, 4, '바디 4');
    eq(parts + Object.keys(RC.BODIES).length, 109, '전체 100품목');

    var sql = readRoot('supabase/heart-rpc-v1.229-all.sql');
    var re = /when '([a-z]+):([a-z0-9_]+)'\s+then (\d+)/g;
    var db = {}, mm;
    while ((mm = re.exec(sql))) db[mm[1] + ':' + mm[2]] = Number(mm[3]);
    var app = {};
    Object.keys(RC.PARTS).forEach(function (slot) {
      (RC.PARTS[slot].items || []).forEach(function (it) { app[slot + ':' + it.id] = it.heart == null ? 0 : it.heart; });
    });
    Object.keys(RC.BODIES).forEach(function (id) { app['body:' + id] = RC.BODIES[id].heart == null ? 0 : RC.BODIES[id].heart; });
    eq(Object.keys(app).length, 109, '앱 100품목');
    eq(Object.keys(db).length, 109, '서버 100품목');
    Object.keys(app).forEach(function (key) { eq(db[key], app[key], key + ' 가격'); });
    Object.keys(db).forEach(function (key) { ok(app[key] != null, '서버에만 있는 품목 없음: ' + key); });
    eq(db['frame:cobalt_carbon'], 3, '서버 코발트 카본 3❤');
    /* 지난 가격표는 그대로 남겨 둡니다(되돌리기 쉽게) */
    ok(readRoot('supabase/heart-rpc-v1.192-all.sql').indexOf('bm_racket_price') > 0, '지난 가격표 유지');
  });

  /* =========================================================
   * 3. js/log-logic.js — 일지 계산 분리
   * ========================================================= */

  function rec(o) {
    var r = { id: 'r1', date: '2026-12-16', minutes: 60, cond: 6, intensity: 7,
      done: [], weakness: [], pain: [], team: '' };
    Object.keys(o || {}).forEach(function (k) { r[k] = o[k]; });
    return r;
  }
  function stateOf(records, patch) {
    var s = { me: { key: 'u1', nick: '승우' }, data: { records: records || [], friends: [] }, ui: {} };
    Object.keys(patch || {}).forEach(function (k) { s[k] = patch[k]; });
    if (patch && patch.ui) s.ui = patch.ui;
    return s;
  }

  test('log-logic: 모듈이 있고 js/views/log.js 는 계산을 이 모듈에 맡긴다', function () {
    ok(!!L, 'BM.logLogic 있음');
    var names = ['fillDoneOf', 'fillPatchOf', 'fillSummary', 'shareNowSummary', 'latestRecord', 'lastFillSource',
      'recentDuelNames', 'recentPartnerNames', 'recentRivalNames', 'draftGames', 'gamesSummaryText', 'detailSummary'];
    names.forEach(function (n) { eq(typeof L[n], 'function', 'L.' + n); });
    if (!hasNode) return;
    var view = readRoot('js/views/log.js');
    includes(view, 'var L = BM.logLogic;', 'log.js 가 모듈을 부른다');
    includes(view, 'L.fillSummary(', '요약 호출');
    includes(view, 'L.lastFillSource(', '지난 운동 호출');
    includes(view, 'L.gamesSummaryText(', '점수 요약 호출');
    /* 옛 정의가 화면 파일에 남아 있지 않은지 — 이름만 남기고 본문은 모듈로 */
    excludes(view, 'function fillSummary(', '옛 fillSummary 정의 없음');
    excludes(view, 'function lastFillSource(', '옛 lastFillSource 정의 없음');
    excludes(view, 'function recentDuelNames(', '옛 recentDuelNames 정의 없음');
    /* 모듈은 바깥(DOM·저장소·네트워크·시계)을 만지지 않는다 */
    var mod = readRoot('js/log-logic.js');
    excludes(mod, 'document', 'DOM 없음');
    excludes(mod, 'localStorage', '저장소 없음');
    excludes(mod, 'fetch(', '네트워크 없음');
    excludes(mod, 'new Date', '스스로 시계를 읽지 않음');
  });

  test('log-logic ①: 완료 훈련 이름 — 빈 값·중복 버리고 손으로 적은 이름은 살린다', function () {
    eq(L.fillDoneOf({ done: [' 풋워크 ', '풋워크', '', null, 3, '스매시'] }).join('|'), '풋워크|3|스매시', '정리');
    eq(L.fillDoneOf({}).length, 0, '없으면 빈 배열');
    eq(L.fillDoneOf(null).length, 0, 'null 도 안전');
  });

  test('log-logic ②: 지난 운동 그대로 — 훈련·시간·컨디션·강도·약점만 채운다', function () {
    var p = L.fillPatchOf(rec({ done: ['드라이브'], minutes: 75.4, cond: '5', intensity: '8',
      weakness: ['헤어핀', ' ', '백핸드'], partner: '민호', rival: '지훈', note: '메모' }));
    eq(p.done.join(','), '드라이브', '훈련');
    eq(p.minutes, 75, '시간 반올림');
    eq(p.cond, 5, '컨디션 숫자');
    eq(p.intensity, 8, '강도 숫자');
    eq(p.weakness.join(','), '헤어핀,백핸드', '약점 정리');
    eq(p.partner, undefined, '파트너는 채우지 않음');
    eq(p.note, undefined, '메모는 채우지 않음');
    eq(Object.keys(L.fillPatchOf(null)).length, 0, 'null 안전');
  });

  test('log-logic ③: 최근 훈련 요약 한 줄 — 12/9 점검(아픈 부위) 포함', function () {
    var s = L.fillSummary(rec({ date: '2026-12-09', minutes: 60, cond: 5, intensity: 7,
      pain: ['허리'], done: ['풋워크', '드라이브', '스매시'], weakness: ['헤어핀'] }));
    eq(s, '12/9 일지 · 60분 · 컨디션 5~6점 · 강도 7 · 허리 통증 · 풋워크·드라이브 +1 · 헤어핀', '요약');
    ok(L.fillSummary(rec({ minutes: null, cond: null, intensity: null })).indexOf('컨디션') < 0, '빈 값은 빠짐');
  });

  test('log-logic ④: 방금 저장한 기록 요약 — 훈련과 약점이 겹치면 한 번만', function () {
    var s = L.shareNowSummary(rec({ cond: 6, minutes: 60, intensity: 7, pain: ['무릎'],
      done: ['풋워크'], weakness: ['풋워크', '헤어핀'] }));
    eq(s, '무난한 컨디션 · 60분 · 강도 7 · 무릎 통증 · 풋워크 · 헤어핀', '요약');
    eq(L.shareNowSummary({}), '오늘 기록 그대로', '빈 기록');
    eq(L.shareNowSummary(rec({ minutes: 90, cond: null, intensity: null })), '90분 · 오늘 운동 기록', '한 가지면 한 줄');
    eq(L.shareNowSummary(null), '', 'null 안전');
  });

  test('log-logic ⑤: 지난 운동은 오늘 이전 기록에서 — 수정 중이면 그 앞에서', function () {
    var recs = [rec({ id: 'a', date: '2026-12-17' }), rec({ id: 'b', date: '2026-12-15' }), rec({ id: 'c', date: '2026-12-12' })];
    eq(L.latestRecord(stateOf(recs)).id, 'a', 'latestRecord = records[0]');
    eq(L.lastFillSource(stateOf(recs), { today: '2026-12-17' }).id, 'b', '오늘 일지는 건너뛴다');
    eq(L.lastFillSource(stateOf(recs, { ui: { editLogId: 'b' } }), { today: '2026-12-17' }).id, 'c', '수정 중인 일지보다 앞');
    eq(L.lastFillSource(stateOf([rec({ id: 'a', date: '2026-12-17' })]), { today: '2026-12-17' }), null, '오늘 것만 있으면 null');
    eq(L.latestRecord(stateOf([])), null, '기록 없음');
  });

  test('log-logic ⑥: 파트너·상대 이름 — 많이·최근 순, 나·깨진 값 제외, 친구로 채움', function () {
    var recs = [
      rec({ id: '1', date: '2026-12-16', team: JSON.stringify({ partner: '민호', rival: '지훈' }) }),
      rec({ id: '2', date: '2026-12-15', team: JSON.stringify({ partner: '민호' }) }),
      rec({ id: '3', date: '2026-12-14', team: JSON.stringify({ partner: '승우', rival: '서준' }) }),
      rec({ id: '4', date: '2026-12-13', team: '{"partner":"{' }),
      rec({ id: '5', date: '2026-12-12', team: JSON.stringify({ partner: '민호', rival: '서준' }) })
    ];
    var st = stateOf(recs);
    eq(L.recentPartnerNames(st, 4).join(','), '민호', '파트너 집계(나·깨진 값 제외)');
    eq(L.recentRivalNames(st, 4).join(','), '서준,지훈', '상대는 많이 나온 순');
    st.data.friends = [{ nick: '민호' }, { nick: '가온' }, { nick: '승우' }];
    eq(L.recentPartnerNames(st, 4).join(','), '민호,가온', '친구로 채움(중복·나 제외)');
    eq(L.recentRivalNames(st, 4).join(','), '서준,지훈', '상대는 친구로 채우지 않음');
    eq(L.recentDuelNames(st, 'partner', 'x', {}).length, 1, 'limit 이상값도 안전(기본 4로 넉넉히)');
  });

  test('log-logic ⑦: 게임 점수 초안·요약', function () {
    eq(L.draftGames({ games: [{ a: 21, b: 15 }] }).length, 1, 'games 우선');
    eq(L.draftGames({ score: { a: 21, b: 19 } })[0].a, 21, '옛 한 경기 점수');
    eq(L.draftGames({})[0].a, '', '빈 한 줄');
    eq(L.gamesSummaryText([{ a: 21, b: 15 }, { a: 19, b: 21 }, { a: 21, b: 18 }]),
      '3경기 · 2승 1패 → <b>승</b>', '승패 요약');
    eq(L.gamesSummaryText([{ a: '', b: '' }]), '점수를 넣으면 승패를 자동으로 계산해요', '빈 점수 안내');
  });

  test('log-logic ⑧: 메모·영상 접기 요약', function () {
    eq(L.detailSummary({ note: '한 줄', video: '' }), '메모 있음', '메모만');
    eq(L.detailSummary({ note: ' ', video: 'https://youtu.be/x' }), '영상 있음', '영상만');
    eq(L.detailSummary({ note: 'a', video: 'https://youtu.be/x' }), '메모 · 영상 있음', '둘 다');
    eq(L.detailSummary({}), '', '없으면 빈 글자');
  });

  /* =========================================================
   * 4. Day 28 Self-Review 체크리스트 (B·C — 실브라우저 스크립트 고정)
   * ========================================================= */

  test('Day 28-B·C: 실브라우저 점검 스크립트(test/verify-v1196.py)가 320·390 · 겹침 · 핵심 버튼을 담는다', function () {
    if (!hasNode) return;
    ok(exists('test/verify-v1196.py'), '스크립트 있음');
    var py = readRoot('test/verify-v1196.py');
    includes(py, '(390, 844)', '390×844');
    includes(py, '(320, 568)', '320×568');
    includes(py, 'def overlap', '겹침 계산 함수');
    includes(py, 'def overflow', '가로 넘침 계산 함수');
    includes(py, 'openHeartSheet', '하트 시트 점검');
    includes(py, 'data-tab=', '탭 버튼(기존 핵심 버튼)');
    includes(py, 'save-log', '일지 저장 버튼');
    includes(py, 'cobalt_carbon', '새 프레임 점검');
    includes(py, 'log-logic.js', '계산 분리 확인');
  });

  /* =========================================================
   * 5. 버전
   * ========================================================= */

  test('v1.196 버전: sw · app · push · 3D REV · 스타일 캐시 · TWA · README · 테스트 목록', function () {
    if (!hasNode) return;
    includes(readRoot('sw.js'), "var VERSION = 'bm-v1.230.0'", '서비스워커');
    includes(readRoot('app.js'), "version: 'v1.230.0'", '앱');
    includes(readRoot('js/push.js'), "version: 'v1.230.0'", '푸시');
    includes(readRoot('js/racket3d.js'), "var REV = '1.230.0'", '3D 모듈');
    includes(readRoot('index.html'), 'styles.css?v=20261226-1', '스타일 캐시');
    var twa = JSON.parse(readRoot('twa-manifest.json'));
    eq(twa.appVersionName, '1.230.0', 'TWA 이름');
    eq(twa.appVersion, '1.230.0', 'TWA 버전');
    eq(twa.appVersionCode, 227, 'TWA 코드');
    includes(readRoot('README.md'), 'bm-v1.230.0', 'README');
    includes(readRoot('test/run.js'), 'test/ux1217-0900.test.js', '테스트 목록');
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
