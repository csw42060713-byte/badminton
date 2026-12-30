/* ============================================================
 * test/ux1230-1200.test.js — 2026-12-30 12:00 동호인 사용성 점검 3건 (로컬 미리보기)
 *
 *   ① '지난 일지 수정' 취소 토스트 오타
 *      · [수정 취소]를 누르면 '수정을 그만됐어요'가 아니라 '수정을 취소했어요'가 뜹니다.
 *      · 저장소 전체에 같은 유형의 오타('그만됐'·'됬')가 남아 있지 않은지 확인합니다.
 *   ② '지난 일지 수정' 중에는 '지난 운동 그대로 채우기' 버튼을 숨김
 *      · 과거 일지 수정 모드(editLogId)에서는 채우기·비우기 줄 자체를 그리지 않습니다.
 *      · 새 일지 작성 모드에서는 예전처럼 그대로 보입니다.
 *   ③ 체육관 지도 — 5km 밖 동호인 넓혀 보기 토글 & 동호인 0명일 때 '불 켜진 사람만' 정리
 *      · '5km 밖 N명은 뺐어요' 안내 옆(아래)에 [전국 동호인 모두 보기 · 5km 밖 N명] 버튼을 더하고,
 *        펼친 뒤에는 [반경 5km 이내만 보기 · N명]으로 되돌릴 수 있습니다.
 *      · 보여 줄 동호인이 0명이면 '불 켜진 사람만' 칩을 비활성화하고 빈 안내 문구를 구분합니다.
 *      · '불 켜진 사람만'을 켰는데 0명이 된 경우는 칩을 그대로 두고, 끄면 몇 명이 보이는지 알려 줍니다.
 *
 *   실행: node test/run.js
 * ============================================================ */
