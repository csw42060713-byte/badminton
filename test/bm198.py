"""bm-v1.198.0 점검 공용 — 로그인(체험) · 시드 데이터 · 서버 띄우기

  다른 점검 스크립트가 import 해서 씁니다.
    from bm198 import serve, AUTH, SEED, boot
"""
import http.server
import os
import socketserver
import threading
from functools import partial

from playwright.sync_api import sync_playwright

ROOT = '/workspace/work/bm-check'
OUT = '/workspace/work/bm-check/downloads'
os.makedirs(OUT, exist_ok=True)

AUTH = r"""
(profile) => {
  localStorage.clear(); sessionStorage.clear();
  localStorage.setItem('bm_backend_v1', JSON.stringify('local'));
  localStorage.setItem('bm_auth_v1', JSON.stringify({ kind:'guest', guest:true, name:'조환비',
    at:new Date().toISOString(), onboardedAt:'2026-11-01 09:00:00', profile: profile }));
  localStorage.setItem('bm_seen_v1', JSON.stringify(true));
  return true;
}
"""

# 시드 — 내 프로필·기록 12건, 다른 선수 3명(매칭 카드), 받은/보낸 매칭 요청,
#        커뮤니티 글 6건(자유·경기 후기·체육관 후기·게스트 모집·번개) + 답글·하트,
#        승인된 코치 2명, 1:1 대화 1개(내가 마지막에 보낸 상태), 친구 1명
SEED = r"""
(opt) => {
  const BM = window.BM, D = BM.domain, U = BM.util;
  const sess = BM.auth.session();
  const meKey = BM.auth.meKeyFor(sess);
  const rowsKey = BM.auth.rowsKeyFor(sess);
  const now = new Date();
  const p2 = n => String(n).padStart(2, '0');
  const ymd = off => { const d = new Date(now.getTime() + off * 86400000);
    return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()); };
  const stamp = (off, h, m) => ymd(off) + ' ' + p2(h) + ':' + p2(m || 0) + ':00';
  let seq = 0;
  const id = p => p + '_' + (++seq);
  const rows = [];
  const push = o => { rows.push(D.toRow(o)); return rows[rows.length - 1]; };

  /* ---- 나 ---- */
  push({ type: '프로필', id: 'pf_me_198', nick: '조환비', userKey: meKey, level: 'C조',
    discipline: '복식', region: '경기', club: '나래울', bio: '주 3회 나래울에서 칩니다',
    createdAt: stamp(-40, 9, 0), date: ymd(0),
    theme: { theme: 'th_def', avatar: '🏸', style: '올라운드' } });

  const doneSets = [['풋워크', '드라이브'], ['풋워크', '스매시', '코어'], ['드라이브'], ['풋워크', '게임']];
  const weakSets = [['헤어핀'], ['풋워크', '드롭'], ['리시브'], ['헤어핀', '풋워크']];
  for (let i = 1; i <= 12; i++) {
    const games = i % 3 === 0 ? [{ a: 21, b: 17 }, { a: 19, b: 21 }, { a: 21, b: 15 }]
      : (i % 3 === 1 ? [{ a: 21, b: 12 }] : [{ a: 16, b: 21 }, { a: 21, b: 18 }]);
    push({ type: '기록', id: id('rec'), createdAt: stamp(-i, 19, 10), date: ymd(-i),
      userKey: meKey, nick: '조환비', cond: 4 + (i % 5), intensity: 3 + (i % 6),
      minutes: 50 + (i % 4) * 15, done: doneSets[i % 4], weakness: weakSets[i % 4],
      pain: i === 4 ? ['무릎'] : [], games: games,
      note: i === 2 ? '복귀가 늦어요' : '' });
  }

  /* ---- 다른 선수 3명 ---- */
  const others = [
    { k: 'u_han198', nick: '한결', level: 'B조', disc: '복식', region: '서울',
      club: '강남 셔틀콕', gender: '남성', avail: '평일 저녁', style: '공격형',
      exp: '2~5년', bio: '주 4회 · 드라이브 위주로 칩니다' },
    { k: 'u_doy198', nick: '도윤', level: 'C조', disc: '단식', region: '경기',
      club: '나래울', gender: '남성', avail: '주말', style: '올라운드',
      exp: '1~2년', bio: '단식 위주, 주말 오전 환영' },
    { k: 'u_yer198', nick: '예린', level: 'D조', disc: '혼합복식', region: '인천',
      club: '송도 클럽', gender: '여성', avail: '무관', style: '네트 앞',
      exp: '1년 미만', bio: '이제 시작했어요' }
  ];
  others.forEach((o, i) => {
    push({ type: '프로필', id: id('pf'), nick: o.nick, userKey: o.k, level: o.level,
      discipline: o.disc, region: o.region, club: o.club, createdAt: stamp(-30 + i, 9, 0),
      theme: { theme: 'th_def', avatar: ['🏸', '🪶', '🎯'][i] } });
    push({ type: '매칭프로필', id: id('mp'), nick: o.nick, userKey: o.k,
      createdAt: stamp(-6 + i, 10, 0),
      payload: { level: o.level, discipline: o.disc, region: o.region, club: o.club,
        gender: o.gender, availability: o.avail, style: o.style, experience: o.exp,
        bio: o.bio, lastActiveAt: U.stamp() } });
  });

  /* ---- 매칭 요청 (받은 1 · 보낸 1) ---- */
  push({ type: '매칭신청', id: id('req_in'), userKey: 'u_han198', nick: '한결', target: meKey,
    status: '대기', createdAt: stamp(-1, 20, 0), payload: { note: '토요일 오전 같이 치실 분?' } });
  push({ type: '매칭신청', id: id('req_out'), userKey: meKey, nick: '조환비', target: 'u_doy198',
    status: '대기', createdAt: stamp(-1, 21, 0),
    payload: { note: '평일 저녁 가능해요', heartCost: 2, payOn: 'accept' } });

  /* ---- 커뮤니티 글 6건 ---- */
  const posts = [
    { k: 'u_han198', nick: '한결', topic: '자유', at: stamp(-1, 8, 30),
      text: '어제 클럽 대항전에서 3승 1패 했어요. 마지막 게임은 21:19로 아슬아슬하게 이겼습니다.' },
    { k: 'u_doy198', nick: '도윤', topic: '경기 후기', at: stamp(-2, 21, 0),
      text: '단식 결승 다녀왔어요. 풋워크가 무너져서 2세트를 내줬지만 다음엔 꼭 복수합니다.' },
    { k: 'u_yer198', nick: '예린', topic: '체육관 후기', at: stamp(-2, 18, 10),
      text: '처음 가 본 곳인데 바닥이 미끄럽지 않고 조명도 좋았어요.',
      gym: { name: '나래울 배드민턴장', floor: '좋아요', light: '좋아요', parking: '보통', shower: '좋아요' } },
    { k: meKey, nick: '조환비', topic: '자유', at: stamp(-3, 19, 40),
      text: '헤어핀 연습 3주째. 이제 네트 앞에서 손목이 덜 굳어요.' },
    { k: 'u_han198', nick: '한결', topic: '게스트 모집', at: stamp(-1, 12, 0),
      text: '토요일 오전 같이 치실 분 두 분 모십니다.',
      meet: { when: ymd(3) + ' 09:00', place: '나래울 배드민턴장', cap: 2, fee: '5,000원', level: 'C조' } },
    { k: 'u_doy198', nick: '도윤', topic: '번개 모임', at: stamp(0, 9, 0),
      text: '오늘 20시 · 나래울 배드민턴장 · 한 게임 하실 분?' }
  ];
  posts.forEach(p => {
    const o = { type: '소셜', id: id('post'), nick: p.nick, userKey: p.k, createdAt: p.at,
      date: p.at.slice(0, 10), text: p.text, plan: { topic: p.topic } };
    if (p.meet) o.plan.meet = p.meet;
    if (p.gym) o.plan.gym = p.gym;
    push(o);
  });
  const postIds = rows.filter(r => r[1] === '소셜').map(r => r[0]);
  /* 답글 · 하트 */
  push({ type: '답글', id: id('rep'), nick: '도윤', userKey: 'u_doy198',
    target: postIds[0], text: '축하합니다! 다음에 같이 붙어 봐요.', createdAt: stamp(-1, 9, 0) });
  push({ type: '답글', id: id('rep'), nick: '예린', userKey: 'u_yer198',
    target: postIds[0], text: '드라이브 진짜 강하시더라고요.', createdAt: stamp(-1, 9, 30) });
  ['u_doy198', 'u_yer198', meKey].forEach((k, i) => {
    push({ type: '하트', id: id('like'), userKey: k, target: postIds[0],
      createdAt: stamp(-1, 9 + i, 0) });
  });

  /* ---- 승인된 코치 2명 ---- */
  push({ type: '멘토신청', id: id('mentor'), nick: '정훈 코치', userKey: 'u_coach198',
    status: '승인', createdAt: stamp(-25, 10, 0),
    payload: { status: '승인', type: '체육관 코치', affiliation: '나래울 배드민턴장',
      experience: '지도 8년 · 전국 대회 출전 12회', awards: '시·도 대회 단식 3위',
      intro: '풋워크와 네트 앞 기술을 한 달 단위로 잡아 드려요.',
      level: 'A조', discipline: '복식', region: '경기', gender: '남성' } });
  push({ type: '멘토신청', id: id('mentor'), nick: '서하 코치', userKey: 'u_coach198b',
    status: '승인', createdAt: stamp(-18, 11, 0),
    payload: { status: '승인', type: '개인 멘토', affiliation: '송도 클럽',
      experience: '지도 4년', awards: '대학 리그 준우승',
      intro: '초보 탈출 루틴과 스트링 장력까지 같이 봐 드려요.',
      level: 'B조', discipline: '혼합복식', region: '인천', gender: '여성' } });

  /* ---- 1:1 대화 (한결) — 마지막은 내가 보낸 상태 ---- */
  const room = 'room198han';
  push({ type: '매칭채팅', id: id('chat'), nick: '한결', userKey: 'u_han198', target: meKey,
    team: room, text: '안녕하세요! 토요일 오전 괜찮으세요?', createdAt: stamp(-1, 20, 5) });
  push({ type: '매칭채팅', id: id('chat'), nick: '조환비', userKey: meKey, target: 'u_han198',
    team: room, text: '네 좋아요. 9시에 나래울에서 볼까요?', createdAt: stamp(-1, 20, 12) });
  push({ type: '매칭채팅', id: id('chat'), nick: '한결', userKey: 'u_han198', target: meKey,
    team: room, text: '좋습니다. 라켓 챙겨 갈게요.', createdAt: stamp(-1, 20, 20) });
  /* 친구 (도윤) — 대화 가능 */
  push({ type: '친구수락', id: id('fr'), userKey: meKey, target: 'u_doy198',
    createdAt: stamp(-5, 10, 0) });

  localStorage.setItem(rowsKey, JSON.stringify(rows));
  return { meKey: meKey, rowsKey: rowsKey, n: rows.length, postIds: postIds };
}
"""


