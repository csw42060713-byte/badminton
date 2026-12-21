/* ============================================================
 * test/v1168.test.js — bm-v1.168.0 (2026-12-10 저녁)
 *
 *   ① 인스타 버스트 영상 — 2D 그림 라켓 대신 **진짜 3D 라켓의 스매시 모션**
 *      · 화면 밖 9:16 캔버스(배경 투명 · 화면 루프 없음)에 racket3d 를 띄우고,
 *        영상 한 장마다 api.frame(그 나이) 으로 그려 영상 캔버스에 얹습니다.
 *      · 임팩트가 영상 시각표의 T.hit(0.90초)에 정확히 오도록 역산(stageArmAt).
 *      · 타점(hitScreen)을 받아 2D 섬광·충격파도 그 자리에 맞춥니다.
 *      · WebGL 이 없으면(이 노드 테스트 포함) 예전 2D 라켓 그림 그대로 — 화면이 비지 않습니다.
 *   ② 🎮 3D 배드민턴 게임 입구를 꺼내기
 *      · MY 첫 화면(공유 카드 입구 바로 아래)에 '3D 배드민턴 치기' 한 줄 — 시트를 안 열어도 보임
 *      · 내 커스텀 라켓 시트: 3D 쇼룸 바로 아래(파츠 칩보다 위)로 꺼내고, 접힘은 '자랑 카드 · 공유'
 *   ③ 버전(bm-v1.168.0 · styles v=20261210-4 · TWA 164)
 *
 *   실행: node test/run.js
 * ============================================================ */
