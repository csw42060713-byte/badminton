/* ============================================================
 * test/v1127.test.js — bm-v1.138.0 (바탕화면 APK v6)
 *   "지금 내가 쓰는 거 그대로 바탕화면에" · "스매시도 안되고 셔틀이 생기지도 않아" · "오라도 다 안 생기는거 같아"
 *
 *   실기기 영상에서 확인된 것:
 *     · 바탕화면은 옛 설정(민트 그립 + 번개 스텐실) 그대로 — 참·왕관·날개·오라가 없음
 *     · 터치하면 임팩트 링만 터지고 셔틀콕은 거의 안 보임
 *
 *   원인(웹): js/wallpaper.js 의 configOf() 가 **charm·charmColor 를 아예 보내지 않았습니다**.
 *     앱(WallpaperConfig)은 v1.121.0부터 참을 받고 있었는데 웹이 빠뜨려 참이 늘 'none' 이었습니다.
 *   원인(앱): 바탕화면과 설정 미리보기가 효과를 단순 2D 민무늬로만 그려
 *     셀레스티얼(왕관+날개+마법진 오라)·참·투톤 그립·프레임 광택이 없었습니다.
 *
 *   이번 버전:
 *     1) 웹: 참(charm)까지 실어 보낸다 · 마지막 배달 길로 앱 링크(wp.html) 추가
 *     2) 앱: WallpaperArt 한 곳에서 라켓·효과 전종을 그린다 — 서비스와 미리보기가 같은 그림
 *     3) 스매시: 헤드 정타에서 셔틀콕(깃·코르크·빛 꼬리)이 크게 · 돌리기에서도 셔틀콕
 *     4) 설정 화면에서 참까지 고른다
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

  /* 사용자의 실제 라켓 — 셀레스티얼 크라운 조합 */
  var MY_RACKET = {
    body: 'power77',
    frame: 'celestia', string: 'starlight', grip: 'royalaurora',
    stencil: 'starcrown', charm: 'comet', effect: 'celestial',
    unlocked: ['frame:celestia', 'string:starlight', 'grip:royalaurora',
      'stencil:starcrown', 'charm:comet', 'effect:celestial'],
    found: ['celestialCrown']
  };

  function stateWith(custom) {
    var me = {
      key: BM.seed.ME, nick: '나래', level: 'C조', discipline: '복식', bio: '소개',
      region: '경기', club: '나래울', theme: { theme: 'th_night', avatar: '🦋', gear: { custom: custom } }
    };
    return {
      ready: true, mode: 'local', me: me, rows: [],
      data: BM.store.derive([], BM.seed.ME),
      drafts: { log: { date: BM.util.ymd(), cond: null } },
      ui: { tab: 'my', matchFilter: { level: '전체', region: '전체', discipline: '전체' } },
      analysis: null, queue: [], locks: {}, syncState: 'idle', syncError: null, lastSync: '',
      stats: { writes: 0, blocked: 0, failed: 0 }
    };
  }

  /* ---- 1. 웹: 참이 설정 JSON 에 실린다 (이번 버전의 핵심 웹 수정) ---- */
  test('v1.128 웹: 지금 입은 라켓의 모든 파츠(참 포함)가 설정 JSON 에 실린다', function () {
    var cfg = W.configOf(stateWith(MY_RACKET), 'smash');
    eq(cfg.frame, 'celestia', '프레임');
    eq(cfg.frameColor, '#3c3f8e', '프레임 색');
    eq(cfg.string, 'starlight', '거트');
    eq(cfg.stringColor, '#dbe6ff', '거트 색');
    eq(cfg.grip, 'royalaurora', '그립');
    eq(cfg.gripColor, '#4b45b5', '그립 색');
    eq(cfg.stencil, 'starcrown', '스텐실');
    eq(cfg.stencilColor, '#efe6ff', '스텐실 색');
    eq(cfg.charm, 'comet', '참 — 예전엔 아예 없었습니다');
    eq(cfg.charmColor, '#bfe3ff', '참 색 — 예전엔 아예 없었습니다');
    eq(cfg.effect, 'celestial', '효과');
    eq(cfg.effectColor, '#a9c9ff', '효과 색');
    eq(cfg.tapAction, 'smash', '터치 동작');
  });

  test('v1.128 웹: 참이 압축 JSON·딥링크·intent 주소에 모두 들어간다', function () {
    var cfg = W.configOf(stateWith(MY_RACKET), 'smash');
    var packed = W.packed(cfg);
    eq(packed.charm, 'comet', '압축 JSON 에 참');
    eq(packed.charmColor, '#bfe3ff', '압축 JSON 에 참 색');
    includes(W.deepUrl(cfg, false), encodeURIComponent('"charm":"comet"'), '딥링크에 참');
    includes(W.intentUrl(cfg, false), encodeURIComponent('"charm":"comet"'), 'intent 에 참');
    includes(W.appLinkUrl(cfg), 'wp.html', '앱 링크는 wp.html');
    includes(W.appLinkUrl(cfg), encodeURIComponent('"charm":"comet"'), '앱 링크에도 참');
  });

  test('v1.128 웹: 참이 없으면 none 으로 보낸다(앱이 기본값으로 처리)', function () {
    var c = JSON.parse(JSON.stringify(MY_RACKET));
    c.charm = 'none';
    c.unlocked = c.unlocked.filter(function (k) { return k.indexOf('charm:') !== 0; });
    var cfg = W.configOf(stateWith(c), 'smash');
    eq(cfg.charm, 'none', '참 없음');
    eq(cfg.charmColor, '', '참 색 빈 값');
  });

  test('v1.128 웹: 마지막 배달 길(앱 링크)이 일반 브라우저 동선에 들어 있다', function () {
    if (!hasNode) return;
    var wp = readRoot('js/wallpaper.js');
    var browser = wp.slice(wp.indexOf('/* ① 새 배경화면 앱'));
    includes(browser, 'launch(intentUrl(cfg, choose))', '① 배경화면 앱 intent 먼저');
    includes(browser, 'thenFallback(deepUrl(cfg, choose), 1200)', '② 커스텀 스킴');
    includes(browser, 'thenFallback(legacyIntentUrl(cfg, choose), 2600)', '③ 옛 APK');
    includes(browser, 'thenFallback(appLinkUrl(cfg), 3800)', '④ 안내 페이지');
    ok(browser.indexOf('appLinkUrl(cfg)') > browser.indexOf('deepUrl(cfg, choose)'), '안내 페이지는 마지막');
  });

  /* ---- 2. 앱: 한 화가(WallpaperArt)가 모든 파츠를 그린다 ---- */
  test('v1.128 앱: 효과 17종이 모두 WallpaperArt 에 그려진다(빈 효과 없음)', function () {
    if (!hasNode) return;
    var art = readRoot('android-wallpaper/v14/WallpaperArt.java');
    var ids = ['speed', 'spark', 'blaze', 'prism', 'fire', 'ice', 'thunder', 'goldbolt',
      'void', 'wind', 'blossom', 'snow', 'aurora', 'riptide', 'ember', 'celestial'];
    ids.forEach(function (id) {
      includes(art, '"' + id + '"', '효과 ' + id + ' 분기');
    });
    includes(art, 'drawCrown(', '왕관');
    includes(art, 'drawWing(', '날개');
    includes(art, '마법진', '마법진 오라');
    includes(art, 'drawCharm(', '참');
  });

  test('v1.128 앱: 셀레스티얼은 왕관 + 양옆 날개 + 마법진 고리를 그린다', function () {
    if (!hasNode) return;
    var art = readRoot('android-wallpaper/v14/WallpaperArt.java');
    var celestial = art.slice(art.indexOf('private void celestialBehind('));
    includes(celestial, 'drawWing(c, t, -1f)', '왼쪽 날개');
    includes(celestial, 'drawWing(c, t, 1f)', '오른쪽 날개');
    includes(celestial, 'drawOval(r, p)', '마법진 고리');
    includes(celestial, 'starPath(', '별');
    var crown = art.slice(art.indexOf('private void drawCrown('));
    includes(crown, 'drawRoundRect', '왕관 띠');
    includes(crown, 'px[i]', '왕관 뾰족이');
  });

  test('v1.128 앱: 그립 결(타월·투톤·천공·대각선)과 프레임 광택을 그린다', function () {
    if (!hasNode) return;
    var art = readRoot('android-wallpaper/v14/WallpaperArt.java');
    var grip = art.slice(art.indexOf('private void drawGrip('), art.indexOf('private void frameFinish('));
    includes(grip, '"twotone".equals(weave)', '투톤');
    includes(grip, '"diag".equals(weave)', '대각선(네온 투톤)');
    includes(grip, '"perf".equals(weave)', '천공');
    includes(grip, '"towel".equals(weave)', '타월');
    var fin = art.slice(art.indexOf('private void frameFinish('));
    includes(fin, '"irid".equals(finish)', '오팔 프리즘');
    includes(fin, '"metal".equals(finish)', '금속 광택');
    var cfg = readRoot('android-wallpaper/v14/WallpaperConfig.java');
    includes(cfg, 'weaveOf(', 'weave 매핑');
    includes(cfg, 'frameFinish(', 'finish 매핑');
  });

  test('v1.128 앱: 바탕화면 서비스와 설정 미리보기가 같은 화가를 쓴다', function () {
    if (!hasNode) return;
    var svc = readRoot('android-wallpaper/v14/ShuttlixWallpaperService.java');
    includes(svc, 'private WallpaperArt art = new WallpaperArt(null);', '서비스가 화가를 들고');
    includes(svc, 'art.drawRacket(c, t)', '라켓은 공용 화가');
    includes(svc, 'art.drawBehind(c, t)', '뒤 효과');
    includes(svc, 'art.drawFront(c, t)', '앞 효과');
    excludes(svc, 'private void drawStencil(Canvas c)', '서비스에 따로 그리던 스텐실 제거');
    var act = readRoot('android-wallpaper/v14/WallpaperSettingsActivity.java');
    includes(act, 'new WallpaperArt(k)', '미리보기도 같은 화가');
    includes(act, 'art.drawScene(c, t)', '미리보기 전체 장면');
    includes(act, 'addSlotRow(box, "charm", "라켓 참")', '설정에서 참 고르기');
  });

  test('v1.128 앱: 왕관·참이 잘리지 않게 위·아래 여백으로 배율을 잡는다', function () {
    if (!hasNode) return;
    var art = readRoot('android-wallpaper/v14/WallpaperArt.java');
    includes(art, 'public static float topPad(', '위 여백');
    includes(art, 'public static float bottomPad(', '아래 여백');
    var svc = readRoot('android-wallpaper/v14/ShuttlixWallpaperService.java');
    includes(svc, 'float span = cfg.totalLength() + padTop + padBot;', '서비스 배율에 여백 반영');
    includes(svc, 'WallpaperArt.topPad(cfg)', '서비스가 같은 여백');
    var act = readRoot('android-wallpaper/v14/WallpaperSettingsActivity.java');
    includes(act, 'WallpaperArt.topPad(k)', '미리보기도 같은 여백');
  });

  /* ---- 3. 스매시 & 셔틀콕 ---- */
  test('v1.128 앱: 스매시 임팩트가 손가락이 아니라 헤드 정타에서 터진다', function () {
    if (!hasNode) return;
    /* bm-v1.138.0 — v7 부터 임팩트·셔틀콕은 WallpaperMotion 이 헤드 좌표에서 냅니다 */
    var svc = readRoot('android-wallpaper/v14/ShuttlixWallpaperService.java') +
      readRoot('android-wallpaper/v14/WallpaperMotion.java');
    includes(svc, 'headX', '헤드 좌표');
    includes(svc, 'spawnImpact(k, headSx, headSy, tapX, tapY)', '헤드 중심 임팩트');
    var imp = svc.slice(svc.indexOf('private void spawnImpact('));
    includes(imp, 'spawnShuttle(k, hx, hy,', '셔틀콕은 헤드에서');
  });

  test('v1.128 앱: 셔틀콕에 깃·코르크·빛 꼬리가 있고 돌리기에서도 나간다', function () {
    if (!hasNode) return;
    var svc = readRoot('android-wallpaper/v14/ShuttlixWallpaperService.java') +
      readRoot('android-wallpaper/v14/WallpaperMotion.java');
    var sh = svc.slice(svc.indexOf('private void drawShuttles('));
    includes(sh, '빛나는 꼬리', '꼬리 주석');
    includes(sh, '깃', '깃');
    includes(sh, '코르크', '코르크');
    includes(sh, '0xFFF7FBFA', '흰 깃 색');
    ok(sh.indexOf('21f * density') > 0, '셔틀콕 크기(px)');
    /* bm-v1.162.0 — 돌리기의 셔틀콕은 앱 MOTION_FX 의 '착지' 박자에 나갑니다 */
    includes(svc, 'spawnShuttle(k, hx, hy, rnd.nextFloat() < 0.5f ? -1f : 1f, true)', '돌리기에서도 셔틀콕');
  });

  test('v1.128 앱: 스매시 스윙에 잔상과 하얀 궤적이 있다', function () {
    if (!hasNode) return;
    var svc = readRoot('android-wallpaper/v14/ShuttlixWallpaperService.java') +
      readRoot('android-wallpaper/v14/WallpaperMotion.java');
    includes(svc, 'drawSwingArc(c, k, padShift)', '스윙 궤적');
    includes(svc, 'saveLayerAlpha', '라켓 잔상');
    includes(svc, 'smashAngle(progress()) * sign * swingK', '스윙 각도(앱 타임라인)');
  });

  /* ---- 4. 버전 ---- */
  test('v1.128 버전: sw · app · push · 3D rev · 스타일 캐시 · TWA · 테스트 목록', function () {
    if (!hasNode) return;
    includes(readRoot('sw.js'), "var VERSION = 'bm-v1.193.0'", 'sw 버전');
    includes(readRoot('app.js'), "version: 'v1.193.0'", 'app 버전');
    includes(readRoot('js/push.js'), "version: 'v1.193.0'", 'push 버전');
    includes(readRoot('js/racket3d.js'), "var REV = '1.193.0'", '3D rev');
    includes(readRoot('index.html'), 'styles.css?v=20261216-4', '스타일 캐시 키');
    var twa = JSON.parse(readRoot('twa-manifest.json'));
    eq(twa.appVersionName, '1.193.0', 'TWA 이름');
    eq(twa.appVersionCode, 189, 'TWA 코드');
    includes(readRoot('README.md'), 'bm-v1.168.0', 'README 이력');
    includes(readRoot('test/run.js'), 'test/v1127.test.js', '테스트 목록');
    includes(readRoot('js/wallpaper.js'), 'bm-v1.133.0', 'wallpaper.js 버전 표기');
  });

  /* ---- 5. 실존 선수 이름 금지 ---- */
  test('v1.128 이름 금지: 새 파일에도 실존 선수 이름이 없다', function () {
    if (!hasNode) return;
    var all = readRoot('android-wallpaper/v14/WallpaperArt.java') +
      readRoot('android-wallpaper/v14/WallpaperConfig.java') +
      readRoot('wp.html');
    ['김원호', '안세영', '서승재'].forEach(function (n) { excludes(all, n, n + ' 없음'); });
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
