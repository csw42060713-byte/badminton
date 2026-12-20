/* ============================================================
 * tabhash.js — URL 해시(#/탭) ↔ 탭 상태 양방향 동기화 (bm-v1.204.0 · Day 31)
 *
 *  ① 탭 이름의 허용 목록은 실제 하단 탭 5개 로그(log)·매칭(matching)·커뮤니티(community)·
 *     코치(coach)·MY(my) 뿐입니다. 줄여 쓴 주소(#/match·#/logs·#/board·#/me)는 정식 이름으로 풀어 줍니다.
 *     (#/chat/<방> 은 푸시 알림 전용 경로 — matching 탭 + 대화방으로 열립니다.)
 *  ② 새로고침·직접 접속 때 location.hash 만 읽어도 그 탭이 열리게, 탭 전환 때 history.replaceState 로
 *     주소를 '#/탭' 으로 맞춥니다(뒤로 가기 기록을 새로 쌓지 않음).
 *  ③ 안전 가드
 *     · auth.js OAuth 콜백 해시(#access_token=… / #error=… / #refresh_token=… 등)는
 *       절대 탭으로 오해하지 않고, replaceState 로 덮어쓰지도 않습니다.
 *     · ui.js 겹침 화면 뒤로 가기 기록(history.state.bmOverlay)이 있는 동안에는
 *       history.state 를 첫 인자로 그대로 넘겨 기록을 지우지 않습니다(뒤로 가기 한 번에 시트가 닫히게).
 *  ④ DOM·history 가 없는 환경(Node 테스트)에서는 조용히 false 를 돌려줍니다(화면이 멈추지 않음).
 * ============================================================ */
(function (root) {
  'use strict';
  var BM = root.BM = root.BM || {};

  /* 실제 하단 탭 5개 — app.js TABS 와 같은 허용 목록 */
  var TABS = ['log', 'matching', 'community', 'coach', 'my'];
  /* 자주 줄여 쓴 주소 — app.js TAB_ALIAS 와 같은 규칙 */
  var ALIAS = { match: 'matching', matches: 'matching', logs: 'log', board: 'community', me: 'my' };
  /* OAuth 콜백 해시에서만 나오는 열쇠 — 탭 이름과 절대 섞지 않습니다 */
  var OAUTH_RE = /(?:^|[#&?\/])(?:access_token|refresh_token|error|error_description|error_code|token_type|expires_in|provider_token|type)=/;

  function clean(hash) {
    return String(hash == null ? '' : hash).trim();
  }

  /* OAuth 콜백 해시인지 — '#access_token=…' 처럼 '#' 바로 뒤(또는 '#/' 뒤)에 key=value 가 오는 모양 */
  function isOAuthHash(hash) {
    var h = clean(hash);
    if (!h) return false;
    if (h.charAt(0) === '#') h = h.slice(1);
    if (!h) return false;
    return OAUTH_RE.test(h);
  }

  function isTab(tab) {
    return TABS.indexOf(String(tab == null ? '' : tab)) >= 0;
  }

  /* 줄여 쓴 주소 풀기 — '#/match' 의 'match' → 'matching'. 탭 목록에 없으면 '' */
  function tabOfRaw(raw) {
    var s = String(raw == null ? '' : raw).trim().toLowerCase();
    if (!s) return '';
    var id = ALIAS[s] || s;
    return TABS.indexOf(id) >= 0 ? id : '';
  }

  /* app.js tabAlias 와 같은 규칙의 함수 (허용 목록 밖은 그대로 돌려줍니다) */
  function aliasOf(raw) {
    var s = String(raw == null ? '' : raw).trim().toLowerCase();
    return ALIAS[s] || s;
  }

  /* 해시 하나를 해석 — 탭 · 줄여 쓴 주소 여부 · 푸시 채팅방 · OAuth 콜백 여부 */
  function parse(hash) {
    var out = { tab: '', alias: false, raw: '', chat: false, room: '', oauth: false };
    var h = clean(hash);
    if (!h) return out;
    if (isOAuthHash(h)) { out.oauth = true; return out; }
    if (h.indexOf('#/') !== 0) return out;
    var raw = h.slice(2).split('?')[0];
    out.raw = raw;
    if (!raw) return out;
    var roomHit = /^chat\/([A-Za-z0-9_-]{1,40})$/.exec(raw);
    if (roomHit) { out.chat = true; out.room = roomHit[1]; out.tab = 'matching'; return out; }
    if (String(raw).toLowerCase() === 'chat') { out.chat = true; out.tab = 'matching'; return out; }
    var id = tabOfRaw(raw);
    if (id) { out.tab = id; out.alias = (id !== String(raw).trim().toLowerCase()); }
    return out;
  }

  function tabOf(hash) { return parse(hash).tab; }
  function hashOf(tab) { return isTab(tab) ? '#/' + tab : ''; }

  /* 겹침 화면 뒤로 가기 기록 — 있으면 그대로 넘겨 preserve, 없으면 null */
  function stateOf(win) {
    try {
      var s = win && win.history ? win.history.state : null;
      return (s && s.bmOverlay) ? s : null;
    } catch (e) { return null; }
  }

  /* 탭 → 주소창 '#/탭' 동기화 (replaceState). 겹침 기록(bmOverlay)·OAuth 해시는 보존/차단 */
  function sync(tab, win) {
    if (!isTab(tab)) return false;
    var w = win || (typeof window !== 'undefined' ? window : null);
    if (!w || !w.location || !w.history || typeof w.history.replaceState !== 'function') return false;
    var cur = clean(w.location.hash);
    if (isOAuthHash(cur)) return false;         /* OAuth 콜백 해시는 절대 덮어쓰지 않는다 */
    var want = '#/' + tab;
    if (cur === want) return false;             /* 이미 맞으면 기록을 다시 쓰지 않는다 */
    try {
      w.history.replaceState(stateOf(w), '', want);
      return true;
    } catch (e) { return false; }
  }

  BM.tabHash = {
    TABS: TABS, ALIAS: ALIAS, OAUTH_RE: OAUTH_RE,
    isTab: isTab, isOAuthHash: isOAuthHash,
    aliasOf: aliasOf, tabOfRaw: tabOfRaw,
    parse: parse, tabOf: tabOf, hashOf: hashOf,
    stateOf: stateOf, sync: sync
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
