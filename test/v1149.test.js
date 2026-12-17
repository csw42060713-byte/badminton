/* ============================================================
 * test/v1149.test.js — bm-v1.162.0
 *   12-07 아침 아이디어 노트 3순위 (2026-12-07 07:00 · 오전 9시 코드 수정)
 *
 *   ① [1순위] 커스텀 라켓 새 트릭 모션 `플레어 백스핀(flare)` 2❤ 에픽
 *      · 뒤로 젖혔다(테이크백) 백핸드 스냅으로 1.5바퀴(540°)를 휘감고
 *        마지막 반 바퀴로 정면(4π = 2바퀴)에 안착 — 2D·3D·소리·진동이 같은 시각.
 *      · 모션 5종(twist·showcase·flip·prismspin·flare) · 3D 쇼룸 아래 칩 · 잠금/가격.
 *      · 바탕화면(APK v7 · WallpaperConfig/WallpaperMotion)도 같은 모션을 받습니다.
 *      · 서버 가격표 supabase/heart-rpc-v1.174-all.sql(92품목)과 1:1.
 *   ② [2순위] Day 18 입력값 사전 검증 — 일지 · 1:1 매칭
 *      · 경계값 4종: 빈칸 · 0/음수 운동 시간 · 오늘 이후(지나가지 않은) 날짜 · 너무 긴 글
 *      · 막히면 그 칸/버튼 아래 한 줄 + 저장·보내기 버튼 disabled(화면·저장소 둘 다).
 *   ③ [3순위] openHeartSheet 회귀 — 30초 쿨타임 · 오늘 5/5 소진 대체 경로 · 영구 부스트(+1)
 *      · 같은 txId 두 번 적립 금지 · 첫 광고 보너스(하루 1회).
 *   ④ 버전 동기화 (sw · app · push · 3D rev · 스타일 캐시 · TWA · README · 테스트 목록)
 *
 *   실행: node test/run.js
 * ============================================================ */