def serve(port=8998):
    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a, **k):
            pass

    socketserver.TCPServer.allow_reuse_address = True
    httpd = socketserver.TCPServer(('127.0.0.1', port), partial(Quiet, directory=ROOT))
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd


BLOCK = ('supabase.co', 'jsdelivr', 'tile.openstreetmap', 'fonts.g', 'google-analytics',
         'googletag', 'pagead2', 'doubleclick', 'accounts.google.com', 'gstatic.com')


def boot(pg, base, tag='198', profile=None):
    profile = profile or {'nick': '조환비', 'level': 'C조', 'discipline': '복식',
                          'region': '경기', 'club': '나래울',
                          'onboardedAt': '2026-11-01 09:00:00'}
    pg.goto(base + '?nocache=' + tag, wait_until='load')
    pg.evaluate(AUTH, profile)
    pg.reload(wait_until='load')
    pg.wait_for_function('() => window.BM && BM.app && BM.app.ctx', timeout=25000)
    pg.wait_for_timeout(500)
    info = pg.evaluate(SEED)
    pg.reload(wait_until='load')
    pg.wait_for_function('() => window.BM && BM.app && BM.app.ctx', timeout=25000)
    pg.wait_for_timeout(1200)
    return info


OVERFLOW = r"""
(sel) => {
  const de = document.documentElement;
  const scrolls = (el) => {
    let p = el.parentElement;
    while (p && p !== document.body) {
      const s = getComputedStyle(p);
      if (/(auto|scroll)/.test(s.overflowX)) return true;
      p = p.parentElement;
    }
    return false;
  };
  const over = Array.from(document.querySelectorAll(sel || 'main *'))
    .filter(el => { const r = el.getBoundingClientRect();
      return r.width > 0 && (r.right > window.innerWidth + 1 || r.left < -1) && !scrolls(el); })
    .slice(0, 6).map(el => (el.className || el.tagName) + ':' + Math.round(el.getBoundingClientRect().right));
  return { scrollW: de.scrollWidth, clientW: de.clientWidth, innerW: window.innerWidth, over: over };
}
"""

