/* ============================================================
 * test/ux1206-1800.test.js — 12-06 18:00 동호인 사용성 점검 3건 (로컬 미리보기)
 *
 *   1) 커뮤니티 → 게스트 모집: '오늘'을 골라 놓고 이미 지난 시간대(18시가 넘었는데
 *      14:00~16:00)를 그대로 골라 지난 모집이 올라갔습니다.
 *      → 오늘의 지난 시간 칩은 흐리게 + '지남' 표시(aria-disabled), 누르면 이유를 알려 주고
 *        채우지 않습니다. 날짜를 '내일'로 바꾸면 같은 시간이 다시 골라집니다.
 *        손으로 적은 시간·오래 열어 둔 작성 칸은 올리기(createPost)에서 한 번 더 막습니다.
 *   2) 커뮤니티 → 게스트 모집 '어디 체육관': 체육관 후기에는 [내 체육관 나래울] 원터치가
 *      있는데 게스트 모집에는 [지도에서 고르기]만 있었습니다.
 *      → 같은 목록(내 체육관·즐겨찾기·최근 후기)의 원터치 칩을 모집 칸에도 답니다.
 *   3) 코치 탭: '일지를 남기면 코치가 여기에 한 줄 남겨요'처럼 자동으로 달리는 것처럼
 *      읽혔지만, 실제로는 [피드백 요청]이 최근 일지 요약을 채운 1:1 채팅을 여는 흐름입니다.
 *      → 안내·흐름·빈 상태 문구를 실제 동작에 맞추고 두 버튼의 역할을 한 줄로 밝힙니다.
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

  /* 점검 기준 시각 — 12/6(일) 18:30 (실제 점검 시각과 같은 상황) */
  function at(h, m) { return new Date(2026, 11, 6, h, m || 0, 0, 0); }
  var TODAY = '2026-12-06';
  var NOW = at(18, 30);

  function stateOf(patch) {
    var rows = BM.fixtures.demo();
    var st = {
      ready: true, mode: 'local',
      me: { key: 'demo_me', nick: '나래', level: 'C조', region: '경기', club: '나래울', theme: { theme: 'th_def' } },
      rows: rows,
      data: BM.store.derive(rows, 'demo_me'),
      ui: {
        tab: 'community', matchFilter: {}, chatRoom: null, chatOther: '', chatDraft: '',
        coachTab: 'feedback', coachPlayer: null,
        composer: '', composerTopic: '자유',
        composerMeet: { when: '', place: '', cap: '', fee: '', level: '' },
        composerGym: {}, replyTo: null
      },
      analysis: null, queue: [], locks: {}, syncState: 'idle', syncError: null, lastSync: '',
      stats: { writes: 0, blocked: 0, failed: 0 }
    };
    if (patch) {
      Object.keys(patch).forEach(function (k) {
        if (k === 'ui') st.ui = Object.assign({}, st.ui, patch.ui);
        else st[k] = patch[k];
      });
    }
    return st;
  }

  /* 화면에서 그 속성을 가진 버튼 하나의 태그만 꺼냅니다 (칩 안 글자까지 보려면 chipOf) */
  function tagOf(html, attr, val) {
    var re = new RegExp('<button[^>]*' + attr + '="' + escRe(val) + '"[^>]*>');
    var m = re.exec(html);
    return m ? m[0] : '';
  }

  /* 그 속성을 가진 버튼 하나를 여는 태그부터 닫는 태그까지 */
  function chipOf(html, attr, val) {
    var re = new RegExp('<button[^>]*' + attr + '="' + escRe(val) + '"[^>]*>[\\s\\S]*?</button>');
    var m = re.exec(html);
    return m ? m[0] : '';
  }

  function escRe(v) {
    return String(v).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  /* =========================================================
   * 1. 게스트 모집 — 오늘 지난 시간
   * ========================================================= */
  test('12-06 저녁 일시: 18:30 기준 오늘 14:00 은 지난 시간, 19:00 은 아직 아니다', function () {
    eq(D.meetWhen.past(TODAY, '14:00', NOW), true, '오늘 14:00 은 지남');
    eq(D.meetWhen.past(TODAY, '18:00', NOW), true, '오늘 18:00(30분 전)도 지남');
    eq(D.meetWhen.past(TODAY, '19:00', NOW), false, '오늘 19:00 은 아직');
    eq(D.meetWhen.past('2026-12-07', '14:00', NOW), false, '내일 14:00 은 언제나 고를 수 있다');
    eq(D.meetWhen.past(TODAY, '', NOW), false, '시간을 아직 고르지 않았으면 날짜만');
    eq(D.meetWhen.past('', '14:00', NOW), false, '날짜가 없으면 판단하지 않는다');
  });

  test('12-06 저녁 일시: 14:00 바로 1분 전은 아직, 정각부터 지난 시간', function () {
    eq(D.meetWhen.past(TODAY, '14:00', at(13, 59)), false, '13:59 에는 14:00 이 아직');
    eq(D.meetWhen.past(TODAY, '14:00', at(14, 0)), true, '14:00 정각부터 지남');
  });

  test('12-06 저녁 화면: 오늘의 지난 시간 칩은 is-past + aria-disabled + 지남 표시', function () {
    var html = BM.views.community.render(stateOf({ ui: { composerTopic: '게스트 모집' } }), { now: NOW });
    var past = tagOf(html, 'data-vitetime-quick', '14:00~16:00');
    ok(past, '14:00~16:00 칩이 있다');
    includes(past, 'is-past', '지난 시간으로 표시');
    includes(past, 'aria-disabled="true"', '눌러도 고를 수 없다고 알린다');
    includes(past, 'title="이미 지난 시간이에요"', '이유를 붙인다');
    includes(chipOf(html, 'data-vitetime-quick', '14:00~16:00'), 'chip__tag', '칩 안에 지남 꼬리표');
    includes(chipOf(html, 'data-vitetime-quick', '14:00~16:00'), '>지남</i>', '칩 안에 지남 글자');

    var live = tagOf(html, 'data-vitetime-quick', '19:00~21:00');
    ok(live, '19:00~21:00 칩이 있다');
    excludes(live, 'is-past', '아직인 시간은 그대로 고를 수 있다');
    excludes(live, 'aria-disabled', '아직인 시간은 비활성 표시가 없다');
  });

  test('12-06 저녁 화면: 날짜를 내일로 바꾸면 같은 14:00 이 다시 골라진다 (칩 다시 칠하기)', function () {
    var html = BM.views.community._whenTimeChips({ date: '2026-12-07', start: '', end: '' }, NOW);
    excludes(html, 'is-past', '내일은 지난 시간 표시가 없다');
    var today = BM.views.community._whenTimeChips({ date: TODAY, start: '', end: '' }, NOW);
    includes(today, 'is-past', '오늘은 그대로 지남');
  });

  test('12-06 저녁 화면: 빠른 날짜 칩도 같은 기준 시각을 쓴다 (오늘 12/6)', function () {
    var html = BM.views.community._whenQuickChips({ date: '' }, NOW);
    includes(html, 'data-viteday-quick="2026-12-06"', '오늘 칩');
    includes(html, '12/6(일)', '기준 시각의 오늘 날짜');
  });

  test('12-06 저녁 화면: 지난 일시를 골라 두면 칸 아래 한 줄로 알려 준다', function () {
    var html = BM.views.community.render(stateOf({
      ui: { composerTopic: '게스트 모집', composerMeet: { when: '12/6(일) 14:00~16:00', place: '', cap: '', fee: '', level: '' } }
    }), { now: NOW });
    includes(html, '<p class="vitewhen__past" data-vitewhen-past>', '안내 줄이 열려 있다');
    includes(html, '이미 지난 시간이에요 · 다른 시간이나 내일을 골라 주세요', '이유와 다음 행동');
  });

  test('12-06 저녁 화면: 앞날 일시는 안내 줄을 띄우지 않는다', function () {
    var html = BM.views.community.render(stateOf({
      ui: { composerTopic: '게스트 모집', composerMeet: { when: '12/7(월) 14:00~16:00', place: '', cap: '', fee: '', level: '' } }
    }), { now: NOW });
    includes(html, 'data-vitewhen-past hidden', '안내 줄은 숨김');
    var past = tagOf(html, 'data-vitetime-quick', '14:00~16:00');
    excludes(past, 'is-past', '내일 14:00 은 고를 수 있다');
  });

  test('12-06 저녁 저장: 손으로 적은 오늘 지난 시간은 올리기에서 막힌다', function () {
    var store;
    return freshStore().then(function (s) {
      store = s;
      var before = (store.state.rows || []).length;
      var past = D.meetWhen.compose(TODAY_OF(), '00:00', '01:00');
      var res = store.actions.createPost('', '게스트 모집', { when: past, place: '나래울', cap: '4', fee: '', level: '' });
      eq(res.ok, false, '올라가지 않는다');
      eq(res.reason, 'past', '이유는 past');
      eq((store.state.rows || []).length, before, '줄도 늘지 않는다');
      /* 화면에 있던 값은 그대로 남아 고칠 수 있다 */
      eq(store.state.ui.composer, '', '입력칸은 지워지지 않았다');
    });
  });

  test('12-06 저녁 저장: 내일 같은 시간은 그대로 올라간다', function () {
    var store;
    return freshStore().then(function (s) {
      store = s;
      var tomorrow = U.ymd(U.addDays(new Date(), 1));
      var when = D.meetWhen.compose(tomorrow, '14:00', '16:00');
      var res = store.actions.createPost('', '게스트 모집', { when: when, place: '나래울', cap: '4', fee: '', level: '' });
      eq(res.ok, true, '앞날 모집은 올라간다');
      eq(res.meet.when, when, '적은 일시 그대로');
    });
  });

  test('12-06 저녁 배선: 화면·저장·칩 다시 칠하기가 이어져 있다', function () {
    var view = readRoot('js/views/community.js');
    includes(view, 'data-vitewhen-past', '안내 줄');
    includes(view, "res.reason === 'past'", '올리기 막힘 토스트');
    includes(view, 'paintTimeChips(root, cur)', '날짜를 바꾸면 시간 칩을 다시 칠한다');
    includes(view, 'D.meetWhen.past(', '판단은 도메인 한 곳에서');
    var store = readRoot('js/store.js');
    includes(store, "reason: 'past'", '저장 단계에서도 막는다');
    var css = readRoot('styles.css');
    includes(css, '.chip.is-past', '지난 시간 칩 모양');
    includes(css, '.vitewhen__past', '안내 줄 모양');
  });

  /* 오늘 날짜 — 저장 테스트는 실행 시각의 '오늘'을 씁니다 (00:00 은 언제나 지난 시간) */
  function TODAY_OF() { return U.ymd(); }

  /* =========================================================
   * 2. 게스트 모집 — 내 체육관 원터치
   * ========================================================= */
  test('12-06 저녁 체육관: 게스트 모집 어디 체육관에 내 체육관 원터치 칩이 있다', function () {
    var st = stateOf({ ui: { composerTopic: '게스트 모집' } });
    var html = BM.views.community.render(st, { now: NOW });
    includes(html, '내 체육관·즐겨찾기에서 한 번에', '칩 줄 이름');
    includes(html, 'data-vitegym-pick="나래울"', '내 체육관(나래울) 한 번에 넣기');
    includes(html, '<small>내 체육관</small>', '어떤 체육관인지 꼬리표');
    includes(html, 'data-act="pick-gym"', '지도에서 고르기는 그대로');
    includes(html, 'data-vitefield="place"', '직접 적는 칸도 그대로');
  });

  test('12-06 저녁 체육관: 체육관 후기와 같은 목록(내 체육관·즐겨찾기)을 쓴다', function () {
    var st = stateOf({ ui: { composerTopic: '게스트 모집' } });
    var list = BM.views.community._gymQuickPicks(st);
    ok(list.length >= 1, '빠른 선택 목록이 있다');
    eq(list[0].name, '나래울', '내 체육관이 먼저');
    eq(list[0].kind, 'home', '내 체육관 종류');
    includes(BM.views.community._guestGymQuick(st, ''), 'data-vitegym-pick="' + list[0].name + '"', '같은 이름이 모집 칸에도');
  });

  test('12-06 저녁 체육관: 이미 적힌 이름이면 그 칩만 켜져 있다', function () {
    var html = BM.views.community.render(stateOf({
      ui: { composerTopic: '게스트 모집', composerMeet: { when: '', place: '나래울', cap: '', fee: '', level: '' } }
    }), { now: NOW });
    var chip = tagOf(html, 'data-vitegym-pick', '나래울');
    includes(chip, 'is-on', '적힌 이름과 같은 칩은 켜짐');
    includes(chip, 'aria-pressed="true"', '눌린 상태');
  });

  test('12-06 저녁 체육관 배선: 칩을 누르면 모집 칸에 담기고, 손으로 고쳐도 켜짐이 따라간다', function () {
    var view = readRoot('js/views/community.js');
    includes(view, "ctx.actions.setComposerMeet('place', vgName)", '칩 → 모집 칸');
    includes(view, "syncGuestGymChips(root, vf.value)", '손으로 고쳐도 켜짐');
    includes(view, 'syncGuestGymChips(root, v.name)', '지도에서 골라도 켜짐');
    var css = readRoot('styles.css');
    includes(css, '.vitegym .gymform__qb', '체육관 후기와 같은 칩 모양');
  });

  /* 로그인 상태로 그린 화면 — 2026-12-16 점심 점검으로 체험 모드에서는 소개 문단 대신
   * 체험 안내 한 줄만 나오므로, 사용법 안내를 확인하는 테스트는 로그인 상태에서 봅니다. */
  function withLogin(fn) {
    U.writeJSON(BM.auth.SESSION_KEY, { kind: 'email', email: 'hwanbijo@gmail.com', name: '나래', at: U.stamp() });
    try { fn(); } finally { U.storage.removeItem(BM.auth.SESSION_KEY); }
  }

  /* =========================================================
   * 3. 코치 탭 — 안내와 동작 일치
   * ========================================================= */
  test('12-06 저녁 코치: 안내가 [피드백 요청] → 1:1 채팅 흐름을 그대로 적는다', function () {
    withLogin(function () {
      var html = BM.views.coach.render(stateOf({ ui: { tab: 'coach', coachTab: 'feedback' } }));
      includes(html, '최근 일지 요약이 담긴 1:1 채팅이 열립니다', '실제 동작(요약이 채워진 채팅)');
      includes(html, '<b>피드백 요청</b>', '버튼 이름으로 설명');
      includes(html, '1:1 채팅', '채팅 단추');
      excludes(html, '일지 남기기 <i>→</i> 피드백 요청 <i>→</i> 코치 1:1 채팅', '12-16 점심 점검으로 겹치던 흐름 줄은 걷어냄');
      excludes(html, '일지 남기기 <i>→</i> 코치 확인 <i>→</i> 피드백', '자동으로 달리는 것처럼 읽히던 옛 흐름은 없다');
    });
  });

  test('12-06 저녁 코치: 빈 상태도 "저절로 달린다"가 아니라 요청·보내기 흐름으로 적는다', function () {
    var html = BM.views.coach.render(stateOf({ ui: { tab: 'coach', coachTab: 'feedback' } }));
    includes(html, '코치 카드의 [피드백 요청]으로 1:1 채팅을 열어 보내면', '무엇을 하면 되는지');
    excludes(html, '일지를 남기면 코치가 여기에 한 줄 남겨요', '자동 달림처럼 읽히던 문구는 없다');
  });

  test('12-06 저녁 코치: 두 버튼의 역할을 한 줄로 밝히고, 버튼에도 이름표를 단다', function () {
    withLogin(function () {
      var html = BM.views.coach.render(stateOf({ ui: { tab: 'coach', coachTab: 'feedback' } }));
      includes(html, 'class="coachintro"', '한 줄 소개');
      includes(html, '최근 일지 요약이 담긴 1:1 채팅이 열립니다', '[피드백 요청] 역할');
      excludes(html, 'class="coachnote"', '12-16 점심 점검으로 겹치던 설명 줄은 걷어냄');
      includes(html, 'title="최근 일지 요약을 담아 코치 1:1 채팅을 엽니다"', '요청 버튼 이름표');
      includes(html, 'title="코치와의 1:1 대화를 이어서 봅니다"', '채팅 버튼 이름표');
    });
  });

  test('12-06 저녁 코치: 일지가 이미 있으면 새 일지를 써야 하는 것처럼 보이지 않는다', function () {
    withLogin(function () {
      var withLog = BM.views.coach.render(stateOf({ ui: { tab: 'coach', coachTab: 'feedback' } }));
      ok((stateOf({}).data.records || []).length > 0, '예시 상태에는 일지가 있다');
      includes(withLog, '이미 남긴 일지로 바로 요청할 수 있어요', '이미 쓴 일지로 바로');
      var bare = stateOf({ data: BM.store.derive([], 'demo_me') });
      var none = BM.views.coach.render(bare);
      includes(none, '일지를 남긴 뒤 카드의', '일지가 없을 때는 남기라고 안내');
    });
  });

  test('12-06 저녁 배선: 이 테스트가 node 실행 목록에 있다', function () {
    if (!hasNode) return;
    var run = readRoot('test/run.js');
    includes(run, 'test/ux1206-1800.test.js', 'run.js 목록');
  });

  /* ---------- 저장소 만들기 (meet.test.js 와 같은 방식) ---------- */
  function freshStore() {
    ['bm_rows_v1', 'bm_queue_v1', 'bm_dedupe_v1', 'bm_cache_v1', 'bm_seen_v1', 'bm_me_v1', 'bm_mode_v1']
      .forEach(function (k) { U.storage.removeItem(k); });
    U.writeJSON('bm_rows_v1', BM.fixtures.demo());
    var api = BM.api.createLocal({ latency: 0 });
    var store = BM.store.createStore({ api: api });
    return store.actions.init().then(function () { return store; });
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
