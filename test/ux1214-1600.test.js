/* ============================================================
 * test/ux1214-1600.test.js — bm-v1.186.0 · 2026-12-14 오후
 *
 *   배드민턴 AI — 전위 런지 착지 · 무릎/발목 부상 예방 (LUNGE_BRAKE / lungeGuide)
 *     · 근거 [LAM20] Lam, Wong & Lee (2020), PeerJ 8:e10300
 *       (DOI: 10.7717/peerj.10300) — 배드민턴 런지 하지 생체역학 체계적 문헌 고찰(논문 20편).
 *       런지 착지 충격은 체중의 약 2.5배, 전위 런지 제동에서 아킬레스건 6~12배·슬개건 5배.
 *       고급 선수는 앞꿈치 안쪽(medial forefoot·hallux) 부하가, 동호인은 뒤꿈치 바깥쪽 부하가 큽니다.
 *     · 근거 [FU17] Fu, Ren & Baker (2017), BioMed Res Int 2017:5397656
 *       (DOI: 10.1155/2017/5397656) — 남자 16명(선수부 8 · 동호인 8), 3D 동작분석·힘판.
 *       동호인은 발목 관상면 가동범위·내번 모멘트, 선수부는 무릎 시상·관상면 모멘트가 큽니다.
 *     · 근거 [CHEN20] Chen et al. (2020), Sports Biomechanics
 *       (DOI: 10.1080/14763141.2020.1749720) — 포핸드 런지는 급감속 발목 압박, 백핸드는 자세 안정성 부담.
 *     · 발동: 약점(런지·전위·헤어핀·드롭) · 메모(런지·전위·앞으로 나가·앞으로 뻗·네트 앞)
 *             · 최근 무릎·발목·아킬레스건·발바닥 통증(pain/past)
 *             · 고강도(8+)·긴 날(90분+) + 5일 연속 훈련(load, 보폭 70%로 자동 하향)
 *     · 화면: '자세히 보기' 안 스플릿 스텝 카드 바로 뒤(data-lunge, 접힌 상세)
 *   버전(bm-v1.186.0 · styles v=20261214-2 · TWA 180) · 실존 선수 이름·비밀값 보호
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
      nick: '나래', level: 'C조', discipline: '복식', userKey: 'u_1184',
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
    var at = html.indexOf('data-lunge=');
    if (at < 0) return '';
    return html.slice(at, html.indexOf('</details></div>', at));
  }

  var TODAY = U.ymd();
  var PAST = function (d) { return U.ymd(U.addDays(new Date(), -d)); };

  /* 지난 일지에 무릎·발목 통증이 남은 기록 — 오늘 통증은 없음(가드 단계) */
  var KNEE_HISTORY = [
    rec(PAST(9), { pain: ['무릎'] }),
    rec(PAST(6), { pain: ['무릎'] }),
    rec(PAST(3), { pain: ['무릎'] })
  ];

  /* 연속 훈련 기록 — streakDays 5일 이상 + 오늘 고강도/긴 날 */
  function streakRecords(n) {
    var out = [];
    for (var i = 1; i <= n; i++) out.push(rec(PAST(i), { cond: 6, intensity: 6, minutes: 60 }));
    return out;
  }

  /* =========================================================
   * 1. 근거 수치 · 발동 조건
   * ========================================================= */

  test('v1.184 런지: 근거 수치가 한 곳에 모여 있다(체중 2.5배 · 아킬레스 6~12배 · 슬개건 5배 · 보폭 70%)', function () {
    var L = BM.ai.LUNGE_BRAKE;
    eq(L.bodyWeightX, 2.5, '[LAM20] 런지 착지 충격');
    eq(L.achillesX.join('~'), '6~12', '[LAM20] 아킬레스건 부하');
    eq(L.patellarX, 5, '[LAM20] 슬개건 부하');
    eq(L.footOutDeg, 20, '앞발 각도는 기존 관절 보호와 같은 값');
    eq(L.guardStridePct, 70, '통증·피로 날 보폭');
    eq(L.painSafeMax, 3, '통증 안전선');
    eq(L.hardIntensity, 8, '고강도 기준');
    eq(L.longMinutes, 90, '긴 날 기준');
    eq(L.streakDays, 5, '연속 훈련 기준');
    includes(L.title, '전위 런지 착지', '제목');
    includes(L.label, '런지 감속', '부제');
    includes(L.source, '10.7717/peerj.10300', 'LAM20 DOI');
    includes(L.source, '10.1155/2017/5397656', 'FU17 DOI');
    includes(L.source, '10.1080/14763141.2020.1749720', 'CHEN20 DOI');
    includes(L.sourceShort, 'Lam 2020 PeerJ', '참고 한 줄 Lam');
    includes(L.sourceShort, 'Fu 2017', '참고 한 줄 Fu');
    includes(L.sourceShort, 'Chen 2020', '참고 한 줄 Chen');

    var st = BM.ai.LUNGE_BRAKE_STATS;
    eq(st.bodyWeightX, 2.5, 'stats 체중 배수');
    eq(st.achillesX, L.achillesX, 'stats 아킬레스건');
    eq(st.patellarX, 5, 'stats 슬개건');
    eq(st.guardStridePct, 70, 'stats 보폭');
    eq(st.painSafeMax, 3, 'stats 통증 안전선');
    eq(st.eliteN + '/' + st.amateurN, '8/8', '[FU17] 남자 16명');
    eq(st.tiers, 3, '급수 3단계');
    /* 아킬레스건·슬개건 배수는 기존 LOWER_RISK 한 곳에서 가져옵니다(Day 25 '한곳 관리') */
    eq(BM.ai.LOWER_RISK.achillesBwMin, 6, '기존 하지 위험값 그대로');
    eq(BM.ai.LOWER_RISK.achillesBwMax, 12, '기존 하지 위험값 그대로');
    eq(BM.ai.LOWER_RISK.patellarBw, 5, '기존 하지 위험값 그대로');
  });

  test('v1.184 런지: 급수 → 단계(초심·D조 low / C·B·A조 mid / 선수부·자강 high)', function () {
    var f = BM.ai.lungeTierOf;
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

  test('v1.184 런지: 약점 런지·전위·헤어핀·드롭에 켜진다', function () {
    ['런지', '전위', '헤어핀', '드롭'].forEach(function (w) {
      var a = BM.ai.lungeGuide([], [w], { level: 'C조', todayPains: [] });
      ok(a.on, w + ' 약점으로 켜짐');
      eq(a.level, 'weak', w + ' 단계 weak');
      eq(a.guarded, false, w + ' 통증 없으면 가드 아님');
      eq(a.title, '전위 런지 착지 · 무릎·발목 보호', w + ' 제목');
    });
    var note = BM.ai.lungeGuide([], ['X'], { level: 'C조', note: '네트 앞에서 자꾸 미끄러져요', todayPains: [] });
    ok(note.on && note.level === 'note', '메모(네트 앞)로도 켜짐');
    var note2 = BM.ai.lungeGuide([], [], { level: 'C조', note: '앞으로 나갈 때 무릎이 아파요', todayPains: [] });
    ok(note2.on && note2.level === 'note', '메모(앞으로 나가)로도 켜짐');
  });

  test('v1.184 런지: 관계없는 약점·메모면 꺼지고 빈 결과만 돌려준다', function () {
    var off = BM.ai.lungeGuide([], ['클리어'], { level: 'C조', note: '오늘은 가볍게', todayPains: [] });
    eq(off.on, false, '꺼짐');
    eq(off.level, '', '단계 없음');
    eq(off.drills.length, 0, '드릴 없음');
    eq(off.cue.length, 0, '큐 없음');
    eq(off.brief, '', '문장 없음');
    eq(off.source, '', '출처 없음');
    var an = analyze({ date: TODAY, cond: 7, intensity: 5, minutes: 40, done: ['코어'], pain: [], weakness: ['클리어'], note: '' });
    eq(an.lunge.on, false, '분석에서도 꺼짐');
    var html = BM.views.log.render(logState(an, an.draft));
    excludes(html, 'data-lunge', '카드 없음');
    excludes(html, 'data-fold="lunge"', '접힘 없음');
    excludes(html, '전위 런지 착지', '제목 없음');
    excludes(detailSummary(html), '런지 착지', '요약에도 없음');
  });

  test('v1.184 런지: 급수마다 문장·드릴이 다르고, 수치는 선수부 톤에만 나온다', function () {
    var low = BM.ai.lungeGuide([], ['런지'], { level: '초심', todayPains: [] });
    var mid = BM.ai.lungeGuide([], ['런지'], { level: 'C조', todayPains: [] });
    var high = BM.ai.lungeGuide([], ['런지'], { level: '자강', todayPains: [] });
    eq(low.tierLabel, '초심', '초심 이름표');
    eq(mid.tierLabel, 'C·D조·동호인', '동호인 이름표');
    eq(high.tierLabel, '선수부·자강', '선수부 이름표');
    eq(low.drills.length, 2, '초심 드릴 2개');
    eq(mid.drills.length, 3, '동호인 드릴 3개');
    eq(high.drills.length, 3, '선수부 드릴 3개');
    includes(low.drills[0].name, '제자리 런지 착지', '초심 첫 드릴');
    includes(low.line, '보폭 70%', '초심은 보폭 70%부터');
    includes(low.cue.join(' '), '발목이 안쪽으로 꺾이지 않는 것부터', '초심 큐는 발목');
    includes(high.cue.join(' '), '백핸드 런지의 몸통 고정', '선수부 큐는 무릎·몸통');
    includes(mid.drills.map(function (d) { return d.name; }).join(' '), '뒤꿈치 바깥 → 앞꿈치 안쪽 롤링', '동호인 굴림 드릴');
    /* 수치·DOI는 선수부 본문과 참고 한 줄에만 */
    var lowAll = low.cue.join(' ') + low.reason + low.advice + low.brief + low.drills.map(function (d) { return d.how; }).join(' ');
    var midAll = mid.cue.join(' ') + mid.reason + mid.advice + mid.brief + mid.drills.map(function (d) { return d.how; }).join(' ');
    ['2.5배', 'N/kg', 'DOI', 'p <', '240fps'].forEach(function (s) {
      excludes(lowAll, s, '초심 본문에 ' + s + ' 없음');
      excludes(midAll, s, '동호인 본문에 ' + s + ' 없음');
    });
    includes(high.cue.join(' '), '240fps', '선수부는 영상 확인');
    /* 순수 함수 — 같은 입력이면 같은 결과 */
    var again = BM.ai.lungeGuide([], ['런지'], { level: 'C조', todayPains: [] });
    eq(JSON.stringify(again.cue), JSON.stringify(mid.cue), '같은 입력 같은 큐');
  });

  test('v1.184 런지: 무릎·발목·아킬레스건·발바닥 통증이면 보폭 70%·뒤꿈치 롤링·2단 복귀로 낮춘다(guarded)', function () {
    var g = BM.ai.lungeGuide(['무릎'], ['런지'], { level: 'C조', todayPains: [] });
    eq(g.guarded, true, '가드 단계');
    eq(g.drills.length, 3, '가드 드릴 3개');
    eq(g.drills[0].name, '보폭 70% 런지 착지', '보폭 70% 드릴');
    eq(g.drills[1].name, '뒤꿈치 롤링 감속', '뒤꿈치 롤링 드릴');
    eq(g.drills[2].name, '2단계 리커버리', '2단 복귀 드릴');
    includes(g.drills[0].how, '70%', '보폭 70%');
    includes(g.drills[0].how, '3/10', '통증 안전선');
    includes(g.guardLine, '3/10', '안전 안내');
    includes(g.cue.join(' '), '보폭 70%', '큐에 낮춘 보폭');
    includes(g.brief, '보폭 70%', '한 줄 요약');
    excludes(g.drills.map(function (d) { return d.how; }).join(' '), '멀티셔틀', '높은 강도 드릴 없음');
    excludes(g.drills.map(function (d) { return d.name; }).join(' '), '깊은 전위 런지', '깊은 런지 없음');
    /* 발목·아킬레스건·발바닥도 같은 가드 */
    ['발목', '아킬레스건', '발바닥'].forEach(function (p) {
      var x = BM.ai.lungeGuide([p], [], { level: 'C조', todayPains: [] });
      ok(x.on && x.guarded, p + ' 통증으로 가드');
    });
  });

  test('v1.184 런지: 고강도·긴 날이 5일 넘게 이어지면 피로 하향(load)으로 켜진다', function () {
    var l = BM.ai.lungeGuide([], [], {
      level: 'C조', todayPains: [], intensity: 9, minutes: 100, streakDays: 6
    });
    ok(l.on, '켜짐');
    eq(l.level, 'load', 'load 단계');
    eq(l.guarded, true, '피로 하향');
    includes(l.reason, '강도 9', '강도 근거');
    includes(l.reason, '6일 연속', '연속 근거');
    includes(l.guardLine, '6일 연속', '가드 안내에 연속 기준');
    /* 연속이 짧거나 강도가 낮으면 켜지지 않음 */
    var short = BM.ai.lungeGuide([], [], { level: 'C조', todayPains: [], intensity: 9, minutes: 100, streakDays: 2 });
    eq(short.on, false, '연속 2일은 켜지지 않음');
    var easy = BM.ai.lungeGuide([], [], { level: 'C조', todayPains: [], intensity: 5, minutes: 60, streakDays: 9 });
    eq(easy.on, false, '가볍게 한 날은 켜지지 않음');
  });

  /* =========================================================
   * 2. 분석 · 화면 연결
   * ========================================================= */

  test('v1.184 분석: 런지 약점 날 카드가 켜지고 진단·회복 처방에 한 줄이 선다', function () {
    var an = analyze({ date: TODAY, cond: 6, intensity: 6, minutes: 60, done: ['풋워크'], pain: [], weakness: ['런지'], note: '' });
    ok(an.lunge.on, '카드 켜짐');
    eq(an.lunge.level, 'weak', '약점 단계');
    eq(an.lunge.paused, false, '쉼 아님');
    var labels = an.insights.map(function (i) { return i.label; });
    ok(labels.indexOf('전위 런지 착지') >= 0, '진단 줄: ' + labels.join(' | '));
    ok(an.insights.length <= 6, '진단은 여섯 줄 이하');
    includes(an.care.rehab.join(' '), '전위 런지', '회복 처방 한 줄');
    ok(labels[0].indexOf('컨디션') === 0 || labels[0].indexOf('오늘') === 0, '첫 줄은 오늘 몸 상태: ' + labels[0]);
  });

  test('v1.184 분석: 오늘 하체 통증을 남긴 날은 하체 드릴 쉼 카드로 모이고 카드는 서지 않는다', function () {
    var draft = { date: TODAY, cond: 6, intensity: 5, minutes: 60, done: [], pain: ['발목'], weakness: ['런지'], note: '' };
    var an = analyze(draft);
    ok(an.lunge.on, '결과에는 남아 있음');
    eq(an.lunge.paused, true, '쉼 표시');
    ok(an.pause.on, '쉼 카드 켜짐');
    includes(an.pause.cards.join(' · '), '전위 런지 착지', '쉼 카드에 이름');
    includes(an.pause.cards.join(' · '), '스플릿 스텝 타이밍', '기존 스플릿 카드도 그대로 쉼');
    var labels = an.insights.map(function (i) { return i.label; });
    ok(labels.indexOf('전위 런지 착지') < 0, '진단 줄을 만들지 않음');
    var html = BM.views.log.render(logState(an, draft));
    includes(html, 'data-pause="leg"', '쉼 카드 한 장');
    excludes(html, 'data-lunge', '카드 없음');
    excludes(html, 'data-fold="lunge"', '접힘 없음');
  });

  test('v1.184 분석: 지난 기록 통증만 있으면 가드 카드로 서고(진단은 밀지 않음)', function () {
    var an = analyze({ date: TODAY, cond: 7, intensity: 5, minutes: 50, done: [], pain: [], weakness: [], note: '' }, KNEE_HISTORY);
    ok(an.lunge.on, '카드 켜짐');
    eq(an.lunge.guarded, true, '가드 단계');
    eq(an.lunge.level, 'past', '지난 통증 단계');
    eq(an.lunge.paused, false, '오늘 통증이 아니므로 쉼 아님');
    eq(an.lunge.drills[0].name, '보폭 70% 런지 착지', '낮춘 드릴로 시작');
    ok(an.insights.length <= 6, '진단 여섯 줄 이하');
  });

  test('v1.184 화면: 카드는 자세히 보기 안, 오늘 약점(런지) 카드로 맨 앞에 접혀 있다', function () {
    var draft = { date: TODAY, cond: 6, intensity: 6, minutes: 60, done: ['풋워크'], pain: [], weakness: ['풋워크', '런지'], note: '' };
    var an = analyze(draft);
    var html = BM.views.log.render(logState(an, draft));
    eq((html.match(/data-lunge=/g) || []).length, 1, '카드 1장');
    includes(html, 'data-lunge="weak"', '약점 단계');
    includes(html, 'data-fold="lunge"', '감속 접기');
    includes(html, '전위 런지 착지 · 무릎·발목 보호 · 런지 감속 · 약 9분', '카드 제목·부제');
    includes(html, 'data-lunge-advice', '오늘 이렇게 한 줄');
    includes(html, '런지 감속', '접기 요약');
    includes(html, '보폭 → 무릎 정렬 → 뒤꿈치 바깥→앞꿈치 안쪽 → 2단 복귀', '접기 요약 순서');
    includes(html, '참고 논문', '근거 한 줄');
    includes(html, 'C·D조·동호인 드릴', '급수 드릴 이름표');
    includes(detailSummary(html), '런지 착지', '자세히 보기 요약에 런지 착지');
    var detailAt = html.indexOf('data-fold="ai-detail"');
    var cardAt = html.indexOf('data-lunge=');
    var splitAt = html.indexOf('data-split-step=');
    ok(detailAt >= 0 && cardAt > detailAt, '자세히 보기 안');
    /* 2026-12-21 18:00 점검 — 오늘 고른 약점(런지) 카드는 통증 유무와 상관없이 맨 앞으로 올라갑니다 */
    ok(splitAt >= 0 && cardAt < splitAt, '오늘 약점(런지) 카드가 스플릿 스텝보다 앞');
    var seg = cardSeg(html);
    ok(seg.indexOf('<details class="fold fold--smash" data-fold="lunge">') >= 0, 'details 는 open 없이');
    includes(seg, '코치 포인트', '코치 포인트 제목');
    includes(seg, '① 들어가는 보폭은 앞발이 무릎 아래에', '① 코치 포인트');
    includes(seg, '② 무릎은 발끝이 가리키는 방향', '② 코치 포인트');
    includes(seg, '③ 착지는 뒤꿈치 바깥쪽', '③ 코치 포인트');
    includes(seg, '④ 멈춘 자리에서 바로 서지 말고', '④ 코치 포인트');
    var text = plain(html);
    excludes(text, 'undefined', 'undefined 없음');
    excludes(text, 'NaN', 'NaN 없음');
  });

  test('v1.184 화면: 가드 카드는 낮춘 동작 안내가 접기 맨 위에 서고 깊은 런지가 없다', function () {
    var an = analyze({ date: TODAY, cond: 7, intensity: 5, minutes: 50, done: [], pain: [], weakness: [], note: '' }, KNEE_HISTORY);
    var html = BM.views.log.render(logState(an, an.draft));
    includes(html, 'data-lunge-guard="on"', '가드 표시');
    includes(html, 'data-lunge-guard-line', '안전 안내 줄');
    var seg = cardSeg(html);
    includes(seg, '보폭 70% 런지 착지', '보폭 70% 드릴');
    includes(seg, '2단계 리커버리', '2단 복귀');
    excludes(seg, '멀티셔틀', '강한 드릴 없음');
    excludes(seg, '15개 × 3세트', '강한 세트 없음');
    /* 급수 안내문(정상 보폭 드릴)은 낮춘 날에 쓰지 않는다 */
    excludes(seg, '12개씩 세 세트', '급수 안내문 없음');
    var g = BM.ai.lungeGuide(['무릎'], ['헤어핀'], { level: 'C조', todayPains: [] });
    eq(g.line, '', '가드 날에는 급수 안내문 비움');
  });

  test('v1.184 보호: 스플릿 스텝·반대발·리시브·착지 카드는 그대로 서고 라벨이 겹치지 않는다', function () {
    var draft = { date: TODAY, cond: 6, intensity: 6, minutes: 60, done: ['풋워크'], pain: [], weakness: ['풋워크', '런지'], note: '' };
    var an = analyze(draft);
    ok(an.pushOff.on, '반대발 밀기 카드 그대로');
    ok(an.splitStep.on, '스플릿 타이밍 카드 그대로');
    ok(an.lunge.on, '런지 카드 켜짐');
    eq(an.splitStep.title, '스플릿 스텝 타이밍', '스플릿 카드 제목 그대로');
    var labels = an.insights.map(function (i) { return i.label; });
    ok(labels.indexOf('스플릿 스텝 타이밍') >= 0, '스플릿 라벨 그대로');
    ok(labels.indexOf('전위 런지 착지') >= 0, '런지 라벨은 따로');
    var html = BM.views.log.render(logState(an, draft));
    eq((html.match(/data-fold="split-step"/g) || []).length, 1, '스플릿 카드 1장');
    eq((html.match(/data-fold="lunge"/g) || []).length, 1, '런지 카드 1장');
    /* 클리어 약점에는 런지 카드가 끼어들지 않는다 */
    var clearOnly = analyze({ date: TODAY, cond: 6, intensity: 6, minutes: 60, done: [], pain: [], weakness: ['클리어'], note: '' });
    eq(clearOnly.lunge.on, false, '클리어만으로는 꺼짐');
    ok(clearOnly.backhand.on, '백핸드는 그대로 켜짐');
  });

  /* =========================================================
   * 3. 버전 · 보호
   * ========================================================= */

  test('v1.184 버전: sw · app · push · 3D rev · 스타일 캐시 · TWA · README · 테스트 목록', function () {
    includes(readRoot('sw.js'), "var VERSION = 'bm-v1.221.0'", '서비스워커 버전');
    includes(readRoot('app.js'), "version: 'v1.221.0'", '앱 버전');
    includes(readRoot('js/push.js'), "version: 'v1.221.0'", '푸시 버전');
    includes(readRoot('js/racket3d.js'), "var REV = '1.221.0'", '3D 모듈 버전');
    includes(readRoot('index.html'), 'styles.css?v=20261223-2', '스타일 캐시 키');
    var twa = JSON.parse(readRoot('twa-manifest.json'));
    eq(twa.appVersionName, '1.221.0', 'TWA 이름');
    eq(twa.appVersion, '1.221.0', 'TWA appVersion');
    eq(twa.appVersionCode, 218, 'TWA 코드(직전 179 + 1)');
    includes(readRoot('README.md'), 'bm-v1.189.0', 'README 변경 이력');
    includes(readRoot('test/run.js'), 'test/ux1214-1600.test.js', '테스트 목록');
    includes(readRoot('sw.js'), 'v=20261214-2', 'sw 이력의 스타일 캐시 키');
    includes(readRoot('sw.js'), '전위 런지 착지', 'sw 이력에 이번 변경');
  });

  test('v1.184 보호: 새 코드·문구에 실존 선수 이름이 없다', function () {
    ['js/ai.js', 'js/views/log.js', 'sw.js'].forEach(function (f) {
      var src = readRoot(f);
      ['김원호', '안세영', '서승재'].forEach(function (n) {
        excludes(src, n, f + ' 에 ' + n + ' 없음');
      });
    });
    var g = BM.ai.lungeGuide(['무릎'], ['런지'], { level: '자강', todayPains: [] });
    var all = g.cue.join(' ') + g.reason + g.advice + g.note + g.drills.map(function (d) { return d.how; }).join(' ');
    ['김원호', '안세영', '서승재'].forEach(function (n) { excludes(all, n, '카드 문구에 ' + n + ' 없음'); });
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
