/* ============================================================
 * test/ux1229-1200.test.js — 2026-12-29 12:00 동호인 사용성 점검 3건 (로컬 미리보기)
 *
 *   ① MY › 프로필 꾸미기 — 성별·플레이 스타일 중복 노출 제거
 *      · 상단 '매칭 추천' 카드는 비어 있는 항목 이름과 [채우기] 바로가기만 두고,
 *        선택 칩은 아래 본문(data-sec)에 한 번만 그립니다.
 *      · [채우기]를 누르면 그 항목의 실제 칸으로 스크롤하고, 텍스트 칸(주 체육관)은
 *        입력칸에·선택 칩(성별·플레이 스타일 등)은 지금 고른 칩(없으면 첫 칩)에 초점을 둡니다.
 *      · 다 채우면 예전처럼 완료 한 줄로 바뀝니다.
 *
 *   ② MY › 하트 내역 — '하트 합치기' 용어 명확화
 *      · '하트합치기'는 지금 앱이 새로 만들지 않는 옛 기록 호환용 행(기존 데이터 호환).
 *      · 이전 기록에서 모아 둔 하트임을 알 수 있게
 *        '이전에 모은 하트 · 기존 기록 합산'으로 표시합니다.
 *
 *   ③ 1:1 채팅 — 지난 약속 카드에 [다시 잡기] 버튼
 *      · 지난 약속 카드 안에 [다시 잡기](data-apt-again) 버튼을 두고,
 *        누르면 기존 약속 시트가 체육관·시간은 그대로, 날짜는 지나지 않은 날로 열립니다.
 *      · 좋아요/시간 조정 같은 '답하기' 버튼(data-apt-ok · data-apt-adjust)은 여전히 없습니다.
 *
 *   실행: node test/run.js
 * ============================================================ */
