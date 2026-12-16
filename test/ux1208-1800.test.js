/* ============================================================
 * test/ux1208-1800.test.js — 12-08 18:00 동호인 사용성 점검 3건 (로컬 미리보기)
 *
 *   1) 코트 점수판 — 상단 헤더의 ⌄ 아이콘과 그 아래 '21점제 · 복식 (설정)' 줄이
 *      같은 설정 패널을 여닫아 두 버튼이 겹쳐 보이던 문제.
 *      → 설정 토글을 '설정 한 줄' 하나로 모으고, 점수제에 11점제·15점제를 더합니다.
 *   2) 일지 & AI → 최근 기록 — 선수 7대 훈련이 꺼진 동호인 화면에도
 *      "7대 훈련 스트록"처럼 선수용 이름표가 그대로 나오던 문제.
 *      → 동호인에게는 '완료 훈련 스트록'으로, 선수 모드에서는 그대로.
 *   3) 커뮤니티 — 오늘 가볍게 칠 사람을 구하는 '⚡ 번개' 말머리·필터 추가.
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

  function SB() { return BM.scoreboard; }

  /* 화면 글자만 (태그 제거) */
  function plain(html) { return String(html).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' '); }

  function countOf(s, needle) { return String(s).split(needle).length - 1; }

  /* 커뮤니티·일지 화면을 그리는 데 필요한 최소 state */
  function stateOf(rows, patch) {
    rows = rows || [];
    var me = { key: BM.seed.ME, nick: '나래', level: 'C조', discipline: '복식', theme: { theme: 'th_def', avatar: '🏸', role: 'club' } };
    var st = {
      ready: true, mode: 'local', me: me, rows: rows,
      data: BM.store.derive(rows, BM.seed.ME),
      drafts: {
        log: {
          date: U.ymd(), cond: null, intensity: null, minutes: null, done: [],
          gameMode: 21, games: [{ a: '', b: '' }], score: null, result: '',
          pain: [], weakness: [], note: '', pro: {}
        }
      },
      routine: {}, routinePref: false, proPref: null,
      ui: {
        tab: 'log', editLogId: null, lastSavedLog: null,
        matchFilter: { level: '전체', region: '전체', discipline: '전체' },
        composer: '', composerTopic: '자유',
        composerMeet: { when: '', place: '', cap: '', fee: '', level: '' },
        composerGym: { name: '', floor: '', light: '', parking: '', shower: '' }
      },
      analysis: null, queue: [], locks: {}, syncState: 'idle', syncError: null, lastSync: '',
      stats: { writes: 0, blocked: 0, failed: 0 }
    };
    if (patch) {
      Object.keys(patch).forEach(function (k) {
        if (k === 'me') st.me = Object.assign({}, st.me, patch.me);
        else if (k === 'ui') st.ui = Object.assign({}, st.ui, patch.ui);
        else st[k] = patch[k];
      });
    }
    return st;
  }

  /* =========================================================
   * 1. 코트 점수판 — 설정 토글 하나 + 11·15점제
   * ========================================================= */
  test('12-08 점수판: 설정 토글은 한 줄뿐이다(헤더 아이콘 버튼 없음)', function () {
    var port = BM.views.log.scoreboardHtml(SB().create(), { land: false });
    var land = BM.views.log.scoreboardHtml(SB().create(), { land: true });
    eq(countOf(port, 'data-sb-fold'), 1, '세로: 설정을 여닫는 버튼 하나');
    eq(countOf(land, 'data-sb-fold'), 1, '가로: 설정을 여닫는 버튼 하나');
    excludes(port, 'sbfull__fold"', '중복되던 헤더 아이콘 버튼 없음');
    includes(port, 'class="sbfull__cfgsum" data-sb-fold aria-expanded="true"', '세로: 펼친 줄이 접기 토글');
    includes(land, 'class="sbfull__cfgsum" data-sb-fold aria-expanded="false"', '가로: 접힌 줄이 펴기 토글');
    includes(port, 'aria-label="코트 점수판 설정 접기"', '세로: 접기 안내');
    includes(land, 'aria-label="코트 점수판 설정 펴기"', '가로: 펴기 안내');
    includes(port, 'aria-controls="sbfull-cfg"', '무엇을 여닫는지 알림');
  });

  test('12-08 점수판: 설정 한 줄에 지금 점수제·종목이 그대로 보인다', function () {
    var st = SB().create({ mode: 11, type: '단식' });
    var html = BM.views.log.scoreboardHtml(st, { land: true });
    var sum = html.slice(html.indexOf('sbfull__cfgsum'), html.indexOf('sbfull__cfg"'));
    includes(sum, '11점제', '11점제 표시');
    includes(sum, '단식', '종목 표시');
    includes(sum, '설정', '펴기 글자');
    var open = BM.views.log.scoreboardHtml(st, { land: false });
    var openSum = open.slice(open.indexOf('sbfull__cfgsum'), open.indexOf('sbfull__cfg"'));
    includes(openSum, '접기', '펼친 줄은 접기 글자');
  });

  test('12-08 점수판: 점수제 줄에 11·15·21·25점제가 순서대로 있다', function () {
    var html = BM.views.log.scoreboardHtml(SB().create(), {});
    ['11', '15', '21', '25'].forEach(function (m) {
      includes(html, 'data-sb-mode-val="' + m + '"', m + '점제 버튼');
    });
    ok(html.indexOf('data-sb-mode-val="11"') < html.indexOf('data-sb-mode-val="15"') &&
      html.indexOf('data-sb-mode-val="15"') < html.indexOf('data-sb-mode-val="21"') &&
      html.indexOf('data-sb-mode-val="21"') < html.indexOf('data-sb-mode-val="25"'), '11 → 15 → 21 → 25 순서');
    includes(html, 'seg--four', '네 칸 한 줄');
    includes(html, '11점제', '버튼 글자');
  });

  test('12-08 점수판: 11점제는 11점 + 2점 차에서 끝난다', function () {
    var st = SB().create({ mode: 11 });
    eq(SB().target({ mode: 11 }), 11, '목표 11점');
    st.a = 10; st.b = 5; eq(SB().winner(st), '', '10:5는 아직');
    st.a = 11; st.b = 10; eq(SB().winner(st), '', '11:10은 2점 차가 아니어서 계속');
    eq(SB().deuce(st), true, '10-10부터 듀스');
    st.a = 13; st.b = 11; eq(SB().winner(st), 'a', '13:11이면 끝');
    /* 2026-12-16 아침 점검 — 11점제도 15점 상한(14:14에서 15점 선취)으로 바뀌었습니다 */
    st.a = 14; st.b = 14; eq(SB().winner(st), '', '14:14는 계속');
    eq(SB().capOf(11), 15, '11점제 상한은 15점');
    st.a = 15; st.b = 14; eq(SB().winner(st), 'a', '14:14에서 15점을 먼저 가져가면 끝');
    st.a = 15; st.b = 13; eq(SB().winner(st), 'a', '15:13 2점 차도 끝');
  });

  test('12-08 점수판: 15점제도 15점 + 2점 차에서 끝난다', function () {
    var st = SB().create({ mode: 15 });
    st.a = 14; st.b = 14; eq(SB().winner(st), '', '14:14는 계속');
    eq(SB().deuce(st), true, '14-14 듀스');
    eq(SB().matchPoint(st), false, '14:14는 아직 세트 포인트가 아님');
    st.a = 15; st.b = 14; eq(SB().matchPoint(st), true, '15:14 한 점이면 세트');
    st.a = 16; st.b = 14; eq(SB().winner(st), 'a', '16:14면 끝');
    st.a = 15; st.b = 13; eq(SB().winner(st), 'a', '15:13이면 끝');
  });

  test('12-08 점수판: 21·25점제는 예전 그대로(30점 상한·듀스)', function () {
    var s21 = SB().create({ mode: 21 });
    s21.a = 20; s21.b = 20; eq(SB().winner(s21), '', '20:20 듀스');
    s21.a = 21; s21.b = 20; eq(SB().winner(s21), '', '21:20은 계속');
    s21.a = 29; s21.b = 29; eq(SB().winner(s21), '', '29:29');
    s21.a = 30; s21.b = 29; eq(SB().winner(s21), 'a', '30점 상한(21점제)');
    var s25 = SB().create({ mode: 25 });
    s25.a = 24; s25.b = 24; eq(SB().winner(s25), '', '24:24 듀스');
    s25.a = 25; s25.b = 23; eq(SB().winner(s25), 'a', '25점제 25:23');
    s25.a = 30; s25.b = 28; eq(SB().winner(s25), 'a', '25점제도 30점 상한');
  });

  test('12-08 점수판: 규칙 안내 줄이 점수제에 맞게 바뀐다', function () {
    includes(SB().stateText(SB().create({ mode: 11 })).text, '11점제 · 2점 차 · 최대 15점', '11점제 안내');
    includes(SB().stateText(SB().create({ mode: 15 })).text, '15점제 · 2점 차 · 듀스는 계속', '15점제 안내');
    includes(SB().stateText(SB().create({ mode: 21 })).text, '최대 30점', '21점제는 30점 상한');
    includes(SB().stateText(SB().create({ mode: 25 })).text, '최대 30점', '25점제도 30점 상한');
  });

  test('12-08 점수판: 11점제 경기도 일지에 그대로 들어간다', function () {
    var st = SB().create({ mode: 11, type: '복식', partner: '민호', rival: '지호' });
    st.a = 11; st.b = 8; st.over = SB().winner(st);
    eq(st.over, 'a', '세트 종료');
    var patch = SB().draftPatch(st, { done: [], note: '' });
    eq(patch.gameMode, 11, '일지 점수제 11');
    eq(patch.games.length, 1, '한 경기');
    eq(patch.games[0].a, 11, '11점');
    eq(patch.games[0].b, 8, '8점');
    includes(patch.note, '11점제', '메모에 점수제');
    includes(patch.note, '11:8', '메모에 점수');
    /* 시트 한 칸 왕복 — 11점제도 다시 11점제로 읽힙니다 */
    eq(D.formatGames([{ a: 11, b: 8 }], 11), '11점제 11:8', '시트 표기');
    eq(D.parseGames('11점제 11:8')[0].mode, 11, '다시 읽기');
    eq(D.formatGames([{ a: 15, b: 13 }], 15), '15점제 15:13', '15점제 표기');
    eq(D.parseGames('15점제 15:13')[0].mode, 15, '15점제 다시 읽기');
    /* 예전 기록 모양은 그대로 */
    eq(D.formatGames([{ a: 21, b: 18 }, { a: 18, b: 21 }], 21), '21:18, 18:21', '21점제는 표기 없음');
    eq(D.parseGames('21:18')[0].mode, 21, '예전 기록은 21점제');
    eq(D.formatGames([{ a: 25, b: 23 }], 25), '25점제 25:23', '25점제 표기 그대로');
    eq(D.parseGames('25점제 25:23')[0].mode, 25, '25점제 읽기 그대로');
  });

  test('12-08 일지 입력칸: 게임 점수 점수제에 11·15점제가 함께 있다', function () {
    var html = BM.views.log.render(stateOf([]));
    ['11', '15', '21', '25'].forEach(function (m) {
      includes(html, 'data-gamemode-val="' + m + '"', '일지 ' + m + '점제 버튼');
    });
    includes(html, 'seg--four seg--mode', '네 칸 한 줄');
  });

  test('12-08 점수판: 점수제를 고르면 설정 줄 요약도 그 자리에서 바뀐다(배선)', function () {
    if (!hasNode) return;
    var src = readRoot('js/views/log.js');
    includes(src, 'function paintCfgSum(', '설정 줄 갱신 함수');
    var at = src.indexOf('function paintScores(');
    ok(at > 0, 'paintScores 있음');
    includes(src.slice(at, at + 3600), 'paintCfgSum(host)', '점수·점수제가 바뀌면 요약 줄도');
    includes(src, "SB.normalMode(el.getAttribute('data-sb-mode-val'))", '11·15점제도 그대로 담음');
  });

  test('12-08 점수판 CSS: 설정 한 줄이 늘 보이고 헤더 접기 버튼은 없다', function () {
    if (!hasNode) return;
    var css = readRoot('styles.css');
    includes(css, '.sbfull__cfgsum {', '설정 한 줄 스타일');
    excludes(css, '.sbfull__fold', '헤더 접기 버튼 스타일은 없앰');
    includes(css, '.sb--full.is-fold .sbfull__cfg { display: none; }', '접으면 설정 숨김');
    includes(css, '.seg--four', '네 칸 세그먼트');
  });

  /* =========================================================
   * 2. 최근 기록 — 동호인에게는 '완료 훈련'
   * ========================================================= */
  function proRow() {
    return D.toRow({
      id: 'pro-1208', type: '기록', createdAt: U.stamp(), date: U.ymd(), nick: '나래', userKey: BM.seed.ME,
      done: ['스트록'], plan: { pro: { '스트록': '클리어 100개' } }, minutes: 70
    });
  }

  test('12-08 최근 기록: 동호인 화면에서는 선수용 이름표 대신 완료 훈련으로 보인다', function () {
    var row = proRow();
    var club = stateOf([row], { me: { theme: { theme: 'th_def', role: 'club' }, level: 'C조' } });
    var html = BM.views.log.render(club);
    var recent = html.slice(html.indexOf('data-region="recent"'));
    includes(recent, 'logrow__pro', '최근 기록의 훈련 줄');
    includes(recent, '<span>완료 훈련</span>', '동호인 이름표');
    includes(recent, '스트록 클리어 100개', '적은 내용은 그대로');
    excludes(recent, '7대 훈련', '선수용 이름표는 없음');
  });

  test('12-08 최근 기록: 선수 7대 훈련을 켜면 예전처럼 7대 훈련으로 보인다', function () {
    var row = proRow();
    var player = stateOf([row], { me: { theme: { theme: 'th_night', role: 'player' }, level: '선수부' } });
    var recent = BM.views.log.render(player).slice(String(BM.views.log.render(player)).indexOf('data-region="recent"'));
    includes(recent, '<span>7대 훈련</span>', '선수 이름표');
    includes(recent, '스트록 클리어 100개', '적은 내용');
    /* MY에서 '선수 7대 훈련 기록'을 켠 동호인도 같은 이름표 */
    var on = stateOf([row], { me: { theme: { theme: 'th_def', role: 'club' } }, proPref: true });
    includes(BM.views.log.render(on), '<span>7대 훈련</span>', '동호인이 직접 켠 경우');
  });

  test('12-08 기록 상세: 동호인은 완료 훈련, 선수는 선수 7대 훈련', function () {
    var rec = D.fromRow(proRow());
    var club = stateOf([], { me: { theme: { theme: 'th_def', role: 'club' } } });
    var player = stateOf([], { me: { theme: { theme: 'th_night', role: 'player' } } });
    var dc = BM.views.log.recordDetail(rec, club);
    includes(dc, '완료 훈련', '동호인 상세 제목');
    excludes(dc, '선수 7대 훈련', '선수용 이름표 없음');
    includes(dc, '스트록', '항목은 그대로');
    includes(BM.views.log.recordDetail(rec, player), '선수 7대 훈련', '선수 상세 제목 그대로');
  });

  /* =========================================================
   * 3. 커뮤니티 — ⚡ 번개 말머리·필터
   * ========================================================= */
  test('12-08 커뮤니티: 말머리 목록에 번개가 게스트 모집 옆에 있다', function () {
    ok(D.POST_TOPICS.indexOf('번개 모임') >= 0, '말머리 목록에 포함');
    eq(D.POST_TOPICS[D.POST_TOPICS.indexOf('게스트 모집') + 1], '번개 모임', '게스트 모집 바로 뒤');
    eq(D.BOLT.label, '⚡ 번개', '화면 이름표');
    eq(D.normalizeTopic('번개 모임'), '번개 모임', '새 말머리 그대로');
    eq(D.normalizeTopic('번개'), '게스트 모집', '옛 이름은 게스트 모집으로(그대로)');
  });

  test('12-08 커뮤니티: 글쓰기 분류와 피드 필터에 ⚡ 번개가 보인다', function () {
    var html = BM.views.community.render(stateOf([]));
    var pick = html.slice(html.indexOf('data-topics'), html.indexOf('data-topichint'));
    includes(pick, 'data-topic="번개 모임"', '글쓰기 분류 칩');
    includes(pick, '⚡ 번개', '이름표');
    var bar = html.slice(html.indexOf('data-topicfilterbar'), html.indexOf('data-sort'));
    includes(bar, 'data-topicfilter="번개 모임"', '피드 필터 칩');
    includes(bar, '⚡ 번개', '필터 이름표');
    /* 게스트 모집·체육관 후기 칩은 그대로 */
    includes(pick, 'data-topic="게스트 모집"', '게스트 모집 유지');
    includes(pick, 'data-topic="체육관 후기"', '체육관 후기 유지');
  });

  test('12-08 커뮤니티: 번개를 고르면 한 줄 안내·입력 예시가 바뀐다', function () {
    var st = stateOf([], { ui: { composerTopic: '번개 모임' } });
    var html = BM.views.community.render(st);
    includes(html, 'placeholder="' + D.BOLT.placeholder + '"', '입력칸 예시');
    includes(plain(html), '오늘 가볍게 칠 사람 구하기', '말머리 아래 한 줄');
    includes(html, '한 게임 하실 분?', '무엇을 쓰는 칸인지');
    /* 모집·후기 입력 칸은 열리지 않는다 */
    includes(html, 'data-viteform hidden', '게스트 모집 칸은 닫힘');
    includes(html, 'data-gymform hidden', '체육관 후기 칸은 닫힘');
  });

  test('12-08 커뮤니티: 번개 글만 모아 보기가 된다', function () {
    var rows = [
      D.toRow({ id: 'b1', type: '소셜', createdAt: U.stamp(), date: U.ymd(), text: '오늘 7시 한 게임 하실 분', userKey: 'u_other', plan: { topic: '번개 모임' } }),
      D.toRow({ id: 'g1', type: '소셜', createdAt: U.stamp(), date: U.ymd(), text: '금요일 게스트 모집', userKey: 'u_other', plan: { topic: '게스트 모집' } }),
      D.toRow({ id: 'f1', type: '소셜', createdAt: U.stamp(), date: U.ymd(), text: '오늘 경기 후기', userKey: 'u_other', plan: { topic: '후기' } })
    ];
    var st = stateOf(rows);
    eq(BM.views.community._visiblePosts(st).length, 3, '전체 3건');
    eq(BM.views.community._setTopicFilter('번개 모임'), '번개 모임', '번개로 거르기');
    var list = BM.views.community._visiblePosts(st);
    eq(list.length, 1, '번개 글 하나');
    eq(list[0].id, 'b1', '번개 글');
    var html = BM.views.community.render(st);
    includes(html, 'data-tag="번개 모임"', '필터가 켜진 채로');
    includes(html, '⚡ 번개', '카드 말머리도 ⚡ 번개');
    BM.views.community._setTopicFilter('전체');
  });

  test('12-08 커뮤니티: 번개 글이 말머리와 함께 저장된다', function () {
    var store = BM.store.createStore({ api: BM.api.createLocal({ latency: 0 }) });
    U.storage.removeItem('bm_rows_v1');
    return store.actions.init().then(function () {
      store.actions.setComposerTopic('번개 모임');
      eq(store.state.ui.composerTopic, '번개 모임', '작성 말머리');
      var res = store.actions.createPost('오늘 7시 대림체육관, 한 게임 하실 분?', store.state.ui.composerTopic);
      ok(res.ok, '글 저장');
      eq(res.topic, '번개 모임', '저장된 말머리');
      includes(store.state.rows[0][D.COL['훈련계획']], '"topic":"번개 모임"', '훈련계획 칸');
      eq(store.state.data.posts[0].topic, '번개 모임', '목록 말머리');
      return store.flush();
    });
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
