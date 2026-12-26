/* ============================================================
 * test/ux1220-1600.test.js — bm-v1.214.0 (2026-12-20 16:00)
 *
 *   ① 배드민턴 AI › '드롭 · 클리어 위장'(DROP_CLEAR_DISGUISE / dropClearDisguiseGuide)
 *      · 약점·메모·완료훈련에 드롭·클리어·위장·같은 폼·동일 폼·슬로우드롭·패스트드롭·어택클리어가 있으면 켜진다
 *      · 급수 3단계(초심~D조 / C~B조 / A조~자강·선수부) × 종목(복식 패스트드롭·어택클리어 전위 압박 /
 *        단식 하이클리어·슬로우드롭 깊이로 앞뒤 이동 강요)
 *      · 컨디션 4 이하·어깨/팔꿈치/손목 통증이면 풀파워 클리어·오버헤드 스윙 횟수를 줄이고 강도 60% 가드(guarded)
 *   ② 배드민턴 AI › '무릎 슬개건 · 착지 부하 관리'(KNEE_PATELLAR / kneePatellarGuide)
 *      · 일반 상태(prevent): 주 2~3회 8분 예방 루틴 — 등척성 월싯·레그익스텐션 45초 × 3~5세트, 착지 정렬, 균형
 *      · 무릎·슬개건·대퇴사두·착지·런지 키워드나 무릎 통증 → 상세 안내 우선 (시즌 중엔 등척성 우선, 디클라인 스쿼트 제외)
 *      · 급성 붓기·열감·잠김·갑작스러운 극심한 통증·심각한 무릎 통증 → guarded: 점프 스매시·깊은 런지 즉시 중단 +
 *        냉찜질·거상·정형외과 진료
 *   ③ 화면 — 두 카드가 '자세히 보기' 안 발목 균형 바로 뒤에 접혀 서고, 제목 숫자와 실제 카드 수가 같다
 *   ④ 진단 — 무릎 예방 루틴(prevent)은 진단 줄을 늘리지 않고 카드로만, 급성은 오늘 통증 줄을 밀어내지 않는다
 *   ⑤ 근거·안전 — DOI 7편 명시, 실존 선수 이름·시트 ID 없음, 같은 입력이면 같은 결과(순수 함수)
 *   ⑥ 버전 — sw bm-v1.214.0 · app/push v1.214.0 · 3D REV 1.214.0 · TWA 1.214.0(201) · 테스트 목록
 *
 *   실행: node test/run.js
 * ============================================================ */
