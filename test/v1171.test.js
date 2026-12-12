/* ============================================================
 * test/v1171.test.js — bm-v1.175.0 AI 고도화 (2026-12-11 저녁)
 *
 *   점프 착지 발 각도 — 아킬레스건 부하 25% 줄이기 (LANDING_ACHILLES / landingGuide)
 *     · 근거 [KALD22] Kaldau N.C., Nedergaard N.J., Hölmich P., Bencke J. (2022).
 *       Adjusted Landing Technique Reduces the Load on the Achilles Tendon in Badminton Players.
 *       Journal of Sports Science and Medicine 21(2):224-232 (DOI: 10.52082/jssm.2022.224 · PMC9157523)
 *       덴마크 남자 20명(동호인 10 · 엘리트 10), 3D 동작분석·힘판.
 *       포핸드 점프 스트로크 뒤 라켓 반대발 착지 — 발 정면 22±21° / 아킬레스건 67.7±18.9 N/kg,
 *       시저스 킥(발 바깥) 78±10° / 50±14 N/kg (p = 0.005, d = 1.17) → 25% 감소,
 *       엘리트 시저스 킥 82±4° / 55.3±10.7 N/kg, 점프 높이·앞 속도는 그대로.
 *     · 발동: 점프/스매시 훈련(done 스매시·풋워크) · 아킬레스건·발목·종아리 통증 · 스매시·풋워크 약점 ·
 *             메모(점프·착지·시저스·아킬레스·발끝·랜딩) · 점프/스매시 고강도(강도 8+·90분+)
 *     · 화면: '자세히 보기' 안 스매시 카드 뒤(data-landing, 접힌 3단계)
 *   버전(bm-v1.175.0 · styles v=20261212-1 · TWA 167) · 실존 선수 이름·비밀값 보호
 *
 *   실행: node test/run.js
 * ============================================================ */
