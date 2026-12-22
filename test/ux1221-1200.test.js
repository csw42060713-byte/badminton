/* ============================================================
 * test/ux1221-1200.test.js — 2026-12-21 12:00(점심) 동호인 사용성 점검 3건 (로컬 미리보기)
 *
 *   ① 인스타 공유 카드 → 대회 인증: 카드 문구 프리셋·숫자 표시 라벨 분리
 *      · 대회 인증 탭에서는 '오늘 운동'용 프리셋(민턴기록·민턴성장기 …) 대신
 *        대회용 프리셋(우승 인증·입상 기념·대회 완주·첫 대회 도전·함께 뛴 대회)이 보입니다.
 *      · 기본 제목도 대회용 첫 프리셋('우승 인증')에서 시작합니다.
 *      · 숫자 표시 옆 설명은 대회 인증 탭에서 '성적·종목까지' / '사진·대회명·한 줄만'으로 바뀝니다.
 *   ② 인스타 공유 카드 하단 옵션 조작 시 미리보기 시야 이탈
 *      · 미리보기+요약을 sticky 무대(.sc__stage)로 묶어, 시트 본문을 스크롤해 디자인·도발 멘트·
 *        카드 색을 고를 때도 미리보기가 위에 남습니다. 상단에 붙으면 미리보기를 조금 줄입니다.
 *   ③ 초보자 가이드 Esc 닫기 (+ 지난 12/10 모집 노출은 bm-v1.212.0 Day 33에서 이미 접힘)
 *      · 초보자 가이드 패널이 열려 있을 때 document keydown(Escape)으로 닫힙니다.
 *      · 체육관 지도 지난 모집 접힘은 기존 Day 33 동작 그대로임을 회귀 확인합니다.
 *
 *   실행: node test/run.js
 * ============================================================ */
