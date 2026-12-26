/* ============================================================
 * test/ux1221-1800.test.js — 2026-12-21 18:00 동호인 사용성 점검 3건 (로컬 미리보기)
 *
 *   ① 1:1 채팅 대화방 상단 ✕ 채팅 닫기
 *      · 1:1 대화방(친구·매칭·코치)과 단체방 헤더 오른쪽에 ✕(채팅 닫기) 버튼이 있어
 *        '대화 목록 → 채팅 닫기' 두 번을 거치지 않고 바로 서랍을 닫습니다.
 *      · 지난 약속(12/10) 표시는 bm-v1.212.0에서 이미 '지난 약속 · 답을 받지 못한 채 지났어요'로
 *        정리됐는지 확인만 합니다(중복 수정 없음).
 *   ② 배드민턴 AI — 오늘 약점(수비 등) 카드 상단 정렬 · 시간 미입력 부하 문구
 *      · 오늘 고른 약점(예: 수비 → 스매시 수비 · 블로킹 & 리프트) 카드는 통증 유무와 상관없이
 *        '동작·드릴 점검' 맨 앞에 섭니다.
 *      · 최근 7일에 작은 기록(5분)이 있어도 오늘 운동 시간이 비면 '0.1배 · 적음'(0배) 대신
 *        '최근 7일 부하 · 시간 미입력'으로 안내합니다. 시간이 있으면 예전처럼 계산합니다.
 *   ③ 1:1 채팅 '같이 친 경기 어땠어요?' 노출 조건
 *      · 약속이 성사되지 않았거나(답 없는 약속 카드·시간 조정만 제안) 상대 답장이 없는 방에는
 *        평가 바를 기본으로 띄우지 않습니다. 상대가 말을 남기거나 약속이 좋아요로 성사되면 띄웁니다.
 *
 *   실행: node test/run.js
 * ============================================================ */
