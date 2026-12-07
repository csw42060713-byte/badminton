/* ============================================================
 * test/v1115.test.js — bm-v1.138.0
 *   🦾 어깨 브레이크 · 뒤쪽 어깨(GIRD) 예방 AI 코칭
 *
 *   근거: Guermont, Mittelheisser, Reboursière, Gauthier & Drigny (2023),
 *         "Shoulder muscle imbalance as a risk factor for shoulder injury in elite
 *          badminton players: A prospective study", Physical Therapy in Sport,
 *         DOI 10.1016/j.ptsp.2023.04.002
 *         — 엘리트 19명 · 38주 추적, 42%가 우세측 어깨 부상.
 *           안으로 도는 폭이 줄어든 어깨(GIRD > 14°, OR 36.14)과
 *           스매시 뒤 브레이크를 잡는 뒤쪽 힘(FR240 < 0.69, OR 28.0)이 예측 인자.
 *
 *   1) 논문 인자·출처가 그대로 남아 있다
 *   2) 두 동작(옆으로 누워 뒤쪽 어깨 풀기 30초 × 3 / 3초 천천히 어깨 브레이크 12회 × 3)
 *   3) 급수별 안내(초심·D조 / C조~A조 / 선수부·자강)가 분석·화면까지 이어진다
 *   4) 화면 문구는 코트 말투 — 어려운 말·기호 없음, 꺼진 날은 아무것도 안 뜬다
 *   5) 버전 동기화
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

  function analyze(draft) {
    var d = draft || {};
    return BM.ai.analyze({
      draft: d, records: d.records || [], level: d.level || 'C조',
      discipline: d.discipline || '복식', nick: d.nick || '승우'
    });
  }

  function logState(an) {
    var rows = BM.fixtures.demo();
    var key = 'u_test_me';
    var me = { key: key, nick: '나래', level: 'C조', discipline: '복식', theme: { theme: 'th_def' } };
    return {
      ready: true, mode: 'local', me: me, rows: rows,
      data: BM.store.derive(rows, key),
      drafts: { log: { date: U.ymd(), cond: 6, intensity: 9, minutes: 110, done: [], pain: ['어깨'], weakness: ['스매시'] } },
      ui: { tab: 'log', matchFilter: { level: '전체', region: '전체', discipline: '전체' } },
      analysis: an, queue: [], locks: {}, syncState: 'idle', syncError: null, lastSync: '',
      stats: { writes: 0, blocked: 0, failed: 0 }
    };
  }

  /* 사용자가 읽는 글에 나오면 안 되는 어려운 말 (v1.28 규칙 그대로) */
  var HARD = ['OR ', 'p <', 'FR240', 'GIRD', '저측굴곡', 'HRmax', 'ACWR', 'RPE', 'IRR', 'ρ',
    'Spearman', '모멘트', '구심성', '원심성', '관절낭', '슬리퍼', '견갑', '내회전', '외회전'];

  function banText(text, where) {
    HARD.forEach(function (w) {
      excludes(text, w, where + ' → "' + w + '" 없음');
    });
  }

  function plain(html) {
    return String(html).replace(/<[^>]*>/g, ' ');
  }

  /* =========================================================
   * 1. 논문 인자 · 출처
   * ========================================================= */
  test('v1.115 어깨: 논문 인자(안으로 도는 폭 · 브레이크 힘)와 출처 DOI가 그대로다', function () {
    var s = BM.ai.SHOULDER_RISK;
    eq(s.girdDeg, 14, '안으로 도는 폭 기준(내부)');
    eq(s.girdOR, 36.14, 'GIRD 교차비(내부)');
    eq(s.fr240, 0.69, '브레이크 힘 비율 기준(내부)');
    eq(s.fr240OR, 28.0, 'FR240 교차비(내부)');
    eq(s.eliteInjuryPct, 42, '엘리트 어깨 부상 42%');
    eq(s.eliteN, 19, '대상 19명');
    eq(s.followWeeks, 38, '38주 추적');

    var g = BM.ai.jointGuard(['어깨'], [], {});
    includes(g.shoulder.source, '10.1016/j.ptsp.2023.04.002', 'Guermont 2023 DOI');
    includes(g.shoulder.source, 'Guermont', '저자');
    includes(g.shoulder.sourceShort, '참고 논문', '작은 출처 한 줄');
    includes(g.shoulder.sourceShort, 'Guermont 2023', '짧은 출처에 논문 이름');
  });

  test('v1.115 어깨: 어깨 브레이크 상수가 두 동작의 횟수·자세를 함께 갖는다', function () {
    var b = BM.ai.SHOULDER_BRAKE;
    eq(b.title, '어깨 브레이크', '이름');
    eq(b.stretchSec, 30, '뒤쪽 풀기 30초');
    eq(b.stretchSets, 3, '뒤쪽 풀기 3회');
    eq(b.slowSec, 3, '3초 천천히');
    eq(b.reps, 12, '12회');
    eq(b.sets, 3, '3세트');
    includes(b.stretchName, '옆으로 누워', '첫 동작 자세');
    ok(b.why.length > 40, '왜 두 동작인지 한 단락');
  });

  /* =========================================================
   * 2. 두 동작 — 오늘 할 것에 이름·횟수까지
   * ========================================================= */
  test('v1.115 어깨: 오늘 할 것에 뒤쪽 풀기 30초 × 3 · 어깨 브레이크 3초 × 12회 × 3세트', function () {
    var g = BM.ai.jointGuard(['어깨'], [], { level: 'C조' });
    var names = g.shoulder.guides.map(function (x) { return x.name; });
    eq(names.length, 3, '세 동작 그대로');
    eq(names[0], '옆으로 누워 뒤쪽 어깨 풀기 (30초 × 3)', '① 뒤쪽 풀기');
    eq(names[1], '밴드 어깨 브레이크 (3초 천천히 · 12회 × 3)', '② 어깨 브레이크');
    includes(g.shoulder.guides[1].how, '3초에 걸쳐', '천천히 돌아오기');
    includes(g.shoulder.guides[1].how, '주 3번', '주 3회');
    includes(g.shoulder.guides[1].how, '가볍게', '장력 안내');
    includes(names[2], '벽에 등 대고', '③ 어깨 날개 고정은 그대로');
  });

  test('v1.115 어깨: 원리 한 단락이 코트 말투로 붙는다', function () {
    var g = BM.ai.jointGuard(['어깨'], [], {});
    includes(g.shoulder.brakeTitle, '어깨 브레이크', '소제목');
    includes(g.shoulder.brakeWhy, '멈춰 세우는 힘', '브레이크 = 스매시 뒤 감속');
    includes(g.shoulder.brakeWhy, '안으로 돌아가는 폭이 줄고', '굳은 뒤쪽 설명');
    banText(g.shoulder.brakeWhy, '어깨 브레이크 원리');
    banText(g.shoulder.brakeTitle, '어깨 브레이크 소제목');
  });

  test('v1.115 이유 문구가 어깨 브레이크로 이어진다', function () {
    var pain = BM.ai.jointGuard(['어깨'], [], {});
    includes(pain.shoulder.reason, '어깨 브레이크', '통증 날 안내');
    includes(pain.shoulder.reason, '절반으로 줄이고', '오늘 줄일 것');
    var over = BM.ai.jointGuard([], ['스매시'], { intensity: 5, minutes: 40 });
    eq(over.shoulder.level, 'overhead', '스매시 날');
    includes(over.shoulder.reason, '어깨 브레이크', '머리 위 날 안내');
    banText(over.shoulder.reason, '머리 위 날 안내');
  });

  /* =========================================================
   * 3. 급수별 안내
   * ========================================================= */
  test('v1.115 급수: 초심·D조 / C조~A조 / 선수부·자강으로 나뉜다', function () {
    eq(BM.ai.brakeTierOf('초심'), 'low', '초심');
    eq(BM.ai.brakeTierOf('D조'), 'low', 'D조');
    eq(BM.ai.brakeTierOf('C조'), 'mid', 'C조');
    eq(BM.ai.brakeTierOf('A조'), 'mid', 'A조');
    eq(BM.ai.brakeTierOf('선수부'), 'high', '선수부');
    eq(BM.ai.brakeTierOf('자강'), 'high', '자강');
    eq(BM.ai.brakeTierOf(''), 'mid', '급수를 모르면 기본(C조~A조)');
    eq(BM.ai.brakeTierOf('초보용'), 'low', '예전 이름도 읽는다');
  });

  test('v1.115 급수: 세트·도구·안내 문장이 단계마다 다르다', function () {
    var low = BM.ai.jointGuard(['어깨'], [], { level: '초심' }).shoulder;
    eq(low.brakeTier, 'low', '단계');
    eq(low.brakeTierLabel, '초심·D조', '이름표');
    includes(low.levelLine, '8회 × 2세트', '초심 세트');
    includes(low.guides[1].name, '8회 × 2', '드릴 이름도 초심 세트');
    includes(low.levelLine, '3초 세는 것부터', '먼저 익힐 것');

    var mid = BM.ai.jointGuard(['어깨'], [], { level: 'B조' }).shoulder;
    eq(mid.brakeTier, 'mid', '단계');
    eq(mid.brakeTierLabel, 'C조~A조', '이름표');
    includes(mid.levelLine, '12회 × 3세트', 'C조~A조 세트');
    includes(mid.levelLine, '주 3번', '주간 횟수');

    var high = BM.ai.jointGuard(['어깨'], [], { level: '선수부' }).shoulder;
    eq(high.brakeTier, 'high', '단계');
    eq(high.brakeTierLabel, '선수부·자강', '이름표');
    includes(high.guides[1].name, '아령', '선수부는 아령');
    includes(high.levelLine, '60초', '세트 사이 휴식');
    eq(high.guides[1].name, '가벼운 아령 어깨 브레이크 (3초 천천히 · 12회 × 3)', '드릴 이름');
    [low, mid, high].forEach(function (s) {
      banText(s.levelLine, s.brakeTierLabel + ' 안내');
      banText(s.guides[1].how, s.brakeTierLabel + ' 드릴 설명');
    });
  });

  test('v1.115 급수: 일지 분석이 선수 급수를 그대로 넘긴다', function () {
    var an = analyze({ level: '초심', cond: 6, intensity: 8, minutes: 90, pain: ['어깨'], weakness: ['스매시'] });
    eq(an.guard.shoulder.brakeTier, 'low', '분석 카드가 초심 세트');
    var an2 = analyze({ level: '선수부', cond: 6, intensity: 8, minutes: 90, pain: ['어깨'], weakness: ['스매시'] });
    eq(an2.guard.shoulder.brakeTier, 'high', '선수부는 아령');
  });

  /* =========================================================
   * 4. 화면
   * ========================================================= */
  test('v1.115 화면: 관절 보호 접기 안에 어깨 브레이크와 내 급수 안내가 뜬다', function () {
    var an = analyze({ level: 'B조', cond: 6, intensity: 9, minutes: 110, pain: ['어깨'], weakness: ['스매시'] });
    var html = BM.views.log.render(logState(an));
    includes(html, 'data-fold="guard"', '관절 보호 접기');
    includes(html, '어깨 브레이크', '소제목');
    includes(html, '옆으로 누워 뒤쪽 어깨 풀기 (30초 × 3)', '① 동작');
    includes(html, '밴드 어깨 브레이크 (3초 천천히 · 12회 × 3)', '② 동작');
    includes(html, 'C조~A조는 12회', '내 급수 안내 한 줄');
    includes(html, '참고 논문 · Guermont 2023', '작은 출처 한 줄');
    banText(plain(html), '관절 보호 접기 본문');
  });

  test('v1.115 화면: 어깨가 꺼진 날에는 어깨 브레이크가 뜨지 않는다', function () {
    var an = analyze({ level: 'B조', cond: 7, intensity: 5, minutes: 60, pain: [], weakness: ['드라이브'] });
    eq(an.guard.shoulder.on, false, '어깨 블록 꺼짐');
    var html = BM.views.log.render(logState(an));
    excludes(html, '어깨 브레이크', '상관없는 날에는 안 뜬다');
  });

  test('v1.115 화면: 어깨 블록은 한 개 그대로 — 접기를 더 만들지 않는다', function () {
    var an = analyze({ level: 'C조', cond: 6, intensity: 6, minutes: 60, pain: ['어깨'], weakness: ['스매시'] });
    var html = BM.views.log.render(logState(an));
    var folds = (html.match(/data-fold="guard"/g) || []).length;
    eq(folds, 1, '관절 보호 접기 1개');
    eq(an.guard.area === undefined, true, '새 최상위 필드를 만들지 않는다');
    eq(an.guard.areas.join(' · '), '어깨', '부위 목록 그대로');
  });

  test('v1.115 맞춤처방·예방 워밍업도 같은 이름을 쓴다', function () {
    includes(BM.ai.INJURY['어깨'].rehab.join(' '), '어깨 브레이크', '어깨 재활 처방');
    includes(BM.ai.INJURY['어깨'].rehab.join(' '), '3초 천천히', '천천히 버티기');
    var pv = BM.ai.preventionWarmup(['어깨'], '복식');
    var shoulderItem = pv.items.filter(function (x) { return x.area === '어깨'; })[0];
    ok(shoulderItem, '어깨 워밍업 항목');
    includes(shoulderItem.how, '어깨 브레이크', '부상 예방 워밍업');
    includes(shoulderItem.name, '팔 바깥 돌리기', '기존 항목 이름은 그대로');
  });

  /* =========================================================
   * 5. 버전
   * ========================================================= */
  test('v1.115 버전: sw · app · push · 3D rev · 스타일 캐시 · TWA · README · 테스트 목록', function () {
    if (!hasNode) return;
    includes(readRoot('sw.js'), "var VERSION = 'bm-v1.152.0'", 'sw 버전');
    includes(readRoot('app.js'), "version: 'v1.152.0'", 'app 버전');
    includes(readRoot('js/push.js'), "version: 'v1.152.0'", 'push 버전');
    includes(readRoot('js/racket3d.js'), "var REV = '1.152.0'", '3D 모듈');
    includes(readRoot('index.html'), 'styles.css?v=20261207-3', '스타일 캐시 키');
    var twa = JSON.parse(readRoot('twa-manifest.json'));
    eq(twa.appVersionName, '1.152.0', 'TWA 이름');
    eq(twa.appVersion, '1.152.0', 'TWA 버전');
    eq(twa.appVersionCode, 146, 'TWA 코드');
    includes(readRoot('README.md'), 'bm-v1.152.0', 'README 변경 이력');
    includes(readRoot('README.md'), '10.1016/j.ptsp.2023.04.002', 'README에 원문 DOI');
    includes(readRoot('test/run.js'), 'test/v1115.test.js', '테스트 목록');
    includes(readRoot('js/ai.js'), '10.1016/j.ptsp.2023.04.002', '코드 주석에 DOI');
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
