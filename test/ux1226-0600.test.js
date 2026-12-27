/* ============================================================
 * test/ux1226-0600.test.js — 2026-12-26 06:00 동호인 사용성 점검 3건 (로컬 미리보기 · 기준 bm-v1.230.0)
 *
 *   ① 메모 키워드 신규 AI 카드 상단 노출
 *      · 메모 '족저근막 발바닥 통증, 복식 로테이션이 헷갈렸음' → 발바닥·족저근막 보호(pain, guarded) ·
 *        복식 로테이션(note, guarded) 카드가 상단 요약 배지(진단 첫 3줄)에 서고,
 *        '자세히 보기' 동작·드릴 목록 맨 앞(오늘 통증 안전 카드 다음, 오늘 고른 약점 카드보다 앞)에 섭니다.
 *      · 지난 기록이 많아 진단이 길어져도 두 카드는 요약 배지를 지킵니다.
 *      · prevent·base 기본 카드(메모 없음)는 예전 자리(드롭샷 위장 뒤) 그대로입니다.
 *   ② 족저근막 가드 시 추천 드릴·저장된 처방 충돌 해소
 *      · 족저근막 가드(pain·acute·저컨디션 light)가 켜진 날은 '점프 스매시·깊은 런지·연속 스플릿 스텝'에
 *        부담이 큰 드릴(스매시 임팩트 반복·육각 풋워크·점프 …)을 빼고 마사지볼·가벼운 단족근·스트레칭으로 바꿉니다.
 *      · 저장된 처방(회복·웜업)에서도 '점프 착지 5회'·'점프 최고점 스매시'·'런지 워크'·'스플릿스텝 리듬'을 거르고
 *        '발바닥 준비'로 바꿉니다. "…제외·빼고·대신" 안내 문장은 남깁니다.
 *      · 가드가 아닌 detail·prevent 날은 예전 그대로입니다.
 *   ③ 일지 목록·상세 창 메모 표시
 *      · '최근 기록' 줄에 저장한 메모 한 줄 미리보기(.logrow__note)를 보여 줍니다.
 *      · '12월 26일 기록' 상세 창에도 메모(.logmemo)를 보여 줍니다.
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
  function plain(html) { return String(html || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' '); }

  var TODAY = U.ymd();
  var NOTE = '족저근막 발바닥 통증, 복식 로테이션이 헷갈렸음';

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
      me: { key: 'u_1226_me', nick: '나래', level: o.level || 'C조',
        discipline: o.discipline || '단식', theme: { theme: 'th_def' } },
      rows: [],
      data: { records: o.records || [], idx: {}, hearts: { balance: 0 } },
      drafts: { log: Object.assign({ date: TODAY, cond: 6, intensity: 6, minutes: 60,
        done: [], pain: [], weakness: [], note: '' }, draft || {}) },
      ui: { tab: 'log' },
      analysis: an, stats: {}
    };
  }
  /* 실제 점검 계정처럼 지난 기록이 쌓인 상태 */
  function historyRecords() {
    return [
      { id: 'h1', date: '2026-12-24', cond: 7, intensity: 6, minutes: 70, weakness: ['스매시', '풋워크'], pain: ['무릎'], done: ['풋워크'], note: '' },
      { id: 'h2', date: '2026-12-23', cond: 6, intensity: 7, minutes: 60, weakness: ['스매시', '헤어핀'], pain: ['무릎'], done: [], note: '' },
      { id: 'h3', date: '2026-12-22', cond: 6, intensity: 6, minutes: 60, weakness: ['풋워크', '스매시'], pain: [], done: [], note: '' }
    ];
  }
  function cardOrder(html) {
    return (html.match(/<div class="planbox mt8" data-(?:pause|smash-point|landing|pushoff|serve-return|deception|backhand|split-step|lunge|rotation|net-grip|drive-backhand|backhand-elbow|serve-third-shot|ankle-balance|drop-clear|knee-patellar|smash-defense|hip-groin|hamstring|serve-return-press|elbow-lateral|net-play-transition|wrist-tfcc|drop-shot-disguise|plantar-fascia|doubles-rotation|lumbar-core|gaze-anticipation)=/g) || [])
      .map(function (m) { return (m.match(/data-([a-z-]+)=/) || [])[1]; });
  }
  function metricStrip(html) {
    var m = html.match(/<div class="ai-metrics">([\s\S]*?)<\/div>/);
    return m ? plain(m[1]).trim() : '';
  }
  function detailSummary(html) {
    var at = html.indexOf('data-fold="ai-detail"');
    if (at < 0) return '';
    var m = html.slice(at, at + 2600).match(/<small>([\s\S]*?)<\/small>/);
    return m ? plain(m[1]) : '';
  }
  var BAN = ['점프', '스매시', '런지', '스플릿', '풋워크', '착지', '섀도', '사다리'];

  /* =========================================================
   * 0. 배선
   * ========================================================= */

  test('12-26 06시 배선: ai.js 가 족저근막 가드 정리 함수를 내보내고 화면·스타일이 메모를 그린다', function () {
    eq(typeof AI.plantarGuardActive, 'function', 'plantarGuardActive');
    eq(typeof AI.plantarGuardDrills, 'function', 'plantarGuardDrills');
    eq(typeof AI.plantarCareConflict, 'function', 'plantarCareConflict');
    ok(AI.PLANTAR_GUARD_LOAD && AI.PLANTAR_GUARD_LOAD.indexOf('점프') >= 0, 'PLANTAR_GUARD_LOAD');
    eq(AI.PLANTAR_SAFE_DRILLS.length, 3, '대체 드릴 3개');
    ok(AI.PLANTAR_SAFE_WARMUP && AI.PLANTAR_SAFE_WARMUP.length >= 1, '대체 웜업');
    if (!hasNode) return;
    var ai = readRoot('js/ai.js');
    includes(ai, 'function plantarGuardDrills(', 'analyze 가 쓰는 대체 드릴');
    includes(ai, 'var plantarGuard = plantarGuardActive(plantarFascia);', 'analyze 가 가드를 계산');
    includes(ai, 'noteGuardBoost[PLANTAR_FASCIA_LOAD.title]', '요약 배지 상단 보정(족저근막)');
    includes(ai, 'noteGuardBoost[DOUBLES_ROTATION_SHIFT.title]', '요약 배지 상단 보정(복식 로테이션)');
    var log = readRoot('js/views/log.js');
    includes(log, 'function noteGuardCard(c)', '목록 상단 카드 판정');
    includes(log, 'data-log-note', '최근 기록 메모 한 줄');
    includes(log, 'data-log-memo', '상세 창 메모');
    var css = readRoot('styles.css');
    includes(css, '.logrow__note', '메모 한 줄 스타일');
    includes(css, '.logmemo', '상세 메모 스타일');
    includes(css, 'text-overflow: ellipsis', '목록 메모는 말줄임');
    includes(readRoot('test/run.js'), 'test/ux1226-0600.test.js', '이 시험이 실행 목록에 있다');
  });

  /* =========================================================
   * ① 메모 키워드 신규 AI 카드 상단 노출
   * ========================================================= */

  test('12-26 06시 ① 메모 키워드 두 가드 카드가 상단 요약 배지(진단 첫 3줄)에 선다', function () {
    var an = analyze({ cond: 6, intensity: 6, minutes: 60, note: NOTE });
    eq(an.plantarFascia.level, 'pain', '족저근막 통증 가드');
    eq(an.plantarFascia.guarded, true, '족저근막 guarded');
    eq(an.doublesRotation.level, 'note', '복식 로테이션 메모 키워드');
    eq(an.doublesRotation.guarded, true, '복식 로테이션 guarded');
    var top3 = an.insights.slice(0, 3).map(function (i) { return i.label; });
    ok(top3.indexOf('발바닥·족저근막 보호 · 발 아치 & 내재근 강화') >= 0, '상단 요약 배지에 족저근막: ' + top3.join(' | '));
    ok(top3.indexOf('복식 로테이션 · 공수 전환 & 전·후위 포지셔닝') >= 0, '상단 요약 배지에 복식 로테이션: ' + top3.join(' | '));
    var html = BM.views.log.render(logState(an, { cond: 6, intensity: 6, minutes: 60, note: NOTE }));
    var strip = metricStrip(html);
    includes(strip, '발바닥·족저근막 보호', '배지에 족저근막');
    includes(strip, '복식 로테이션', '배지에 복식 로테이션');
  });

  test('12-26 06시 ① 두 카드가 동작·드릴 목록 맨 앞에 선다', function () {
    var an = analyze({ cond: 6, intensity: 6, minutes: 60, note: NOTE });
    var html = BM.views.log.render(logState(an, { cond: 6, intensity: 6, minutes: 60, note: NOTE }));
    var order = cardOrder(html);
    eq(order[0], 'plantar-fascia', '첫 카드는 족저근막: ' + order.slice(0, 5).join(', '));
    eq(order[1], 'doubles-rotation', '두 번째는 복식 로테이션: ' + order.slice(0, 5).join(', '));
    ok(order.indexOf('rotation') > 1, '복귀·로테이션은 두 카드 뒤');
    var sum = detailSummary(html);
    includes(sum, '족저근막', '요약에 족저근막');
    includes(sum, '복식 로테이션', '요약에 복식 로테이션');
  });

  test('12-26 06시 ① 지난 기록이 많아 진단이 길어져도 두 카드가 상단 요약 배지를 지킨다', function () {
    var an = analyze({ cond: 6, intensity: 6, minutes: 60, weakness: ['스매시', '풋워크'], note: NOTE },
      { records: historyRecords() });
    ok(an.insights.length <= 6, '진단은 여섯 줄 이하: ' + an.insights.length);
    var top3 = an.insights.slice(0, 3).map(function (i) { return i.label; });
    ok(top3.indexOf('발바닥·족저근막 보호 · 발 아치 & 내재근 강화') >= 0, '요약 배지에 족저근막: ' + top3.join(' | '));
    ok(top3.indexOf('복식 로테이션 · 공수 전환 & 전·후위 포지셔닝') >= 0, '요약 배지에 복식 로테이션: ' + top3.join(' | '));
    var html = BM.views.log.render(logState(an, { cond: 6, intensity: 6, minutes: 60, weakness: ['스매시', '풋워크'], note: NOTE }, { records: historyRecords() }));
    var order = cardOrder(html);
    eq(order[0], 'plantar-fascia', '목록 첫 카드 족저근막');
    eq(order[1], 'doubles-rotation', '목록 두 번째 복식 로테이션');
  });

  test('12-26 06시 ① 메모가 없으면(기본 prevent·base) 두 카드는 예전처럼 드롭샷 위장 뒤에 남는다', function () {
    var draft = { cond: 7, intensity: 5, minutes: 60, weakness: ['드라이브'], done: [], pain: [], note: '' };
    var an = analyze(draft);
    eq(an.plantarFascia.level, 'prevent', '족저근막 prevent');
    eq(an.doublesRotation.level, 'base', '복식 로테이션 base');
    var html = BM.views.log.render(logState(an, draft));
    var order = cardOrder(html);
    ok(order.indexOf('plantar-fascia') > order.indexOf('drop-shot-disguise'), '족저근막은 드롭샷 위장 뒤');
    ok(order.indexOf('doubles-rotation') > order.indexOf('plantar-fascia'), '복식 로테이션은 족저근막 뒤');
    eq(order[0] === 'plantar-fascia', false, '기본 카드는 맨 앞으로 오지 않는다');
    var top3 = an.insights.slice(0, 3).map(function (i) { return i.label; });
    eq(top3.indexOf('발바닥·족저근막 보호 · 발 아치 & 내재근 강화'), -1, '기본 카드는 진단 줄에 없음');
  });

  /* =========================================================
   * ② 족저근막 가드 시 추천 드릴·저장된 처방 충돌 해소
   * ========================================================= */

  test('12-26 06시 ② 족저근막 통증 가드 날 추천 드릴에서 점프·스매시·풋워크가 빠지고 대체 드릴이 들어간다', function () {
    var draft = { cond: 6, intensity: 6, minutes: 60, weakness: ['스매시', '풋워크'], note: NOTE };
    var an = analyze(draft, { records: historyRecords() });
    eq(an.plantarFascia.level, 'pain', '족저근막 pain');
    eq(an.drills.drills.length, 3, '추천 드릴은 3개');
    var names = an.drills.drills.map(function (d) { return d.name; });
    var joined = names.join(' ');
    ok(names.indexOf('스매시 임팩트 반복') < 0, '스매시 임팩트 반복 제외');
    ok(names.indexOf('육각 풋워크') < 0, '육각 풋워크 제외');
    BAN.forEach(function (w) { excludes(joined, w, '추천 드릴에 ' + w + ' 없음'); });
    ok(names.indexOf('마사지볼 이완 — 발바닥 30초 × 2회') >= 0, '마사지볼 대체 드릴');
    ok(names.indexOf('가벼운 단족근(Short Foot) — 앉아서 발 아치 들기') >= 0, '가벼운 단족근 대체 드릴');
    ok(an.drills.swapped.indexOf('스매시 임팩트 반복') >= 0, '바뀐 드릴 기록(스매시 임팩트 반복)');
    ok(an.drills.swapped.indexOf('육각 풋워크') >= 0, '바뀐 드릴 기록(육각 풋워크)');
    includes(an.drills.note, '족저근막 가드', '드릴 교체 안내 한 줄');
    includes(an.drills.note, '점프 스매시·깊은 런지·연속 스플릿 스텝', '안내에 금지 동작');
    var html = BM.views.log.render(logState(an, draft, { records: historyRecords() }));
    includes(html, 'data-drill-swap', '화면에 교체 안내');
    includes(html, '마사지볼 이완', '화면에 대체 드릴');
  });

  test('12-26 06시 ② 저장된 처방(회복·웜업)에서 점프 착지 5회·점프 최고점 스매시·런지 워크·스플릿 리듬을 거른다', function () {
    var draft = { cond: 6, intensity: 6, minutes: 60, weakness: ['스매시', '풋워크'], note: NOTE };
    var an = analyze(draft, { records: historyRecords() });
    var rehab = an.care.rehab.join(' | ');
    var warm = an.care.warmup.join(' | ');
    excludes(rehab, '점프 최고점 스매시', '회복 처방에서 점프 최고점 스매시 제외');
    excludes(rehab, '점프 착지 —', '회복 처방에서 점프 착지 드릴 제외');
    excludes(warm, '점프 착지 5회', '웜업에서 점프 착지 5회 제외');
    excludes(warm, '런지 워크', '웜업에서 런지 워크 제외');
    excludes(warm, '스플릿스텝 리듬', '웜업에서 스플릿스텝 리듬 제외');
    includes(warm, '발바닥 준비', '웜업에 발바닥 준비 대체 항목');
    includes(an.care.rehab.indexOf(an.plantarFascia.rehabLine) >= 0 ? '1' : '0', '1', '회복 처방에 족저근막 가드 줄');
    includes(an.care.rehab[0], '점프 스매시·깊은 런지·연속 스플릿 스텝 제외', '가드는 맨 앞에');
    ok(an.care.warmup.length >= 3, '웜업 3개 이상');
    /* 금지 동작을 '빼라'고 안내하는 문장은 남는다 */
    var draft4 = { cond: 4, intensity: 5, minutes: 50, weakness: ['스매시'], note: '발바닥 아치 무너짐' };
    var low = analyze(draft4, { records: historyRecords() });
    eq(low.plantarFascia.guarded, true, '컨디션 4 가드');
    ok(low.care.rehab.indexOf(low.plantarFascia.rehabLine) >= 0, '저컨디션 가드 줄 유지');
    ok(low.care.rehab.every(function (s) { return !/점프 착지 —|점프 최고점 스매시/.test(s); }), '저컨디션 날도 충돌 줄 없음');
    ok(low.drills.drills.every(function (d) { return !/점프|스매시|육각 풋워크|스플릿/.test(d.name); }), '저컨디션 날 드릴도 대체');
  });

  test('12-26 06시 ② 급성 족저근막 날도 가드가 켜지고, 가드가 아닌 detail 날은 예전 그대로다', function () {
    var acuteDraft = { cond: 7, intensity: 5, minutes: 50, weakness: ['스매시'], note: '발바닥이 붓고 욱신거려요' };
    var acute = analyze(acuteDraft);
    eq(acute.plantarFascia.level, 'acute', '급성');
    eq(AI.plantarGuardActive(acute.plantarFascia), true, '급성도 가드 활성');
    ok(acute.drills.drills.every(function (d) { return !/점프|스매시|육각 풋워크|스플릿/.test(d.name); }), '급성 날 드릴 대체');

    var detailDraft = { cond: 7, intensity: 6, minutes: 60, weakness: ['스매시'], note: '발바닥 스트레칭 루틴' };
    var detail = analyze(detailDraft, { records: historyRecords() });
    eq(detail.plantarFascia.level, 'detail', 'detail 단계');
    eq(AI.plantarGuardActive(detail.plantarFascia), false, 'detail 은 가드 아님');
    eq(detail.drills.note, '', '드릴 교체 없음');
    includes(detail.drills.drills.map(function (d) { return d.name; }).join(' '), '스매시 임팩트 반복', 'detail 날은 예전 드릴 그대로');
    includes(detail.care.warmup.join(' '), '점프 착지 5회', 'detail 날은 예전 웜업 그대로');
    eq(detail.care.rehab.some(function (s) { return /점프 최고점 스매시/.test(s); }), true, 'detail 날은 예전 처방 그대로');
  });

  test('12-26 06시 ② plantarCareConflict: 금지 동작 줄은 거르고 "제외·빼고·대신" 안내는 남긴다', function () {
    eq(AI.plantarCareConflict('점프 착지 — 라켓 반대발 발끝 70~80도 열고 1초 정지.'), true, '점프 착지 줄');
    eq(AI.plantarCareConflict('스매시 타점 점검 — 타점 잡기 10개 × 2 + 점프 최고점 스매시 8개 × 2.'), true, '점프 최고점 스매시 줄');
    eq(AI.plantarCareConflict('동적 스트레칭: 다리 앞뒤 흔들기, 런지 워크 10보, 발목 돌리기 10회씩'), true, '런지 워크 웜업');
    eq(AI.plantarCareConflict('스플릿스텝 리듬 20회 + 사이드 스텝 10m 왕복 2회'), true, '스플릿 리듬 웜업');
    eq(AI.plantarCareConflict('점프 착지 5회(무릎 부드럽게, 상체 살짝 앞으로) — 점프 많은 날은 필수'), true, '점프 착지 5회 웜업');
    eq(AI.plantarCareConflict('족저근막 통증 — 오늘은 점프 스매시·깊은 런지·연속 스플릿 스텝 제외, 마사지볼·가벼운 단족근만.'), false, '제외 안내는 남김');
    eq(AI.plantarCareConflict('오늘 후반은 연속 점프 스매시 대신 네트 앞 짧은 볼·낮은 스텝으로 바꾸기'), false, '대신 안내는 남김');
    eq(AI.plantarCareConflict('코트 전 5분, 코트 후 5분 — 스매시를 많이 친 날은 브레이크 한 세트만 더 하세요.'), false, '스매시 언급만 있는 줄은 남김');
    eq(AI.plantarCareConflict('훈련 후 10분은 정리 운동으로 마무리하기'), false, '일반 처방은 그대로');
  });

  /* =========================================================
   * ③ 일지 목록·상세 창 메모 표시
   * ========================================================= */

  function memoState(rec) {
    return {
      ready: true, mode: 'local',
      me: { key: 'u_1226_me', nick: '나래', level: 'C조', discipline: '단식', theme: { theme: 'th_def' } },
      rows: [], data: { records: [rec], idx: {}, hearts: { balance: 0 } },
      drafts: { log: { date: TODAY, cond: null, note: '' } }, ui: { tab: 'log' }, analysis: null, stats: {}
    };
  }
  function memoRec(text) {
    return { id: 'rec_1226_memo', type: '기록', date: TODAY, cond: 6, intensity: 6, minutes: 60,
      done: [], pain: [], weakness: [], text: text, prescription: null, drills: null, team: '' };
  }

  test('12-26 06시 ③ 최근 기록 줄에 저장한 메모 한 줄이 보인다', function () {
    var rec = memoRec(NOTE);
    var html = BM.views.log.render(memoState(rec));
    includes(html, 'data-log-note', '최근 기록 메모 줄');
    var m = html.match(/<p class="logrow__note" data-log-note[^>]*><span>메모<\/span> ([\s\S]*?)<\/p>/);
    ok(!!m, '메모 이름표와 한 줄');
    includes(m ? m[1] : '', '족저근막 발바닥 통증', '최근 기록에 메모 내용');
    includes(m ? m[1] : '', '복식 로테이션이 헷갈렸음', '최근 기록에 메모 끝까지');
    ok(html.indexOf('logrow__note') < html.indexOf('logrow__sub') || html.indexOf('logrow__sub') < 0, '제목 아래 메모 한 줄');
  });

  test('12-26 06시 ③ 상세 창(recordDetail)에도 저장한 메모가 보인다', function () {
    var detail = BM.views.log.recordDetail(memoRec(NOTE), memoState(memoRec(NOTE)));
    includes(detail, 'data-log-memo', '상세 창 메모 블록');
    var m = detail.match(/<div class="logmemo" data-log-memo><b>메모<\/b><p>([\s\S]*?)<\/p><\/div>/);
    ok(!!m, '메모 블록 모양');
    includes(m ? m[1] : '', NOTE, '상세 창에 메모 전문');
    includes(plain(detail), '컨디션', '기존 상세 항목 유지');
  });

  test('12-26 06시 ③ 메모가 없으면 목록·상세 창에 메모 줄이 없고, 목록은 한 줄로 접힌다', function () {
    var rec = memoRec('');
    var html = BM.views.log.render(memoState(rec));
    excludes(html, 'data-log-note', '메모 없으면 목록 메모 줄 없음');
    excludes(BM.views.log.recordDetail(rec, memoState(rec)), 'data-log-memo', '메모 없으면 상세 메모 블록 없음');
    var multi = memoRec('첫 줄 메모\n둘째 줄 메모');
    var html2 = BM.views.log.render(memoState(multi));
    var m = html2.match(/<p class="logrow__note" data-log-note[^>]*><span>메모<\/span> ([\s\S]*?)<\/p>/);
    ok(m && m[1].indexOf('\n') < 0, '목록 미리보기는 한 줄로 합침');
    includes(m ? m[1] : '', '첫 줄 메모 둘째 줄 메모', '합친 메모 내용');
    includes(readRoot('styles.css'), '.logrow__note {', '목록 메모 스타일');
    includes(readRoot('styles.css'), 'white-space: pre-wrap', '상세 메모는 줄바꿈 유지');
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
