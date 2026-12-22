/* ============================================================
 * test/ux1212-1600.test.js — bm-v1.175.0 · 2026-12-12 낮 정기 수정
 *
 *   배드민턴 AI — 백핸드 하이클리어 '어깨 회전 · 짧은 끊어치기' (BACKHAND_CLEAR / backhandGuide)
 *     · 근거 [KIM14] 김호묵·우상연 (2014), 한국운동역학회지 24(1):11-18
 *       (DOI: 10.5103/kjsb.2014.24.1.011) — 대학 남자 엘리트 7명, 3D + EMG.
 *       백스윙에서 오버헤드(하이클리어)가 어깨 회전각·골반 회전각·어깨 굴곡각이 가장 컸고,
 *       최대 팔꿈치 신전 각속도도 가장 컸습니다(814.25±174.04°/s).
 *       임팩트 구간 손목 굴곡근·삼두·승모근, 팔로스루 구간 다섯 근육 활성도가 가장 컸습니다
 *       → 가속 뒤에 팔로스루로 속도를 줄여 '짧게 끊는' 동작. 근위(삼두·승모) → 원위(손목) 순서.
 *       논문 결론: "어깨 회전을 더 크게 한 후 전완 각속도를 최대로 빠르게 하면서 짧게 끊어 치기".
 *     · 근거 [HUANG02] Huang et al. (2002), ISBS Proceedings (DOI: 10.13140/2.1.4284.2881)
 *       남자 8명·250Hz — 백핸드 클리어·스매시는 손목 각속도가 셔틀 속도와 이어졌고(r = -.80/-.72),
 *       드롭만 타구 전 어깨 각도가 컸습니다(r = .75). 클리어 타점이 세 타구 중 가장 높았습니다.
 *     · 발동: 약점 클리어·백핸드·하이클리어·드롭·수비 · 메모(백핸드·백클리어·하이클리어·백핸드 드롭)
 *     · 화면: '자세히 보기' 안 기만 카드 바로 뒤(data-backhand, 접힌 상세)
 *     · 손목·팔꿈치·어깨 통증 날은 강한 끊어치기 대신 가벼운 폼·감각(guarded)
 *   버전(bm-v1.175.0 · styles v=20261212-2 · TWA 171) · 실존 선수 이름·비밀값 보호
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

  /* '자세히 보기' 요약(<small>) 안 글자만 — 다른 카드의 '백핸드' 낱말과 섞이지 않게 */
  function detailSummary(html) {
    var at = html.indexOf('data-fold="ai-detail"');
    if (at < 0) return '';
    var seg = html.slice(at, at + 900);
    var m = seg.match(/<small>([\s\S]*?)<\/small>/);
    return m ? plain(m[1]) : '';
  }

  /* =========================================================
   * 1. 백핸드 하이클리어 — 근거 수치 · 발동 조건 · 문장
   * ========================================================= */

  test('v1.175 백핸드: 근거 수치가 한 곳에 모여 있다(어깨 회전 145.9° · 팔꿈치 814.25°/s)', function () {
    var C = BM.ai.BACKHAND_CLEAR;
    eq(C.shoulderRotDeg, 145.9, '오버헤드 어깨 회전각');
    eq(C.underShoulderDeg, 73.8, '언더핸드 어깨 회전각');
    eq(C.sideShoulderDeg, 75.5, '사이드암 어깨 회전각');
    ok(C.shoulderRotDeg > C.underShoulderDeg && C.shoulderRotDeg > C.sideShoulderDeg, '오버헤드가 가장 큼');
    eq(C.pelvisRotDeg, 155.0, '골반 회전각');
    eq(C.underPelvisDeg, 68.0, '언더핸드 골반 회전각');
    eq(C.sidePelvisDeg, 67.0, '사이드암 골반 회전각');
    eq(C.shoulderFlexDeg, 99.2, '어깨 굴곡각');
    eq(C.elbowExtVel, 814.25, '최대 팔꿈치 신전 각속도');
    eq(C.elbowExtSd, 174.04, '팔꿈치 각속도 표준편차');
    eq(C.eliteN, 7, '엘리트 7명');
    eq(C.hueN, 8, 'Huang 8명');
    eq(C.wristClearR, -0.8, '클리어 손목 각속도 상관');
    eq(C.wristSmashR, -0.72, '스매시 손목 각속도 상관');
    eq(C.dropShoulderR, 0.75, '드롭 어깨 각도 상관');
    includes(C.source, '10.5103/kjsb.2014.24.1.011', '김호묵·우상연 DOI');
    includes(C.source, '10.13140/2.1.4284.2881', 'Huang DOI');
    includes(C.source, '24(1):11-18', '권·페이지');
    includes(C.sourceShort, '참고 논문', '참고 논문 한 줄');
    eq(BM.ai.BACKHAND_CLEAR_STATS.shoulderRotDeg, C.shoulderRotDeg, 'stats 에도 같은 수치');
    eq(BM.ai.BACKHAND_CLEAR_STATS.elbowExtVel, C.elbowExtVel, 'stats 팔꿈치 각속도');
    eq(BM.ai.BACKHAND_CLEAR_STATS.tiers, 4, '급수 단계 넷');
    eq(C.minutes, 10, '약 10분');
  });

  test('v1.175 백핸드: 약점 클리어·백핸드·하이클리어·드롭·수비에 켜진다', function () {
    ['클리어', '백핸드', '하이클리어', '드롭', '수비'].forEach(function (w) {
      var g = BM.ai.backhandGuide([], [w], { level: 'C조' });
      ok(g.on, w + ' 약점이면 켜짐');
      eq(g.level, 'weak', w + ' 약점 단계');
      includes(g.reason, '약점으로 골랐어요', w + ' 문장');
      includes(g.reason, w, w + ' 낱말');
      eq(g.title, '백핸드 하이클리어', '카드 제목');
      includes(g.label, '어깨 회전', '부제');
    });
    eq(BM.ai.backhandGuide([], ['스매시', '풋워크', '서브'], { level: 'C조' }).on, false, '관계없는 약점은 꺼짐');
    eq(BM.ai.backhandGuide(null, null, null).on, false, '인자 없이도 안전');
  });

  test('v1.175 백핸드: 메모(백핸드·백클리어·하이클리어·백핸드 드롭)로 켜지고, 관계없는 메모는 꺼진다', function () {
    ['백핸드', '백클리어', '하이클리어', '백핸드 드롭'].forEach(function (w) {
      var g = BM.ai.backhandGuide([], [], { level: 'B조', note: '오늘 ' + w + ' 연습했어' });
      ok(g.on, w + ' 메모면 켜짐');
      eq(g.level, 'note', w + ' 메모 단계');
      includes(g.reason, w, w + ' 낱말을 그대로');
    });
    var drop = BM.ai.backhandGuide([], [], { level: 'B조', note: '백핸드 드롭이 안 돼' });
    includes(drop.reason, '백핸드 드롭', '긴 낱말을 먼저 잡는다');
    eq(BM.ai.backhandGuide([], [], { level: 'B조', note: '가벼운 스트록 위주' }).on, false, '관계없는 메모는 꺼짐');
    /* 약점이 있으면 메모보다 약점 단계가 먼저 */
    eq(BM.ai.backhandGuide([], ['수비'], { level: 'B조', note: '백핸드' }).level, 'weak', '약점 우선');
  });

  test('v1.175 백핸드: 급수마다 단계와 드릴이 다르다(초심·C·D조·A·B조·선수부·자강)', function () {
    eq(BM.ai.backhandTierOf('초심'), 'low', '초심 low');
    eq(BM.ai.backhandTierOf('D조'), 'mid', 'D조 mid');
    eq(BM.ai.backhandTierOf('C조'), 'mid', 'C조 mid');
    eq(BM.ai.backhandTierOf('B조'), 'upper', 'B조 upper');
    eq(BM.ai.backhandTierOf('A조'), 'upper', 'A조 upper');
    eq(BM.ai.backhandTierOf('선수부'), 'high', '선수부 high');
    eq(BM.ai.backhandTierOf('자강'), 'high', '자강 high');
    eq(BM.ai.backhandTierOf(''), 'mid', '급수를 모르면 mid');

    var low = BM.ai.backhandGuide([], ['클리어'], { level: '초심' });
    var mid = BM.ai.backhandGuide([], ['클리어'], { level: 'C조' });
    var upper = BM.ai.backhandGuide([], ['클리어'], { level: 'A조' });
    var high = BM.ai.backhandGuide([], ['클리어'], { level: '선수부' });
    eq(low.tierLabel, '초심', '초심 이름표');
    eq(mid.tierLabel, 'C·D조', 'C·D조 이름표');
    eq(upper.tierLabel, 'A·B조', 'A·B조 이름표');
    eq(high.tierLabel, '선수부·자강', '선수부·자강 이름표');
    [low, mid, upper, high].forEach(function (g) {
      ok(g.drills.length >= 2 && g.drills.length <= 3, g.tierLabel + ' 드릴 2~3개');
      g.drills.forEach(function (d) {
        ok(!!d.name && !!d.sets && !!d.how, g.tierLabel + ' 드릴 이름·세트·설명');
        includes(d.sets, '세트', g.tierLabel + ' 세트 표기');
      });
      ok(!!g.line, g.tierLabel + ' 급수 안내 한 줄');
    });
    eq(low.drills.length, 2, '초심은 드릴 2개');
    eq(mid.drills.length, 3, 'C·D조는 드릴 3개');
    includes(low.drills[0].name, '그림자', '초심 첫 드릴');
    includes(mid.drills[1].name, '파트너 토스 백핸드 하이클리어', 'C·D조 토스 드릴');
    includes(upper.drills[1].name, '뒤로 물러난 자리', 'A·B조 실전 드릴');
    includes(high.drills[0].name, '딥 백핸드 하이클리어', '선수부 딥 드릴');
    includes(high.drills[0].sets, '15개 × 3세트', '선수부 세트');
    includes(mid.drills[1].how, '타점은 머리 위·살짝 앞', '타점 안내');
  });

  test('v1.175 백핸드: 코치 포인트는 어깨 회전 → 전완·손목 → 짧은 팔로스루 순서', function () {
    var g = BM.ai.backhandGuide([], ['클리어'], { level: 'C조' });
    ok(g.cue.length >= 4, '코치 포인트 4개 이상');
    includes(g.cue[0], '① 등이 살짝 보일 만큼 어깨·골반 먼저 회전', '① 어깨·골반 먼저');
    includes(g.cue[1], '② 팔꿈치를 먼저 올리고 전완·손목 순서로', '② 전완·손목 순서');
    includes(g.cue[2], '③ 치고 난 뒤 팔로스루는 짧게 끊기', '③ 짧은 팔로스루');
    includes(g.cue[0], '골반이 안 따라오면 팔로 치는 느낌', '어깨만 돌릴 때');
    includes(g.cue[2], '어깨 앞에서 바로 멈추세요', '멈추는 자리');
    includes(g.cue[3], '타점은 머리 위·살짝 앞', '타점');
    includes(g.advice, '어깨·골반을 먼저 돌린 뒤', '오늘 이렇게 — 순서');
  });

  test('v1.175 백핸드: 손목·팔꿈치·어깨가 아픈 날은 강한 끊어치기 대신 가벼운 폼·감각(guarded)', function () {
    ['손목', '팔꿈치', '어깨'].forEach(function (p) {
      var g = BM.ai.backhandGuide([p], ['클리어'], { level: 'B조', todayPains: [p] });
      eq(g.guarded, true, p + ' 통증이면 안전 모드');
      eq(g.drills.length, 2, p + ' 가벼운 드릴 2개');
      includes(g.drills[0].name, '라켓 없이 어깨 회전 폼', p + ' 첫 드릴');
      includes(g.drills[1].name, '사이드암·언더핸드 감각', p + ' 둘째 드릴');
      includes(g.guardLine, p, p + ' 부위를 그대로');
      includes(g.guardLine, '3/10', p + ' 통증 기준');
      includes(g.advice, '강한 끊어치기를 빼요', p + ' 오늘 이렇게');
    });
    var calm = BM.ai.backhandGuide([], ['클리어'], { level: 'B조' });
    eq(calm.guarded, false, '통증 없으면 평소');
    eq(calm.guardLine, '', '안전 안내 없음');
    eq(calm.cue.length + 1, BM.ai.backhandGuide(['손목'], ['클리어'], { level: 'B조' }).cue.length, '아픈 날 한 줄 더');
    /* 하체 통증은 이 카드의 안전 모드가 아니다 */
    eq(BM.ai.backhandGuide(['무릎'], ['클리어'], { level: 'B조' }).guarded, false, '무릎은 해당 없음');
  });

  test('v1.175 백핸드: 본문은 코트 말투, 수치·DOI는 참고 한 줄에만 — 순수 함수', function () {
    var g = BM.ai.backhandGuide(['손목'], ['클리어'], { level: 'A조', note: '백핸드' });
    var body = [g.reason, g.advice, g.brief, g.note, g.line, g.guardLine, g.cue.join(' ')]
      .concat(g.drills.map(function (d) { return d.name + ' ' + d.sets + ' ' + d.how; })).join(' ');
    ['DOI', '145.9', '155.0', '814', '°/s', '%MVIC', 'p<', 'p =', 'N/kg'].forEach(function (w) {
      excludes(body, w, '본문에 ' + w + ' 없음');
    });
    includes(g.source, '10.5103/kjsb.2014.24.1.011', '김호묵·우상연 DOI');
    includes(g.sourceShort, '김호묵·우상연 2014', '근거 한 줄');
    includes(g.note, '순서', '왜 이렇게 — 순서');
    eq(JSON.stringify(g), JSON.stringify(BM.ai.backhandGuide(['손목'], ['클리어'], { level: 'A조', note: '백핸드' })), '순수 함수');
  });

  /* =========================================================
   * 2. analyze() 배선 · AI 화면
   * ========================================================= */

  test('v1.175 분석: 클리어 약점 날은 백핸드 카드가 켜지고 진단·회복 처방에 선다', function () {
    var an = analyze({ cond: 6, intensity: 6, minutes: 60, weakness: ['클리어'], pain: [], note: '' });
    ok(an.backhand && an.backhand.on, '분석 결과에 백핸드 카드');
    eq(an.backhand.level, 'weak', '약점 단계');
    eq(an.backhand.tier, 'mid', 'C조 단계');
    var labels = an.insights.map(function (i) { return i.label; });
    ok(labels.indexOf('백핸드 하이클리어') >= 0, '진단에 한 줄: ' + labels.join(' | '));
    ok(an.insights.length <= 6, '진단 여섯 줄 안');
    ok(an.care.rehab.some(function (s) { return s.indexOf('백핸드') === 0; }), '회복 처방 한 줄: ' + an.care.rehab.join(' / '));
    eq(analyze({ cond: 6, intensity: 6, minutes: 60, weakness: ['서브'], pain: [], note: '' }).backhand.on, false, '조건 없는 날은 꺼짐');
  });

  test('v1.175 분석: 메모로 켜진 날은 진단 여섯 줄을 밀어내지 않고 카드로 남는다', function () {
    var an = analyze({ cond: 6, intensity: 7, minutes: 70, weakness: ['풋워크', '서브'], pain: [], note: '백핸드 클리어가 자꾸 짧아' });
    eq(an.backhand.on, true, '메모로 켜짐');
    eq(an.backhand.level, 'note', '메모 단계');
    ok(an.insights.length <= 6, '진단 여섯 줄 안');
    var html = BM.views.log.render(logState(an, {
      date: U.ymd(), cond: 6, intensity: 7, minutes: 70, done: [], pain: [],
      weakness: ['풋워크', '서브'], note: '백핸드 클리어가 자꾸 짧아'
    }));
    includes(html, 'data-backhand="note"', '메모 단계 카드');
  });

  test('v1.175 분석: 드롭 약점이면 기만 카드와 함께 서도 진단은 여섯 줄', function () {
    var an = analyze({ cond: 6, intensity: 6, minutes: 60, weakness: ['드롭'], pain: [], note: '' });
    ok(an.deception.on, '기만 카드도 켜짐');
    ok(an.backhand.on, '백핸드 카드 켜짐');
    var labels = an.insights.map(function (i) { return i.label; });
    ok(labels.indexOf('기만 — 같은 자세, 다른 타구') >= 0, '기만 줄: ' + labels.join(' | '));
    ok(labels.indexOf('백핸드 하이클리어') >= 0, '백핸드 줄: ' + labels.join(' | '));
    ok(an.insights.length <= 6, '진단 여섯 줄 안');
  });

  test('v1.175 화면: 카드는 자세히 보기 안, 기만 카드 바로 뒤에 접혀 있다', function () {
    var draft = { date: U.ymd(), cond: 6, intensity: 6, minutes: 60, done: [], pain: [], weakness: ['드롭'], note: '' };
    var an = analyze(draft);
    var html = BM.views.log.render(logState(an, draft));
    eq((html.match(/data-backhand=/g) || []).length, 1, '카드 1장');
    includes(html, 'data-backhand="weak"', '약점 단계');
    includes(html, 'data-fold="backhand"', '코치 포인트 접기');
    includes(html, '백핸드 하이클리어 · 어깨 회전 · 짧은 끊어치기 · 약 10분', '카드 제목·부제');
    includes(html, 'data-backhand-advice', '오늘 이렇게 한 줄');
    includes(html, '오늘 이렇게 —', '겉면 문구');
    includes(html, '어깨 회전 · 짧은 끊어치기', '접기 요약');
    includes(html, '어깨·골반 → 팔꿈치 → 전완·손목 → 짧은 팔로스루', '접기 요약 순서');
    includes(html, '참고 논문', '근거 한 줄');
    includes(html, 'C·D조 드릴', '급수 드릴 이름표');
    /* 2026-12-21 18:00 점검 — 오늘 고른 약점(드롭) 카드가 상단으로 올라와 요약 앞 3개가 바뀝니다 */
    includes(detailSummary(html), '드롭·클리어 위장', '자세히 보기 요약에 오늘 약점 카드');
    includes(html, 'data-backhand="weak"', '백핸드 카드는 자세히 보기 안에 그대로');
    var detailAt = html.indexOf('data-fold="ai-detail"');
    var cardAt = html.indexOf('data-backhand=');
    var deceptAt = html.indexOf('data-deception=');
    ok(detailAt >= 0 && cardAt > detailAt, '자세히 보기 안');
    ok(deceptAt >= 0 && cardAt > deceptAt, '기만 카드 뒤');
    /* 접기는 닫힌 채로 서고, 접힘 안에 코치 포인트 3개·드릴이 들어 있다 */
    var seg = html.slice(cardAt, html.indexOf('</details></div>', cardAt));
    ok(seg.indexOf('<details class="fold fold--smash" data-fold="backhand">') >= 0, 'details 는 open 없이');
    includes(seg, '코치 포인트', '코치 포인트 제목');
    includes(seg, '① 등이 살짝 보일 만큼', '① 코치 포인트');
    includes(seg, '② 팔꿈치를 먼저 올리고', '② 코치 포인트');
    includes(seg, '③ 치고 난 뒤 팔로스루는 짧게', '③ 코치 포인트');
    var text = plain(html);
    excludes(text, 'undefined', 'undefined 없음');
    excludes(text, 'NaN', 'NaN 없음');
    includes(seg, '김호묵·우상연 2014', '참고 논문 한 줄이 접힘 안');
  });

  test('v1.175 화면: 손목 통증 날은 안전 안내가 접기 맨 위에 서고 가벼운 드릴만 준다', function () {
    var draft = { date: U.ymd(), cond: 6, intensity: 6, minutes: 60, done: [], pain: ['손목'], weakness: ['클리어'], note: '' };
    var an = analyze(draft);
    eq(an.backhand.guarded, true, '안전 모드');
    var html = BM.views.log.render(logState(an, draft));
    includes(html, 'data-backhand="weak"', '카드 그대로');
    includes(html, 'data-backhand-guard="on"', '안전 모드 표시');
    includes(html, 'data-backhand-guard-line', '안전 안내 줄');
    var seg = html.slice(html.indexOf('data-backhand='), html.indexOf('</details></div>', html.indexOf('data-backhand=')));
    includes(seg, '라켓 없이 어깨 회전 폼', '가벼운 드릴');
    includes(seg, '사이드암·언더핸드 감각', '가벼운 감각');
    excludes(seg, '딥 백핸드', '강한 드릴 없음');
    excludes(seg, '10개 × 3세트', '강한 세트 없음');
  });

  test('v1.175 화면: 꺼진 날은 카드도 자리도 만들지 않는다', function () {
    var draft = { date: U.ymd(), cond: 7, intensity: 5, minutes: 40, done: ['코어'], pain: [], weakness: ['서브'], note: '가벼운 스트록 위주' };
    var an = analyze(draft);
    eq(an.backhand.on, false, '꺼짐');
    var html = BM.views.log.render(logState(an, draft));
    excludes(html, 'data-backhand', '카드 없음');
    excludes(html, 'data-fold="backhand"', '접힘도 없음');
    excludes(html, '백핸드 하이클리어', '제목도 없음');
    excludes(detailSummary(html), '백핸드 하이클리어', '요약에도 없음');
  });

  /* =========================================================
   * 3. 버전 · 보호
   * ========================================================= */

  test('v1.175 버전: sw · app · push · 3D rev · 스타일 캐시 · TWA · README · 테스트 목록', function () {
    includes(readRoot('sw.js'), "var VERSION = 'bm-v1.216.0'", '서비스워커 버전');
    includes(readRoot('app.js'), "version: 'v1.216.0'", '앱 버전');
    includes(readRoot('js/push.js'), "version: 'v1.216.0'", '푸시 버전');
    includes(readRoot('js/racket3d.js'), "var REV = '1.216.0'", '3D 모듈 버전');
    includes(readRoot('index.html'), 'styles.css?v=20261222-4', '스타일 캐시 키');
    var twa = JSON.parse(readRoot('twa-manifest.json'));
    eq(twa.appVersionName, '1.216.0', 'TWA 이름');
    eq(twa.appVersion, '1.216.0', 'TWA appVersion');
    eq(twa.appVersionCode, 211, 'TWA 코드(직전 170 + 1)');
    includes(readRoot('README.md'), 'bm-v1.189.0', 'README 변경 이력');
    includes(readRoot('test/run.js'), 'test/ux1212-1600.test.js', '테스트 목록');
    includes(readRoot('sw.js'), 'v=20261212-3', 'sw 이력의 스타일 캐시 키');
  });

  test('v1.175 보호: 새 코드·문구에 실존 선수 이름·시트 ID 가 없다', function () {
    ['js/ai.js', 'js/views/log.js', 'sw.js'].forEach(function (f) {
      var src = readRoot(f);
      ['김원호', '안세영', '서승재'].forEach(function (n) {
        excludes(src, n, f + ' 에 ' + n + ' 없음');
      });
    });
    var ai = readRoot('js/ai.js');
    includes(ai, '[KIM14] 김호묵·우상연', 'KIM14 근거 목록');
    includes(ai, '[HUANG02] Huang K-S.', 'HUANG02 근거 목록');
    excludes(ai, '1sqxAM6eskBYS03s', '시트 ID 하드코딩 없음');
    includes(readRoot('js/views/log.js'), 'backhandBlock(an && an.backhand)', '화면 배선');
    includes(ai, 'backhandGuide: backhandGuide', '모듈 공개');
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
