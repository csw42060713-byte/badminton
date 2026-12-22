/* ============================================================
 * test/v1159.test.js — bm-v1.168.0 (2026-12-10)
 *
 *   1) 각오 배경 제거 — 세로 사자성어 5종 · 붉은 낙관 · '매일 할 운동' 입력이
 *      화면·CSS·3D 쇼룸·9:16 배경화면·바탕화면(Java) 어디에도 없습니다.
 *      (승우 님: "각오는 없애는 게 나을 듯", "너무 중국풍이야")
 *   2) 예전 저장값 안전 — theme.gear.custom.solo · daily 가 남아 있어도 열 때 오류 없이
 *      무시하고, 다음 저장에 다시 나타나지 않습니다(Day 13).
 *   3) 남긴 것 — 📱 9:16 폰 배경화면 저장(라켓 한 자루만) · 자랑/공유 카드 · 3D 랠리.
 *   4) 버전 · 보호 — sw / app / push / 3D rev / 스타일 캐시 / TWA · 실존 선수 이름 없음.
 *
 *   실행: node test/run.js
 * ============================================================ */
(function (root) {
  'use strict';
  var BM = root.BM;
  var U = BM.util;
  var t = BM.test, test = t.test, eq = t.eq, ok = t.ok, includes = t.includes, excludes = t.excludes;

  var hasNode = false;
  try { hasNode = typeof require === 'function' && typeof root.__REPO_ROOT__ === 'string'; } catch (e) { hasNode = false; }

  function readRoot(file) {
    var fs = require('fs'), path = require('path');
    return fs.readFileSync(path.join(root.__REPO_ROOT__, file), 'utf8');
  }

  var RC = BM.racketcustom;
  var W = BM.wallpaper;

  var ME = {
    key: BM.seed.ME, nick: '나래', level: 'C조', discipline: '복식', bio: '소개',
    region: '경기', club: '나래울', theme: { theme: 'th_night', avatar: '🦋' }
  };

  function stateWith(custom) {
    var me = JSON.parse(JSON.stringify(ME));
    me.theme.gear = { racket: '파워 77', custom: RC.normalizeCustom(custom) };
    me.gear = JSON.parse(JSON.stringify(me.theme.gear));
    me.gears = [JSON.parse(JSON.stringify(me.theme.gear))];
    return { me: me, data: { records: [], gear: null }, ui: {} };
  }

  /* =========================================================
   * 1. 각오 배경 제거 — 더 이상 없는 것
   * ========================================================= */

  test('v1.167 각오 제거: 사자성어·매일 할 운동 함수와 값이 없다', function () {
    ['SOLO', 'SOLO_IDS', 'SOLO_OFF', 'SOLO_DEFAULT', 'DAILY_MAX', 'DAILY_LINE_MAX', 'DAILY_LINES',
      'normalizeSolo', 'normalizeDaily', 'dailyLines', 'soloOf',
      'posterHtml', 'syncPoster', 'mottoHtml', 'syncMotto'].forEach(function (k) {
      eq(RC[k], undefined, 'BM.racketcustom.' + k + ' 없음');
    });
    /* 화면 조각도 사라졌습니다 */
    var js = readRoot('js/racketcustom.js');
    excludes(js, 'data-rk-motto', '각오 배경 카드 없음');
    excludes(js, 'data-rk-solo', '사자성어 칩 없음');
    excludes(js, 'data-rk-daily-input', '매일 할 운동 입력칸 없음');
    excludes(js, 'data-rk-daily-save', '운동 저장 단추 없음');
    excludes(js, 'rkposter', '3D 위 세로 한자 오버레이 없음');
    excludes(js, 'paintHanjaChar', '한자 그리기 없음');
    excludes(js, 'paintSeal', '붉은 낙관 없음');
    excludes(js, '唯我獨尊', '세로 사자성어 글자 없음');
    excludes(js, '세로 사자성어 고르기', '사자성어 고르기 안내 없음');
    excludes(js, '매일 할 운동 · 최대', '운동 입력 안내 없음');
  });

  test('v1.167 각오 제거: 3D 쇼룸 아래는 저장·공유 한 줄만 접힌다', function () {
    var html = RC.sheetBody(stateWith({ frame: 'onyx' }));
    var i3d = html.indexOf('data-rk-3d');
    var iFold = html.indexOf('data-rk-fold="share"');
    var iPick = html.indexOf('data-rk-pick');
    ok(i3d >= 0 && iFold > i3d, '3D → 저장·공유 접힘');
    ok(iPick > iFold, '접힌 줄 바로 뒤에 파츠 고르기');
    excludes(html, 'data-rk-fold="motto"', '각오 배경 접힘 없음');
    excludes(html, '각오', '본문에 각오 없음');
    /* 접힘 계산도 'share' 하나만 기억합니다 */
    includes(html, '📸', '저장·공유 아이콘');
  });

  test('v1.167 각오 제거: 스타일시트·바탕화면에도 각오 배경 규칙이 남지 않는다', function () {
    var css = readRoot('styles.css');
    excludes(css, '.rkmotto {', '각오 배경 카드 스타일 없음');
    excludes(css, '.rkmotto__', '각오 배경 카드 내부 규칙 없음');
    excludes(css, '.rkposter', '세로 한자 오버레이 스타일 없음');
    excludes(css, 'Noto Serif', '붓글씨 명조 없음');
    includes(css, '.rkdl__go', '9:16 저장 단추 스타일은 남음');
    includes(css, '.rk3d__view { position: relative; }', '3D 감싸는 칸은 그대로');

    var cfg = readRoot('android-wallpaper/v14/WallpaperConfig.java');
    excludes(cfg, 'presetHan', '앱도 한자 프리셋 없음');
    excludes(cfg, '唯我獨尊', '앱에 사자성어 없음');
    excludes(cfg, 'dailyOf', '앱도 매일 할 운동 없음');
    var art = readRoot('android-wallpaper/v14/WallpaperArt.java');
    excludes(art, 'drawPoster', '바탕화면이 세로 글귀를 그리지 않음');
    excludes(readRoot('android-wallpaper/v14/ShuttlixWallpaperService.java'), 'drawPoster', '서비스 호출 없음');
    excludes(readRoot('android-wallpaper/v14/WallpaperSettingsActivity.java'), 'drawPoster', '미리보기 호출 없음');
  });

  /* =========================================================
   * 2. 예전 저장값 — 무시하고 안전하게
   * ========================================================= */

  test('v1.167 저장: 예전 solo·daily 저장값은 오류 없이 무시한다', function () {
    var c = RC.normalizeCustom({ body: 'power77', solo: 'yado', daily: '스텝 20분\n스매시 100개' });
    eq(c.body, 'power77', '다른 파츠는 그대로');
    eq(c.solo, undefined, 'solo 는 옮기지 않는다');
    eq(c.daily, undefined, 'daily 는 옮기지 않는다');
    eq(RC.hasCustom(RC.normalizeCustom({ solo: 'yado' })), false, '각오만 있던 기록은 빈 라켓');
    eq(RC.hasCustom(RC.normalizeCustom({ daily: '스텝 20분' })), false, '운동만 있던 기록도 빈 라켓');
    eq(RC.hasCustom(RC.normalizeCustom({ initial: 'NR', solo: 'yado' })), true, '각인 등 다른 기록이 있으면 저장');
    /* 깨진 값·옛 모양도 예외 없이 */
    [null, '', '깨진 문자열', '{"solo":', { solo: { a: 1 } }, { daily: 12 }, []].forEach(function (v) {
      var out = RC.normalizeCustom(v);
      ok(out && typeof out === 'object', '깨진 값도 객체: ' + String(v));
      eq(out.solo, undefined, '어떤 값이어도 solo 없음');
    });
    /* 화면 상태에도 실리지 않는다 */
    var st = stateWith({ body: 'power77', solo: 'yado', daily: '스텝 20분' });
    eq(RC.customOf(st.me).solo, undefined, '지금 상태에 solo 없음');
    excludes(JSON.stringify(RC.sheetBody(st)), '唯我獨尊', '시트 어디에도 한자 없음');
  });

  test('v1.167 저장: 다시 저장해도 예전 각오 값이 되살아나지 않는다', function () {
    var src = readRoot('js/racketcustom.js');
    var normalize = src.slice(src.indexOf('function normalizeCustom(o)'), src.indexOf('function isPartSlot(slot)'));
    excludes(normalize, 'out.solo', 'normalizeCustom 이 solo 를 옮기지 않는다');
    excludes(normalize, 'out.daily', 'normalizeCustom 이 daily 를 옮기지 않는다');
    excludes(normalize, 'SOLO_', 'SOLO 상수 참조 없음');
  });

  /* =========================================================
   * 3. 남긴 것 — 9:16 배경화면(라켓만)
   * ========================================================= */

  test('v1.167 배경화면: 저장·공유 접힘 안에 9:16 단추가 그대로 있다', function () {
    var html = RC.posterSaveHtml();
    includes(html, 'data-rk-poster-save="1"', '저장 단추');
    includes(html, '폰 배경화면 저장', '이름');
    includes(html, '9:16 · 1080×1920', '크기 안내');
    eq((html.match(/<button type="button"/g) || []).length, 1, '단추 하나');
    var body = RC.sheetBody(stateWith({}));
    var iFold = body.indexOf('data-rk-fold="share"');
    var iBtn = body.indexOf('data-rk-poster-save');
    ok(iFold >= 0 && iBtn > iFold, '저장·공유 접힘 안');
    var js = readRoot('js/racketcustom.js');
    includes(js, "closest('[data-rk-poster-save]')", '누르면 열린다');
  });

  test('v1.167 배경화면: 배치는 라켓 한 자루 — 글자 자리가 없다', function () {
    var L = RC.posterLayout(1080, 1920);
    eq(L.w, 1080, '너비'); eq(L.h, 1920, '높이');
    eq(L.S, 1, '배율 1');
    eq(L.han, undefined, '한자 자리 없음');
    eq(L.daily, undefined, '운동 자리 없음');
    eq(L.seal, undefined, '낙관 자리 없음');
    ok(L.racket.x > 0 && L.racket.x + L.racket.w < 1080, '라켓은 좌우 여백 안');
    ok(L.racket.w > 700, '라켓이 화면 가운데를 크게');
    ok(L.racket.y > L.clockSafe, '시계 자리 아래에서 시작');
    ok(L.footY <= 1900 && L.footY > 1800, '맨 아래 브랜드 줄');
    var half = RC.posterLayout(540, 960);
    eq(half.S, 0.5, '배율'); eq(half.racket.x, Math.round(108 * 0.5), '좌표도 절반');
    eq(RC.POSTER_W, 1080); eq(RC.POSTER_H, 1920);
  });

  test('v1.167 배경화면: posterModel 은 라켓·별명·날짜만 담는다', function () {
    var m = RC.posterModel(stateWith({ frame: 'onyx' }));
    eq(m.solo, undefined, '글귀 없음');
    eq(m.daily, undefined, '운동 없음');
    eq(m.nick, '나래', '별명');
    eq(m.date, U.ymd(), '오늘 날짜');
    ok(/^#/.test(m.accent), '강조색은 프레임 색');
    var js = readRoot('js/racketcustom.js');
    includes(js, 'paintPosterBackdrop(g, L, accent)', '배경 먼저');
    includes(js, 'drawImage(shot', '라켓 스냅을 그린다');
    includes(js, "g.fillText('SHUTTLIX', L.pad, L.footY)", '맨 아래 브랜드 한 줄');
    excludes(js, '매일의 각오', '각오 문구 없음');
  });

  test('v1.167 배경화면: 저장은 실패해도 화면이 멈추지 않고 안내를 남긴다', function () {
    var js = readRoot('js/racketcustom.js');
    includes(js, 'function savePoster(host, ctx, btn)', '저장 함수');
    includes(js, 'makePosterCanvas(state)', '지금 라켓으로 그림');
    includes(js, "BM.ui.toast('배경화면을 만들지 못했어요 · 잠시 뒤 다시 눌러 주세요', 'error')", '만들기 실패 안내');
    includes(js, "BM.ui.toast('배경화면을 저장하지 못했어요 · 잠시 뒤 다시 눌러 주세요', 'error')", '저장 실패 안내');
    includes(js, 'releaseBusy(btn)', '단추 풀기');
    includes(js, 'BM.sharecard.saveOrShare(cv', '공유 경로 유지');
    /* 그림을 뜨는 사이 저장값을 건드리지 않는다 */
    var save = js.slice(js.indexOf('function savePoster(host, ctx, btn)'), js.indexOf('function savePoster(host, ctx, btn)') + 1600);
    excludes(save, 'saveCustom', '꾸미기 저장값 그대로');
    excludes(save, 'syncDailyQuiet', '입력칸 동기화 없음');
  });

  /* =========================================================
   * 4. 바탕화면(안드로이드 APK) — 라켓만
   * ========================================================= */

  test('v1.167 바탕화면: 넘기는 설정에 bg·daily 가 없다', function () {
    var cfg = W.configOf(stateWith({ body: 'power77', string: 'lime' }));
    eq(cfg.bg, undefined, 'bg 없음');
    eq(cfg.daily, undefined, 'daily 없음');
    eq(cfg.v, 2, '설정 버전 그대로');
    eq(cfg.body, 'power77', '라켓 설정은 그대로');
    eq(W.packed(cfg).bg, undefined, '주소 압축에도 bg 없음');
    eq(W.packed(cfg).daily, undefined, '주소 압축에도 daily 없음');
    var url = decodeURIComponent(W.deepUrl(W.configOf(stateWith({ body: 'power77' })), false));
    excludes(url, 'daily', '딥링크에 daily 없음');
    excludes(url, '唯', '딥링크에 한자 없음');
  });

  /* =========================================================
   * 5. 버전 · 보호
   * ========================================================= */

  test('v1.167 버전: sw · app · push · 3D rev · 스타일 캐시 · TWA · README · 테스트 목록', function () {
    includes(readRoot('sw.js'), "var VERSION = 'bm-v1.216.0'", '서비스워커 버전');
    includes(readRoot('app.js'), "version: 'v1.216.0'", '앱 버전');
    includes(readRoot('js/push.js'), "version: 'v1.216.0'", '푸시 버전');
    includes(readRoot('js/racket3d.js'), "var REV = '1.216.0'", '3D 모듈 버전');
    includes(readRoot('index.html'), 'styles.css?v=20261222-4', '스타일 캐시 키');
    var twa = JSON.parse(readRoot('twa-manifest.json'));
    eq(twa.appVersionName, '1.216.0', 'TWA 이름');
    eq(twa.appVersion, '1.216.0', 'TWA appVersion');
    eq(twa.appVersionCode, 211, 'TWA 코드');
    includes(readRoot('README.md'), 'bm-v1.168.0', 'README 변경 이력');
    includes(readRoot('test/run.js'), 'test/v1159.test.js', '테스트 목록');
  });

  test('v1.167 보호: 새 코드·문구에 실존 선수 이름이 없다', function () {
    ['js/racketcustom.js', 'js/racket3d.js', 'js/wallpaper.js', 'app.js', 'styles.css',
      'android-wallpaper/v14/WallpaperConfig.java', 'android-wallpaper/v14/WallpaperArt.java'].forEach(function (f) {
      var src = readRoot(f);
      ['김원호', '안세영', '서승재'].forEach(function (n) {
        excludes(src, n, f + ' 에 ' + n + ' 없음');
      });
    });
  });

  test('v1.167 보호: 자랑 카드·3D 랠리·전체화면은 그대로', function () {
    var js = readRoot('js/racketcustom.js');
    includes(js, 'api.snap(sw, sh)', '자랑 카드 스냅은 배경 포함 그대로');
    includes(js, 'function paintCard(g, model, ratio, shot)', '공유 카드 그리기 유지');
    includes(js, 'var CARD_RATIOS = [', '카드 비율 2종 유지');
    includes(js, 'data-rk-play3d', '3D 랠리 입구 유지');
    includes(js, 'data-rk-brag', '내 라켓 자랑하기 유지');
    includes(readRoot('styles.css'), '.rk3d.is-full .rk3d__view', '전체화면 규칙 유지');
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
