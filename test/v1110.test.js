/* ============================================================
 * test/v1110.test.js — 🔍 전체 오류 점검 + 💥 바닥 강타 임팩트 폴리싱 (bm-v1.138.0)
 *
 *  ① [바닥 강타] 파편 발광·스파클·충돌 섬광·바닥 균열이 코드에 있다
 *  ② [강타 구도] 눈이 이 프레임의 머리를 따라가고, lookAt 은 위치를 다 정한 뒤에 한다
 *  ③ [좌표 수정] 폭발·균열이 '진짜 머리'에서 터진다
 *  ④ [보호] 38조각 · 0.68초 복구 · 기존 이펙트 6종 계약은 그대로
 *  ⑤ 버전: sw · app · push · TWA · README · 테스트 목록
 * 실행: node test/run.js
 * ============================================================ */
(function (root) {
  'use strict';
  var t = root.BM.test, test = t.test, ok = t.ok, eq = t.eq, includes = t.includes, excludes = t.excludes;
  var hasNode = typeof require === 'function' && typeof root.__REPO_ROOT__ === 'string';
  var fs = hasNode ? require('fs') : null;
  var path = hasNode ? require('path') : null;
  var ROOT = hasNode ? root.__REPO_ROOT__ : '';

  function readRoot(rel) { return fs.readFileSync(path.join(ROOT, rel), 'utf8'); }

  test('v1.110 강타 파편: 조각이 스스로 빛나고(발광) 스파클이 따라붙는다', function () {
    if (!hasNode) return;
    var r3 = readRoot('js/racket3d.js');
    /* 파편 재질은 복제 + 발광 — 진짜 라켓까지 빛나지 않게 */
    includes(r3, 'var frameMat = frameMaterial(T, look).clone();', '파편 재질 복제');
    includes(r3, "frameMat.emissive = new T.Color('#ffe2b0');", '파편 발광색');
    includes(r3, 'frameMat.emissiveIntensity = 0;', '처음엔 꺼 둔다');
    includes(r3, 'function setShatGlow(k) {', '발광 조절');
    includes(r3, '1.05 - 0.35 * (t / SHAT_FLY)', '흩어질 때 가장 밝다');
    /* 스파클 — 파편마다 3개 */
    includes(r3, 'var SHAT_SPARK_PER = 3;', '조각마다 3개');
    includes(r3, 'shatSpark = pointCloud(T, 38 * SHAT_SPARK_PER', '38조각 × 3');
    includes(r3, 'function updateShatSpark(after)', '스파클 갱신');
    includes(r3, 'updateShatSpark(t);', '매 프레임 갱신');
    /* 스파클은 복구되면 반드시 꺼진다 */
    includes(r3, 'shatSpark.visible = false;\n      shatFlare.visible = false;', '복구 시 숨김');
  });

  test('v1.110 충돌 연출: 방사형 섬광 · 충격 명 · 바닥 빛 · 균열 18줄기가 터진다', function () {
    if (!hasNode) return;
    var r3 = readRoot('js/racket3d.js');
    /* 방사형 빛살 판 — 중심에서 사방으로 뻗는 빛살 텍스처 */
    includes(r3, "function burstTexture(key, col) {", '방사형 섬광 텍스처');
    includes(r3, "map: burstTexture('slam', '255,232,186')", '섬광 재질');
    includes(r3, 'shatFlare.rotation.x = -Math.PI / 2;', '바닥에 눕힌다');
    /* 항상 카메라를 보는 섬광·충격 명 — 옆에서 봐도 사라지지 않는다 */
    includes(r3, "glowTexture('shat_kick', '255,238,202')", '충돌 섬광');
    includes(r3, "softRingTexture('shat_shock', '#ffe6b8', false)", '충격 명');
    includes(r3, 'shatKick.visible = true;', '충돌 때 켬');
    includes(r3, 'shatShock.visible = true;', '충격 명 켬');
    /* 균열 — 18줄기 + 잔가지 */
    includes(r3, 'for (i = 0; i < 18; i++) {', '균열 18줄기');
    includes(r3, '잔가지 — 중간에서 조금 돌아 나가는 짧은 선', '잔가지');
    includes(r3, 'slamCrack.material.opacity = 0.92;', '균열을 더 밝게');
  });

  test('v1.110 강타 구도: 눈이 이 프레임의 머리를 따라가고 위치를 다 정한 뒤 lookAt 한다', function () {
    if (!hasNode) return;
    var r3 = readRoot('js/racket3d.js');
    includes(r3, 'var _camHead = new T.Vector3();', '머리 좌표 임시값');
    includes(r3, '_camHead.set(0, spec.headCY, 0).applyMatrix4(parts.model.matrixWorld);', '이 프레임의 머리');
    includes(r3, 'lookX = _camHead.x * 0.92 * frameK * backK;', '좌우 구도');
    includes(r3, 'lookY = _camHead.y * 0.92 * frameK * backK;', '위아래 구도');
    /* lookAt 순서 — dolly 로 z 를 정한 다음에 바라봐야 시선이 흐르지 않는다 */
    var atZ = r3.indexOf('camera.position.z = baseZ * dollyT;');
    var atLook = r3.indexOf('camera.lookAt(lookX, lookY, 0);');
    ok(atZ > 0 && atLook > atZ, 'lookAt 은 위치 확정 뒤');
    includes(r3, 'camera.rotation.z += rollAmp;', '셰이크 기울기는 lookAt 뒤');
    /* 강타는 덜 물러나고 위로 띄워 화면 가운데 담는다 */
    includes(r3, "var dollyMax = smashKind === 'slam' ? 0.44 : 0.24;", '강타 물러남 0.44');
    includes(r3, 'airG.position.y += 168 *', '강타는 위로');
    includes(r3, "var amp = (smashKind === 'slam' ? 30 : 26) * boom * boom;", '강타 셰이크 30');
  });

  test('v1.110 좌표: 폭발·균열이 진짜 머리에서 터진다', function () {
    if (!hasNode) return;
    var r3 = readRoot('js/racket3d.js');
    includes(r3, "if (smashKind === 'slam') {\n                rootG.updateMatrixWorld(true);\n                hitPos.set(0, spec.headCY, 0).applyMatrix4(parts.model.matrixWorld);",
      '정타 순간 실제 머리로 좌표 갱신');
    includes(r3, 'spawnSlam(hitPos);', '균열도 그 자리');
    includes(r3, "if (smashKind === 'slam') shatterStart();", '파편도 그 자리');
  });

  test('v1.110 보호: 38조각 · 0.68초 복구 · 기존 이펙트는 그대로', function () {
    if (!hasNode) return;
    var r3 = readRoot('js/racket3d.js');
    includes(r3, 'var SHAT_FLY = 380, SHAT_BACK = 300, SHAT_TOTAL = 680;', '0.38 + 0.30초');
    includes(r3, 'var N = 16;', '헤드 16조각');
    includes(r3, 'for (var s2 = 0; s2 < 12; s2++)', '거트 12가닥');
    includes(r3, 'for (var q3 = 0; q3 < 3; q3++)', '샤프트 3도막');
    includes(r3, 'for (var g5 = 0; g5 < 5; g5++)', '그립 5도막');
    includes(r3, 'function shatterRestore() {', '복구');
    includes(r3, 'if (modelG) modelG.visible = true;', '모델 복구');
    includes(r3, 'shatterState: function ()', '점검 API');
    /* 기존 이펙트 6종이 남아 있다 */
    ['fire', 'snow', 'thunder', 'ember', 'riptide', 'celestial'].forEach(function (fx) {
      includes(r3, "'" + fx + "'", '이펙트 ' + fx);
    });
  });

  test('v1.110 버전: sw · app · push · TWA · README · 테스트 목록', function () {
    if (!hasNode) return;
    includes(readRoot('sw.js'), "var VERSION = 'bm-v1.142.0'", 'sw.js');
    includes(readRoot('app.js'), "version: 'v1.142.0'", 'app.js');
    includes(readRoot('js/push.js'), "version: 'v1.142.0'", 'push.js');
    var twa = JSON.parse(readRoot('twa-manifest.json'));
    eq(twa.appVersionName, '1.142.0', 'TWA 이름');
    eq(twa.appVersionCode, 136, 'TWA 버전 코드');
    includes(readRoot('README.md'), 'bm-v1.142.0', 'README 변경 이력');
    includes(readRoot('test/run.js'), 'test/v1110.test.js', '테스트 목록');
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
