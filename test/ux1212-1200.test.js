/* ============================================================
 * test/ux1212-1200.test.js — 2026-12-12 12:00 동호인 사용성 점검 3건
 *
 *   ① 1:1 채팅 → [코트 약속 잡기] → [지도에서 고르기]
 *      · 약속 시트는 지도를 고르는 동안 내려가(한 겹만) 고르면 약속 입력으로 돌아온다
 *      · 코치 프로필(승인된 코치·멘토)과의 방에는 '같이 친 경기 어땠어요?' 평가 카드가 없다
 *   ② 인스타 공유 카드 → 대회 인증 탭에는 '오늘 운동'용 버스트 영상·스매시 임팩트 입구가 없다
 *   ③ 세부 옵션 → 카드 문구: (12/12 시점) 프리셋이 걸려 있으면 직접 입력칸은 접혀 있고
 *      [직접 쓰기]를 눌렀거나 이미 직접 쓴 문구일 때만 열렸다 → **bm-v1.189.0 부터는 접힘 없이
 *      미리보기 아래에서 늘 열려 있어 바로 고칩니다**(12/14 밤 승우 님 "저문구도 바꿀수있게")
 *
 * 실행: node test/run.js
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

  var ME = BM.seed.ME;

  function stateOf(rows, patch) {
    rows = rows || [];
    var st = {
      ready: true, mode: 'local',
      me: { key: ME, nick: '조환비', level: 'C조', discipline: '복식', theme: { theme: 'th_night' }, club: '나래울' },
      rows: rows,
      data: BM.store.derive(rows, ME),
      drafts: { log: { date: U.ymd(), cond: null, intensity: null, minutes: null, done: [], games: [{ a: '', b: '' }], pain: [], weakness: [], note: '' } },
      ui: { tab: 'log', matchFilter: {}, chatRoom: null, chatOther: '', chatDraft: '' },
      analysis: null, queue: [], locks: {}, syncState: 'idle', syncError: null, lastSync: '',
      stats: { writes: 0, blocked: 0, failed: 0 }, prefs: {}, realtime: 'off',
      routine: {}, routinePref: null, proPref: null
    };
    Object.keys(patch || {}).forEach(function (k) { st[k] = patch[k]; });
    return st;
  }

  /* ---------- ① 채팅 · 약속 잡기 ---------- */

  test('ux1212-1200 ① 매너 카드: 코치 프로필이면 방 종류와 상관없이 두지 않는다', function () {
    var st = stateOf();
    eq(BM.views.chat.mannerHtml(st, 'u_net', true, 'match', [], false, true), '', '코치 프로필 + 매칭 방 → 없음');
    eq(BM.views.chat.mannerHtml(st, 'u_net', true, 'friend', [], false, true), '', '코치 프로필 + 친구 방 → 없음');
    eq(BM.views.chat.mannerHtml(st, 'u_bus', true, 'coach', [], false, false), '', '코치방 종류는 그대로 없음');
    eq(BM.views.chat.mannerHtml(st, '', true, 'match', [], false, false), '', '상대 없으면 없음');
  });

  test('ux1212-1200 ① 매너 카드: 대화방이 상대의 승인 코치 여부를 함께 넘긴다', function () {
    if (!hasNode) return;
    var src = readRoot('js/views/chat.js');
    includes(src, 'D.approvedMentorOf(state.data.idx, other)', '승인 코치 판별');
    includes(src, 'mannerHtml(state, other, canChat, roomKind, messages, coachAsk, coachPerson)', '호출에 코치 여부');
    includes(src, 'coachAsk || coachPerson', '평가 카드를 접는 조건');
  });

  test('ux1212-1200 ① 지도에서 고르기: 고르는 동안 약속 시트는 내려 두고 돌아온다', function () {
    if (!hasNode) return;
    var src = readRoot('js/views/chat.js');
    includes(src, "sheetRoot.classList.add('is-behind')", '시트를 내린다');
    includes(src, "sheetRoot.classList.remove('is-behind')", '돌아오면 다시 올린다');
    includes(src, 'onClose: function ()', '지도를 닫으면 돌아오는 길');
    includes(src, 'hadGym.scrollIntoView', '돌아온 뒤 체육관 칸으로 눈을 옮긴다');
    includes(src, 'if (!page) {', '지도가 안 열리면 시트를 되돌린다');
    includes(readRoot('styles.css'), '.sheet.is-behind { display: none; }', '한 겹만 보이는 스타일');
  });

  test('ux1212-1200 ① 지도: 고르기 화면은 목록 먼저 · 관계없는 카드는 접는다', function () {
    if (!hasNode) return;
    var src = readRoot('js/views/gyms.js');
    includes(src, "page.className = 'gympage' + (optsRef.onPick ? ' gympage--picking' : '')", '고르기 클래스');
    includes(src, 'if (optsRef.onPick) return intro + listBox + mapBox + tail + hint;', '목록을 지도보다 먼저');
    includes(src, 'return intro + mapBox + tail + listBox + hint;', '일반 지도는 지도 먼저');
    includes(src, 'var doneClose = optsRef.onClose;', '닫힐 때 알린다');
    var css = readRoot('styles.css');
    ['.gympage--picking [data-gymmystat]', '.gympage--picking [data-gymhome]',
      '.gympage--picking [data-gymnear]', '.gympage--picking [data-gymrecruit]'].forEach(function (sel) {
      includes(css, sel, '고르기에서 접는 카드 ' + sel);
    });
  });

  /* ---------- ② 공유 카드 · 대회 인증 ---------- */

  function SC() { return BM.sharecard; }

  function ctxOf(state) {
    return {
      store: { state: state },
      actions: { setPref: function () {}, setTheme: function () { return { ok: true }; } },
      repaint: function () {}
    };
  }

  function rec() {
    return {
      id: 'r_1212', type: '기록', userKey: ME, nick: '조환비', date: '2026-12-11',
      minutes: 75, cond: 7, intensity: 6, done: ['스트록', '풋워크'], team: '{}',
      games: [{ a: 21, b: 18 }], pain: ['무릎'], weakness: ['풋워크'], note: ''
    };
  }

  function uiOf(patch) {
    var s = {
      mode: 'today', design: 'magazine', ratio: 'feed', shade: 'original', palette: 'night', recordId: 'r_1212', photo: null,
      phrase: '셔틀릭스', phraseComp: '셔틀릭스', phraseEdit: false,
      gym: '나래울', partner: '', rival: '', contest: '', event: 'B조 복식', result: '우승',
      compPartner: '', date: '2026-12-12', video: false
    };
    Object.keys(patch || {}).forEach(function (k) { s[k] = patch[k]; });
    return s;
  }

  test('ux1212-1200 ② 대회 인증 탭에는 오늘 운동용 두 입구가 없다', function () {
    var sc = SC();
    var ctx = ctxOf(stateOf([rec()]));
    sc._setState(uiOf({ mode: 'comp' }));
    var html = sc._sheetBody(ctx);
    excludes(html, 'data-sc-video="1"', '버스트 영상 버튼 없음');
    excludes(html, 'data-sc-smash="1"', '스매시 임팩트 버튼 없음');
    excludes(html, '오늘 운동이 떠요', '오늘 운동 문구 없음');
    includes(html, 'data-sc-field="contest"', '대회 입력칸은 그대로');
    includes(html, 'data-sc-mode="comp"', '탭은 그대로');
  });

  test('ux1212-1200 ② 오늘 운동 탭에서는 두 입구가 그대로 있다', function () {
    var sc = SC();
    var ctx = ctxOf(stateOf([rec()]));
    sc._setState(uiOf({ mode: 'today' }));
    var html = sc._sheetBody(ctx);
    includes(html, 'data-sc-video="1"', '버스트 영상 버튼');
    includes(html, 'data-sc-smash="1"', '스매시 임팩트 버튼');
    includes(html, '버스트 영상', '이름');
  });

  test('ux1212-1200 ② 탭을 옮기면 스매시 카드가 따라오지 않는다', function () {
    if (!hasNode) return;
    var src = readRoot('js/sharecard.js');
    includes(src, "if (ui.design === SMASH_DESIGN) ui.design = 'magazine';", '탭 이동 때 스매시 해제');
    includes(src, "var smashPick = ui.mode !== 'today' ? '' :", '스매시 배너는 오늘 운동만');
    includes(src, "var videoPick = ui.mode !== 'today' ? '' :", '버스트 영상은 오늘 운동만');
  });

  test('ux1212-1200 ② 대회 인증으로 열면 스매시 카드가 아니라 대회 카드로 시작한다', function () {
    var sc = SC();
    var ctx = ctxOf(stateOf([rec()]));
    var st = sc._initialState(ctx, { mode: 'comp', design: 'smash' });
    eq(st.mode, 'comp', '대회 인증 모드');
    eq(st.design, 'magazine', '스매시 대신 매거진');
  });

  /* ---------- ③ 카드 문구 직접 입력 ---------- */

  test('ux1212-1200 ③ 프리셋이 걸려 있어도 직접 입력칸은 늘 열려 있다 (bm-v1.189.0)', function () {
    var sc = SC();
    var ctx = ctxOf(stateOf([rec()]));
    sc._setState(uiOf({ mode: 'today', phrase: '셔틀릭스' }));
    var html = sc._sheetBody(ctx);
    includes(html, 'class="sc__phraseinput"', '입력칸 자체는 있다');
    includes(html, 'aria-label="카드 문구 직접 입력" value="셔틀릭스">', '프리셋 값이 늘 보이는 칸에');
    excludes(html, 'value="셔틀릭스" hidden', 'hidden 없음');
    /* 12/15 아침 점검 — 입력칸이 늘 열렸으니 [직접 쓰기] 칩은 중복이라 걷어냈다 */
    excludes(html, '>직접 쓰기<', '중복 칩 없음');
    includes(html, '지우고 바로 쓰면', '직접 쓰는 길은 칸 아래 한 줄 안내가 맡는다');
  });

  test('ux1212-1200 ③ [직접 쓰기]를 누른 상태에서는 입력칸이 열린다', function () {
    var sc = SC();
    var ctx = ctxOf(stateOf([rec()]));
    sc._setState(uiOf({ mode: 'today', phrase: '셔틀릭스', phraseEdit: true }));
    var html = sc._sheetBody(ctx);
    includes(html, 'value="셔틀릭스">', '열린 입력칸');
    excludes(html, 'value="셔틀릭스" hidden', 'hidden 없음');
  });

  test('ux1212-1200 ③ 이미 직접 쓴 문구면 입력칸에 그대로 열려 있다', function () {
    var sc = SC();
    var ctx = ctxOf(stateOf([rec()]));
    sc._setState(uiOf({ mode: 'today', phrase: '12월 첫 대회 우승' }));
    var html = sc._sheetBody(ctx);
    includes(html, 'value="12월 첫 대회 우승">', '직접 쓴 문구는 열린 칸');
    excludes(html, 'data-sc-phrase="custom"', '직접 쓰기 칩 없이도 바로 고친다');
  });

  test('ux1212-1200 ③ 입력칸을 여닫지 않는다 · 타이핑 중에는 칩 표시만 갱신한다', function () {
    if (!hasNode) return;
    var src = readRoot('js/sharecard.js');
    excludes(src, 'syncPhraseInput', '여닫는 함수 없음(bm-v1.189.0 — 늘 열림)');
    excludes(src, 'pin.hidden', '칸을 숨기지 않는다');
    includes(src, 'function phraseInputOf(node)', '칸은 이 한 곳에서 찾는다');
    /* 입력 이벤트는 칩 표시만 갱신하고 칸을 숨기지 않는다 */
    var onInput = src.slice(src.indexOf("node.addEventListener('input'"), src.indexOf("node.addEventListener('change'"));
    excludes(onInput, 'syncPhraseInput', '타이핑 중에는 여닫지 않음');
    includes(onInput, 'syncPhraseChips(node, ctx)', '칩 표시만 갱신');
    var chipsFn = src.slice(src.indexOf('function syncPhraseChips'), src.indexOf('function readPhoto'));
    excludes(chipsFn, 'pin.hidden', '칩 동기화도 칸을 숨기지 않는다');
  });

  test('ux1212-1200 ③ 카드 문구 칸은 미리보기 아래 · 접기 밖에서 바로 고친다 (bm-v1.189.0)', function () {
    var sc = SC();
    var ctx = ctxOf(stateOf([rec()]));
    sc._setState(uiOf({ mode: 'today' }));
    var html = sc._sheetBody(ctx);
    var preview = html.indexOf('class="sc__preview');
    var phrase = html.indexOf('sc__phrase"');
    var photo = html.indexOf('class="field sc__photo"');
    var more = html.indexOf('<details class="sc__more">');
    var lines = html.indexOf('data-sc-linesbox');
    ok(preview >= 0 && phrase > preview, '미리보기 아래에 문구 칸');
    /* 12/15 아침 점검 — 사진 넣기를 문구 블록보다 위로 올렸다(1 사진 고르고 → 2 저장 동선) */
    ok(photo > preview && photo < phrase, '사진 넣기가 문구 칸보다 먼저');
    ok(lines > phrase && lines < more, '내 문구 더 쓰기도 접기 밖');
    includes(html, '카드 가운데 크게 뜨는 글자', '바로 고칠 수 있다는 안내 한 줄');
  });

  test('ux1212-1200 ③ 탭을 옮겨도 문구 칸·입력값은 그대로 (bm-v1.189.0)', function () {
    var sc = SC();
    var ctx = ctxOf(stateOf([rec()]));
    sc._setState(uiOf({ mode: 'comp', phraseComp: '12월 첫 대회' }));
    var html = sc._sheetBody(ctx);
    includes(html, 'data-sc-field="phraseComp"', '대회 탭도 제목 칸');
    includes(html, 'value="12월 첫 대회">', '값이 보이는 칸에 그대로');
    excludes(html, 'value="12월 첫 대회" hidden', 'hidden 없음');
  });

  /* ---------- 버전 · 테스트 목록 ---------- */

  test('ux1212-1200 버전: bm-v1.180.0 으로 올리고 테스트 목록에 등록', function () {
    if (!hasNode) return;
    includes(readRoot('sw.js'), "var VERSION = 'bm-v1.192.0'", '서비스워커 버전');
    includes(readRoot('app.js'), "version: 'v1.192.0'", '앱 버전');
    includes(readRoot('js/push.js'), "version: 'v1.192.0'", '푸시 버전');
    includes(readRoot('js/racket3d.js'), "var REV = '1.192.0'", '3D 모듈 버전');
    includes(readRoot('index.html'), 'styles.css?v=20261216-3', '스타일 캐시 키');
    var twa = JSON.parse(readRoot('twa-manifest.json'));
    eq(twa.appVersionName, '1.192.0', 'TWA 이름');
    eq(twa.appVersion, '1.192.0', 'TWA appVersion');
    eq(twa.appVersionCode, 188, 'TWA 코드(직전 172 + 1)');
    includes(readRoot('README.md'), 'bm-v1.189.0', 'README 변경 이력');
    includes(readRoot('test/run.js'), 'test/ux1212-1200.test.js', '테스트 목록');
  });

  void D;
})(typeof globalThis !== 'undefined' ? globalThis : this);