OVERLAP = r"""
(sel) => {
  const fixed = (el) => {
    let p = el;
    while (p && p !== document.body) {
      const s = getComputedStyle(p);
      if (s.position === 'fixed' || s.position === 'sticky') return true;
      p = p.parentElement;
    }
    return false;
  };
  const hiddenFold = (el) => {
    const d = el.closest('details');
    if (d && !d.open && !el.closest('summary')) return true;
    let p = el;
    while (p && p !== document.body) {
      if (getComputedStyle(p).contentVisibility === 'hidden') return true;
      p = p.parentElement;
    }
    return !!el.closest('[hidden]');
  };
  const vis = (el) => {
    if (el.closest('#tabbar') || fixed(el) || hiddenFold(el)) return null;
    const r = el.getBoundingClientRect();
    if (r.width < 4 || r.height < 4) return null;
    const s = getComputedStyle(el);
    if (s.visibility === 'hidden' || s.display === 'none' || Number(s.opacity) === 0) return null;
    if (r.bottom < 0 || r.top > window.innerHeight * 3) return null;
    return r;
  };
  const els = Array.from(document.querySelectorAll(sel || 'button, a, input, summary'))
    .map(el => ({ el, r: vis(el) })).filter(x => x.r);
  const hits = [];
  for (let i = 0; i < els.length; i++) {
    for (let j = i + 1; j < els.length; j++) {
      const a = els[i].r, b = els[j].r;
      if (els[i].el.contains(els[j].el) || els[j].el.contains(els[i].el)) continue;
      const w = Math.min(a.right, b.right) - Math.max(a.left, b.left);
      const h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
      if (w > 4 && h > 4) {
        const t = (el) => (el.getAttribute('data-act') || el.getAttribute('data-charge') ||
          el.getAttribute('data-tab') || el.getAttribute('data-x') || el.textContent || '')
          .trim().slice(0, 18);
        hits.push(t(els[i].el) + ' × ' + t(els[j].el));
      }
    }
  }
  return hits.slice(0, 6);
}
"""
