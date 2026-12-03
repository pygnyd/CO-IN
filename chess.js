/* Satranç: kural motoru + basit yapay zeka + arayüz */
(function () {
  'use strict';

  const KN = [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]];
  const KG = [[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]];
  const ORTH = [[-1,0],[1,0],[0,-1],[0,1]];
  const DIAG = [[-1,-1],[-1,1],[1,-1],[1,1]];
  const colorOf = p => (p === p.toUpperCase() ? 'w' : 'b');
  const opp = c => (c === 'w' ? 'b' : 'w');
  const inB = (r, c) => r >= 0 && r < 8 && c >= 0 && c < 8;

  function startState() {
    const s = 'rnbqkbnrpppppppp' + '.'.repeat(32) + 'PPPPPPPPRNBQKBNR';
    return { b: s.split('').map(c => (c === '.' ? null : c)), turn: 'w', cas: { K: 1, Q: 1, k: 1, q: 1 }, ep: -1 };
  }

  function attacked(b, sq, by) {
    const r = sq >> 3, c = sq & 7;
    const W = by === 'w';
    const pr = W ? r + 1 : r - 1, pawn = W ? 'P' : 'p';
    if (pr >= 0 && pr < 8) {
      if (c > 0 && b[pr * 8 + c - 1] === pawn) return true;
      if (c < 7 && b[pr * 8 + c + 1] === pawn) return true;
    }
    const kn = W ? 'N' : 'n', kg = W ? 'K' : 'k';
    for (const [dr, dc] of KN) { const rr = r + dr, cc = c + dc; if (inB(rr, cc) && b[rr * 8 + cc] === kn) return true; }
    for (const [dr, dc] of KG) { const rr = r + dr, cc = c + dc; if (inB(rr, cc) && b[rr * 8 + cc] === kg) return true; }
    const R = W ? 'R' : 'r', B = W ? 'B' : 'b', Q = W ? 'Q' : 'q';
    for (const [dr, dc] of ORTH) {
      let rr = r + dr, cc = c + dc;
      while (inB(rr, cc)) { const p = b[rr * 8 + cc]; if (p) { if (p === R || p === Q) return true; break; } rr += dr; cc += dc; }
    }
    for (const [dr, dc] of DIAG) {
      let rr = r + dr, cc = c + dc;
      while (inB(rr, cc)) { const p = b[rr * 8 + cc]; if (p) { if (p === B || p === Q) return true; break; } rr += dr; cc += dc; }
    }
    return false;
  }

  function pseudo(s) {
    const { b, turn } = s, mv = [];
    const add = (f, t, promo) => {
      if (promo) for (const pr of ['q', 'r', 'b', 'n']) mv.push({ f, t, pr });
      else mv.push({ f, t });
    };
    for (let sq = 0; sq < 64; sq++) {
      const p = b[sq];
      if (!p || colorOf(p) !== turn) continue;
      const t = p.toLowerCase(), r = sq >> 3, c = sq & 7;
      if (t === 'p') {
        const d = turn === 'w' ? -1 : 1, sr = turn === 'w' ? 6 : 1, lr = turn === 'w' ? 0 : 7, r1 = r + d;
        if (r1 < 0 || r1 > 7) continue;
        const one = r1 * 8 + c;
        if (!b[one]) {
          add(sq, one, r1 === lr);
          const two = (r + 2 * d) * 8 + c;
          if (r === sr && !b[two]) mv.push({ f: sq, t: two, dbl: 1 });
        }
        for (const dc of [-1, 1]) {
          const cc = c + dc; if (cc < 0 || cc > 7) continue;
          const to = r1 * 8 + cc;
          if (b[to] && colorOf(b[to]) !== turn) add(sq, to, r1 === lr);
          else if (to === s.ep) mv.push({ f: sq, t: to, ep: 1 });
        }
      } else if (t === 'n' || t === 'k') {
        for (const [dr, dc] of (t === 'n' ? KN : KG)) {
          const rr = r + dr, cc = c + dc; if (!inB(rr, cc)) continue;
          const to = rr * 8 + cc;
          if (!b[to] || colorOf(b[to]) !== turn) mv.push({ f: sq, t: to });
        }
        if (t === 'k') {
          const W = turn === 'w', home = W ? 60 : 4, en = opp(turn), rook = W ? 'R' : 'r';
          if (sq === home && !attacked(b, home, en)) {
            if (s.cas[W ? 'K' : 'k'] && b[home + 3] === rook && !b[home + 1] && !b[home + 2] &&
                !attacked(b, home + 1, en) && !attacked(b, home + 2, en)) mv.push({ f: sq, t: home + 2, cs: 1 });
            if (s.cas[W ? 'Q' : 'q'] && b[home - 4] === rook && !b[home - 1] && !b[home - 2] && !b[home - 3] &&
                !attacked(b, home - 1, en) && !attacked(b, home - 2, en)) mv.push({ f: sq, t: home - 2, cs: 1 });
          }
        }
      } else {
        const dirs = t === 'r' ? ORTH : t === 'b' ? DIAG : ORTH.concat(DIAG);
        for (const [dr, dc] of dirs) {
          let rr = r + dr, cc = c + dc;
          while (inB(rr, cc)) {
            const to = rr * 8 + cc;
            if (!b[to]) mv.push({ f: sq, t: to });
            else { if (colorOf(b[to]) !== turn) mv.push({ f: sq, t: to }); break; }
            rr += dr; cc += dc;
          }
        }
      }
    }
    return mv;
  }

  function make(s, m) {
    const b = s.b.slice(), p = b[m.f];
    b[m.t] = p; b[m.f] = null;
    if (m.ep) b[(m.f >> 3) * 8 + (m.t & 7)] = null;
    if (m.pr) b[m.t] = s.turn === 'w' ? m.pr.toUpperCase() : m.pr;
    if (m.cs) {
      const map = { 62: [63, 61], 58: [56, 59], 6: [7, 5], 2: [0, 3] };
      const [a, z] = map[m.t]; b[z] = b[a]; b[a] = null;
    }
    const cas = { ...s.cas };
    if (p === 'K') cas.K = cas.Q = 0;
    if (p === 'k') cas.k = cas.q = 0;
    for (const q of [m.f, m.t]) { if (q === 63) cas.K = 0; if (q === 56) cas.Q = 0; if (q === 7) cas.k = 0; if (q === 0) cas.q = 0; }
    return { b, turn: opp(s.turn), cas, ep: m.dbl ? (m.f + m.t) / 2 : -1 };
  }

  const kingSq = (b, c) => b.indexOf(c === 'w' ? 'K' : 'k');
  const inCheck = s => attacked(s.b, kingSq(s.b, s.turn), opp(s.turn));
  function legal(s) {
    return pseudo(s).filter(m => { const n = make(s, m); return !attacked(n.b, kingSq(n.b, s.turn), n.turn); });
  }
  function insufficient(b) {
    const ps = b.filter(Boolean).map(p => p.toLowerCase()).filter(p => p !== 'k');
    return ps.length === 0 || (ps.length === 1 && (ps[0] === 'n' || ps[0] === 'b'));
  }

  // ---- Yapay zeka ----
  const V = { p: 100, n: 310, b: 330, r: 500, q: 900, k: 0 };
  function evalW(b) {
    let sc = 0;
    for (let sq = 0; sq < 64; sq++) {
      const p = b[sq]; if (!p) continue;
      const t = p.toLowerCase(), r = sq >> 3, c = sq & 7, w = colorOf(p) === 'w';
      const cent = 3.5 - Math.max(Math.abs(3.5 - r), Math.abs(3.5 - c));
      let v = V[t];
      if (t === 'n' || t === 'b') v += cent * 9;
      else if (t === 'p') { const adv = w ? 6 - r : r - 1; v += adv * 7 + (c >= 2 && c <= 5 ? cent * 5 : 0); }
      else if (t === 'q') v += cent * 2;
      else if (t === 'k') v += (w ? r === 7 : r === 0) ? 10 : 0;
      sc += w ? v : -v;
    }
    return sc;
  }
  function order(ms, b) {
    for (const m of ms) m._o = (b[m.t] ? V[b[m.t].toLowerCase()] * 10 - V[b[m.f].toLowerCase()] : 0) + (m.pr === 'q' ? 800 : 0);
    ms.sort((a, z) => z._o - a._o);
  }
  function search(s, depth, alpha, beta, ply) {
    if (depth === 0) return (s.turn === 'w' ? 1 : -1) * evalW(s.b);
    const ms = legal(s);
    if (!ms.length) return inCheck(s) ? -100000 + ply : 0;
    order(ms, s.b);
    let best = -Infinity;
    for (const m of ms) {
      const v = -search(make(s, m), depth - 1, -beta, -alpha, ply + 1);
      if (v > best) best = v;
      if (v > alpha) alpha = v;
      if (alpha >= beta) break;
    }
    return best;
  }
  function bestMove(s, level) {
    const depth = level === 1 ? 1 : level === 2 ? 2 : 3;
    const jitter = level === 1 ? 80 : level === 2 ? 15 : 4;
    const ms = legal(s); order(ms, s.b);
    let best = null, bestV = -Infinity;
    for (const m of ms) {
      const v = -search(make(s, m), depth - 1, -Infinity, Infinity, 1) + Math.random() * jitter;
      if (v > bestV) { bestV = v; best = m; }
    }
    return best;
  }

  // ---- Notasyon (Türkçe taş harfleri) ----
  const TR = { n: 'A', b: 'F', r: 'K', q: 'V', k: 'Ş' };
  const sqName = i => 'abcdefgh'[i & 7] + (8 - (i >> 3));
  function notation(s, m, all) {
    const p = s.b[m.f], t = p.toLowerCase();
    let str;
    if (m.cs) str = (m.t & 7) === 6 ? 'O-O' : 'O-O-O';
    else {
      const cap = !!s.b[m.t] || m.ep;
      if (t === 'p') str = (cap ? 'abcdefgh'[m.f & 7] + 'x' : '') + sqName(m.t) + (m.pr ? '=' + TR[m.pr] : '');
      else {
        const amb = all.filter(o => o !== m && o.t === m.t && s.b[o.f] === p && o.f !== m.f);
        let dis = '';
        if (amb.length) dis = amb.some(o => (o.f & 7) === (m.f & 7)) ? String(8 - (m.f >> 3)) : 'abcdefgh'[m.f & 7];
        str = TR[t] + dis + (cap ? 'x' : '') + sqName(m.t);
      }
    }
    const n = make(s, m);
    if (inCheck(n)) str += legal(n).length ? '+' : '#';
    return str;
  }

  // ---- Arayüz ----
  const GLYPH = { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' };
  const glyph = p => `<span class="pc ${colorOf(p) === 'w' ? 'pw' : 'pb'}">${GLYPH[p.toLowerCase()]}︎</span>`;

  const G = { hist: [startState()], log: [], lastMoves: [null], mode: 'ai', level: 2, sel: -1, flip: false, thinking: false, promo: null, gid: 0 };
  let root = null;
  const cur = () => G.hist[G.hist.length - 1];

  function statusOf(s) {
    const ms = legal(s), chk = inCheck(s);
    if (!ms.length) return chk ? { over: true, text: (s.turn === 'w' ? 'Siyah' : 'Beyaz') + ' kazandı! Şah mat ♛' } : { over: true, text: 'Pat — berabere' };
    if (insufficient(s.b)) return { over: true, text: 'Yetersiz taş — berabere' };
    const who = s.turn === 'w' ? 'Beyaz' : 'Siyah';
    if (G.thinking) return { over: false, text: 'Bilgisayar düşünüyor…' };
    return { over: false, text: (G.mode === 'ai' ? (s.turn === 'w' ? 'Sıra sende (Beyaz)' : 'Bilgisayarın sırası') : 'Sıra: ' + who) + (chk ? ' — Şah!' : ''), check: chk };
  }

  function captured(b) {
    const start = { p: 8, n: 2, b: 2, r: 2, q: 1 };
    const cnt = { w: { ...start }, b: { ...start } };
    for (const p of b) if (p && p.toLowerCase() !== 'k') cnt[colorOf(p)][p.toLowerCase()]--;
    const list = c => ['q', 'r', 'b', 'n', 'p'].map(t => (c === 'w' ? t.toUpperCase() : t).repeat(Math.max(0, cnt[c][t]))).join('');
    return { byWhite: list('b'), byBlack: list('w') };
  }

  function draw() {
    if (!root) return;
    const s = cur(), st = statusOf(s), ms = st.over ? [] : legal(s);
    const targets = G.sel >= 0 ? ms.filter(m => m.f === G.sel).map(m => m.t) : [];
    const last = G.lastMoves[G.lastMoves.length - 1];
    const kc = st.check || (st.over && inCheck(s)) ? kingSq(s.b, s.turn) : -1;
    const cap = captured(s.b);
    const order = [...Array(64).keys()]; if (G.flip) order.reverse();
    let sqs = '';
    order.forEach((i, idx) => {
      const r = i >> 3, c = i & 7, light = (r + c) % 2 === 0, p = s.b[i];
      const cls = ['sq', light ? 'l' : 'd'];
      if (i === G.sel) cls.push('sel');
      if (last && (i === last.f || i === last.t)) cls.push('last');
      if (i === kc) cls.push('chk');
      const tg = targets.includes(i);
      const showFile = idx >= 56, showRank = idx % 8 === 0;
      sqs += `<button class="${cls.join(' ')}" data-sq="${i}" aria-label="${sqName(i)}">` +
        (showRank ? `<i class="crd rk">${8 - r}</i>` : '') + (showFile ? `<i class="crd fl">${'abcdefgh'[c]}</i>` : '') +
        (p ? glyph(p) : '') + (tg ? `<b class="${p ? 'ring' : 'dot'}"></b>` : '') + `</button>`;
    });
    const capRow = str => str.split('').map(glyph).join('') || '<span class="muted-s">—</span>';
    let movesHtml = '';
    for (let i = 0; i < G.log.length; i += 2) movesHtml += `<span><em>${i / 2 + 1}.</em> ${G.log[i]} ${G.log[i + 1] || ''}</span>`;

    root.innerHTML = `
      <div class="chess">
        <div class="chess-top">
          <button class="icon-btn dark" data-a="closeGame" aria-label="Geri">${window.ICON ? window.ICON('chevL') : '‹'}</button>
          <div><h2>Satranç</h2><p>${G.mode === 'ai' ? 'Bilgisayara karşı' : 'İki oyunculu'}</p></div>
        </div>
        <div class="seg">
          <button class="${G.mode === 'ai' ? 'on' : ''}" data-c="mode" data-v="ai">Bilgisayara Karşı</button>
          <button class="${G.mode === 'pvp' ? 'on' : ''}" data-c="mode" data-v="pvp">2 Oyunculu</button>
        </div>
        ${G.mode === 'ai' ? `<div class="seg small">
          ${[[1, 'Kolay'], [2, 'Orta'], [3, 'Zor']].map(([v, l]) => `<button class="${G.level === v ? 'on' : ''}" data-c="level" data-v="${v}">${l}</button>`).join('')}
        </div>` : ''}
        <div class="chess-status ${st.over ? 'over' : ''} ${st.check ? 'check' : ''}">${st.text}</div>
        <div class="caps">${capRow(G.flip ? cap.byWhite : cap.byBlack)}</div>
        <div class="board-wrap"><div class="board">${sqs}</div>
          ${G.promo ? `<div class="promo"><div><p>Terfi seç</p>${['q', 'r', 'b', 'n'].map(t => `<button data-c="promo" data-v="${t}">${glyph(s.turn === 'w' ? t.toUpperCase() : t)}</button>`).join('')}</div></div>` : ''}
        </div>
        <div class="caps">${capRow(G.flip ? cap.byBlack : cap.byWhite)}</div>
        <div class="chess-actions">
          <button class="btn ghost" data-c="new">Yeni Oyun</button>
          <button class="btn ghost" data-c="undo" ${G.hist.length < 2 ? 'disabled' : ''}>Geri Al</button>
          <button class="btn ghost" data-c="flip">Çevir</button>
        </div>
        <div class="movelist">${movesHtml || '<span class="muted-s">Henüz hamle yok. Beyaz başlar.</span>'}</div>
      </div>`;
    const ml = root.querySelector('.movelist'); if (ml) ml.scrollLeft = ml.scrollWidth;
  }

  function play(m) {
    const s = cur();
    G.log.push(notation(s, m, legal(s)));
    G.hist.push(make(s, m));
    G.lastMoves.push(m);
    G.sel = -1; G.promo = null;
    draw();
    const n = cur();
    if (G.mode === 'ai' && n.turn === 'b' && !statusOf(n).over) {
      G.thinking = true; draw();
      const gid = G.gid;
      setTimeout(() => {
        if (gid !== G.gid) return;
        const bm = bestMove(cur(), G.level);
        G.thinking = false;
        if (bm) play(bm); else draw();
      }, 280);
    }
  }

  function onSquare(i) {
    const s = cur();
    if (G.thinking || statusOf(s).over) return;
    if (G.mode === 'ai' && s.turn === 'b') return;
    if (G.promo) { G.promo = null; draw(); return; }
    if (G.sel >= 0) {
      const cands = legal(s).filter(m => m.f === G.sel && m.t === i);
      if (cands.length > 1) { G.promo = cands; draw(); return; }
      if (cands.length === 1) { play(cands[0]); return; }
    }
    const p = s.b[i];
    G.sel = p && colorOf(p) === s.turn && i !== G.sel ? i : -1;
    draw();
  }

  function onControl(c, v) {
    if (c === 'mode') { if (G.mode !== v) { G.mode = v; reset(); } }
    else if (c === 'level') { G.level = +v; }
    else if (c === 'new') reset();
    else if (c === 'flip') G.flip = !G.flip;
    else if (c === 'promo') { const m = G.promo && G.promo.find(x => x.pr === v); if (m) { play(m); return; } }
    else if (c === 'undo') {
      if (G.thinking) return;
      G.gid++;
      let n = G.mode === 'ai' ? (cur().turn === 'w' ? 2 : 1) : 1;
      while (n-- > 0 && G.hist.length > 1) { G.hist.pop(); G.log.pop(); G.lastMoves.pop(); }
      G.sel = -1; G.promo = null;
    }
    draw();
  }
  function reset() { G.gid++; G.hist = [startState()]; G.log = []; G.lastMoves = [null]; G.sel = -1; G.promo = null; G.thinking = false; }

  window.ChessUI = {
    mount(el) {
      root = el;
      el.addEventListener('click', e => {
        const sq = e.target.closest('[data-sq]');
        if (sq) { onSquare(+sq.dataset.sq); return; }
        const c = e.target.closest('[data-c]');
        if (c) onControl(c.dataset.c, c.dataset.v);
      });
      draw();
    },
    unmount() { root = null; },
  };
})();
