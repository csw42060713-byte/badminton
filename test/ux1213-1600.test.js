/* ============================================================
 * test/ux1213-1600.test.js — bm-v1.180.0 · 2026-12-13 오후 정기 수정
 *
 *   배드민턴 AI — 스플릿 스텝 타이밍 · 첫 발 출발 (SPLIT_STEP / splitStepGuide)
 *     · 근거 [SHIS25] Shishido & Nishijima (2025), PLoS ONE 20(1):e0316632
 *       (DOI: 10.1371/journal.pone.0316632) — BWF 세계선수권 2023 남자 단식 1~4위 4명·7경기.
 *       스플릿 스텝 자리는 베이스 가까이(42~55cm), 반응 시간(스플릿 스텝 → 첫 발) 평균 0.25초,
 *       스탠스 폭은 신장의 약 50%(0.51~0.52배).
 *     · 근거 [HSUEH16] Hsueh·Pan·Tsai (2016), ISBS 34th Conference — 대학 엘리트 남자 8명·6방향.
 *       홉은 상대 타구 0.014~0.037초 뒤, 착지는 0.117~0.138초 뒤, 반대로 가는 쪽 다리가 주 추진 다리이고
 *       상대 타구 0.3초 안에 최대 밀기 힘에 도달할 때 리턴이 효과적.
 *     · 근거 [WANG24] Wang et al. (2024), Bioengineering 11(5):501
 *       (DOI: 10.3390/bioengineering11050501) — 남자 18명 VICON + Kistler.
 *       스플릿 스텝을 먼저 밟으면 포핸드 런지 첫 지면반력 피크 부하율 33.30→40.06 N/kg%,
 *       첫·둘째 피크 간격 9.9→7.5% (스트레치-쇼트닝 사이클).
 *     · 발동: 약점·메모(풋워크·스텝·스플릿·발놀림·출발·반응·수비·리시브·런지·늦) · 최근 하체 통증(guard)
 *             · 오늘 풋워크 고강도(load)
 *     · 화면: '자세히 보기' 안 백핸드 카드 바로 뒤(data-split-step, 접힌 상세)
 *     · 무릎·발목 등 통증: 낮은 스플릿(언웨이팅) + 보폭·반동 70% / 오늘 통증은 하체 드릴 쉼 카드로
 *   버전(bm-v1.180.0 · styles v=20261213-3 · TWA 176) · 실존 선수 이름·비밀값 보호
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

  function analyze(draft, records, level) {
    var d = draft || {};
    return BM.ai.analyze({
      draft: d, records: records || d.records || [], level: level || d.level || 'C조',
      discipline: '복식', nick: '승우'
    });
  }

  function rec(date, extra) {
    return Object.assign({
      id: 'r_' + date, type: '기록', date: date, createdAt: date + ' 19:00:00',
      nick: '나래', level: 'C조', discipline: '복식', userKey: 'u_1180',
      cond: 6, intensity: 6, minutes: 60, done: [], weakness: [], games: [], pain: []
    }, extra || {});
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
          date: U.ymd(), cond: 6, intensity: 6, minutes: 60, done: [], pain: [], weakness: [], note: ''
        }
      },
      ui: { tab: 'log', matchFilter: { level: '전체', region: '전체', discipline: '전체' } },
      analysis: an, queue: [], locks: {}, syncState: 'idle', syncError: null, lastSync: '',
      stats: { writes: 0, blocked: 0, failed: 0 }
    };
  }

  function detailSummary(html) {
    var at = html.indexOf('data-fold="ai-detail"');
    if (at < 0) return '';
    var seg = html.slice(at, at + 1100);
    var m = seg.match(/<small>([\s\S]*?)<\/small>/);
    return m ? plain(m[1]) : '';
  }

  function cardSeg(html) {
    var at = html.indexOf('data-split-step=');
    if (at < 0) return '';
    return html.slice(at, html.indexOf('</details></div>', at));
  }

  var TODAY = U.ymd();
  var PAST = function (d) { return U.ymd(U.addDays(new Date(), -d)); };

  /* 지난 일지에 무릎 통증이 3번 남은 기록 — 오늘 통증은 없음(가드 단계) */
  var KNEE_HISTORY = [
    rec(PAST(9), { pain: ['무릎'] }),
    rec(PAST(6), { pain: ['무릎'], weakness: ['풋워크'] }),
    rec(PAST(3), { pain: ['무릎', '발목'] })
  ];

  /* =========================================================
   * 1. 스플릿 스텝 타이밍 — 근거 수치 · 발동 조건
   * ========================================================= */

  test('v1.180 스플릿: 근거 수치가 한 곳에 모여 있다(첫 발 0.25초 · 홉 0.014~0.037초 · 스탠스 폭 50%)', function () {
    var S = BM.ai.SPLIT_STEP;
    eq(S.reactionSec.join('~'), '0.24~0.25', '반응 시간(기존 기준값 그대로)');
    eq(S.hopSec.join('~'), '0.014~0.037', '[HSUEH16] 홉');
    eq(S.landSec.join('~'), '0.117~0.138', '[HSUEH16] 착지');
    eq(S.pushSec, 0.3, '[HSUEH16] 반대발 최대 밀기 한계');
    eq(S.stanceHeightRatio.join('~'), '0.51~0.52', '[SHIS25] 스탠스 폭');
    eq(S.baseRadiusCm.join('~'), '42~55', '[SHIS25] 베이스 거리');
    eq(S.wangN, 18, '[WANG24] 남자 18명');
    eq(S.wangRateFrom + '→' + S.wangRateTo, '33.3→40.06', '[WANG24] 첫 VGRF 부하율');
    eq(S.wangGapFrom + '→' + S.wangGapTo, '9.9→7.5', '[WANG24] 첫·둘째 피크 간격');
    includes(S.source, 'PLoS ONE', '기존 출처 그대로');
    includes(S.sourceShort, 'PLoS ONE', '참고 한 줄 PLoS ONE');
    includes(S.sourceShort, 'ISBS', '참고 한 줄 ISBS');
    includes(S.sourceShort, 'Bioengineering', '참고 한 줄 Bioengineering');
    includes(S.sourceAll, '10.1371/journal.pone.0316632', 'SHIS25 DOI');
    includes(S.sourceAll, '10.3390/bioengineering11050501', 'WANG24 DOI');

    var st = BM.ai.SPLIT_STEP_STATS;
    eq(st.reactionSec, S.reactionSec, 'stats 반응 시간');
    eq(st.hopSec, S.hopSec, 'stats 홉');
    eq(st.pushSec, 0.3, 'stats 밀기');
    eq(st.stanceHeightRatio, S.stanceHeightRatio, 'stats 스탠스 폭');
    eq(st.painSafeMax, 3, '통증 안전선');
    eq(st.tiers, 3, '급수 3단계');
  });

  test('v1.180 스플릿: 급수 → 단계(초심·D조 low / C·B조 mid / A조·선수부·자강 high)', function () {
    var f = BM.ai.splitStepTierOf;
    eq(f('초심'), 'low', '초심');
    eq(f('D조'), 'low', 'D조');
    eq(f('C조'), 'mid', 'C조');
    eq(f('B조'), 'mid', 'B조');
    eq(f('A조'), 'high', 'A조');
    eq(f('선수부'), 'high', '선수부');
    eq(f('자강'), 'high', '자강');
    eq(f('일반부'), 'mid', '예전 값 일반부 → mid');
    eq(f(''), 'mid', '모를 때는 mid');
  });

  test('v1.180 스플릿: 약점 풋워크·스텝·리시브·수비·런지·늦에 켜진다', function () {
    ['풋워크', '스텝', '스플릿 스텝', '발놀림', '출발', '반응', '수비', '리시브', '런지'].forEach(function (w) {
      var a = BM.ai.splitStepGuide([], [w], { level: 'C조', todayPains: [] });
      ok(a.on, w + ' 약점으로 켜짐');
      eq(a.level, 'weak', w + ' 단계 weak');
      eq(a.today, true, w + ' 오늘 고른 약점');
      eq(a.title, '스플릿 스텝 타이밍', w + ' 제목');
    });
    var late = BM.ai.splitStepGuide([], ['X'], { level: 'C조', note: '출발이 늦어요', todayPains: [] });
    ok(late.on && late.level === 'note', '메모 한 글자(늦)로도 켜짐');
  });

  test('v1.180 스플릿: 관계없는 약점·메모면 꺼지고 빈 결과만 돌려준다', function () {
    var off = BM.ai.splitStepGuide([], ['클리어'], { level: 'C조', note: '오늘은 가볍게', todayPains: [] });
    eq(off.on, false, '꺼짐');
    eq(off.level, '', '단계 없음');
    eq(off.drills.length, 0, '드릴 없음');
    eq(off.cue.length, 0, '큐 없음');
    eq(off.brief, '', '문장 없음');
    var an = analyze({ date: TODAY, cond: 7, intensity: 5, minutes: 40, done: ['코어'], pain: [], weakness: ['클리어'], note: '' });
    eq(an.splitStep.on, false, '분석에서도 꺼짐');
    var html = BM.views.log.render(logState(an, an.draft));
    excludes(html, 'data-split-step', '카드 없음');
    excludes(html, 'data-fold="split-step"', '접힘 없음');
    excludes(html, '스플릿 스텝 타이밍', '제목 없음');
    excludes(detailSummary(html), '스플릿 타이밍', '요약에도 없음');
  });

  test('v1.180 스플릿: 급수마다 문장·드릴이 다르고, 수치는 선수부 톤에만 나온다', function () {
    var low = BM.ai.splitStepGuide([], ['풋워크'], { level: '초심', todayPains: [] });
    var mid = BM.ai.splitStepGuide([], ['풋워크'], { level: 'C조', todayPains: [] });
    var high = BM.ai.splitStepGuide([], ['풋워크'], { level: '자강', todayPains: [] });
    eq(low.tierLabel, '초심', '초심 이름표');
    eq(mid.tierLabel, 'C·D조', 'C·D조 이름표');
    eq(high.tierLabel, '선수부·자강', '선수부·자강 이름표');
    eq(low.drills.length, 2, '초심 드릴 2개');
    eq(mid.drills.length, 3, 'C·D조 드릴 3개');
    eq(high.drills.length, 3, '선수부 드릴 3개');
    includes(low.drills[0].name, '그림자 스플릿 박자', '초심 첫 드릴');
    includes(low.line, '살짝 굽혔다 펴며 착지', '초심은 쉬운 말로');
    includes(low.cue.join(' '), '높이 뛰지 말고 2~3cm', '초심 큐도 코트 말');
    /* 수치·DOI는 선수부 본문과 참고 한 줄에만 */
    var lowAll = low.cue.join(' ') + low.reason + low.advice + low.brief + low.drills.map(function (d) { return d.how; }).join(' ');
    var midAll = mid.cue.join(' ') + mid.reason + mid.advice + mid.brief + mid.drills.map(function (d) { return d.how; }).join(' ');
    ['0.02초', '0.25초', 'N/kg', 'DOI', 'p <'].forEach(function (s) {
      excludes(lowAll, s, '초심 본문에 ' + s + ' 없음');
      excludes(midAll, s, 'C·D조 본문에 ' + s + ' 없음');
    });
    var highAll = high.cue.join(' ') + high.line + high.drills.map(function (d) { return d.how + d.name; }).join(' ');
    includes(highAll, '0.02초', '선수부는 임팩트 0.02초');
    includes(highAll, '0.25초', '선수부는 첫 발 0.25초');
    includes(highAll, '0.3초', '선수부는 반대발 0.3초');
    /* 순수 함수 — 같은 입력이면 같은 결과 */
    var again = BM.ai.splitStepGuide([], ['풋워크'], { level: 'C조', todayPains: [] });
    eq(JSON.stringify(again.cue), JSON.stringify(mid.cue), '같은 입력 같은 큐');
  });

  test('v1.180 스플릿: 무릎·발목 등이 아팠던 기록이면 높은 홉 대신 낮은 스플릿(guarded)', function () {
    var g = BM.ai.splitStepGuide(['무릎'], ['풋워크'], { level: 'C조', todayPains: [] });
    eq(g.guarded, true, '가드 단계');
    eq(g.drills[0].name, '낮은 스플릿(언웨이팅)', '낮은 스플릿 드릴');
    eq(g.drills[1].name, '보폭 줄인 첫 발', '보폭 줄인 드릴');
    eq(g.drills.length, 2, '가드 드릴 2개');
    includes(g.drills[0].how, '1~2cm', '발이 1~2cm만');
    includes(g.drills[0].how, '3/10', '통증 안전선');
    includes(g.drills[1].how, '70%', '보폭 70%');
    includes(g.guardLine, '3/10', '안전 안내');
    includes(g.cue.join(' '), '낮게 굽혔다 펴는 스플릿', '큐에 낮은 스플릿');
    includes(g.brief, '보폭 70%', '한 줄 요약');
    excludes(g.drills.map(function (d) { return d.how; }).join(' '), '멀티셔틀', '높은 강도 드릴 없음');
    excludes(g.cue.join(' '), '0.3초', '수치 없이');
  });

  test('v1.180 스플릿: 오늘 풋워크를 세게·길게 한 날은 타이밍 점검(load)으로 켜진다', function () {
    var l = BM.ai.splitStepGuide([], [], {
      level: 'C조', todayPains: [], footDone: true, intensity: 9, minutes: 100
    });
    ok(l.on, '켜짐');
    eq(l.level, 'load', 'load 단계');
    includes(l.reason, '강도 9', '강도 근거');
    includes(l.reason, '100분', '시간 근거');
    var weakDay = BM.ai.splitStepGuide([], [], {
      level: 'C조', todayPains: [], footDone: true, intensity: 5, minutes: 60
    });
    eq(weakDay.on, false, '가볍게 한 날은 켜지지 않음');
  });

  /* =========================================================
   * 2. 분석 · 화면 연결
   * ========================================================= */

  test('v1.180 분석: 풋워크 약점 날 카드가 켜지고 진단·회복 처방에 한 줄이 선다', function () {
    var an = analyze({ date: TODAY, cond: 6, intensity: 6, minutes: 60, done: ['풋워크'], pain: [], weakness: ['풋워크'], note: '' });
    ok(an.splitStep.on, '카드 켜짐');
    eq(an.splitStep.level, 'weak', '약점 단계');
    eq(an.splitStep.paused, false, '쉼 아님');
    var labels = an.insights.map(function (i) { return i.label; });
    ok(labels.indexOf('스플릿 스텝 타이밍') >= 0, '진단 줄: ' + labels.join(' | '));
    ok(an.insights.length <= 6, '진단은 여섯 줄 이하');
    includes(an.care.rehab.join(' '), '스플릿 타이밍', '회복 처방 한 줄');
    /* 진단 앞자리는 오늘 몸 상태 — 스플릿 카드가 컨디션 줄을 밀지 않는다 */
    ok(labels[0].indexOf('컨디션') === 0 || labels[0].indexOf('오늘') === 0, '첫 줄은 오늘 몸 상태: ' + labels[0]);
  });

  test('v1.180 분석: 오늘 하체 통증을 남긴 날은 하체 드릴 쉼 카드로 모이고 카드는 서지 않는다', function () {
    var draft = { date: TODAY, cond: 6, intensity: 5, minutes: 60, done: [], pain: ['발목'], weakness: ['풋워크'], note: '' };
    var an = analyze(draft);
    ok(an.splitStep.on, '결과에는 남아 있음');
    eq(an.splitStep.paused, true, '쉼 표시');
    ok(an.pause.on, '쉼 카드 켜짐');
    includes(an.pause.cards.join(' · '), '스플릿 스텝 타이밍', '쉼 카드에 이름');
    /* 기존 스플릿 스텝(반대발)·리시브 첫발 쉼도 그대로 */
    includes(an.pause.cards.join(' · '), '스플릿 스텝·첫발', '기존 카드도 그대로 쉼');
    var labels = an.insights.map(function (i) { return i.label; });
    ok(labels.indexOf('스플릿 스텝 타이밍') < 0, '진단 줄을 만들지 않음');
    var html = BM.views.log.render(logState(an, draft));
    includes(html, 'data-pause="leg"', '쉼 카드 한 장');
    excludes(html, 'data-split-step', '카드 없음');
    excludes(html, 'data-fold="split-step"', '접힘 없음');
  });

  test('v1.180 분석: 지난 기록 통증만 있으면 가드 카드로 서고(진단은 밀지 않음)', function () {
    var an = analyze({ date: TODAY, cond: 7, intensity: 5, minutes: 50, done: [], pain: [], weakness: [], note: '' }, KNEE_HISTORY);
    ok(an.splitStep.on, '카드 켜짐');
    eq(an.splitStep.guarded, true, '가드 단계');
    eq(an.splitStep.today, false, '오늘 고른 약점이 아님(지난 기록)');
    eq(an.splitStep.paused, false, '오늘 통증이 아니므로 쉼 아님');
    eq(an.splitStep.drills[0].name, '낮은 스플릿(언웨이팅)', '낮은 스플릿으로 낮춤');
    ok(an.insights.length <= 6, '진단 여섯 줄 이하');
    /* 약점·메모가 아예 없는 날 — 통증 조건만으로 켜지는 guard 단계 */
    var g = BM.ai.splitStepGuide(['무릎'], [], { level: 'C조', todayPains: [] });
    eq(g.level, 'guard', '통증 조건 단계');
    eq(g.guarded, true, '가드');
  });

  /* 2026-12-13 18:00 점검 — 같은 동작(스플릿 스텝) 카드가 두 장(약 8분·약 7분)으로 나란히 서
   *  드릴이 둘로 보이던 것을 한 장으로 합쳤습니다. 그래서 자리는 '두 번째 카드'가 아니라
   *  기존 반대발 카드 자리(착지 → 첫발)이고, 접힌 줄도 두 개(코치 포인트 · 타이밍)입니다. */
  test('v1.180 화면: 카드는 자세히 보기 안 한 장으로, 착지와 리시브 사이에 접혀 있다', function () {
    var draft = { date: TODAY, cond: 6, intensity: 6, minutes: 60, done: ['풋워크'], pain: [], weakness: ['클리어', '풋워크'], note: '' };
    var an = analyze(draft);
    var html = BM.views.log.render(logState(an, draft));
    eq((html.match(/data-split-step=/g) || []).length, 1, '카드 1장');
    eq((html.match(/data-pushoff=/g) || []).length, 1, '반대발 카드와 한 장으로 합침');
    includes(html, 'data-split-step="weak"', '약점 단계');
    eq((html.match(/data-fold="split-step"/g) || []).length, 1, '타이밍 접기 1개');
    eq((html.match(/data-fold="pushoff"/g) || []).length, 1, '코치 포인트 접기 1개');
    includes(html, '스플릿 스텝 · 반대발 0.3초 밀기와 타이밍 · 실전 드릴 · 약 8분', '카드 제목·부제');
    includes(html, 'data-split-step-advice', '오늘 이렇게 한 줄');
    includes(html, '타이밍 · 첫 발', '접기 요약');
    includes(html, '임팩트 박자 → 조용한 착지 → 반대발 첫 발', '접기 요약 순서');
    includes(html, 'data-split-step-link', '두 번째 드릴을 잡지 않는 이유 한 줄');
    includes(html, '반대발 0.3초 밀기', '이어 보기 안내');
    includes(html, '참고 논문', '근거 한 줄');
    includes(html, '네 방향 0.3초 첫발', '실전 드릴 하나만');
    excludes(html, '타구 박자 스플릿', '두 번째 스플릿 드릴은 넣지 않음');
    /* 2026-12-21 18:00 점검 — 오늘 약점(클리어) 카드가 상단으로 올라와 요약 앞 3개가 바뀝니다 */
    includes(detailSummary(html), '백핸드', '자세히 보기 요약에 오늘 약점(클리어) 카드');
    var detailAt = html.indexOf('data-fold="ai-detail"');
    var cardAt = html.indexOf('data-split-step=');
    var landAt = html.indexOf('data-landing=');
    var nextAt = html.indexOf('data-deception=') >= 0 ? html.indexOf('data-deception=') : html.indexOf('data-backhand=');
    ok(detailAt >= 0 && cardAt > detailAt, '자세히 보기 안');
    ok(landAt >= 0 && cardAt > landAt, '착지 카드 뒤');
    ok(nextAt >= 0 && cardAt < nextAt, '다음 카드 앞(타점 → 착지 → 첫발 순서)');
    var seg = cardSeg(html);
    ok(seg.indexOf('<details class="fold fold--smash" data-fold="split-step">') >= 0, 'details 는 open 없이');
    includes(seg, '코치 포인트', '코치 포인트 제목');
    includes(seg, '① 상대 라켓이 셔틀에 닿는 순간', '① 코치 포인트');
    includes(seg, '② 발은 어깨보다 조금 넓게', '② 코치 포인트');
    includes(seg, '③ 서는 자리는 코트 중앙', '③ 코치 포인트');
    includes(seg, '④ 착지한 뒤 가는 쪽 반대발', '④ 코치 포인트');
    var text = plain(html);
    excludes(text, 'undefined', 'undefined 없음');
    excludes(text, 'NaN', 'NaN 없음');
  });

  test('v1.180 화면: 가드 카드는 낮은 스플릿 안내가 접기 맨 위에 서고 강한 드릴이 없다', function () {
    var an = analyze({ date: TODAY, cond: 7, intensity: 5, minutes: 50, done: [], pain: [], weakness: [], note: '' }, KNEE_HISTORY);
    var html = BM.views.log.render(logState(an, an.draft));
    includes(html, 'data-split-step-guard="on"', '가드 표시');
    includes(html, 'data-split-step-guard-line', '안전 안내 줄');
    var seg = cardSeg(html);
    includes(seg, '낮은 스플릿(언웨이팅)', '낮은 스플릿');
    includes(seg, '보폭 줄인 첫 발', '보폭 줄인 첫 발');
    excludes(seg, '멀티셔틀', '강한 드릴 없음');
    excludes(seg, '15개 × 3세트', '강한 세트 없음');
  });

  test('v1.180 화면: 반대발 밀기와 타이밍 카드는 한 장으로 합쳐진다', function () {
    var draft = { date: TODAY, cond: 6, intensity: 6, minutes: 60, done: ['풋워크'], pain: [], weakness: ['풋워크'], note: '' };
    var an = analyze(draft);
    ok(an.pushOff.on, '기존 카드도 켜짐');
    ok(an.splitStep.on, '새 카드 켜짐');
    var labels = an.insights.map(function (i) { return i.label; });
    ok(labels.indexOf('스플릿 스텝 첫발') >= 0, '기존 라벨 그대로');
    includes(an.splitStep.linkLine, '스플릿 스텝 · 반대발 0.3초 밀기', '서로를 잇는 한 줄');
    var html = BM.views.log.render(logState(an, draft));
    eq((html.match(/data-fold="pushoff"/g) || []).length, 1, '기존 카드 1장');
    eq((html.match(/data-fold="split-step"/g) || []).length, 1, '새 카드 1장');
  });

  test('v1.180 보호: 백핸드 카드·반대발 카드·기존 스플릿 기준값은 그대로', function () {
    eq(BM.ai.PUSH_OFF.stanceHeightRatio, undefined, 'PUSH_OFF 자체엔 스탠스 폭 없음');
    eq(BM.ai.PUSH_OFF_STATS.stanceHeightRatio, BM.ai.SPLIT_STEP.stanceHeightRatio, 'PUSH_OFF stats 그대로');
    var back = BM.ai.backhandGuide([], ['클리어'], { level: 'C조', todayPains: [] });
    ok(back.on, '백핸드 카드 그대로');
    eq(back.title, '백핸드 하이클리어', '백핸드 제목 그대로');
    var clearOnly = analyze({ date: TODAY, cond: 6, intensity: 6, minutes: 60, done: [], pain: [], weakness: ['클리어'], note: '' });
    eq(clearOnly.splitStep.on, false, '클리어만으로는 스플릿 카드가 켜지지 않음');
    ok(clearOnly.backhand.on, '백핸드는 그대로 켜짐');
  });

  /* =========================================================
   * 3. 버전 · 보호
   * ========================================================= */

  test('v1.180 버전: sw · app · push · 3D rev · 스타일 캐시 · TWA · README · 테스트 목록', function () {
    includes(readRoot('sw.js'), "var VERSION = 'bm-v1.226.0'", '서비스워커 버전');
    includes(readRoot('app.js'), "version: 'v1.226.0'", '앱 버전');
    includes(readRoot('js/push.js'), "version: 'v1.226.0'", '푸시 버전');
    includes(readRoot('js/racket3d.js'), "var REV = '1.226.0'", '3D 모듈 버전');
    includes(readRoot('index.html'), 'styles.css?v=20261224-3', '스타일 캐시 키');
    var twa = JSON.parse(readRoot('twa-manifest.json'));
    eq(twa.appVersionName, '1.226.0', 'TWA 이름');
    eq(twa.appVersion, '1.226.0', 'TWA appVersion');
    eq(twa.appVersionCode, 223, 'TWA 코드(직전 175 + 1)');
    includes(readRoot('README.md'), 'bm-v1.189.0', 'README 변경 이력');
    includes(readRoot('test/run.js'), 'test/ux1213-1600.test.js', '테스트 목록');
    includes(readRoot('sw.js'), 'v=20261214-2', 'sw 이력의 스타일 캐시 키');
    includes(readRoot('sw.js'), '스플릿 스텝 타이밍', 'sw 이력에 이번 변경');
  });

  test('v1.180 보호: 새 코드·문구에 실존 선수 이름이 없다', function () {
    ['js/ai.js', 'js/views/log.js', 'sw.js'].forEach(function (f) {
      var src = readRoot(f);
      ['김원호', '안세영', '서승재'].forEach(function (n) {
        excludes(src, n, f + ' 에 ' + n + ' 없음');
      });
    });
    var g = BM.ai.splitStepGuide(['무릎'], ['풋워크'], { level: '자강', todayPains: [] });
    var all = g.cue.join(' ') + g.reason + g.advice + g.note + g.drills.map(function (d) { return d.how; }).join(' ');
    ['김원호', '안세영', '서승재'].forEach(function (n) { excludes(all, n, '카드 문구에 ' + n + ' 없음'); });
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
