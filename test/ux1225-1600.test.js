/* ============================================================
 * test/ux1225-1600.test.js — bm-v1.230.0 (2026-12-25 16:00 · 배드민턴 AI 신규 2종)
 *
 *   ① 배드민턴 AI › '발바닥·족저근막 보호 · 발 아치 & 내재근 강화'
 *      (PLANTAR_FASCIA_LOAD / plantarFasciaGuide)
 *      · prevent(기본): 4단계 예방 루틴(약 10분) — 부하 조절 → 단족근(Short Foot)·발가락 들기 →
 *        카프레이즈 → 마사지볼·종아리/발바닥 스트레칭, 급수 3단계(초심~D조 / C~B조 / A조~자강·선수부)
 *      · detail: 발바닥·족저·족저근막·아치·뒤꿈치·아침 첫발·아침 첫 걸음 키워드 4단계 상세 루틴(약 12분)
 *      · pain(guarded): 오늘 발바닥 통증·메모 통증 → 점프 스매시·깊은 런지·연속 스플릿 스텝 제외,
 *        마사지볼 + 가벼운 단족근·스트레칭(약 8분)
 *      · acute(guarded): 욱신거림·붓기·보행 파행·디딜 수 없음 → 오늘 훈련 중단·냉찜질·정형외과 진료
 *      · 컨디션 4 이하 가드(강도 60%) · 2주 이상 아침 첫발 통증·보행 파행·심한 부종 레드 플래그 → 정형외과 진료
 *      · 근거: Huffer, Hing, Newton & Clair 2016 Phys Ther Sport (DOI 10.1016/j.ptsp.2016.08.008,
 *        PMID 27692740) · Lynn, Padilla & Tsang 2012 J Sport Rehabil (DOI 10.1123/jsr.21.4.327,
 *        PMID 22715143) · Mulligan & Cook 2013 Man Ther (DOI 10.1016/j.math.2013.02.007, PMID 23632367) ·
 *        Xu, Hertel, Kuenze, Jaffri, Soland & Saliba 2025 MSSE (DOI 10.1249/01.mss.0001161220.26940.27)
 *   ② 배드민턴 AI › '복식 로테이션 · 공수 전환 & 전·후위 포지셔닝'
 *      (DOUBLES_ROTATION_SHIFT / doublesRotationGuide)
 *      · 급수 3단계(초심·D조 / C조·B조 / A조~자강·선수부) × 단식/복식
 *      · 약점·메모·훈련계획에 복식·로테이션·사이드바이사이드·전위·후위·파트너·전후진·공수 전환 →
 *        weak/note/plan, 없어도 base 기본 접힘 카드
 *      · 하향 샷→전·후위 공격 대형, 상향 샷→좌·우 수비 대형, 직선 이동 경로, 서브·리시브 전술
 *      · 컨디션 4 이하·무릎·발목·아킬레스건·발바닥·허리 통증 guarded: 제자리 대형 확인(강도 60%)
 *      · 근거: Xie, Xie, Xia & Zhao 2022 Hindawi (DOI 10.1155/2022/6422442) ·
 *        Kusnaedi, Apriantono, Bahri, Syafriani, Juniarsyah & Latief 2024 JPJO (DOI 10.17509/jpjo.v9i2.71968) ·
 *        Jhang et al. 2026 DShuttleNet (arXiv:2610.14016, DOI 10.48550/arxiv.2610.14016) ·
 *        Lei & Yu 2021 J. Phys.: Conf. Ser. (DOI 10.1088/1742-6596/1744/3/032248)
 *   ③ 화면 — 두 카드가 드롭샷 위장 바로 뒤에 기본 접힘으로 서고, 제목 동작·드릴 수 = 실제 카드 수
 *   ④ 진단 — prevent·base 기본 카드는 진단 줄을 늘리지 않고 카드로만, 키워드·통증·급성·가드는 진단 줄
 *   ⑤ 보존 — bm-v1.227.0 소리 상향 · bm-v1.226.0 Day 36·109품목 · bm-v1.225.0 카드 · Day 34 대비 그대로
 *   ⑥ 근거·안전 — DOI·PMID 명시, 실존 선수 이름·시트 ID 없음, 화면에 통계 기호·전문용어 없음
 *   ⑦ 버전 — sw bm-v1.230.0 · app/push v1.230.0 · 3D REV 1.230.0 · styles.css?v=20261226-1 ·
 *      TWA 1.230.0(225) · README · 테스트 목록 · verify-v1228.py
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
      me: { key: 'u_1225_me', nick: '나래', level: o.level || 'C조',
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
    return Object.assign({ weakness: [], note: '', plan: '', done: [], cond: 7, intensity: 5, pain: [], todayPains: [] }, extra || {});
  }

  /* =========================================================
   * 0. 배선
   * ========================================================= */

  test('12-25 16시 배선: ai.js 가 두 가이드를 내보내고 화면이 카드로 부른다', function () {
    eq(typeof AI.plantarFasciaGuide, 'function', 'plantarFasciaGuide');
    eq(typeof AI.doublesRotationGuide, 'function', 'doublesRotationGuide');
    ok(!!AI.PLANTAR_FASCIA_LOAD && !!AI.PLANTAR_FASCIA_LOAD_STATS, 'PLANTAR_FASCIA_LOAD 상수·stats');
    ok(!!AI.DOUBLES_ROTATION_SHIFT && !!AI.DOUBLES_ROTATION_SHIFT_STATS, 'DOUBLES_ROTATION_SHIFT 상수·stats');
    eq(typeof AI.plantarFasciaTierOf, 'function', 'plantarFasciaTierOf');
    eq(typeof AI.doublesRotationTierOf, 'function', 'doublesRotationTierOf');
    eq(typeof AI.doublesRotationModeOf, 'function', 'doublesRotationModeOf');
    if (!hasNode) return;
    var view = readRoot('js/views/log.js');
    includes(view, "addCard('족저근막', plantarFasciaBlock(", '카드 목록에 족저근막');
    includes(view, "addCard('복식 로테이션', doublesRotationBlock(", '카드 목록에 복식 로테이션');
    includes(view, 'data-fold="plantar-fascia"', '족저근막 접기');
    includes(view, 'data-fold="doubles-rotation"', '복식 로테이션 접기');
    includes(view, 'an.plantarFascia', '분석 결과에서 족저근막 카드를 읽는다');
    includes(view, 'an.doublesRotation', '분석 결과에서 복식 로테이션 카드를 읽는다');
    var ai = readRoot('js/ai.js');
    includes(ai, 'var plantarFascia = plantarFasciaGuide(', 'analyze 가 족저근막을 계산');
    includes(ai, 'var doublesRotation = doublesRotationGuide(', 'analyze 가 복식 로테이션을 계산');
    includes(ai, 'plantarFascia: plantarFascia', '결과에 담는다(족저근막)');
    includes(ai, 'doublesRotation: doublesRotation', '결과에 담는다(복식 로테이션)');
    includes(readRoot('test/run.js'), 'test/ux1225-1600.test.js', '이 시험이 실행 목록에 있다');
  });

  /* =========================================================
   * 1. 발바닥·족저근막 보호 · 발 아치 & 내재근 강화
   * ========================================================= */

  test('족저근막: 일반 상태는 4단계 예방 루틴(prevent) — 부하 조절·단족근·카프레이즈·마사지볼', function () {
    var g = AI.plantarFasciaGuide(guideEntry({ weakness: ['드라이브'], note: '가벼운 스트록', done: ['코어'] }), 'C조');
    eq(g.on, true, '일반 상태에도 켜짐');
    eq(g.level, 'prevent', 'prevent 단계');
    eq(g.guarded, false, '가드 아님');
    eq(g.minutes, 10, 'C~B조 10분');
    eq(g.tier, 'mid', 'C조 = mid');
    eq(g.tierLabel, 'C~B조', '급수 라벨');
    eq(g.steps.length, 4, '예방 루틴 4단계');
    eq(g.title, '발바닥·족저근막 보호 · 발 아치 & 내재근 강화', '제목');
    eq(g.label, '4단계 예방 · 단족근·카프레이즈·마사지볼', '이름표');
    eq(g.why.length, 0, 'prevent 이유 없음');
    eq(g.perWeekLabel, '4주 단족근·아치 → 4주 카프레이즈·스트레칭 (총 8주)', '단계 라벨');
    var names = g.steps.map(function (s) { return s.name; }).join(' ');
    includes(names, '부하 조절', '1단계 부하 조절');
    includes(names, '단족근(Short Foot)', '2단계 단족근');
    includes(names, '서서 발 아치 들기 8초 × 10회 × 3세트', '2단계 서서 아치 들기');
    includes(names, '발가락 들기 카프레이즈', '3단계 카프레이즈');
    includes(names, '마사지볼 이완', '4단계 마사지볼');
    includes(names, '종아리·발바닥 스트레칭', '4단계 종아리·발바닥 스트레칭');
    var hows = g.steps.map(function (s) { return s.how; }).join(' ');
    includes(hows, '점프 스매시', '점프 스매시 부하 조절');
    includes(hows, '깊은 전위 런지', '깊은 런지 부하 조절');
    includes(hows, '통증 3/10', '통증 3/10 기준');
    includes(hows, '발가락을 구부리지 말고', '단족근 자세');
    includes(hows, '우세·비우세 다리', '우세/비우세 다리');
    includes(hows, '2주 이상 아침 첫발 통증', '레드 플래그 2주');
    includes(hows, '보행 파행', '레드 플래그 보행 파행');
    includes(hows, '심한 부종', '레드 플래그 심한 부종');
    includes(hows, '정형외과 진료', '정형외과 진료');
    var cue = g.cue.join(' ');
    includes(cue, '단족근(Short Foot)', '단족근 큐');
    includes(cue, '동적 균형', '동적 균형 큐');
    includes(cue, '우세/비우세 다리', '우세/비우세 큐');
    includes(cue, '마사지볼', '마사지볼 큐');
    includes(cue, '정형외과', '정형외과 큐');
    includes(cue, '서서 단족근 8초 × 12회 × 3세트', '급수 큐');
    includes(g.advice, '4단계 예방', '한 줄 처방');
    includes(g.brief, '족저근막 예방', '요약');
    var an = analyze({ cond: 7, intensity: 5, minutes: 50, weakness: ['헤어핀'], note: '가벼운 스트록', pain: [] });
    eq(an.plantarFascia.level, 'prevent', 'analyze prevent');
    eq(an.insights.map(function (i) { return i.label; }).indexOf('발바닥·족저근막 보호 · 발 아치 & 내재근 강화'), -1,
      'prevent 카드는 진단 줄을 늘리지 않는다');
    ok(!an.care.rehab.some(function (s) { return String(s).indexOf('족저근막 예방') === 0; }), '회복 처방도 늘리지 않는다');
  });

  test('족저근막: 키워드가 있으면 detail — 발바닥·족저·족저근막·아치·뒤꿈치·아침 첫발·아침 첫 걸음', function () {
    ['발바닥 스트레칭 루틴', '족저근막염 루틴 알려줘', '족저 스트레칭법', '아치 무너짐 교정', '뒤꿈치 보호 루틴',
      '아침 첫발 루틴', '아침 첫 걸음 연습'].forEach(function (note) {
      var g = AI.plantarFasciaGuide(guideEntry({ note: note }), 'C조');
      eq(g.on, true, note + ' 켜짐');
      eq(g.level, 'detail', note + ' = detail');
      eq(g.guarded, false, note + ' 가드 아님');
      eq(g.minutes, 12, note + ' 상세 12분');
      eq(g.steps.length, 4, note + ' 단계 4개');
      includes(g.label, '상세 안내', note + ' 상세 라벨');
      includes(g.brief, '족저근막 상세', note + ' 요약');
      includes(g.why.join(' '), '메모', note + ' why 메모');
    });
    var d = AI.plantarFasciaGuide(guideEntry({ note: '발바닥 아치가 무너져요' }), 'C조');
    var names = d.steps.map(function (s) { return s.name; }).join(' ');
    includes(names, '한 발 단족근 5초 × 8회', '상세 단족근 추가');
    var lowDetail = AI.plantarFasciaGuide(guideEntry({ note: '발바닥 아치 무너짐' }), '초심');
    includes(lowDetail.steps.map(function (s) { return s.name; }).join(' '), '발가락 벌리기 10회', '상세 발가락 벌리기(low)');
    includes(names, '내려오기 3초', '상세 내려오기 3초');
    includes(names, '발바닥 45초 × 2회', '상세 마사지볼 45초');
    includes(d.line, '족저근막', '본문 족저근막');
    var done = AI.plantarFasciaGuide(guideEntry({ done: ['풋워크'] }), 'C조');
    eq(done.level, 'prevent', '완료훈련 풋워크만으로는 prevent(발바닥 키워드 아님)');
    var plan = AI.plantarFasciaGuide(guideEntry({ plan: '발바닥 단족근 루틴 10분' }), 'C조');
    eq(plan.level, 'detail', '훈련계획 발바닥 키워드 = detail');
    includes(plan.why.join(' '), '훈련계획', 'detail plan why');
  });

  test('족저근막: 오늘·메모 통증은 pain(guarded, 8분) — 점프 스매시·깊은 런지·연속 스플릿 스텝 제외', function () {
    var g = AI.plantarFasciaGuide(guideEntry({ note: '발바닥이 아파요' }), 'C조');
    eq(g.level, 'pain', 'pain 단계');
    eq(g.guarded, true, 'guarded');
    eq(g.minutes, 8, '8분');
    eq(g.steps.length, 4, '통증 4단계');
    includes(g.label, '통증 — 가벼운 단족근·마사지볼', '통증 라벨');
    includes(g.brief, '족저근막 통증', '통증 요약');
    var texts = g.guardLine + ' ' + g.steps.map(function (s) { return s.name + ' ' + s.how; }).join(' ');
    includes(texts, '점프 스매시', '점프 스매시 제외');
    includes(texts, '깊은 런지', '깊은 런지 제외');
    includes(texts, '연속 스플릿 스텝', '연속 스플릿 스텝 제외');
    includes(texts, '마사지볼', '마사지볼');
    includes(texts, '단족근', '가벼운 단족근');
    includes(texts, '종아리·발바닥 스트레칭', '스트레칭');
    includes(texts, '3/10', '3/10 기준');
    includes(texts, '정형외과', '레드 플래그 진료');
    var byChip = AI.plantarFasciaGuide(guideEntry({ todayPains: ['발바닥'] }), 'C조');
    eq(byChip.level, 'pain', '발바닥 통증 값 = pain');
    includes(byChip.why.join(' '), '오늘 발바닥 통증', '오늘 발바닥 통증 why');
    var backHeel = AI.plantarFasciaGuide(guideEntry({ note: '뒤꿈치가 아파요' }), 'C조');
    eq(backHeel.level, 'pain', '뒤꿈치가 아파요 = pain');
    var notMine = AI.plantarFasciaGuide(guideEntry({ note: '아킬레스건이 아파요' }), 'C조');
    eq(notMine.level, 'prevent', '아킬레스건 메모만으로는 prevent(아킬레스 카드와 분리)');
    var ankleChip = AI.plantarFasciaGuide(guideEntry({ todayPains: ['아킬레스건'] }), 'C조');
    eq(ankleChip.level, 'prevent', '아킬레스건 통증 값만으로는 prevent');
  });

  test('족저근막: 욱신거림·붓기·보행 파행은 acute — 훈련 중단·냉찜질·정형외과 진료', function () {
    var g = AI.plantarFasciaGuide(guideEntry({ note: '발바닥이 붓고 욱신거려요' }), 'C조');
    eq(g.on, true, 'acute 켜짐');
    eq(g.level, 'acute', 'acute 단계');
    eq(g.guarded, true, 'guarded');
    eq(g.minutes, 0, '0분');
    eq(g.steps.length, 4, '급성 4단계');
    eq(g.label, '급성 — 오늘 훈련 중단 · 정형외과 진료', '급성 라벨');
    includes(g.brief, '족저근막 급성', '급성 요약');
    var texts = g.steps.map(function (s) { return s.name + ' ' + s.how; }).join(' ') + ' ' + g.guardLine;
    includes(texts, '중단', '훈련 중단');
    includes(texts, '냉찜질', '냉찜질');
    includes(texts, '정형외과', '정형외과 진료');
    includes(texts, '2주 이상 아침 첫발 통증', '레드 플래그 2주');
    includes(texts, '보행 파행', '보행 파행');
    includes(texts, '심한 부종', '심한 부종');
    var limping = AI.plantarFasciaGuide(guideEntry({ note: '발바닥 통증 때문에 보행 파행이 있어요' }), 'C조');
    eq(limping.level, 'acute', '보행 파행 = acute');
    var normal = AI.plantarFasciaGuide(guideEntry({ note: '오늘은 날씨가 좋아요' }), 'C조');
    eq(normal.level, 'prevent', '일반 메모 = prevent');
  });

  test('족저근막: 2주 이상 아침 첫발 통증 메모는 pain 이어도 정형외과 레드 플래그를 함께 남긴다', function () {
    var g = AI.plantarFasciaGuide(guideEntry({ note: '2주째 아침 첫발이 아파요' }), 'C조');
    eq(g.level, 'pain', '통증 단계');
    eq(g.guarded, true, 'guarded');
    includes(g.why.join(' '), '메모 ‘2주’', '2주 why');
    includes(g.guardLine, '2주 이상 아침 첫발 통증', '가드 줄에 2주 레드 플래그');
    includes(g.guardLine, '보행 파행', '가드 줄에 보행 파행');
    includes(g.note, '2주 이상 아침 첫발 통증', '주의 문구에 2주 레드 플래그');
    includes(g.note, '정형외과', '정형외과 안내');
  });

  test('족저근막: 컨디션 4 이하 가드 — 점프 스매시·깊은 런지 제외, 가벼운 단족근·스트레칭(60%)', function () {
    var g = AI.plantarFasciaGuide(guideEntry({ cond: 4 }), 'C조');
    eq(g.level, 'prevent', 'prevent 유지');
    eq(g.guarded, true, 'guarded');
    eq(g.minutes, 8, '가드 8분');
    eq(g.steps.length, 4, '가드 4단계');
    includes(g.label, '가드 · 가벼운 단족근·스트레칭', '가드 라벨');
    includes(g.guardLine, '컨디션 4', '컨디션 4');
    includes(g.guardLine, '점프 스매시', '점프 스매시 제외');
    includes(g.guardLine, '60%', '강도 60%');
    includes(g.cue.join(' '), '컨디션 4', '코치 포인트 가드');
    var texts = g.steps.map(function (s) { return s.name + ' ' + s.how; }).join(' ');
    includes(texts, '앉아서 발 아치 들기 5초 × 8회 × 2세트 (강도 60%)', '가벼운 단족근 60%');
    includes(texts, '마사지볼', '마사지볼');
    eq(AI.plantarFasciaGuide(guideEntry({ cond: 5 }), 'C조').guarded, false, '컨디션 5는 가드 아님');
  });

  test('족저근막: 급수 3분기(초심~D조 / C~B조 / A조~자강·선수부) 맞춤 도구·세트', function () {
    var low = AI.plantarFasciaGuide(guideEntry({}), '초심');
    eq(low.tier, 'low', '초심 = low');
    eq(low.tierLabel, '초심~D조', '초심 라벨');
    eq(low.minutes, 10, 'low 10분');
    var lowNames = low.steps.map(function (s) { return s.name; }).join(' ');
    includes(lowNames, '앉아서 발 아치 들기 5초 × 8회 × 2세트', 'low 앉아서 단족근');
    includes(lowNames, '양발 10회 × 2세트', 'low 양발 카프레이즈');
    includes(low.cue.join(' '), '앉아서 단족근 5초 × 8회 × 2세트', 'low 큐');
    eq(AI.plantarFasciaGuide(guideEntry({}), 'D조').tier, 'low', 'D조 = low');
    var mid = AI.plantarFasciaGuide(guideEntry({}), 'B조');
    eq(mid.tier, 'mid', 'B조 = mid');
    eq(mid.tierLabel, 'C~B조', 'C~B조 라벨');
    includes(mid.steps.map(function (s) { return s.name; }).join(' '), '한 발씩 12회 × 3세트', 'mid 한 발 카프레이즈');
    var high = AI.plantarFasciaGuide(guideEntry({}), '선수부');
    eq(high.tier, 'high', '선수부 = high');
    eq(high.tierLabel, 'A조~자강·선수부', '고급 라벨');
    eq(high.minutes, 10, 'high 10분');
    var highNames = high.steps.map(function (s) { return s.name; }).join(' ');
    includes(highNames, '한 발 서서 아치 들기 10초 × 12회 × 3세트', 'high 한 발 단족근');
    includes(highNames, '15회 × 3세트', 'high 카프레이즈 15회');
    includes(highNames, '45초 × 3회', 'high 마사지볼 45초');
    includes(high.cue.join(' '), '4초 내려오기', 'high 큐');
    eq(AI.plantarFasciaGuide(guideEntry({}), 'A조').tier, 'high', 'A조 = high');
    eq(AI.plantarFasciaGuide(guideEntry({}), '자강').tier, 'high', '자강 = high');
  });

  test('족저근막: 근거에 DOI 4편·PMID 3편과 수치가 적혀 있다', function () {
    ['10.1016/j.ptsp.2016.08.008', '10.1123/jsr.21.4.327', '10.1016/j.math.2013.02.007',
      '10.1249/01.mss.0001161220.26940.27'].forEach(function (d) {
      includes(AI.PLANTAR_FASCIA_LOAD.source, d, 'DOI ' + d);
    });
    includes(AI.PLANTAR_FASCIA_LOAD.source, '27692740', 'PMID 27692740');
    includes(AI.PLANTAR_FASCIA_LOAD.source, '22715143', 'PMID 22715143');
    includes(AI.PLANTAR_FASCIA_LOAD.source, '23632367', 'PMID 23632367');
    includes(AI.PLANTAR_FASCIA_LOAD.source, 'Huffer', 'Huffer');
    includes(AI.PLANTAR_FASCIA_LOAD.source, 'Lynn', 'Lynn');
    includes(AI.PLANTAR_FASCIA_LOAD.source, 'Mulligan', 'Mulligan');
    includes(AI.PLANTAR_FASCIA_LOAD.source, 'Xu', 'Xu');
    var st = AI.PLANTAR_FASCIA_LOAD_STATS;
    eq(st.minutes, 10, '10분');
    eq(st.detailMinutes, 12, '상세 12분');
    eq(st.painMinutes, 8, '통증 8분');
    eq(st.lightMinutes, 8, '가드 8분');
    eq(st.painSafeMax, 3, '통증 기준 3/10');
    eq(st.condGuardMax, 4, '컨디션 가드 4');
    eq(st.guardSpeedPct, 60, '가드 60%');
    eq(st.redFlagWeeks, 2, '레드 플래그 2주');
    eq(st.rehabWeeks, 8, '8주 재활');
    eq(st.rctWeeks, 4, '4주 RCT');
    eq(st.priorRctMonths, 3, '선행 RCT 3개월');
    eq(st.ffiGain, 29, '발 기능 지수 29점');
    eq(st.n, 33, 'n=33');
    eq(st.pThreshold, 0.001, 'p < 0.001');
    eq(st.steps, 4, '예방 4단계');
    eq(st.detailSteps, 4, '상세 4단계');
    eq(st.painSteps, 4, '통증 4단계');
    eq(st.lightSteps, 4, '가드 4단계');
    eq(st.acuteSteps, 4, '급성 4단계');
    eq(st.tiers, 3, '급수 3단계');
    eq(st.doiCount, 4, 'DOI 4편');
    eq(st.pmidCount, 3, 'PMID 3편');
    var g = AI.plantarFasciaGuide(guideEntry({ note: '발바닥 아치가 무너져요' }), 'C조');
    includes(g.line, '체계적 문헌고찰', '본문 문헌고찰');
    includes(g.line, '단족근 운동', '본문 단족근 운동');
    includes(g.line, '발뒤꿈치 들기', '본문 발뒤꿈치 들기');
    includes(g.line, '3개월', '본문 3개월');
    includes(g.line, '29점', '본문 29점');
    includes(g.line, '4주 무작위 대조시험', '본문 4주 RCT');
    includes(g.line, '타월 컬', '본문 타월 컬');
    includes(g.line, '동적 균형', '본문 동적 균형');
    includes(g.line, '내측 세로 아치', '본문 내측 세로 아치');
    includes(g.line, '8주 재활', '본문 8주 재활');
    includes(g.line, 'n=33', '본문 n=33');
    includes(g.line, '마사지볼', '본문 마사지볼');
    includes(g.line, '발가락 들기 카프레이즈', '본문 발가락 들기 카프레이즈');
    includes(g.line, '내재근 근력', '본문 내재근');
    includes(g.sourceShort, '참고 논문', '참고 논문 한 줄');
    includes(g.sourceShort, 'Huffer 2016', 'Huffer 2016 표기');
    includes(g.sourceShort, 'Lynn 2012', 'Lynn 2012 표기');
    includes(g.sourceShort, 'Mulligan & Cook 2013', 'Mulligan & Cook 2013 표기');
    includes(g.sourceShort, 'Xu 2025', 'Xu 2025 표기');
    excludes(g.line + g.reason + g.sourceShort + g.cue.join(' '), 'p < 0.001', '화면 문구에 p값 없음');
    excludes(g.line + g.reason + g.sourceShort + g.cue.join(' '), 'p<0.001', '화면 문구에 p< 없음');
    excludes(g.line + g.reason + g.sourceShort + g.cue.join(' '), '신경근', '화면 문구에 전문용어 신경근 없음');
  });

  test('족저근막: analyze 가 통증·급성·가드를 진단 줄과 회복 처방에 연결한다', function () {
    var anP = analyze({ cond: 7, intensity: 5, minutes: 50, weakness: [], note: '발바닥이 아파요', pain: [] }, { discipline: '복식' });
    var rowP = anP.insights.filter(function (i) { return i.label === '발바닥·족저근막 보호 · 발 아치 & 내재근 강화'; })[0];
    ok(!!rowP, '통증 줄 서 있음: ' + anP.insights.map(function (i) { return i.label; }).join(' | '));
    eq(rowP && rowP.icon, 'alert', '통증 줄 아이콘 alert');
    includes(rowP ? rowP.detail : '', '족저근막 통증', '통증 줄 요약');
    ok(anP.insights.length <= 6, '여섯 줄 이하: ' + anP.insights.length);
    includes(anP.plantarFascia.rehabLine, '족저근막 통증', '회복 처방 한 줄');
    ok(anP.care.rehab.indexOf(anP.plantarFascia.rehabLine) >= 0, '회복 처방에 들어감');

    var anA = analyze({ cond: 5, intensity: 7, minutes: 60, weakness: [], note: '발바닥이 붓고 욱신거려요', pain: [] }, { discipline: '복식' });
    var rowA = anA.insights.filter(function (i) { return i.label === '발바닥·족저근막 보호 · 발 아치 & 내재근 강화'; })[0];
    ok(!!rowA, '급성 줄 서 있음');
    eq(rowA && rowA.icon, 'alert', '급성 줄 아이콘 alert');
    includes(rowA ? rowA.detail : '', '족저근막 급성', '급성 줄 요약');
    ok(anA.insights.length <= 6, '급성도 여섯 줄 이하: ' + anA.insights.length);
  });

  /* =========================================================
   * 2. 복식 로테이션 · 공수 전환 & 전·후위 포지셔닝
   * ========================================================= */

  test('복식 로테이션: 키워드가 없어도 base 단계 기본 접힘 카드로 켜진다', function () {
    var g = AI.doublesRotationGuide(guideEntry({ weakness: ['드라이브'], note: '가벼운 스트록', done: ['코어'] }),
      { level: 'C조', discipline: '복식' });
    eq(g.on, true, '기본 카드로 켜짐');
    eq(g.level, 'base', 'base 단계');
    eq(g.guarded, false, '가드 아님');
    eq(g.title, '복식 로테이션 · 공수 전환 & 전·후위 포지셔닝', '제목');
    eq(g.tier, 'mid', 'C조 = mid');
    eq(g.tierLabel, 'C조·B조', '급수 라벨');
    eq(g.mode, 'doubles', '복식 = doubles');
    eq(g.minutes, 10, '복식 10분');
    eq(g.drills.length, 3, '기본 드릴 3개');
    eq(g.why.length, 0, 'base 이유 없음');
    includes(g.reason, '기본 로테이션 가이드', 'base 안내 문장');
    includes(g.label, '약 10분', '이름표에 시간');
    includes(g.brief, '복식 로테이션', '요약');
    var an = analyze({ cond: 7, intensity: 5, weakness: ['드라이브'], note: '가벼운 스트록', done: [], pain: [] },
      { level: 'C조', discipline: '복식' });
    eq(an.doublesRotation.level, 'base', 'analyze base');
    eq(an.insights.map(function (i) { return i.label; }).indexOf('복식 로테이션 · 공수 전환 & 전·후위 포지셔닝'), -1,
      'base 카드는 진단 줄을 늘리지 않는다');
    ok(!an.care.rehab.some(function (s) { return String(s).indexOf('복식 로테이션 —') === 0; }), '회복 처방도 늘리지 않는다');
  });

  test('복식 로테이션: 키워드가 weak·note·plan 단계로 켜진다', function () {
    ['복식', '로테이션', '사이드바이사이드', '전위', '후위', '파트너', '전후진', '공수 전환'].forEach(function (w) {
      var g = AI.doublesRotationGuide(guideEntry({ weakness: [w] }), { level: 'C조', discipline: '복식' });
      eq(g.on, true, w + ' 약점이면 켜짐');
      eq(g.level, 'weak', w + ' = weak');
      eq(g.guarded, false, w + ' 가드 아님');
      includes(g.why.join(' '), '약점', w + ' why 약점');
    });
    var note = AI.doublesRotationGuide(guideEntry({ note: '복식 로테이션 전환이 늦어요' }), { level: 'C조', discipline: '복식' });
    eq(note.on, true, '메모로 켜짐');
    eq(note.level, 'note', 'note 단계');
    includes(note.why.join(' '), '메모', 'note why');
    var plan = AI.doublesRotationGuide(guideEntry({ plan: '복식 전후진 드릴 10분' }), { level: 'B조', discipline: '단식' });
    eq(plan.level, 'plan', 'plan 단계');
    includes(plan.why.join(' '), '훈련계획', 'plan why');
    eq(plan.mode, 'singles', 'plan 단식 = singles');
    var anPlan = analyze({ cond: 7, intensity: 5, weakness: [], note: '', pain: [], pro: { '전술': '복식 로테이션 연습' } },
      { level: 'C조', discipline: '복식' });
    eq(anPlan.doublesRotation.level, 'plan', 'analyze 가 draft.pro 훈련계획 키워드를 읽는다');
    eq(anPlan.doublesRotation.tier, 'mid', '급수 유지');
    var plainWeak = AI.doublesRotationGuide(guideEntry({ weakness: ['서브'] }), { level: 'C조', discipline: '복식' });
    eq(plainWeak.level, 'base', '단순 서브 약점만으로는 base');
  });

  test('복식 로테이션: 급수 3분기 × 단식/복식 분기(세트·드릴·문구)', function () {
    var lowD = AI.doublesRotationGuide(guideEntry({ note: '복식 로테이션 연습' }), { level: '초심', discipline: '복식' });
    eq(lowD.tier, 'low', '초심 = low');
    eq(lowD.tierLabel, '초심·D조', '초심 라벨');
    eq(lowD.mode, 'doubles', '복식 = doubles');
    eq(lowD.minutes, 10, '복식 10분');
    eq(lowD.drills.length, 2, '초심·D조 드릴 2개');
    eq(lowD.drills[0].sets, '6구 × 2세트', '초심·D조 복식 6구 × 2세트');
    var lowDtxt = lowD.cue.join(' ') + ' ' + lowD.line + ' ' + lowD.drills.map(function (x) { return x.name + ' ' + x.how; }).join(' ');
    includes(lowDtxt, '전·후위', '초심 전·후위');
    includes(lowDtxt, '좌·우', '초심 좌·우');
    includes(lowDtxt, '네트 앞(전위)', '초심 전위');
    includes(lowDtxt, '뒤 중앙(후위)', '초심 후위');
    var lowS = AI.doublesRotationGuide(guideEntry({ note: '사이드바이사이드가 안 돼요' }), { level: 'D조', discipline: '단식' });
    eq(lowS.tier, 'low', 'D조 = low');
    eq(lowS.mode, 'singles', '단식 = singles');
    eq(lowS.minutes, 8, '단식 8분');
    eq(lowS.drills.length, 2, '단식 초심 드릴 2개');
    eq(lowS.drills[0].sets, '6구 × 2세트', '초심·D조 단식 6구 × 2세트');
    var lowStxt = lowS.line + ' ' + lowS.cue.join(' ') + ' ' + lowS.drills.map(function (x) { return x.name + ' ' + x.how; }).join(' ');
    includes(lowStxt, '네트 앞으로 들어갔다가', '단식 초심 앞뒤 전환');
    includes(lowStxt, '중앙 복귀', '단식 초심 중앙 복귀');

    var midD = AI.doublesRotationGuide(guideEntry({ note: '복식 로테이션 전환이 늦어요' }), { level: 'B조', discipline: '복식' });
    eq(midD.tier, 'mid', 'B조 = mid');
    eq(midD.tierLabel, 'C조·B조', 'C조·B조 라벨');
    eq(midD.drills.length, 3, '중급 복식 드릴 3개');
    eq(midD.drills[0].sets, '10구 × 3세트', 'C조·B조 복식 10구 × 3세트');
    var midDtxt = midD.line + ' ' + midD.reason + ' ' + midD.cue.join(' ') + ' ' + midD.drills.map(function (x) { return x.name + ' ' + x.how; }).join(' ');
    includes(midDtxt, '하향 샷(스매시·드롭)', '하향 샷');
    includes(midDtxt, '상향 샷(리프트·클리어)', '상향 샷');
    includes(midDtxt, '전·후위 공격 대형', '전·후위 공격 대형');
    includes(midDtxt, '좌·우 수비 대형', '좌·우 수비 대형');
    includes(midDtxt, '사이드바이사이드', '사이드바이사이드');
    includes(midDtxt, '직선 이동 경로', '직선 이동 경로');
    includes(midDtxt, '직선으로 가로지릅니다', '직선 전환 드릴');
    var midS = AI.doublesRotationGuide(guideEntry({ note: '전위 후위 전환이 안 돼요' }), { level: 'C조', discipline: '단식' });
    eq(midS.mode, 'singles', 'C조 단식 = singles');
    eq(midS.minutes, 8, '단식 8분');
    eq(midS.drills[0].sets, '8구 × 3세트', 'C조·B조 단식 8구 × 3세트');
    includes(midS.drills.map(function (x) { return x.name + ' ' + x.how; }).join(' '), '네트 앞으로 들어가 상대 리시브를 압박', '단식 중급 네트 앞 압박');

    var highD = AI.doublesRotationGuide(guideEntry({ note: '공수 전환이 느려요' }), { level: 'A조', discipline: '복식' });
    eq(highD.tier, 'high', 'A조 = high');
    eq(highD.tierLabel, 'A조~자강·선수부', '고급 라벨');
    eq(highD.drills[0].sets, '12구 × 3세트', 'A조~선수부 복식 12구 × 3세트');
    var highDtxt = highD.line + ' ' + highD.reason + ' ' + highD.cue.join(' ') + ' ' + highD.drills.map(function (x) { return x.name + ' ' + x.how; }).join(' ');
    includes(highDtxt, '54~90°', '공격 상대각 54~90°');
    includes(highDtxt, '0~18°', '수비 상대각 0~18°');
    includes(highDtxt, '팀원 상대각', '팀원 상대각');
    includes(highDtxt, '수직 샷 방향', '수직 샷 방향');
    includes(highDtxt, '하향→공격 대형', '하향→공격 대형');
    includes(highDtxt, '상향→수비 리셋', '상향→수비 리셋');
    includes(highDtxt, '숏 서브', '숏 서브');
    includes(highDtxt, '기습 롱 서브', '기습 롱 서브');
    includes(highDtxt, '직선', '직선 이동');
    var highS = AI.doublesRotationGuide(guideEntry({ weakness: ['사이드바이사이드'] }), { level: '선수부', discipline: '단식' });
    eq(highS.tier, 'high', '선수부 = high');
    eq(highS.drills[0].sets, '12구 × 3세트', 'A조~선수부 단식 12구 × 3세트');
    eq(AI.doublesRotationGuide(guideEntry({}), { level: '자강', discipline: '복식' }).tier, 'high', '자강 = high');
    eq(AI.doublesRotationGuide(guideEntry({}), { level: 'C조', discipline: '혼합복식' }).mode, 'doubles', '혼합복식 = doubles');
    eq(AI.doublesRotationGuide(guideEntry({}), { level: 'C조', discipline: 'doubles' }).mode, 'doubles', '영문 doubles');
    eq(AI.doublesRotationGuide(guideEntry({}), { level: 'C조', discipline: 'singles' }).mode, 'singles', '영문 singles');
    eq(AI.doublesRotationGuide(guideEntry({}), { level: 'C조', discipline: '' }).mode, 'doubles', '종목 없음 = 복식 기준');
  });

  test('복식 로테이션: 컨디션 4 이하·무릎·발목·아킬레스건·발바닥·허리 통증이면 제자리 대형 확인 60% 가드', function () {
    var c4 = AI.doublesRotationGuide(guideEntry({ note: '복식 로테이션', cond: 4 }), { level: 'C조', discipline: '복식' });
    eq(c4.guarded, true, '컨디션 4 = 가드');
    eq(c4.drills.length, 1, '가드 드릴 1개');
    includes(c4.drills[0].name, '제자리 대형 확인', '제자리 대형 확인');
    includes(c4.drills[0].name, '강도 60%', '강도 60%');
    eq(c4.minutes, 6, '복식 가드 6분');
    eq(c4.drills[0].sets, '4구 × 1세트', 'mid 가드 4구 × 1세트');
    includes(c4.guardLine, '컨디션 4', '가드 줄에 컨디션');
    includes(c4.guardLine, '깊은 스플릿 스텝', '깊은 스플릿 스텝 제한');
    includes(c4.guardLine, '제자리 대형 확인', '제자리 대형 확인');
    includes(c4.guardLine, '60%', '가드 줄 60%');
    includes(c4.advice, '제자리 대형 확인', '오늘 이렇게 가드 안내');
    includes(c4.brief, '강도 60%', '요약에 강도 60%');
    includes(c4.line, '제자리에서 전·후위 ↔ 좌·우 대형만', '가드 본문 줄');
    excludes(c4.line, '10구 × 3세트', '가드 본문에 원래 세트 수 없음');
    ['무릎', '발목', '아킬레스건', '발바닥', '허리'].forEach(function (p) {
      var g = AI.doublesRotationGuide(guideEntry({ note: '복식 로테이션', pain: [p] }), { level: 'C조', discipline: '단식' });
      eq(g.guarded, true, p + ' 통증 = 가드');
      includes(g.guardLine, p, p + ' 가드 줄');
      eq(g.minutes, 5, p + ' 단식 가드 5분');
      includes(g.drills[0].name, '제자리 대형 확인', p + ' 가드 드릴');
      includes(g.cue.join(' '), p, p + ' 코치 포인트 가드');
    });
    var memoPain = AI.doublesRotationGuide(guideEntry({ note: '복식 로테이션 · 무릎이 아파요' }), { level: 'C조', discipline: '복식' });
    eq(memoPain.guarded, true, '메모 무릎 통증도 가드');
    eq(AI.doublesRotationGuide(guideEntry({ note: '복식 로테이션', cond: 4 }), { level: '초심', discipline: '복식' }).drills[0].sets, '4구 × 1세트', 'low 가드 4구 × 1세트');
    eq(AI.doublesRotationGuide(guideEntry({ note: '복식 로테이션', cond: 4 }), { level: '선수부', discipline: '복식' }).drills[0].sets, '6구 × 1세트', 'high 가드 6구 × 1세트');
    var notGuard = AI.doublesRotationGuide(guideEntry({ note: '복식 로테이션', cond: 5, pain: [] }), { level: 'C조', discipline: '복식' });
    eq(notGuard.guarded, false, '컨디션 5·통증 없음은 가드 아님');
    eq(notGuard.drills.length, 3, '가드 아닐 때 드릴 3개');
    var otherPain = AI.doublesRotationGuide(guideEntry({ note: '복식 로테이션', pain: ['손목'] }), { level: 'C조', discipline: '복식' });
    eq(otherPain.guarded, false, '무릎·발목·아킬레스건·발바닥·허리가 아닌 통증은 가드 아님');
  });

  test('복식 로테이션: 근거에 DOI 4편·arXiv 1편과 수치가 적혀 있다', function () {
    ['10.1155/2022/6422442', '10.17509/jpjo.v9i2.71968', '10.48550/arxiv.2610.14016',
      '10.1088/1742-6596/1744/3/032248'].forEach(function (d) {
      includes(AI.DOUBLES_ROTATION_SHIFT.source, d, 'DOI ' + d);
    });
    includes(AI.DOUBLES_ROTATION_SHIFT.source, 'arXiv:2610.14016', 'arXiv:2610.14016');
    includes(AI.DOUBLES_ROTATION_SHIFT.source, 'Xie', 'Xie');
    includes(AI.DOUBLES_ROTATION_SHIFT.source, 'Kusnaedi', 'Kusnaedi');
    includes(AI.DOUBLES_ROTATION_SHIFT.source, 'Jhang', 'Jhang');
    includes(AI.DOUBLES_ROTATION_SHIFT.source, 'Lei', 'Lei');
    var st = AI.DOUBLES_ROTATION_SHIFT_STATS;
    eq(st.minutesSingles, 8, '단식 8분');
    eq(st.minutesDoubles, 10, '복식 10분');
    eq(st.guardMinutesSingles, 5, '단식 가드 5분');
    eq(st.guardMinutesDoubles, 6, '복식 가드 6분');
    eq(st.condGuardMax, 4, '컨디션 가드 4');
    eq(st.guardSpeedPct, 60, '가드 60%');
    eq(st.traAttackMin, 54, '공격 상대각 최소 54');
    eq(st.traAttackMax, 90, '공격 상대각 최대 90');
    eq(st.traDefenseMin, 0, '수비 상대각 최소 0');
    eq(st.traDefenseMax, 18, '수비 상대각 최대 18');
    eq(st.finalsMatches, 10, '결승 10경기');
    eq(st.doiCount, 4, 'DOI 4편');
    eq(st.arxivCount, 1, 'arXiv 1편');
    eq(st.tiers, 3, '급수 3단계');
    eq(st.disciplines, 2, '단식/복식 2');
    var g = AI.doublesRotationGuide(guideEntry({ note: '복식 로테이션' }), { level: 'C조', discipline: '복식' });
    includes(g.reason, '슈퍼시리즈 결승 10경기', '본문 결승 10경기');
    includes(g.reason, '전위(네트)', '본문 전위(네트)');
    includes(g.reason, '후위(공격)', '본문 후위(공격)');
    includes(g.reason, '직선 이동 경로', '본문 직선 이동 경로');
    includes(g.reason, '54~90°', '본문 54~90°');
    includes(g.reason, '0~18°', '본문 0~18°');
    includes(g.reason, '수직 샷 방향', '본문 수직 샷 방향');
    includes(g.reason, '하향 샷→공격 대형', '본문 하향→공격');
    includes(g.reason, '상향 샷→수비 리셋', '본문 상향→수비');
    includes(g.reason, '숏 서브', '본문 숏 서브');
    includes(g.reason, '기습 롱 서브', '본문 기습 롱 서브');
    includes(g.sourceShort, '참고 논문', '참고 논문 한 줄');
    includes(g.sourceShort, 'Xie 2022', 'Xie 2022 표기');
    includes(g.sourceShort, 'Kusnaedi 2024', 'Kusnaedi 2024 표기');
    includes(g.sourceShort, 'Jhang 2026', 'Jhang 2026 표기');
    includes(g.sourceShort, 'Lei & Yu 2021', 'Lei & Yu 2021 표기');
  });

  test('복식 로테이션: analyze 가 키워드·가드를 진단 줄과 회복 처방에 연결한다', function () {
    var anN = analyze({ cond: 7, intensity: 5, minutes: 50, weakness: [], note: '복식 로테이션 연습', pain: [] },
      { discipline: '복식' });
    var rowN = anN.insights.filter(function (i) { return i.label === '복식 로테이션 · 공수 전환 & 전·후위 포지셔닝'; })[0];
    ok(!!rowN, '키워드 줄 서 있음: ' + anN.insights.map(function (i) { return i.label; }).join(' | '));
    eq(rowN && rowN.icon, 'gauge', '메모 줄 아이콘 gauge');
    includes(rowN ? rowN.detail : '', '복식 로테이션', '메모 줄 요약');
    ok(anN.insights.length <= 6, '여섯 줄 이하: ' + anN.insights.length);
    includes(anN.doublesRotation.rehabLine, '복식 로테이션', '회복 처방 한 줄');
    ok(anN.care.rehab.indexOf(anN.doublesRotation.rehabLine) >= 0, '회복 처방에 들어감');

    var anG = analyze({ cond: 4, intensity: 5, weakness: ['복식 로테이션'], note: '', pain: ['무릎'] },
      { discipline: '복식' });
    var rowG = anG.insights.filter(function (i) { return i.label === '복식 로테이션 · 공수 전환 & 전·후위 포지셔닝'; })[0];
    ok(!!rowG, '가드 줄 서 있음');
    eq(rowG && rowG.icon, 'alert', '가드 줄 아이콘 alert');
    ok(anG.insights.length <= 6, '가드도 여섯 줄 이하: ' + anG.insights.length);
  });

  /* =========================================================
   * 3. 직접 호출 · 순수성
   * ========================================================= */

  test('12-25 16시 직접 호출: 급수 문자열 하나·entry.discipline·순수성', function () {
    var n = AI.doublesRotationGuide({ weakness: ['복식 로테이션'], cond: 7 }, 'A조');
    eq(n.tier, 'high', '급수 문자열 하나도 받는다');
    eq(n.mode, 'doubles', '종목 없으면 복식');
    var byEntry = AI.doublesRotationGuide({ weakness: ['복식 로테이션'], cond: 7, discipline: '단식' }, { level: 'C조' });
    eq(byEntry.mode, 'singles', 'entry.discipline 으로도 단식 분기');
    var e = AI.plantarFasciaGuide({ note: '발바닥이 아파요' }, 'C조');
    eq(e.level, 'pain', '족저근막 급수 문자열 하나도 받는다');
    var eStr = AI.plantarFasciaGuide({ note: '족저근막 루틴' }, '초심');
    eq(eStr.level, 'detail', '족저근막 문자열 프로필 detail');
    eq(eStr.tier, 'low', '족저근막 문자열 프로필 tier');

    var entry = { weakness: ['복식', '발바닥'], note: '발바닥이 아파요 복식 로테이션', done: ['풋워크'], cond: 4, intensity: 7,
      pain: ['발바닥', '무릎'], todayPains: ['발바닥', '무릎'], plan: '발바닥 단족근 10분', discipline: '복식' };
    var profile = { level: 'C조', discipline: '복식' };
    var snapshot = JSON.stringify(entry) + JSON.stringify(profile);
    var p1 = AI.plantarFasciaGuide(entry, profile), p2 = AI.plantarFasciaGuide(entry, profile);
    var d1 = AI.doublesRotationGuide(entry, profile), d2 = AI.doublesRotationGuide(entry, profile);
    eq(JSON.stringify(entry) + JSON.stringify(profile), snapshot, '입력 그대로');
    eq(JSON.stringify(p1), JSON.stringify(p2), '족저근막 같은 결과');
    eq(JSON.stringify(d1), JSON.stringify(d2), '복식 로테이션 같은 결과');
  });

  /* =========================================================
   * 4. 화면 — 두 카드가 드롭샷 위장 뒤에 기본 접힘으로 서고, 제목 숫자와 실제 카드 수가 같다
   * ========================================================= */

  test('12-25 16시 화면: 두 카드가 드롭샷 위장 뒤에 기본 접힘으로 서고, 카드 수 제목과 맞다', function () {
    var draft = { cond: 7, intensity: 5, minutes: 60, weakness: ['드라이브'], done: [], pain: [], note: '' };
    var an = analyze(draft, { level: 'C조', discipline: '복식' });
    ok(an.plantarFascia.on && an.plantarFascia.level === 'prevent', '족저근막 prevent');
    ok(an.doublesRotation.on && an.doublesRotation.level === 'base', '복식 로테이션 base');
    var html = BM.views.log.render(logState(an, draft, { level: 'C조', discipline: '복식' }));
    var dsAt = html.indexOf('data-drop-shot-disguise=');
    var pfAt = html.indexOf('data-plantar-fascia=');
    var drAt = html.indexOf('data-doubles-rotation=');
    ok(dsAt >= 0 && pfAt > dsAt, '족저근막 카드는 드롭샷 위장 뒤');
    ok(drAt > pfAt, '복식 로테이션 카드는 족저근막 뒤');
    includes(html, 'data-fold="plantar-fascia"', '족저근막 접기');
    includes(html, 'data-fold="doubles-rotation"', '복식 로테이션 접기');
    includes(html, 'data-plantar-fascia="prevent"', '족저근막 prevent 속성');
    includes(html, 'data-plantar-fascia-tier="mid"', '족저근막 급수 속성');
    includes(html, 'data-doubles-rotation="base"', '복식 로테이션 base 속성');
    includes(html, 'data-doubles-rotation-mode="doubles"', '복식 로테이션 종목 속성');
    includes(html, 'data-doubles-rotation-tier="mid"', '복식 로테이션 급수 속성');
    includes(html, '4단계 예방 루틴', '족저근막 접기 요약');
    includes(html, '약 10분 · C~B조 · 단계 4개', '족저근막 접기 요약 상세');
    includes(html, '복식 로테이션 · 공수 전환 기본', '복식 로테이션 접기 요약');
    includes(html, 'C조·B조 · 복식 · 드릴 3개', '복식 로테이션 접기 요약 급수·종목·드릴');
    ok(!/<details class="fold fold--smash" data-fold="plantar-fascia" open>/.test(html), '족저근막은 기본 접힘');
    ok(!/<details class="fold fold--smash" data-fold="doubles-rotation" open>/.test(html), '복식 로테이션은 기본 접힘');
    includes(html, '서서 발 아치 들기 8초 × 10회 × 3세트', '족저근막 예방 2단계가 화면에');
    includes(html, '54~90°', '복식 로테이션 근거가 화면에');
    includes(html, '전위(네트)', '복식 로테이션 본문이 화면에');
    ok(html.indexOf('undefined') < 0, 'undefined 없음');
    ok(html.indexOf('NaN') < 0, 'NaN 없음');
    var sum = detailSummary(html);
    var m = sum.match(/동작·드릴 (\d+)/);
    ok(m, '제목에 동작·드릴 수: ' + sum);
    eq(Number(m[1]), cardCount(html), '제목 숫자 = 실제 카드 수');
  });

  test('12-25 16시 화면: 급수·종목·가드·단계에 따라 카드 본문이 갈린다', function () {
    var d1 = { cond: 7, intensity: 5, weakness: [], note: '복식 로테이션 연습', pain: [] };
    var an1 = analyze(d1, { level: '초심', discipline: '복식' });
    var html1 = BM.views.log.render(logState(an1, d1, { level: '초심', discipline: '복식' }));
    includes(html1, 'data-doubles-rotation="note"', '복식 로테이션 note 속성');
    includes(html1, '초심·D조', '초심·D조 급수 라벨');
    includes(html1, '6구 × 2세트', '초심·D조 복식 6구 × 2세트');
    includes(html1, 'data-plantar-fascia="prevent"', '족저근막 prevent 유지');
    ok(!/<details class="fold fold--smash" data-fold="doubles-rotation" open>/.test(html1), '복식 로테이션 카드 기본 접힘');

    var d2 = { cond: 4, intensity: 5, weakness: [], note: '복식 로테이션', pain: ['무릎'] };
    var an2 = analyze(d2, { level: '선수부', discipline: '단식' });
    var html2 = BM.views.log.render(logState(an2, d2, { level: '선수부', discipline: '단식' }));
    includes(html2, 'data-doubles-rotation-guard="on"', '복식 로테이션 가드 속성');
    includes(html2, 'data-doubles-rotation-mode="singles"', '단식 속성');
    includes(html2, 'data-plantar-fascia-guard="on"', '컨디션 4 족저근막 가드 속성');
    var text2 = plain(html2);
    includes(text2, '가드 — 제자리 대형 확인 60%', '가드 접기 요약');
    includes(text2, '제자리 대형 확인', '가드 드릴');
    includes(text2, '강도 60%', '가드 강도');
    includes(text2, '깊은 스플릿 스텝', '깊은 스플릿 스텝 제한');
    includes(text2, '무릎 통증', '무릎 통증 가드 줄');
    includes(text2, '가드 — 가벼운 단족근·스트레칭', '족저근막 가드 접기 요약');

    var d3 = { cond: 7, intensity: 5, weakness: [], note: '발바닥 아치가 무너져요', pain: [] };
    var an3 = analyze(d3, { level: 'C조', discipline: '복식' });
    var html3 = BM.views.log.render(logState(an3, d3, { level: 'C조', discipline: '복식' }));
    includes(html3, 'data-plantar-fascia="detail"', '족저근막 detail 속성');
    var text3 = plain(html3);
    includes(text3, '상세 안내', '족저근막 상세 접기 요약');
    includes(text3, '상세 루틴', '족저근막 상세 루틴 제목');
    includes(text3, '한 발 단족근 5초 × 8회', '족저근막 상세 2단계');
    includes(text3, '발바닥 45초 × 2회', '족저근막 상세 4단계');

    var d4 = { cond: 7, intensity: 5, weakness: [], note: '발바닥이 아파요', pain: [] };
    var an4 = analyze(d4, { level: 'C조', discipline: '복식' });
    var html4 = BM.views.log.render(logState(an4, d4, { level: 'C조', discipline: '복식' }));
    includes(html4, 'data-plantar-fascia="pain"', '족저근막 pain 속성');
    includes(html4, 'data-plantar-fascia-guard="on"', '족저근막 pain 가드 속성');
    var text4 = plain(html4);
    includes(text4, '통증 — 가벼운 단족근·마사지볼', '족저근막 pain 접기 요약');
    includes(text4, '점프 스매시', '족저근막 pain 점프 스매시 제외');
    includes(text4, '연속 스플릿 스텝', '족저근막 pain 연속 스플릿 스텝 제외');

    var d5 = { cond: 7, intensity: 5, weakness: [], note: '발바닥이 붓고 욱신거려요', pain: [] };
    var an5 = analyze(d5, { level: 'C조', discipline: '복식' });
    var html5 = BM.views.log.render(logState(an5, d5, { level: 'C조', discipline: '복식' }));
    includes(html5, 'data-plantar-fascia="acute"', '족저근막 acute 속성');
    includes(html5, 'data-plantar-fascia-guard="on"', '족저근막 acute 가드 속성');
    var text5 = plain(html5);
    includes(text5, '급성 족저근막 보호', '족저근막 acute 접기 요약');
    includes(text5, '오늘 훈련 중단', '족저근막 acute 중단');
    includes(text5, '정형외과 진료', '족저근막 acute 진료');
    includes(text5, '냉찜질', '족저근막 acute 냉찜질');
    includes(text5, '2주 이상 아침 첫발 통증', '족저근막 acute 레드 플래그');

    var d6 = { cond: 7, intensity: 5, weakness: [], note: '공수 전환이 느려요', pain: [] };
    var an6 = analyze(d6, { level: '선수부', discipline: '복식' });
    var html6 = BM.views.log.render(logState(an6, d6, { level: '선수부', discipline: '복식' }));
    includes(html6, 'data-doubles-rotation="note"', '복식 로테이션 note 속성(선수부)');
    includes(html6, '12구 × 3세트', '선수부 12구 × 3세트');
    includes(plain(html6), '팀원 상대각', '선수부 팀원 상대각');
  });

  /* =========================================================
   * 5. 근거 · 안전 · 보존
   * ========================================================= */

  test('12-25 16시 안전: 새 카드 문구·근거에 실존 선수 이름과 시트 ID가 없다', function () {
    if (!hasNode) return;
    var names = ['김원호', '안세영', '서승재', '박주봉', '김동문', '나경민', '조환비'];
    names = names.concat([['리총', '웨이'].join(''), ['린', '단'].join(''), ['천', '롱'].join('')]);
    var src = readRoot('js/ai.js');
    var at = src.indexOf('발바닥·족저근막 보호 & 발 아치·내재근 강화 — 급수 3단계 (bm-v1.228.0)');
    var end = src.indexOf('점프 착지 발 각도 — 아킬레스건 부하', at);
    ok(at > 0 && end > at, '새 두 구간 찾음');
    var block = src.slice(at, end);
    names.forEach(function (n) { excludes(block, n, '새 근거에 ' + n + ' 없음'); });
    excludes(block, '1sqxAM6esk', '시트 ID 없음');
    includes(block, 'PLANTAR_FASCIA_LOAD', '구간이 맞다(족저근막)');
    includes(block, 'DOUBLES_ROTATION_SHIFT', '구간이 맞다(복식 로테이션)');
    var view = readRoot('js/views/log.js');
    var vAt = view.indexOf('function plantarFasciaBlock(');
    var vEnd = view.indexOf('function girdBlock(', vAt);
    ok(vAt > 0 && vEnd > vAt, '카드 화면 구간 찾음');
    var vBlock = view.slice(vAt, vEnd);
    names.forEach(function (n) { excludes(vBlock, n, '카드 화면에 ' + n + ' 없음'); });
    includes(vBlock, 'data-plantar-fascia', '족저근막 카드');
    includes(vBlock, 'data-doubles-rotation', '복식 로테이션 카드');
    includes(vBlock, '.map(function', '단계·드릴은 map 으로 그린다');
    var draft = { cond: 4, intensity: 7, weakness: ['복식'], pain: ['발바닥'], note: '발바닥이 아파요 복식 로테이션', done: [] };
    var an = analyze(draft, { discipline: '복식' });
    var html = BM.views.log.render(logState(an, draft, { discipline: '복식' }));
    var text = plain(html);
    names.forEach(function (n) { excludes(text, n, '화면에 ' + n + ' 없음'); });
    ['DOI', 'p=', 'p<', 'SHAP', 'AUC', '기계학습', '머신러닝 정확도', '신경근', '원심성', '생체역학'].forEach(function (w) {
      excludes(text, w, '화면에 ' + w + ' 없음');
    });
    var srcText = AI.PLANTAR_FASCIA_LOAD.source + ' ' + AI.DOUBLES_ROTATION_SHIFT.source;
    excludes(srcText, '1sqxAM6esk', '출처에 시트 ID 없음');
  });

  test('12-25 16시 보존: 기존 AI 카드와 bm-v1.227.0 소리 상향·109품목 기능은 그대로다', function () {
    if (!hasNode) return;
    var draft = { cond: 6, intensity: 6, minutes: 60, weakness: ['헤어핀', '드라이브', '서브'], pain: [], note: '' };
    var an = analyze(draft, { discipline: '복식' });
    ok(an.netGrip.on, '네트 그립 그대로');
    ok(an.driveBackhand.on, '드라이브·백핸드 그대로');
    eq(an.wristTfcc.level, 'prevent', '손목·TFCC는 prevent 기본 카드');
    eq(an.dropShotDisguise.level, 'base', '드롭샷 위장은 base 기본 카드');
    eq(an.plantarFascia.level, 'prevent', '족저근막은 prevent 기본 카드');
    eq(an.doublesRotation.level, 'base', '복식 로테이션은 base 기본 카드');
    var html = BM.views.log.render(logState(an, draft, { discipline: '복식' }));
    includes(html, 'data-wrist-tfcc="prevent"', '손목·TFCC 기본 카드');
    includes(html, 'data-drop-shot-disguise="base"', '드롭샷 위장 기본 카드');
    includes(html, 'data-plantar-fascia="prevent"', '족저근막 기본 카드');
    includes(html, 'data-doubles-rotation="base"', '복식 로테이션 기본 카드');
    includes(readRoot('js/smashsound.js'), 'VOLUME = 0.72', 'bm-v1.227.0 스매시 효과음 VOLUME 0.72 보존');
    includes(readRoot('app.js'), '0.22', 'bm-v1.227.0 알림 삑 gain 0.22 보존');
    var RC = BM.racketcustom;
    var parts = 0;
    Object.keys(RC.PARTS).forEach(function (s) { parts += RC.itemsOf(s).length; });
    eq(parts + Object.keys(RC.BODIES).length, 109, '전체 109품목 보존');
    includes(readRoot('supabase/heart-rpc-v1.229-all.sql'), '109품목', '서버 가격표 109품목 보존');
    includes(readRoot('styles.css'), '/* bm-v1.218.0 (Day 34)', 'Day 34 대비 보정 주석 보존');
    includes(readRoot('styles.css'), '.planbox__src { font-size: 10px; line-height: 1.4; color: var(--muted); opacity: 1; }', 'Day 34 .planbox__src 흐림 .72 → 4.5:1 이상');
    includes(readRoot('js/wallpaper.js'), '1WQqBbuqXJgx0qMvyavTSp_GTlhUBXISL', '통합 앱 vc216 링크 보존');
  });

  /* =========================================================
   * 6. 실브라우저 점검 스크립트 · 버전
   * ========================================================= */

  test('12-25 16시 실브라우저 점검: verify-v1228.py 가 두 카드·320·390·대비·CSP·캡처를 담는다', function () {
    if (!hasNode) return;
    ok(exists('test/verify-v1228.py'), '스크립트 있음');
    var py = readRoot('test/verify-v1228.py');
    includes(py, '(390, 844)', '390×844');
    includes(py, '(320, 568)', '320×568');
    includes(py, 'def overlap', '겹침 계산');
    includes(py, 'def overflow', '가로 넘침 계산');
    includes(py, 'data-plantar-fascia', '족저근막 카드');
    includes(py, 'data-doubles-rotation', '복식 로테이션 카드');
    includes(py, 'SAMPLES', '시나리오 묶음');
    includes(py, 'save-log', '기존 핵심 버튼(일지 저장)');
    includes(py, 'data-tab=', '기존 핵심 버튼(탭 이동)');
    includes(py, 'securitypolicyviolation', 'CSP 위반 감시');
    includes(py, 'plantar-open', '족저근막 카드 펼침 캡처');
    includes(py, 'doubles-open', '복식 로테이션 카드 펼침 캡처');
    includes(py, 'live-1225-228', '라이브 캡처 접두어');
    includes(py, 'nocache=228', '라이브 캐시 키');
    includes(py, 'th_night', '다크 테마 대비 측정');
    includes(py, 'ratio', '대비 비율 계산');
  });

  test('v1.230.0 버전: sw · app · push · 3D REV · 스타일 캐시 · TWA · README · 테스트 목록', function () {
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
    eq(twa.appVersionCode, 227, 'TWA 코드(224 + 1)');
    includes(readRoot('README.md'), 'bm-v1.230.0', 'README');
    includes(readRoot('test/run.js'), 'test/ux1225-1600.test.js', '테스트 목록');
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