(function (root) {
  'use strict';
  var BM = root.BM;
  var U = BM.util, D = BM.domain, AI = BM.ai;
  var t = BM.test, test = t.test, eq = t.eq, ok = t.ok, includes = t.includes, excludes = t.excludes;
  var CHAT = BM.views.chat;

  var hasNode = false;
  try { hasNode = typeof require === 'function' && typeof root.__REPO_ROOT__ === 'string'; } catch (e) { hasNode = false; }
  function readRoot(file) {
    var fs = require('fs'), path = require('path');
    return fs.readFileSync(path.join(root.__REPO_ROOT__, file), 'utf8');
  }
  function plain(html) { return String(html).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' '); }
  function detailSummary(html) {
    var at = html.indexOf('data-fold="ai-detail"');
    if (at < 0) return '';
    var m = html.slice(at, at + 2400).match(/<small>([\s\S]*?)<\/small>/);
    return m ? plain(m[1]) : '';
  }
  var CARD_RE = /data-(pause|smash-point|landing|pushoff|serve-return|deception|backhand|split-step|lunge|interval|rotation|net-grip|drive-backhand|backhand-elbow|serve-third-shot|ankle-balance|drop-clear|knee-patellar|smash-defense|hip-groin)=/g;
  function cardOrder(html) {
    return (html.match(CARD_RE) || []).map(function (m) { return m.slice(5, -1); });
  }
  function cardCount(html) {
    return (html.match(/<div class="planbox mt8" data-(?:pause|smash-point|landing|pushoff|serve-return|deception|backhand|split-step|lunge|rotation|net-grip|drive-backhand|backhand-elbow|serve-third-shot|ankle-balance|drop-clear|knee-patellar|smash-defense|hip-groin|hamstring|serve-return-press|elbow-lateral|net-play-transition|wrist-tfcc|drop-shot-disguise|plantar-fascia|doubles-rotation|lumbar-core|gaze-anticipation)=/g) || []).length;
  }

  var TODAY = U.ymd();
  var ME = BM.seed.ME;

  /* ---------- AI 분석 도우미 ---------- */
  function rec(off, extra) {
    var date = U.ymd(U.addDays(new Date(), off));
    return Object.assign({
      id: 'r' + off, type: '기록', date: date, createdAt: date + ' 19:00:00',
      nick: '나래', level: 'C조', discipline: '복식', userKey: ME,
      cond: 6, intensity: 6, minutes: 60, done: [], weakness: [], pain: [], games: []
    }, extra || {});
  }
  function analyze(draft, opts) {
    var o = opts || {};
    var d = Object.assign({ date: TODAY, note: '', weakness: [], pain: [], done: [], games: [] }, draft || {});
    return AI.analyze({
      draft: d, records: o.records || [], level: o.level || 'C조',
      discipline: o.discipline || '복식', nick: '나래'
    });
  }
  function logState(an, draft, opts) {
    var o = opts || {};
    return {
      ready: true, mode: 'local',
      me: { key: ME, nick: '나래', level: o.level || 'C조', discipline: o.discipline || '복식', theme: { theme: 'th_def' } },
      rows: [],
      data: { records: o.records || [], idx: {}, hearts: { balance: 0 } },
      drafts: { log: Object.assign({ date: TODAY, cond: 6, intensity: 6, minutes: 60, done: [], pain: [], weakness: [], note: '' }, draft || {}) },
      ui: { tab: 'log' }, analysis: an, stats: {}
    };
  }
  /* 지난 30일 기록 — 여러 약점·통증이 반복돼 카드가 10장 넘게 서는 상황 */
  var HISTORY = [
    rec(-2, { weakness: ['헤어핀', '풋워크'], pain: ['무릎'] }),
    rec(-4, { weakness: ['드라이브', '서브'], pain: ['어깨'] }),
    rec(-6, { weakness: ['클리어', '리시브'], pain: ['팔꿈치'] }),
    rec(-8, { weakness: ['헤어핀', '수비'], pain: ['무릎'] }),
    rec(-10, { weakness: ['드라이브', '풋워크'], pain: ['어깨'] }),
    rec(-12, { weakness: ['클리어', '서브'], pain: ['팔꿈치'] }),
    rec(-14, { weakness: ['헤어핀', '풋워크', '드라이브'], pain: ['무릎'] }),
    rec(-16, { weakness: ['클리어', '리시브', '수비'], pain: ['허리'] }),
    rec(-18, { weakness: ['드라이브', '서브'], pain: ['어깨'] }),
    rec(-20, { weakness: ['헤어핀', '풋워크'], pain: ['무릎'] }),
    rec(-24, { weakness: ['스매시'], pain: ['발목'] }),
    rec(-26, { weakness: ['스매시'], pain: ['발목'] }),
    rec(-30, { weakness: ['스매시'], pain: ['아킬레스건'] })
  ];

  /* =========================================================
   * ① 1:1 채팅 — 대화방 헤더 ✕ 채팅 닫기
   * ========================================================= */

  function friendRoomState(extraMsgs) {
    var rows = [
      { type: '프로필', id: 'p1', userKey: ME, nick: '나래', level: 'C조', theme: { avatar: '🦋' }, createdAt: '2026-12-10 09:00:00' },
      { type: '프로필', id: 'p2', userKey: 'ux_bus', nick: '셔틀버스', level: 'C조', theme: { avatar: '🦊' }, createdAt: '2026-12-10 09:00:00' },
      { type: '친구수락', id: 'fr1', userKey: ME, target: 'ux_bus', createdAt: '2026-12-10 10:00:00' }
    ].concat(extraMsgs || []).map(function (e) { return D.toRow(e); });
    var idx = D.index(rows.map(D.fromRow));
    return {
      me: { key: ME, nick: '나래', level: 'C조', theme: { avatar: '🦋' } },
      data: { idx: idx, threads: D.chatRooms(idx, ME), rooms: [], matchProfiles: [], hearts: {} },
      ui: { chatRoom: 'fr1', chatOther: 'ux_bus', chatOpen: true }
    };
  }

  test('12-21 18시 채팅: 1:1 대화방 헤더에 ✕ 채팅 닫기 버튼이 있다(친구 방)', function () {
    var html = CHAT.roomHtml(friendRoomState([
      { type: '매칭채팅', id: 'c1', userKey: 'ux_bus', target: ME, team: 'fr1', text: '좋았어요', createdAt: '2026-12-10 11:00:00' }
    ]));
    eq((html.match(/data-dm-close/g) || []).length, 1, '헤더에 ✕ 닫기 버튼 하나');
    includes(html, 'aria-label="채팅 닫기"', '무슨 버튼인지 읽어 줌');
    includes(html, 'title="채팅 닫기"', '길게 누르기 도움말');
    includes(html, 'data-dm-back', '대화 목록으로 가는 길은 그대로');
    /* ✕ 는 헤더 오른쪽 끝(신고·차단 뒤)에 섭니다 */
    var head = html.slice(0, html.indexOf('</header>'));
    ok(head.indexOf('data-dm-safety') >= 0 && head.indexOf('data-dm-close') > head.indexOf('data-dm-safety'),
      '✕ 닫기는 헤더 오른쪽 끝');
  });

  test('12-21 18시 채팅: 단체방 헤더에도 ✕ 채팅 닫기가 있다', function () {
    var OWNER = { key: 'u_owner', nick: '모집왕', level: 'B조', discipline: '복식', theme: { theme: 'th_night' } };
    var rows = [
      D.toRow({ id: 'post-1', type: '소셜', createdAt: U.stamp(), date: U.ymd(), nick: '모집왕', text: '게스트 모집합니다',
        userKey: OWNER.key, plan: { topic: '게스트 모집', meet: { when: '12/24(수) 19:00', place: '나래울 배드민턴장', cap: '4' } } }),
      D.toRow({ id: 'g-app', type: '게스트신청', createdAt: U.stamp(), date: U.ymd(), nick: '신청자', userKey: 'u_guest', target: OWNER.key,
        team: 'post-1', payload: { kind: '신청', note: '같이 쳐요', nick: '신청자', level: 'C조', style: '' } }),
      D.toRow({ id: 'g-ok', type: '게스트신청', createdAt: U.stamp(), date: U.ymd(), nick: '모집왕', userKey: OWNER.key, target: 'u_guest',
        team: 'post-1', payload: { kind: '수락', note: '', nick: '모집왕', level: 'B조', style: '' } })
    ];
    var st = {
      ready: true, mode: 'local', me: { key: 'u_guest', nick: '신청자', level: 'C조', discipline: '복식', theme: { theme: 'th_night' } },
      rows: rows, data: BM.store.derive(rows, 'u_guest'),
      drafts: { log: {} }, ui: { tab: 'community', chatRoom: 'post-1', chatOther: '', chatDraft: '', chatOpen: true },
      queue: [], locks: {}, stats: { writes: 0, blocked: 0, failed: 0 }
    };
    var html = CHAT.roomHtml(st);
    includes(html, 'dmhead__who--group', '단체방 헤더');
    eq((html.match(/data-dm-close/g) || []).length, 1, '단체방 헤더에 ✕ 닫기 버튼 하나');
    includes(html, 'aria-label="채팅 닫기"', '무슨 버튼인지 읽어 줌');
    includes(html, 'data-vite-leave="post-1"', '나가기 버튼은 그대로');
  });

  test('12-21 18시 채팅: 코치 방에도 ✕ 채팅 닫기는 하나만 둔다', function () {
    var rows = [
      { type: '프로필', id: 'p1', userKey: ME, nick: '나래', level: 'C조', theme: { avatar: '🦋' }, createdAt: '2026-11-30 09:00:00' },
      { type: '프로필', id: 'p2', userKey: 'ux_coach', nick: '네트앞여우', level: 'A조', theme: { avatar: '🦉' }, createdAt: '2026-11-30 09:00:00' },
      { type: '코치신청', id: 'c1', userKey: 'ux_coach', nick: '네트앞여우', status: '승인', createdAt: '2026-11-30 09:30:00' }
    ].map(function (e) { return D.toRow(e); });
    var idx = D.index(rows.map(D.fromRow));
    var st = {
      me: { key: ME, nick: '나래', level: 'C조', theme: { avatar: '🦋' } },
      data: { idx: idx, threads: [], rooms: [], matchProfiles: [], hearts: {} },
      ui: { chatRoom: D.coachRoomId(ME, 'ux_coach'), chatOther: 'ux_coach', chatOpen: true }
    };
    var html = CHAT.roomHtml(st);
    eq((html.match(/data-dm-close/g) || []).length, 1, '코치 방에도 ✕ 하나');
    includes(html, 'aria-label="채팅 닫기"', '채팅 닫기 이름');
  });

  test('12-21 18시 채팅: 지난 약속은 bm-v1.212.0 그대로 지난 약속으로 보인다(중복 수정 없음)', function () {
    var past = U.ymd(U.addDays(new Date(), -11));
    var card = { type: '매칭채팅', id: 'c-appt', userKey: ME, target: 'ux_bus', team: 'fr1',
      text: D.apptText({ id: 'ap-1210', gym: '나래울', date: past, time: '19:00' }), createdAt: past + ' 06:04:00' };
    var html = CHAT.roomHtml(friendRoomState([card]));
    includes(html, 'aptcard--past', '지난 약속 카드');
    includes(html, '지난 약속', '지난 약속 표시');
    includes(html, '답을 받지 못한 채 지났어요', '내가 보낸 약속의 지난 안내');
    excludes(html, '답을 기다리는 중', '지난 약속은 답을 기다리는 중으로 남지 않음');
    excludes(html, 'data-apt-ok="ap-1210"', '지난 약속에는 좋아요 버튼 없음');
    excludes(html, 'data-apt-adjust="ap-1210"', '지난 약속에는 시간 조정 버튼 없음');
  });

  /* =========================================================
   * ② 배드민턴 AI — 오늘 약점 카드 상단 정렬 · 시간 미입력 부하 문구
   * ========================================================= */

  test('12-21 18시 AI: 수비 약점 날 스매시 수비 · 블로킹 & 리프트가 동작·드릴 맨 앞에 선다', function () {
    var draft = { cond: 5, intensity: null, minutes: null, weakness: ['수비'], pain: [], note: '', done: [] };
    var an = analyze(draft, { records: HISTORY });
    eq(an.smashDefense.level, 'weak', '스매시 수비 weak 단계');
    eq(JSON.stringify(an.todayWeak), JSON.stringify(['수비']), '오늘 약점은 수비');
    var html = BM.views.log.render(logState(an, draft, { records: HISTORY }));
    var order = cardOrder(html);
    eq(order[0], 'smash-defense', '첫 카드는 스매시 수비: ' + order.join(' > '));
    var detailAt = html.indexOf('data-fold="ai-detail"');
    var sdAt = html.indexOf('data-smash-defense=');
    ok(detailAt >= 0 && sdAt > detailAt, '자세히 보기 안');
    ok(html.indexOf('동작·드릴 점검 ') >= 0 && html.indexOf('동작·드릴 점검 ') < sdAt, '동작·드릴 소제목 바로 아래');
    includes(html, 'data-smash-defense="weak"', '약점 단계 속성');
    includes(html, '스매시 수비 · 블로킹', '카드 제목');
    var sum = detailSummary(html);
    includes(sum, '스매시 수비', '자세히 보기 요약 앞머리에 오늘 약점 카드');
    var m = sum.match(/동작·드릴 (\d+)/);
    ok(m, '제목에 동작·드릴 수: ' + sum);
    eq(Number(m[1]), cardCount(html), '제목 숫자 = 실제 카드 수');
    excludes(html, 'undefined', 'undefined 없음');
    excludes(html, 'NaN', 'NaN 없음');
  });

  test('12-21 18시 AI: 통증이 없는 날도 오늘 약점 카드가 앞으로 온다(드롭·헤어핀)', function () {
    ['드롭', '헤어핀'].forEach(function (w) {
      var draft = { cond: 7, intensity: 5, minutes: 60, weakness: [w], pain: [], note: '', done: [] };
      var an = analyze(draft, {});
      var html = BM.views.log.render(logState(an, draft, {}));
      var order = cardOrder(html);
      ok(order.length > 1, w + ' 카드 여러 장');
      ok(an.todayWeak.indexOf(w) >= 0, w + ' 오늘 약점 전달');
      includes(detailSummary(html), w === '드롭' ? '드롭·클리어 위장' : '네트 그립', w + ' 요약 앞머리에 오늘 약점 카드');
      ok(order[0] === (w === '드롭' ? 'drop-clear' : 'net-grip'), w + ' 첫 카드: ' + order.join(' > '));
    });
  });

  test('12-21 18시 AI: 오늘 약점이 없으면 카드 순서는 예전 그대로다', function () {
    var draft = { cond: 7, intensity: 5, minutes: 60, weakness: [], pain: [], note: '', done: [] };
    var an = analyze(draft, {});
    var html = BM.views.log.render(logState(an, draft, {}));
    var kpAt = html.indexOf('data-knee-patellar=');
    var sdAt = html.indexOf('data-smash-defense=');
    var hgAt = html.indexOf('data-hip-groin=');
    ok(kpAt >= 0 && sdAt > kpAt && hgAt > sdAt, '기본 순서: 무릎 슬개건 → 스매시 수비 → 고관절');
  });

  test('12-21 18시 부하: 최근 7일에 작은 기록이 있어도 오늘 운동 시간이 비면 시간 미입력으로 안내한다', function () {
    /* 라이브 점검 상태 — 12/16 5분(강도 미입력) 기록 하나 + 12/17 시간 없는 기록 + 지난 4주 기록 */
    var records = [
      rec(-5, { cond: 8, minutes: null, intensity: null, weakness: ['헤어핀'] }),
      rec(-6, { cond: 8, minutes: 5, intensity: null, weakness: ['스매시'] }),
      rec(-17, { minutes: 95, intensity: null }),
      rec(-24, { minutes: 120, intensity: null }),
      rec(-31, { minutes: 60, intensity: 5 })
    ];
    var draft = { cond: 5, intensity: null, minutes: null, weakness: ['수비'], pain: [], note: '', done: [] };
    var an = analyze(draft, { records: records });
    eq(an.load.zone, 'missing', '오늘 시간 미입력 → missing');
    eq(an.load.ratio, 0, '비율은 단정하지 않음');
    ok(an.load.tips.length === 0, '적음 조언 없음');
    var html = BM.views.log.render(logState(an, draft, { records: records }));
    var text = plain(html);
    includes(text, '부하 점검', '부하 점검 제목');
    includes(text, '최근 7일 부하 · 시간 미입력', '시간 미입력 표시');
    includes(text, '운동 시간(분)을 적으면', '운동 시간을 적으면 계산한다는 안내');
    excludes(text, '0배 · 적음', '0배 · 적음 없음');
    excludes(text, '0.1배 · 적음', '0.1배 · 적음 없음');
    excludes(text, '10% 이내로만 올리세요', '적음 조언 없음');
    excludes(text, '강도 조절', '부하를 계산하지 않았는데 강도 조절을 말하지 않음');
  });

  test('12-21 18시 부하: 오늘 운동 시간을 적으면 예전처럼 최근 7일 부하를 계산한다', function () {
    var records = [
      rec(-6, { minutes: 5, intensity: null }),
      rec(-17, { minutes: 60, intensity: 5 }),
      rec(-24, { minutes: 60, intensity: 5 }),
      rec(-31, { minutes: 60, intensity: 5 })
    ];
    var an = analyze({ cond: 6, intensity: 6, minutes: 60, weakness: ['수비'] }, { records: records });
    ok(an.load.zone && an.load.zone !== 'missing', '시간이 있으면 missing 아님: ' + an.load.zone);
    ok(an.load.ratio > 0, '비율 계산: ' + an.load.ratio);
    ok(an.load.tips.length >= 1, '구간 조언 있음');
    var an2 = analyze({ cond: 7, intensity: 5, minutes: 40, weakness: [], pain: [], note: '', done: [] }, { records: [] });
    eq(an2.load.zone, '', '4주 기록이 모자라면 예전처럼 부하 점검 없음');
  });

  /* =========================================================
   * ③ 1:1 채팅 '같이 친 경기 어땠어요?' 노출 조건
   * ========================================================= */

  test('12-21 18시 후기: 내 약속 카드·인사만 있고 상대 답장이 없으면 평가 바를 띄우지 않는다', function () {
    var past = U.ymd(U.addDays(new Date(), -1));
    var msgs = [
      { type: '매칭채팅', id: 'c-greet', userKey: ME, target: 'ux_bus', team: 'fr1', text: '오늘 저녁 7시에 나래울에서 한 게임 어떠세요?', createdAt: '2026-12-10 06:04:00' },
      { type: '매칭채팅', id: 'c-appt', userKey: ME, target: 'ux_bus', team: 'fr1',
        text: D.apptText({ id: 'ap-1200', gym: '나래울', date: past, time: '19:00' }), createdAt: '2026-12-10 06:04:30' }
    ];
    var html = CHAT.roomHtml(friendRoomState(msgs));
    excludes(html, 'data-manner', '상대 답장이 없으면 평가 바 없음');
    excludes(html, '같이 친 경기 어땠어요?', '평가 문구 없음');
    includes(html, 'data-apt-card="ap-1200"', '약속 카드는 그대로 보임');
  });

  test('12-21 18시 후기: 답 없는 약속(앞날·지난 약속 모두)이 남아 있으면 상대 말이 있어도 띄우지 않는다', function () {
    var future = U.ymd(U.addDays(new Date(), 2));
    var base = [
      { type: '매칭채팅', id: 'c-hello', userKey: 'ux_bus', target: ME, team: 'fr1', text: '안녕하세요! 반가워요', createdAt: '2026-12-10 09:30:00' }
    ];
    var withHello = CHAT.roomHtml(friendRoomState(base));
    includes(withHello, '같이 친 경기 어땠어요?', '상대가 인사하면 평가 바');
    var pending = base.concat([
      { type: '매칭채팅', id: 'c-appt', userKey: ME, target: 'ux_bus', team: 'fr1',
        text: D.apptText({ id: 'ap-fut', gym: '나래울', date: future, time: '19:00' }), createdAt: '2026-12-10 10:00:00' }
    ]);
    excludes(CHAT.roomHtml(friendRoomState(pending)), '같이 친 경기 어땠어요?', '답 없는 약속 카드가 있으면 평가 바 없음');
    var adjust = base.concat([
      { type: '매칭채팅', id: 'c-appt', userKey: ME, target: 'ux_bus', team: 'fr1',
        text: D.apptText({ id: 'ap-adj', gym: '나래울', date: future, time: '19:00' }), createdAt: '2026-12-10 10:00:00' },
      { type: '매칭채팅', id: 'c-adj', userKey: 'ux_bus', target: ME, team: 'fr1',
        text: D.apptReplyText('ap-adj', 'adjust'), createdAt: '2026-12-10 10:05:00' }
    ]);
    excludes(CHAT.roomHtml(friendRoomState(adjust)), '같이 친 경기 어땠어요?', '시간 조정 제안만 오간 약속도 성사 전 → 평가 바 없음');
  });

  test('12-21 18시 후기: 약속이 좋아요로 성사되면 상대 채팅이 없어도 평가 바가 뜬다', function () {
    var future = U.ymd(U.addDays(new Date(), 2));
    var msgs = [
      { type: '매칭채팅', id: 'c-appt', userKey: ME, target: 'ux_bus', team: 'fr1',
        text: D.apptText({ id: 'ap-ok', gym: '나래울', date: future, time: '19:00' }), createdAt: '2026-12-10 10:00:00' },
      { type: '매칭채팅', id: 'c-ok', userKey: 'ux_bus', target: ME, team: 'fr1',
        text: D.apptReplyText('ap-ok', 'ok'), createdAt: '2026-12-10 10:05:00' }
    ];
    var html = CHAT.roomHtml(friendRoomState(msgs));
    includes(html, 'data-manner', '약속 성사 → 평가 바');
    includes(html, '같이 친 경기 어땠어요?', '평가 문구');
    eq((html.match(/data-manner-tag=/g) || []).length, 4, '칩 4개');
  });

  test('12-21 18시 후기: 방이 열린 지 12시간이 지났다는 이유만으로는 띄우지 않는다', function () {
    var rows = [
      { type: '프로필', id: 'p1', userKey: ME, nick: '나래', level: 'C조', theme: { avatar: '🦋' }, createdAt: '2026-12-20 09:00:00' },
      { type: '프로필', id: 'p2', userKey: 'ux_net', nick: '네트앞여우', level: '선수부', theme: { avatar: '🦉' }, createdAt: '2026-12-20 09:00:00' },
      { type: '매칭신청', id: 'mr1', userKey: 'ux_net', target: ME, status: '수락', nick: '네트앞여우', createdAt: '2026-12-20 09:00:00', date: '2026-12-20', payload: { heartCost: 2 } }
    ].map(function (e) { return D.toRow(e); });
    var idx = D.index(rows.map(D.fromRow));
    var opened = '2026-12-20 09:00:00';
    var later = new Date(opened.replace(' ', 'T')).getTime() + 13 * 3600000;
    eq(D.mannerReady(idx, ME, 'ux_net', [], later), false, '상대 말이 없으면 13시간 뒤에도 안 뜬다');
    eq(D.mannerReady(idx, ME, 'ux_net', [{ userKey: 'ux_net', text: '안녕하세요' }], later), true, '상대가 말을 남기면 뜬다');
    eq(D.mannerReady(idx, ME, 'ux_net', [{ userKey: ME, text: '안녕하세요' }], later), false, '내 말만 있으면 안 뜬다');
  });

  /* =========================================================
   * 배선 · 보존
   * ========================================================= */

  test('12-21 18시 배선: 12-21 저녁 점검 시험이 실행 목록에 있다', function () {
    if (!hasNode) return;
    includes(readRoot('test/run.js'), 'test/ux1221-1800.test.js', '실행 목록');
    var chat = readRoot('js/views/chat.js');
    includes(chat, "data-dm-close aria-label=\"채팅 닫기\" title=\"채팅 닫기\"", '대화방 헤더 ✕ 닫기');
    var log = readRoot('js/views/log.js');
    includes(log, 'return whyTodayPain(c) || todayWeakCard(c);', '오늘 통증·약점 카드 모두 앞으로');
    var ai = readRoot('js/ai.js');
    includes(ai, 'var todayUntimed = todayHasLog && !todayLoad;', '오늘 시간 미입력 구분');
  });

  test('12-21 18시 안전: 새 문구에 실존 선수 이름·시트 ID가 없다', function () {
    if (!hasNode) return;
    var files = ['js/views/chat.js', 'js/domain.js', 'js/views/log.js', 'js/ai.js'];
    var names = ['김원호', '안세영', '서승재', '이용대'];
    files.forEach(function (f) {
      var src = readRoot(f);
      names.forEach(function (n) { excludes(src, n, f + ' 실존 선수 이름 없음'); });
      excludes(src, 'AIza', f + ' 구글 키 없음');
    });
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
