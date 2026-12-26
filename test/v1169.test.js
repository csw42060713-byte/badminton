/* ============================================================
 * test/v1169.test.js — bm-v1.175.0 AI 고도화 (2026-12-10 저녁)
 *
 *   같은 자세, 다른 타구 — 기만(속임수) 읽기·쓰기 (DECEPTION / deceptionGuide)
 *     · 근거 [PARK19] Park et al., Perception 48(4):330-337, 2019
 *       (DOI: 10.1177/0301006619837874) — 숙련 12명·미숙련 12명.
 *       라켓·손목 움직임이 보이면 기만도 잘 갈랐지만, 얼굴·시선(겉모습)이 강조되면
 *       기만 방향 맞히기 정확도가 떨어졌습니다(p = .050).
 *     · 근거 [RYU18] Ryu et al., Front Psychol 9:1132, 2018 (DOI: 10.3389/fpsyg.2018.01132)
 *       초심 36명(분석 33명), 3일 · 영상 90개 × 4회 — 흐리게(겉모습을 뺀) 본 그룹이
 *       기만 간파에서 대조군보다 좋아졌고(p = 0.005) 1주 뒤에도 남았습니다(p = 0.020).
 *     · 근거 [ELG14] El-Gizawy & Akl, Journal of Sports Research 1(3):49-56, 2014
 *       런던올림픽 결선 6경기 230개 스매시 — 상대 반응 시작까지 기만 없음 115.16ms,
 *       팔 기만 174.29ms, 복합 기만 281.16ms.
 *     · 근거 [LIAO14] Liao et al., ISBS Proceedings, 2014 — 리버스 슬라이스 드롭은
 *       어깨 벌림이 스매시 준비 자세와 비슷합니다.
 *     · 발동: 약점 드롭·클리어 · 메모(기만·속임·페이크·같은 자세·눈속임·가짜)
 *     · 화면: '자세히 보기' 안 리시브 카드 뒤(data-deception, 접힌 상세)
 *   버전(bm-v1.175.0 · styles v=20261212-1 · TWA 167) · 실존 선수 이름·비밀값 보호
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

  /* =========================================================
   * 1. 기만 — 근거 수치 · 발동 조건 · 문장
   * ========================================================= */

  test('v1.169 기만: 근거 수치가 한 곳에 모여 있다(기만 없음 115ms · 팔 174ms · 복합 281ms)', function () {
    var C = BM.ai.DECEPTION;
    eq(Math.round(C.noDeceptionMs), 115, '기만 없는 스매시 반응');
    eq(Math.round(C.armMs), 174, '팔 기만');
    eq(Math.round(C.complexMs), 281, '복합 기만');
    ok(C.complexMs > C.armMs && C.armMs > C.noDeceptionMs, '복합 > 팔 > 없음 순서');
    eq(C.smashes, 230, '230개 스매시');
    eq(C.matches, 6, '결선 6경기');
    eq(C.trainDays, 3, '흐린 눈 훈련 3일');
    eq(C.trainClips, 90, '영상 90개');
    eq(C.trainN, 36, '참가 36명');
    eq(C.keepDays, 7, '1주 뒤 유지');
    eq(C.skilledN, 12, '숙련 12명');
    eq(C.lessN, 12, '미숙련 12명');
    includes(C.source, '10.1177/0301006619837874', 'Park DOI');
    includes(C.source, '10.3389/fpsyg.2018.01132', 'Ryu DOI');
    includes(C.source, '10.18488/journal.90/2014.1.3/90.3.49.56', 'El-Gizawy DOI');
    includes(C.sourceShort, '참고 논문', '참고 논문 한 줄');
    eq(BM.ai.DECEPTION_STATS.noDeceptionMs, C.noDeceptionMs, 'stats 에도 같은 수치');
    eq(BM.ai.DECEPTION_STATS.trainClips, 90, 'stats 훈련 영상 수');
  });

  test('v1.169 기만: 드롭 약점이면 켜지고 같은 백스윙·라켓면 읽기를 코트 말로 준다', function () {
    var g = BM.ai.deceptionGuide([], ['드롭'], { level: 'C조' });
    ok(g.on, '켜짐');
    eq(g.level, 'skill', '약점 단계');
    eq(g.title, '같은 자세, 다른 타구 — 기만', '카드 제목');
    includes(g.reason, '드롭을 약점으로 골랐어요', '약점 문장');
    includes(g.reason, '라켓면', '라켓면 이야기');
    ok(g.cue.length >= 5, '코치 포인트 5개 이상');
    includes(g.cue[0], '백스윙 끝까지 똑같이', '같은 백스윙');
    includes(g.cue[0], '라켓면은 마지막', '라켓면은 마지막에');
    includes(g.cue.join(' '), '얼굴·시선은 보지 말고', '읽는 쪽 — 얼굴 말고 라켓면');
    includes(g.cue.join(' '), '눈을 살짝 가늘게', '흐린 눈 읽기');
    includes(g.cue.join(' '), '복합 기만', '복합 기만');
    eq(g.drills.length, 1, '드릴 1개');
    includes(g.drills[0].name, '리버스 슬라이스 드롭', 'C조 드릴');
    includes(g.advice, '몇 개 맞혔는지', '오늘 이렇게 — 세어 보기');
    includes(g.rehabLine, '기만', '회복 처방 한 줄');
    eq(g.minutes, 10, '약 10분');
  });

  test('v1.169 기만: 클리어 약점·메모(기만·속임·페이크)로도 켜지고 문장이 달라진다', function () {
    var clear = BM.ai.deceptionGuide([], ['클리어'], { level: 'C조' });
    eq(clear.level, 'skill', '클리어 약점');
    includes(clear.reason, '클리어는 드롭·스매시와 백스윙이 거의 같아요', '클리어 문장');
    var note = BM.ai.deceptionGuide([], [], { level: 'C조', note: '상대가 페이크를 많이 써서 속았어' });
    eq(note.level, 'note', '메모 단계');
    includes(note.reason, '페이크', '메모 낱말을 그대로');
    includes(note.reason, '방향을 먼저 정하게 만드는', '기만의 정의');
    var same = BM.ai.deceptionGuide([], [], { level: 'C조', note: '같은 자세로 드롭이랑 클리어를 쳐요' });
    eq(same.level, 'note', '같은 자세 메모');
    eq(BM.ai.deceptionGuide([], ['스매시', '풋워크'], { level: 'C조' }).on, false, '드롭·클리어 아니면 꺼짐');
    eq(BM.ai.deceptionGuide([], [], { level: 'C조', note: '가벼운 스트록' }).on, false, '관계없는 메모는 꺼짐');
    eq(BM.ai.deceptionGuide(null, null, null).on, false, '인자 없이도 안전');
  });

  test('v1.169 기만: 급수마다 드릴이 다르다(초심 같은 백스윙 3구 · 자강 복합 기만)', function () {
    eq(BM.ai.deceptionTierOf('초심'), 'low', '초심 low');
    eq(BM.ai.deceptionTierOf('D조'), 'low', 'D조 low');
    eq(BM.ai.deceptionTierOf('C조'), 'mid', 'C조 mid');
    eq(BM.ai.deceptionTierOf('B조'), 'mid', 'B조 mid');
    eq(BM.ai.deceptionTierOf('A조'), 'high', 'A조 high');
    eq(BM.ai.deceptionTierOf('자강'), 'high', '자강 high');
    var low = BM.ai.deceptionGuide([], ['드롭'], { level: '초심' });
    var high = BM.ai.deceptionGuide([], ['드롭'], { level: '선수부' });
    includes(low.drills[0].name, '같은 백스윙 3구', '초심 드릴');
    includes(low.drills[0].sets, '10개 × 2세트', '초심 세트');
    includes(high.drills[0].name, '복합 기만', '자강 드릴');
    includes(high.drills[0].sets, '15개 × 3세트', '자강 세트');
    includes(high.drills[0].how, '마지막 세트는 지친 상태', '지친 끝에 확인');
  });

  test('v1.169 기만: 어깨·팔꿈치가 아픈 날은 스매시를 빼고 드롭·클리어만 시킨다', function () {
    var pain = BM.ai.deceptionGuide(['어깨'], ['드롭'], { level: 'B조' });
    includes(pain.cue.join(' '), '어깨·팔꿈치가 아픈 날은 스매시를 빼고', '코치 포인트 한 줄');
    includes(pain.advice, '스매시는 빼고', '오늘 이렇게');
    var calm = BM.ai.deceptionGuide([], ['드롭'], { level: 'B조' });
    excludes(calm.advice, '스매시는 빼고', '아픈 날에만');
    eq(calm.cue.length + 1, pain.cue.length, '아픈 날 한 줄 더');
  });

  test('v1.169 기만: 본문은 코트 말투, 출처·수치는 맨 아래 한 줄 — 순수 함수', function () {
    var g = BM.ai.deceptionGuide(['어깨'], ['드롭'], { level: 'A조', note: '페이크' });
    var body = [g.reason, g.advice, g.brief, g.note, g.cue.join(' '), g.drills[0].how].join(' ');
    excludes(body, 'DOI', '본문에 DOI 없음');
    excludes(body, 'ms', '본문에 ms 없음');
    excludes(body, 'p =', '본문에 p값 없음');
    includes(g.source, '10.1177/0301006619837874', 'Park DOI');
    includes(g.sourceShort, 'Ryu 2018 Front Psychol', '참고 논문 한 줄');
    eq(JSON.stringify(g), JSON.stringify(BM.ai.deceptionGuide(['어깨'], ['드롭'], { level: 'A조', note: '페이크' })), '순수 함수');
  });

  /* =========================================================
   * 2. analyze() 배선 · AI 화면
   * ========================================================= */

  test('v1.169 분석: 드롭 약점 날은 기만 카드가 켜지고 진단 앞쪽·회복 처방에 선다', function () {
    var an = analyze({ cond: 6, intensity: 6, minutes: 60, weakness: ['드롭'], pain: [], note: '' });
    ok(an.deception && an.deception.on, '분석 결과에 기만 카드');
    eq(an.deception.level, 'skill', '약점 단계');
    var labels = an.insights.map(function (i) { return i.label; });
    ok(labels.indexOf('기만 — 같은 자세, 다른 타구') >= 0, '진단에 한 줄: ' + labels.join(' | '));
    ok(an.insights.length <= 6, '진단 여섯 줄 안');
    ok(an.care.rehab.some(function (s) { return s.indexOf('기만') === 0; }), '회복 처방 한 줄: ' + an.care.rehab.join(' / '));
    /* 조건 없는 날은 꺼지고 진단에도 없다 */
    var m = analyze({ cond: 6, intensity: 6, minutes: 60, weakness: ['풋워크'], pain: [], note: '' });
    eq(m.deception.on, false, '조건 없는 날은 꺼짐');
    eq(m.insights.map(function (i) { return i.label; }).indexOf('기만 — 같은 자세, 다른 타구'), -1, '진단에도 없음');
  });

  test('v1.169 분석: 메모로 켜진 날은 진단 여섯 줄을 밀어내지 않고 카드로 남는다', function () {
    var an = analyze({ cond: 6, intensity: 7, minutes: 70, weakness: ['풋워크', '서브'], pain: [], note: '상대 기만에 계속 속았어' });
    eq(an.deception.on, true, '메모로 켜짐');
    eq(an.deception.level, 'note', '메모 단계');
    ok(an.insights.length <= 6, '진단 여섯 줄 안');
    /* 화면에는 카드가 있어야 한다 — 진단에서 잘려도 카드는 그대로 */
    var html = BM.views.log.render(logState(an, {
      date: U.ymd(), cond: 6, intensity: 7, minutes: 70, done: [], pain: [],
      weakness: ['풋워크', '서브'], note: '상대 기만에 계속 속았어'
    }));
    includes(html, 'data-deception="note"', '메모 단계 카드');
  });

  test('v1.169 화면: 기만 카드는 자세히 보기 안, 리시브 카드 뒤에 접혀 있다', function () {
    var an = analyze({ cond: 6, intensity: 6, minutes: 60, weakness: ['드롭', '리시브'], pain: [], note: '' });
    var html = BM.views.log.render(logState(an, {
      date: U.ymd(), cond: 6, intensity: 6, minutes: 60, done: [], pain: [],
      weakness: ['드롭', '리시브'], note: ''
    }));
    eq((html.match(/data-deception=/g) || []).length, 1, '카드 1장');
    includes(html, 'data-deception="skill"', '약점 단계');
    includes(html, 'data-fold="deception"', '코치 포인트 접기');
    includes(html, '같은 자세, 다른 타구 — 기만', '카드 제목');
    includes(html, '같은 백스윙 → 라켓면 → 첫발', '접기 요약');
    includes(html, '참고 논문', '근거 한 줄');
    var detailAt = html.indexOf('data-fold="ai-detail"');
    var cardAt = html.indexOf('data-deception=');
    var serveAt = html.indexOf('data-serve-return=');
    ok(detailAt >= 0 && cardAt > detailAt, '자세히 보기 안');
    ok(serveAt >= 0 && cardAt > serveAt, '리시브 카드 뒤');
    var text = plain(html);
    excludes(text, 'undefined', 'undefined 없음');
    excludes(text, 'NaN', 'NaN 없음');
    /* bm-v1.214.0 — 새 '스매시 수비' 카드가 일반 115.16ms / 팔 기만 174.29ms / 복합 기만 281.16ms 를
     * 근거로 보여 주므로, 이 확인은 기만 카드 본문 안으로 좁혀 그대로 지킵니다. */
    var deceitAt = html.indexOf('data-deception=');
    var deceitEnd = html.indexOf('</details></div>', deceitAt);
    excludes(plain(html.slice(deceitAt, deceitEnd)), '281.16', '기만 카드 화면에 논문 수치 없음');
  });

  test('v1.169 화면: 꺼진 날은 카드도 자리도 만들지 않는다', function () {
    var an = analyze({ cond: 7, intensity: 5, minutes: 40, weakness: ['풋워크'], pain: [], note: '가벼운 스트록' });
    var html = BM.views.log.render(logState(an, {
      date: U.ymd(), cond: 7, intensity: 5, minutes: 40, done: [], pain: [], weakness: ['풋워크'], note: '가벼운 스트록'
    }));
    excludes(html, 'data-deception=', '카드 없음');
    excludes(html, 'data-fold="deception"', '접힘도 없음');
  });

  test('v1.169 처방: 여섯 줄이 찬 날은 기존 회복 처방을 밀어내지 않는다', function () {
    var full = analyze({ cond: 6, intensity: 9, minutes: 110, weakness: ['드롭', '스매시', '리시브'], pain: ['어깨'], note: '' });
    ok(full.care.rehab.length <= 6, '회복 처방 여섯 줄 이하');
    includes(full.care.rehab[0], BM.ai.PAIN_RULE.stop, '통증 중단 기준이 그대로 맨 앞');
    ok(full.deception.on, '기만 카드는 켜짐');
    var room = analyze({ cond: 7, intensity: 5, minutes: 40, weakness: ['드롭'], pain: [], note: '' });
    ok(room.care.rehab.some(function (s) { return s.indexOf('기만') === 0; }), '자리가 있으면 한 줄 들어감');
  });

  /* =========================================================
   * 3. 버전 · 보호
   * ========================================================= */

  test('v1.169 버전: sw · app · push · 3D rev · 스타일 캐시 · TWA · README · 테스트 목록', function () {
    includes(readRoot('sw.js'), "var VERSION = 'bm-v1.231.0'", '서비스워커 버전');
    includes(readRoot('app.js'), "version: 'v1.231.0'", '앱 버전');
    includes(readRoot('js/push.js'), "version: 'v1.231.0'", '푸시 버전');
    includes(readRoot('js/racket3d.js'), "var REV = '1.231.0'", '3D 모듈 버전');
    includes(readRoot('index.html'), 'styles.css?v=20261227-2', '스타일 캐시 키');
    var twa = JSON.parse(readRoot('twa-manifest.json'));
    eq(twa.appVersionName, '1.231.0', 'TWA 이름');
    eq(twa.appVersion, '1.231.0', 'TWA appVersion');
    eq(twa.appVersionCode, 228, 'TWA 코드(직전 164 + 1)');
    includes(readRoot('README.md'), 'bm-v1.189.0', 'README 변경 이력');
    includes(readRoot('test/run.js'), 'test/v1169.test.js', '테스트 목록');
    includes(readRoot('sw.js'), 'v=20261212-1', 'sw 이력의 스타일 캐시 키');
  });

  test('v1.169 보호: 새 코드·문구에 실존 선수 이름이 없고, 근거 목록에 새 논문이 있다', function () {
    ['js/ai.js', 'js/views/log.js', 'sw.js'].forEach(function (f) {
      var src = readRoot(f);
      ['김원호', '안세영', '서승재'].forEach(function (n) {
        excludes(src, n, f + ' 에 ' + n + ' 없음');
      });
    });
    var ai = readRoot('js/ai.js');
    includes(ai, '[PARK19] Park S.H.', 'PARK19 근거 목록');
    includes(ai, '[RYU18] Ryu D.', 'RYU18 근거 목록');
    includes(ai, '[ELG14] El-Gizawy H.', 'ELG14 근거 목록');
    includes(ai, 'PMC6108161', 'PMC 번호');
    excludes(ai, '1sqxAM6eskBYS03s', '시트 ID 하드코딩 없음');
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
