/* ============================================================
 * test/ux1216-1600.test.js — bm-v1.194.0 · 2026-12-16 16:00
 *
 *   배드민턴 AI — 랠리-휴식 1:2 인터벌 페이스 (INTERVAL_PACE / intervalGuide)
 *     · 근거 [FAUDE07] Faude O., Meyer T., Rosenberger F., Fries M., Huber G., Kindermann W. (2007),
 *       "Physiological characteristics of badminton match play", Eur J Appl Physiol 100:479-485
 *       (DOI: 10.1007/s00421-007-0441-8) — 국제랭킹 12명(여 8·남 4), 모의 단식 2×15분, 630랠리.
 *       랠리 5.5±4.4초 · 휴식 11.4±6.0초(1:2) · 랠리당 5.1±3.9구 · HR 89.0% HRpeak · 젖산 1.9±0.7 mmol/L.
 *     · 근거 [GREEN23] Green R., West A.T., Willems M.E.T. (2023), Sports (Basel) 11(2):35
 *       (DOI: 10.3390/sports11020035) — 남자 주니어 10명. 랠리 5.7±3.7초·휴식 11.2±5.9초·work density 0.50(1:2)
 *       · EPT 32.3±8.4% · 2세트 랠리 5.3→6.1초·work density 0.48→0.53(p<0.001).
 *     · 근거 [EDEL24] Edel A. et al. (2024), Eur J Sport Sci 24(11):1639-1652 (DOI: 10.1002/ejsc.12196)
 *       — 엘리트 16명. 모의 경기 랠리 6.9±0.9초·휴식 12.4±1.8초(1:2)·세트 사이 5분.
 *       산화 56.9%·인산(PCr) 42.7%·젖산 0.4%. 멀티피딩 50초는 젖산 11.6%까지 올라감.
 *     · 근거 [EDEL23] Edel A. et al. (2023), Front Physiol 14:1189688 (DOI: 10.3389/fphys.2023.1189688)
 *       — 국제급 19명. 혈중젖산 T10 3.6 · T30 5.6 · T50 7.3 mmol/L. 30초 넘는 간격은 외부 부하↓.
 *     · 근거 [GOMEZ20] Gómez M-A. et al. (2020), PLoS ONE 15(3):e0229604 (DOI: 10.1371/journal.pone.0229604)
 *       — 남 60경기·여 60경기. 긴 랠리(남 13~79초, 19.4%) 다음 랠리는 구수·시간·밀도가 낮음.
 *     · 발동: 컨디션 4 이하(cond) · 메모(체력·숨·지구력·인터벌)(note) · 강도 8+와 90분+ 또는 5일 연속(load)
 *     · 화면: '자세히 보기' 안 마지막 카드(런지 착지 바로 뒤, data-interval, 접힌 상세)
 *   버전(bm-v1.194.0 · styles v=20261216-5 · TWA 190) · 실존 선수 이름·비밀값 보호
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

  function analyze(draft, records, level, discipline) {
    var d = draft || {};
    return BM.ai.analyze({
      draft: d, records: records || d.records || [], level: level || d.level || 'C조',
      discipline: discipline || d.discipline || '복식', nick: '승우'
    });
  }

  function rec(date, extra) {
    return Object.assign({
      id: 'r_' + date, type: '기록', date: date, createdAt: date + ' 19:00:00',
      nick: '나래', level: 'C조', discipline: '복식', userKey: 'u_1194',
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
    var seg = html.slice(at, at + 1200);
    var m = seg.match(/<small>([\s\S]*?)<\/small>/);
    return m ? plain(m[1]) : '';
  }

  function cardSeg(html) {
    var at = html.indexOf('data-interval=');
    if (at < 0) return '';
    return html.slice(at, html.indexOf('</details></div>', at));
  }

  var TODAY = U.ymd();
  var PAST = function (d) { return U.ymd(U.addDays(new Date(), -d)); };

  function streakRecords(n) {
    var out = [];
    for (var i = 1; i <= n; i++) out.push(rec(PAST(i), { cond: 6, intensity: 6, minutes: 60 }));
    return out;
  }

  /* =========================================================
   * 1. 근거 수치 · 발동 조건
   * ========================================================= */

  test('v1.194 인터벌: 근거 수치가 한 곳에 모여 있다 (랠리 6.9초·휴식 12.4초·1:2·산화 56.9%·인산 42.7%·젖산 0.4%)', function () {
    var P = BM.ai.INTERVAL_PACE;
    eq(P.workSec, 10, '훈련 랠리 10초');
    eq(P.restSec, 20, '훈련 휴식 20초');
    eq(P.restGuardSec, 30, '지친 날 휴식 30초');
    eq(P.setRestMin, 5, '세트 사이 5분');
    eq(P.matchRallySec, 6.9, '[EDEL24] 모의 경기 랠리');
    eq(P.matchRestSec, 12.4, '[EDEL24] 모의 경기 휴식');
    eq(P.workDensity, 0.50, '[GREEN23] work density 1:2');
    eq(P.eptPct, 32.3, '[GREEN23] 실제 경기시간');
    eq(P.oxidativePct, 56.9, '[EDEL24] 산화');
    eq(P.phosphagenPct, 42.7, '[EDEL24] 인산(PCr)');
    eq(P.glycolyticPct, 0.4, '[EDEL24] 젖산');
    eq(P.shortLa, 3.6, '[EDEL23] T10 젖산');
    eq(P.longLa, 7.3, '[EDEL23] T50 젖산');
    eq(P.secondGameFrom, 5.3, '[GREEN23] 1세트 랠리');
    eq(P.secondGameTo, 6.1, '[GREEN23] 2세트 랠리');
    eq(P.secondGamePct, 15, '2세트 +15%');
    eq(P.longRallyMen.join('~'), '13~79', '[GOMEZ20] 남자 긴 랠리');
    eq(P.longRallySharePct, 19.4, '[GOMEZ20] 긴 랠리 비율');
    eq(P.lowCond, 4, '컨디션 기준');
    eq(P.hardIntensity, 8, '고강도 기준');
    eq(P.longMinutes, 90, '긴 날 기준');
    eq(P.streakDays, 5, '연속 훈련 기준');
    includes(P.title, '랠리-휴식 1:2 인터벌 페이스', '제목');
    includes(P.label, '인터벌 회복', '부제');
    includes(P.source, '10.1007/s00421-007-0441-8', 'FAUDE07 DOI');
    includes(P.source, '10.3390/sports11020035', 'GREEN23 DOI');
    includes(P.source, '10.1002/ejsc.12196', 'EDEL24 DOI');
    includes(P.source, '10.3389/fphys.2023.1189688', 'EDEL23 DOI');
    includes(P.source, '10.1371/journal.pone.0229604', 'GOMEZ20 DOI');
    includes(P.sourceShort, 'Faude 2007', '참고 한 줄 Faude');
    includes(P.sourceShort, 'Green 2023', '참고 한 줄 Green');
    includes(P.sourceShort, 'Edel 2024', '참고 한 줄 Edel');
    includes(P.sourceShort, 'Gómez 2020', '참고 한 줄 Gómez');

    var st = BM.ai.INTERVAL_PACE_STATS;
    eq(st.workSec + '/' + st.restSec, '10/20', 'stats 랠리/휴식');
    eq(st.oxidativePct, 56.9, 'stats 산화');
    eq(st.phosphagenPct, 42.7, 'stats 인산');
    eq(st.glycolyticPct, 0.4, 'stats 젖산');
    eq(st.shortLa + '→' + st.longLa, '3.6→7.3', 'stats 젖산 상승');
    eq(st.tiers, 3, '급수 3단계');
    /* 기존 LOAD_GUIDE 와 같은 기준(1:2)을 씁니다 — Day 25 한곳 관리 */
    includes(BM.ai.disciplineLoadGuide('단식', 'C조').workRest, '1:2', '기존 단식 1:2 기준 그대로');
    eq(BM.ai.disciplineLoadGuide('단식', 'C조').rally, '8~12초 (전·후위 코너)', '기존 단식 랠리 기준 그대로');
  });

  test('v1.194 인터벌: 급수 → 단계(초심·D조 low / C·B·A조 mid / 선수부·자강 high)', function () {
    var f = BM.ai.intervalTierOf;
    eq(f('초심'), 'low', '초심');
    eq(f('D조'), 'low', 'D조');
    eq(f('C조'), 'mid', 'C조');
    eq(f('B조'), 'mid', 'B조');
    eq(f('A조'), 'mid', 'A조');
    eq(f('선수부'), 'high', '선수부');
    eq(f('자강'), 'high', '자강');
    eq(f('일반부'), 'mid', '예전 값 일반부 → mid');
    eq(f(''), 'mid', '모를 때는 mid');
  });

  test('v1.194 인터벌: 컨디션 4 이하·메모(체력·숨·지구력)·고부하(강도 8+와 90분+ 또는 5일 연속)에 켜진다', function () {
    var c = BM.ai.intervalGuide({ cond: 3, level: 'C조' });
    ok(c.on, '컨디션 3에 켜짐');
    eq(c.level, 'cond', 'cond 단계');
    eq(c.guarded, true, '컨디션 낮음은 가드');
    includes(c.guardLine, '컨디션 3', '가드 안내에 컨디션');

    var n = BM.ai.intervalGuide({ cond: 7, level: 'C조', note: '오늘 체력이 너무 딸려요' });
    ok(n.on && n.level === 'note', '메모(체력)로 켜짐');
    eq(n.guarded, false, '메모만 있으면 가드 아님');
    ['숨이 찼어요', '지구력이 약해요', '인터벌 훈련 했어요'].forEach(function (txt) {
      var x = BM.ai.intervalGuide({ cond: 7, level: 'C조', note: txt });
      ok(x.on && x.level === 'note', '메모 ‘' + txt + '’로 켜짐');
    });

    var l = BM.ai.intervalGuide({ cond: 6, level: 'C조', intensity: 9, minutes: 100 });
    ok(l.on && l.level === 'load', '강도 9·100분에 켜짐');
    eq(l.guarded, true, '고부하는 가드');
    includes(l.reason, '강도 9', '이유에 강도');
    includes(l.reason, '100분', '이유에 시간');
    includes(l.reason, '3.6→7.3', '긴 간격 젖산 근거');

    var st = BM.ai.intervalGuide({ cond: 6, level: 'C조', intensity: 9, streakDays: 6 });
    ok(st.on && st.level === 'load', '강도 9·6일 연속도 켜짐');
    includes(st.reason, '6일 연속', '연속 근거');
    var lg = BM.ai.intervalGuide({ cond: 6, level: 'C조', minutes: 95, streakDays: 5 });
    ok(lg.on && lg.level === 'load', '95분·5일 연속도 켜짐');
  });

  test('v1.194 인터벌: 평소 날(컨디션 6·강도 6·60분)에는 꺼지고 빈 결과만 돌려준다', function () {
    var off = BM.ai.intervalGuide({ cond: 6, intensity: 6, minutes: 60, level: 'C조', note: '어제 저녁 랠리' });
    eq(off.on, false, '꺼짐');
    eq(off.level, '', '단계 없음');
    eq(off.drills.length, 0, '드릴 없음');
    eq(off.cue.length, 0, '큐 없음');
    eq(off.brief, '', '문장 없음');
    eq(off.source, '', '출처 없음');

    var an = analyze({ date: TODAY, cond: 6, intensity: 6, minutes: 60, done: ['풋워크'], pain: [], weakness: ['클리어'], note: '가볍게' });
    eq(an.interval.on, false, '분석에서도 꺼짐');
    var html = BM.views.log.render(logState(an, an.draft));
    excludes(html, 'data-interval', '카드 없음');
    excludes(html, 'data-fold="interval"', '접힘 없음');
    excludes(html, '랠리-휴식 1:2 인터벌 페이스', '제목 없음');
    excludes(detailSummary(html), '인터벌 페이스', '요약에도 없음');
    /* 짧은 연속·낮은 강도는 켜지지 않음 */
    eq(BM.ai.intervalGuide({ cond: 6, intensity: 9, minutes: 60, streakDays: 2 }).on, false, '강도만 높고 짧으면 꺼짐');
    eq(BM.ai.intervalGuide({ cond: 6, intensity: 5, minutes: 60, streakDays: 9 }).on, false, '가볍게 오래해도 꺼짐');
  });

  test('v1.194 인터벌: 급수마다 문장·드릴이 다르고 세트 수·큐가 맞다', function () {
    var low = BM.ai.intervalGuide({ cond: 7, note: '체력', level: '초심' });
    var mid = BM.ai.intervalGuide({ cond: 7, note: '체력', level: 'C조' });
    var high = BM.ai.intervalGuide({ cond: 7, note: '체력', level: '자강' });
    eq(low.tierLabel, '초심·D조', '초심 이름표');
    eq(mid.tierLabel, 'C·B·A조·동호인', '동호인 이름표');
    eq(high.tierLabel, '선수부·자강', '선수부 이름표');
    eq(low.drills.length, 2, '초심 드릴 2개');
    eq(mid.drills.length, 3, '동호인 드릴 3개');
    eq(high.drills.length, 3, '선수부 드릴 3개');
    includes(low.drills[0].name, '하프코트 10초 랠리', '초심 첫 드릴');
    includes(mid.drills[0].name, '멀티피딩 10초 랠리', '동호인 첫 드릴');
    includes(high.drills[0].name, '4코너 멀티피딩 10초', '선수부 첫 드릴');
    eq(low.drills[0].sets, '8회 × 2세트', '초심 세트');
    eq(mid.drills[0].sets, '10회 × 3세트', '동호인 세트');
    eq(high.drills[0].sets, '12회 × 3세트', '선수부 세트');
    includes(low.cue.join(' '), '초심·D조는 8회 두 세트부터', '초심 큐');
    includes(mid.cue.join(' '), '동호인은 10회 세 세트', '동호인 큐');
    includes(high.cue.join(' '), '선수부·자강은 12회 세 세트', '선수부 큐');
    includes(mid.cue.join(' '), '10초 · 휴식 20초', '기본 페이스 큐');
    includes(mid.cue.join(' '), '2세트째부터 랠리가 15% 길어지기', '2세트 +15% 큐');
    includes(mid.cue.join(' '), '긴 랠리가 전체의 19.4%', '긴 랠리 비율 큐');
    includes(mid.cue.join(' '), '다음 세트는 랠리 수만 20% 줄이기', '다음 세트 강도 큐');
    /* 본문에는 DOI·mmol 표기를 쓰지 않습니다(참고 한 줄·stats 에만) */
    var midAll = mid.cue.join(' ') + mid.reason + mid.advice + mid.brief + mid.note + mid.line +
      mid.drills.map(function (d) { return d.how; }).join(' ');
    ['DOI', 'mmol/L', 'N/kg', '±'].forEach(function (s) { excludes(midAll, s, '본문에 ' + s + ' 없음'); });
    /* 순수 함수 — 같은 입력이면 같은 결과 */
    var again = BM.ai.intervalGuide({ cond: 7, note: '체력', level: 'C조' });
    eq(JSON.stringify(again.cue), JSON.stringify(mid.cue), '같은 입력 같은 큐');
  });

  test('v1.194 인터벌: 컨디션 낮음·고부하 날은 세트를 줄이고 휴식을 20~30초로 늘린다(guarded)', function () {
    var g = BM.ai.intervalGuide({ cond: 3, level: 'C조', note: '체력' });
    eq(g.guarded, true, '가드 단계');
    eq(g.drills.length, 2, '가드 드릴 2개');
    eq(g.drills[0].name, '10초 랠리 · 20~30초 휴식', '가드 첫 드릴');
    eq(g.drills[0].sets, '8회 × 1세트', '가드 세트');
    includes(g.drills[0].how, '20~30초', '휴식 늘리기');
    includes(g.guardLine, '1세트만', '1세트 안내');
    includes(g.guardLine, '세트 사이 5분', '세트 사이 5분');
    includes(g.advice, '20~30초', '오늘 이렇게에 낮춘 휴식');
    includes(g.cue.join(' '), '오늘은 랠리 10초·휴식 20~30초로 1~2세트만', '가드 큐');
    excludes(g.drills.map(function (d) { return d.name; }).join(' '), '4코너', '강한 드릴 없음');
    excludes(g.cue.join(' '), '선수부·자강은 12회', '급수 정상 큐는 빼고');
    excludes(g.line, '초심·D조는', '가드 날에는 급수 정상 안내문을 빼고');
    includes(g.line, '복식은 실전 랠리', '경기 유형 기준 줄은 남김');

    var l = BM.ai.intervalGuide({ cond: 6, level: 'C조', intensity: 9, minutes: 100 });
    eq(l.guarded, true, '고부하도 가드');
    includes(l.guardLine, '1~2세트만', '고부하 세트 안내');
    includes(l.guardLine, '3.6→7.3', '긴 간격 젖산 경고');
    includes(l.advice, '1~2세트만', '고부하 오늘 이렇게');
  });

  test('v1.194 인터벌: 경기 유형(단식·복식·여자복식)에 맞춰 기준 줄이 달라진다', function () {
    var s = BM.ai.intervalGuide({ cond: 7, note: '체력', level: 'C조', discipline: '단식' });
    var d = BM.ai.intervalGuide({ cond: 7, note: '체력', level: 'C조', discipline: '복식' });
    var w = BM.ai.intervalGuide({ cond: 7, note: '체력', level: 'C조', discipline: '여자복식' });
    eq(s.discipline, '단식', '단식 키');
    eq(d.discipline, '복식', '복식 키');
    eq(w.discipline, '여자복식', '여자복식 키');
    includes(s.line, '단식은 실전 랠리 5.5~6.9초·휴식 11.4~12.4초(1:2)', '단식 기준 줄');
    includes(d.line, '복식은 실전 랠리 6~10초', '복식 기준 줄');
    includes(w.line, '여자복식은 랠리가 가장 길어요(약 10.1초)', '여자복식 기준 줄');
    includes(s.line, '10초 랠리·20초 휴식', '단식 처방 페이스');
    ok(s.advice !== d.advice || s.reason === d.reason, '같은 처방에 기준 줄만 다름');
  });

  /* =========================================================
   * 2. 분석 · 화면 연결
   * ========================================================= */

  test('v1.194 분석: 컨디션 3인 날 카드가 켜지고 진단·회복 처방에 한 줄이 선다', function () {
    var draft = { date: TODAY, cond: 3, intensity: 5, minutes: 50, done: [], pain: [], weakness: ['풋워크'], note: '' };
    var an = analyze(draft);
    ok(an.interval.on, '카드 켜짐');
    eq(an.interval.level, 'cond', 'cond 단계');
    eq(an.interval.guarded, true, '가드');
    eq(an.interval.paused, false, '쉼 아님');
    var labels = an.insights.map(function (i) { return i.label; });
    ok(labels.indexOf('랠리-휴식 1:2 인터벌 페이스') >= 0, '진단 줄: ' + labels.join(' | '));
    ok(an.insights.length <= 6, '진단은 여섯 줄 이하');
    includes(an.care.rehab.join(' '), '랠리-휴식 1:2', '회복 처방 한 줄');
    ok(labels[0].indexOf('컨디션') === 0 || labels[0].indexOf('오늘') === 0 || labels[0].indexOf('강도') === 0,
      '첫 줄은 오늘 몸 상태·강도: ' + labels[0]);
  });

  test('v1.194 분석: 고강도·긴 날(강도 9·100분)에 load 카드로 켜지고 진단은 여섯 줄 이하', function () {
    var draft = { date: TODAY, cond: 6, intensity: 9, minutes: 100, done: ['풋워크'], pain: [], weakness: ['풋워크'], note: '' };
    var an = analyze(draft);
    ok(an.interval.on, '카드 켜짐');
    eq(an.interval.level, 'load', 'load 단계');
    eq(an.interval.guarded, true, '가드');
    var labels = an.insights.map(function (i) { return i.label; });
    ok(labels.indexOf('랠리-휴식 1:2 인터벌 페이스') >= 0, '진단 줄 포함');
    ok(an.insights.length <= 6, '진단 여섯 줄 이하');
    includes(an.interval.reason, '강도 9', '이유에 강도');
    includes(an.interval.reason, '100분', '이유에 시간');
  });

  test('v1.194 분석: 오늘 하체 통증으로 쉬는 날은 쉼 카드에 이름이 오르고 카드는 서지 않는다', function () {
    var draft = { date: TODAY, cond: 3, intensity: 5, minutes: 50, done: [], pain: ['발목'], weakness: ['풋워크'], note: '' };
    var an = analyze(draft);
    ok(an.interval.on, '결과에는 남아 있음');
    eq(an.interval.paused, true, '쉼 표시');
    ok(an.pause.on, '쉼 카드 켜짐');
    includes(an.pause.cards.join(' · '), '랠리-휴식 1:2 인터벌 페이스', '쉼 카드에 이름');
    var labels = an.insights.map(function (i) { return i.label; });
    ok(labels.indexOf('랠리-휴식 1:2 인터벌 페이스') < 0, '진단 줄을 만들지 않음');
    var html = BM.views.log.render(logState(an, draft));
    includes(html, 'data-pause="leg"', '쉼 카드 한 장');
    excludes(html, 'data-interval', '카드 없음');
    excludes(html, 'data-fold="interval"', '접힘 없음');
  });

  test('v1.194 화면: 카드는 자세히 보기 안, 런지 착지 바로 뒤에 접혀 있다', function () {
    var draft = { date: TODAY, cond: 4, intensity: 6, minutes: 60, done: ['풋워크'], pain: [], weakness: ['풋워크', '헤어핀'], note: '체력이 딸려요' };
    var an = analyze(draft);
    var html = BM.views.log.render(logState(an, draft));
    eq((html.match(/data-interval=/g) || []).length, 1, '카드 1장');
    includes(html, 'data-interval="cond"', 'cond 단계');
    includes(html, 'data-interval-guard="on"', '가드 표시');
    includes(html, 'data-fold="interval"', '인터벌 접기');
    includes(html, '랠리-휴식 1:2 인터벌 페이스 · 인터벌 회복 · 약 12분', '카드 제목·부제');
    includes(html, 'data-interval-advice', '오늘 이렇게 한 줄');
    includes(html, 'data-interval-guard-line', '가드 안내 줄');
    includes(html, '인터벌 페이스', '접기 요약');
    includes(html, '10초 랠리 → 휴식 20~30초 → 세트 사이 5분', '가드 요약 페이스');
    includes(html, 'C·B·A조·동호인 드릴', '급수 드릴 이름표');
    includes(html, '참고 논문', '근거 한 줄');
    /* 2026-12-20 18:00 점검 — '자세히 보기' 요약은 카드가 많으면 앞 3개 + '외 N개'로 줄입니다 */
    includes(detailSummary(html), '동작·드릴 ', '자세히 보기 요약에 동작·드릴 수');
    includes(detailSummary(html), '외 ', '카드가 많으면 외 N개로 줄임');
    var detailAt = html.indexOf('data-fold="ai-detail"');
    var ivAt = html.indexOf('data-interval=');
    var lungeAt = html.indexOf('data-lunge=');
    ok(detailAt >= 0 && ivAt > detailAt, '자세히 보기 안');
    ok(lungeAt >= 0 && ivAt > lungeAt, '런지 착지 카드 바로 뒤');
    var seg = cardSeg(html);
    ok(seg.indexOf('<details class="fold fold--smash" data-fold="interval">') >= 0, 'details 는 open 없이');
    includes(seg, '코치 포인트', '코치 포인트 제목');
    includes(seg, '① 랠리 10초 · 휴식 20초', '① 코치 포인트');
    includes(seg, '③ 다음 세트는 랠리 수만 20% 줄이기', '③ 코치 포인트');
    var text = plain(html);
    excludes(text, 'undefined', 'undefined 없음');
    excludes(text, 'NaN', 'NaN 없음');
  });

  test('v1.194 화면: 지친 날 가드 카드는 접기 맨 위에 안내를 두고 강한 인터벌 드릴이 없다', function () {
    var draft = { date: TODAY, cond: 6, intensity: 9, minutes: 100, done: [], pain: [], weakness: ['드라이브'], note: '' };
    var an = analyze(draft);
    var html = BM.views.log.render(logState(an, draft));
    includes(html, 'data-interval="load"', 'load 단계');
    includes(html, 'data-interval-guard="on"', '가드 표시');
    includes(html, 'data-interval-guard-line', '안전 안내 줄');
    includes(html, '10초 랠리 → 휴식 20~30초', '가드 요약');
    var seg = cardSeg(html);
    includes(seg, '10초 랠리 · 20~30초 휴식', '가드 드릴');
    includes(seg, '세트 사이 5분 · 호흡 회복 확인', '회복 확인 드릴');
    excludes(seg, '4코너 멀티피딩', '강한 드릴 없음');
    excludes(seg, '12회 × 3세트', '높은 세트 없음');
  });

  test('v1.194 보호: 기존 카드(스플릿·런지·착지·백핸드)는 그대로 서고 버전·이름 보호', function () {
    var draft = { date: TODAY, cond: 6, intensity: 6, minutes: 60, done: ['풋워크'], pain: [], weakness: ['풋워크', '런지'], note: '' };
    var an = analyze(draft);
    ok(an.pushOff.on, '반대발 밀기 카드 그대로');
    ok(an.splitStep.on, '스플릿 타이밍 카드 그대로');
    ok(an.lunge.on, '런지 카드 그대로');
    eq(an.interval.on, false, '평소 날 인터벌 카드는 꺼짐');
    eq(an.lunge.title, '전위 런지 착지 · 무릎·발목 보호', '런지 제목 그대로');
    var html = BM.views.log.render(logState(an, draft));
    eq((html.match(/data-fold="lunge"/g) || []).length, 1, '런지 카드 1장');
    excludes(html, 'data-interval', '평소 날 인터벌 카드 없음');
  });

  test('v1.194 버전: sw · app · push · 3D rev · 스타일 캐시 · TWA · README · 테스트 목록', function () {
    includes(readRoot('sw.js'), "var VERSION = 'bm-v1.227.0'", '서비스워커 버전');
    includes(readRoot('app.js'), "version: 'v1.227.0'", '앱 버전');
    includes(readRoot('js/push.js'), "version: 'v1.227.0'", '푸시 버전');
    includes(readRoot('js/racket3d.js'), "var REV = '1.227.0'", '3D 모듈 버전');
    includes(readRoot('index.html'), 'styles.css?v=20261224-3', '스타일 캐시 키');
    var twa = JSON.parse(readRoot('twa-manifest.json'));
    eq(twa.appVersionName, '1.227.0', 'TWA 이름');
    eq(twa.appVersion, '1.227.0', 'TWA appVersion');
    eq(twa.appVersionCode, 224, 'TWA 코드(직전 189 + 1)');
    includes(readRoot('README.md'), 'bm-v1.227.0', 'README 변경 이력');
    includes(readRoot('test/run.js'), 'test/ux1216-1600.test.js', '테스트 목록');
    includes(readRoot('sw.js'), '랠리-휴식 1:2 인터벌 페이스', 'sw 이력에 이번 변경');
  });

  test('v1.194 보호: 새 코드·문구에 실존 선수 이름이 없다', function () {
    ['js/ai.js', 'js/views/log.js', 'sw.js'].forEach(function (f) {
      var src = readRoot(f);
      ['김원호', '안세영', '서승재'].forEach(function (n) {
        excludes(src, n, f + ' 에 ' + n + ' 없음');
      });
    });
    var g = BM.ai.intervalGuide({ cond: 3, level: '자강', note: '체력', discipline: '단식' });
    var all = g.cue.join(' ') + g.reason + g.advice + g.note + g.line + g.guardLine +
      g.drills.map(function (d) { return d.how; }).join(' ');
    ['김원호', '안세영', '서승재'].forEach(function (n) { excludes(all, n, '카드 문구에 ' + n + ' 없음'); });
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