(function (root) {
  'use strict';
  var BM = root.BM;
  var U = BM.util, D = BM.domain;
  var t = BM.test, test = t.test, eq = t.eq, ok = t.ok, includes = t.includes, excludes = t.excludes;
  var MY = BM.views.my, CH = BM.views.chat;

  var hasNode = false;
  try { hasNode = typeof require === 'function' && typeof root.__REPO_ROOT__ === 'string'; } catch (e) { hasNode = false; }
  function readRoot(file) {
    var fs = require('fs'), path = require('path');
    return fs.readFileSync(path.join(root.__REPO_ROOT__, file), 'utf8');
  }

  var ME = 'u_1229_me';
  var OTHER = 'u_1229_other';

  function myState() {
    var rows = BM.fixtures.demo();
    return {
      ready: true, mode: 'local',
      me: { key: BM.seed.ME, nick: '나래', level: 'C조', discipline: '복식', region: '경기', club: '나래울',
        theme: { theme: 'th_def', avatar: '🦋' } },
      rows: rows,
      data: BM.store.derive(rows, BM.seed.ME),
      prefs: { notify: true, letter: true },
      ui: { tab: 'my' },
      lastSync: '2026-12-29 09:00:00', activityAt: '2026-12-29 09:00:00',
      stats: { writes: 0 }, queue: [], locks: {}
    };
  }

  /* =========================================================
   * ① 프로필 꾸미기 — 성별·플레이 스타일 중복 노출 제거
   * ========================================================= */

  test('12-29 ① 꾸미기: 상단 카드에는 항목 이름과 [채우기]만 있고 선택 칩은 아래 본문에 한 번만 있다', function () {
    var st = myState();
    var draft = MY.decorateDraft(st);
    draft.level = 'C조'; draft.discipline = '복식'; draft.region = '경기'; draft.club = '나래울';
    draft.gender = '비공개'; draft.style = '';
    var html = MY.decorateBody(draft, st.me, st);

    includes(html, 'data-deco-fill', '상단 채우기 카드');
    var fillAt = html.indexOf('data-deco-fill');
    var stageAt = html.indexOf('decostudio__stage');
    ok(fillAt >= 0 && stageAt > fillAt, '미리보기보다 위');
    includes(html, '성별 · 플레이 스타일</b>을 채우면 매칭이 더 잘 맞춰져요', '비어 있는 항목 이름 안내');

    var top = html.slice(fillAt, stageAt);
    includes(top, 'data-fill="gender"', '상단 성별 줄');
    includes(top, 'data-fill="style"', '상단 플레이 스타일 줄');
    includes(top, 'data-fill-go="gender"', '성별은 아래 실제 칸으로 가는 [채우기]');
    includes(top, 'data-fill-go="style"', '플레이 스타일도 아래 실제 칸으로 가는 [채우기]');
    includes(top, 'aria-label="성별 입력 칸으로 이동"', '읽어 주는 이름');
    includes(top, '채우기', '[채우기] 글자');
    excludes(top, 'data-dfield=', '상단 카드에는 선택 칩이 없다');
    excludes(top, 'data-dval=', '상단 카드에 선택지가 중복되지 않는다');

    var body = html.slice(stageAt);
    eq((body.match(/data-dfield="gender"/g) || []).length, D.VOCAB.genders.length, '성별 선택 칩은 아래 본문 한 묶음(3개)만');
    eq((body.match(/data-dfield="style"/g) || []).length, D.VOCAB.styles.length, '플레이 스타일 선택 칩도 아래 본문 한 묶음(4개)만');
    includes(body, 'data-sec="gender"', '아래 성별 입력 칸');
    includes(body, 'data-sec="style"', '아래 플레이 스타일 입력 칸');
    includes(body, 'data-dval="비공개"', '지금 고른 값(비공개)이 아래 칸에 드러남');
    includes(top, '아래 칸에서 고르고', '아래 칸에서 고르라는 안내');
    includes(top, '저장</b>을 누르면 프로필과 매칭에 함께 적용돼요', '저장 안내 유지');
    excludes(html, '체육관 고르기', '예전 club 전용 버튼 문구는 [채우기]로 통일');
  });

  test('12-29 ① 꾸미기: 비어 있는 항목만 [채우기] 줄로 남고, 다 채우면 완료 한 줄로 바뀐다', function () {
    var st = myState();
    var draft = MY.decorateDraft(st);
    draft.level = 'C조'; draft.discipline = '복식'; draft.region = '경기'; draft.club = '나래울';
    draft.gender = '여성'; draft.style = '';
    var half = MY.decorateBody(draft, st.me, st);
    includes(half, 'data-fill-go="style"', '남은 항목 [채우기]');
    excludes(half, 'data-fill="gender"', '이미 고른 성별 줄은 없다');
    excludes(half, 'data-fill-go="gender"', '성별 [채우기]도 없다');
    excludes(half, 'data-fill="level"', '이미 있는 실력 줄은 없다');

    draft.gender = '여성'; draft.style = '공격형';
    var all = MY.decorateBody(draft, st.me, st);
    includes(all, 'decofill__done', '완료 한 줄');
    includes(all, '매칭 추천 항목을 모두 채웠어요', '완료 문구');
    excludes(all, 'data-fill-go=', '채우기 버튼 없음');
  });

  test('12-29 ① 꾸미기: [채우기]는 아래 실제 칸으로 스크롤하고 선택 칩에 초점을 둔다', function () {
    if (!hasNode) return;
    var src = readRoot('js/views/my.js');
    includes(src, "ev.target.closest('[data-fill-go]')", '[채우기] 클릭 처리');
    includes(src, "node.querySelector('[data-sec=\"' + goKey + '\"]')", '그 항목의 실제 입력 칸 찾기');
    includes(src, "scrollIntoView({ block: 'center', behavior: 'smooth' })", '실제 칸으로 스크롤');
    includes(src, "[data-dgroup=\"' + goKey + '\"] .chip[aria-pressed=\"true\"]'", '지금 고른 칩에 초점');
    includes(src, 'goFocus.focus({ preventScroll: true })', '스크롤을 되돌리지 않고 초점');
    includes(src, 'decofill__go', '[채우기] 버튼 클래스');
    /* [채우기]를 그려 내는 함수 안에는 선택 칩(decoChips)을 더 이상 그리지 않는다 */
    var fnAt = src.indexOf('function decoFillBody');
    var fnEnd = src.indexOf('function syncDecoChips', fnAt);
    ok(fnAt >= 0 && fnEnd > fnAt, 'decoFillBody 경계');
    var fn = src.slice(fnAt, fnEnd);
    excludes(fn, 'decoChips(', '[채우기] 카드 안에서는 선택 칩을 그리지 않는다');
    excludes(fn, 'data-dfield=', '[채우기] 카드 안에 선택 칩 속성이 없다');
  });

  /* =========================================================
   * ② 하트 내역 — '하트 합치기' 용어 명확화
   * ========================================================= */

  test('12-29 ② 하트 내역: 옛 하트합치기 행은 "이전에 모은 하트 · 기존 기록 합산"으로 읽힌다', function () {
    var rows = BM.fixtures.demo();
    var idx = D.index(rows.map(D.fromRow));
    var ledger = D.heartLedger(idx, BM.seed.ME);
    var merge = ledger.history.filter(function (h) { return h.kind === 'merge'; })[0];
    ok(merge, '데모 원장에 옛 하트합치기 행이 있다');
    eq(merge.label, '이전에 모은 하트', '하트 내역 이름');
    eq(merge.note, '기존 기록 합산', '짧은 설명');
    eq(merge.delta, 1, '적립 수는 그대로(+1)');
    excludes(merge.label, '하트 합치기', '모호한 "하트 합치기" 표기 제거');

    /* 실제 MY 하트 카드에도 그대로 읽힌다 */
    var st = myState();
    var hearts = st.data.hearts;
    var onlyMerge = Object.assign({}, hearts, { history: [merge] });
    var card = MY.heartCard(onlyMerge);
    includes(card, '이전에 모은 하트 · 기존 기록 합산', '화면 문구');
    excludes(card, '하트 합치기', '예전 문구 없음');
  });

  test('12-29 ② 하트 내역: 하트합치기 행은 새로 만들지 않고 원장 계산(잔액)은 그대로다', function () {
    if (!hasNode) return;
    var src = readRoot('js/domain.js');
    includes(src, "add('merge', '이전에 모은 하트', h.likes || 1, h, '기존 기록 합산')", '원장 라벨 한 곳');
    excludes(src, "add('merge', '하트 합치기'", '예전 라벨 없음');
    /* 다른 코드가 '하트합치기' 행을 새로 쓰지 않는다(읽기만) — store/views 에 생성 코드 없음 */
    ['js/store.js', 'js/views/my.js', 'js/views/matching.js'].forEach(function (f) {
      var s = readRoot(f);
      excludes(s, "type: '하트합치기'", f + ' 에서 하트합치기 행을 만들지 않는다');
      excludes(s, '"하트합치기"', f + ' 에서 하트합치기 행을 만들지 않는다');
    });
  });

  /* =========================================================
   * ③ 1:1 채팅 — 지난 약속 카드 [다시 잡기]
   * ========================================================= */

  function apptRows(messages) {
    var past = U.ymd(U.addDays(new Date(), -11));
    var rows = [
      D.toRow({ id: 'p_me_1229', type: '프로필', createdAt: past + ' 09:00:00', date: past, nick: '조환비', userKey: ME,
        level: 'C조', discipline: '복식', club: '나래울 배드민턴장', theme: { theme: 'th_def', avatar: '🦋' } }),
      D.toRow({ id: 'p_other_1229', type: '프로필', createdAt: past + ' 09:00:00', date: past, nick: '셔틀버스', userKey: OTHER,
        level: 'C조', discipline: '복식', club: '나래울 배드민턴장', theme: { theme: 'th_def', avatar: '🏸' } }),
      D.toRow({ id: 'mp_other_1229', type: '매칭프로필', createdAt: past + ' 09:00:00', date: past, nick: '셔틀버스', userKey: OTHER,
        payload: { region: '경기', level: 'C조', discipline: '복식', club: '나래울 배드민턴장', gender: '남성' } }),
      D.toRow({ id: 'mm_1229', type: '매칭신청', createdAt: past + ' 09:00:00', date: past, nick: '조환비', userKey: ME, target: OTHER,
        status: '수락', payload: { heartCost: 2, payOn: 'accept', charged: 0 } }),
      D.toRow({ id: 'msg_1229', type: '매칭채팅', createdAt: past + ' 10:00:00', date: past, nick: '조환비', userKey: ME, target: OTHER,
        team: 'r1229', text: D.apptText({ id: 'ap-1210', gym: '나래울 배드민턴장', date: past, time: '19:00', note: '첫 게임은 같이 워밍업해요' }) })
    ];
    var idx = D.index(rows.map(D.fromRow));
    var st = {
      ready: true, mode: 'local', rows: rows,
      me: { key: ME, nick: '조환비', level: 'C조', discipline: '복식', club: '나래울 배드민턴장', theme: { theme: 'th_def', avatar: '🦋' } },
      data: { idx: idx, threads: [{ roomId: 'r1229', other: OTHER, kind: 'match', messages: messages, last: messages[messages.length - 1], unread: 0 }],
        matchProfiles: [], hearts: {} },
      drafts: { log: {} }, prefs: {}, queue: [], locks: {}, stats: { writes: 0, blocked: 0, failed: 0 },
      ui: { tab: 'matching', chatRoom: 'r1229', chatOther: OTHER, chatOpen: true, chatDraft: '' }
    };
    return st;
  }

  function pastMsgs() {
    var past = U.ymd(U.addDays(new Date(), -11));
    return [D.fromRow(D.toRow({ id: 'msg_1229', type: '매칭채팅', createdAt: past + ' 10:00:00', date: past, nick: '조환비', userKey: ME, target: OTHER,
      team: 'r1229', text: D.apptText({ id: 'ap-1210', gym: '나래울 배드민턴장', date: past, time: '19:00', note: '첫 게임은 같이 워밍업해요' }) }))];
  }

  test('12-29 ③ 채팅: 지난 약속 카드 안에 [다시 잡기] 버튼이 생기고 좋아요/시간 조정은 없다', function () {
    var st = apptRows(pastMsgs());
    var html = CH.roomHtml(st);
    includes(html, 'aptcard--past', '지난 약속 카드');
    includes(html, '🕘 지난 약속', '지난 약속 표시 그대로');
    includes(html, '답을 받지 못한 채 지났어요', '안내 그대로');
    includes(html, 'data-apt-again="ap-1210"', '지난 약속 카드의 [다시 잡기]');
    includes(html, 'aptcard__acts--past', '지난 약속 아래 버튼 줄');
    includes(html, 'aria-label="지난 약속 다시 잡기"', '읽어 주는 이름');
    includes(html, 'data-apt-gym="나래울 배드민턴장"', '다시 잡을 체육관을 들고 있다');
    includes(html, 'data-apt-time="19:00"', '다시 잡을 시간을 들고 있다');
    var card = html.slice(html.indexOf('data-apt-card="ap-1210"'), html.indexOf('</div></div>', html.indexOf('data-apt-card="ap-1210"')));
    includes(card, '다시 잡기', '보이는 버튼 이름');
    excludes(html, 'data-apt-ok="ap-1210"', '좋아요 버튼 없음(그대로)');
    excludes(html, 'data-apt-adjust="ap-1210"', '시간 조정 버튼 없음(그대로)');
    excludes(html, 'data-apt-again="ap-past"', '다른 약속 카드와 섞이지 않는다');
  });

  test('12-29 ③ 채팅: 상대가 보낸 지난 약속에도 [다시 잡기]가 있고, 앞날 약속에는 붙지 않는다', function () {
    var past = U.ymd(U.addDays(new Date(), -3));
    var future = U.ymd(U.addDays(new Date(), 4));
    var pastAp = { id: 'ap-their-past', gym: '나래울 배드민턴장', date: past, time: '20:00', note: '' };
    var theirPast = CH.apptCardHtml({ userKey: OTHER }, pastAp, false, { __me: ME }, OTHER);
    includes(theirPast, 'data-apt-again="ap-their-past"', '상대가 보낸 지난 약속에도 [다시 잡기]');
    includes(theirPast, '답을 보낼 수 없어요', '상대 카드 지난 안내 그대로');
    includes(theirPast, 'data-apt-time="20:00"', '그 약속의 시간');
    excludes(theirPast, 'data-apt-adjust="ap-their-past"', '시간 조정 버튼 없음');

    var futAp = { id: 'ap-future', gym: '나래울 배드민턴장', date: future, time: '19:00', note: '' };
    var futureHtml = CH.apptCardHtml({ userKey: ME }, futAp, true, { __me: ME }, OTHER);
    excludes(futureHtml, 'data-apt-again="ap-future"', '앞날 약속에는 [다시 잡기] 없음');
    includes(futureHtml, '답을 기다리는 중', '앞날 내 약속 상태 그대로');
  });

  test('12-29 ③ 채팅: [다시 잡기]를 누르면 지난 날짜는 빼고 체육관·시간만 담아 지나지 않은 날짜로 약속 시트를 연다', function () {
    var st = apptRows(pastMsgs());
    var def = CH.apptDefaults(st, OTHER);
    eq(D.apptPast(def), false, '기본값은 지나지 않은 날짜');
    eq(def.time, '19:00', '지난 약속의 시간을 그대로 담는다');
    eq(def.gym, '나래울 배드민턴장', '지난 약속의 체육관을 그대로 담는다');

    if (!hasNode) return;
    var src = readRoot('js/views/chat.js');
    includes(src, "ev.target.closest('[data-apt-again]')", '[다시 잡기] 클릭 처리');
    includes(src, "openApptSheet(ctx, againOther, {", '기존 약속 시트 열기');
    includes(src, 'rebook: true', '다시 잡기 표시');
    includes(src, "date: (prefill && prefill.date) || d.date", '날짜를 비우면 지나지 않은 기본 날짜');
    includes(src, '지난 약속의 체육관·시간을 담았어요. 새 날짜를 골라 다시 보내요.', '시트 안내');
    /* 다시 잡기는 지난 날짜를 넘기지 않는다 */
    var fnAt = src.indexOf("ev.target.closest('[data-apt-again]')");
    var fnEnd = src.indexOf('return;', fnAt);
    var fn = src.slice(fnAt, fnEnd);
    excludes(fn, 'data-apt-date', '지난 날짜를 시트 기본값으로 넘기지 않는다');
    excludes(fn, 'date:', '날짜를 직접 넘기지 않는다');
  });

  test('12-29 스타일: [채우기] 바로가기·지난 약속 [다시 잡기] 줄 CSS가 있다', function () {
    if (!hasNode) return;
    var css = readRoot('styles.css');
    includes(css, '.decofill__go', '채우기 바로가기');
    includes(css, '.decofill__go .chip__ic', '채우기 화살표 아이콘');
    includes(css, '.aptcard__acts--past', '지난 약속 버튼 줄');
  });
})(typeof globalThis !== 'undefined' ? globalThis : this);
