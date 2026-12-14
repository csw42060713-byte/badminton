/* ============================================================
 * sharevideo.js — 🎬 인스타 라켓 버스트 영상 (bm-v1.152.0 → bm-v1.168.0)
 *
 *  승우 님 요청
 *   · "인스타 올리는거 내 라켓이 터지면서 오늘 운동이 나오게 영상 느낌으로 구현하자"
 *   · "라켓 셔틀을. 정중앙에 치면서 하던가 지금 디자인 그대로"
 *   · "셔틀이 박히게"
 *   · bm-v1.168.0 "인스타 공유도 라켓이 치는게 내 라켓 그대로 공치는 모션 그대로
 *     가져오면 되는데 저게 뭐야" → 그리는 라켓(2D) 대신 **쇼룸의 진짜 3D 라켓**이
 *     실제 스매시 모션(백스윙 → 채찍 → 정타 → 효과 폭발)으로 셔틀을 칩니다.
 *
 *  연출 (9:16 세로 · 4.0초 · 소리 없음 — 인스타 스토리/릴스에 그대로)
 *   ① 차징 & 회전 (0.00~0.58s)
 *       공유 카드와 같은 어두운 코트 배경 위에서 내 커스텀 라켓(프레임·거트·그립·스텐실·참·
 *       임팩트 색 그대로)이 정중앙의 셔틀콕 둘레를 돌고, 에너지 링이 안쪽으로 모입니다.
 *   ② 스윙 (0.58~0.90s)
 *       라켓이 채찍처럼 내려와 스트링 스위트스팟이 정중앙 셔틀에 닿습니다.
 *   ③ 임팩트 & 박힘 (0.90~1.00s)
 *       셔틀이 튕겨 나가지 않고 스트링에 꽉 박힌 채 납작하게 눌리고, 그 한 장이
 *       히트스톱(정지 프레임)으로 멈춥니다 — 흰 섬광 + 화면 흔들림 + 진동.
 *   ④ 버스트 (1.00~1.45s)
 *       내 라켓 파츠 색(프레임·거트·그립·이펙트)의 충격파·파편·불티·깃이 사방으로 팡!
 *   ⑤ 오늘 운동 카드 (1.45~1.98s)
 *       폭발 잔광 속에서 '지금 공유 카드 그대로' — sharecard.draw 를 9:16 으로 그린 한 장이
 *       살짝 확대되며 정착합니다. 카드 배경도 같은 사진이라 장면이 끊기지 않습니다.
 *   ⑥ SHUTTLIX 배지 (2.30s~)
 *       카드 위에 작은 배지 하나만 톡 튀어나오고, 마지막까지 은은하게 맥동합니다.
 *
 *  저장 · 공유
 *   · canvas.captureStream(30) + MediaRecorder 로 실제 영상 파일을 녹화합니다.
 *   · 코덱 — video/mp4 계열 → video/webm;codecs=vp9 → video/webm 순으로 지원 여부를
 *     먼저 확인하고, MediaRecorder·captureStream 이 없는 브라우저에서는 안내 토스트와
 *     함께 정착 프레임을 PNG 로 저장합니다(기존 saveOrShare 그대로).
 *   · navigator.share({files}) 우선, 없으면 파일 다운로드.
 *   · 녹화 중에는 버튼을 disabled 로 잠그고 '영상 만드는 중… NN%' 로 진행을 보여 줍니다
 *     (Day 12 중복 실행 방지 · Day 18 상태 안내).
 *
 *  기존 정적 공유 카드는 건드리지 않습니다 — sharecard.js 는 이 모듈의 패널을
 *  '🎬 버스트 영상'을 눌렀을 때만 끼워 넣고, 카드 그림은 sharecard.draw 를 그대로 씁니다.
 * ============================================================ */
