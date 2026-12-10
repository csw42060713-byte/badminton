/* ============================================================
 * test/v1146.test.js — bm-v1.162.0
 *   🎯 스매시 타점·점프 힘 — "스매시가 뜨거나 네트에 걸린다" 싶을 때의 AI 코칭
 *
 *   제보: 체전 1등 선수 현장 기준 (2026-12-06 자정 AI 인터뷰)
 *     "'오늘따라 스매시가 자꾸 뜨거나 네트에 걸린다' 싶을 때 코트에서 제일 먼저 점검하는 것"
 *       → ① 타점 위치  →  ② 다리 점프 힘
 *
 *   근거
 *     · Towler & King (2023), Int J Racket Sports Sci 5(1):47-56, DOI 10.30827/ijrss.33248 —
 *       국제대회 남 26·여 26명 3D. 타점 높이 남 2.90m(신장 1.82m의 1.59배)·여 2.46m(1.71m의 1.44배),
 *       타점이 높을수록 셔틀이 6° 더 아래로 꽂힘(13.3° vs 7.3°), 점프 높이 남 53.6cm.
 *     · Cheng et al. (2024), Sports Health 17(1):126-134, DOI 10.1177/19417381241245908 —
 *       피로 뒤 수직 점프 높이 3~4cm 감소 → 같은 동작인데 타점이 내려갑니다.
 *
 *   이 파일이 지키는 약속
 *     1) 타점·점프 근거(신장 대비 타점 · 피로 시 점프 감소)와 출처가 stats·참고 한 줄에 남는다
 *     2) 발동 — 약점 스매시(점프 스매시 포함)·후위·타점, 메모 스매시·타점·점프, 메모 '네트'+뜨/걸리
 *     3) 꺼짐 — 네트 앞 연습만 적은 날 · 아무 신호 없는 날(예전 화면 그대로)
 *     4) 순서 — ① 타점 위치 → ② 다리 점프 힘, 드릴 3개, 하체·고강도 날은 ②부터
 *     5) 일지 분석 — 진단 6개 이하 · 회복 처방 한 줄 · 통증 날에도 줄이 남는다 · 같은 입력 같은 결과
 *     6) 화면 — '자세히 보기' 안, 새 접기 없음 · 코트 말투(어려운 말·실존 선수 이름 없음)
 *     7) 버전 동기화 (sw · app · push · 3D rev · 스타일 캐시 · TWA · README · 테스트 목록)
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

  function analyze(draft) {
    var d = draft || {};
    return BM.ai.analyze({
      draft: d, records: d.records || [], level: d.level || 'C조',
      discipline: d.discipline || '복식', nick: d.nick || '승우'
    });
  }

  function guide(draft) {
    return analyze(draft).smashPoint;
  }

  function logState(an) {
    var rows = BM.fixtures.demo();
    var key = 'u_test_me';
    var me = { key: key, nick: '나래', level: 'C조', discipline: '복식', theme: { theme: 'th_def' } };
    return {
      ready: true, mode: 'local', me: me, rows: rows,
      data: BM.store.derive(rows, key),
      drafts: { log: { date: U.ymd(), cond: 6, intensity: 7, minutes: 70, done: [], pain: [], weakness: [], note: '스매시가 자꾸 뜨고 네트에 걸렸다' } },
      ui: { tab: 'log', matchFilter: { level: '전체', region: '전체', discipline: '전체' } },
      analysis: an, queue: [], locks: {}, syncState: 'idle', syncError: null, lastSync: '',
      stats: { writes: 0, blocked: 0, failed: 0 }
    };
  }

  /* 사용자가 읽는 글에 나오면 안 되는 어려운 말 (v1.28 규칙 그대로) */
  var HARD = ['OR ', 'p <', 'FR240', 'GIRD', '저측굴곡', 'HRmax', 'ACWR', 'RPE', 'IRR', 'ρ',
    'Spearman', '모멘트', '구심성', '원심성', '관절낭', '슬리퍼', '견갑', '내회전', '외회전'];

  function banText(text, where) {
    HARD.forEach(function (w) {
      excludes(text, w, where + ' → "' + w + '" 없음');
    });
  }

  function plain(html) {
    return String(html).replace(/<[^>]*>/g, ' ');
  }

  /* =========================================================
   * 1. 근거 · 출처
   * ========================================================= */
  test('v1.144 타점: 신장 대비 타점·피로 점프 감소·출처가 그대로다', function () {
    var S = BM.ai.SMASH_POINT_STATS;
    eq(S.contactRatioMin, 1.44, '타점 = 키의 1.44배(내부)');
    eq(S.contactRatioMax, 1.59, '타점 = 키의 1.59배(내부)');
    eq(S.steeperDeg, 6, '타점이 높으면 6° 더 아래로');
    eq(S.jumpHeightCm, 53.6, '점프 높이 53.6cm');
    eq(S.jumpDropCm, 3, '피로 뒤 점프 3cm');
    eq(S.jumpDropCmMax, 4, '피로 뒤 점프 4cm');
    eq(S.hardIntensity, 8, '고강도 기준');
    eq(S.longMinutes, 90, '긴 날 기준');

    var s = guide({ cond: 6, intensity: 7, minutes: 70, weakness: ['스매시'] });
    includes(s.source, '10.30827/ijrss.33248', 'Towler 2023 DOI');
    includes(s.source, '10.1177/19417381241245908', 'Cheng 2024 DOI');
    includes(s.sourceShort, '현장 기준', '작은 출처 한 줄');
    includes(s.sourceShort, 'Towler 2023', '짧은 출처에 논문 이름');
    includes(s.sourceShort, 'Cheng 2024', '짧은 출처에 피로 연구');
    eq(s.title, '스매시 타점·점프 힘', '이름');
    includes(s.label, '점검 2단계', '라벨');
    eq(s.minutes, 10, '약 10분');
  });

  /* =========================================================
   * 2. 발동 — 켜지는 날
   * ========================================================= */
  test('v1.144 발동: 약점·메모의 스매시 신호에 켜진다', function () {
    ['스매시', '점프 스매시', '후위', '타점'].forEach(function (w) {
      var g = guide({ cond: 7, intensity: 5, minutes: 50, weakness: [w] });
      eq(g.on, true, '약점: ' + w);
      eq(g.level, 'weak', '약점 단계: ' + w);
    });

    ['오늘 스매시가 자꾸 떴다', '타점이 자꾸 뒤로 밀린다', '점프 스매시 연습'].forEach(function (note) {
      var g = guide({ cond: 7, intensity: 5, minutes: 50, weakness: [], note: note });
      eq(g.on, true, '메모: ' + note);
      eq(g.level, 'note', '메모 단계: ' + note);
    });

    var net = guide({ cond: 7, intensity: 5, minutes: 50, weakness: [], note: '스매시가 네트에 걸렸다' });
    eq(net.on, true, '메모 네트에 걸림');
    eq(net.level, 'note', '네트 단계');
    eq(net.why[0].indexOf('메모'), 0, '이유에 메모');
  });

  /* =========================================================
   * 3. 꺼지는 날 — 예전 화면 그대로
   * ========================================================= */
  test('v1.144 발동: 네트 앞 연습만 적은 날·아무 신호 없는 날은 꺼진다', function () {
    var netOnly = guide({ cond: 7, intensity: 6, minutes: 60, weakness: [], note: '네트 앞 연습 많이 함' });
    eq(netOnly.on, false, '네트만 있으면 꺼짐');
    eq(netOnly.level, '', '단계 없음');
    eq(netOnly.items.length, 0, '점검 없음');
    eq(netOnly.drills.length, 0, '드릴 없음');
    eq(netOnly.reason, '', '이유 문장 없음');

    var none = guide({ cond: 7, intensity: 5, minutes: 40, weakness: ['헤어핀'], note: '가벼운 스트록' });
    eq(none.on, false, '신호 없음');

    var offAn = analyze({ cond: 7, intensity: 5, minutes: 40, weakness: ['헤어핀'], note: '가벼운 스트록' });
    excludes(offAn.insights.map(function (i) { return i.label; }).join('|'), '스매시 타점', '꺼진 날 진단 없음');
    excludes(offAn.care.rehab.join(' '), '타점 잡기', '꺼진 날 처방 없음');
  });

  /* =========================================================
   * 4. 순서 — ① 타점 → ② 점프, 드릴
   * ========================================================= */
  test('v1.144 코칭: ① 타점 위치 → ② 다리 점프 힘 순서와 타점 되찾기 드릴 3개', function () {
    var s = guide({ cond: 7, intensity: 6, minutes: 60, weakness: ['스매시'] });
    eq(s.items.length, 2, '점검 2단계');
    includes(s.items[0].name, '① 타점 위치', '① 타점');
    includes(s.items[1].name, '② 다리 점프 힘', '② 점프 힘');
    /* 뜨는 원인 = 뒤에서 맞음 / 걸리는 원인 = 낮거나 늦음 */
    includes(s.items[0].how, '뒤로 밀렸으면', '뒤에서 맞으면 뜬다');
    includes(s.items[0].how, '뜨고', '뜨는 증상');
    includes(s.items[0].how, '네트에 걸려요', '네트에 걸림');
    includes(s.items[0].how, '낮게·늦게', '낮거나 늦게');
    includes(s.items[1].how, '최고점', '점프 최고점');
    includes(s.items[1].how, '내려오면서 치면', '내려오면 타점 하락');
    includes(s.items[1].how, '다리 힘이 빠진 신호', '하체 피로 신호');

    eq(s.drills.length, 3, '드릴 3개');
    includes(s.drills[0].name, '타점 잡기', '① 드릴');
    includes(s.drills[0].sets, '10개 × 2', '① 세트');
    includes(s.drills[1].name, '점프 최고점 스매시', '② 드릴');
    includes(s.drills[2].name, '무릎 앉히기 리듬', '③ 드릴');
    includes(s.drills[0].how, '라켓을 어깨 위로 먼저', '타점 감각');
    includes(s.drills[1].how, '1초 버티기', '착지 버티기');

    /* 받침에 맞는 조사 — '타점를'처럼 어색하게 읽히지 않는다 */
    var contact = guide({ cond: 7, intensity: 6, minutes: 60, weakness: ['타점'] });
    includes(contact.reason, '타점을 약점으로', '타점 + 을');
    var back = guide({ cond: 7, intensity: 6, minutes: 60, weakness: ['후위'] });
    includes(back.reason, '후위를 약점으로', '후위 + 를');
    var note = guide({ cond: 7, intensity: 6, minutes: 60, weakness: [], note: '스매시가 네트에 걸려' });
    includes(note.brief, '’ 신호는', '조사 없이 읽히는 진단 줄');
  });

  test('v1.144 코칭: 하체 통증·센 날은 ② 점프 힘부터 보고 점프 스매시를 줄인다', function () {
    var knee = guide({ cond: 6, intensity: 9, minutes: 60, weakness: ['스매시'], pain: ['무릎'] });
    eq(knee.tired, true, '지친 날');
    includes(knee.reason, '무릎', '통증 부위');
    includes(knee.reason, '②부터', '②부터 확인');
    includes(knee.advice, '절반으로', '점프 스매시 줄이기');
    includes(knee.brief, '절반으로', '진단 한 줄에도');

    var load = guide({ cond: 6, intensity: 9, minutes: 60, weakness: ['스매시'], pain: [] });
    eq(load.tired, true, '강도 9');
    includes(load.reason, '다리가 지친 날', '센 날 안내');

    var light = guide({ cond: 7, intensity: 5, minutes: 60, weakness: ['스매시'], pain: [] });
    eq(light.tired, false, '가벼운 날');
    excludes(light.advice, '절반으로', '가벼운 날은 줄이지 않음');

    [knee, load, light].forEach(function (s) {
      banText(s.reason, '이유 문장');
      banText(s.advice, '오늘 할 것');
      banText(s.brief, '진단 한 줄');
      banText(s.items.map(function (i) { return i.name + ' ' + i.how; }).join(' '), '점검');
      banText(s.drills.map(function (d) { return d.name + ' ' + d.how; }).join(' '), '드릴');
    });
  });

  /* =========================================================
   * 5. 일지 분석 연결
   * ========================================================= */
  test('v1.144 분석: 진단 한 줄이 서고, 진단은 6개를 넘지 않는다', function () {
    var an = analyze({ cond: 6, intensity: 7, minutes: 70, weakness: [], note: '스매시가 자꾸 뜨고 네트에 걸렸다' });
    var row = an.insights.filter(function (i) { return i.label === '스매시 타점·점프 힘'; })[0];
    ok(row, '진단에 스매시 타점·점프 힘');
    includes(row.detail, '① 타점', '진단 문장 ①');
    includes(row.detail, '② 다리 점프 힘', '진단 문장 ②');
    ok(an.insights.length <= 6, '진단 6개 이하: ' + an.insights.length);
    banText(row.detail, '진단 문장');

    /* 통증·고강도로 진단이 가득 찬 날에도 이 줄은 남는다 */
    var full = analyze({ cond: 2, intensity: 9, minutes: 120, weakness: ['스매시'], pain: ['무릎'], note: '스매시가 자꾸 떴다' });
    ok(full.insights.some(function (i) { return i.label === '스매시 타점·점프 힘'; }), '지친 날에도 진단 한 줄');
    ok(full.insights.length <= 6, '지친 날도 6개 이하');
  });

  test('v1.144 분석: 회복 처방에 타점 되찾기 한 줄, 통증 날에도 남는다', function () {
    var an = analyze({ cond: 7, intensity: 6, minutes: 60, weakness: ['스매시'] });
    includes(an.care.rehab.join(' '), '스매시 타점 점검', '회복 처방');

    var knee = analyze({ cond: 6, intensity: 9, minutes: 60, weakness: ['스매시'], pain: ['무릎'] });
    includes(knee.care.rehab.join(' '), '타점 잡기 10개 × 2', '통증 날에도 타점 되찾기');
    includes(knee.care.rehab[0], '바로 코트를 멈추고', '통증 기준은 여전히 맨 앞');
    ok(knee.care.rehab.length <= 6, '처방 6줄 이하');
  });

  test('v1.144 분석: 기존 드릴·처방·같은 입력 같은 결과가 그대로다', function () {
    var an = analyze({ cond: 6, intensity: 9, minutes: 110, weakness: ['스매시'], pain: [] });
    eq(an.drills.drills.length, 3, '추천 드릴은 여전히 3개');
    ok(JSON.parse(an.sheetPatch['추천드릴']).drills.length === 3, '추천드릴 JSON 3개');
    var care = JSON.parse(an.sheetPatch['맞춤처방']);
    ok(care.rehab && care.stretch && care.mental && care.warmup, '맞춤처방 JSON 모양 그대로');
    excludes(JSON.stringify(an), 'undefined', 'undefined 없음');
    excludes(JSON.stringify(an), 'null', 'null 없음');
    eq(JSON.stringify(analyze({ cond: 6, intensity: 7, minutes: 70, weakness: ['스매시'], note: '뜬다' })),
      JSON.stringify(analyze({ cond: 6, intensity: 7, minutes: 70, weakness: ['스매시'], note: '뜬다' })), '같은 입력 같은 결과');

    /* 어깨 브레이크(v1.143)는 그대로 — 스매시 약점 날 세 동작도 함께 뜬다 */
    var sh = analyze({ cond: 6, intensity: 6, minutes: 60, weakness: ['스매시'], pain: [] });
    eq(sh.shoulderBrake.on, true, '어깨 브레이크 유지');
    eq(sh.shoulderBrake.items.length, 3, '어깨 세 동작 유지');
  });

  /* =========================================================
   * 6. 화면 — 자세히 보기 안, 새 접기 없음
   * ========================================================= */
  test('v1.144 화면: 자세히 보기 안에 점검 2단계와 드릴이 뜬다', function () {
    var an = analyze({ level: 'B조', cond: 6, intensity: 7, minutes: 70, weakness: [], note: '스매시가 자꾸 뜨고 네트에 걸렸다' });
    var html = BM.views.log.render(logState(an));
    var strip = plain(html);
    includes(html, 'data-fold="ai-detail"', '자세히 보기 접기');
    includes(html, 'data-smash-point="note"', '스매시 타점 카드');
    includes(strip, '스매시 타점·점프 힘', '카드 제목');
    includes(strip, '코트에서 이 순서로 점검', '점검 소제목');
    includes(strip, '① 타점 위치', '① 점검');
    includes(strip, '② 다리 점프 힘', '② 점검');
    includes(strip, '타점 되찾기 드릴', '드릴 소제목');
    includes(strip, '타점 잡기', '드릴 이름');
    includes(strip, '오늘 이렇게', '오늘 할 것');
    includes(strip, 'Towler 2023', '참고 한 줄');
    banText(strip, '화면 본문');
    var folds = (html.match(/data-smash-point=/g) || []).length;
    eq(folds, 1, '카드 1개');
  });

  test('v1.144 화면: 약점 스매시 날에도 뜨고, 꺼진 날에는 없다', function () {
    var weak = analyze({ level: 'C조', cond: 7, intensity: 6, minutes: 60, weakness: ['스매시'], pain: [] });
    var html = BM.views.log.render(logState(weak));
    includes(html, 'data-smash-point="weak"', '약점 날 카드');

    var off = analyze({ level: 'C조', cond: 7, intensity: 5, minutes: 40, weakness: ['헤어핀'], note: '가벼운 스트록' });
    var offHtml = BM.views.log.render(logState(off));
    excludes(offHtml, 'data-smash-point', '꺼진 날 카드 없음');
    excludes(plain(offHtml), '타점 되찾기 드릴', '꺼진 날 드릴 없음');
  });

  test('v1.144 보호: 새 코드·문구에 실존 선수 이름이 없다', function () {
    if (!hasNode) return;
    var s = readRoot('js/ai.js') + readRoot('js/views/log.js');
    ['김원호', '안세영', '서승재'].forEach(function (n) {
      excludes(s, n, 'ai·log 에 ' + n + ' 없음');
    });
  });

  /* =========================================================
   * 7. 버전
   * ========================================================= */
  test('v1.144 버전: sw · app · push · 3D rev · 스타일 캐시 · TWA · README · 테스트 목록', function () {
    if (!hasNode) return;
    includes(readRoot('sw.js'), "var VERSION = 'bm-v1.167.0'", 'sw 버전');
    includes(readRoot('app.js'), "version: 'v1.167.0'", 'app 버전');
    includes(readRoot('js/push.js'), "version: 'v1.167.0'", 'push 버전');
    includes(readRoot('js/racket3d.js'), "var REV = '1.167.0'", '3D 모듈');
    includes(readRoot('index.html'), 'styles.css?v=20261210-2', '스타일 캐시 키');
    var twa = JSON.parse(readRoot('twa-manifest.json'));
    eq(twa.appVersionName, '1.167.0', 'TWA 이름');
    eq(twa.appVersion, '1.167.0', 'TWA 버전');
    eq(twa.appVersionCode, 161, 'TWA 코드');
    includes(readRoot('README.md'), 'bm-v1.167.0', 'README 변경 이력');
    includes(readRoot('README.md'), '10.30827/ijrss.33248', 'README에 타점 논문 DOI');
    includes(readRoot('test/run.js'), 'test/v1146.test.js', '테스트 목록');
    includes(readRoot('js/ai.js'), '10.30827/ijrss.33248', '코드 주석에 DOI');
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
