/* ============================================================
 * test/v1126.test.js — bm-v1.138.0 (바탕화면 APK v5)
 *   📱 "바탕화면 바뀌었다고만 뜨는데 바뀌지도 않아" — 토스트만 띄우고 닫히던 막다른 길 제거
 *
 *   승우 님 제보: 웹앱의 '📱 폰 바탕화면으로 설정하기' → 크롬 배너 [계속] →
 *   "바탕화면 바뀌었다고만 뜨는데 바뀌지도 않아".
 *
 *   원인(앱 Java): 이미 셔틀릭스 라이브 배경화면이 떠 있는 기기(isAlreadyWallpaper() == true)에서
 *   choose 없이 부르면 WallpaperSetupActivity 가 토스트 한 줄만 띄우고 finish() 로 닫았습니다.
 *   잠금 화면에만 걸어 둔 기기는 홈 화면이 그대로라 '바뀌지 않는다'가 됩니다.
 *
 *   고친 것(APK v5):
 *     1) 그 경우에도 앱 안 설정 화면(WallpaperSettingsActivity)을 바로 연다 — 미리보기 +
 *        '홈 화면 · 잠금 화면 적용하기' 버튼이 눈앞에.
 *     2) choose=1 인데 OS 선택창이 막히면 토스트로 끝내지 않고 설정 화면으로 물러난다.
 *     3) 배경화면 서비스는 저장값 변경·화면 복귀 때 최신 색을 다시 읽는다(회귀 확인).
 *     4) 설정 화면의 적용 버튼은 3단계(직접 실행) 폴백을 그대로 쓴다(회귀 확인).
 *     5) 웹은 동선·문구 그대로 — 버전·캐시 키만 올린다.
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

  var W = BM.wallpaper;
  var RC = BM.racketcustom;

  var ME = {
    key: BM.seed.ME, nick: '나래', level: 'C조', discipline: '복식', bio: '소개',
    region: '경기', club: '나래울', theme: { theme: 'th_night', avatar: '🦋' }
  };

  function stateWith(custom) {
    var me = JSON.parse(JSON.stringify(ME));
    me.theme.gear = { custom: custom };
    return {
      ready: true, mode: 'local', me: me, rows: [],
      data: BM.store.derive([], BM.seed.ME),
      drafts: { log: { date: BM.util.ymd(), cond: null } },
      ui: { tab: 'my', matchFilter: { level: '전체', region: '전체', discipline: '전체' } },
      analysis: null, queue: [], locks: {}, syncState: 'idle', syncError: null, lastSync: '',
      stats: { writes: 0, blocked: 0, failed: 0 }
    };
  }

  /* ---- 1. 앱: 토스트만 남기고 닫히는 길이 없다 ---- */
  test('v1.126 앱: 이미 배경화면이 떠 있어도 토스트만 띄우고 닫히지 않는다', function () {
    if (!hasNode) return;
    var setup = readRoot('android-wallpaper/v14/WallpaperSetupActivity.java');
    /* 예전 막다른 길의 문구는 사라지고, 저장을 알리는 새 문구가 들어갔습니다 */
    excludes(setup, '바탕화면 라켓을 바꿨어요 · 홈·잠금은', '예전 "바꿨어요" 토스트 제거');
    includes(setup, '웹앱에서 고른 라켓이 저장됐어요', '저장을 알리는 토스트');
    includes(setup, "'홈 화면 · 잠금 화면 적용하기'를 눌러", '다음에 누를 버튼을 문구로 안내');
    /* 코드의 ③ 분기 — 토스트 뒤에 반드시 설정 화면을 여는 줄이 이어집니다 */
    var from = setup.indexOf('/* ③ 이미 떠 있고');
    ok(from > 0, '③ 분기 주석');
    var tail = setup.slice(from);
    includes(tail, 'new Intent(this, WallpaperSettingsActivity.class)', '설정 화면을 연다');
    ok(tail.indexOf('WallpaperSettingsActivity') < tail.indexOf('finish();'),
      '설정 화면 열기 시도가 finish() 보다 먼저');
    /* 3곳(미설정 · choose · 이미 떠 있음) 모두 같은 폴백을 갖습니다 */
    var opens = setup.split('if (launch(new Intent(this, WallpaperSettingsActivity.class), REQ_SETTINGS)) return;').length - 1;
    ok(opens >= 3, '설정 화면 폴백 ' + opens + '곳 (>= 3)');
  });

  test('v1.126 앱: choose=1 에서 OS 창이 막혀도 설정 화면으로 물러난다', function () {
    if (!hasNode) return;
    var setup = readRoot('android-wallpaper/v14/WallpaperSetupActivity.java');
    var chooseBlock = setup.slice(setup.indexOf('if (choose) {'));
    chooseBlock = chooseBlock.slice(0, chooseBlock.indexOf('/* ③'));
    includes(chooseBlock, 'openLiveWallpaperChooser()', 'OS 선택창 시도');
    includes(chooseBlock, 'WallpaperSettingsActivity.class', '막히면 설정 화면');
    includes(chooseBlock, '홈 화면 · 잠금 화면 적용하기', '무엇을 누르면 되는지 한 줄');
  });

  test('v1.126 앱: 배경화면 서비스가 저장값 변경·복귀 때 최신 색을 다시 읽는다', function () {
    if (!hasNode) return;
    var svc = readRoot('android-wallpaper/v14/ShuttlixWallpaperService.java');
    includes(svc, 'registerOnSharedPreferenceChangeListener(this)', '저장값 변경 듣기');
    includes(svc, 'public void onSharedPreferenceChanged(SharedPreferences prefs, String key)', '변경 즉시 반영');
    includes(svc, 'WallpaperStore.config(ShuttlixWallpaperService.this)', '저장소에서 다시 읽기');
    includes(svc, 'reloadConfigSafe();', '복귀 때 다시 읽기(v13 — try/catch 안전 이름)');
    includes(svc, 'onVisibilityChanged(boolean v)', '보임 변화');
  });

  test('v1.126 앱: 설정 화면의 적용 버튼이 3단계 직접 실행 폴백을 쓴다', function () {
    if (!hasNode) return;
    var act = readRoot('android-wallpaper/v14/WallpaperSettingsActivity.java');
    includes(act, 'ACTION_CHANGE_LIVE_WALLPAPER', '1단계 라이브 배경화면 선택');
    includes(act, 'ACTION_LIVE_WALLPAPER_CHOOSER', '2단계 전체 목록');
    includes(act, 'Intent.ACTION_SET_WALLPAPER', '3단계 정적 배경화면');
    includes(act, '홈 화면 · 잠금 화면 적용하기', '적용 버튼 이름');
    /* 결과를 기다리는 방식 → NEW_TASK 한 번 더 (삼성 One UI) */
    includes(act, 'startActivityForResult(intent, REQ_CHOOSER)', '결과 기다리기');
    includes(act, 'FLAG_ACTIVITY_NEW_TASK', 'NEW_TASK 재시도');
  });

  /* ---- 2. 웹: 동선은 그대로, 버전만 올린다 ---- */
  test('v1.126 웹: 기본 단추는 choose 없이 보내고, 다시 고르기는 choose=1 을 붙인다', function () {
    var cfg = W.configOf(stateWith(RC.blankCustom()), 'smash');
    ok(W.deepUrl(cfg, false).indexOf('choose=1') < 0, '기본 단추에는 choose 없음');
    includes(W.deepUrl(cfg, true), 'choose=1', '다시 고르기는 choose=1');
    includes(W.intentUrl(cfg, true), 'choose=1', 'intent 도 동일');
  });

  test('v1.126 웹: 단추 문구·안내는 그대로다 (사용자가 익힌 자리)', function () {
    if (!hasNode) return;
    var rc = readRoot('js/racketcustom.js');
    includes(rc, '📱 폰 바탕화면으로 설정하기', '단추 이름');
    includes(rc, '잠금·홈 다시 고르기', '다시 고르기');
    includes(rc, "(wpInApp ? '' : ' hidden')", '앱 안에서만 보이는 칩');
    var wp = readRoot('js/wallpaper.js');
    includes(wp, '바탕화면 APK v5', 'APK v5 메모');
  });

  test('v1.126 버전: sw · app · push · 3D rev · 스타일 캐시 · TWA · README', function () {
    if (!hasNode) return;
    includes(readRoot('sw.js'), "var VERSION = 'bm-v1.230.0'", 'sw 버전');
    includes(readRoot('app.js'), "version: 'v1.230.0'", 'app 버전');
    includes(readRoot('js/push.js'), "version: 'v1.230.0'", 'push 버전');
    includes(readRoot('js/racket3d.js'), "var REV = '1.230.0'", '3D rev');
    includes(readRoot('index.html'), 'styles.css?v=20261226-1', '스타일 캐시 키');
    var twa = JSON.parse(readRoot('twa-manifest.json'));
    eq(twa.appVersionName, '1.230.0', 'TWA 이름');
    eq(twa.appVersion, '1.230.0', 'TWA appVersion');
    eq(twa.appVersionCode, 227, 'TWA 코드');
    includes(readRoot('README.md'), 'bm-v1.168.0', 'README 변경 이력');
    includes(readRoot('test/run.js'), 'test/v1126.test.js', '테스트 목록');
  });

  /* ---- 3. 실존 선수 이름은 앱·문서·테스트 어디에도 넣지 않는다 ---- */
  test('v1.126 이름 금지: APK 안내 문구에 실존 선수 이름이 없다', function () {
    if (!hasNode) return;
    var all = readRoot('android-wallpaper/v14/WallpaperSetupActivity.java') +
      readRoot('android-wallpaper/v14/WallpaperSettingsActivity.java') +
      readRoot('android-wallpaper/v14/WallpaperConfig.java');
    ['김원호', '안세영', '서승재'].forEach(function (n) {
      excludes(all, n, n + ' 없음');
    });
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
