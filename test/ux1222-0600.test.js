/* ============================================================
 * test/ux1222-0600.test.js — 2026-12-22 06:00 동호인 사용성 점검 3건 (로컬 미리보기)
 *
 *   ① 커뮤니티 › 일지 공유 글 띄어쓰기
 *      · 12/4 이전 공유 글은 날짜 줄과 본문 줄이 줄바꿈으로 나뉘어 저장돼
 *        화면에서 '12/3' / '컨디션 6/10 …' 두 줄(글자만 읽으면 '12/3컨디션 …')로 보였습니다.
 *      · 표시 단계(tidyDayGap)에서 날짜만 있는 첫 줄과 다음 줄을 한 칸 띄워 한 줄로 잇습니다:
 *        '12/3 컨디션 6/10 · 아픈 곳 무릎'. 저장 글자는 그대로입니다.
 *      · 새 공유 글(shareTextOf)은 이미 같은 띄어쓰기로 나갑니다.
 *   ② 내 커스텀 라켓 › 프레임 목록 접기/펼치기
 *      · 프레임 18종이 한꺼번에 펼쳐져 조합 도감·줄 상태까지 스크롤이 길던 문제 →
 *        처음엔 6종(두 줄)만 보여 주고 [프레임 18종 모두 보기 · 12종 더 보기]로 펼칩니다.
 *      · 지금 고른 프레임이 첫 6종 밖에 있으면 접힌 목록에도 함께 보여 줍니다.
 *   ③ MY › 내 유형과 표시 스위치 불일치
 *      · '초보자 4주 루틴 표시'도 선수 7대 훈련처럼 유형 기본값을 따릅니다
 *        (초보 보임 · 동호인·선수·코치 숨김). 유형이 없을 때만 '아직 안 고름' 선택 카드.
 *      · 유형이 동호인인데 직접 켜 둔 저장 설정은 그대로 두고, 유형 기본값과 다를 때만
 *        한 줄 안내 + [동호인 기본값으로 되돌리기] 단추를 붙입니다.
 *
 *   실행: node test/run.js
 * ============================================================ */
