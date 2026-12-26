/* ============================================================
 * test/ux1224-1200.test.js — 2026-12-24 12:00 동호인 사용성 점검 3건 (로컬 미리보기)
 *
 *   ① 내 커스텀 라켓 › 참 — '에메랄드 윙' 중복 노출·중복 결제 방지
 *      · bm-v1.174.0 wing_tag 와 bm-v1.221.0 emerald_wing 이 이름·색·설명·2❤ 레어까지 똑같이
 *        두 칸으로 보여, 이미 산 사람이 또 2하트를 쓰고 살 위험이 있었습니다.
 *      · emerald_wing 은 SQL(heart-rpc-v1.229-all.sql · 109품목)·바탕화면·3D 와 맞물려 있어
 *        id·가격·itemsOf 109품목은 그대로 두고, 화면 카탈로그에서만 겹치는 새 칸을 접으며
 *        (visibleItems), 보유 상태는 두 id 를 한 벌로 잇습니다(isUnlocked 별칭 · samePart).
 *      · 이미 가진 파츠(별칭 포함)는 buyPart 가 하트를 다시 빼지 않고 바로 입기만 합니다.
 *   ② 📱 폰 바탕화면으로 설정하기 — 웹(PC·아이폰) 클릭 시 토스트만 띄우고 끝나지 않고
 *      설치 안내 시트로 이어집니다: 「⬇️ 셔틀릭스 통합 앱(v2.2 · vc216) 받기」(APK_URL) + wp.html.
 *      bm-v1.220.0 의 통합 앱 링크·appEnv 판별·기존 토스트 문구는 그대로입니다.
 *   ③ MY 빈 항목 안내 & 내 라켓 · 스트링 문구
 *      · MY 카드 안내는 실제로 비어 있는 항목만 모두 나열하고 [채우기] 로 꾸미기 시트에 잇습니다.
 *        '플레이 스타일'은 주력 종목(복식)과 다른 항목이라 괄호 예시를 붙여 혼동을 없앱니다.
 *      · 스트링 교체일 "12/10 맴" → "12/10 교체".
 *      · 🎨 아이콘만 있던 라켓 꾸미기 단추에 "꾸미기" 라벨과 읽어 주는 이름(aria-label).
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

  var ME = 'u_1224_me';
  var APK_URL = 'https://drive.google.com/file/d/1WQqBbuqXJgx0qMvyavTSp_GTlhUBXISL/view?usp=drivesdk';

  function stateWith(custom, patch) {
    var c = custom || {
      body: 'power77', frame: 'matte', string: 'lime', grip: 'black', stencil: 'none',
      charm: 'wing_tag', effect: 'none', unlocked: ['charm:wing_tag']
    };
    var st = {
      ready: true, mode: 'local', rows: [],
      me: {
        key: ME, nick: '조환비', level: 'C조', discipline: '복식', region: '경기', club: '나래울',
        theme: { theme: 'th_def', avatar: '🦋', gear: {
          racket: '아스트록스 88D', string: 'BG80', tension: 26, strungAt: '2026-12-10', cycleDays: 60,
          custom: c
        } }
      },
      data: BM.store.derive([], ME),
      drafts: { log: {} }, ui: { tab: 'my' }, stats: { writes: 0 }
    };
    if (patch) Object.keys(patch).forEach(function (k) { st[k] = patch[k]; });
    return st;
  }

  /* bm-v1.231.0 부터는 참 탭도 6종 접힘으로 시작합니다(기준 저장소 18fe2025 에는 없음).
   *  어느 쪽 기준에서도 같은 칸을 세도록, 펼치기 함수가 있으면 참 탭만 펼쳐 두고 봅니다. */
  function expandCharm() {
    var RC = BM.racketcustom;
    if (typeof RC._partFold === 'function') RC._partFold('charm', true);
  }
  function foldCharmBack() {
    var RC = BM.racketcustom;
    if (typeof RC._partFold === 'function') RC._partFold('charm', false);
  }

  /* =========================================================
   * ① 에메랄드 윙 중복 노출·중복 결제 방지
   * ========================================================= */

  test('12-24 12시 라켓 참: 109품목·SQL 호환은 그대로 두고 화면 카탈로그에서만 겹치는 새 칸을 접는다', function () {
    var RC = BM.racketcustom;
    eq(RC.itemsOf('charm').length, 13, '가격표·집계용 원본은 참 13종 그대로(109품목 호환)');
    eq(RC.itemsOf('charm').filter(function (i) { return i.name === '에메랄드 윙'; }).length, 2, '원본에는 두 id');
    var vis = RC.visibleItems('charm');
    eq(vis.length, 12, '화면 카탈로그는 참 12칸');
    eq(vis.filter(function (i) { return i.name === '에메랄드 윙'; }).length, 1, '에메랄드 윙은 한 칸만');
    eq(vis.filter(function (i) { return i.id === 'wing_tag'; }).length, 1, '남는 칸은 기존 wing_tag');
    eq(vis.filter(function (i) { return i.id === 'emerald_wing'; }).length, 0, '새 id 는 화면에서 접힘');
    eq(RC.itemsOf('frame').length > 0 && RC.visibleItems('frame').length, RC.itemsOf('frame').length, '다른 슬롯은 그대로');
  });

  test('12-24 12시 라켓 참: wing_tag 보유자는 emerald_wing 도 보유로, emerald_wing 보유자는 wing_tag 도 보유로 본다', function () {
    var RC = BM.racketcustom;
    ok(RC.isUnlocked({ unlocked: ['charm:wing_tag'] }, 'charm', 'emerald_wing'), 'wing_tag 보유 → emerald_wing 보유');
    ok(RC.isUnlocked({ unlocked: ['charm:emerald_wing'] }, 'charm', 'wing_tag'), 'emerald_wing 보유 → wing_tag 보유');
    eq(RC.isUnlocked({ unlocked: [] }, 'charm', 'emerald_wing'), false, '아무것도 없으면 잠김 그대로');
    eq(RC.isUnlocked({ unlocked: [] }, 'charm', 'wing_tag'), false, 'wing_tag 잠김 그대로');
    ok(RC.samePart('charm', 'wing_tag', 'emerald_wing'), '두 id 는 같은 참');
    eq(RC.samePart('charm', 'wing_tag', 'crimson_wing'), false, '다른 참은 다른 파츠');
    eq(RC.twinOf('charm', 'emerald_wing'), 'wing_tag', '별칭 짝');
    eq(RC.twinOf('grip', 'cobalt_towel'), '', '참 외 슬롯은 별칭 없음');
  });

  test('12-24 12시 라켓 참: 이미 wing_tag 를 가진 사람의 참 탭에는 에메랄드 윙이 한 칸(보유 · 입고 있음)만 선다', function () {
    var RC = BM.racketcustom;
    expandCharm();
    var html = RC.sheetBody(stateWith());
    foldCharmBack();
    var charm = html.slice(html.indexOf('data-rk-group="charm"'), html.indexOf('data-rk-group="effect"'));
    eq((charm.match(/data-rk-id="emerald_wing"/g) || []).length, 0, 'emerald_wing 칸 없음');
    eq((charm.match(/data-rk-id="wing_tag"/g) || []).length, 1, 'wing_tag 칸 하나');
    eq((charm.match(/data-rk-id="[a-z_]*wing[a-z_]*"/g) || []).length, 3, '윙 참은 윙_tag·코발트·크림슨 3칸');
    var cell = (charm.match(/<button[^>]*data-rk-id="wing_tag"[^>]*>/) || [''])[0];
    includes(cell, 'is-on', '지금 입고 있는 칸');
    ok(!/is-lock/.test(cell), '보유라 잠금 아님');
    includes(charm, '보유', '가격 대신 보유');
    excludes(charm, 'data-rk-part="charm:emerald_wing"', '중복 구매 칸 자체가 없다');
  });

  test('12-24 12시 라켓 참: emerald_wing 을 이미 산 사람도 한 칸(보유 · 입고 있음)으로 보이고 normalizeCustom 호환 그대로', function () {
    var RC = BM.racketcustom;
    var c = { body: 'power77', frame: 'matte', string: 'lime', grip: 'black', stencil: 'none', charm: 'emerald_wing', effect: 'none', unlocked: ['charm:emerald_wing'] };
    eq(RC.normalizeCustom({ charm: 'emerald_wing', unlocked: ['charm:emerald_wing'] }).charm, 'emerald_wing', '저장된 장착 값은 그대로 보존');
    eq(RC.normalizeCustom({ charm: 'emerald_wing' }).charm, 'none', '안 산 사람은 기본(없음) 그대로');
    expandCharm();
    var html = RC.sheetBody(stateWith(c));
    foldCharmBack();
    var charm = html.slice(html.indexOf('data-rk-group="charm"'), html.indexOf('data-rk-group="effect"'));
    eq((charm.match(/data-rk-id="emerald_wing"/g) || []).length, 0, '중복 칸 없음');
    var cell = (charm.match(/<button[^>]*data-rk-id="wing_tag"[^>]*>/) || [''])[0];
    includes(cell, 'is-on', 'emerald_wing 보유자도 그 한 칸이 입고 있음으로');
    ok(!/is-lock/.test(cell), '보유라 잠금 아님');
    excludes(charm, 'data-rk-part="charm:emerald_wing"', '중복 구매 칸 없음');
  });

  test('12-24 12시 라켓 참: 아무도 안 산 사람에게는 에메랄드 윙이 한 칸(미리보기 ❤ 2)만 — 가격·등급 그대로', function () {
    var RC = BM.racketcustom;
    expandCharm();
    var html = RC.sheetBody(stateWith({ body: 'power77', frame: 'matte', string: 'lime', grip: 'black', stencil: 'none', charm: 'none', effect: 'none', unlocked: [] }));
    foldCharmBack();
    var charm = html.slice(html.indexOf('data-rk-group="charm"'), html.indexOf('data-rk-group="effect"'));
    eq((charm.match(/data-rk-id="emerald_wing"/g) || []).length, 0, 'emerald_wing 칸 없음');
    eq((charm.match(/<b class="rkpart__n">에메랄드 윙<\/b>/g) || []).length, 1, '에메랄드 윙 한 칸');
    eq((charm.match(/data-rk-part="charm:/g) || []).length, 12, '참 칸은 12칸(13칸 - 겹침 1)');
    var cell = (charm.match(/<button[^>]*data-rk-id="wing_tag"[^>]*>/) || [''])[0];
    includes(cell, 'is-lock', '잠긴 칸');
    includes(cell, 'is-heart', '하트 가격 칸');
    includes(charm, '❤ 2', '가격 2하트');
    eq(RC.priceOf('charm', 'emerald_wing'), 2, 'emerald_wing 가격 그대로(가격표·SQL 호환)');
    eq(RC.priceOf('charm', 'wing_tag'), 2, 'wing_tag 가격 그대로');
  });

  test('12-24 12시 라켓 참: 이미 가진 파츠(별칭 포함)는 buyPart 가 하트를 다시 빼지 않는다', function () {
    if (!hasNode) return;
    var RC = BM.racketcustom;
    var rc = readRoot('js/racketcustom.js');
    includes(rc, "name + ' 이미 가지고 있어요 · 하트는 그대로'", '중복 결제 차단 안내');
    includes(rc, 'if (isUnlocked(cur, slot, id)) {', 'buyPart 앞 보유 확인');
    includes(rc, 'nxOwn[slot] = canonicalPart(slot, id);', '별칭이면 대표 id 로 입기');
    includes(rc, 'var on = samePart(slot, c[slot], it.id);', '카드 켜짐 표시도 별칭으로');
    eq(RC.canonicalPart('charm', 'emerald_wing'), 'wing_tag', '대표 id');
    eq(RC.canonicalPart('charm', 'wing_tag'), 'wing_tag', '대표 id 는 그대로');
    /* 보유 수 집계는 저장된 열림 목록 그대로(14/109 처럼 둘로 세지 않는다) */
    var L = BM.myLogic;
    var col = L.racketCollection(RC.blankCustom(), RC);
    eq(col.total, 109, '109품목 유지');
    var withWing = L.racketCollection({ unlocked: ['charm:wing_tag'] }, RC);
    var withEmerald = L.racketCollection({ unlocked: ['charm:emerald_wing'] }, RC);
    eq(withWing.owned, withEmerald.owned, 'wing_tag 하나든 emerald_wing 하나든 보유 수는 한 칸');
    eq(withEmerald.owned - col.owned, 1, '한 참을 열면 1개만 늘어난다');
  });

  test('12-24 12시 SQL 호환: heart-rpc-v1.229-all.sql 은 109품목 그대로 — 서버 가격표는 건드리지 않는다', function () {
    if (!hasNode) return;
    var sql = readRoot('supabase/heart-rpc-v1.229-all.sql');
    includes(sql, "when 'charm:wing_tag' then 2", 'wing_tag 가격');
    includes(sql, "when 'charm:emerald_wing' then 2", 'emerald_wing 가격');
    includes(sql, '109품목', '109품목 표기 그대로');
  });

  /* =========================================================
   * ② 폰 바탕화면 — 웹 클릭 → 설치 안내 시트(통합 앱 받기 · wp.html)
   * ========================================================= */

  test('12-24 12시 바탕화면: 안내 시트에 통합 앱 받기(APK_URL)와 wp.html 링크가 있다', function () {
    var RC = BM.racketcustom;
    eq(BM.wallpaper.APK_URL, APK_URL, 'wallpaper.js 통합 앱 링크');
    var html = RC.wallpaperGuideHtml();
    includes(html, 'data-rk-wp-apk="1"', '통합 앱 받기 링크');
    includes(html, 'href="' + APK_URL + '"', '통합 앱(v2.2 · vc216) 받기 주소');
    includes(html, '⬇️ 셔틀릭스 통합 앱(v2.2 · vc216) 받기', '링크 이름');
    includes(html, 'data-rk-wp-page="1"', '안내 페이지 링크');
    includes(html, 'href="wp.html"', '저장소 안내 페이지 wp.html');
    includes(html, '폰 바탕화면', '제목 글자');
    includes(html, '📱 폰 바탕화면으로 설정하기', '다시 누르기 안내');
    includes(html, 'data-rk-wp-back="1"', '라켓 꾸미기로 돌아가기');
    includes(html, 'data-close="1"', '닫기');
  });

  test('12-24 12시 바탕화면: 웹에서 바로 못 넘어가면(apply false) 토스트만 끝내지 않고 안내 시트를 연다', function () {
    if (!hasNode) return;
    var rc = readRoot('js/racketcustom.js');
    includes(rc, "closest('[data-rk-wallpaper]')", '주 단추 누름 처리 유지');
    includes(rc, 'BM.wallpaper.apply', '바탕화면 적용 연결 유지');
    includes(rc, 'BM.wallpaper.appEnv', 'appEnv 판별 유지');
    includes(rc, 'wpInAppClick', '앱 안/밖 구분 유지');
    includes(rc, "'배경화면 선택창을 여는 중이에요 — 안 열리면 아래 코드 복사나 앱 받기를 눌러 주세요'", '안드로이드 웹 안내 유지');
    includes(rc, "'셔틀릭스 앱에서 바탕화면을 확인해 주세요'", '앱 안 안내 유지');
    includes(rc, "'안드로이드 셔틀릭스 앱을 설치하면 폰 바탕화면으로 쓸 수 있어요'", 'PC·아이폰 안내 문구 유지(바로 못 넘기는 자리)');
    var iWall = rc.indexOf("closest('[data-rk-wallpaper]')");
    var iGuide = rc.indexOf('openWallpaperGuide(ctx);', iWall);
    ok(iWall > 0 && iGuide > iWall, '주 단추 누름 처리 뒤에 안내 시트를 연다');
    var between = rc.slice(iWall, iGuide);
    includes(between, 'BM.wallpaper.apply', 'apply 결과를 보고');
    includes(between, '} else {', '못 넘겼을 때(else) 안내 시트로');
    includes(rc, 'function openWallpaperGuide(ctx)', '안내 시트 함수');
    includes(rc, 'function wallpaperGuideHtml()', '안내 본문 함수');
    includes(rc, "title: '📱 폰 바탕화면 설정'", '시트 제목');
  });

  test('12-24 12시 바탕화면: 보존 — 앱 받기 링크는 여전히 라켓 시트 카드에도 있다', function () {
    var oldUA = root.navigator;
    try {
      root.navigator = { userAgent: 'Mozilla/5.0 (Linux; Android 14; SM-S918N) AppleWebKit/537.36 Chrome/131.0 Mobile Safari/537.36' };
      var html = BM.racketcustom.sheetBody(stateWith());
      includes(html, 'rkwp__link--apk', '카드 안 통합 앱 받기 링크');
      includes(html, '>통합 앱 받기</a>', '링크 이름 그대로');
    } finally {
      if (oldUA === undefined) { try { delete root.navigator; } catch (e) { root.navigator = undefined; } }
      else root.navigator = oldUA;
    }
  });

  /* =========================================================
   * ③ MY 빈 항목 안내 · 12/10 교체 · 🎨 꾸미기 라벨
   * ========================================================= */

  test('12-24 12시 MY: 빈 항목 안내는 실제로 비어 있는 항목만 모두 나열한다', function () {
    var st = stateWith();
    st.data.matchProfiles = [{ userKey: ME, level: 'C조', discipline: '복식', region: '경기', club: '나래울', gender: '비공개', style: '' }];
    eq(BM.views.my.missingOf(st).join(','), '성별,플레이 스타일', '빈 항목은 성별·플레이 스타일 둘');
    var html = BM.views.my.render(st);
    includes(html, 'data-my-missing="성별,플레이 스타일"', '실제 빈 항목을 표시');
    includes(html, '아직 비어 있는 매칭 항목', '안내 제목');
    includes(html, '성별 · 플레이 스타일(공격형·수비형 등)', '빈 항목을 모두 나열 + 종목(복식)과 다른 항목임을 밝힘');
    excludes(html, ' 등을 채우면', '앞의 둘만 보여 주고 등으로 뭉뚱그리지 않는다');
    includes(html, 'data-act="deco-fill"', '[채우기] 바로가기');
  });

  test('12-24 12시 MY: 성별·스타일까지 채우면 그 항목은 안내에서 빠지고, 다 채우면 안내가 사라진다', function () {
    var st = stateWith();
    st.data.matchProfiles = [{ userKey: ME, level: 'C조', discipline: '복식', region: '경기', club: '나래울', gender: '여성', style: '공격형' }];
    eq(BM.views.my.missingOf(st).length, 0, '다 채우면 빈 항목 0');
    var html = BM.views.my.render(st);
    excludes(html, 'data-my-missing', '빈 항목 안내 없음');
    excludes(html, '아직 비어 있는 매칭 항목', '안내 없음');
    var half = stateWith();
    half.data.matchProfiles = [{ userKey: ME, level: 'C조', discipline: '복식', region: '경기', club: '나래울', gender: '여성', style: '' }];
    eq(BM.views.my.missingOf(half).join(','), '플레이 스타일', '성별을 채우면 플레이 스타일만 남는다');
    includes(BM.views.my.render(half), 'data-my-missing="플레이 스타일"', '남은 항목만 안내');
  });

  test('12-24 12시 MY: 꾸미기 시트 상단 빈 항목 카드도 같은 판단(missingOf)을 쓴다', function () {
    var st = stateWith();
    st.data.matchProfiles = [{ userKey: ME, level: 'C조', discipline: '복식', region: '경기', club: '나래울', gender: '여성', style: '' }];
    var draft = BM.views.my.decorateDraft(st);
    var html = BM.views.my.decorateBody(draft, st.me, st);
    includes(html, 'data-fill="style"', '남은 항목 플레이 스타일 줄');
    excludes(html, 'data-fill="gender"', '이미 고른 성별 줄은 없다');
    excludes(html, 'data-fill="level"', '이미 있는 실력 줄은 없다');
    excludes(html, 'data-fill="discipline"', '이미 있는 종목 줄은 없다');
  });

  test('12-24 12시 내 라켓 · 스트링: 교체일이 "12/10 교체"로 읽히고 "맴" 표기는 없다', function () {
    var g = BM.gear;
    var now = new Date(2026, 11, 24);
    var st = g.statusOf({ racket: '아스트록스 88D', string: 'BG80', tension: 26, strungAt: '2026-12-10', cycleDays: 60 }, now);
    includes(st.meta, '12/10 교체', '상태 한 줄');
    eq(g.statusOf({ racket: '아스트록스 88D', strungAt: '2026-12-10', cycleDays: 60 }, now).meta.indexOf('12/10 교체'), 0, '교체일이 맨 앞');
    includes(st.meta, '교체까지 46일 남았어요', '남은 날 계산 그대로');
    var card = g.cardHtml(stateWith());
    includes(card, '12/10 교체', 'MY 카드 교체일');
    excludes(card, ' 맴', '"맴" 표기 없음');
    if (!hasNode) return;
    excludes(readRoot('js/gear.js'), ' 맴', 'gear.js 에 "맴" 표기 없음');
  });

  test('12-24 12시 내 라켓 · 스트링: 🎨 아이콘만 있던 단추에 "꾸미기" 라벨과 읽어 주는 이름이 붙는다', function () {
    var card = BM.gear.cardHtml(stateWith());
    var btn = (card.match(/<button[^>]*data-act="racket-sheet"[^>]*>[\s\S]*?<\/button>/) || [''])[0];
    ok(btn.length > 0, '라켓 꾸미기 단추');
    includes(btn, 'gear__deco', '단추 클래스');
    includes(btn, '꾸미기</button>', '보이는 라벨 "꾸미기"');
    includes(btn, 'aria-label="라켓 꾸미기 · 내 커스텀 라켓 색과 참 바꾸기"', '읽어 주는 이름');
    includes(btn, 'data-act="racket-sheet"', '동작은 그대로');
    if (!hasNode) return;
    includes(readRoot('js/views/my.js'), 'data-act="deco-fill"', 'MY [채우기] 처리');
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
