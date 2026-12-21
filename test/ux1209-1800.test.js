/* ============================================================
 * test/ux1209-1800.test.js — 12-09 18:00 동호인 사용성 점검 3건 (로컬 미리보기)
 *
 *   ① 내 커스텀 라켓 — 3D 쇼룸 아래가 너무 길어(각오 배경 카드 · 자랑/공유 카드 ·
 *      3D 랠리 · 폰 바탕화면) 프레임/거트/그립 파츠를 고르려면 한참 내려야 했습니다.
 *      → '각오 배경' · '저장·공유' 두 줄로 접고, 누르면 그 자리에서 펼칩니다(<details>).
 *   ② 각오 배경 저장 동선 — '매일 할 운동'을 적고 옆 '저장'을 누르지 않은 채
 *      '📱 폰 배경화면 저장 9:16'을 눌러도 그 글자가 1080×1920 그림에 담기게(자동 동기화).
 *      시트 맨 아래 구 안내("안드로이드 앱을 설치하면 폰 바탕화면으로 쓸 수 있어요")가
 *      위 9:16 저장과 겹쳐 보이던 자리는 한 곳(저장·공유 접힘)으로 모으고 문구도 구분합니다.
 *   ③ 일지 & AI — 저장 직후 '스매시 임팩트로 공유'가 곧바로 저장되는 것처럼 읽히던 버튼을
 *      '스매시 임팩트 공유 카드 열기'로 바꾸고, 어제(12/8) 기록만 남아 보이던
 *      '지난 운동 그대로 채우기' 옆에 '방금 저장한 오늘 기록 그대로 채우기'를 둡니다.
 *
 * 실행: node test/run.js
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

  function RC() { return BM.racketcustom; }

  function countOf(s, needle) { return String(s).split(needle).length - 1; }

  /* 라켓 시트·일지 화면을 그리는 데 필요한 최소 state */
  function stateOf(custom, patch) {
    var me = {
      key: BM.seed.ME, nick: '나래', level: 'C조', discipline: '복식',
      theme: { theme: 'th_def', avatar: '🏸', role: 'club', gear: { custom: custom || {} } },
      gear: { custom: custom || {} }
    };
    var st = {
      ready: true, mode: 'local', me: me, rows: [],
      data: { records: [], idx: {}, hearts: { balance: 0 } },
      drafts: { log: { date: U.ymd(), cond: null, intensity: null, minutes: null, done: [], games: [{ a: '', b: '' }], pain: [], weakness: [], note: '', pro: {} } },
      ui: { tab: 'log', lastSavedLog: null },
      routine: {}, routinePref: false, stats: {}
    };
    if (patch) {
      Object.keys(patch).forEach(function (k) {
        if (k === 'ui') st.ui = Object.assign({}, st.ui, patch.ui);
        else st[k] = patch[k];
      });
    }
    return st;
  }

  function rec(date, extra) {
    return Object.assign({ id: 'r_' + date, type: '기록', date: date, userKey: BM.seed.ME, createdAt: date + ' 19:00:00' }, extra || {});
  }

  /* =========================================================
   * ① 3D 아래 두 줄 접기 — 파츠 탭이 바로 보인다
   * ========================================================= */

  test('12-09 라켓: 저장·공유는 기본 접힘 한 줄(누르면 펼침) — bm-v1.168.0 각오 배경 줄은 없앰', function () {
    var html = RC().sheetBody(stateOf({}));
    includes(html, '<details class="rkfold" data-rk-fold="share">', '저장·공유 접힘');
    excludes(html, 'data-rk-fold="motto"', '각오 배경 접힘 없음');
    excludes(html, 'data-rk-fold="share" open', '기본은 접힘');
    includes(html, '<summary class="rkfold__sum" data-rk-fold-sum="share">', '한 줄 요약(저장·공유)');
    eq(countOf(html, 'data-rk-fold='), 1, '접힌 줄은 하나뿐');
    includes(html, '자랑 카드 · 공유', '제목');
    includes(html, '자랑 카드 · 인스타 공유 카드', '요약 한 줄');
    excludes(html, '자랑 카드 · 인스타 공유 카드 · 폰 배경화면', '폰 배경화면은 접힘 밖으로 나갔다(bm-v1.213.0)');
  });

  test('12-09 라켓: 접힌 줄 안에 기존 항목이 그대로 살아 있다(동작·id 보존)', function () {
    var html = RC().sheetBody(stateOf({}));
    var iShare = html.indexOf('data-rk-fold="share"');
    var iPick = html.indexOf('data-rk-pick');
    var i3d = html.indexOf('data-rk-3d');
    var iBrag = html.indexOf('class="rkbrag"');
    var iPlay = html.indexOf('class="rkplay"');
    var iWall = html.indexOf('class="rkwp"');
    var iDl = html.indexOf('class="rkdl"');
    excludes(html, 'data-rk-motto', '각오 배경 카드 없음');
    ok(iBrag > iShare && iBrag < iPick, '자랑 카드는 저장·공유 접힘 안');
    ok(iPlay >= 0 && iPlay < iShare, '3D 랠리는 접힘 밖 — 3D 바로 아래·저장·공유 줄보다 위(bm-v1.168.0)');
    ok(iDl > iShare && iDl < iPick, '9:16 배경화면 단추도 저장·공유 접힘 안');
    ok(iWall > i3d && iWall < iShare, '폰 바탕화면 카드는 3D 쇼룸 바로 아래·저장·공유 접힘 밖(bm-v1.213.0)');
    excludes(html.slice(iShare, iPick), 'class="rkwp"', '접힘 안에 바탕화면 카드 중복 없음');
    includes(html, 'data-rk-brag="1"', '3D 라켓만 저장');
    includes(html, 'data-rk-share="1"', '기록 + 라켓 공유 카드');
    includes(html, 'data-rk-play3d="1"', '3D 랠리 치기');
    includes(html, 'data-rk-wallpaper="1"', '폰 바탕화면 단추');
    includes(html, 'data-rk-poster-save="1"', '9:16 배경화면 저장 단추');
    eq(countOf(html, 'class="rkwp"'), 1, '폰 바탕화면 카드는 한 곳에만');
  });

  test('12-09 라켓: 파츠 목록(탭)이 접힌 줄 바로 뒤에 온다', function () {
    var html = RC().sheetBody(stateOf({}));
    var i3d = html.indexOf('data-rk-3d');
    var iShare = html.indexOf('data-rk-fold="share"');
    var iPick = html.indexOf('data-rk-pick');
    ok(i3d >= 0 && iShare > i3d, '3D 다음에 저장·공유 줄');
    ok(iPick > iShare, '바로 뒤에 파츠 탭');
    /* 접힘을 닫은 자리에서 바로 파츠 탭이 이어진다(사이에 펼친 카드가 없다) */
    includes(html, '</details><div class="rkpick" data-rk-pick>', '접힘이 끝나면 곧 파츠 탭');
  });

  test('12-09 라켓: 한 줄 요약에 무엇이 들었는지 읽힌다', function () {
    var html = RC().sheetBody(stateOf({}));
    var iNow = html.indexOf('data-rk-fold-now="share"');
    ok(iNow > 0, '저장·공유 요약 줄');
    var seg = html.slice(iNow, iNow + 160);
    includes(seg, '자랑 카드 · 인스타 공유 카드', '무엇이 들었는지');
    excludes(seg, '폰 배경화면', '폰 배경화면은 접힘 밖 카드(bm-v1.213.0)');
    excludes(seg, '글귀', '글귀 이야기 없음');
    excludes(seg, '3D 랠리', '게임은 접힘 밖으로 나갔다');
  });

  test('12-09 라켓: 펼친 상태를 기억하는 코드와 접힘 스타일이 있다', function () {
    if (!hasNode) return;
    var js = readRoot('js/racketcustom.js');
    includes(js, 'var foldOpen = { share: false };', '접힘 상태 기억(저장·공유 한 줄)');
    includes(js, "closest('[data-rk-fold-sum]')", '요약 줄 누름 처리');
    includes(js, 'foldOpen[foldId] = !!foldEl.open;', '펼침/접힘을 그대로 적음');
    var css = readRoot('styles.css');
    includes(css, '.rkfold__sum {', '한 줄 요약 스타일');
    includes(css, 'list-style: none;', '기본 삼각형 표식 없음');
    includes(css, '.rkfold__sum::-webkit-details-marker { display: none; }', '사파리 표식 없음');
    includes(css, '.rkfold__sum {\n  display: flex; align-items: center; gap: 8px;\n  min-height: 46px;', '누르기 쉬운 46px 줄');
    includes(css, '.rkfold[open] .rkfold__car { transform: rotate(180deg); }', '펼치면 화살표가 돌아간다');
    /* 320px에서 접힌 줄 안쪽 카드가 폭을 밀어내지 않게(가로 넘침 0) */
    includes(css, '.rkfold { margin: 0; min-width: 0; }', '폭을 밀어내지 않게');
    includes(css, '.rkfold:not([open]) > .rkfold__body { display: none; }', '접힌 본문은 자리도 차지하지 않음');
  });

  /* =========================================================
   * ② 각오 배경 — 9:16 저장이 입력칸 글자를 그대로 담는다
   * ========================================================= */

  test('12-09 배경(bm-v1.168.0): 9:16 그림에는 라켓만 — 글자·운동을 담지 않는다', function () {
    var st = stateOf({ body: 'power77' });
    var before = JSON.stringify(st);
    var next = RC().posterStateWith(st);
    eq(JSON.stringify(st), before, '원래 상태는 바뀌지 않는다(그림용 사본)');
    var m = RC().posterModel(next);
    eq(m.solo, undefined, '한자 없음');
    eq(m.daily, undefined, '매일 할 운동 없음');
    eq(m.nick, '나래', '별명은 그대로 담긴다');
    var L = RC().posterLayout(1080, 1920);
    eq(L.han, undefined, '한자 자리 없음');
    eq(L.rule, undefined, '세로 구분선 없음');
    eq(L.seal, undefined, '낙관 자리 없음');
    ok(L.racket.x + L.racket.w < 1080 && L.racket.w > 700, '라켓이 가운데를 크게');
  });

  test('12-09 배경(bm-v1.168.0): 9:16 저장은 저장값을 건드리지 않는다', function () {
    if (!hasNode) return;
    var js = readRoot('js/racketcustom.js');
    var at = js.indexOf('function savePoster(host, ctx, btn)');
    ok(at > 0, '저장 함수');
    var body = js.slice(at, at + 2000);
    excludes(body, 'data-rk-daily-input', '입력칸을 읽지 않는다');
    excludes(body, 'syncDailyQuiet', '저장값 동기화 없음');
    excludes(body, 'saveCustom', '토스트·다시 그리기를 부르지 않는다');
    includes(body, 'makePosterCanvas(state)', '지금 라켓으로 그림');
  });

  test('12-09 배경(bm-v1.168.0): 미리보기 시트가 무엇을 담았는지 한 줄로 알려 준다', function () {
    var html = RC().posterSheetBody({ url: 'data:image/png;base64,x' });
    includes(html, '내 커스텀 3D 라켓만 담았어요', '담긴 것 안내');
    includes(html, '1080×1920 PNG', '크기 안내 그대로');
    excludes(html, '입력칸에 적던', '입력칸 안내 없음');
    excludes(html, '唯我獨尊', '한자 없음');
  });

  test('12-09 바탕화면: 웹 안내가 9:16 사진 저장과 라이브 바탕화면을 구분한다', function () {
    var W = BM.wallpaper;
    var hint = W.hintText();
    includes(hint, '안드로이드', '안드로이드 앱 안내는 그대로');
    includes(hint, '라이브 바탕화면', '움직이는 바탕화면');
    includes(hint, '사진이 아니라', '사진 저장(9:16)과 다르다고 밝힘');
    excludes(hint, '안드로이드 셔틀릭스 앱을 설치하면 폰 바탕화면으로 쓸 수 있어요.', '중복되던 구 문장은 없음');
  });

  /* =========================================================
   * ③ 일지 & AI — 공유 버튼 문구 · 방금 저장한 기록으로 채우기
   * ========================================================= */

  test('12-09 일지: 공유 버튼은 "카드 열기"임을 문구와 안내로 밝힌다', function () {
    var st = stateOf({}, { ui: { tab: 'log', lastSavedLog: rec(U.ymd(), { minutes: 40, cond: 6, done: ['드라이브'] }) } });
    var html = BM.views.log.shareNowHtml(st, st.ui.lastSavedLog);
    includes(html, '스매시 임팩트 공유 카드 열기', '버튼 문구');
    excludes(html, '스매시 임팩트로 공유', '곧바로 공유되는 것처럼 읽히던 문구는 없음');
    includes(html, '누르면 공유 카드 미리보기가 열려요', '무엇이 열리는지 한 줄 안내');
    includes(html, 'data-act="share-card"', '동작은 그대로');
    includes(html, 'data-sc-design="smash"', '디자인은 그대로');
  });

  /* 2026-12-11 18:00 점검 — 저장 직후 큰 단추 두 개가 나란히 서던 자리를 한 카드로 정리했습니다.
   *  · 큰 단추 = 방금 저장한 오늘 기록, 지난 운동 = 같은 카드 아래 작은 한 줄. */
  /* 2026-12-13 18:00 점검 — 저장 직후 큰 단추가 '오늘 일지' 입력칸 위를 차지하지 않도록
   *  큰 단추를 아예 빼고 작은 글씨 한 줄(두 링크)만 남겼습니다. */
  test('12-09 일지: 방금 저장한 기록은 작은 줄로 남고 큰 단추는 없다', function () {
    var todayRec = rec(U.ymd(), { cond: 6, minutes: 40, done: ['상체 스트록'] });
    var st = stateOf({}, {
      data: { records: [todayRec, rec(U.ymd(U.addDays(new Date(), -1)), { cond: 8, minutes: 70, done: ['스트록'] })], idx: {}, hearts: {} },
      ui: { tab: 'log', lastSavedLog: todayRec }
    });
    var bar = BM.views.log.quickFillBar(st);
    includes(bar, '지난 운동 그대로 채우기', '지난 운동은 작은 줄로 남는다');
    includes(bar, '방금 저장한 오늘 기록 그대로 채우기', '방금 저장한 기록 줄');
    includes(bar, 'data-act="quick-fill-last"', '누르면 방금 저장한 기록으로');
    includes(bar, 'data-act="quick-fill"', '지난 운동 채우기도 그대로');
    includes(bar, 'quickfill--saved', '한 카드로 묶인 줄');
    includes(bar, 'quickfill__alt', '작은 줄(보조) 하나');
    excludes(bar, 'quickfill--pair', '큰 단추 두 개를 나란히 세우지 않는다');
    eq((bar.match(/class="quickfill__btn/g) || []).length, 0, '저장 직후 큰 단추는 없다');
    ok(bar.indexOf('지난 운동 그대로 채우기') < bar.indexOf('방금 저장한 오늘 기록 그대로 채우기'), '지난 운동이 먼저, 방금 기록이 뒤');
    includes(bar, '70분', '지난 운동 70분');
    includes(bar, '방금 저장한 오늘 기록 그대로 채우기', '방금 저장한 40분은 같은 줄 안');
  });

  test('12-09 일지: 저장 직후가 아니면 방금 저장 줄은 없다(기존 동작 그대로)', function () {
    var st = stateOf({}, {
      data: { records: [rec(U.ymd(), { minutes: 40 }), rec(U.ymd(U.addDays(new Date(), -1)), { minutes: 70 })], idx: {}, hearts: {} },
      ui: { tab: 'log', lastSavedLog: null }
    });
    var bar = BM.views.log.quickFillBar(st);
    includes(bar, '지난 운동 그대로 채우기', '지난 운동 줄은 그대로');
    excludes(bar, '방금 저장한 오늘 기록', '저장 직후가 아니면 없음');
    excludes(bar, 'quickfill--pair', '한 줄');
    /* 채울 값이 없는 기록이면 줄을 만들지 않는다 */
    st.ui.lastSavedLog = rec(U.ymd(), { note: '메모만' });
    eq(BM.views.log.justSavedFillSource(st), null, '채울 값이 없으면 null');
    /* 오늘 것만 있는 새 사용자도 예전처럼 버튼이 없다 */
    var only = stateOf({}, { data: { records: [rec(U.ymd(), { minutes: 40 })], idx: {}, hearts: {} }, ui: { tab: 'log', lastSavedLog: null } });
    eq(BM.views.log.quickFillBar(only), '', '오늘 일지만 있으면 지난 운동 버튼 없음');
  });

  test('12-09 일지: 지난 운동은 여전히 오늘 이전 기록에서 가져온다(같은 날 중복 저장 방지)', function () {
    var todayRec = rec(U.ymd(), { minutes: 40 });
    var yRec = rec(U.ymd(U.addDays(new Date(), -1)), { minutes: 70 });
    var st = stateOf({}, { data: { records: [todayRec, yRec], idx: {}, hearts: {} }, ui: { tab: 'log', lastSavedLog: todayRec } });
    eq(BM.views.log.lastFillSource(st).id, yRec.id, '오늘 일지는 건너뛴다');
  });

  test('12-09 일지: 방금 저장한 기록 줄을 누르면 그 값으로 초안이 채워진다', function () {
    if (!hasNode) return;
    var src = readRoot('js/views/log.js');
    includes(src, "closest('[data-act=\"quick-fill-last\"]')", '누름 처리');
    includes(src, 'var savedRec = justSavedFillSource(ctx.store.state);', '방금 저장한 기록');
    includes(src, 'ctx.actions.setDraft(savedPatch);', '초안 채우기(저장 동작은 그대로)');
    includes(src, "UI.toast('방금 저장한 오늘 기록으로 채웠어요", '무엇을 했는지 안내');
    var css = readRoot('styles.css');
    includes(css, '.quickfill__last {', '조용한 보조 줄 스타일');
    /* 2026-12-11 18:00 — 큰 단추 두 개 사이 간격 규칙 대신, 같은 카드 안 작은 줄 스타일 */
    includes(css, '.quickfill__alt {', '지난 운동은 작은 줄');
    excludes(css, '.quickfill--pair .quickfill__btn + .quickfill__btn', '큰 단추 두 개짜리 규칙은 없앰');
  });

  /* =========================================================
   * 보호 — 기존 흐름(저장·공유 카드·AI 코칭)은 그대로
   * ========================================================= */

  test('12-09 보호: 공유 카드·3D·바탕화면 모듈의 기존 연결은 그대로다', function () {
    var js = readRoot('js/racketcustom.js');
    includes(js, "closest('[data-rk-brag]')", '자랑 카드');
    includes(js, "closest('[data-rk-play3d]')", '3D 랠리');
    includes(js, "closest('[data-rk-poster-save]')", '9:16 저장');
    includes(js, "closest('[data-rk-wallpaper]')", '바탕화면');
    includes(js, 'BM.wallpaper.apply', '바탕화면 연결');
    includes(js, "closest('[data-rk-prev-file]')", '파일로 저장');
    includes(js, 'BM.sharecard.saveOrShare', '공유 카드 모듈');
    var logJs = readRoot('js/views/log.js');
    includes(logJs, "closest('[data-act=\"share-card\"]')", '일지 → 공유 카드');
    includes(logJs, 'BM.sharecard.open(ctx, { mode: \'today\', record: rec })', '기록으로 카드 열기');
  });
})(this);