(function (root) {
  'use strict';
  var BM = root.BM;
  var U = BM.util, D = BM.domain;
  var t = BM.test, test = t.test, eq = t.eq, ok = t.ok, includes = t.includes, excludes = t.excludes;

  var hasNode = false;
  try { hasNode = typeof require === 'function' && typeof root.__REPO_ROOT__ === 'string'; } catch (e) { hasNode = false; }

  function readRoot(file) {
    var fs = require('fs'), path = require('path');
    return fs.readFileSync(path.join(root.__REPO_ROOT__, file), 'utf8');
  }
  function countOf(text, needle) {
    return String(text).split(needle).length - 1;
  }

  var ME = BM.seed.ME;

  /* =========================================================
   * 준비 — 공유 카드 시트
   * ========================================================= */
  function stateOf(rows) {
    rows = rows || [];
    return {
      ready: true, mode: 'local',
      me: { key: ME, nick: '조환비', level: 'C조', discipline: '복식', theme: { theme: 'th_night' }, club: '나래울' },
      rows: rows,
      data: BM.store.derive(rows, ME),
      drafts: { log: {} },
      ui: { tab: 'log', matchFilter: {}, chatRoom: null, chatOther: '', chatDraft: '' },
      analysis: null, queue: [], locks: {}, syncState: 'idle', syncError: null, lastSync: '',
      stats: { writes: 0, blocked: 0, failed: 0 }, prefs: {}, realtime: 'off',
      routine: {}, routinePref: null, proPref: null
    };
  }

  function ctxOf(state) {
    return {
      store: { state: state },
      actions: { setPref: function () {}, setTheme: function () { return { ok: true }; } },
      repaint: function () {}
    };
  }

  function rec() {
    return {
      id: 'r_1221', type: '기록', userKey: ME, nick: '조환비', date: '2026-12-21',
      minutes: 95, cond: 8, intensity: 7, done: ['스트록', '풋워크'], team: '{}',
      games: [{ a: 21, b: 18 }], pain: [], weakness: ['풋워크'], note: ''
    };
  }

  function uiOf(patch) {
    var s = {
      mode: 'today', design: 'magazine', ratio: 'feed', shade: 'original', palette: 'night', recordId: 'r_1221', photo: null,
      gym: '나래울', partner: '', rival: '', contest: '', event: '', result: '', compPartner: '', date: '2026-12-21',
      phrase: '셔틀릭스', phraseComp: '', phraseSize: 3, lines: [], bg: 'court', filter: 'auto', nums: 'show',
      deco: false, badge: true, win: true, racket: true, code: true, textPos: 'bottom', ink: 'white', frame: 'none', video: false
    };
    Object.keys(patch || {}).forEach(function (k) { s[k] = patch[k]; });
    return s;
  }

  function sheet(patch) {
    var sc = BM.sharecard;
    sc._setState(uiOf(patch));
    return sc._sheetBody(ctxOf(stateOf([rec()])));
  }

  /* =========================================================
   * ① 대회 인증 — 프리셋·라벨 분리
   * ========================================================= */

  test('12-21 12시 ① 대회 전용 프리셋 5종 — 우승 인증·입상 기념·대회 완주 등', function () {
    var sc = BM.sharecard;
    ok(sc.PHRASES_COMP && sc.PHRASES_COMP.length === 5, '대회 프리셋 5종');
    eq(sc.PHRASES_COMP.map(function (p) { return p.text; }).join('|'),
      '우승 인증|입상 기념|대회 완주|첫 대회 도전|함께 뛴 대회', '대회 문구');
    eq(sc.PHRASES_COMP.map(function (p) { return p.id; }).join(','), 'win,award,finish,debut,duo', '대회 칩 아이디');
    eq(sc.DEFAULT_PHRASE_COMP, '우승 인증', '대회 탭 기본 제목');
    sc.PHRASES_COMP.forEach(function (p) {
      ok(p.text.length > 0 && p.text.length <= sc.PHRASE_MAX, p.text + ' 길이');
      eq(sc.phraseText(p.text), p.text, p.text + ' 그대로');
    });
    /* 오늘 운동 프리셋 5종은 그대로 보존 */
    eq(sc.PHRASES.map(function (p) { return p.text; }).join('|'),
      '셔틀릭스|오늘도, 배드민턴|민턴기록|민턴성장기|COURT TIME', '오늘 프리셋 보존');
    eq(sc.DEFAULT_PHRASE, '셔틀릭스', '오늘 기본 문구 보존');
    /* 모드별 찾기 — 서로 섞이지 않는다 */
    eq(sc.phraseById('win', 'comp').text, '우승 인증', '대회 칩 찾기');
    eq(sc.phraseById('growth', 'comp'), null, '대회 탭에서 오늘 칩은 null');
    eq(sc.phraseById('win', 'today'), null, '오늘 탭에서 대회 칩은 null');
    eq(sc.phraseById('growth').text, '민턴성장기', '모드 없이 찾으면 둘 다');
    eq(sc.isPresetPhrase('민턴기록', 'comp'), false, '대회 탭에서 민턴기록은 프리셋 아님');
    eq(sc.isPresetPhrase('우승 인증', 'comp'), true, '대회 탭 프리셋');
    eq(sc.isPresetPhrase('우승 인증', 'today'), false, '오늘 탭에선 대회 프리셋 아님');
    eq(sc.phrasesFor('comp').length, 5, '대회 탭 칩 목록');
    eq(sc.phrasesFor('today').length, 5, '오늘 탭 칩 목록');
    eq(sc.defaultPhraseFor('comp'), '우승 인증', '대회 기본');
    eq(sc.defaultPhraseFor('today'), '셔틀릭스', '오늘 기본');
  });

  test('12-21 12시 ① 대회 인증 시트: 대회용 프리셋만 보이고 오늘 운동 프리셋은 사라진다', function () {
    if (!hasNode) return;
    var comp = sheet({ mode: 'comp', phraseComp: '' });
    eq((comp.match(/data-sc-phrase="/g) || []).length, 5, '대회 탭 칩 5개');
    ['win', 'award', 'finish', 'debut', 'duo'].forEach(function (id) {
      includes(comp, 'data-sc-phrase="' + id + '"', '대회 칩 ' + id);
    });
    ['우승 인증', '입상 기념', '대회 완주', '첫 대회 도전', '함께 뛴 대회'].forEach(function (txt) {
      includes(comp, '>' + txt + '<', '대회 칩 글자 ' + txt);
    });
    ['record', 'growth', 'mintern', 'today', 'court'].forEach(function (id) {
      excludes(comp, 'data-sc-phrase="' + id + '"', '대회 탭에 오늘 칩 없음 ' + id);
    });
    excludes(comp, '>민턴기록<', '민턴기록 없음');
    excludes(comp, '>민턴성장기<', '민턴성장기 없음');
    /* 기본 제목 '우승 인증'이 입력칸에 들어가고 첫 칩이 켜진다 */
    includes(comp, 'value="우승 인증"', '대회 기본 제목');
    includes(comp, 'data-sc-phrase="win" aria-pressed="true"', '첫 대회 칩 켜짐');
    includes(comp, '>카드 제목<', '대회는 카드 제목');
    includes(comp, 'data-sc-field="phraseComp"', '대회 제목 입력칸');

    var today = sheet({ mode: 'today' });
    eq((today.match(/data-sc-phrase="/g) || []).length, 5, '오늘 탭 칩 5개');
    ['mintern', 'today', 'record', 'growth', 'court'].forEach(function (id) {
      includes(today, 'data-sc-phrase="' + id + '"', '오늘 칩 ' + id);
    });
    excludes(today, 'data-sc-phrase="win"', '오늘 탭에 대회 칩 없음');
    excludes(today, '>우승 인증<', '오늘 탭에 대회 문구 없음');
    includes(today, 'data-sc-phrase="mintern" aria-pressed="true"', '오늘 기본 칩 켜짐');
  });

  test('12-21 12시 ① 대회 인증 모델: 제목 기본값·직접 쓴 제목·오늘 문구 분리', function () {
    if (!hasNode) return;
    var sc = BM.sharecard;
    var state = stateOf([rec()]);
    sc._setState(uiOf({ mode: 'comp', contest: '동탄 오픈', event: 'C조 복식', result: '우승', compPartner: '민호' }));
    eq(sc._specOf(ctxOf(state)).phrase, '우승 인증', '빈 대회 제목은 대회 기본 문구');
    sc._setState(uiOf({ mode: 'comp', phraseComp: '내가 쓴 제목', phrase: '민턴기록' }));
    eq(sc._specOf(ctxOf(state)).phrase, '내가 쓴 제목', '직접 쓴 제목 그대로');
    sc._setState(uiOf({ mode: 'today', phrase: '민턴기록' }));
    eq(sc._specOf(ctxOf(state)).phrase, '민턴기록', '오늘 모드는 오늘 문구 그대로');
    sc._setState(uiOf({ mode: 'today', phrase: '' }));
    eq(sc._specOf(ctxOf(state)).phrase, '셔틀릭스', '오늘 빈 문구 기본값 보존');
  });

  test('12-21 12시 ① 숫자 표시 옆 설명: 오늘은 운동 기록, 대회는 성적·종목', function () {
    if (!hasNode) return;
    var sc = BM.sharecard;
    eq(sc.numsHintText('today', 'show'), '시간·승패까지', '오늘 보이기');
    eq(sc.numsHintText('today', 'hide'), '사진·날짜·한 줄만', '오늘 숨기기');
    eq(sc.numsHintText('comp', 'show'), '성적·종목까지', '대회 보이기');
    eq(sc.numsHintText('comp', 'hide'), '사진·대회명·한 줄만', '대회 숨기기');
    eq(sc.numsNoteText('comp', 'show'), '성적·종목', '대회 툴팁');
    eq(sc.numsNoteText('today', 'show'), '운동 시간·승패', '오늘 툴팁 보존');

    var compShow = sheet({ mode: 'comp', nums: 'show' });
    includes(compShow, '<span>숫자 표시</span><small>성적·종목까지</small>', '대회 시트 설명');
    excludes(compShow, '<span>숫자 표시</span><small>시간·승패까지</small>', '대회 탭에 시간·승패 없음');
    includes(compShow, 'title="성적·종목"', '대회 툴팁');
    excludes(compShow, 'title="운동 시간·승패"', '대회 탭에 운동 시간 툴팁 없음');
    var compHide = sheet({ mode: 'comp', nums: 'hide' });
    includes(compHide, '<span>숫자 표시</span><small>사진·대회명·한 줄만</small>', '대회 숨기기 설명');

    var today = sheet({ mode: 'today', nums: 'show' });
    includes(today, '<span>숫자 표시</span><small>시간·승패까지</small>', '오늘 시트 설명 보존');
    var todayHide = sheet({ mode: 'today', nums: 'hide' });
    includes(todayHide, '<span>숫자 표시</span><small>사진·날짜·한 줄만</small>', '오늘 숨기기 보존');
  });

  test('12-21 12시 ① 칩 클릭·상태 동기화도 현재 탭 프리셋 기준', function () {
    if (!hasNode) return;
    var code = readRoot('js/sharecard.js');
    includes(code, 'var preset = phraseById(pid, ui.mode);', '칩 클릭은 현재 탭 프리셋에서 찾는다');
    includes(code, 'var p = phraseById(id, ui.mode);', '칩 상태 동기화도 탭 기준');
    includes(code, "var cur = phraseText(ui.mode === 'comp' ? ui.phraseComp : ui.phrase) || defaultPhraseFor(ui.mode);",
      '동기화 기본값도 탭 기준');
  });

  /* =========================================================
   * ② 미리보기 sticky
   * ========================================================= */

  test('12-21 12시 ② 시트 미리보기+요약이 sticky 무대(.sc__stage)로 묶인다', function () {
    if (!hasNode) return;
    var html = sheet({});
    includes(html, '<div class="sc__stage" data-sc-stage>', 'sticky 무대');
    var stage = html.indexOf('data-sc-stage');
    var preview = html.indexOf('class="sc__preview');
    var summary = html.indexOf('class="sc__summary"');
    var photo = html.indexOf('class="field sc__photo"');
    ok(stage >= 0 && preview > stage, '미리보기가 무대 안');
    ok(summary > preview && summary < photo, '요약도 무대 안 · 사진 칸 앞');
    ok(summary < photo && html.indexOf('data-sc-summary></p></div>', summary) > summary, '무대는 요약 다음에 닫힘');
    /* 저장 버튼은 지금처럼 아래 고정 */
    includes(html, 'class="sc__savebar"', '저장 버튼 아래 고정 유지');
  });

  test('12-21 12시 ② CSS: 무대 sticky top 0 · 붙으면 미리보기 축소 · 테마 배경', function () {
    if (!hasNode) return;
    var css = readRoot('styles.css');
    includes(css, '.sc__stage {\n  position: sticky; top: 0; z-index: 5;', 'sticky 배치');
    includes(css, 'margin: 0 -18px; padding: 8px 18px 6px;', '시트 본문 좌우 여백까지 덮는 배경');
    includes(css, 'background: var(--card);', '기본 바탕');
    includes(css, '[data-theme="th_night"] .sc__stage,\n[data-theme="th_court"] .sc__stage { background: var(--bg-2); }', '밤·라임 테마 바탕');
    includes(css, '.sc__stage.is-stuck .sc__canvas { max-height: max(170px, 26dvh); }', '붙을 때 미리보기 축소');
    includes(css, '.sc__stage.is-stuck { box-shadow:', '붙을 때 구분 그림자');
  });

  test('12-21 12시 ② 스크롤 감지: 붙었을 때만 is-stuck · 다시 그린 뒤에도 동기화', function () {
    if (!hasNode) return;
    var code = readRoot('js/sharecard.js');
    includes(code, 'function syncSticky(node) {', '동기화 함수');
    includes(code, "var body = node.querySelector('.sheet__body');", '시트 본문 스크롤 컨테이너');
    includes(code, "var stage = node.querySelector('[data-sc-stage]');", '무대 찾기');
    includes(code, 'body.scrollTop > 4 && sr.top <= br.top + padTop + 1', '붙은 상태 판정(본문 padding-top 포함)');
    includes(code, 'var padTop = cs ? (parseFloat(cs.paddingTop) || 0) : 0;', 'sticky 가 붙는 내용 상자 기준');
    includes(code, "stage.classList.toggle('is-stuck', stuck);", 'is-stuck 토글');
    includes(code, "node.addEventListener('scroll', function () { syncSticky(node); }, true);", '스크롤 이벤트(캡처) 연결');
    ok(countOf(code, 'syncSticky(node);') >= 4, '마운트·다시 그리기·모드 전환 뒤 동기화 호출');
    includes(code, 'syncSticky(node);\n        }', 'refresh 뒤 동기화');
  });

  /* =========================================================
   * ③ 초보자 가이드 Esc 닫기
   * ========================================================= */

  test('12-21 12시 ③ 초보자 가이드: Esc 키로 닫힌다 (열 때 붙이고 닫으면 뗌)', function () {
    if (!hasNode) return;
    var code = readRoot('js/beginner.js');
    includes(code, 'function onKey(ev) {', 'Esc 처리 함수');
    includes(code, "if (!ev || (ev.key !== 'Escape' && ev.key !== 'Esc')) return;", 'Escape 키만');
    includes(code, 'if (ev.defaultPrevented || ev.isComposing || ev.altKey || ev.ctrlKey || ev.metaKey) return;', '조합·보조키 가드');
    includes(code, 'ev.preventDefault();\n    close();', '패널 닫기');
    includes(code, "document.addEventListener('keydown', onKey);", '열 때 document 에 붙임');
    eq(countOf(code, "document.removeEventListener('keydown', onKey);"), 2, 'close·onPop 두 경로에서 모두 뗌');
    /* 리스너는 패널을 처음 만들 때(!panelEl) 한 번만 붙인다 */
    var iOpen = code.indexOf('if (!panelEl) {');
    var iAdd = code.indexOf("document.addEventListener('keydown', onKey);");
    var iPaint = code.indexOf('paint();', iOpen);
    ok(iOpen > 0 && iAdd > iOpen && iAdd < iPaint, '패널을 만들 때 한 번만 연결');
    /* 바텀시트 Esc 닫기(js/ui.js)는 그대로 보존 */
    includes(readRoot('js/ui.js'), "if (!ev || (ev.key !== 'Escape' && ev.key !== 'Esc')) return;", 'ui.js Esc 보존');
  });

  /* =========================================================
   * ③ 참고 — 체육관 지도 지난(12/10) 모집 접힘은 Day 33에 이미 있음
   * ========================================================= */

  test('12-21 12시 ③ 체육관 지도 지난 모집 접힘: bm-v1.212.0(Day 33) 동작 그대로', function () {
    if (!hasNode) return;
    var gyms = readRoot('js/views/gyms.js');
    includes(gyms, 'ended: D.meetEnded(mt)', '모집별 종료 판정');
    includes(gyms, '반경 5km 안 모집 <b>', '활성 개수만 셈');
    includes(gyms, '<summary>지난 모집 ', '접어 둔 지난 모집');
    includes(gyms, 'data-recruit-past', '지난 모집 접기 표식');
    includes(gyms, 'pill--ended', '카드 종료 배지');
    includes(gyms, 'filter(function (r) { return !r.ended && r.venue && r.venue.id === v.id; }).length', '구장 카드 모집 배지에서 지난 글 제외');
    /* 12/10 같은 지난 날짜 글은 종료로 본다 */
    var noon = new Date(2026, 11, 21, 12, 0, 0);
    eq(D.meetEnded({ when: '12/10(목) 19:00~21:00' }, noon), true, '12/10 모집은 종료');
    eq(D.meetEnded({ when: '12/21(월) 19:00~21:00' }, noon), false, '앞날 저녁 모집은 진행 중');
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
