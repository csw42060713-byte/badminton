/* ============================================================
 * test/v1145.test.js — bm-v1.148.0
 *   🦾 어깨 브레이크 — 그날 어깨 부하에 맞춘 AI 코칭 (개발·배포)
 *
 *   근거: Guermont, Mittelheisser, Reboursière, Gauthier & Drigny (2023),
 *         "Shoulder muscle imbalance as a risk factor for shoulder injury in elite
 *          badminton players: A prospective study", Phys Ther Sport 61:149-155,
 *         DOI 10.1016/j.ptsp.2023.04.002
 *         — 엘리트 19명 · 38주 추적, 42%가 우세측 어깨 부상.
 *           뒤쪽이 굳어 팔이 안으로 도는 폭이 줄어든 어깨(GIRD > 14°)과
 *           스매시 뒤 브레이크를 잡는 뒤쪽 힘(FR240 < 0.69)이 예측 인자.
 *
 *   이 파일이 지키는 약속
 *     1) 논문 인자·출처 DOI가 stats·참고 논문 한 줄에 남아 있다
 *     2) 발동 조건 — 통증 어깨 · 메모(어깨/팔꿈치/결림/묵직) · 머리 위 샷(스매시·클리어) ·
 *        강도 8 이상 · 90분 이상, 그리고 강도 6 이상·75분 이상인 드라이브 날
 *     3) 꺼지는 조건 — 드라이브만 고른 가벼운 날 · 아무 신호 없는 날(기존 화면 그대로)
 *     4) 그날 세 동작(뒤쪽 어깨 풀기 30초 × 3 · 팔 가슴 앞으로 당기기 · 3초 천천히 브레이크)과
 *        급수별 세트가 분석·화면까지 이어진다
 *     5) 화면은 코트 말투(어려운 말·기호·논문 수치 없음), 관절 보호 접기는 1개 그대로
 *     6) 버전 동기화 (sw · app · push · 3D rev · 스타일 캐시 · TWA · README · 테스트 목록)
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

  function guide(draft) {
    return analyze(draft).shoulderBrake;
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
   * 1. 논문 근거 · 출처
   * ========================================================= */
  test('v1.143 어깨: 논문 인자(안으로 도는 폭 · 브레이크 힘)와 출처 DOI가 그대로다', function () {
    var LOAD = BM.ai.SHOULDER_LOAD_STATS;
    eq(LOAD.girdDeg, 14, '안으로 도는 폭 기준(내부)');
    eq(LOAD.fr240, 0.69, '브레이크 힘 비율 기준(내부)');
    eq(LOAD.eliteInjuryPct, 42, '엘리트 어깨 부상 42%');
    eq(LOAD.eliteN, 19, '대상 19명');
    eq(LOAD.followWeeks, 38, '38주 추적');
    eq(LOAD.hardIntensity, 8, '고강도 기준');
    eq(LOAD.longMinutes, 90, '긴 날 기준');

    var s = guide({ cond: 6, intensity: 6, minutes: 60, pain: ['어깨'], weakness: [] });
    includes(s.source, '10.1016/j.ptsp.2023.04.002', 'Guermont 2023 DOI');
    includes(s.source, 'Guermont', '저자');
    includes(s.sourceShort, '참고 논문', '작은 출처 한 줄');
    includes(s.sourceShort, 'Guermont 2023', '짧은 출처에 논문 이름');
    eq(s.title, '어깨 브레이크', '이름');

    var g = BM.ai.jointGuard(['어깨'], [], {});
    includes(g.shoulder.brakeToday.source, '10.1016/j.ptsp.2023.04.002', '관절 카드도 같은 DOI');
    eq(g.shoulder.brakeToday.stats.girdDeg, 14, '관절 카드도 같은 수치');
  });

  /* =========================================================
   * 2. 발동 조건 — 켜지는 날
   * ========================================================= */
  test('v1.143 발동: 통증·메모·머리 위 샷·강도·시간·드라이브 날에 켜진다', function () {
    var pain = guide({ cond: 6, intensity: 6, minutes: 60, pain: ['어깨'], weakness: [] });
    eq(pain.on, true, '어깨 통증');
    eq(pain.level, 'pain', '통증 단계');

    ['어깨가 묵직했다', '팔꿈치가 결림', '어깨 쪽이 결렸어요'].forEach(function (note) {
      var g = guide({ cond: 6, intensity: 5, minutes: 50, pain: [], weakness: [], note: note });
      eq(g.on, true, '메모: ' + note);
      eq(g.level, 'note', '메모 단계: ' + note);
    });

    ['스매시', '클리어', '하이클리어'].forEach(function (w) {
      var g = guide({ cond: 6, intensity: 5, minutes: 50, pain: [], weakness: [w] });
      eq(g.on, true, '머리 위 샷: ' + w);
      eq(g.level, 'overhead', '머리 위 단계: ' + w);
    });

    var hard = guide({ cond: 6, intensity: 9, minutes: 45, pain: [], weakness: [] });
    eq(hard.on, true, '강도 9');
    eq(hard.level, 'load', '강도 단계');

    var long = guide({ cond: 6, intensity: 5, minutes: 120, pain: [], weakness: [] });
    eq(long.on, true, '120분');
    eq(long.level, 'load', '긴 날 단계');

    var drive = guide({ cond: 7, intensity: 7, minutes: 60, pain: [], weakness: ['드라이브'] });
    eq(drive.on, true, '드라이브 + 강도 7');
    eq(drive.level, 'drive', '드라이브 단계');

    var driveLong = guide({ cond: 7, intensity: 5, minutes: 80, pain: [], weakness: ['드라이브'] });
    eq(driveLong.on, true, '드라이브 + 80분');
  });

  /* =========================================================
   * 3. 꺼지는 날 — 기존 화면 그대로
   * ========================================================= */
  test('v1.143 발동: 드라이브만 고른 가벼운 날·아무 신호 없는 날은 꺼진다', function () {
    var light = guide({ cond: 7, intensity: 5, minutes: 60, pain: [], weakness: ['드라이브'] });
    eq(light.on, false, '드라이브 + 강도 5');
    eq(light.level, '', '단계 없음');
    eq(light.items.length, 0, '동작 없음');
    eq(light.reason, '', '이유 문장 없음');

    var none = guide({ cond: 7, intensity: 5, minutes: 40, pain: [], weakness: ['헤어핀', '서브'] });
    eq(none.on, false, '신호 없음');

    /* 예전 어깨 블록 규칙도 그대로 — 드라이브만으로는 켜지지 않는다 (v1.27·v1.115 보호) */
    var g = BM.ai.jointGuard([], ['드라이브', '헤어핀'], { intensity: 5, minutes: 40 });
    eq(g.shoulder.on, false, '관절 카드도 꺼짐');
    eq(g.shoulder.brakeToday.on, false, '오늘 브레이크 꺼짐');
  });

  /* =========================================================
   * 4. 그날 세 동작 · 급수별 세트
   * ========================================================= */
  test('v1.143 코칭: 뒤쪽 어깨 풀기 · 가슴 앞 당기기 · 3초 천천히 브레이크 세 동작', function () {
    var s = guide({ cond: 6, intensity: 6, minutes: 60, pain: ['어깨'], weakness: [], level: 'C조' });
    eq(s.items.length, 3, '세 동작');
    includes(s.items[0].name, '옆으로 누워 뒤쪽 어깨 풀기', '① 뒤쪽 풀기');
    includes(s.items[0].name, '30초 × 3', '① 30초 3번');
    includes(s.items[1].name, '팔 가슴 앞으로 당기기', '② 가슴 앞 당기기');
    includes(s.items[2].name, '밴드 어깨 브레이크', '③ 브레이크');
    includes(s.items[2].name, '3초 천천히', '③ 3초 천천히');
    includes(s.items[2].name, '12회 × 3', '③ C조~A조 세트');
    includes(s.items[2].how, '주 3번', '주 3회');
    includes(s.items[2].how, '가볍게', '밴드 장력 안내');
    eq(s.label, '세 동작 · 약 10분', '라벨');

    var low = guide({ cond: 6, intensity: 6, minutes: 60, pain: ['어깨'], weakness: [], level: '초심' });
    eq(low.tier, 'low', '초심 단계');
    eq(low.tierLabel, '초심·D조', '초심 이름표');
    includes(low.items[2].name, '8회 × 2', '초심 세트');

    var high = guide({ cond: 6, intensity: 6, minutes: 60, pain: ['어깨'], weakness: [], level: '선수부' });
    eq(high.tier, 'high', '선수부 단계');
    includes(high.items[2].name, '아령', '선수부는 아령');
  });

  test('v1.143 코칭: 오늘 줄일 것·강도 안내가 단계마다 다르다', function () {
    var pain = guide({ cond: 6, intensity: 6, minutes: 60, pain: ['어깨'], weakness: [] });
    includes(pain.reason, '어깨를 아픈 부위로', '통증 날 안내');
    includes(pain.reason, '코트를 마친 뒤에', '통증 날 할 때');
    eq(pain.reason.indexOf('절반으로'), -1, '같은 안내를 두 번 반복하지 않는다');
    includes(pain.advice, '절반으로', '통증 날 줄일 것');
    includes(pain.advice, '3/10', '통증 기준');

    var overhead = guide({ cond: 6, intensity: 5, minutes: 50, pain: [], weakness: ['스매시'] });
    includes(overhead.reason, '머리 위로 치는 샷', '머리 위 샷 안내');
    includes(overhead.advice, '코트 전 5분, 코트 후 5분', '코트 전후');

    var load = guide({ cond: 6, intensity: 9, minutes: 45, pain: [], weakness: [] });
    includes(load.reason, '어깨에 부하가 큰 날', '센 날 안내');
    includes(load.advice, '마지막 30분', '후반 전환');

    [pain, overhead, load].forEach(function (s) {
      banText(s.reason, '이유 문장');
      banText(s.advice, '강도 안내');
      banText(s.brief, '진단 한 줄');
      banText(s.items.map(function (i) { return i.name + ' ' + i.how; }).join(' '), '오늘 동작');
    });
  });

  /* =========================================================
   * 5. 일지 분석 연결 — 진단 · 맞춤처방 · 관절 카드
   * ========================================================= */
  test('v1.143 분석: 진단에 한 줄이 서고, 진단은 6개를 넘지 않는다', function () {
    var an = analyze({ cond: 6, intensity: 6, minutes: 60, pain: ['어깨'], weakness: ['스매시'], note: '어깨 묵직' });
    var row = an.insights.filter(function (i) { return i.label === '어깨 브레이크'; })[0];
    ok(row, '진단에 어깨 브레이크');
    includes(row.detail, '어깨', '진단 문장');
    ok(an.insights.length <= 6, '진단 6개 이하: ' + an.insights.length);
    banText(row.detail, '진단 문장');

    var off = analyze({ cond: 7, intensity: 5, minutes: 40, pain: [], weakness: ['헤어핀'] });
    excludes(off.insights.map(function (i) { return i.label; }).join('|'), '어깨 브레이크', '꺼진 날 진단 없음');
  });

  test('v1.143 분석: 스트레칭 처방에 세 동작, 회복 처방에 그날 강도 한 줄', function () {
    var load = analyze({ cond: 7, intensity: 9, minutes: 60, pain: [], weakness: [] });
    eq(load.shoulderBrake.on, true, '켜짐');
    eq(load.shoulderBrake.level, 'load', '센 날 단계');
    includes(load.care.stretch.join(' '), '코트 뒤 어깨 브레이크', '스트레칭 처방');
    includes(load.care.stretch.join(' '), '팔 가슴 앞으로 당기기', '가슴 앞 당기기까지');
    includes(load.care.rehab.join(' '), '마지막 30분', '회복 처방에 강도 안내');
    ok(load.care.stretch.length <= 6, '스트레칭 처방 6줄 이하');

    var over = analyze({ cond: 7, intensity: 6, minutes: 50, pain: [], weakness: ['스매시'] });
    includes(over.care.stretch.join(' '), '코트 뒤 어깨 브레이크', '머리 위 샷 날도 스트레칭 한 줄');
    includes(over.care.rehab.join(' '), '코트 전 5분, 코트 후 5분', '머리 위 샷 날 강도 안내');

    /* 어깨 통증 날은 기존 부위별 회복처방을 밀어내지 않는다 */
    var pain = analyze({ cond: 6, intensity: 6, minutes: 60, pain: ['어깨'], weakness: [] });
    includes(pain.care.rehab.join(' '), '냉찜질', '기존 어깨 회복처방 유지');
    includes(pain.care.rehab.join(' '), '3초 천천히', '기존 브레이크 처방 유지');
    includes(pain.care.stretch.join(' '), '코트 뒤 어깨 브레이크', '통증 날도 스트레칭 한 줄');
  });

  test('v1.143 분석: 관절 보호 카드가 오늘 세 동작을 들고 있고, 기존 드릴·처방은 그대로', function () {
    var an = analyze({ cond: 6, intensity: 9, minutes: 110, pain: ['어깨'], weakness: ['스매시'] });
    var b = an.guard.shoulder.brakeToday;
    ok(b && b.on, '카드에 오늘 브레이크');
    eq(b.items.length, 3, '세 동작');
    eq(an.guard.shoulder.on, true, '어깨 블록 켜짐');
    includes(an.guard.shoulder.reason, '어깨 브레이크', '기존 어깨 안내 유지');

    eq(an.drills.drills.length, 3, '추천 드릴은 여전히 3개');
    ok(JSON.parse(an.sheetPatch['추천드릴']).drills.length === 3, '추천드릴 JSON 3개');
    var care = JSON.parse(an.sheetPatch['맞춤처방']);
    ok(care.rehab && care.stretch && care.mental && care.warmup, '맞춤처방 JSON 모양 그대로');
    excludes(JSON.stringify(an), 'undefined', 'undefined 없음');
    excludes(JSON.stringify(an), 'null', 'null 없음');
    eq(JSON.stringify(BM.ai.analyze({ draft: { cond: 6, intensity: 6, minutes: 60, pain: ['어깨'], weakness: [] }, records: [], level: 'C조', nickname: 'x' })),
      JSON.stringify(BM.ai.analyze({ draft: { cond: 6, intensity: 6, minutes: 60, pain: ['어깨'], weakness: [] }, records: [], level: 'C조', nickname: 'x' })), '같은 입력 같은 결과');
  });

  /* =========================================================
   * 6. 화면 — 관절 보호 접기 안, 새 접기 없음
   * ========================================================= */
  test('v1.143 화면: 관절 보호 카드 안에 오늘 세 동작이 뜬다', function () {
    var an = analyze({ level: 'B조', cond: 6, intensity: 9, minutes: 110, pain: ['어깨'], weakness: ['스매시'] });
    var html = BM.views.log.render(logState(an));
    includes(html, 'data-fold="guard"', '관절 보호 접기');
    includes(html, 'data-shoulder-brake="pain"', '오늘 브레이크 카드');
    includes(html, '오늘 어깨 브레이크', '소제목');
    includes(html, '옆으로 누워 뒤쪽 어깨 풀기 (30초 × 3)', '① 동작');
    includes(html, '팔 가슴 앞으로 당기기 (30초 × 좌우 2)', '② 동작');
    includes(html, '밴드 어깨 브레이크 (3초 천천히 · 12회 × 3)', '③ 동작');
    includes(plain(html), '코트 뒤 어깨 브레이크', '스트레칭 처방에도 한 줄');
    banText(plain(html), '관절 보호 카드 본문');
    var folds = (html.match(/data-fold="guard"/g) || []).length;
    eq(folds, 1, '관절 보호 접기 1개');
  });

  test('v1.143 화면: 어깨 통증 없이 길거나 센 날에도 오늘 브레이크가 뜬다', function () {
    var an = analyze({ level: 'C조', cond: 6, intensity: 9, minutes: 60, pain: [], weakness: [] });
    eq(an.shoulderBrake.level, 'load', '센 날 단계');
    var html = BM.views.log.render(logState(an));
    includes(html, 'data-shoulder-brake="load"', '센 날 카드');
    includes(html, '오늘 어깨 브레이크', '소제목');
    includes(html, '오늘 강도', '강도 안내');
    includes(plain(html), '마지막 30분', '후반 전환 문장');
    var folds = (html.match(/data-fold="guard"/g) || []).length;
    eq(folds, 1, '관절 보호 접기 1개 그대로');
  });

  test('v1.143 화면: 꺼진 날에는 오늘 브레이크가 뜨지 않는다', function () {    var an = analyze({ level: 'B조', cond: 7, intensity: 5, minutes: 60, pain: [], weakness: ['드라이브'] });
    var html = BM.views.log.render(logState(an));
    excludes(html, 'data-shoulder-brake', '카드 없음');
    excludes(html, '오늘 어깨 브레이크', '소제목 없음');
    excludes(plain(html), '팔 가슴 앞으로 당기기', '동작 없음');
  });

  /* =========================================================
   * 7. 보호 — 기존 어깨 카드 · 드릴 교체 · 실존 선수 이름
   * ========================================================= */
  test('v1.143 보호: 기존 어깨 카드·드릴 교체·마음 처방 규칙은 그대로', function () {
    var g = BM.ai.jointGuard(['어깨'], ['스매시'], { intensity: 8, minutes: 90, level: 'C조' });
    eq(g.shoulder.guides.length, 3, '기존 오늘 할 것 3개');
    eq(g.shoulder.brakeTier, 'mid', '기존 급수 안내');
    includes(g.shoulder.brakeWhy, '멈춰 세우는 힘', '기존 원리 한 단락');

    var an = analyze({ cond: 2, intensity: 9, minutes: 100, pain: ['무릎'], weakness: ['스매시'] });
    ok(an.insights.length <= 6, '진단 6개 이하');
    eq(an.care.mental.length <= 3, true, '마음 처방 3줄 이하');
    eq(an.drills.drills.length, 3, '피로·통증 날에도 드릴 3개');
  });

  test('v1.143 보호: 새 코드·문구에 실존 선수 이름이 없다', function () {
    if (!hasNode) return;
    var s = readRoot('js/ai.js') + readRoot('js/views/log.js');
    ['김원호', '안세영', '서승재'].forEach(function (n) {
      excludes(s, n, 'ai·log 에 ' + n + ' 없음');
    });
  });

  /* =========================================================
   * 8. 버전
   * ========================================================= */
  test('v1.143 버전: sw · app · push · 3D rev · 스타일 캐시 · TWA · README · 테스트 목록', function () {
    if (!hasNode) return;
    includes(readRoot('sw.js'), "var VERSION = 'bm-v1.148.0'", 'sw 버전');
    includes(readRoot('app.js'), "version: 'v1.148.0'", 'app 버전');
    includes(readRoot('js/push.js'), "version: 'v1.148.0'", 'push 버전');
    includes(readRoot('js/racket3d.js'), "var REV = '1.148.0'", '3D 모듈');
    includes(readRoot('index.html'), 'styles.css?v=20261206-5', '스타일 캐시 키');
    var twa = JSON.parse(readRoot('twa-manifest.json'));
    eq(twa.appVersionName, '1.148.0', 'TWA 이름');
    eq(twa.appVersion, '1.148.0', 'TWA 버전');
    eq(twa.appVersionCode, 142, 'TWA 코드');
    includes(readRoot('README.md'), 'bm-v1.148.0', 'README 변경 이력');
    includes(readRoot('README.md'), '10.1016/j.ptsp.2023.04.002', 'README에 원문 DOI');
    includes(readRoot('test/run.js'), 'test/v1145.test.js', '테스트 목록');
    includes(readRoot('js/ai.js'), '10.1016/j.ptsp.2023.04.002', '코드 주석에 DOI');
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
