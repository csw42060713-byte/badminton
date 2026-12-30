/* ============================================================
 * views/community.js — 커뮤니티 (글·답글·하트)
 * ============================================================ */
(function (root) {
  'use strict';
  var BM = root.BM = root.BM || {};
  var U = BM.util, D = BM.domain;
  var UI = BM.ui;
  BM.views = BM.views || {};

  var openReplies = {};   /* postId -> true */
  var replyDrafts = {};   /* postId -> text */
  var sortMode = 'new';
  var topicFilter = '전체';
  /* bm-v1.188.0 — 글 목록을 마지막으로 그린 HTML. 같은 글이면 다시 그리지 않습니다 */
  var postsHtmlLast = null;   /* 상단 말머리 칩 — 전체 / 자유 / 후기 / 게스트 모집 / 용품 / 일지 */
  var lastPostAt = 0;     /* 방금 올린 시각 — 올리기 연타로 '내용을 입력해 주세요'가 뜨지 않게 */

  /* 작성칸 안내 문구 — '게스트 모집'은 모집 칸만 채워도 올라가서 그렇게 알려 줍니다
   * (bm-v1.39.1: 본문을 비운 채 모집 칸만 채우고 올리다가 막히던 문제)
   *
   * 2026-12-07 저녁 점검 — '용품'은 안내가 바뀌는데 '경기 후기'는 기본 문구 그대로라
   * 말머리를 골라도 무엇을 쓰는 칸인지 구분되지 않았습니다.
   * 말머리마다 다른 한 줄을 두고, '자유'는 경기 이야기로 좁히지 않은 기본 문구를 씁니다. */
  function composerHint(topic) {
    var t = D.normalizeTopic(topic);
    if (t === D.MEET.topic) return D.MEET.topic + ' 한마디 (비워 두어도 올라가요)';
    if (D.BOLT && t === D.BOLT.topic) return D.BOLT.placeholder;
    if (t === (D.GYM_REVIEW && D.GYM_REVIEW.topic)) return '바닥·조명·주차는 어땠어요? 한 줄 남겨보세요';
    if (t === '용품') return '써 본 라켓·스트링·그립은 어땠어요?';
    if (t === '후기') return '오늘 친 경기, 점수와 어땠는지 한 줄';
    if (t === '일지') return '오늘 훈련 어땠어요? 기록 그대로 옮겨 적어도 좋아요';
    return '배드민턴 이야기 아무거나 한 줄';
  }

  /* 2026-12-12 아침 점검 ③ — 분류가 '일지'일 때, 저장해 둔 최근 일지를
   * 한 번에 불러오는 단추를 글쓰기 카드에 둡니다.
   *  · 글이 아직 없는 날에도 '오늘 훈련 어땠어요?' 안내만 보고 손으로 옮겨 적어야 했습니다.
   *  · 저장한 일지가 없으면 단추를 띄우지 않고, 있으면 날짜를 붙여 알려 줍니다. */
  function recentLog(state) {
    var recs = (state && state.data && state.data.records) || [];
    return recs[0] || null;
  }

  function logFillHtml(state, picked) {
    if (D.normalizeTopic(picked) !== '일지') { logFillAsk = false; return ''; }
    var rec = recentLog(state);
    /* 2026-12-14 아침 점검 ② — 아직 일지가 없는 사람에게는 단추 대신 '여기서 불러올 수 있다'를 알려 줍니다.
     *  (전에는 빈 자리만 남아, 일지를 남기면 이 단추가 생긴다는 걸 알 길이 없었습니다) */
    if (!rec) {
      logFillAsk = false;
      return '<span class="logfill__hint logfill__hint--none">' + UI.icon('log') +
        '일지를 하나 저장하면 여기서 최근 일지를 한 번에 불러올 수 있어요</span>';
    }
    var day = U.esc(U.shortDay(rec.date));
    /* 이미 적어 둔 글이 있으면 지우기 전에 한 번 묻습니다(앱의 다른 확인 줄과 같은 방식). */
    if (logFillAsk) {
      return '<div class="logfill__ask" data-logfill-ask>' +
        '<span>적어 둔 글을 <b>' + day + ' 일지</b>로 바꿀까요?</span>' +
        '<button type="button" class="btn btn--primary btn--sm" data-act="fill-recent-log-yes">바꾸기</button>' +
        '<button type="button" class="btn btn--ghost btn--sm" data-act="fill-recent-log-no">그대로 두기</button>' +
        '</div>';
    }
    return '<button type="button" class="mchip logfill__b" data-act="fill-recent-log">' +
      UI.icon('log') + '최근 일지 불러오기 · ' + day + '</button>' +
      '<span class="logfill__hint">누르면 그 일지 요약이 입력칸에 채워져요</span>';
  }

  /* 분류를 바꿀 때 · 글을 올린 뒤 화면을 다시 그릴 때 단추만 바로 맞춥니다(입력칸 글자는 그대로) */
  function paintLogFill(root, state, tag) {
    var host = root && root.querySelector('[data-logfill]');
    if (!host) return;
    var html = logFillHtml(state, tag);
    host.innerHTML = html;
    host.hidden = !html;
  }

  /* bm-v1.221.0 (Day 35) — 말머리 이름표·설명은 js/labels.js 공통 라벨 표 한 곳에서 꺼내 씁니다.
   *  저장 값(후기·용품·체육관 후기)은 그대로 두고 화면 글자만 바꾸므로 예전 글·다른 기기도 그대로 걸러집니다. */
  var LB = BM.labels;
  function topicLabel(t) { return LB.topicOf(t); }

  /* 말머리 아래 한 줄 — '경기 후기'와 '용품'이 어떻게 다른지 그 자리에서 알려 줍니다 */
  function topicHint(topic) {
    return LB.topicHintOf(D.normalizeTopic(topic));
  }

  /* 2026-12-23 저녁 점검 ④ — '경기 후기'·'용품'은 '체육관 후기'·'게스트 모집'과 달리 구조화된
   *  작성 칸 없이 빈 한 줄만 보였습니다. 저장 형식(본문 한 줄·말머리)은 그대로 두고, 무엇을
   *  어떤 순서로 적으면 되는지 짧은 틀을 말머리 아래에 보여 줍니다(본문에 미리 채우지 않음). */
  function topicGuide(picked) {
    var t = D.normalizeTopic(picked);
    if (t === '후기') {
      return '<div class="topicguide" data-topicguide="후기">' +
        '<span class="topicguide__k">경기 후기 틀</span>' +
        '<span class="topicguide__i"><b>결과</b> 승·패</span>' +
        '<span class="topicguide__i"><b>점수</b> 21:18</span>' +
        '<span class="topicguide__i"><b>한 줄</b> 어땠는지</span>' +
        '<small class="topicguide__eg">예: 오늘 C조 21:18 승 · 드라이브가 잘 붙었어요</small></div>';
    }
    if (t === '용품') {
      return '<div class="topicguide" data-topicguide="용품">' +
        '<span class="topicguide__k">용품 후기 틀</span>' +
        '<span class="topicguide__i"><b>종류</b> 라켓·스트링·그립</span>' +
        '<span class="topicguide__i"><b>스펙</b> 무게·장력</span>' +
        '<span class="topicguide__i"><b>한 줄</b> 써 본 느낌</span>' +
        '<small class="topicguide__eg">예: BG80 26lb · 반발력은 좋고 내구성은 보통이에요</small></div>';
    }
    return '';
  }

  function paintTopicGuide(root, tag) {
    var host = root && root.querySelector('[data-topicguidehost]');
    if (!host) return;
    var html = topicGuide(tag);
    host.innerHTML = html;
    host.hidden = !html;
  }

  /* 칩 하나만 켜짐 — is-on 클래스와 aria-pressed 를 같은 상태 값에서 함께 다시 계산합니다. */
  function syncPressedChips(group, attr, value) {
    UI.$$('.chip', group).forEach(function (b) {
      var on = b.getAttribute(attr) === value;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  /* 말머리 칩 한 줄 (말머리 고르기 · 목록 거르기에서 같은 모양을 씁니다)
   * 거르기의 '전체'는 고른 조건이 아니라 '조건 없음'이라 색을 달리해 구분합니다. */
  function topicChips(current, attr, all) {
    var vals = (all ? ['전체'] : []).concat(D.POST_TOPICS);
    return vals.map(function (t) {
      var on = t === current;
      var whole = all && t === '전체';
      return '<button type="button" class="chip chip--sm' + (whole ? ' chip--all' : '') + (on ? ' is-on' : '') + '" ' + attr + '="' + U.esc(t) + '"' +
        ' aria-pressed="' + (on ? 'true' : 'false') + '">' + (whole && on ? UI.icon('check', 'chip__ic') : '') + U.esc(topicLabel(t)) + '</button>';
    }).join('');
  }

  /* bm-v1.160.0 — 글쓰기 '분류'를 한 줄로 접어 둡니다.
   * 7개 칩이 늘 두 줄로 펼쳐져 있어 글쓰기 카드가 무겁고 답답해 보이던 자리입니다.
   * 기본은 '분류 · 자유 ▾' 한 줄이고, 누르면 칩이 펼쳐지며 하나를 고르면 다시 접힙니다.
   * 칩은 접어 둘 때도 화면 구조에 그대로 남아 있어, 펼치면 바로 고를 수 있습니다. */
  var pickOpen = false;
  /* 2026-12-12 아침 점검 ③ — '일지' 글쓰기에서 입력한 글이 있을 때
   * 최근 일지로 바꾸기 전에 한 번 더 묻는 줄 */
  var logFillAsk = false;

  function topicToggleHtml(picked) {
    return '<button type="button" class="topicpick__toggle' + (picked !== '자유' ? ' is-set' : '') + '"' +
      ' data-topicpick-toggle aria-expanded="' + (pickOpen ? 'true' : 'false') + '">' +
      '<span class="topicpick__lab">분류</span>' +
      '<b class="topicpick__now" data-topicpick-now>' + U.esc(topicLabel(picked)) + '</b>' +
      '<i class="topicpick__car" aria-hidden="true"></i></button>';
  }

  /* 접힘/펼침을 화면에 바로 반영합니다(다시 그리지 않고 한 줄만 바꿈) */
  function paintPickOpen(root) {
    var wrap = root.querySelector('[data-topicpick]');
    if (wrap) wrap.setAttribute('data-open', pickOpen ? 'true' : 'false');
    var btn = root.querySelector('[data-topicpick-toggle]');
    if (btn) btn.setAttribute('aria-expanded', pickOpen ? 'true' : 'false');
  }

  /* 접힌 한 줄에 지금 고른 분류 이름을 적고, '자유'가 아니면 색으로도 알립니다 */
  function paintPickNow(root, tag) {
    var now = root.querySelector('[data-topicpick-now]');
    if (now) now.textContent = topicLabel(tag);
    var btn = root.querySelector('[data-topicpick-toggle]');
    if (btn) btn.classList.toggle('is-set', tag !== '자유');
  }

  /* 거르기 칩 바 — bm-v1.160.0부터 한 줄 가로 스크롤이라,
   * 지금 고른 칩이 화면 밖에 있으면 가운데로 데려옵니다(페이지는 움직이지 않음). */
  function paintFilterEdge(host) {
    if (!host) return;
    var max = host.scrollWidth - host.clientWidth;
    if (max <= 1) host.setAttribute('data-edge', 'none');
    else if (host.scrollLeft <= 1) host.setAttribute('data-edge', 'start');
    else if (host.scrollLeft >= max - 2) host.setAttribute('data-edge', 'end');
    else host.setAttribute('data-edge', 'mid');
  }

  function revealFilterChip(root, animate) {
    var host = root && root.querySelector('[data-topicfilterbar]');
    if (!host) return;
    if (host.clientWidth > 0 && host.scrollWidth > host.clientWidth + 1) {
      var chip = null;
      UI.$$('.chip', host).forEach(function (b) {
        if (!chip && b.getAttribute('data-topicfilter') === topicFilter) chip = b;
      });
      if (chip) {
        var hr = host.getBoundingClientRect(), cr = chip.getBoundingClientRect();
        var delta = (cr.left - hr.left) - (host.clientWidth - cr.width) / 2;
        var to = Math.max(0, Math.min(host.scrollWidth - host.clientWidth, host.scrollLeft + delta));
        if (animate && host.scrollTo) host.scrollTo({ left: to, behavior: 'smooth' });
        else host.scrollLeft = to;
      }
    }
    paintFilterEdge(host);
  }

  function visiblePosts(state) {
    var posts = (state.data.posts || []).slice();
    /* bm-v1.43.0 — 정원이 차서 마감된 모집 글은 커뮤니티에서 자동으로 내립니다.
     * (단체방 목록에는 그대로 남아 참여자·글쓴이가 계속 대화합니다) */
    posts = posts.filter(function (p) {
      return !D.meetHidden(state.data.idx, p, (state.me && state.me.key) || '');
    });
    if (topicFilter !== '전체') {
      posts = posts.filter(function (p) { return (p.topic || '자유') === topicFilter; });
    }
    if (sortMode === 'hot') posts.sort(function (a, b) { return (b.likes + b.replies.length) - (a.likes + a.replies.length); });
    return posts;
  }

  /* 지금 거르는 말머리에 '마감돼 내려간' 모집 글이 있는지 (빈 화면 안내를 바꿔 주기 위해) */
  function closedHiddenCount(state) {
    return (state.data.posts || []).filter(function (p) {
      if (topicFilter !== '전체' && (p.topic || '자유') !== topicFilter) return false;
      return D.meetHidden(state.data.idx, p, (state.me && state.me.key) || '');
    }).length;
  }

  function allPosts(state) { return state.data.posts || []; }

  function avatarFor(state, userKey) {
    var mp = (state.data.matchProfiles || []).filter(function (m) { return m.userKey === userKey; })[0];
    if (mp) return mp;
    if (state.me && state.me.key === userKey) return { theme: state.me.theme, avatar: (state.me.theme && state.me.theme.avatar) || '🏸' };
    return '🏸';
  }

  /* ---------- 신고 · 차단 (bm-v1.55.0) ----------
   * 다른 사람의 글·답글에만 붙습니다. ⋯ 를 누르면 그 글 안에서 신고·차단 두 버튼이 열리고,
   * 차단은 같은 자리에서 한 번 더 묻습니다(인라인 확인 — 창·페이지 이동 없음).
   * 저장은 store(reportContent · blockUser)가 하고, 차단하면 파생 데이터에서 바로 빠집니다. */
  function safetyBar(id, userKey, nick, small) {
    var cls = 'safetybar' + (small ? ' safetybar--mini' : '');
    return '<div class="' + cls + '" data-safetybar="' + U.esc(id) + '" hidden>' +
      '<button type="button" class="safetybtn" data-report="1" data-target="' + U.esc(id) + '"' +
      ' data-user="' + U.esc(userKey) + '" data-nick="' + U.esc(nick) + '">' + UI.icon('flag') + '신고</button>' +
      '<button type="button" class="safetybtn safetybtn--danger" data-block-ask="' + U.esc(userKey) + '"' +
      ' data-nick="' + U.esc(nick) + '" data-target="' + U.esc(id) + '">' + UI.icon('block') + '차단</button>' +
      '</div>' +
      '<div class="safetybar safetybar--confirm" data-blockconfirm="' + U.esc(userKey) + '" hidden>' +
      '<p class="safetybar__t">' + U.esc(nick) + '님을 차단할까요? 이 사람의 글·답글·1:1 대화가 보이지 않아요.</p>' +
      '<div class="row gap8 mt8">' +
      '<button type="button" class="btn btn--ghost btn--sm grow" data-block-no="1">취소</button>' +
      '<button type="button" class="btn btn--danger btn--sm grow" data-block-yes="' + U.esc(userKey) + '">' + UI.icon('block') + '차단</button>' +
      '</div></div>';
  }

  /* 신고할 때 함께 보내는 '신고 당시 내용 앞부분' — 화면 데이터에서만 찾습니다 */
  function targetText(state, kind, id) {
    var posts = (state && state.data && state.data.posts) || [];
    for (var i = 0; i < posts.length; i++) {
      if (kind === 'post' && String(posts[i].id) === String(id)) return posts[i].text || '';
      var rs = posts[i].replies || [];
      for (var j = 0; j < rs.length; j++) {
        if (String(rs[j].id) === String(id)) return rs[j].text || '';
      }
    }
    return '';
  }

  function postCard(p, state) {
    var open = !!openReplies[p.id];
    var me = (state.me && state.me.key) || '';
    /* 내가 쓴 글에만 '삭제' 입구를 붙입니다 (bm-v1.40.1) — 지우기 전에 그 글 안에서 한 번 더 확인합니다 */
    var mine = !!me && String(p.userKey || '') === String(me);
    /* 다른 사람 글에는 ⋯ 로 신고·차단 (bm-v1.55.0) */
    var others = !!me && !mine && !!String(p.userKey || '');
    /* 본문을 비우고 모집 정보만 적은 글은 빈 문단을 그리지 않습니다 (bm-v1.39.1) */
    var body = postBodyText(p);
    return '<article class="post" data-post="' + U.esc(p.id) + '">' +
      '<header class="post__head">' +
      '<button type="button" class="post__author" data-author="' + U.esc(p.userKey) + '" aria-label="' + U.esc(p.nick) + ' 프로필 보기">' +
      UI.avatar(avatarFor(state, p.userKey), 40) +
      '<span class="post__who"><strong>' + U.esc(p.nick) + '</strong>' +
      '<time>' + U.timeAgo(p.createdAt) + '</time></span></button>' +
      '<span class="pill pill--ghost post__topic">' + U.esc(topicLabel(p.topic || '자유')) + '</span>' +
      /* bm-v1.87.0 — 글쓴이의 미니 라켓. 탭하면 라켓 구경 시트(응원 · 1:1 매칭) */
      (BM.racketcustom && p.userKey
        ? '<button type="button" class="post__rk" data-rk-person="' + U.esc(p.userKey) + '"' +
          ' aria-label="' + U.esc(p.nick) + '님 라켓 구경">' +
          BM.racketcustom.personHtml(state, p.userKey) + '</button>'
        : '') +
      (mine
        ? '<button type="button" class="post__del" data-post-del="' + U.esc(p.id) + '" aria-expanded="false"' +
          ' aria-label="내 글 삭제" title="삭제">' + UI.icon('trash') + '</button>'
        : '') +
      (others
        ? '<button type="button" class="post__more" data-post-menu="' + U.esc(p.id) + '" aria-expanded="false"' +
          ' aria-label="이 글 신고·차단" title="신고·차단">' + UI.icon('more') + '</button>'
        : '') +
      '</header>' +
      (others ? safetyBar(p.id, p.userKey, p.nick, false) : '') +
      (mine
        ? '<div class="post__delbar" data-delbar="' + U.esc(p.id) + '" hidden>' +
          '<p class="post__delbar-t">이 글을 삭제할까요? 지우면 되돌릴 수 없어요.</p>' +
          '<div class="row gap8">' +
          '<button type="button" class="btn btn--ghost btn--sm grow" data-act="post-del-no">취소</button>' +
          '<button type="button" class="btn btn--danger btn--sm grow" data-act="post-del-yes" data-del-post="' + U.esc(p.id) + '">' + UI.icon('trash') + '삭제</button>' +
          '</div></div>'
        : '') +
      (body.trim() ? '<p class="post__text">' + U.esc(body).replace(/\n/g, '<br>') + '</p>' : '') +
      gymReviewCard(p, state) +
      ((p.meet || p.topic === D.MEET.topic) ? meetCard(p, state) : '') +
      '<footer class="post__foot">' +
      /* 2026-12-21 06:00 점검 ③ — 내 글에 타인용 좋아요 버튼이 그대로 붙어
       * 셀프 좋아요 가능 여부가 헷갈리지 않도록, 내 글은 좋아요 수만 보여 주고
       * 누를 수 없는 안내를 적습니다. 로그인 전(me 없음)에는 기존 버튼 그대로.
       * 2026-12-27 점심 점검 ① — 내 글마다 '내 글엔 좋아요를 누를 수 없어요' 긴 문장이
       * 반복돼 피드가 답답하던 것을, 좋아요 수 옆의 작은 '내 글' 꼬리표로 줄이고
       * 전체 안내는 접근성 이름(aria-label · title)에 그대로 남깁니다. */
      ((mine)
        ? '<span class="react react--mine" data-like-mine="1" role="img"' +
          ' aria-label="좋아요 ' + p.likes + '개 · 내 글엔 좋아요를 누를 수 없어요"' +
          ' title="내 글엔 좋아요를 누를 수 없어요">' +
          UI.icon('heart') + '<span data-like-count>' + p.likes + '</span></span>' +
          '<span class="post__minehint" aria-hidden="true">내 글</span>'
        : '<button class="react' + (p.likedByMe ? ' is-on' : '') + '" data-like="' + U.esc(p.id) + '" aria-pressed="' + (p.likedByMe ? 'true' : 'false') + '">' +
          UI.icon('heart') + '<span data-like-count>' + p.likes + '</span></button>') +
      '<button class="react" data-toggle-reply="' + U.esc(p.id) + '">' + UI.icon('community') +
      '<span>' + (p.replies.length || '답글') + '</span></button>' +
      '</footer>' +
      (open ? '<div class="replies">' +
        (p.replies.length ? '<ul>' + p.replies.map(function (r) {
          var rMine = String(r.userKey || '') === String(me);
          var rOthers = !!me && !rMine && !!String(r.userKey || '');
          return '<li data-reply="' + U.esc(r.id) + '">' +
            '<div class="replies__who"><strong>' + U.esc(r.nick) + '</strong>' +
            (r.mentor ? '<span class="pill pill--ok replies__mentor">멘토 조언</span>' : '') +
            '<time>' + U.timeAgo(r.createdAt) + '</time>' +
            (rOthers
              ? '<button type="button" class="replies__more" data-reply-menu="' + U.esc(r.id) + '"' +
                ' aria-expanded="false" aria-label="이 답글 신고·차단" title="신고·차단">' + UI.icon('more') + '</button>'
              : '') +
            '</div><p>' + U.esc(r.text) + '</p>' +
            (rOthers ? safetyBar(r.id, r.userKey, r.nick, true) : '') + '</li>';
        }).join('') + '</ul>' : '<p class="muted sm">첫 답글을 남겨 보세요.</p>') +
        '<form class="replyform" data-reply-form="' + U.esc(p.id) + '">' +
        '<input type="text" maxlength="200" placeholder="' + U.esc((state.me && state.me.nick) || '나') + '(으)로 답글" data-reply-input="' + U.esc(p.id) + '" value="' + U.esc(replyDrafts[p.id] || '') + '">' +
        '<button class="btn btn--sm btn--primary" type="submit" aria-label="답글 보내기">' + UI.icon('send') + '</button></form>' +
        '</div>' : '') +
      '</article>';
  }

  /* ---------- 체육관 후기 (bm-v1.79.0) ----------
   * '바닥 · 조명 · 주차 · 샤워'를 한 카드로 묶어 글 위에 보여 줍니다.
   * 값이 없는 칸은 그리지 않고, 등록된 체육관 이름이면 지도로 이어 줍니다. */
  function gymTone(v) {
    return v === '좋아요' ? 'good' : (v === '아쉬워요' ? 'bad' : 'ok');
  }

  function gymReviewCard(p, state) {
    var g = D.gymReviewOf(p);
    if (!g) return '';
    var rows = D.GYM_REVIEW.fields.filter(function (f) { return g[f.key]; }).map(function (f) {
      return '<span class="gymrow gymrow--' + gymTone(g[f.key]) + '">' +
        '<i>' + U.esc(f.label) + '</i><b>' + U.esc(g[f.key]) + '</b></span>';
    }).join('');
    var name = g.name
      ? ((BM.views && BM.views.gyms)
        ? (BM.views.gyms.reviewLink ? BM.views.gyms.reviewLink(g.name) : BM.views.gyms.linkOrText(g.name))
        : U.esc(g.name))
      : '';
    return '<div class="gymreview" data-gymreview="' + U.esc(p.id) + '">' +
      '<p class="gymreview__t">' + (name || (UI.icon('pin') + '<span>체육관 후기</span>')) + '</p>' +
      (rows ? '<div class="gymreview__rows">' + rows + '</div>' : '') +
      gymHeartLine(p, state) +
      '</div>';
  }

  /* bm-v1.99.0 — 후기 좋아요 하트 보상 한 줄
   *  · 내 후기: 지금까지 받은 수(오늘 N/3)를 보여 주고
   *  · 남의 후기: ❤ 를 누르면 후기 주인에게 하트가 간다고 알려 줍니다.
   * 2026-12-27 점심 점검 ① — 하트 아이콘 옆에 '❤️' 글자가 겹쳐 하트가 두 번 보이던 것과
   *  내 후기에 붙던 긴 문장을 줄입니다. 큰 안내 문장은 title · aria-label 에 그대로 둡니다. */
  function gymHeartLine(p, state) {
    var me = (state && state.me && state.me.key) || '';
    var mine = !!me && String(p.userKey || '') === String(me);
    var rl = state && state.data && state.data.hearts && state.data.hearts.reviewLike;
    /* 2026-12-21 06:00 점검 ③ — 내 후기는 내가 누르는 것이 아니라 다른 동호인이
     * 눌러 주는 것임을 분명히 적습니다(위 좋아요 자리도 누를 수 없는 표시로 바뀜). */
    var full = mine
      ? (rl
        ? '다른 동호인에게 좋아요를 받으면 하트 +1 · 오늘 ' + rl.today + '/' + rl.perDay
        : '다른 동호인에게 좋아요를 받으면 하트 +1 · 하루 3개까지')
      : '누르면 이 후기 주인에게 하트 +1';
    var text = mine
      ? (rl
        ? '좋아요 받으면 하트 +1 · 오늘 ' + rl.today + '/' + rl.perDay
        : '좋아요 받으면 하트 +1 · 하루 3개까지')
      : '누르면 이 후기 주인에게 하트 +1';
    return '<p class="gymreview__hb" title="' + U.esc(full) + '" aria-label="' + U.esc(full) + '">' +
      UI.icon('heart') + '<span aria-hidden="true">' + U.esc(text) + '</span></p>';
  }

  /* 글 본문 — 후기 카드가 같은 내용을 보여 주므로, 저장할 때 본문 앞에 붙여 둔
   * '체육관 이름 · 네 칸 요약' 두 줄은 글자에서 덜어 내고 사람이 쓴 말만 남깁니다.
   * (저장된 본문은 그대로라 예전 앱·다른 기기에서는 두 줄이 보입니다) */
  function postBodyText(p) {
    var raw = String((p && p.text) == null ? '' : p.text);
    var g = D.gymReviewOf(p);
    if (!g) return D.tidyDayGap(raw);
    var lines = raw.split('\n');
    if (lines.length && lines[0].indexOf('🏟️ ') === 0) lines.shift();
    var summary = D.gymReviewText(g);
    if (summary && lines.length && lines[0].trim() === summary) lines.shift();
    return D.tidyDayGap(lines.join('\n').trim());
  }

  /* 모집글의 '어디 체육관' — 등록된 체육관과 이어지면 이름을 눌러 지도(주소·코트 수)를
   * 바로 볼 수 있게 하고, 이어지지 않는 곳(집 앞 체육공원 등)은 지금처럼 글자로 둡니다. */
  function placeHtml(place) {
    var name = String(place || '').trim();
    var link = (name && BM.views && BM.views.gyms) ? BM.views.gyms.link(name) : '';
    if (link) return link;
    return UI.icon('pin') + '<span>' + U.esc(name || '장소는 문의해서 정해요') + '</span>';
  }

  /* ---------- 게스트 모집 ----------
   * 글 위에 일시·장소·인원을 스포츠 앱처럼 한 카드로 묶고,
   * bm-v1.43.0 — `참여 신청`은 신청 편지지를 보내고 글쓴이가 수락해야 단체방에 들어갑니다.
   *   · 글쓴이·수락된 게스트: '단체방 열기' / 신청 후 대기: '신청 대기 중'(눌리지 않음)
   *   · 정원이 차면 글은 커뮤니티에서 내려가고(단체방은 남음), 한 명이 나가면 다시 올라옵니다.
   */
  function meetCard(p, state) {
    var m = p.meet || D.normalizeMeet(null);
    var me = (state.me && state.me.key) || '';
    var st = D.meetStatus(state.data.idx, p, me);
    var mine = st.mine;
    var myGuest = st.me.status || '';
    /* 2026-12-11 12:00 점검 — 일시가 이미 지난 모집은 '종료' 배지 + 흐림으로 진행 중인 글과 나눕니다.
     *  정원 마감·직접 마감(마감 배지)이 이미 있으면 그 표시를 그대로 둡니다. */
    var ended = !!st.ended && !st.closed;
    /* 2026-12-22 (Day 33) — 일시가 지난 모집은 답하지 않은 신청을 활성 개수에서 빼고 '지난 기록'으로만 남깁니다 */
    var pendOpen = st.ended ? 0 : st.pending.length;
    var joined = (state.data.threads || []).some(function (t) {
      return t.kind === 'group' && String(t.roomId) === String(p.id);
    });
    /* 정원이 있으면 지금 인원을 함께 (글쓴이는 '참여자 N명'으로)
     * 2026-12-10 12:00 점검: 카드 줄은 좁아 길게 풀어 쓰면 잘리므로 짧게 두고,
     *  '참여자 1명 = 글쓴이 1명 + 게스트 0명'이라는 풀이는 명단 시트에서 또박또박 합니다. */
    var capLine = st.cap
      ? (mine ? '참여자 ' + st.count + '명' : '참여 ' + st.count + '/' + st.cap + '명')
      : (mine && st.guests ? '참여자 ' + st.count + '명' : '');
    return '<div class="vite' + (st.closed ? ' vite--closed' : '') + (ended ? ' vite--ended' : '') + '">' +
      '<div class="vite__info">' +
      '<p class="vite__t">' + UI.icon('bolt') + U.esc(D.MEET.cardLabel) +
      (m.cap ? '<b>' + U.esc(m.cap) + '명</b>' : '') +
      (st.closed ? '<span class="pill pill--closed">' + U.esc(D.MEET.closedLabel) + '</span>' : '') +
      (ended ? '<span class="pill pill--ended">' + U.esc(D.MEET.endedLabel) + '</span>' : '') +
      '</p>' +
      '<p class="vite__row">' + UI.icon('clock') + '<span>' + U.esc(m.when || '일시는 문의해서 정해요') + '</span></p>' +
      /* 2026-11-30 — 모집 급수를 카드에도 또박또박 (없으면 그 줄은 숨김) */
      (m.level
        ? '<p class="vite__row vite__row--level"><span class="vite__lv">' + U.esc(D.MEET.levelLabel) + '</span><b>' + U.esc(m.level) + '</b></p>'
        : '') +
      '<p class="vite__row vite__row--place">' + placeHtml(m.place) + '</p>' +
      (m.fee ? '<p class="vite__row vite__row--fee">' + UI.icon('coin', 'vite__fee-ic') + '<span>' + U.esc(D.meetFeeText(m)) + '</span></p>' : '') +
      (capLine
        ? '<p class="vite__row vite__row--cap">' + UI.icon('users') + '<span>' + U.esc(capLine) + '</span>' +
          (mine && (st.members.length || st.pending.length)
            ? '<button type="button" class="linkbtn vite__members" data-vite-members="' + U.esc(p.id) + '"' +
              ' aria-label="참여자 명단·받은 신청 보기">' + (pendOpen ? '신청 ' + pendOpen + '건 · 명단' : '명단 보기') + '</button>'
            : '') + '</p>'
        : '') +
      (mine && !capLine && pendOpen
        ? '<p class="vite__row vite__row--cap">' + UI.icon('mail') + '<span>신청 ' + pendOpen + '건</span>' +
          '<button type="button" class="linkbtn vite__members" data-vite-members="' + U.esc(p.id) + '">명단 보기</button></p>'
        : '') +
      '</div>' +
      (p.userKey ? meetButton(p, st, mine, myGuest, joined) : '') +
      '</div>';
  }

  /* 모집 카드의 오른쪽 버튼 — 지금 내 상태에 따라 하나만 그립니다.
   * data-vite-group 은 어느 글의 방인지(모든 상태에서 같은 값),
   * data-vite-go 는 누를 때 할 일(room · apply · pending · rejected · closed)입니다. */
  function meetButton(p, st, mine, myGuest, joined) {
    var id = U.esc(p.id);
    var who = U.esc(p.nick || '글쓴이');
    var dot = joined ? '<i class="vite__dot" aria-hidden="true"></i>' : '';
    /* 2026-12-27 점심 점검 ② — 지난 모집의 [단체방 열기]는 진행 중 모집의 강조 버튼(primary)
     * 대신 보조 버튼(ghost · 점선 테두리)으로 두어 끝난 글임을 한눈에 구분합니다.
     * 단체방을 여는 기능 자체는 그대로라 지난 모집의 단체방도 계속 볼 수 있어요. */
    var past = !!st.ended && !st.closed;
    if (mine || myGuest === D.GUEST.accept) {
      return '<button type="button" class="btn ' + (past ? 'btn--ghost vite__btn--ended' : 'btn--primary') + ' btn--sm vite__btn" data-vite-group="' + id + '" data-vite-go="room"' +
        ' aria-label="' + who + '님 글의 ' + U.esc(D.MEET.roomLabel) + ' 열기"' +
        (past ? ' title="지난 모집이에요 · 단체방은 계속 볼 수 있어요"' : '') + '>' +
        UI.icon('users') + '<span>' + U.esc(D.MEET.openLabel) + '</span>' + dot + '</button>';
    }
    /* 2026-12-11 12:00 점검 — 이미 지난 일시의 모집은 누를 수 없는 '종료'로 둡니다 */
    if (st.ended && !st.closed) {
      return '<button type="button" class="btn btn--ghost btn--sm vite__btn vite__btn--wait vite__btn--ended" data-vite-group="' + id + '"' +
        ' data-vite-go="ended" disabled aria-disabled="true" title="일시가 지난 모집이에요 · 참여 신청을 받지 않아요">' +
        UI.icon('clock') + '<span>' + U.esc(D.MEET.endedLabel) + '</span></button>';
    }
    if (myGuest === D.GUEST.pending) {
      return '<button type="button" class="btn btn--ghost btn--sm vite__btn vite__btn--wait" data-vite-group="' + id + '"' +
        ' data-vite-go="pending" disabled aria-disabled="true">' +
        UI.icon('clock') + '<span>' + U.esc(D.GUEST.pendingLabel) + '</span></button>';
    }
    if (myGuest === D.GUEST.reject) {
      return '<button type="button" class="btn btn--ghost btn--sm vite__btn vite__btn--wait" data-vite-group="' + id + '"' +
        ' data-vite-go="rejected" disabled aria-disabled="true">' +
        UI.icon('close') + '<span>' + U.esc(D.GUEST.rejectedLabel) + '</span></button>';
    }
    if (st.closed) {
      return '<button type="button" class="btn btn--ghost btn--sm vite__btn vite__btn--wait" data-vite-group="' + id + '"' +
        ' data-vite-go="closed" disabled aria-disabled="true">' +
        UI.icon('users') + '<span>' + U.esc(D.MEET.closedLabel) + '</span></button>';
    }
    return '<button type="button" class="btn btn--primary btn--sm vite__btn" data-vite-group="' + id + '"' +
      ' data-vite-go="apply" aria-label="' + who + '님 글에 참여 신청">' +
      UI.icon('send') + '<span>' + U.esc(D.MEET.applyLabel) + '</span></button>';
  }

  /* 미리 채우는 문구 — 한 줄 입력창(약 30자)에 들어가게 일시는 날짜까지만 붙입니다.
   * v1.37.2: 말머리 이름이 '게스트 모집'으로 길어져, 일시를 그대로 붙이면 한 줄을 넘게 됩니다. */
  var DRAFT_MAX = 30;
  function withWhen(head, when) {
    if (!when) return head;
    var full = head + ' (' + when + ')';
    if (full.length <= DRAFT_MAX) return full;
    var date = String(when).split(' ')[0];           /* '11/21(금) 19:00' → '11/21(금)' */
    if (date && date !== when) {
      var short = head + ' (' + date + ')';
      if (short.length <= DRAFT_MAX) return short;
    }
    return head;
  }

  /* 정원이 찬 글에 '대기 문의'로 들어올 때 미리 채우는 문구 */
  function waitDraft(post) {
    var when = post && post.meet && post.meet.when ? String(post.meet.when) : '';
    if (when.length > 16) when = '';
    return withWhen(D.MEET.topic + ' ' + D.MEET.waitTopic, when);
  }

  /* 글쓴이용 — 참여자 명단 (간단한 시트). 누르면 그 사람 프로필(친구·채팅)로 이어집니다.
   * bm-v1.43.0 — 이름 아래에 '받은 게스트 신청'을 함께 보여 주고, 그 자리에서 수락/거절합니다. */
  /* 명단 시트의 본문 — 화면 없이 그려 볼 수 있게 순수 함수로 둡니다(테스트용) */
  function membersBody(state, postId) {
    var post = (state.data.posts || []).filter(function (p) { return String(p.id) === String(postId); })[0];
    if (!post) return '';
    var st = D.meetStatus(state.data.idx, post, state.me && state.me.key);
    var rows = st.members.map(function (mem) {
      var isAuthor = String(mem.key) === String(post.userKey);
      var isGuest = st.accepted.some(function (a) { return String(a.key) === String(mem.key); });
      return '<li><button type="button" class="members__who" data-vite-member="' + U.esc(mem.key) + '">' +
        UI.avatar(UI.person(state, mem.key), 34) +
        '<span><strong>' + U.esc(mem.nick) + '</strong>' +
        '<small>' + (isAuthor ? '글쓴이' : (isGuest ? '수락한 게스트' : '함께하는 사람')) + (mem.me ? ' · 나' : '') + '</small></span></button></li>';
    }).join('');
    var pending = st.pending.map(function (it) {
      var p2 = UI.person(state, it.key);
      return '<li class="members__req' + (st.ended ? ' members__req--ended' : '') + '" data-guest-apply="' + U.esc(it.applyId) + '">' +
        '<div class="members__req-top">' + UI.avatar(p2, 34) +
        '<span><strong>' + U.esc(it.nick || p2.nick) + '</strong>' +
        '<small>' + U.esc([it.level || p2.level, it.style].filter(Boolean).join(' · ') || '대기 중') + '</small></span>' +
        '<em class="members__req-day">' + U.esc(U.timeAgo(it.applyAt || it.at) || '방금') + '</em></div>' +
        (it.note ? '<p class="members__req-note">' + U.esc(it.note) + '</p>'
          : '<p class="members__req-note members__req-note--none">한마디 없이 신청했어요.</p>') +
        /* 2026-12-22 (Day 33) — 일시가 지난 모집의 신청은 수락/거절 단추를 살려 두지 않고 지난 기록으로 보여 줍니다 */
        (st.ended
          ? '<p class="members__req-ended" data-guest-ended="1">' + UI.icon('clock') + '지난 모집 · 답하지 않은 신청이에요</p>'
          : '<div class="row gap8 members__req-act">' +
            '<button type="button" class="btn btn--ghost btn--sm grow" data-guest-reject="' + U.esc(it.applyId) + '">거절</button>' +
            '<button type="button" class="btn btn--primary btn--sm grow" data-guest-accept="' + U.esc(it.applyId) + '">수락</button>' +
            '</div>') +
        '</li>';
    }).join('');
    /* 일시가 지난 모집은 답하지 않은 신청을 활성 개수(대기)에서 빼고, 지난 신청으로 구역 이름을 바꿉니다 */
    var pendOpen = st.ended ? 0 : st.pending.length;
    var pendHead = st.ended
      ? (st.pending.length
        ? UI.icon('mail') + '지난 모집의 신청 <b>' + st.pending.length + '건</b>'
        : UI.icon('mail') + '받은 게스트 신청 <b>0건</b>')
      : UI.icon('mail') + '받은 게스트 신청 <b>' + st.pending.length + '건</b>';
    var body = '<div class="members">' +
      '<p class="members__t">' + UI.icon('users') + '참여자 <b>' + st.count + '명</b>' +
      (st.cap ? ' · 정원 ' + st.cap + '명' : '') +
      (st.closed ? ' · <b>' + U.esc(D.MEET.closedLabel) + '</b>'
        : (st.ended ? ' · <b>' + U.esc(D.MEET.endedLabel) + '</b>' : '')) + '</p>' +
      /* 2026-12-10 12:00 점검 — '참여자 1명'이 곧 '글쓴이 한 명'임을 바로 아래에 풀어 씁니다 */
      '<p class="members__sub">글쓴이 1명 + 수락한 게스트 <b>' + st.guests + '명</b>' +
      (pendOpen ? ' · 답 기다리는 신청 ' + pendOpen + '건' : '') + '</p>' +
      (rows ? '<ul class="members__list">' + rows + '</ul>' : '') +
      (st.guests ? '' : '<p class="members__empty">아직 수락한 게스트가 없어요. 받은 신청을 수락하면 여기에 함께 보여요.</p>') +
      '<p class="members__t members__t--sec">' + pendHead + '</p>' +
      (pending ? '<ul class="members__list members__list--req">' + pending + '</ul>'
        /* 2026-12-14 아침 점검 ① — 종료된 글에는 미래형 안내('정원이 차면 …') 대신 지난 모집임을 알립니다 */
        : '<p class="members__empty">' + (st.ended
          ? '지난 모집이라 지금은 신청을 받지 않아요. 새 모집 글을 올리면 다시 모일 수 있어요.'
          : '아직 받은 신청이 없어요. 정원이 차면 이 글이 커뮤니티에서 내려가고, 한 명이 나가면 다시 올라옵니다.') + '</p>') +
      /* 2026-12-20 06:00 점검 — 지난 모집 안내 아래에서 바로 새 게스트 모집 글쓰기로 이어집니다 */
      (st.ended ? '<div class="members__cta"><button type="button" class="btn btn--primary btn--sm members__new" data-meet-new="1">' +
        UI.icon('edit') + '새 모집 글 쓰기</button></div>' : '') +
      closeFootHtml(st) +
      '</div>';
    return body;
  }

  /* 글쓴이의 모집 끝내기 · 다시 열기 (2026-12-10 12:00 점검)
   *  · 정원이 차서 자동으로 끝난 글은 다시 열 수 없고(자리만 비면 풀림), 안내만 남깁니다.
   *  · 글쓴이가 직접 끝낸 글은 '다시 열기'로 바로 되돌립니다(마감은 되돌릴 수 있는 일). */
  function closeFootHtml(st) {
    if (!st || !st.mine) return '';
    /* 2026-12-14 아침 점검 ① — 일시가 이미 지난 모집은 마감할 일도, 다시 열 일도 없습니다.
     *  ('종료' 배지가 붙은 글의 명단 시트에 [모집 마감하기]와 안내가 그대로 남아 있었습니다)
     *  피드 카드의 '종료'와 같은 말로 상태만 알려 줍니다. */
    if (st.ended) {
      return '<div class="members__foot members__foot--ended" data-meet-ended="1">' +
        '<p class="members__hint">' + UI.icon('clock') + '<span>일시가 지난 모집이에요 · 마감하지 않아도 <b>' +
        U.esc(D.MEET.endedLabel) + '</b>로 보여요.</span></p></div>';
    }
    if (st.full) {
      return '<div class="members__foot members__foot--full">' +
        '<p class="members__hint">정원이 다 차서 마감됐어요. 한 명이 나가면 다시 모집이 열려요.</p></div>';
    }
    if (st.manual) {
      return '<div class="members__foot">' +
        '<button type="button" class="btn btn--ghost btn--sm members__toggle" data-meet-reopen="1">' +
        D.MEET.reopenLabel + '</button>' +
        '<p class="members__hint">지금은 마감 상태예요. 다시 열면 커뮤니티에 다시 올라가요.</p></div>';
    }
    return '<div class="members__foot">' +
      '<button type="button" class="btn btn--ghost btn--sm members__toggle" data-meet-close="1">' +
      D.MEET.closeLabel + '</button>' +
      '<p class="members__hint">정원이 차기 전에도 모집을 끝낼 수 있어요. 마감하면 다른 사람 피드에서는 내려가요.</p></div>';
  }

  function openMembers(ctx, postId) {
    var body = membersBody(ctx.store.state, postId);
    if (!body) { UI.toast('글을 찾지 못했어요', 'error'); return; }
    UI.openSheet({
      title: '참여자 명단',
      body: body,
      onMount: function (wrap) {
        wrap.addEventListener('click', function (ev) {
          /* 2026-12-20 06:00 점검 — 지난 모집 명단의 [새 모집 글 쓰기]는 시트를 닫고
           *  커뮤니티의 게스트 모집 작성 폼으로 바로 이어 줍니다. */
          if (ev.target.closest('[data-meet-new]')) {
            ev.preventDefault();
            UI.closeSheet();
            /* 단체방(채팅 서랍)에서 명단을 열었다면 서랍도 닫아 작성 폼이 가려지지 않게 */
            if (ctx.store && ctx.store.state && ctx.store.state.ui && ctx.store.state.ui.chatOpen && ctx.actions.closeChats) {
              ctx.actions.closeChats();
            }
            ctx.actions.setComposerTopic(D.MEET.topic);
            if (ctx.actions.setTab && ctx.store && ctx.store.state && ctx.store.state.ui.tab !== 'community') {
              ctx.actions.setTab('community');
            }
            UI.haptic(8);
            var goWrite = function () {
              var card = document.querySelector('[data-view="community"] .card--composer');
              var ta = document.querySelector('[data-view="community"] [data-composer]');
              if (card && card.scrollIntoView) card.scrollIntoView({ behavior: 'smooth', block: 'start' });
              if (ta && ta.focus) {
                try { ta.focus({ preventScroll: true }); } catch (e2) { ta.focus(); }
              }
            };
            if (typeof requestAnimationFrame === 'function') requestAnimationFrame(function () { requestAnimationFrame(goWrite); });
            else setTimeout(goWrite, 0);
            return;
          }
          /* 2026-12-10 12:00 점검 — 정원이 차기 전에도 글쓴이가 모집을 끝낼 수 있습니다 */
          var closeBtn = ev.target.closest('[data-meet-close],[data-meet-reopen]');
          if (closeBtn) {
            ev.preventDefault();
            var wantClosed = !!closeBtn.hasAttribute('data-meet-close');
            var cres = ctx.actions.setMeetClosed(postId, wantClosed);
            if (cres && cres.ok) {
              UI.toast(wantClosed ? '모집을 마감했어요 · 여기서 다시 열 수 있어요'
                : '모집을 다시 열었어요 · 커뮤니티에 올라가요');
              UI.haptic(10);
            } else if (cres && cres.reason === 'locked') UI.toast('잠깐 뒤에 다시 눌러 주세요');
            else UI.toast(wantClosed ? '마감하지 못했어요' : '다시 열지 못했어요', 'error');
            openMembers(ctx, postId);
            return;
          }
          var okBtn = ev.target.closest('[data-guest-accept]');
          if (okBtn) {
            ev.preventDefault();
            var okRes = ctx.actions.respondGuest(okBtn.getAttribute('data-guest-accept'), true);
            if (okRes && okRes.ok) { UI.toast('수락했어요 · 단체방에서 인사해 보세요'); UI.haptic(12); }
            else if (okRes && okRes.reason === 'ended') UI.toast('일시가 지난 모집이에요 · 신청을 수락할 수 없어요', 'error');
            else if (okRes && okRes.reason === 'full') UI.toast('정원이 다 찼어요. 한 명이 나가면 다시 수락할 수 있어요', 'error');
            else if (okRes && okRes.reason === 'closed') UI.toast('마감한 모집이에요 · 다시 열면 수락할 수 있어요', 'error');
            else if (okRes && okRes.reason === 'done') UI.toast('이미 답한 신청이에요');
            else UI.toast('수락하지 못했어요', 'error');
            if (okRes && okRes.ok) openMembers(ctx, postId);
            return;
          }
          var noBtn = ev.target.closest('[data-guest-reject]');
          if (noBtn) {
            ev.preventDefault();
            var noRes = ctx.actions.respondGuest(noBtn.getAttribute('data-guest-reject'), false);
            if (noRes && noRes.ok) UI.toast('신청을 거절했어요 · 정원은 그대로예요');
            else if (noRes && noRes.reason === 'done') UI.toast('이미 답한 신청이에요');
            else UI.toast('거절하지 못했어요', 'error');
            if (noRes && noRes.ok) openMembers(ctx, postId);
            return;
          }
          var b = ev.target.closest('[data-vite-member]');
          if (!b) return;
          ev.preventDefault();
          var key = b.getAttribute('data-vite-member');
          if (key && BM.views.profile) BM.views.profile.open(key, ctx);
        });
      }
    });
  }

  /* 참여 신청 편지지 — 한마디를 적어 보내면 글쓴이의 채팅 > 받은 게스트 신청에 도착합니다.
   * 기본 문구를 미리 채워 두고, 고쳐서 보낼 수 있게 합니다(최대 80자). */
  function applySheet(ctx, postId) {
    var state = ctx.store.state;
    var post = (state.data.posts || []).filter(function (p) { return String(p.id) === String(postId); })[0];
    if (!post) { UI.toast('글을 찾지 못했어요', 'error'); return; }
    var m = post.meet || D.normalizeMeet(null);
    var line = D.meetText(m);
    var draft = D.GUEST.noteDefault;
    var body = '<div class="applysheet">' +
      '<p class="applysheet__post">' + UI.icon('bolt') + '<b>' + U.esc(post.nick || '글쓴이') + '</b>님의 ' + U.esc(D.MEET.cardLabel) +
      (line ? '<small>' + U.esc(line) + '</small>' : '') + '</p>' +
      '<label class="applysheet__f"><span>한마디 <small>' + D.GUEST.noteMax + '자까지</small></span>' +
      '<input type="text" maxlength="' + D.GUEST.noteMax + '" data-guest-note enterkeyhint="send" value="' + U.esc(draft) + '" placeholder="' + U.esc(D.GUEST.noteDefault) + '"></label>' +
      '<p class="applysheet__hint">' + UI.icon('clock') + '보내면 글쓴이에게 편지지가 가요. 수락되면 이 글의 단체방에서 대화할 수 있어요.</p>' +
      '<div class="row gap8 mt8">' +
      '<button type="button" class="btn btn--ghost grow" data-close="1">취소</button>' +
      '<button type="button" class="btn btn--primary grow" data-guest-send="' + U.esc(post.id) + '">' + UI.icon('send') + '신청 보내기</button>' +
      '</div></div>';
    UI.openSheet({
      title: '참여 신청',
      body: body,
      onMount: function (wrap) {
        var go = function () {
          var inp = wrap.querySelector('[data-guest-note]');
          var res = ctx.actions.applyGuest(postId, inp ? inp.value : '');
          if (res && res.ok) {
            UI.closeSheet();
            UI.toast('신청 편지지를 보냈어요 · 글쓴이가 수락하면 알려 드릴게요');
            UI.haptic(12);
            return;
          }
          if (res && res.reason === 'pending') UI.toast('이미 신청했어요 · 글쓴이의 답을 기다리는 중이에요');
          else if (res && res.reason === 'accepted') UI.toast('이미 수락된 신청이에요 · 단체방으로 들어가세요');
          else if (res && res.reason === 'ended') UI.toast('일시가 지난 모집이에요 · 참여 신청을 받지 않아요', 'error');
          else if (res && res.reason === 'closed') UI.toast('정원이 다 찼어요', 'error');
          else if (res && res.reason === 'mine') UI.toast('내 글에는 신청할 수 없어요');
          else if (res && res.reason === 'no_login') UI.toast('로그인하면 참여 신청을 보낼 수 있어요', 'error');
          else if (res && res.reason === 'locked') UI.toast('잠시만요, 보내는 중이에요');
          else UI.toast('신청을 보내지 못했어요', 'error');
        };
        wrap.addEventListener('click', function (ev) {
          if (ev.target.closest('[data-guest-send]')) { ev.preventDefault(); go(); return; }
        });
        wrap.addEventListener('keydown', function (ev) {
          if (ev.key !== 'Enter') return;
          if (!ev.target.closest('[data-guest-note]')) return;
          ev.preventDefault();
          go();
        });
      }
    });
  }

  /* 참여 문의 문구 — 한 줄 입력창에 들어가도록 일시는 짧게(날짜만) */
  function inquiryDraft(post) {
    var when = post && post.meet && post.meet.when ? String(post.meet.when) : '';
    if (when.length > 16) when = '';
    return withWhen(D.MEET.topic + ' 참여하고 싶어요!', when);
  }

  /* 말머리가 '게스트 모집'일 때만 보이는 선택 입력칸 (전부 비워 두어도 그냥 글이 됩니다)
   * bm-v1.40.1: '게스트비' 칸과 빠른 선택 칩(없음·5천원·1만원) — 비워 두어도 올라갑니다. */
  function feeChips(cur) {
    return D.MEET.feeChips.map(function (v) {
      var on = String(cur || '') === v;
      return '<button type="button" class="chip chip--sm' + (on ? ' is-on' : '') + '" data-vitefee-val="' + U.esc(v) + '"' +
        ' aria-pressed="' + (on ? 'true' : 'false') + '">' + U.esc(v) + '</button>';
    }).join('');
  }

  /* 몇 명 빠른 선택 칩 (bm-v1.84.0) — 언제·게스트비처럼 2·4·6명을 한 번에
   *  · 누르면 칸에 그대로 적히고, 같은 칩을 다시 누르면 지웁니다. */
  var CAP_CHIPS = ['2', '4', '6'];
  function capChips(cur) {
    var v = String(cur == null ? '' : cur).replace(/[^0-9]/g, '');
    return CAP_CHIPS.map(function (n) {
      var on = v === n;
      return '<button type="button" class="chip chip--sm' + (on ? ' is-on' : '') + '" data-vitecap-val="' + n + '"' +
        ' aria-pressed="' + (on ? 'true' : 'false') + '">' + n + '명</button>';
    }).join('');
  }

  /* 칸에 적힌 값에 맞춰 몇 명 칩의 켜짐만 바꿉니다 (포커스 유지) */
  function syncCapChips(root, val) {
    var host = root.querySelector('[data-vitecap]');
    if (!host) return;
    var v = String(val == null ? '' : val).replace(/[^0-9]/g, '');
    UI.$$('.chip', host).forEach(function (b) {
      var on = String(b.getAttribute('data-vitecap-val') || '') === v;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  /* 모집 급수 칩 (2026-11-30 → 2026-12-16 점심 점검 ③) — 초심·D조·C조처럼 동호인이 가장 먼저 보는 조건.
   *  · '무관'은 빈 값이 기본이라 눈러도 아무것도 안 적은 것과 같습니다.
   *  · 2026-12-16 — 단일 급수 옆에 자주 구하는 인접 급수 범위(초심~D조 · D조~C조 · C조~B조 · B조~A조 이상)를
   *    한 번에 누를 수 있는 칩으로 더합니다. 같은 칩을 다시 누르면 지움. */
  var LEVEL_CHIPS = (D.MEET && D.MEET.levelChips) || ['무관', '초심', 'D조', 'C조', 'B조', 'A조 이상'];
  var LEVEL_RANGES = (D.MEET && D.MEET.levelRanges) || ['초심~D조', 'D조~C조', 'C조~B조', 'B조~A조 이상'];
  function levelChips(cur) {
    var v = String(cur || '');
    var single = LEVEL_CHIPS.map(function (lv) {
      var val = lv === '무관' ? '' : lv;
      var on = val === v;
      return '<button type="button" class="chip chip--sm' + (on ? ' is-on' : '') + '" data-vitelevel-val="' + U.esc(val) + '"' +
        ' aria-pressed="' + (on ? 'true' : 'false') + '">' + U.esc(lv) + '</button>';
    }).join('');
    var ranges = LEVEL_RANGES.map(function (rv) {
      var on = rv === v;
      return '<button type="button" class="chip chip--sm chip--range' + (on ? ' is-on' : '') + '" data-vitelevel-val="' + U.esc(rv) + '"' +
        ' aria-pressed="' + (on ? 'true' : 'false') + '" title="인접 급수 범위로 모집">' + U.esc(rv) + '</button>';
    }).join('');
    return single + '<span class="vitelevel__lab" aria-hidden="true">범위</span>' + ranges;
  }

  function syncLevelChips(root, val) {
    var host = root.querySelector('[data-vitelevel]');
    if (!host) return;
    UI.$$('.chip', host).forEach(function (b) {
      var on = String(b.getAttribute('data-vitelevel-val') || '') === String(val == null ? '' : val);
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  /* 날짜·시간 칸 → 글자 한 줄. 칸을 바꿀 때마다 글자 칸과 칩만 맞춥니다 */
  function syncWhen(root, ctx) {
    var box = root.querySelector('[data-vitewhenbox]');
    if (!box || !ctx || !ctx.actions) return '';
    var date = box.querySelector('[data-vitewhen="date"]');
    var start = box.querySelector('[data-vitewhen="start"]');
    var end = box.querySelector('[data-vitewhen="end"]');
    var text = D.meetWhen.compose(date && date.value, start && start.value, end && end.value);
    /* 2026-11-30 — 빈 '모집 일시' 입력칸이 날짜·시간 칸 밑에 겹쳐 있던 것을 없앴습니다.
     *  · 이제 같은 값을 한 줄 안내(읽기 전용)로만 보여 줍니다 — 쓸 곳은 위의 날짜·시간 칸 하나. */
    paintWhenOut(root, text);
    ctx.actions.setComposerMeet('when', text);
    var cur = { date: (date && date.value) || '', start: (start && start.value) || '', end: (end && end.value) || '' };
    paintWhen(root, cur);
    /* 2026-12-06 저녁 — 날짜를 바꾸면 시간 칩의 '지남'도 함께 다시 칠합니다
     * (오늘 → 내일로 바꾸면 같은 14:00~16:00 이 다시 골라집니다). */
    paintTimeChips(root, cur);
    paintPastNote(root, cur);
    return text;
  }

  /* 일시 한 줄 안내 — 값이 없으면 안내 문구 */
  function paintWhenOut(root, text) {
    var out = root.querySelector('[data-vitewhen-out]');
    if (!out) return;
    var t = String(text == null ? '' : text).trim();
    out.textContent = t ? '📅 ' + t : '날짜·시간을 고르면 여기에 한 줄로 정리돼요';
    out.classList.toggle('is-empty', !t);
  }

  /* 손으로 적은 글자 → 날짜·시간 칸과 칩 (옛 글·다른 기기에서 넘어온 글자용)
   *  2026-11-30 — 화면의 '모집 일시' 입력칸은 없어졌지만, 예전에 적은 글자를
   *  칸으로 되돌리는 계산은 읽기 도구로 남겨 둡니다. */
  function whenFromText(root, ctx, text) {
    var parsed = D.meetWhen.parse(text);
    var box = root.querySelector('[data-vitewhenbox]');
    if (!box) return;
    ['date', 'start', 'end'].forEach(function (k) {
      var inp = box.querySelector('[data-vitewhen="' + k + '"]');
      if (inp && parsed[k]) inp.value = parsed[k];
    });
    paintWhen(root, parsed);
    paintWhenOut(root, text);
    if (ctx && ctx.actions) ctx.actions.setComposerMeet('when', text);
  }

  /* 날짜·시간 칩의 켜짐만 바꿉니다 (화면을 다시 그리지 않음 → 포커스 유지) */
  function paintWhen(root, cur) {
    var box = root.querySelector('[data-vitewhenbox]');
    if (!box) return;
    var day = cur && cur.date ? cur.date : '';
    UI.$$('[data-viteday-quick]', box).forEach(function (b) {
      var on = !!day && b.getAttribute('data-viteday-quick') === day;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    var s = D.meetWhen.time(cur && cur.start);
    var e = D.meetWhen.time(cur && cur.end);
    var range = (s && e) ? (s + '~' + e) : '';
    UI.$$('[data-vitetime-quick]', box).forEach(function (b) {
      var on = !!range && b.getAttribute('data-vitetime-quick') === range;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  /* 칸에 적힌 값에 맞춰 칩의 켜짐만 바꿉니다 (화면을 다시 그리지 않음 → 포커스 유지) */
  function syncFeeChips(root, val) {
    var host = root.querySelector('[data-vitefee]');
    if (!host) return;
    UI.$$('.chip', host).forEach(function (b) {
      var on = String(b.getAttribute('data-vitefee-val') || '') === String(val == null ? '' : val);
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  /* ---------- 모집 일시 고르기 (bm-v1.48.0) ----------
   * 예전에는 '11/23(월) 19:00~21:00'을 손으로 쳤습니다. 이제 칩·칸으로 고르면
   * 같은 글자가 만들어져 지금 그대로 meet.when 한 칸에 들어갑니다(카드·지도·신청 호환).
   *  · 칸을 바꿀 때마다 화면을 다시 그리지 않고 글자 칸·칩만 맞춥니다(포커스 유지). */
  function whenQuickChips(cur, now) {
    return D.meetWhen.quickDates(now).map(function (q) {
      var on = !!cur.date && cur.date === q.date;
      return '<button type="button" class="chip chip--sm' + (on ? ' is-on' : '') + '"' +
        ' data-viteday-quick="' + U.esc(q.date) + '" aria-pressed="' + (on ? 'true' : 'false') + '">' +
        U.esc(q.label) + '<i class="vitewhen__d">' + U.esc(q.day) + '</i></button>';
    }).join('');
  }

  /* 자주 치는 시간대 칩 — '오늘'의 이미 지난 시간대는 눌러도 채워지지 않게 흐리게 표시합니다.
   *  2026-12-06 저녁 점검: 18시가 넘었는데 14:00~16:00 이 그대로 골라져 지난 모집이 올라갔습니다.
   *  · 날짜가 앞날이면(내일 등) 모든 시간대가 다시 골라집니다. */
  function whenTimeChips(cur, now) {
    var nowv = (now instanceof Date && !isNaN(now.getTime())) ? now : new Date();
    var nowRange = (cur.start && cur.end) ? (cur.start + '~' + cur.end) : '';
    return D.meetWhen.quickTimes.map(function (v) {
      var parts = String(v).split('~');
      var past = D.meetWhen.past(cur && cur.date, parts[0], nowv);
      var on = v === nowRange;
      return '<button type="button" class="chip chip--sm' + (on ? ' is-on' : '') + (past ? ' is-past' : '') + '"' +
        ' data-vitetime-quick="' + U.esc(v) + '" aria-pressed="' + (on ? 'true' : 'false') + '"' +
        (past ? ' aria-disabled="true" title="이미 지난 시간이에요"' : '') + '>' +
        U.esc(v) + (past ? '<i class="chip__tag">지남</i>' : '') + '</button>';
    }).join('');
  }

  /* 시간 칩의 켜짐·지남만 다시 칠합니다 (화면을 다시 그리지 않음 → 입력 포커스 유지) */
  function paintTimeChips(root, cur, now) {
    var host = root.querySelector('[data-vitetime]');
    if (!host) return;
    var html = whenTimeChips(cur, now);
    if (host.innerHTML !== html) host.innerHTML = html;
  }

  /* 고른 일시가 지난 때면 칸 바로 아래에 한 줄로 알려 줍니다 */
  function paintPastNote(root, cur, now) {
    var el = root.querySelector('[data-vitewhen-past]');
    if (!el) return;
    var past = D.meetWhen.past(cur && cur.date, cur && cur.start, now);
    el.hidden = !past;
    el.textContent = past ? '이미 지난 시간이에요 · 다른 시간이나 내일을 골라 주세요' : '';
  }

  /* ---------- '⚡ 번개' 글쓰기 빠른 선택 (2026-12-09 12:00 점검) ----------
   * "급히 한 게임 구할 때 시간·장소를 손으로 쳐야 한다"는 점검. 말머리를 '⚡ 번개'로 고르면
   * 오늘/내일 시간 칩과 내 체육관 칩을 바로 띄웁니다.
   *  · 누르면 고른 값만 바뀌고(화면 다시 안 그림 → 글자 치던 커서 유지), 같은 칩을 다시 누르면 지움.
   *  · 고른 값은 한 줄로 미리 보이고, 올리면 본문 앞머리에 그대로 붙습니다(D.boltBody). */
  function boltWhenChips(cur, now) {
    return D.boltQuickWhens(now).map(function (q) {
      var on = String(cur || '') === q.value;
      return '<button type="button" class="chip chip--sm' + (on ? ' is-on' : '') + (q.past ? ' is-past' : '') + '"' +
        ' data-boltwhen-val="' + U.esc(q.value) + '" aria-pressed="' + (on ? 'true' : 'false') + '"' +
        (q.past ? ' aria-disabled="true" title="이미 지난 시간이에요"' : '') + '>' +
        U.esc(q.label) + (q.past ? '<i class="chip__tag">지남</i>' : '') + '</button>';
    }).join('');
  }

  /* 내 체육관 칩 — 프로필 '주 체육관'·즐겨찾기를 먼저, 없으면 아무것도 그리지 않습니다 */
  function boltGymChips(state, cur) {
    var list = gymQuickPicks(state).slice(0, 4);
    if (!list.length) return '<span class="muted sm">MY › 내 체육관을 정해 두면 여기서 한 번에 골라요</span>';
    return list.map(function (q) {
      var on = q.name === String(cur || '');
      return '<button type="button" class="chip chip--sm' + (on ? ' is-on' : '') + '"' +
        ' data-boltgym-val="' + U.esc(q.name) + '" aria-pressed="' + (on ? 'true' : 'false') + '">' +
        U.esc(q.name) + ' <small>' + U.esc(GYM_PICK_LABEL[q.kind] || '') + '</small></button>';
    }).join('');
  }

  /* 2026-12-11 12:00 점검 — 번개 글쓰기에 '몇 명'·'급수' 원터치 칩.
   *  · 급히 올릴 때 "복식 4명, C조면 충분해요"를 손으로 치지 않게 하는 것이 목적입니다.
   *  · 고른 값은 올릴 때 본문 앞머리에 '4명 · 급수 C조'로 붙습니다(새 칸 없음). */
  function boltCapChips(cur) {
    var v = String(cur == null ? '' : cur).replace(/[^0-9]/g, '');
    return D.BOLT_QUICK.caps.map(function (n) {
      var on = v === n;
      return '<button type="button" class="chip chip--sm' + (on ? ' is-on' : '') + '"' +
        ' data-boltcap-val="' + n + '" aria-pressed="' + (on ? 'true' : 'false') + '">' + n + '명</button>';
    }).join('');
  }

  function boltLevelChips(cur) {
    var v = String(cur || '');
    return LEVEL_CHIPS.map(function (lv) {
      var val = lv === '무관' ? '' : lv;
      var on = val === v;
      return '<button type="button" class="chip chip--sm' + (on ? ' is-on' : '') + '"' +
        ' data-boltlevel-val="' + U.esc(val) + '" aria-pressed="' + (on ? 'true' : 'false') + '">' + U.esc(lv) + '</button>';
    }).join('');
  }

  function boltOutText(b) {
    var head = D.boltHead(b);
    return head ? '⚡ ' + head : '시간·체육관·인원·급수를 고르면 글 앞에 한 줄로 붙어요';
  }

  function boltFields(picked, state, now) {
    var on = picked === D.BOLT.topic;
    var nowv = (now instanceof Date && !isNaN(now.getTime())) ? now : new Date();
    var b = D.normalizeBolt((state.ui && state.ui.composerBolt) || {});
    var today = U.ymd(nowv);
    var wp = D.meetWhen.parse(b.when, nowv);
    var customPast = !!(wp.date && D.meetWhen.past(wp.date, wp.start, nowv));
    return '<div class="boltform" data-boltform' + (on ? '' : ' hidden') + '>' +
      '<p class="boltform__t">' + UI.icon('bolt') + U.esc(D.BOLT.label) +
      ' <small>시간·장소·인원만 골라도 올라가요</small></p>' +
      '<p class="boltform__lab">언제</p>' +
      '<div class="chips boltform__chips" data-boltwhen>' + boltWhenChips(b.when, nowv) + '</div>' +
      /* 2026-12-22 저녁 점검 ③ — '오늘 18~21시'·'내일 19시' 고정 칩만으로는 주말이나 다른 시간대를 고를 수 없었습니다.
       *  빠른 칩은 그대로 두고, 바로 아래에 날짜·시간 직접 입력칸을 둡니다(같은 composerBolt.when 하나를 고칩니다).
       *  날짜·시간을 고르면 '12/26(토) 19:00' 모양으로 when 에 들어가고, 빠른 칩과는 서로 대치됩니다. */
      '<div class="boltform__custom" data-boltcustom>' +
      '<p class="boltform__lab">직접 고르기 <small>주말·다른 시간도 날짜·시간으로</small></p>' +
      '<div class="boltform__whenrow">' +
      '<input type="date" class="boltform__date" data-boltdate min="' + U.esc(today) + '"' +
      ' value="' + U.esc(wp.date || today) + '" aria-label="날짜 직접 고르기">' +
      '<input type="time" class="boltform__time" data-bolttime step="1800"' +
      ' value="' + U.esc(wp.start || '') + '" aria-label="시간 직접 고르기">' +
      '</div>' +
      '<p class="boltform__past" data-boltpast' + (customPast ? '' : ' hidden') + '>' +
        (customPast ? '이미 지난 시간이에요 · 다른 시간이나 날짜를 골라 주세요' : '') + '</p>' +
      '</div>' +
      '<p class="boltform__lab">어디서</p>' +
      '<div class="chips boltform__chips" data-boltgyms>' + boltGymChips(state, b.place) + '</div>' +
      /* 2026-12-19 18:00 점검 — 내 체육관 칩 하나만 떠서 다른 구장이나 직접 장소를 고를 길이 없었습니다.
       *  · 칩 아래에 직접 입력칸(등록 체육관 추천 포함)과 '다른 체육관 찾기'(체육관 지도 고르기)를 둡니다.
       *  · 칩·입력칸·지도 고르기 모두 같은 composerBolt.place 하나를 고칩니다. */
      '<div class="boltform__place">' +
      '<input type="text" class="boltform__inp" maxlength="30" data-boltplace enterkeyhint="next"' +
      ' autocomplete="off" list="bm-gym-names" placeholder="다른 체육관·장소 직접 입력"' +
      ' aria-label="어디서 직접 입력" value="' + U.esc(b.place || '') + '">' +
      '<button type="button" class="boltform__pick" data-act="pick-bolt-gym" aria-label="다른 체육관 찾기">' +
      UI.icon('pin') + '다른 체육관 찾기</button>' +
      '</div>' +
      /* 2026-12-11 12:00 점검 — 인원·급수 원터치 칩 */
      '<p class="boltform__lab">몇 명</p>' +
      '<div class="chips boltform__chips" data-boltcaps>' + boltCapChips(b.cap) + '</div>' +
      '<p class="boltform__lab">급수</p>' +
      '<div class="chips boltform__chips" data-boltlevels>' + boltLevelChips(b.level) + '</div>' +
      '<p class="boltform__out' + (D.boltFilled(b) ? '' : ' is-empty') + '" data-boltout>' +
        U.esc(boltOutText(b)) + '</p>' +
      '</div>';
  }

  /* 칩의 켜짐과 미리보기 한 줄만 다시 칩니다 (화면을 다시 그리지 않아 글자 치던 커서가 그대로) */
  function paintBolt(root, b) {
    if (!root) return;
    var n = D.normalizeBolt(b || {});
    UI.$$('[data-boltwhen-val]', root).forEach(function (el) {
      var on = el.getAttribute('data-boltwhen-val') === n.when;
      el.classList.toggle('is-on', on);
      el.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    UI.$$('[data-boltgym-val]', root).forEach(function (el) {
      var on = el.getAttribute('data-boltgym-val') === n.place;
      el.classList.toggle('is-on', on);
      el.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    UI.$$('[data-boltcap-val]', root).forEach(function (el) {
      var on = el.getAttribute('data-boltcap-val') === n.cap;
      el.classList.toggle('is-on', on);
      el.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    UI.$$('[data-boltlevel-val]', root).forEach(function (el) {
      var on = el.getAttribute('data-boltlevel-val') === n.level;
      el.classList.toggle('is-on', on);
      el.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    var out = root.querySelector('[data-boltout]');
    if (out) {
      out.textContent = boltOutText(n);
      out.classList.toggle('is-empty', !D.boltFilled(n));
    }
    /* '어디서' 직접 입력칸도 칩·지도 고르기와 같은 값을 보여 줍니다(입력 중 커서는 건드리지 않음) */
    var placeInp = root.querySelector('[data-boltplace]');
    var activeNow = typeof document !== 'undefined' ? document.activeElement : null;
    if (placeInp && activeNow !== placeInp && placeInp.value !== n.place) placeInp.value = n.place;
    /* 2026-12-22 저녁 점검 ③ — 직접 고른 날짜·시간칸도 같은 when 값을 보여 줍니다.
     *  빠른 칩을 누르면(예: '오늘 19시') 날짜는 오늘·시간은 비움으로 돌아가고,
     *  직접 고른 값이 이미 지난 때면 칸 아래 한 줄로 알려 줍니다. */
    var nowv = new Date();
    var wp = D.meetWhen.parse(n.when, nowv);
    var dateInp = root.querySelector('[data-boltdate]');
    var timeInp = root.querySelector('[data-bolttime]');
    if (dateInp && activeNow !== dateInp && dateInp.value !== (wp.date || U.ymd(nowv))) dateInp.value = wp.date || U.ymd(nowv);
    if (timeInp && activeNow !== timeInp && timeInp.value !== (wp.start || '')) timeInp.value = wp.start || '';
    var pastNote = root.querySelector('[data-boltpast]');
    if (pastNote) {
      var isPast = !!(wp.date && D.meetWhen.past(wp.date, wp.start, nowv));
      pastNote.hidden = !isPast;
      pastNote.textContent = isPast ? '이미 지난 시간이에요 · 다른 시간이나 날짜를 골라 주세요' : '';
    }
  }

  /* 2026-12-22 저녁 점검 ③ — 직접 고른 날짜·시간 → composerBolt.when('12/26(토) 19:00' 등).
   *  빠른 칩과 같은 값 하나를 고치므로, 둘 중 하나를 고르면 다른 쪽 표시는 꺼집니다. */
  function syncBoltCustom(root, ctx) {
    var dInp = root.querySelector('[data-boltdate]');
    var tInp = root.querySelector('[data-bolttime]');
    var w = D.meetWhen.compose(dInp ? dInp.value : '', tInp ? tInp.value : '', '');
    var cur = D.normalizeBolt((ctx.store.state.ui && ctx.store.state.ui.composerBolt) || {});
    ctx.actions.setComposerBolt('when', w);
    paintBolt(root, { when: w, place: cur.place, cap: cur.cap, level: cur.level });
    return w;
  }

  function meetFields(picked, state, now) {
    var nowv = (now instanceof Date && !isNaN(now.getTime())) ? now : new Date();
    var m = (state.ui && state.ui.composerMeet) || {};
    var on = picked === D.MEET.topic;
    var cur = D.meetWhen.parse(m.when, nowv);
    var today = U.ymd(nowv);
    /* 날짜 칸은 아무것도 고르지 않아도 '오늘'이 채워져 있습니다(달력 min=오늘).
     * 그래서 지난 시간 판단도 화면에 보이는 날짜(오늘)로 합니다 — 첫 화면에서 14:00 이 그대로 골라지던 문제. */
    var day = cur.date || today;
    var pastNow = D.meetWhen.past(day, cur.start, nowv);
    return '<div class="viteform" data-viteform' + (on ? '' : ' hidden') + '>' +
      '<p class="viteform__t">' + UI.icon('bolt') + U.esc(D.MEET.cardLabel) + ' <small>비워 두어도 올라가요</small></p>' +
      '<div class="viteform__grid">' +
      '<div class="viteform__f viteform__f--wide vitewhen" data-vitewhenbox>' +
      '<span>언제 <small>날짜·시간을 눌러서 골라요</small></span>' +
      '<div class="chips viteform__chips vitewhen__quick" data-viteday>' + whenQuickChips(cur, nowv) + '</div>' +
      '<div class="vitewhen__row">' +
      '<input type="date" class="vitewhen__date" data-vitewhen="date" min="' + U.esc(today) + '"' +
      ' value="' + U.esc(cur.date || today) + '" aria-label="모집 날짜">' +
      '<div class="vitewhen__times">' +
      '<input type="time" class="vitewhen__time" data-vitewhen="start" step="1800"' +
      ' value="' + U.esc(cur.start) + '" aria-label="시작 시간">' +
      '<span class="vitewhen__tilde" aria-hidden="true">~</span>' +
      '<input type="time" class="vitewhen__time" data-vitewhen="end" step="1800"' +
      ' value="' + U.esc(cur.end) + '" aria-label="끝 시간">' +
      '</div></div>' +
      '<div class="chips viteform__chips vitewhen__quick" data-vitetime>' + whenTimeChips({ date: day, start: cur.start, end: cur.end }, nowv) + '</div>' +
      /* 2026-12-06 저녁 점검 — 지난 시간을 골랐을 때 칸 바로 아래 한 줄 (기본은 숨김) */
      '<p class="vitewhen__past" data-vitewhen-past' + (pastNow ? '' : ' hidden') + '>' +
        (pastNow ? '이미 지난 시간이에요 · 다른 시간이나 내일을 골라 주세요' : '') + '</p>' +
      '<p class="vitewhen__out' + (m.when ? '' : ' is-empty') + '" data-vitewhen-out>' +
        (m.when ? '📅 ' + U.esc(m.when) : '날짜·시간을 고르면 여기에 한 줄로 정리돼요') + '</p>' +
      '</div>' +
      '<div class="viteform__f viteform__f--wide"><span>' + U.esc(D.MEET.levelLabel) + ' <small>동호인이 먼저 보는 조건 · 범위로도 골라요</small></span>' +
      '<div class="chips viteform__chips vitelevel" data-vitelevel>' + levelChips(m.level) + '</div>' +
      '</div>' +
      '<label class="viteform__f"><span>몇 명</span>' +
      '<input type="text" inputmode="numeric" maxlength="3" data-vitefield="cap" enterkeyhint="next" placeholder="6" value="' + U.esc(m.cap || '') + '"></label>' +
      '<div class="chips viteform__chips vitecap" data-vitecap>' + capChips(m.cap) + '</div>' +
      '<label class="viteform__f viteform__f--wide"><span>어디 체육관</span>' +
      '<input type="text" maxlength="30" data-vitefield="place" placeholder="동네 체육관 이름" value="' + U.esc(m.place || '') + '">' +
      '<button type="button" class="viteform__pick" data-act="pick-gym">' + UI.icon('pin') + '지도에서 고르기</button></label>' +
      guestGymQuick(state, m.place) +
      '<label class="viteform__f viteform__f--wide"><span>게스트비</span>' +
      '<input type="text" maxlength="12" data-vitefield="fee" enterkeyhint="done" placeholder="없음 또는 1만원" value="' + U.esc(m.fee || '') + '"></label>' +
      '<div class="chips viteform__chips" data-vitefee>' + feeChips(m.fee) + '</div>' +
      '</div></div>';
  }

  /* ---------- 체육관 이름 빠른 선택 (2026-12-02) ----------
   * "체육관 이름을 매번 직접 쳐야 하고, 오타를 내면 구장별 모음과 끊긴다"는 18시 점검 지적.
   *  · 내 주 체육관(프로필 '주 체육관') → 즐겨찾기 → 최근 후기한 곳 순서로 빠른 선택 칩을 두고,
   *  · 120곳 목록을 글자에 맞춰 추천하며(직접 입력도 그대로 가능),
   *  · 입력한 이름이 등록 체육관과 이어지는지 한 줄로 알려 줍니다. */
  function myClubName(state) {
    var key = (state && state.me && state.me.key) || '';
    var mp = ((state && state.data && state.data.matchProfiles) || [])
      .filter(function (m) { return m.userKey === key; })[0] || {};
    return String(mp.club || (state && state.me && state.me.club) || '').trim();
  }

  function favGymNames(state) {
    if (!BM.gyms || !BM.gyms.favorites) return [];
    var scope = String((state && state.me && state.me.key) || 'guest').toLowerCase();
    return (BM.gyms.favorites(scope) || []).map(function (id) {
      var v = BM.gyms.get(id);
      return v ? v.name : '';
    }).filter(Boolean);
  }

  /* 최근에 이 사람이 후기로 남긴 체육관 — 같은 곳을 또 가는 일이 많아 먼저 보여 줍니다 */
  function recentGymReviewNames(state, n) {
    var seen = {}, out = [];
    ((state && state.data && state.data.posts) || []).forEach(function (p) {
      var g = D.gymReviewOf(p);
      if (!g || !g.name || seen[g.name]) return;
      seen[g.name] = true;
      out.push(g.name);
    });
    return out.slice(0, n || 3);
  }

  function gymQuickPicks(state) {
    var out = [], seen = {};
    function add(name, kind) {
      var n = String(name || '').trim();
      if (!n || seen[n] || out.length >= 6) return;
      seen[n] = true;
      out.push({ name: n, kind: kind });
    }
    add(myClubName(state), 'home');
    favGymNames(state).forEach(function (n) { add(n, 'fav'); });
    recentGymReviewNames(state, 3).forEach(function (n) { add(n, 'recent'); });
    return out;
  }

  var GYM_PICK_LABEL = { home: '내 체육관', fav: '즐겨찾기', recent: '최근' };

  function gymQuickChips(state, name, attr) {
    var at = attr || 'data-gymquick-pick';
    var list = gymQuickPicks(state);
    if (!list.length) return '';
    return '<div class="chips gymform__quick" data-gymquick>' + list.map(function (q) {
      var on = q.name === name;
      return '<button type="button" class="chip chip--sm gymform__qb' + (on ? ' is-on' : '') + '"' +
        ' ' + at + '="' + U.esc(q.name) + '" aria-pressed="' + (on ? 'true' : 'false') + '">' +
        '<small>' + U.esc(GYM_PICK_LABEL[q.kind] || '') + '</small><span>' + U.esc(q.name) + '</span></button>';
    }).join('') + '</div>';
  }

  /* 게스트 모집의 '어디 체육관' — 체육관 후기와 같은 내 체육관·즐겨찾기 원터치 (2026-12-06 저녁 점검)
   *  · 전에는 [지도에서 고르기]만 있어 매번 지도를 열거나 이름을 처야 했습니다.
   *  · 체육관 후기의 빠른 선택(gymQuickPicks)과 같은 목록을 쓰되, 담기는 곳만 모집 칸(place)입니다. */
  function guestGymQuick(state, name) {
    var list = gymQuickPicks(state);
    if (!list.length) return '';
    return '<div class="vitegym" data-vitegym>' +
      '<p class="vitegym__t">' + UI.icon('pin') + '내 체육관·즐겨찾기에서 한 번에</p>' +
      gymQuickChips(state, name, 'data-vitegym-pick') + '</div>';
  }

  /* '어디 체육관' 칩의 켜짐만 맞춥니다 (입력·지도 선택 때 화면을 다시 그리지 않음) */
  function syncGuestGymChips(root, name) {
    if (!root) return;
    UI.$$('[data-vitegym-pick]', root).forEach(function (b) {
      var on = b.getAttribute('data-vitegym-pick') === String(name || '');
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  /* 글자에 맞는 등록 체육관 — 이름이 앞에서 시작하는 곳 → 이름·동네에 포함된 곳 순 */
  function gymSuggestList(query) {
    if (!BM.gyms || !BM.gyms.all) return [];
    var q = String(query || '').replace(/\s+/g, '').toLowerCase();
    if (!q) return [];
    var starts = [], has = [];
    BM.gyms.all().forEach(function (v) {
      var n = String(v.name || '').replace(/\s+/g, '').toLowerCase();
      var a = String(v.area || '').replace(/\s+/g, '').toLowerCase();
      if (n.indexOf(q) === 0) starts.push(v);
      else if (n.indexOf(q) > 0 || a.indexOf(q) >= 0) has.push(v);
    });
    return starts.concat(has).slice(0, 6);
  }

  /* 추천 줄 — 목록에 없는 이름도 '그대로 쓰기'로 계속 쓸 수 있습니다 */
  function gymSuggestHtml(query) {
    var q = String(query || '').trim();
    if (!q) return '';
    var list = gymSuggestList(q);
    var exact = list.some(function (v) { return v.name === q; });
    var rows = list.map(function (v) {
      return '<button type="button" class="gymform__sug-row" data-gymsug-pick="' + U.esc(v.name) + '">' +
        UI.icon('pin') + '<b>' + U.esc(v.name) + '</b><span>' + U.esc(v.area || v.region || '') + '</span></button>';
    }).join('');
    if (!exact) {
      rows += '<button type="button" class="gymform__sug-row gymform__sug-row--keep" data-gymsug-keep="1">' +
        '<b>‘' + U.esc(q) + '’ 그대로 쓰기</b><span>목록에 없어도 올라가요</span></button>';
    }
    return rows;
  }

  /* 입력칸 아래 한 줄 — 등록 체육관과 이어지는지(글에서 이름을 누르면 지도로) 알려 줍니다 */
  function gymNameHint(name) {
    var n = String(name || '').trim();
    if (!n) return '내 체육관·즐겨찾기에서 고르거나, 목록에 없으면 그냥 적어도 돼요';
    var v = (BM.gyms && BM.gyms.matchVenue) ? BM.gyms.matchVenue(n) : null;
    if (v && v.name === n) return '✓ 등록된 체육관 · 눌러서 지도로';
    if (v) return '✓ 지도로 이어지는 체육관';
    return '목록에 없는 체육관도 그대로 올라가요';
  }

  function gymDatalist() {
    if (!BM.gyms || !BM.gyms.all) return '';
    return '<datalist id="bm-gym-names" data-gymlist>' + BM.gyms.all().map(function (v) {
      return '<option value="' + U.esc(v.name) + '">' + U.esc(v.area || v.region || '') + '</option>';
    }).join('') + '</datalist>';
  }

  /* 이름을 골랐거나 쳤을 때 — 화면을 다시 그리지 않고 칩 켜짐·추천·한 줄만 맞춥니다 */
  function syncGymName(root, name) {
    if (!root) return;
    var host = root.querySelector('[data-gymsug]');
    if (host) {
      var html = gymSuggestHtml(name);
      if (host.innerHTML !== html) host.innerHTML = html;
      host.hidden = !html;
    }
    var hint = root.querySelector('[data-gymhint]');
    if (hint) hint.textContent = gymNameHint(name);
    UI.$$('[data-gymquick-pick]', root).forEach(function (b) {
      var on = b.getAttribute('data-gymquick-pick') === String(name || '');
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  /* ---------- '체육관 후기' 작성 칸 (bm-v1.79.0) ----------
   * 말머리를 '체육관 후기'로 골랐을 때만 열립니다(게스트 모집 칸과 같은 방식).
   * 체육관 이름은 한 줄, 바닥·조명·주차·샤워는 세 칩 중 하나 — 다시 누르면 비웁니다.
   * 한 칸도 안 적어도 올라가고(본문만 있는 후기), 적은 것은 글에 구조화해 남습니다. */
  function gymFields(picked, state) {
    var g = D.normalizeGymReview((state.ui && state.ui.composerGym) || {});
    var on = picked === D.GYM_REVIEW.topic;
    return '<div class="gymform" data-gymform' + (on ? '' : ' hidden') + '>' +
      '<p class="gymform__t">' + UI.icon('pin') + U.esc(D.GYM_REVIEW.label) +
      ' <small>바닥·조명·주차·샤워를 한 번씩만 눌러도 올라가요</small></p>' +
      '<label class="gymform__name"><span>체육관 이름</span>' +
      '<input type="text" maxlength="' + D.GYM_REVIEW.nameMax + '" data-gymfield="name" enterkeyhint="next"' +
      ' list="bm-gym-names" autocomplete="off" inputmode="text"' +
      ' placeholder="동네 체육관 이름" value="' + U.esc(g.name || '') + '"></label>' +
      /* 입력칸 바로 아래에 추천 줄 — 치는 동안 눈이 칸에서 떨어지지 않게 */
      '<div class="gymform__sug" data-gymsug hidden></div>' +
      '<p class="gymform__hint" data-gymhint>' + U.esc(gymNameHint(g.name)) + '</p>' +
      gymQuickChips(state, g.name) +
      gymDatalist() +
      D.GYM_REVIEW.fields.map(function (f) {
        return '<div class="gympick" data-gymrow="' + f.key + '">' +
          '<span class="gympick__k">' + U.esc(f.label) + '</span>' +
          '<div class="chips gympick__chips">' + D.GYM_REVIEW.scale.map(function (v) {
            var sel = g[f.key] === v;
            return '<button type="button" class="chip chip--sm gympick__b gympick__b--' + gymTone(v) + (sel ? ' is-on' : '') + '"' +
              ' data-gympick="' + f.key + '" data-gymval="' + U.esc(v) + '" aria-pressed="' + (sel ? 'true' : 'false') + '">' +
              U.esc(v) + '</button>';
          }).join('') + '</div></div>';
      }).join('') +
      '</div>';
  }

  /* 게스트 모집의 '어디 체육관'을 지도에서 고르게 합니다.
   * 고른 이름은 작성 칸(composerMeet.place)에 담기므로 화면을 다시 그려도 남습니다. */
  function openGymPicker(ctx, root) {
    if (!BM.views || !BM.views.gyms) return;
    BM.views.gyms.open(ctx, {
      onPick: function (v) {
        if (!v) return;
        ctx.actions.setComposerMeet('place', v.name);
        var inp = root.querySelector('[data-vitefield="place"]');
        if (inp) inp.value = v.name;
        syncGuestGymChips(root, v.name);
        var last = v.name.charCodeAt(v.name.length - 1);
        var josa = (last >= 0xac00 && last <= 0xd7a3 && (last - 0xac00) % 28 !== 0) ? '을' : '를';
        UI.toast('‘' + v.name + '’' + josa + ' 넣었어요');
        UI.haptic(8);
      }
    });
  }

  /* ⚡ 번개의 '다른 체육관 찾기' — 체육관 고르기 지도를 열어 고른 곳을 composerBolt.place에 넣습니다 */
  function openBoltGymPicker(ctx, root) {
    if (!BM.views || !BM.views.gyms) return;
    BM.views.gyms.open(ctx, {
      onPick: function (v) {
        if (!v) return;
        var cur = D.normalizeBolt((ctx.store.state.ui && ctx.store.state.ui.composerBolt) || {});
        ctx.actions.setComposerBolt('place', v.name);
        var inp = root.querySelector('[data-boltplace]');
        if (inp) inp.value = v.name;
        paintBolt(root, { when: cur.when, place: v.name, cap: cur.cap, level: cur.level });
        var last = v.name.charCodeAt(v.name.length - 1);
        var josa = (last >= 0xac00 && last <= 0xd7a3 && (last - 0xac00) % 28 !== 0) ? '을' : '를';
        UI.toast('‘' + v.name + '’' + josa + ' 넣었어요');
        UI.haptic(8);
      }
    });
  }

  /* ---------- 빈 화면 ----------
   * 첫 방문에 빈 화면만 보이지 않도록, 아직 공유하지 않은 최근 일지를
   * 한 번에 올리는 버튼을 둡니다. 올릴 일지가 없으면 일지 쓰기로 보냅니다.
   * 2026-11-23 저녁 — 저녁에 게스트 모집 글을 올리거나 찾는 동호인이
   * 바로 닿도록 '게스트 모집 글쓰기' 입구를 함께 둡니다(누르면 분류가 게스트 모집으로). */
  function shareableRecord(state) {
    var me = (state.me && state.me.key) || '';
    var shared = {};
    ((state.idx && state.idx.byType && state.idx.byType['소셜']) || []).forEach(function (p) {
      if (p.userKey === me && p.target) shared[String(p.target)] = true;
    });
    var recs = state.data.records || [];
    for (var i = 0; i < recs.length; i++) {
      var r = recs[i];
      if (r && r.id && !shared[String(r.id)]) return r;
    }
    return null;
  }

  function emptyBlock(state) {
    var rec = shareableRecord(state);
    /* 2026-11-30 — 게스트 모집 작성 칸이 이미 열려 있으면 같은 이름의 입구를 또 보여 주지 않습니다 */
    var guestOn = ((state.ui && state.ui.composerTopic) || '자유') === D.MEET.topic;
    var guest = guestOn ? '' : '<button type="button" class="btn btn--ghost btn--sm" data-act="write-guest">' +
      UI.icon('bolt') + '게스트 모집 글쓰기</button>';
    /* 2026-12-04 — '지난 기록 그대로 공유'는 바로 올리지 않고 작성 칸에 채워 둡니다.
     *  이미 채워 두었으면 같은 버튼을 또 보여 주지 않고 어디서 올리는지 알려 줍니다. */
    var fill = (state.ui && state.ui.shareFill && String(state.ui.composer || '').trim()) ? state.ui.shareFill : null;
    var shareBtn = rec
      ? '<button type="button" class="btn btn--primary btn--sm" data-act="share-last">' +
        UI.icon('send') + U.shortDay(rec.date) + ' 기록 그대로 공유</button>'
      : '';
    var fillHint = '<p class="muted sm" data-sharefill-hint>' +
      '위 칸에 ' + U.esc(U.shortDay(rec ? rec.date : '')) + ' 기록을 채워 두었어요. 확인하고 <b>올리기</b>를 눌러 주세요.</p>';
    var action = '<div class="empty__acts">' +
      (rec
        ? (fill ? fillHint + guest : shareBtn + guest +
          '<button type="button" class="linkbtn" data-act="write-log">새 일지 쓰기</button>')
        : '<button type="button" class="btn btn--primary btn--sm" data-act="write-log">' +
          UI.icon('edit') + '일지 쓰고 공유하기</button>' +
          guest) +
      '</div>';
    return UI.emptyState('community', '아직 글이 없어요',
      rec ? '지난 훈련 기록이 그대로 첫 글이 돼요.' : '오늘 훈련을 남기면 첫 글이 돼요.', action);
  }

  /* 2026-12-29 18:00 점검 ③ — 빈 말머리 화면의 단추 이름. 말머리마다 글자에 맞춰
   *  '경기 후기 쓰기' · '용품 쓰기' · '⚡ 번개 쓰기' 처럼 바뀝니다. */
  function writeTopicLabel(topic) {
    var t = D.normalizeTopic(topic);
    if (t === '자유' || t === '전체') return '글 쓰기';
    if (t === D.MEET.topic) return D.MEET.topic + ' 글쓰기';
    return topicLabel(t) + ' 쓰기';
  }

  function filteredEmpty(topic) {
    /* 2026-12-29 18:00 점검 ③ — "이 말머리로 첫 글을 남겨 보세요"라고 안내하면서
     *  글을 쓸 입구는 [전체 글 보기]뿐이라, 위 작성창의 분류를 손으로 바꿔야 했습니다.
     *  말머리 이름을 단 [경기 후기 쓰기]를 함께 두어 누르면 작성 분류를 그 말머리로
     *  바꾸고 작성 칸으로 포커스를 옮깁니다(data-topic-write). */
    var t = D.normalizeTopic(topic);
    var writeBtn = (topic && topic !== '전체')
      ? '<button type="button" class="btn btn--primary btn--sm" data-act="write-topic" data-topic-write="' + U.esc(t) + '">' +
        UI.icon('edit') + U.esc(writeTopicLabel(t)) + '</button>'
      : '';
    var allBtn = '<button type="button" class="btn btn--ghost btn--sm" data-topicall="1">전체 글 보기</button>';
    return UI.emptyState('community', '‘' + topicLabel(topic) + '’ 말머리 글이 아직 없어요', '다른 말머리를 골라 보거나 이 말머리로 첫 글을 남겨 보세요.',
      '<div class="empty__acts">' + writeBtn + allBtn + '</div>');
  }

  function postsHtml(state) {
    var posts = visiblePosts(state);
    if (posts.length) return posts.map(function (p) { return postCard(p, state); }).join('');
    if (!allPosts(state).length) return emptyBlock(state);
    /* 마감돼 내려간 모집 글만 남았을 때는 '글이 없다'가 아니라 이유를 알려 줍니다 */
    if (closedHiddenCount(state)) {
      return UI.emptyState('community', '지금은 모집 중인 글이 없어요',
        '정원이 다 찬 모집 글은 커뮤니티에서 자동으로 내려가요. 자리가 나면 다시 올라옵니다.',
        topicFilter === '전체' ? '' : '<button type="button" class="btn btn--ghost btn--sm mt8" data-topicall="1">전체 글 보기</button>');
    }
    return filteredEmpty(topicFilter);
  }

  function topicFilterBar() {
    return '<div class="chips topicbar" data-topicfilterbar data-tag="' + U.esc(topicFilter) + '" data-edge="start">' +
      topicChips(topicFilter, 'data-topicfilter', true) + '</div>';
  }

  function paintTopicFilter(root, state) {
    var host = root.querySelector('[data-topicfilterbar]');
    if (host) {
      host.innerHTML = topicChips(topicFilter, 'data-topicfilter', true);
      host.setAttribute('data-tag', topicFilter);
    }
    var region = root.querySelector('[data-region="posts"]');
    if (region) { postsHtmlLast = postsHtml(state); region.innerHTML = postsHtmlLast; }
    revealFilterChip(root, true);
  }

  var view = {
    title: '커뮤니티',
    /* opts.now — 점검·테스트에서 '지금'을 고정해 지난 시간 칩을 확인할 때만 넘깁니다 */
    render: function (state, opts) {
      var picked = state.ui.composerTopic || '자유';
      var now = (opts && opts.now) || null;
      var logFill = logFillHtml(state, picked);
      return '' +
        '<section class="card card--composer">' +
        '<div class="row">' + UI.avatar({ theme: state.me && state.me.theme }, 34) +
        '<textarea rows="1" data-composer placeholder="' + U.esc(composerHint(picked)) + '" maxlength="300">' + U.esc(state.ui.composer || '') + '</textarea></div>' +
        '<div class="topicpick-line" data-topicpick data-open="' + (pickOpen ? 'true' : 'false') + '">' +
        topicToggleHtml(picked) +
        '<div class="chips topicpick" data-topics data-tag="' + U.esc(picked) + '">' + topicChips(picked, 'data-topic', false) + '</div>' +
        '<p class="topicpick__hint" data-topichint>' + U.esc(topicHint(picked)) + '</p></div>' +
        '<div data-topicguidehost' + (topicGuide(picked) ? '' : ' hidden') + '>' + topicGuide(picked) + '</div>' +
        '<div class="logfill" data-logfill' + (logFill ? '' : ' hidden') + '>' + logFill + '</div>' +
        meetFields(picked, state, now) +
        boltFields(picked, state, now) +
        gymFields(picked, state) +
        '<div class="row between mt8"><span class="muted sm">욕설·비방은 자제해 주세요</span>' +
        '<button class="btn btn--primary btn--sm" data-act="post">' + UI.icon('send') + '올리기</button></div>' +
        '</section>' +
        topicFilterBar() +
        '<div class="seg seg--wide seg--sort" role="group" aria-label="정렬 기준" data-sort>' +
        '<button class="seg__btn' + (sortMode === 'new' ? ' is-on' : '') + '" data-sortval="new"' +
        ' aria-pressed="' + (sortMode === 'new' ? 'true' : 'false') + '">최신</button>' +
        '<button class="seg__btn' + (sortMode === 'hot' ? ' is-on' : '') + '" data-sortval="hot"' +
        ' aria-pressed="' + (sortMode === 'hot' ? 'true' : 'false') + '">인기</button>' +
        '</div>' +
        '<section class="card card--flush" data-region="posts">' +
        postsHtml(state) +
        '</section>';
    },

    mount: function (root, ctx) {
      /* 새 화면을 그렸으니 '마지막 HTML' 기억도 비웁니다(첫 update 에서 한 번만 다시 그림) */
      postsHtmlLast = null;
      /* bm-v1.160.0 — 한 줄 가로 스크롤로 바뀐 거르기 칩 바:
       * 옆으로 밀면 끝에 닿았는지에 맞춰 오른쪽 흐림을 맞춥니다. */
      root.addEventListener('scroll', function (ev) {
        var bar = ev.target && ev.target.closest ? ev.target.closest('[data-topicfilterbar]') : null;
        if (bar) paintFilterEdge(bar);
      }, true);
      /* bm-v1.182.0 — 고른 칩으로 가로 스크롤을 맞추는 일은 첫 화면이 그려진 뒤로 미룹니다.
       *  (전에는 그리기 직전에 폭을 읽어 화면을 한 번 더 계산하게 만들었고, 탭이 늦게 뜨는 원인이었습니다) */
      U.afterPaint(function () { revealFilterChip(root, false); });
      root.addEventListener('click', function (ev) {
        /* 모집 날짜·시간 고르기 (bm-v1.48.0) — 칩을 누르면 칸이 채워지고 글자 한 줄이 따라옵니다 */
        var dchip = ev.target.closest('[data-viteday-quick]');
        if (dchip) {
          ev.preventDefault();
          var dInp = root.querySelector('[data-vitewhen="date"]');
          if (dInp) dInp.value = dchip.getAttribute('data-viteday-quick') || '';
          syncWhen(root, ctx);
          UI.haptic(6);
          return;
        }
        var tchip = ev.target.closest('[data-vitetime-quick]');
        if (tchip) {
          ev.preventDefault();
          /* 2026-12-06 저녁 점검 — '오늘'의 이미 지난 시간대는 채우지 않고 이유를 알려 줍니다.
           *  흐리게 표시한 칩을 눌러도 고장이 아니라 '지남'임을 알 수 있게 토스트를 띄웁니다. */
          if (tchip.classList.contains('is-past') || tchip.getAttribute('aria-disabled') === 'true') {
            /* 안내 줄은 '실제로 고른 일시가 지났을 때'만 띄우고, 누른 순간에는 토스트로만 알려
             * 같은 말을 두 곳에 띄우지 않습니다. */
            UI.toast('이미 지난 시간이에요 · 다른 시간이나 내일을 골라 주세요', 'error');
            UI.haptic(4);
            return;
          }
          var parts = String(tchip.getAttribute('data-vitetime-quick') || '').split('~');
          var sInp = root.querySelector('[data-vitewhen="start"]');
          var eInp = root.querySelector('[data-vitewhen="end"]');
          if (sInp) sInp.value = parts[0] || '';
          if (eInp) eInp.value = parts[1] || '';
          syncWhen(root, ctx);
          UI.haptic(6);
          return;
        }
        /* 게스트비 빠른 선택 칩 — 누르면 칸에 그대로 적히고, 같은 칩을 다시 누르면 지웁니다 */
        var fchip = ev.target.closest('[data-vitefee-val]');
        if (fchip) {
          ev.preventDefault();
          var fval = fchip.getAttribute('data-vitefee-val') || '';
          var finp = root.querySelector('[data-vitefield="fee"]');
          var next = (finp && finp.value === fval) ? '' : fval;
          if (finp) finp.value = next;
          ctx.actions.setComposerMeet('fee', next);
          syncFeeChips(root, next);
          UI.haptic(6);
          return;
        }
        /* 모집 급수 칩 (2026-11-30) — 한 개만 켜지고, 같은 칩을 다시 누르면 풀립니다 */
        var lchip = ev.target.closest('[data-vitelevel-val]');
        if (lchip) {
          ev.preventDefault();
          var lval = lchip.getAttribute('data-vitelevel-val') || '';
          var lcur = D.normalizeMeet((ctx.store.state.ui && ctx.store.state.ui.composerMeet) || {});
          var lnext = lcur.level === lval ? '' : lval;
          ctx.actions.setComposerMeet('level', lnext);
          syncLevelChips(root, lnext);
          UI.haptic(6);
          return;
        }
        /* 몇 명 빠른 선택 칩 (bm-v1.84.0) — 2·4·6명을 한 번에, 다시 누르면 지움 */
        var cchip = ev.target.closest('[data-vitecap-val]');
        if (cchip) {
          ev.preventDefault();
          var cval = cchip.getAttribute('data-vitecap-val') || '';
          var cinp = root.querySelector('[data-vitefield="cap"]');
          var cnext = (cinp && String(cinp.value || '').replace(/[^0-9]/g, '') === cval) ? '' : cval;
          if (cinp) cinp.value = cnext;
          ctx.actions.setComposerMeet('cap', cnext);
          syncCapChips(root, cnext);
          UI.haptic(6);
          return;
        }
        /* ⚡ 번개 빠른 선택 칩 (2026-12-09 12:00 점검) — 오늘/내일 시간 */
        var bwc = ev.target.closest('[data-boltwhen-val]');
        if (bwc) {
          ev.preventDefault();
          if (bwc.classList.contains('is-past') || bwc.getAttribute('aria-disabled') === 'true') {
            UI.toast('이미 지난 시간이에요 · 내일 시간을 골라 주세요', 'error');
            UI.haptic(4);
            return;
          }
          var bcur = D.normalizeBolt((ctx.store.state.ui && ctx.store.state.ui.composerBolt) || {});
          var bv = bwc.getAttribute('data-boltwhen-val') || '';
          var bnext = bcur.when === bv ? '' : bv;
          ctx.actions.setComposerBolt('when', bnext);
          paintBolt(root, { when: bnext, place: bcur.place, cap: bcur.cap, level: bcur.level });
          UI.haptic(6);
          return;
        }
        /* ⚡ 번개 빠른 선택 칩 — 내 체육관 */
        var bgc = ev.target.closest('[data-boltgym-val]');
        if (bgc) {
          ev.preventDefault();
          var gcur = D.normalizeBolt((ctx.store.state.ui && ctx.store.state.ui.composerBolt) || {});
          var gv2 = bgc.getAttribute('data-boltgym-val') || '';
          var gnext2 = gcur.place === gv2 ? '' : gv2;
          ctx.actions.setComposerBolt('place', gnext2);
          paintBolt(root, { when: gcur.when, place: gnext2, cap: gcur.cap, level: gcur.level });
          UI.haptic(6);
          return;
        }
        /* 2026-12-11 12:00 점검 — ⚡ 번개 '몇 명' 칩 (다시 누르면 지움) */
        var bcc = ev.target.closest('[data-boltcap-val]');
        if (bcc) {
          ev.preventDefault();
          var ccur = D.normalizeBolt((ctx.store.state.ui && ctx.store.state.ui.composerBolt) || {});
          var cv = bcc.getAttribute('data-boltcap-val') || '';
          var cnext2 = String(ccur.cap || '') === cv ? '' : cv;
          ctx.actions.setComposerBolt('cap', cnext2);
          paintBolt(root, { when: ccur.when, place: ccur.place, cap: cnext2, level: ccur.level });
          UI.haptic(6);
          return;
        }
        /* 2026-12-11 12:00 점검 — ⚡ 번개 '급수' 칩 (하나만 켜짐, 다시 누르면 지움) */
        var blc = ev.target.closest('[data-boltlevel-val]');
        if (blc) {
          ev.preventDefault();
          var lcur = D.normalizeBolt((ctx.store.state.ui && ctx.store.state.ui.composerBolt) || {});
          var lv2 = blc.getAttribute('data-boltlevel-val') || '';
          var lnext = String(lcur.level || '') === lv2 ? '' : lv2;
          ctx.actions.setComposerBolt('level', lnext);
          paintBolt(root, { when: lcur.when, place: lcur.place, cap: lcur.cap, level: lnext });
          UI.haptic(6);
          return;
        }
        /* 말머리 고르기 (작성) — 한 개만 켜집니다 */
        /* 게스트 모집의 '어디 체육관' — 지도에서 골라 채웁니다 */
        if (ev.target.closest('[data-act="pick-gym"]')) {
          ev.preventDefault();
          openGymPicker(ctx, root);
          return;
        }
        /* ⚡ 번개의 '다른 체육관 찾기' — 지도에서 고른 곳을 '어디서'에 넣습니다 (2026-12-19 18:00 점검) */
        if (ev.target.closest('[data-act="pick-bolt-gym"]')) {
          ev.preventDefault();
          openBoltGymPicker(ctx, root);
          return;
        }

        /* 말머리 접기/펼치기 (bm-v1.160.0) — 기본은 한 줄, 누르면 칩이 펼쳐집니다 */
        if (ev.target.closest('[data-topicpick-toggle]')) {
          ev.preventDefault();
          pickOpen = !pickOpen;
          paintPickOpen(root);
          UI.haptic(6);
          return;
        }
        var pick = ev.target.closest('[data-topic]');
        if (pick) {
          ev.preventDefault();
          var tag = D.normalizeTopic(pick.getAttribute('data-topic'));
          /* 2026-12-23 저녁 점검 ④ — 상태를 바꾸는 순간 화면이 곧바로 다시 그려지면 방금 누른
           *  칩(pick)이 문서에서 빠져 pick.parentNode 가 null 이 되고, 그 null 로 칩을 맞추면
           *  아래 피드 거르기 칩(전체 포함)까지 모두 꺼져 버렸습니다.
           *  다시 그리기 전에 묶음을 찾아 두고, 거르기 칩은 지금 거르기 상태에서 다시 맞춥니다. */
          var pickHost0 = pick.closest('[data-topics]');
          ctx.actions.setComposerTopic(tag);
          var group = root.querySelector('[data-topics]') || pickHost0;
          if (group) {
            group.setAttribute('data-tag', tag);
            syncPressedChips(group, 'data-topic', tag);
          }
          var filterNow = root.querySelector('[data-topicfilterbar]');
          if (filterNow) syncPressedChips(filterNow, 'data-topicfilter', topicFilter);
          /* 하나를 골랐으면 칩을 다시 접어 글쓰기 카드를 가볍게 되돌립니다 */
          pickOpen = false;
          paintPickOpen(root);
          paintPickNow(root, tag);
          /* 게스트 모집일 때만 모집 입력칸을 보여 줍니다 (입력칸 포커스는 건드리지 않음) */
          var vf = root.querySelector('[data-viteform]');
          if (vf) vf.hidden = tag !== D.MEET.topic;
          /* v1.79 — '체육관 후기' 칸도 말머리를 따라 열고 닫습니다 */
          var gf = root.querySelector('[data-gymform]');
          if (gf) gf.hidden = tag !== D.GYM_REVIEW.topic;
          /* 2026-12-09 12:00 — '⚡ 번개' 빠른 선택 칸도 말머리를 따라 열고 닫습니다 */
          var bf = root.querySelector('[data-boltform]');
          if (bf) bf.hidden = tag !== D.BOLT.topic;
          /* 본문 없이 모집 칸만 채워도 올라간다고 입력칸 안내도 같이 바꿉니다 */
          var hintTa = root.querySelector('[data-composer]');
          if (hintTa) hintTa.placeholder = composerHint(tag);
          /* 말머리 아래 한 줄도 함께 (경기 후기 / 용품 구분) */
          var hintLine = root.querySelector('[data-topichint]');
          if (hintLine) hintLine.textContent = topicHint(tag);
          paintTopicGuide(root, tag);
          /* '일지'를 고르면 최근 일지 불러오기 단추를 바로 띄우고, 다른 말머리면 숨깁니다 */
          paintLogFill(root, ctx.store.state, tag);
          /* 말머리를 바꾸면 체육관 이름 추천 줄은 접습니다 */
          var sugHost = root.querySelector('[data-gymsug]');
          if (sugHost) sugHost.hidden = true;
          UI.haptic(6);
          return;
        }
        /* 체육관 이름 빠른 선택 칩 · 목록 추천 · 그대로 쓰기 (2026-12-02) */
        var vgq = ev.target.closest('[data-vitegym-pick]');
        if (vgq) {
          ev.preventDefault();
          var vgName = vgq.getAttribute('data-vitegym-pick') || '';
          ctx.actions.setComposerMeet('place', vgName);
          var vgInp = root.querySelector('[data-vitefield="place"]');
          if (vgInp) vgInp.value = vgName;
          syncGuestGymChips(root, vgName);
          UI.toast('‘' + vgName + '’을 어디 체육관에 넣었어요');
          UI.haptic(6);
          return;
        }
        var gq = ev.target.closest('[data-gymquick-pick]');
        if (gq) {
          ev.preventDefault();
          var gqName = gq.getAttribute('data-gymquick-pick') || '';
          ctx.actions.setComposerGym('name', gqName);
          var gqInp = root.querySelector('[data-gymfield="name"]');
          if (gqInp) gqInp.value = gqName;
          syncGymName(root, gqName);
          UI.haptic(6);
          return;
        }
        var gsRow = ev.target.closest('[data-gymsug-pick]');
        if (gsRow) {
          ev.preventDefault();
          var gsName = gsRow.getAttribute('data-gymsug-pick') || '';
          ctx.actions.setComposerGym('name', gsName);
          var gsInp = root.querySelector('[data-gymfield="name"]');
          if (gsInp) gsInp.value = gsName;
          syncGymName(root, gsName);
          var gsHost = root.querySelector('[data-gymsug]');
          if (gsHost) gsHost.hidden = true;
          UI.haptic(6);
          return;
        }
        if (ev.target.closest('[data-gymsug-keep]')) {
          ev.preventDefault();
          var keepHost = root.querySelector('[data-gymsug]');
          if (keepHost) keepHost.hidden = true;
          return;
        }
        /* 말머리 거르기 (목록) — 전체 포함 */
        var filt = ev.target.closest('[data-topicfilter]');
        if (filt) {
          ev.preventDefault();
          var picked = filt.getAttribute('data-topicfilter');
          topicFilter = picked === '전체' ? '전체' : D.normalizeTopic(picked);
          paintTopicFilter(root, ctx.store.state);
          UI.haptic(6);
          return;
        }
        if (ev.target.closest('[data-topicall]')) {
          ev.preventDefault();
          topicFilter = '전체';
          paintTopicFilter(root, ctx.store.state);
          return;
        }
        /* ---- 신고 · 차단 (bm-v1.55.0) — 구글 Play UGC 심사 요건 ----
         * ⋯ 를 누르면 그 글·답글 안에서 '신고'·'차단' 두 버튼이 열리고,
         * '차단'은 같은 자리에서 한 번 더 묻습니다(인라인 확인). */
        var moreBtn = ev.target.closest('[data-post-menu]');
        if (moreBtn) {
          ev.preventDefault();
          var mCard = moreBtn.closest('[data-post]');
          var mBar = mCard ? mCard.querySelector('[data-safetybar="' + moreBtn.getAttribute('data-post-menu') + '"]') : null;
          if (mBar) {
            mBar.hidden = !mBar.hidden;
            moreBtn.setAttribute('aria-expanded', mBar.hidden ? 'false' : 'true');
          }
          UI.haptic(6);
          return;
        }
        var rMore = ev.target.closest('[data-reply-menu]');
        if (rMore) {
          ev.preventDefault();
          var rLi = rMore.closest('[data-reply]');
          var rBar = rLi ? rLi.querySelector('[data-safetybar]') : null;
          if (rBar) {
            rBar.hidden = !rBar.hidden;
            rMore.setAttribute('aria-expanded', rBar.hidden ? 'false' : 'true');
          }
          UI.haptic(6);
          return;
        }
        var repBtn = ev.target.closest('[data-report]');
        if (repBtn) {
          ev.preventDefault();
          var repKind = repBtn.closest('[data-reply]') ? 'reply' : 'post';
          var repId = repBtn.getAttribute('data-target');
          var repUser = repBtn.getAttribute('data-user');
          if (!BM.safety) return;
          /* 신고는 사유를 골라 보내는 시트 하나로 끝냅니다 */
          BM.safety.openReportSheet(ctx, {
            kind: repKind, targetId: repId, targetUser: repUser,
            nick: repBtn.getAttribute('data-nick'),
            avatar: repUser ? avatarFor(ctx.store.state, repUser) : null,
            text: targetText(ctx.store.state, repKind, repId)
          });
          UI.haptic(6);
          return;
        }
        var askBtn = ev.target.closest('[data-block-ask]');
        if (askBtn) {
          ev.preventDefault();
          var askKey = askBtn.getAttribute('data-block-ask');
          var askCard = askBtn.closest('[data-post]');
          if (askCard) {
            UI.$$('[data-safetybar]', askCard).forEach(function (n) { n.hidden = true; });
            var conf = askCard.querySelector('[data-blockconfirm="' + askKey + '"]');
            if (conf) {
              conf.hidden = false;
              if (conf.scrollIntoView) conf.scrollIntoView({ block: 'nearest' });
            }
          }
          UI.haptic(6);
          return;
        }
        if (ev.target.closest('[data-block-no]')) {
          ev.preventDefault();
          var noBox = ev.target.closest('[data-blockconfirm]');
          if (noBox) noBox.hidden = true;
          return;
        }
        var blockYes = ev.target.closest('[data-block-yes]');
        if (blockYes) {
          ev.preventDefault();
          var bKey = blockYes.getAttribute('data-block-yes');
          if (BM.safety) BM.safety.doBlock(ctx, bKey);
          else ctx.actions.blockUser(bKey);
          return;
        }
        /* 글쓴이의 미니 라켓 → 라켓 구경 시트 — bm-v1.87.0 */
        var rkBtn = ev.target.closest('[data-rk-person]');
        if (rkBtn) {
          ev.preventDefault();
          var rkKey = rkBtn.getAttribute('data-rk-person');
          if (rkKey && BM.views.matching && BM.views.matching.openRacketPeek) {
            BM.views.matching.openRacketPeek(ctx, rkKey);
          }
          return;
        }
        /* 글쓴이 아바타·닉네임을 누르면 프로필(친구 상태·채팅 — 친구 추가는 친구 코드로만, v1.38) */
        var author = ev.target.closest('[data-author]');
        if (author) {
          ev.preventDefault();
          var key = author.getAttribute('data-author');
          if (key && BM.views.profile) BM.views.profile.open(key, ctx);
          return;
        }
        /* 모집 글의 참여 버튼 — bm-v1.43.0
         *  · apply: 신청 편지지 시트 (바로 단체방에 들어가지 않습니다)
         *  · room: 수락된 게스트·글쓴이가 단체방을 엽니다
         *  · pending/rejected/closed: 누를 수 없는 상태 */
        var vite = ev.target.closest('[data-vite-group]');
        if (vite) {
          ev.preventDefault();
          var vst = ctx.store.state;
          var meKey = (vst.me && vst.me.key) || '';
          if (!meKey) { UI.toast('로그인하면 게스트 모집에 신청하고 단체방에서 대화할 수 있어요', 'error'); return; }
          var gid = vite.getAttribute('data-vite-group');
          var go = vite.getAttribute('data-vite-go') || 'room';
          if (go === 'apply') { applySheet(ctx, gid); return; }
          if (go === 'pending') { UI.toast('신청했어요 · 글쓴이가 수락하면 단체방이 열려요'); return; }
          if (go === 'rejected') { UI.toast('이 글의 신청이 거절됐어요'); return; }
          if (go === 'closed') { UI.toast('정원이 다 찼어요 · 자리가 나면 다시 올라옵니다'); return; }
          if (go === 'ended') { UI.toast('일시가 지난 모집이에요 · 참여 신청을 받지 않아요'); return; }
          var gpost = (vst.data.posts || []).filter(function (x) { return String(x.id) === String(gid); })[0] || null;
          var res = ctx.actions.openGroupChat(gid, '');
          if (!res || !res.ok) {
            UI.toast(res && res.reason === 'not_member' ? '수락되면 단체방에서 대화할 수 있어요' : '이 글의 단체방을 찾지 못했어요', 'error');
            return;
          }
          ctx.actions.markChatRead(res.roomId, '');
          UI.haptic(8);
          return;
        }
        /* 글쓴이의 참여자 명단 보기 */
        var mlist = ev.target.closest('[data-vite-members]');
        if (mlist) {
          ev.preventDefault();
          openMembers(ctx, mlist.getAttribute('data-vite-members'));
          return;
        }
        /* 내 글 삭제 — 먼저 그 글 안에서 한 번 더 물어보고(인라인 확인), '삭제'를 누를 때만 지웁니다 */
        var delBtn = ev.target.closest('[data-post-del]');
        if (delBtn) {
          ev.preventDefault();
          var dcard = delBtn.closest('[data-post]');
          var dbar = dcard ? dcard.querySelector('[data-delbar]') : null;
          if (dbar) {
            dbar.hidden = !dbar.hidden;
            delBtn.setAttribute('aria-expanded', dbar.hidden ? 'false' : 'true');
            if (!dbar.hidden && dbar.scrollIntoView) dbar.scrollIntoView({ block: 'nearest' });
          }
          UI.haptic(6);
          return;
        }
        if (ev.target.closest('[data-act="post-del-no"]')) {
          ev.preventDefault();
          var noBar = ev.target.closest('[data-delbar]');
          if (noBar) noBar.hidden = true;
          var noCard = noBar ? noBar.closest('[data-post]') : null;
          var noBtn = noCard ? noCard.querySelector('[data-post-del]') : null;
          if (noBtn) noBtn.setAttribute('aria-expanded', 'false');
          return;
        }
        var delYes = ev.target.closest('[data-act="post-del-yes"]');
        if (delYes) {
          ev.preventDefault();
          var dres = ctx.actions.deletePost(delYes.getAttribute('data-del-post'));
          if (dres && dres.ok) { UI.toast('글을 삭제했어요'); UI.haptic(12); }
          else if (dres && dres.reason === 'not_mine') UI.toast('내 글만 삭제할 수 있어요', 'error');
          else if (dres && dres.reason === 'locked') UI.toast('잠시만요, 처리 중이에요');
          else UI.toast('글을 찾지 못했어요', 'error');
          return;
        }
        var like = ev.target.closest('[data-like]');
        if (like) {
          ev.preventDefault();
          /* 손끝 반응은 CSS가 즉시, 숫자는 여기서 바로 */
          var on = !like.classList.contains('is-on');
          like.classList.toggle('is-on', on);
          var cnt = like.querySelector('[data-like-count]');
          if (cnt) cnt.textContent = Math.max(0, (+cnt.textContent || 0) + (on ? 1 : -1));
          UI.haptic(8);
          var likeRes = ctx.actions.toggleLike(like.getAttribute('data-like'));
          /* bm-v1.99.0 — 후기 주인에게 하트가 갔을 때만 한 줄 알려 줍니다 */
          U.when(likeRes, function (r) {
            if (r && r.reviewHeart && r.reviewHeart.given) {
              UI.toast('❤️ 후기 주인에게 하트 +1을 전했어요 · 하루 3개까지');
            }
          });
          return;
        }
        var toggle = ev.target.closest('[data-toggle-reply]');
        if (toggle) {
          ev.preventDefault();
          var pid = toggle.getAttribute('data-toggle-reply');
          openReplies[pid] = !openReplies[pid];
          ctx.refresh();
          return;
        }
        var sortBtn = ev.target.closest('[data-sortval]');
        if (sortBtn) {
          ev.preventDefault();
          sortMode = sortBtn.getAttribute('data-sortval');
          ctx.refresh();
          return;
        }
        /* 2026-12-12 아침 점검 ③ — 분류 '일지'에서 최근 일지를 입력칸에 불러오기
         *  바로 올리지 않고 작성 칸에만 채워, 띄어쓰기·문장을 고쳐 올릴 수 있게 합니다.
         *  이미 적어 둔 글이 있으면 지우기 전에 한 번 묻습니다(브라우저 confirm 대신 앱 안 확인 줄). */
        if (ev.target.closest('[data-act="fill-recent-log"]') || ev.target.closest('[data-act="fill-recent-log-yes"]')) {
          ev.preventDefault();
          var st0 = ctx.store.state;
          var rec0 = recentLog(st0);
          if (!rec0) { UI.toast('불러올 일지가 없어요', 'error'); return; }
          var typed = String((st0.ui && st0.ui.composer) || '').trim();
          /* 이미 같은 일지를 불러와 둔 상태면 확인 줄을 또 띄우지 않습니다 */
          var same = ctx.actions.logShareText && ctx.actions.logShareText(rec0.id);
          if (typed && same && same.ok && String(same.text) === typed && !ev.target.closest('[data-act="fill-recent-log-yes"]')) {
            UI.toast('이미 최근 일지를 불러와 있어요');
            return;
          }
          if (typed && !ev.target.closest('[data-act="fill-recent-log-yes"]')) {
            logFillAsk = true;
            paintLogFill(root, st0, '일지');
            UI.haptic(6);
            return;
          }
          logFillAsk = false;
          var filledLog = ctx.actions.fillRecentLogComposer();
          if (!filledLog || !filledLog.ok) {
            paintLogFill(root, ctx.store.state, '일지');
            if (filledLog && filledLog.reason === 'no_login') UI.toast('로그인하면 최근 일지를 불러올 수 있어요', 'error');
            else UI.toast('최근 일지를 불러오지 못했어요', 'error');
            return;
          }
          UI.toast('최근 일지(' + U.shortDay(filledLog.date) + ')를 입력칸에 채웠어요 · 확인하고 올리기를 눌러 주세요');
          UI.haptic(10);
          if (ctx.repaint) ctx.repaint();
          var putFill = function () {
            var card2 = document.querySelector('[data-view="community"] .card--composer');
            var ta2 = document.querySelector('[data-view="community"] [data-composer]');
            if (ta2) ta2.value = filledLog.text;
            if (card2 && card2.scrollIntoView) card2.scrollIntoView({ behavior: 'smooth', block: 'start' });
            if (ta2 && ta2.focus) {
              try {
                ta2.style.height = 'auto';
                ta2.style.height = Math.max(52, Math.min(ta2.scrollHeight + 14, 184)) + 'px';
              } catch (e4) { /* 높이 계산이 안 되는 브라우저는 그대로 */ }
              try { ta2.focus({ preventScroll: true }); } catch (e5) { ta2.focus(); }
            }
          };
          if (typeof requestAnimationFrame === 'function') requestAnimationFrame(putFill);
          else putFill();
          return;
        }
        if (ev.target.closest('[data-act="fill-recent-log-no"]')) {
          ev.preventDefault();
          logFillAsk = false;
          paintLogFill(root, ctx.store.state, '일지');
          return;
        }
        /* 빈 화면 — 지난 기록을 작성 칸에 채워 확인 뒤 올리기 (2026-12-04)
         *  예전에는 누르는 즉시 글이 올라가 띄어쓰기를 고칠 수도, 잘못 올린 걸 막을 수도 없었습니다. */
        if (ev.target.closest('[data-act="share-last"]')) {
          ev.preventDefault();
          var rec = shareableRecord(ctx.store.state);
          if (!rec) { ctx.actions.setTab('log'); return; }
          var filled = ctx.actions.fillShareComposer(rec.id);
          if (!filled.ok) {
            if (filled.reason === 'already') UI.toast('이미 공유한 기록이에요');
            else if (filled.reason === 'no_login') UI.toast('로그인하면 커뮤니티에 공유할 수 있어요');
            else UI.toast('공유할 기록이 없어요');
            return;
          }
          UI.toast('입력칸에 채웠어요 · 확인하고 올리기를 눌러 주세요');
          UI.haptic(10);
          /* 상태만 바뀌면 작성 칸(textarea)은 입력 중 값을 지키느라 그대로입니다.
           * 이 흐름은 채운 글을 보여 주는 것이 목적이므로 화면을 한 번 새로 그립니다. */
          if (ctx.repaint) ctx.repaint();
          var goFill = function () {
            /* 방금 화면을 새로 그렸으니 예전 root 가 아니라 지금 화면에서 찾습니다 */
            var card = document.querySelector('[data-view="community"] .card--composer');
            var ta = document.querySelector('[data-view="community"] [data-composer]') || document.querySelector('[data-composer]');
            if (card && card.scrollIntoView) card.scrollIntoView({ behavior: 'smooth', block: 'start' });
            if (ta && ta.focus) {
              /* 채운 글 전체가 보이게 높이를 글자에 맞춰 늘립니다(기본은 한 줄 높이) */
              try {
                ta.style.height = 'auto';
                /* scrollHeight 는 글자 높이에 딱 맞게 나와 마지막 줄 밑이 잘리기 때문에 여유를 둡니다 */
                ta.style.height = Math.max(52, Math.min(ta.scrollHeight + 14, 184)) + 'px';
              } catch (e3) { /* 높이 계산이 안 되는 브라우저는 그대로 */ }
              try { ta.focus({ preventScroll: true }); } catch (e2) { ta.focus(); }
            }
          };
          if (typeof requestAnimationFrame === 'function') requestAnimationFrame(goFill);
          else goFill();
          return;
        }
        if (ev.target.closest('[data-act="write-log"]')) {
          ev.preventDefault();
          ctx.actions.setTab('log');
          return;
        }
        /* 2026-12-29 18:00 점검 ③ — 빈 말머리 화면의 [경기 후기 쓰기] 등.
         *  작성 분류를 그 말머리로 바꾸면 update()가 분류 칩·안내를 맞추고,
         *  작성 카드로 스크롤해 본문 입력칸에 커서를 놓습니다. */
        var writeTopic = ev.target.closest('[data-topic-write]');
        if (writeTopic) {
          ev.preventDefault();
          ctx.actions.setComposerTopic(writeTopic.getAttribute('data-topic-write') || '자유');
          UI.haptic(8);
          var goWriteTopic = function () {
            var wcard = root.querySelector('.card--composer');
            var wta = root.querySelector('[data-composer]');
            if (wcard && wcard.scrollIntoView) wcard.scrollIntoView({ behavior: 'smooth', block: 'start' });
            if (wta && wta.focus) {
              try { wta.focus({ preventScroll: true }); } catch (e4) { wta.focus(); }
            }
          };
          if (typeof requestAnimationFrame === 'function') requestAnimationFrame(goWriteTopic);
          else goWriteTopic();
          return;
        }
        /* 빈 화면 '게스트 모집 글쓰기' (2026-11-23)
         * 분류를 게스트 모집으로 바꾸면 모집 입력칸(언제·어디·몇 명)이 열립니다.
         * 이어서 작성 카드로 스크롤하고 글쓰기 칸에 커서를 놓습니다(본문은 비워 둔 채). */
        if (ev.target.closest('[data-act="write-guest"]')) {
          ev.preventDefault();
          ctx.actions.setComposerTopic(D.MEET.topic);
          UI.haptic(8);
          var curRoot = root;
          var go = function () {
            var card = curRoot.querySelector('.card--composer');
            var ta = curRoot.querySelector('[data-composer]');
            var when = curRoot.querySelector('[data-vitewhen="start"]');
            if (card && card.scrollIntoView) card.scrollIntoView({ behavior: 'smooth', block: 'start' });
            /* 글은 사람이 쓰고, 모집 칸(언제·어디·몇 명)은 바로 아래에 열려 있습니다 */
            var target = ta || when;
            if (target && target.focus) {
              try { target.focus({ preventScroll: true }); } catch (e) { target.focus(); }
            }
          };
          if (typeof requestAnimationFrame === 'function') requestAnimationFrame(go);
          else go();
          return;
        }
        /* 체육관 후기 칩 — 누르면 그 칸만 바뀌고, 같은 칩을 다시 누르면 비웁니다 (bm-v1.79.0) */
        var gp = ev.target.closest('[data-gympick]');
        if (gp) {
          ev.preventDefault();
          var gKey = gp.getAttribute('data-gympick');
          var gVal = gp.getAttribute('data-gymval') || '';
          var cur = D.normalizeGymReview((ctx.store.state.ui && ctx.store.state.ui.composerGym) || {});
          var nextVal = cur[gKey] === gVal ? '' : gVal;
          ctx.actions.setComposerGym(gKey, nextVal);
          var row = gp.closest('[data-gymrow]');
          if (row) {
            UI.$$('[data-gympick]', row).forEach(function (b) {
              var on = !!nextVal && b.getAttribute('data-gymval') === nextVal;
              b.classList.toggle('is-on', on);
              b.setAttribute('aria-pressed', on ? 'true' : 'false');
            });
          }
          UI.haptic(6);
          return;
        }
        if (ev.target.closest('[data-act="post"]')) {
          ev.preventDefault();
          /* 올리기 연타: 첫 번째로 글이 올라가며 입력칸이 비는데, 두 번째 누름이
           * '내용을 입력해 주세요'로 보이면 방금 글이 안 올라간 줄 알게 됩니다.
           * 올린 직후 0.8초 안의 누름은 조용히 무시합니다(글이 중복 저장되지도 않습니다).
           * bm-v1.118.0 — 누른 순간 버튼을 '올리는 중…'으로 잠가(disabled) 손가락으로
           *   두 번 눌러도 같은 글이 두 번 올라가지 않는다는 걸 눈으로도 알게 했습니다. */
          var postBtn = ev.target.closest('[data-act="post"]');
          if (Date.now() - lastPostAt < 800) return;
          if (postBtn && postBtn.dataset.busy === '1') return;
          var ta = root.querySelector('[data-composer]');
          var text = ta ? ta.value : '';
          var st = ctx.store.state;
          var res = ctx.actions.createPost(text, st.ui.composerTopic, st.ui.composerMeet, st.ui.composerGym, st.ui.composerBolt);
          if (res.ok) {
            lastPostAt = Date.now();
            if (postBtn) {
              postBtn.dataset.busy = '1';
              postBtn.disabled = true;
              postBtn.classList.add('is-busy');
              var postHtml = postBtn.innerHTML;
              postBtn.textContent = '올리는 중…';
              setTimeout(function () {
                postBtn.dataset.busy = '0';
                postBtn.disabled = false;
                postBtn.classList.remove('is-busy');
                if (postBtn.parentNode) postBtn.innerHTML = postHtml;
              }, 800);
            }
            if (ta) ta.value = '';
            /* 모집 입력칸도 같이 비웁니다 (다음 글은 다시 자유) */
            UI.$$('[data-vitefield]', root).forEach(function (inp) { inp.value = ''; });
            UI.$$('[data-vitewhen]', root).forEach(function (inp) {
              inp.value = inp.getAttribute('data-vitewhen') === 'date' ? U.ymd() : '';
            });
            paintWhen(root, { date: U.ymd(), start: '', end: '' });
            paintWhenOut(root, '');
            paintTimeChips(root, { date: U.ymd(), start: '', end: '' });
            paintPastNote(root, { date: U.ymd(), start: '', end: '' });
            syncFeeChips(root, '');
            syncCapChips(root, '');
            syncLevelChips(root, '');
            var vf = root.querySelector('[data-viteform]');
            if (vf) vf.hidden = true;
            /* v1.79 — 체육관 후기 칸도 비우고 접습니다 */
            UI.$$('[data-gymfield]', root).forEach(function (inp) { inp.value = ''; });
            syncGymName(root, '');
            UI.$$('[data-gympick]', root).forEach(function (b) {
              b.classList.remove('is-on');
              b.setAttribute('aria-pressed', 'false');
            });
            var gf = root.querySelector('[data-gymform]');
            if (gf) gf.hidden = true;
            /* 2026-12-09 12:00 — ⚡ 번개 빠른 선택도 비우고 접습니다 */
            paintBolt(root, { when: '', place: '', cap: '', level: '' });
            var bff = root.querySelector('[data-boltform]');
            if (bff) bff.hidden = true;
            /* 올린 글이 지금 거르는 말머리와 다르면 전체로 돌아가 방금 글을 보여 줍니다 */
            if (topicFilter !== '전체' && topicFilter !== res.topic) {
              topicFilter = '전체';
              paintTopicFilter(root, ctx.store.state);
            }
            UI.toast(res.gym ? D.GYM_REVIEW.label + '를 올렸어요' : (res.meet ? D.MEET.cardLabel + '을 올렸어요' : (res.bolt ? D.BOLT.label + '를 올렸어요' : '글을 올렸어요'))); UI.haptic(10);
          }
          else if (res.reason === 'empty') UI.toast('내용을 입력해 주세요');
          /* 2026-12-06 저녁 점검 — 화면에서 막아 둔 지난 시간이 손으로 적혀 들어온 경우 */
          else if (res.reason === 'past') UI.toast('이미 지난 시간이에요 · 날짜나 시간을 바꿔 주세요', 'error');
          else if (res.reason === 'locked') UI.toast('잠시만요, 올리는 중이에요');
          return;
        }
      });

      root.addEventListener('input', function (ev) {
        var ta = ev.target.closest('[data-composer]');
        if (ta) ctx.actions.setComposer(ta.value);
        /* 게스트 모집 입력 — 화면을 다시 그리지 않고 값만 담아 둡니다 */
        var vf = ev.target.closest('[data-vitefield]');
        if (vf) ctx.actions.setComposerMeet(vf.getAttribute('data-vitefield'), vf.value);
        /* 게스트비를 손으로 고쳐도 칩의 켜짐이 따라갑니다 */
        if (vf && vf.getAttribute('data-vitefield') === 'fee') syncFeeChips(root, vf.value);
        /* '어디 체육관'을 손으로 고쳐도 내 체육관·즐겨찾기 칩의 켜짐이 따라갑니다 (2026-12-06 저녁) */
        if (vf && vf.getAttribute('data-vitefield') === 'place') syncGuestGymChips(root, vf.value);
        /* ⚡ 번개 '어디서' 직접 입력 — 화면을 다시 그리지 않고 칩 켜짐·미리보기 한 줄을 맞춥니다 */
        var bpInp = ev.target.closest('[data-boltplace]');
        if (bpInp) {
          var bpCur = D.normalizeBolt((ctx.store.state.ui && ctx.store.state.ui.composerBolt) || {});
          ctx.actions.setComposerBolt('place', bpInp.value);
          paintBolt(root, { when: bpCur.when, place: bpInp.value, cap: bpCur.cap, level: bpCur.level });
          return;
        }
        /* 체육관 후기의 체육관 이름 — 화면을 다시 그리지 않고 값만 담아 둡니다 */
        var gfInp = ev.target.closest('[data-gymfield]');
        if (gfInp) {
          ctx.actions.setComposerGym(gfInp.getAttribute('data-gymfield'), gfInp.value);
          /* 치는 동안 목록 추천·이어진 체육관 한 줄·칩 켜짐을 그 자리에서 맞춥니다 */
          if (gfInp.getAttribute('data-gymfield') === 'name') syncGymName(root, gfInp.value);
        }
        /* 몇 명을 손으로 고쳐도 2·4·6명 칩의 켜짐이 따라갑니다 (bm-v1.84.0) */
        if (vf && vf.getAttribute('data-vitefield') === 'cap') syncCapChips(root, vf.value);
        var ri = ev.target.closest('[data-reply-input]');
        if (ri) replyDrafts[ri.getAttribute('data-reply-input')] = ri.value;
      }, { passive: true });

      /* 달력·시간 칸을 고르면(change) 글자 한 줄이 바로 바뀝니다 */
      root.addEventListener('change', function (ev) {
        /* 2026-12-22 저녁 점검 ③ — ⚡ 번개 날짜·시간 직접 고르기 */
        if (ev.target.closest('[data-boltdate], [data-bolttime]')) {
          syncBoltCustom(root, ctx);
          UI.haptic(6);
          return;
        }
        if (!ev.target.closest('[data-vitewhen]')) return;
        syncWhen(root, ctx);
        UI.haptic(6);
      });

      root.addEventListener('submit', function (ev) {
        var form = ev.target.closest('[data-reply-form]');
        if (!form) return;
        ev.preventDefault();
        var pid = form.getAttribute('data-reply-form');
        var input = form.querySelector('[data-reply-input]');
        var res = ctx.actions.addReply(pid, input ? input.value : '');
        if (res.ok) {
          replyDrafts[pid] = '';
          if (input) input.value = '';
          openReplies[pid] = true;
          UI.haptic(8);
        }
      });
    },

    update: function (root, state, ctx) {
      var region = root.querySelector('[data-region="posts"]');
      if (!region) return;
      /* 답글 입력 중이면 포커스/글자를 잃지 않게 잠시 보존 */
      var active = document.activeElement;
      var keep = null;
      if (active && active.matches && active.matches('[data-reply-input]')) {
        keep = { pid: active.getAttribute('data-reply-input'), value: active.value, pos: active.selectionStart };
      }
      /* 말머리 칩 상태도 함께 맞춥니다 (올린 뒤 작성 말머리는 자유로 돌아갑니다) */
      var filterHost = root.querySelector('[data-topicfilterbar]');
      if (filterHost && filterHost.getAttribute('data-tag') !== topicFilter) {
        filterHost.innerHTML = topicChips(topicFilter, 'data-topicfilter', true);
        filterHost.setAttribute('data-tag', topicFilter);
        revealFilterChip(root, true);
      } else if (filterHost) {
        syncPressedChips(filterHost, 'data-topicfilter', topicFilter);
        paintFilterEdge(filterHost);
      }
      var pickTag = state.ui.composerTopic || '자유';
      var pickHost = root.querySelector('[data-topics]');
      if (pickHost && pickHost.getAttribute('data-tag') !== pickTag) {
        pickHost.innerHTML = topicChips(pickTag, 'data-topic', false);
        pickHost.setAttribute('data-tag', pickTag);
        /* 올린 뒤(자유로 돌아올 때)에는 분류 칩을 다시 접어 둡니다 */
        pickOpen = false;
        paintPickOpen(root);
      } else if (pickHost) {
        syncPressedChips(pickHost, 'data-topic', pickTag);
      }
      paintPickNow(root, pickTag);
      /* 모집 입력칸은 말머리를 따라갑니다 (값은 입력칸이 그대로 들고 있음) */
      var viteHost = root.querySelector('[data-viteform]');
      if (viteHost) viteHost.hidden = pickTag !== D.MEET.topic;
      var gymHost = root.querySelector('[data-gymform]');
      if (gymHost) gymHost.hidden = pickTag !== D.GYM_REVIEW.topic;
      var hint = root.querySelector('[data-composer]');
      if (hint) hint.placeholder = composerHint(pickTag);
      var hintLine2 = root.querySelector('[data-topichint]');
      if (hintLine2) hintLine2.textContent = topicHint(pickTag);
      paintTopicGuide(root, pickTag);
      paintLogFill(root, state, pickTag);
      /* bm-v1.188.0 — 승우 님 "앱이 너무 무거워 진거 같아" · "안움직여지고 느려"
       *  예전에는 새 소식 확인(45초)·활동 시각(60초)처럼 글과 상관없는 state 변화에도
       *  글 목록을 통째로(innerHTML) 다시 그렸습니다. 그러면 브라우저가 목록을 다시 해석·배치하며
       *  스크롤이 튀고 한 프레임이 길어졌습니다. 이제는 글자(HTML)가 정말 달라졌을 때만 갈아끼웁니다. */
      var nextHtml = postsHtml(state);
      if (nextHtml !== postsHtmlLast) {
        postsHtmlLast = nextHtml;
        region.innerHTML = nextHtml;
      }
      if (keep) {
        var again = region.querySelector('[data-reply-input="' + keep.pid + '"]');
        if (again) {
          again.focus();
          again.value = keep.value;
          try { again.setSelectionRange(keep.pos, keep.pos); } catch (e) { /* noop */ }
        }
      }
    },

    _openReplies: openReplies,
    /* 채팅 단체방에서도 명단·받은 신청 시트를 열 수 있게 (bm-v1.43.0) */
    openMembers: openMembers,
    _membersBody: membersBody,
    /* 테스트·점검용 (화면 안에서만 쓰는 말머리 상태) */
    _visiblePosts: visiblePosts,
    _setTopicFilter: function (t) { topicFilter = !t || t === '전체' ? '전체' : D.normalizeTopic(t); return topicFilter; },
    _inquiryDraft: inquiryDraft,
    _waitDraft: waitDraft,
    _applySheet: applySheet,
    _feeChips: feeChips,
    _syncFeeChips: syncFeeChips,
    _meetFields: meetFields,
    _whenQuickChips: whenQuickChips,
    _whenTimeChips: whenTimeChips,
    _paintTimeChips: paintTimeChips,
    _paintPastNote: paintPastNote,
    _guestGymQuick: guestGymQuick,
    _syncGuestGymChips: syncGuestGymChips,
    /* 2026-12-19 18:00 — ⚡ 번개 '어디서' 직접 입력·다른 체육관 찾기 (점검용) */
    _boltFields: boltFields,
    _boltGymChips: boltGymChips,
    _paintBolt: paintBolt,
    _syncBoltCustom: syncBoltCustom,
    _openBoltGymPicker: openBoltGymPicker,
    _syncWhen: syncWhen,
    _paintWhen: paintWhen,
    _meetStatus: D.meetStatus,
    /* v1.79 — 체육관 후기(작성 칸·글 카드) */
    _gymFields: gymFields,
    _gymReviewCard: gymReviewCard,
    _postBodyText: postBodyText,
    /* 2026-12-02 — 구장 빠른 선택·자동완성 (점검용) */
    _gymQuickPicks: gymQuickPicks,
    _gymSuggestHtml: gymSuggestHtml,
    _gymNameHint: gymNameHint,
    _topicHint: topicHint,
    _topicLabel: topicLabel
  };

  BM.views.community = view;
})(typeof globalThis !== 'undefined' ? globalThis : this);
