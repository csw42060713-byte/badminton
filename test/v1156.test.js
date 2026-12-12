/* ============================================================
 * test/v1156.test.js — bm-v1.162.0 AI 코어 고도화 2건
 *
 *   1) 몸통 코어 안정화 · 허리 과신전 보호 (TRUNK_CORE / trunkGuide)
 *      · 발동: 허리 통증(오늘/최근 일지) · 메모(허리·요통·디스크) · 약점(후위·스매시·클리어) ·
 *              센 날(강도 8 이상)/긴 날(90분 이상)/주간 부하 급증
 *      · 문장: 허리를 뒤로 젖히는 스트레칭은 건너뛰고 배·엉덩이로 몸통 고정 3동작
 *      · 화면: 관절 보호 체크 접기 안(data-trunk) · 허리 통증 날은 진단 맨 앞
 *      · 근거: Phomsoupha 2020 Sci Sports (DOI 10.1016/j.scispo.2020.01.002)
 *              이종하 2005 JKMA (DOI 10.5124/jkma.2005.48.10.946)
 *   2) 스플릿 스텝 0.3초 반대발 밀기 · 포핸드 런지 무릎 보호 (PUSH_OFF / pushOffGuide)
 *      · 발동: 풋워크·수비 / 헤어핀·드롭 약점 · 무릎 통증 · 메모(풋워크·스텝·첫발·출발·반대발)
 *      · 급수: 초심~D조 / C~B조 / A~자강
 *      · 화면: '자세히 보기' 안 스매시 타점 카드 뒤(data-pushoff, 접힌 상세)
 *      · 근거: Hsueh 2016 ISBS · Wang 2024 Bioengineering (DOI 10.3390/bioengineering11050501)
 *   3) 버전(bm-v1.162.0 · styles v=20261209-6 · TWA 150) · 실존 선수 이름·비밀값 보호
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
   * 1. 몸통 코어 · 허리 보호
   * ========================================================= */
  test('v1.156 몸통: 오늘 허리 통증이면 세 동작이 켜지고 통증 단계로 적는다', function () {
    var g = BM.ai.trunkGuide(['허리'], ['풋워크'], { level: 'C조', todayPains: ['허리'], intensity: 6, minutes: 60 });
    ok(g.on, '켜짐');
    eq(g.level, 'pain', '오늘 고른 허리 = pain');
    eq(g.title, '몸통 코어 · 허리 보호', '카드 제목');
    eq((g.items || []).length, 3, '세 동작');
    includes(g.items[0].name, '배에 힘 주고 버티기', '① 배에 힘 주고 버티기');
    includes(g.items[0].name, '15초 × 3번', 'C조~A조 세트');
    includes(g.items[1].name, '옆으로 버티기', '② 옆으로 버티기');
    includes(g.items[1].name, '좌우', '좌우 같은 시간');
    includes(g.items[2].name, '엉덩이 들기', '③ 엉덩이 들기');
    includes(g.reason, '오늘 허리를 아픈 부위로 남겼어요', '오늘 통증 문장');
    includes(g.reason, '허리를 뒤로 젖히는 스트레칭', '과신전 스트레칭 금지');
    includes(g.reason, '건너뛰세요', '건너뛰기');
    eq(g.tier, 'mid', 'C조는 mid');
    eq(g.minutes, 8, '약 8분');
    /* 부위별 회복 처방에 섞이지 않게 한 줄로도 남깁니다 */
    includes(g.stretchLine, '허리 보호', '스트레칭 처방 한 줄');
    includes(g.stretchLine, '엉덩이 들기', '한 줄에 동작');
  });

  test('v1.156 몸통: 최근 일지에서 온 허리는 날짜로 밝히고 오늘로 적지 않는다', function () {
    var g = BM.ai.trunkGuide(['허리'], [], {
      level: 'B조', todayPains: [], painLast: { '허리': '2026-12-05' }, intensity: 5, minutes: 40
    });
    ok(g.on, '켜짐');
    eq(g.level, 'past', '최근 일지 = past');
    includes(g.reason, '최근 일지', '최근 일지 문장');
    includes(g.reason, '12/5', '그 날짜');
    excludes(g.reason, '오늘 허리를 아픈 부위로 남겼어요', '오늘로 적지 않음');
    /* todayPains 를 넘기지 않는 예전 호출은 그대로 오늘로 동작합니다 */
    eq(BM.ai.trunkGuide(['허리'], [], { level: 'B조' }).level, 'pain', '예전 호출 그대로');
  });

  test('v1.156 몸통: 후위·스매시·클리어 약점이면 몸통 코어를 코트 전후로 넣는다', function () {
    var g = BM.ai.trunkGuide([], ['후위'], { level: 'A조', intensity: 6, minutes: 50 });
    ok(g.on, '켜짐');
    eq(g.level, 'weak', '약점 단계');
    includes(g.reason, '후위', '고른 약점 이름');
    includes(g.reason, '몸통', '왜 몸통인지');
    eq(g.tier, 'mid', 'A조도 mid(몸통 코어는 어깨 브레이크와 같은 3단계)');
    var s = BM.ai.trunkGuide([], ['스매시'], { level: 'A조' });
    eq(s.level, 'weak', '스매시도 켜짐');
    var c = BM.ai.trunkGuide([], ['하이클리어'], { level: 'A조' });
    eq(c.level, 'weak', '하이클 리어도 클리어로 잡힘');
  });

  test('v1.156 몸통: 센 날(강도 8↑)·긴 날(90분↑)·주간 부하 급증에 부하 단계로 켜진다', function () {
    eq(BM.ai.trunkGuide([], ['드라이브'], { intensity: 9, minutes: 60 }).level, 'load', '강도 9');
    eq(BM.ai.trunkGuide([], ['드라이브'], { intensity: 6, minutes: 95 }).level, 'load', '95분');
    eq(BM.ai.trunkGuide([], ['드라이브'], { load: { zone: 'spike' } }).level, 'load', '부하 급증');
    /* '조금 높음(watch)'만으로는 매일 뜨지 않게 켜지 않습니다 */
    eq(BM.ai.trunkGuide([], ['드라이브'], { load: { zone: 'watch' } }).on, false, 'watch 만으로는 꺼짐');
    eq(BM.ai.trunkGuide([], ['드라이브'], { intensity: 7, minutes: 89 }).on, false, '경계 아래는 꺼짐');
  });

  test('v1.156 몸통: 조건이 없으면 꺼지고 문장도 세트도 비어 있다', function () {
    var g = BM.ai.trunkGuide([], ['드라이브'], { level: 'C조', intensity: 5, minutes: 40, note: '가벼운 스트록' });
    eq(g.on, false, '꺼짐');
    eq(g.level, '', '단계 없음');
    eq(g.reason, '', '이유 없음');
    eq((g.items || []).length, 0, '동작 없음');
    eq(g.brief, '', '한 줄 없음');
    eq(BM.ai.trunkGuide(null, null, null).on, false, '인자 없이도 안전');
  });

  test('v1.156 몸통: 급수에 따라 버티는 시간이 달라진다', function () {
    var low = BM.ai.trunkGuide(['허리'], [], { level: '초심', todayPains: ['허리'] });
    var d = BM.ai.trunkGuide(['허리'], [], { level: 'D조', todayPains: ['허리'] });
    var c = BM.ai.trunkGuide(['허리'], [], { level: 'C조', todayPains: ['허리'] });
    var high = BM.ai.trunkGuide(['허리'], [], { level: '자강', todayPains: ['허리'] });
    includes(low.items[0].name, '10초 × 3번', '초심');
    includes(d.items[0].name, '10초 × 3번', 'D조');
    includes(c.items[0].name, '15초 × 3번', 'C조');
    includes(high.items[0].name, '20초 × 3번', '자강');
    eq(low.tierLabel, '초심·D조', '낮은 단계 이름');
    eq(high.tierLabel, '선수부·자강', '높은 단계 이름');
    /* 급수를 모르면 C조~A조 기준으로 */
    eq(BM.ai.trunkGuide(['허리'], [], { todayPains: ['허리'] }).tierLabel, 'C조~A조', '기본 mid');
  });

  test('v1.156 몸통: 카드 본문에는 DOI·의학 약어 없이 코트 말만 쓴다', function () {
    var g = BM.ai.trunkGuide(['허리'], ['후위'], { level: 'C조', todayPains: ['허리'], intensity: 9, minutes: 100 });
    var body = [g.reason, g.advice, g.brief, g.note, g.stretchLine].join(' ') +
      g.items.map(function (it) { return it.name + ' ' + it.how; }).join(' ');
    excludes(body, 'DOI', '본문에 DOI 없음');
    excludes(body, '과운동성', '본문에 의학 용어 없음');
    excludes(body, 'spondylolysis', '본문에 영문 용어 없음');
    excludes(body, '%', '본문에 통계치 없음');
    /* 출처는 맨 아래 한 줄에만 */
    includes(g.source, '10.1016/j.scispo.2020.01.002', 'Phomsoupha DOI');
    includes(g.source, '10.5124/jkma.2005.48.10.946', 'JKMA DOI');
    includes(g.sourceShort, '참고 논문', '참고 논문 한 줄');
  });

  test('v1.156 몸통: 같은 입력이면 항상 같은 결과 (순수 함수)', function () {
    var a = BM.ai.trunkGuide(['허리'], ['후위'], { level: 'B조', todayPains: ['허리'], intensity: 8, minutes: 90 });
    var b = BM.ai.trunkGuide(['허리'], ['후위'], { level: 'B조', todayPains: ['허리'], intensity: 8, minutes: 90 });
    eq(JSON.stringify(a), JSON.stringify(b), '두 번 호출 결과 동일');
  });

  /* =========================================================
   * 2. 스플릿 스텝 · 반대발 0.3초 밀기
   * ========================================================= */
  test('v1.156 스플릿: 풋워크 약점이면 반대발 0.3초 밀기 코치 포인트가 켜진다', function () {
    var p = BM.ai.pushOffGuide([], ['풋워크'], { level: 'C조' });
    ok(p.on, '켜짐');
    eq(p.level, 'footwork', '풋워크 단계');
    eq(p.title, '스플릿 스텝 · 반대발 0.3초 밀기', '카드 제목');
    eq(p.cue.length, 3, '코치 포인트 3줄(무릎 통증 없음)');
    includes(p.cue.join(' '), '반대발', '반대발로 밀기');
    includes(p.cue.join(' '), '0.3초', '0.3초');
    includes(p.cue.join(' '), '상대 라켓이 셔틀에 닿는 순간', '뜨는 타이밍');
    includes(p.reason, '풋워크', '고른 약점 이름');
    includes(p.brief, '0.3초', '진단 한 줄에도 0.3초');
    eq(p.drills.length, 1, '실전 드릴 1개');
    includes(p.drills[0].name, '네 방향 0.3초 첫발', 'C조 드릴');
    includes(p.drills[0].sets, '12개 × 3세트', 'C조 세트');
    /* 기존 SPLIT_STEP 기준값과 이어 씁니다 */
    eq(BM.ai.PUSH_OFF.stanceHeightRatio, undefined, 'PUSH_OFF 자체엔 스탠스 폭 없음');
    eq(BM.ai.PUSH_OFF_STATS.stanceHeightRatio, BM.ai.SPLIT_STEP.stanceHeightRatio, 'SPLIT_STEP 스탠스 폭을 그대로');
    eq(p.stats.peakSec, 0.3, '0.3초 기준');
    eq(p.stats.hopSec.join(','), '0.014,0.037', '뜀 타이밍');
  });

  test('v1.156 스플릿: 무릎 통증이면 포핸드 런지 무릎 보호가 한 줄 더 붙는다', function () {
    var p = BM.ai.pushOffGuide(['무릎'], ['풋워크'], { level: 'B조', todayPains: ['무릎'] });
    eq(p.level, 'knee', '무릎 단계');
    eq(p.cue.length, 4, '무릎 보호 한 줄 추가');
    includes(p.cue[3], '무릎이 발끝을 넘지 않게', '무릎 정렬');
    includes(p.reason, '오늘 무릎을 아픈 부위로 남겼어요', '오늘 통증 문장');
    includes(p.brief, '무릎 보호', '진단 한 줄은 무릎 보호부터');
    /* 최근 일지에서 온 무릎은 날짜로 밝힙니다 */
    var past = BM.ai.pushOffGuide(['무릎'], [], { level: 'B조', todayPains: [], painLast: { '무릎': '2026-12-06' } });
    eq(past.level, 'kneePast', '최근 일지 단계');
    includes(past.reason, '12/6', '날짜');
    excludes(past.reason, '오늘 무릎을 아픈 부위로', '오늘로 적지 않음');
  });

  test('v1.156 스플릿: 헤어핀·드롭은 앞으로 나가는 첫발로 문장이 바뀐다', function () {
    var h = BM.ai.pushOffGuide([], ['헤어핀'], { level: 'C조' });
    eq(h.level, 'forecourt', '헤어핀 단계');
    includes(h.reason, '헤어핀', '고른 기술');
    includes(h.reason, '앞으로 나가야 하는 공', '앞으로 나가는 공 설명');
    eq(BM.ai.pushOffGuide([], ['드롭'], { level: 'C조' }).level, 'forecourt', '드롭도 같은 단계');
    /* 수비는 풋워크 쪽 */
    eq(BM.ai.pushOffGuide([], ['수비'], { level: 'C조' }).level, 'footwork', '수비 = 풋워크');
  });

  test('v1.156 스플릿: 급수는 초심~D조 / C~B조 / A~자강 세 단계로 나뉜다', function () {
    eq(BM.ai.pushTierOf('초심'), 'low', '초심');
    eq(BM.ai.pushTierOf('D조'), 'low', 'D조');
    eq(BM.ai.pushTierOf('C조'), 'mid', 'C조');
    eq(BM.ai.pushTierOf('B조'), 'mid', 'B조');
    eq(BM.ai.pushTierOf('A조'), 'high', 'A조');
    eq(BM.ai.pushTierOf('자강'), 'high', '자강');
    eq(BM.ai.pushTierOf(''), 'mid', '모르면 mid');
    var low = BM.ai.pushOffGuide([], ['풋워크'], { level: 'D조' });
    eq(low.tierLabel, '초심~D조', '낮은 단계 이름');
    includes(low.drills[0].name, '첫발 세 방향', '낮은 단계 드릴');
    var high = BM.ai.pushOffGuide([], ['풋워크'], { level: '자강' });
    eq(high.tierLabel, 'A~자강', '높은 단계 이름');
    includes(high.drills[0].name, '멀티셔틀 첫발 반응', '높은 단계 드릴');
    includes(high.drills[0].how, '지친 상태', '높은 단계 포인트');
  });

  test('v1.156 스플릿: 메모에 첫발·출발 이야기가 있으면 그날만 켜진다', function () {
    var p = BM.ai.pushOffGuide([], ['드라이브'], { level: 'C조', note: '첫발이 늦는 것 같다' });
    ok(p.on, '켜짐');
    eq(p.level, 'note', '메모 단계');
    includes(p.reason, '첫발', '메모 낱말');
    var off = BM.ai.pushOffGuide([], ['드라이브'], { level: 'C조', note: '스매시가 자꾸 뜬다' });
    eq(off.on, false, '다른 메모로는 안 켜짐');
    eq(off.reason, '', '이유 없음');
    eq(off.drills.length, 0, '드릴 없음');
    eq(BM.ai.pushOffGuide(null, null, null).on, false, '인자 없이도 안전');
  });

  test('v1.156 스플릿: 카드 본문은 코트 말투, 출처는 맨 아래 한 줄', function () {
    var p = BM.ai.pushOffGuide(['무릎'], ['헤어핀'], { level: 'A조', todayPains: ['무릎'] });
    var body = [p.reason, p.advice, p.brief, p.note, p.cue.join(' ')].join(' ');
    excludes(body, 'DOI', '본문에 DOI 없음');
    excludes(body, 'GRF', '본문에 약어 없음');
    excludes(body, '시상면', '본문에 해부 용어 없음');
    excludes(body, '%', '본문에 통계치 없음');
    includes(p.source, '10.3390/bioengineering11050501', 'Wang DOI');
    includes(p.source, 'ISBS', 'Hsueh 발표');
    includes(p.sourceShort, '참고 논문', '참고 논문 한 줄');
    eq(JSON.stringify(p), JSON.stringify(BM.ai.pushOffGuide(['무릎'], ['헤어핀'], { level: 'A조', todayPains: ['무릎'] })), '순수 함수');
  });

  /* =========================================================
   * 3. analyze() 배선 · AI 리포트 화면
   * ========================================================= */
  test('v1.156 분석: 허리 통증 날은 몸통 코어 카드가 켜지고 진단 앞쪽에 선다', function () {
    var an = analyze({ cond: 6, intensity: 7, minutes: 70, weakness: ['풋워크'], pain: ['허리'], note: '' });
    ok(an.trunk && an.trunk.on, '분석 결과에 몸통 코어');
    eq(an.trunk.level, 'pain', '통증 단계');
    var labels = an.insights.map(function (i) { return i.label; });
    var at = labels.indexOf('몸통 코어 · 허리 보호');
    ok(at >= 0 && at <= 1, '진단 앞쪽(실제 ' + at + '번째: ' + labels.join(' | ') + ')');
    var row = an.insights[at];
    eq(row.detail, an.trunk.brief, '진단은 카드 한 줄을 그대로');
    ok(an.insights.length <= 6, '진단 여섯 줄 안');
    eq(BM.ai.analyze({
      draft: { cond: 7, intensity: 5, minutes: 40, weakness: ['드라이브'], pain: [], note: '가벼운 스트록' },
      records: [], level: 'C조', discipline: '복식', nick: '승우'
    }).trunk.on, false, '조건 없는 날은 꺼짐');
  });

  test('v1.156 분석: 허리 보호가 스트레칭·회복 처방에도 한 줄씩 들어간다', function () {
    var an = analyze({ cond: 6, intensity: 7, minutes: 70, weakness: ['후위'], pain: ['허리'], note: '' });
    ok(an.care.stretch.some(function (s) { return s.indexOf('허리 보호') === 0; }), '스트레칭 맨 앞: ' + an.care.stretch.join(' / '));
    ok(an.care.stretch.some(function (s) { return s.indexOf('엉덩이 들기') >= 0; }), '동작 이름');
    ok(an.care.rehab.some(function (s) { return s.indexOf('스매시·클리어 개수를 절반') >= 0; }), '회복 처방에 그날 강도');
    /* 통증 중단 기준이 회복 처방 맨 앞에 남아 있어야 합니다 */
    includes(an.care.rehab[0], BM.ai.PAIN_RULE.stop, '통증 중단 기준이 먼저');
  });

  test('v1.156 분석: 무릎 통증 날은 스플릿 스텝 카드가 켜지고 진단에 선다', function () {
    var an = analyze({ cond: 6, intensity: 6, minutes: 50, weakness: ['헤어핀'], pain: ['무릎'], note: '' });
    ok(an.pushOff && an.pushOff.on, '분석 결과에 스플릿 스텝');
    eq(an.pushOff.level, 'knee', '무릎 단계');
    /* 2026-12-11 18:00 점검 — 오늘 무릎 통증이면 하체 스텝 드릴은 쉬고,
     *  카드마다 같은 말을 반복하지 않고 '하체 드릴 쉼' 한 장(an.pause)으로 모읍니다. */
    ok(an.pushOff.paused, '카드는 켜지되 드릴은 쉼');
    ok(an.pause && an.pause.on, '하체 드릴 쉼 안내');
    ok(an.pause.cards.indexOf('스플릿 스텝·첫발') >= 0, '무엇을 쉬는지: ' + an.pause.cards.join(' | '));
    var labels = an.insights.map(function (i) { return i.label; });
    eq(labels.indexOf('스플릿 스텝 첫발'), -1, '쉬는 드릴은 진단 줄을 차지하지 않음: ' + labels.join(' | '));
    /* 풋워크만 고른 날(통증 없음)도 켜지지만 진단 앞을 밀어내지 않습니다 */
    var foot = analyze({ cond: 6, intensity: 6, minutes: 50, weakness: ['풋워크'], pain: [], note: '' });
    eq(foot.pushOff.level, 'footwork', '풋워크 단계');
    eq(!!foot.pushOff.paused, false, '통증 없는 날은 그대로');
    eq(foot.insights[0].label.indexOf('스플릿'), -1, '진단 맨 앞은 스플릿이 아님');
  });

  test('v1.156 화면: 관절 보호 체크 접기 안에 몸통 코어 카드가 한 장 붙는다', function () {
    var an = analyze({ cond: 6, intensity: 7, minutes: 70, weakness: ['후위'], pain: ['허리'], note: '' });
    var html = BM.views.log.render(logState(an, { date: U.ymd(), cond: 6, intensity: 7, minutes: 70, done: [], pain: ['허리'], weakness: ['후위'], note: '' }));
    eq((html.match(/data-trunk=/g) || []).length, 1, '카드 1장');
    includes(html, 'data-trunk="pain"', '허리 통증 단계');
    includes(html, 'data-fold="guard"', '관절 보호 접기');
    var guardAt = html.indexOf('data-fold="guard"');
    var trunkAt = html.indexOf('data-trunk=');
    ok(trunkAt > guardAt, '관절 보호 접기 안에 있음');
    var sum = plain(html.slice(guardAt, guardAt + 400));
    includes(sum, '몸통 코어', '접힌 줄 요약에도 이름');
    var card = plain(html.slice(trunkAt, html.indexOf('data-fold="governance"', trunkAt) > 0 ? html.indexOf('data-fold="governance"', trunkAt) : trunkAt + 2600));
    includes(card, '몸통 코어 · 허리 보호', '카드 제목');
    includes(card, '허리를 젖히지 말고 이렇게', '동작 묶음 제목');
    includes(card, '배에 힘 주고 버티기', '① 동작');
    includes(card, '엉덩이 들기', '③ 동작');
    includes(card, '참고 논문', '맨 아래 참고 논문');
    excludes(card, 'DOI', '카드 본문에 DOI 없음');
  });

  test('v1.156 화면: 스플릿 스텝 카드는 자세히 보기 안에 접힌 채 한 장', function () {
    var an = analyze({ cond: 6, intensity: 7, minutes: 70, weakness: ['풋워크'], pain: [], note: '' });
    var html = BM.views.log.render(logState(an, { date: U.ymd(), cond: 6, intensity: 7, minutes: 70, done: [], pain: [], weakness: ['풋워크'], note: '' }));
    eq((html.match(/data-pushoff=/g) || []).length, 1, '카드 1장');
    includes(html, 'data-pushoff="footwork"', '풋워크 단계');
    var at = html.indexOf('data-pushoff=');
    var head = plain(html.slice(at, html.indexOf('<details', at)));
    includes(head, '스플릿 스텝 · 반대발 0.3초 밀기', '카드 제목');
    includes(head, '오늘 이렇게', '오늘 한 줄');
    ok(head.trim().length <= 200, '겉면은 짧게(' + head.trim().length + '자)');
    var fold = html.slice(html.indexOf('data-fold="pushoff"', at));
    includes(fold, '코치 포인트 · 실전 드릴', '접힌 줄 이름');
    excludes(fold.slice(0, fold.indexOf('<div class="fold__body">')), 'open', '기본은 접힘');
    includes(fold, '반대발', '코치 포인트');
    includes(fold, '0.3초', '0.3초');
    includes(fold, '참고 논문', '맨 아래 참고 논문');
    /* 새 접기를 늘리지 않고 '자세히 보기' 안에 들어갑니다 */
    var aiAt = html.indexOf('data-fold="ai-detail"');
    ok(aiAt > 0 && aiAt < at, '자세히 보기 안');
    includes(plain(html.slice(aiAt, aiAt + 500)), '스플릿 스텝', '자세히 보기 요약에 이름');
  });

  test('v1.156 화면: 꺼진 날에는 두 카드가 모두 없다', function () {
    var an = analyze({ cond: 7, intensity: 5, minutes: 40, weakness: ['드라이브'], pain: [], note: '가벼운 스트록' });
    var html = BM.views.log.render(logState(an, { date: U.ymd(), cond: 7, intensity: 5, minutes: 40, done: [], pain: [], weakness: ['드라이브'], note: '가벼운 스트록' }));
    excludes(html, 'data-trunk', '몸통 코어 카드 없음');
    excludes(html, 'data-pushoff', '스플릿 스텝 카드 없음');
    excludes(plain(html), '몸통 코어 · 허리 보호', '몸통 코어 문장 없음');
  });

  /* =========================================================
   * 4. 버전 · 보호
   * ========================================================= */
  test('v1.156 버전: sw·app·push·3D·TWA·스타일 캐시·README 가 함께 올라간다', function () {
    if (!hasNode) return;
    includes(readRoot('sw.js'), "var VERSION = 'bm-v1.177.0'", 'sw 버전');
    includes(readRoot('sw.js'), 'styles.css 캐시 키 v=20261209-6', 'sw 이력의 스타일 캐시 키');
    includes(readRoot('app.js'), "version: 'v1.177.0'", 'app 버전');
    includes(readRoot('js/push.js'), "version: 'v1.177.0'", 'push 버전');
    includes(readRoot('js/racket3d.js'), "var REV = '1.177.0'", '3D 모듈');
    includes(readRoot('index.html'), 'styles.css?v=20261212-4', '스타일 캐시 키');
    var twa = JSON.parse(readRoot('twa-manifest.json'));
    eq(twa.appVersionName, '1.177.0', 'TWA 이름');
    eq(twa.appVersion, '1.177.0', 'TWA appVersion');
    eq(twa.appVersionCode, 173, 'TWA 버전 코드');
    includes(readRoot('README.md'), 'bm-v1.168.0', 'README 변경 이력');
    includes(readRoot('README.md'), '몸통 코어', 'README ①');
    includes(readRoot('README.md'), '스플릿 스텝', 'README ②');
    /* 새 카드의 출처가 README·코드에 그대로 남아 있습니다 */
    includes(readRoot('README.md'), '10.5124/jkma.2005.48.10.946', 'JKMA DOI');
    includes(readRoot('README.md'), '10.3390/bioengineering11050501', 'Wang DOI');
  });

  test('v1.156 보호: 새 코드·문구에 실존 선수 이름과 비밀값이 없다', function () {
    if (!hasNode) return;
    ['김원호', '서승재', '안세영'].forEach(function (name) {
      /* README 의 '실존 선수 이름 없음(… 미사용)' 준수 문장은 빼고, 새 카드가 쓰는 코드·문구만 봅니다 */
      var code = readRoot('js/ai.js') + readRoot('js/views/log.js') + readRoot('styles.css');
      excludes(code, name, '실존 선수 이름: ' + name);
    });
    ['script.google.com/macros', 'SUPABASE_SERVICE_ROLE', 'service_role'].forEach(function (secret) {
      excludes(readRoot('js/ai.js') + readRoot('js/views/log.js'), secret, '새 코드의 비밀값: ' + secret);
    });
    /* 시트 ID 같은 비밀값이 새 코드에 들어가지 않았습니다 */
    excludes(readRoot('js/ai.js'), 'spreadsheet/d/', '시트 ID 없음');
    /* 실존 선수 대신 현장 기준으로만 부릅니다 */
    includes(readRoot('js/ai.js'), '체전 1등 선수 현장 기준', '현장 기준 표기 유지');
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