(function (root) {
  'use strict';
  var BM = root.BM;
  var U = BM.util;
  var t = BM.test, test = t.test, eq = t.eq, ok = t.ok, includes = t.includes, excludes = t.excludes;

  function readRoot(file) {
    var fs = require('fs'), path = require('path');
    return fs.readFileSync(path.join(root.__REPO_ROOT__, file), 'utf8');
  }

  function plain(html) { return String(html).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' '); }

  function analyze(draft) {
    var d = draft || {};
    return BM.ai.analyze({
      draft: d, records: d.records || [], level: d.level || 'C조',
      discipline: d.discipline || '복식', nick: d.nick || '승우'
    });
  }

  function logState(an, draft) {
    var rows = BM.fixtures.demo();
    var key = 'u_test_me';
    var me = { key: key, nick: '나래', level: 'C조', discipline: '복식', theme: { theme: 'th_def' } };
    return {
      ready: true, mode: 'local', me: me, rows: rows,
      data: BM.store.derive(rows, key),
      drafts: {
        log: draft || {
          date: U.ymd(), cond: 6, intensity: 7, minutes: 70, done: [], pain: [], weakness: [], note: ''
        }
      },
      ui: { tab: 'log', matchFilter: { level: '전체', region: '전체', discipline: '전체' } },
      analysis: an, queue: [], locks: {}, syncState: 'idle', syncError: null, lastSync: '',
      stats: { writes: 0, blocked: 0, failed: 0 }
    };
  }

  function render(an, draft) { return BM.views.log.render(logState(an, draft)); }

  /* =========================================================
   * 1. 착지 — 근거 수치 · 발동 조건 · 문장
   * ========================================================= */

  test('v1.171 착지: 근거 수치가 한 곳에 모여 있다(정면 22° → 바깥 78° · 부하 25%↓)', function () {
    var L = BM.ai.LANDING_ACHILLES;
    eq(L.neutralDeg, 22, '습관 착지 발 각도');
    eq(L.neutralSd, 21, '습관 착지 편차');
    eq(L.scissorDeg, 78, '시저스 킥 발 각도');
    eq(L.scissorSd, 10, '시저스 킥 편차');
    eq(L.eliteDeg, 82, '엘리트 발 각도');
    eq(L.eliteSd, 4, '엘리트 편차');
    eq(L.forceNeutral, 67.7, '습관 착지 아킬레스건 부하');
    eq(L.forceNeutralSd, 18.9, '습관 착지 편차');
    eq(L.forceScissor, 50, '시저스 킥 부하');
    eq(L.forceScissorSd, 14, '시저스 킥 편차');
    eq(L.eliteForce, 55.3, '엘리트 부하');
    eq(L.reducePct, 25, '25% 감소');
    eq(L.pValue, 0.005, 'p 값');
    eq(L.effectD, 1.17, '효과 크기');
    eq(L.recN, 10, '동호인 10명');
    eq(L.eliteN, 10, '엘리트 10명');
    eq(L.absNeutralN, 5278, '절대 부하(습관)');
    eq(L.absScissorN, 3960, '절대 부하(시저스)');
    eq(L.footOutDeg[0], 70, '코트 안내 70도');
    eq(L.footOutDeg[1], 80, '코트 안내 80도');
    eq(L.holdSec, 1, '1초 정지');
    includes(L.source, '10.52082/jssm.2022.224', 'DOI');
    includes(L.source, 'Journal of Sports Science and Medicine', '학술지');
    includes(L.sourceShort, '참고 논문', '참고 논문 한 줄');
    includes(L.sourceShort, 'Kaldau 2022', '저자·연도');
    eq(BM.ai.LANDING_ACHILLES_STATS.forceScissor, 50, 'stats 에도 같은 수치');
    eq(BM.ai.LANDING_ACHILLES_STATS.reducePct, 25, 'stats 25%');
    eq(BM.ai.LANDING_ACHILLES_STATS.eliteDeg, 82, 'stats 엘리트 각도');
    eq(BM.ai.LANDING_ACHILLES_STATS.tiers, 3, '세 단계');
  });

  test('v1.171 착지: 아킬레스건을 오늘 통증으로 남기면 브레이크 + 3단계 착지 교정', function () {
    var g = BM.ai.landingGuide(['아킬레스건'], [], {
      level: 'B조', todayPains: ['아킬레스건'], painLast: { '아킬레스건': U.ymd() }
    });
    ok(g.on, '켜짐');
    eq(g.level, 'pain', '오늘 통증 단계');
    eq(g.brake, true, '브레이크 단계');
    eq(g.title, '점프 착지 발 각도 · 아킬레스건 보호', '카드 제목');
    includes(g.reason, BM.ai.PAIN_RULE.stop, '바로 멈추는 기준');
    includes(g.reason, '아킬레스건', '부위');
    includes(g.reason, '25%', '25% 감소');
    includes(g.reason, '3/10', '연습 시작 기준');
    includes(g.reason, '동호인 10명', '실측 대상');
    includes(g.advice, '절반', '오늘은 점프 스매시 절반');
    includes(g.advice, '발바닥 전체', '소리 죽여 착지');
    eq(g.steps.length, 3, '3단계');
    includes(g.steps[0].name, '70~80도', '1단계 발끝 각도');
    includes(g.steps[0].how, '1초 멈춰', '1단계 1초 정지');
    includes(g.steps[1].name, '낮은 셔틀 토스', '2단계 토스');
    includes(g.steps[1].name, '1초 정지', '2단계 정지');
    includes(g.steps[2].name, '후위 클리어·스매시', '3단계 실전 연결');
    includes(g.brief, '25%', '진단 한 줄에 25%');
    includes(g.rehabLine, '점프 착지', '회복 처방 한 줄');
    eq(g.minutes, 10, '약 10분');
  });

  test('v1.171 착지: 최근 일지 통증은 "오늘"이라고 쓰지 않고 날짜로 밝힌다', function () {
    var g = BM.ai.landingGuide(['발목'], [], {
      level: '초심', todayPains: [], painLast: { '발목': '2026-12-05' }
    });
    eq(g.level, 'past', '최근 일지 단계');
    includes(g.reason, '최근 일지', '최근 일지 문장');
    includes(g.reason, '발목', '부위');
    excludes(g.reason, '오늘 발목', '오늘로 적지 않음');
    var today = BM.ai.landingGuide(['발목'], [], { level: '초심', todayPains: ['발목'] });
    includes(today.reason, '오늘 발목', '오늘 고른 날은 오늘로');
  });

  test('v1.171 착지: 메모(점프·착지·시저스)로도 켜지고 관계없는 메모는 꺼진다', function () {
    var note = BM.ai.landingGuide([], [], { level: 'C조', note: '점프 스매시 착지가 무서워' });
    eq(note.on, true, '메모로 켜짐');
    eq(note.level, 'note', '메모 단계');
    includes(note.reason, '점프', '메모 낱말');
    var scissor = BM.ai.landingGuide([], [], { level: 'C조', note: '시저스 킥 연습' });
    eq(scissor.level, 'note', '시저스 메모');
    includes(scissor.brief, '시저스', '카드 한 줄에 그 낱말');
    eq(BM.ai.landingGuide([], [], { level: 'C조', note: '가벼운 스트록 위주' }).on, false, '관계없는 메모는 꺼짐');
    eq(BM.ai.landingGuide(null, null, null).on, false, '인자 없이도 안전');
  });

  test('v1.171 착지: 스매시·풋워크 약점이면 켜지고, 다른 약점은 꺼진다', function () {
    var smash = BM.ai.landingGuide([], ['스매시'], { level: 'A조' });
    eq(smash.level, 'weak', '스매시 약점');
    includes(smash.reason, '스매시를 약점으로 골랐어요', '약점 문장');
    includes(smash.reason, '착지에서 발이 열려', '스매시 문장');
    var foot = BM.ai.landingGuide([], ['풋워크'], { level: '자강' });
    eq(foot.level, 'weak', '풋워크 약점');
    includes(foot.reason, '풋워크가 늦는 것도', '풋워크 문장');
    eq(BM.ai.landingGuide([], ['드롭'], { level: 'A조' }).on, false, '드롭 약점은 꺼짐');
  });

  test('v1.171 착지: 점프/스매시 고강도는 브레이크, 훈련만 한 날은 카드만', function () {
    var hard = BM.ai.landingGuide([], [], { level: 'C조', done: ['스매시'], intensity: 9, minutes: 100 });
    eq(hard.level, 'hard', '고강도 단계');
    eq(hard.brake, true, '브레이크');
    includes(hard.reason, '지친 상태까지', '지친 날 문장');
    includes(hard.advice, '절반', '절반으로');
    var train = BM.ai.landingGuide([], [], { level: 'C조', done: ['스매시'], intensity: 6, minutes: 70 });
    eq(train.level, 'train', '훈련만');
    eq(train.brake, false, '브레이크 아님');
    includes(train.reason, '스매시 훈련을 했어요', '훈련 문장');
    includes(train.reason, '10분만 착지 연습', '10분 제안');
    var foot = BM.ai.landingGuide([], [], { level: 'C조', done: ['풋워크'], intensity: 5, minutes: 60 });
    includes(foot.reason, '다음 발이 더 빨리 나갑니다', '풋워크 훈련 문장');
    eq(BM.ai.landingGuide([], [], { level: 'C조', done: ['코어'], intensity: 5, minutes: 40 }).on, false, '코어만 한 날은 꺼짐');
  });

  test('v1.171 착지: 급수마다 세트가 다르다(초심·D·C / B·A / 선수부·자강)', function () {
    eq(BM.ai.landingTierOf('초심'), 'low', '초심 low');
    eq(BM.ai.landingTierOf('D조'), 'low', 'D조 low');
    eq(BM.ai.landingTierOf('C조'), 'low', 'C조 low');
    eq(BM.ai.landingTierOf('B조'), 'mid', 'B조 mid');
    eq(BM.ai.landingTierOf('A조'), 'mid', 'A조 mid');
    eq(BM.ai.landingTierOf('선수부'), 'high', '선수부 high');
    eq(BM.ai.landingTierOf('자강'), 'high', '자강 high');
    eq(BM.ai.landingTierOf(''), 'mid', '모르면 mid');
    var low = BM.ai.landingGuide([], ['스매시'], { level: 'C조' });
    var mid = BM.ai.landingGuide([], ['스매시'], { level: 'B조' });
    var high = BM.ai.landingGuide([], ['스매시'], { level: '선수부' });
    eq(low.tierLabel, '초심·D조·C조', '낮은 급수 이름표');
    eq(mid.tierLabel, 'B조·A조', '중간 급수 이름표');
    eq(high.tierLabel, '선수부·자강', '높은 급수 이름표');
    includes(low.steps[0].sets, '8회 × 2세트', '낮은 급수 1단계');
    includes(mid.steps[0].sets, '10회 × 3세트', '중간 급수 1단계');
    includes(high.steps[0].sets, '12회 × 3세트', '높은 급수 1단계');
    includes(low.line, '점프 없이 제자리', '낮은 급수 안내');
    includes(high.line, '마지막 세트는 지친 상태', '높은 급수 안내');
  });

  test('v1.171 착지: 본문은 코트 말투, 수치·DOI는 맨 아래 한 줄 — 런지 각도와 구분', function () {
    var g = BM.ai.landingGuide(['아킬레스건'], ['스매시'], { level: 'A조', todayPains: ['아킬레스건'], note: '점프' });
    var body = [g.reason, g.advice, g.brief, g.short, g.note, g.line, g.cue.join(' ')]
      .concat(g.steps.map(function (s) { return s.name + ' ' + s.how; })).join(' ');
    excludes(body, 'N/kg', '본문에 N/kg 없음');
    excludes(body, 'DOI', '본문에 DOI 없음');
    excludes(body, 'p =', '본문에 p값 없음');
    excludes(body, '67.7', '본문에 원문 소수 없음');
    includes(g.cue.join(' '), '런지 발을 70~80도 열라는 뜻은 아닙니다', '런지와 구분');
    includes(g.cue.join(' '), '상체를 한 번 돌려', '상체 회전 큐');
    includes(g.note, '실험이에요', '연구 한계');
    includes(g.note, '진료를 먼저', '진료 기준');
    includes(g.source, '10.52082/jssm.2022.224', '출처 DOI');
    eq(JSON.stringify(g), JSON.stringify(BM.ai.landingGuide(['아킬레스건'], ['스매시'], { level: 'A조', todayPains: ['아킬레스건'], note: '점프' })), '순수 함수');
  });

  /* =========================================================
   * 2. analyze() 배선 · AI 화면
   * ========================================================= */

  test('v1.171 분석: 아킬레스건 통증 날은 착지 카드가 오늘 통증 바로 뒤에 선다', function () {
    var an = analyze({ cond: 6, intensity: 8, minutes: 80, weakness: [], pain: ['아킬레스건'], note: '' });
    ok(an.landing && an.landing.on, '분석 결과에 착지 카드');
    eq(an.landing.level, 'pain', '통증 단계');
    /* 2026-12-11 18:00 점검 — 아킬레스건 통증이면 3단계 착지 교정(8개×2세트) 같은 하체 드릴은 쉬고,
     *  '자세히 보기' 맨 위 진단 줄을 차지하지 않습니다(위 추천 드릴과 충돌).
     *  무엇을 왜 쉬는지는 한 장(an.pause)이 대신합니다. */
    ok(an.landing.paused, '착지 드릴은 쉼');
    ok(an.pause && an.pause.on, '하체 드릴 쉼 안내');
    eq(an.pause.landing, true, '재개 순서(제자리 착지부터)를 함께 적는다');
    var labels = an.insights.map(function (i) { return i.label; });
    var painAt = labels.indexOf('오늘 통증: 아킬레스건');
    ok(painAt >= 0, '오늘 통증 줄: ' + labels.join(' | '));
    eq(labels.indexOf('점프 착지 발 각도 · 아킬레스건 보호'), -1, '쉬는 드릴은 진단 줄에 없음');
    /* 통증 중단 기준 문장은 한 번만 — 바로 뒤 '강도 조절' 줄이 같은 문장을 반복하지 않습니다. */
    eq(an.insights[painAt + 1].label.indexOf('강도 조절'), 0, '바로 뒤는 강도 조절');
    excludes(an.insights[painAt + 1].detail, BM.ai.PAIN_RULE.stop, '중단 기준 문장 중복 없음');
    ok(an.insights.length <= 6, '진단 여섯 줄 안');
  });

  test('v1.171 분석: 점프/스매시 훈련만 한 날은 카드만 서고 진단은 늘지 않는다', function () {
    var an = analyze({ cond: 7, intensity: 6, minutes: 70, weakness: [], pain: [], done: ['스매시'], note: '' });
    eq(an.landing.on, true, '훈련으로 켜짐');
    eq(an.landing.level, 'train', '훈련 단계');
    var labels = an.insights.map(function (i) { return i.label; });
    eq(labels.indexOf('점프 착지 발 각도 · 아킬레스건 보호'), -1, '진단에는 없음');
    var html = render(an, { date: U.ymd(), cond: 7, intensity: 6, minutes: 70, done: ['스매시'], pain: [], weakness: [], note: '' });
    includes(html, 'data-landing="train"', '카드는 있음');
  });

  test('v1.171 화면: 착지 카드는 자세히 보기 안, 스매시 카드 뒤에 접혀 있다', function () {
    var draft = { date: U.ymd(), cond: 6, intensity: 7, minutes: 70, done: [], pain: [], weakness: ['스매시'], note: '' };
    var an = analyze(draft);
    var html = render(an, draft);
    eq((html.match(/data-landing=/g) || []).length, 1, '카드 1장');
    includes(html, 'data-landing="weak"', '약점 단계');
    includes(html, 'data-fold="landing"', '3단계 접기');
    includes(html, '점프 착지 발 각도 · 아킬레스건 보호', '카드 제목');
    includes(html, '제자리 착지 → 토스 착지 → 실전 연결', '접기 요약');
    includes(html, '참고 논문', '근거 한 줄');
    includes(html, '오늘 이렇게', '겉면 한 줄');
    var detailAt = html.indexOf('data-fold="ai-detail"');
    var cardAt = html.indexOf('data-landing=');
    var smashAt = html.indexOf('data-smash-point=');
    ok(detailAt >= 0 && cardAt > detailAt, '자세히 보기 안');
    ok(smashAt >= 0 && cardAt > smashAt, '스매시 카드 뒤');
    var text = plain(html);
    excludes(text, 'undefined', 'undefined 없음');
    excludes(text, 'NaN', 'NaN 없음');
    excludes(text, 'N/kg', '화면에 N/kg 없음');
  });

  test('v1.171 화면: 꺼진 날은 카드도 자리도 만들지 않는다', function () {
    var draft = { date: U.ymd(), cond: 7, intensity: 5, minutes: 40, done: ['코어'], pain: [], weakness: ['서브'], note: '가벼운 스트록' };
    var an = analyze(draft);
    eq(an.landing.on, false, '꺼짐');
    var html = render(an, draft);
    excludes(html, 'data-landing=', '카드 없음');
    excludes(html, 'data-fold="landing"', '접힘도 없음');
    excludes(plain(html), '착지 발끝', '자세히 보기 요약에도 없음');
  });

  test('v1.171 공존: 기존 발목·스매시·기만 카드는 그대로 함께 선다', function () {
    var draft = {
      date: U.ymd(), cond: 6, intensity: 8, minutes: 80, done: [], pain: ['발목'],
      weakness: ['드롭', '스매시'], note: '접질릴 뻔하고 페이크에 속았어'
    };
    var an = analyze(draft);
    ok(an.landing.on, '착지 카드 켜짐');
    ok(an.ankle.on, '발목 카드 그대로');
    ok(an.smashPoint.on, '스매시 카드 그대로');
    ok(an.deception.on, '기만 카드 그대로');
    eq(an.ankle.steps.length, 4, '발목 균형 4단계 유지');
    eq(an.deception.drills.length, 1, '기만 드릴 1개 유지');
    var html = render(an, draft);
    eq((html.match(/data-ankle=/g) || []).length, 1, '발목 카드 1장');
    eq((html.match(/data-smash-point=/g) || []).length, 1, '스매시 카드 1장');
    eq((html.match(/data-deception=/g) || []).length, 1, '기만 카드 1장');
    /* 2026-12-11 18:00 점검 — 발목 통증도 하체 드릴을 쉬게 하므로, 착지·스플릿·리시브 카드 대신
     *  '하체 드릴 쉼' 한 장이 섭니다. 발목·스매시·기만 카드는 그대로입니다. */
    eq((html.match(/data-landing=/g) || []).length, 0, '쉬는 날 착지 드릴은 없음');
    eq((html.match(/data-pause=/g) || []).length, 1, '하체 드릴 쉼 1장');
    includes(html, '오늘은 하체 드릴을 쉬어요', '쉼 안내 문구');
    ok(an.insights.length <= 6, '진단 여섯 줄 안');
  });

  test('v1.171 처방: 자리가 있으면 회복 처방에 한 줄, 찬 날은 기존 줄을 밀어내지 않는다', function () {
    var room = analyze({ cond: 7, intensity: 6, minutes: 60, weakness: ['스매시'], pain: [], note: '' });
    ok(room.care.rehab.some(function (s) { return s.indexOf('점프 착지') === 0; }), '회복 처방 한 줄: ' + room.care.rehab.join(' / '));
    var full = analyze({ cond: 6, intensity: 9, minutes: 110, weakness: ['스매시', '풋워크'], pain: ['아킬레스건'], note: '' });
    ok(full.care.rehab.length <= 6, '회복 처방 여섯 줄 이하');
    includes(full.care.rehab[0], BM.ai.PAIN_RULE.stop, '통증 중단 기준이 맨 앞');
    ok(full.landing.on, '착지 카드는 그대로');
  });

  /* =========================================================
   * 3. 버전 · 보호
   * ========================================================= */

  test('v1.171 버전: sw · app · push · 3D rev · 스타일 캐시 · TWA · README · 테스트 목록', function () {
    includes(readRoot('sw.js'), "var VERSION = 'bm-v1.177.0'", '서비스워커 버전');
    includes(readRoot('app.js'), "version: 'v1.177.0'", '앱 버전');
    includes(readRoot('js/push.js'), "version: 'v1.177.0'", '푸시 버전');
    includes(readRoot('js/racket3d.js'), "var REV = '1.177.0'", '3D 모듈 버전');
    includes(readRoot('index.html'), 'styles.css?v=20261212-4', '스타일 캐시 키');
    var twa = JSON.parse(readRoot('twa-manifest.json'));
    eq(twa.appVersionName, '1.177.0', 'TWA 이름');
    eq(twa.appVersion, '1.177.0', 'TWA appVersion');
    eq(twa.appVersionCode, 173, 'TWA 코드(직전 166 + 1)');
    includes(readRoot('README.md'), 'bm-v1.177.0', 'README 변경 이력');
    includes(readRoot('test/run.js'), 'test/v1171.test.js', '테스트 목록');
    includes(readRoot('sw.js'), 'v=20261212-1', 'sw 이력의 스타일 캐시 키');
  });

  test('v1.171 보호: 새 코드·문구에 실존 선수 이름이 없고, 근거 목록에 새 논문이 있다', function () {
    ['js/ai.js', 'js/views/log.js', 'sw.js'].forEach(function (f) {
      var src = readRoot(f);
      ['김원호', '안세영', '서승재'].forEach(function (n) {
        excludes(src, n, f + ' 에 ' + n + ' 없음');
      });
    });
    var ai = readRoot('js/ai.js');
    includes(ai, '[KALD22] Kaldau N.C.', 'KALD22 근거 목록');
    includes(ai, 'PMC9157523', 'PMC 번호');
    includes(ai, '10.52082/jssm.2022.224', 'DOI 한 곳');
    excludes(ai, '1sqxAM6eskBYS03s', '시트 ID 하드코딩 없음');
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