(function (root) {
  'use strict';
  var BM = root.BM;
  var U = BM.util;
  var t = BM.test, test = t.test, eq = t.eq, ok = t.ok, includes = t.includes, excludes = t.excludes;

  var hasNode = typeof require === 'function' && typeof root.__REPO_ROOT__ === 'string';
  var fs = hasNode ? require('fs') : null;
  var path = hasNode ? require('path') : null;

  function readRoot(file) {
    return fs.readFileSync(path.join(root.__REPO_ROOT__, file), 'utf8');
  }

  var ME = 'u_1168_me';
  var CUSTOM = {
    body: 'power77', frame: 'gold', string: 'lime', grip: 'black', stencil: 'wing',
    charm: 'shuttle', effect: 'fire', initial: '승', unlocked: []
  };

  function stateOf(custom) {
    var rows = [];
    return {
      ready: true, mode: 'local', rows: rows,
      me: {
        key: ME, nick: '승우', level: 'C조', discipline: '복식', club: '나래울',
        theme: { theme: 'th_night', avatar: '🏸', gear: { custom: custom || CUSTOM } }
      },
      data: BM.store.derive(rows, ME),
      drafts: { log: { date: U.ymd(), cond: null } },
      ui: { tab: 'my' }, stats: { writes: 0, blocked: 0, failed: 0 }
    };
  }

  /* ---------- 가짜 2D 컨텍스트 (v1.152 와 같은 방식) ---------- */
  function textWidth(text, font) {
    var m = /(\d+)px/.exec(font || '');
    var size = m ? Number(m[1]) : 24;
    var w = 0, src = String(text);
    for (var i = 0; i < src.length; i++) w += src.charCodeAt(i) > 0x2e80 ? size : size * 0.56;
    return w;
  }
  function mock() {
    var log = { texts: [], images: [], ops: 0 };
    function grad() { return { addColorStop: function () {} }; }
    var g = {
      fillStyle: '', strokeStyle: '', lineWidth: 1, font: '800 24px sans', textAlign: 'left',
      shadowColor: '', shadowBlur: 0, globalAlpha: 1, lineCap: '', lineJoin: '', letterSpacing: '0px',
      clearRect: function () {}, fillRect: function () { log.ops++; }, strokeRect: function () {},
      beginPath: function () {}, moveTo: function () {}, lineTo: function () {}, closePath: function () {},
      rect: function () {}, arcTo: function () {}, arc: function () {}, ellipse: function () {},
      quadraticCurveTo: function () {}, bezierCurveTo: function () {},
      fill: function () { log.ops++; }, stroke: function () { log.ops++; },
      clip: function () {}, save: function () {}, restore: function () {},
      translate: function () {}, scale: function () {}, rotate: function () {},
      createLinearGradient: grad, createRadialGradient: grad,
      measureText: function (text) { return { width: textWidth(text, g.font) }; },
      fillText: function (text) { log.texts.push(String(text)); log.ops++; },
      strokeText: function (text) { log.texts.push(String(text)); },
      drawImage: function (img, x, y, w, h) { log.images.push({ x: x, y: y, w: w, h: h }); log.ops++; }
    };
    return { ctx: g, log: log };
  }

  function model() {
    return BM.sharevideo.buildModel({
      mode: 'today', big: { value: '65', unit: '분', label: '운동 시간' },
      date: '12/10 (목)', gymName: '나래울체육관', minutes: 65, recordText: '2승 1패',
      racket: BM.racketcustom.normalizeCustom(CUSTOM), racketLevel: 'ok'
    });
  }

  /* ============================================================
   * 1. 3D 무대 — 시각표·타점·연결
   * ============================================================ */

  test('v1.168 3D 무대: 9:16 캔버스 · 영상보다 먼저 카드로 넘어가지 않는다', function () {
    var v = BM.sharevideo, S = v.STAGE;
    ok(!!S, '무대 설정이 있다');
    eq(S.cssW, 360, '화면 밖 캔버스 가로');
    eq(S.cssH, 640, '화면 밖 캔버스 세로');
    ok(Math.abs(S.cssW / S.cssH - 9 / 16) < 0.0001, '정확히 9:16 (2배로 구우면 720×1280)');
    ok(S.fade0 > v.T.hit && S.fade0 < S.fade1, '임팩트 뒤에 라켓을 걷어 냅니다: ' + S.fade0 + '~' + S.fade1);
    ok(S.fade1 <= v.T.burst1 + 0.0001, '오늘 운동 카드(1.45초) 전에 완전히 사라진다');
  });

  test('v1.168 3D 무대: 정타가 영상 시각표의 T.hit(0.90초)에 딱 온다', function () {
    var v = BM.sharevideo;
    var hitAt = BM.racketcustom.HIT_AT;          /* 3D 스매시 임팩트(ms) */
    var arm = v.stageArmAt();
    ok(arm > v.T.charge0 && arm < v.T.hit, '스매시 시작이 스윙 무렵: ' + arm);
    ok(Math.abs(arm - v.T.swing0) < 0.05, '2D 스윙 시작(0.58초)과 3백스윙이 거의 같이 시작');
    ok(Math.abs((arm + hitAt / 1000) - v.T.hit) < 0.0005, '3D 정타 = T.hit');
    /* 스매시 시작 전(차징)은 준비 자세, 그 뒤로는 (t - arm)*1000 ms 나이로 그립니다 */
    var src = readRoot('js/sharevideo.js');
    includes(src, 'at: (t - arm) * 1000', '영상 시각 → 3D 나이');
    includes(src, 'idle: true', '차징 동안은 스매시 없이 준비 자세');
  });

  test('v1.168 3D 무대: 화면 밖에서 만들고 · 화면 루프 없이 · 배경 투명으로 얹는다', function () {
    if (!hasNode) return;
    var src = readRoot('js/sharevideo.js');
    includes(src, 'BM.racket3d.create(host, stageCtx(spec), { transparent: true, manual: true, dpr: 2 })',
      '투명 · 수동 프레임 · 720×1280');
    includes(src, "host.style.cssText = 'position:fixed;left:-10000px;", '화면 밖(오프스크린)');
    includes(src, "cv.style.cssText = 'display:block;width:100%;height:100%;'", '시트 규칙(240px)에 눌리지 않게');
    includes(src, 'g.drawImage(cv, 0, 0, w, h)', '영상 한 장 위에 그대로');
    includes(src, 'STAGE.drawn += 1', '점검용 그린 장 수');
    /* 시트를 닫으면 3D(WebGL)도 함께 닫습니다 */
    includes(src, 'stageClose();', '정리');
    var iStop = src.indexOf('function stop()');
    ok(iStop > 0 && src.slice(iStop, iStop + 320).indexOf('stageClose()') > 0, 'stop() 이 무대를 닫는다');
  });

  test('v1.168 3D 무대: 타점을 받아 2D 섬광·충격파를 그 자리에 맞춘다', function () {
    if (!hasNode) return;
    var v = BM.sharevideo;
    var src = readRoot('js/sharevideo.js');
    includes(src, 'var stageRes = (st.id === \'card\') ? null : paintStage3D(g, w, h, m, opts);', '단계마다 3D를 먼저 그린다');
    includes(src, 'paintImpact(g, w, h, m, mo, st, stageRes ? hit : null)', '임팩트에 타점 전달');
    includes(src, 'paintBurst(g, w, h, m, mo, st, stageRes ? hit : null)', '폭발에 타점 전달');
    includes(src, 'if (!stageRes) paintSwing(g, w, h, m, mo);', '3D가 없을 때만 2D 라켓');
    includes(src, 'var k3 = hit ? 0.56 : 1;', '3D 폭발이 있으면 2D 링은 조금만');
    /* 3D 쪽이 알려 주는 타점 */
    var r3 = readRoot('js/racket3d.js');
    includes(r3, 'hitScreen: function () { return hitScreen(); }', '타점(화면 좌표) 공개');
    includes(r3, 'function hitScreen() {', '투영 계산');
    includes(r3, '_hitNdc.copy(hitPos).project(camera);', '카메라로 투영');
  });

  test('v1.168 3D 무대: WebGL 이 없으면 예전 2D 라켓 그림 그대로(화면이 비지 않는다)', function () {
    var v = BM.sharevideo;
    eq(v._stage(), null, '노드에는 무대가 없다');
    var m = mock();
    var times = [0.2, 0.62, 0.80, 0.90, 0.98, 1.10, 1.30, 1.55, 2.2, 3.2];
    times.forEach(function (tt) {
      m.log.ops = 0;
      v.paintFrame(m.ctx, v.W, v.H, tt, model());
      ok(m.log.ops > 5, 't=' + tt + '초에도 한 장이 그려진다 (' + m.log.ops + ')');
    });
  });

  /* ============================================================
   * 2. racket3d 쪽 — 프레임 API 와 옵션 (기존 쇼룸은 그대로)
   * ============================================================ */

  test('v1.168 racket3d: 프레임 API + 투명·수동·픽셀비율 옵션 (기본값은 지금 그대로)', function () {
    if (!hasNode) return;
    var src = readRoot('js/racket3d.js');
    includes(src, 'function create(host, ctx, opts) {', '옵션을 받는 create');
    includes(src, 'stageG.visible = !opts.transparent;', '투명이면 배경판·바닥 빛을 숨김');
    /* bm-v1.189.0 — 폰 GPU 부담을 덜어내려 기본 상한을 2 → 1.5 로 낮췄습니다 */
    includes(src, 'var dprCap = (opts.dpr == null) ? 1.5 :', '픽셀 비율 상한(기본 1.5)');
    includes(src, 'if (!opts.manual) raf = root.requestAnimationFrame(loop);', '수동이면 화면 루프 없음');
    includes(src, 'frame: function (opt) {', '프레임 한 장 API');
    includes(src, 'if (opt.idle) {', '준비 자세(차징)');
    includes(src, 'prepareSmash(smashKind);', '스매시 준비');
    includes(src, 'return { armed: true, hit: hitScreen() };', '타점을 함께 돌려줌');
    /* 기존 쇼룸 — 옵션 없이 부르는 곳은 그대로 */
    var rc = readRoot('js/racketcustom.js');
    includes(rc, 'var a3 = BM.racket3d.create(host, ctx);', '시트의 3D 쇼룸은 예전 그대로');
  });

  test('v1.168 racket3d: 프레임 API 는 노드에서도 안전하다(무대 없음 = false)', function () {
    var R3 = BM.racket3d;
    ok(typeof R3.create === 'function', 'create 있음');
    eq(R3.available(), false, '노드에는 WebGL 없음');
    eq(R3.create(null, {}), null, '호스트가 없으면 null');
  });

  /* ============================================================
   * 3. 🎮 게임 입구 — MY 첫 화면 + 라켓 시트
   * ============================================================ */

  test('v1.168 MY: 공유 카드 입구 바로 아래에 3D 배드민턴 치기 한 줄이 보인다', function () {
    var html = BM.views.my.render(stateOf());
    includes(html, 'data-act="play3d"', '게임 입구');
    includes(html, 'class="gameentry"', '한 줄 카드');
    includes(html, '3D 배드민턴 치기', '무엇을 하는지');
    includes(html, '내 라켓 그대로 · SMASH RALLY 3D', '한 줄 설명');
    includes(html, 'aria-label="지금 입은 내 라켓으로 3D 배드민턴 게임 치러 가기"', '읽어 주는 이름');
    var iShare = html.indexOf('class="share-entry"');
    var iGame = html.indexOf('data-act="play3d"');
    var iGear = html.indexOf('data-region="gear"');
    ok(iShare > 0 && iGame > iShare, '공유 카드 입구 다음');
    ok(iGear > iGame, '라켓 카드보다 위(첫 화면)');
    /* 시트를 열지 않아도 되므로 라켓 시트를 여는 단추와 별개 */
    includes(html, 'data-act="racket-sheet"', '라켓 꾸미기 단추는 그대로');
  });

  test('v1.168 MY: 게임 단추를 누르면 그 라켓(?c= 스킨) 그대로 게임으로 간다', function () {
    if (!hasNode) return;
    var src = readRoot('js/views/my.js');
    includes(src, "if (ev.target.closest('[data-act=\"play3d\"]')) {", '클릭 위임');
    includes(src, 'BM.racketcustom.openPlay3d(ctx);', '게임 주소 열기');
    var RC = BM.racketcustom;
    var url = RC.play3dUrl(RC.normalizeCustom(CUSTOM));
    ok(url.indexOf(RC.GAME3D_URL + '?c=') === 0, '게임 주소 + ?c=');
    ok(/^[A-Za-z0-9_-]+$/.test(url.slice((RC.GAME3D_URL + '?c=').length)), 'base64url 스킨');
  });

  test('v1.168 시트: 게임 입구는 접힘 밖 — 3D 쇼룸 바로 아래(파츠 칩보다 위)', function () {
    var html = BM.racketcustom.sheetBody(stateOf());
    includes(html, 'data-rk-play3d="1"', '게임 입구');
    includes(html, '내 라켓으로 3D 랠리 치기', '무엇을 하는지');
    includes(html, '3D 배드민턴 치기 · SMASH RALLY 3D', '한 줄 설명');
    var i3d = html.indexOf('data-rk-3d');
    var iPlay = html.indexOf('class="rkplay"');
    var iPick = html.indexOf('data-rk-pick');
    var iFold = html.indexOf('data-rk-fold="share"');
    ok(iPlay > i3d, '3D 쇼룸 다음');
    ok(iPlay < iPick, '파츠 칩보다 위');
    ok(iPlay < iFold, '접힌 줄보다 위(밖)');
    var fold = html.replace(/[\s\S]*?<details class="rkfold" data-rk-fold="share"/, '');
    fold = fold.slice(0, fold.indexOf('</details>'));
    excludes(fold, 'data-rk-play3d', '접힘 안에는 게임 단추가 없다');
  });

  test('v1.168 시트: 접힘은 자랑 카드·공유·배경화면만 — 무엇이 들었는지 한 줄로', function () {
    var html = BM.racketcustom.sheetBody(stateOf());
    includes(html, '자랑 카드 · 공유', '접힘 제목');
    includes(html, '자랑 카드 · 인스타 공유 카드 · 폰 배경화면', '요약 한 줄');
    includes(html, 'data-rk-brag="1"', '3D 라켓만 저장');
    includes(html, 'data-rk-share="1"', '기록 + 라켓 공유 카드');
    includes(html, 'data-rk-poster-save="1"', '9:16 배경화면 저장');
    includes(html, 'data-rk-wallpaper="1"', '폰 바탕화면');
    eq((html.match(/data-rk-fold=/g) || []).length, 1, '접힌 줄은 하나');
  });

  test('v1.168 스타일: 한 줄 카드 두 곳 · 44px 이상 · 3D 전체화면에서는 숨김', function () {
    if (!hasNode) return;
    var css = readRoot('styles.css');
    includes(css, '.gameentry {', 'MY 게임 입구');
    includes(css, 'min-height: 54px;', 'MY 게임 입구 터치 영역');
    includes(css, '.rkplay__go {', '시트 게임 버튼');
    includes(css, 'min-height: 50px;', '시트 게임 버튼 터치 영역');
    includes(css, '.sheet.is-rkfull .rkplay,', '3D 전체화면에서는 숨김');
    includes(css, '.rkplay__lbl { font-size: 14.5px; font-weight: 900; }', '두 줄 라벨');
    /* 좁은 화면에서도 한 줄 유지 — 넘치면 …로 줄임 */
    includes(css, '.gameentry__s { font-size: 11.5px; font-weight: 700; color: var(--muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }',
      '설명은 한 줄 · 넘치면 …');
  });

  /* ============================================================
   * 4. 버전
   * ============================================================ */

  test('v1.168 버전: sw · app · push · 3D · 스타일 캐시 · TWA · README · 테스트 목록', function () {
    if (!hasNode) return;
    var sw = readRoot('sw.js'), app = readRoot('app.js'), index = readRoot('index.html');
    var push = readRoot('js/push.js'), r3 = readRoot('js/racket3d.js');
    includes(sw, "var VERSION = 'bm-v1.209.0'", 'sw.js');
    includes(app, "version: 'v1.209.0'", 'app.js');
    includes(push, "version: 'v1.209.0'", 'push.js');
    includes(r3, "var REV = '1.209.0'", 'racket3d REV');
    includes(index, 'styles.css?v=20261221-3', '스타일 캐시 키');
    var twa = JSON.parse(readRoot('twa-manifest.json'));
    eq(twa.appVersionName, '1.209.0', 'TWA 이름');
    eq(twa.appVersion, '1.209.0', 'TWA appVersion');
    eq(twa.appVersionCode, 205, 'TWA 버전 코드 +1');
    includes(readRoot('README.md'), 'bm-v1.168.0', 'README');
    includes(readRoot('test/run.js'), 'test/v1168.test.js', '테스트 목록');
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