(function (root) {
  'use strict';
  var BM = root.BM = root.BM || {};

  var W = 1080, H = 1920;              /* 인스타 스토리·릴스 9:16 */
  var DUR = 4.0;                       /* 전체 길이(초) */
  var FPS = 30;                        /* captureStream 프레임 */
  var TAU = Math.PI * 2;
  var FONT = '"Pretendard","Noto Sans KR","Noto Sans CJK KR","Apple SD Gothic Neo",Roboto,"Malgun Gothic",system-ui,sans-serif';
  var MONO = '"SF Mono","JetBrains Mono","Roboto Mono",ui-monospace,SFMono-Regular,Menlo,monospace';
  var LIME = '#c6f24e', GOLD = '#f2c14e', INK = '#f7ffdf';

  /* 연출 시각표(초) — 테스트가 이 값을 그대로 검증합니다 */
  var T = {
    charge0: 0.00,
    swing0: 0.58,     /* 스윙 시작 */
    hit: 0.90,        /* 셔틀을 때리는 순간 */
    stick: 0.10,      /* 히트스톱(박힘) 길이 */
    burst1: 1.45,     /* 폭발 끝 = 카드 시작 */
    card1: 1.98,      /* 카드 정착 */
    badge0: 2.30,     /* 배지 팝 */
    badge1: 2.66,
    sweep0: 3.05,     /* 마무리 빛 훑기 */
    end: 4.00
  };

  /* ---------- 작은 수학 도우미 ---------- */
  function clamp01(v) { return v < 0 ? 0 : (v > 1 ? 1 : v); }
  function clampN(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
  function lerp(a, b, p) { return a + (b - a) * p; }
  function easeOut(p) { var q = 1 - clamp01(p); return 1 - q * q * q; }
  function easeIn(p) { var q = clamp01(p); return q * q * q; }
  function easeInOut(p) { var q = clamp01(p); return q < 0.5 ? 4 * q * q * q : 1 - Math.pow(-2 * q + 2, 3) / 2; }
  /* 톡 튀어나오는 팝(조금 넘쳤다가 자리로) */
  function popOf(p) {
    var q = clamp01(p);
    return 1 + 0.18 * Math.sin(Math.PI * Math.min(1, q * 1.25)) * (1 - q);
  }
  function hexRgb(hex) {
    var h = String(hex || '').trim().replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    if (!/^[0-9a-fA-F]{6}$/.test(h)) return [198, 242, 78];
    var n = parseInt(h, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function rgba(hex, a) {
    var c = hexRgb(hex);
    return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')';
  }
  /* 어두운 파츠 색(카본·차콜)도 폭발에서 보이게 밝기를 끌어올립니다 */
  function liven(hex) {
    var c = hexRgb(hex);
    var lum = (0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]) / 255;
    if (lum >= 0.42) return 'rgb(' + c[0] + ',' + c[1] + ',' + c[2] + ')';
    var k = 0.42 + (0.42 - lum) * 1.15;
    function up(v) { return Math.round(v + (255 - v) * k); }
    return 'rgb(' + up(c[0]) + ',' + up(c[1]) + ',' + up(c[2]) + ')';
  }
  function roundRect(g, x, y, w, h, r) {
    var rr = Math.min(r, w / 2, h / 2);
    g.beginPath();
    g.moveTo(x + rr, y);
    g.lineTo(x + w - rr, y);
    if (g.arcTo) {
      g.arcTo(x + w, y, x + w, y + rr, rr);
      g.lineTo(x + w, y + h - rr);
      g.arcTo(x + w, y + h, x + w - rr, y + h, rr);
      g.lineTo(x + rr, y + h);
      g.arcTo(x, y + h, x, y + h - rr, rr);
      g.lineTo(x, y + rr);
      g.arcTo(x, y, x + rr, y, rr);
    } else {
      g.lineTo(x + w, y); g.lineTo(x + w, y + h); g.lineTo(x, y + h);
    }
    g.closePath();
  }
  function font(size, weight, family) {
    return String(weight || 500) + ' ' + Math.round(size) + 'px ' + (family || FONT);
  }
  function tracking(g, px) { try { g.letterSpacing = Math.round(px * 100) / 100 + 'px'; } catch (e) { /* 무시 */ } }
  function fitText(g, text, maxW, size, weight, family, min) {
    var s = size, t = String(text == null ? '' : text);
    g.font = font(s, weight, family);
    while (s > (min || 14) && g.measureText(t).width > maxW) {
      s -= Math.max(1, Math.round(s * 0.05));
      g.font = font(s, weight, family);
    }
    return { text: t, size: s };
  }
  /* 씨앗으로만 만드는 난수 — 같은 순간이면 늘 같은 그림(녹화가 흔들리지 않게) */
  function rand(seed) {
    var x = Math.sin(seed * 12.9898) * 43758.5453;
    return x - Math.floor(x);
  }

  /* ---------- 연출 단계 (테스트·화면이 함께 보는 시각표) ---------- */
  function stageOf(t) {
    var m = clampN(Number(t) || 0, 0, T.end);
    if (m < T.swing0) return { id: 'charge', p: clamp01((m - T.charge0) / (T.swing0 - T.charge0)) };
    if (m < T.hit) return { id: 'swing', p: clamp01((m - T.swing0) / (T.hit - T.swing0)) };
    if (m < T.hit + T.stick) return { id: 'impact', p: clamp01((m - T.hit) / T.stick) };
    if (m < T.burst1) return { id: 'burst', p: clamp01((m - T.hit - T.stick) / (T.burst1 - T.hit - T.stick)) };
    return { id: 'card', p: clamp01((m - T.burst1) / (T.end - T.burst1)) };
  }

  /* 셔틀이 스트링에 박히며 눌리는 정도(1 → 0.34) — 히트스톱 동안 한 장으로 멈춥니다 */
  function shuttleSquash(t) {
    var m = Number(t) || 0;
    if (m < T.hit) return 1;
    if (m < T.hit + T.stick) return lerp(1, 0.34, easeOut((m - T.hit) / T.stick));
    /* 박혀 있던 깃은 폭발과 함께 0.12초 만에 다시 펴지며 흩어집니다 */
    var q = clamp01((m - T.hit - T.stick) / 0.12);
    return lerp(0.34, 1.7, easeOut(q));
  }

  /* 화면 흔들림(px) — 맞는 순간 가장 크고 0.3초에 걸쳐 잦아듭니다 */
  function shakeAt(t) {
    var m = Number(t) || 0;
    var el = m - T.hit;
    if (el < 0 || el > 0.30) return 0;
    return 26 * Math.pow(1 - el / 0.30, 1.8);
  }

  /* 카드 등장 진행(0~1) — 살짝 확대된 카드가 제자리로 */
  function cardReveal(t) {
    return clamp01(((Number(t) || 0) - T.burst1) / (T.card1 - T.burst1));
  }
  /* SHUTTLIX 배지 팝(0~1) */
  function badgePop(t) {
    return clamp01(((Number(t) || 0) - T.badge0) / (T.badge1 - T.badge0));
  }

  /* ---------- 모델 — 카드 스펙(sharecard spec)에서 영상에 필요한 값만 ---------- */
  function partColors(custom) {
    var RC = BM.racketcustom;
    if (!RC || typeof RC.colorOf !== 'function') return [LIME, GOLD];
    var c = custom || {};
    var out = [];
    ['frame', 'string', 'grip'].forEach(function (slot) {
      var col = '';
      try { col = RC.colorOf(slot, c[slot]); } catch (e) { col = ''; }
      if (col && col !== 'transparent' && col !== 'none') out.push(liven(col));
    });
    return out.length ? out : [LIME, GOLD];
  }

  function buildModel(spec) {
    var s = spec || {};
    var tag = s.racketTag || null;
    var colors = partColors(s.racket);
    var focus = '';
    var items = s.smashItems || [];
    for (var i = items.length - 1; i >= 0; i--) {
      if (items[i] && items[i].k === '오늘 집중') { focus = items[i].v; break; }
    }
    return {
      mode: s.mode === 'comp' ? 'comp' : 'today',
      accent: (tag && tag.accent) || LIME,
      accent2: (tag && tag.accent2) || GOLD,
      colors: colors,
      racket: s.racket || null,
      racketLevel: s.racketLevel || 'ok',
      racketTag: tag,
      phrase: s.phrase || '셔틀릭스',
      phrases: s.phrases || null,
      smashItems: s.smashItems || [],
      spec: s,
      big: s.big || null,
      stats: s.stats || [],
      date: s.date || s.top || '',
      gym: s.gymName || '',
      minutes: s.minutes || 0,
      cond: s.condText || '',
      record: s.recordText || '',
      focus: focus || s.doneText || '',
      friendCode: s.showCode === false ? '' : (s.friendCode || ''),
      bgId: s.bg || 'nightcourt',
      card: null
    };
  }

  /* 공유 카드와 같은 기본 배경 사진 — 영상과 마지막 카드가 같은 배경이라 장면이 끊기지 않습니다 */
  function bgImage(model) {
    if (!model || !BM.sharecard || typeof BM.sharecard.bgImageOf !== 'function') return null;
    var img = null;
    try { img = BM.sharecard.bgImageOf(model.bgId); } catch (e) { img = null; }
    if (!img && model.bgId !== 'nightcourt') {
      try { img = BM.sharecard.bgImageOf('nightcourt'); } catch (e2) { img = null; }
    }
    return img || null;
  }

  /* ---------- 배경 — 공유 카드와 같은 어두운 코트 ---------- */
  function paintPaintedCourt(g, w, h) {
    var bg = g.createLinearGradient(0, 0, w * 0.32, h);
    bg.addColorStop(0, '#0e1a14');
    bg.addColorStop(0.46, '#081009');
    bg.addColorStop(1, '#03060a');
    g.fillStyle = bg;
    g.fillRect(-90, -90, w + 180, h + 180);

    /* 코트 라인 — 소실점 하나로 모이는 결 (사진이 아직 없을 때의 대체 그림) */
    var vx = w * 0.5, vy = h * 0.34;
    g.save();
    g.strokeStyle = 'rgba(198,242,78,0.07)';
    g.lineWidth = 2;
    for (var i = 0; i < 7; i++) {
      g.beginPath();
      g.moveTo(vx, vy);
      g.lineTo(w * (-0.35 + i * 0.28), h + 120);
      g.stroke();
    }
    for (var k = 0; k < 4; k++) {
      var half = w * (0.24 + k * 0.20);
      g.beginPath();
      g.moveTo(vx - half, h * (0.52 + k * 0.16));
      g.lineTo(vx + half, h * (0.52 + k * 0.16));
      g.stroke();
    }
    g.restore();
  }

  /* 공유 카드 배경 사진을 '살짝 흐리고 어둡게' 구워 둔 한 장.
   *  매 프레임 blur 를 다시 걸면 폰·헤드리스 모두 느려지므로 처음 한 번만 만듭니다. */
  function bgLayer(model) {
    if (!model) return null;
    if (model._bgLayer) return model._bgLayer;
    if (typeof document === 'undefined' || !document.createElement) return null;
    var img = bgImage(model);
    if (!img) return null;
    var cv = null;
    try {
      cv = document.createElement('canvas');
      cv.width = W;
      cv.height = H;
    } catch (e) { return null; }
    var g2 = cv.getContext('2d');
    if (!g2) return null;
    var iw = img.width, ih = img.height;
    var base = Math.max(W / iw, H / ih) * 1.08;
    var dw = iw * base, dh = ih * base;
    try { g2.filter = 'blur(9px) saturate(0.92) brightness(0.66)'; } catch (e2) { /* 필터 미지원 */ }
    g2.drawImage(img, (W - dw) / 2, (H - dh) / 2 - H * 0.02, dw, dh);
    try { g2.filter = 'none'; } catch (e3) { /* 무시 */ }
    var dim = g2.createLinearGradient(0, 0, 0, H);
    dim.addColorStop(0, 'rgba(3,7,5,0.62)');
    dim.addColorStop(0.34, 'rgba(3,7,5,0.42)');
    dim.addColorStop(0.72, 'rgba(3,7,5,0.40)');
    dim.addColorStop(1, 'rgba(2,5,4,0.64)');
    g2.fillStyle = dim;
    g2.fillRect(0, 0, W, H);
    model._bgLayer = cv;
    return cv;
  }

  function paintBackdrop(g, w, h, t, model, phase) {
    var layer = bgLayer(model);
    if (layer && g.drawImage) {
      /* 미리 구워 둔 배경 한 장 — 매 프레임 blur 를 다시 걸지 않아 폰에서도 부드럽습니다 */
      var lz = 1.02 + 0.05 * clamp01(t / T.hit);
      var lw = w * lz, lh = h * lz;
      g.drawImage(layer, (w - lw) / 2, (h - lh) / 2 - h * 0.02, lw, lh);
    } else if (bgImage(model) && g.drawImage) {
      var img = bgImage(model);
      /* 사진 — 아주 천천히 밀고 들어오는 카메라. 살짝 흐리게 깔아
       *  앞에서 도는 내 라켓(2D 그림)이 배경과 한 덩어리로 보이지 않게 합니다. */
      var zoom = 1.06 + 0.05 * clamp01(t / T.hit);
      var iw = img.width, ih = img.height;
      var base = Math.max(w / iw, h / ih) * zoom;
      var dw = iw * base, dh = ih * base;
      g.save();
      var canFilter = false;
      try { canFilter = (typeof g.filter === 'string'); g.filter = 'blur(9px) saturate(0.92) brightness(0.66)'; } catch (e) { canFilter = false; }
      g.drawImage(img, (w - dw) / 2, (h - dh) / 2 - h * 0.02, dw, dh);
      if (canFilter) { try { g.filter = 'none'; } catch (e2) { /* 무시 */ } }
      g.restore();
      /* 어둡게 — 위·아래로 더 눌러 글씨와 연출이 살게 */
      var dim = g.createLinearGradient(0, 0, 0, h);
      dim.addColorStop(0, 'rgba(3,7,5,0.62)');
      dim.addColorStop(0.34, 'rgba(3,7,5,0.42)');
      dim.addColorStop(0.72, 'rgba(3,7,5,0.40)');
      dim.addColorStop(1, 'rgba(2,5,4,0.64)');
      g.fillStyle = dim;
      g.fillRect(0, 0, w, h);
    } else {
      paintPaintedCourt(g, w, h);
    }

    /* 가운데 스포트라이트 — 연출이 사는 자리 */
    var gl = g.createRadialGradient(w / 2, h * 0.44, 40, w / 2, h * 0.44, w * 0.92);
    gl.addColorStop(0, 'rgba(198,242,78,0.16)');
    gl.addColorStop(0.42, 'rgba(198,242,78,0.05)');
    gl.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gl;
    g.fillRect(-90, -90, w + 180, h + 180);

    /* 바깥 비네트 — 시선을 가운데로 */
    var vg = g.createRadialGradient(w / 2, h * 0.46, h * 0.26, w / 2, h * 0.46, h * 0.86);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(0,0,0,0.66)');
    g.fillStyle = vg;
    g.fillRect(-90, -90, w + 180, h + 180);

    /* 버스트 직전·직후에는 배경을 한 겹 더 눌러 파편이 도드라지게 */
    if (phase === 'burst' || phase === 'impact') {
      g.fillStyle = 'rgba(2,4,3,0.28)';
      g.fillRect(0, 0, w, h);
    }
  }

  /* ---------- 셔틀콕 ---------- */
  /*  splay — 맞는 순간 깃이 사방으로 벌어지는 정도(0 = 평소) */
  function paintShuttle(g, x, y, s, rot, squash, alpha, splay) {
    var sy = clampN(squash == null ? 1 : squash, 0.2, 2);
    var sp = clamp01(splay || 0);
    g.save();
    g.globalAlpha = alpha == null ? 1 : alpha;
    g.translate(x, y);
    g.rotate(rot || 0);
    g.scale(s, s * sy);
    /* 깃 — 벌어짐(sp)에 따라 부채가 넓어지고 짧아집니다 */
    var tipX = 17 + sp * 9;
    var tipY = -44 + sp * 12;
    g.beginPath();
    g.moveTo(-5.4, -2);
    g.lineTo(-tipX, tipY);
    g.lineTo(tipX, tipY);
    g.lineTo(5.4, -2);
    g.closePath();
    g.fillStyle = 'rgba(246,252,240,0.92)';
    g.fill();
    /* 깃대 결 */
    g.strokeStyle = 'rgba(178,194,174,0.7)';
    g.lineWidth = 1.1;
    for (var i = 0; i < 5; i++) {
      var bx = -11.6 + i * 5.8;
      g.beginPath();
      g.moveTo(bx * 0.32, -4);
      g.lineTo(bx * (1 + sp * 0.55), tipY + 2);
      g.stroke();
    }
    /* 깃 띠 */
    g.beginPath();
    g.moveTo(-13.6 * (1 + sp * 0.4), -33);
    g.lineTo(13.6 * (1 + sp * 0.4), -33);
    g.strokeStyle = 'rgba(198,242,78,0.85)';
    g.lineWidth = 2.6;
    g.stroke();
    /* 코르크 */
    g.beginPath();
    g.arc(0, 3.6, 8.2, 0, TAU);
    g.fillStyle = '#f4f7ee';
    g.fill();
    g.beginPath();
    g.arc(0, 3.6, 8.2, Math.PI * 0.15, Math.PI * 0.95);
    g.strokeStyle = 'rgba(150,168,146,0.9)';
    g.lineWidth = 2;
    g.stroke();
    g.restore();
  }

  /* ---------- 내 커스텀 라켓 (헤드 중심을 지정해 놓기) ---------- */
  function paintRacketAt(g, model, headX, headY, size, rot, alpha, rim) {
    var RC = BM.racketcustom;
    if (!RC || typeof RC.drawRacket !== 'function') return;
    var s = size / 96;
    /* drawRacket 은 (32,48) 을 기준점으로 그립니다 — 헤드 중심(32,27)이 목표점에 오게 역산 */
    var ax = headX - 21 * s * Math.sin(rot);
    var ay = headY + 21 * s * Math.cos(rot);
    RC.drawRacket(g, ax, ay, size, model.racket, {
      level: model.racketLevel || 'ok', rot: rot, alpha: alpha == null ? 1 : alpha, rim: rim !== false
    });
  }

  /* 라켓 뒤 후광 — 어두운 배경에서 프레임이 떠 보이게 */
  function racketHalo(g, headX, headY, size, color, alpha) {
    var R = size * 0.235;
    var rg = g.createRadialGradient(headX, headY, R * 0.25, headX, headY, R * 1.9);
    rg.addColorStop(0, rgba(color, 0.30 * alpha));
    rg.addColorStop(0.55, rgba(color, 0.09 * alpha));
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    g.save();
    g.fillStyle = rg;
    g.beginPath();
    g.arc(headX, headY, R * 1.9, 0, TAU);
    g.fill();
    g.restore();
  }

  /* ---------- 차징 — 에너지가 정중앙으로 모임 ---------- */
  function paintCharge(g, w, h, t, model, st) {
    var cx = w / 2, cy = h * 0.46;
    var acc = model.accent || LIME;
    var p = clamp01(t / T.hit);

    /* 셔틀 뒤 은은한 빛 */
    var sg = g.createRadialGradient(cx, cy, 8, cx, cy, 300);
    sg.addColorStop(0, rgba(acc, 0.22 * p));
    sg.addColorStop(0.5, rgba(acc, 0.07 * p));
    sg.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = sg;
    g.fillRect(cx - 320, cy - 320, 640, 640);

    /* 회전 궤적 — 라켓이 도는 길을 아주 옅게 (정지 화면에서도 '돌고 있다'가 읽히게) */
    g.save();
    g.globalAlpha = 0.16;
    g.strokeStyle = acc;
    g.lineWidth = 2;
    for (var oi = 0; oi < 22; oi++) {
      var oa = -2.30 + oi * 0.055;
      g.beginPath();
      g.arc(cx, cy, 404, oa, oa + 0.022);
      g.stroke();
    }
    g.restore();

    /* 링 3겹 — 바깥에서 안으로 좁혀지며 밝아집니다 */
    for (var i = 0; i < 3; i++) {
      var q = clamp01((t - i * 0.07) / (T.swing0 - 0.02));
      if (q <= 0) continue;
      var r = lerp(460, 172, easeInOut(q));
      g.save();
      g.beginPath();
      g.arc(cx, cy, r, 0, TAU);
      g.strokeStyle = i === 1 ? GOLD : acc;
      g.globalAlpha = 0.08 + 0.5 * q * q;
      g.lineWidth = 2.4 + 7 * q;
      if (g.shadowBlur !== undefined) { g.shadowColor = rgba(acc, 0.55); g.shadowBlur = 18 * q; }
      g.stroke();
      g.restore();
    }

    /* 빨려드는 짧은 빛줄기 — 멀리서 안쪽으로 */
    for (var d = 0; d < 14; d++) {
      var a = d * TAU / 14 + d * 0.63;
      var qq = clamp01((p - (d % 4) * 0.06) / 0.9);
      if (qq <= 0) continue;
      var dist = lerp(560, 210, easeInOut(qq));
      var len = 26 + 34 * qq;
      g.save();
      g.globalAlpha = 0.10 + 0.42 * qq;
      g.strokeStyle = d % 3 === 0 ? INK : acc;
      g.lineWidth = 3.2;
      g.beginPath();
      g.moveTo(cx + Math.cos(a) * (dist + len), cy + Math.sin(a) * (dist + len) * 0.94);
      g.lineTo(cx + Math.cos(a) * dist, cy + Math.sin(a) * dist * 0.94);
      g.stroke();
      g.restore();
    }

    /* 조준 링 — 셔틀이 있는 정중앙 표시 */
    g.save();
    g.strokeStyle = 'rgba(247,255,223,0.30)';
    g.lineWidth = 2.4;
    for (var s2 = 0; s2 < 4; s2++) {
      var a0 = s2 * TAU / 4 + t * 0.9;
      g.beginPath();
      g.arc(cx, cy, 92, a0, a0 + 0.66);
      g.stroke();
    }
    g.restore();
  }

  /* ---------- 라켓 궤적 — 차징 회전 → 정중앙 스매시 ---------- */
  function racketPose(t, w, h) {
    var cx = w / 2, cy = h * 0.46;
    if (t < T.swing0) {
      var p = clamp01(t / T.swing0);
      var ang = lerp(-2.30, -1.52, p);
      var r = lerp(470, 404, p);
      return {
        x: cx + Math.cos(ang) * r, y: cy + Math.sin(ang) * r * 0.96,
        rot: lerp(-0.34, 0.52, p), size: lerp(600, 650, p), trail: 0
      };
    }
    var q = clamp01((t - T.swing0) / (T.hit - T.swing0));
    var e = q * q * q;                   /* 마지막 순간에 확 빨라지는 채찍질 */
    var a0x = cx + Math.cos(-1.52) * 404;
    var a0y = cy + Math.sin(-1.52) * 404 * 0.96;
    return {
      x: lerp(a0x, cx, e), y: lerp(a0y, cy, e),
      rot: lerp(0.52, -0.62, e), size: 680, trail: e
    };
  }

  function paintSwing(g, w, h, t, model) {
    var cx = w / 2, cy = h * 0.46;
    var acc = model.accent || LIME;
    var pose = racketPose(t, w, h);
    var st = stageOf(t);
    var q = st.id === 'swing' ? st.p : 0;

    /* 셔틀 — 스윙 동안 위에서 정중앙으로 내려옵니다 */
    var drop = 96 * (1 - easeInOut(q));
    var shy = cy - drop - 6 * Math.sin(t * 7);

    /* 라켓 잔상 — 빠를수록 진하게 */
    if (pose.trail > 0.04) {
      for (var i = 4; i >= 1; i--) {
        var tp = t - i * 0.020;
        if (tp < T.swing0 - 0.02) continue;
        var ghost = racketPose(tp, w, h);
        paintRacketAt(g, model, ghost.x, ghost.y, ghost.size, ghost.rot, 0.09 * (5 - i) / 4, false);
      }
      /* 스윙 궤적 호 */
      g.save();
      g.globalAlpha = 0.30 * pose.trail;
      g.strokeStyle = acc;
      g.lineWidth = 5;
      if (g.shadowBlur !== undefined) { g.shadowColor = rgba(acc, 0.8); g.shadowBlur = 22; }
      g.beginPath();
      g.arc(cx, cy, 404, -2.0, -1.15);
      g.stroke();
      g.restore();
    }

    racketHalo(g, pose.x, pose.y, pose.size, acc, 0.7 + 0.5 * pose.trail);
    paintRacketAt(g, model, pose.x, pose.y, pose.size, pose.rot, 1, true);

    /* 셔틀 + 아래로 흐르는 잔상 */
    if (q > 0.1) {
      for (var k = 3; k >= 1; k--) {
        paintShuttle(g, cx, shy + k * 16, 2.5, -0.12, 1, 0.08 * q, 0);
      }
    }
    paintShuttle(g, cx, shy, 2.5, -0.12 + Math.sin(t * 3) * 0.05, 1, 1, 0);
  }

  /* ---------- 임팩트 — 박힘 · 히트스톱 · 섬광 ---------- */
  /* hit — 3D 라켓이 돌려준 타점(px). 있으면 섬광·링·빛줄기를 그 자리에 맞추고
   *  라켓·셔틀은 3D가 그린 그대로 둡니다(bm-v1.168.0). */
  function paintImpact(g, w, h, t, model, st, hit) {
    var cx = hit ? hit.x : w / 2, cy = hit ? hit.y : h * 0.46;
    var el = t - T.hit;
    var acc = model.accent || LIME;

    /* 라켓은 임팩트 자세로 완전히 멈춰 있습니다(정지 임팩트 프레임) */
    if (!hit) {
      racketHalo(g, cx, cy, 680, acc, 1.2);
      paintRacketAt(g, model, cx, cy, 680, -0.62, 1, true);

      /* 스트링에 박힌 셔틀 — 납작하게 눌리고 깃이 사방으로 벌어짐 */
      paintShuttle(g, cx, cy - 2, 3.0, 0.04, shuttleSquash(t), 1, 0.35 + 0.5 * st.p);
    }
    /* 박힌 자리의 하얀 열점 — '꽉' 박힌 느낌의 핵심 */
    g.save();
    g.globalAlpha = 0.85 * (1 - clamp01(el / (T.stick * 1.4)));
    var hg = g.createRadialGradient(cx, cy + 6, 2, cx, cy + 6, 96);
    hg.addColorStop(0, 'rgba(255,255,255,1)');
    hg.addColorStop(0.5, 'rgba(247,255,223,0.55)');
    hg.addColorStop(1, 'rgba(247,255,223,0)');
    g.fillStyle = hg;
    g.beginPath();
    g.arc(cx, cy + 6, 96, 0, TAU);
    g.fill();
    g.restore();

    /* 맞은 자리 흰 섬광 */
    var flash = clamp01(1 - el / T.stick);
    g.save();
    g.globalAlpha = 0.80 * flash;
    var fg = g.createRadialGradient(cx, cy, 4, cx, cy, 380);
    fg.addColorStop(0, 'rgba(255,255,255,0.98)');
    fg.addColorStop(0.40, 'rgba(247,255,223,0.60)');
    fg.addColorStop(1, 'rgba(247,255,223,0)');
    g.fillStyle = fg;
    g.beginPath();
    g.arc(cx, cy, 380, 0, TAU);
    g.fill();
    g.restore();

    /* 박히는 순간의 '딱' — 짧은 충격 링 */
    var rp = clamp01(el / T.stick);
    g.save();
    g.globalAlpha = 0.85 * (1 - rp);
    g.strokeStyle = '#ffffff';
    g.lineWidth = 13 * (1 - rp) + 2;
    if (g.shadowBlur !== undefined) { g.shadowColor = 'rgba(255,255,255,0.9)'; g.shadowBlur = 26; }
    g.beginPath();
    g.arc(cx, cy, 120 + 170 * easeOut(rp), 0, TAU);
    g.stroke();
    g.restore();

    /* 맞은 자리에서 뻗는 짧은 빛 8줄 */
    for (var k = 0; k < 8; k++) {
      var a = k * TAU / 8 + 0.2;
      var len = 90 + 120 * easeOut(rp);
      g.save();
      g.globalAlpha = 0.5 * (1 - rp);
      g.strokeStyle = k % 2 ? acc : '#ffffff';
      g.lineWidth = 4;
      g.beginPath();
      g.moveTo(cx + Math.cos(a) * 60, cy + Math.sin(a) * 60);
      g.lineTo(cx + Math.cos(a) * (60 + len), cy + Math.sin(a) * (60 + len));
      g.stroke();
      g.restore();
    }
  }

  /* ---------- 버스트 — 팡! ---------- */
  function paintBurst(g, w, h, t, model, st, hit) {
    var cx = hit ? hit.x : w / 2, cy = hit ? hit.y : h * 0.46;
    var p = clamp01((t - T.hit - T.stick) / (T.burst1 - T.hit - T.stick));
    var cols = (model.colors && model.colors.length) ? model.colors : [LIME, GOLD];
    var acc = model.accent || LIME;
    /* bm-v1.168.0 — 3D 가 진짜 폭발(불꽃·충격파·파편)을 이미 터뜨리므로,
     * 2D 링·빛줄기는 자리만 잡아 주게 조금만 그립니다(라켓이 링에 묻히지 않게). */
    var k3 = hit ? 0.56 : 1;

    /* 라켓 — 휘둘러 내려가며 빠르게 빠짐 (3D가 그러면 그 라켓을 그대로 둡니다) */
    var fp = easeOut(Math.min(1, p * 1.6));
    if (!hit && p < 0.62) {
      paintRacketAt(g, model, cx - 90 * fp, cy + 130 * fp, 680, lerp(-0.62, -0.12, fp),
        Math.max(0, 0.9 - p * 1.9), p < 0.3);
    }

    /* 중심 열기 — 하얀 코어가 금세 식으며 라임 빛으로 */
    var heat = Math.max(0, 1 - p * 1.15);
    g.save();
    g.globalAlpha = 0.95 * heat * (hit ? 0.8 : 1);
    var cg = g.createRadialGradient(cx, cy, 6, cx, cy, 300 + 320 * p);
    cg.addColorStop(0, 'rgba(255,255,255,1)');
    cg.addColorStop(0.30, rgba(acc, 0.85));
    cg.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = cg;
    g.beginPath();
    g.arc(cx, cy, 300 + 320 * p, 0, TAU);
    g.fill();
    g.restore();

    /* 초반 0.12초 — 화면을 덮는 흰 돔(번쩍) — 3D 폭발이 있으면 아주 짧게만 */
    var dome = clamp01(1 - p / (hit ? 0.26 : 0.40));
    if (dome > 0) {
      g.save();
      g.globalAlpha = (hit ? 0.46 : 0.78) * Math.pow(dome, 1.15);
      var dg = g.createRadialGradient(cx, cy, 40, cx, cy, 900);
      dg.addColorStop(0, 'rgba(255,255,255,0.95)');
      dg.addColorStop(0.45, 'rgba(247,255,223,0.45)');
      dg.addColorStop(1, 'rgba(247,255,223,0)');
      g.fillStyle = dg;
      g.fillRect(0, 0, w, h);
      g.restore();
    }

    /* 충격파 링 2겹 — 굵고 밝게, 화면 안에서 다 퍼집니다 */
    for (var i = 0; i < 2; i++) {
      var qi = clamp01((p - i * 0.10) / (1 - i * 0.10));
      if (qi <= 0) continue;
      var r = (90 + easeOut(qi) * (700 - i * 160)) * k3;
      g.save();
      g.globalAlpha = Math.pow(1 - qi, 1.5) * (i === 0 ? 0.95 : 0.55);
      g.strokeStyle = i === 1 ? GOLD : acc;
      g.lineWidth = 18 * (1 - qi) + 2;
      if (g.shadowBlur !== undefined) { g.shadowColor = rgba(i === 1 ? GOLD : acc, 0.9); g.shadowBlur = 34; }
      g.beginPath();
      g.arc(cx, cy, r, 0, TAU);
      g.stroke();
      g.restore();
    }

    /* 빛줄기 — 사방으로 뻗는 가는 선(긴 것 몇 개 + 짧은 것 여럿) */
    for (var k = 0; k < 28; k++) {
      var a = k * TAU / 28 + 0.16;
      var len = (200 + rand(k * 3.1) * 520) * easeOut(clamp01(p / 0.62)) * k3;
      var al = Math.pow(1 - p, 1.3) * (k % 4 === 0 ? 0.9 : 0.5);
      g.save();
      g.globalAlpha = al;
      g.strokeStyle = k % 4 === 0 ? '#ffffff' : (k % 3 === 0 ? cols[k % cols.length] : acc);
      g.lineWidth = k % 4 === 0 ? 5 : 3;
      g.beginPath();
      g.moveTo(cx + Math.cos(a) * (100 + len * 0.24), cy + Math.sin(a) * (100 + len * 0.24));
      g.lineTo(cx + Math.cos(a) * (120 * k3 + len), cy + Math.sin(a) * (120 * k3 + len));
      g.stroke();
      g.restore();
    }

    /* 날카로운 파편 — 내 라켓 파츠 색 */
    for (var s2 = 0; s2 < 24; s2++) {
      var sa = s2 * TAU / 24 + rand(s2) * 0.22;
      var dist = (110 + easeOut(clamp01(p * 1.15)) * (360 + rand(s2 * 2.7) * 620)) * (hit ? 0.78 : 1);
      var px = cx + Math.cos(sa) * dist;
      var py = cy + Math.sin(sa) * dist * 0.94;
      var wdt = 7 + rand(s2 * 5.3) * 11;
      var hgt = 24 + rand(s2 * 9.1) * 44;
      g.save();
      g.globalAlpha = Math.max(0, 0.95 - p * 1.0) * (0.62 + rand(s2 * 1.7) * 0.38);
      g.translate(px, py);
      g.rotate(sa + p * 6);
      g.fillStyle = cols[s2 % cols.length];
      g.beginPath();
      g.moveTo(0, -hgt / 2);
      g.lineTo(wdt / 2, 0);
      g.lineTo(0, hgt / 2);
      g.lineTo(-wdt / 2, 0);
      g.closePath();
      g.fill();
      g.restore();
    }

    /* 불티 */
    for (var d = 0; d < 44; d++) {
      var da = d * TAU / 44 + rand(d * 4.7) * 0.5;
      var dd = easeOut(clamp01(p * 1.2)) * (180 + rand(d * 6.1) * 760) * (hit ? 0.8 : 1);
      var tSize = 2.6 + rand(d * 3.3) * 7;
      g.save();
      g.globalAlpha = Math.max(0, 0.92 - p) * (0.5 + rand(d) * 0.5);
      g.fillStyle = d % 4 === 0 ? INK : (d % 3 === 0 ? GOLD : acc);
      g.beginPath();
      g.arc(cx + Math.cos(da) * dd, cy + Math.sin(da) * dd * 0.95, tSize, 0, TAU);
      g.fill();
      g.restore();
    }

    /* 박혀 있던 셔틀은 폭발과 함께 깃으로 부서져 흩날립니다 */
    var sa2 = clamp01((t - T.hit - T.stick) / 0.16);
    if (sa2 < 1) paintShuttle(g, cx, cy, 2.5, p * 1.2, shuttleSquash(t), 1 - sa2, 0.9);
    for (var f = 0; f < 14; f++) {
      if (sa2 >= 1) break;
      var fa = f * TAU / 14 + 0.3;
      var fd = easeOut(clamp01(p * 1.4)) * (220 + rand(f * 2.2) * 540);
      g.save();
      g.globalAlpha = (1 - sa2) * 0.85;
      g.translate(cx + Math.cos(fa) * fd, cy + Math.sin(fa) * fd * 0.9);
      g.rotate(fa + p * 5);
      g.fillStyle = 'rgba(246,252,240,0.92)';
      g.fillRect(-2.6, -15, 5.2, 30);
      g.restore();
    }
    g.globalAlpha = 1;
  }

  /* ---------- 오늘 운동 카드 — 지금 공유 카드 그대로 ---------- */
  function paintCardFallback(g, w, h, model) {
    var pad = 72;
    var acc = model.accent || LIME;
    g.textAlign = 'right';
    g.fillStyle = 'rgba(247,255,223,0.62)';
    tracking(g, 4.6);
    g.font = font(20, 700, MONO);
    g.fillText('SHUTTLIX', w - pad, 220 + 74);
    tracking(g, 0);

    var big = model.big || {};
    var value = String(big.value || (model.minutes ? model.minutes : ''));
    g.textAlign = 'left';
    var size = 210;
    g.font = font(size, 900, FONT);
    var vw = g.measureText(value).width;
    while (size > 60 && vw > w - pad * 2 - 120) {
      size -= 8;
      g.font = font(size, 900, FONT);
      vw = g.measureText(value).width;
    }
    var base = h - 420;
    g.fillStyle = '#ffffff';
    g.fillText(value, pad, base);
    if (big.unit) {
      g.font = font(46, 700, FONT);
      g.fillStyle = acc;
      g.fillText(big.unit, pad + vw + 22, base - 6);
    }
    g.save();
    g.strokeStyle = 'rgba(255,255,255,0.28)';
    g.lineWidth = 1.6;
    g.beginPath();
    g.moveTo(pad, base + 44);
    g.lineTo(w - pad, base + 44);
    g.stroke();
    g.restore();
    g.fillStyle = 'rgba(255,255,255,0.86)';
    g.font = font(28, 600, FONT);
    var line = [model.cond ? '컨디션 ' + model.cond : '', model.record].filter(Boolean).join('  ·  ');
    if (line) g.fillText(line, pad, base + 96);
    g.fillStyle = 'rgba(255,255,255,0.8)';
    g.font = font(22, 500, MONO);
    tracking(g, 1.4);
    g.fillText([model.date, model.friendCode].filter(Boolean).join('  ·  '), pad, h - 250);
    tracking(g, 0);
  }

  function paintCard(g, w, h, t, model, opts) {
    var q = cardReveal(t);
    if (q <= 0) return;
    var sc = 1.10 - 0.10 * easeOut(q);
    /* bm-v1.186.0 — 스매시 카드는 문구·기록이 먼저 퍼져 정착한 뒤에 한 장으로 넘깁니다.
     *  (hold) 글자와 같은 자리에 같은 글씨가 겹쳤다 사라지지 않게, 카드는 마지막 0.12초에
     *  은은하게 올라와 앉습니다. */
    var a = (opts && opts.hold) ? clamp01((t - (T.card1 - 0.12)) / 0.12) : clamp01(q * 1.7);
    if (a <= 0) return;
    g.save();
    g.globalAlpha = a;
    if (g.translate && g.scale) {
      g.translate(w / 2, h / 2);
      g.scale(sc, sc);
      g.translate(-w / 2, -h / 2);
    }
    if (model.card) g.drawImage(model.card, 0, 0, w, h);
    else paintCardFallback(g, w, h, model);
    g.restore();

    /* 마무리 빛 훑기 — 카드 위를 한 번 지나갑니다 */
    var sq = clamp01((t - T.sweep0) / 0.7);
    if (sq > 0 && sq < 1) {
      g.save();
      g.globalAlpha = 0.10 * Math.sin(Math.PI * sq);
      var band = g.createLinearGradient(w * (sq - 0.4), 0, w * (sq + 0.1), h);
      band.addColorStop(0, 'rgba(255,255,255,0)');
      band.addColorStop(0.5, 'rgba(255,255,255,0.9)');
      band.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = band;
      g.fillRect(0, 0, w, h);
      g.restore();
    }
  }

  /* ---------- SHUTTLIX 배지 ---------- */
  function paintBadge(g, w, h, t, model) {
    var q = badgePop(t);
    if (q <= 0) return;
    var sc = 0.72 + 0.28 * popOf(q);
    var pad = 72;
    var tag = model.racketTag;
    var y = tag ? 470 : 300;
    g.save();
    g.globalAlpha = clamp01(q * 1.6);
    g.translate(pad, y);
    g.scale(sc, sc);
    var label = 'SHUTTLIX';
    g.font = font(30, 900, MONO);
    tracking(g, 2.4);
    var tw = g.measureText(label).width;
    var wBox = tw + 92, hBox = 62;
    /* 은은한 발광 */
    g.save();
    g.globalAlpha = clamp01(q * 1.2) * 0.5;
    var gg = g.createLinearGradient(0, 0, wBox, hBox);
    gg.addColorStop(0, rgba(model.accent || LIME, 0.55));
    gg.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gg;
    roundRect(g, -8, -6, wBox + 16, hBox + 12, (hBox + 12) / 2);
    g.fill();
    g.restore();
    roundRect(g, 0, 0, wBox, hBox, hBox / 2);
    g.fillStyle = rgba(model.accent || LIME, 0.94);
    g.fill();
    /* 번개 글리프 */
    g.fillStyle = '#08130a';
    g.beginPath();
    g.moveTo(30, 12);
    g.lineTo(18, 36);
    g.lineTo(28, 36);
    g.lineTo(24, 52);
    g.lineTo(40, 28);
    g.lineTo(29, 28);
    g.lineTo(34, 12);
    g.closePath();
    g.fill();
    g.fillStyle = '#08130a';
    g.font = font(30, 900, MONO);
    tracking(g, 2.4);
    g.fillText(label, 54, 42);
    tracking(g, 0);
    g.restore();
  }

  /* 카드 단계에서도 폭발 잔광이 카드 뒤로 옅게 남습니다 */
  function paintBurstTail(g, w, h, t, model) {
    var p = clamp01((t - T.burst1) / 0.9);
    if (p >= 1) return;
    var cx = w / 2, cy = h * 0.46;
    var acc = model.accent || LIME;
    g.save();
    g.globalAlpha = (1 - p) * 0.5;
    var cg = g.createRadialGradient(cx, cy, 20, cx, cy, 900);
    cg.addColorStop(0, rgba(acc, 0.55));
    cg.addColorStop(0.5, rgba(acc, 0.10));
    cg.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = cg;
    g.fillRect(0, 0, w, h);
    g.restore();
    for (var d = 0; d < 18; d++) {
      var da = d * TAU / 18 + rand(d) * 0.4;
      var dd = 260 + rand(d * 3.1) * 520 + p * 260;
      g.save();
      g.globalAlpha = (1 - p) * 0.5;
      g.fillStyle = d % 3 === 0 ? INK : acc;
      g.beginPath();
      g.arc(cx + Math.cos(da) * dd, cy + Math.sin(da) * dd * 0.95, 2.4 + rand(d * 2) * 4, 0, TAU);
      g.fill();
      g.restore();
    }
  }

  /* ============================================================
   * bm-v1.186.0 — 폭발 직후 '쫙 퍼져 정착'
   *
   *  승우 님: "내라캣이공을 치고난후 다른 라캣이 나오는게 아니라 내가 한 운동들이
   *           멋있게 쫙 나오게하면 좋을거 같아"
   *
   *  · 버스트가 끝나는 순간(T.burst1)부터 카드가 앉는 순간(T.card1) 사이에,
   *    내가 쓴 문구와 오늘 기록이 타점에서 사방으로 퍼져 **카드와 똑같은 자리**에 정착합니다.
   *    같은 smashLayout 좌표를 쓰기 때문에 마지막 카드로 넘어갈 때 글자가 움직이지 않습니다.
   *  · 스매시 카드가 아닐 때(사진·영수증 등)는 예전처럼 카드가 떠오르는 연출 그대로입니다.
   * ============================================================ */
  function paintSmashSettle(g, w, h, t, model) {
    var SC = BM.sharecard;
    if (!SC || typeof SC.smashLayout !== 'function' || !model || !model.spec) return false;
    var spec = model.spec;
    if (spec.design && spec.design !== 'smash') return false;
    /* 카드가 완전히 앉은 뒤에는 정착 연출을 그리지 않습니다 —
     * 같은 글씨를 카드 위에 한 번 더 얹으면 가장자리가 겹쳐 보입니다. */
    if (t >= T.card1) return true;
    var F = { W: w, H: h, pad: 84, safeTop: 220, safeBottom: 220, top: 220, bottom: h - 220, story: true, ratio: 'story' };
    var L = SC.smashLayout(spec, F, g);
    var hitX = w / 2, hitY = h * 0.46;
    var t0 = T.burst1 - 0.10;
    var pal = { accent: model.accent || LIME };

    /* 바탕 — 카드와 같은 코트가 폭발 잔광 뒤로 서서히 올라옵니다 */
    var bp = clamp01((t - T.burst1) / 0.26);
    if (bp > 0) {
      g.save();
      g.globalAlpha = bp;
      SC.paintSmashBackdrop(g, spec, pal, F, L);
      g.restore();
    }

    /* 사방의 문구 — 타점에서 목표 자리로 날아가며 회전도 함께 자리잡음 */
    L.items.forEach(function (it, i) {
      var p0 = clamp01((t - t0 - i * 0.06) / 0.44);
      if (p0 <= 0) return;
      var e = easeOut(p0);
      var item = {
        kind: it.kind, text: it.text, px: it.px,
        x: hitX + (it.x - hitX) * e, y: hitY + (it.y - hitY) * e,
        align: it.align, rot: it.rot * e, color: it.color, track: it.track, h: it.h
      };
      g.save();
      g.globalAlpha = clamp01(p0 * 1.7);
      SC.paintSmashItem(g, item, L);
      g.restore();
    });

    /* 중심 문구 — 타점에서 살짝 커지며 제자리에 */
    var hp = clamp01((t - (T.burst1 - 0.22)) / 0.42);
    if (hp > 0) {
      var he = easeOut(hp);
      var sc = 0.74 + 0.26 * he;
      g.save();
      g.globalAlpha = clamp01(hp * 1.8);
      if (g.translate) {
        g.translate(L.cx, hitY + (L.hero.y - hitY) * he);
        if (g.scale) g.scale(sc, sc);
        g.translate(-L.cx, -L.hero.y);
      }
      SC.paintSmashHero(g, spec, pal, F, L);
      g.restore();
    }

    /* 오늘 기록 띠 — 아래에서 올라오고 칸 구분선이 자라 오름 */
    var bp2 = clamp01((t - (T.burst1 + 0.12)) / 0.36);
    if (bp2 > 0) {
      var e2 = easeOut(bp2);
      SC.paintSmashBand(g, L, F, { dy: (1 - e2) * 78, alpha: clamp01(bp2 * 1.6), p: e2 });
    }
    return true;
  }

  /* ---------- 한 장 ---------- */
  function paintFrame(g, w, h, t, model, opts) {
    if (!g) return;
    var m = clampN(Number(t) || 0, 0, T.end);
    var st = stageOf(m);
    var sh = shakeAt(m);
    var mo = model || buildModel({});

    g.save();
    if (sh > 0.5 && g.translate) {
      g.translate(Math.sin(m * 260) * sh, Math.cos(m * 197) * sh * 0.8);
    }
    paintBackdrop(g, w, h, m, mo, st.id);

    /* bm-v1.168.0 — 진짜 3D 라켓이 이기는 구간(charge~burst).
     *  그렸으면 hit(타점 px)을 받아 2D 섬광·충격파도 그 자리에 놓고,
     *  2D 그림 라켓·셔틀은 그리지 않습니다. 3D가 없으면(폴백) 예전 그대로. */
    var stageRes = (st.id === 'card') ? null : paintStage3D(g, w, h, m, opts);
    var hit = stageRes && stageRes.hit ? stageRes.hit : null;
    if (hit && sh > 0.5 && g.translate) {
      /* 화면 흔들림은 위에서 이미 캔버스를 옮겨 두었습니다 — 타점도 같이 흔들립니다 */
      hit = { x: hit.x + Math.sin(m * 260) * sh, y: hit.y + Math.cos(m * 197) * sh * 0.8, alpha: hit.alpha };
    }

    if (st.id === 'charge' || st.id === 'swing') {
      paintCharge(g, w, h, m, mo, st);
      if (!stageRes) paintSwing(g, w, h, m, mo);   /* 3D 없음 → 예전 2D 라켓 */
    } else if (st.id === 'impact') {
      paintImpact(g, w, h, m, mo, st, stageRes ? hit : null);
    } else if (st.id === 'burst') {
      paintBurst(g, w, h, m, mo, st, stageRes ? hit : null);
      /* 버스트 끝무렵 — 폭발 속에서 문구·기록이 퍼지기 시작합니다 (bm-v1.186.0) */
      paintSmashSettle(g, w, h, m, mo);
    } else {
      paintBurstTail(g, w, h, m, mo);
      var settled = paintSmashSettle(g, w, h, m, mo);
      paintCard(g, w, h, m, mo, settled ? { hold: true } : null);
      /* 스매시 카드는 브랜드·친구 코드가 카드 안에 이미 있어 띄우는 배지를 걷어냅니다
       * (bm-v1.186.0 — 배지가 왼쪽 문구 자리와 겹쳤습니다) */
      if (!settled) paintBadge(g, w, h, m, mo);
    }
    g.restore();
  }

  /* ---------- 카드 한 장(1080×1920)을 미리 그려 둡니다 ----------
   *  기존 공유 카드 그리기(sharecard.draw)를 비율만 9:16 으로 바꿔 그대로 씁니다.
   *  → 영상 마지막 장면이 '지금 디자인 그대로'가 됩니다(새 디자인 없음). */
  function cardCanvas(spec) {
    if (typeof document === 'undefined' || !document.createElement) return null;
    var cv = null;
    try {
      cv = document.createElement('canvas');
      cv.width = W;
      cv.height = H;
    } catch (e) { return null; }
    var s = {};
    Object.keys(spec || {}).forEach(function (k) { s[k] = spec[k]; });
    s.ratio = 'story';
    if (!BM.sharecard || typeof BM.sharecard.draw !== 'function') return null;
    try { BM.sharecard.draw(cv, s); } catch (e2) { return null; }
    return cv;
  }

  /* ---------- 코덱 · 파일 ---------- */
  var MIMES = [
    'video/mp4;codecs=avc1.42E01E',
    'video/mp4;codecs=h264',
    'video/mp4',
    'video/webm;codecs=vp9',
    'video/webm;codecs=vp8',
    'video/webm'
  ];

  function pickMime(isSupported) {
    var probe = (typeof isSupported === 'function') ? isSupported : function (m) {
      try {
        return !!(root.MediaRecorder && root.MediaRecorder.isTypeSupported && root.MediaRecorder.isTypeSupported(m));
      } catch (e) { return false; }
    };
    for (var i = 0; i < MIMES.length; i++) {
      try { if (probe(MIMES[i])) return MIMES[i]; } catch (e2) { /* 다음 후보 */ }
    }
    return 'video/webm';
  }

  function extOf(mime) {
    return /mp4/i.test(String(mime || '')) ? 'mp4' : 'webm';
  }

  function burstName(ymd, ext) {
    var key = String(ymd || (BM.util && BM.util.ymd ? BM.util.ymd() : '')).replace(/[^0-9]/g, '').slice(0, 8);
    if (!key) key = 'today';
    return 'shuttlix-burst-' + key + '.' + (ext || 'webm');
  }

  /* ---------- 녹화 ---------- */
  function recordPass(canvas, hooks, forcedMime) {
    hooks = hooks || {};
    return new Promise(function (resolve) {
      var MR = root.MediaRecorder;
      if (!MR || !canvas || typeof canvas.captureStream !== 'function') {
        resolve({ ok: false, reason: 'unsupported' });
        return;
      }
      var stream = null;
      try { stream = canvas.captureStream(FPS); } catch (e) { stream = null; }
      if (!stream) { resolve({ ok: false, reason: 'no_stream' }); return; }
      if (typeof hooks.onStream === 'function') { try { hooks.onStream(stream); } catch (e_s) { /* 무시 */ } }
      var mime = forcedMime || pickMime();
      var rec = null;
      try {
        rec = new MR(stream, { mimeType: mime, videoBitsPerSecond: 6000000 });
      } catch (e2) {
        try { rec = new MR(stream); } catch (e3) { rec = null; }
      }
      if (!rec) {
        try { if (stream.getTracks) stream.getTracks().forEach(function (tr) { try { tr.stop(); } catch (e4) { /* 무시 */ } }); } catch (e5) { /* 무시 */ }
        resolve({ ok: false, reason: 'no_recorder' });
        return;
      }
      var chunks = [];
      var done = false;
      function finish(res) {
        if (done) return;
        done = true;
        try { if (stream.getTracks) stream.getTracks().forEach(function (tr) { try { tr.stop(); } catch (e6) { /* 무시 */ } }); } catch (e7) { /* 무시 */ }
        resolve(res);
      }
      var firstAt = 0, lastAt = 0;
      rec.ondataavailable = function (ev) {
        if (ev && ev.data && ev.data.size) {
          chunks.push(ev.data);
          var now = Date.now();
          if (!firstAt) firstAt = now;
          lastAt = now;
        }
      };
      rec.onerror = function () {
        var type0 = (rec && rec.mimeType) || mime;
        finish({ ok: false, reason: 'recorder_error', mime: type0 });
      };
      rec.onstop = function () {
        var type = (rec && rec.mimeType) || mime || 'video/webm';
        var blob = null;
        try { blob = new Blob(chunks, { type: type }); } catch (e8) { blob = null; }
        if (!blob || !blob.size) { finish({ ok: false, reason: 'empty', mime: type }); return; }
        /* 담긴 길이 — 인코더가 프레임을 놓치면 몇 초짜리 파일이 나옵니다(그건 실패로 봅니다) */
        var span = (firstAt && lastAt) ? Math.max(0, lastAt - firstAt) : 0;
        finish({ ok: true, blob: blob, mime: type, ext: extOf(type), span: span });
      };
      try {
        rec.start(120);
      } catch (e9) {
        finish({ ok: false, reason: 'start_failed' });
        return;
      }
      if (typeof hooks.started === 'function') hooks.started(rec);
      /* 바깥(애니메이션 루프)이 한 바퀴를 마치면 hooks.stop() 으로 닫습니다 */
      if (typeof hooks.stopHolder === 'function') hooks.stopHolder(function () { try { rec.stop(); } catch (e10) { finish({ ok: false, reason: 'stop_failed' }); } });
    });
  }

  /* ---------- 파일 공유 · 내려받기 ---------- */
  function shareBlob(blob, name, mime) {
    return new Promise(function (resolve) {
      var file = null;
      try { file = new File([blob], name, { type: mime || blob.type || 'video/webm' }); } catch (e) { file = null; }
      var nav = root.navigator || {};
      var can = !!(file && nav.share && nav.canShare && nav.canShare({ files: [file] }));
      if (can) {
        nav.share({ files: [file], title: '셔틀릭스 버스트 영상' })
          .then(function () { resolve({ ok: true, shared: true }); })
          .catch(function (err) {
            if (err && err.name === 'AbortError') { resolve({ ok: true, canceled: true }); return; }
            resolve({ ok: downloadBlob(blob, name), shared: false, reason: 'share_failed' });
          });
        return;
      }
      resolve({ ok: downloadBlob(blob, name), shared: false });
    });
  }

  function downloadBlob(blob, name) {
    if (BM.sharecard && typeof BM.sharecard.download === 'function') return BM.sharecard.download(blob, name);
    try {
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = name;
      document.body.appendChild(a);
      a.click();
      setTimeout(function () { try { document.body.removeChild(a); URL.revokeObjectURL(url); } catch (e) { /* 무시 */ } }, 400);
      return true;
    } catch (e2) { return false; }
  }

  /* ---------- 화면(시트 안 패널) ---------- */
  var view = null;     /* { node, canvas, g, model, startAt, raf, recording, recStop, spec } */

  function summaryText(model) {
    var bits = ['4초', '9:16 세로', '소리 없음'];
    var line = [model.mode === 'comp' ? '대회 인증' : '오늘 운동', model.date].filter(Boolean).join(' · ');
    if (model.minutes) line += ' · ' + model.minutes + '분';
    if (model.record) line += ' · ' + model.record;
    return line + ' / ' + bits.join(' · ');
  }

  function panelHtml(spec) {
    var model = buildModel(spec);
    var esc = (BM.util && BM.util.esc) ? BM.util.esc : function (s) { return String(s == null ? '' : s); };
    /* 버튼 두 개를 영상 위에 두어, 320 같은 작은 화면에서도 저장 버튼에 가리지 않습니다 */
    return '<div class="sc__video" data-sc-videobox>' +
        '<div class="sc__vrow">' +
          '<button type="button" class="btn btn--ghost grow" data-sc-vreplay>↻ 다시 보기</button>' +
          '<button type="button" class="btn btn--ghost grow" data-sc-vcardback>카드로 돌아가기</button>' +
        '</div>' +
        '<p class="sc__summary sc__vsum" data-sc-vsum>' + esc(summaryText(model)) + ' · 폰 안에서만 만들어져요</p>' +
        '<div class="sc__preview sc__preview--video">' +
          '<canvas class="sc__vcanvas" width="' + W + '" height="' + H + '" ' +
            'role="img" aria-label="내 라켓이 셔틀을 때리는 순간 → 오늘 운동 버스트 영상 미리보기"></canvas>' +
        '</div>' +
      '</div>';
  }

  function nowMs() {
    if (root.performance && typeof root.performance.now === 'function') return root.performance.now();
    return Date.now();
  }

  /* ============================================================
   * 내 라켓 3D 무대 (bm-v1.168.0)
   *
   *  승우 님: "인스타 공유도 라켓이 치는게 내 라켓 그대로 공치는 모션 그대로 가져오면 되는데"
   *
   *  · js/racket3d.js 의 진짜 3D 라켓(프레임·거트·그립·스텐실·참·장착 이벡트 그대로)을
   *    화면 밖 9:16 캔버스에 만들고(배경 투명 · 화면 루프 없음), 영상 한 장마다
   *    api.frame() 으로 그 나이의 스매시 자세를 그려 영상 캔버스에 그대로 얹습니다.
   *    → 3D 쇼룸에서 셔틀을 "톡" 칠 때 보는 그 모션·이벡트가 인스타 영상에도 나옵니다.
   *  · 타점은 3D 가 돌려주는 화면 좌표(hitScreen)를 써서, 2D 섬광·충격파도 그 자리에 맞춥니다.
   *  · WebGL 이 없는 곳(노드 테스트·구형 기기)이나 3D 를 못 열면 stage 가 null 이 되어
   *    기존 2D 라켓 그림이 그대로 나옵니다(화면이 비지 않게).
   * ============================================================ */
  var STAGE = {
    cssW: 360, cssH: 640,         /* 화면 밖 캔버스(9:16) — dpr 2면 720×1280 으로 구워집니다 */
    fade0: 1.08, fade1: 1.42,     /* 카드로 넘기기 전에 라켓을 부드럽게 걷어 내는 구간(초) */
    gap: 26,                      /* 미리보기는 최대 30fps 로만 3D를 다시 그림(폰 발열·끊김 방지) */
    drawn: 0,                     /* 점검용 — 3D 라켓이 실제로 그려진 장 수 */
    hits: 0                       /* 점검용 — 타점을 받아 2D 섬광을 맞춘 장 수 */
  };
  var stage = null;               /* { host, cv, api } */
  var stageTick = { at: 0, hit: null, t: -1 };

  /* 3D 스매시 시작 시각 — 임팩트가 영상의 T.hit(0.90초)에 딱 오도록 역산합니다 */
  function stageArmAt() {
    var RC = BM.racketcustom;
    var hitAt = (RC && RC.HIT_AT) ? Number(RC.HIT_AT) : 346;
    return T.hit - hitAt / 1000;
  }

  /* 영상 스펙의 내 라켓을 3D 쪽 상태로 — sharecard 가 넘기는 spec.racket 그대로 */
  function stageCtx(spec) {
    var custom = (spec && spec.racket) || null;
    if (!custom && BM.racketcustom && BM.app && BM.app.ctx && BM.app.ctx.store) {
      custom = BM.racketcustom.customOf(BM.app.ctx.store.state.me);
    }
    return { store: { state: { me: { theme: { gear: { custom: custom } } } } } };
  }

  function stageUsable() {
    if (typeof document === 'undefined' || !document.createElement || !document.body) return false;
    var R3 = BM.racket3d;
    return !!(R3 && typeof R3.create === 'function' && typeof R3.available === 'function' && R3.available());
  }

  function stageClose() {
    var s = stage;
    stage = null;
    stageTick = { at: 0, hit: null, t: -1 };
    if (!s) return;
    try { if (s.api && typeof s.api.dispose === 'function') s.api.dispose(); } catch (e) { /* 무시 */ }
    try { if (s.host && s.host.parentNode) s.host.parentNode.removeChild(s.host); } catch (e2) { /* 무시 */ }
  }

  function stageOpen(spec) {
    if (stage) return stage;
    if (!stageUsable()) return null;
    var host = null;
    try {
      host = document.createElement('div');
      host.className = 'sc__stage3d';
      host.setAttribute('aria-hidden', 'true');
      /* 화면 밖에 두되 display:none 은 쓰지 않습니다 — 그러면 캔버스 크기가 0 이 되어
       *  카메라 맞춤(fitCamera)이 깨집니다. */
      host.style.cssText = 'position:fixed;left:-10000px;top:0;width:' + STAGE.cssW + 'px;height:' +
        STAGE.cssH + 'px;pointer-events:none;opacity:0;z-index:-1;';
      var cv = document.createElement('canvas');
      cv.className = 'rk3d__cv';
      cv.width = STAGE.cssW;
      cv.height = STAGE.cssH;
      /* 시트 규칙(.rk3d__cv{height:240px})을 그대로 받으면 세로가 줄어 9:16이 깨집니다 */
      cv.style.cssText = 'display:block;width:100%;height:100%;';
      host.appendChild(cv);
      document.body.appendChild(host);
      var api = BM.racket3d.create(host, stageCtx(spec), { transparent: true, manual: true, dpr: 2 });
      if (!api) throw new Error('no 3d');
      api.fit();
      stage = { host: host, cv: cv, api: api };
      return stage;
    } catch (e) {
      try { if (host && host.parentNode) host.parentNode.removeChild(host); } catch (e2) { /* 무시 */ }
      stage = null;
      return null;
    }
  }

  /* 한 프레임 — 3D 무대를 그려 영상 캔버스에 얹고, 타점(px)을 돌려줍니다.
   *  그리지 않았으면 null (2D 그림이 대신 나갑니다). */
  function paintStage3D(g, w, h, t, opts) {
    if (!stage || !g || !g.drawImage) return null;
    if (t >= STAGE.fade1) return null;
    var live = !(opts && opts.recording === false);   /* 미리보기일 때만 30fps 상한 */
    var now = nowMs();
    var stale = !live && t >= stageTick.t && (now - stageTick.at) < STAGE.gap;
    var res = null;
    try {
      if (!stale) {
        var arm = stageArmAt();
        if (t < arm) {
          /* 차징 — 스매시 없이 준비 자세로 살짝 돌며 기다립니다 */
          res = stage.api.frame({
            idle: true,
            yaw: -0.46 + Math.sin(t * 2.1) * 0.22,
            pitch: 0.10 + Math.cos(t * 1.6) * 0.04
          });
        } else {
          res = stage.api.frame({ at: (t - arm) * 1000, kind: 'air' });
        }
        stageTick.at = now;
        stageTick.t = t;
        stageTick.hit = (res && res.hit) ? res.hit : null;
      }
    } catch (e) {
      return null;
    }
    var cv = stage.cv;
    if (!cv || !cv.width || !cv.height) return null;
    var alpha = 1;
    if (t > STAGE.fade0) alpha = clamp01(1 - (t - STAGE.fade0) / (STAGE.fade1 - STAGE.fade0));
    if (alpha <= 0) return null;
    g.save();
    g.globalAlpha = alpha;
    g.drawImage(cv, 0, 0, w, h);
    g.restore();
    STAGE.drawn += 1;
    var hit = stageTick.hit ? { x: stageTick.hit.x * w, y: stageTick.hit.y * h, alpha: alpha } : null;
    if (hit) STAGE.hits += 1;
    return { hit: hit, alpha: alpha };
  }

  function paintView(t) {
    if (!view || !view.g) return;
    paintFrame(view.g, W, H, t, view.model, { recording: false });
  }

  function stopLoop() {
    if (!view) return;
    if (view.raf && typeof root.cancelAnimationFrame === 'function') {
      try { root.cancelAnimationFrame(view.raf); } catch (e) { /* 무시 */ }
    }
    view.raf = 0;
  }

  /* 녹화용 루프 — rAF 가 캡처 도중 멈추는 브라우저(헤드리스·일부 웹뷰)에서도
   *  30fps 로 정확히 한 바퀴를 그려 영상이 비지 않게 합니다. */
  /* 녹화 한 장 — 화면에 붙은 캔버스는 합성 비용이 커서(저사양 폰·웹뷰),
   *  화면 밖 720×1280 캔버스에 1080 기준 좌표를 축소해 그립니다.
   *  이렇게 해야 4초짜리 영상이 30fps 로 끊김 없이 담깁니다. */
  /* 녹화 한 장 — 녹화하는 동안만 화면 캔버스를 720×1280 으로 줄이고,
   *  1080 기준 좌표를 축소해 그립니다. 화면에 붙어 합성되는 캔버스를 그대로 녹화해야
   *  captureStream 이 프레임을 놓치지 않습니다(rAF 가 멈추는 웹뷰에서도 안전). */
  function recordFrame(t) {
    if (!view) return;
    view.draws = (view.draws || 0) + 1;
    var g = view.g, cv = view.canvas;
    if (!g || !cv) return;
    var k = (cv.width || W) / W;
    g.save();
    if (g.setTransform) g.setTransform(k, 0, 0, k, 0, 0);
    else if (g.scale) g.scale(k, k);
    paintFrame(g, W, H, t, view.model, { recording: true });
    g.restore();
  }

  function recordTick() {
    if (!view || !view.recording) return;
    var elapsed = (nowMs() - view.startAt) / 1000;
    view.frames = (view.frames || 0) + 1;
    if (view.progress) {
      try { view.progress(clamp01(elapsed / DUR)); } catch (e) { /* 무시 */ }
    }
    if (elapsed >= DUR) {
      recordFrame(DUR);
      view.recording = false;
      var stopRec = view.recStop;
      view.recStop = null;
      if (typeof stopRec === 'function') stopRec();
      return;
    }
    recordFrame(elapsed);
    view.raf = root.setTimeout(recordTick, Math.round(1000 / FPS));
  }

  function tick(now) {
    if (!view) return;
    /* 녹화 중에는 화면 미리보기 루프를 완전히 멈춥니다(인코더가 프레임을 받을 여유) */
    if (view.recording) { view.raf = 0; return; }
    var elapsed = (now - view.startAt) / 1000;
    if (elapsed >= DUR) {
      paintView(DUR);
      if (view.recording) {
        view.recording = false;
        var stopRec = view.recStop;
        view.recStop = null;
        if (typeof stopRec === 'function') stopRec();
        return;                       /* 녹화 끝 — 마지막 한 장에서 멈춥니다 */
      }
      if (elapsed >= DUR + 0.45) {    /* 미리보기는 잠깐 쉬었다가 다시 재생 */
        view.startAt = now;
        view.hitPinged = false;
        elapsed = 0;
      }
    }
    view.frames = (view.frames || 0) + 1;
    if (!view.hitPinged && elapsed >= T.hit) {
      view.hitPinged = true;
      if (!view.recording && BM.ui && BM.ui.haptic) BM.ui.haptic(24);
    }
    paintView(elapsed);
    if (view.progress) {
      try { view.progress(clamp01(elapsed / DUR)); } catch (e) { /* 무시 */ }
    }
    view.raf = root.requestAnimationFrame ? root.requestAnimationFrame(tick) : 0;
    if (!view.raf) return;
  }

  function mount(canvas, spec, opts) {
    stop();
    if (!canvas || !canvas.getContext) return null;
    var g = canvas.getContext('2d');
    if (!g) return null;
    var model = buildModel(spec);
    model.card = cardCanvas(spec);
    view = {
      node: (opts && opts.node) || null,
      canvas: canvas, g: g, model: model, spec: spec || {},
      startAt: nowMs(), raf: 0, recording: false, recStop: null, hitPinged: false, progress: null
    };
    paintView(0);
    if (root.requestAnimationFrame) view.raf = root.requestAnimationFrame(tick);
    /* bm-v1.168.0 — 무대가 먼저 그려지고 나서 3D를 엽니다(첫 화면이 멈추지 않게). */
    if (typeof root.setTimeout === 'function') {
      root.setTimeout(function () {
        if (!view || view.canvas !== canvas) return;
        stageOpen(view.spec);
      }, 120);
    }
    /* 기본 배경 사진이 늦게 도착하면 카드 한 장을 다시 그립니다(폴백 아트가 찍히지 않게) */
    if (BM.sharecard && typeof BM.sharecard.preloadBgs === 'function') BM.sharecard.preloadBgs();
    if (typeof root.setTimeout === 'function') {
      root.setTimeout(function () {
        if (!view || view.canvas !== canvas) return;
        var card = cardCanvas(view.spec);
        if (card) view.model.card = card;
      }, 700);
    }
    return view;
  }

  function replay() {
    if (!view) return false;
    view.startAt = nowMs();
    view.hitPinged = false;
    if (!view.raf && root.requestAnimationFrame) view.raf = root.requestAnimationFrame(tick);
    return true;
  }

  function stop() {
    if (!view) return;
    stopLoop();
    if (view.recStop) { try { view.recStop(); } catch (e) { /* 무시 */ } }
    view = null;
    stageClose();          /* bm-v1.168.0 — 3D 무대(WebGL)도 함께 닫습니다 */
  }

  function isOn() { return !!view; }

  /* ---------- 영상 저장 · 공유 ---------- */
  function saveVideo(node, spec, btn) {
    return new Promise(function (resolve) {
      if (btn && btn.dataset && btn.dataset.busy === '1') { resolve({ ok: false, reason: 'busy' }); return; }
      var canvas = node ? node.querySelector('.sc__vcanvas') : null;
      var label = btn ? btn.querySelector('span') : null;
      var was = label ? label.textContent : '';
      function lock(text) {
        if (btn) { btn.dataset.busy = '1'; btn.disabled = true; }
        if (label) label.textContent = text;
      }
      function unlock() {
        if (btn) { btn.dataset.busy = '0'; btn.disabled = false; }
        if (label) label.textContent = was || '영상 저장 · 인스타 공유';
      }

      if (!canvas) { resolve({ ok: false, reason: 'no_canvas' }); return; }
      if (!view || view.canvas !== canvas) {
        /* 패널이 방금 다시 그려졌으면 여기서 한 번 붙입니다 */
        mount(canvas, spec, { node: node });
      }
      if (!view) { resolve({ ok: false, reason: 'no_view' }); return; }
      /* bm-v1.168.0 — 녹화 직전에 3D 무대를 한 번 확인합니다(패널을 연 직후 바로 저장해도 3D가 나오게) */
      if (!stage) stageOpen(spec || view.spec);

      var fresh = cardCanvas(spec);
      if (fresh) view.model.card = fresh;

      lock('영상 만드는 중… 0%');
      view.progress = function (p) {
        if (label) label.textContent = '영상 만드는 중… ' + Math.round(p * 100) + '%';
      };
      /* 안전장치 — 어떤 이유로든 녹화가 끝나지 않으면 4초+4초 뒤 스스로 닫습니다 */
      var guard = root.setTimeout(function () {
        if (!view || !view.recording) return;
        view.recording = false;
        var st = view.recStop;
        view.recStop = null;
        if (typeof st === 'function') st();
      }, (DUR + 4) * 1000);
      view.recGuard = guard;
      /* 녹화하는 동안만 화면 캔버스를 720×1280(같은 9:16)으로 — 인스타 업로드에 충분하고
       *  인코딩이 가볍습니다. 끝나면 1080×1920 으로 되돌려 정착 프레임을 그립니다. */
      var recCanvas = canvas;
      if (canvas) {
        canvas.width = 720;
        canvas.height = 1280;
        recordFrame(0);
      }

      /* 한 번 녹화를 시도합니다 — 시각표 처음부터 다시 */
      function attempt(mime) {
        if (!view) return Promise.resolve({ ok: false, reason: 'no_view' });
        view.recording = true;
        view.startAt = nowMs();
        view.hitPinged = false;
        stopLoop();
        root.setTimeout(recordTick, Math.round(1000 / FPS));
        return recordPass(recCanvas, {
          started: function () {},
          onStream: function (stream) {
            if (!view) return;
            try { view.recTrack = stream.getVideoTracks()[0] || null; } catch (e3) { view.recTrack = null; }
          },
          stopHolder: function (stopFn) { if (view) view.recStop = stopFn; }
        }, mime);
      }
      /* mp4 계열이 브라우저에 있다고 해도 실제로 빈 파일이 나오는 기기가 있어,
       *  한 번 비면 webm(vp9)으로 스스로 한 번 더 시도합니다. */
      function good(res) {
        return !!(res && res.ok && res.span && res.span >= (DUR - 1) * 1000);
      }
      attempt('').then(function (first) {
        if (good(first)) return first;
        if (!view) return first;
        return attempt('video/webm;codecs=vp9').then(function (second) {
          return good(second) ? second : (first && first.ok ? first : second);
        });
      }).then(function (res) {
        if (view) {
          view.progress = null;
          view.recording = false;
          view.recStop = null;
          if (view.recGuard && root.clearTimeout) { try { root.clearTimeout(view.recGuard); } catch (e0) { /* 무시 */ } }
          view.recGuard = null;
          view.raf = 0;
          if (view.canvas && view.canvas.width !== W) {
            view.canvas.width = W;
            view.canvas.height = H;
          }
          paintView(DUR);          /* 화면에는 정착 프레임을 남깁니다 */
        }
        if (res && res.ok && res.span && res.span < (DUR - 1) * 1000) {
          res = { ok: false, reason: 'short', mime: res.mime };
        }
        if (res && res.ok) {
          var name = burstName((BM.util && BM.util.ymd ? BM.util.ymd() : ''), res.ext);
          return shareBlob(res.blob, name, res.mime).then(function (out) {
            unlock();
            if (BM.ui) {
              BM.ui.haptic(12);
              if (out && out.ok) BM.ui.toast(out.canceled ? '공유를 취소했어요' : (out.shared ? '공유 창을 열었어요' : '영상을 저장했어요'));
              else BM.ui.toast('영상을 저장하지 못했어요', 'error');
            }
            resolve({ ok: !!(out && out.ok), shared: !!(out && out.shared), name: name, mime: res.mime });
          });
        }
        /* 녹화를 못 하는 브라우저 — 정착 프레임을 PNG 로 (안내 토스트) */
        unlock();
        var png = node.querySelector('.sc__vcanvas');
        if (png) paintFrame(png.getContext('2d'), W, H, DUR, view ? view.model : buildModel(spec));
        if (BM.ui && BM.ui.toast) BM.ui.toast('이 브라우저는 영상 녹화가 안 돼서 PNG로 저장할게요');
        if (png && BM.sharecard && typeof BM.sharecard.saveOrShare === 'function') {
          BM.sharecard.saveOrShare(png, {
            name: burstName((BM.util && BM.util.ymd ? BM.util.ymd() : ''), 'png').replace('.png', '-still.png'),
            mode: 'today', title: '셔틀릭스 오늘 운동'
          }).then(function (out2) { resolve({ ok: !!(out2 && out2.ok), fallback: 'png', reason: res && res.reason }); });
          return;
        }
        resolve({ ok: false, reason: (res && res.reason) || 'unsupported' });
      });
    });
  }

  BM.sharevideo = {
    W: W, H: H, DUR: DUR, FPS: FPS, T: T,
    MIMES: MIMES,
    stageOf: stageOf, shuttleSquash: shuttleSquash, shakeAt: shakeAt,
    /* bm-v1.186.0 — 폭발 직후 문구·기록이 사방으로 퍼져 카드 자리에 정착하는 연출 */
    paintSmashSettle: paintSmashSettle,
    cardReveal: cardReveal, badgePop: badgePop, popOf: popOf, liven: liven,
    buildModel: buildModel, paintFrame: paintFrame, cardCanvas: cardCanvas,
    pickMime: pickMime, extOf: extOf, burstName: burstName,
    recordPass: recordPass, shareBlob: shareBlob,
    panelHtml: panelHtml, summaryText: summaryText,
    mount: mount, replay: replay, stop: stop, isOn: isOn,
    /* bm-v1.168.0 — 3D 무대(진짜 라켓 스매시) 점검·테스트용 */
    STAGE: STAGE, stageOpen: stageOpen, stageClose: stageClose, stageArmAt: stageArmAt,
    _stage: function () { return stage; },
    saveVideo: saveVideo,
    _view: function () { return view; }
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
