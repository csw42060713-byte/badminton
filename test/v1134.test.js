/* test/v1134.test.js — bm-v1.138.0: 무릎·발목 브레이크(KNEE_BRAKE) 급수별 AI 코칭 */
(function () {
  var T = BM.test;
  var test = T.test, ok = T.ok, eq = T.eq, includes = T.includes;
  var hasNode = typeof require === 'function' && typeof __REPO_ROOT__ === 'string';
  var fs = hasNode ? require('fs') : null;
  var path = hasNode ? require('path') : null;
  function readRoot(rel) {
    return fs.readFileSync(path.join(__REPO_ROOT__, rel), 'utf8');
  }

  test('v1.134 AI: KNEE_BRAKE 상수와 급수별 3단계 처방이 정의돼 있다', function () {
    var kb = BM.ai.KNEE_BRAKE;
    ok(kb && kb.title === '무릎·발목 브레이크', '제목');
    ok(kb.tiers && kb.tiers.low && kb.tiers.mid && kb.tiers.high, '3단계 급수');
    includes(kb.why, '체중의 5배', '슬개건 부하 수치');
    includes(kb.why, '12배', '아킬레스건 부하 수치');
    includes(kb.why, '48%', '백핸드 한 발 착지 비중');
    includes(kb.why, '38%', '포핸드 급정지 턴 비중');
  });

  test('v1.134 AI: jointGuard 무릎·발목 카드에 급수별 브레이크 안내가 들어간다', function () {
    var lowRes = BM.ai.analyze({
      level: '초심', discipline: '단식',
      draft: { weakness: ['풋워크'], pain: ['무릎'], intensity: 7, minutes: 60, cond: 3 }
    });
    var midRes = BM.ai.analyze({
      level: 'B조', discipline: '복식',
      draft: { weakness: ['풋워크'], pain: [], intensity: 8, minutes: 95, cond: 3 }
    });
    var highRes = BM.ai.analyze({
      level: '선수부', discipline: '복식',
      draft: { weakness: ['풋워크'], pain: ['발목'], intensity: 8, minutes: 90, cond: 4 }
    });

    var lowBox = lowRes.guard.lower;
    var midBox = midRes.guard.lower;
    var highBox = highRes.guard.lower;

    ok(lowBox && midBox && highBox, '무릎·발목 박스 존재');
    eq(lowBox.brakeTier, 'low', '초심 → low');
    eq(midBox.brakeTier, 'mid', 'B조 → mid');
    eq(highBox.brakeTier, 'high', '선수부 → high');
    includes(lowBox.brakeTitle, '무릎·발목 브레이크', '브레이크 제목');
    includes(lowBox.levelLine, '초심·D조', '초심 안내');
    includes(midBox.levelLine, 'C조~A조', '중급 안내');
    includes(highBox.levelLine, '선수부·자강', '상급 안내');
    includes(highBox.sourceShort, 'Phomsoupha 2020', '논문 출처');
    ok(highBox.guides.some(function (g) { return /후위 점프 한 발 착지/.test(g.name); }), '고급 드릴 포함');
  });

  test('v1.134 버전 및 이름 금지 확인', function () {
    if (!hasNode) return;
    includes(readRoot('sw.js'), "var VERSION = 'bm-v1.157.0'", 'sw.js');
    includes(readRoot('app.js'), "version: 'v1.157.0'", 'app.js');
    includes(readRoot('js/push.js'), "version: 'v1.157.0'", 'push.js');
    includes(readRoot('js/racket3d.js'), "var REV = '1.157.0'", 'racket3d.js');
    includes(readRoot('index.html'), 'styles.css?v=20261209-1', 'styles.css');
    var ai = readRoot('js/ai.js');
    ok(!/(김원호|안세영|서승재)/.test(ai), '실존 선수 이름 미노출');
  });
})();
