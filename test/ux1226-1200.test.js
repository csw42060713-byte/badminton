/* ============================================================
 * test/ux1226-1200.test.js — 12/26 점심 동호인 사용성 점검 3건 (로컬 미리보기)
 *
 *   1) MY → 내 커스텀 라켓 — 부위 탭(프레임 ↔ 스텐실)을 바꿀 때 위 3D 카드가
 *      '바디 설명·텍스트 단추가 보이는 큰 카드' ↔ '⚡·💥 칩만 남는 붙박이 카드'로
 *      오가며 화면이 출렁였습니다.
 *      → 붙박이로 접히는 기준을 '3D 카드 아래 끝이 붙박이 카드의 보이는 아래 끝에 닿을 때'로
 *        맞추고(예전 cvBottom - 90 → rkBottom - miniStickBottom), 다시 그릴 때도 카드의
 *        모양(is-mini) · 굳힌 높이 · 기준값을 그대로 이어받습니다.
 *   2) 인스타 공유 카드 → 대회 인증 '매거진' 버튼 부제가 '사진 꽉 차게 · 큰 숫자'로 남았습니다.
 *      → 대회 카드에 맞게 '성적 크게 · 매거진 표지'. (오늘 운동 탭 부제는 그대로)
 *   3) 1:1 매칭의 '전체 선수를 보여드릴게요' 토스트가 MY · 일지 & AI · 코트 점수판까지
 *      따라다녔습니다. → 탭을 옮길 때 이전 탭의 토스트를 지우고(status 영역 문구도 비움),
 *      탭을 옮긴 뒤 새로 띄우는 안내는 그대로 보입니다.
 *
 *   실행: node test/run.js
 * ============================================================ */
