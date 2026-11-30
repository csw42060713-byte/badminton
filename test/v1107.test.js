/* ============================================================
 * test/v1107.test.js — bm-v1.117.0 (2026-11-29 16시 AI 고도화)
 *
 *   전완 회내(Pronation) 기반 스매시·클리어 메커니즘 & 초심자 팔꿈치 의존 교정
 *   근거: Phomsoupha M., Jeuvrey J., Laffaye G. (2020),
 *         <Radio-ulnar pronation vs forearm extension: which the best to reach the
 *          maximal badminton racket velocity?>, Human Sport Medicine 20(2):99-107,
 *         DOI: 10.14529/hsm200212
 *         · 회내가 팔꿈치 펴기보다 라켓 헤드 속도 +16% · 가속도 +8% · 끝점 각속도 +70%
 *         · 회내 2,430°/s vs 팔꿈치 펴기 912.3±334.3°/s
 *         · 최고 헤드 속도 — 숙련자 회내 33.9±5.8 m/s, 초심자 팔꿈치 펴기 20.9±4.8 m/s (차이 39%)
 *
 *   ① [켜짐] 약점: 스매시·클리어 / 통증: 팔꿈치·손목 → 회내 교정 카드
 *   ② [꺼짐] 둘 다 아니면 카드도 접기도 그대로 (기존 화면 보호)
 *   ③ [급수] 초심·D조 / C~A조 / 선수부·자강 드릴이 다르게 나온다
 *   ④ [말투] 화면 문구는 쉬운 말(영어 약어·DOI 없음), 수치는 내부(stats)에
 *   ⑤ [오해 교정] '손목 스냅' 대신 '팔뚝 돌리기(회내)'로 팔꿈치·손목 보호 가이드도 수정
 *   ⑥ [보호] 기존 3드릴 · 맞춤처방 JSON · 관절 보호 체크 4블록 로직 그대로
 *   ⑦ [버전] sw · app · push · TWA · README · 테스트 목록
 *
 *   실행: node test/run.js
 * ============================================================ */