(function (root) {
  'use strict';
  var BM = root.BM;
  var U = BM.util;
  var D = BM.domain;
  var RC = BM.racketcustom;
  var A = BM.ads;
  var t = BM.test, test = t.test, eq = t.eq, ok = t.ok, near = t.near, includes = t.includes, excludes = t.excludes;
  var TAU = Math.PI * 2;

  var hasNode = false;
  try { hasNode = typeof require === 'function' && typeof root.__REPO_ROOT__ === 'string'; } catch (e) { hasNode = false; }

  function readRoot(file) {
    var fs = require('fs'), path = require('path');
    return fs.readFileSync(path.join(root.__REPO_ROOT__, file), 'utf8');
  }

  function clearStorage() {
    ['bm_rows_v1', 'bm_queue_v1', 'bm_dedupe_v1', 'bm_cache_v1', 'bm_seen_v1', 'bm_me_v1', 'bm_mode_v1']
      .forEach(function (k) { U.storage.removeItem(k); });
  }

  function demoRows(extra) {
    var rows = BM.fixtures.demo();
    (extra || []).forEach(function (e) { rows.push(Array.isArray(e) ? e : D.toRow(e)); });
    return rows;
  }

  function freshStore(extra) {
    clearStorage();
    U.writeJSON('bm_rows_v1', demoRows(extra));
    var api = BM.api.createLocal({ latency: 0 });
    var store = BM.store.createStore({ api: api });
    return store.actions.init().then(function () { return store; });
  }

  /* 화면 상태 — 실제 fixtures 로 그리고, 일지 초안만 바꿔 경계값을 넣습니다 */
  function stateWith(patch) {
    var rows = demoRows();
    var key = 'demo_me';
    var me = { key: key, nick: '나래', level: 'C조', discipline: '복식', theme: { theme: 'th_night' } };
    var draft = {
      date: U.ymd(), cond: null, intensity: null, minutes: null, done: [],
      gameMode: 21, games: [{ a: '', b: '' }], score: null, result: '',
      pain: [], weakness: [], note: '', partner: '', rival: '', video: '', videoNote: '', pro: {}
    };
    Object.keys(patch || {}).forEach(function (k) { draft[k] = patch[k]; });
    return {
      ready: true, mode: 'local', me: me, rows: rows, data: BM.store.derive(rows, key),
      drafts: { log: draft },
      ui: {
        tab: 'log',
        matchFilter: { level: '전체', region: '전체', discipline: '전체', gender: '전체', query: '' },
        matchTab: 'find', chatRoom: null, chatOther: '', chatOpen: false, chatDraft: '',
        coachTab: '', coachPlayer: null, composer: '', composerTopic: '자유',
        composerMeet: { when: '', place: '', cap: '' }, replyTo: null
      },
      analysis: null, queue: [], locks: {}, syncState: 'idle', syncError: null, lastSync: '',
      stats: { writes: 0, blocked: 0, failed: 0 }
    };
  }

  var P = {
    userKey: 'demo_chi', nick: '콕집사', level: 'B조', region: '경기', club: '나래울',
    availability: '주말', experience: '2~5년', discipline: '복식', gender: '남성',
    bio: '주말 저녁에 꾸준히 칩니다.', style: '공격형'
  };

  function adRow(at, tx) {
    return {
      id: U.uid(), type: '광고하트', createdAt: at || U.stamp(), userKey: 'demo_me',
      date: String(at || U.stamp()).slice(0, 10), likes: 1, text: tx ? 'tx:' + tx : ''
    };
  }

  /* =========================================================
   * 1. 플레어 백스핀 — 파츠 · 3D 모션 · 바탕화면 · 서버 가격표
   * ========================================================= */

  test('v1.149 모션: 플레어 백스핀(flare) — 2❤ 에픽 · 칩 순서는 기존 4종 뒤', function () {
    var it = RC.itemOf('motion', 'flare');
    ok(it, '모션 항목 있음');
    eq(it.name, '플레어 백스핀', '이름');
    eq(it.color, '#ff9ec4', '핑크');
    eq(it.heart, 2, '2❤');
    eq(it.rarity, 'epic', '에픽');
    eq(it.note, '뒤로 젖혔다 백핸드로 휘감는 스핀', '한 줄 설명');
    eq(RC.itemsOf('motion').length, 5, '모션 5종');
    eq(RC.MOTIONS.join(','), 'twist,showcase,flip,prismspin,flare', '기존 4종 그대로 + flare');
    eq(RC.priceOf('motion', 'flare'), 2, '가격 2❤');
    eq(RC.priceOf('motion', 'prismspin'), 7, '지난 최상위 모션 가격 그대로');
  });

  test('v1.149 모션: 칩·잠금 표시 — 열린 사람은 재생, 잠긴 사람은 가격/광고 안내', function () {
    var html = RC.motionChipsHtml(stateWith({}));
    includes(html, 'data-rk-motion="flare"', 'flare 칩');
    includes(html, '플레어 백스핀', '칩 이름');
    eq((html.match(/data-rk-motion=/g) || []).length, 5, '칩 5개');
    var st = stateWith({});
    st.me.theme.gear = { custom: RC.normalizeCustom({ body: 'power77', frame: 'onyx', unlocked: ['motion:flare'] }) };
    var open = RC.motionChipsHtml(st);
    includes(open, 'data-rk-open="1"', '열린 모션은 바로 재생');
    includes(RC.MOTION_EMOJI.flare, '🌸', '칩 이모지');
  });

  test('v1.149 모션: 시간·박자 — 1.95초 · 회전 3박자 + 마지막 착지(0.9)', function () {
    eq(RC.MOTION_MS.flare, 1950, '1.95초');
    var ev = RC.motionEvents('flare');
    eq(ev.length, 4, '한 방 4번');
    eq(ev[ev.length - 1].kind, 'land', '마지막은 착지');
    eq(RC.motionLandAt('flare'), 1755, '착지 1755ms(0.9)');
    eq(RC.motionSpins('flare').length, 3, '휘감는 회전 3박자');
    ok(BM.smashsound.motionLayers('flare', { landAt: RC.motionLandAt('flare'), spins: RC.motionSpins('flare') }).length > 4,
      '착지음·휘두름 소리 층');
    eq(BM.smashsound.motionLabel('flare'), '플레어 백스핀', '모션 소리 이름');
  });

  test('v1.149 모션: 자세 — 뒤로 젖혔다가 1.5바퀴 휘감고 정면(4π)에 안착', function () {
    var p0 = RC.motionPose('flare', 0);
    eq(p0.roll, 0, '시작은 정면');
    /* 테이크백 — 뒤로 젖히고 옆으로 틀어 백핸드 채비 */
    var back = RC.motionPose('flare', Math.round(1950 * 0.10));
    ok(back.roll < 0, '뒤로 감김(음수 roll)');
    ok(back.pitch < 0, '살짝 뒤로 젖힘');
    ok(back.yaw > 0.1, '옆으로 틀어 백핸드 채비');
    /* 스냅 — 0.3~0.5 구간에서 이미 반 바퀴 이상 돌아 있음(빠른 휘감기) */
    var mid = RC.motionPose('flare', Math.round(1950 * 0.5));
    ok(mid.roll > Math.PI, '중반에 이미 반 바퀴 이상');
    var snapEnd = RC.motionPose('flare', Math.round(1950 * 0.78));
    ok(snapEnd.roll > TAU * 1.2, '스냅 끝에서 1.5바퀴 근처');
    /* 끝 — 4π(정면) */
    var end = RC.motionPose('flare', 1949);
    near(end.roll, TAU * 2, 0.02, '정면(2바퀴 = 4π)');
    near(end.yaw, 0, 0.02, '옆으로 안 틀어짐');
    near(end.sq, 1, 0.02, '눌림 없이 서 있음');
    /* 처음→끝 총 회전 = 2바퀴 (1.5바퀴 휘감기 + 반 바퀴 정착) */
    near(end.roll - p0.roll, TAU * 2, 0.02, '총 두 바퀴');
    /* 순수 함수 — 같은 시각은 같은 자세 */
    var a = RC.motionPose('flare', 900), b = RC.motionPose('flare', 900);
    eq(JSON.stringify(a), JSON.stringify(b), '같은 입력 같은 자세');
  });

  test('v1.149 모션: 3D 쇼룸이 flare 를 받아들인다 — MOTIONS 검사 · 화면 밖으로 안 나가게', function () {
    if (!hasNode) return;
    var r3 = readRoot('js/racket3d.js');
    includes(r3, "if (!RC().MOTIONS || RC().MOTIONS.indexOf(k) < 0) return false;", 'MOTIONS 만 재생');
    includes(r3, "if (motionKind === 'flare') motionScale = 0.92;", '휘감을 때 살짝 줄여 헤드가 화면 밖으로 안 나감');
    includes(r3, 'RC().motionPose(motionKind, e)', '자세는 racketcustom.motionPose 하나로');
    includes(RC.motionChipsHtml(stateWith({})), 'data-rk-motion="flare"', '칩이 실제 화면에 나온다');
  });

  test('v1.149 모션: 바탕화면(APK v7)도 flare 를 따른다 — 2바퀴 · 1.95초 · 같은 자세', function () {
    if (!hasNode) return;
    includes(readRoot('js/wallpaper.js'), "var MOTIONS = ['twist', 'showcase', 'flip', 'prismspin', 'flare'];", '웹이 flare 를 전달');
    var cfg = readRoot('android-wallpaper/v14/WallpaperConfig.java');
    includes(cfg, '"flare".equals(s)', '앱이 flare 를 받아들임');
    var mo = readRoot('android-wallpaper/v14/WallpaperMotion.java');
    includes(mo, 'if ("flare".equals(m)) return 2f;', '두 바퀴');
    includes(mo, 'if ("flare".equals(m)) return 1.95f;', '1.95초');
    includes(mo, '} else if ("flare".equals(m)) {', '같은 자세 식');
    includes(mo, 'TAU * 1.5f + (float) Math.PI * fse', '1.5바퀴 + 반 바퀴 정착');
  });

  test('v1.149 SQL: heart-rpc-v1.154-all.sql — 앱 가격표 92품목과 1:1', function () {
    if (!hasNode) return;
    var sql = readRoot('supabase/heart-rpc-v1.196-all.sql');
    includes(sql, 'heart-rpc-v1.196-all.sql — bm-v1.196.0', '파일 머리');
    includes(sql, 'bm_racket_price', '가격표 함수');
    includes(sql, 'heart_balance', '잔액 함수 포함');
    includes(sql, 'grant execute on function public.heart_balance', '권한');
    excludes(sql, 'drop table', '표를 지우지 않는다');
    includes(sql, "when 'motion:flare'    then 2", 'flare 2❤');
    includes(sql, "when 'motion:prismspin' then 7", '지난 최상위 모션 그대로');
    includes(sql, "when 'charm:bolt_tag' then 2", '지난 참 그대로');
    eq((sql.match(/\$\$/g) || []).length % 2, 0, '$$ 짝이 맞는다');
    var m = sql.match(/create or replace function public\.bm_racket_price[\s\S]*?end;/);
    ok(m, 'bm_racket_price 본문');
    var db = {};
    (m[0].match(/when '([^']+)'\s+then (\d+)/g) || []).forEach(function (line) {
      var mm = line.match(/when '([^']+)'\s+then (\d+)/);
      db[mm[1]] = Number(mm[2]);
    });
    var app = {};
    Object.keys(RC.PARTS).forEach(function (slot) {
      (RC.PARTS[slot].items || []).forEach(function (it) { app[slot + ':' + it.id] = it.heart == null ? 0 : it.heart; });
    });
    Object.keys(RC.BODIES).forEach(function (id) { app['body:' + id] = RC.BODIES[id].heart == null ? 0 : RC.BODIES[id].heart; });
    eq(Object.keys(app).length, 100, '앱 96품목');
    Object.keys(app).forEach(function (key) { eq(db[key], app[key], key + ' 가격'); });
    Object.keys(db).forEach(function (key) { ok(app[key] != null, '서버에만 있는 품목 없음: ' + key); });
    /* 지난 파일은 그대로 — 되돌리기 쉽게 남겨 둡니다 */
    ok(readRoot('supabase/heart-rpc-v1.146-all.sql').indexOf('bm_racket_price') > 0, '지난 가격표 파일 유지');
  });

  /* =========================================================
   * 2. 일지 — 입력값 사전 검증 (Day 18)
   * ========================================================= */

  test('v1.149 일지 검증: 빈칸 — 아무것도 안 적으면 막고 무엇을 고를지 알려 준다', function () {
    var V = BM.views.log;
    var iss = V.logIssues(stateWith({}).drafts.log);
    eq(iss.blocking.length, 1, '한 가지');
    eq(iss.blocking[0].key, 'blank', '빈 일지');
    includes(iss.hint, '운동 시간·컨디션', '무엇이 필요한지');
    /* 하나만 골라도 통과 */
    eq(V.logIssues(stateWith({ cond: 6 }).drafts.log).blocking.length, 0, '컨디션만 있어도 통과');
    eq(V.logIssues(stateWith({ minutes: 60 }).drafts.log).blocking.length, 0, '시간만 있어도 통과');
  });

  test('v1.149 일지 검증: 운동 시간 0·음수·300분 초과는 막고 5~300분은 통과', function () {
    var V = BM.views.log;
    [0, -5, -60, 301, 900].forEach(function (v) {
      var iss = V.logIssues(stateWith({ minutes: v }).drafts.log);
      ok(iss.minutes, v + '분은 막힘');
      eq(iss.blocking[0].key, 'minutes', v + '분 사유');
    });
    includes(V.logIssues({ minutes: 0 }).minutes, '5분부터', '0분은 5분부터');
    includes(V.logIssues({ minutes: 301 }).minutes, '300분까지', '300분 초과');
    [5, 60, 300].forEach(function (v) {
      eq(V.logIssues(stateWith({ minutes: v }).drafts.log).blocking.length, 0, v + '분은 통과');
    });
  });

  test('v1.149 일지 검증: 오늘 이후 날짜는 막고 지난 날짜·오늘은 허용', function () {
    var V = BM.views.log;
    var tomorrow = U.ymd(U.addDays(new Date(), 1));
    var yesterday = U.ymd(U.addDays(new Date(), -1));
    var fut = V.logIssues({ date: tomorrow, minutes: 60 });
    eq(fut.blocking.length, 1, '내일은 막힘');
    eq(fut.blocking[0].key, 'date', '날짜 사유');
    includes(fut.date, '오늘 이후', '한 줄 안내');
    eq(V.logIssues({ date: U.ymd(), minutes: 60 }).blocking.length, 0, '오늘 통과');
    eq(V.logIssues({ date: yesterday, minutes: 60 }).blocking.length, 0, '지난 날짜(지난 일지) 통과');
  });

  test('v1.149 일지 검증: 메모 300자는 통과, 301자는 막는다(앞뒤 공백은 세지 않음)', function () {
    var V = BM.views.log;
    var ok300 = new Array(301).join('가');          /* 300자 */
    var bad301 = ok300 + '나';                      /* 301자 */
    eq(V.logIssues({ minutes: 60, note: ok300 }).blocking.length, 0, '300자 통과');
    eq(V.logIssues({ minutes: 60, note: '  ' + ok300 + '  ' }).blocking.length, 0, '앞뒤 공백 제외');
    var iss = V.logIssues({ minutes: 60, note: bad301 });
    eq(iss.blocking.length, 1, '301자 막힘');
    eq(iss.blocking[0].key, 'note', '메모 사유');
    includes(iss.note, '300자', '한 줄 안내');
  });

  test('v1.149 일지 화면: 저장 버튼이 잠기고 빠진 항목을 버튼 아래 한 줄로 적는다', function () {
    var blank = BM.views.log.render(stateWith({}));
    ok(/data-act="save-log" disabled aria-disabled="true"/.test(blank), '빈 일지는 저장 버튼 잠금');
    includes(blank, 'data-log-need', '버튼 아래 안내 칸');
    includes(blank, '운동 시간·컨디션', '무엇이 빠졌는지');
    includes(blank, 'data-field="date" max="' + U.ymd() + '"', '날짜 선택도 오늘까지만');

    var okHtml = BM.views.log.render(stateWith({ minutes: 60, cond: 6 }));
    ok(!/data-act="save-log"[^>]*disabled/.test(okHtml), '값이 있으면 바로 저장 가능');
    includes(okHtml, '비워 둔 항목은 저장하지 않아요', '평소 안내 그대로');

    var zero = BM.views.log.render(stateWith({ minutes: 0 }));
    includes(zero, 'data-log-bad="minutes"', '운동 시간 칸 아래 안내');
    includes(zero, '5분부터', '0분 안내 문구');
    ok(/data-act="save-log" disabled/.test(zero), '0분은 저장 잠금');

    var long = BM.views.log.render(stateWith({ minutes: 60, note: new Array(302).join('가') }));
    ok(/data-act="save-log" disabled/.test(long), '긴 메모도 저장 잠금');
    includes(long, 'data-note-count', '메모 글자 수 안내');
  });

  test('v1.149 일지 저장소: 화면을 거치지 않아도 같은 규칙으로 막는다(경계값 4종)', function () {
    return freshStore().then(function (store) {
      /* ① 빈칸 */
      eq(store.actions.saveLog().reason, 'blank', '빈칸');
      /* ② 0·음수·300분 초과 */
      store.actions.setDraft({ minutes: 0 });
      eq(store.actions.saveLog().reason, 'minutes', '0분');
      store.actions.setDraft({ minutes: -20 });
      eq(store.actions.saveLog().reason, 'minutes', '음수');
      store.actions.setDraft({ minutes: 301 });
      eq(store.actions.saveLog().reason, 'minutes', '300분 초과');
      /* ③ 오늘 이후 날짜 */
      store.actions.setDraft({ minutes: 60, date: U.ymd(U.addDays(new Date(), 1)) });
      eq(store.actions.saveLog().reason, 'date', '내일 날짜');
      /* ④ 너무 긴 메모 */
      store.actions.setDraft({ date: U.ymd(), note: new Array(302).join('가') });
      eq(store.actions.saveLog().reason, 'note', '301자 메모');
      /* 통과 — 저장되고 초안이 비워진다 */
      store.actions.setDraft({ note: '', minutes: 60 });
      var saved = store.actions.saveLog();
      ok(saved.ok, '정상 값은 저장');
      eq(store.state.drafts.log.minutes, null, '저장 뒤 빈 폼');
    });
  });

  /* =========================================================
   * 3. 1:1 매칭 — 한마디·매칭 카드 입력값 사전 검증
   * ========================================================= */

  test('v1.149 매칭 검증: 한마디 60자까지 — 61자는 한 줄 안내와 함께 보내기 잠금', function () {
    var V = BM.views.matching;
    eq(V.NOTE_MAX, 60, '한마디 60자');
    var s60 = new Array(61).join('가');
    var s61 = s60 + '나';
    eq(V.noteIssue(s60), '', '60자 통과');
    eq(V.noteIssue('  ' + s60 + '  '), '', '앞뒤 공백 제외');
    includes(V.noteIssue(s61), '60자', '61자 막힘');
    includes(V.noteCount(s61), '61', '지금 글자 수를 함께');
    eq(V.noteCount('안녕'), '2 / 60자', '글자 수 표시');
  });

  test('v1.149 매칭 검증: 매칭 카드 클럽 20자 · 소개 80자 — 넘으면 저장 잠금', function () {
    var V = BM.views.matching;
    eq(V.CLUB_MAX, 20, '클럽 20자');
    eq(V.BIO_MAX, 80, '소개 80자');
    eq(V.cardIssues({ club: new Array(21).join('가'), bio: '' }).blocking.length, 0, '클럽 20자 통과');
    includes(V.cardIssues({ club: new Array(22).join('가'), bio: '' }).hint, '클럽', '클럽 21자 막힘');
    eq(V.cardIssues({ club: '', bio: new Array(81).join('가') }).blocking.length, 0, '소개 80자 통과');
    includes(V.cardIssues({ club: '', bio: new Array(82).join('가') }).hint, '소개', '소개 81자 막힘');
    eq(V.cardIssues({ club: '', bio: '' }).blocking.length, 0, '빈칸(선택)은 그대로 통과');
  });

  test('v1.149 매칭 화면: 편지지·프로필 시트 — 60자가 넘으면 보내기 두 길 모두 잠근다', function () {
    var st = stateWith({ minutes: 60 });
    var V = BM.views.matching;
    var s61 = new Array(62).join('가');
    var long = V.letterComposeBody(st, P, s61);
    ok(/data-letter-send="[^"]*"[^>]* disabled/.test(long), '편지 보내기 잠금');
    ok(/data-letter-off="[^"]*"[^>]* disabled/.test(long), '편지지 없이 보내기도 잠금');
    includes(long, 'data-note-count', '글자 수 안내');
    var fine = V.letterComposeBody(st, P, '토요일 오전 어떠세요?');
    ok(!/data-letter-send="[^"]*"[^>]* disabled/.test(fine), '짧은 한마디는 보낼 수 있다');
    var prof = V.profileBody(st, P);
    includes(prof, 'data-note-count', '프로필 시트에도 글자 수');
    includes(prof, 'maxlength="60"', '한마디 입력 상한');
    ok(!/data-send-request="[^"]*"[^>]* disabled/.test(prof), '처음엔 보낼 수 있다');
  });

  test('v1.149 매칭 저장소: 60자가 넘는 한마디는 요청으로 나가지 않는다', function () {
    return freshStore().then(function (store) {
      var s61 = new Array(62).join('가');
      var res = store.actions.requestMatch('demo_chi', s61);
      eq(res.ok, false, '막힘');
      eq(res.reason, 'note', '사유는 note');
      var res60 = store.actions.requestMatch('demo_chi', new Array(61).join('가'));
      ok(res60.reason !== 'note', '60자는 이 규칙에 걸리지 않는다: ' + JSON.stringify(res60.reason));
    });
  });

  /* =========================================================
   * 4. openHeartSheet 회귀 — 쿨타임 · 5/5 소진 · 부스트 · txId
   * ========================================================= */

  test('v1.149 하트: 30초 쿨타임 — 남은 초를 1초 단위로 세고 그동안 광고 잠금', function () {
    var now = Date.now();
    var s = A.getStatus({ balance: 3, adLimit: 5, adUsedToday: 1, nextAdAt: now + 30000,
      adReward: 1, adCooldownSec: 30, canCheckIn: true, checkinReward: 1 }, now);
    eq(s.adRemaining, 4, '남은 4회');
    ok(s.nextAdInSec >= 29 && s.nextAdInSec <= 30, '남은 초: ' + s.nextAdInSec);
    eq(s.canWatchAd, false, '쿨타임 동안 못 봄');
    eq(A.adMeterText(s), '남은 4/5회 · 다음 광고까지 ' + s.nextAdInSec + '초', '시트 광고 줄');
    var after = A.getStatus({ balance: 3, adLimit: 5, adUsedToday: 1, nextAdAt: now + 30000,
      adReward: 1, adCooldownSec: 30 }, now + 31000);
    eq(after.nextAdInSec, 0, '지나면 0초');
    eq(after.canWatchAd, true, '지나면 바로 볼 수 있음');
    eq(A.adMeterText(after), '남은 4/5회 · 지금 바로 +1', '바로 받기 문구');
  });

  test('v1.149 하트: 오늘 5/5 소진 — 광고 잠금 + 출석·후기 좋아요·연속 보너스 대체 경로', function () {
    var s = A.getStatus({ balance: 1, adLimit: 5, adUsedToday: 5, adReward: 1,
      canCheckIn: false, checkedInToday: true, checkinReward: 1,
      checkinStreak: 5, streakBonus: { left: 2, amount: 2 },
      reviewLike: { today: 1, perDay: 3, gain: 1 } });
    eq(s.adRemaining, 0, '0회 남음');
    eq(s.canWatchAd, false, '광고 잠금');
    var rows = A.altEarnRows(s);
    eq(rows.length, 3, '세 줄');
    eq(rows[0].k, 'checkin', '출석');
    eq(rows[1].k, 'review', '후기 좋아요');
    eq(rows[2].k, 'streak', '연속 보너스');
    includes(rows[1].d, '1/3', '오늘 1/3개');
    var html = A.altEarnHtml(s);
    includes(html, '오늘 광고 5/5회를 다 봤어요', '제목');
    includes(html, '내일 0시', '내일 다시');
    excludes(html, '지인', '없는 길(지인 코드)은 적지 않는다');
    eq(A.altEarnText(s), '오늘 광고 5회를 다 봤어요 · 출석·후기 좋아요로 더 모아요', 'MY 카드 한 줄');
  });

  test('v1.149 하트: 영구 부스트(+1) — 출석·광고 적립이 +1, 시트 문구도 같은 값', function () {
    var rows = demoRows([{
      id: U.uid(), type: '꾸미기구매', createdAt: U.stamp(), userKey: 'demo_me', target: 'boost:heart'
    }]);
    var theme = { theme: 'th_night', boost: true };
    var st = D.heartStatus(D.index(rows), 'demo_me', Date.now(), theme);
    eq(st.adReward, 2, '광고 +2');
    eq(st.checkinReward, 2, '출석 +2');
    var s = A.getStatus({ balance: 1, adLimit: 5, adUsedToday: 0, adReward: st.adReward,
      checkinReward: st.checkinReward, canCheckIn: true, boost: { equipped: true, bonus: 1 } });
    includes(A.boostText(s), '영구 하트 부스트 적용 중(+1)', '부스트 한 줄');
    includes(A.adMeterText(s), '+2', '광고 줄 합계');
  });

  test('v1.149 하트: 같은 txId 는 두 번 적립되지 않고, 5회를 넘기면 limit', function () {
    return freshStore().then(function (store) {
      var first = store.actions.watchAd({ txId: 'tx-1149-a' });
      ok(first.ok, '첫 시청 적립');
      eq(first.gained, 2, '광고 1 + 첫 광고 보너스 1');
      var dup = store.actions.watchAd({ txId: 'tx-1149-a' });
      eq(dup.reason, 'duplicate', '같은 시청 건 두 번째는 막힘');
      /* 쿨타임이 지난 상태를 만들기 위해 잠금만 풀고 다시 — 30초가 남아 cooldown */
      store.state.locks['ad'] = 0;
      var cool = store.actions.watchAd({ txId: 'tx-1149-b' });
      eq(cool.reason, 'cooldown', '30초 안에는 못 봄');
      ok(cool.retryAfter > 0, '남은 초를 알려 준다: ' + cool.retryAfter);
    }).then(function () {
      /* 오늘 5회를 이미 본 상태 — limit */
      var five = [];
      for (var i = 0; i < 5; i++) five.push(adRow(U.stamp(), 'tx-five-' + i));
      return freshStore(five);
    }).then(function (store) {
      eq(store.state.data.hearts.adUsedToday, 5, '오늘 5회');
      store.state.locks = {};
      var res = store.actions.watchAd({ txId: 'tx-1149-six' });
      eq(res.reason, 'limit', '6번째는 한도');
      eq(res.remaining, 0, '남은 0회');
      eq(res.limit, 5, '하루 5회');
    });
  });

  test('v1.149 하트: openHeartSheet — 이어서 하기·MY 이동·출석·광고 길이 그대로', function () {
    if (!hasNode) return;
    var ads = readRoot('js/ads.js');
    includes(ads, "data-charge=\"continue\"", '이어서 하기 버튼');
    includes(ads, "if (kind === 'continue')", '이어서 하기 처리');
    includes(ads, "if (kind === 'checkin')", '출석 적립');
    includes(ads, "if (kind === 'ad' || kind === 'ad-fill')", '광고 적립');
    includes(ads, 'watchForHeart(ctx, { unit: \'heart_reward\', silent: true })', '광고는 한 길로');
    includes(ads, "else if (res && res.reason === 'cooldown')", '쿨타임 안내');
    includes(ads, "else if (res && res.reason === 'duplicate')", '중복 안내');
    includes(ads, "else if (res && (res.reason === 'limit'))", '한도 안내');
    includes(ads, 'opts.onContinue', '원래 하려던 일로 이어짐');
  });

  /* =========================================================
   * 5. 버전 · 보호
   * ========================================================= */

  test('v1.149 버전: sw · app · push · 3D rev · 스타일 캐시 · TWA · README · 테스트 목록', function () {
    if (!hasNode) return;
    includes(readRoot('sw.js'), "var VERSION = 'bm-v1.196.0'", 'sw 버전');
    includes(readRoot('app.js'), "version: 'v1.196.0'", 'app 버전');
    includes(readRoot('js/push.js'), "version: 'v1.196.0'", 'push 버전');
    includes(readRoot('js/racket3d.js'), "var REV = '1.196.0'", '3D rev');
    includes(readRoot('index.html'), 'styles.css?v=20261217-1', '스타일 캐시 키');
    var twa = JSON.parse(readRoot('twa-manifest.json'));
    eq(twa.appVersionName, '1.196.0', 'TWA 이름');
    eq(twa.appVersionCode, 192, 'TWA 코드(직전 142 + 1)');
    includes(readRoot('README.md'), 'bm-v1.168.0', 'README 이력');
    includes(readRoot('test/run.js'), 'test/v1149.test.js', '테스트 목록');
    includes(readRoot('js/wallpaper.js'), 'bm-v1.133.0', 'wallpaper.js 버전 표기(그대로)');
  });

  test('v1.149 보호: 새 코드·문구에 실존 선수 이름이 없다', function () {
    if (!hasNode) return;
    ['js/racketcustom.js', 'js/racket3d.js', 'js/views/log.js', 'js/views/matching.js',
      'js/ads.js', 'js/store.js', 'android-wallpaper/v14/WallpaperConfig.java',
      'android-wallpaper/v14/WallpaperMotion.java', 'supabase/heart-rpc-v1.196-all.sql'].forEach(function (f) {
      var src = readRoot(f);
      ['김원호', '안세영', '서승재'].forEach(function (n) { excludes(src, n, f + ' 에 ' + n + ' 없음'); });
    });
    /* 공개 저장소에 시트 ID·비밀키가 섞이지 않았다 */
    var sql = readRoot('supabase/heart-rpc-v1.196-all.sql');
    excludes(sql, 'service_role', '서비스 키 없음');
    excludes(sql, 'AIza', 'API 키 없음');
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