(function (root) {
  'use strict';
  var BM = root.BM;
  var t = BM.test, test = t.test, eq = t.eq, ok = t.ok, includes = t.includes, excludes = t.excludes;

  var hasNode = false;
  try { hasNode = typeof require === 'function' && typeof root.__REPO_ROOT__ === 'string'; } catch (e) { hasNode = false; }

  function readRoot(file) {
    var fs = require('fs'), path = require('path');
    return fs.readFileSync(path.join(root.__REPO_ROOT__, file), 'utf8');
  }

  /* =========================================================
   * ① 내 커스텀 라켓 — 탭 전환 시 위 3D 카드가 출렁이지 않는다
   * ========================================================= */

  test('12-26 점심 ① 라켓 붙박이 기준: 3D 카드 아래 끝이 붙박이 카드 아래 끝에 닿을 때 접는다', function () {
    if (!hasNode) return;
    var js = readRoot('js/racketcustom.js');
    includes(js, 'function miniStickBottom()', '붙박이 카드 보이는 높이 계산');
    includes(js, "window.matchMedia('(min-width: 520px)').matches) ? 284 : 240", 'CSS 잘림 높이(240/284)와 같은 값');
    includes(js, 'return h - 16;', 'sticky top(-16px)을 뺀 보이는 아래 끝');
    includes(js, "card.dataset.rkBottom = String(Math.round(card.getBoundingClientRect().bottom - bTop + body.scrollTop));",
      '큰 카드일 때 3D 카드 아래 끝을 잰다');
    includes(js, 'var threshold = rkBottom ? Math.max(120, rkBottom - miniStickBottom()) : Math.max(120, cvBottom - 90);',
      '접히는 기준 = 카드 아래 끝 − 붙박이 보이는 높이');
    includes(js, 'var want = has ? body.scrollTop > threshold - 24 : body.scrollTop > threshold;',
      '경계 깜빡임 방지 24px 여유');
    /* 예전 기준(캔버스가 화면 위로 지나가는 순간)으로는 더 이상 접지 않는다 */
    excludes(js, 'var want = body.scrollTop > Math.max(120, cvBottom - 90);', '예전 캔버스 기준으로는 접지 않음');
    /* CSS 잘림 높이·sticky 위치는 그대로 — JS 기준값이 CSS 와 어긋나지 않는다 */
    var css = readRoot('styles.css');
    includes(css, 'position: sticky; top: -16px;', 'sticky top −16px 유지');
    includes(css, 'clip-path: inset(0 0 calc(100% - 240px) 0 round 20px);', '폰 잘림 240px 유지');
    includes(css, 'clip-path: inset(0 0 calc(100% - 284px) 0 round 20px);', '넓은 화면 잘림 284px 유지');
    includes(js, 'if (!card.style.height) card.style.height = card.offsetHeight + \'px\';', '높이 굳히기 그대로');
  });

  test('12-26 점심 ① 라켓 탭 전환: 다시 그릴 때도 카드 모양·높이·기준값을 그대로 이어받는다', function () {
    if (!hasNode) return;
    var js = readRoot('js/racketcustom.js');
    includes(js, "var wasMini = !!(oldCard && oldCard.classList.contains('is-mini'));", '붙박이였는지 기억');
    includes(js, "var wasH = oldCard ? oldCard.style.height : '';", '굳힌 높이 기억');
    includes(js, "var wasCv = oldCard ? (oldCard.dataset.cvBottom || '') : '';", '캔버스 기준값 기억');
    includes(js, "var wasRk = oldCard ? (oldCard.dataset.rkBottom || '') : '';", '카드 아래 끝 기준값 기억');
    includes(js, "if (wasMini && wasH) { nextCard.style.height = wasH; nextCard.classList.add('is-mini'); }",
      '새 카드에도 붙박이 모양과 높이를 그대로');
    includes(js, 'if (wasCv) nextCard.dataset.cvBottom = wasCv;', '기준값 이어받기');
    includes(js, 'if (wasRk) nextCard.dataset.rkBottom = wasRk;', '기준값 이어받기');
    /* 다시 그리는 순서: 기존 scroll 보존 → mount3d → 새 카드에 모양 이어받기 → syncMini */
    var iMount = js.indexOf('mount3d(host, ctx);\n    var nextCard = body.querySelector(\'.rk3d\');');
    var iSync = js.indexOf('syncMini(host);\n    firePendingBurst();');
    ok(iMount > 0 && iSync > iMount, 'mount3d 다음, syncMini 전에 이어받는다');
    /* 큰 카드의 텍스트 단추·바디 설명은 그대로 */
    includes(js, '⚡ 스매시 쳐보기', '큰 카드 텍스트 단추 유지');
    includes(js, '💥 바닥 강타', '큰 카드 바닥 강타 유지');
    includes(js, 'function miniStripHtml(state)', '붙박이 카드 조작 줄 유지');
  });

  /* =========================================================
   * ② 인스타 공유 카드 → 대회 인증 매거진 부제
   * ========================================================= */

  function uiState(patch) {
    var s = {
      mode: 'today', design: 'receipt', ratio: 'feed', shade: 'original', palette: 'night',
      bg: '', photo: null, filter: 'auto', nums: 'show', win: true, badge: false, deco: false,
      frame: 'none', phrase: '민턴일기', phraseComp: '민턴일기', textPos: 'bottom',
      recordId: 'rmorning', photoX: 0, photoY: 0, photoZoom: 1, gym: '', partner: '', rival: '',
      contest: '', event: '', result: '우승', compPartner: '', date: '2026-12-26'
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

  test('12-26 점심 ② designNoteText: 대회 인증 매거진 부제는 "성적 크게 · 매거진 표지", 오늘 탭은 그대로', function () {
    var sc = BM.sharecard;
    eq(sc.designNoteText('comp', 'magazine'), '성적 크게 · 매거진 표지', '대회 인증 매거진 부제');
    eq(sc.designNoteText('today', 'magazine'), '사진 꽉 차게 · 큰 숫자', '오늘 운동 매거진 부제 유지');
    eq(sc.designNoteText('comp', 'receipt'), '오늘의 대회 영수증', '영수증 부제 유지');
    eq(sc.designNoteText('today', 'receipt'), '오늘의 민턴 영수증', '오늘 운동 영수증 부제 유지');
    eq(sc.designNoteText('comp', 'sticker'), '투명 · 스토리에 붙이기', '스티커 부제 유지');
  });

  test('12-26 점심 ② 공유 시트: 대회 인증 매거진 버튼에 새 부제가 찍히고 옛 부제는 없다', function () {
    var sc = BM.sharecard;
    sc._setState(uiState({ mode: 'comp' }));
    var compHtml = sc._sheetBody(sheetCtx());
    includes(compHtml, 'data-sc-design="magazine"', '매거진 버튼');
    includes(compHtml, '성적 크게 · 매거진 표지', '대회 인증 매거진 부제');
    excludes(compHtml, '사진 꽉 차게 · 큰 숫자', '대회 인증에 옛 부제가 남지 않는다');
    sc._setState(uiState({ mode: 'today' }));
    var todayHtml = sc._sheetBody(sheetCtx());
    includes(todayHtml, '사진 꽉 차게 · 큰 숫자', '오늘 운동 매거진 부제는 그대로');
    excludes(todayHtml, '성적 크게 · 매거진 표지', '오늘 운동에 대회 부제는 없다');
  });

  test('12-26 점심 ② 매거진 카드 본문: 대회 카드는 성적(result)이 큰 글씨, 대회명은 kicker 그대로', function () {
    var sc = BM.sharecard;
    var m = sc.compModel({ contest: '나래울 클럽 대회', event: '혼합복식', result: '우승', partner: '', date: '2026-12-26' });
    eq(m.result, '우승', '큰 글씨 = 성적');
    eq(m.contest, '나래울 클럽 대회', 'kicker = 대회명');
    var js = readJsonSrc();
    includes(js, "big: { value: m.result, unit: '', label: '성적' }", '대회 인증 big = 성적 유지');
    includes(js, 'kicker: m.contest', '대회명 kicker 유지');
  });

  function readJsonSrc() {
    if (!hasNode) return '';
    return readRoot('js/sharecard.js');
  }

  /* =========================================================
   * ③ 탭 이동 후 이전 토스트 문구 잔존 해소
   * ========================================================= */

  test('12-26 점심 ③ 탭을 옮길 때 이전 탭 토스트를 지운다 (탭 변경 분기에서만)', function () {
    if (!hasNode) return;
    var app = readRoot('app.js');
    includes(app, "if (typeof UI !== 'undefined' && UI.toastClear) UI.toastClear();", '탭 변경 시 토스트 지움');
    var iTab = app.indexOf('if (state.ui.tab !== currentTab) {');
    var iClear = app.indexOf('UI.toastClear();', iTab);
    var iMount = app.indexOf('mountView(state.ui.tab);', iTab);
    ok(iTab > 0 && iClear > iTab && iClear < iMount, '새 탭을 그리기 전에 지운다');
    /* repaint(같은 탭 다시 그리기)에서는 지우지 않는다 — 저장·테마 안내는 그대로 */
    var iRepaint = app.indexOf('function repaint() {');
    var iRepaintEnd = app.indexOf('function challengeToast', iRepaint);
    var rep = app.slice(iRepaint, iRepaintEnd);
    excludes(rep, 'toastClear', '같은 탭 다시 그리기(repaint)에서는 토스트를 건드리지 않는다');
  });

  test('12-26 점심 ③ toastClear: 숨김뿐 아니라 status 영역의 옛 문구·종류도 비운다', function () {
    if (!hasNode) return;
    var ui = readRoot('js/ui.js');
    includes(ui, "node.classList.remove('is-on'); node.classList.remove('has-act'); node.style.bottom = '';", '숨김 그대로');
    includes(ui, 'while (node.firstChild) node.removeChild(node.firstChild);', '옛 안내 문구를 비운다');
    includes(ui, "node.removeAttribute('data-kind');", '오류 색 표시도 지운다');
    /* 토스트를 띄울 때 나머지 동작은 그대로 */
    includes(ui, "node.setAttribute('role', 'status');", 'role=status 유지');
    includes(ui, "toast: toast, toastClear: toastClear", '밖에서 쓸 수 있게 그대로');
  });

  test('12-26 점심 ③ 보존: 탭을 바꾼 뒤 띄우는 안내는 토스트 지우기 뒤에 나온다(같은 틱)', function () {
    if (!hasNode) return;
    /* setTab → emit 이 동기(subs[i](state))라서 setTab 직후의 UI.toast 는 지우기 뒤에 뜬다 */
    var store = readRoot('js/store.js');
    includes(store, 'subs[i](state);', '구독자에게 같은 틱에 바로 알림(동기 emit)');
    var log = readRoot('js/views/log.js');
    var iSet = log.indexOf("ctx.actions.setTab('community');");
    var iToast = log.indexOf("UI.toast('커뮤니티 글쓰기로 옮겼어요');", iSet);
    ok(iSet > 0 && iToast > iSet, 'setTab 다음에 띄우는 안내는 지워지지 않는다');
    var gyms = readRoot('js/views/gyms.js');
    var iSet2 = gyms.indexOf("c.actions.setTab('matching');");
    var iToast2 = gyms.indexOf("UI.toast('매칭에서 실제 동호인을 찾아보세요');", iSet2);
    ok(iSet2 > 0 && iToast2 > iSet2, '매칭으로 옮긴 뒤의 안내도 지워지지 않는다');
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
