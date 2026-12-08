/* ============================================================
 * test/v1151.test.js — bm-v1.156.0
 *   16시 AI 고도화 — ① 하루 여러 경기 '경기 사이 회복·보충'
 *                        ② 발목 재발 방지 '균형 3단계'
 *
 *   근거
 *   · Thomas D.T., Erdman K.A., Burke L.M., <Nutrition and Athletic Performance>,
 *     Med Sci Sports Exerc 48(3):543-568, 2016 (DOI 10.1249/MSS.0000000000000852)
 *     — ACSM·AND·DC 공동 포지션. 경기 1~4시간 전 탄수화물 1~4 g/kg,
 *       1~2.5시간 운동 중 30~60 g/h, 회복 8시간 이내 1.0~1.2 g/kg/h.
 *   · Vriend I., Gouttebarge V., van Mechelen W., Verhagen E.A.L.M.,
 *     <Neuromuscular training is effective to prevent ankle sprains in a sporting population>,
 *     JISAKOS 1:202-213, 2016 (DOI: 10.1136/jisakos-2016-000062)
 *     — 30편(24 RCT). 균형 훈련 포함 신경근 훈련 RR 0.60 (95%CI 0.51~0.71),
 *       이전에 접질린 선수 RR 0.69 (95%CI 0.49~0.98) = 약 31% 감소, 균형 훈련만으로도 효과.
 *   · Fong et al., J Sport Health Sci 12(1):139-144, 2023 (DOI: 10.1016/j.jshs.2021.03.007)
 *     — 측후방 스텝의 앞발 착지가 급성 외측 염좌 메커니즘.
 *
 *   이 파일이 지키는 약속
 *     1) 논문 수치·DOI가 stats·참고 논문 한 줄에 남아 있다
 *     2) 발동 조건 — 경기 사이는 '하루 2경기 이상'에서만, 발목은 '발목·발 통증' 또는 메모의 접질 이야기에서만
 *     3) 꺼지는 조건 — 1경기·신호 없는 날은 예전 화면 그대로
 *     4) 화면 — 새 접기를 만들지 않고 기존 접기(오늘 컨디션 케어 · 관절 보호 체크) 안에 붙는다
 *     5) 코트 말투 — 화면 글에 RR·95%CI·p 값 같은 통계 기호가 없다
 *     6) 버전 동기화 (sw · app · push · 3D rev · TWA · README · 테스트 목록)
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

  function games(n, lastLoss) {
    var out = [];
    for (var i = 0; i < n; i++) out.push({ a: i === n - 1 && lastLoss ? 17 : 21, b: i === n - 1 && lastLoss ? 21 : 16 });
    return out;
  }

  function analyze(draft) {
    var d = draft || {};
    return BM.ai.analyze({
      draft: d, records: d.records || [], level: d.level || 'C조',
      discipline: d.discipline || '복식', nick: d.nick || '승우'
    });
  }

  function stateFor(an, draft) {
    var d = draft || { date: U.ymd(), cond: 6, intensity: 6, minutes: 60, games: [], weakness: [], pain: [] };
    return {
      ready: true, mode: 'local',
      me: { key: 'demo_me', nick: '승우', level: 'C조', discipline: '복식', theme: {} },
      rows: [], data: { records: [], posts: [], threads: [], matchProfiles: [] },
      drafts: { log: d },
      ui: {}, analysis: an, stats: { writes: 0, blocked: 0, failed: 0 }
    };
  }

  function plain(html) {
    return String(html).replace(/<[^>]*>/g, ' ');
  }

  /* =========================================================
   * 1. 논문 근거 · 출처
   * ========================================================= */
  test('v1.151 경기 사이: ACSM 영양 포지션 수치와 DOI가 stats·출처에 그대로다', function () {
    var S = BM.ai.BETWEEN_STATS;
    eq(S.manyGames, 2, '하루 2경기부터');
    eq(S.longGames, 3, '3경기부터 긴 대회 날');
    eq(S.longMinutes, 150, '150분도 긴 대회 날');
    eq(S.restMinutes, 25, '경기 사이 25분');
    eq(S.carbPerHourG, '30~60', '운동 중 탄수화물 30~60 g/h');
    eq(S.recoveryGKgH, '1.0~1.2', '회복 1.0~1.2 g/kg/h');
    eq(S.preEventGKg, '1~4', '경기 전 1~4 g/kg');
    eq(S.jumpDropCm, 2.7, '연속 경기 점프 2.7cm↓');

    var b = analyze({ cond: 6, intensity: 7, minutes: 100, games: games(2) }).between;
    includes(b.source, '10.1249/MSS.0000000000000852', 'ACSM 2016 DOI');
    includes(b.source, 'Thomas', '저자');
    includes(b.source, 'Pang', '연속 경기 논문');
    includes(b.source, 'Abián', '수분 논문');
    includes(b.sourceShort, '참고 논문', '작은 출처 한 줄');
    eq(b.title, '경기 사이 회복·보충', '이름');
  });

  test('v1.151 발목: 균형 훈련 메타분석 수치와 DOI가 stats·출처에 그대로다', function () {
    var S = BM.ai.ANKLE_STATS;
    eq(S.nmtRR, 0.60, '신경근 훈련 RR 0.60');
    eq(S.nmtCI, '0.51~0.71', '신뢰구간');
    eq(S.prevSprainRR, 0.69, '이전 염좌 경험자 RR 0.69');
    eq(S.prevSprainCI, '0.49~0.98', '이전 염좌 신뢰구간');
    eq(S.studies, 30, '30편');
    eq(S.rcts, 24, '24 RCT');
    eq(S.balanceOnlyStudies, 14, '균형 훈련만 한 14편');
    eq(S.weeks, 4, '4주');
    eq(S.perWeek, 3, '주 3번');

    var a = analyze({ cond: 6, intensity: 5, minutes: 60, note: '발목을 접질렸어요' }).ankle;
    includes(a.source, '10.1136/jisakos-2016-000062', 'Vriend 2016 DOI');
    includes(a.source, 'Vriend', '저자');
    includes(a.source, '10.1016/j.jshs.2021.03.007', 'Fong 2021 DOI');
    includes(a.sourceShort, '참고 논문', '작은 출처 한 줄');
    eq(a.title, '발목 다시 접질리지 않게', '이름');
  });

  /* =========================================================
   * 2. 경기 사이 — 발동 조건
   * ========================================================= */
  test('v1.151 경기 사이: 하루 2경기부터 켜지고 1경기·0경기는 그대로', function () {
    var off = analyze({ cond: 6, intensity: 7, minutes: 90, games: games(1) }).between;
    eq(off.on, false, '1경기는 꺼짐');
    eq(off.steps.length, 0, '단계 없음');
    eq(analyze({ cond: 6, intensity: 6, minutes: 90 }).between.on, false, '경기 없음');

    var two = analyze({ cond: 6, intensity: 7, minutes: 90, games: games(2) }).between;
    eq(two.on, true, '2경기 켜짐');
    eq(two.level, 'multi', '2경기 단계');
    eq(two.games, 2, '경기 수');
    eq(two.label, '2경기 사이', '표시');
    eq(two.steps.length, 4, '기본 4단계');

    var three = analyze({ cond: 6, intensity: 7, minutes: 100, games: games(3, true) }).between;
    eq(three.level, 'long', '3경기는 긴 대회 날');
    eq(three.steps.length, 5, '긴 날은 회복 식사 한 단계 더');
    includes(three.steps[4].name, '4시간 안에', '마무리 식사 단계');

    var longMin = analyze({ cond: 6, intensity: 8, minutes: 170, games: games(2) }).between;
    eq(longMin.level, 'long', '150분 이상도 긴 대회 날');
  });

  test('v1.151 경기 사이: 다리 올리기 → 탄수화물 → 다시 깨우기 순서로 안내한다', function () {
    var b = analyze({ cond: 6, intensity: 7, minutes: 90, games: games(2) }).between;
    includes(b.steps[0].name, '3분 걷기', '① 바로 앉지 않기');
    includes(b.steps[1].name, '다리 올리고 10분', '② 다리 올리기');
    includes(b.steps[2].name, '탄수화물 30~60g', '③ 경기 사이 탄수화물');
    includes(b.steps[2].how, '바나나', '쉬운 음식 예시');
    includes(b.steps[3].name, '다시 깨우기', '④ 리워밍');
    includes(b.reason, '2~3cm', '연속 경기 점프 저하');
    includes(b.note, '1시간', '다음 경기까지 남은 시간 기준');
  });

  /* =========================================================
   * 3. 발목 — 발동 조건
   * ========================================================= */
  test('v1.151 발목: 발목·발 통증이면 통증 단계, 메모의 접질 이야기면 메모 단계', function () {
    var pain = analyze({ cond: 6, intensity: 5, minutes: 60, pain: ['발목'] });
    eq(pain.ankle.on, true, '발목 통증');
    eq(pain.ankle.level, 'pain', '통증 단계');
    includes(pain.ankle.reason, '바로 코트를 멈추고', '통증 규칙 먼저');
    includes(pain.ankle.note, '진료', '붓기 크면 진료');

    eq(analyze({ cond: 6, intensity: 5, minutes: 60, pain: ['발'] }).ankle.level, 'pain', '발 통증도 같은 단계');

    ['발목을 접질렸다', '삐끗했다', '발목이 안 좋아요'].forEach(function (note) {
      var a = analyze({ cond: 6, intensity: 5, minutes: 60, note: note }).ankle;
      eq(a.on, true, '메모: ' + note);
      eq(a.level, 'note', '메모 단계: ' + note);
    });

    var off = analyze({ cond: 6, intensity: 5, minutes: 60, note: '오늘은 드라이브 연습' }).ankle;
    eq(off.on, false, '관계없는 메모는 꺼짐');
    eq(analyze({ cond: 7, intensity: 6, minutes: 60, weakness: ['드라이브'] }).ankle.on, false, '평범한 날 꺼짐');
  });

  test('v1.151 발목: 4단계 프로그램 — 한 발 서기부터 밴드 버티기까지, 통증 3/10 기준', function () {
    var a = analyze({ cond: 6, intensity: 5, minutes: 60, note: '접질렸다' }).ankle;
    eq(a.steps.length, 4, '4단계');
    includes(a.steps[0].name, '한 발 서기 30초', '① 한 발 서기');
    includes(a.steps[1].name, '눈 감고', '② 눈 감고');
    includes(a.steps[2].name, '옆으로 뻗었다', '③ 방향 전환 비슷하게');
    includes(a.steps[3].name, '밴드', '④ 발목 바깥 힘');
    includes(a.note, '3/10', '통증 기준');
    includes(a.reason, '30%', '재발 위험 감소');
  });

  /* =========================================================
   * 4. 화면 — 새 접기 없이 기존 접기 안에
   * ========================================================= */
  test('v1.151 화면: 2경기 이상인 날은 오늘 컨디션 케어 안에 경기 사이 카드가 붙는다', function () {
    var draft = { date: U.ymd(), cond: 6, intensity: 7, minutes: 90, games: games(2), weakness: [], pain: [] };
    var an = analyze(draft);
    var html = BM.views.log.render(stateFor(an, draft));
    includes(html, 'data-fold="state"', '컨디션 케어 접기');
    includes(html, 'data-between="multi"', '경기 사이 카드');
    includes(html, '경기 사이 회복·보충 · 2경기 사이', '카드 제목');
    includes(html, '다리 올리고 10분', '단계가 화면까지');
    includes(html, '바나나 한 개', '쉬운 음식 예시');
    includes(html, '참고 논문', '출처 한 줄');
    eq((html.match(/data-fold="state"/g) || []).length, 1, '새 접기를 만들지 않음');
  });

  test('v1.151 화면: 발목 통증·접질 메모가 있으면 관절 보호 접기 안에 균형 카드가 붙는다', function () {
    var draft = { date: U.ymd(), cond: 6, intensity: 5, minutes: 60, weakness: [], pain: ['발목'] };
    var an = analyze(draft);
    var html = BM.views.log.render(stateFor(an, draft));
    includes(html, 'data-ankle="pain"', '발목 카드(통증)');
    includes(html, '발목 다시 접질리지 않게', '카드 제목');
    includes(html, '한 발 서기 30초', '1단계가 화면까지');
    includes(html, '밴드로 발목 바깥으로', '4단계가 화면까지');
    includes(html, '발목 균형', '접기 요약에 표시');
    includes(html, 'data-fold="guard"', '관절 보호 접기');
    eq((html.match(/data-fold="guard"/g) || []).length, 1, '관절 보호 접기는 한 칸');

    var noteDraft = { date: U.ymd(), cond: 6, intensity: 5, minutes: 60, weakness: [], pain: [], note: '발목을 접질렸다' };
    var noteAn = analyze(noteDraft);
    includes(BM.views.log.render(stateFor(noteAn, noteDraft)), 'data-ankle="note"', '메모로 켜진 날도 카드');
  });

  test('v1.151 화면: 신호가 없는 날은 예전 화면 그대로 — 카드도 요약도 안 생긴다', function () {
    var draft = { date: U.ymd(), cond: 7, intensity: 5, minutes: 50, games: games(1), weakness: ['드라이브'], pain: [], note: '' };
    var an = analyze(draft);
    var html = BM.views.log.render(stateFor(an, draft));
    excludes(html, 'data-between=', '경기 사이 카드 없음');
    excludes(html, 'data-ankle=', '발목 카드 없음');
    excludes(html, '경기 사이 회복', '문구 없음');
    excludes(html, '발목 다시 접질리지', '문구 없음');
  });

  test('v1.151 문구: 화면 글에 통계 기호·논문 용어가 없다', function () {
    var draft = { date: U.ymd(), cond: 5, intensity: 8, minutes: 120, games: games(3, true), pain: ['발목'], weakness: ['스매시'] };
    var an = analyze(draft);
    var text = plain(BM.views.log.render(stateFor(an, draft)));
    ['RR ', '95%CI', 'p <', 'DOI', 'kg/h', 'g/kg', '저측굴곡', '신경근'].forEach(function (w) {
      excludes(text, w, '화면에 ' + w + ' 없음');
    });
    includes(text, '참고 논문', '출처는 참고 논문 줄로만');
  });

  /* =========================================================
   * 5. 버전 · 보호
   * ========================================================= */
  test('v1.151 버전: sw · app · push · 3D rev · TWA · README · 테스트 목록', function () {
    includes(readRoot('sw.js'), "var VERSION = 'bm-v1.156.0'", '서비스워커 버전');
    includes(readRoot('app.js'), "version: 'v1.156.0'", '앱 버전');
    includes(readRoot('js/push.js'), "version: 'v1.156.0'", '푸시 버전');
    includes(readRoot('js/racket3d.js'), "var REV = '1.156.0'", '3D 모듈 버전');
    var twa = JSON.parse(readRoot('twa-manifest.json'));
    eq(twa.appVersionName, '1.156.0', 'TWA 이름');
    eq(twa.appVersion, '1.156.0', 'TWA appVersion');
    eq(twa.appVersionCode, 150, 'TWA 코드');
    includes(readRoot('README.md'), 'bm-v1.156.0', 'README 변경 이력');
    includes(readRoot('test/run.js'), 'test/v1151.test.js', '테스트 목록');
  });

  test('v1.151 보호: 새 코드·문구에 실존 선수 이름이 없다', function () {
    var src = readRoot('js/ai.js') + readRoot('js/views/log.js');
    ['김원호', '안세영', '서승재'].forEach(function (name) {
      excludes(src, name, '실존 선수 이름 없음: ' + name);
    });
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
