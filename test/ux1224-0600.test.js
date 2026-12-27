/* ============================================================
 * test/ux1224-0600.test.js — 2026-12-24 06:00 동호인 사용성 점검 3건 (로컬 미리보기)
 *
 *   ① 일지 & AI › 추천 드릴 — 팔꿈치 통증 날 전완 부담 드릴까지 빼고 안내와 목록을 맞춘다
 *      · 예전엔 스매시·드라이브·클리어만 부담으로 봐서, '리시브 반응 훈련'처럼 손목·전완을
 *        빠르게 트는 드릴이 그대로 남았습니다(안내는 "부담 큰 드릴 1개를 뺐다"고 하면서 목록엔 2번에 리시브).
 *      · 이제 팔꿈치 부담 낱말에 리시브·리프트·킬·푸시·손목·스윙을 더해, 빠진 개수와 남은 목록이 맞습니다.
 *   ② 일지 상세 모달 › 저장된 처방 — 오늘 고른 부위·기술에서 켜진 줄만 남긴다
 *      · 오늘 '팔꿈치 + 헤어핀'만 골랐는데 최근 30일 기록의 '스매시' 약점이 섞여 들어와
 *        회복에 '점프 최고점 스매시', 스트레칭에 '허리 보호' 루틴이 함께 저장됐습니다.
 *      · 이제 지난 일지의 약점만으로 켜진 가이드는 처방(care)에서 빠지고(진단·자세히 보기 카드는 그대로),
 *        오늘 고른 약점이면 예전처럼 들어갑니다. 오늘 선택이 없는 날은 예전 그대로입니다.
 *   ③ 인스타 공유 카드 › 대회 인증 — 영수증 디자인 버튼 부제가 대회 맥락으로 바뀐다
 *      · 대회 인증 탭에서도 부제가 '오늘의 민턴 영수증'으로 남아 있었습니다 → '오늘의 대회 영수증'.
 *      · 오늘 운동 탭은 '오늘의 민턴 영수증' 그대로, 다른 디자인 부제도 그대로입니다.
 *
 *   실행: node test/run.js
 * ============================================================ */