(function (root) {
  'use strict';
  var BM = root.BM;
  var AI = BM.ai;
  var t = BM.test, test = t.test, eq = t.eq, ok = t.ok, includes = t.includes, excludes = t.excludes;

  var hasNode = false;
  try { hasNode = typeof require === 'function' && typeof root.__REPO_ROOT__ === 'string'; } catch (e) { hasNode = false; }

  function readRoot(file) {
    var fs = require('fs'), path = require('path');
    return fs.readFileSync(path.join(root.__REPO_ROOT__, file), 'utf8');
  }
  function readJson(file) { return JSON.parse(readRoot(file)); }

  function analyze(draft, level, records) {
    return AI.analyze({
      draft: draft, records: records || [], level: level || 'B조', nick: '승우', discipline: '복식'
    });
  }
  function joinText(o) { return JSON.stringify(o); }
  function drillText(p) {
    return (p.drills || []).map(function (d) { return d.name + ' ' + d.sets + ' ' + d.how; }).join(' ');
  }

  /* =========================================================
   * 1. 켜지는 조건
   * ========================================================= */
  test('v1.108 회내: 약점으로 스매시를 고르면 교정 카드가 켜진다', function () {
    var an = analyze({ cond: 7, intensity: 6, minutes: 60, weakness: ['스매시'] });
    ok(an.pronation, '카드 있음');
    eq(an.pronation.on, true, '켜짐');
    eq(an.pronation.level, 'overhead', '머리 위 샷 단계');
    includes(an.pronation.reason, '회내', '이유에 회내');
    includes(an.pronation.title, '팔뚝', '제목에 팔뚝');
    ok(an.pronation.drills.length >= 2, '교정 드릴 2개 이상');
    eq(an.guard.pronation.on, true, '관절 보호 체크와 같은 카드');
  });

  test('v1.108 회내: 하이클리어 약점도 같은 카드를 켠다', function () {
    var an = analyze({ cond: 7, intensity: 5, minutes: 50, weakness: ['클리어'] });
    eq(an.pronation.on, true, '켜짐');
    includes(an.pronation.reason, '스매시·클리어', '제목 문구');
  });

  test('v1.108 회내: 팔꿈치·손목 통증이면 통증 단계로 켜진다', function () {
    var elbow = analyze({ cond: 6, intensity: 6, minutes: 60, pain: ['팔꿈치'], weakness: ['드라이브'] });
    eq(elbow.pronation.on, true, '팔꿈치');
    eq(elbow.pronation.level, 'pain', '통증 단계');
    includes(elbow.pronation.reason, '팔꿈치', '이유에 통증 부위');
    var wrist = analyze({ cond: 6, intensity: 6, minutes: 60, pain: ['손목'], weakness: ['헤어핀'] });
    eq(wrist.pronation.on, true, '손목');
    eq(wrist.pronation.level, 'pain', '통증 단계');
  });

  test('v1.108 회내: 둘 다 아니면 꺼져 있고 문구도 비어 있다', function () {
    var an = analyze({ cond: 7, intensity: 5, minutes: 40, weakness: ['드라이브'] });
    eq(an.pronation.on, false, '꺼짐');
    eq(an.pronation.level, '', '단계 없음');
    eq(an.pronation.reason, '', '문장 없음');
    eq(an.pronation.drills.length, 0, '드릴 없음');
  });

  /* =========================================================
   * 2. 급수별 교정 드릴
   * ========================================================= */
  test('v1.108 급수: 초심·D조는 벽치기·토스, C~A조는 섀도우·하프 스매시, 선수부·자강은 연속·점프', function () {
    var low = analyze({ cond: 7, intensity: 5, minutes: 40, weakness: ['스매시'] }, '초심');
    eq(low.pronation.tier, 'low', '초심 단계');
    eq(low.pronation.tierLabel, '초심·D조', '단계 이름');
    includes(drillText(low.pronation), '벽치기', '벽치기 회내 감각');

    var d = analyze({ cond: 7, intensity: 5, minutes: 40, weakness: ['스매시'] }, 'D조');
    eq(d.pronation.tier, 'low', 'D조도 같은 단계');

    var mid = analyze({ cond: 7, intensity: 5, minutes: 40, weakness: ['스매시'] }, 'C조');
    eq(mid.pronation.tier, 'mid', 'C조 단계');
    includes(drillText(mid.pronation), '섀도우 회외 → 회내', '회외→회내 전환');
    includes(drillText(mid.pronation), '하프 스매시', '하프 스매시');

    var high = analyze({ cond: 7, intensity: 5, minutes: 40, weakness: ['스매시'] }, '자강');
    eq(high.pronation.tier, 'high', '자강 단계');
    includes(drillText(high.pronation), '연속 스매시', '연속 스매시');
    includes(drillText(high.pronation), '점프 스매시', '점프 스매시 타이밍');

    /* 세 단계 모두 횟수(세트)와 방법이 붙는다 */
    [low, mid, high].forEach(function (an) {
      (an.pronation.drills || []).forEach(function (dr) {
        ok(dr.sets && dr.sets.length, '세트 수: ' + dr.name);
        ok(dr.how && dr.how.length > 20, '방법 설명: ' + dr.name);
      });
    });
  });

  test('v1.108 급수: 드릴은 늘 새 객체로 돌려준다(카드 다시 그려도 안 흔들림)', function () {
    var an = analyze({ cond: 7, intensity: 5, minutes: 40, weakness: ['스매시'] }, 'B조');
    an.pronation.drills[0].name = '바꿈';
    var again = analyze({ cond: 7, intensity: 5, minutes: 40, weakness: ['스매시'] }, 'B조');
    excludes(again.pronation.drills[0].name, '바꿈', '원본 상수는 그대로');
  });

  /* =========================================================
   * 3. 검증 수치 — 내부 stats에 정확히
   * ========================================================= */
  test('v1.108 수치: 논문 값(16%·8%·70%·2,430°/s·33.9/20.9·39%)이 내부 stats에 그대로', function () {
    var p = AI.PRONATION;
    eq(p.headVelocityPct, 16, '헤드 속도 +16%');
    eq(p.accelPct, 8, '가속도 +8%');
    eq(p.angularPct, 70, '끝점 각속도 +70%');
    eq(p.pronationAngular, 2430, '회내 각속도 2,430°/s');
    eq(p.extensionAngular, 912.3, '팔꿈치 펴기 912.3°/s');
    eq(p.expertSpeed, 33.9, '숙련자 회내 33.9 m/s');
    eq(p.noviceSpeed, 20.9, '초심자 팔꿈치 펴기 20.9 m/s');
    eq(p.speedGapPct, 39, '두 집단 차이 39%');
    eq(p.sweptPct, 25, '쓸어가는 각도 +25%');
    var an = analyze({ cond: 7, intensity: 5, minutes: 40, weakness: ['스매시'] });
    eq(an.pronation.stats.pronationAngular, 2430, '카드 stats에 그대로');
    includes(an.pronation.source, '10.14529/hsm200212', 'DOI(내부 출처)');
  });

  /* =========================================================
   * 4. 화면 — 관절 보호 체크 안에 함께 펼쳐진다
   * ========================================================= */
  test('v1.108 화면: 스매시 약점이면 관절 보호 체크 안에 회내 교정 블록이 나온다', function () {
    var an = analyze({ cond: 7, intensity: 6, minutes: 60, weakness: ['스매시'] });
    var html = BM.views.log.analysisCard(an, { ui: {}, data: { records: [] } });
    includes(html, 'data-fold="guard"', '관절 보호 체크 접기');
    includes(html, 'data-pronation="overhead"', '회내 블록');
    includes(html, '스매시·클리어 — 손목 대신 팔뚝 돌리기', '제목');
    includes(html, '실천 포인트', '실천 포인트');
    includes(html, '오늘 할 교정 드릴', '교정 드릴');
    includes(html, '참고 논문 · Phomsoupha 2020', '참고 논문 한 줄');
    includes(html, '전완 회내', '접기 요약에도 이름');
  });

  test('v1.108 화면: 팔꿈치 통증이면 통증 단계로 그려진다', function () {
    var an = analyze({ cond: 6, intensity: 6, minutes: 60, pain: ['팔꿈치'], weakness: ['드라이브'] });
    var html = BM.views.log.analysisCard(an, { ui: {}, data: { records: [] } });
    includes(html, 'data-pronation="pain"', '통증 단계 블록');
  });

  test('v1.108 화면: 둘 다 아니면 회내 블록도 접기도 그리지 않는다', function () {
    var an = analyze({ cond: 7, intensity: 5, minutes: 40, weakness: ['드라이브'] });
    var html = BM.views.log.analysisCard(an, { ui: {}, data: { records: [] } });
    excludes(html, 'data-pronation', '회내 블록 없음');
    excludes(html, 'data-fold="guard"', '관절 보호 체크 접기도 없음(기존 그대로)');
  });

  test('v1.108 화면: 회내만 켜지고 다른 보호 블록이 없어도 접기가 사라지지 않는다', function () {
    var an = analyze({ cond: 8, intensity: 4, minutes: 30, weakness: ['드라이브'], pain: ['손목'] });
    var html = BM.views.log.analysisCard(an, { ui: {}, data: { records: [] } });
    includes(html, 'data-fold="guard"', '접기 유지');
    includes(html, 'data-pronation="pain"', '회내 블록');
  });

  /* =========================================================
   * 5. 말투 — 영어 약어·통계 기호 없이
   * ========================================================= */
  test('v1.108 말투: 화면 문구에 DOI·영어 약어·통계 기호가 없다', function () {
    var an = analyze({ cond: 6, intensity: 6, minutes: 60, pain: ['팔꿈치'], weakness: ['스매시'] });
    var body = joinText({
      title: an.pronation.title, reason: an.pronation.reason,
      statLine: an.pronation.statLine, cue: an.pronation.cue, drills: an.pronation.drills,
      levelNote: an.pronation.levelNote, sourceShort: an.pronation.sourceShort
    });
    ['DOI', 'http', 'p <', 'm/s', '°/s', 'RCT', 'ANOVA'].forEach(function (bad) {
      excludes(body, bad, '쉬운 말: ' + bad);
    });
    includes(body, '회내', '핵심 용어는 한 번 설명과 함께');
    includes(body, '초속 21m', '쉬운 수치');
    var html = BM.views.log.analysisCard(an, { ui: {}, data: { records: [] } });
    excludes(html.slice(html.indexOf('data-pronation'), html.indexOf('data-pronation') + 2600), 'DOI', '화면에 DOI 없음');
  });

  /* =========================================================
   * 6. 오해 교정 — 팔꿈치·손목 보호 가이드 문구
   * ========================================================= */
  test('v1.108 오해 교정: 손목 스냅 대신 팔뚝 돌리기(회내)로 바뀐다', function () {
    var arm = AI.jointGuard(['팔꿈치'], ['스매시'], { intensity: 6, minutes: 60 }).arm;
    var guides = joinText(arm.guides);
    includes(guides, '팔뚝 돌리기(회내)', '새 가이드');
    excludes(guides, '손목 스냅은 마지막에', '옛 문구는 사라짐');
    eq(arm.guides.length, 4, '가이드 4개는 그대로');
    includes(joinText(arm.thresholds), '새끼손가락', '기존 손목 신호 안내 유지');
  });

  /* =========================================================
   * 7. 보호 — 기존 기능은 그대로
   * ========================================================= */
  test('v1.108 보호: 추천 드릴 3개·맞춤처방 JSON·관절 보호 체크 부위 목록은 그대로', function () {
    var an = analyze({ cond: 6, intensity: 9, minutes: 100, pain: ['어깨', '팔꿈치'], weakness: ['스매시', '풋워크'] });
    eq(an.drills.drills.length, 3, '드릴 3개');
    ok(an.sheetPatch['추천드릴'].indexOf('drills') >= 0, '추천드릴 JSON');
    ok(an.sheetPatch['맞춤처방'].indexOf('rehab') >= 0, '맞춤처방 JSON');
    excludes(an.sheetPatch['맞춤처방'], 'function', 'JSON에 함수 없음');
    eq(an.guard.areas.join(' / '), '어깨 / 무릎·발목 / 팔꿈치·손목', '부위는 회내 때문에 늘지 않음');
    eq(an.guard.label, '어깨 외 2곳', '부위 줄임표 그대로');
  });

  test('v1.108 보호: 같은 입력이면 같은 결과(순수 함수)', function () {
    var a = analyze({ cond: 6, intensity: 7, minutes: 70, weakness: ['스매시'], pain: ['손목'] });
    var b = analyze({ cond: 6, intensity: 7, minutes: 70, weakness: ['스매시'], pain: ['손목'] });
    eq(JSON.stringify(a.pronation), JSON.stringify(b.pronation), '결과 동일');
  });

  /* =========================================================
   * 8. 버전 · 파일
   * ========================================================= */
  test('v1.108 버전: sw · app · push · TWA · README · 테스트 목록', function () {
    if (!hasNode) return;
    includes(readRoot('sw.js'), "var VERSION = 'bm-v1.117.0'", 'sw 버전');
    includes(readRoot('app.js'), "version: 'v1.117.0'", 'app 버전');
    includes(readRoot('js/push.js'), "version: 'v1.117.0'", 'push 버전');
    var twa = readJson('twa-manifest.json');
    eq(twa.appVersionName, '1.117.0', 'TWA 이름');
    eq(twa.appVersion, '1.117.0', 'TWA appVersion');
    eq(twa.appVersionCode, 111, 'TWA 업로드 코드 +1');
    includes(readRoot('README.md'), 'bm-v1.117.0', 'README 변경 이력');
    includes(readRoot('sw.js'), 'bm-v1.117.0', 'sw 변경 이력');
    includes(readRoot('test/run.js'), 'v1107.test.js', '테스트 목록');
    includes(readRoot('js/ai.js'), '[PHOM20P]', '출처 주석');
    includes(readRoot('js/ai.js'), '10.14529/hsm200212', 'DOI 주석');
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
