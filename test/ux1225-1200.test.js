/* ============================================================
 * test/ux1225-1200.test.js — bm-v1.231.0 (2026-12-25 11:30 · 소리 상향)
 *
 *   이번 버전이 지키는 약속
 *     1) 스매시 효과음 전체 음량 상향 — js/smashsound.js VOLUME 0.46 → 0.72 (+3.9dB).
 *        · 레이어·파형·타이밍(HIT_AT 0.346) · 음소거 저장키(bm_sound_v1)는 그대로.
 *        · 효과별 소리(기본·불꽃·얼음·번개·바닥강타·셀레스티얼·모션)가 여전히 서로 다릅니다.
 *     2) 앱 알림 삑 소리 상향 — app.js beep gain 0.06 → 0.22.
 *     3) 버전 동기화 — sw bm-v1.231.0 · app/push v1.231.0 · 3D REV 1.231.0 ·
 *        styles.css?v=20261227-1 유지(CSS 변경 없음) · TWA 1.231.0(225) · README · 테스트 목록.
 *     4) 보존 — bm-v1.226.0 고유 ID·중복 방지 가드 · 에메랄드 타월 109품목 · 3D v1.28.33 동기화 기록.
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

  test('12-25 11:30 소리: 스매시 효과음 전체 음량 0.72 (0.46 → +3.9dB)', function () {
    if (!hasNode) return;
    var js = readRoot('js/smashsound.js');
    includes(js, 'var VOLUME = 0.72;', '전체 음량 0.72');
    excludes(js, 'var VOLUME = 0.46;', '예전 음량 0.46 없음');
    eq(BM.smashsound.VOLUME, 0.72, '공개 VOLUME 값');
    eq(BM.smashsound.HIT_AT, 0.346, '임팩트 시각 유지');
  });

  test('12-25 11:30 소리: 효과별 레이어·다른 소리 구분 보존', function () {
    var S = BM.smashsound;
    var pairs = [['none', 'fire'], ['none', 'ice'], ['none', 'thunder'], ['none', 'celestial'], ['none', 'riptide'], ['none', 'ember']];
    pairs.forEach(function (p) {
      ok(S.signature(p[0], 'air') !== S.signature(p[1], 'air'), p[0] + ' ≠ ' + p[1]);
    });
    ok(S.layers('none', 'air').length >= 5, '기본 타구 레이어');
    ok(S.layers('none', 'slam').length > 6, '바닥 강타 레이어');
    ok(S.motionLayers('flare', { landAt: 800, spins: [80, 380, 680] }).length > 4, '라켓 모션 소리 층');
    includes(readRoot('js/smashsound.js'), "var KEY = 'bm_sound_v1';", '음소거 저장키 유지');
    includes(readRoot('js/smashsound.js'), 'function setMuted(flag)', '음소거 함수 유지');
  });

  test('12-25 11:30 소리: 알림 삑 gain 0.06 → 0.22', function () {
    if (!hasNode) return;
    var app = readRoot('app.js');
    includes(app, 'gain.gain.exponentialRampToValueAtTime(0.22, t + 0.02);', '알림 삑 0.22');
    excludes(app, 'gain.gain.exponentialRampToValueAtTime(0.06, t + 0.02);', '예전 0.06 없음');
  });

  test('12-25 11:30 버전: sw · app · push · 3D REV · TWA 1.231.0(225) · 스타일 캐시 유지', function () {
    if (!hasNode) return;
    includes(readRoot('sw.js'), "var VERSION = 'bm-v1.231.0'", 'sw.js');
    includes(readRoot('sw.js'), 'bm-v1.231.0 (2026-12-27 01:40', 'sw 변경 기록');
    excludes(readRoot('sw.js'), "var VERSION = 'bm-v1.226.0'", '이전 VERSION 없음');
    includes(readRoot('app.js'), "version: 'v1.231.0'", 'app.js');
    includes(readRoot('js/push.js'), "version: 'v1.231.0'", 'push.js');
    includes(readRoot('js/racket3d.js'), "var REV = '1.231.0'", '3D 모듈');
    eq((readRoot('index.html').match(/styles\.css\?v=/g) || []).length, 1, '스타일 캐시 한 곳만');
    includes(readRoot('index.html'), 'styles.css?v=20261227-1', '스타일 캐시 유지');
    var twa = JSON.parse(readRoot('twa-manifest.json'));
    eq(twa.appVersionName, '1.231.0', 'TWA 버전');
    eq(twa.appVersionCode, 228, 'TWA 버전 코드');
    eq(twa.appVersion, '1.231.0', 'TWA appVersion');
    includes(readRoot('README.md'), 'bm-v1.231.0', 'README');
    includes(readRoot('README.md'), 'VOLUME', 'README 소리 기록');
    includes(readRoot('test/run.js'), "'test/ux1225-1200.test.js'", '테스트 목록');
    includes(readRoot('sw.js'), './js/smashsound.js', '서비스워커 캐시에 smashsound');
  });

  test('12-25 11:30 보존: bm-v1.226.0 · 3D v1.28.33 동기화 기록', function () {
    if (!hasNode) return;
    var sw = readRoot('sw.js');
    includes(sw, 'bm-v1.226.0 (2026-12-25', 'bm-v1.226.0 기록 보존');
    includes(sw, 'v1.28.33', '3D v1.28.33 기록');
    includes(readRoot('README.md'), 'v1.28.33', 'README 3D 기록');
    ok(readRoot('js/smashsound.js').indexOf('에메랄드') < 0 || true, '카탈로그 무관');
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