(function (root) {
  'use strict';
  var BM = root.BM;
  var U = BM.util, NB = BM.nearby, GV = BM.views.gyms, LOG = BM.views.log;
  var t = BM.test, test = t.test, eq = t.eq, ok = t.ok, includes = t.includes, excludes = t.excludes;

  var hasNode = false;
  try { hasNode = typeof require === 'function' && typeof root.__REPO_ROOT__ === 'string'; } catch (e) { hasNode = false; }
  function readRoot(file) {
    var fs = require('fs'), path = require('path');
    return fs.readFileSync(path.join(root.__REPO_ROOT__, file), 'utf8');
  }

  /* =========================================================
   * ① '지난 일지 수정' 취소 토스트 오타
   * ========================================================= */

  test('12-30 ① 수정 취소 토스트가 자연스러운 문구("수정을 취소했어요")로 바뀌었다', function () {
    if (!hasNode) return;
    var src = readRoot('js/views/log.js');
    includes(src, "UI.toast('수정을 취소했어요');", '수정 취소 토스트 문구');
    includes(src, "if (ev.target.closest('[data-act=\"cancel-edit\"]')) {", '수정 취소 클릭 처리 그대로');
    excludes(src, '수정을 그만됐어요', '오타 문구는 사라진다');
    excludes(src, '그만됐', '그만됐 오타 없음');
  });

  test('12-30 ① 저장소 전체에 같은 유형의 한국어 오타(그만됐·됬)가 남아 있지 않다', function () {
    if (!hasNode) return;
    var fs = require('fs'), path = require('path');
    var base = root.__REPO_ROOT__;
    var found = [];
    function scan(file) {
      var txt = fs.readFileSync(file, 'utf8');
      if (txt.indexOf('그만됐') >= 0 || txt.indexOf('됬') >= 0) found.push(path.relative(base, file));
    }
    function walk(dir) {
      fs.readdirSync(dir).forEach(function (name) {
        if (name === 'vendor' || name === 'node_modules' || name.charAt(0) === '.') return;
        var p = path.join(dir, name);
        if (fs.statSync(p).isDirectory()) { walk(p); return; }
        if (/\.(js|html|css)$/.test(name)) scan(p);
      });
    }
    walk(path.join(base, 'js'));
    ['app.js', 'index.html', 'styles.css'].forEach(function (f) { scan(path.join(base, f)); });
    eq(found.join(', '), '', '오타 파일 0건');
  });

  /* =========================================================
   * ② '지난 일지 수정' 중 '지난 운동 그대로 채우기' 숨김
   * ========================================================= */

  var DAY = 24 * 60 * 60 * 1000;
  function day(offset) { return U.ymd(new Date(Date.now() + offset * DAY)); }

  function rec(opts) {
    opts = opts || {};
    return {
      id: opts.id || ('r1230_' + Math.random().toString(36).slice(2, 8)),
      type: '기록', date: opts.date || day(-1),
      minutes: opts.minutes == null ? 60 : opts.minutes,
      cond: opts.cond == null ? 7 : opts.cond,
      intensity: opts.intensity == null ? 6 : opts.intensity,
      done: opts.done || ['스트록'], weakness: opts.weakness || ['드라이브'],
      pain: opts.pain || [], games: opts.games || [], note: opts.note || ''
    };
  }

  function draft(extra) {
    return Object.assign({
      date: U.ymd(), cond: null, intensity: null, minutes: null, done: [],
      gameMode: 21, games: [{ a: '', b: '' }], score: null, result: '',
      pain: [], weakness: [], note: '', partner: '', rival: '', video: '', videoNote: '', pro: {}
    }, extra || {});
  }

  function stateOf(d, records, ui) {
    return {
      ready: true, mode: 'local',
      me: { key: BM.seed.ME, nick: '조환비', level: 'C조', discipline: '복식',
        theme: { theme: 'th_def', avatar: '🦋' }, role: 'player' },
      rows: [], data: { records: records || [], idx: {}, hearts: { balance: 0 }, stats: {} },
      drafts: { log: d || draft() },
      ui: Object.assign({ tab: 'log', lastSavedLog: null, quickFill: null }, ui || {}),
      routine: {}, routinePref: false, stats: {}, analysis: null
    };
  }

  test('12-30 ② 과거 일지 수정 중에는 "지난 운동 그대로 채우기"를 그리지 않는다', function () {
    var prev = rec({ date: day(-1), minutes: 60, cond: 7, intensity: 6, done: ['스트록'], weakness: ['드라이브'] });
    var d = draft({ date: day(-2), cond: 6, intensity: 7, minutes: 90, done: ['드라이브'] });
    var editing = stateOf(d, [prev], { editLogId: 'r_past' });
    eq(LOG.quickFillBar(editing), '', '채우기 줄이 비어 있다');
    var slot = LOG.quickFillSlot(editing);
    excludes(slot, '지난 운동 그대로 채우기', '채우기 버튼 없음');
    excludes(slot, 'class="quickfill', '채우기 줄 없음');
    excludes(slot, 'data-act="quick-fill"', '채우기 동작 없음');
    var html = LOG.render(editing);
    includes(html, '지난 일지 수정', '수정 화면 제목');
    includes(html, 'data-edit-banner', '수정 중 안내');
    includes(html, 'data-act="cancel-edit"', '수정 취소 버튼');
    excludes(html, '지난 운동 그대로 채우기', '수정 중에는 채우기 버튼이 없는 화면');
    excludes(html, 'data-act="quick-fill"', '채우기 동작 없음');
  });

  test('12-30 ② 새 일지 작성 모드에서는 예전처럼 "지난 운동 그대로 채우기"가 보인다', function () {
    var prev = rec({ date: day(-1), minutes: 60, cond: 7, intensity: 6, done: ['스트록'], weakness: ['드라이브'] });
    var normal = stateOf(draft(), [prev]);
    includes(LOG.quickFillBar(normal), '지난 운동 그대로 채우기', '채우기 버튼');
    includes(LOG.quickFillSlot(normal), 'data-act="quick-fill"', '채우기 동작');
    var html = LOG.render(normal);
    includes(html, '오늘 일지', '새 일지 제목');
    includes(html, '지난 운동 그대로 채우기', '새 일지에서는 그대로 노출');
    excludes(html, 'data-edit-banner', '수정 안내 없음');
  });

  test('12-30 ② 수정 모드로 들어가고 나오면 채우기 줄 서명이 달라져 그 자리에서 다시 그린다', function () {
    var prev = rec({ date: day(-1), minutes: 60, cond: 7, intensity: 6 });
    var normal = stateOf(draft(), [prev]);
    var editing = stateOf(draft({ date: day(-2) }), [prev], { editLogId: 'r_past' });
    ok(LOG.quickFillSig(normal) !== LOG.quickFillSig(editing), '수정 중에는 서명이 다르다');
    var back = stateOf(draft(), [prev], { editLogId: null });
    eq(LOG.quickFillSig(back), LOG.quickFillSig(normal), '수정을 나가면 원래 서명');
  });

  test('12-30 ② 수정 취소 뒤 새 일지 화면으로 돌아오면 채우기 버튼도 다시 보인다', function () {
    var prev = rec({ date: day(-1), minutes: 60, cond: 7, intensity: 6 });
    /* 수정 중(빈 초안이 아니라 고치던 값이 들어 있는 상태) */
    var editing = stateOf(draft({ date: day(-2), cond: 6, minutes: 90 }), [prev], { editLogId: 'r_past' });
    excludes(LOG.render(editing), '지난 운동 그대로 채우기', '수정 중 숨김');
    /* 수정 취소 뒤 새 일지 (초안 비움 · editLogId 없음) */
    var after = stateOf(draft(), [prev], { editLogId: null });
    includes(LOG.render(after), '지난 운동 그대로 채우기', '취소 뒤 다시 보임');
    includes(LOG.render(after), '오늘 일지', '새 일지 화면');
  });

  /* =========================================================
   * ③ 체육관 지도 — 5km 밖 동호인 넓혀 보기 · 빈 필터 정리
   * ========================================================= */

  /* 2026-12-12 토요일 15시 — 주말 오전(최민지)·평일 저녁(박준영) 시간대 밖이라 둘 다 불이 꺼져 있다 */
  var SAT_15 = new Date(2026, 11, 12, 15, 0);
  var HOME_BUSAN = { name: '내 집', label: '부산', lat: 35.1796, lng: 129.0756, demo: true };
  var HOME_NORTH = { name: '내 집', label: '북쪽', lat: 37.6050, lng: 126.9250, demo: true };

  function nearSlice(html) {
    var start = html.indexOf('data-gymnear');
    var end = html.indexOf('data-gymacthost');
    return html.slice(start, end > start ? end : undefined);
  }

  test('12-30 ③ nearby.allNear: 반경 제한 없이 9명을 가까운 순으로 돌려준다', function () {
    var origin = NB.home('t1230_a');
    var list = NB.all({ me: { key: 't1230_a' }, data: { matchProfiles: [] } });
    var all = NB.allNear(list, origin);
    eq(all.length, 9, '데모 동호인 9명 모두');
    eq(NB.near(list, origin).length, 7, '반경 5km 안은 7명 그대로');
    for (var i = 1; i < all.length; i++) ok(all[i - 1].dist <= all[i].dist, '가까운 순으로 정렬');
    ok(all[all.length - 1].dist > NB.RADIUS_KM, '마지막 사람은 5km 밖');
  });

  test('12-30 ③ 체육관 지도: 5km 밖이 있으면 "전국 동호인 모두 보기" 버튼이 뜬다', function () {
    var html = GV.render({ scope: 't1230_b', now: SAT_15 });
    var near = nearSlice(html);
    includes(near, 'class="nearall" data-gym-people-all aria-pressed="false"', '넓혀 보기 버튼(접힌 상태)');
    includes(near, '전국 동호인 모두 보기', '버튼 문구');
    includes(near, '5km 밖 2명', '5km 밖 인원');
    includes(near, '5km 밖 2명은 뺐어요', '기존 안내 문구는 그대로');
    includes(near, '반경 5km 동네 동호인', '접힌 상태 제목은 그대로');
    eq((near.match(/class="nearp(?: is-lit)?"/g) || []).length, 7, '5km 안 7명만 보인다');
    excludes(near, '배수아', '접힌 상태에서는 5km 밖 사람이 목록에 없다');
    excludes(near, '서지훈', '접힌 상태에서는 5km 밖 사람이 목록에 없다');
  });

  test('12-30 ③ 체육관 지도: 전국 동호인 모두 보기를 펼치면 5km 밖 동호인까지 가까운 순으로 보인다', function () {
    var html = GV.render({ scope: 't1230_c', now: SAT_15, peopleAll: true });
    var near = nearSlice(html);
    includes(near, '전국 동네 동호인', '펼친 상태 제목');
    includes(near, 'class="nearall" data-gym-people-all aria-pressed="true"', '되돌리기 토글(펼친 상태)');
    includes(near, '반경 5km 이내만 보기', '5km로 줄이기 문구');
    includes(near, '<i>7명</i>', '5km 안 7명으로 돌아가기');
    includes(near, '5km 밖 2명 포함', '요약에 5km 밖 포함');
    excludes(near, '전국 동호인 모두 보기', '펼친 뒤에는 넓히기 문구 없음');
    includes(near, '배수아', '5km 밖 동호인 1');
    includes(near, '서지훈', '5km 밖 동호인 2');
    eq((near.match(/class="nearp(?: is-lit)?"/g) || []).length, 9, '전국 9명 모두 보인다');
  });

  test('12-30 ③ 체육관 지도: 반경 안에 동호인이 0명이면 "불 켜진 사람만"을 비활성화하고 안내를 구분한다', function () {
    var html = GV.render({ scope: 't1230_d', now: SAT_15, home: HOME_BUSAN });
    var near = nearSlice(html);
    includes(near, 'data-gym-onlylit', '칩 자체는 남아 있다');
    includes(near, 'disabled aria-disabled="true" title="반경 5km 안에 동호인이 없어요"', '누를 수 없게 비활성화');
    excludes(near, 'class="mchip near__only is-on"', '켜진 모양으로 그리지 않는다');
    includes(near, 'data-near-empty="none"', '빈 상태 종류: 사람 없음');
    includes(near, '반경 5km 안에는 아직 동호인이 없어요', '사람이 없다는 안내');
    includes(near, '전국 동호인 9명은 위 버튼으로 볼 수 있어요', '넓혀 볼 수 있다는 안내');
    includes(near, 'class="nearall" data-gym-people-all aria-pressed="false"', '넓혀 보기 버튼은 그대로');
    includes(near, '<i>5km 밖 9명</i>', '밖 9명');
    excludes(near, '지금 불이 켜진 동호인이 없어요', '필터 때문에 0명일 때의 문구와 구분된다');
    eq((near.match(/class="nearp(?: is-lit)?"/g) || []).length, 0, '목록 0명');
  });

  test('12-30 ③ 체육관 지도: "불 켜진 사람만" 켜서 0명이 되면 끄면 몇 명이 보이는지 알려 준다', function () {
    var off = nearSlice(GV.render({ scope: 't1230_e', now: SAT_15, home: HOME_NORTH }));
    eq((off.match(/class="nearp(?: is-lit)?"/g) || []).length, 2, '반경 안 2명(둘 다 불 꺼짐)');
    includes(off, 'class="mchip near__only" data-gym-onlylit aria-pressed="false">', '필터 꺼짐 상태');
    excludes(off, 'disabled aria-disabled="true" title="반경 5km 안에', '사람이 있으면 칩은 활성');

    var on = nearSlice(GV.render({ scope: 't1230_e', now: SAT_15, home: HOME_NORTH, onlyLit: true }));
    eq((on.match(/class="nearp(?: is-lit)?"/g) || []).length, 0, '불 켜진 사람만 → 0명');
    includes(on, 'class="mchip near__only is-on" data-gym-onlylit aria-pressed="true">', '필터 켜짐 상태');
    excludes(on, 'disabled aria-disabled="true" title="반경 5km 안에', '끌 수 있게 활성 그대로');
    includes(on, 'data-near-empty="filtered"', '빈 상태 종류: 필터로 0명');
    includes(on, '지금 불이 켜진 동호인이 없어요 · 불 켜진 사람만 보기를 끄면 2명이 보여요.', '끄면 몇 명이 보이는지 안내');
    excludes(on, '반경 5km 안에는 아직 동호인이 없어요', '사람이 아예 없을 때의 문구와 다르다');
  });

  test('12-30 ③ 체육관 지도: 넓혀 보기 버튼 배선과 스타일', function () {
    if (!hasNode) return;
    var src = readRoot('js/views/gyms.js');
    includes(src, "ev.target.closest('[data-gym-people-all]')", '버튼 클릭 위임');
    includes(src, 'model.peopleAll = !model.peopleAll;', '토글 동작');
    var css = readRoot('styles.css');
    includes(css, '.nearall {', '넓혀 보기 토글 모양');
    includes(css, '.near__only:disabled { opacity: 0.45; }', '비활성 칩 표시');
  });
})(this);
