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

  test('12-09 라켓: 각오 배경과 저장·공유는 기본 접힘 한 줄(누르면 펼침)이다', function () {
    var html = RC().sheetBody(stateOf({ solo: 'jagang', daily: '스텝 20분' }));
    includes(html, '<details class="rkfold" data-rk-fold="motto">', '각오 배경 접힘');
    includes(html, '<details class="rkfold" data-rk-fold="share">', '저장·공유 접힘');
    excludes(html, 'data-rk-fold="motto" open', '기본은 접힘(각오 배경)');
    excludes(html, 'data-rk-fold="share" open', '기본은 접힘(저장·공유)');
    includes(html, '<summary class="rkfold__sum" data-rk-fold-sum="motto">', '한 줄 요약(각오 배경)');
    includes(html, '<summary class="rkfold__sum" data-rk-fold-sum="share">', '한 줄 요약(저장·공유)');
    eq(countOf(html, 'data-rk-fold='), 2, '접힌 줄은 두 개뿐');
  });

  test('12-09 라켓: 접힌 줄 안에 기존 항목이 그대로 살아 있다(동작·id 보존)', function () {
    var html = RC().sheetBody(stateOf({ solo: 'jagang', daily: '스텝 20분' }));
    var iShare = html.indexOf('data-rk-fold="share"');
    var iPick = html.indexOf('data-rk-pick');
    var iMotto = html.indexOf('data-rk-fold="motto"');
    var iMottoCard = html.indexOf('data-rk-motto');
    var iBrag = html.indexOf('class="rkbrag"');
    var iPlay = html.indexOf('class="rkplay"');
    var iWall = html.indexOf('class="rkwp"');
    ok(iMotto >= 0 && iMottoCard > iMotto && iMottoCard < iShare, '각오 배경 카드는 각오 배경 접힘 안');
    ok(iBrag > iShare && iBrag < iPick, '자랑 카드는 저장·공유 접힘 안');
    ok(iPlay > iShare && iPlay < iPick, '3D 랠리도 저장·공유 접힘 안');
    ok(iWall > iShare && iWall < iPick, '폰 바탕화면 카드도 저장·공유 접힘 안(맨 아래 중복 자리에서 옮김)');
    includes(html, 'data-rk-brag="1"', '3D 라켓만 저장');
    includes(html, 'data-rk-share="1"', '기록 + 라켓 공유 카드');
    includes(html, 'data-rk-play3d="1"', '3D 랠리 치기');
    includes(html, 'data-rk-wallpaper="1"', '폰 바탕화면 단추');
    includes(html, 'data-rk-poster-save', '9:16 배경화면 저장 단추');
    eq(countOf(html, 'class="rkwp"'), 1, '폰 바탕화면 카드는 한 곳에만');
  });

  test('12-09 라켓: 파츠 목록(탭)이 접힌 두 줄 바로 뒤에 온다', function () {
    var html = RC().sheetBody(stateOf({ solo: 'none' }));
    var i3d = html.indexOf('data-rk-3d');
    var iMotto = html.indexOf('data-rk-fold="motto"');
    var iShare = html.indexOf('data-rk-fold="share"');
    var iPick = html.indexOf('data-rk-pick');
    ok(i3d >= 0 && iMotto > i3d, '3D 다음에 각오 배경 줄');
    ok(iShare > iMotto, '그 다음 저장·공유 줄');
    ok(iPick > iShare, '바로 뒤에 파츠 탭');
    /* 두 접힘을 닫은 자리에서 바로 파츠 탭이 이어진다(사이에 펼친 카드가 없다) */
    includes(html, '</details><div class="rkpick" data-rk-pick>', '두 번째 접힘이 끝나면 곷 파츠 탭');
  });

  test('12-09 라켓: 한 줄 요약에 지금 글귀·매일 할 운동이 읽힌다', function () {
    var html = RC().sheetBody(stateOf({ solo: 'jagang', daily: '스매시 100개\n스텝 20분' }));
    var iNow = html.indexOf('data-rk-fold-now="motto"');
    var seg = html.slice(iNow, iNow + 200);
    includes(seg, '自强不息', '켜 둔 글귀');
    includes(seg, '매일 할 운동 스매시 100개 · 스텝 20분', '적어 둔 운동(줄바꿈은 ·)');
    var off = RC().sheetBody(stateOf({ solo: 'none' }));
    var iOff = off.indexOf('data-rk-fold-now="motto"');
    includes(off.slice(iOff, iOff + 200), '글귀 꺼짐', '꺼져 있으면 꺼짐');
    includes(off.slice(iOff, iOff + 200), '매일 할 운동 없음', '비어 있으면 없음');
  });

  test('12-09 라켓: 펼친 상태를 기억하는 코드와 접힘 스타일이 있다', function () {
    if (!hasNode) return;
    var js = readRoot('js/racketcustom.js');
    includes(js, 'var foldOpen = { motto: false, share: false };', '접힘 상태 기억');
    includes(js, "closest('[data-rk-fold-sum]')", '요약 줄 누름 처리');
    includes(js, 'foldOpen[foldId] = !!foldEl.open;', '펼침/접힘을 그대로 적음');
    var css = readRoot('styles.css');
    includes(css, '.rkfold__sum {', '한 줄 요약 스타일');
    includes(css, 'list-style: none;', '기본 삼각형 표식 없음');
    includes(css, '.rkfold__sum::-webkit-details-marker { display: none; }', '사파리 표식 없음');
    includes(css, '.rkfold__sum {\n  display: flex; align-items: center; gap: 8px;\n  min-height: 46px;', '누르기 쉬운 46px 줄');
    includes(css, '.rkfold[open] .rkfold__car { transform: rotate(180deg); }', '펼치면 화살표가 돌아감');
    /* 320px에서 접힌 줄 안쪽 카드가 폭을 밀어내지 않게(가로 넘침 0) */
    includes(css, '.rkfold { margin: 0; min-width: 0; }', '폭을 밀어내지 않게');
    includes(css, '.rkfold:not([open]) > .rkfold__body { display: none; }', '접힌 본문은 자리도 차지하지 않음');
  });

  /* =========================================================
   * ② 각오 배경 — 9:16 저장이 입력칸 글자를 그대로 담는다
   * ========================================================= */

  test('12-09 배경: 입력칸에 적던 운동을 저장 단추 없이 그림에 담는다(자동 동기화)', function () {
    var st = stateOf({ solo: 'jagang', daily: '스텝 20분' });
    var before = JSON.stringify(st);
    var next = RC().posterStateWith(st, 'jagang', '스매시 100개');
    eq(JSON.stringify(st), before, '원래 상태는 바뀌지 않는다(그림용 사본)');
    eq(next.me.theme.gear.custom.daily, '스매시 100개', '그림 사본에 지금 입력칸 글자');
    eq(next.me.gear.custom.daily, '스매시 100개', '화면용 사본도 같은 값');
    eq(RC().posterModel(next).daily.join(' '), '스매시 100개', '그림에 설 글자');
    eq(RC().posterModel(st).daily.join(' '), '스텝 20분', '저장값은 그대로');
    /* 오래된 값과 같으면 사본을 만들지 않고, 긴 글자도 40자·3줄 규칙 그대로 */
    eq(RC().posterStateWith(st, 'jagang', null).me.gear.custom.daily, '스텝 20분', '넘기지 않으면 저장값');
    ok(RC().posterStateWith(st, 'jagang', '가'.repeat(80)).me.gear.custom.daily.length <= RC().DAILY_MAX, '40자 제한');
  });

  test('12-09 배경: 9:16 저장은 시트의 입력칸 글자를 읽고, 저장값도 조용히 맞춘다', function () {
    if (!hasNode) return;
    var js = readRoot('js/racketcustom.js');
    var at = js.indexOf('function savePoster(host, ctx, btn)');
    ok(at > 0, '저장 함수');
    var body = js.slice(at, at + 3000);
    includes(body, "host.querySelector('[data-rk-daily-input]')", '입력칸 글자를 읽는다');
    includes(body, 'posterStateWith(state,', '그림에 그 글자를 담는다');
    includes(body, 'syncDailyQuiet(ctx, pendingDaily)', '저장값도 맞춘다(그림을 뜬 뒤)');
    includes(body, 'makePosterCanvas(soloAdded ? posterStateWith(state, SOLO_DEFAULT) : state)', '글귀 꺼짐 처리 그대로');
    excludes(body, 'saveCustom', '토스트·다시 그리기를 부르지 않는다');
    var quiet = js.slice(js.indexOf('function syncDailyQuiet(ctx, daily)'), js.indexOf('function syncDailyQuiet(ctx, daily)') + 900);
    includes(quiet, 'next.daily = normalizeDaily(daily);', '바꾸는 값은 매일 할 운동 하나');
    includes(quiet, 'ctx.actions.setGear({ custom: next })', '값만 조용히 저장');
  });

  test('12-09 배경: 미리보기 시트가 무엇을 담았는지 한 줄로 알려 준다', function () {
    var html = RC().posterSheetBody({ url: 'data:image/png;base64,x', autoDaily: '스텝 20분', dailySaved: true });
    includes(html, '입력칸에 적던 ‘스텝 20분’도 함께 담았어요', '담은 글자');
    includes(html, '저장도 해 두었어요', '저장도 함께');
    includes(html, '1080×1920 PNG', '크기 안내 그대로');
    var notSaved = RC().posterSheetBody({ url: 'data:image/png;base64,x', autoDaily: '스텝 20분', dailySaved: false });
    excludes(notSaved, '저장도 해 두었어요', '저장이 잠겼으면 저장 안내는 뺀다');
    var plain = RC().posterSheetBody({ url: 'data:image/png;base64,x' });
    excludes(plain, '입력칸에 적던', '적은 글자가 없으면 안내 없음');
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

  test('12-09 일지: 방금 저장한 오늘 기록을 그대로 채우는 줄이 함께 선다', function () {
    var todayRec = rec(U.ymd(), { cond: 6, minutes: 40, done: ['상체 스트록'] });
    var st = stateOf({}, {
      data: { records: [todayRec, rec(U.ymd(U.addDays(new Date(), -1)), { cond: 8, minutes: 70, done: ['스트록'] })], idx: {}, hearts: {} },
      ui: { tab: 'log', lastSavedLog: todayRec }
    });
    var bar = BM.views.log.quickFillBar(st);
    includes(bar, '지난 운동 그대로 채우기', '어제 기록은 그대로');
    includes(bar, '방금 저장한 오늘 기록 그대로 채우기', '방금 저장한 기록 줄');
    includes(bar, 'data-act="quick-fill-last"', '누르면 방금 저장한 기록으로');
    includes(bar, 'quickfill--pair', '두 줄임을 알리는 클래스');
    ok(bar.indexOf('지난 운동 그대로 채우기') < bar.indexOf('방금 저장한 오늘 기록 그대로 채우기'), '어제 → 방금 순서');
    /* 12/8(어제) 요약과 오늘 요약이 서로 다른 줄에 */
    var iLast = bar.indexOf('quickfill__last');
    includes(bar.slice(iLast), '40분', '방금 저장한 40분');
    includes(bar.slice(0, iLast), '70분', '어제 70분');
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
    includes(css, '.quickfill--pair .quickfill__btn + .quickfill__btn { margin-top: 6px; }', '두 줄 사이 간격');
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
