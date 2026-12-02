/* ============================================================
 * test/ux1202.test.js — 2026-12-02 06:00 사용성 점검 (미리보기)
 *
 *   동호인 시점에서 나온 2건을 화면으로 확인합니다.
 *   1) 1:1 매칭 → 보낸 요청: 이미 수락돼 대화 중인 요청에도 '수락됨' 표시가 없고,
 *      답을 기다리는 요청(대기)과 구분되지 않던 문제 → 상태 배지 + 상태별 머리글.
 *      대기 요청의 '요청 취소'(v1.114.0)는 그대로 남고, 수락 요청은 '채팅하기'.
 *   2) 상단 1:1 채팅 서랍: 매칭 화면 '받은 요청'과 같은 편지지가 똑같이 떠서
 *      같은 요청이 두 군데 겹쳐 보이던 문제 → 한 줄 바로가기만
 *      ('1:1 매칭 → 받은 요청에서 보기 (N건)'), 수락·거절은 매칭 화면 한 곳.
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

  var U = BM.util, D = BM.domain, ME = BM.seed.ME;

  var ME_PROFILE = {
    key: ME, nick: '나래', level: 'C조', discipline: '복식', bio: '소개',
    region: '경기', club: '나래울', gender: '비공개', style: '공격형',
    availability: '주말', experience: '2~5년',
    theme: { theme: 'th_def', avatar: '🦋' }
  };

  function clone(v) { return JSON.parse(JSON.stringify(v)); }

  function stateOf(extraRows, ui) {
    var rows = BM.fixtures.demo();
    (extraRows || []).forEach(function (r) { rows.push(r); });
    var base = { tab: 'matching', matchTab: 'out', matchFilter: {} };
    Object.keys(ui || {}).forEach(function (k) { base[k] = ui[k]; });
    return {
      ready: true, mode: 'local', me: clone(ME_PROFILE), rows: rows, data: BM.store.derive(rows, ME),
      ui: base, prefs: {}, analysis: null, queue: [], locks: {}, syncState: 'idle', syncError: null
    };
  }

  /* 내가 보낸 매칭 요청 한 줄 */
  function sentReq(id, target, status, hoursAgo, note) {
    var when = new Date(Date.now() - (hoursAgo || 2) * 3600 * 1000);
    return D.toRow({
      id: id, type: '매칭신청', createdAt: U.stamp(when), date: U.ymd(when),
      nick: '나래', userKey: ME, target: target, status: status,
      payload: { note: note == null ? '같이 쳐요' : note, heartCost: 2, payOn: 'accept', status: status }
    });
  }

  function outHtml(state) { return BM.views.matching.render(state); }

  /* ============================================================
   * 1. 보낸 요청 — 상태 배지
   * ============================================================ */

  test('12-02 보낸 요청: 이미 수락된 요청에는 수락됨 배지가 붙는다', function () {
    /* 픽스처에 demo_net 과 수락된 내 요청이 이미 있습니다 */
    var html = outHtml(stateOf([]));
    var acc = (html.match(/<li class="rq"[\s\S]*?<\/li>/g) || []).filter(function (li) {
      return li.indexOf('네트앞여우') >= 0;
    })[0] || '';
    ok(acc, '수락된 요청 행이 보인다');
    includes(acc, 'pill--ok', '수락됨 배지 색');
    includes(acc, '수락됨', '배지 문구');
    includes(acc, '대화가 열려 있어요', '상태 한 줄');
    includes(acc, '채팅하기', '대화로 이어지는 버튼');
  });

  test('12-02 보낸 요청: 답을 기다리는 요청은 대기 중 배지 + 요청 취소 버튼', function () {
    var st = stateOf([sentReq('req_wait', 'demo_chi', '대기', 3, '토요일 저녁 어때요?')]);
    var html = outHtml(st);
    var row = (html.match(/<li class="rq"[\s\S]*?<\/li>/g) || []).filter(function (li) {
      return li.indexOf('콕집사') >= 0;
    })[0] || '';
    ok(row, '대기 중인 보낸 요청 행');
    includes(row, 'pill--wait', '대기 중 배지 색');
    includes(row, '대기 중', '배지 문구');
    includes(row, '상대의 답을 기다려요', '상태 한 줄');
    includes(row, 'data-cancel-match="req_wait"', '요청 취소 버튼');
  });

  test('12-02 보낸 요청: 거절된 요청은 거절됨 배지로 남는다', function () {
    var st = stateOf([sentReq('req_no', 'demo_foot', '거절', 5)]);
    var html = outHtml(st);
    var row = (html.match(/<li class="rq"[\s\S]*?<\/li>/g) || []).filter(function (li) {
      return li.indexOf('발놀림장인') >= 0;
    })[0] || '';
    ok(row, '거절된 요청 행');
    includes(row, '거절됨', '배지 문구');
    includes(row, '상대가 거절했어요', '상태 한 줄');
    excludes(row, 'data-cancel-match', '거절된 요청은 취소할 수 없다');
  });

  test('12-02 보낸 요청: 머리글은 상태별 건수로 나눈다 (탭 배지는 대기만 센다)', function () {
    var st = stateOf([sentReq('req_wait', 'demo_chi', '대기', 3)]);
    var html = outHtml(st);
    /* 픽스처: 수락 1건(demo_net) + 새 대기 1건 → 머리글 '대기 1 · 수락 1' */
    includes(html, '대기 1 · 수락 1', '머리글 상태별 건수');
    /* 탭 배지는 예전처럼 '대기'만 셉니다 — 머리글이 그 차이를 설명합니다 */
    var tabs = html.match(/<div class="mtabs"[\s\S]*?<\/div>/)[0];
    includes(tabs, 'data-match-tab="out"', '보낸 요청 탭');
    includes(tabs, '보낸 요청<i class="mtab__n">1</i>', '탭 배지는 대기 1건');
  });

  test('12-02 보낸 요청: 취소한 요청은 목록에서 빠진다 (v1.114 동작 그대로)', function () {
    var st = stateOf([sentReq('req_canceled', 'demo_chi', '취소', 3)]);
    var html = outHtml(st);
    excludes(html, 'data-cancel-match="req_canceled"', '취소한 요청은 보낸 목록에 없음');
  });

  test('12-02 보낸 요청: 배지 CSS가 실제 스타일과 맞물린다', function () {
    if (!hasNode) return;
    var css = readRoot('styles.css');
    includes(css, '.pill--wait', '대기 배지 색');
    includes(css, '.pill--ok', '수락 배지 색');
    includes(css, '.rq__act--col', '버튼 위에 쌓이는 배지');
  });

  test('12-02 보낸 요청: 부분 다시 그리기도 같은 머리글 규칙을 쓴다', function () {
    if (!hasNode) return;
    var m = readRoot('js/views/matching.js');
    includes(m, 'function reqCountLabel(list, kind)', '건수 규칙은 한 곳');
    includes(m, 'reqCountLabel(list, kind)', '처음 그리기');
    includes(m, 'reqCountLabel(list, tab)', '부분 다시 그리기');
    excludes(m, "list.length + '건</span></header>'", '건수 계산이 두 곳으로 갈리지 않음');
  });

  /* ============================================================
   * 2. 상단 1:1 채팅 서랍 — 중복 카드 → 한 줄 바로가기
   * ============================================================ */

  test('12-02 채팅 서랍: 받은 매칭 요청은 한 줄 바로가기로만 보인다', function () {
    var st = stateOf([]);
    var html = BM.views.chat.listHtml(st);
    includes(html, '받은 매칭 요청', '알림 한 줄');
    includes(html, '1:1 매칭 → 받은 요청에서 보기 (1건)', '바로가기 문구');
    includes(html, 'data-goto-match-in', '바로가기 동작');
    excludes(html, 'letter--compact', '같은 편지지 카드를 서랍에 또 그리지 않음');
    excludes(html, 'data-accept=', '서랍에서 바로 수락하지 않음(매칭 화면 한 곳)');
    excludes(html, 'data-decline=', '서랍에서 바로 거절하지 않음');
    excludes(html, 'dmletters', '편지지 묶음 없음');
  });

  test('12-02 채팅 서랍: 받은 요청이 없으면 바로가기도 없다', function () {
    var rows = BM.fixtures.demo().filter(function (r) {
      return !(String(r[D.COL['유형']]) === '매칭신청' && String(r[D.COL['대상']]) === ME);
    });
    var data = BM.store.derive(rows, ME);
    var st = stateOf([], {});
    st.rows = rows; st.data = data;
    var html = BM.views.chat.listHtml(st);
    excludes(html, '받은 매칭 요청', '요청이 없으면 한 줄도 없음');
    excludes(html, 'data-goto-match-in', '바로가기도 없음');
  });

  test('12-02 채팅 서랍: 두 건이면 (2건)으로 함께 알린다', function () {
    var st = stateOf([
      D.toRow({
        id: 'req_in2', type: '매칭신청', createdAt: U.stamp(), date: U.ymd(),
        nick: '콕콕이', userKey: 'demo_koala', target: ME, status: '대기',
        payload: { note: '같이 쳐요', heartCost: 2, payOn: 'accept' }
      })
    ]);
    var html = BM.views.chat.listHtml(st);
    includes(html, '받은 매칭 요청 <span class="badge">2</span>', '배지 2');
    includes(html, '받은 요청에서 보기 (2건)', '두 건 안내');
  });

  test('12-02 채팅 서랍: 진행 중인 대화 목록은 그대로 남는다', function () {
    var st = stateOf([]);
    var html = BM.views.chat.listHtml(st);
    includes(html, '>대화<', '대화 구역');
    ok((st.data.threads || []).length > 0, '대화방이 있다');
    (st.data.threads || []).forEach(function (t) {
      includes(html, 'data-thread="' + t.roomId + '"', '대화방 ' + t.roomId);
    });
  });

  test('12-02 채팅 서랍: 바로가기는 채팅을 닫고 1:1 매칭 · 받은 요청으로 간다', function () {
    if (!hasNode) return;
    var ch = readRoot('js/views/chat.js');
    includes(ch, "closest('[data-goto-match-in]')", '클릭 처리');
    includes(ch, 'ctx.actions.closeChats()', '서랍 닫기');
    includes(ch, "ctx.actions.setTab('matching')", '매칭 탭');
    includes(ch, "ctx.actions.setMatchTab('in')", '받은 요청 탭');
    /* 매칭 화면의 편지지·상세 시트는 그대로 (수락·거절은 한 곳에) */
    var m = readRoot('js/views/matching.js');
    includes(m, 'letterHtml', '매칭 화면 편지지 유지');
    includes(m, 'openLetterSheet', '상세 편지지 유지');
  });

  test('12-02 채팅 서랍: 한 줄 바로가기 스타일이 있다', function () {
    if (!hasNode) return;
    var css = readRoot('styles.css');
    includes(css, '.dmlink', '바로가기 버튼');
    includes(css, '.dmlink__s', '안내 줄');
    includes(css, '.dmlink__arrow', '화살표');
  });

  /* 알림 배지는 그대로 — 서랍을 열지 않아도 받은 요청이 있다는 사실은 보입니다 */
  test('12-02 알림: 받은 매칭 요청은 상단 배지·알림에 그대로 센다', function () {
    var st = stateOf([]);
    var pending = (st.data.requests || []).filter(function (r) { return r.target === ME && r.status === '대기'; });
    eq(pending.length, 1, '받은 대기 요청 1건');
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
