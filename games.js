/* Ek oyunlar: Sudoku, Hafıza Kartları, XOX */
(function () {
  'use strict';
  const icon = n => (window.ICON ? window.ICON(n) : '‹');
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const fmt = s => String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
  const lsGet = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* yok say */ } };
  const header = (title, sub) => `<div class="chess-top"><button class="icon-btn dark" data-a="closeGame" aria-label="Geri">${icon('chevL')}</button><div><h2>${title}</h2><p>${sub}</p></div></div>`;

  // ================= SUDOKU =================
  const SD = { g: null, sol: null, giv: null, sel: -1, level: 1, mistakes: 0, hints: 0, start: 0, end: 0, timer: null };
  let sdRoot = null;
  const peersOf = i => { const r = Math.floor(i / 9), c = i % 9, br = r - r % 3, bc = c - c % 3, out = new Set(); for (let k = 0; k < 9; k++) { out.add(r * 9 + k); out.add(k * 9 + c); out.add((br + Math.floor(k / 3)) * 9 + bc + k % 3); } out.delete(i); return [...out]; };
  const PEERS = [...Array(81).keys()].map(peersOf);
  const cands = (g, i) => { const used = new Set(PEERS[i].map(p => g[p])); const out = []; for (let v = 1; v <= 9; v++) if (!used.has(v)) out.push(v); return out; };
  function fill(g) {
    let idx = -1, best = null;
    for (let i = 0; i < 81; i++) if (!g[i]) { const c = cands(g, i); if (!best || c.length < best.length) { best = c; idx = i; if (!c.length) return false; } }
    if (idx < 0) return true;
    for (const v of shuffle(best)) { g[idx] = v; if (fill(g)) return true; }
    g[idx] = 0; return false;
  }
  function count(g, limit) {
    let idx = -1, best = null;
    for (let i = 0; i < 81; i++) if (!g[i]) { const c = cands(g, i); if (!best || c.length < best.length) { best = c; idx = i; if (!c.length) return 0; } }
    if (idx < 0) return 1;
    let n = 0;
    for (const v of best) { g[idx] = v; n += count(g, limit - n); if (n >= limit) break; }
    g[idx] = 0; return n;
  }
  function newSudoku() {
    const sol = Array(81).fill(0); fill(sol);
    const g = sol.slice(), holes = [0, 38, 47, 53][SD.level];
    let removed = 0;
    for (const i of shuffle([...Array(81).keys()])) {
      if (removed >= holes) break;
      const keep = g[i]; g[i] = 0;
      if (count(g.slice(), 2) !== 1) g[i] = keep; else removed++;
    }
    Object.assign(SD, { g, sol, giv: g.map(Boolean), sel: -1, mistakes: 0, hints: 0, start: Date.now(), end: 0 });
  }
  const sdDone = () => SD.g.every((v, i) => v === SD.sol[i]);
  function sdDraw() {
    if (!sdRoot) return;
    const selV = SD.sel >= 0 ? SD.g[SD.sel] : 0, peers = SD.sel >= 0 ? PEERS[SD.sel] : [];
    const left = v => 9 - SD.g.filter((x, i) => x === v && x === SD.sol[i]).length;
    let cells = '';
    for (let i = 0; i < 81; i++) {
      const r = Math.floor(i / 9), c = i % 9, v = SD.g[i], cls = ['sd-c'];
      if (c % 3 === 2 && c < 8) cls.push('br'); if (r % 3 === 2 && r < 8) cls.push('bb');
      if (SD.giv[i]) cls.push('giv'); else if (v && v !== SD.sol[i]) cls.push('bad'); else if (v) cls.push('usr');
      if (i === SD.sel) cls.push('sel'); else if (selV && v === selV) cls.push('same'); else if (peers.includes(i)) cls.push('peer');
      cells += `<button class="${cls.join(' ')}" data-g="cell" data-v="${i}">${v || ''}</button>`;
    }
    const done = sdDone(), el = Math.round(((SD.end || Date.now()) - SD.start) / 1000);
    sdRoot.innerHTML = `<div class="chess">${header('Sudoku', 'Her satır, sütun ve 3×3 kutuda 1–9')}
      <div class="seg small">${[[1, 'Kolay'], [2, 'Orta'], [3, 'Zor']].map(([v, l]) => `<button class="${SD.level === v ? 'on' : ''}" data-g="level" data-v="${v}">${l}</button>`).join('')}</div>
      <div class="chess-status ${done ? 'over' : ''}">${done ? `Tebrikler! 🎉 Süre ${fmt(el)}` : `⏱ <span id="sdTime">${fmt(el)}</span> · Hata: ${SD.mistakes} · İpucu: ${SD.hints}`}</div>
      <div class="sd-grid">${cells}</div>
      <div class="sd-pad">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(v => `<button data-g="num" data-v="${v}" ${left(v) <= 0 ? 'disabled' : ''}><b>${v}</b><small>${Math.max(0, left(v))}</small></button>`).join('')}</div>
      <div class="chess-actions"><button class="btn ghost" data-g="new">Yeni Oyun</button><button class="btn ghost" data-g="erase">Sil</button><button class="btn ghost" data-g="hint">İpucu</button></div></div>`;
  }
  function sdAct(k, v) {
    if (k === 'level') { SD.level = +v; newSudoku(); }
    else if (k === 'new') newSudoku();
    else if (k === 'cell') SD.sel = +v;
    else if (!sdDone() && SD.sel >= 0 && !SD.giv[SD.sel]) {
      if (k === 'num') { SD.g[SD.sel] = +v; if (+v !== SD.sol[SD.sel]) SD.mistakes++; }
      else if (k === 'erase') SD.g[SD.sel] = 0;
      else if (k === 'hint' && SD.g[SD.sel] !== SD.sol[SD.sel]) { SD.g[SD.sel] = SD.sol[SD.sel]; SD.hints++; }
    }
    if (!SD.end && sdDone()) SD.end = Date.now();
    sdDraw();
  }
  const sudoku = {
    mount(el) {
      sdRoot = el; if (!SD.g) newSudoku();
      el.addEventListener('click', e => { const b = e.target.closest('[data-g]'); if (b) sdAct(b.dataset.g, b.dataset.v); });
      sdDraw();
      clearInterval(SD.timer);
      SD.timer = setInterval(() => { const t = sdRoot && sdRoot.querySelector('#sdTime'); if (t && !SD.end) t.textContent = fmt(Math.round((Date.now() - SD.start) / 1000)); }, 1000);
    },
    unmount() { sdRoot = null; clearInterval(SD.timer); },
  };

  // ================= HAFIZA KARTLARI =================
  const EMO = ['🍎', '🚀', '🎸', '⚽', '🐱', '🌵', '🍕', '🎲', '🦊', '🌈', '⭐', '🍩', '🐙', '🎈', '🍉'];
  const LV = { 1: { pairs: 6, cols: 4 }, 2: { pairs: 8, cols: 4 }, 3: { pairs: 10, cols: 5 } };
  const MM = { level: 2, cards: [], open: [], moves: 0, start: 0, end: 0, lock: false, timer: null, best: false };
  let mmRoot = null;
  function newMemory() {
    const n = LV[MM.level].pairs, pick = shuffle(EMO.slice()).slice(0, n);
    Object.assign(MM, { cards: shuffle(pick.concat(pick)).map(e => ({ e, up: false, ok: false })), open: [], moves: 0, start: 0, end: 0, lock: false, best: false });
  }
  const bestKey = () => 'coin_best_memory_' + MM.level;
  function mmDraw() {
    if (!mmRoot) return;
    const won = MM.cards.every(c => c.ok), el = MM.start ? Math.round(((MM.end || Date.now()) - MM.start) / 1000) : 0;
    const best = lsGet(bestKey());
    mmRoot.innerHTML = `<div class="chess">${header('Hafıza Kartları', 'Aynı resimli kartları eşleştir')}
      <div class="seg small">${[[1, 'Kolay'], [2, 'Orta'], [3, 'Zor']].map(([v, l]) => `<button class="${MM.level === v ? 'on' : ''}" data-g="level" data-v="${v}">${l}</button>`).join('')}</div>
      <div class="chess-status ${won ? 'over' : ''}">${won ? `Tebrikler! 🎉 ${MM.moves} hamle · ${fmt(el)}${MM.best ? ' · Yeni rekor!' : ''}` : `Hamle: ${MM.moves} · ⏱ <span id="mmTime">${fmt(el)}</span>`}</div>
      <div class="mm-grid" style="grid-template-columns:repeat(${LV[MM.level].cols},1fr)">${MM.cards.map((c, i) => `<button class="mm-card ${c.up || c.ok ? 'up' : ''} ${c.ok ? 'ok' : ''}" data-g="card" data-v="${i}"><span class="mm-in"><span class="mm-f">${c.e}</span><span class="mm-b">?</span></span></button>`).join('')}</div>
      <p class="muted center">${best ? `En iyi skor: ${best} hamle` : 'Henüz rekor yok'}</p>
      <div class="chess-actions one"><button class="btn ghost" data-g="new">Yeni Oyun</button></div></div>`;
  }
  function mmAct(k, v) {
    if (k === 'level') { MM.level = +v; newMemory(); return mmDraw(); }
    if (k === 'new') { newMemory(); return mmDraw(); }
    if (k !== 'card' || MM.lock) return;
    const c = MM.cards[+v]; if (c.up || c.ok) return;
    if (!MM.start) MM.start = Date.now();
    c.up = true; MM.open.push(+v);
    if (MM.open.length === 2) {
      MM.moves++;
      const [a, b] = MM.open.map(i => MM.cards[i]);
      if (a.e === b.e) { a.ok = b.ok = true; MM.open = []; }
      else { MM.lock = true; setTimeout(() => { a.up = b.up = false; MM.open = []; MM.lock = false; mmDraw(); }, 750); }
    }
    if (MM.cards.every(x => x.ok) && !MM.end) {
      MM.end = Date.now();
      const best = +lsGet(bestKey()) || 0; if (!best || MM.moves < best) { lsSet(bestKey(), MM.moves); MM.best = true; }
    }
    mmDraw();
  }
  const memory = {
    mount(el) {
      mmRoot = el; if (!MM.cards.length) newMemory();
      el.addEventListener('click', e => { const b = e.target.closest('[data-g]'); if (b) mmAct(b.dataset.g, b.dataset.v); });
      mmDraw();
      clearInterval(MM.timer);
      MM.timer = setInterval(() => { const t = mmRoot && mmRoot.querySelector('#mmTime'); if (t && MM.start && !MM.end) t.textContent = fmt(Math.round((Date.now() - MM.start) / 1000)); }, 1000);
    },
    unmount() { mmRoot = null; clearInterval(MM.timer); },
  };

  // ================= XOX =================
  const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
  const XO = { b: Array(9).fill(''), turn: 'X', starter: 'X', mode: 'ai', level: 2, score: { X: 0, O: 0, D: 0 }, counted: false, gid: 0 };
  let xoRoot = null;
  const winner = b => { for (const l of LINES) if (b[l[0]] && b[l[0]] === b[l[1]] && b[l[1]] === b[l[2]]) return { p: b[l[0]], line: l }; return b.every(Boolean) ? { p: 'D', line: [] } : null; };
  function minimax(b, p, depth) {
    const w = winner(b);
    if (w) return w.p === 'O' ? 10 - depth : w.p === 'X' ? depth - 10 : 0;
    let best = p === 'O' ? -99 : 99;
    for (let i = 0; i < 9; i++) if (!b[i]) {
      b[i] = p; const s = minimax(b, p === 'O' ? 'X' : 'O', depth + 1); b[i] = '';
      best = p === 'O' ? Math.max(best, s) : Math.min(best, s);
    }
    return best;
  }
  function aiMove() {
    const free = XO.b.map((v, i) => (v ? -1 : i)).filter(i => i >= 0);
    if (XO.level === 1 && Math.random() < 0.55) return free[Math.floor(Math.random() * free.length)];
    let best = -99, moves = [];
    for (const i of free) { XO.b[i] = 'O'; const s = minimax(XO.b, 'X', 1); XO.b[i] = ''; if (s > best) { best = s; moves = [i]; } else if (s === best) moves.push(i); }
    return moves[Math.floor(Math.random() * moves.length)];
  }
  function xoPlay(i) {
    if (XO.b[i] || winner(XO.b)) return;
    XO.b[i] = XO.turn; XO.turn = XO.turn === 'X' ? 'O' : 'X';
    xoCheck(); xoDraw();
    if (XO.mode === 'ai' && XO.turn === 'O' && !winner(XO.b)) {
      const gid = XO.gid;
      setTimeout(() => { if (gid !== XO.gid) return; const m = aiMove(); XO.b[m] = 'O'; XO.turn = 'X'; xoCheck(); xoDraw(); }, 350);
    }
  }
  function xoCheck() { const w = winner(XO.b); if (w && !XO.counted) { XO.score[w.p]++; XO.counted = true; } }
  function xoNew(resetScore) {
    XO.gid++; XO.b = Array(9).fill(''); XO.counted = false;
    if (resetScore) { XO.score = { X: 0, O: 0, D: 0 }; XO.starter = 'X'; } else XO.starter = XO.starter === 'X' ? 'O' : 'X';
    XO.turn = XO.starter;
    if (XO.mode === 'ai' && XO.turn === 'O') { const m = aiMove(); XO.b[m] = 'O'; XO.turn = 'X'; }
  }
  function xoDraw() {
    if (!xoRoot) return;
    const w = winner(XO.b), ai = XO.mode === 'ai';
    const name = p => (ai ? (p === 'X' ? 'Sen' : 'Bilgisayar') : p);
    const status = w ? (w.p === 'D' ? 'Berabere 🤝' : `${name(w.p)} kazandı! 🎉`) : ai ? (XO.turn === 'X' ? 'Sıra sende (X)' : 'Bilgisayar düşünüyor…') : `Sıra: ${XO.turn}`;
    xoRoot.innerHTML = `<div class="chess">${header('XOX', ai ? 'Bilgisayara karşı' : 'İki oyunculu')}
      <div class="seg"><button class="${ai ? 'on' : ''}" data-g="mode" data-v="ai">Bilgisayara Karşı</button><button class="${ai ? '' : 'on'}" data-g="mode" data-v="pvp">2 Oyunculu</button></div>
      ${ai ? `<div class="seg small">${[[1, 'Kolay'], [2, 'Yenilmez']].map(([v, l]) => `<button class="${XO.level === v ? 'on' : ''}" data-g="level" data-v="${v}">${l}</button>`).join('')}</div>` : ''}
      <div class="chess-status ${w ? 'over' : ''}">${status}</div>
      <div class="xo-score"><span><b class="x">X</b> ${name('X')}<em>${XO.score.X}</em></span><span>Berabere<em>${XO.score.D}</em></span><span><b class="o">O</b> ${name('O')}<em>${XO.score.O}</em></span></div>
      <div class="xo-grid">${XO.b.map((v, i) => `<button class="xo-c ${w && w.line.includes(i) ? 'win' : ''}" data-g="cell" data-v="${i}"><span class="${v === 'X' ? 'x' : 'o'}">${v}</span></button>`).join('')}</div>
      <div class="chess-actions two"><button class="btn primary" data-g="next">${w ? 'Yeni Tur' : 'Yeniden Başla'}</button><button class="btn ghost" data-g="reset">Skoru Sıfırla</button></div></div>`;
  }
  function xoAct(k, v) {
    if (k === 'cell') { if (XO.mode === 'ai' && XO.turn === 'O') return; xoPlay(+v); return; }
    if (k === 'mode') { XO.mode = v; xoNew(true); }
    else if (k === 'level') { XO.level = +v; xoNew(true); }
    else if (k === 'next') { if (winner(XO.b)) xoNew(false); else { XO.gid++; XO.b = Array(9).fill(''); XO.counted = false; XO.turn = XO.starter; if (XO.mode === 'ai' && XO.turn === 'O') { const m = aiMove(); XO.b[m] = 'O'; XO.turn = 'X'; } } }
    else if (k === 'reset') xoNew(true);
    xoDraw();
  }
  const xox = {
    mount(el) { xoRoot = el; el.addEventListener('click', e => { const b = e.target.closest('[data-g]'); if (b) xoAct(b.dataset.g, b.dataset.v); }); xoDraw(); },
    unmount() { xoRoot = null; },
  };

  window.GamesUI = { sudoku, memory, xox };
})();