(function (root) {
  'use strict';
  var BM = root.BM;
  var U = BM.util, AI = BM.ai;
  var t = BM.test, test = t.test, eq = t.eq, ok = t.ok, includes = t.includes, excludes = t.excludes;

  var hasNode = false;
  try { hasNode = typeof require === 'function' && typeof root.__REPO_ROOT__ === 'string'; } catch (e) { hasNode = false; }

  /* 오늘의 일지: 컨디션 5~6 · 아픈 부위 팔꿈치 · 약점 기술 헤어핀 (12/24 06:00 점검과 같은 조건) */
  var DRAFT = { date: '2026-12-24', cond: 5, intensity: null, minutes: null, pain: ['팔꿈치'], weakness: ['헤어핀'], done: [], level: 'C조' };

  /* 최근 30일 기록 — 지난 일지에서 '리시브'와 '스매시' 약점이 반복된 상태 */
  function pastWeaknessRecords() {
    return [
      { date: '2026-12-18', cond: 6, intensity: 6, minutes: 60, pain: [], weakness: ['스매시'], done: ['스매시'] },
      { date: '2026-12-20', cond: 6, intensity: 6, minutes: 60, pain: [], weakness: ['스매시', '리시브'], done: ['스매시'] },
      { date: '2026-12-22', cond: 6, intensity: 6, minutes: 60, pain: [], weakness: ['리시브'], done: ['리시브'] },
      { date: '2026-12-23', cond: 6, intensity: 6, minutes: 60, pain: [], weakness: ['리시브'], done: ['리시브'] }
    ];
  }

  function namesOf(an) {
    return (an.drills.drills || []).map(function (d) { return d.name; });
  }

  /* =========================================================
   * ① 추천 드릴 — 팔꿈치 통증이면 전완 부담 드릴까지 빼고 대체한다
   * ========================================================= */

  test('12-24 ① 팔꿈치 통증: 지난 ‘리시브’ 약점이 섞여도 ‘리시브 반응 훈련’이 추천에 남지 않는다', function () {
    var an = AI.analyze({ draft: DRAFT, records: pastWeaknessRecords(), level: 'C조' });
    var names = namesOf(an);
    eq(names.length, 3, '드릴은 세 개');
    excludes(names.join(' | '), '리시브 반응 훈련', '리시브 반응 훈련이 빠진다');
    ok(names.indexOf('네트 앞 헤어핀 정확도') >= 0, '오늘 고른 헤어핀 드릴은 남는다');
    ok(names.some(function (n) { return /하체 풋워크|코어|스트레칭/.test(n); }), '부담 없는 드릴로 채운다');
  });

  test('12-24 ① 팔꿈치 통증: 안내의 "뺀 개수"가 실제로 빠진 드릴 수와 맞는다', function () {
    /* 헤어핀 + 리시브 두 약점이면 리시브 반응 훈련 + 서브 리시브 코스(드라이브) 2개가 빠진다 */
    var an = AI.analyze({ draft: { date: '2026-12-24', cond: 6, intensity: 5, minutes: 60, pain: ['팔꿈치'], weakness: ['리시브', '헤어핀'], done: [], level: 'C조' }, records: [], level: 'C조' });
    var d = an.drills;
    eq(d.swapped.length, 2, '부담 큰 드릴 두 개를 뺀다');
    includes(d.swapped.join(' | '), '리시브 반응 훈련', '리시브 반응 훈련도 부담 큰 드릴로 센다');
    includes(d.note, '부담이 큰 드릴 2개를 빼고', '안내 숫자와 실제 뺀 개수가 같다');
    excludes(namesOf(an).join(' | '), '리시브 반응 훈련', '목록에도 없다');
    ok(namesOf(an).length === 3, '세 개를 채운다');
  });

  test('12-24 ① 팔꿈치 통증: 남은 추천 드릴에는 전완 부담 낱말(리시브·리프트·킬·푸시·손목·스매시·드라이브·클리어·스윙)이 없다', function () {
    var keys = ['드라이브', '헤어핀', '드롭', '클리어', '스매시', '풋워크', '서브', '리시브', '수비', '네트', '로테이션'];
    var bad = /리시브|리프트|킬|푸시|손목|스매시|드라이브|클리어|스윙/;
    keys.forEach(function (k) {
      var an = AI.analyze({ draft: { date: '2026-12-24', cond: 6, intensity: 5, minutes: 60, pain: ['팔꿈치'], weakness: [k], done: [k], level: 'C조' }, records: [], level: 'C조' });
      namesOf(an).forEach(function (n) { ok(!bad.test(n), k + ' 날 추천 "' + n + '"에 전완 부담 낱말 없음'); });
    });
  });

  test('12-24 ① 화면: 팔꿈치 통증 분석 카드에 리시브 반응 훈련이 없다', function () {
    var an = AI.analyze({ draft: DRAFT, records: pastWeaknessRecords(), level: 'C조' });
    var html = BM.views.log.analysisCard(an, { data: { records: pastWeaknessRecords() }, ui: {} });
    includes(html, 'data-drill-swap', '바뀐 이유 안내 줄');
    includes(html, '팔꿈치 통증이 있어', '팔꿈치 안내');
    excludes(html, '리시브 반응 훈련', '화면 추천 드릴에도 없다');
  });

  /* =========================================================
   * ② 저장된 처방 — 오늘 고른 부위·기술에서 켜진 줄만 남긴다
   * ========================================================= */

  test('12-24 ② 저장된 처방: 팔꿈치 + 헤어핀 —— 지난 ‘스매시’ 약점의 점프 최고점 스매시·허리 보호가 섞이지 않는다', function () {
    var an = AI.analyze({ draft: DRAFT, records: pastWeaknessRecords(), level: 'C조' });
    var rehab = an.care.rehab.join(' | ');
    var stretch = an.care.stretch.join(' | ');
    includes(rehab, '테니스 엘보 밴드', '오늘 팔꿈치 회복 처방은 남는다');
    includes(stretch, '손목 굽히기 스트레칭', '오늘 팔꿈치 스트레칭은 남는다');
    excludes(rehab, '점프 최고점 스매시', '지난 스매시 약점의 타점 드릴 없음');
    excludes(rehab, '스매시 타점 점검', '지난 스매시 약점의 처방 줄 없음');
    excludes(stretch, '허리 보호', '지난 스매시 약점의 허리 보호 없음');
    excludes(stretch, '어깨 브레이크', '지난 스매시 약점의 어깨 브레이크 없음');
    /* AI 진단·자세히 보기 카드는 그대로 켜져 있어요(처방 목록만 좁힙니다) */
    ok(an.smashPoint && an.smashPoint.on, '스매시 타점 카드는 그대로');
    ok(an.trunk && an.trunk.on, '몸통 코어·허리 보호 카드는 그대로');
  });

  test('12-24 ② 일지 상세 모달: 저장된 처방에 선택 조건과 무관한 루틴이 없다', function () {
    var an = AI.analyze({ draft: DRAFT, records: pastWeaknessRecords(), level: 'C조' });
    var recSaved = { id: 'saved_1224', date: '2026-12-24', cond: 5, pain: ['팔꿈치'], weakness: ['헤어핀'], prescription: an.care, drills: an.drills };
    var detail = BM.views.log.recordDetail(recSaved, { ui: {} });
    includes(detail, '저장된 처방', '처방 제목');
    includes(detail, '테니스 엘보 밴드', '팔꿈치 처방');
    excludes(detail, '점프 최고점 스매시', '점프 최고점 스매시 없음');
    excludes(detail, '허리 보호 — 뒤로 젖히는', '허리 보호 루틴 없음');
    excludes(detail, '어깨 브레이크', '지난 약점의 어깨 브레이크 없음');
  });

  test('12-24 ② 저장된 처방: 오늘 고른 약점(스매시)이면 그 처방은 예전처럼 들어간다', function () {
    var an = AI.analyze({ draft: { date: '2026-12-24', cond: 6, intensity: 7, minutes: 70, pain: [], weakness: ['스매시'], done: ['스매시'], level: 'C조' }, records: [], level: 'C조' });
    includes(an.care.rehab.join(' | '), '점프 최고점 스매시', '오늘 스매시를 골랐으면 타점 드릴 유지');
    includes(an.care.stretch.join(' | '), '허리 보호', '오늘 스매시를 골랐으면 허리 보호 유지');
  });

  test('12-24 ② 저장된 처방: 오늘 선택이 없는 날은 예전처럼 지난 기록 기준 처방을 유지한다', function () {
    var an = AI.analyze({ draft: { date: '2026-12-24', cond: 6, intensity: 5, minutes: 45, pain: [], weakness: [], done: [], level: 'C조' }, records: pastWeaknessRecords(), level: 'C조' });
    includes(an.care.rehab.join(' | '), '점프 최고점 스매시', '선택이 없으면 지난 기록 기준 유지');
    includes(an.care.stretch.join(' | '), '허리 보호', '선택이 없으면 허리 보호 유지');
  });

  test('12-24 ② 저장된 처방: 오늘 리시브를 골랐으면 리시브 첫발 처방은 남는다', function () {
    var an = AI.analyze({ draft: { date: '2026-12-24', cond: 6, intensity: 5, minutes: 60, pain: ['팔꿈치'], weakness: ['리시브'], done: ['리시브'], level: 'C조' }, records: pastWeaknessRecords(), level: 'C조' });
    includes(an.care.rehab.join(' | '), '리시브 — 상대 라켓이 셔틀에 닿으면', '오늘 고른 리시브 처방');
    excludes(an.care.rehab.join(' | '), '점프 최고점 스매시', '지난 스매시 약점 처방은 빠진다');
  });

  /* =========================================================
   * ③ 인스타 공유 카드 — 대회 인증 영수증 부제
   * ========================================================= */

  function uiState(patch) {
    var s = {
      mode: 'today', design: 'receipt', ratio: 'feed', shade: 'original', palette: 'night',
      bg: '', photo: null, filter: 'auto', nums: 'show', win: true, badge: false, deco: false,
      frame: 'none', phrase: '민턴일기', phraseComp: '민턴일기', textPos: 'bottom',
      recordId: 'rmorning', photoX: 0, photoY: 0, photoZoom: 1, gym: '', partner: '', rival: '',
      contest: '', event: '', result: '우승', compPartner: '', date: U.ymd()
    };
    Object.keys(patch || {}).forEach(function (k) { s[k] = patch[k]; });
    return s;
  }
  function sheetCtx() {
    return {
      store: { state: { me: { key: BM.seed.ME, nick: '승우', level: 'B조', discipline: '복식' }, data: { records: [], stats: { streak: 0 } }, analysis: null, drafts: { log: {} }, ui: {} } },
      actions: { setPref: function () {} }, repaint: function () {}
    };
  }

  test('12-24 ③ 대회 인증: 영수증 디자인 버튼 부제가 "오늘의 대회 영수증"으로 바뀐다', function () {
    var sc = BM.sharecard;
    sc._setState(uiState({ mode: 'comp' }));
    var html = sc._sheetBody(sheetCtx());
    includes(html, 'data-sc-design="receipt"', '영수증 디자인 버튼');
    includes(html, '오늘의 대회 영수증', '대회 맥락 부제');
    excludes(html, '오늘의 민턴 영수증', '오늘 운동 부제가 남지 않는다');
  });

  test('12-24 ③ 오늘 운동 탭: 영수증 부제는 "오늘의 민턴 영수증" 그대로다', function () {
    var sc = BM.sharecard;
    sc._setState(uiState({ mode: 'today' }));
    var html = sc._sheetBody(sheetCtx());
    includes(html, '오늘의 민턴 영수증', '오늘 운동 부제 유지');
    excludes(html, '오늘의 대회 영수증', '대회 부제는 나오지 않는다');
  });

  test('12-24 ③ designNoteText: 영수증과 매거진 부제가 탭에 따라 바뀌고 스티커는 그대로다', function () {
    var sc = BM.sharecard;
    eq(sc.designNoteText('comp', 'receipt'), '오늘의 대회 영수증', '대회 인증 영수증 부제');
    eq(sc.designNoteText('today', 'receipt'), '오늘의 민턴 영수증', '오늘 운동 영수증 부제');
    /* 2026-12-26 점심 점검 ② — 대회 인증 매거진은 '성적 크게 · 매거진 표지'(사진 꽉 차게 · 큰 숫자 아님) */
    eq(sc.designNoteText('comp', 'magazine'), '성적 크게 · 매거진 표지', '대회 인증 매거진 부제');
    eq(sc.designNoteText('today', 'magazine'), '사진 꽉 차게 · 큰 숫자', '오늘 운동 매거진 부제 유지');
    eq(sc.designNoteText('comp', 'sticker'), '투명 · 스토리에 붙이기', '스티커 부제 유지');
  });

  test('12-24 ③ 대회 인증 카드 본문은 기존처럼 "대회 인증 영수증"으로 찍는다', function () {
    var sc = BM.sharecard;
    if (hasNode) {
      var fs = require('fs'), path = require('path');
      var js = fs.readFileSync(path.join(root.__REPO_ROOT__, 'js/sharecard.js'), 'utf8');
      includes(js, "spec.mode === 'comp' ? '대회 인증 영수증' : '오늘의 민턴 영수증'", '카드 본문 부제 분기 유지');
      includes(js, "'오늘의 대회 영수증'", '버튼 부제 대회 문구');
      includes(fs.readFileSync(path.join(root.__REPO_ROOT__, 'test/run.js'), 'utf8'), 'test/ux1224-0600.test.js', '이 시험이 실행 목록에 있다');
    }
    eq(sc.designNoteText('comp', 'receipt'), '오늘의 대회 영수증', '부제');
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
