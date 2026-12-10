/* ============================================================
 * test/v1160.test.js — bm-v1.162.0 (2026-12-09 오후)
 *
 *   승우 님 요청: "커뮤니티 그 선택창 복잡하지않게 다듬어봐"
 *
 *   1) 글쓰기 분류 — 두 줄로 펼쳐지던 7칩을 '분류 · 자유 ▾' 한 줄로 접어 둔다
 *                   (칩·안내·모집 칸은 그대로 남아 펼치면 바로 고를 수 있다)
 *   2) 목록 거르기 — 두 줄로 접히던 8칩을 한 줄 가로 스크롤로, 더 있을 때만 흐림
 *   3) 기존 동작 보호 — 말머리 값·거르기·정렬·게스트 모집/체육관 후기 입력칸 그대로
 *   4) 대비 보완 — 늘 어두운 '각오 배경' 카드의 제목·안내를 밝은 글자로
 *   5) 버전 · 보호 — sw / app / push / 3D rev / 스타일 캐시 / TWA · 실존 선수 이름 없음
 *
 *   실행: node test/run.js
 * ============================================================ */
(function (root) {
  'use strict';
  var BM = root.BM;
  var U = BM.util, D = BM.domain;
  var t = BM.test, test = t.test, eq = t.eq, ok = t.ok, includes = t.includes, excludes = t.excludes;

  function readRoot(file) {
    var fs = require('fs'), path = require('path');
    return fs.readFileSync(path.join(root.__REPO_ROOT__, file), 'utf8');
  }

  var ME = {
    key: BM.seed.ME, nick: '나래', level: 'C조', discipline: '복식', bio: '소개',
    region: '경기', club: '나래울', theme: { theme: 'th_night', avatar: '🦋' }
  };

  function stateOf(topic) {
    var rows = BM.fixtures.demo();
    var container = {
      ready: true, mode: 'local', me: JSON.parse(JSON.stringify(ME)), rows: rows,
      data: BM.store.derive(rows, BM.seed.ME),
      drafts: {
        log: {
          date: U.ymd(), cond: 6, intensity: 6, minutes: 60, done: ['스트록', '게임'],
          score: { a: 21, b: 18 }, result: '승', pain: [], weakness: [], note: ''
        }
      },
      ui: {
        tab: 'community', matchFilter: { level: '전체', region: '전체', discipline: '전체' },
        chatRoom: null, chatOther: '', chatDraft: '', coachTab: '', coachPlayer: null,
        composer: '', composerTopic: topic || '자유',
        composerMeet: { when: '', place: '', cap: '', fee: '', level: '' },
        composerGym: { name: '', floor: '', light: '', park: '', etc: '' },
        replyTo: null
      },
      analysis: null, queue: [], locks: {}, syncState: 'idle', syncError: null, lastSync: '',
      stats: { writes: 0, blocked: 0, failed: 0 }
    };
    return container;
  }

  function html(state) {
    var out = BM.views.community.render(state);
    ok(out && out.length > 50, '커뮤니티 화면이 비어 있습니다');
    excludes(out, 'undefined', 'undefined가 출력되면 안 됩니다');
    return out;
  }

  function pickOf(out) {
    return out.slice(out.indexOf('data-topicpick'), out.indexOf('data-sort'));
  }

  /* =========================================================
   * 1. 글쓰기 분류 — 한 줄 접기
   * ========================================================= */

  test('v1.160 글쓰기: 기본은 분류 한 줄(접힘) — 7칩·안내는 화면 구조에 그대로', function () {
    var st = stateOf('자유');
    var out = html(st);
    includes(out, 'data-topicpick data-open="false"', '기본은 접힘');
    includes(out, 'class="topicpick__toggle" data-topicpick-toggle aria-expanded="false"', '접힌 한 줄 단추');
    includes(out, 'topicpick__lab">분류</span>', '분류 이름표');
    includes(out, 'data-topicpick-now>자유<', '지금 고른 분류가 그 줄에');
    /* 칩은 접어 둘 때도 그대로 그려 둡니다(펼치면 바로 고를 수 있게) */
    D.POST_TOPICS.forEach(function (topic) {
      includes(out, 'data-topic="' + topic + '"', '작성 말머리 칩: ' + topic);
    });
    eq((out.match(/data-topic="/g) || []).length, D.POST_TOPICS.length, '작성 칩은 7개 그대로');
    includes(out, 'data-topichint', '말머리 안내 한 줄도 그대로');
    eq((out.match(/data-topichint/g) || []).length, 1, '안내 줄은 하나');
    /* 안내는 칩 바로 뒤(펼쳤을 때 칩 아래에 서도록) */
    ok(out.indexOf('data-topics') < out.indexOf('data-topichint'), '칩 → 안내 순서');
    /* '자유'는 기본값이라 색을 바꾸지 않습니다 */
    excludes(out, 'topicpick__toggle is-set', '자유일 때는 강조 없음');
    /* 말머리를 고르는 단추가 글쓰기 카드 안에 */
    var card = out.slice(out.indexOf('card--composer'), out.indexOf('data-topicfilterbar'));
    includes(card, 'data-topicpick-toggle', '글쓰기 카드 안의 분류 단추');
    excludes(card, 'topicpick__lab">분류</span>\n', '이름표와 칩이 겹쳐 서지 않음');
  });

  test('v1.160 글쓰기: 게스트 모집·체육관 후기를 고르면 그 이름이 한 줄에 서고 색으로도 알린다', function () {
    var meet = html(stateOf('게스트 모집'));
    includes(meet, 'topicpick__toggle is-set', '자유가 아니면 강조');
    includes(meet, 'data-topicpick-now>게스트 모집<', '고른 분류가 그 줄에');
    includes(meet, 'chip chip--sm is-on" data-topic="게스트 모집"', '칩도 눌린 상태 그대로');
    includes(meet, 'data-viteform', '모집 입력칸 자리');
    excludes(meet, 'data-viteform hidden', '게스트 모집이면 모집 칸이 열려 있음');

    var gym = html(stateOf('체육관 후기'));
    includes(gym, 'data-topicpick-now>🏟️ 체육관 후기<', '체육관 후기 이름표(화면 글자 그대로)');
    includes(gym, 'data-gymform', '체육관 후기 입력칸 자리');
    excludes(gym, 'data-gymform hidden', '체육관 후기면 그 칸이 열려 있음');
    includes(gym, 'data-viteform hidden', '모집 칸은 닫혀 있음');

    var free = html(stateOf('자유'));
    includes(free, 'data-viteform hidden', '자유면 모집 칸 닫힘');
    includes(free, 'data-gymform hidden', '자유면 체육관 후기 칸 닫힘');
  });

  test('v1.160 글쓰기: 칩은 접혀 있어도 같은 값을 쓰고, 누르면 다시 접히도록 표시가 있다', function () {
    var js = readRoot('js/views/community.js');
    includes(js, 'var pickOpen = false;', '접힘이 기본');
    includes(js, "[data-topicpick-toggle]", '접기/펼치기 단추 처리');
    includes(js, 'pickOpen = !pickOpen;', '누르면 접힘↔펼침');
    /* 하나를 고르면 다시 접어 글쓰기 카드를 가볍게 되돌립니다 */
    includes(js, 'pickOpen = false;\n          paintPickOpen(root);\n          paintPickNow(root, tag);', '고르면 접힘');
    /* 올리고 나서(자유로 돌아올 때)도 접힘 */
    includes(js, '/* 올린 뒤(자유로 돌아올 때)에는 분류 칩을 다시 접어 둡니다 */', '올린 뒤 접힘');
    /* 저장 값은 예전 그대로 — 새 칸·새 값 없음 */
    excludes(js, "POST_TOPICS = [", '말머리 목록은 domain 한 곳에만');
  });

  /* =========================================================
   * 2. 목록 거르기 — 한 줄 가로 스크롤
   * ========================================================= */

  test('v1.160 거르기: 칩 8개(전체 포함)는 그대로, 한 줄 가로 스크롤로 그린다', function () {
    var out = html(stateOf('자유'));
    includes(out, 'data-topicfilterbar data-tag="전체" data-edge="start"', '거르기 바(오른쪽에 더 있음)');
    includes(out, 'data-topicfilter="전체"', '전체 칩');
    D.POST_TOPICS.forEach(function (topic) {
      includes(out, 'data-topicfilter="' + topic + '"', '거르기 칩: ' + topic);
    });
    eq((out.match(/data-topicfilter="/g) || []).length, D.POST_TOPICS.length + 1, '거르기 칩 8개');
    includes(out, 'chip chip--sm chip--all is-on" data-topicfilter="전체"', '전체 칩 모양 그대로');

    var css = readRoot('styles.css');
    includes(css, '#main .topicbar {\n  flex-wrap: nowrap;', '한 줄(접히지 않음)');
    includes(css, 'overflow-x: auto;', '옆으로 밀어서');
    includes(css, '#main .topicbar[data-edge="start"]', '오른쪽에 더 있을 때만 흐림');
    includes(css, '#main .topicbar[data-edge="none"]', '끝까지 봤으면 흐림 없음');
    /* 예전 '두 줄로 접기'(bm-v1.118)에서 거르기 바만 빠졌습니다 */
    excludes(css, '#main .topicbar, #main .topicpick {', '거르기 바는 더 이상 두 줄로 접지 않음');
    includes(css, '#main .chips--scroll {', '다른 칩 줄의 두 줄 접기는 그대로');
  });

  test('v1.160 거르기: 고른 칩이 화면 밖이면 가운데로 데려오고, 페이지는 움직이지 않는다', function () {
    var js = readRoot('js/views/community.js');
    includes(js, 'function revealFilterChip(root, animate)', '칩을 보이게 하는 함수');
    includes(js, "var hr = host.getBoundingClientRect(), cr = chip.getBoundingClientRect();", '바 기준 위치 계산');
    includes(js, 'host.scrollLeft + delta', '가로 스크롤만 움직임');
    includes(js, 'function paintFilterEdge(host)', '끝에 닿았는지 표시');
    includes(js, "host.setAttribute('data-edge', 'none')", '끝까지 보이면 흐림 없음');
    includes(js, "root.addEventListener('scroll'", '밀면서 흐림이 따라옴');
    /* 필터를 고르면 그 자리에서 다시 그린 뒤 칩을 데려옵니다 */
    includes(js, 'paintTopicFilter(root, ctx.store.state);', '필터 그리기');
    includes(js, 'revealFilterChip(root, true);', '고른 칩으로 이동');
    /* 페이지를 세로로 끌고 가지 않도록 scrollIntoView 는 쓰지 않습니다 */
    var fn = js.slice(js.indexOf('function revealFilterChip'), js.indexOf('function visiblePosts'));
    excludes(fn, 'scrollIntoView', '가로 스크롤만 움직임');
  });

  /* =========================================================
   * 3. 기존 동작 보호
   * ========================================================= */

  test('v1.160 보호: 말머리 거르기·정렬·글 목록은 그대로 돈다', function () {
    var st = stateOf('자유');
    var C = BM.views.community;
    eq(C._setTopicFilter('전체'), '전체', '전체');
    eq(C._visiblePosts(st).length, (st.data.posts || []).length, '전체 글');
    var meetCount = (st.data.posts || []).filter(function (p) { return (p.topic || '자유') === '게스트 모집'; }).length;
    eq(C._setTopicFilter('게스트 모집'), '게스트 모집', '게스트 모집');
    eq(C._visiblePosts(st).length, meetCount, '게스트 모집 글만');
    eq(C._setTopicFilter('자유'), '자유', '자유');
    eq(C._setTopicFilter('없는말머리'), '자유', '모르는 값은 자유로');
    eq(C._setTopicFilter('전체'), '전체', '되돌리기');

    var out = html(st);
    includes(out, 'data-sortval="new"', '정렬: 최신');
    includes(out, 'data-sortval="hot"', '정렬: 인기');
    includes(out, 'data-region="posts"', '글 목록 자리');
    includes(out, 'post__topic', '글마다 말머리 표시');
  });

  test('v1.160 보호: 말머리 값·이름표·글쓰기·올리기 흐름은 한 줄도 바뀌지 않는다', function () {
    eq(D.POST_TOPICS.length, 7, '말머리 7개');
    eq(D.normalizeTopic('번개 모임'), '번개 모임', '저장 값 그대로');
    eq(BM.views.community._topicLabel('후기'), '경기 후기', '화면 이름표');
    eq(BM.views.community._topicLabel('번개 모임'), '⚡ 번개', '번개 이름표');
    var out = html(stateOf('자유'));
    includes(out, 'data-act="post"', '올리기 단추');
    includes(out, 'data-composer', '글쓰기 칸');
    /* 옛 테스트가 보는 자리(분류 이름표·두 칩 줄)도 그대로 */
    includes(readRoot('js/views/community.js'), 'topicpick__lab">분류</span>', '분류 이름표 유지');
  });

  /* =========================================================
   * 4. 대비 보완 — 각오 배경 카드
   * ========================================================= */

  test('v1.160 대비: 늘 어두운 각오 배경 카드의 제목·안내가 밝은 글자', function () {
    var css = readRoot('styles.css');
    includes(css, '.rkmotto__top b { color: #f4f7f2; }', '카드 제목은 밝은 글자');
    includes(css, '.rkmotto__state { color: #b9c5bd; }', '켜짐/꺼짐 이름표');
    includes(css, '.rkmotto__chip--off { color: #d7e0d9; }', '꺼짐 칩');
    includes(css, '.rkmotto__mean { color: #b9c5bd; }', '뜻 한 줄');
    includes(css, '.rkmotto__hin', '카드 안내 줄');
    includes(css, '.rkmotto__hint { color: #a0afa6; }', '안내 줄은 밝은 회색');
    /* 카드 바탕은 그대로(테마와 무관하게 어두운 카드) */
    includes(css, '.rkmotto {\n  margin: 10px 0 0; padding: 11px 12px 12px;', '카드 스타일 그대로');
  });

  /* =========================================================
   * 5. 버전 · 보호
   * ========================================================= */

  test('v1.160 버전: sw · app · push · 3D rev · 스타일 캐시 · TWA · README · 테스트 목록', function () {
    includes(readRoot('sw.js'), "var VERSION = 'bm-v1.166.0'", '서비스워커 버전');
    includes(readRoot('app.js'), "version: 'v1.166.0'", '앱 버전');
    includes(readRoot('js/push.js'), "version: 'v1.166.0'", '푸시 버전');
    includes(readRoot('js/racket3d.js'), "var REV = '1.166.0'", '3D 모듈 버전');
    includes(readRoot('index.html'), 'styles.css?v=20261210-1', '스타일 캐시 키');
    var twa = JSON.parse(JSON.parse(JSON.stringify(readRoot('twa-manifest.json'))));
    eq(twa.appVersionName, '1.166.0', 'TWA 이름');
    eq(twa.appVersion, '1.166.0', 'TWA appVersion');
    eq(twa.appVersionCode, 160, 'TWA 코드');
    includes(readRoot('README.md'), 'bm-v1.166.0', 'README 변경 이력');
    includes(readRoot('test/run.js'), 'test/v1160.test.js', '테스트 목록');
    includes(readRoot('sw.js'), '20261209-6', 'sw 이력의 스타일 캐시 키');
  });

  test('v1.160 보호: 새 코드·문구에 실존 선수 이름이 없다', function () {
    ['js/views/community.js', 'styles.css', 'sw.js'].forEach(function (f) {
      var src = readRoot(f);
      ['김원호', '안세영', '서승재'].forEach(function (n) {
        excludes(src, n, f + ' 에 ' + n + ' 없음');
      });
    });
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
