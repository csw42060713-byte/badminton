/* ============================================================
 * views/chat.js — 상단 오른쪽 1:1 채팅(DM)
 *
 *  · 채팅 목록: 받은 친구 요청(수락/거절) + 대화 목록(친구·매칭 상대)
 *  · 대화방: 상대 프로필 · 말풍선(내 것 오른쪽 / 상대 왼쪽) · 입력창
 *  · 친구이거나 1:1 매칭이 성사된 상대와만 대화할 수 있습니다.
 * ============================================================ */
(function (root) {
  'use strict';
  var BM = root.BM = root.BM || {};
  var U = BM.util, D = BM.domain, UI = BM.ui;
  BM.views = BM.views || {};

  function hhmm(ts) {
    return D.chatTime(ts);
  }

  function findThread(state, roomId) {
    return (state.data.threads || []).filter(function (t) { return String(t.roomId) === String(roomId); })[0] || null;
  }

  /* 체험(둘러보기) 모드인지 — 체험 모드의 코치 방은 실제 코치에게 가지 않습니다 (bm-v1.163.0) */
  function guestNow() {
    var s = null;
    try { s = (BM.auth && BM.auth.session) ? BM.auth.session() : null; } catch (e) { s = null; }
    return !s || s.kind === 'guest';
  }

  /* 대화 목록에 있으면 그대로, 아직 목록에 없으면(막 들어온 방) 글에서 바로 그립니다 */
  function groupThreadOf(state, roomId) {
    var hit = (state.data.threads || []).filter(function (t) {
      return t.kind === 'group' && String(t.roomId) === String(roomId);
    })[0];
    if (hit) return hit;
    if (!roomId) return null;
    return D.groupThreadById(state.data.idx, (state.me && state.me.key) || '', roomId);
  }

  function postOf(state, postId) {
    return (state.data.posts || []).filter(function (p) { return String(p.id) === String(postId); })[0] || null;
  }

  /* 단체방 안에서 열어 둔 확인 바(나가기·모집 종료) — 화면을 다시 그려도 남게 여기에 둡니다 */
  var roomConfirm = { roomId: '', kind: '' };
  /* 대화 목록에서 여는 삭제 확인 (bm-v1.48.0) — 창(confirm) 대신 목록 안에서 한 번 더 묻습니다 */
  var listConfirm = { roomId: '' };
  /* 이번에 단체방으로 그려 본 방 — 방장이 지운 방을 알아보는 데 씁니다 */
  var seenGroup = {};

  /* 급수는 이름 옆 배지로, 이 줄에는 플레이 스타일만 (같은 말이 두 번 보이지 않게) */
  function metaLine(it, p) {
    return String(it.style || p.style || '').trim();
  }

  /* 받은 게스트 신청 — 글쓴이에게 오는 편지지(kind: 'guest')
   * 닉네임·급수·플레이스타일·한마디와 함께 그 자리에서 수락/거절합니다. */
  function guestLetter(g, state) {
    var p = UI.person(state, g.userKey);
    var post = g.post || null;
    var line = post ? D.groupNote(post) : '';
    var meta = metaLine(g, p);
    return '<article class="letter letter--compact letter--guest" data-guest-letter="' + U.esc(g.id) + '"' +
      ' data-from="' + U.esc(g.userKey) + '">' +
      '<div class="letter__top">' +
      '<span class="letter__av">' + UI.avatar(p, 44) + '</span>' +
      '<div class="letter__who"><div class="letter__name">' + U.esc(g.nick || p.nick || '회원') +
      (g.level || p.level ? '<span class="pill pill--grade">' + U.esc(g.level || p.level) + '</span>' : '') +
      '</div><p class="letter__meta">' + U.esc(meta || '플레이 스타일 미입력') + '</p></div>' +
      '<span class="letter__stamp letter__stamp--guest">게스트 신청</span></div>' +
      (g.note
        ? '<p class="letter__note">' + U.esc(g.note) + '</p>'
        : '<p class="letter__note letter__note--empty">한마디 없이 신청했어요.</p>') +
      '<p class="letter__post">' + UI.icon('bolt') + U.esc(U.truncate(line || '게스트 모집 글', 46)) + '</p>' +
      '<div class="letter__acts">' +
      '<button type="button" class="btn btn--ghost btn--sm" data-guest-reject="' + U.esc(g.id) + '">거절</button>' +
      '<button type="button" class="btn btn--primary btn--sm" data-guest-accept="' + U.esc(g.id) + '">수락</button>' +
      '</div></article>';
  }

  function guestLetters(state) {
    var list = D.guestInbox(state.data.idx, (state.me && state.me.key) || '');
    if (!list.length) return '';
    return '<section class="dmsec">' +
      '<h3 class="dmsec__t">' + U.esc(D.GUEST.inboxTitle) + ' <span class="badge">' + list.length + '</span></h3>' +
      '<div class="dmletters">' + list.map(function (g) { return guestLetter(g, state); }).join('') + '</div></section>';
  }

  function kindPill(kind) {
    if (kind === 'friend') return '<span class="pill pill--friend">친구</span>';
    if (kind === 'match') return '<span class="pill pill--ghost">매칭</span>';
    if (kind === 'coach') return '<span class="pill pill--ok">코치</span>';
    if (kind === 'group') return '<span class="pill pill--ok dmroom__group">단체</span>';
    return '';
  }

  /* ---------- 목록 ---------- */
  function requestCard(r, state) {
    var p = UI.person(state, r.key);
    return '<li class="dmreq" data-request="' + U.esc(r.id) + '">' +
      UI.avatar(p, 44) +
      '<div class="dmreq__mid"><strong>' + U.esc(r.nick || p.nick) + '</strong>' +
      '<p>친구 요청 · ' + U.timeAgo(r.at) + '</p></div>' +
      '<div class="dmreq__act">' +
      '<button class="btn btn--ghost btn--sm" data-req-reject="' + U.esc(r.id) + '">거절</button>' +
      '<button class="btn btn--primary btn--sm" data-req-accept="' + U.esc(r.id) + '">수락</button>' +
      '</div></li>';
  }

  function threadRow(t, state) {
    var me = (state.me && state.me.key) || '';
    var isGroup = t.kind === 'group';
    var p = isGroup ? null : UI.person(state, t.other);
    var pres = isGroup ? null : D.chatPresenceOf(state.data.idx, t.other, t.messages, me);
    var gpost = isGroup ? postOf(state, t.postId || t.roomId) : null;
    /* 내가 만든 단체방(모집 글 글쓴이)만 목록에서 바로 지울 수 있습니다 (bm-v1.48.0) */
    var mineGroup = !!(isGroup && gpost && String(gpost.userKey || '') === String(me));
    var confirming = mineGroup && String(listConfirm.roomId) === String(t.roomId);
    /* 2026-12-27 18:00 점검 ① — 일시가 지난 모집의 단체방은 '종료' 배지·무채색 톤으로 구분하고,
     *  대화가 없을 때 '대화를 시작해 보세요' 대신 종료된 모집 방임을 알립니다. */
    var endedGroup = !!(isGroup && t.ended);
    /* 2026-12-27 18:00 점검 ② — 코치·멘토와 매칭 방으로 열렸더라도 일지 피드백 대화면 '코치' 배지 */
    var coachThread = !isGroup && D.isCoachThread(state.data.idx, t, me);
    var preview = t.last
      ? (t.last.userKey === me ? '나: ' : (isGroup ? (t.last.nick || '') + ': ' : '')) + D.chatTextPreview(t.last.text)
      : (endedGroup ? '종료된 모집 방이에요' : '대화를 시작해 보세요');
    return '<li class="dmroom' + (isGroup ? ' dmroom--group' : '') + (endedGroup ? ' dmroom--ended' : '') + (t.unread ? ' is-new' : '') + '" data-thread="' + U.esc(t.roomId) + '" data-other="' + U.esc(t.other) + '"' +
      (endedGroup ? ' title="종료된 모집 방이에요 · 대화 내역만 볼 수 있어요"' : '') +
      (t.unread ? ' aria-label="' + U.esc((isGroup ? (t.title || D.MEET.roomLabel) : (p.nick || '회원')) + ' · 새 메시지 ' + t.unread + '개') + '"' : '') + '>' +
      (isGroup
        ? '<span class="dmgroupav" aria-hidden="true">' + UI.icon('users') + '</span>'
        : UI.avatar(p, 48)) +
      '<div class="dmroom__mid">' +
      '<div class="dmroom__top">' +
      (t.unread ? '<i class="room__dot" aria-hidden="true"></i>' : '') +
      '<strong>' + U.esc(isGroup ? (t.title || D.MEET.roomLabel) : (p.nick || '회원')) + '</strong>' +
      (isGroup ? '<span class="dmroom__n">' + (t.memberCount || 0) + '명</span>' : '') +
      (!isGroup && p.level ? '<span class="pill pill--grade">' + U.esc(p.level) + '</span>' : '') +
      kindPill(coachThread ? 'coach' : t.kind) +
      (endedGroup ? '<span class="pill pill--ended chatend" title="일시가 지난 모집의 단체방이에요">' + U.esc(D.MEET.endedLabel) + '</span>' : '') +
      /* 2026-12-24 18:00 점검 — 7일(OLD_DAYS)을 넘긴 대화는 매칭과 같은 '휴식 중' 배지를 이름 옆에 답니다.
       * 아래 줄에 글자로 두면 오른쪽 날짜(12/10)와 같은 말을 두 번 하는 꼴이라 그 줄은 걐습니다. */
      (pres && pres.rest ? '<span class="pill pill--rest" title="' + U.esc(pres.at || '') + '">' + U.esc(pres.label) + '</span>' : '') +
      '</div>' +
      '<p class="' + (t.unread ? 'is-unread' : '') + '">' + U.esc(U.truncate(preview, 42)) + '</p>' +
      (pres && !pres.rest ? UI.presence(pres, { cls: 'presence--row' }) : '') +
      (confirming
        ? '<div class="dmroom__delbar" data-roomdel-bar>' +
          '<p class="dmroom__delbar-t">단체방을 삭제할까요? <b>모집 글도 함께</b> 내려가고 되돌릴 수 없어요.</p>' +
          '<div class="row gap8">' +
          '<button type="button" class="btn btn--ghost btn--sm grow" data-roomdel-no>' + U.esc(D.MEET.deleteNoLabel) + '</button>' +
          '<button type="button" class="btn btn--danger btn--sm grow" data-roomdel-yes="' + U.esc(t.roomId) + '">' +
          UI.icon('trash') + U.esc(D.MEET.deleteLabel) + '</button>' +
          '</div></div>'
        : '') +
      '</div>' +
      '<div class="dmroom__right">' +
      (t.at ? '<time>' + U.esc(D.chatListTime(t.at)) + '</time>' : '') +
      (t.unread ? '<span class="badge">' + (t.unread > 9 ? '9+' : t.unread) + '</span>' : '') +
      (mineGroup && !confirming
        ? '<button type="button" class="dmroom__del" data-room-del="' + U.esc(t.roomId) + '"' +
          ' aria-label="' + U.esc(D.MEET.deleteLabel) + '" title="' + U.esc(D.MEET.deleteLabel) + '">' + UI.icon('trash') + '</button>'
        : '') +
      '</div></li>';
  }

  /* 받은 1:1 매칭 요청 — 1:1 매칭 → 받은 요청과 같은 요청입니다.
   *  · bm-v1.126.0 — 12-02 06:00 점검: 매칭 화면 '받은 요청'에 있는 편지지가 이 서랍에도
   *    똑같이 떠서 같은 요청이 두 군데 겹쳐 보였습니다. 서랍은 '진행 중인 대화 · 친구'에 집중하고
   *    받은 매칭 요청은 한 줄 바로가기만 두어, 수락·거절은 매칭 화면 한 곳에서 하게 합니다.
   *    (편지지 카드 자체는 매칭 화면의 '받은 요청'과 앱에 들어올 때 날아오는 편지지가 그대로 맡습니다.) */
  function matchShortcut(state) {
    var me = (state.me && state.me.key) || '';
    var list = (state.data.requests || []).filter(function (r) {
      return r.target === me && r.status === '대기';
    });
    if (!list.length) return '';
    return '<section class="dmsec dmsec--link">' +
      '<button type="button" class="dmlink" data-goto-match-in>' +
      '<span class="dmlink__txt">' +
      '<span class="dmlink__t">받은 매칭 요청 <span class="badge">' + list.length + '</span></span>' +
      '<span class="dmlink__s">1:1 매칭 → 받은 요청에서 보기 (' + list.length + '건)</span>' +
      '</span>' +
      UI.icon('arrow', 'dmlink__arrow') +
      '</button></section>';
  }

  function listHtml(state) {
    var reqs = state.data.friendRequests || [];
    var threads = state.data.threads || [];
    var notifyOn = !(state.prefs && state.prefs.notify === false);
    return '' +
      '<header class="dmhead">' +
      '<button class="iconbtn" data-dm-close aria-label="채팅 닫기">' + UI.icon('close') + '</button>' +
      '<div class="dmhead__title"><strong>채팅</strong>' +
      '<span>' + (threads.length ? threads.length + '개 대화' : '카톡처럼 1:1 대화') + '</span></div>' +
      '<button class="iconbtn dmhead__bell' + (notifyOn ? ' is-on' : ' is-off') + '" data-dm-notify' +
      ' aria-pressed="' + (notifyOn ? 'true' : 'false') + '" aria-label="새 메시지 알림 ' + (notifyOn ? '끄기' : '켜기') + '"' +
      ' title="새 메시지 알림 ' + (notifyOn ? '켜짐' : '꺼짐') + '">' + UI.icon('bell') + '</button>' +
      '<button class="iconbtn" data-dm-add aria-label="친구 코드로 친구 추가">' + UI.icon('plus') + '</button>' +
      '</header>' +
      '<div class="dm__scroll" data-dm-scroll>' +
      (BM.views.friends ? BM.views.friends.codeBar(state) : '') +
      guestLetters(state) +
      matchShortcut(state) +
      (reqs.length ? '<section class="dmsec">' +
        '<h3 class="dmsec__t">받은 친구 요청 <span class="badge">' + reqs.length + '</span></h3>' +
        '<ul class="dmreqs">' + reqs.map(function (r) { return requestCard(r, state); }).join('') + '</ul>' +
        '</section>' : '') +
      '<section class="dmsec">' +
      '<h3 class="dmsec__t">대화</h3>' +
      (threads.length
        ? '<ul class="dmrooms">' + threads.map(function (t) { return threadRow(t, state); }).join('') + '</ul>'
        : UI.emptyState('community', '아직 대화가 없어요',
          '친구 코드를 아는 사람과 친구가 되면 여기에 대화가 생겨요.',
          '<button class="btn btn--ghost btn--sm mt8" data-dm-add>친구 코드로 추가</button>')) +
      '</section></div>';
  }

  /* ---------- 대화방 ---------- */
  /* run: 바로 앞 말풍선과 같은 사람이 이어서 보낸 경우 (아바타·닉네임을 한 번만) */
  function messageHtml(m, state, otherKey, group, run, answers) {
    var me = (state.me && state.me.key) || '';
    var mine = m.userKey === me;
    var p = UI.person(state, mine ? me : (group ? m.userKey : otherKey));
    /* 코트 약속 카드 · 1탭 응답 — 1:1 방에서만 카드로 그립니다 (bm-v1.73.0) */
    var ap = group ? null : D.apptParse(m.text);
    var rp = (group || ap) ? null : D.apptReplyParse(m.text);
    var body;
    if (ap) body = apptCardHtml(m, ap, mine, answers, otherKey);
    else if (rp) body = '<div class="dbubble dbubble--apt">' +
      (rp.kind === 'ok' ? '👍 약속 좋아요' : '🕗 시간 조정을 제안했어요') + '</div>';
    else body = '<div class="dbubble">' + D.linkify(m.text) + '</div>';
    return '<div class="dmsg' + (mine ? ' dmsg--me' : '') + (run ? ' is-run' : '') + (ap ? ' dmsg--apt' : '') + '">' +
      (mine ? '' : '<span class="dmsg__av">' + UI.avatar(p, 28) + '</span>') +
      '<div class="dmsg__col">' +
      (group && !mine && !run ? '<span class="dmsg__nick">' + U.esc(m.nick || p.nick || '회원') + '</span>' : '') +
      body +
      '<time>' + U.esc(D.chatStamp(m.createdAt)) + '</time>' +
      '</div></div>';
  }

  /* 말풍선 목록 — 날짜가 바뀌는 곳에 날짜 구분선을 둡니다.
   * (같은 날은 '오후 2:20', 다른 날은 '11/18 14:20'으로 시각 자체에도 날짜가 붙어
   *  구분선을 못 보는 곳에서도 언제 보낸 글인지 알 수 있습니다) */
  function messagesHtml(messages, state, otherKey, group) {
    var html = '', lastDay = '', lastFrom = '';
    var answers = group ? null : apptAnswers(messages, (state.me && state.me.key) || '');
    (messages || []).forEach(function (m) {
      var day = D.chatDayKey(m.createdAt);
      if (day && day !== lastDay) {
        html += '<div class="dmsgday"><span>' + U.esc(D.chatDayLabel(m.createdAt)) + '</span></div>';
        lastDay = day;
        lastFrom = '';       /* 날짜가 바뀌면 아바타를 다시 보여 줍니다 */
      }
      var fromKey = String(m.userKey || '');
      var run = !!fromKey && fromKey === lastFrom;
      html += messageHtml(m, state, otherKey, group, run, answers);
      lastFrom = fromKey;
    });
    return html;
  }

  /* 모집 글 단체방 — 글 정보·참여자·대화가 함께 보입니다.
   * bm-v1.43.0 — 헤더에 `나가기`(게스트) / `모집 종료`(글쓴이)를 두고,
   * 헤더 아래 한 줄에 모집 현황(참여 n/cap · 마감 · 받은 신청)과 명단 보기를 둡니다.
   * bm-v1.48.0 — 글쓴이의 `모집 종료`는 `방 삭제`로 바뀌었습니다(방을 통째로 해산). */
  function groupRoomHtml(state) {
    var roomId = state.ui.chatRoom;
    var room = groupThreadOf(state, roomId);
    var postId = (room && room.postId) || roomId;
    var post = postOf(state, postId);
    var title = (room && room.title) || (post ? D.groupTitle(post) : D.MEET.roomLabel);
    var note = (room && room.note) || (post ? D.groupNote(post) : '');
    var messages = (room && room.messages) || [];
    var members = (room && room.members) || [];
    var me = (state.me && state.me.key) || '';
    var st = post ? D.meetStatus(state.data.idx, post, me) : null;
    var mine = !!(st && st.mine);
    var inRoom = post ? D.guestMember(state.data.idx, post, me) : false;
    /* 2026-12-20 06:00 점검 — 일시가 지난('종료') 모집 방은 종료 배지와 안내를 띄우고
     *  새 메시지 입력창을 닫습니다(대화 내역은 그대로 볼 수 있어요). */
    var ended = !!(st && st.ended);
    var canChat = !!me && inRoom && !ended;
    var confirming = !!st && String(roomConfirm.roomId) === String(postId) && !!roomConfirm.kind;
    var avatars = members.slice(0, 3).map(function (m) {
      return '<span class="dmhead__av">' + UI.avatar(UI.person(state, m.key), 24) + '</span>';
    }).join('');
    /* 헤더 오른쪽: 게스트는 '나가기', 글쓴이는 '모집 종료'(글 삭제) */
    var headAct = '';
    if (st && inRoom && !mine) {
      headAct = '<button type="button" class="dmhead__out" data-vite-leave="' + U.esc(postId) + '">' + U.esc(D.GUEST.leaveLabel) + '</button>';
    } else if (mine) {
      headAct = '<button type="button" class="dmhead__out dmhead__out--del" data-vite-end="' + U.esc(postId) + '">' +
        UI.icon('trash') + U.esc(D.MEET.deleteLabel) + '</button>';
    }
    /* 헤더 아래 모집 현황 줄 */
    var bar = '';
    if (st) {
      var capTxt = st.cap ? '참여 ' + st.count + '/' + st.cap + '명' : '참여 ' + st.count + '명';
      bar = '<div class="dm__meetbar"' + (st.closed ? ' data-closed="1"' : '') + (ended ? ' data-ended="1"' : '') + '>' +
        UI.icon('users') + '<span>' + U.esc(capTxt) + '</span>' +
        (st.closed ? '<b class="dm__meetbar-b">' + U.esc(D.MEET.closedLabel) + '</b>' : '') +
        (ended ? '<b class="dm__meetbar-b dm__meetbar-b--ended">' + U.esc(D.MEET.endedLabel) + '</b>' : '') +
        (mine && !ended && st.pending.length ? '<b class="dm__meetbar-n">신청 ' + st.pending.length + '건</b>' : '') +
        (post ? '<button type="button" class="linkbtn dm__meetbar-m" data-vite-members="' + U.esc(postId) + '">명단</button>' : '') +
        '</div>';
    }
    var confirmBar = '';
    if (confirming && roomConfirm.kind === 'leave') {
      confirmBar = '<div class="dm__leavebar" data-leavebar>' +
        '<p class="dm__leavebar-t">이 단체방에서 나갈까요? 나가면 자리가 나서 글이 다시 올라오고, 다시 들어오려면 글쓴이의 수락이 필요해요.</p>' +
        '<div class="row gap8">' +
        '<button type="button" class="btn btn--ghost btn--sm grow" data-act="leave-no">취소</button>' +
        '<button type="button" class="btn btn--danger btn--sm grow" data-act="leave-yes" data-leave-post="' + U.esc(postId) + '" data-leave-kind="leave">' + D.GUEST.leaveLabel + '</button>' +
        '</div></div>';
    } else if (confirming && roomConfirm.kind === 'end') {
      confirmBar = '<div class="dm__leavebar" data-leavebar>' +
        '<p class="dm__leavebar-t">단체방을 삭제할까요? <b>이 방과 모집 글이 함께</b> 사라지고, 참여자 화면의 대화 목록에서도 빠져요. 되돌릴 수 없어요.</p>' +
        '<div class="row gap8">' +
        '<button type="button" class="btn btn--ghost btn--sm grow" data-act="leave-no">' + U.esc(D.MEET.deleteNoLabel) + '</button>' +
        '<button type="button" class="btn btn--danger btn--sm grow" data-act="leave-yes" data-leave-post="' + U.esc(postId) + '" data-leave-kind="end">' + UI.icon('trash') + U.esc(D.MEET.deleteLabel) + '</button>' +
        '</div></div>';
    }
    return '' +
      '<header class="dmhead dmhead--room">' +
      '<button class="iconbtn" data-dm-back aria-label="대화 목록">' + UI.icon('arrow') + '</button>' +
      '<div class="dmhead__who dmhead__who--group">' +
      '<span class="dmgroupav dmgroupav--sm" aria-hidden="true">' + UI.icon('users') + '</span>' +
      '<div><strong>' + U.esc(title) + '</strong>' +
      '<span>단체방 · ' + (members.length ? members.length + '명 참여' : '아직 대화가 없어요') + '</span></div>' +
      (avatars ? '<span class="dmhead__avs">' + avatars + '</span>' : '') +
      '</div>' + headAct +
      /* 2026-12-21 18:00 점검 — 단체방에서도 '대화 목록'을 거치지 않고 ✕로 바로 채팅 서랍을 닫습니다 */
      '<button class="iconbtn dmhead__close" data-dm-close aria-label="채팅 닫기" title="채팅 닫기">' + UI.icon('close') + '</button>' +
      '</header>' +
      bar + confirmBar +
      '<div class="dm__scroll dm__scroll--chat" data-dm-scroll>' +
      (messages.length
        ? '<div class="dm__groupnote">' + UI.icon('bolt') + U.esc(note || title) + '</div>' +
          '<div class="dm__msgs">' + messagesHtml(messages, state, '', true) + '</div>'
        : '<div class="dm__start"><span class="dmgroupav dmgroupav--big" aria-hidden="true">' + UI.icon('users') + '</span>' +
          '<p class="dm__start-t">' + U.esc(title) + '</p>\n' +
          /* 2026-12-20 06:00 점검 — 모집 한 줄(note)과 안내 문장을 한 덩어리로 붙이지 않고
           *  각각 줄을 나눠(간격을 둬) 읽기 쉽게 합니다. */
          (note ? '<p class="dm__start-note">' + UI.icon('bolt') + '<span>' + U.esc(note) + '</span></p>\n' : '') +
          '<p class="dm__start-s">' + (ended
            ? '일시가 지난 모집이에요 \u00b7 대화는 그대로 볼 수 있어요.'
            : (mine ? '수락한 게스트와 여기서 이야기해요.' : '첫 인사를 남겨 보세요.')) + '</p></div>') +
      '</div>' +
      (ended
        ? '<div class="dm__locked dm__locked--ended" data-dm-ended="1">' + UI.icon('clock') +
          '<span>종료된 모집이에요 \u00b7 새 메시지는 남길 수 없어요</span></div>'
        : (canChat
          ? '<form class="dm__composer" data-dm-form>' +
            '<input type="text" autocomplete="off" enterkeyhint="send" maxlength="300" data-dm-input' +
            ' value="' + U.esc(state.ui.chatDraft || '') + '"' +
            ' placeholder="참여 인사를 남겨 보세요" aria-label="메시지 입력">' +
            '<button class="btn btn--send" type="submit" aria-label="보내기">' + UI.icon('send') + '</button>' +
            '</form>'
          : '<div class="dm__locked">' + UI.icon('clock') + '로그인하고, 글쓴이가 수락하면 단체방에서 대화할 수 있어요</div>'));
  }

  /* ---------- 코트 약속 카드 (bm-v1.73.0) ----------
   * 1:1 대화방에서 체육관·날짜·시간을 구조화해 보내고, 받는 사람이
   * `좋아요` / `시간 조정`을 1탭으로 고릅니다. 카드 글은 domain.apptText 형식이고
   * 여기서는 그리기만 합니다(모르는 형식은 예전처럼 글자로). */
  function apptCardHtml(m, ap, mine, answers, otherKey) {
    var ans = (answers && answers[ap.id]) || null;
    var when = D.apptWhen(ap.date, ap.time);
    /* 2026-12-22 (Day 33) — 이미 지난 약속 카드는 '좋아요 / 시간 조정' 버튼을 살려 두지 않고 지난 약속으로 구분합니다 */
    var past = !ans && D.apptPast(ap);
    var footer;
    if (ans) {
      var who = String(ans.by) === String((answers && answers.__me) || '') ? '내가' : '상대가';
      footer = '<p class="aptcard__st' + (ans.kind === 'ok' ? ' is-ok' : '') + '">' +
        (ans.kind === 'ok' ? '✅ 약속 확정' : '🕗 시간 조정 제안') +
        '<span>' + U.esc(who + (ans.kind === 'ok' ? ' 좋아요' : ' 조정 제안')) + '</span></p>';
    } else if (past) {
      /* 2026-12-29 12:00 점검 ③ — 지난 약속도 카드 안에서 바로 다시 잡을 수 있게 [다시 잡기] 버튼을 둡니다.
       *  (하단 📅 아이콘을 찾지 않아도 되고, 누르면 기존 약속 시트가 새 날짜·같은 체육관·시간으로 열립니다) */
      footer = '<p class="aptcard__st is-past">🕘 지난 약속' +
        '<span>' + (mine ? '답을 받지 못한 채 지났어요' : '답을 보낼 수 없어요') + '</span></p>' +
        '<div class="aptcard__acts aptcard__acts--past">' +
        '<button type="button" class="btn btn--ghost btn--sm" data-apt-again="' + U.esc(ap.id) + '"' +
        ' data-apt-gym="' + U.esc(ap.gym) + '" data-apt-time="' + U.esc(ap.time) + '"' +
        ' aria-label="지난 약속 다시 잡기">' + UI.icon('refresh') + '다시 잡기</button>' +
        '</div>';
    } else if (mine) {
      footer = '<p class="aptcard__st">답을 기다리는 중</p>';
    } else {
      footer = '<div class="aptcard__acts">' +
        '<button type="button" class="btn btn--primary btn--sm" data-apt-ok="' + U.esc(ap.id) + '">좋아요</button>' +
        '<button type="button" class="btn btn--ghost btn--sm" data-apt-adjust="' + U.esc(ap.id) + '"' +
        ' data-apt-gym="' + U.esc(ap.gym) + '" data-apt-date="' + U.esc(ap.date) + '" data-apt-time="' + U.esc(ap.time) + '">시간 조정</button>' +
        '</div>';
    }
    return '<div class="aptcard' + (mine ? ' is-me' : '') + (past ? ' aptcard--past' : '') + '" data-apt-card="' + U.esc(ap.id) + '">' +
      '<p class="aptcard__k">📅 코트 약속</p>' +
      '<p class="aptcard__gym">' + U.esc(ap.gym) + '</p>' +
      '<p class="aptcard__when">' + U.esc(when) + '</p>' +
      (ap.note ? '<p class="aptcard__note">' + U.esc(ap.note) + '</p>' : '') +
      footer + '</div>';
  }

  /* 약속 카드에 온 답을 id별로 — 상대가 고른 것이 내 화면에 바로 보이게 */
  function apptAnswers(messages, me) {
    var out = { __me: String(me || '') };
    (messages || []).forEach(function (m) {
      var r = D.apptReplyParse(m && m.text);
      if (r) out[r.id] = { kind: r.kind, by: String(m.userKey || '') };
    });
    return out;
  }

  /* 다음에 열 약속 시트의 기본값 — 마지막으로 보낸 약속이나 상대 체육관에서
   *  2026-12-22 (Day 33) — 기본 날짜·시간이 이미 지난 시각이면 다음 날로 미리 놓습니다(지난 약속이 기본값이 되지 않게) */
  function apptDefaults(state, otherKey) {
    var me = state.me || {};
    var p = otherKey ? UI.person(state, otherKey) : {};
    var room = findThread(state, state.ui.chatRoom);
    var last = null;
    ((room && room.messages) || []).forEach(function (m) {
      var ap = D.apptParse(m.text);
      if (ap) last = ap;
    });
    var today = new Date();
    var date = U.ymd(today);
    var time = (last && last.time) || '19:00';
    if (D.apptPast({ date: date, time: time }, today)) date = U.ymd(U.addDays(today, 1));
    return {
      gym: (last && last.gym) || me.club || p.club || '',
      date: date,
      time: time,
      note: ''
    };
  }

  /* `📅 약속 잡기` 시트 — 체육관·날짜·시간 입력 → 약속 카드 메시지
   *  bm-v1.84.0 — 자주 가는 체육관 칩과 '지도에서 고르기'를 붙여 이름을 직접 치지 않아도 되게. */
  function apptGymChips(state, cur, otherKey) {
    var G = BM.gyms;
    if (!G) return '';
    var me = (state && state.me) || {};
    var scope = me.key || 'guest';
    var other = (otherKey && UI.person) ? UI.person(state, otherKey) : {};
    var names = [], seen = {};
    function add(n) {
      n = String(n || '').trim();
      if (!n || seen[n]) return;
      seen[n] = 1; names.push(n);
    }
    add(cur);
    add(me.club);
    add(other && other.club);
    (G.favorites(scope) || []).forEach(function (id) { var v = G.get(id); if (v) add(v.name); });
    names = names.slice(0, 5);
    if (!names.length) return '';
    return '<div class="chips apptchips" data-apt-gyms>' + names.map(function (n) {
      var on = String(cur || '') === n;
      return '<button type="button" class="chip chip--sm' + (on ? ' is-on' : '') + '" data-apt-gym-pick="' + U.esc(n) + '"' +
        ' aria-pressed="' + (on ? 'true' : 'false') + '">' + U.esc(n) + '</button>';
    }).join('') + '</div>';
  }

  function openApptSheet(ctx, otherKey, prefill, roomId) {
    var state = ctx.store.state;
    var d = apptDefaults(state, otherKey);
    var v = { gym: (prefill && prefill.gym) || d.gym, date: (prefill && prefill.date) || d.date,
      time: (prefill && prefill.time) || d.time };
    var nick = otherKey ? (UI.person(state, otherKey).nick || '상대') : '상대';
    UI.openSheet({
      title: '📅 코트 약속 잡기',
      body: '<p class="sheet__text">' + U.esc(nick) + '님에게 <b>체육관·날짜·시간</b>을 카드로 보내요. 받으면 좋아요 / 시간 조정을 1탭으로 고를 수 있어요.</p>' +
        '<label class="flabel">체육관' +
        '<input type="text" data-apt-field="gym" maxlength="' + D.APPT.maxGym + '" placeholder="예: ○○체육관" value="' + U.esc(v.gym) + '"></label>' +
        apptGymChips(state, v.gym, otherKey) +
        '<button type="button" class="btn btn--ghost btn--sm apptmap" data-apt-gym-map>' + UI.icon('pin') + '지도에서 고르기</button>' +
        '<div class="row gap8">' +
        '<label class="flabel grow">날짜<input type="date" data-apt-field="date" value="' + U.esc(v.date) + '"></label>' +
        '<label class="flabel grow">시간<input type="time" data-apt-field="time" value="' + U.esc(v.time) + '"></label>' +
        '</div>' +
        '<label class="flabel">한마디 <span class="muted">(선택 · ' + D.APPT.maxNote + '자)</span>' +
        '<input type="text" data-apt-field="note" maxlength="' + D.APPT.maxNote + '" placeholder="첫 게임은 같이 워밍업해요"></label>' +
        '<p class="hint" data-apt-hint>보내면 대화방에 카드로 남아요.</p>' +
        '<button type="button" class="btn btn--primary btn--big mt8" data-apt-send>약속 카드 보내기</button>' +
        (prefill ? '<p class="hint">' + (prefill.rebook
          ? '지난 약속의 체육관·시간을 담았어요. 새 날짜를 골라 다시 보내요.'
          : '상대가 제안한 시간을 바꿔 새 카드로 보냅니다.') + '</p>' : ''),
      onMount: function (wrap) {
        wrap.addEventListener('click', function (ev) {
          /* 자주 가는 체육관 칩 — 누르면 체육관 칸이 그 이름으로 (다시 누르면 지움) */
          var gchip = ev.target.closest('[data-apt-gym-pick]');
          if (gchip) {
            ev.preventDefault();
            var gname = gchip.getAttribute('data-apt-gym-pick') || '';
            var ginp = wrap.querySelector('[data-apt-field="gym"]');
            var gnext = (ginp && ginp.value === gname) ? '' : gname;
            if (ginp) ginp.value = gnext;
            UI.$$('[data-apt-gym-pick]', wrap).forEach(function (b) {
              var on = b.getAttribute('data-apt-gym-pick') === gnext;
              b.classList.toggle('is-on', on);
              b.setAttribute('aria-pressed', on ? 'true' : 'false');
            });
            UI.haptic(6);
            return;
          }
          /* 지도에서 고르기 — 시트 위에 지도가 겹쳐 뜨지 않도록, 고르는 동안 시트는 잠시
           * 내려 두고(sheet.is-behind) 지도에서 고른 체육관을 들고 약속 입력으로 돌아옵니다.
           * (12/12 12:00 점검 — 체육관을 고를 때 약속 모달·지도가 겹쳐 보이던 자리) */
          if (ev.target.closest('[data-apt-gym-map]')) {
            ev.preventDefault();
            if (!BM.views || !BM.views.gyms || !BM.views.gyms.open) {
              UI.toast('지금은 지도를 열 수 없어요', 'error');
              return;
            }
            var hadGym = wrap.querySelector('[data-apt-field="gym"]');
            var sheetRoot = (typeof document !== 'undefined') ? document.getElementById('sheet') : null;
            function stepBack() {
              if (!sheetRoot) return;
              sheetRoot.classList.remove('is-behind');
              sheetRoot.removeAttribute('aria-hidden');
            }
            if (sheetRoot) {
              sheetRoot.classList.add('is-behind');
              sheetRoot.setAttribute('aria-hidden', 'true');
            }
            var picked = null;
            var page = null;
            try {
              page = BM.views.gyms.open(ctx, {
                onPick: function (gv) {
                  if (!gv) return;
                  picked = gv;
                  if (hadGym) hadGym.value = gv.name;
                  var hint = wrap.querySelector('[data-apt-hint]');
                  if (hint) hint.textContent = '‘' + gv.name + '’을 넣었어요. 날짜·시간을 확인하고 보내 주세요.';
                  UI.$$('[data-apt-gym-pick]', wrap).forEach(function (b) {
                    var on = b.getAttribute('data-apt-gym-pick') === gv.name;
                    b.classList.toggle('is-on', on);
                    b.setAttribute('aria-pressed', on ? 'true' : 'false');
                  });
                  UI.haptic(10);
                },
                /* 지도를 닫으면(고르기·취소·뒤로 가기) 약속 입력으로 돌아옵니다 */
                onClose: function () {
                  stepBack();
                  if (!picked) return;
                  if (hadGym && hadGym.scrollIntoView) {
                    try { hadGym.scrollIntoView({ block: 'center' }); } catch (e) { /* 무시 */ }
                  }
                }
              });
            } catch (e) {
              /* 지도가 열리다 멈춰도 약속 입력은 다시 보이게 (시트가 숨은 채 남지 않게) */
              page = null;
            }
            if (!page) {
              stepBack();
              UI.toast('지금은 지도를 열 수 없어요', 'error');
              return;
            }
            UI.haptic(8);
            return;
          }
          var send = ev.target.closest('[data-apt-send]');
          if (!send) return;
          ev.preventDefault();
          var val = function (k) {
            var n = wrap.querySelector('[data-apt-field="' + k + '"]');
            return n ? String(n.value || '').trim() : '';
          };
          var ap = { gym: val('gym'), date: val('date'), time: val('time'), note: val('note') };
          var hint = wrap.querySelector('[data-apt-hint]');
          if (!ap.gym) { if (hint) hint.textContent = '체육관 이름을 적어 주세요.'; return; }
          if (!/^\d{4}-\d{2}-\d{2}$/.test(ap.date)) { if (hint) hint.textContent = '날짜를 골라 주세요.'; return; }
          if (!/^\d{2}:\d{2}$/.test(ap.time)) { if (hint) hint.textContent = '시간을 골라 주세요.'; return; }
          /* 2026-12-22 (Day 33) — 이미 지난 날짜·시간이면 보내지 않고 그 자리에서 바꾸게 안내합니다 */
          if (D.apptPast(ap)) { if (hint) hint.textContent = '이미 지난 날짜·시간이에요. 날짜나 시간을 바꿔 주세요.'; return; }
          var rid = roomId || state.ui.chatRoom;
          var res = ctx.actions.sendAppt(rid, otherKey, ap);
          if (res && res.ok) {
            UI.closeSheet();
            UI.haptic(12);
            UI.toast('📅 약속 카드를 보냈어요');
            return;
          }
          if (res && res.reason === 'not_allowed') UI.toast('친구이거나 매칭이 성사된 상대와만 약속을 잡을 수 있어요', 'error');
          else if (res && res.reason === 'past') UI.toast('이미 지난 날짜·시간이에요. 날짜나 시간을 바꿔 주세요', 'error');
          else if (res && res.reason === 'locked') UI.toast('잠시만요, 처리 중이에요');
          else UI.toast('약속 카드를 보내지 못했어요', 'error');
        });
      }
    });
  }

  /* ---------- 매너 한 줄 태그 (bm-v1.29.0) ----------
   * 매칭이 성사된 1:1 방 상단에서 경기 후 한 번 남깁니다. 정해진 4종만 보여 주고
   * (자유 입력 없음), 오늘 이미 남겼으면 조용한 한 줄로 바뀝니다.
   * 코치 방은 수업 피드백 자리라 태그를 두지 않습니다.
   * bm-v1.84.0 — 늘 펼쳐져 대화 영역을 좁히던 카드를 기본 '한 줄'로 접고,
   *  눌렀을 때만 4칩이 펼쳐집니다(칩은 화면을 다시 그리지 않고 hidden 만 바꿉니다). */
  var mannerOpen = false;

  /* 매너 한 줄 — 친구·매칭 대화에서만. 코치 피드백 대화에는 띄우지 않습니다 (12/9 06:00 점검)
   *  12/9 12:00 점검 — 대화가 오가기 전에는 띄우지 않도록 messages 를 함께 받습니다.
   *  12/12 12:00 점검 — 코치 프로필과는 매칭으로 성사돼 일반 대화방(kind 'match')이 된
   *   방도 있어, 방 종류만 보면 '같이 친 경기 어땠어요?' 평가 카드가 다시 떴습니다.
   *   상대가 승인된 코치·멘토면 방 종류와 상관없이 평가 카드를 두지 않습니다. */
  function mannerHtml(state, other, canChat, kind, messages, coachAsk, coachPerson) {
    var me = (state.me && state.me.key) || '';
    if (!me || !other || !canChat || kind === 'coach' || coachAsk || coachPerson) return '';
    var sent = D.mannerToday(state.data.idx, me, other);
    if (sent) {
      return '<div class="manner manner--done" data-manner>' + UI.icon('check') +
        '<span>오늘 <b>' + U.esc(UI.person(state, other).nick || '상대') + '</b>님에게 남긴 매너 · <b>' +
        U.esc(sent.label || '한 줄') + '</b></span></div>';
    }
    /* 2026-12-09 12:00 점검 — 받은 요청을 막 수락해 아직 한 마디도 없는 방에서
     * '같이 친 경기 어땠어요?'가 먼저 뜨면 인사보다 후기를 하라는 말처럼 보입니다.
     * 대화가 오갔거나 방이 열린 지 반나절(12시간)이 지난 방에서만 띄웁니다. */
    if (!D.mannerReady(state.data.idx, me, other, messages)) return '';
    return '<div class="manner' + (mannerOpen ? ' is-open' : '') + '" data-manner>' +
      '<button type="button" class="manner__fold" data-manner-toggle aria-expanded="' + (mannerOpen ? 'true' : 'false') + '">' +
      UI.icon('heart') +
      '<span class="manner__fold-t">같이 친 경기 어땠어요? <small>한 개만 골라 주세요</small></span>' +
      '<span class="manner__fold-go">' + (mannerOpen ? '접기' : '한 줄 남기기') + UI.icon('arrow', 'manner__car') + '</span>' +
      '</button>' +
      '<div class="manner__body" data-manner-body' + (mannerOpen ? '' : ' hidden') + '>' +
      '<div class="manner__chips">' + D.MANNER_TAGS.map(function (t) {
        return '<button type="button" class="manner__chip" data-manner-tag="' + U.esc(t.code) + '">' +
          U.esc(t.label) + '</button>';
      }).join('') + '</div></div></div>';
  }

  function roomHtml(state) {
    var roomId = state.ui.chatRoom;
    if (roomId && D.isGroupRoom(state.data.idx, roomId)) {
      seenGroup[String(roomId)] = 1;
      return groupRoomHtml(state);
    }
    /* 단체방으로 보고 있던 방이 사라졌으면(방장이 방 삭제) 안내하고 목록으로 보냅니다 */
    if (roomId && seenGroup[String(roomId)]) return deletedRoomHtml();
    var room = findThread(state, roomId);
    var other = (room && room.other) || state.ui.chatOther || '';
    /* 2026-11-30 — 코치에게 처음 피드백을 요청하면 방 행이 아직 없어 room.kind 가 비어,
     * 코치 방에도 1:1 매칭 평가 카드('같이 친 경기 어땠어요?')가 떴습니다.
     * 방 ID가 코치 방 규칙(coach_…)이면 코치 방으로 보고, 헤더에도 ✕ 채팅 닫기를 둡니다. */
    var coachRoom = !!((room && room.kind === 'coach') ||
      (roomId && other && state.me && state.me.key && String(roomId) === D.coachRoomId(state.me.key, other)));
    var roomKind = (room && room.kind) || (coachRoom ? 'coach' : '');
    var p = UI.person(state, other);
    var messages = (room && room.messages) || [];
    /* 2026-12-27 18:00 점검 ② — 코치와 매칭 방으로 열렸어도 일지 피드백 문맥이 있는 방은
     *  대화 목록의 '코치' 배지와 같은 기준(isCoachThread)으로 코치 피드백 대화로 그립니다. */
    var coachFeedback = !!(other && D.isCoachThread(state.data.idx, { kind: roomKind, other: other, messages: messages }, state.me && state.me.key));
    /* 12/9 06:00 점검 — 코치 '피드백 요청'으로 열린 대화가 일반 매칭 대화처럼
     * '· 매칭 오래전'으로만 보였습니다. 방 ID(coach_…)·요청으로 열린 표시를 모아
     * 코치 피드백 대화로 표시하고, 매칭 활동 상태('오래전') 대신 코치용 안내를 씁니다. */
    var coachAsk = !!(coachRoom || coachFeedback || (state.ui && state.ui.chatCoach && String(state.ui.chatCoach) === String(other)));
    /* 상대가 승인된 코치·멘토인가 — 매칭으로 열린 대화방이라도 코치와의 방에는
     * 경기 평가 카드를 두지 않습니다 (12/12 12:00 점검) */
    var coachPerson = !!(other && D.approvedMentorOf && D.approvedMentorOf(state.data.idx, other));
    var canChat = other ? D.canChatWith(state.data.idx, state.me && state.me.key, other) : false;
    var lastFromCoach = !!((coachRoom || coachFeedback) && messages.length && String(messages[messages.length - 1].userKey) !== String(state.me && state.me.key));
    return '' +
      '<header class="dmhead dmhead--room"' + (coachAsk ? ' data-coach-room="1"' : '') + '>' +
      '<button class="iconbtn" data-dm-back aria-label="대화 목록">' + UI.icon('arrow') + '</button>' +
      '<button class="dmhead__who" data-dm-profile="' + U.esc(other) + '">' +
      UI.avatar(p, 34) +
      '<div><strong>' + U.esc(p.nick || '상대') + '</strong>' +
      '<span>' + U.esc([p.level, coachAsk ? '코치 피드백' : (roomKind === 'friend' ? '친구' : (roomKind === 'match' ? '매칭' : (roomKind === 'coach' ? '코치' : '')))].filter(Boolean).join(' · ') || '1:1 대화') + '</span>' +
      /* 매칭 활동 상태는 코치 피드백 대화에 맞지 않아 코치용 한 줄로 바꿉니다(12/9 점검).
       * bm-v1.165.0 — 1:1 방은 방 안 마지막 말풍선까지 보고 '방금 보냄'·'어제 답장'으로 적습니다. */
      (coachAsk ? '' : UI.presence(D.chatPresenceOf(state.data.idx, other, messages, state.me && state.me.key), { cls: 'presence--head' })) +
      '</div></button>' +
      /* v1.55 — 1:1 대화방에서도 상대를 신고·차단 (구글 Play UGC 심사 요건) */
      (other
        ? '<button class="iconbtn dmhead__more" data-dm-safety="' + U.esc(other) + '" aria-label="신고·차단" title="신고·차단">' + UI.icon('more') + '</button>'
        : '') +
      /* 2026-11-30 — 코치 방은 '대화 목록 → 채팅 닫기' 두 단계를 거치지 않고 한 번에 닫습니다
       * 2026-12-21 18:00 점검 — 코치 방뿐 아니라 모든 1:1 대화방 헤더에서 ✕로 바로 서랍을 닫습니다 */
      '<button class="iconbtn dmhead__close" data-dm-close aria-label="채팅 닫기" title="채팅 닫기">' + UI.icon('close') + '</button>' +
      '</header>' +
      /* 코치 피드백 대화 안내 — '누구와의 매칭 대화인지' 대신 '무엇을 보고 보낸 대화인지'를 먼저 */
      (coachAsk
        ? '<div class="dmcoach" data-coach-note>' +
          '<span class="pill pill--ok dmcoach__pill">코치 피드백</span>' +
          '<p class="dmcoach__t">' + (lastFromCoach
            ? '코치가 최근 일지에 한 줄 남겼어요. 여기서 이어서 물어보세요.'
            : '최근 일지 요약을 담아 보낸 대화예요. 매칭 활동 대신 코치 답변을 기다려요.') + '</p></div>'
        : '') +
      /* bm-v1.165.0 — 체험 모드의 코치 방: 보내도 실제 코치에게 가지 않고 답장도 오지 않음을 먼저 밝혀 둡니다.
       * 12-10 06:00 점검 — 일지 요약을 보낸 동호인이 답장을 기다리기만 하던 자리입니다. */
      (coachRoom && guestNow()
        ? '<div class="dm__notice" data-dm-demo-note="coach">' + UI.icon('spark') +
          '<span><b>체험 모드예요</b> · 이 방의 메시지는 실제 코치에게 가지 않고 답장도 오지 않아요.<br>' +
          '<b>로그인</b>하면 진짜 코치에게 보내고 한 줄 피드백을 받을 수 있어요.</span></div>'
        : '') +
      mannerHtml(state, other, canChat, roomKind, messages, coachAsk, coachPerson) +
      '<div class="dm__scroll dm__scroll--chat" data-dm-scroll>' +
      (messages.length
        ? '<div class="dm__msgs">' + messagesHtml(messages, state, other) + '</div>'
        : '<div class="dm__start">' + UI.avatar(p, 64) +
          '<p class="dm__start-t">' + U.esc((p.nick || '상대') + '님과의 대화') + '</p>' +
          '<p class="dm__start-s">' + (canChat ? '첫 메시지를 보내 보세요.' : '친구가 되거나 매칭이 성사되면 대화할 수 있어요.') + '</p></div>') +
      '</div>' +
      (canChat
        ? '<form class="dm__composer dm__composer--apt" data-dm-form>' +
          '<button type="button" class="dm__apptbtn" data-dm-appt aria-label="코트 약속 잡기" title="체육관·날짜·시간을 카드로 보내기">📅 <span>약속 잡기</span></button>' +
          '<input type="text" autocomplete="off" enterkeyhint="send" maxlength="300" data-dm-input' +
          ' value="' + U.esc(state.ui.chatDraft || '') + '"' +
          ' placeholder="' + (coachAsk ? '코치에게 보낼 메시지' : '메시지를 입력하세요') + '" aria-label="메시지 입력">' +
          '<button class="btn btn--send" type="submit" aria-label="보내기">' + UI.icon('send') + '</button>' +
          '</form>'
        : '<div class="dm__locked">' + UI.icon('clock') + '친구이거나 매칭이 성사된 상대와 대화할 수 있어요</div>');
  }

  /* 방장이 지운 방 — 참여자가 열어 둔 화면이 남아 있으면 삭제 안내로 바꿉니다 (bm-v1.48.0) */
  function deletedRoomHtml() {
    return '<header class="dmhead dmhead--room">' +
      '<button class="iconbtn" data-dm-back aria-label="대화 목록">' + UI.icon('arrow') + '</button>' +
      '<div class="dmhead__who"><div><strong>삭제된 단체방</strong>' +
      '<span>방장이 방을 삭제했어요</span></div></div></header>' +
      '<div class="dm__scroll dm__scroll--chat">' +
      '<div class="dm__start">' +
      '<span class="dmgroupav dmgroupav--big" aria-hidden="true">' + UI.icon('trash') + '</span>' +
      '<p class="dm__start-t">방장이 단체방을 삭제했어요</p>' +
      '<p class="dm__start-s">모집 글도 함께 내려가서 대화가 정리됐어요.</p>' +
      '<button type="button" class="btn btn--primary btn--sm mt8" data-dm-back>대화 목록으로</button>' +
      '</div></div>';
  }

  function render(host, state) {
    if (!host) return;
    var html = '<div class="dm__panel">' +
      (state.ui.chatRoom ? roomHtml(state) : listHtml(state)) + '</div>';
    /* 내용이 같으면 다시 그리지 않습니다 — 폴링으로 화면이 갱신될 때
     * 보고 있던 위치와 입력 중인 글이 그대로 남습니다. */
    if (host.__dmHtml === html) return;
    host.__dmHtml = html;
    host.innerHTML = html;
    var scroll = host.querySelector('[data-dm-scroll]');
    if (scroll) scroll.scrollTop = scroll.scrollHeight;
  }

  /* 한 번만 이벤트를 답니다 (호스트는 app.js가 계속 씁니다)
   * 다만 로그아웃 → 다시 로그인하면 store·ctx가 새로 만들어지므로,
   * 이벤트 리스너는 그대로 두고 '지금 ctx'만 바꿔 끼웁니다.
   * (예전에는 첫 ctx를 붙잡고 있어서, 다시 로그인하면 채팅을 눌렀을 때
   *  이전 계정의 store가 움직여 엉뚱한 탭으로 튀었습니다.) */
  function bind(host, ctx) {
    if (!host) return;
    host.__dmCtx = ctx;
    if (host.dataset.dmBound === '1') return;
    host.dataset.dmBound = '1';

    host.addEventListener('click', function (ev) {
      ctx = host.__dmCtx || ctx;
      /* 새 메시지 알림 켜기/끄기 (채팅 목록 상단 종) */
      if (ev.target.closest('[data-dm-notify]')) {
        ev.preventDefault();
        var notifyOn = !(ctx.store.state.prefs && ctx.store.state.prefs.notify !== false);
        ctx.actions.setPref('notify', notifyOn);
        UI.haptic(8);
        UI.toast(notifyOn ? '새 메시지 알림을 켰어요' : '새 메시지 알림을 껐어요');
        if (notifyOn && typeof Notification !== 'undefined' && Notification.permission === 'default') {
          try { Notification.requestPermission(); } catch (e) { /* 무시 */ }
        }
        return;
      }
      if (ev.target.closest('[data-dm-close]')) {
        ev.preventDefault();
        ctx.actions.closeChats();
        return;
      }
      if (ev.target.closest('[data-dm-back]')) {
        ev.preventDefault();
        ctx.actions.closeChat();
        return;
      }
      if (ev.target.closest('[data-dm-add]')) {
        ev.preventDefault();
        /* v1.38: 친구는 서로의 친구 코드(#XXXX)를 아는 사람끼리만 */
        if (BM.views.friends) BM.views.friends.open(ctx);
        return;
      }
      /* 받은 매칭 요청 한 줄 바로가기 → 1:1 매칭 · 받은 요청 (bm-v1.126.0)
       * bm-v1.131.0 — 서랍을 닫는 back의 옛 hash가 탭을 도로 켜서 서랍만 닫히던 문제를
       * app.js 가 맡습니다(ctx.goDrawerTab). 한 번에 닫고·옮기지 않고, back이 끝난 뒤 옮깁니다. */
      if (ev.target.closest('[data-goto-match-in]')) {
        ev.preventDefault();
        if (typeof ctx.goDrawerTab === 'function') ctx.goDrawerTab('matching', 'in');
        else {
          ctx.actions.closeChats();
          ctx.actions.setTab('matching');
          ctx.actions.setMatchTab('in');
        }
        UI.haptic(8);
        return;
      }
      var codeCopy = ev.target.closest('[data-code-copy]');
      if (codeCopy) {
        ev.preventDefault();
        if (BM.views.friends) BM.views.friends.copyAndTell(codeCopy.getAttribute('data-code-copy'));
        return;
      }
      var prof = ev.target.closest('[data-dm-profile]');
      if (prof) {
        ev.preventDefault();
        var key = prof.getAttribute('data-dm-profile');
        if (key && BM.views.profile) BM.views.profile.open(key, ctx);
        return;
      }
      /* 📅 코트 약속 — 입력창 옆 빠른 버튼 (bm-v1.73.0) */
      var aptBtn = ev.target.closest('[data-dm-appt]');
      if (aptBtn) {
        ev.preventDefault();
        var astate = ctx.store.state;
        var aroom = findThread(astate, astate.ui.chatRoom);
        var aother = (aroom && aroom.other) || astate.ui.chatOther || '';
        if (!aother) { UI.toast('약속을 잡을 상대를 먼저 골라 주세요'); return; }
        UI.haptic(8);
        openApptSheet(ctx, aother, null, astate.ui.chatRoom);
        return;
      }
      /* 약속 카드 1탭 응답 — 좋아요 / 시간 조정 */
      var aptOk = ev.target.closest('[data-apt-ok]');
      if (aptOk) {
        ev.preventDefault();
        var okState = ctx.store.state;
        var okRoom = findThread(okState, okState.ui.chatRoom);
        var okOther = (okRoom && okRoom.other) || okState.ui.chatOther || '';
        var okRes = ctx.actions.respondAppt(okState.ui.chatRoom, okOther, aptOk.getAttribute('data-apt-ok'), 'ok');
        if (okRes && okRes.ok) { UI.haptic(12); UI.toast('👍 약속 좋아요를 보냈어요'); }
        else if (okRes && okRes.reason === 'past') UI.toast('이미 지난 약속이에요 · 새 약속을 잡아 주세요', 'error');
        else if (okRes && okRes.reason === 'locked') UI.toast('잠시만요, 처리 중이에요');
        else UI.toast('답을 보내지 못했어요', 'error');
        return;
      }
      var aptAdj = ev.target.closest('[data-apt-adjust]');
      if (aptAdj) {
        ev.preventDefault();
        var adjState = ctx.store.state;
        var adjRoom = findThread(adjState, adjState.ui.chatRoom);
        var adjOther = (adjRoom && adjRoom.other) || adjState.ui.chatOther || '';
        UI.haptic(8);
        openApptSheet(ctx, adjOther, {
          gym: aptAdj.getAttribute('data-apt-gym') || '',
          date: aptAdj.getAttribute('data-apt-date') || '',
          time: aptAdj.getAttribute('data-apt-time') || ''
        }, adjState.ui.chatRoom);
        return;
      }
      /* 지난 약속 카드의 [다시 잡기] — 지난 날짜는 비워 두고 체육관·시간만 담아 약속 시트를 엽니다.
       *  날짜를 비우면 openApptSheet 이 지나지 않은 날짜(오늘/내일)를 기본값으로 고릅니다. */
      var aptAgain = ev.target.closest('[data-apt-again]');
      if (aptAgain) {
        ev.preventDefault();
        var againState = ctx.store.state;
        var againRoom = findThread(againState, againState.ui.chatRoom);
        var againOther = (againRoom && againRoom.other) || againState.ui.chatOther || '';
        if (!againOther) { UI.toast('약속을 잡을 상대를 먼저 골라 주세요'); return; }
        UI.haptic(8);
        openApptSheet(ctx, againOther, {
          gym: aptAgain.getAttribute('data-apt-gym') || '',
          time: aptAgain.getAttribute('data-apt-time') || '',
          rebook: true
        }, againState.ui.chatRoom);
        return;
      }
      /* 매너 한 줄 카드 접기/펼치기 (bm-v1.84.0) — 화면을 다시 그리지 않고 자리만 바꿉니다 */
      var mtog = ev.target.closest('[data-manner-toggle]');
      if (mtog) {
        ev.preventDefault();
        mannerOpen = !mannerOpen;
        var mbox = mtog.closest('[data-manner]');
        var mbody = mbox ? mbox.querySelector('[data-manner-body]') : null;
        if (mbody) mbody.hidden = !mannerOpen;
        if (mbox) mbox.classList.toggle('is-open', mannerOpen);
        mtog.setAttribute('aria-expanded', mannerOpen ? 'true' : 'false');
        var mgo = mtog.querySelector('.manner__fold-go');
        if (mgo) mgo.innerHTML = (mannerOpen ? '접기' : '한 줄 남기기') + (UI.icon('arrow', 'manner__car'));
        UI.haptic(6);
        return;
      }
      /* 매너 한 줄 태그 — 한 번 누르면 그 자리에서 남기고 화면이 바뀝니다 */
      var mtag = ev.target.closest('[data-manner-tag]');
      if (mtag) {
        ev.preventDefault();
        var mstate = ctx.store.state;
        var mroom = findThread(mstate, mstate.ui.chatRoom);
        var mto = (mroom && mroom.other) || mstate.ui.chatOther || '';
        var mgive = ctx.actions.giveManner(mto, mtag.getAttribute('data-manner-tag'));
        if (mgive.ok) { mannerOpen = false; UI.haptic(12); UI.toast('매너 태그를 남겼어요 · ' + mgive.label); }
        else if (mgive.reason === 'daily') UI.toast('오늘은 이미 남겼어요' + (mgive.label ? ' · ' + mgive.label : '') + '. 내일 다시 남길 수 있어요.');
        else if (mgive.reason === 'no_login') UI.toast('로그인하면 매너 태그를 남길 수 있어요', 'error');
        else if (mgive.reason === 'not_allowed') UI.toast('친구이거나 매칭이 성사된 상대에게만 남길 수 있어요', 'error');
        else if (mgive.reason === 'locked') UI.toast('잠시만요');
        else UI.toast('태그를 남기지 못했어요', 'error');
        return;
      }
      /* 받은 게스트 신청 편지지 — 그 자리에서 수락/거절 (bm-v1.43.0) */
      var gAccept = ev.target.closest('[data-guest-accept]');
      if (gAccept) {
        ev.preventDefault();
        var gaRes = ctx.actions.respondGuest(gAccept.getAttribute('data-guest-accept'), true);
        if (gaRes && gaRes.ok) {
          UI.haptic(12);
          UI.toast('수락했어요 · 단체방에서 이어서 이야기해요');
          var gaRoom = String(gaRes.postId || '');
          if (gaRoom && D.isGroupRoom(ctx.store.state.idx, gaRoom)) {
            ctx.actions.openChat(gaRoom, '');
            ctx.actions.markChatRead(gaRoom, '');
          }
        } else if (gaRes && gaRes.reason === 'ended') UI.toast('일시가 지난 모집이에요 · 신청을 수락할 수 없어요', 'error');
        else if (gaRes && gaRes.reason === 'full') UI.toast('정원이 다 찼어요. 한 명이 나가면 다시 수락할 수 있어요', 'error');
        else if (gaRes && gaRes.reason === 'done') UI.toast('이미 답한 신청이에요');
        else if (gaRes && gaRes.reason === 'locked') UI.toast('잠시만요');
        else UI.toast('수락하지 못했어요', 'error');
        return;
      }
      var gReject = ev.target.closest('[data-guest-reject]');
      if (gReject) {
        ev.preventDefault();
        var grRes = ctx.actions.respondGuest(gReject.getAttribute('data-guest-reject'), false);
        if (grRes && grRes.ok) { UI.haptic(10); UI.toast('신청을 거절했어요 · 정원은 그대로예요'); }
        else if (grRes && grRes.reason === 'done') UI.toast('이미 답한 신청이에요');
        else UI.toast('거절하지 못했어요', 'error');
        return;
      }
      /* 1:1 대화방 상단 ⋯ — 상대 신고·차단 (bm-v1.55.0) */
      var safetyBtn = ev.target.closest('[data-dm-safety]');
      if (safetyBtn) {
        ev.preventDefault();
        var sKey = safetyBtn.getAttribute('data-dm-safety');
        var sp = UI.person(ctx.store.state, sKey);
        if (BM.safety) {
          BM.safety.openActionsSheet(ctx, {
            kind: 'chat', targetUser: sKey, nick: sp.nick || '상대', avatar: sp
          });
        }
        UI.haptic(6);
        return;
      }
      /* 단체방 나가기 / 모집 종료 — 한 번 더 물어보고(인라인 확인 바) 실행합니다 */
      var leaveBtn = ev.target.closest('[data-vite-leave]');
      if (leaveBtn) {
        ev.preventDefault();
        roomConfirm = { roomId: String(leaveBtn.getAttribute('data-vite-leave') || ''), kind: 'leave' };
        render(host, ctx.store.state);      /* 방 화면만 다시 그려 확인 바를 보여 줍니다 */
        UI.haptic(8);
        return;
      }
      var endBtn = ev.target.closest('[data-vite-end]');
      if (endBtn) {
        ev.preventDefault();
        roomConfirm = { roomId: String(endBtn.getAttribute('data-vite-end') || ''), kind: 'end' };
        render(host, ctx.store.state);
        UI.haptic(8);
        return;
      }
      if (ev.target.closest('[data-act="leave-no"]')) {
        ev.preventDefault();
        roomConfirm = { roomId: '', kind: '' };
        render(host, ctx.store.state);
        return;
      }
      var leaveYes = ev.target.closest('[data-act="leave-yes"]');
      if (leaveYes) {
        ev.preventDefault();
        var lPost = String(leaveYes.getAttribute('data-leave-post') || '');
        var lKind = leaveYes.getAttribute('data-leave-kind') || 'leave';
        roomConfirm = { roomId: '', kind: '' };
        if (lKind === 'end') {
          var endRes = ctx.actions.deleteGroupRoom(lPost);
          if (endRes && endRes.ok) { UI.haptic(16); UI.toast('단체방을 삭제했어요 · 모집 글도 함께 내려갔어요'); }
          else if (endRes && endRes.reason === 'not_owner') UI.toast('글쓴이만 단체방을 삭제할 수 있어요', 'error');
          else UI.toast('단체방을 삭제하지 못했어요', 'error');
          return;
        }
        var lRes = ctx.actions.leaveGuest(lPost);
        if (lRes && lRes.ok) { UI.toast('단체방에서 나왔어요 · 자리가 나서 글이 다시 올라왔어요'); UI.haptic(12); }
        else if (lRes && lRes.reason === 'owner') UI.toast('글쓴이는 나갈 수 없어요 · 모집을 끝내면 방이 사라져요');
        else if (lRes && lRes.reason === 'already') UI.toast('이미 나온 방이에요');
        else UI.toast('나가지 못했어요', 'error');
        return;
      }
      var vmemb = ev.target.closest('[data-vite-members]');
      if (vmemb) {
        ev.preventDefault();
        if (BM.views.community && BM.views.community.openMembers) {
          BM.views.community.openMembers(ctx, vmemb.getAttribute('data-vite-members'));
        }
        return;
      }
      /* 받은 매칭 요청(편지지) — 카드를 누르면 상세 편지지, 여기서는 바로 수락/거절 */
      var mAccept = ev.target.closest('[data-accept]');
      if (mAccept) {
        ev.preventDefault();
        var mres = ctx.actions.respondMatch(mAccept.getAttribute('data-accept'), '수락');
        if (!mres || !mres.ok) { UI.toast(mres && mres.reason === 'done' ? '이미 처리한 요청이에요' : '처리하지 못했어요', 'error'); return; }
        UI.haptic(12);
        var mFrom = mAccept.closest('[data-from]');
        var mOther = (mFrom && mFrom.getAttribute('data-from')) || '';
        if (mres.short > 0) UI.toast('수락했어요 · 보낸 분 하트가 ' + mres.charged + '개뿐이라 ' + mres.charged + '개만 차감했어요.');
        else if (mres.charged > 0) UI.toast('수락했어요 · 보낸 분 하트 ' + mres.charged + '개 차감');
        else UI.toast('수락했어요. 대화를 시작해 보세요.');
        if (mres.roomId) {
          ctx.actions.openChat(mres.roomId, mOther);
          if (mOther) ctx.actions.markChatRead(mres.roomId, mOther);
        }
        return;
      }
      var mDecline = ev.target.closest('[data-decline]');
      if (mDecline) {
        ev.preventDefault();
        var dres = ctx.actions.respondMatch(mDecline.getAttribute('data-decline'), '거절');
        UI.toast(dres && dres.ok ? '요청을 거절했어요' : '처리하지 못했어요');
        return;
      }
      /* 편지지 카드는 어디를 눌러도 상세 편지지로 들어갑니다 */
      var openLetter = ev.target.closest('[data-open-letter]');
      if (openLetter) {
        ev.preventDefault();
        if (BM.views.matching && BM.views.matching.openLetterSheet) {
          BM.views.matching.openLetterSheet(ctx, openLetter.getAttribute('data-open-letter'));
        }
        return;
      }
      var openProf = ev.target.closest('[data-open-profile]');
      if (openProf) {
        ev.preventDefault();
        var okey = openProf.getAttribute('data-open-profile');
        if (okey && BM.views.profile) BM.views.profile.open(okey, ctx);
        return;
      }
      var accept = ev.target.closest('[data-req-accept]');
      if (accept) {
        ev.preventDefault();
        var r = ctx.actions.respondFriendRequest(accept.getAttribute('data-req-accept'), true);
        if (r.ok) { UI.toast('친구가 됐어요! 대화를 시작해 보세요.'); UI.haptic(12); }
        else UI.toast('처리하지 못했어요', 'error');
        return;
      }
      var reject = ev.target.closest('[data-req-reject]');
      if (reject) {
        ev.preventDefault();
        ctx.actions.respondFriendRequest(reject.getAttribute('data-req-reject'), false);
        UI.toast('친구 요청을 거절했어요');
        return;
      }
      /* ---- 대화 목록의 단체방 삭제 (bm-v1.48.0) — 목록 안에서 한 번 더 묻고 지웁나다 ---- */
      var roomDel = ev.target.closest('[data-room-del]');
      if (roomDel) {
        ev.preventDefault();
        listConfirm = { roomId: String(roomDel.getAttribute('data-room-del') || '') };
        render(host, ctx.store.state);
        UI.haptic(6);
        return;
      }
      if (ev.target.closest('[data-roomdel-no]')) {
        ev.preventDefault();
        listConfirm = { roomId: '' };
        render(host, ctx.store.state);
        return;
      }
      var roomDelYes = ev.target.closest('[data-roomdel-yes]');
      if (roomDelYes) {
        ev.preventDefault();
        var delRoom = String(roomDelYes.getAttribute('data-roomdel-yes') || '');
        listConfirm = { roomId: '' };
        var delRes = ctx.actions.deleteGroupRoom(delRoom);
        if (delRes && delRes.ok) { UI.haptic(16); UI.toast('단체방을 삭제했어요 · 모집 글도 함께 내려갔어요'); }
        else if (delRes && delRes.reason === 'not_owner') UI.toast('글쓴이만 단체방을 삭제할 수 있어요', 'error');
        else UI.toast('단체방을 삭제하지 못했어요', 'error');
        render(host, ctx.store.state);
        return;
      }
      var thread = ev.target.closest('[data-thread]');
      if (thread) {
        ev.preventDefault();
        var roomId = thread.getAttribute('data-thread');
        var other = thread.getAttribute('data-other');
        ctx.actions.openChat(roomId, other);
        ctx.actions.markChatRead(roomId, other);
        UI.haptic(8);
        return;
      }
    });

    host.addEventListener('submit', function (ev) {
      ctx = host.__dmCtx || ctx;
      var form = ev.target.closest('[data-dm-form]');
      if (!form) return;
      ev.preventDefault();
      var input = form.querySelector('[data-dm-input]');
      var panel = host.querySelector('.dm__panel');
      var roomHeader = host.querySelector('[data-dm-back]');
      if (!input || !roomHeader) return;
      var state = ctx.store.state;
      var room = findThread(state, state.ui.chatRoom);
      var other = (room && room.other) || state.ui.chatOther || '';
      /* 전송 전에 입력창을 비웁니다. (화면을 다시 그릴 때 보낸 글이 남지 않게) */
      var text = input.value;
      input.value = '';
      var res = ctx.actions.sendChat(state.ui.chatRoom, other, text);
      if (res.ok) {
        UI.haptic(8);
        /* bm-v1.163.0 — 12-10 06:00 점검: '피드백 요청'이 채워 둔 "메시지를 고친 뒤 보내 주세요"
         * 안내(토스트)가 전송 뒤에도 하단에 그대로 남아 방금 보낸 말과 어긋났습니다.
         * 보낸 순간 이전 안내를 지우고, 코치 방·체험 모드면 지금 사실에 맞는 한 줄로 바꿉니다. */
        if (typeof UI.toastClear === 'function') UI.toastClear();
        var isCoachRoom = !!((room && room.kind === 'coach') || String(state.ui.chatRoom || '').indexOf('coach_') === 0);
        if (isCoachRoom && guestNow()) {
          UI.toast('보냈어요 · 체험 모드라 실제 코치 답장은 오지 않아요');
        }
      } else if (res.reason === 'locked') {
        input.value = text;
        UI.toast('잠시만요, 보내는 중이에요');
      } else if (res.reason === 'not_allowed') {
        input.value = text;
        UI.toast('친구이거나 매칭된 상대와만 대화할 수 있어요', 'error');
      } else if (res.reason === 'empty') {
        /* 빈 메시지는 그대로 둡니다 */
      }
    });
  }

  BM.views.chat = {
    render: render, bind: bind,
    listHtml: listHtml, roomHtml: roomHtml, messageHtml: messageHtml, messagesHtml: messagesHtml,
    mannerHtml: mannerHtml,
    openApptSheet: openApptSheet, apptCardHtml: apptCardHtml, apptDefaults: apptDefaults,
    matchShortcut: matchShortcut,
    findThread: findThread, hhmm: hhmm
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