(function (root) {
  'use strict';
  var BM = root.BM;
  var U = BM.util;
  var AI = BM.ai;
  var t = BM.test, test = t.test, eq = t.eq, ok = t.ok, includes = t.includes, excludes = t.excludes;

  var hasNode = false;
  try { hasNode = typeof require === 'function' && typeof root.__REPO_ROOT__ === 'string'; } catch (e) { hasNode = false; }

  function readRoot(file) {
    var fs = require('fs'), path = require('path');
    return fs.readFileSync(path.join(root.__REPO_ROOT__, file), 'utf8');
  }
  function exists(file) {
    var fs = require('fs'), path = require('path');
    return fs.existsSync(path.join(root.__REPO_ROOT__, file));
  }
  function plain(html) { return String(html).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' '); }

  var TODAY = U.ymd();
  function analyze(draft, opts) {
    var o = opts || {};
    var d = Object.assign({ date: TODAY, note: '', weakness: [], pain: [], done: [] }, draft || {});
    return AI.analyze({
      draft: d, records: o.records || [], level: o.level || 'C조',
      discipline: o.discipline || '단식', nick: '나래'
    });
  }
  function logState(an, draft, opts) {
    var o = opts || {};
    return {
      ready: true, mode: 'local',
      me: { key: 'u_1220_me', nick: '나래', level: o.level || 'C조',
        discipline: o.discipline || '단식', theme: { theme: 'th_def' } },
      rows: [],
      data: { records: o.records || [], idx: {}, hearts: { balance: 0 } },
      drafts: { log: Object.assign({ date: TODAY, cond: 6, intensity: 6, minutes: 60,
        done: [], pain: [], weakness: [], note: '' }, draft || {}) },
      ui: { tab: 'log' },
      analysis: an, stats: {}
    };
  }
  function detailSummary(html) {
    var at = html.indexOf('data-fold="ai-detail"');
    if (at < 0) return '';
    var m = html.slice(at, at + 2400).match(/<small>([\s\S]*?)<\/small>/);
    return m ? plain(m[1]) : '';
  }
  function cardCount(html) {
    return (html.match(/<div class="planbox mt8" data-(?:pause|smash-point|landing|pushoff|serve-return|deception|backhand|split-step|lunge|rotation|net-grip|drive-backhand|backhand-elbow|serve-third-shot|ankle-balance|drop-clear|knee-patellar|smash-defense|hip-groin|hamstring|serve-return-press|elbow-lateral|net-play-transition|wrist-tfcc|drop-shot-disguise|plantar-fascia|doubles-rotation|lumbar-core|gaze-anticipation)=/g) || []).length;
  }
  function guideEntry(extra) {
    return Object.assign({ weakness: [], note: '', done: [], cond: 7, intensity: 5, pain: [], todayPains: [] }, extra || {});
  }

  /* =========================================================
   * 0. 배선
   * ========================================================= */

  test('12-20 16시 배선: ai.js 가 두 가이드를 내보내고 화면이 카드로 부른다', function () {
    eq(typeof AI.dropClearDisguiseGuide, 'function', 'dropClearDisguiseGuide');
    eq(typeof AI.kneePatellarGuide, 'function', 'kneePatellarGuide');
    ok(!!AI.DROP_CLEAR_DISGUISE && !!AI.DROP_CLEAR_DISGUISE_STATS, 'DROP_CLEAR_DISGUISE 상수·stats');
    ok(!!AI.KNEE_PATELLAR && !!AI.KNEE_PATELLAR_STATS, 'KNEE_PATELLAR 상수·stats');
    eq(typeof AI.dropClearTierOf, 'function', 'dropClearTierOf');
    eq(typeof AI.dropClearModeOf, 'function', 'dropClearModeOf');
    if (!hasNode) return;
    var view = readRoot('js/views/log.js');
    includes(view, "addCard('드롭·클리어 위장', dropClearDisguiseBlock(", '카드 목록에 드롭·클리어 위장');
    includes(view, "addCard('무릎 슬개건', kneePatellarBlock(", '카드 목록에 무릎 슬개건');
    includes(view, 'data-fold="drop-clear"', '드롭·클리어 접기');
    includes(view, 'data-fold="knee-patellar"', '무릎 슬개건 접기');
    includes(view, 'an.dropClearDisguise', '분석 결과에서 드롭·클리어 카드를 읽는다');
    includes(view, 'an.kneePatellar', '분석 결과에서 무릎 카드를 읽는다');
    var ai = readRoot('js/ai.js');
    includes(ai, 'var dropClearDisguise = dropClearDisguiseGuide(', 'analyze 가 드롭·클리어 위장을 계산');
    includes(ai, 'var kneePatellar = kneePatellarGuide(', 'analyze 가 무릎 슬개건을 계산');
    includes(ai, 'dropClearDisguise: dropClearDisguise', '결과에 담는다(드롭·클리어)');
    includes(ai, 'kneePatellar: kneePatellar', '결과에 담는다(무릎 슬개건)');
    includes(readRoot('test/run.js'), 'test/ux1220-1600.test.js', '이 시험이 실행 목록에 있다');
  });

  /* =========================================================
   * 1. 드롭 · 클리어 위장
   * ========================================================= */

  test('드롭·클리어 위장: 키워드 없음 · 컨디션 7이면 켜지지 않는다', function () {
    var an = analyze({ cond: 7, intensity: 5, weakness: ['헤어핀'], note: '가벼운 스트록', done: ['코어'] });
    eq(an.dropClearDisguise.on, false, '평소 날은 쉼');
    eq(an.dropClearDisguise.drills.length, 0, '드릴도 없음');
    var html = BM.views.log.render(logState(an, { cond: 7, intensity: 5, weakness: ['헤어핀'], note: '가벼운 스트록' }));
    excludes(html, 'data-drop-clear=', '화면에도 카드 없음');
  });

  test('드롭·클리어 위장: 약점 키워드 8종이 모두 켜고 weak 단계다', function () {
    ['드롭', '클리어', '위장', '같은 폼', '동일 폼', '슬로우드롭', '패스트드롭', '어택클리어'].forEach(function (w) {
      var g = AI.dropClearDisguiseGuide(guideEntry({ weakness: [w] }), { level: 'C조', discipline: '복식' });
      eq(g.on, true, w + ' 약점이면 켜짐');
      eq(g.level, 'weak', w + ' = weak');
      eq(g.guarded, false, w + ' 통증·저컨디션 없으면 가드 아님');
      eq(g.drills.length, 2, w + ' 드릴 2개');
      eq(g.title, '드롭 · 클리어 위장', w + ' 제목');
    });
  });

  test('드롭·클리어 위장: 메모·완료훈련으로도 켜지고 단계가 맞다', function () {
    var note = AI.dropClearDisguiseGuide(guideEntry({ note: '드롭이 자꾸 짧아요' }), { level: 'C조', discipline: '단식' });
    eq(note.on, true, '메모로 켜짐');
    eq(note.level, 'note', 'note 단계');
    includes(note.reason, '드롭', '메모 낱말을 잡는다');
    var done = AI.dropClearDisguiseGuide(guideEntry({ done: ['클리어'] }), { level: 'C조', discipline: '복식' });
    eq(done.on, true, '완료훈련으로 켜짐');
    eq(done.level, 'train', 'train 단계');
    var off = AI.dropClearDisguiseGuide(guideEntry({ note: '가벼운 스트록 위주' }), { level: 'C조', discipline: '복식' });
    eq(off.on, false, '관계없는 메모는 꺼짐');
    eq(off.title, '', '꺼진 날 제목 없음');
  });

  test('드롭·클리어 위장: 급수 3분기 × 복식/단식 분기(시간·세트·드릴)', function () {
    var lowD = AI.dropClearDisguiseGuide(guideEntry({ weakness: ['드롭'] }), { level: '초심', discipline: '복식' });
    eq(lowD.tier, 'low', '초심 = low');
    eq(lowD.tierLabel, '초심~D조', '초심 라벨');
    eq(lowD.mode, 'doubles', '복식 = doubles');
    eq(lowD.minutes, 8, '복식 8분');
    eq(lowD.drills[0].sets, '8개 × 2세트', '초심 복식 8개 × 2세트');
    includes(lowD.label, '패스트드롭', '복식 이름표');
    includes(lowD.drills.map(function (d) { return d.name + ' ' + d.how; }).join(' '), '어택클리어', '복식 드릴은 어택클리어');
    includes(lowD.drills.map(function (d) { return d.name + ' ' + d.how; }).join(' '), '전위', '복식은 전위 압박');
    var lowS = AI.dropClearDisguiseGuide(guideEntry({ weakness: ['드롭'] }), { level: 'D조', discipline: '단식' });
    eq(lowS.mode, 'singles', '단식 = singles');
    eq(lowS.tier, 'low', 'D조 = low');
    eq(lowS.minutes, 10, '단식 10분');
    eq(lowS.drills[0].sets, '10개 × 2세트', '초심 단식 10개 × 2세트');
    includes(lowS.label, '하이클리어', '단식 이름표');
    var midD = AI.dropClearDisguiseGuide(guideEntry({ weakness: ['클리어'] }), { level: 'B조', discipline: '복식' });
    eq(midD.tier, 'mid', 'B조 = mid');
    eq(midD.drills[0].sets, '10개 × 3세트', 'C~B조 복식 10개 × 3세트');
    var midS = AI.dropClearDisguiseGuide(guideEntry({ weakness: ['클리어'] }), { level: 'C조', discipline: '단식' });
    eq(midS.drills[0].sets, '12개 × 3세트', 'C~B조 단식 12개 × 3세트');
    var highD = AI.dropClearDisguiseGuide(guideEntry({ weakness: ['드롭'] }), { level: 'A조', discipline: '복식' });
    eq(highD.tier, 'high', 'A조 = high');
    eq(highD.tierLabel, 'A조~자강·선수부', '선수부 라벨');
    eq(highD.drills[0].sets, '12구 × 3세트', 'A조~선수부 복식 12구 × 3세트');
    var highS = AI.dropClearDisguiseGuide(guideEntry({ weakness: ['드롭'] }), { level: '선수부', discipline: '단식' });
    eq(highS.drills[0].sets, '12개 × 3세트', 'A조~선수부 단식 12개 × 3세트');
    eq(AI.dropClearDisguiseGuide(guideEntry({ weakness: ['드롭'] }), { level: 'C조', discipline: '혼합복식' }).mode, 'doubles', '혼합복식 = doubles');
    eq(AI.dropClearDisguiseGuide(guideEntry({ weakness: ['드롭'] }), { level: 'C조', discipline: 'doubles' }).mode, 'doubles', '영문 doubles');
    eq(AI.dropClearDisguiseGuide(guideEntry({ weakness: ['드롭'] }), { level: 'C조', discipline: 'singles' }).mode, 'singles', '영문 singles');
  });

  test('드롭·클리어 위장: 컨디션 4 이하·어깨/팔꿈치/손목 통증이면 강도 60% 가드', function () {
    var c4 = AI.dropClearDisguiseGuide(guideEntry({ weakness: ['드롭'], cond: 4 }), { level: 'C조', discipline: '복식' });
    eq(c4.guarded, true, '컨디션 4 = 가드');
    eq(c4.drills.length, 1, '가드 드릴 1개');
    includes(c4.drills[0].name, '강도 60%', '가드 드릴 이름');
    includes(c4.drills[0].name, '패스트드롭', '복식 가드는 패스트드롭만');
    eq(c4.drills[0].sets, '8개 × 2세트', 'mid 가드 8개 × 2세트');
    includes(c4.guardLine, '컨디션 4', '가드 줄에 컨디션');
    includes(c4.guardLine, '60%', '가드 줄에 60%');
    includes(c4.advice, '60%', '오늘 이렇게에도 60%');
    ['어깨', '팔꿈치', '손목'].forEach(function (p) {
      var g = AI.dropClearDisguiseGuide(guideEntry({ weakness: ['드롭'], pain: [p] }), { level: 'C조', discipline: '단식' });
      eq(g.guarded, true, p + ' 통증 = 가드');
      includes(g.guardLine, p, p + ' 가드 줄');
      includes(g.drills[0].name, '슬로우드롭', p + ' 단식 가드는 슬로우드롭만');
      includes(g.drills[0].how, '60%', p + ' 가드 설명');
    });
    /* 2026-12-20 18:00 점검 — 무릎 통증도 '드롭·클리어 위장' 가드(전위 압박·앞뒤 이동 제외) */
    var knee = AI.dropClearDisguiseGuide(guideEntry({ weakness: ['드롭'], pain: ['무릎'] }), { level: 'C조', discipline: '복식' });
    eq(knee.guarded, true, '무릎 통증도 가드');
    includes(knee.guardLine, '무릎', '무릎 가드 줄');
    includes(knee.guardLine, '60%', '무릎 가드 60%');
    includes(knee.drills[0].name, '이동 없음', '무릎 가드는 제자리 폼 체크');
    includes(knee.drills[0].name, '패스트드롭', '복식 무릎 가드는 패스트드롭만');
    eq(knee.drills[0].sets, '8개 × 2세트', 'mid 무릎 가드 8개 × 2세트');
    eq(AI.dropClearDisguiseGuide(guideEntry({ weakness: ['드롭'], cond: 3 }), { level: '초심', discipline: '복식' }).drills[0].sets, '6개 × 1세트', 'low 가드 6개 × 1세트');
    eq(AI.dropClearDisguiseGuide(guideEntry({ weakness: ['드롭'], cond: 3 }), { level: '선수부', discipline: '복식' }).drills[0].sets, '10개 × 2세트', 'high 가드 10개 × 2세트');
  });

  test('드롭·클리어 위장: 근거에 논문 DOI 3편과 수치가 적혀 있다', function () {
    var g = AI.dropClearDisguiseGuide(guideEntry({ weakness: ['드롭'] }), { level: 'C조', discipline: '단식' });
    ['10.1177/0301006619837874', '10.5103/kjsb.2003.13.3.217', '10.5103/kjsb.2005.15.1.221'].forEach(function (d) {
      includes(AI.DROP_CLEAR_DISGUISE.source, d, 'DOI ' + d);
    });
    includes(AI.DROP_CLEAR_DISGUISE.source, '30895874', 'PMID');
    var st = AI.DROP_CLEAR_DISGUISE_STATS;
    eq(st.contactClearDeg, 87.7, '클리어 타점 87.7°');
    eq(st.contactDropDeg, 85.6, '드롭 타점 85.6°');
    eq(st.trunkClearDeg, 85.0, '클리어 상체 85.0°');
    eq(st.trunkDropDeg, 80.7, '드롭 상체 80.7°');
    eq(st.minutesDoubles, 8, '복식 8분');
    eq(st.minutesSingles, 10, '단식 10분');
    eq(st.guardSpeedPct, 60, '가드 60%');
    eq(st.condGuardMax, 4, '컨디션 가드 4');
    includes(g.line, '85.6° vs 87.7°', '본문 타점 각도');
    includes(g.line, '80.7° vs 85.0°', '본문 상체 각도');
    includes(g.reason, '어깨·팔·라켓', '운동학 단서 근거 문장');
    includes(g.cue.join(' '), '백스윙', '같은 백스윙 코치 포인트');
    includes(g.sourceShort, '참고 논문', '참고 논문 한 줄');
    eq(AI.DROP_CLEAR_DISGUISE_STATS.doiCount, 3, 'DOI 3편');
  });

  /* =========================================================
   * 2. 무릎 슬개건 · 착지 부하 관리
   * ========================================================= */

  test('무릎 슬개건: 일반 상태는 주 2~3회 예방 루틴(prevent) 카드가 선다', function () {
    var g = AI.kneePatellarGuide(guideEntry({ weakness: ['드라이브'], note: '가벼운 스트록', done: ['코어'] }), { level: 'C조', discipline: '단식' });
    eq(g.on, true, '일반 상태에도 켜짐');
    eq(g.level, 'prevent', 'prevent 단계');
    eq(g.guarded, false, '가드 아님');
    eq(g.steps.length, 4, '예방 루틴 4단계');
    eq(g.label, '주 2~3회 · 8분', '이름표');
    includes(g.steps[0].name, '등척성 월싯 45초 × 3~5세트', '1단계 등척성 월싯');
    includes(g.steps[1].name, '등척성 레그익스텐션 45초 × 3~5세트', '2단계 등척성 레그익스텐션');
    includes(g.steps[2].name, '착지 — 무릎 안쪽 무너짐 교정', '3단계 착지 정렬');
    includes(g.steps[3].name, '고유수용감각 밸런스', '4단계 균형');
    includes(g.advice, '주 2~3회', '한 줄 처방 주 2~3회');
    includes(g.brief, '주 2~3회', '요약 주 2~3회');
    eq(g.title, '무릎 슬개건 · 착지 부하 관리', '제목');
  });

  test('무릎 슬개건: 무릎·슬개건·대퇴사두·착지·런지 키워드면 상세 안내(keyword)', function () {
    ['무릎', '슬개건', '대퇴사두', '착지', '런지'].forEach(function (w) {
      var g = AI.kneePatellarGuide(guideEntry({ weakness: [w], cond: 7, intensity: 5 }), { level: 'C조' });
      eq(g.on, true, w + ' 약점 켜짐');
      eq(g.level, 'keyword', w + ' = keyword');
      eq(g.guarded, false, w + ' 가드 아님');
      eq(g.steps.length, 4, w + ' 상세 4단계(비시즌)');
      includes(g.steps[0].name, '등척성 월싯 45초 × 5세트', w + ' 등척성 우선');
    });
    var note = AI.kneePatellarGuide(guideEntry({ note: '무릎 슬개건이 뻐근해요', cond: 7, intensity: 5 }), { level: 'C조' });
    eq(note.level, 'keyword', '메모 keyword');
    includes(note.why.join(' '), '무릎', 'why 에 메모 낱말');
    var done = AI.kneePatellarGuide(guideEntry({ done: ['런지'], cond: 7, intensity: 5 }), { level: 'C조' });
    eq(done.level, 'keyword', '완료훈련 keyword');
    var past = AI.kneePatellarGuide(guideEntry({ pain: ['무릎'], todayPains: [], cond: 7, intensity: 5 }), { level: 'C조' });
    eq(past.level, 'keyword', '최근 무릎 통증(오늘 아님) = keyword');
    includes(past.why.join(' '), '최근 일지 무릎 통증', '최근 통증 why');
    var names = AI.kneePatellarGuide(guideEntry({ weakness: ['무릎'], cond: 7, intensity: 5 }), { level: 'C조' })
      .steps.map(function (s) { return s.name; }).join(' ');
    includes(names, '디클라인 원레그 스쿼트', '비시즌 상세에는 디클라인 스쿼트');
    includes(names, '슬개건 스트랩', '슬개건 스트랩');
  });

  test('무릎 슬개건: 오늘 무릎 통증은 pain 단계, 시즌 중엔 등척성 우선(디클라인 제외)', function () {
    var pain = AI.kneePatellarGuide(guideEntry({ pain: ['무릎'], todayPains: ['무릎'], cond: 7, intensity: 5 }), { level: 'C조' });
    eq(pain.level, 'pain', '오늘 무릎 통증 = pain');
    eq(pain.guarded, false, '심각 키워드 없으면 비가드');
    eq(pain.steps.length, 4, '비시즌 상세 4단계');
    includes(pain.advice, '등척성 월싯', '등척성부터');
    var seasonPain = AI.kneePatellarGuide(guideEntry({ pain: ['무릎'], todayPains: ['무릎'], cond: 6, intensity: 7 }), { level: 'C조' });
    eq(seasonPain.level, 'pain', '시즌 중 통증 = pain');
    eq(seasonPain.inSeason, true, '시즌 중 판정');
    eq(seasonPain.steps.length, 3, '시즌 중엔 3단계');
    eq(seasonPain.steps.some(function (s) { return s.name.indexOf('디클라인') >= 0; }), false, '시즌 중엔 디클라인 스쿼트 제외');
    includes(seasonPain.steps[0].name, '등척성 월싯 45초 × 5세트', '시즌 중 등척성 우선');
    includes(seasonPain.advice, '등척성', '시즌 중 처방도 등척성');
    var seasonKey = AI.kneePatellarGuide(guideEntry({ weakness: ['슬개건'], cond: 5, intensity: 6 }), { level: 'C조' });
    eq(seasonKey.inSeason, true, '컨디션 보통(5)도 시즌 중');
    eq(seasonKey.steps.length, 3, '시즌 중 키워드도 3단계');
    var offKey = AI.kneePatellarGuide(guideEntry({ weakness: ['슬개건'], cond: 7, intensity: 5 }), { level: 'C조' });
    eq(offKey.inSeason, false, '컨디션 7·강도 5는 비시즌');
    eq(offKey.steps.length, 4, '비시즌은 4단계');
  });

  test('무릎 슬개건: 급성 붓기·열감·잠김·극심한 통증·심각한 무릎 통증은 guarded', function () {
    [
      { note: '무릎에 붓기가 있어요', todayPains: [] },
      { note: '무릎이 뜨겁고 열감 있어요', todayPains: [] },
      { note: '무릎이 잠겨요', todayPains: [] },
      { note: '무릎이 갑자기 극심하게 아파요', todayPains: [] },
      { note: '무릎이 찌릿해요', todayPains: [] },
      { pain: ['무릎'], todayPains: ['무릎'], note: '무릎이 심하게 아파요' }
    ].forEach(function (c, i) {
      var g = AI.kneePatellarGuide(guideEntry(Object.assign({ cond: 7, intensity: 5 }, c)), { level: 'C조' });
      eq(g.on, true, '케이스 ' + i + ' 켜짐');
      eq(g.level, 'acute', '케이스 ' + i + ' = acute');
      eq(g.guarded, true, '케이스 ' + i + ' 가드');
      eq(g.steps.length, 4, '케이스 ' + i + ' 급성 보호 4단계');
      eq(g.minutes, 0, '케이스 ' + i + ' 운동 시간 0');
      includes(g.steps.map(function (s) { return s.name + ' ' + s.how; }).join(' '), '점프 스매시', '케이스 ' + i + ' 점프 스매시 중단');
      includes(g.steps.map(function (s) { return s.name + ' ' + s.how; }).join(' '), '깊은 런지', '케이스 ' + i + ' 깊은 런지 중단');
      includes(g.steps.map(function (s) { return s.name + ' ' + s.how; }).join(' '), '냉찜질', '케이스 ' + i + ' 냉찜질');
      includes(g.steps.map(function (s) { return s.name + ' ' + s.how; }).join(' '), '정형외과', '케이스 ' + i + ' 정형외과 진료');
      includes(g.advice, '냉찜질', '케이스 ' + i + ' 처방');
      includes(g.brief, '무릎 급성', '케이스 ' + i + ' 요약');
    });
    /* 무릎과 상관없는 '붓기' 메모(발목 염좌 등)로는 급성으로 켜지지 않는다 */
    var ankle = AI.kneePatellarGuide(guideEntry({ pain: ['발목'], todayPains: ['발목'], note: '발목이 붓기 있어요', cond: 7, intensity: 5 }), { level: 'C조' });
    eq(ankle.level, 'prevent', '발목 붓기는 무릎 급성이 아님');
    eq(ankle.guarded, false, '발목 붓기로 가드되지 않음');
  });

  test('무릎 슬개건: 근거에 논문 DOI 4편과 수치가 적혀 있다', function () {
    ['10.1111/sms.12023', '10.1002/pri.1721', '10.1016/j.ptsp.2022.03.002', '10.1007/s00402-023-04998-5'].forEach(function (d) {
      includes(AI.KNEE_PATELLAR.source, d, 'DOI ' + d);
    });
    ['23227947', '29972281', '35286941', '37542006'].forEach(function (p) {
      includes(AI.KNEE_PATELLAR.source, p, 'PMID ' + p);
    });
    var st = AI.KNEE_PATELLAR_STATS;
    eq(st.tendonStressPatellar, 32, '슬개건 응력 32');
    eq(st.tendonStressHealthy, 21, '건강군 21');
    eq(st.declineDeg, 25, '25도 디클라인');
    eq(st.isoSec, 45, '등척성 45초');
    eq(st.isoSetsMin, 3, '3세트');
    eq(st.isoSetsMax, 5, '5세트');
    eq(st.perWeekMin, 2, '주 2회');
    eq(st.perWeekMax, 3, '주 3회');
    eq(st.steps, 4, '예방 4단계');
    eq(st.detailSteps, 4, '상세 4단계');
    eq(st.detailStepsSeason, 3, '시즌 중 3단계');
    eq(st.acuteSteps, 4, '급성 4단계');
    eq(st.doiCount, 4, 'DOI 4편');
    var g = AI.kneePatellarGuide(guideEntry({}), { level: 'C조' });
    includes(g.line, '32 vs 21 MPa', '본문 응력 수치');
    includes(g.line, '등척성', '등척성 Grade A');
    includes(g.line, '편심성', '편심성 Grade B/C');
    includes(g.sourceShort, '참고 논문', '참고 논문 한 줄');
  });

  /* =========================================================
   * 3. 직접 호출 · 순수성
   * ========================================================= */

  test('12-20 16시 직접 호출: 급수 문자열 하나·entry.discipline·순수성', function () {
    var s = AI.dropClearDisguiseGuide({ weakness: ['드롭'], cond: 7 }, 'A조');
    eq(s.tier, 'high', '급수 문자열 하나도 받는다');
    var byEntry = AI.dropClearDisguiseGuide({ weakness: ['드롭'], cond: 7, discipline: '복식' }, { level: 'C조' });
    eq(byEntry.mode, 'doubles', 'entry.discipline 으로도 복식 분기');
    var k = AI.kneePatellarGuide({ weakness: ['무릎'], cond: 7, intensity: 5 }, 'A조');
    eq(k.level, 'keyword', '무릎 급수 문자열 하나도 받는다');

    var entry = { weakness: ['드롭', '무릎'], note: '슬개건 뻐근', done: ['클리어'], cond: 5, intensity: 7,
      pain: ['어깨'], todayPains: ['어깨'], discipline: '복식' };
    var profile = { level: 'C조', discipline: '복식' };
    var snapshot = JSON.stringify(entry) + JSON.stringify(profile);
    var d1 = AI.dropClearDisguiseGuide(entry, profile), d2 = AI.dropClearDisguiseGuide(entry, profile);
    var k1 = AI.kneePatellarGuide(entry, profile), k2 = AI.kneePatellarGuide(entry, profile);
    eq(JSON.stringify(entry) + JSON.stringify(profile), snapshot, '입력 그대로');
    eq(JSON.stringify(d1), JSON.stringify(d2), '드롭·클리어 같은 결과');
    eq(JSON.stringify(k1), JSON.stringify(k2), '무릎 슬개건 같은 결과');
  });

  /* =========================================================
   * 4. 화면 — 두 카드가 접혀 서고, 제목 숫자와 실제 카드 수가 같다
   * ========================================================= */

  test('12-20 16시 화면: 두 카드가 발목 균형 뒤에 접혀 서고, 카드 수 제목과 맞다', function () {
    var draft = { cond: 7, intensity: 5, minutes: 60, weakness: ['드롭'], done: [],
      pain: [], note: '' };
    var an = analyze(draft, { level: 'C조', discipline: '복식' });
    ok(an.dropClearDisguise.on && an.kneePatellar.on, '두 카드 모두 켜짐(무릎은 prevent)');
    eq(an.kneePatellar.level, 'prevent', '일반 상태 = prevent');
    var html = BM.views.log.render(logState(an, draft, { level: 'C조', discipline: '복식' }));
    var ankAt = html.indexOf('data-ankle-balance=');
    var dcAt = html.indexOf('data-drop-clear=');
    var kpAt = html.indexOf('data-knee-patellar=');
    ok(dcAt >= 0 && kpAt >= 0, '두 카드 data 속성');
    if (ankAt >= 0) ok(dcAt > ankAt, '드롭·클리어 카드는 발목 균형 뒤');
    ok(kpAt > dcAt, '무릎 슬개건은 드롭·클리어 뒤');
    includes(html, 'data-fold="drop-clear"', '드롭·클리어 접기');
    includes(html, 'data-fold="knee-patellar"', '무릎 슬개건 접기');
    includes(html, '같은 폼 드릴', '드롭·클리어 접기 요약');
    includes(html, '주 2~3회 예방 루틴', '무릎 접기 요약');
    includes(html, '패스트드롭 · 어택클리어 전위 압박 · 약 8분', '드롭·클리어 카드 이름표');
    includes(html, '주 2~3회 · 8분', '무릎 카드 이름표');
    includes(html, '오늘 이렇게 — ', '한 줄 처방');
    includes(html, '85.6° vs 87.7°', '드롭·클리어 본문 각도');
    includes(html, '등척성 월싯 45초 × 3~5세트', '무릎 예방 1단계가 화면에');
    includes(html, '고유수용감각 밸런스', '무릎 예방 4단계가 화면에');
    ok(!/<details class="fold fold--smash" data-fold="drop-clear" open>/.test(html), '드롭·클리어 카드는 기본 접힘');
    ok(!/<details class="fold fold--smash" data-fold="knee-patellar" open>/.test(html), '무릎 카드는 기본 접힘');
    ok(html.indexOf('undefined') < 0, 'undefined 없음');
    ok(html.indexOf('NaN') < 0, 'NaN 없음');

    var sum = detailSummary(html);
    var m = sum.match(/동작·드릴 (\d+)/);
    ok(m, '제목에 동작·드릴 수: ' + sum);
    eq(Number(m[1]), cardCount(html), '제목 숫자 = 실제 카드 수');
    /* 2026-12-20 18:00 점검 — '자세히 보기' 요약은 카드가 많으면 앞 3개 + '외 N개'로 줄입니다 */
    includes(sum, '외 ', '카드가 많으면 외 N개로 줄임');
    includes(html, 'data-drop-clear=', '드롭·클리어 위장 카드는 본문에');
    includes(html, 'data-knee-patellar=', '무릎 슬개건 카드는 본문에');
  });

  test('12-20 16시 화면: 급수·종목에 따라 드롭·클리어 카드 본문이 갈린다', function () {
    var lowDraft = { cond: 7, intensity: 5, weakness: ['드롭'], note: '', pain: [] };
    var lowAn = analyze(lowDraft, { level: '초심', discipline: '복식' });
    var lowHtml = plain(BM.views.log.render(logState(lowAn, lowDraft, { level: '초심', discipline: '복식' })));
    includes(lowHtml, '초심~D조', '초심 화면 — 급수 라벨');
    includes(lowHtml, '패스트드롭', '초심 화면 — 복식 패스트드롭');
    includes(lowHtml, '8개 × 2세트', '초심 화면 — 8개 × 2세트');
    includes(lowHtml, '전위 압박', '초심 화면 — 전위 압박');
    var highDraft = { cond: 7, intensity: 5, weakness: ['드롭'], note: '', pain: [] };
    var highAn = analyze(highDraft, { level: '선수부', discipline: '단식' });
    var highHtml = plain(BM.views.log.render(logState(highAn, highDraft, { level: '선수부', discipline: '단식' })));
    includes(highHtml, 'A조~자강·선수부', '선수부 화면 — 급수 라벨');
    includes(highHtml, '하이클리어', '선수부 화면 — 단식 하이클리어');
    includes(highHtml, '슬로우드롭', '선수부 화면 — 단식 슬로우드롭');
    includes(highHtml, '12개 × 3세트', '선수부 화면 — 12개 × 3세트');
  });

  test('12-20 16시 화면: 급증 가드(컨디션 4 이하·손목 통증) 카드가 강도 60% 폼 체크를 보여 준다', function () {
    var draft = { cond: 4, intensity: 6, weakness: ['드롭'], note: '', pain: ['손목'] };
    var an = analyze(draft, { level: 'C조', discipline: '복식' });
    eq(an.dropClearDisguise.guarded, true, '가드');
    var html = BM.views.log.render(logState(an, draft, { level: 'C조', discipline: '복식' }));
    includes(html, 'data-drop-clear="weak"', '카드 속성');
    includes(html, 'data-drop-clear-guard="on"', '가드 속성');
    includes(html, 'data-drop-clear-mode="doubles"', '종목 속성');
    includes(html, 'data-drop-clear-guard-line', '가드 줄');
    var text = plain(html);
    includes(text, '강도 60%', '강도 60% 안내');
    includes(text, '폼 체크', '폼 체크 안내');
    includes(text, '풀파워 클리어', '풀파워 클리어 횟수 제한');
    includes(text, '오버헤드 스윙', '오버헤드 스윙 제한');
  });

  test('12-20 16시 화면: 무릎 급성 날은 급성 보호 단계가 화면에 선다', function () {
    var draft = { cond: 6, intensity: 6, weakness: [], note: '무릎이 붓고 잠겨요', pain: [] };
    var an = analyze(draft, { level: 'C조', discipline: '복식' });
    eq(an.kneePatellar.level, 'acute', '급성 단계');
    var html = BM.views.log.render(logState(an, draft, { level: 'C조', discipline: '복식' }));
    includes(html, 'data-knee-patellar="acute"', '급성 속성');
    includes(html, 'data-knee-patellar-guard="on"', '가드 속성');
    var text = plain(html);
    includes(text, '급성 무릎 보호', '급성 접기 요약');
    includes(text, '즉시 중단', '즉시 중단 단계');
    includes(text, '냉찜질', '냉찜질 단계');
    includes(text, '거상', '거상 단계');
    includes(text, '정형외과 진료', '정형외과 진료 단계');
    includes(text, '지금 이렇게', '급성 안내 제목');
    excludes(text, '주 2~3회 · 8분', '급성 날에는 예방 루틴 라벨 대신 보호 안내');
  });

  test('12-20 16시 화면: 무릎 키워드 + 시즌 중이면 등척성 우선 상세 루틴이 서고 디클라인은 빠진다', function () {
    var draft = { cond: 6, intensity: 8, weakness: ['슬개건'], note: '', pain: [] };
    var an = analyze(draft, { level: 'C조', discipline: '복식' });
    eq(an.kneePatellar.level, 'keyword', '키워드 단계');
    eq(an.kneePatellar.inSeason, true, '시즌 중');
    var html = BM.views.log.render(logState(an, draft, { level: 'C조', discipline: '복식' }));
    includes(html, 'data-knee-patellar="keyword"', '키워드 속성');
    var text = plain(html);
    includes(text, '시즌 중 등척성 우선', '접기 요약');
    includes(text, '상세 루틴', '상세 루틴 제목');
    includes(text, '등척성 월싯 45초 × 5세트', '등척성 우선 단계');
    includes(text, '슬개건 스트랩', '스트랩 보조 단계');
    var seg = html.slice(html.indexOf('data-knee-patellar='), html.indexOf('</details></div>', html.indexOf('data-knee-patellar=')));
    ok(seg.indexOf('25도 디클라인 원레그 스쿼트 15회') < 0, '시즌 중에는 디클라인 스쿼트 단계가 없다');
  });

  /* =========================================================
   * 5. 진단 — 무릎 예방 루틴은 진단 줄을 늘리지 않는다
   * ========================================================= */

  test('12-20 16시 진단: 일반 날 무릎 예방 카드는 카드로만 서고 진단 줄은 늘지 않는다', function () {
    var an = analyze({ cond: 7, intensity: 5, minutes: 40, weakness: ['헤어핀'], pain: [], note: '' }, { discipline: '복식' });
    eq(an.kneePatellar.on, true, '예방 카드 켜짐');
    eq(an.kneePatellar.level, 'prevent', 'prevent');
    var labels = an.insights.map(function (i) { return i.label; });
    eq(labels.indexOf('무릎 슬개건 · 착지 부하 관리'), -1, '진단 줄에는 없음');
    ok(an.insights.length <= 6, '여섯 줄 이하: ' + an.insights.length);
    ok(!an.care.rehab.some(function (s) { return s.indexOf('무릎 슬개건') === 0; }), '회복 처방도 늘리지 않음');
  });

  test('12-20 16시 진단: 드롭·클리어 약점 날과 무릎 급성 날 진단 줄이 선다', function () {
    var anDrop = analyze({ cond: 7, intensity: 5, minutes: 60, weakness: ['드롭'], note: '', pain: [] }, { discipline: '복식' });
    eq(anDrop.dropClearDisguise.on, true, '드롭 약점이면 카드 켜짐');
    ok(anDrop.insights.length <= 6, '여섯 줄 이하: ' + anDrop.insights.length);
    var anWi = analyze({ cond: 7, intensity: 5, minutes: 30, weakness: ['위장'], note: '', pain: [] }, { discipline: '복식' });
    ok(anWi.insights.length <= 6, '여섯 줄 이하: ' + anWi.insights.length);
    ok(anWi.insights.map(function (i) { return i.label; }).indexOf('드롭 · 클리어 위장') >= 0,
      '드롭·클리어 줄: ' + anWi.insights.map(function (i) { return i.label; }).join(' | '));
    includes(anWi.care.rehab.join(' '), '드롭·클리어 위장', '회복 처방 한 줄(자리가 있으면)');
    var acute = analyze({ cond: 5, intensity: 7, minutes: 60, weakness: ['드롭'], pain: ['무릎'], note: '무릎이 붓고 아파요' }, { discipline: '복식' });
    var labels = acute.insights.map(function (i) { return i.label; });
    ok(acute.insights.length <= 6, '급성 날도 여섯 줄 이하: ' + acute.insights.length);
    ok(labels[0].indexOf('오늘 통증') === 0, '첫 줄은 오늘 통증: ' + labels.join(' | '));
    ok(labels.indexOf('무릎 슬개건 · 착지 부하 관리') >= 0, '무릎 급성 줄: ' + labels.join(' | '));
    includes(acute.care.rehab[0], BM.ai.PAIN_RULE.stop, '통증 중단 기준이 맨 앞');
    var kneeNote = analyze({ cond: 7, intensity: 5, minutes: 30, weakness: [], note: '슬개건이 뻐근해요', pain: [] }, { discipline: '복식' });
    includes(kneeNote.care.rehab.join(' '), '무릎 슬개건', '회복 처방에 무릎 슬개건 한 줄(자리가 있으면)');
  });

  /* =========================================================
   * 6. 근거 · 안전 · 보존
   * ========================================================= */

  test('12-20 16시 안전: 새 카드 문구·근거에 실존 선수 이름과 시트 ID가 없다', function () {
    if (!hasNode) return;
    var names = ['김원호', '안세영', '서승재', '박주봉', '김동문', '나경민', '조환비'];
    var src = readRoot('js/ai.js');
    var at = src.indexOf('드롭 · 클리어 동일 폼 위장 — 임팩트 직전까지 같은 폼');
    var end = src.indexOf('점프 착지 발 각도 — 아킬레스건 부하', at);
    ok(at > 0 && end > at, '새 두 구간 찾음');
    var block = src.slice(at, end);
    names.forEach(function (n) { excludes(block, n, '새 근거에 ' + n + ' 없음'); });
    excludes(block, '1sqxAM6esk', '시트 ID 없음');
    includes(block, 'DROP_CLEAR_DISGUISE', '구간이 맞다(드롭·클리어)');
    includes(block, 'KNEE_PATELLAR', '구간이 맞다(무릎)');
    var view = readRoot('js/views/log.js');
    var vAt = view.indexOf('function dropClearDisguiseBlock(');
    var vEnd = view.indexOf('function girdBlock(', vAt);
    ok(vAt > 0 && vEnd > vAt, '카드 화면 구간 찾음');
    var vBlock = view.slice(vAt, vEnd);
    names.forEach(function (n) { excludes(vBlock, n, '카드 화면에 ' + n + ' 없음'); });
    includes(vBlock, 'data-drop-clear', '드롭·클리어 카드');
    includes(vBlock, 'data-knee-patellar', '무릎 카드');
    includes(vBlock, '.map(function', '단계·드릴은 map 으로 그린다');
    var draft = { cond: 5, intensity: 7, weakness: ['드롭', '무릎'], pain: ['무릎'], note: '무릎 붓기와 잠김', done: [] };
    var an = analyze(draft, { discipline: '복식' });
    var html = BM.views.log.render(logState(an, draft, { discipline: '복식' }));
    var text = plain(html);
    names.forEach(function (n) { excludes(text, n, '화면에 ' + n + ' 없음'); });
    ['DOI', 'p=', 'p<', '°/s', 'N/cm²', '원심성', '모멘트', '생체역학'].forEach(function (w) {
      excludes(text, w, '화면에 ' + w + ' 없음');
    });
    var srcText = AI.DROP_CLEAR_DISGUISE.source + ' ' + AI.KNEE_PATELLAR.source;
    excludes(srcText, '1sqxAM6esk', '출처에 시트 ID 없음');
  });

  test('12-20 16시 보존: 기존 서브·발목·네트 그립·드라이브 카드는 그대로 동작한다', function () {
    var draft = { cond: 6, intensity: 6, minutes: 60, weakness: ['헤어핀', '드라이브', '서브'], pain: [], note: '' };
    var an = analyze(draft, { discipline: '복식' });
    ok(an.netGrip.on, '네트 그립 그대로');
    ok(an.driveBackhand.on, '드라이브·백핸드 그대로');
    ok(an.serveThirdShot.on, '서브·3구 주도권 그대로');
    eq(an.dropClearDisguise.on, false, '드롭·클리어 키워드가 없으면 꺼짐');
    eq(an.ankleBalance.on, false, '발목 키워드·저컨디션이 없으면 꺼짐');
    eq(an.kneePatellar.level, 'prevent', '무릎은 일반 예방 루틴');
    var html = BM.views.log.render(logState(an, draft, { discipline: '복식' }));
    includes(html, 'data-net-grip=', '네트 그립 카드 그대로');
    includes(html, 'data-drive-backhand=', '드라이브 카드 그대로');
    includes(html, 'data-serve-third-shot=', '서브·3구 카드 그대로');
    excludes(html, 'data-drop-clear=', '드롭·클리어 카드 없음');
    includes(html, 'data-knee-patellar="prevent"', '무릎 예방 카드는 서 있음');
  });

  /* =========================================================
   * 7. 실브라우저 점검 스크립트 · 버전
   * ========================================================= */

  test('12-20 16시 실브라우저 점검: verify-v1205.py 가 두 카드·320·390·CSP를 담는다', function () {
    if (!hasNode) return;
    ok(exists('test/verify-v1205.py'), '스크립트 있음');
    var py = readRoot('test/verify-v1205.py');
    includes(py, '(390, 844)', '390×844');
    includes(py, '(320, 568)', '320×568');
    includes(py, 'def overlap', '겹침 계산');
    includes(py, 'def overflow', '가로 넘침 계산');
    includes(py, 'data-drop-clear', '드롭·클리어 카드');
    includes(py, 'data-knee-patellar', '무릎 슬개건 카드');
    includes(py, "SAMPLES", '시나리오 묶음');
    includes(py, "save-log", '기존 핵심 버튼(일지 저장)');
    includes(py, "data-tab=", '기존 핵심 버튼(탭 이동)');
    includes(py, 'securitypolicyviolation', 'CSP 위반 감시');
    includes(py, 'dropclear-open', '드롭·클리어 카드 펼침 캡처');
    includes(py, 'knee-open', '무릎 카드 펼침 캡처');
    includes(py, 'nocache=205', '라이브 캐시 키');
  });

  test('v1.205 버전: sw · app · push · 3D REV · 스타일 캐시 · TWA · README · 테스트 목록', function () {
    if (!hasNode) return;
    includes(readRoot('sw.js'), "var VERSION = 'bm-v1.230.0'", '서비스워커');
    includes(readRoot('app.js'), "version: 'v1.230.0'", '앱');
    includes(readRoot('js/push.js'), "version: 'v1.230.0'", '푸시');
    includes(readRoot('js/racket3d.js'), "var REV = '1.230.0'", '3D 모듈');
    var styles = readRoot('index.html').match(/styles\.css\?v=([0-9-]+)/g) || [];
    eq(styles.length, 1, '스타일 캐시 키는 한 곳');
    eq(styles[0], 'styles.css?v=20261226-1', '스타일 캐시 키');
    var twa = JSON.parse(readRoot('twa-manifest.json'));
    eq(twa.appVersionName, '1.230.0', 'TWA 이름');
    eq(twa.appVersion, '1.230.0', 'TWA 버전');
    eq(twa.appVersionCode, 227, 'TWA 코드(직전 200 + 1)');
    includes(readRoot('README.md'), 'bm-v1.230.0', 'README');
    includes(readRoot('test/run.js'), 'test/ux1220-1600.test.js', '테스트 목록');
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