(function (root) {
  'use strict';
  var BM = root.BM;
  var U = BM.util, D = BM.domain;
  var t = BM.test, test = t.test, eq = t.eq, ok = t.ok, includes = t.includes, excludes = t.excludes;
  var COM = BM.views.community, LOG = BM.views.log, MY = BM.views.my;
  var RC = BM.racketcustom;

  var hasNode = false;
  try { hasNode = typeof require === 'function' && typeof root.__REPO_ROOT__ === 'string'; } catch (e) { hasNode = false; }
  function readRoot(file) {
    var fs = require('fs'), path = require('path');
    return fs.readFileSync(path.join(root.__REPO_ROOT__, file), 'utf8');
  }

  var TODAY = U.ymd();
  var ME = BM.seed.ME;

  function clearStorage() {
    ['bm_rows_v1', 'bm_queue_v1', 'bm_dedupe_v1', 'bm_cache_v1', 'bm_seen_v1', 'bm_me_v1', 'bm_mode_v1', 'bm_draft_v1',
      'bm_pro_pref_v1::demo_me', 'bm_routine_pref_v1::demo_me', 'bm_routine_v1::demo_me']
      .forEach(function (k) { U.storage.removeItem(k); });
  }

  function freshStore(rows) {
    clearStorage();
    U.writeJSON('bm_rows_v1', rows || BM.fixtures.demo());
    var store = BM.store.createStore({ api: BM.api.createLocal({ latency: 0 }) });
    return store.actions.init().then(function () { return store; });
  }

  function withSession(sess) {
    if (sess) U.writeJSON(BM.auth.SESSION_KEY, sess);
    else U.storage.removeItem(BM.auth.SESSION_KEY);
  }

  function copyOf(o) { return JSON.parse(JSON.stringify(o)); }

  var ME_OBJ = {
    key: ME, nick: '나래', level: 'C조', discipline: '복식', bio: '소개',
    region: '경기', club: '나래울', theme: { theme: 'th_night', avatar: '🦋' }
  };

  function stateOf(rows, patch) {
    rows = rows || BM.fixtures.demo();
    var st = {
      ready: true, mode: 'local', me: copyOf(ME_OBJ), rows: rows,
      data: BM.store.derive(rows, ME),
      drafts: {
        log: {
          date: TODAY, cond: null, intensity: null, minutes: null, done: [],
          gameMode: 21, games: [{ a: '', b: '' }], score: null, result: '',
          pain: [], weakness: [], note: ''
        }
      },
      routine: {}, routinePref: null, proPref: null,
      ui: {
        tab: 'log', matchFilter: { level: '전체', gender: '전체', region: '전체', discipline: '전체', query: '' },
        matchTab: 'find', chatRoom: null, chatOther: '', composer: '', composerTopic: '자유', replyTo: null,
        routineWeek: 0, lastSavedLog: null
      },
      analysis: null, queue: [], locks: {}, syncState: 'idle', syncError: null, lastSync: '',
      stats: { writes: 0, blocked: 0, failed: 0 }
    };
    if (patch) {
      Object.keys(patch).forEach(function (k) { st[k] = patch[k]; });
      if (patch.ui) st.ui = Object.assign({}, st.ui, patch.ui);
    }
    return st;
  }

  function countOf(text, needle) {
    return String(text).split(needle).length - 1;
  }

  /* ============================================================
   * ① 커뮤니티 › 일지 공유 글 띄어쓰기 (줄바꿈으로 나뉜 옛 글)
   * ============================================================ */
  test('12-22 ① tidyDayGap: 줄바꿈으로 나뉜 옛 일지 공유 글을 날짜·본문 한 줄로 잇는다', function () {
    eq(D.tidyDayGap('12/3\n컨디션 6/10 · 아픈 곳 무릎'), '12/3 컨디션 6/10 · 아픈 곳 무릎', '줄바꿈 → 한 칸');
    eq(D.tidyDayGap('12/3\r\n컨디션 6/10 · 아픈 곳 무릎'), '12/3 컨디션 6/10 · 아픈 곳 무릎', 'CRLF도');
    eq(D.tidyDayGap('12/14\n\n컨디션 7/10'), '12/14 컨디션 7/10', '빈 줄이 있어도');
    eq(D.tidyDayGap('12/3(수)\n컨디션 6/10'), '12/3(수) 컨디션 6/10', '요일 괄호 뒤 줄바꿈');
    eq(D.tidyDayGap('🏸 12/3\n컨디션 6/10'), '🏸 12/3 컨디션 6/10', '앞에 이모지가 있어도');
    eq(D.tidyDayGap('12/3 \n컨디션 6/10'), '12/3 컨디션 6/10', '날짜 뒤 공백이 있어도 한 칸만');
    /* 기존 붙은 글·이미 띄운 글은 그대로 */
    eq(D.tidyDayGap('12/3컨디션 6/10 · 아픈 곳 무릎'), '12/3 컨디션 6/10 · 아픈 곳 무릎', '붙은 옛 글');
    eq(D.tidyDayGap('12/3 컨디션 6/10 · 아픈 곳 무릎'), '12/3 컨디션 6/10 · 아픈 곳 무릎', '이미 띄어 있으면 그대로');
    eq(D.tidyDayGap('12/4 · 70분\n컨디션 6/10'), '12/4 · 70분\n컨디션 6/10', '날짜 뒤 다른 내용이 있는 줄은 건드리지 않음');
    eq(D.tidyDayGap('오늘 12/3\n컨디션 좋았어요'), '오늘 12/3\n컨디션 좋았어요', '문장 가운데 날짜는 건드리지 않음');
    eq(D.tidyDayGap(''), '', '빈 글');
    eq(D.tidyDayGap(null), '', '값 없음');
  });

  test('12-22 ① 커뮤니티 피드: 옛 줄바꿈 일지 글이 "12/3 컨디션 6/10 · 아픈 곳 무릎"으로 보인다', function () {
    var rows = BM.fixtures.demo().concat([
      D.toRow({
        id: 'post-1222-legacy-nl', type: '소셜', createdAt: '2026-12-04 09:00:00', date: '2026-12-04',
        nick: '코트지기', userKey: 'u_other_1222', text: '12/3\n컨디션 6/10 · 아픈 곳 무릎',
        plan: { topic: '일지' }
      }),
      D.toRow({
        id: 'post-1222-legacy-glued', type: '소셜', createdAt: '2026-12-04 09:30:00', date: '2026-12-04',
        nick: '코트지기', userKey: 'u_other_1222', text: '12/3컨디션 6/10 · 아픈 곳 무릎',
        plan: { topic: '일지' }
      })
    ]);
    return freshStore(rows).then(function (store) {
      withSession({ kind: 'email', email: 'hwanbijo@gmail.com', name: '나래', at: U.stamp() });
      store.actions.setTab('community');
      var html = COM.render(store.state);
      includes(html, '<p class="post__text">12/3 컨디션 6/10 · 아픈 곳 무릎</p>', '줄바꿈 글도 한 줄로 띄어 보임');
      excludes(html, '12/3<br>컨디션', '줄바꿈이 남지 않음');
      excludes(html, '12/3컨디션', '붙은 글자는 화면에 없음');
      eq(countOf(html, '12/3 컨디션 6/10 · 아픈 곳 무릎'), 2, '두 옛 글 모두 같은 문구');
      /* 저장 글자는 건드리지 않음 */
      var raw = store.state.data.posts.filter(function (p) { return p.id === 'post-1222-legacy-nl'; })[0];
      eq(raw.text, '12/3\n컨디션 6/10 · 아픈 곳 무릎', '저장된 원문은 그대로');
      withSession(null);
    });
  });

  test('12-22 ① 새 일지 공유 글 생성: 날짜와 컨디션 사이 한 칸 (생성 코드 그대로 확인)', function () {
    clearStorage();
    var rec = D.toRow({
      id: 'rec-1222-share', type: '기록', createdAt: U.stamp(), date: TODAY,
      userKey: ME, nick: '나래', cond: 6, pain: ['무릎']
    });
    return freshStore(BM.fixtures.demo().concat([rec])).then(function (store) {
      withSession({ kind: 'email', email: 'hwanbijo@gmail.com', name: '나래', at: U.stamp() });
      var r = store.actions.logShareText('rec-1222-share');
      eq(r.ok, true, '공유 글 만들기');
      eq(r.text, U.shortDay(TODAY) + ' 컨디션 6/10 · 아픈 곳 무릎', '날짜 + 한 칸 + 컨디션');
      excludes(r.text, '\n', '줄바꿈 없이 한 줄');
      withSession(null);
    });
  });

  /* ============================================================
   * ② 내 커스텀 라켓 › 프레임 접기/펼치기
   * ============================================================ */
  function racketState(customPatch) {
    var st = stateOf();
    st.me.theme = {
      theme: 'th_night', avatar: '🦋',
      gear: { racket: '아스트록스', tension: 26, strungAt: '2026-12-09', custom: customPatch || { frame: 'matte', unlocked: [] } }
    };
    return st;
  }

  test('12-22 ② 프레임 탭: 처음에는 6종만 접혀 있고 [프레임 18종 모두 보기] 단추가 있다', function () {
    RC._frameFold(false);
    var st = racketState();
    var cells = RC.partCells(st, 'frame');
    eq(countOf(cells, 'data-rk-part='), 6, '접힌 프레임 카드 6종');
    includes(cells, 'data-rk-more="frame"', '펼치기 단추');
    includes(cells, 'aria-expanded="false"', '접힘 상태');
    includes(cells, '프레임 18종 모두 보기', '전체 개수 안내');
    includes(cells, '12종 더 보기', '남은 개수 안내');
    excludes(cells, 'frame:celestia', '뒤쪽 프레임은 접힘');
    var sheet = RC.sheetBody(st);
    includes(sheet, 'data-rk-more="frame"', '시트에도 펼치기 단추');
    includes(sheet, 'data-rk-part="frame:carbon"', '잠긴 프레임 칸도 첫 6종 안에는 보임');
    includes(sheet, 'data-rk-part="frame:onyx"', '여섯째 칸까지 보임');
    excludes(sheet, 'data-rk-part="frame:celestia"', '18번째 칸은 접힘');
    eq(RC._frameFold(), false, '접힘 상태 기억');
  });

  test('12-22 ② 프레임 탭: 펼치면 18종 모두 보이고 [프레임 접기]로 다시 줄인다', function () {
    RC._frameFold(true);
    var st = racketState();
    var cells = RC.partCells(st, 'frame');
    eq(countOf(cells, 'data-rk-part='), 18, '펼친 프레임 카드 18종');
    includes(cells, 'frame:celestia', '마지막 프레임까지');
    includes(cells, 'aria-expanded="true"', '펼침 상태');
    includes(cells, '프레임 접기', '접기 안내');
    includes(cells, '6종만 보기', '접으면 6종');
    RC._frameFold(false);
    eq(countOf(RC.partCells(st, 'frame'), 'data-rk-part='), 6, '다시 6종');
    eq(RC._frameFold(), false, '상태 되돌림');
  });

  test('12-22 ② 프레임 탭: 지금 고른 프레임이 뒤쪽이면 접힌 목록에도 함께 보인다', function () {
    RC._frameFold(false);
    var st = racketState({ frame: 'crimson_carbon', unlocked: ['frame:crimson_carbon'] });
    var cells = RC.partCells(st, 'frame');
    eq(countOf(cells, 'data-rk-part='), 6, '접혀도 6종');
    includes(cells, 'data-rk-part="frame:crimson_carbon"', '고른 프레임은 보임');
    includes(cells, 'data-rk-part="frame:crimson_carbon"', 'aria/on 표시 대상');
    includes(cells, 'is-on', '지금 고르는 칸 표시');
    excludes(cells, 'frame:celestia', '안 고른 뒤쪽 프레임은 접힘');
    RC._frameFold(false);
  });

  test('12-22 ② → 12-23 ① 다른 탭도 같은 기준: 파츠가 6종보다 많으면 6종 접힘 + 등급 칩', function () {
    RC._frameFold(false);
    var st = racketState();
    ['string', 'grip', 'stencil', 'charm', 'effect'].forEach(function (slot) {
      RC._partFilter(slot, 'all');
      RC._partFold(slot, false);
      var cells = RC.partCells(st, slot);
      eq(countOf(cells, 'data-rk-part='), 6, slot + ' 접힌 카드 6종');
      includes(cells, 'data-rk-more="' + slot + '"', slot + ' 접기/펼치기 단추');
      includes(cells, 'aria-expanded="false"', slot + ' 접힘 상태');
      includes(RC.partsChipsHtml(slot), 'data-rk-rarity-filter="legend"', slot + ' 등급 칩');
    });
    var grip = RC.partCells(st, 'grip');
    includes(grip, '그립 22종 모두 보기', '그립 전체 개수 안내');
    includes(grip, '16종 더 보기', '그립 남은 개수 안내');
  });

  /* ============================================================
   * ③ MY › 내 유형과 표시 스위치 (초기 기본값 · 유형 전환 · 저장 설정)
   * ============================================================ */
  test('12-22 ③ 동호인 유형: 두 스위치 모두 기본은 꺼짐, 일지 첫 화면에 루틴·7대 훈련이 없다', function () {
    return freshStore().then(function (store) {
      store.actions.setRole('club');
      var st = store.state;
      eq(st.me.role, 'club', '내 유형 동호인');
      eq(st.routinePref, false, '4주 루틴 숨김');
      eq(D.proVisible(st.me, st.proPref), false, '7대 훈련 숨김');
      eq(D.routineVisible(st.me, st.routinePref), false, '루틴 표시 안 함');
      var my = MY.render(st);
      includes(my, 'aria-checked="false" aria-label="선수 7대 훈련 기록 켜기" data-act="pro-pref-toggle"', '7대 훈련 스위치 꺼짐');
      includes(my, 'aria-checked="false" aria-label="초보자 4주 루틴 표시 켜기" data-act="routine-pref-toggle"', '루틴 스위치 꺼짐');
      excludes(my, 'data-pref-note', '기본값 그대로면 안내 줄 없음');
      var log = LOG.render(st);
      excludes(log, 'data-region="routine"', '일지 첫 화면에 루틴 카드 없음');
      excludes(log, 'data-pro-toggle', '일지 첫 화면에 7대 훈련 없음');
      includes(log, 'data-form="log"', '일지 입력은 그대로');
    });
  });

  test('12-22 ③ 유형이 없으면: 루틴은 예전처럼 "아직 안 고름" 선택 카드', function () {
    return freshStore().then(function (store) {
      var st = store.state;
      eq(D.roleOf(st.me), '', '유형 없음');
      eq(st.routinePref, null, '아직 안 고름');
      includes(LOG.render(st), 'data-act="routine-start"', '시작할까요? 선택 카드');
      var my = MY.render(st);
      includes(my, '아직 안 고름', 'MY 상태 배지');
      includes(my, 'aria-checked="false"', '스위치는 꺼짐');
    });
  });

  test('12-22 ③ 유형 기본값: 초보는 루틴 보임 · 선수는 7대 훈련 보임 · 코치는 둘 다 숨김', function () {
    return freshStore().then(function (store) {
      store.state.locks = {};
      store.actions.setRole('beginner');
      eq(D.routineVisible(store.state.me, store.state.routinePref), true, '초보 루틴 기본 보임');
      includes(LOG.render(store.state), 'data-rtn-item="w1_grip"', '초보 일지에 루틴 체크리스트');
      eq(D.proVisible(store.state.me, store.state.proPref), false, '초보 7대 훈련 숨김');

      store.state.locks = {};
      store.actions.setRole('player');
      eq(D.proVisible(store.state.me, store.state.proPref), true, '선수 7대 훈련 기본 보임');
      includes(LOG.render(store.state), 'data-pro-toggle="코어"', '선수 일지에 7대 훈련');
      eq(D.routineVisible(store.state.me, store.state.routinePref), false, '선수 루틴 숨김');

      store.state.locks = {};
      store.actions.setRole('coach');
      eq(D.proVisible(store.state.me, store.state.proPref), false, '코치 7대 훈련 숨김');
      eq(D.routineVisible(store.state.me, store.state.routinePref), false, '코치 루틴 숨김');

      store.state.locks = {};
      store.actions.setRole('club');
      eq(D.proVisible(store.state.me, store.state.proPref), false, '동호인 7대 훈련 숨김');
      eq(D.routineVisible(store.state.me, store.state.routinePref), false, '동호인 루틴 숨김');
    });
  });

  test('12-22 ③ 기존 사용자 저장 설정은 존중하고, 유형 기본값과 다르면 안내 + 되돌리기', function () {
    return freshStore().then(function (store) {
      store.actions.setRole('club');
      /* 예전에 직접 켜 둔 저장 설정 (동호인 기본값과 다름) */
      store.actions.setProPref(true);
      store.actions.setRoutinePref(true);
      var st = store.state;
      eq(st.proPref, true, '저장된 7대 훈련 켬 유지');
      eq(st.routinePref, true, '저장된 루틴 켬 유지');
      includes(LOG.render(st), 'data-pro-toggle="코어"', '일지에 7대 훈련이 보임 (저장 설정)');
      includes(LOG.render(st), 'data-region="routine"', '일지에 루틴 카드 (저장 설정)');
      var my = MY.render(st);
      includes(my, 'aria-checked="true" aria-label="선수 7대 훈련 기록 끄기" data-act="pro-pref-toggle"', '7대 훈련 스위치 켜짐 유지');
      includes(my, 'aria-checked="true" aria-label="초보자 4주 루틴 표시 끄기" data-act="routine-pref-toggle"', '루틴 스위치 켜짐 유지');
      includes(my, '동호인 기본값은 끔이에요 · 직접 바꿔 둔 설정이에요', '유형 기본값과 다르다는 안내');
      ok(countOf(my, 'data-act="pref-reset-role"') >= 1, '기본값으로 되돌리기 단추');

      /* 되돌리기 → 유형 기본값(동호인 = 둘 다 숨김) */
      store.actions.resetPrefsToRole();
      var st2 = store.state;
      eq(st2.routinePref, null, '루틴 = 유형을 따라감');
      eq(st2.proPref, null, '7대 훈련 = 유형을 따라감');
      eq(D.routineVisible(st2.me, st2.routinePref), false, '동호인 루틴 숨김');
      eq(D.proVisible(st2.me, st2.proPref), false, '동호인 7대 훈련 숨김');
      var my2 = MY.render(st2);
      excludes(my2, 'data-pref-note', '되돌린 뒤에는 안내 줄 없음');
      excludes(LOG.render(st2), 'data-region="routine"', '루틴 카드 사라짐');
      excludes(LOG.render(st2), 'data-pro-toggle', '7대 훈련 사라짐');
    });
  });

  test('12-22 ③ 유형 전환: 다른 유형을 고르면 두 스위치가 새 유형 기본값으로 따라간다', function () {
    return freshStore().then(function (store) {
      store.state.locks = {};
      store.actions.setRole('club');
      store.actions.setProPref(true);
      store.actions.setRoutinePref(true);
      store.state.locks = {};
      store.actions.setRole('player');
      eq(D.proVisible(store.state.me, store.state.proPref), true, '선수: 7대 훈련 보임');
      eq(store.state.routinePref, false, '선수: 루틴 숨김');
      store.state.locks = {};
      store.actions.setRole('club');
      eq(D.proVisible(store.state.me, store.state.proPref), false, '동호인으로 돌아오면 7대 훈련 숨김');
      eq(store.state.routinePref, false, '동호인 루틴 숨김');
    });
  });

  test('12-22 ③ CSS: 새 접기 단추·기본값 안내 줄 스타일이 있다', function () {
    if (!hasNode) return;
    var css = readRoot('styles.css');
    includes(css, '.rkparts .rkmore', '프레임 접기 단추');
    includes(css, '.prefrow__note', '유형 기본값 안내 줄');
    var src = readRoot('js/racketcustom.js');
    includes(src, 'PART_FOLD_COUNT', '접힘 개수 상수');
    var my = readRoot('js/views/my.js');
    includes(my, 'data-act="pref-reset-role"', '되돌리기 동작');
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
