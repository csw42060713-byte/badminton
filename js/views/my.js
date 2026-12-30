/* ============================================================
 * views/my.js — MY (프로필·통계·하트·꾸미기·연결 설정)
 * ============================================================ */
(function (root) {
  'use strict';
  var BM = root.BM = root.BM || {};
  var U = BM.util, D = BM.domain;
  var UI = BM.ui;
  /* bm-v1.191.0 — 계산·요약 규칙은 js/my-logic.js 한 곳에 있습니다(Day 27 역할 분리).
   * 이 파일은 그 값을 받아 HTML 로 그리고, 누르면 무엇을 할지만 정합니다. */
  var L = BM.myLogic || {};
  var LB = BM.labels;
  BM.views = BM.views || {};

  var AVATARS = D.VOCAB && D.AVATAR ? D.AVATAR.emojis : ['🏸', '🦋', '🐻', '🦊', '🐧', '🐰', '🦉', '🐯', '🐨', '🔥', '🌟', '🥇'];

  /* ============================================================
   * 📲 홈 화면에 앱 추가 (아이폰 PWA 설치 안내)
   *
   * 아이폰은 앱 스토어 없이도 Safari 의 '홈 화면에 추가'로 앱처럼 쓸 수 있지만,
   * 그 메뉴가 어디 있는지 아는 사람이 드물고 카카오톡·인스타 안에서는 아예 보이지
   * 않습니다. MY 탭의 한 줄 버튼에서 기기·브라우저에 맞는 안내 시트를 열어 줍니다.
   *
   *  · 이미 홈 화면 앱(standalone)으로 열려 있으면 버튼을 그리지 않습니다.
   *  · iOS Safari           → ① 공유 ② 홈 화면에 추가 ③ 추가 (3단계 그림 안내)
   *  · iOS 인앱·다른 브라우저 → "Safari로 열어 주세요" + 링크 복사
   *  · 안드로이드           → beforeinstallprompt 가 있으면 바로 설치 팝업,
   *                          없으면 브라우저 메뉴(⋮ → 홈 화면에 추가) 안내
   *
   * 네트워크·저장소를 건드리지 않고, 문구는 이 블록 한 곳에만 있습니다.
   * (새 스크립트 파일을 만들면 sw.js 캐시 목록도 같이 고쳐야 해서 MY 안에 둡니다.)
   * ============================================================ */
  var pwaInstall = (function () {
    /* 홈 화면 아이콘이 가리킬 주소 — 로컬 미리보기(localhost·file)에서는 라이브로 */
    var LIVE_URL = 'https://csw42060713-byte.github.io/badminton/';

    /* 인앱 브라우저 UA — 이름을 알아 두면 "카카오톡에서는 …"처럼 짚어 줄 수 있습니다 */
    var INAPP = [
      { re: /KAKAOTALK/i, name: '카카오톡' },
      { re: /Instagram/i, name: '인스타그램' },
      { re: /Threads|Barcelona/i, name: '스레드' },
      { re: /FBAN|FBAV|FB_IAB/i, name: '페이스북' },
      { re: /NAVER\(inapp|NAVER\//i, name: '네이버' },
      { re: /DaumApps|Daum\//i, name: '다음' },
      { re: /Line\//i, name: '라인' },
      { re: /BAND\//i, name: '밴드' },
      { re: /Twitter/i, name: 'X' },
      { re: /TikTok|musical_ly|BytedanceWebview/i, name: '틱톡' },
      { re: /YouTube/i, name: '유튜브' },
      { re: /WhatsApp/i, name: '왓츠앱' },
      { re: /Karrot/i, name: '당근' },
      { re: /EVERYTIME/i, name: '에브리타임' }
    ];

    /* 작은 그림 — 공유·홈화면 추가·더보기 (시트 안에서만 씁니다) */
    var ART = {
      share: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15.5V4"/><path d="M8.4 7.6 12 4l3.6 3.6"/><path d="M5.5 13v6.5h13V13"/></svg>',
      homeadd: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 10.6 12 4l8 6.6"/><path d="M6.2 9.6V20h11.6V9.6"/><path d="M12 12.6v4.2M9.9 14.7h4.2"/></svg>',
      dots: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="12" cy="5.5" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="12" cy="18.5" r="1.6"/></svg>'
    };

    function isStandalone(nav) {
      try {
        if (nav && nav.standalone === true) return true;
        if (typeof window !== 'undefined' && window.matchMedia) {
          if (window.matchMedia('(display-mode: standalone)').matches) return true;
          if (window.matchMedia('(display-mode: minimal-ui)').matches) return true;
          if (window.matchMedia('(display-mode: fullscreen)').matches) return true;
        }
      } catch (e) { /* matchMedia 가 없어도 계속합니다 */ }
      return false;
    }

    function linkOf(href) {
      var h = href == null
        ? ((typeof location !== 'undefined' && location.href) ? location.href : '')
        : String(href);
      h = String(h || '');
      if (!h || /^(file|blob|data|about):/i.test(h)) return LIVE_URL;
      if (!/^https?:\/\//i.test(h)) return LIVE_URL;
      if (/^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?(\/|$)/i.test(h)) return LIVE_URL;
      var base = h.split('#')[0].split('?')[0];
      return base || LIVE_URL;
    }

    function detect(input) {
      input = input || {};
      var nav = (typeof navigator !== 'undefined') ? navigator : null;
      var ua = input.ua != null ? String(input.ua) : String((nav && nav.userAgent) || '');
      var touch = input.touch != null ? Number(input.touch) : Number((nav && nav.maxTouchPoints) || 0);
      var standalone = input.standalone != null ? !!input.standalone : isStandalone(nav);

      /* 아이패드는 iPadOS 13 부터 "Macintosh" 로 오지만 손가락이 여러 개입니다 */
      var ios = /iPad|iPhone|iPod/i.test(ua) || (/Macintosh/i.test(ua) && touch > 1);
      var android = /Android/i.test(ua);
      var inapp = '';
      for (var i = 0; i < INAPP.length; i++) {
        if (INAPP[i].re.test(ua)) { inapp = INAPP[i].name; break; }
      }
      var browser = 'other';
      if (/CriOS/i.test(ua)) browser = 'chrome';
      else if (/FxiOS/i.test(ua)) browser = 'firefox';
      else if (/EdgiOS|Edg\//i.test(ua)) browser = 'edge';
      else if (/OPiOS|OPR\//i.test(ua)) browser = 'opera';
      else if (/Chrome|Chromium/i.test(ua)) browser = 'chrome';
      else if (/Firefox/i.test(ua)) browser = 'firefox';
      else if (/Safari/i.test(ua)) browser = 'safari';

      var kind;
      if (standalone) kind = 'standalone';
      else if (ios && inapp) kind = 'ios-inapp';
      else if (ios && browser === 'safari') kind = 'ios-safari';
      else if (ios) kind = 'ios-other';
      else if (android && inapp) kind = 'android-inapp';
      else if (android) kind = 'android';
      else kind = 'desktop';

      return {
        kind: kind,
        ios: ios,
        android: android,
        inapp: !!inapp,
        inappName: inapp,
        browser: browser,
        standalone: standalone,
        link: linkOf(input.href),
        canPrompt: kind !== 'standalone' && !ios && !!deferredPrompt
      };
    }

    /* ---------- MY 탭 한 줄 버튼 ---------- */
    function subOf(env) {
      if (env.kind === 'ios-safari') return 'Safari 공유 → 홈 화면에 추가, 3단계';
      if (env.kind === 'ios-inapp') return (env.inappName || '지금 앱') + '에서는 안 보여요 · Safari로 3단계';
      if (env.kind === 'ios-other') return 'Safari로 열어 3단계면 끝나요';
      if (env.kind === 'android' || env.kind === 'android-inapp') {
        return env.canPrompt ? '앱처럼 전체 화면으로 켜기' : '브라우저 메뉴 ⋮ → 홈 화면에 추가';
      }
      return '주소창 없이 앱처럼 켜기';
    }

    function entryHtml(env) {
      env = env || detect();
      if (env.kind === 'standalone') return '';
      return '<button type="button" class="install-entry" data-act="install-app" data-install="' + U.esc(env.kind) + '"' +
        ' aria-label="홈 화면에 앱 추가 안내 열기">' +
        '<span class="install-entry__ico" aria-hidden="true">📲</span>' +
        '<span class="install-entry__txt">' +
        '<span class="install-entry__t">홈 화면에 앱 추가</span>' +
        '<span class="install-entry__s">' + U.esc(subOf(env)) + '</span>' +
        '</span>' + UI.icon('arrow') + '</button>';
    }

    /* ---------- 안내 시트 ---------- */
    /* 단계 한 줄 — 번호 · 설명 · 오른쪽에 작은 그림 */
    function stepHtml(n, title, desc, art) {
      return '<li class="ipwa__step">' +
        '<span class="ipwa__n">' + n + '</span>' +
        '<div class="ipwa__b"><b class="ipwa__t">' + title + '</b>' +
        '<span class="ipwa__d">' + desc + '</span></div>' +
        (art || '') + '</li>';
    }

    function artShare() {
      return '<span class="ipwa__art ipwa__art--share" aria-hidden="true">' +
        '<span class="ipwa__bar">' +
        '<i class="ipwa__dot"></i><i class="ipwa__dot"></i>' +
        '<i class="ipwa__glyph is-on">' + ART.share + '</i>' +
        '<i class="ipwa__dot"></i><i class="ipwa__dot"></i>' +
        '</span></span>';
    }

    function artMenu() {
      return '<span class="ipwa__art ipwa__art--menu" aria-hidden="true">' +
        '<span class="ipwa__row"><i class="ipwa__dot"></i><i class="ipwa__ln"></i></span>' +
        '<span class="ipwa__row is-on"><i class="ipwa__glyph">' + ART.homeadd + '</i><i class="ipwa__ln"></i></span>' +
        '<span class="ipwa__row"><i class="ipwa__dot"></i><i class="ipwa__ln"></i></span>' +
        '</span>';
    }

    function artAdd() {
      return '<span class="ipwa__art ipwa__art--add" aria-hidden="true">' +
        '<span class="ipwa__dialog"><i class="ipwa__ln"></i>' +
        '<i class="ipwa__pill is-on">추가</i></span></span>';
    }

    function iosSafari(env) {
      return '<p class="sheet__text">아이폰·아이패드는 <b>Safari</b>에서만 홈 화면에 추가할 수 있어요. 아래 3단계면 끝납니다.</p>' +
        '<ol class="ipwa__steps">' +
        stepHtml(1, '아래 <b>공유</b> 버튼을 눌러요',
          '사파리 화면 맨 아래 가운데, 네모에서 화살표가 나오는 모양이에요.', artShare()) +
        stepHtml(2, '아래로 내려 <b>홈 화면에 추가</b>를 눌러요',
          '공유 목록을 조금 내리면 나와요. 없으면 맨 아래 <b>편집</b>에서 켤 수 있어요.', artMenu()) +
        stepHtml(3, '오른쪽 위 <b>추가</b>를 눌러요',
          '이름은 셔틀릭스로 두고 <b>추가</b>를 누르면 홈 화면에 아이콘이 생겨요.', artAdd()) +
        '</ol>' +
        '<p class="ipwa__tip">' + ART.homeadd + '추가한 뒤에는 주소창 없이 앱처럼 열리고, 알림도 조금 더 잘 와요.</p>' +
        '<div class="row gap8 mt16"><button type="button" class="btn grow" data-close="1">알겠어요</button></div>';
    }

    function browserSwitch(env) {
      var who = env.inapp ? (env.inappName || '지금 앱') : (env.browser === 'chrome' ? 'Chrome' : '지금 브라우저');
      return '<div class="ipwa__notice" role="note">' + ART.share +
        '<p><b>지금 브라우저에서는 홈 화면 추가가 안 보일 수 있어요.</b> Safari로 열어 주세요.</p></div>' +
        '<ol class="ipwa__steps">' +
        stepHtml(1, who + ' 오른쪽 위 <b>···</b> 또는 공유 버튼을 눌러요',
          (env.ios ? '메뉴에 <b>Safari로 열기</b>가 있어요.' : '메뉴에 <b>브라우저로 열기</b>가 있어요.'), '') +
        stepHtml(2, '열린 Safari에서 다시 <b>MY → 홈 화면에 앱 추가</b>를 눌러요',
          '같은 안내가 3단계 그림으로 나와요. 아래 링크를 복사해 Safari 주소창에 붙여넣어도 돼요.', '') +
        '</ol>' +
        '<div class="ipwa__link"><span class="ipwa__url">' + U.esc(env.link) + '</span></div>' +
        '<div class="row gap8 mt16">' +
        '<button type="button" class="btn btn--ghost grow" data-ipwa-copy="1">링크 복사</button>' +
        '<button type="button" class="btn grow" data-close="1">알겠어요</button></div>' +
        '<p class="ipwa__tip ipwa__tip--quiet">복사한 링크를 Safari 주소창에 붙여넣으면 바로 열려요.</p>';
    }

    function androidMenu(env) {
      if (env.inapp) {
        return '<div class="ipwa__notice" role="note">' + ART.share +
          '<p><b>지금 앱 안에서는 홈 화면 추가가 안 보여요.</b> Chrome으로 열어 주세요.</p></div>' +
          '<ol class="ipwa__steps">' +
          stepHtml(1, '오른쪽 위 <b>···</b> → <b>Chrome으로 열기</b>',
            '메뉴에 없으면 아래 링크를 복사해 Chrome 주소창에 붙여넣어 주세요.', '') +
          stepHtml(2, 'Chrome에서 <b>⋮ → 홈 화면에 추가</b>',
            '<b>앱 설치</b>가 보이면 그걸 눌러도 같은 앱이 깔려요.', '') +
          '</ol>' +
          '<div class="ipwa__link"><span class="ipwa__url">' + U.esc(env.link) + '</span></div>' +
          '<div class="row gap8 mt16">' +
          '<button type="button" class="btn btn--ghost grow" data-ipwa-copy="1">링크 복사</button>' +
          '<button type="button" class="btn grow" data-close="1">알겠어요</button></div>';
      }
      return '<p class="sheet__text">안드로이드는 <b>Chrome</b>에서 두 번만 누르면 홈 화면에 앱이 생겨요.</p>' +
        '<ol class="ipwa__steps">' +
        stepHtml(1, '오른쪽 위 <b>⋮</b> 를 눌러요', '주소창 오른쪽 끝의 점 세 개예요.',
          '<span class="ipwa__art ipwa__art--dots" aria-hidden="true">' + ART.dots + '</span>') +
        stepHtml(2, '<b>홈 화면에 추가</b> 또는 <b>앱 설치</b>를 눌러요', '설치 팝업이 뜨면 <b>설치</b>를 누르면 돼요.', '') +
        '</ol>' +
        '<p class="ipwa__tip">' + ART.homeadd + '설치하면 주소창 없이 전체 화면으로 열려요.</p>' +
        '<div class="row gap8 mt16"><button type="button" class="btn grow" data-close="1">알겠어요</button></div>';
    }

    function desktopTip() {
      return '<p class="sheet__text">컴퓨터에서는 브라우저 주소창 오른쪽의 <b>설치 아이콘</b>(모니터에 화살표)을 누르면 앱처럼 따로 열 수 있어요.</p>' +
        '<p class="ipwa__tip">휴대폰에서는 <b>Safari</b>(아이폰) 또는 <b>Chrome</b>(안드로이드)에서 열면 홈 화면에 추가할 수 있어요.</p>' +
        '<div class="row gap8 mt16">' +
        '<button type="button" class="btn btn--ghost grow" data-ipwa-copy="1">링크 복사</button>' +
        '<button type="button" class="btn grow" data-close="1">알겠어요</button></div>';
    }

    function sheetBody(env) {
      env = env || detect();
      if (env.kind === 'standalone') {
        return '<p class="sheet__text">지금은 <b>홈 화면 앱</b>으로 열려 있어요. 주소창 없이 그대로 쓰시면 됩니다.</p>' +
          '<div class="row gap8 mt16"><button type="button" class="btn grow" data-close="1">알겠어요</button></div>';
      }
      if (env.kind === 'ios-safari') return iosSafari(env);
      if (env.kind === 'ios-inapp' || env.kind === 'ios-other') return browserSwitch(env);
      if (env.kind === 'android' || env.kind === 'android-inapp') return androidMenu(env);
      return desktopTip(env);
    }

    /* ---------- 링크 복사 (친구 코드 복사와 같은 길) ---------- */
    function copyLink(link) {
      var text = link || LIVE_URL;
      var task = (BM.views.friends && typeof BM.views.friends.copyText === 'function')
        ? BM.views.friends.copyText(text)
        : Promise.resolve(false);
      return task.then(function (done) {
        if (done) {
          UI.haptic(8);
          UI.toast('링크를 복사했어요 · Safari 주소창에 붙여넣기');
        } else {
          UI.toast('복사하지 못했어요. 주소를 길게 눌러 복사해 주세요', 'error');
        }
        return done;
      });
    }

    /* ---------- beforeinstallprompt (안드로이드 크롬) ---------- */
    var deferredPrompt = null;
    if (typeof window !== 'undefined' && window.addEventListener) {
      window.addEventListener('beforeinstallprompt', function (e) {
        /* 작은 미리 안내 대신 우리 버튼에서 띄웁니다 */
        if (e && typeof e.preventDefault === 'function') e.preventDefault();
        deferredPrompt = e;
        /* 이미 그려 둔 버튼의 한 줄 설명도 '설치 팝업' 쪽으로 바꿔 줍니다 */
        try {
          var sub = document.querySelector('.install-entry__s');
          if (sub) sub.textContent = '앱처럼 전체 화면으로 켜기';
        } catch (err) { /* 무시 */ }
      });
      window.addEventListener('appinstalled', function () {
        deferredPrompt = null;
        /* 설치가 끝나면 MY 의 버튼은 더 할 일이 없습니다 */
        try {
          var el = document.querySelector('.install-entry');
          if (el && el.parentNode) el.parentNode.removeChild(el);
        } catch (err) { /* 무시 */ }
      });
    }

    function promptInstall() {
      var ev = deferredPrompt;
      if (!ev || typeof ev.prompt !== 'function') return Promise.resolve({ ok: false, reason: 'unavailable' });
      var asked;
      try { asked = ev.prompt(); } catch (e) { asked = null; }
      return Promise.resolve(asked).then(function () {
        return ev.userChoice || null;
      }).then(function (choice) {
        deferredPrompt = null;
        var accepted = !!(choice && choice.outcome === 'accepted');
        UI.toast(accepted ? '홈 화면에 추가하는 중이에요' : '나중에 MY 탭에서 다시 추가할 수 있어요');
        return { ok: accepted, outcome: (choice && choice.outcome) || '', reason: accepted ? '' : 'dismissed' };
      }, function () {
        deferredPrompt = null;
        return { ok: false, reason: 'unavailable' };
      });
    }

    /* ---------- 화면 열기 ---------- */
    function openSheet(env) {
      env = env || detect();
      var wrap = UI.openSheet({ title: '홈 화면에 앱 추가', body: sheetBody(env) });
      if (!wrap) return null;
      wrap.addEventListener('click', function (ev) {
        var cp = ev.target.closest ? ev.target.closest('[data-ipwa-copy]') : null;
        if (!cp) return;
        ev.preventDefault();
        copyLink(env.link).then(function (done) {
          if (done && cp) {
            cp.classList.add('is-done');
            cp.textContent = '복사했어요 ✓';
          }
        });
      });
      return wrap;
    }

    function tap() {
      var env = detect();
      UI.haptic(8);
      if (env.kind === 'standalone') {
        UI.toast('이미 홈 화면 앱으로 열려 있어요');
        return Promise.resolve({ opened: 'toast' });
      }
      if (env.canPrompt) {
        return promptInstall().then(function (res) {
          if (res && res.reason === 'unavailable') {
            openSheet(detect());
            return { opened: 'sheet' };
          }
          return res;
        });
      }
      openSheet(env);
      return Promise.resolve({ opened: 'sheet' });
    }

    return {
      LIVE_URL: LIVE_URL,
      detect: detect,
      linkOf: linkOf,
      entryHtml: entryHtml,
      sheetBody: sheetBody,
      openSheet: openSheet,
      copyLink: copyLink,
      promptInstall: promptInstall,
      tap: tap,
      hasPrompt: function () { return !!deferredPrompt; }
    };
  })();
  BM.pwa = pwaInstall;

  function myAvatar(me) {
    return D.avatarOf({ theme: (me && me.theme) || {}, avatar: (me && me.theme && me.theme.avatar) || '🏸' });
  }

  function myMatchProfile(state) {
    var key = (state.me && state.me.key) || '';
    return (state.data.matchProfiles || []).filter(function (m) { return m.userKey === key; })[0] || {};
  }

  function rolePillOf(id) {
    var r = D.roleById(id);
    if (!r) return '';
    return '<span class="pill pill--role" data-rolepill="' + r.id + '">' + U.esc(r.label) + '</span>';
  }

  function genderPillOf(g) {
    var v = D.normalizeGender(g);
    if (!v || v === '비공개') return '';
    return '<span class="pill pill--gender pill--' + (v === '여성' ? 'f' : 'm') + '">' + U.esc(v) + '</span>';
  }

  /* 플레이 스타일 — 급수·성별과 나란히 프로필 카드에 보여 줍니다 */
  function styleOf(state, me, mp) {
    return D.normalizeStyle((mp && mp.style) || (me && me.style) ||
      (me && me.theme && me.theme.style) || '');
  }

  function stylePillOf(v) {
    var s = D.normalizeStyle(v);
    if (!s) return '';
    return '<span class="pill pill--style">' + U.esc(s) + '</span>';
  }

  /* bm-v1.57.0 — 테마 4종은 모두 무료입니다. 하트 배지·잠금·구매 안내 없이
   * 누르는 즉시 적용되고, 고른 테마는 MY › 테마와 시작 화면이 같은 저장을 씁니다. */
  function themeSwatches(state) {
    var current = (state.me && state.me.theme && state.me.theme.theme) || 'th_def';
    return '<div class="themes">' + D.THEMES.map(function (t) {
      return '<button class="theme swatch--' + t.id + (current === t.id ? ' is-on' : '') + '" data-theme="' + t.id + '"' +
        ' aria-pressed="' + (current === t.id ? 'true' : 'false') + '"' +
        ' title="' + U.esc(t.name + (current === t.id ? ' · 지금 테마' : ' · 무료')) + '">' +
        '<span class="theme__dot"></span><span class="theme__name">' + U.esc(t.name) + '</span>' +
        '<span class="theme__hint">' + U.esc(t.hint) + '</span></button>';
    }).join('') + '</div>';
  }

  /* 테마 고르기 — 모두 무료라 하트 확인 없이 바로 저장·적용합니다.
   * 예전에 하트로 열었던 기기·구매 기록은 그대로 남고 원장 계산도 건드리지 않습니다. */
  function pickTheme(ctx, id) {
    var res = ctx.actions.setTheme(id);
    if (res && res.ok) {
      UI.haptic(8);
      UI.toast('테마를 적용했어요');
      return;
    }
    if (res && res.reason === 'locked') UI.toast('잠시만요, 처리 중이에요');
    else UI.toast('테마를 바꾸지 못했어요', 'error');
  }

  /* ---------- 하트 충전(공용 시트) ----------
   * MY 안에서도 하트가 모자란 자리(테마·프레임·배지)는 토스트로 끝내지 않고
   * js/ads.js 의 공용 충전 시트를 열어 출석·광고로 바로 채우게 합니다. */
  function openHeartSheet(ctx, opts) {
    if (BM.ads && typeof BM.ads.openHeartSheet === 'function') {
      return BM.ads.openHeartSheet(ctx, opts || {});
    }
    UI.toast('MY 하트 카드에서 충전할 수 있어요', 'error');
    return null;
  }

  /* bm-v1.201.0 — 하트 숫자는 js/ads.js heartSummary 한 벌만 읽습니다(getStatus 를 그대로 넓힌 값).
   *  · MY 하트 카드·미리보기 시트가 각자 잔액·부족분을 세지 않아, 같은 하트를 화면마다 다르게 말하지 않습니다. */
  function liveHearts(hearts) {
    if (BM.ads && typeof BM.ads.heartSummary === 'function') return BM.ads.heartSummary(hearts);
    return (BM.ads && typeof BM.ads.getStatus === 'function') ? BM.ads.getStatus(hearts) : hearts;
  }

  /* 광고 버튼 아래 한 줄 — '남은 3/5회 · 다음 광고까지 12초' (bm-v1.47.0)
   *  쿨타임 초가 1초마다 줄어 지금 눌러도 되는지가 바로 보입니다. */
  function adLabel(hearts) {
    var h = liveHearts(hearts);
    if (BM.ads && typeof BM.ads.adMeterText === 'function') return BM.ads.adMeterText(h);
    if (BM.ads && typeof BM.ads.adText === 'function') return BM.ads.adText(h);
    if (!h.adRemaining) return '오늘 모두 받았어요';
    if (h.nextAdInSec > 0) return '다음 광고까지 ' + h.nextAdInSec + '초';
    return '남은 ' + h.adRemaining + '회';
  }


  /* 연속 출석 안내 — 문구 규칙 계산은 js/my-logic.js (L.streakText) */
  function streakLine(hearts) {
    return L.streakText(hearts);
  }

  /* 3·7·14·30일 연속 출석 보너스 한 줄 (bm-v1.73.0) — 공용 충전 시트와 같은 문구를 씁니다 */
  function streakBonusLine(hearts) {
    var live = liveHearts(hearts);
    if (BM.ads && typeof BM.ads.streakText === 'function') return BM.ads.streakText(live);
    var b = hearts.streakBonus;
    if (!b || !(b.amount > 0)) return '';
    return b.left + '일 더 하면 보너스 하트 +' + b.amount;
  }

  /* 오늘의 하트 부스트 한 줄 (bm-v1.73.0) — 하트 부스트를 아직 열지 않은 사람도
   * 오늘 첫 리워드 광고 한 편에 하트 +1을 더 받습니다. */
  function dailyBoostLine(hearts) {
    var live = liveHearts(hearts);
    if (BM.ads && typeof BM.ads.dailyBoostText === 'function') return BM.ads.dailyBoostText(live);
    return '';
  }

  /* 내 체육관 후기 좋아요 한 줄 (bm-v1.99.0)
   *  · 다른 사람이 내 후기에 ❤ 를 누를 때만 하트 +1, 하루 3개까지.
   *  · hearts.reviewLike 가 없으면(예전 상태 객체) 0/3 으로 보여 줍니다. */
  function reviewLikeLine(hearts) {
    return L.reviewLikeText(hearts);
  }

  /* 하트 부스트 줄 (bm-v1.64.0)
   *  · 잠김: '하트 N개로 한 번 열면 매일 출석·광고 적립이 +1' + '하트 3개로 열기' — 누르면 하트 시트로.
   *  · 켜짐: '적용 중(+1)' · 끄기 버튼. 상태는 프로필 꾸미기 JSON의 boost 값입니다.
   *  · bm-v1.84.0 — 바로 위 '오늘의 하트 부스트'(무료·광고 1회)와 헷갈리지 않게
   *    이 줄은 '꾸미기'라고 밝히고, 하트 3개로 무엇이 열리는지 한 줄로 적습니다.
   *  · bm-v1.123.0 — 두 이름이 나란히 서도 무료/유료가 바로 갈리도록 하트로 여는 쪽은
   *    '영구'를 앞에 붙입니다(한 번 열면 계속 · 하루 1회 무료 줄과 다른 점). */
  /* 영구 하트 부스트가 실제로 올려 주는 것 — 출석·광고 두 가지뿐입니다 (12-03)
   *  · 해금해도 프로필 프레임·배경·아이콘·배지·라켓 파츠는 열리지 않습니다(각각 따로 엽니다).
   *  · 숫자는 규칙값(HEART_RULES)에서 계산해 문구가 규칙과 어긋나지 않게 합니다:
   *    출석 1→2 · 광고 1→2 · 하루 최대 +12(출석 2 + 광고 2×5) — 2026-12-23 아침 점검 ③. */
  function boostPerks(hearts) {
    var g = L.boostGain(hearts);
    return '<span class="boostline__perks">' +
      '<em>출석 +' + g.checkin + '→+' + g.checkinTo + '</em>' +
      '<em>광고 +' + g.ad + '→+' + g.adTo + '</em>' +
      '<em>하루 최대 +' + g.cap + '개</em></span>';
  }

  function boostLine(hearts) {
    var b = (hearts && hearts.boost) || {};
    var price = Math.max(1, Number(b.price) || 3);
    var owned = !!b.owned, on = !!b.equipped;
    var sub = on ? '적용 중(+' + Math.max(1, Number(b.bonus) || 1) + ') · 출석·광고 적립이 계속 붙어요'
      : owned ? '켜면 매일 출석·광고 적립이 +1'
        : '하트 ' + price + '개로 한 번 열면 매일 출석·광고 적립이 +1';
    var btn = owned
      ? '<button type="button" class="chip chip--sm' + (on ? ' is-on' : '') + '" data-act="boost" data-boost="' + (on ? '0' : '1') + '" aria-pressed="' + (on ? 'true' : 'false') + '">' + (on ? '끄기' : '켜기') + '</button>'
      : '<button type="button" class="chip chip--sm" data-act="boost" data-boost="1">하트 ' + price + '개로 열기</button>';
    return '<div class="boostline' + (on ? ' is-on' : '') + '" data-region="boost">' +
      UI.icon('spark') +
      '<span class="boostline__txt">' +
      '<span class="boostline__t">영구 하트 부스트 · 꾸미기</span>' +
      '<span class="boostline__s">' + U.esc(sub) + '</span></span>' +
      boostPerks(hearts) + btn + '</div>';
  }

  /* 하트 부스트 열기/켜기/끄기 (bm-v1.64.0)
   *  하트 지갑 카드와 꾸미기 시트가 같은 흐름을 씁니다.
   *  · 처음이면 하트 3개로 해금(모자라면 공용 하트 시트 → 채우면 그 자리에서 열기)
   *  · 그 뒤 setHeartBoost(true/false) 로 켜고 끕니다. */
  function runBoost(ctx, want, after) {
    var hearts = (ctx.store.state.data && ctx.store.state.data.hearts) || {};
    var bst = hearts.boost || {};
    var price = Math.max(1, Number(bst.price) || 3);

    function equip(on) {
      var onRes = ctx.actions.setHeartBoost(on);
      if (onRes && onRes.ok) {
        UI.toast(on ? '하트 부스트를 켰어요 · 출석·광고 +1' : '하트 부스트를 껐어요');
        UI.haptic(10);
      } else if (onRes && onRes.reason === 'not_owned') {
        UI.toast('먼저 하트로 하트 부스트를 열어 주세요');
      } else if (onRes && onRes.reason === 'locked') {
        UI.toast('잠시만요, 처리 중이에요');
      } else {
        UI.toast('바꾸지 못했어요. 잠시 뒤 다시 시도해 주세요', 'error');
      }
      if (after) after();
    }

    if (want && !bst.owned) {
      /* bm-v1.75.0 — 하트 구매도 서버가 처리합니다(결과가 Promise 로 올 수 있어 U.when) */
      U.when(ctx.actions.buyDeco('boost', 'heart'), function (buyRes) {
        if (buyRes && buyRes.ok) {
          UI.toast(buyRes.purchased ? '하트 ' + buyRes.price + '개로 하트 부스트를 열었어요' : '이미 열려 있어요');
          UI.haptic(12);
        } else if (buyRes && buyRes.reason === 'hearts') {
          openHeartSheet(ctx, {
            need: price,
            intro: function (s) {
              return '<p class="sheet__text">영구 하트 부스트 — <b>하트 ' + price +
                '개</b>로 한 번 열면 계속 써요. ' + U.esc(L.boostGainText(hearts)) + '까지 받아요. ' +
                '지금 <b>' + s.balance + '개</b> 있어요.' +
                (s.balance < price ? ' <span class="warn">' + (price - s.balance) + '개 부족</span>' : '') +
                '<br><small class="hint">프레임·배지 같은 다른 꾸미기는 이 해금에 포함되지 않아요.</small></p>';
            },
            continueLabel: '열기',
            onContinue: function () { runBoost(ctx, true, after); }
          });
          return;
        } else if (buyRes && buyRes.reason === 'locked') {
          UI.toast('잠시만요, 처리 중이에요');
          return;
        } else if (buyRes && (buyRes.reason === 'offline' || buyRes.reason === 'login')) {
          UI.toast(buyRes.message || '인터넷에 연결되면 열 수 있어요', 'error');
          return;
        } else {
          UI.toast('지금은 열 수 없어요. 잠시 뒤 다시 시도해 주세요', 'error');
          return;
        }
        equip(true);
      });
      return;
    }
    equip(want);
  }

  /* ============================================================
   * 🎮 3D 배드민턴 치기 입구 (bm-v1.168.0)
   *
   *  승우 님: "배드민턴 치는거 들어가는칸도 안보여" · "눈에 바로보이게"
   *   · 예전에는 내 커스텀 라켓 시트 → '저장 · 공유' 접힘 안에만 있어서 밖에서는 보이지 않았습니다.
   *   · MY 의 라켓 카드 바로 아래에 한 줄로 꺼내, 시트를 열지 않아도 눌러 갈 수 있게 했습니다.
   *   · 지금 입은 라켓 그대로 — racketcustom.openPlay3d 가 ?c= 스킨을 붙여 게임으로 넘깁니다.
   * ============================================================ */
  function gameEntryHtml(state) {
    var RC = BM.racketcustom;
    if (!RC || typeof RC.openPlay3d !== 'function') return '';
    return '<button type="button" class="gameentry" data-act="play3d"' +
      ' aria-label="지금 입은 내 라켓으로 3D 배드민턴 게임 치러 가기">' +
      '<span class="gameentry__ico" aria-hidden="true">🎮</span>' +
      '<span class="gameentry__txt">' +
        '<span class="gameentry__t">3D 배드민턴 치기</span>' +
        '<span class="gameentry__s">내 라켓 그대로 · SMASH RALLY 3D</span>' +
      '</span>' +
      UI.icon('arrow', 'gameentry__car') + '</button>';
  }

  /* bm-v1.191.0 — 내 라켓 파츠 보유/해금 한 줄
   *  · 집계 규칙은 js/my-logic.js (L.racketCollection) — 화면은 그 값을 한 줄로 그립니다.
   *  · "몇 개나 모았는지, 다 열려면 하트가 얼마나 필요한지"를 MY 첫 화면에서 바로 봅니다. */
  function racketCollectionLine(state) {
    var RC = BM.racketcustom;
    if (!RC || !L.racketCollection || typeof RC.customOf !== 'function') return '';
    var col = L.racketCollection(RC.customOf((state && state.me) || {}), RC);
    if (!col || !col.total) return '';
    var body = col.locked
      ? '내 라켓 파츠 <b>' + col.owned + '</b>/' + col.total + ' 보유 · 다 열려면 하트 <b>' + col.hearts + '개</b>'
      : '내 라켓 파츠 <b>' + col.total + '개</b>를 모두 모았어요';
    /* 한 줄짜리 안내라 아이콘 없이 글자만 — 좁은 화면에서도 줄이 갈라지지 않습니다 */
    return '<p class="hint racketcol" data-racket-col="' + col.owned + '/' + col.total + '">' +
      '<span>' + body + '</span></p>';
  }

  function heartCard(hearts) {
    var sum = liveHearts(hearts);
    /* 한도·게이지·내역 정리는 js/my-logic.js 가 셉니다(화면은 그리기만) */
    var lim = L.heartLimits(hearts);
    var histSum = L.ledgerSummary(hearts.history);
    var adPct = lim.adPct;
    var adDisabled = !sum.canWatchAd ? ' disabled' : '';
    var checkDisabled = !sum.canCheckIn ? ' disabled' : '';
    var recent = L.ledgerRows(hearts.history, 3);
    var free = (BM.ads && typeof BM.ads.freeText === 'function') ? BM.ads.freeText(sum) : '';
    var freeD = (BM.ads && typeof BM.ads.freeDetail === 'function') ? BM.ads.freeDetail(sum) : '';
    /* bm-v1.124.0 — 출시 전 축소 정리(기획 제안 ①): 하트 카드 첫 화면은
     *  출석 · 광고 · 부스트 한 줄만 남기고, 나머지 적립 안내(무료 하트 풀 · 오늘의 부스트 ·
     *  연속 출석 보너스 · 후기 좋아요)는 '적립 안내 더 보기' 접기 안으로 모읍니다.
     *  값·1초 갱신(data-free · data-ad-can)·문구는 그대로라 기능은 하나도 줄지 않습니다. */
    return '<section class="card card--heart" data-region="heart">' +
      '<header class="card__head"><h2>' + UI.icon('heart') + '하트</h2>' +
      '<span class="heartchip">' + sum.balance + '</span></header>' +

      '<div class="heartstats">' +
      '<div><strong class="up">+' + (hearts.todayEarned || 0) + '</strong><span>오늘 얻음</span></div>' +
      '<div><strong>' + sum.balance + '</strong><span>잔액</span></div>' +
      '<div><strong data-ad-stat>' + lim.adStat + '</strong><span>오늘 광고</span></div>' +
      '</div>' +
      /* bm-v1.87.0 — 오늘 남은 광고 시청 횟수를 한 줄로 또렷하게('오늘 N/5회 남음') */
      '<p class="adleft" data-ad-left>' +
      '<span data-ad-left-t>' + U.esc(BM.ads && typeof BM.ads.adLeftText === 'function'
        ? BM.ads.adLeftText(sum) : ('오늘 ' + sum.adRemaining + '/' + sum.adLimit + '회 남음')) + '</span></p>' +
      /* bm-v1.145.0 — 오늘 광고 5회를 다 쓴 날에는, 그 아래에 실제 대체 적립 경로를 한 줄로 */
      (BM.ads && typeof BM.ads.altEarnText === 'function' && BM.ads.altEarnText(sum)
        ? '<p class="hint altline" data-alt-earn>' + U.esc(BM.ads.altEarnText(sum)) + '</p>' : '') +

      '<div class="heartacts">' +
      '<button class="btn btn--ghost grow heartact" data-act="checkin"' + checkDisabled + '>' +
      '<span class="heartact__t">' + UI.icon('check') + '출석 체크</span>' +
      '<span class="heartact__s">' + (lim.checkedInToday ? '오늘 완료' : '+' + lim.checkinReward + ' · 하루 1회') + '</span></button>' +
      '<button class="btn btn--primary grow heartact" data-act="ad" data-ad-btn' + adDisabled + '>' +
      '<span class="heartact__t">' + UI.icon('spark') + '광고 보고 받기</span>' +
      '<span class="heartact__s" data-ad-sub>' + U.esc(adLabel(hearts)) + '</span></button>' +
      '</div>' +
      '<div class="adbar" aria-hidden="true"><i style="width:' + adPct + '%"></i></div>' +
      /* 부스트 1종만 기본 노출 — 무료·유료 이름이 갈리도록 '영구 하트 부스트 · 꾸미기' */
      boostLine(hearts) +

      /* 접기 — 세부 적립 안내. 펼치면 예전과 같은 값이 그대로 나옵니다. */
      '<details class="heartmore" data-heart-more>' +
      '<summary class="heartmore__sum">' + UI.icon('check') +
      '<span>출석 보너스 · 무료 하트 안내</span><i class="heartmore__chev" aria-hidden="true"></i></summary>' +
      '<div class="heartmore__body">' +
      /* 오늘 남은 무료 적립분 — 광고 쿨타임과 함께 1초마다 갱신됩니다 */
      '<p class="freeline" data-free-line' + (sum.freeHeartsLeft > 0 ? '' : ' is-done') + '>' + UI.icon('spark') +
      '<span data-free>' + U.esc(free) + '</span>' +
      '<span class="freeline__d" data-free-d>' + U.esc(freeD) + '</span></p>' +
      /* bm-v1.112.0 — '오늘 광고로 하트 몇 개까지 모을 수 있는지' */
      (BM.ads && typeof BM.ads.adCanEarnText === 'function' && BM.ads.adCanEarnText(sum)
        ? '<p class="hint" data-ad-can>' + U.esc(BM.ads.adCanEarnText(sum)) + '</p>' : '') +
      '<p class="streakline">' + UI.icon('check') + '<span>' + U.esc(streakLine(hearts)) + '</span></p>' +
      (streakBonusLine(hearts)
        ? '<p class="streakbonus">' + UI.icon('spark') + '<span>' + U.esc(streakBonusLine(hearts)) + '</span></p>'
        : '') +
      (dailyBoostLine(hearts)
        ? '<p class="hint dailyline" data-daily-boost>' + U.esc(dailyBoostLine(hearts)) + '</p>'
        : '') +
      /* bm-v1.99.0 — 후기 좋아요 보상 안내 (오늘 N/3) */
      '<p class="hint reviewline" data-review-line>' + UI.icon('heart') + '<span>' +
      U.esc(reviewLikeLine(hearts)) + '</span></p>' +
      '</div></details>' +

      (recent.length ? '<ul class="ledger">' + recent.map(ledgerRow).join('') + '</ul>'
        : '<p class="hint">아직 하트 내역이 없어요. 출석 체크로 시작해 보세요.</p>') +
      (histSum.count > 3
        ? '<button class="linkbtn" data-act="history">전체 내역 ' + histSum.count + '건 보기</button>' : '') +
      /* bm-v1.199.0 (Day 29) — 소모처·쿨타임 안내도 js/ads.js 의 SPEND_ROWS 한 곳에서 (시트와 같은 숫자) */
      '<p class="hint spendline">' + U.esc(BM.ads && typeof BM.ads.spendLineText === 'function'
        ? BM.ads.spendLineText(sum, true)
        : ('광고는 ' + hearts.adCooldownSec + '초 간격 · 매칭 ' + hearts.matchCost + ' · 선물 ' + hearts.giftCost)) +
      '</p>' +
      '</section>';
  }

  /* ---------- 계정 카드 (로그인 상태 · 로그아웃) ---------- */
  function isGuest() {
    var s = BM.auth && BM.auth.session ? BM.auth.session() : null;
    return !s || s.kind === 'guest';
  }

  function accountCard(state) {
    var auth = BM.auth;
    var s = auth.session();
    var kind = s ? s.kind : 'guest';
    var name = (s && s.name) || (state.me && state.me.nick) || '회원';
    var email = (s && s.email) || '';
    /* 실제 데이터 통로를 봅니다.
     * 예전에는 bridgeUrl()(저장 값이 없으면 기본 주소를 돌려줌)로 판단해서
     * 기기 저장(local) 모드에서도 '시트 브리지 계정'이라고 잘못 보였습니다. */
    var live = (s && s.source === 'sheets') || state.mode === 'sheets';
    /* 계정 사진도 http/https(또는 앱이 자른 data:image)만 — javascript:·data:text/html 차단 */
    var picUrl = s && s.picture ? D.safeImageUrl(s.picture) : '';
    var pic = picUrl
      ? '<img class="acc__pic" src="' + U.esc(picUrl) + '" alt="">'
      : '<span class="acc__pic acc__pic--emoji">' + (kind === 'google' ? 'G' : kind === 'email' ? '✉' : '🏸') + '</span>';
    var hint = kind === 'guest'
      ? '체험 모드 기록은 이 기기에만 저장돼요. 로그인하면 계정별로 따로 보관됩니다.'
      : kind === 'google'
        ? (s.demo ? '데모 Google 계정으로 미리보는 중이에요. 실제 계정은 Client ID를 넣으면 연결됩니다.' : 'Google 계정과 연결되어 있어요.')
        : auth.hasSupabaseAuth()
          ? '서버(Supabase) 계정으로 로그인했어요. 기록이 다른 기기와 이어집니다.'
          : (live ? '구글 시트 브리지 계정으로 로그인했어요.' : '이 기기에 저장된 체험 계정이에요.');
    return '' +
      '<section class="card" data-region="account">' +
      '<header class="card__head"><h2>계정</h2>' +
      '<span class="pill ' + (kind === 'guest' ? 'pill--ghost' : 'pill--ok') + '">' + U.esc(auth.kindLabel(s)) + '</span></header>' +
      '<div class="acc">' + pic +
      '<div class="acc__id"><strong>' + U.esc(name) + '</strong>' +
      '<span>' + U.esc(email || (kind === 'guest' ? '로그인 없이 둘러보는 중' : '')) + '</span></div>' +
      (kind === 'guest'
        ? '<button type="button" class="btn btn--ghost btn--sm" data-act="account-login">로그인</button>'
        : '<button type="button" class="btn btn--ghost btn--sm" data-act="logout">로그아웃</button>') +
      '</div>' +
      (auth.hasSupabaseAuth()
        ? '<div class="row gap8 mt8"><button type="button" class="linkbtn" data-act="change-password">' + UI.icon('shield') + '비밀번호 변경</button></div>'
        : '') +
      '<p class="hint">' + hint + '</p>' +
      '</section>';
  }

  /* ---------- 개인정보 · 계정 삭제 (Play 스토어 필수 항목) ---------- */
  function legalCard(state) {
    var s = BM.auth.session();
    var guest = !s || s.kind === 'guest';
    return '' +
      '<section class="card" data-region="legal">' +
      '<header class="card__head"><h2>개인정보 · 계정</h2></header>' +
      '<div class="row gap8 mt8 legal__row">' +
      '<a class="linkbtn legal__link" href="privacy.html" target="_blank" rel="noopener">' + UI.icon('shield') + '개인정보처리방침</a>' +
      '<button type="button" class="linkbtn legal__link" data-act="help">' + UI.icon('doc') + '이용안내</button>' +
      '</div>' +
      (guest
        ? '<p class="hint">체험 모드에는 계정이 없어요. 지금 남긴 기록은 <b>이 기기에만</b> 저장되고, 위의 ‘저장된 기록 모두 지우기’로 언제든 지울 수 있어요.</p>'
        : '<p class="hint">탈퇴하면 프로필·일지·채팅·매칭 신청 등 <b>계정의 모든 기록</b>이 삭제되고 되돌릴 수 없어요.</p>' +
          '<button type="button" class="btn btn--danger btn--sm mt8" data-act="delete-account">회원 탈퇴</button>') +
      '</section>';
  }

  function ledgerRow(h) {
    var iconName = h.delta > 0 ? 'plus' : 'arrow';
    var note = h.note ? ' · ' + h.note : '';
    return '<li><span class="ledger__k ledger__k--' + U.esc(h.kind) + '">' + UI.icon(iconName) + '</span>' +
      '<span class="ledger__l">' + U.esc(h.label + note) + '</span>' +
      '<span class="' + (h.delta > 0 ? 'up' : 'down') + '">' + (h.delta > 0 ? '+' : '') + h.delta + '</span>' +
      '<time>' + U.timeAgo(h.at) + '</time></li>';
  }


  var adTimer = null;

  function updateAdButton(root, hearts) {
    var btn = root.querySelector('[data-ad-btn]');
    if (!btn) return;
    var sub = btn.querySelector('[data-ad-sub]');
    if (sub) sub.textContent = adLabel(hearts);
    btn.disabled = !liveHearts(hearts).canWatchAd;
  }

  function stopAdTicker() {
    if (adTimer) { clearInterval(adTimer); adTimer = null; }
  }

  /* 광고 쿨타임을 1초마다 다시 계산합니다.
   *  · nextAdAt(절대 시각)에서 남은 초를 다시 구해 "다음 광고까지 N초"가 줄어듭니다.
   *  · 0초가 되면 버튼을 바로 열고 화면을 한 번 다시 그립니다.
   *  · 화면이 사라지면(탭 이동 등) 타이머를 끕니다 — adTimer 누수 방지. */
  function startAdTicker(root, ctx) {
    stopAdTicker();
    if (typeof setInterval !== 'function') return;
    var heartsNow = function () { return (ctx.store.state.data.hearts || {}); };
    if (!liveHearts(heartsNow()).nextAdInSec) return;

    adTimer = setInterval(function () {
      if (!root || (typeof root.isConnected === 'boolean' && !root.isConnected)) { stopAdTicker(); return; }
      var hearts = heartsNow();
      var h = liveHearts(hearts);
      var btn = root.querySelector('[data-ad-btn]');
      if (!btn) { stopAdTicker(); return; }
      var sub = btn.querySelector('[data-ad-sub]');
      if (sub) sub.textContent = adLabel(hearts);
      /* '오늘 광고 N/5' 칸도 함께 — 남은 횟수가 바뀌면 바로 따라갑니다 */
      var stat = root.querySelector('[data-ad-stat]');
      if (stat) stat.textContent = L.heartLimits(h).adStat;
      var free = root.querySelector('[data-free]');
      if (free && BM.ads && typeof BM.ads.freeText === 'function') free.textContent = BM.ads.freeText(h);
      var freeD = root.querySelector('[data-free-d]');
      if (freeD && BM.ads && typeof BM.ads.freeDetail === 'function') freeD.textContent = BM.ads.freeDetail(h);
      var leftT = root.querySelector('[data-ad-left-t]');
      if (leftT && BM.ads && typeof BM.ads.adLeftText === 'function') leftT.textContent = BM.ads.adLeftText(h);
      /* bm-v1.145.0 — 한도를 다 채우면 대체 적립 경로 줄이 그 자리에서 따라갑니다 */
      var altLine = root.querySelector('[data-alt-earn]');
      if (altLine && BM.ads && typeof BM.ads.altEarnText === 'function') {
        var altTxt = BM.ads.altEarnText(h);
        if (altTxt) altLine.textContent = altTxt;
        else if (altLine.parentNode) altLine.parentNode.removeChild(altLine);
      }
      if (h.nextAdInSec > 0) return;

      /* 0초 — 버튼을 바로 열고, 잔액·오늘 남은 무료 하트를 다시 계산합니다 */
      btn.disabled = !h.canWatchAd;
      stopAdTicker();
      ctx.refresh();
    }, 1000);
  }

  /* 보상형 광고 재생
   *  실제 재생·결과 판정은 js/ads.js(BM.ads)가 맡습니다.
   *  1) 네이티브 앱(WebView) 브리지가 있으면 그쪽에 위임하고, 결과는
   *     BM.app.onRewardAdResult(true) 로 돌아옵니다. (AdMob 등)
   *  2) 웹/PWA에서는 3초 미리보기 시트를 쓰고, 중간에 닫으면 지급하지 않습니다.
   */
  function playRewardAd(opts) {
    if (BM.ads && typeof BM.ads.showRewarded === 'function') {
      return BM.ads.showRewarded({ unit: (opts && opts.unit) || 'heart_reward' });
    }
    return Promise.resolve({ rewarded: false, adUnit: 'heart_reward', source: 'none', reason: 'no_adapter' });
  }

  /* 접었다 펴는 설정 묶음 — MY는 카드를 쌓지 않고 목록으로 둡니다 */
  var openGroups = {};
  function group(id, iconName, title, value, body, region) {
    return '<details class="group" data-group="' + id + '"' + (openGroups[id] ? ' open' : '') + '>' +
      '<summary class="group__sum">' + UI.icon(iconName) +
      '<span class="group__t">' + U.esc(title) + '</span>' +
      (value ? '<span class="group__v">' + U.esc(value) + '</span>' : '') +
      UI.icon('arrow', 'group__car') + '</summary>' +
      '<div class="group__body"' + (region ? ' data-region="' + region + '"' : '') + '>' + body + '</div></details>';
  }

  function themeName(id) {
    var t = (D.themeById && D.themeById(id)) || null;
    return (t && t.name) || '기본 코트';
  }

  /* ---------- 알림 · 편지지 설정 (v1.20) ----------
   * 둘 다 기기에만 저장되고 기본은 켜짐입니다. 끄면 편지지·알림 없이 그대로 동작해요. */
  function prefOn(state, key) {
    return !(state && state.prefs && state.prefs[key] === false);
  }

  function prefRow(state, key, title, desc) {
    var on = prefOn(state, key);
    return '<div class="prefrow" data-pref-row="' + key + '">' +
      '<div class="prefrow__t"><strong>' + U.esc(title) + '</strong><p>' + U.esc(desc) + '</p></div>' +
      '<button type="button" class="switch' + (on ? ' is-on' : '') + '" role="switch" aria-checked="' + (on ? 'true' : 'false') + '"' +
      ' aria-label="' + U.esc(title + ' ' + (on ? '끄기' : '켜기')) + '" data-act="toggle-' + key + '">' +
      '<i aria-hidden="true"></i><span>' + (on ? '켬' : '끔') + '</span></button></div>';
  }

  /* 실시간 푸시 알림 (bm-v1.57.0) — Firebase 키가 붙기 전에도 상태를 에러 없이 보여 주고,
   * 키가 들어오면 스위치를 켜 둔 사람부터 그대로 구독됩니다. */
  function pushStatusOf() {
    if (BM.push && BM.push.status) return BM.push.status();
    return { id: 'ready', label: 'Firebase 연결 준비됨 · 곧 켜져요', permission: 'default', firebaseReady: false };
  }

  /* 2026-12-04 점심 점검 — 알림이 실제로 오는 길을 패널 맨 위에서 한 줄로 알려 줍니다.
   *  · '새 메시지 알림 켬'인데 '실시간 알림 (앱 켜짐) 꺼짐'으로 보여 헷갈리던 문제:
   *    앱을 켜 둔 동안 오는 알림은 '새 메시지 알림' 스위치를 따르도록 맞췄습니다.
   *  · '브라우저 알림이 차단되어 있어요'는 아래 browserNotifyRow 한 곳에서만 말합니다(두 번 겹침 제거). */
  function notifPermission() {
    return (typeof Notification !== 'undefined' && Notification.permission) || 'unsupported';
  }

  function alarmNow(state) {
    var notifyOn = prefOn(state, 'notify');
    var perm = notifPermission();
    var pushOn = !!(state && state.prefs && state.prefs.push === true);
    var bg = (BM.push && BM.push.background) ? BM.push.background() : { id: 'ready' };
    var ways = [];
    if (notifyOn) ways.push('앱 안 배너 · 짧은 진동');
    if (notifyOn && perm === 'granted') ways.push('브라우저 알림');
    if (pushOn && bg.id === 'linked') ways.push('앱 닫힌 폰 알림');
    var sub;
    if (!notifyOn) sub = '새 메시지 알림을 켜면 앱 안 배너와 짧은 진동으로 바로 알려 드려요.';
    else if (perm === 'denied') sub = '지금은 앱을 열어 둔 동안만 알려 드려요.';
    else if (perm === 'granted') sub = '앱을 켜 두지 않아도 다른 탭에서 브라우저 알림으로 알려 드려요.';
    else if (perm === 'default') sub = '아래에서 브라우저 알림을 허용하면 앱 밖에서도 알려 드려요.';
    else sub = '이 브라우저에서는 앱 안 배너로만 알려 드려요.';
    return '<div class="nnow' + (notifyOn ? ' is-on' : '') + '" data-alarm-now>' +
      '<span class="nnow__k">' + (notifyOn ? '지금 알림 받는 중' : '지금 알림 꺼짐') + '</span>' +
      '<p class="nnow__v" data-alarm-now-ways>' + U.esc(ways.length ? ways.join(' · ') : '받는 알림 없음') + '</p>' +
      '<p class="nnow__s">' + U.esc(sub) + '</p></div>';
  }

  /* 브라우저 알림 권한 — 같은 안내를 두 번 하지 않도록 이 한 곳에서만 보여 줍니다.
   * 2026-12-14 12:00 점검 ③ — 따로 떠 있던 안내 줄을 '알림 설정' 목록의 한 줄로 옮겨
   *  앱 켜짐(새 메시지 알림) → 브라우저 → 앱 닫힘(실시간 푸시) 세 길이 한 목록에서 읽히게 했습니다.
   *  · 예전에는 같은 '폰 설정 > 사이트 설정' 안내가 브라우저 알림 줄과 백그라운드 푸시 줄에
   *    두 번 나왔습니다. 이제 그 문장은 이 줄 한 곳에만 있습니다. */
  function browserNotifyRow() {
    var perm = notifPermission();
    var desc;
    var state;
    if (perm === 'granted') {
      desc = '허용되어 있어요 · 다른 탭·백그라운드에서도 알려 줘요.';
      state = '<span class="pushstatus pushstatus--granted" data-notify-perm-state>허용됨</span>';
    } else if (perm === 'denied') {
      desc = '브라우저 알림이 차단되어 있어요. 폰 설정 > 사이트 설정에서 이 사이트 알림을 허용하면 켜져요.';
      state = '<span class="pushstatus pushstatus--denied" data-notify-perm-state>차단됨</span>';
    } else if (perm === 'default') {
      desc = '한 번 허용하면 앱을 열어 두지 않아도 알려 드려요.';
      state = '<button type="button" class="btn btn--ghost btn--sm" data-act="allow-notify">허용하기</button>';
    } else {
      desc = '이 브라우저는 시스템 알림을 지원하지 않아요. 앱 안 배너로 알려 드려요.';
      state = '<span class="pushstatus pushstatus--unsupported" data-notify-perm-state>지원 안 함</span>';
    }
    return '<div class="prefrow prefrow--perm" data-notify-perm="' + perm + '">' +
      '<div class="prefrow__t"><strong>브라우저 알림</strong><p>' + U.esc(desc) + '</p></div>' +
      state + '</div>';
  }

  function pushRow(state) {
    var on = !!(state && state.prefs && state.prefs.push === true);
    var st = pushStatusOf();
    /* 이 기기가 스토어 앱에 연결돼 있는지는 background()가 압니다 (앱 닫힘 알림의 실제 준비도) */
    var bg = (BM.push && BM.push.background) ? BM.push.background() : { id: 'ready', label: '스토어 앱 연결 준비' };
    /* 차단 안내는 위 browserNotifyRow 가 이미 합니다 — 여기서는 앱 닫힌 알림에 필요한 것만 적습니다 */
    var hint = bg.id === 'denied'
      ? '앱을 닫아 둔 알림이에요 · 스토어 앱 설치가 함께 필요해요.'
      : String(bg.detail || (st.id === 'unsupported'
        ? '이 브라우저는 실시간 푸시를 지원하지 않아요. 앱 안 배너로 알려 드려요.'
        : '앱을 설치하고 알림을 켜면 이 기기가 자동으로 연결돼요.'));
    /* 2026-12-14 12:00 점검 ③ — 브라우저가 막힌 상태는 바로 위 '브라우저 알림' 줄이 이미 '차단됨'으로
     *  말하므로, 이 줄은 이 길에서 아직 모자란 것(스토어 앱 설치)만 표시합니다. */
    var badge = bg.id === 'denied'
      ? '<span class="pushstatus pushstatus--ready" data-push-status>앱 설치 전</span>'
      : '<span class="pushstatus pushstatus--' + U.esc(bg.id) + '" data-push-status>' + U.esc(bg.label) + '</span>';
    return '<div class="prefrow prefrow--push" data-pref-row="push">' +
      '<div class="prefrow__t"><strong>실시간 푸시 알림</strong><p>' + U.esc(hint) + '</p>' +
      badge + '</div>' +
      '<button type="button" class="switch' + (on ? ' is-on' : '') + '" role="switch" aria-checked="' + (on ? 'true' : 'false') + '"' +
      ' aria-label="실시간 푸시 알림 ' + (on ? '끄기' : '켜기') + '" data-act="toggle-push">' +
      '<i aria-hidden="true"></i><span>' + (on ? '켬' : '끔') + '</span></button></div>';
  }

  /* 2026-12-14 12:00 점검 ③ — 예전에는 '알림이 오는 길' 두 장 카드(pushSteps)가
   *  위 요약·스위치·브라우저 안내와 같은 내용을 다시 네 단으로 쌓았습니다.
   *  이제 세 길은 스위치 목록의 세 줄(새 메시지 알림 · 브라우저 알림 · 실시간 푸시 알림)이
   *  각자 한 줄로 맡고, 맨 위 요약이 '지금 무엇으로 오는지'만 말합니다. */
  function alarmPanel(state) {
    return alarmNow(state) +
      prefRow(state, 'notify', '새 메시지 알림', '상대의 새 메시지·1:1 요청이 오면 앱 안 배너와 짧은 진동으로 알려 줘요.') +
      browserNotifyRow() +
      pushRow(state) +
      prefRow(state, 'letter', '편지지 형식 사용', '끄면 1:1 요청을 보낼 때와 받을 때 모두 편지지 대신 간단한 요청 카드로 보여요.') +
      '<p class="hint">이 기기에만 저장돼요. 끄고 켜도 보낸 요청과 기록은 그대로예요.</p>';
  }

  /* 접힌 묶음 제목 옆 요약 — 브라우저 알림이 막혀 있으면 그 이유까지 한눈에 */
  function alarmSummary(state) {
    return '알림 ' + (prefOn(state, 'notify') ? '켬' : '끔') + ' · 편지지 ' + (prefOn(state, 'letter') ? '켬' : '끔') +
      (state && state.prefs && state.prefs.push === true ? ' · 푸시 켬' : '') +
      (notifPermission() === 'denied' ? ' · 브라우저 차단' : '');
  }

  /* ---------- 인스타 공유 카드 (bm-v1.57.0 → v1.61.0 → v1.62.0) ----------
   * v1.62.0에서 MY 입구는 프로필 바로 아래 배너(share-entry, 1탭으로 시트)로 옮겼습니다.
   * 이 패널은 오늘 운동·대회 인증 두 모드 버튼의 문구·배선을 그대로 남겨 둔 조각입니다
   * (기존 테스트·재사용). */
  function sharePanel(state) {
    var n = ((state.data && state.data.records) || []).length;
    return '<p class="sheet__text">운동 기록이나 대회 사진을 인스타 카드로 만들어 스토리에 올려요. ' +
      '카드 문구는 셔틀릭스 · 민턴기록 같은 프리셋에서 고르거나 직접 쓸 수 있어요. ' +
      '매거진 · 필름 · 투명 스티커 중에서 고르고 피드 4:5 · 스토리 9:16으로 저장해요. ' +
      '사진은 폰 안에서만 합쳐지고 서버로 보내지 않아요.</p>' +
      '<div class="row gap8 mt8">' +
      '<button type="button" class="btn btn--primary grow" data-act="share-card" data-sc-mode="today">' +
      UI.icon('camera') + '오늘 운동 카드</button>' +
      '<button type="button" class="btn btn--ghost grow" data-act="share-card" data-sc-mode="comp">' +
      UI.icon('target') + '대회 인증 카드</button></div>' +
      (n ? '<p class="hint">최근 일지 ' + n + '건 중에서 골라 만들 수 있어요.</p>'
        : '<p class="hint">일지를 먼저 저장하면 운동 숫자로 바로 만들 수 있어요.</p>');
  }

  /* ---------- 동기화 대기열 · 마지막 오류 (bm-v1.58.0) ----------
   * 예전에는 '보내지 못한 저장 N건'만 떠서 왜 안 보내지는지 알 수 없었습니다.
   * 이제 대기 중 건수 · 마지막 오류 내용 · 건너뛴(격리된) 저장 건수를 한눈에 보여 주고,
   * '지금 보내기 / 건너뛴 저장 다시 보내기 / 대기 중 비우기'를 같은 자리에 둡니다. */
  function syncErrorHead(kind) {
    if (kind === 'auth') return '로그인이 필요해요';
    if (kind === 'perm') return '서버가 받지 못했어요';
    if (kind === 'data') return '저장 내용을 확인해 주세요';
    if (kind === 'net') return '연결이 잠시 끊겼어요';
    return '마지막 동기화 오류';
  }

  /* 대기열·오류가 있으면 접힌 고급 밖에서도 한 줄로 먼저 알려 줍니다 */
  function syncAlert(state, full) {
    var queued = (state.queue || []).length;
    var skipped = (state.syncBlocked || []).length;
    if (!queued && !skipped) return '';
    var bits = [];
    if (queued) bits.push('보내지 못한 저장 ' + queued + '건');
    if (skipped) bits.push('건너뛴 저장 ' + skipped + '건');
    var head = state.syncError ? syncErrorHead(state.syncErrorKind) : (queued ? '보내는 중이에요' : '건너뛴 저장이 있어요');
    return '<div class="syncbox__alert" data-sync-alert>' +
      bits.join(' · ') + ' · <b>' + U.esc(head) + '</b>' +
      (state.syncError ? '<span class="syncbox__why">' + U.esc(state.syncError) + '</span>' : '') +
      (full ? '' : '<span class="syncbox__hint">원인과 다시 보내기는 아래 <b>고급</b>에 있어요.</span>') +
      (state.syncErrorKind === 'auth'
        ? '<button type="button" class="btn btn--ghost btn--sm mt8" data-act="account-login">다시 로그인하기</button>' : '') +
      '</div>';
  }

  function syncPanel(state) {
    var queued = (state.queue || []).length;
    var skipped = (state.syncBlocked || []).length;
    var err = state.syncError || '';
    var authKind = state.syncErrorKind === 'auth';
    return '<div class="syncbox" data-sync-box>' +
      '<p class="syncbox__head">동기화 상태</p>' +
      '<div class="syncbox__row"><span>대기 중인 저장</span><b data-sync-queue>' + queued + '건</b></div>' +
      (skipped ? '<div class="syncbox__row"><span>서버가 받지 못해 건너뛴 저장</span><b class="warn" data-sync-dead>' + skipped + '건</b></div>' : '') +
      (err ? '<p class="syncbox__err' + (authKind ? ' is-auth' : '') + '" data-sync-error>' +
        '<b>' + U.esc(syncErrorHead(state.syncErrorKind)) + '</b> ' + U.esc(err) + '</p>' : '') +
      '<p class="sync">마지막 동기화 ' + U.esc(state.lastSync || '—') +
      (state.syncState === 'syncing' ? ' · 보내는 중…' : state.syncState === 'error' ? ' · <b class="warn">재시도 대기</b>' : '') + '</p>' +
      (queued || skipped
        ? '<div class="row gap8 mt8">' +
          (queued ? '<button type="button" class="btn btn--ghost btn--sm grow" data-act="retry">지금 보내기</button>' : '') +
          (skipped ? '<button type="button" class="btn btn--ghost btn--sm grow" data-act="retry-dead">건너뛴 저장 다시 보내기</button>' : '') +
          '</div>' : '') +
      (queued || skipped
        ? '<button type="button" class="linkbtn" data-act="clear-queue">대기 중 비우기</button>' +
          '<p class="hint">비우면 이 기기에 남은 보내지 못한 저장만 사라져요. 서버에 이미 저장된 기록은 그대로예요.</p>'
        : '<p class="hint">' + (localOnly(state)
          ? '보내지 못한 저장이 없어요. 기록은 이 기기에만 저장돼요.'
          : '보내지 못한 저장이 없어요. 기록은 저장되는 대로 서버에 올라갑니다.') + '</p>') +
      '</div>';
  }

  /* 데이터 연결 — 안내 문구는 짧게, 버튼은 크게.
   * bm-v1.55.0: 기록은 이제 Supabase에 자동으로 저장됩니다. 그래서 일반 사용자 화면에서는
   * 구글 시트 연결·JSON 내보내기·Client ID를 '고급' 접기 안으로 옮겼습니다
   * ("시트도 연결해야 하나?" 헷갈리지 않게 — 관리자·이미 시트로 쓰는 계정은 예전처럼 바로 보입니다).
   * 내부 sheets 브리지 코드·data-act 는 그대로라 예전 기기·점검 스크립트도 그대로 동작합니다. */
  function dataPanel(state) {
    var auth = BM.auth;
    var cid = auth.googleClientId();
    var origin = (typeof location !== 'undefined' && location.origin) || '';
    var live = state.mode === 'supabase';
    var signed = !isGuest();
    var full = dataToolsOpen(state);
    var livePill = state.realtime === 'live'
      ? '<span class="pill pill--ok">실시간 연결됨</span>'
      : '<span class="pill pill--ghost">연결 중…</span>';
    var modeText = live
      ? 'Supabase 실시간 서버(서울)에 연결돼 있어요. 상대가 보낸 메시지·1:1 요청이 1초 안에 도착합니다.'
      : state.mode === 'sheets'
        ? '구글 시트의 <b>출력결과</b> 탭과 연결되어 있어요. 저장하면 시트에 바로 쌓입니다.'
        : '이 기기 브라우저에 저장돼요. 로그인하면 실시간 서버에 쌓입니다.';
    var tools =
      '<div class="row gap8 mt8">' +
      '<button class="btn btn--ghost grow" data-act="export">JSON 내보내기</button>' +
      '<button class="btn btn--ghost grow" data-act="import">JSON 가져오기(복원)</button></div>' +
      '<button class="btn btn--ghost btn--sm mt8" data-act="connect">' + UI.icon('edit') +
      (live ? '시트로 바꾸기' : '시트 연결') + '</button>' +
      '<p class="hint" data-import-hint>내보낸 JSON 파일을 고르면 형식을 확인한 뒤 되살려요. 같은 기록은 두 번 들어가지 않아요.</p>' +
      (!live && signed
        ? '<button class="btn btn--primary btn--sm mt8" data-act="use-supabase">실시간 서버(Supabase)로 바꾸기</button>'
        : '') +
      '<details class="adv">' +
      '<summary>고급 · Google Client ID</summary>' +
      '<div class="adv__body">' +
      '<p class="hint">' + (auth.isDefaultGoogleClientId
        ? '기본으로 배드민턴 앱의 Google Client ID가 연결돼 있어 따로 넣지 않아도 구글 로그인이 돼요. '
        : '이 기기에만 다른 Client ID가 저장돼 있어요(아래 지우기를 누르면 기본값으로 돌아갑니다). ') +
      '다른 Google Cloud 프로젝트 것을 쓰려면 여기에 넣으세요. 승인된 자바스크립트 원본에는 ' +
      U.esc(origin || '이 사이트 주소') + '가 있어야 합니다.</p>' +
      '<input class="adv__input" type="text" data-cid spellcheck="false" autocomplete="off" placeholder="0000-xxxx.apps.googleusercontent.com" value="' + U.esc(cid) + '">' +
      '<div class="row gap8 mt8"><button type="button" class="btn btn--primary grow btn--sm" data-act="save-client-id">저장</button>' +
      (cid ? '<button type="button" class="btn btn--ghost btn--sm" data-act="clear-client-id">지우기</button>' : '') +
      '</div></div></details>';
    return '<p class="hint">' + modeText + (live && signed ? ' ' + livePill : '') + '</p>' +
      syncAlert(state, full) +
      (full
        ? tools + syncPanel(state)
        : '<p class="hint hint--auto">' + UI.icon('check') +
          '기록은 자동으로 저장돼요. 시트 연결이나 백업은 필요할 때만 아래 <b>고급</b>을 열어 주세요.</p>' +
          '<details class="adv adv--dev" data-adv="sheets">' +
          '<summary>고급 · 시트 연결 · JSON 백업</summary>' +
          '<div class="adv__body">' + tools + syncPanel(state) + '</div></details>') +
      ((state.mode === 'local' && isGuest()) ? '<button class="linkbtn mt8" data-act="reset-demo">저장된 기록 모두 지우기</button>' : '');
  }

  /* 이 기기에만 저장되는 모드인가 — 체험 모드(local)는 서버로 보내지 않습니다.
   * 2026-12-04 점심 점검 — 체험 모드에서도 "서버에 올라갑니다"고 적혀 아래
   * '개인정보 · 계정'의 "이 기기에만 저장돼요"와 어긋나던 문구를 맞춥니다. */
  function localOnly(state) {
    var mode = state && state.mode;
    if (mode) return mode === 'local';
    return isGuest();
  }

  /* 시트·백업 도구를 접기 없이 보여 줄 사람 — 관리자이거나 이미 시트로 쓰는 계정 */
  function dataToolsOpen(state) {
    return !!(state && ((state.data && state.data.isAdmin) || state.mode === 'sheets'));
  }

  /* ---------- 차단한 사람 (bm-v1.55.0) ----------
   * 커뮤니티·1:1 대화에서 차단한 사람을 여기서 한눈에 보고 풉니다.
   * 차단은 '유형=차단' 한 줄이라 기기를 바꿔도 그대로 따라옵니다. */
  function blockPanel(state) {
    var list = (state.data && state.data.blocks) || [];
    if (!list.length) {
      return '<p class="hint">' + UI.icon('shield') +
        '차단한 사람이 없어요. 커뮤니티 글·답글이나 1:1 대화 상단의 ⋯에서 차단할 수 있어요.</p>';
    }
    return '<ul class="blocklist">' + list.map(function (b) {
      return '<li data-block-row="' + U.esc(b.key) + '">' +
        UI.avatar(UI.person(state, b.key), 36) +
        '<div class="blocklist__mid"><strong>' + U.esc(b.nick) + '</strong>' +
        '<small>' + (b.at ? U.esc(U.timeAgo(b.at)) + ' 차단' : '차단함') + '</small></div>' +
        '<button type="button" class="btn btn--ghost btn--sm" data-unblock="' + U.esc(b.key) + '">해제</button>' +
        '</li>';
    }).join('') + '</ul>' +
      '<p class="hint">해제하면 그 사람의 글·답글·매칭·1:1 대화가 다시 보여요.</p>';
  }

  /* ---------- 내 유형 (bm-v1.40.0) ----------
   * 처음 시작할 때 고른 네 유형을 MY에서 언제든 보고 바꿉니다.
   * 저장은 프로필 꾸미기 JSON 안 role 하나뿐이라(시트 26칸·Supabase 그대로)
   * 기기를 바꿔도 따라오고, 이미 가입한 예전 사용자는 '아직 안 고름'으로 보입니다. */
  /* 2026-12-22 아침 점검 ③ — 두 표시 스위치와 '내 유형'이 어긋나 보이지 않게:
   *  · 유형을 아직 고르지 않았거나 직접 바꾼 값이 없으면 유형 기본값을 따릅니다.
   *  · 직접 바꿔 둔 값은 그대로 두고, 유형 기본값과 다를 때만 한 줄로 알려 주고
   *    [유형 기본값으로 되돌리기] 단추로 되돌릴 수 있게 합니다(저장 설정은 건드리지 않음). */
  function prefRoleResetHtml(def, roleDefault) {
    if (!def) return '';
    return '<p class="prefrow__note" data-pref-note="1">' + U.esc(def.label) + ' 기본값은 ' +
      (roleDefault ? '켬' : '끔') + '이에요 · 직접 바꿔 둔 설정이에요. ' +
      '<button type="button" class="linkbtn" data-act="pref-reset-role">' + U.esc(def.label) + ' 기본값으로 되돌리기</button></p>';
  }

  function roleCard(state) {
    var me = state.me || {};
    var role = D.roleOf(me);
    var def = D.roleById(role);
    var guess = role ? null : D.roleById(D.roleGuess(me.level));
    var proPref = (state || {}).proPref;
    var proOn = D.proVisible(me, proPref);
    var proMismatch = !!(def && proPref !== null && proPref !== undefined && proOn !== !!def.pro);
    var hint = role === 'player' ? '일지에 선수용 7대 훈련이 기본으로 뜽니다. 적은 내용은 저장한 뒤 ‘최근 기록’에서 다시 볼 수 있어요.'
      : role === 'beginner' ? '초보자 4주 루틴과 용어 사전을 먼저 보여 드려요.'
        : role === 'coach' ? '코치 탭에서 선수 일지를 모아 보고 피드백을 남길 수 있어요.'
          : role === 'club' ? '일지·게스트 모집·1:1 매칭을 기본으로 씁니다.'
            : '고르면 일지 첫머리와 안내가 그에 맞춰 바뀝니다.';
    return '' +
      '<section class="card" data-region="role">' +
      '<header class="card__head"><h2>내 유형</h2>' +
      (def ? '<span class="pill pill--grade">' + U.esc(def.label) + '</span>'
        : '<span class="pill pill--ghost">아직 안 고름</span>') + '</header>' +
      '<p class="role__s">지금 나에게 맞는 쪽을 골라 두세요. 언제든 바꿀 수 있어요.</p>' +
      '<div class="rolelist">' + D.ROLES.map(function (r) {
        var on = r.id === role;
        return '<button type="button" class="rolepick rolepick--sm' + (on ? ' is-on' : '') + '" data-role="' + r.id + '"' +
          ' aria-pressed="' + (on ? 'true' : 'false') + '">' +
          '<span class="rolepick__t">' + U.esc(r.label) + '</span>' +
          '<span class="rolepick__s">' + U.esc(r.answer) + '</span>' +
          '<span class="rolepick__d">' + U.esc(r.desc) + '</span></button>';
      }).join('') + '</div>' +
      (guess ? '<p class="hint">급수로 보면 <b>' + U.esc(guess.label) + '</b>이에요. 골라 두면 일지가 그에 맞춰 시작해요.</p>'
        : '<p class="hint">' + U.esc(hint) + '</p>') +
      /* 선수 블록 표시 선택 — 선수가 아니어도 개인 훈련을 적는 사람은 켈 수 있게 */
      '<div class="prefrow mt8">' +
      '<div class="prefrow__t"><strong>선수 7대 훈련 기록</strong><p>일지에 스트록·스매시 등 7항목 체크와 세부 입력칸을 보여 줘요</p></div>' +
      '<button type="button" class="switch' + (proOn ? ' is-on' : '') + '" role="switch" aria-checked="' +
      (proOn ? 'true' : 'false') + '" aria-label="선수 7대 훈련 기록 ' + (proOn ? '끄기' : '켜기') + '" data-act="pro-pref-toggle">' +
      '<i aria-hidden="true"></i><span>' + (proOn ? '켬' : '끔') + '</span></button></div>' +
      (proMismatch ? prefRoleResetHtml(def, !!def.pro) : '') +
      '</section>';
  }

  /* ---------- 초보자 4주 루틴 표시 선택 ----------
   * 일지 & AI 화면에 4주 체크리스트를 보일지 MY에서 언제든 바꿉니다.
   * 아직 고르지 않으면(null) 유형 기본값을 따릅니다 — 초보는 보임, 동호인·선수·코치는 숨김.
   * 유형도 아직 없으면 '아직 안 고름'으로 스위치가 꺼진 채 보입니다. */
  function routinePrefCard(state) {
    var pref = (state || {}).routinePref;
    var me = (state || {}).me || {};
    var role = D.roleOf(me);
    var def = role ? D.roleById(role) : null;
    var legacyOn = pref === undefined;      /* routinePref가 없는 예전 state는 켜진 것으로 */
    var vis = legacyOn ? true
      : (D.routineVisible ? D.routineVisible(me, pref) : (pref === false ? false : pref === null ? null : true));
    var undecided = vis === null;
    var on = vis === true;
    var explicit = pref === true || pref === false;
    var mismatch = !!(def && explicit && on !== !!def.routine);
    var pill = on ? '<span class="pill pill--ok">표시 중</span>'
      : undecided ? '<span class="pill pill--ghost">아직 안 고름</span>'
        : '<span class="pill pill--ghost">숨김</span>';
    var hint = on
      ? '체크는 이 기기에 저장돼요 · 오늘은 한두 개만 해도 충분해요'
      : undecided
        ? '일지 & AI 화면에서 아직 시작할지 고르지 않았어요. 켜면 1주차부터 바로 보입니다.'
        : (!explicit && def)
          ? U.esc(def.label) + ' 유형 기본값은 숨김이에요. 켜면 1주차부터 바로 보입니다.'
          : '일지 & AI 화면에서 숨겨 둔 상태예요. 켜면 바로 다시 보입니다.';
    return '' +
      '<section class="card" data-region="routine-pref">' +
      '<header class="card__head"><h2>훈련</h2>' + pill + '</header>' +
      /* v1.20의 MY 설정 줄(.prefrow)과 같은 모양으로 그립니다 */
      '<div class="prefrow">' +
      '<div class="prefrow__t"><strong>초보자 4주 루틴 표시</strong>' +
      '<p>일지 & AI 첫 화면에 4주 체크리스트를 보여줘요</p></div>' +
      '<button type="button" class="switch' + (on ? ' is-on' : '') + '" role="switch" aria-checked="' +
      (on ? 'true' : 'false') + '" aria-label="초보자 4주 루틴 표시 ' + (on ? '끄기' : '켜기') + '" data-act="routine-pref-toggle">' +
      '<i aria-hidden="true"></i><span>' + (on ? '켬' : '끔') + '</span></button>' +
      '</div>' +
      (mismatch ? prefRoleResetHtml(def, !!def.routine) : '') +
      '<p class="hint">' + hint + '</p>' +
      /* 처음이라면 — 초심이 아니어도 언제든 용어 사전·기초 가이드를 펼칩니다 */
      '<button type="button" class="btn btn--ghost btn--sm mt8" data-act="beginner-open" data-beg-tab="intro">🏸 처음이라면 · 용어 사전 &amp; 기초 가이드</button>' +
      '</section>';
  }

  /* 2026-12-24 12:00 점검 ③ — MY 카드 빈 항목 안내
   *  · 예전에는 빈 항목 중 앞의 둘만 "성별 · 플레이 스타일 등을 채우면…"으로 보여 주어
   *    무엇이 더 비었는지 알 수 없었습니다. 이제 실제로 빈 항목을 모두 나열합니다.
   *  · '플레이 스타일'은 주력 종목(복식·단식)과 다른 항목(공격형·수비형·네트 앞·올라운드)이라,
   *    프로필에 '복식'이 보이는데 왜 플레이 스타일을 채우라는지 헷갈리지 않게 예를 괄호로 붙입니다. */
  function missLabelOf(name) {
    return name === '플레이 스타일' ? '플레이 스타일(공격형·수비형 등)' : name;
  }

  /* 매칭을 위해 아직 비어 있는 항목 — MY 카드 안내와 꾸미기 시트 상단이 같은 목록을 씁니다
   * (bm-v1.151.0) 예전엔 render 안에만 있어서 꾸미기 시트가 같은 판단을 다시 하지 못했습니다. */
  function missingOf(state) {
    state = state || {};
    var me = state.me || {};
    var mp = myMatchProfile(state);
    var prof = (state.idx && D.profileOf(state.idx, me.key)) || {};
    /* 어떤 값이 비었는지 세는 규칙은 js/my-logic.js (L.missingFields) */
    return L.missingFields({
      level: mp.level || prof.level || '',
      discipline: mp.discipline || prof.discipline || '',
      gender: mp.gender || me.gender,
      style: styleOf(state, me, mp),
      region: mp.region || me.region,
      club: mp.club || me.club
    });
  }

  /* 주간 약점 챌린지 연속 달성 배지 (bm-v1.34.0)
   *  · 집계는 D.challengeStreak 순수 함수 — 최근 주에 3회를 채운 주가 몇 주 연속인지.
   *  · 2주부터만 배지로 보입니다(1주는 '이번 주 달성' 한 줄). 0주면 조용히 숨김 —
   *    처음 하는 사람에게는 일지 탭의 챌린지 카드가 이미 안내를 합니다. */
  function streakBadge(state) {
    var ui = (state && state.ui) || {};
    var opts = ui.challengeNow ? { now: ui.challengeNow } : {};
    var st = D.challengeStreak((state && state.data && state.data.records) || [], opts);
    if (!st.weeks) return '';
    var text = st.weeks === 1 ? '이번 주 챌린지 달성' : st.weeks + '주 연속 챌린지 달성';
    return '<p class="mystreak" data-streak="' + st.weeks + '" title="주간 약점 3회 챌린지를 연속으로 채운 주">' +
      '<b>🔥 ' + U.esc(text) + '</b></p>';
  }

  var view = {
    title: 'MY',
    render: function (state) {
      var me = state.me || {};
      var theme = (me.theme && me.theme.theme) || 'th_def';
      var mp = myMatchProfile(state);
      var s = state.data.stats || {};
      var hearts = state.data.hearts || { balance: 0, earned: 0, spent: 0, history: [] };
      /* v1.45 — 코치·멘토 신청은 '멘토신청'·'코치신청' 두 종류라 도메인 함수로 모아 봅니다
       * (예전에는 코치신청만 봐서 멘토로 승인된 사람에게 배지가 안 붙었습니다) */
      var myApps = (state.idx && D.mentorApplications)
        ? D.mentorApplications(state.idx, me.key, false)
        : (state.data.coachApps || []).filter(function (a) { return a.userKey === me.key; });
      var coach = (myApps.filter(function (a) { return a.status === '승인'; })[0]);
      var pendingApp = myApps.filter(function (a) { return a.status === '심사중'; })[0];
      var myStyle = styleOf(state, me, mp);
      var prof = (state.idx && D.profileOf(state.idx, me.key)) || {};
      var myLevel = mp.level || prof.level || '';
      var myDiscipline = mp.discipline || prof.discipline || '';
      var clubName = mp.club || me.club || '';
      /* 체육관 이름은 등록된 체육관과 이어지면 눌러서 지도(주소·코트 수)를 엽니다 */
      var whereParts = [myDiscipline, mp.region || me.region].filter(Boolean).map(function (x) { return U.esc(x); });
      if (clubName) {
        whereParts.push((BM.views && BM.views.gyms && BM.views.gyms.link(clubName)) || U.esc(clubName));
      }
      var whereHtml = whereParts.join(' · ');
      var missing = missingOf(state);
      return '' +
        '<section class="card card--profile">' +
        '<div class="profile">' +
        '<button type="button" class="profile__av" data-act="decorate-avatar" aria-label="프로필 사진 꾸미기">' +
        UI.avatar(myAvatar(me), 64) +
        '<span class="profile__avcam">' + UI.icon('camera') + '</span></button>' +
        '<div class="profile__id"><div class="profile__name">' + U.esc(me.nick || '회원') +
        (coach ? '<span class="pill pill--ok">' + U.esc(coach.mentorType || '코치') + '</span>' : '') + '</div>' +
        /* v1.45 — 승인된 코치·멘토는 어디서 코치하는지와 증명됨을 이름 아래에 */
        (coach && D.mentorAffiliationLine(coach)
          ? '<p class="profile__coachline">' + UI.icon('shield') + U.esc(D.mentorAffiliationLine(coach)) + '</p>'
          : '') +
        /* v1.38 — 내 친구 코드(#XXXX). 친구는 이 코드를 아는 사람끼리만 맺습니다. */
        (BM.views.friends ? BM.views.friends.codeChip(state) : '') +
        '<div class="profile__pills">' +
        (myLevel ? '<span class="pill pill--grade">' + U.esc(myLevel) + '</span>' : '') +
        genderPillOf(mp.gender || me.gender) + stylePillOf(myStyle) + rolePillOf(D.roleOf(me)) + '</div>' +
        '<p class="profile__meta">' + (whereHtml || '종목·지역·체육관을 골라 보세요') + '</p>' +
        (me.bio ? '<p class="profile__bio">' + U.esc(me.bio) + '</p>' : '') + '</div></div>' +
        /* 꾸미기 입구는 이 버튼 하나입니다. 닉네임·사진·프레임·배지·급수·성별·
         * 스타일·체육관·지역·소개를 한 시트에서 고칩니다(테마만 따로 아래에).
         * bm-v1.120.0 — 두 줄짜리 진초록 큰 버튼이 화면을 누르던 것을,
         *  한 줄 가벼운 버튼 + 아래 한 줄 안내로 바꿨습니다. */
        '<button type="button" class="btn btn--big profile__deco" data-act="decorate-sheet">' +
        '<span class="profile__deco-t">' + UI.icon('spark') + '프로필 꾸미기</span>' +
        '<span class="profile__deco-s">수정</span></button>' +
        '<p class="profile__decohint">닉네임 · 사진 · 프레임 · 배지 · 급수 · 스타일 · 체육관</p>' +
        (missing.length
          ? '<p class="profile__decohint profile__decohint--miss" data-my-missing="' + U.esc(missing.join(',')) + '">' +
            '아직 비어 있는 매칭 항목: <b>' + U.esc(missing.map(missLabelOf).join(' · ')) + '</b> ' +
            '<button type="button" class="linkbtn profile__decofill" data-act="deco-fill">채우기</button></p>'
          : '') +
        (pendingApp ? '<p class="notice">멘토 신청이 <b>심사중</b>이에요. 승인되면 코치 기능을 쓸 수 있어요.</p>' : '') +
        '<div class="stats">' +
        '<div class="stat"><strong>' + (s.count || 0) + '</strong><span>총 기록</span></div>' +
        '<div class="stat"><strong>' + (s.minutesMonth || 0) + '</strong><span>이번 달(분)</span></div>' +
        '<div class="stat"><strong>' + (s.winRate == null ? '—' : s.winRate + '%') + '</strong><span>승률</span></div>' +
        '</div>' + streakBadge(state) + '</section>' +

        /* bm-v1.62.0 — 프로필 바로 아래 인스타 공유 입구.
         *  예전엔 아래 '인스타 공유 카드' 아코디언을 펼쳐야 보였습니다.
         *  이제 MY 첫 화면에서 1탭으로 시트가 열립니다(아코디언은 중복이라 걷어냈습니다). */
        '<button type="button" class="share-entry" data-act="share-card" data-sc-mode="today"' +
        ' data-share-entry="my-top" aria-label="인스타 공유 카드 만들기">' +
        '<span class="share-entry__ico" aria-hidden="true">📸</span>' +
        '<span class="share-entry__txt">' +
        '<span class="share-entry__t">인스타 공유 카드 만들기</span>' +
        '<span class="share-entry__s">셔틀릭스 · 대회 인증 · 사진 얹기</span>' +
        '<span class="share-entry__h">매거진 · 필름 · 스티커 디자인</span>' +
        '</span>' + UI.icon('arrow', 'share-entry__car') + '</button>' +

        /* bm-v1.168.0 — 🎮 3D 배드민턴 치기 (승우 님 "배드민턴 치는거 들어가는친도 안보여")
         *  MY 첫 화면에서 바로 보이게, 공유 카드 입구 바로 아래 한 줄로 두었습니다.
         *  시트를 열지 않아도 한 번만 누르면 지금 입은 라켓(?c= 스킨) 그대로 게임으로 갑니다. */
        gameEntryHtml(state) +

        /* bm-v1.191.0 — 라켓 파츠 보유/해금 한 줄 (게임 입구 바로 아래) */
        racketCollectionLine(state) +

        /* v1.41 — 통계 카드 아래 주간·월간 상세 리포트 입구 */
        (BM.report ? BM.report.entryHtml() : '') +

        /* bm-v1.76.0 — 내 라켓 · 스트링 장력 메모 & 교체 알림 (생활 밀착 카드) */
        (BM.gear ? BM.gear.cardHtml(state) : '') +

        roleCard(state) +

        routinePrefCard(state) +

        heartCard(hearts) +

        accountCard(state) +

        /* bm-v1.139 미리보기 — 📲 홈 화면에 앱 추가(아이폰 PWA 설치).
         *  이미 홈 화면 앱으로 열려 있으면 BM.pwa 가 빈 문자열을 돌려줍니다. */
        (BM.pwa ? BM.pwa.entryHtml() : '') +

        group('alarm', 'bell', '알림 · 편지지', alarmSummary(state), alarmPanel(state)) +

        group('theme', 'palette', '테마', themeName(theme), themeSwatches(state)) +
        /* bm-v1.62.0 — '인스타 공유 카드' 아코디언은 프로필 아래 배너로 옮겼습니다.
         *  (예전 group('share', …) 는 같은 시트를 두 번 열어 중복이었습니다.) */
        /* v1.55 — 일반 사용자에게는 데이터 연결 대신 '자동 저장'이라는 말로 짧게 */
        group('data', 'chart', dataToolsOpen(state) ? '데이터 연결' : '데이터 · 자동 저장',
          dataToolsOpen(state) ? '시트 연결 · 내보내기' : '자동 저장 · 고급', dataPanel(state)) +
        group('blocks', 'shield', '차단한 사람',
          ((state.data && state.data.blocks && state.data.blocks.length) ? state.data.blocks.length + '명' : ''),
          blockPanel(state)) +
        group('legal', 'shield', '개인정보 · 계정', '', legalCard(state)) +

        '<p class="version">셔틀릭스 · ' + U.esc((BM.app && BM.app.version) || 'v1.9.1') + ' · ' + U.esc(state.mode === 'sheets' ? 'Apps Script 연결' : (state.mode === 'supabase' ? 'Supabase 서울' : '이 기기 저장')) + '</p>';
    },

    mount: function (root, ctx) {
      /* 접힌 묶음의 상태를 기억합니다 (테마를 바꿔 다시 그려도 펼친 채로) */
      Array.prototype.forEach.call(root.querySelectorAll('details.group'), function (d) {
        d.addEventListener('toggle', function () {
          openGroups[d.getAttribute('data-group')] = d.open;
        });
      });
      root.addEventListener('click', function (ev) {
        /* v1.38: 내 친구 코드 복사 (프로필 아래 칩) */
        var codeCopy = ev.target.closest('[data-code-copy]');
        if (codeCopy) {
          ev.preventDefault();
          if (BM.views.friends) BM.views.friends.copyAndTell(codeCopy.getAttribute('data-code-copy'));
          return;
        }
        /* bm-v1.76.0 — 내 라켓 · 스트링: 편집 시트 · 오늘 갈았어요
         * bm-v1.84.0 — '+ 라켓 한 자루 더'는 시트를 빈 자루가 붙은 채로 엽니다 */
        if (ev.target.closest('[data-act="gear-sheet"]')) {
          ev.preventDefault();
          if (BM.gear) BM.gear.openSheet(ctx);
          UI.haptic(8);
          return;
        }
        if (ev.target.closest('[data-act="gear-add"]')) {
          ev.preventDefault();
          if (BM.gear) BM.gear.openSheet(ctx, { add: true });
          UI.haptic(8);
          return;
        }
        if (ev.target.closest('[data-act="gear-restung"]')) {
          ev.preventDefault();
          var grBtn = ev.target.closest('[data-act="gear-restung"]');
          if (BM.gear) BM.gear.restung(ctx, grBtn.getAttribute('data-gear-idx'));
          return;
        }
        /* bm-v1.80.0 — 내 커스텀 라켓 꾸미기 */
        if (ev.target.closest('[data-act="racket-sheet"]')) {
          ev.preventDefault();
          if (BM.racketcustom) BM.racketcustom.openSheet(ctx);
          UI.haptic(8);
          return;
        }
        /* bm-v1.168.0 — 🎮 MY 라켓 카드 아래 '3D 배드민턴 치기' (시트 없이 바로 게임으로) */
        if (ev.target.closest('[data-act="play3d"]')) {
          ev.preventDefault();
          if (BM.racketcustom && BM.racketcustom.openPlay3d) BM.racketcustom.openPlay3d(ctx);
          UI.haptic(10);
          return;
        }
        var sw = ev.target.closest('.theme[data-theme]');   /* html[data-theme]까지 올라가지 않게 */
        if (sw) {
          ev.preventDefault();
          pickTheme(ctx, sw.getAttribute('data-theme'));
          return;
        }
        if (ev.target.closest('[data-act="toggle-notify"]') || ev.target.closest('[data-act="toggle-letter"]')) {
          ev.preventDefault();
          var isNotify = !!ev.target.closest('[data-act="toggle-notify"]');
          var which = isNotify ? 'notify' : 'letter';
          var next = !prefOn(ctx.store.state, which);
          ctx.actions.setPref(which, next);
          UI.haptic(8);
          UI.toast(isNotify
            ? (next ? '새 메시지 알림을 켰어요' : '새 메시지 알림을 껐어요')
            : (next ? '편지지 형식을 켰어요' : '편지지 형식을 껐어요'));
          if (isNotify && next && typeof Notification !== 'undefined' && Notification.permission === 'default') {
            try { Notification.requestPermission(); } catch (e) { /* 무시 */ }
          }
          return;
        }
        if (ev.target.closest('[data-act="allow-notify"]')) {
          ev.preventDefault();
          if (typeof Notification !== 'undefined') {
            try { Notification.requestPermission(); } catch (e) { /* 무시 */ }
          }
          UI.toast('브라우저 알림을 허용하면 다른 탭에서도 알려 드려요');
          return;
        }

        if (ev.target.closest('[data-act="toggle-push"]')) {
          ev.preventDefault();
          var pushOn = !(ctx.store.state.prefs && ctx.store.state.prefs.push === true);
          ctx.actions.setPref('push', pushOn);
          UI.haptic(8);
          if (!pushOn) {
            if (BM.push && BM.push.unsubscribe) BM.push.unsubscribe();
            /* bm-v1.77.0 — 이 기기 토큰도 서버에서 해제(다시 켜면 새로 등록) */
            if (BM.push && BM.push.unregisterToken) BM.push.unregisterToken();
            UI.toast('실시간 푸시 알림을 껐어요');
            return;
          }
          if (!BM.push || !BM.push.enable) { UI.toast('이 브라우저는 실시간 푸시를 지원하지 않아요', 'error'); return; }
          BM.push.enable().then(function (res) {
            if (res && res.waiting) UI.toast('스위치를 켜 뒀어요. Firebase가 연결되면 바로 켜져요');
            else if (res && res.ok) UI.toast('실시간 푸시 알림을 켰어요');
            else if (res && res.reason === 'denied') UI.toast('브라우저에서 알림을 차단했어요. 사이트 설정에서 허용해 주세요', 'error');
            else if (res && res.reason === 'permission') UI.toast('알림을 허용해야 켤 수 있어요', 'error');
            else if (res && res.reason === 'unsupported') UI.toast('이 브라우저는 실시간 푸시를 지원하지 않아요', 'error');
            else UI.toast('푸시 구독을 마치지 못했어요. 잠시 뒤 다시 켜 주세요', 'error');
            /* bm-v1.77.0 — 스토어 앱이 토큰을 넘겨 줬다면 지금 서버에 다시 맞춥니다 */
            if (BM.push && BM.push.syncToken) BM.push.syncToken();
            if (BM.push && BM.push.requestToken) BM.push.requestToken();
            if (ctx.repaint) ctx.repaint();
          });
          return;
        }
        if (ev.target.closest('[data-act="share-card"]')) {
          ev.preventDefault();
          var scBtn = ev.target.closest('[data-act="share-card"]');
          if (!BM.sharecard) { UI.toast('공유 카드를 준비하고 있어요', 'error'); return; }
          UI.haptic(6);
          BM.sharecard.open(ctx, { mode: scBtn.getAttribute('data-sc-mode') || 'today' });
          return;
        }

        if (ev.target.closest('[data-act="beginner-open"]')) {
          ev.preventDefault();
          var begBtn = ev.target.closest('[data-act="beginner-open"]');
          if (BM.beginner) {
            BM.beginner.open({
              tab: begBtn.getAttribute('data-beg-tab') || 'intro',
              skill: begBtn.getAttribute('data-beg-skill') || ''
            });
          }
          UI.haptic(8);
          return;
        }

        if (ev.target.closest('[data-act="routine-pref-toggle"]')) {
          ev.preventDefault();
          var stR0 = ctx.store.state;
          /* 2026-12-22 아침 점검 ③ — 유형 기본값으로 보이는 중이어도 그걸 켬으로 읽고 끄기로 뒤집습니다 */
          var curOn = D.routineVisible ? D.routineVisible(stR0.me, stR0.routinePref) === true : (stR0.routinePref === true);
          var nextPref = curOn ? false : true;
          var resPref = ctx.actions.setRoutinePref(nextPref);
          if (resPref && resPref.ok) {
            UI.toast(nextPref ? '일지 화면에 4주 루틴을 보여줄게요' : '일지 화면에서 4주 루틴을 숨겼어요');
            UI.haptic(10);
          }
          return;
        }

        /* v1.40 — 내 유형 바꾸기 (초보 · 동호인 · 선수 · 코치) */
        var roleBtn = ev.target.closest('[data-role]');
        if (roleBtn) {
          ev.preventDefault();
          var roleId = roleBtn.getAttribute('data-role') || '';
          var roleDef = D.roleById(roleId);
          if (!roleDef) return;
          var roleRes = ctx.actions.setRole(roleId);
          if (roleRes && roleRes.ok && roleRes.saved === false) {
            UI.toast('이미 ' + roleDef.label + ' 유형으로 하고 있어요');
          } else if (roleRes && roleRes.ok) {
            UI.toast('내 유형을 ' + roleDef.label + ' 유형으로 바꿨어요 · ' + roleDef.desc);
            UI.haptic(12);
          } else if (roleRes && roleRes.reason === 'locked') {
            UI.toast('잠시만요, 처리 중이에요');
          } else {
            UI.toast('유형을 바꾸지 못했어요. 잠시 뒤 다시 시도해 주세요.', 'error');
          }
          return;
        }

        /* 2026-12-22 아침 점검 ③ — 직접 바꿔 둔 두 스위치를 유형 기본값으로 되돌리기 */
        if (ev.target.closest('[data-act="pref-reset-role"]')) {
          ev.preventDefault();
          var stRr = ctx.store.state;
          var rDef = D.roleById(D.roleOf(stRr.me));
          var rRes = ctx.actions.resetPrefsToRole();
          if (rRes && rRes.ok) {
            UI.toast((rDef ? rDef.label + ' ' : '') + '기본값으로 되돌렸어요');
            UI.haptic(10);
          }
          return;
        }

        /* v1.40 — 선수 7대 훈련 기록 보기/숨기기 */
        if (ev.target.closest('[data-act="pro-pref-toggle"]')) {
          ev.preventDefault();
          var st0 = ctx.store.state;
          var proNow = D.proVisible(st0.me, st0.proPref);
          var proRes = ctx.actions.setProPref(!proNow);
          if (proRes && proRes.ok) {
            UI.toast(!proNow ? '일지에 선수 7대 훈련을 보여줄게요' : '일지에서 선수 7대 훈련을 숨겼어요');
            UI.haptic(10);
          }
          return;
        }

        if (ev.target.closest('[data-act="checkin"]')) {
          ev.preventDefault();
          /* bm-v1.75.0 — 하트 적립은 서버가 합니다. 결과가 바로 오거나(기기 저장)
           * 서버 응답으로 올 수 있어(Supabase) U.when 으로 같은 문구를 씁니다. */
          U.when(ctx.actions.checkIn(), function (ci) {
            if (ci.ok) {
              /* 연속 보너스가 붙는 날(3·7·14·30일)은 토스트도 따로 — 부스트 보너스도 함께 알려 줍니다 */
              var parts = [];
              if (ci.bonus) parts.push(ci.streak + '일 연속! 보너스 +' + ci.bonus);
              if (ci.boost) parts.push('부스트 +' + ci.boost);
              UI.toast('출석 체크 완료 · 하트 +' + ci.gained + (parts.length ? ' (' + parts.join(' · ') + ')' : ''));
              UI.haptic(14);
            } else if (ci.reason === 'done') UI.toast('오늘은 이미 출석했어요');
            else if (ci.reason === 'locked') UI.toast('잠시만요');
            else if (ci.reason === 'offline') UI.toast('인터넷에 연결되면 출석할 수 있어요', 'error');
            else if (ci.reason === 'login') UI.toast('로그인이 풀렸어요. MY에서 다시 로그인해 주세요', 'error');
          });
          return;
        }
        /* 하트 부스트 — 열기(하트 3개) · 켜기 · 끄기 (bm-v1.64.0) */
        var boostBtn = ev.target.closest('[data-act="boost"]');
        if (boostBtn) {
          ev.preventDefault();
          runBoost(ctx, boostBtn.getAttribute('data-boost') === '1');
          return;
        }
        var adBtn = ev.target.closest('[data-act="ad"]');
        if (adBtn) {
          ev.preventDefault();
          if (adBtn.disabled || adBtn.classList.contains('is-busy')) return;   /* 연타·쿨다운 방지 */
          adBtn.classList.add('is-busy');
          playRewardAd().then(function (r) {
            adBtn.classList.remove('is-busy');
            if (!r || !r.rewarded) {
              if (r && r.busy) UI.toast('광고를 준비하고 있어요. 잠시만요');
              else UI.toast('광고를 끝까지 봐야 하트를 받을 수 있어요');
              return;
            }
            var res = ctx.actions.watchAd({ verified: true, adUnit: r.adUnit, txId: r.txId });
            U.when(res, function (res) {
              if (res.ok) {
                UI.toast('하트 +' + res.gained + (res.dailyBoost ? ' (첫 광고 보너스 +' + res.dailyBoost + ' 포함)' : '') +
                  ' · 오늘 ' + res.remaining + '회 남음');
                UI.haptic(16);
              } else if (res.reason === 'limit') UI.toast('오늘 몫을 모두 받았어요. 내일 다시 만나요!');
              else if (res.reason === 'cooldown') UI.toast(res.retryAfter + '초 뒤에 다시 시도해 주세요');
              else if (res.reason === 'duplicate') UI.toast('이미 받은 광고예요');
              else if (res.reason === 'locked') UI.toast('잠시만요, 처리 중이에요');
              else if (res.reason === 'offline') UI.toast('인터넷에 연결되면 하트를 받을 수 있어요', 'error');
              else if (res.reason === 'login') UI.toast('로그인이 풀렸어요. MY에서 다시 로그인해 주세요', 'error');
            });
          });
          return;
        }
        if (ev.target.closest('[data-act="history"]')) {
          ev.preventDefault();
          var h = ctx.store.state.data.hearts || { history: [] };
          UI.openSheet({
            title: '하트 내역',
            body: '<div class="ledger-head">잔액 <b>' + h.balance + '</b> · 적립 <b class="up">' + h.earned +
              '</b> · 사용 <b class="down">' + h.spent + '</b> (기본 ' + h.base + ')</div>' +
              ((h.history || []).length
                ? '<ul class="ledger ledger--full">' + h.history.map(ledgerRow).join('') + '</ul>'
                : '<p class="sheet__text">아직 내역이 없어요.</p>')
          });
          return;
        }
        if (ev.target.closest('[data-act="open-report"]')) {
          ev.preventDefault();
          UI.haptic(8);
          if (BM.report) BM.report.openFrom(ctx);
          return;
        }
        if (ev.target.closest('[data-act="decorate-sheet"]')) {
          ev.preventDefault();
          openDecorateSheet(ctx);
          return;
        }
        /* 2026-12-24 12:00 점검 ③ — MY 빈 항목 안내의 [채우기] 바로가기 (꾸미기 시트 맨 위 빈 항목 카드로) */
        if (ev.target.closest('[data-act="deco-fill"]')) {
          ev.preventDefault();
          openDecorateSheet(ctx);
          return;
        }
        if (ev.target.closest('[data-act="decorate-avatar"]')) {
          ev.preventDefault();
          ev.stopPropagation();
          openDecorateSheet(ctx, { focus: 'avatar' });
          return;
        }
        if (ev.target.closest('[data-act="connect"]')) {
          ev.preventDefault();
          openConnectSheet(ctx);
          return;
        }
        if (ev.target.closest('[data-act="use-supabase"]')) {
          ev.preventDefault();
          if (!ctx.switchBackend) { UI.toast('이 화면에서는 바꿀 수 없어요', 'error'); return; }
          UI.toast('서버에 연결하는 중…');
          ctx.switchBackend('supabase').then(function (res) {
            if (res && res.ok) { UI.toast('실시간 서버에 연결됐어요'); ctx.refresh(); return; }
            if (res && res.needLogin) { UI.toast(res.message); return; }
            UI.toast((res && res.message) || '바꾸지 못했어요', 'error');
          });
          return;
        }
        if (ev.target.closest('[data-act="export"]')) {
          ev.preventDefault();
          exportJson(ctx);
          return;
        }
        if (ev.target.closest('[data-act="import"]')) {
          ev.preventDefault();
          openImportPicker(ctx);
          return;
        }
        /* v1.55 — 차단한 사람 해제 */
        var unblockBtn = ev.target.closest('[data-unblock]');
        if (unblockBtn) {
          ev.preventDefault();
          if (BM.safety) BM.safety.doUnblock(ctx, unblockBtn.getAttribute('data-unblock'));
          else ctx.actions.unblockUser(unblockBtn.getAttribute('data-unblock'));
          return;
        }
        if (ev.target.closest('[data-act="install-app"]')) {
          ev.preventDefault();
          if (BM.pwa) BM.pwa.tap();
          return;
        }
        if (ev.target.closest('[data-act="help"]')) {
          ev.preventDefault();
          openHelpSheet(ctx);
          return;
        }
        if (ev.target.closest('[data-act="change-password"]')) {
          ev.preventDefault();
          openPasswordSheet(ctx);
          return;
        }
        if (ev.target.closest('[data-act="delete-account"]')) {
          ev.preventDefault();
          openDeleteAccountSheet(ctx);
          return;
        }
        if (ev.target.closest('[data-act="reset-demo"]')) {
          ev.preventDefault();
          UI.confirm('이 기기에 저장된 기록을 모두 지울까요? 되돌릴 수 없어요.').then(function (ok) {
            if (!ok) return;
            ctx.actions.resetDemo().then(function () { UI.toast('저장된 기록을 모두 지웠어요'); });
          });
          return;
        }
        if (ev.target.closest('[data-act="retry"]')) {
          ev.preventDefault();
          ctx.actions.retrySync();
          return;
        }
        if (ev.target.closest('[data-act="retry-dead"]')) {
          ev.preventDefault();
          if (ctx.actions.retryBlocked) ctx.actions.retryBlocked();
          UI.toast('건너뛴 저장을 다시 보내는 중이에요');
          return;
        }
        if (ev.target.closest('[data-act="clear-queue"]')) {
          ev.preventDefault();
          UI.confirm('보내지 못한 저장을 이 기기에서 비울까요? 서버에 이미 저장된 기록은 그대로예요.', '대기 중 비우기').then(function (ok) {
            if (!ok) return;
            if (!ctx.actions.clearQueue) return;
            var res = ctx.actions.clearQueue();
            UI.toast(res && res.cleared ? '보내지 못한 저장 ' + res.cleared + '건을 비웠어요' : '대기 중인 저장이 없어요');
          });
          return;
        }
        if (ev.target.closest('[data-act="logout"]')) {
          ev.preventDefault();
          UI.confirm('로그아웃할까요? 기록은 계정에 그대로 남아 있어요.', '로그아웃').then(function (ok) {
            if (!ok) return;
            if (ctx.signOut) ctx.signOut();
          });
          return;
        }
        if (ev.target.closest('[data-act="account-login"]')) {
          ev.preventDefault();
          if (ctx.signOut) ctx.signOut();
          return;
        }
        if (ev.target.closest('[data-act="save-client-id"]')) {
          ev.preventDefault();
          var input = root.querySelector('[data-cid]');
          var savedCid = BM.auth.setGoogleClientId(input ? input.value : '');
          if (!savedCid.ok) { UI.toast(savedCid.message, 'error'); return; }
          UI.toast(savedCid.clientId ? 'Google Client ID를 저장했어요' : '저장 값을 지웠어요 · 기본 Client ID로 동작합니다');
          ctx.refresh();
          return;
        }
        if (ev.target.closest('[data-act="clear-client-id"]')) {
          ev.preventDefault();
          BM.auth.setGoogleClientId('');
          UI.toast('저장 값을 지웠어요 · 기본 Client ID로 동작합니다');
          ctx.refresh();
          return;
        }
      });

      startAdTicker(root, ctx);
      /* 다시 그린 뒤의 지문을 남겨 둡니다 — 다음 알림에서 값이 그대로면 건너뛰려고 */
      var sig = mySig(ctx && ctx.store && ctx.store.state);
      if (sig != null) root.setAttribute('data-my-sig', sig);
    },

    update: function (root, state, ctx) {
      /* bm-v1.151.0 — 예전에는 store 가 값을 낼 때마다(새 소식 확인 45초 · 활동 시각 60초 등)
       *  MY 를 통째로 다시 그렸습니다. 화면에 보이는 값이 하나도 안 바뀐 때에도 main 이
       *  갈아끼워져 스크롤이 튀고, 누르던 버튼이 사라지며, 입력 포커스가 풀렸습니다.
       *  이제는 화면에 보이는 값의 지문(sig)이 그대로면 아무것도 하지 않고,
       *  값이 실제로 달라졌을 때만 다시 그립니다. */
      if (!root || !ctx || !ctx.refresh) return;
      var sig = mySig(state);
      if (sig == null) { ctx.refresh(); return; }
      if (root.getAttribute('data-my-sig') === sig) return;
      root.setAttribute('data-my-sig', sig);   /* 다시 그린 뒤 mount 가 같은 값으로 덮어씁니다 */
      ctx.refresh();
    }
  };

  /* 화면에 실제로 보이는 값만 모은 지문.
   *  · 시간이 흐르며 저절로 바뀌는 글자(‘3분 전’·광고 쿨타임 초)는 넣지 않습니다.
   *    그 글자는 startAdTicker 가 1초마다 그 자리에서 고쳐 쓰고, 쿨타임이 끝나면
   *    타이머가 한 번 다시 그립니다.
   *  · 활동 시각(lastActiveAt·activityAt)도 넣지 않습니다 — 화면에 안 보입니다. */
  function mySig(state) {
    try {
      state = state || {};
      var pick = function (o, drop) {
        var out = {};
        Object.keys(o || {}).forEach(function (k) {
          if (drop && drop.test(k)) return;
          out[k] = o[k];
        });
        return out;
      };
      return JSON.stringify({
        me: pick(state.me || {}, /lastActiveAt|activityAt/i),
        mp: pick(myMatchProfile(state), /lastActiveAt|activityAt/i),
        stats: pick((state.data && state.data.stats) || {}),
        hearts: pick((state.data && state.data.hearts) || {}, /^(nextAdInSec|canWatchAd)$/),
        coachApps: (state.data && state.data.coachApps) || [],
        blocks: ((state.data && state.data.blocks) || []).length,
        prefs: state.prefs || {},
        routinePref: state.routinePref === undefined ? null : state.routinePref,
        proPref: state.proPref === undefined ? null : state.proPref,
        open: dataToolsOpen(state) ? 1 : 0,
        mode: state.mode || '',
        ver: (BM.app && BM.app.version) || ''
      });
    } catch (e) { return null; }     /* 비교할 수 없으면 예전처럼 통째로 다시 그립니다 */
  }

  view.signature = mySig;           /* 테스트·점검용 (재렌더 판단) */
  view.missingOf = missingOf;       /* 테스트·점검용 (비어 있는 매칭 항목) */

  /* ---------- 프로필 꾸미기 (MY 카드 · 시트) ---------- */
  function frames() { return (D.AVATAR && D.AVATAR.frames) || [{ id: 'basic', name: '기본' }]; }
  function bgs() { return (D.AVATAR && D.AVATAR.bgs) || [{ id: 'plain', name: '담백' }]; }
  function badges() { return (D.AVATAR && D.AVATAR.badges) || ['']; }

  /* 꾸미기 소유 상태 — 무료·이미 산 것·연속 출석 해금은 바로 적용 */
  function decoOf(state, kind, value) {
    var id = D.decoId(kind, value);
    var hearts = (state.data && state.data.hearts) || {};
    var meKey = (state.me && state.me.key) || '';
    var idx = state.idx || (state.data && state.data.idx) || { byType: {} };
    return {
      id: id, price: D.decoPrice(id),
      owned: !id || D.ownsDeco(idx, meKey, id, hearts.checkinStreak || 0)
    };
  }

  /* 잠긴 꾸미기: 미리보기에서 하트로 열지 정하고, 열면 그대로 이어서 적용합니다 */

  /* 하트가 모자라면 공용 충전 시트를 열고, 채운 뒤에는 이미 확인한 구매를 바로 이어서 진행합니다 */
  function buyDeco(ctx, kind, value, onDone) {
    /* bm-v1.75.0 — Supabase 모드에서는 서버(RPC)가 잔액을 보고 차감합니다. 결과가 Promise 로 옵니다. */
    U.when(ctx.actions.buyDeco(kind, value), function (res) {
    if (res && res.ok) {
      UI.toast(res.purchased ? '하트 ' + res.price + '개로 열었어요' : '이미 열려 있어요');
      UI.haptic(12);
      onDone(res);
      return;
    }
    res = res || { ok: false, reason: 'error' };
    if (res.reason === 'offline' || res.reason === 'login') {
      UI.toast(res.message || '인터넷에 연결되면 열 수 있어요', 'error');
      onDone(res);
      return;
    }
    if (res.reason === 'hearts') {
      var d = decoOf(ctx.store.state, kind, value);
      var decoName = U.esc(D.decoName(d.id));
      var decoPrice = d.price || res.price || (res.need + ((ctx.store.state.data.hearts && ctx.store.state.data.hearts.balance) || 0));
      openHeartSheet(ctx, {
        need: decoPrice,
        intro: function (s) {
          return '<p class="sheet__text">' + decoName + ' — <b>하트 ' + decoPrice +
            '개</b>로 열 수 있어요. 지금 <b>' + s.balance + '개</b> 있어요.' +
            (s.balance < decoPrice ? ' <span class="warn">' + (decoPrice - s.balance) + '개 부족</span>' : '') + '</p>';
        },
        continueLabel: '열기',
        onContinue: function () { buyDeco(ctx, kind, value, onDone); }
      });
      return;
    }
    if (res.reason === 'locked') {
      UI.toast('잠시만요, 처리 중이에요');
    } else {
      UI.toast('열지 못했어요', 'error');
    }
    onDone(res);
    });
  }

  function lockTag(d) {
    return d.owned ? '' : '<span class="decolock">하트 ' + d.price + '</span>';
  }

  /* ---------- 꾸미기 미리보기 → 1탭 해금 (bm-v1.47.0) ----------
   * 잠긴 테두리·배지를 누르면 바로 결제 확인을 띄우지 않고,
   * 내 사진·닉네임에 적용한 모습을 먼저 보여 줍니다(지금 ↔ 적용 후).
   *  · 하트가 충분하면 '하트 N개로 열기' 1탭으로 해금하고 꾸미기 화면으로 돌아갑니다.
   *  · 모자라면 '광고 보고 하트 +1' 로 바로 이어지고, 채워지면 그 자리에서 해금 버튼이 열립니다. */
  function decoSim(draft, kind, value) {
    var sim = {};
    Object.keys(draft || {}).forEach(function (k) { sim[k] = draft[k]; });
    if (kind === 'frame') sim.frame = value;
    else if (kind === 'badge') sim.badge = value;
    else if (kind === 'bg') sim.bg = value;
    return sim;
  }

  function balanceOf(ctx) {
    var sum = liveHearts((ctx.store.state.data && ctx.store.state.data.hearts) || {});
    return Math.max(0, Number(sum.balance) || 0);
  }

  /* 미리보기 시트 본문 — shown:'now' 이면 지금 모습, 'next' 이면 적용 후 */
  function decoPreviewBody(ctx, d, draft, me, shown) {
    var sum = liveHearts((ctx.store.state.data && ctx.store.state.data.hearts) || {});
    var view = shown === 'now' ? draft : decoSim(draft, d.kind, d.value);
    var have = Math.max(0, Number(sum.balance) || 0);
    var money = L.afford(have, d.price);
    var short = money.short;
    var name = D.decoName(d.id) || '꾸미기';
    var meter = adLabel((ctx.store.state.data && ctx.store.state.data.hearts) || {});

    var toggle = '<div class="chips chips--wrap decoprev__seg" data-dpv-seg>' +
      '<button type="button" class="chip chip--sm' + (shown === 'now' ? ' is-on' : '') + '"' +
      ' data-dpv="now" aria-pressed="' + (shown === 'now' ? 'true' : 'false') + '">지금 모습</button>' +
      '<button type="button" class="chip chip--sm' + (shown === 'next' ? ' is-on' : '') + '"' +
      ' data-dpv="next" aria-pressed="' + (shown === 'next' ? 'true' : 'false') + '">적용 후</button>' +
      '</div>';

    var main;
    var hint = '';
    if (short <= 0) {
      main = '<button type="button" class="btn btn--primary grow" data-dpv-act="unlock">' +
        '하트 ' + d.price + '개로 열기</button>';
      hint = '지금 하트 <b>' + have + '개</b> — 한 번 열면 계속 써요.';
    } else if (sum.adRemaining <= 0) {
      main = '<button type="button" class="btn btn--ghost grow" disabled>오늘 광고를 모두 봤어요</button>';
      hint = '하트 <b>' + short + '개</b>가 모자라요. 내일 다시 채우거나 출석으로 모아 주세요.';
    } else {
      main = '<button type="button" class="btn btn--primary grow" data-dpv-act="ad">' +
        '광고 보고 하트 +1</button>';
      hint = '하트 <b>' + short + '개</b> 부족 · ' + U.esc(meter);
    }

    return '<div class="decostudio">' +
        '<div class="decostudio__stage decoprev__stage">' +
        '<div class="decostudio__av" data-deco-preview>' + UI.avatar(view, 112) + '</div>' +
        '<div class="decostudio__id"><strong>' + U.esc(view.nick || me.nick || '회원') + '</strong>' +
        '<div class="decostudio__pills">' + decoPills(view) +
        '<span class="pill pill--ghost">' + U.esc(name) + '</span></div>' +
        '<p class="decostudio__meta">' + U.esc(decoMeta(view)) + '</p>' +
        '</div></div></div>' +
      toggle +
      '<p class="sheet__text">' + (short <= 0
        ? '하트 <b>' + d.price + '개</b>로 열 수 있어요. 지금 <b>' + have + '개</b> 있어요.'
        : '하트 <b>' + d.price + '개</b>가 필요해요. 지금 <b>' + have + '개</b> — <span class="warn">' + short + '개 부족</span>') + '</p>' +
      '<div class="row gap8 mt16">' +
        '<button type="button" class="btn btn--ghost' + (short <= 0 ? ' grow' : '') + '" data-dpv-act="close">닫기</button>' +
        main +
      '</div>' +
      '<p class="hint" data-dpv-meter>' + hint + '</p>';
  }

  function openDecoPreviewSheet(ctx, kind, value, draft, onDone) {
    draft = draft || decorateDraft(ctx.store.state);
    var d = decoOf(ctx.store.state, kind, value);
    d.kind = kind;
    d.value = value;
    if (!d.id) { UI.toast('알 수 없는 꾸미기예요', 'error'); return null; }
    if (d.owned) { if (onDone) onDone({ ok: true, purchased: false }); return null; }

    var me = ctx.store.state.me || {};
    var shown = 'next';
    var busy = false;

    /* 미리보기만 닫고, 아래에서 열려 있던 '프로필 꾸미기'로 돌아갑니다.
     * (시트는 한 번에 하나만 그리기 때문에 닫는 순간 꾸미기 창이 사라지면
     *  MY 첫 화면으로 튕긴 것처럼 보입니다) */
    function back(res) {
      UI.closeSheet();
      if (onDone) { onDone(res || { ok: false }); return; }
      if (ctx && ctx.refresh) ctx.refresh();
    }

    function open() {
      var wrap = UI.openSheet({
        title: '미리보기 · ' + (D.decoName(d.id) || '꾸미기'),
        body: decoPreviewBody(ctx, d, draft, me, shown),
        onMount: function (node) {
          /* 위 ×·바깥 누름도 '닫기'와 같게 — 미리보기만 닫습니다 (capture로 먼저 받기) */
          node.addEventListener('click', function (ev) {
            if (busy) return;
            if (!ev.target.closest || !ev.target.closest('[data-close]')) return;
            ev.preventDefault();
            ev.stopPropagation();
            back({ ok: false });
          }, true);
          node.addEventListener('click', function (ev) {
            var seg = ev.target.closest('[data-dpv]');
            if (seg) {
              ev.preventDefault();
              shown = seg.getAttribute('data-dpv') === 'now' ? 'now' : 'next';
              UI.haptic(5);
              open();
              return;
            }
            var act = ev.target.closest('[data-dpv-act]');
            if (!act) return;
            ev.preventDefault();
            if (busy) return;
            var what = act.getAttribute('data-dpv-act');

            if (what === 'close') { back({ ok: false }); return; }

            if (what === 'unlock') {
              busy = true;
              act.disabled = true;
              buyDeco(ctx, kind, value, function (res) {
                busy = false;
                if (res && res.ok) {
                  back(res);
                  return;
                }
                /* 취소·잠금·오류 — 시트를 그대로 두고 숫자만 다시 */
                if (res && res.reason === 'hearts') { open(); return; }
                if (res && res.reason === 'cancelled') { open(); return; }
                UI.closeSheet();
              });
              return;
            }

            if (what === 'ad') {
              if (!BM.ads || typeof BM.ads.watchForHeart !== 'function') {
                UI.toast('지금은 광고를 볼 수 없어요', 'error');
                return;
              }
              busy = true;
              act.disabled = true;
              BM.ads.watchForHeart(ctx).then(function (res) {
                busy = false;
                if (res && res.ok) { open(); return; }
                if (res && res.reason === 'cooldown') { UI.toast(res.retryAfter + '초 뒤에 다시 시도해 주세요'); open(); return; }
                if (res && res.reason === 'limit') { UI.toast('오늘 몫을 모두 받았어요. 내일 다시 만나요!'); open(); return; }
                if (res && res.reason === 'cancel') { open(); return; }
                if (res && res.reason === 'duplicate') { UI.toast('이미 받은 광고예요'); open(); return; }
                if (res && res.reason === 'busy') { UI.toast('광고를 준비하고 있어요. 잠시만요'); return; }
                if (res && res.reason === 'locked') { UI.toast('잠시만요, 처리 중이에요'); return; }
                UI.toast('지금은 광고를 볼 수 없어요. 잠시 후 다시 시도해 주세요');
                open();
              });
            }
          });
        }
      });
      return wrap;
    }

    return open();
  }

  /* 사진 → 256×256 정사각형으로 잘라 JPEG로 압축 (localStorage·시트 한 칸 보호) */
  function readPhoto(file, cb, onError) {
    if (!file) return;
    if (!/^image\//.test(file.type || '')) { if (onError) onError('이미지 파일만 올릴 수 있어요'); return; }
    if (file.size > 12 * 1024 * 1024) { if (onError) onError('12MB보다 작은 사진을 골라 주세요'); return; }
    if (typeof document === 'undefined' || typeof FileReader === 'undefined') return;
    var reader = new FileReader();
    reader.onerror = function () { if (onError) onError('사진을 읽지 못했어요'); };
    reader.onload = function () {
      var img = new Image();
      img.onerror = function () { if (onError) onError('사진을 열지 못했어요'); };
      img.onload = function () {
        var limit = (D.AVATAR && D.AVATAR.maxPhotoChars) || 60000;
        var tries = [{ size: 256, q: 0.72 }, { size: 256, q: 0.55 }, { size: 200, q: 0.6 }, { size: 160, q: 0.5 }];
        var url = '';
        for (var i = 0; i < tries.length; i++) {
          url = drawSquare(img, tries[i].size, tries[i].q);
          if (url && url.length <= limit) break;
        }
        if (!url || url.length > limit) { if (onError) onError('사진이 너무 커요. 다른 사진으로 해 주세요'); return; }
        cb(url);
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  }

  function drawSquare(img, size, quality) {
    var canvas = document.createElement('canvas');
    canvas.width = size; canvas.height = size;
    var c2 = canvas.getContext('2d');
    if (!c2) return '';
    var iw = img.width || size, ih = img.height || size;
    var scale = Math.max(size / iw, size / ih);
    var w = iw * scale, h = ih * scale;
    c2.fillStyle = '#101614';
    c2.fillRect(0, 0, size, size);
    c2.drawImage(img, (size - w) / 2, (size - h) / 2, w, h);
    try { return canvas.toDataURL('image/jpeg', quality); } catch (e) { return ''; }
  }

  function pickPhotoFile(cb, onError) {
    if (typeof document === 'undefined') return;
    var input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.style.position = 'fixed';
    input.style.left = '-9999px';
    document.body.appendChild(input);
    input.addEventListener('change', function () {
      var file = input.files && input.files[0];
      readPhoto(file, function (url) {
        if (input.parentNode) input.parentNode.removeChild(input);
        cb(url);
      }, function (msg) {
        if (input.parentNode) input.parentNode.removeChild(input);
        if (onError) onError(msg);
      });
    });
    input.click();
  }

  function togglePick(wrap, attr, value) {
    Array.prototype.forEach.call(wrap.querySelectorAll('[' + attr + ']'), function (b) {
      b.classList.toggle('is-on', b.getAttribute(attr) === value);
      b.setAttribute('aria-pressed', b.getAttribute(attr) === value ? 'true' : 'false');
    });
  }

  /* ---------- 프로필 꾸미기 (한 곳에서) ----------
   * 실력·성별·플레이 스타일·주 체육관·활동 지역·한 줄 소개·사진/프레임/배경/배지를
   * 한 시트에서 고치고 저장합니다. 저장 값은 프로필(꾸미기 JSON)과
   * 매칭프로필(payload JSON)에 함께 들어가 시트 26칸은 그대로입니다. */
  function decorateDraft(state) {
    var me = state.me || {};
    var mp = myMatchProfile(state);
    var av = myAvatar(me);
    /* 체험 모드의 자리표시(일반회원·복식)가 아니라 실제로 저장된 값만 씁니다 */
    var idx = state.idx || (state.data && state.data.idx) || null;
    var prof = (idx && D.profileOf(idx, me.key)) || {};
    var rawLevel = mp.level || prof.level || '';
    var level = D.normalizeGrade(rawLevel);
    return {
      nick: me.nick || '',
      photo: av.photo, emoji: av.emoji, frame: av.frame, bg: av.bg, badge: av.badge,
      level: level,
      discipline: mp.discipline || prof.discipline || '',
      gender: D.normalizeGender(mp.gender || me.gender),
      style: styleOf(state, me, mp),
      region: mp.region || me.region || '',
      club: mp.club || me.club || '',
      bio: me.bio || mp.bio || ''
    };
  }

  function decoPills(draft) {
    return ((draft.level) ? '<span class="pill pill--grade">' + U.esc(draft.level) + '</span>' : '') +
      genderPillOf(draft.gender) + stylePillOf(draft.style);
  }

  function decoMeta(draft) {
    return [draft.region, draft.club].filter(Boolean).join(' · ') || '지역 · 체육관';
  }

  /* ---------- 꾸미기 시트 상단 '매칭 추천 채우기' (bm-v1.151.0) ----------
   *  · MY 카드의 '성별 · 플레이 스타일을 채우면…' 안내와 같은 목록(missingOf)을 씁니다.
   *  · 예전에는 성별·플레이 스타일 칸이 닉네임·사진·프레임·배경·아이콘·배지·급수 아래
   *    한참 스크롤해야 나타나서, 무엇이 비었는지 모른 채 지나치기 쉬웠습니다.
   *  · 값을 고르면 이 카드의 안내 줄도 함께 줄고, 다 채우면 완료 한 줄로 바뀝니다. */
  /* 2026-12-29 12:00 점검 ① — 이 카드와 아래 본문에 같은 선택 칩을 두 번 그리면서
   *  성별·플레이 스타일이 중복 노출됐습니다. 이제 이 카드는 '무엇이 비었는지'만 알리고
   *  고르는 칸은 아래 본문 한 곳에만 둡니다. '채우기'는 그 실제 칸으로 데려갑니다. */
  var FILL_FIELDS = [
    { key: 'level', label: '실력(' + LB.filterOf('level') + ')', values: function () { return D.VOCAB.grades; } },
    { key: 'discipline', label: '주력 종목', values: function () { return D.VOCAB.disciplines; } },
    { key: 'gender', label: LB.filterOf('gender'), values: function () { return D.VOCAB.genders; } },
    { key: 'style', label: '플레이 스타일', values: function () { return D.VOCAB.styles; } },
    { key: 'region', label: '활동 지역', values: function () { return D.VOCAB.regions; } },
    { key: 'club', label: '주 체육관', values: null }
  ];

  function fillEmpty(key, draft) {
    if (key === 'gender') return D.normalizeGender(draft.gender) === '비공개';
    if (key === 'club') return !draft.club;
    return !draft[key];
  }

  function decoFillBody(draft) {
    draft = draft || {};
    var open = FILL_FIELDS.filter(function (f) { return fillEmpty(f.key, draft); });
    if (!open.length) {
      return '<p class="decofill__done">' + UI.icon('check') +
        '<span><b>매칭 추천 항목을 모두 채웠어요.</b> 같은 급수·지역·스타일과 더 잘 이어집니다.</span></p>';
    }
    var names = open.map(function (f) { return f.label; }).join(' · ');
    /* 2026-12-29 12:00 점검 ① — 선택 칩은 아래 본문(data-sec)에만 한 번 그립니다.
     *  여기에는 비어 있는 항목 이름과 그 칸으로 내려가는 '채우기' 버튼만 둡니다. */
    return '<p class="decofill__t"><span class="decofill__ico" aria-hidden="true">🎯</span>' +
      '<span><b>' + U.esc(names) + '</b>을 채우면 매칭이 더 잘 맞춰져요.</span></p>' +
      open.map(function (f) {
        return '<div class="decofill__row" data-fill="' + U.esc(f.key) + '">' +
          '<span class="decofill__k">' + U.esc(f.label) + '</span>' +
          '<button type="button" class="chip chip--sm decofill__go" data-fill-go="' + U.esc(f.key) + '"' +
          ' aria-label="' + U.esc(f.label) + ' 입력 칸으로 이동">채우기' + UI.icon('arrow', 'chip__ic') + '</button>' +
          '</div>';
      }).join('') +
      '<p class="decofill__hint">아래 칸에서 고르고 <b>저장</b>을 누르면 프로필과 매칭에 함께 적용돼요.</p>';
  }

  /* 같은 항목의 칩을 한 번에 맞춥니다 — 아래 본문의 같은 항목 칩을 한 번에 켜고 끕니다 */
  function syncDecoChips(node, field, draft) {
    Array.prototype.forEach.call(node.querySelectorAll('[data-dfield="' + field + '"]'), function (b) {
      var on = b.getAttribute('data-dval') === draft[field];
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  function paintDecoFill(node, draft) {
    var box = node.querySelector('[data-deco-fill]');
    if (box) box.innerHTML = decoFillBody(draft);
  }

  function decoPreview(draft, me) {
    return '<div class="decostudio__stage">' +
      '<div class="decostudio__av" data-deco-preview>' + UI.avatar(draft, 96) + '</div>' +
      '<div class="decostudio__id"><strong>' + U.esc(draft.nick || me.nick || '회원') + '</strong>' +
      '<div class="decostudio__pills" data-deco-pills>' + decoPills(draft) + '</div>' +
      '<p class="decostudio__meta" data-deco-meta>' + U.esc(decoMeta(draft)) + '</p>' +
      '</div></div>';
  }

  function decoChips(field, values, current, opts) {
    opts = opts || {};
    return '<div class="chips chips--wrap" data-dgroup="' + U.esc(field) + '">' + values.map(function (v) {
      var on = current === v;
      return '<button type="button" class="chip chip--sm' + (on ? ' is-on' : '') + '"' +
        ' data-dfield="' + U.esc(field) + '" data-dval="' + U.esc(v) + '" aria-pressed="' + (on ? 'true' : 'false') + '">' +
        U.esc(v) + '</button>';
    }).join('') + (opts.note ? '<span class="decostudio__note">' + U.esc(opts.note) + '</span>' : '') + '</div>';
  }

  function decorateBody(draft, me, state) {
    return '<div class="decostudio">' +
      '<div class="decofill" data-deco-fill>' + decoFillBody(draft) + '</div>' +
      decoPreview(draft, me) +

      '<h4 class="avstudio__label" data-sec="nick">닉네임</h4>' +
      '<input class="deco__input" type="text" data-dtext="nick" maxlength="12" autocomplete="off" value="' + U.esc(draft.nick) + '">' +

      '<h4 class="avstudio__label" data-sec="avatar">사진 · 프레임</h4>' +
      '<div class="decostudio__acts">' +
      '<button type="button" class="btn btn--primary btn--sm" data-act="deco-photo">' + UI.icon('camera') + '사진 올리기</button>' +
      '<button type="button" class="btn btn--ghost btn--sm" data-act="deco-clear"' + (draft.photo ? '' : ' disabled') + '>' + UI.icon('trash') + '사진 지우기</button>' +
      '</div>' +
      '<p class="deco__sub" data-sub="frame">프레임</p>' +
      '<div class="pickgrid pickgrid--frame">' + frames().map(function (f) {
        var df = decoOf(state, 'frame', f.id);
        return '<button type="button" class="framepick' + (draft.frame === f.id ? ' is-on' : '') + (df.owned ? '' : ' is-locked') + '"' +
          ' data-dframe="' + U.esc(f.id) + '" aria-pressed="' + (draft.frame === f.id ? 'true' : 'false') + '"' +
          ' title="' + U.esc(f.name + (df.owned ? '' : ' · 하트 ' + df.price + '개로 해금')) + '">' +
          '<span class="framepick__dot framepick__dot--' + U.esc(f.id) + '"></span>' +
          '<span class="framepick__name">' + U.esc(f.name) + '</span>' + lockTag(df) + '</button>';
      }).join('') + '</div>' +
      '<p class="deco__sub" data-sub="bg">배경</p>' +
      '<div class="pickgrid pickgrid--bg">' + bgs().map(function (b) {
        return '<button type="button" class="bgpick' + (draft.bg === b.id ? ' is-on' : '') + '" data-dbg="' + U.esc(b.id) + '"' +
          ' aria-pressed="' + (draft.bg === b.id ? 'true' : 'false') + '">' +
          '<span class="bgpick__dot bgpick__dot--' + U.esc(b.id) + '"></span>' +
          '<span class="bgpick__name">' + U.esc(b.name) + '</span></button>';
      }).join('') + '</div>' +
      '<p class="deco__sub" data-sub="emoji">아이콘</p>' +
      '<div class="pickgrid pickgrid--emoji">' + AVATARS.map(function (a) {
        return '<button type="button" class="avataropt' + (draft.emoji === a ? ' is-on' : '') + '" data-demoji="' + U.esc(a) + '"' +
          ' aria-pressed="' + (draft.emoji === a ? 'true' : 'false') + '">' + U.esc(a) + '</button>';
      }).join('') + '</div>' +
      '<p class="deco__sub" data-sub="badge">배지</p>' +
      '<div class="pickgrid pickgrid--badge">' + badges().map(function (b) {
        var db = decoOf(state, 'badge', b);
        return '<button type="button" class="badgeopt' + (draft.badge === b ? ' is-on' : '') + (db.owned ? '' : ' is-locked') + '"' +
          ' data-dbadge="' + U.esc(b) + '" aria-pressed="' + (draft.badge === b ? 'true' : 'false') + '"' +
          ' title="' + U.esc((b ? D.decoName(db.id) : '배지 없음') + (db.owned ? '' : ' · 하트 ' + db.price + '개로 해금')) + '">' +
          (b ? U.esc(b) : '없음') + lockTag(db) + '</button>';
      }).join('') + '</div>' +

      /* bm-v1.135.0 — 프로필 꾸미기 시트에서는 '영구 하트 부스트' 블록을 뺐습니다.
       *  · 제목이 두 번 겹치고 MY → 하트의 '하트 3개로 열기' 카드가 똑같이 한 번 더
       *    들어와 사진·프레임·배경·아이콘·배지·기본 정보 고치는 흐름이 끊겼습니다.
       *  · 부스트는 MY → 하트 섹션 한 곳에서만 엽니다(boostLine). */

      '<h4 class="avstudio__label" data-sec="level">실력(급수)</h4>' +
      decoChips('level', D.VOCAB.grades, draft.level) +

      '<h4 class="avstudio__label" data-sec="gender">성별</h4>' +
      decoChips('gender', D.VOCAB.genders, draft.gender) +

      '<h4 class="avstudio__label" data-sec="discipline">주력 종목</h4>' +
      decoChips('discipline', D.VOCAB.disciplines, draft.discipline) +

      '<h4 class="avstudio__label" data-sec="style">플레이 스타일</h4>' +
      decoChips('style', D.VOCAB.styles, draft.style, { note: '한 번 더 누르면 해제' }) +

      '<h4 class="avstudio__label" data-sec="club">주 체육관</h4>' +
      '<div class="deco__clubrow">' +
      '<input class="deco__input" type="text" data-dtext="club" maxlength="20" autocomplete="off"' +
      ' placeholder="자주 가는 체육관 이름" value="' + U.esc(draft.club) + '">' +
      '<button type="button" class="btn btn--ghost btn--sm deco__clubmap" data-act="deco-club-map">' +
      UI.icon('pin') + '지도에서 고르기</button></div>' +

      '<h4 class="avstudio__label" data-sec="region">활동 지역</h4>' +
      decoChips('region', D.VOCAB.regions, draft.region) +

      '<h4 class="avstudio__label" data-sec="bio">한 줄 소개</h4>' +
      '<input class="deco__input" type="text" data-dtext="bio" maxlength="60" autocomplete="off"' +
      ' placeholder="어떤 플레이를 좋아하는지 한 줄로" value="' + U.esc(draft.bio) + '">' +
      '</div>' +
      '<div class="deco__savebar"><button class="btn btn--primary btn--big" data-act="deco-save">저장</button></div>' +
      '<p class="hint">저장하면 MY 카드와 1:1 매칭 프로필에 바로 반영돼요.</p>';
  }

  /* 시트 본문을 보던 자리 — 미리보기를 닫고 돌아올 때 그 자리로 */
  function sheetScrollOf(node) {
    var body = node && node.querySelector ? node.querySelector('.sheet__body') : null;
    return body ? (body.scrollTop || 0) : 0;
  }

  function paintDecoPreview(node, draft) {
    var av = node.querySelector('[data-deco-preview]');
    if (av) av.innerHTML = UI.avatar(draft, 96);
    var pills = node.querySelector('[data-deco-pills]');
    if (pills) pills.innerHTML = decoPills(draft);
    var meta = node.querySelector('[data-deco-meta]');
    if (meta) meta.textContent = decoMeta(draft);
    var name = node.querySelector('.decostudio__id strong');
    if (name) name.textContent = draft.nick || '회원';
    var clear = node.querySelector('[data-act="deco-clear"]');
    if (clear) clear.disabled = !draft.photo;
  }

  function saveDecorate(ctx, draft) {
    var state = ctx.store.state;
    var me = state.me || {};
    var mp = myMatchProfile(state);
    var res = ctx.actions.saveProfile({
      nick: String(draft.nick || '').trim() || me.nick,
      level: draft.level, discipline: draft.discipline || me.discipline || mp.discipline || '',
      gender: draft.gender, region: draft.region, club: draft.club, bio: draft.bio,
      style: draft.style, avatar: draft.emoji, avatarPhoto: draft.photo,
      avatarFrame: draft.frame, avatarBg: draft.bg, avatarBadge: draft.badge
    });
    if (!res || !res.ok) return res || { ok: false };
    ctx.actions.saveMatchProfile({
      region: draft.region, level: draft.level,
      discipline: draft.discipline || mp.discipline || me.discipline || '복식', club: draft.club,
      availability: mp.availability || '', experience: mp.experience || '',
      bio: draft.bio, gender: draft.gender, style: draft.style,
      avatar: draft.emoji, avatarPhoto: draft.photo, avatarFrame: draft.frame,
      avatarBg: draft.bg, avatarBadge: draft.badge
    });
    return res;
  }

  function openDecorateSheet(ctx, opts) {
    opts = opts || {};
    var state = ctx.store.state;
    var me = state.me || {};
    var draft = opts.draft || decorateDraft(state);
    var focus = opts.focus || '';
    /* 미리보기를 닫고 돌아올 때: 보던 스크롤 위치를 그대로 되살립니다 */
    var backAt = Math.max(0, Number(opts.scroll) || 0);

    var wrap = UI.openSheet({
      title: '프로필 꾸미기',
      body: decorateBody(draft, me, state),
      onMount: function (node) {
        if (backAt) {
          var body = node.querySelector('.sheet__body');
          if (body) body.scrollTop = backAt;
        }
        if (focus) {
          setTimeout(function () {
            var sec = node.querySelector('[data-sec="' + focus + '"]');
            if (sec && sec.scrollIntoView) sec.scrollIntoView({ block: 'start' });
          }, 120);
        }
        node.addEventListener('click', function (ev) {
          var chip = ev.target.closest('[data-dfield]');
          if (chip) {
            ev.preventDefault();
            var field = chip.getAttribute('data-dfield');
            var val = chip.getAttribute('data-dval');
            /* 한 번 더 누르면 해제 (플레이 스타일) */
            draft[field] = (field === 'style' && draft.style === val) ? '' : val;
            var group = chip.closest('[data-dgroup]');
            if (group) {
              Array.prototype.forEach.call(group.querySelectorAll('[data-dfield]'), function (b) {
                var on = b.getAttribute('data-dval') === draft[field];
                b.classList.toggle('is-on', on);
                b.setAttribute('aria-pressed', on ? 'true' : 'false');
              });
            }
            /* 상단 '매칭 추천' 카드와 아래 본문 칩을 한 번에 맞춥니다 (bm-v1.151.0) */
            syncDecoChips(node, field, draft);
            paintDecoFill(node, draft);
            paintDecoPreview(node, draft);
            UI.haptic(5);
            return;
          }
          var fr = ev.target.closest('[data-dframe]');
          if (fr) {
            ev.preventDefault();
            var fid = fr.getAttribute('data-dframe');
            var df = decoOf(ctx.store.state, 'frame', fid);
            if (!df.owned) {
              /* 잠긴 프레임 → 미리보기. 닫으면 이 꾸미기 창을 보던 자리로 돌려놓습니다 */
              var atFrame = sheetScrollOf(node);
              openDecoPreviewSheet(ctx, 'frame', fid, draft, function (res) {
                if (res && res.ok) draft.frame = fid;
                openDecorateSheet(ctx, { draft: draft, scroll: atFrame });
              });
              return;
            }
            draft.frame = fid;
            Array.prototype.forEach.call(node.querySelectorAll('[data-dframe]'), function (b) {
              b.classList.toggle('is-on', b.getAttribute('data-dframe') === fid);
              b.setAttribute('aria-pressed', b.getAttribute('data-dframe') === fid ? 'true' : 'false');
            });
            paintDecoPreview(node, draft);
            UI.haptic(5);
            return;
          }
          var bg = ev.target.closest('[data-dbg]');
          if (bg) {
            ev.preventDefault();
            draft.bg = bg.getAttribute('data-dbg');
            Array.prototype.forEach.call(node.querySelectorAll('[data-dbg]'), function (b) {
              b.classList.toggle('is-on', b.getAttribute('data-dbg') === draft.bg);
              b.setAttribute('aria-pressed', b.getAttribute('data-dbg') === draft.bg ? 'true' : 'false');
            });
            paintDecoPreview(node, draft);
            UI.haptic(5);
            return;
          }
          var em = ev.target.closest('[data-demoji]');
          if (em) {
            ev.preventDefault();
            draft.emoji = em.getAttribute('data-demoji');
            Array.prototype.forEach.call(node.querySelectorAll('[data-demoji]'), function (b) {
              b.classList.toggle('is-on', b.getAttribute('data-demoji') === draft.emoji);
              b.setAttribute('aria-pressed', b.getAttribute('data-demoji') === draft.emoji ? 'true' : 'false');
            });
            paintDecoPreview(node, draft);
            UI.haptic(5);
            return;
          }
          var bd = ev.target.closest('[data-dbadge]');
          if (bd) {
            ev.preventDefault();
            var bid = bd.getAttribute('data-dbadge');
            var db = decoOf(ctx.store.state, 'badge', bid);
            if (!db.owned) {
              var atBadge = sheetScrollOf(node);
              openDecoPreviewSheet(ctx, 'badge', bid, draft, function (res) {
                if (res && res.ok) draft.badge = bid;
                openDecorateSheet(ctx, { draft: draft, scroll: atBadge });
              });
              return;
            }
            draft.badge = bid;
            Array.prototype.forEach.call(node.querySelectorAll('[data-dbadge]'), function (b) {
              b.classList.toggle('is-on', b.getAttribute('data-dbadge') === bid);
              b.setAttribute('aria-pressed', b.getAttribute('data-dbadge') === bid ? 'true' : 'false');
            });
            paintDecoPreview(node, draft);
            UI.haptic(5);
            return;
          }
          /* 상단 카드의 '채우기' — 아래 실제 입력 칸으로 데려다 줍니다.
           *  텍스트 칸(주 체육관)은 입력칸에, 선택 칩(성별·실력 등)은 지금 고른 칩(없으면 첫 칩)에 초점을 둡니다. */
          if (ev.target.closest('[data-fill-go]')) {
            ev.preventDefault();
            var goKey = ev.target.closest('[data-fill-go]').getAttribute('data-fill-go');
            var goSec = node.querySelector('[data-sec="' + goKey + '"]');
            if (goSec && goSec.scrollIntoView) goSec.scrollIntoView({ block: 'center', behavior: 'smooth' });
            var goInp = node.querySelector('[data-dtext="' + goKey + '"]');
            var goChip = node.querySelector('[data-dgroup="' + goKey + '"] .chip[aria-pressed="true"]') ||
              node.querySelector('[data-dgroup="' + goKey + '"] .chip');
            var goFocus = goInp || goChip;
            setTimeout(function () {
              if (goFocus && goFocus.focus) { try { goFocus.focus({ preventScroll: true }); } catch (e) { /* 구형 브라우저 */ } }
            }, 320);
            UI.haptic(5);
            return;
          }
          /* 주 체육관 칸의 '지도에서 고르기' — 고른 이름을 칸과 미리보기에 바로 넣습니다 */
          if (ev.target.closest('[data-act="deco-club-map"]')) {
            ev.preventDefault();
            if (!BM.views || !BM.views.gyms) return;
            BM.views.gyms.open(ctx, {
              onPick: function (v) {
                if (!v) return;
                draft.club = v.name;
                var inp = node.querySelector('[data-dtext="club"]');
                if (inp) inp.value = v.name;
                paintDecoPreview(node, draft);
                UI.toast(v.name + ' · 주 체육관 칸에 넣었어요');
              }
            });
            return;
          }
          if (ev.target.closest('[data-act="deco-photo"]')) {
            ev.preventDefault();
            pickPhotoFile(function (url) {
              draft.photo = url;
              paintDecoPreview(node, draft);
              UI.toast('사진을 넣었어요. 저장을 누르면 적용돼요');
            }, function (msg) { UI.toast(msg, 'error'); });
            return;
          }
          if (ev.target.closest('[data-act="deco-clear"]')) {
            ev.preventDefault();
            draft.photo = '';
            paintDecoPreview(node, draft);
            return;
          }
          if (ev.target.closest('[data-act="deco-save"]')) {
            ev.preventDefault();
            Array.prototype.forEach.call(node.querySelectorAll('[data-dtext]'), function (inp) {
              draft[inp.getAttribute('data-dtext')] = inp.value.trim();
            });
            var res = saveDecorate(ctx, draft);
            if (!res.ok) {
              UI.toast(res.reason === 'locked' ? '잠시만요, 저장 중이에요' : '저장하지 못했어요', 'error');
              return;
            }
            UI.closeSheet();
            UI.toast('프로필을 꾸몄어요');
            UI.haptic(14);
            if (ctx.refresh) ctx.refresh();
          }
        });
        node.addEventListener('input', function (ev) {
          var inp = ev.target.closest('[data-dtext]');
          if (!inp) return;
          draft[inp.getAttribute('data-dtext')] = inp.value;
          paintDecoPreview(node, draft);
        });
      }
    });
    return wrap;
  }

  function openHelpSheet(ctx) {
    UI.openSheet({
      title: '이용안내',
      body: '<p class="sheet__text">일지 한 줄이면 AI가 <b>드릴·처방·이번 주 루틴</b>을 만들어 주는 배드민턴 앱이에요.</p>' +
        '<h3 class="sec-title">' + UI.icon('log') + '기록하기</h3>' +
        '<ul class="bullets">' +
        '<li>일지 & AI 탭에서 컨디션·강도·시간을 고르고 <b>저장하고 AI 분석</b>을 누르면 분석이 바로 보여요.</li>' +
        '<li>아픈 부위를 고르면 그 부위에 맞는 <b>관리·스트레칭·복귀 수칙</b>이 함께 나와요.</li>' +
        '<li>급수(초심~자강)에 따라 드릴 세트 수와 이번 주 루틴이 달라집니다.</li>' +
        '</ul>' +
        '<h3 class="sec-title">' + UI.icon('match') + '매칭 · 대화</h3>' +
        '<ul class="bullets">' +
        '<li>매칭 카드를 만들면 급수·종목·지역이 맞는 상대를 보여 줘요.</li>' +
        '<li>1:1 매칭 요청은 보낼 때 하트 보유량(2개 이상)만 확인하고, <b>상대가 수락하면 하트 2개가 차감</b>돼요. 거절되면 차감 없음.</li>' +
        '<li>커뮤니티 <b>게스트 모집</b> 글의 <b>참여 문의</b>는 그 글 전용 <b>단체방</b>에서 이어져요.</li>' +
        '<li>친구가 되거나 매칭된 상대와만 대화할 수 있어요(안전을 위한 제한).</li>' +
        '</ul>' +
        '<h3 class="sec-title">' + UI.icon('shield') + '데이터 · 계정</h3>' +
        '<ul class="bullets">' +
        '<li>로그인하지 않으면 기록은 <b>이 기기에만</b> 저장돼요.</li>' +
        '<li>로그인하고 시트를 연결하면 계정별로 보관되고 다른 기기에서도 이어져요.</li>' +
        '<li>연결이 끊겨도 기록은 기기에 남고, 연결되면 자동으로 다시 보내요.</li>' +
        '<li>MY &gt; 개인정보 · 계정에서 <b>언제든 탈퇴(모든 기록 삭제)</b>할 수 있어요.</li>' +
        '</ul>' +
        '<div class="row gap8 mt16">' +
        '<a class="btn btn--ghost grow" href="privacy.html" target="_blank" rel="noopener">개인정보처리방침</a>' +
        '<button type="button" class="btn grow" data-close>확인</button></div>'
    });
  }

  /* ---------- 비밀번호 변경 (서버 계정 · 로그인 상태) ----------
   *  Supabase Auth 의 PUT /user 로 바꿉니다. 앱은 비밀번호를 저장하지 않아요. */
  function openPasswordSheet(ctx) {
    return UI.openSheet({
      title: '비밀번호 변경',
      body: '<p class="sheet__text">새 비밀번호를 정해 주세요. 다음 로그인부터 적용돼요.</p>' +
        '<label class="flabel">새 비밀번호<input type="password" autocomplete="new-password" data-pw="new" placeholder="6자 이상"></label>' +
        '<label class="flabel">한 번 더<input type="password" autocomplete="new-password" data-pw="new2" placeholder="같은 비밀번호"></label>' +
        '<p class="start__error" data-pw="err" style="display:none"></p>' +
        '<div class="row gap8 mt16"><button type="button" class="btn btn--ghost grow" data-close>취소</button>' +
        '<button type="button" class="btn btn--primary grow" data-pw="save">변경</button></div>',
      onMount: function (node) {
        function show(m) {
          var err = node.querySelector('[data-pw="err"]');
          if (err) { err.textContent = m; err.style.display = ''; }
        }
        node.addEventListener('click', function (ev) {
          var btn = ev.target.closest('[data-pw="save"]');
          if (!btn) return;
          ev.preventDefault();
          var a = node.querySelector('[data-pw="new"]').value;
          var b = node.querySelector('[data-pw="new2"]').value;
          if (String(a).length < 6) { show('비밀번호는 6자 이상으로 정해 주세요.'); return; }
          if (a !== b) { show('두 비밀번호가 달라요.'); return; }
          if (btn.dataset.busy === '1') return;
          btn.dataset.busy = '1';
          btn.disabled = true;
          var label = btn.textContent;
          btn.textContent = '변경 중…';
          BM.auth.changePassword(a).then(function (res) {
            btn.dataset.busy = '0';
            btn.disabled = false;
            btn.textContent = label;
            if (res && res.ok) { UI.closeSheet(); UI.toast('비밀번호를 바꿨어요'); return; }
            show((res && res.message) || '비밀번호를 바꾸지 못했어요.');
          }, function () {
            btn.dataset.busy = '0';
            btn.disabled = false;
            btn.textContent = label;
            show('비밀번호를 바꾸지 못했어요. 잠시 뒤 다시 시도해 주세요.');
          });
        });
      }
    });
  }

  /* ---------- 회원 탈퇴(계정 삭제) 확인 시트 ----------
   * Play 스토어 정책: 앱 안에서 계정을 지울 수 있어야 하고,
   * 지워지는 범위와 되돌릴 수 없다는 점을 분명히 알려야 합니다.
   * 실수 방지를 위해 '탈퇴'를 직접 입력해야 버튼이 열립니다. */
  function openDeleteAccountSheet(ctx) {
    var s = BM.auth.session();
    var guest = !s || s.kind === 'guest';
    var who = (s && s.email) || (s && s.name) || '';
    var word = '탈퇴';
    var wrap = UI.openSheet({
      title: guest ? '기록 삭제' : '회원 탈퇴',
      body: '<p class="sheet__text">' + (guest
          ? '이 기기에 저장된 <b>프로필·일지·채팅·매칭 기록</b>을 모두 지웁니다.'
          : '<b>' + U.esc(who) + '</b> 계정을 삭제합니다.') + '</p>' +
        '<ul class="bullets">' +
        '<li>프로필·급수·성별·플레이스타일</li>' +
        '<li>훈련 일지·경기 기록·AI 분석</li>' +
        '<li>1:1 채팅·친구·매칭/멘토 신청 기록</li>' +
        '<li>하트·꾸미기 같은 계정 활동 기록</li>' +
        '</ul>' +
        '<p class="hint">삭제한 기록은 <b>되돌릴 수 없어요.</b>' +
        (guest ? '' : (BM.auth.hasSupabaseAuth()
          ? ' 서버에 있는 내 기록과 <b>로그인 계정</b>이 함께 삭제되고, 같은 이메일로 다시 가입할 수 있어요.'
          : ' 시트(서버)에 있는 내 기록도 함께 지워집니다.')) + '</p>' +
        '<label class="flabel">확인을 위해 <b>' + word + '</b>를 입력해 주세요' +
        '<input type="text" data-delete-word autocomplete="off" spellcheck="false" placeholder="' + word + '"></label>' +
        '<p class="start__error" data-delete-error style="display:none"></p>' +
        '<div class="row gap8 mt16">' +
        '<button type="button" class="btn btn--ghost grow" data-close>취소</button>' +
        '<button type="button" class="btn btn--danger grow" data-act="confirm-delete" disabled>' + (guest ? '모두 지우기' : '탈퇴하기') + '</button>' +
        '</div>',
      onMount: function (node) {
        var input = node.querySelector('[data-delete-word]');
        var btn = node.querySelector('[data-act="confirm-delete"]');
        var err = node.querySelector('[data-delete-error]');
        function sync() { if (btn) btn.disabled = !input || input.value.trim() !== word; }
        if (input) input.addEventListener('input', sync);
        sync();
        node.addEventListener('click', function (ev) {
          if (!ev.target.closest('[data-act="confirm-delete"]')) return;
          if (!btn || btn.disabled || btn.classList.contains('is-busy')) return;
          if (typeof ctx.deleteAccount !== 'function') {
            if (err) { err.textContent = '지금은 탈퇴를 처리할 수 없어요.'; err.style.display = ''; }
            return;
          }
          btn.classList.add('is-busy');
          btn.disabled = true;
          if (input) input.disabled = true;
          var label = btn.textContent;
          btn.textContent = '처리 중…';
          Promise.resolve(ctx.deleteAccount()).then(function (res) {
            if (res && res.ok) { UI.closeSheet(); return; }   /* app.js가 시작화면으로 돌려보냅니다 */
            btn.classList.remove('is-busy');
            btn.textContent = label;
            btn.disabled = false;
            if (input) input.disabled = false;
            if (err) {
              err.textContent = (res && res.message) || '탈퇴를 처리하지 못했어요. 잠시 뒤 다시 시도해 주세요.';
              err.style.display = '';
            }
          }, function (e) {
            btn.classList.remove('is-busy');
            btn.textContent = label;
            btn.disabled = false;
            if (input) input.disabled = false;
            if (err) { err.textContent = (e && e.message) || '탈퇴를 처리하지 못했어요.'; err.style.display = ''; }
          });
        });
      }
    });
    return wrap;
  }

  /* MY > 데이터 연결 > 구글 시트 연결
   *  주소·이메일은 미리 채워 둡니다 — 사용자가 /exec 주소를 찾아 넣지 않아도 되게.
   *  (다른 브리지를 쓰는 사람은 채워진 주소만 바꾸면 됩니다) */
  function connectDefaults() {
    var saved = BM.api.savedSession() || {};
    var mine = (BM.auth && typeof BM.auth.session === 'function' ? BM.auth.session() : null) || {};
    var auth = BM.auth || {};
    var url = saved.url || (typeof auth.bridgeUrl === 'function' ? auth.bridgeUrl() : '') || '';
    /* 체험(게스트) 세션의 '체험 사용자'는 시트 계정이 아니므로 이메일·닉네임은 비워 둡니다 */
    var real = mine.kind && mine.kind !== 'guest';
    return {
      url: String(url || ''),
      email: real ? String(mine.email || '') : '',
      nick: real ? String(mine.name || '') : ''
    };
  }

  function openConnectSheet(ctx) {
    var def = connectDefaults();
    UI.openSheet({
      title: '구글 시트 연결',
      body: '<p class="sheet__text">기본 연결 주소가 채워져 있어요. 다른 브리지를 쓸 때만 바꿔 주세요. ' +
        '메일과 비밀번호는 브리지에서만 확인되고, 비밀번호는 해시로 저장됩니다.</p>' +
        '<label class="flabel">웹 앱 URL (…/exec)<input type="url" data-c="url" placeholder="https://script.google.com/macros/s/…/exec" value="' + U.esc(def.url) + '"></label>' +
        '<label class="flabel">이메일<input type="email" data-c="email" inputmode="email" placeholder="you@example.com" value="' + U.esc(def.email) + '"></label>' +
        '<label class="flabel">비밀번호<input type="password" data-c="password" placeholder="처음이면 새 비밀번호로 가입"></label>' +
        '<label class="flabel">닉네임 (처음 가입 시)<input type="text" data-c="nick" maxlength="12" placeholder="시트에 표시될 이름" value="' + U.esc(def.nick) + '"></label>' +
        '<div class="row gap8 mt16"><button class="btn btn--ghost grow" data-close>취소</button>' +
        '<button class="btn btn--primary grow" data-act="do-connect">연결</button></div>',
      onMount: function (wrap) {
        wrap.addEventListener('click', function (ev) {
          var btn = ev.target.closest('[data-act="do-connect"]');
          if (!btn) return;
          ev.preventDefault();
          /* 손가락 연타: 연결 요청이 두 번 나가지 않게 버튼을 잠급니다 */
          if (btn.dataset.busy === '1') return;
          var url = wrap.querySelector('[data-c="url"]').value.trim();
          var email = wrap.querySelector('[data-c="email"]').value.trim();
          var password = wrap.querySelector('[data-c="password"]').value;
          var nick = wrap.querySelector('[data-c="nick"]').value.trim();
          if (!url || !email || !password) { UI.toast('주소·이메일·비밀번호를 모두 입력해 주세요'); return; }
          btn.dataset.busy = '1';
          btn.disabled = true;
          var label = btn.textContent;
          btn.textContent = '연결 중…';
          function release() {
            btn.dataset.busy = '0';
            btn.disabled = false;
            btn.textContent = label;
          }
          UI.toast('연결하는 중…');
          ctx.connectSheets(url, email, password, nick).then(function (res) {
            if (res.ok) { UI.closeSheet(); UI.toast('시트와 연결됐어요'); return; }
            release();
            UI.toast(res.message || '연결하지 못했어요', 'error');
          }, function () {
            release();
            UI.toast('연결하지 못했어요', 'error');
          });
        });
      }
    });
  }

  /* ---------- JSON 백업 복원 (2026-12-04 점심 점검) ----------
   * 예전엔 'JSON 내보내기'만 있어 백업 파일을 되살릴 길이 없었습니다.
   *  · 내보내기 형식({ exportedAt, columns, rows })과 rows 배열만 있는 파일을 모두 받습니다.
   *  · 26칸(D.COLS) 배열이거나 컴럼 이름을 키로 가진 객체 행만 통과시키고,
   *    ID·유형이 없는 줄은 버립니다(다른 앱 JSON을 잘못 골랐을 때를 대비).
   *  · 적용 전에 확인 시트에서 건수를 보여 주고 '복원하기'를 눌러야 들어갑니다. */
  function cellsFromBackupRow(r) {
    if (Array.isArray(r)) {
      var cells = r.slice(0, D.COLS.length);
      while (cells.length < D.COLS.length) cells.push('');
      return cells.map(function (v) { return v == null ? '' : String(v); });
    }
    if (r && typeof r === 'object') {
      var out = [];
      for (var i = 0; i < D.COLS.length; i++) {
        var v = r[D.COLS[i]];
        out.push(v == null ? '' : (typeof v === 'object' ? JSON.stringify(v) : String(v)));
      }
      return out;
    }
    return null;
  }

  function parseBackup(text) {
    var raw;
    try { raw = JSON.parse(String(text == null ? '' : text)); }
    catch (e) { return { ok: false, message: 'JSON 파일을 읽지 못했어요. 파일이 깨졌는지 확인해 주세요.' }; }
    var list = Array.isArray(raw) ? raw : (raw && typeof raw === 'object' && Array.isArray(raw.rows) ? raw.rows : null);
    if (!list) return { ok: false, message: '셔틀릭스 백업 파일이 아니에요. JSON 내보내기로 받은 파일을 골라 주세요.' };
    var rows = [], bad = 0;
    list.forEach(function (r) {
      var cells = cellsFromBackupRow(r);
      if (!cells) { bad++; return; }
      var id = String(cells[D.COL['ID']] || '').trim();
      var type = String(cells[D.COL['유형']] || '').trim();
      if (!id || !type) { bad++; return; }
      rows.push(cells);
    });
    if (!rows.length) return { ok: false, message: '되살릴 기록이 없어요. 셔틀릭스에서 내보낸 JSON인지 확인해 주세요.' };
    var extra = bad ? ' (형식이 맞지 않는 ' + bad + '건은 건너뜀)' : '';
    return {
      ok: true, rows: rows, count: rows.length, bad: bad,
      exportedAt: String((!Array.isArray(raw) && raw.exportedAt) || ''),
      message: '백업 파일에서 기록 ' + rows.length + '건을 찾았어요' + extra + '.',
      question: '백업 파일에서 기록 ' + rows.length + '건을 찾았어요' + extra +
        '. 지금 기기 기록에 더할까요? 같은 ID로 이미 있는 기록은 두 번 들어가지 않아요.'
    };
  }

  function openImportPicker(ctx) {
    if (typeof document === 'undefined' || !document.createElement) return null;
    var inp = document.createElement('input');
    inp.type = 'file';
    inp.accept = '.json,application/json';
    inp.setAttribute('data-import-file', '1');
    inp.style.position = 'fixed';
    inp.style.left = '-9999px';
    var clean = function () { if (inp.parentNode) inp.parentNode.removeChild(inp); };
    inp.addEventListener('change', function () {
      var f = inp.files && inp.files[0];
      if (!f) { clean(); return; }
      var reader = new FileReader();
      reader.onerror = function () { UI.toast('파일을 읽지 못했어요', 'error'); clean(); };
      reader.onload = function () {
        var res = parseBackup(reader.result);
        if (!res.ok) { UI.toast(res.message, 'error'); clean(); return; }
        UI.confirm(res.question, '복원하기').then(function (ok) {
          clean();
          if (!ok) return;
          var out = (ctx.actions && ctx.actions.importRows) ? ctx.actions.importRows(res.rows) : null;
          if (!out || out.ok === false) { UI.toast('복원하지 못했어요', 'error'); return; }
          UI.toast('기록 ' + out.added + '건을 되살렸어요' +
            (out.skipped ? ' · 이미 있던 ' + out.skipped + '건은 그대로' : ''));
          if (ctx.refresh) ctx.refresh();
        });
      };
      reader.readAsText(f);
    });
    document.body.appendChild(inp);
    inp.click();
    /* 파일 창을 그냥 닫으면 change 가 오지 않으니 1분 뒤에는 정리합니다 */
    if (typeof setTimeout === 'function') setTimeout(clean, 60000);
    return inp;
  }

  function exportJson(ctx) {
    var rows = ctx.store.state.rows || [];
    var payload = JSON.stringify({ exportedAt: U.stamp(), columns: D.COLS, rows: rows }, null, 2);
    try {
      var blob = new Blob([payload], { type: 'application/json' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'badminton-' + U.ymd() + '.json';
      document.body.appendChild(a);
      a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
      UI.toast('JSON 파일을 내려받았어요');
    } catch (e) {
      UI.toast('내보내지 못했어요', 'error');
    }
  }

  BM.views.my = view;
  BM.views.my.playRewardAd = playRewardAd;   /* 매칭 화면의 하트 충전 시트도 같은 광고 흐름을 씁니다 */
  BM.views.my.decorateDraft = decorateDraft;   /* 테스트·점검용 (꾸미기 시트 초기값) */
  BM.views.my.decorateBody = decorateBody;     /* 테스트·점검용 (꾸미기 시트 본문) */
  BM.views.my.openConnectSheet = openConnectSheet;   /* 테스트·점검용 (시트 연결 기본값) */
  BM.views.my.dataPanel = dataPanel;                 /* 테스트·점검용 (v1.55: 일반 사용자 숨김/접힘) */
  BM.views.my.blockPanel = blockPanel;               /* 테스트·점검용 (v1.55: 차단한 사람 목록) */
  BM.views.my.connectDefaults = connectDefaults;     /* 테스트·점검용 (기본 채움 값) */
  BM.views.my.alarmPanel = alarmPanel;               /* 테스트·점검용 (알림·편지지 설정) */
  BM.views.my.alarmNow = alarmNow;                   /* 테스트·점검용 (지금 알림 한 줄 요약) */
  BM.views.my.alarmSummary = alarmSummary;           /* 테스트·점검용 (접힌 제목 요약) */
  BM.views.my.browserNotifyRow = browserNotifyRow;   /* 테스트·점검용 (브라우저 권한 한 줄) */
  BM.views.my.parseBackup = parseBackup;             /* 테스트·점검용 (JSON 복원 검증) */
  BM.views.my.prefRow = prefRow;                     /* 테스트·점검용 */
  BM.views.my.pushRow = pushRow;                     /* 테스트·점검용 (v1.57 푸시 알림 상태) */
  BM.views.my.sharePanel = sharePanel;               /* 테스트·점검용 (v1.57 인스타 공유 카드) */
  BM.views.my.heartCard = heartCard;                 /* 테스트·점검용 (하트 카드·보너스 줄) */
  BM.views.my.decoPreviewBody = decoPreviewBody;     /* 테스트·점검용 (꾸미기 미리보기 본문) */
  BM.views.my.openDecoPreviewSheet = openDecoPreviewSheet;   /* 테스트·점검용 */
  BM.views.my.streakBonusLine = streakBonusLine;     /* 테스트·점검용 (7일 연속 보너스 줄) */
  BM.views.my.dailyBoostLine = dailyBoostLine;       /* 테스트·점검용 (오늘의 하트 부스트 줄) */
  BM.views.my.streakLine = streakLine;
})(typeof globalThis !== 'undefined' ? globalThis : this);
