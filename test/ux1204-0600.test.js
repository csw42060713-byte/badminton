/* ============================================================
 * test/ux1204-0600.test.js — 12-04 06:00 사용성 점검 3건 (로컬 미리보기)
 *
 *   1) 일지 & AI — 날이 바뀐 뒤 어제 임시저장(bm_draft_v1)을 되살리면
 *      날짜 칸까지 어제로 남아 오늘 일지를 어제 날짜로 저장하기 쉬움
 *   2) 커뮤니티 → '지난 기록 그대로 공유' — 본문이 "12/3컨디션 …"처럼 붙고,
 *      누르는 즉시 확인 없이 올라감
 *   3) 커뮤니티 내 글 옆 라켓 — 상단 헤더는 '내 커스텀 라켓', 글 옆 아이콘은
 *      '아직 기본 라켓이에요'로 서로 반대로 보임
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
  var TODAY = U.ymd();
  var YESTERDAY = U.ymd(U.addDays(new Date(), -1));
  var KEYS = ['bm_rows_v1', 'bm_queue_v1', 'bm_dedupe_v1', 'bm_cache_v1', 'bm_seen_v1',
    'bm_me_v1', 'bm_mode_v1', 'bm_draft_v1'];

  function clearStorage() {
    KEYS.forEach(function (k) { U.storage.removeItem(k); });
  }

  function freshStore() {
    clearStorage();
    U.writeJSON('bm_rows_v1', BM.fixtures.demo());
    var api = BM.api.createLocal({ latency: 0 });
    var store = BM.store.createStore({ api: api });
    return store.actions.init().then(function () { return store; });
  }

  function reopen() {
    var api = BM.api.createLocal({ latency: 0 });
    var store = BM.store.createStore({ api: api });
    return store.actions.init().then(function () { return store; });
  }

  function emptyDraft(date) {
    return {
      date: date || TODAY, cond: null, intensity: null, minutes: null,
      done: [], gameMode: 21, games: [{ a: '', b: '' }], score: null, result: '',
      pain: [], weakness: [], note: '', partner: '', rival: '', video: '', videoNote: '', pro: {}
    };
  }

  function seedDraft(date, extra) {
    var d = emptyDraft(date);
    Object.keys(extra || {}).forEach(function (k) { d[k] = extra[k]; });
    U.writeJSON('bm_draft_v1', { me: ME, draft: d, editId: '', at: U.stamp() });
  }

  /* ============================================================
   * 1) 일지 임시저장 — 날짜가 바뀌면 날짜 칸은 오늘로
   * ============================================================ */

  test('12-04 초안: 어제 초안을 되살리면 내용은 그대로, 날짜는 오늘로 맞춘다', function () {
    return freshStore().then(function () {
      seedDraft(YESTERDAY, { cond: 6, minutes: 50, done: ['스트록'], note: '어제 쓰던 메모' });
      return reopen().then(function (store) {
        eq(store.state.drafts.log.date, TODAY, '날짜 칸은 오늘');
        eq(store.state.drafts.log.note, '어제 쓰던 메모', '메모는 그대로');
        eq(store.state.drafts.log.cond, 6, '컨디션도 그대로');
        eq((store.state.drafts.log.done || []).join(','), '스트록', '훈련도 그대로');
        var carry = store.state.ui.draftCarry;
        ok(carry && carry.from === YESTERDAY && carry.to === TODAY, '어제 초안이라는 안내');
      });
    });
  });

  test('12-04 초안: 오늘 날짜 초안은 안내도, 날짜 변경도 없다', function () {
    return freshStore().then(function () {
      seedDraft(TODAY, { cond: 5, note: '오늘 쓰던 메모' });
      return reopen().then(function (store) {
        eq(store.state.drafts.log.date, TODAY, '오늘 그대로');
        eq(store.state.ui.draftCarry, null, '안내 없음');
      });
    });
  });

  test('12-04 초안: 안내에서 그 날짜로 남기면 다음에 열어도 다시 옮기지 않는다', function () {
    return freshStore().then(function () {
      seedDraft(YESTERDAY, { cond: 6, note: '어제 메모' });
      return reopen().then(function (store) {
        ok(store.state.ui.draftCarry, '처음엔 안내');
        /* '어제 기록으로 남기기' — 사용자가 직접 고른 날짜 */
        store.actions.setDraft({ date: YESTERDAY });
        eq(store.state.ui.draftCarry, null, '안내는 닫힘');
        return store.flush().then(function () {
          return reopen().then(function (again) {
            eq(again.state.drafts.log.date, YESTERDAY, '고른 날짜 그대로');
            eq(again.state.ui.draftCarry, null, '같은 안내를 되풀이하지 않는다');
          });
        });
      });
    });
  });

  test('12-04 초안: 기록을 고치다 새로고침하면 그 기록 날짜는 그대로 둔다', function () {
    return freshStore().then(function () {
      var old = D.toRow({ id: 'old_log', type: '기록', createdAt: YESTERDAY + ' 20:00:00', date: YESTERDAY,
        userKey: ME, nick: '나래', cond: 4, minutes: 60, done: ['스트록'] });
      var rows = U.readJSON('bm_rows_v1', []);
      rows.push(old);
      U.writeJSON('bm_rows_v1', rows);
      return reopen().then(function (store) {
        store.actions.startEditLog('old_log');
        return store.flush().then(function () {
          return reopen().then(function (again) {
            eq(String(again.state.ui.editLogId), 'old_log', '수정 중이던 기록');
            eq(again.state.drafts.log.date, YESTERDAY, '기록 날짜는 건드리지 않는다');
            eq(again.state.ui.draftCarry, null, '안내 없음');
          });
        });
      });
    });
  });

  test('12-04 초안: 저장하면 안내도 함께 사라진다', function () {
    return freshStore().then(function () {
      seedDraft(YESTERDAY, { cond: 6, minutes: 40, note: '어제 메모' });
      return reopen().then(function (store) {
        ok(store.state.ui.draftCarry, '안내 있음');
        var saved = store.actions.saveLog();
        ok(saved && saved.ok, '저장');
        eq(store.state.drafts.log.date, TODAY, '저장된 날짜는 오늘');
        eq(store.state.ui.draftCarry, null, '안내 닫힘');
        return store.flush();
      });
    });
  });

  test('12-04 초안: 화면에 어제 초안 안내와 두 버튼이 보인다', function () {
    return freshStore().then(function () {
      seedDraft(YESTERDAY, { cond: 6, note: '어제 메모' });
      return reopen().then(function (store) {
        var html = BM.views.log.render(store.state);
        includes(html, 'data-draft-carry', '안내 줄');
        includes(html, '쓰던 초안을 이어 왔어요', '무슨 일인지');
        includes(html, '날짜 칸은 오늘(' + U.shortDay(TODAY) + ')', '오늘로 맞췄다는 말');
        includes(html, 'data-act="draft-carry-back"', '그 날짜로 남기기');
        includes(html, U.shortDay(YESTERDAY) + ' 기록으로 남기기', '어느 날짜인지');
        includes(html, 'data-act="draft-carry-ok"', '확인');

        /* 오늘 초안이면 안내가 없다 */
        seedDraft(TODAY, { cond: 6, note: '오늘 메모' });
        return reopen().then(function (again) {
          excludes(BM.views.log.render(again.state), 'data-draft-carry', '안내 없음');
        });
      });
    });
  });

  /* ============================================================
   * 2) 커뮤니티 → 지난 기록 공유 — 띄어쓰기 · 확인 뒤 올리기
   * ============================================================ */

  test('12-04 공유: 본문 첫머리가 날짜와 붙지 않고 한 줄로 이어진다', function () {
    return freshStore().then(function (store) {
      store.actions.setDraft({ cond: 6, pain: ['무릎'] });
      var saved = store.actions.saveLog();
      ok(saved.ok, '일지 저장');
      var r = store.actions.logShareText(saved.entity.id);
      ok(r.ok, '본문 만들기');
      eq(r.text.indexOf('\n'), -1, '줄바꿈 없이 한 줄');
      eq(r.text, U.shortDay(TODAY) + ' · 컨디션 6/10 · 아픈 곳 무릎', '날짜 · 본문 사이 띄어쓰기');
      excludes(r.text, U.shortDay(TODAY) + '컨디션', '날짜와 본문이 붙지 않는다');
      return store.flush();
    });
  });

  test('12-04 공유: 여러 항목도 · 로 나눠 읽히고 전적은 그대로 들어간다', function () {
    return freshStore().then(function (store) {
      store.actions.setDraft({ minutes: 70, done: ['스트록', '풋워크'], cond: 6, pain: ['무릎'],
        games: [{ a: 21, b: 18 }, { a: 19, b: 21 }] });
      var saved = store.actions.saveLog();
      var r = store.actions.logShareText(saved.entity.id);
      includes(r.text, U.shortDay(TODAY) + ' · 70분 · 스트록·풋워크', '날짜·시간·훈련');
      includes(r.text, '2경기 1승 1패', '전적');
      includes(r.text, '컨디션 6/10', '컨디션');
      eq(r.text.split('\n').length, 1, '한 줄');
      return store.flush();
    });
  });

  test('12-04 공유: 누르면 바로 올리지 않고 입력칸에 채운다', function () {
    return freshStore().then(function (store) {
      store.actions.setDraft({ minutes: 60, done: ['스트록'], cond: 7 });
      var saved = store.actions.saveLog();
      var before = store.state.data.posts.length;
      var filled = store.actions.fillShareComposer(saved.entity.id);
      ok(filled.ok, '입력칸 채우기');
      eq(store.state.data.posts.length, before, '아직 글은 안 올라간다');
      eq(store.state.ui.composer, filled.text, '작성 칸에 본문');
      eq(store.state.ui.composerTopic, '일지', '분류는 일지');
      ok(store.state.ui.shareFill && String(store.state.ui.shareFill.logId) === String(saved.entity.id), '채운 표시');
      return store.flush();
    });
  });

  test('12-04 공유: 채운 글을 올리면 보통 글과 같이 올라가고 표시가 풀린다', function () {
    return freshStore().then(function (store) {
      store.actions.setDraft({ minutes: 60, done: ['스트록'], cond: 7 });
      var saved = store.actions.saveLog();
      store.actions.fillShareComposer(saved.entity.id);
      var before = store.state.data.posts.length;
      var posted = store.actions.createPost(store.state.ui.composer);
      ok(posted.ok, '올리기');
      eq(posted.topic, '일지', '일지 말머리');
      eq(store.state.data.posts.length, before + 1, '글 하나');
      eq(store.state.ui.shareFill, null, '채운 표시 풀림');
      eq(store.state.ui.composer, '', '입력칸 비움');
      /* 그 일지에 이어진 글 — 같은 일지를 또 권하지 않는다 */
      var post = store.state.data.posts[0] || {};
      eq(String(post.target || ''), String(saved.entity.id), '일지 대상 연결');
      return store.flush();
    });
  });

  test('12-04 공유: 이미 공유한 기록은 다시 채우지 않는다', function () {
    return freshStore().then(function (store) {
      store.actions.setDraft({ minutes: 60, cond: 7 });
      var saved = store.actions.saveLog();
      var shared = store.actions.shareLogToCommunity(saved.entity.id);
      ok(shared.ok, '공유');
      var again = store.actions.fillShareComposer(saved.entity.id);
      eq(again.ok, false, '두 번 채우지 않음');
      eq(again.reason, 'already', '이미 공유');
      return store.flush();
    });
  });

  test('12-04 공유: 빈 화면은 채운 뒤 같은 버튼 대신 어디서 올리는지 알려 준다', function () {
    var rows = [
      D.toRow({ id: 'rec1', type: '기록', createdAt: TODAY + ' 07:00:00', date: TODAY,
        userKey: ME, nick: '나래', cond: 6, minutes: 60, done: ['스트록'] })
    ];
    function st(extra) {
      var s = {
        ready: true, mode: 'local', rows: rows,
        me: { key: ME, nick: '나래', level: 'C조', theme: { avatar: '🦋' } },
        data: BM.store.derive(rows, ME),
        ui: { tab: 'community', composer: '', composerTopic: '자유', shareFill: null,
          composerMeet: { when: '', place: '', cap: '', fee: '', level: '' }, composerGym: {} },
        drafts: { log: emptyDraft() }, stats: {}
      };
      Object.keys(extra || {}).forEach(function (k) { s.ui[k] = extra[k]; });
      return s;
    }
    var html = BM.views.community.render(st());
    includes(html, 'data-act="share-last"', '처음엔 공유 버튼');
    excludes(html, 'data-sharefill-hint', '아직 힌트 없음');

    var filled = BM.views.community.render(st({
      composer: U.shortDay(TODAY) + ' · 60분 · 스트록 · 컨디션 6/10', composerTopic: '일지',
      shareFill: { logId: 'rec1' }
    }));
    includes(filled, 'data-sharefill-hint', '채워 둔 안내');
    includes(filled, '올리기', '올리는 곳');
    excludes(filled, 'data-act="share-last"', '같은 버튼은 다시 없음');
  });

  test('12-04 공유: 화면 배선도 확인 뒤 올리는 길로 바뀌었다', function () {
    if (!hasNode) return;
    var src = readRoot('js/views/community.js');
    includes(src, 'fillShareComposer', '입력칸 채우기');
    includes(src, '확인하고 올리기를 눌러 주세요', '안내 문구');
    excludes(src, "var shared = ctx.actions.shareLogToCommunity(rec.id);", '바로 올리지 않는다');
  });

  /* ============================================================
   * 3) 커뮤니티 글 옆 라켓 — 헤더 이름이 장착 상태와 같아진다
   * ============================================================ */

  test('12-04 라켓: 꾸민 파츠가 없으면 기본 라켓, 있으면 커스텀 라켓', function () {
    var RC = BM.racketcustom;
    eq(RC.ownRacketName(null), '내 기본 라켓', '아무 것도 안 꾸민 라켓');
    var custom = {
      frame: 'gold', string: 'gold', grip: 'gold', stencil: 'star', charm: 'medal', effect: 'aurora',
      unlocked: ['frame:gold', 'string:gold', 'grip:gold', 'stencil:star', 'charm:medal', 'effect:aurora']
    };
    eq(RC.ownRacketName(custom), '내 커스텀 라켓', '꾸민 라켓');
  });

  test('12-04 라켓: 헤더·글 옆 아이콘·구경 시트가 같은 상태를 말한다', function () {
    var RC = BM.racketcustom;
    var plainRows = [
      D.toRow({ id: 'mp_me', type: '매칭프로필', createdAt: TODAY + ' 08:00:00', userKey: ME, nick: '나래',
        plan: { level: 'C조' } }),
      D.toRow({ id: 'rec1', type: '기록', createdAt: TODAY + ' 07:00:00', date: TODAY, userKey: ME,
        nick: '나래', cond: 7, minutes: 60, done: ['스트록'] })
    ];
    var plain = {
      ready: true, mode: 'local', rows: plainRows,
      me: { key: ME, nick: '나래', level: 'C조', theme: {} },
      data: BM.store.derive(plainRows, ME),
      ui: {}, drafts: { log: emptyDraft() }, stats: {}
    };
    /* 글 옆 미니 라켓과 구경 시트 — 기본 라켓 */
    var mini = RC.personHtml(plain, ME);
    includes(mini, '아직 기본 라켓이에요', '글 옆 아이콘: 기본');
    eq(RC.peekOf(plain, ME).specLabel, '아직 기본 라켓이에요', '구경 시트: 기본');
    eq(RC.ownRacketName(RC.customOf(plain.me)), '내 기본 라켓', '헤더: 기본');

    if (!hasNode) return;
    var src = readRoot('js/racketcustom.js');
    includes(src, 'ownRacketName(c) + \' · \' + cond.title', '헤더 이름이 장착 상태를 따른다');
    excludes(src, "'내 커스텀 라켓 · ' + cond.title", '고정 문구는 없앴다');
  });
  test('12-04 라켓: 내 라켓 구경 시트는 헤더와 같은 한 문장을 보여 준다', function () {
    var RC = BM.racketcustom;
    var rows = [
      D.toRow({ id: 'mp_me', type: '매칭프로필', createdAt: TODAY + ' 08:00:00', userKey: ME, nick: '나래', plan: { level: 'C조' } }),
      D.toRow({ id: 'rec1', type: '기록', createdAt: TODAY + ' 07:00:00', date: TODAY, userKey: ME,
        nick: '나래', cond: 7, minutes: 60, done: ['스트록'] })
    ];
    var st = {
      ready: true, mode: 'local', rows: rows,
      me: { key: ME, nick: '나래', level: 'C조', theme: {} },
      data: BM.store.derive(rows, ME), ui: {}, drafts: { log: emptyDraft() }, stats: {}
    };
    var line = RC.selfStatusText(st);
    includes(line, '내 기본 라켓 · ', '기본 라켓으로 시작');
    includes(line, RC.conditionOf(st).title, '헤더와 같은 줄 상태');
    var person = { userKey: ME, nick: '나래', level: 'C조' };
    var body = BM.views.matching._peekBody ? BM.views.matching._peekBody(st, person) : '';
    includes(body, 'data-peek-self', '구경 시트에 같은 문장');
    includes(body, U.esc ? U.esc(line) : line, '헤더와 같은 문장 그대로');
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
