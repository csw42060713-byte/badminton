/* ============================================================
 * test/v1162.test.js — bm-v1.162.0 AI 고도화 2건 (2026-12-09 저녁)
 *
 *   1) 리시브 첫발 0.18초 · 방향 먼저 읽기 (SERVE_RETURN / serveReturnGuide)
 *      · 근거 [ROB20] Roberts 2020 J Sports Med Phys Fitness (DOI 10.23736/s0022-4707.19.09540-9)
 *        실제 경기 리턴오브서브 10개씩 — 첫 발 개시 중앙값 숙련 184ms / 미숙련 322ms,
 *        첫 반응 정확도 숙련 9/10 · 미숙련 6/10
 *      · 근거 [DING24] Ding 2024 BMC Sports Sci Med Rehabil (DOI 10.1186/s13102-024-00963-w)
 *        정신적 피로에서 지각-인지 수행이 먼저 떨어짐 → 방향 미리 정하기·짧은 호흡 루틴
 *      · 발동: 서브·리시브·드라이브 약점 · 메모(리시브·서브·첫발·방향) · 최근 경기 2경기 이상 & 승률 50% 미만
 *      · 화면: '자세히 보기' 안 스플릿 스텝 카드 뒤(data-serve-return, 접힌 상세)
 *   2) 어깨 안쪽 회전(GIRD) & 감속 보호 (GIRD_DECEL / girdDecelGuide)
 *      · 근거 [GUER23] Guermont 2023 Phys Ther Sport (DOI 10.1016/j.ptsp.2023.04.002)
 *        엘리트 19명 38주 추적 — GIRD > 14°(OR 36.14) · FR240 < 0.69(OR 28.0)
 *      · 기존 ARM_RISK(팔꿈치·손목)·어깨 브레이크(오늘 3동작)와 겹치지 않게
 *        '각도 재기(2주마다) + 감속 힘 4주 순서 + 다시 재기'만 맡고, 같은 스트레칭은 '한 번만'
 *      · 화면: 관절 보호 체크 접기 안(data-gird) · 어깨 통증 날은 맨 위
 *   3) 버전(bm-v1.162.0 · styles v=20261209-6 · TWA 156) · 실존 선수 이름·비밀값 보호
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
      drafts: { log: draft || { date: U.ymd(), cond: 6, intensity: 7, minutes: 70, done: [], pain: [], weakness: [], note: '' } },
      ui: { tab: 'log', matchFilter: { level: '전체', region: '전체', discipline: '전체' } },
      analysis: an, queue: [], locks: {}, syncState: 'idle', syncError: null, lastSync: '',
      stats: { writes: 0, blocked: 0, failed: 0 }
    };
  }

  /* =========================================================
   * 1. 리시브 첫발 0.18초 — 근거 수치 · 단계 · 문장
   * ========================================================= */

  test('v1.162 리시브: 첫 발 0.18초 근거 수치가 한 곳에 모여 있다(숙련 184ms · 미숙련 322ms)', function () {
    var C = BM.ai.SERVE_RETURN;
    eq(C.skilledMs, 184, '숙련 첫 발 개시(중앙값)');
    eq(C.unskilledMs, 322, '미숙련 첫 발 개시(중앙값)');
    eq(C.targetMs, 180, '코칭 목표 0.18초');
    eq(C.trials, 10, '선수당 리시브 10개');
    eq(C.skilledHits, 9, '숙련 첫 반응 정확도 9/10');
    eq(C.unskilledHits, 6, '미숙련 6/10');
    eq(C.skilledN, 8, '숙련 8명');
    eq(C.unskilledN, 8, '미숙련 8명');
    eq(C.respPct, 7, '정신 피로 시 반응 약 7% 지연');
    includes(C.source, '10.23736/s0022-4707.19.09540-9', 'Roberts DOI');
    includes(C.source, '10.1186/s13102-024-00963-w', 'Ding DOI');
    includes(C.sourceShort, '참고 논문', '참고 논문 한 줄');
    eq(BM.ai.SERVE_RETURN_STATS.skilledMs, 184, 'stats 에도 같은 수치');
    eq(BM.ai.SERVE_RETURN_STATS.targetMs, 180, 'stats 목표');
  });

  test('v1.162 리시브: 서브·리시브 약점이면 켜지고 0.18초 첫 발을 코트 말로 처방한다', function () {
    var g = BM.ai.serveReturnGuide([], ['리시브'], { level: 'C조' });
    ok(g.on, '켜짐');
    eq(g.level, 'skill', '약점 단계');
    eq(g.title, '리시브 첫발 0.18초', '카드 제목');
    includes(g.reason, '리시브를 약점으로 골랐어요', '약점 문장');
    includes(g.reason, '0.18초', '목표 시간');
    ok(g.cue.length >= 4, '코치 포인트 4개 이상');
    includes(g.cue[0], '셔틀이 아니라 상대 라켓', '라켓을 본다');
    includes(g.cue[0], '0.18초', '첫 발 시간');
    includes(g.cue.join(' '), '방향이 반대로 와도 발을 바꿔 딛기', '역동작 전환');
    eq(g.drills.length, 1, '드릴 1개');
    includes(g.drills[0].name, '방향 먼저 읽기', 'C조 드릴');
    includes(g.drills[0].sets, '10개 × 3세트', 'C조 세트');
    includes(g.advice, '0.18초', '오늘 이렇게');
    includes(g.rehabLine, '0.18초', '회복 처방 한 줄');
    eq(g.minutes, 9, '약 9분');
  });

  test('v1.162 리시브: 서브·드라이브 약점·메모·경기 분석으로도 켜지고, 급수마다 드릴이 다르다', function () {
    eq(BM.ai.serveReturnGuide([], ['서브'], {}).level, 'skill', '서브 약점');
    var dr = BM.ai.serveReturnGuide([], ['드라이브'], { level: 'C조' });
    eq(dr.level, 'drive', '드라이브 단계');
    includes(dr.reason, '드라이브', '드라이브 문장');
    var no = BM.ai.serveReturnGuide([], ['스매시'], { level: 'C조' });
    eq(no.on, false, '스매시만으로는 안 켜짐');
    var note = BM.ai.serveReturnGuide([], [], { level: 'C조', note: '리시브가 자꾸 늦어요' });
    eq(note.level, 'note', '메모 단계');
    includes(note.reason, '리시브', '메모 낱말');
    var match = BM.ai.serveReturnGuide([], [], { level: 'C조', games: 3, rate: 33 });
    eq(match.level, 'match', '경기 분석 단계');
    includes(match.reason, '리시브', '경기 문장');
    eq(BM.ai.serveReturnGuide([], [], { games: 3, rate: 80 }).on, false, '이기는 중이면 안 켜짐');
    eq(BM.ai.serveReturnGuide([], [], { games: 1, rate: 0 }).on, false, '한 경기로는 안 켜짐');
    eq(BM.ai.serveReturnGuide(null, null, null).on, false, '인자 없이도 안전');
    /* 급수별 단계 */
    eq(BM.ai.serveTierOf('초심'), 'low', '초심 low');
    eq(BM.ai.serveTierOf('D조'), 'low', 'D조 low');
    eq(BM.ai.serveTierOf('C조'), 'mid', 'C조 mid');
    eq(BM.ai.serveTierOf('B조'), 'mid', 'B조 mid');
    eq(BM.ai.serveTierOf('A조'), 'high', 'A조 high');
    eq(BM.ai.serveTierOf('자강'), 'high', '자강 high');
    var low = BM.ai.serveReturnGuide([], ['리시브'], { level: '초심' });
    var high = BM.ai.serveReturnGuide([], ['리시브'], { level: '선수부' });
    includes(low.drills[0].sets, '8개 × 2세트', '초심 세트');
    includes(high.drills[0].name, '역동작 전환', '선수부 드릴');
    includes(high.drills[0].sets, '12개 × 3세트', '선수부 세트');
  });

  test('v1.162 리시브: 머리가 지친 날은 방향 미리 정하기·호흡 루틴이 붙는다', function () {
    var calm = BM.ai.serveReturnGuide([], ['리시브'], { level: 'C조', mental: false });
    var tired = BM.ai.serveReturnGuide([], ['리시브'], { level: 'C조', mental: true });
    eq(calm.cue.length, 4, '평소 코치 포인트 4개');
    eq(tired.cue.length, 5, '지친 날 한 줄 더');
    includes(tired.cue[4], '머리가 지친 날', '정신 피로 안내');
    includes(tired.cue[4], '60초', '짧은 호흡');
    includes(tired.advice, '방향을 미리 정해', '오늘 이렇게에도 한 줄');
    excludes(calm.advice, '머리가 지친 날은', '평소에는 없음');
  });

  test('v1.162 리시브: 본문은 코트 말투, 출처는 맨 아래 한 줄 — 논문 수치는 본문에 없다', function () {
    var g = BM.ai.serveReturnGuide([], ['리시브'], { level: 'B조', mental: true });
    var body = [g.reason, g.advice, g.brief, g.note, g.cue.join(' '), g.drills[0].how].join(' ');
    excludes(body, 'DOI', '본문에 DOI 없음');
    excludes(body, '184ms', '본문에 ms 수치 없음');
    excludes(body, '정확도 9', '본문에 논문 지표 없음');
    includes(g.source, '10.23736/s0022-4707.19.09540-9', 'Roberts DOI');
    includes(g.sourceShort, 'Roberts 2020', '참고 논문 한 줄');
    eq(JSON.stringify(g), JSON.stringify(BM.ai.serveReturnGuide([], ['리시브'], { level: 'B조', mental: true })), '순수 함수');
  });

  /* =========================================================
   * 2. 어깨 안쪽 회전(GIRD) & 감속 보호
   * ========================================================= */

  test('v1.162 어깨: GIRD 14° · 감속 비율 0.69 근거를 stats 에만 두고 카드는 코트 말로', function () {
    var C = BM.ai.GIRD_DECEL;
    eq(C.girdDeg, 14, 'GIRD 14도');
    eq(C.fr240, 0.69, 'FR240 0.69');
    eq(C.recheckWeeks, 2, '2주마다 재기');
    eq(C.stopPain, 3, '통증 3/10 중단');
    eq(C.weeks.length, 3, '4~6주 순서 3단계');
    var S = BM.ai.GIRD_DECEL_STATS;
    eq(S.girdDeg, 14, 'stats GIRD');
    eq(S.girdOR, 36.14, 'stats OR');
    eq(S.fr240, 0.69, 'stats FR240');
    eq(S.fr240OR, 28.0, 'stats FR240 OR');
    eq(S.followWeeks, 38, '38주 추적');
    eq(S.eliteInjuryPct, 42, '42% 부상');
    eq(S.recheckWeeks, 2, 'stats 재측정');
    includes(C.source, '10.1016/j.ptsp.2023.04.002', 'Guermont DOI');
    includes(C.sourceShort, 'Guermont 2023', '참고 논문 한 줄');
  });

  test('v1.162 어깨: 어깨 통증·메모·머리 위 샷 센 날에 켜지고 각도·감속·재측정 순서를 준다', function () {
    var g = BM.ai.girdDecelGuide(['어깨'], ['풋워크'], { level: 'C조', todayPains: ['어깨'] });
    ok(g.on, '켜짐');
    eq(g.level, 'pain', '오늘 고른 어깨');
    includes(g.reason, '오늘 어깨를 아픈 부위로 남겼어요', '오늘 통증 문장');
    eq(g.title, '어깨 안쪽 회전 & 감속 프로그램', '카드 제목');
    eq(g.items.length, 3, '세 항목');
    includes(g.items[0].name, '각도 재기', '① 각도 재기');
    includes(g.items[0].name, '2주마다', '재측정 주기');
    includes(g.items[1].name, '벽 감속', '② 감속 연습');
    includes(g.items[2].name, '옆으로 누워 뒤쪽 어깨 풀기', '③ 뒤쪽 풀기');
    eq(g.weeks.length, 3, '감속 순서 3단계');
    includes(g.weeks[0].dose, '3초', '1~2주 3초');
    includes(g.weeks[2].dose, '5초', '5~6주 5초');
    eq(g.measure.length, 3, '다시 재는 법 세 줄');
    includes(g.advice, '절반', '통증 날 강도');
    includes(g.rehabLine, '주 2회', '회복 처방');
    includes(g.stretchLine, '옆으로 누워', '스트레칭 처방');
    eq(g.minutes, 12, '약 12분');
  });

  test('v1.162 어깨: 기존 어깨 브레이크와 겹치지 않게 같은 스트레칭은 "한 번만"이라고 밝힌다', function () {
    var g = BM.ai.girdDecelGuide(['어깨'], [], { level: 'A조', todayPains: ['어깨'], brakeOn: true });
    includes(g.note, '어깨 브레이크', '어깨 브레이크를 가리킴');
    includes(g.note, '한 번만', '한 번만');
    includes(g.note, '천천히 내리는', '감속이 운동이라는 설명');
    /* ARM_RISK(팔꿈치·손목)와는 다른 부위 문제라 그 카드를 건드리지 않는다 */
    excludes(g.reason, '손목', '손목 이야기 없음');
    eq(BM.ai.girdDecelGuide(['팔꿈치'], ['풋워크'], { level: 'C조', intensity: 5 }).on, false, '팔꿈치만으로는 안 켜짐(ARM_RISK 담당)');
  });

  test('v1.162 어깨: 머리 위 샷을 센·긴 날에만 켜지고, 가벼운 날은 꺼진다', function () {
    var soft = BM.ai.girdDecelGuide([], ['스매시'], { level: 'C조', intensity: 5, minutes: 60 });
    eq(soft.on, false, '가벼운 날은 꺼짐');
    var hard = BM.ai.girdDecelGuide([], ['스매시'], { level: 'C조', intensity: 8, minutes: 60 });
    eq(hard.level, 'load', '강도 8 이상');
    includes(hard.reason, '머리 위로 치는 샷', '부하 문장');
    includes(hard.advice, '한 번이면 충분', '코트 뒤 한 번');
    var longDay = BM.ai.girdDecelGuide([], ['클리어'], { level: 'C조', intensity: 5, minutes: 90 });
    eq(longDay.on, true, '90분 이상도 켜짐');
    var note = BM.ai.girdDecelGuide([], [], { level: 'C조', note: '어깨가 묵직해요' });
    eq(note.level, 'note', '메모 단계');
    includes(note.reason, '묵직', '메모 낱말');
    var past = BM.ai.girdDecelGuide(['어깨'], [], { level: 'C조', todayPains: [], painLast: { '어깨': '2026-12-05' } });
    eq(past.level, 'past', '최근 일지 어깨');
    includes(past.reason, '최근 일지', '최근 일지 문장');
    eq(BM.ai.girdDecelGuide(null, null, null).on, false, '인자 없이도 안전');
    /* 급수별 도구·세트 */
    includes(BM.ai.girdDecelGuide(['어깨'], [], { level: '초심', todayPains: ['어깨'] }).items[1].name, '8회 × 2세트', '초심 세트');
    includes(BM.ai.girdDecelGuide(['어깨'], [], { level: '선수부', todayPains: ['어깨'] }).items[1].name, '12회 × 3세트', '선수부 세트');
    eq(JSON.stringify(note), JSON.stringify(BM.ai.girdDecelGuide([], [], { level: 'C조', note: '어깨가 묵직해요' })), '순수 함수');
  });

  /* =========================================================
   * 3. analyze() 배선 · AI 화면
   * ========================================================= */

  test('v1.162 분석: 리시브 약점 날은 리시브 카드가 켜지고 진단 앞쪽·회복 처방에 선다', function () {
    var an = analyze({ cond: 6, intensity: 6, minutes: 60, weakness: ['리시브'], pain: [], note: '' });
    ok(an.serveReturn && an.serveReturn.on, '분석 결과에 리시브 카드');
    eq(an.serveReturn.level, 'skill', '약점 단계');
    var labels = an.insights.map(function (i) { return i.label; });
    ok(labels.indexOf('리시브 첫발') >= 0, '진단에 한 줄: ' + labels.join(' | '));
    ok(an.insights.length <= 6, '진단 여섯 줄 안');
    ok(an.care.rehab.some(function (s) { return s.indexOf('0.18초') >= 0; }), '회복 처방 한 줄');
    /* 경기 흐름으로만 켜진 날은 진단을 밀어내지 않고 카드로만 */
    var m = analyze({ cond: 6, intensity: 6, minutes: 60, weakness: ['스매시'], pain: [], note: '' });
    eq(m.serveReturn.on, false, '조건 없는 날은 꺼짐');
    eq(m.insights.map(function (i) { return i.label; }).indexOf('리시브 첫발'), -1, '진단에도 없음');
  });

  test('v1.162 화면: 리시브 카드는 자세히 보기 안, 스플릿 스텝 카드 뒤에 접혀 있다', function () {
    /* 2026-12-11 18:00 점검 — 오늘 무릎 통증이면 리시브 첫발 같은 하체 드릴은 쉬어(카드가 서지 않음).
     *  이 테스트는 카드의 '자리'를 보는 것이므로 통증 없는 날로 확인합니다. */
    var an = analyze({ cond: 6, intensity: 6, minutes: 60, weakness: ['리시브', '풋워크'], pain: [], note: '' });
    var html = BM.views.log.render(logState(an, {
      date: U.ymd(), cond: 6, intensity: 6, minutes: 60, done: [], pain: [],
      weakness: ['리시브', '풋워크'], note: ''
    }));
    eq((html.match(/data-serve-return=/g) || []).length, 1, '카드 1장');
    includes(html, 'data-serve-return="skill"', '약점 단계');
    includes(html, 'data-fold="serve-return"', '코치 포인트 접기');
    includes(html, '리시브 첫발 0.18초', '카드 제목');
    var detailAt = html.indexOf('data-fold="ai-detail"');
    var cardAt = html.indexOf('data-serve-return=');
    var pushAt = html.indexOf('data-pushoff=');
    ok(detailAt >= 0 && cardAt > detailAt, '자세히 보기 안');
    ok(pushAt >= 0 && cardAt > pushAt, '스플릿 스텝 카드 뒤');
    includes(html, '라켓 보기 → 첫 발 → 방향 읽기', '접기 요약');
    includes(html, '참고 논문', '근거 한 줄');
    var text = plain(html);
    excludes(text, 'undefined', 'undefined 없음');
    excludes(text, '184ms', '화면에 논문 수치 없음');
  });

  test('v1.162 분석: 어깨 통증 날은 감속 프로그램이 관절 보호 접기 맨 위에 선다', function () {
    var an = analyze({ cond: 6, intensity: 7, minutes: 70, weakness: ['풋워크'], pain: ['어깨'], note: '' });
    ok(an.gird && an.gird.on, '분석 결과에 어깨 프로그램');
    eq(an.gird.level, 'pain', '통증 단계');
    ok(an.care.stretch.some(function (s) { return s.indexOf('어깨') === 0; }), '스트레칭 처방: ' + an.care.stretch.join(' / '));
    /* 어깨 통증 날은 회복 처방의 첫 줄(멈춤 기준)을 밀어내지 않는다 */
    includes(an.care.rehab[0], BM.ai.PAIN_RULE.stop, '통증 중단 기준이 먼저');
    var html = BM.views.log.render(logState(an, {
      date: U.ymd(), cond: 6, intensity: 7, minutes: 70, done: [], pain: ['어깨'], weakness: ['풋워크'], note: ''
    }));
    eq((html.match(/data-gird=/g) || []).length, 1, '카드 1장');
    includes(html, 'data-gird="pain"', '통증 단계');
    includes(html, '어깨 프로그램', '접기 요약에 이름');
    var guardAt = html.indexOf('data-fold="guard"');
    var girdAt = html.indexOf('data-gird=');
    ok(guardAt >= 0 && girdAt > guardAt, '관절 보호 접기 안');
    ok(girdAt < html.indexOf('어깨 보호 체크'), '어깨 통증 날은 맨 위');
    includes(html, '감속 힘 올리는 순서', '주차별 순서');
    includes(html, '다시 재는 법', '재측정 안내');
    includes(html, '참고 논문 · Guermont 2023', '근거 한 줄');
    /* 메모만으로 켜진 가벼운 날은 맨 아래로 붙는다 */
    var soft = analyze({ cond: 6, intensity: 5, minutes: 40, weakness: ['풋워크'], pain: [], note: '어깨가 결려요' });
    eq(soft.gird.level, 'note', '메모 단계');
    var softHtml = BM.views.log.render(logState(soft, {
      date: U.ymd(), cond: 6, intensity: 5, minutes: 40, done: [], pain: [], weakness: ['풋워크'], note: '어깨가 결려요'
    }));
    ok(softHtml.indexOf('data-gird=') > softHtml.indexOf('data-fold="guard"'), '관절 보호 접기 안');
    excludes(softHtml, 'data-gird="pain"', '통증 단계 아님');
  });

  test('v1.162 처방: 자리가 있으면 한 줄 더하고, 여섯 줄이 차 있으면 기존 처방을 밀어내지 않는다', function () {
    /* 자리가 있는 날 — 리시브 처방 한 줄이 들어간다 */
    var room = analyze({ cond: 7, intensity: 5, minutes: 40, weakness: ['리시브'], pain: [], note: '' });
    ok(room.care.rehab.some(function (s) { return s.indexOf('0.18초') >= 0; }), '리시브 회복 처방');
    /* 여섯 줄이 찬 날 — 기존 처방(타점·브레이크)은 그대로, 새 줄은 카드로만 */
    var full = analyze({ cond: 6, intensity: 9, minutes: 110, weakness: ['스매시', '리시브'], pain: ['어깨'], note: '' });
    ok(full.care.rehab.length <= 6, '회복 처방 여섯 줄 이하');
    ok(full.care.stretch.length <= 6, '스트레칭 처방 여섯 줄 이하');
    includes(full.care.rehab[0], BM.ai.PAIN_RULE.stop, '통증 중단 기준이 그대로 맨 앞');
    ok(full.serveReturn.on && full.gird.on, '두 카드는 켜짐');
    /* 어깨 감속 한 줄은 자리가 있는 날(stretch 5)에만 */
    var noteDay = analyze({ cond: 7, intensity: 5, minutes: 40, weakness: ['풋워크'], pain: [], note: '어깨가 결려요' });
    ok(noteDay.care.stretch.some(function (s) { return s.indexOf('감속은 3초') >= 0; }), '어깨 스트레칭 처방');
  });

  test('v1.162 보호: 조건 없는 날은 두 카드 모두 꺼지고 화면도 그대로다', function () {
    var an = analyze({ cond: 7, intensity: 5, minutes: 40, weakness: ['드라이브'], pain: [], note: '가벼운 스트록' });
    /* 드라이브+가벼운 날 — 리시브 카드는 켜지되, 어깨 프로그램은 꺼진다 */
    eq(an.gird.on, false, '어깨 프로그램 꺼짐');
    var html = BM.views.log.render(logState(an, {
      date: U.ymd(), cond: 7, intensity: 5, minutes: 40, done: [], pain: [], weakness: ['드라이브'], note: '가벼운 스트록'
    }));
    excludes(html, 'data-gird=', '어깨 카드 없음');
    var quiet = analyze({ cond: 7, intensity: 5, minutes: 40, weakness: ['스매시'], pain: [], note: '' });
    eq(quiet.serveReturn.on, false, '리시브 카드 꺼짐');
    eq(quiet.gird.on, false, '어깨 카드 꺼짐');
  });

  /* =========================================================
   * 4. 버전 · 보호
   * ========================================================= */

  test('v1.162 버전: sw · app · push · 3D rev · 스타일 캐시 · TWA · README · 테스트 목록', function () {
    includes(readRoot('sw.js'), "var VERSION = 'bm-v1.173.0'", '서비스워커 버전');
    includes(readRoot('app.js'), "version: 'v1.173.0'", '앱 버전');
    includes(readRoot('js/push.js'), "version: 'v1.173.0'", '푸시 버전');
    includes(readRoot('js/racket3d.js'), "var REV = '1.173.0'", '3D 모듈 버전');
    includes(readRoot('index.html'), 'styles.css?v=20261211-3', '스타일 캐시 키');
    var twa = JSON.parse(readRoot('twa-manifest.json'));
    eq(twa.appVersionName, '1.173.0', 'TWA 이름');
    eq(twa.appVersion, '1.173.0', 'TWA appVersion');
    eq(twa.appVersionCode, 169, 'TWA 코드(직전 155 + 1)');
    includes(readRoot('README.md'), 'bm-v1.168.0', 'README 변경 이력');
    includes(readRoot('test/run.js'), 'test/v1162.test.js', '테스트 목록');
    includes(readRoot('sw.js'), '20261209-6', 'sw 이력의 스타일 캐시 키');
  });

  test('v1.162 보호: 새 코드·문구에 실존 선수 이름이 없고, 근거 목록에 새 논문이 있다', function () {
    ['js/ai.js', 'js/views/log.js', 'sw.js'].forEach(function (f) {
      var src = readRoot(f);
      ['김원호', '안세영', '서승재'].forEach(function (n) {
        excludes(src, n, f + ' 에 ' + n + ' 없음');
      });
    });
    var ai = readRoot('js/ai.js');
    includes(ai, '[ROB20] Roberts J.W.', 'ROB20 근거 목록');
    includes(ai, '[DING24] Ding C.', 'DING24 근거 목록');
    includes(ai, '[GUER23] Guermont H.', 'GUER23 근거 목록');
    includes(ai, '31933340', 'PubMed 번호');
    excludes(ai, '1sqxAM6eskBYS03s', '시트 ID 하드코딩 없음');
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
