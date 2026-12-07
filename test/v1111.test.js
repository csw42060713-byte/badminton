/* ============================================================
 * test/v1111.test.js — ✨ 공중 스매시 구도 · 다각형 파편 · DM 헤더 정리 (bm-v1.138.0)
 *
 *  ① [공중 스매시] 스윙 중 이 프레임의 머리를 따라가고, 물러남·셰이크가 조정됐다
 *  ② [파편] 직육면체 → 쐐기·크리스탈·다각 기둥 지오메트리(38조각 계약 유지)
 *  ③ [DM] 패널이 상단 헤더 아래에서 열려 '채팅 닫기' 토글이 가려지지 않는다
 *  ④ [날짜] js/ 에 오늘 날짜를 글자로 박은 곳이 없다(Day 11)
 *  ⑤ 버전: sw · app · push · README · TWA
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

  test('v1.111 공중 스매시 구도: 이 프레임의 머리를 따라가고 물러남·셰이크가 조정됐다', function () {
    if (!hasNode) return;
    var r3 = readRoot('js/racket3d.js');
    includes(r3, "} else if (cl >= R2.WIND_MS) {", '공중 스매시 시선 추적 분기');
    includes(r3, 'lookX = _camHead.x * 0.35 * airK * airBack;', '머리 이동량의 35%만 따라간다');
    includes(r3, 'var dollyMax = smashKind === \'slam\' ? 0.44 : 0.24;', '공중 스매시는 조금 더 물러난다');
    includes(r3, '(smashKind === \'slam\' ? 30 : 26) * boom * boom', '가로 셰이크를 줄였다');
    /* 시선은 카메라 위치를 다 정한 뒤에 (bm-v1.110.0 규칙 유지) */
    var lookAt = r3.indexOf('camera.lookAt(lookX, lookY, 0);');
    var dolly = r3.indexOf('camera.position.z = baseZ * dollyT;');
    ok(dolly > 0 && lookAt > dolly, 'lookAt 은 카메라 자리를 정한 뒤');
  });

  test('v1.111 파편: 직육면체 대신 쐐기·크리스탈·다각 기둥 38조각', function () {
    if (!hasNode) return;
    var r3 = readRoot('js/racket3d.js');
    includes(r3, 'function prismGeom(p) {', '다면체 조각');
    includes(r3, 'function wedgeGeom(len, thick, depth, seed) {', '쐐기 조각');
    includes(r3, 'function crystalGeom(len, rad, seed) {', '크리스탈 조각');
    includes(r3, 'function facetGeom(rTop, rBottom, h, sides, seed) {', '다각 기둥 조각');
    includes(r3, 'new T.Mesh(wedgeGeom(len, gm.hoop * (1.42 + (k % 3) * 0.30)', '헤드 16조각은 쐐기');
    includes(r3, 'var sg2 = crystalGeom(slen, 0.62, s2 + 3);', '거트 12가닥은 크리스탈');
    includes(r3, 'facetGeom(gm.shaftR * (1.02 + (q3 % 2) * 0.10)', '샤프트는 다각 기둥');
    /* 네모 블록(직육면체)은 더 이상 쓰지 않는다 */
    excludes(r3, 'new T.BoxGeometry(len, gm.hoop', '헤드 파편에 직육면체 없음');
    excludes(r3, 'new T.BoxGeometry(vertical ? 0.65 : slen', '거트 파편에 직육면체 없음');
    /* 조각 수·재조립 계약은 그대로 */
    includes(r3, 'shatSpark = pointCloud(T, 38 * SHAT_SPARK_PER', '38조각 × 3');
    includes(r3, 'var SHAT_FLY = 380, SHAT_BACK = 300, SHAT_TOTAL = 680;', '0.68초 복구');
    includes(r3, 'function shatterRestore() {', '복구 함수');
    includes(r3, 'frameMat.side = T.DoubleSide;', '얇아진 조각은 양면');
    includes(r3, 'frameMat.color.multiplyScalar(0.52);', '조각은 본체보다 어둡게');
  });

  test('v1.111 DM: 채팅 패널이 상단 헤더 아래에서 열린다', function () {
    if (!hasNode) return;
    var css = readRoot('styles.css');
    var dm = css.slice(css.indexOf('\n.dm {'), css.indexOf('.dm__panel'));
    includes(dm, 'top: calc(var(--hdr-h) + var(--safe-t));', '헤더 아래에서 시작');
    includes(dm, 'bottom: 0;', '아래는 화면 끝까지');
    excludes(dm, 'inset: 0;', '전체 화면을 덮지 않는다');
    includes(css, '.dm__panel { display: flex; flex-direction: column; height: 100%; }', '100dvh 대신 부모 높이');
    /* 다른 고정 바는 그대로 */
    includes(css, '.hdr {\n  position: fixed;', '헤더 고정 그대로');
    includes(css, '.tabbar {\n  position: fixed;', '탭바 고정 그대로');
    /* 닫기 동선은 둘 다 살아 있다 */
    var chat = readRoot('app.js');
    includes(chat, "chatBtn.title = chatOpen ? '채팅 닫기' : '채팅 열기'", '헤더 토글 문구');
    includes(readRoot('js/views/chat.js'), 'data-dm-close', '패널 X');
  });

  test('v1.111 날짜: 오늘 날짜를 글자로 박은 곳이 없다 (Day 11)', function () {
    if (!hasNode) return;
    var dir = path.join(ROOT, 'js');
    var bad = [];
    function walk(d) {
      fs.readdirSync(d).forEach(function (name) {
        var full = path.join(d, name);
        if (fs.statSync(full).isDirectory()) {
          if (name !== 'vendor') walk(full);
          return;
        }
        if (!/\.js$/.test(name)) return;
        var inBlock = false;
        fs.readFileSync(full, 'utf8').split('\n').forEach(function (line, i) {
          var code = line;
          /* 블록 주석은 여러 줄에 걸치므로 상태로 따라갑니다 */
          if (inBlock) {
            var end = code.indexOf('*/');
            if (end < 0) return;
            code = code.slice(end + 2);
            inBlock = false;
          }
          for (;;) {
            var st = code.indexOf('/*');
            if (st < 0) break;
            var en = code.indexOf('*/', st + 2);
            if (en < 0) { code = code.slice(0, st); inBlock = true; break; }
            code = code.slice(0, st) + code.slice(en + 2);
          }
          code = code.replace(/\/\/.*$/, '');
          if (/'20\d\d-\d\d-\d\d'/.test(code) || /"20\d\d-\d\d-\d\d"/.test(code)) {
            bad.push(name + ':' + (i + 1));
          }
        });
      });
    }
    walk(dir);
    eq(bad.length, 0, '날짜 글자 없음: ' + bad.slice(0, 3).join(', '));
    includes(readRoot('js/util.js'), 'function ymd(d) {', '오늘 날짜 함수');
  });

  test('v1.111 버전: sw · app · push · 스타일 캐시 · TWA · README 가 함께 올라간다', function () {
    if (!hasNode) return;
    includes(readRoot('sw.js'), "var VERSION = 'bm-v1.152.0';", 'sw.js');
    includes(readRoot('app.js'), "version: 'v1.152.0'", 'app.js');
    includes(readRoot('js/push.js'), "version: 'v1.152.0'", 'push.js');
    includes(readRoot('index.html'), 'styles.css?v=20261207-3', '스타일 캐시 키');
    var twa = JSON.parse(readRoot('twa-manifest.json'));
    eq(twa.appVersionName, '1.152.0', 'TWA 이름');
    eq(twa.appVersionCode, 146, 'TWA 코드');
    includes(readRoot('README.md'), 'bm-v1.152.0', 'README');
    includes(readRoot('test/run.js'), 'test/v1111.test.js', '테스트 목록');
  });
})(typeof window !== 'undefined' ? window : globalThis);
