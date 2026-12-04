/* CO-IN — Ofis ekibi mini uygulaması (tarayıcıda çalışır, veriler localStorage'da) */
(function () {
  'use strict';

  const CFG = window.COIN_CONFIG || { users: [], duty: {}, dutyRotation: [], iterations: 150000 };
  const SESSION_KEY = 'coin_session_v2';
  const dataKey = uid => 'coin_data_v2_' + uid;
  let U = null; // giriş yapan kullanıcı (config kaydı)
  let S = null; // bu kullanıcının bu cihazdaki verileri
  const UI = { tab: 'home', weekOffset: 0, calMonth: null, selDate: null, calTab: 'cal', chatTab: 'chat', channel: 'all', gameOpen: false, search: '', searchOpen: false };

  // ---------- yardımcılar ----------
  const $ = s => document.querySelector(s);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  function hash(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  const lsGet = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } };
  const lsDel = k => { try { localStorage.removeItem(k); } catch (e) { /* yok say */ } };
  function save() { if (U && !lsSet(dataKey(U.id), JSON.stringify(S))) toast('Kayıt alanı dolu — fotoğrafı küçültmeyi deneyin'); }
  function emptyData() { return { v: 2, photo: null, team: '', attendance: {}, dutyManual: {}, chats: { payment: [], dunning: [], invoicing: [], all: [] }, announcements: [], tasks: [] }; }
  function loadData(uid) {
    let d = null; try { d = JSON.parse(lsGet(dataKey(uid))); } catch (e) { d = null; }
    const base = emptyData();
    if (!d || typeof d !== 'object') return base;
    const chats = { ...base.chats, ...(d.chats || {}) };
    if (chats.collection) { chats.payment = chats.collection.concat(chats.payment || []); delete chats.collection; } // eski ad
    if (d.team === 'collection') d.team = 'payment';
    return { ...base, ...d, chats, dutyManual: d.dutyManual || {} };
  }

  const MONTHS = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
  const DS = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];
  const DL = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'];
  const wd = d => (d.getDay() + 6) % 7;
  const ymd = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const parse = ds => { const [y, m, d] = ds.split('-').map(Number); return new Date(y, m - 1, d); };
  const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  const today = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
  const hhmm = ts => { const d = new Date(ts); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
  function relLabel(ts) {
    const d = new Date(ts); d.setHours(0, 0, 0, 0);
    const diff = Math.round((today() - d) / 864e5);
    if (diff <= 0) return hhmm(ts);
    if (diff === 1) return 'Dün';
    if (diff < 7) return DS[wd(d)];
    return d.getDate() + ' ' + MONTHS[d.getMonth()].slice(0, 3);
  }
  const longDate = d => `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}, ${DL[wd(d)]}`;
  // Kullanıcı adı karşılaştırması: büyük/küçük harf, Türkçe karakter ve boşluk farkı önemsiz
  const normName = s => String(s).toLocaleLowerCase('tr')
    .replace(/[çğıöşüâîû]/g, c => ({ ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u', â: 'a', î: 'i', û: 'u' }[c]))
    .normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]/g, '');

  // ---------- ikonlar ----------
  const P = {
    home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>',
    game: '<rect x="2" y="6" width="20" height="12" rx="6"/><path d="M6.5 12h4M8.5 10v4"/><circle cx="15.5" cy="11" r=".9" fill="currentColor"/><circle cx="17.8" cy="13.2" r=".9" fill="currentColor"/>',
    cal: '<rect x="3" y="4.5" width="18" height="17" rx="2.5"/><path d="M16 2.5v4M8 2.5v4M3 10h18"/>',
    chat: '<path d="M21 11.5a8.4 8.4 0 0 1-9 8.4 9 9 0 0 1-4-.9L3 21l1.9-4.6A8.4 8.4 0 0 1 3 11.5 8.5 8.5 0 0 1 12 3a8.4 8.4 0 0 1 9 8.5z"/>',
    bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/>',
    user: '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
    building: '<rect x="4" y="2" width="16" height="20" rx="2"/><path d="M9 22v-4h6v4M8 6h.01M12 6h.01M16 6h.01M8 10h.01M12 10h.01M16 10h.01M8 14h.01M12 14h.01M16 14h.01"/>',
    house: '<path d="m3 9.5 9-7 9 7V20a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 22v-8h6v8"/>',
    chevL: '<path d="m15 18-6-6 6-6"/>',
    chevR: '<path d="m9 18 6-6-6-6"/>',
    arrowR: '<path d="M5 12h14M12 5l7 7-7 7"/>',
    camera: '<path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/>',
    send: '<path d="m22 2-7 20-4-9-9-4z"/><path d="M22 2 11 13"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
    mega: '<path d="m3 11 18-5v12L3 14z"/><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6"/>',
    task: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="m8.5 12 2.5 2.5 4.5-5"/>',
    folder: '<path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>',
    chart: '<path d="M12 20V10M18 20V4M6 20v-4"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
    layers: '<path d="m12 2 10 5-10 5L2 7z"/><path d="m2 17 10 5 10-5M2 12l10 5 10-5"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    dchk: '<path d="M18 6 7 17l-5-5M22 10l-7.5 7.5L13 16"/>',
    lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    trash: '<path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>',
  };
  const ICON = (n, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${P[n] || ''}</svg>`;
  window.ICON = ICON;
  const LOGO = `<svg class="logo-mark" viewBox="0 0 50 36"><rect x="14" y="2" width="32" height="16" rx="7" fill="#e11d2e"/><rect x="4" y="15" width="32" height="17" rx="7" fill="#fff"/></svg>`;

  // ---------- ekip verisi (data.js) ----------
  const TEAMS = {
    payment: { name: 'Payment', fg: '#6d28d9', bg: '#ede9fe' },
    dunning: { name: 'Dunning', fg: '#be123c', bg: '#ffe4e6' },
    invoicing: { name: 'Invoicing', fg: '#1d4ed8', bg: '#dbeafe' },
  };
  const CHANNELS = [
    { id: 'all', name: 'All of Us', desc: 'Tüm operasyon ekibi', color: '#f97316', soft: '#fff1e6' },
    { id: 'payment', name: 'Payment', desc: 'Payment ekibi sohbeti', color: '#7c3aed', soft: '#f1ecff' },
    { id: 'dunning', name: 'Dunning', desc: 'Dunning ekibi sohbeti', color: '#16a34a', soft: '#e7f8ee' },
    { id: 'invoicing', name: 'Invoicing', desc: 'Invoicing ekibi sohbeti', color: '#2563eb', soft: '#e6efff' },
  ];
  const AV_COLORS = ['#6366f1', '#0ea5e9', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#14b8a6', '#f97316', '#3b82f6', '#84cc16', '#a855f7'];

  const me = () => ({ ...U, photo: S.photo, team: TEAMS[S.team] ? S.team : (TEAMS[U.team] ? U.team : '') });
  const people = () => CFG.users.map(u => (U && u.id === U.id ? me() : u));
  const isMe = p => p && U && p.id === U.id;
  const firstName = p => p.name.split(' ')[0];
  // Aynı ilk ada sahip başka kullanıcı varsa soyadın baş harfini ekle (ör. "Murat K.")
  const shortName = p => { const f = firstName(p), parts = p.name.split(' '); return CFG.users.some(u => u.id !== p.id && firstName(u) === f) && parts.length > 1 ? f + ' ' + parts[parts.length - 1][0] + '.' : f; };
  const teamOf = p => (p && TEAMS[p.team] ? p.team : '');
  const byName = n => CFG.users.find(u => normName(u.name) === normName(n));
  const withPhoto = p => (isMe(p) ? me() : p);

  function workdayIndex(d) {
    const days = Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(1970, 0, 5)) / 864e5);
    return Math.floor(days / 7) * 5 + wd(d);
  }
  const isManual = ds => Array.isArray(S.dutyManual[ds]);
  function duty(ds) {
    let names = isManual(ds) ? S.dutyManual[ds] : (CFG.duty && CFG.duty[ds]) || null;
    const rot = CFG.dutyRotation || [];
    if (!names && rot.length) { const d = parse(ds); if (wd(d) < 5) names = rot[((workdayIndex(d) % rot.length) + rot.length) % rot.length]; }
    return (names || []).map(n => byName(n) || { id: 'x-' + n, name: n, team: '' }).map(withPhoto);
  }
  const imOffice = ds => !!S.attendance[ds];
  const channelMembers = id => (id === 'all' ? people() : people().filter(p => p.team === id));

  // ---------- görsel parçalar ----------
  function avatar(p, size = 40, extra = '') {
    const s = `width:${size}px;height:${size}px;`;
    if (p.photo) return `<img class="av ${extra}" style="${s}" src="${p.photo}" alt="">`;
    const ini = p.name.split(' ').map(x => x[0]).slice(0, 2).join('').toLocaleUpperCase('tr');
    const c1 = AV_COLORS[hash(p.name) % AV_COLORS.length];
    return `<div class="av ${extra}" style="${s}background:${c1};font-size:${Math.round(size * 0.38)}px">${esc(ini)}</div>`;
  }
  const pill = t => (TEAMS[t] ? `<span class="pill" style="color:${TEAMS[t].fg};background:${TEAMS[t].bg}">${TEAMS[t].name}</span>` : '');
  const meTag = p => (isMe(p) ? ' <span class="me-tag">Sen</span>' : '');
  const teamLabel = p => (TEAMS[p.team] ? TEAMS[p.team].name : 'Ekip atanmadı');

  function toast(msg) {
    const t = $('#toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('show'), 2400);
  }
  function openModal(html) { const m = $('#modal'); m.innerHTML = `<div class="sheet-modal">${html}</div>`; m.classList.remove('hidden'); }
  function closeModal() { $('#modal').classList.add('hidden'); $('#modal').innerHTML = ''; }

  // ---------- giriş ----------
  const hex = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
  const unhex = h => new Uint8Array(h.match(/../g).map(x => parseInt(x, 16)));
  async function checkPassword(user, pw) {
    if (!window.crypto || !crypto.subtle) throw new Error('nocrypto');
    const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw.normalize('NFC')), 'PBKDF2', false, ['deriveBits']);
    const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: unhex(user.salt), iterations: CFG.iterations }, key, 256);
    const a = hex(bits), b = user.hash; let diff = a.length ^ b.length;
    for (let i = 0; i < Math.min(a.length, b.length); i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
    return diff === 0;
  }
  let loginBusy = false, fails = 0, lockUntil = 0;
  function renderLogin(msg) {
    $('#app').innerHTML = `
      <div class="onb">
        <div class="onb-top">${LOGO}<span class="brand">CO-IN</span></div>
        <form class="onb-card" data-form="login" autocomplete="on">
          <h1>Giriş Yap</h1>
          <p class="muted">Sana verilen kullanıcı adı (ad soyad) ve şifre ile giriş yap.</p>
          <label class="lbl" for="lgUser">Kullanıcı adı</label>
          <input id="lgUser" class="inp" name="username" autocomplete="username" autocapitalize="words" placeholder="Ad Soyad" maxlength="60">
          <label class="lbl" for="lgPass">Şifre</label>
          <div class="pw-wrap"><input id="lgPass" class="inp" type="password" name="password" autocomplete="current-password" placeholder="Şifre" maxlength="60">
            <button type="button" class="pw-eye" data-a="togglePw" aria-label="Şifreyi göster">${ICON('eye')}</button></div>
          <div class="err" id="lgErr">${msg ? esc(msg) : ''}</div>
          <button type="submit" class="btn primary big" id="lgBtn">${ICON('lock')} Giriş Yap</button>
        </form>
      </div>`;
    setTimeout(() => { const u = $('#lgUser'); u && u.focus(); }, 50);
  }
  async function doLogin() {
    if (loginBusy) return;
    const err = m => { $('#lgErr').textContent = m; };
    if (Date.now() < lockUntil) { err(`Çok fazla hatalı deneme. ${Math.ceil((lockUntil - Date.now()) / 1000)} sn sonra tekrar dene.`); return; }
    const name = $('#lgUser').value.trim(), pw = $('#lgPass').value;
    if (!name || !pw) { err('Kullanıcı adı ve şifre gerekli.'); return; }
    loginBusy = true; $('#lgBtn').disabled = true; err('');
    let ok = false; const user = byName(name);
    try {
      // Kullanıcı bulunmasa da aynı süre harcansın diye sahte kontrol yapılır
      ok = await checkPassword(user || { salt: '00'.repeat(16), hash: '' }, pw) && !!user;
    } catch (e) {
      loginBusy = false; $('#lgBtn').disabled = false;
      err('Bu tarayıcı güvenli girişi desteklemiyor. Uygulamayı https adresinden açın.'); return;
    }
    loginBusy = false; $('#lgBtn').disabled = false;
    if (!ok) {
      fails++; if (fails >= 5) { lockUntil = Date.now() + 30000; fails = 0; }
      err('Kullanıcı adı veya şifre hatalı.'); $('#lgPass').value = ''; $('#lgPass').focus(); return;
    }
    fails = 0; startSession(user); toast(`Hoş geldin ${firstName(user)}! 👋`);
  }
  function startSession(user) {
    U = user; S = loadData(user.id); lsSet(SESSION_KEY, user.id);
    Object.assign(UI, { tab: 'home', weekOffset: 0, calMonth: null, selDate: null, gameOpen: false, search: '', searchOpen: false });
    renderShell(); render();
  }
  function logout() {
    lsDel(SESSION_KEY); U = null; S = null; closeModal(); $('#toast').classList.remove('show');
    unmountGames();
    renderLogin();
  }

  // ---------- uygulama iskeleti ----------
  function renderShell() {
    $('#app').innerHTML = `
      <main id="view"></main>
      <nav class="tabbar">
        ${[['home', 'home', 'Ana Sayfa'], ['games', 'game', 'Games'], ['cal', 'cal', 'Takvim'], ['chat', 'chat', 'Chat']].map(([id, ic, l]) =>
          `<button class="tab" data-a="tab" data-v="${id}" id="tab-${id}">${ICON(ic)}<span>${l}</span></button>`).join('')}
      </nav>`;
  }
  function render() {
    if (!U) { renderLogin(); return; }
    if (!$('#view')) renderShell();
    document.querySelectorAll('.tab').forEach(b => b.classList.toggle('on', b.dataset.v === UI.tab));
    const v = $('#view');
    unmountGames();
    if (UI.tab === 'home') v.innerHTML = renderHome();
    else if (UI.tab === 'cal') v.innerHTML = renderCal();
    else if (UI.tab === 'chat') { v.innerHTML = renderChat(); afterChat(); }
    else if (UI.tab === 'games') {
      const g = UI.gameOpen && GAME_UI()[UI.gameOpen];
      if (g) { v.innerHTML = '<div id="gameRoot"></div>'; g.mount($('#gameRoot')); }
      else v.innerHTML = renderGames();
    }
  }
  const GAME_UI = () => ({ chess: window.ChessUI, ...(window.GamesUI || {}) });
  function unmountGames() { Object.values(GAME_UI()).forEach(g => g && g.unmount()); }
  function go(tab) { UI.tab = tab; render(); $('#view').scrollTop = 0; }

  const emptyDuty = ds => `<div class="empty-box">${ICON('shield')}<span>Nöbetçi girilmedi.</span><button class="btn primary sm" data-a="dutyEdit" data-v="${ds}">${ICON('plus')} Nöbetçi Gir</button></div>`;
  const dutyGrid = (list, ds) => (list.length ? `<div class="duty">${list.map(p => `<div class="duty-p">${avatar(p, 44)}<div class="dp-t"><b>${esc(shortName(p))}${meTag(p)}</b>${pill(teamOf(p))}</div></div>`).join('')}</div>` : emptyDuty(ds));

  // ---------- ANA SAYFA ----------
  function renderHome() {
    const u = me(), t0 = today(), tds = ymd(t0);
    const dutyToday = duty(tds);
    const onDuty = dutyToday.some(isMe);
    const monday = addDays(t0, -wd(t0) + UI.weekOffset * 7);
    const week = [...Array(7)].map((_, i) => {
      const d = addDays(monday, i), ds = ymd(d), off = imOffice(ds), isT = ds === tds;
      return `<button class="wk ${isT ? 'today' : ''} ${i > 4 ? 'we' : ''} ${off ? 'mine' : ''}" data-a="openDay" data-v="${ds}">
        <b>${d.getDate()}</b>${ICON(off ? 'building' : 'house')}<small>${off ? 'Ofis' : '—'}</small></button>`;
    }).join('');
    const chatRows = CHANNELS.map(c => {
      const msgs = S.chats[c.id] || [], last = msgs[msgs.length - 1];
      return `<button class="row" data-a="openChannel" data-v="${c.id}">
        <span class="ch-ic" style="background:${c.soft};color:${c.color}">${ICON('users')}</span>
        <span class="row-main"><b>${c.name}</b><small>${last ? esc(last.text) : c.desc}</small></span>
        <span class="row-meta"><small>${last ? relLabel(last.ts) : ''}</small></span>
        ${ICON('chevR', 'chev')}</button>`;
    }).join('');
    const mid = addDays(monday, 3);
    return `
    <section class="hero">
      <div class="topbar">
        <div class="brand-row">${LOGO}<span class="brand">CO-IN</span><span class="brand-sep"></span><span class="brand-sub">CO-IN</span></div>
        <div class="top-actions">
          <button class="icon-btn" data-a="notifs" aria-label="Bildirimler">${ICON('bell')}${onDuty ? '<i class="dot"></i>' : ''}</button>
          <button class="icon-btn" data-a="settings" aria-label="Ayarlar">${ICON('gear')}</button>
        </div>
      </div>
      <div class="profile">
        <div class="pf-av">${avatar(u, 92, 'ring')}<button class="cam" data-a="photo" aria-label="Fotoğraf">${ICON('camera')}</button></div>
        <div><h1>${esc(u.name)}</h1><p>${ICON('users')}<span class="bar"></span>${teamLabel(u)}</p></div>
      </div>
    </section>
    <section class="sheet">
      <div class="quick">
        ${quick('cal', 'Ofis Katılım Takvimi', 'Ofis günlerini gör, katılımını işle', '#7c3aed', '#f4efff', 'goCal')}
        ${quick('shield', 'Nöbet Listesi', 'Günlük nöbet planı ve görevli ekip', '#16a34a', '#ecfaf1', 'goDuty')}
        ${quick('chat', 'Takım Sohbetleri', 'Ekiplerinle iletişim kur, bilgi paylaş', '#2563eb', '#ecf3ff', 'goChat')}
        ${quick('user', 'Profil Düzenle', 'Profil fotoğrafını güncelle', '#f97316', '#fff3ea', 'settings')}
      </div>
      <div class="card">
        <div class="card-h">${ICON('shield', 'h-ic')}<h3>Bugünün Nöbeti</h3><span class="chip-s">${DS[wd(t0)]}, ${t0.getDate()} ${MONTHS[t0.getMonth()]}</span></div>
        ${dutyGrid(dutyToday, tds)}
        ${dutyToday.length ? `<button class="link" data-a="dutyEdit" data-v="${tds}">${ICON('plus')} Nöbetçileri düzenle</button>` : ''}
      </div>
      <div class="card">
        <div class="card-h">${ICON('cal', 'h-ic')}<h3>Ofis Günlerim</h3>
          <div class="mini-nav"><button data-a="week" data-v="-1">${ICON('chevL')}</button><span class="chip-s">${MONTHS[mid.getMonth()]} ${mid.getFullYear()}</span><button data-a="week" data-v="1">${ICON('chevR')}</button></div></div>
        <div class="wk-head">${DS.map(d => `<span>${d}</span>`).join('')}</div>
        <div class="wk-row">${week}</div>
        <button class="link" data-a="goCal">Tüm Katılım Takvimini Gör ${ICON('arrowR')}</button>
      </div>
      <div class="card">
        <div class="card-h">${ICON('chat', 'h-ic')}<h3>Takım Sohbetleri</h3><span class="chip-s">${CHANNELS.length} Sohbet</span></div>
        <div class="rows">${chatRows}</div>
      </div>
    </section>`;
  }
  const quick = (ic, t, d, c, bg, a) => `<button class="qc" style="background:${bg}" data-a="${a}">
      <span class="qc-top"><span class="qc-ic" style="color:${c};background:${c}1f">${ICON(ic)}</span>${ICON('chevR', 'chev')}</span>
      <span class="qc-t"><b>${t}</b><small>${d}</small></span></button>`;

  // ---------- TAKVİM ----------
  function teamHeader(sub, iconName = 'users', right = '') {
    return `<header class="ph">
      <div class="ph-row">
        <span class="ph-ic">${ICON(iconName)}</span>
        <div class="ph-t"><h2>Operasyon Ekibi</h2><p>${people().length} Kişi • ${sub}</p></div>
        ${right || `<button class="ph-me" data-a="settings">${avatar(me(), 40)}</button>`}
      </div>`;
  }
  function renderCal() {
    const tabs = [['cal', 'cal', 'Takvim & Nöbet'], ['team', 'users', `Ekip (${people().length})`], ['rep', 'chart', 'Raporlar']];
    const body = UI.calTab === 'cal' ? calBody() : UI.calTab === 'team' ? teamBody() : reportBody();
    return teamHeader('Ofis Planı ve Nöbet') +
      `<div class="ph-tabs">${tabs.map(([id, ic, l]) => `<button class="${UI.calTab === id ? 'on' : ''}" data-a="calTab" data-v="${id}">${ICON(ic)}<span>${l}</span></button>`).join('')}</div></header>
      <div class="pad">${body}</div>`;
  }
  function calBody() {
    const t0 = today(), tds = ymd(t0);
    if (!UI.calMonth) UI.calMonth = new Date(t0.getFullYear(), t0.getMonth(), 1);
    if (!UI.selDate) UI.selDate = tds;
    const m = UI.calMonth, first = new Date(m.getFullYear(), m.getMonth(), 1);
    const days = new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate();
    let cells = '';
    for (let i = 0; i < wd(first); i++) cells += '<span class="cd empty"></span>';
    for (let d = 1; d <= days; d++) {
      const dt = new Date(m.getFullYear(), m.getMonth(), d), ds = ymd(dt), we = wd(dt) > 4, off = imOffice(ds);
      const hasDuty = duty(ds).length > 0, myDuty = duty(ds).some(isMe);
      cells += `<button class="cd ${we ? 'we' : ''} ${ds === UI.selDate ? 'sel' : ''} ${ds === tds ? 'today' : ''} ${off ? 'mine' : ''}" data-a="selDay" data-v="${ds}">
        <b>${d}</b>${off ? `<small>${ICON('building')}Ofis</small>` : ''}${myDuty ? '<em class="duty-mark">🛡️</em>' : hasDuty ? '<em class="duty-dot"></em>' : ''}</button>`;
    }
    const sd = parse(UI.selDate), mine = imOffice(UI.selDate);
    const dutySel = duty(UI.selDate);
    const nextDays = [1, 2, 3, 4, 5].map(i => addDays(sd, i));
    const monthOffice = Object.keys(S.attendance).filter(k => S.attendance[k] && k.startsWith(ymd(m).slice(0, 7))).length;
    return `
    <div class="card">
      <div class="card-h">${ICON('cal', 'h-ic big')}<div class="h-col"><h3>Ofis Katılım Takvimi</h3><small>Ofise geleceğin günleri işaretle</small></div></div>
      <div class="month-nav"><button data-a="month" data-v="-1">${ICON('chevL')}</button><span>${MONTHS[m.getMonth()]} ${m.getFullYear()}</span><button data-a="month" data-v="1">${ICON('chevR')}</button></div>
      <div class="cal-grid head">${DS.map(d => `<span>${d}</span>`).join('')}</div>
      <div class="cal-grid">${cells}</div>
      <div class="legend"><span><i class="lg mine"></i>Ofis günün</span><span><i class="lg today"></i>Bugün</span><span>🛡️ Nöbetin</span></div>
      <div class="daybox">
        <div class="day-h">${ICON('cal')}<b>${longDate(sd)}</b></div>
        <div class="day-s">${ICON('building')} Bu ay ${monthOffice} ofis günü işaretledin</div>
        <button class="btn ${mine ? 'success' : 'primary'} full" data-a="toggleAtt">${mine ? ICON('check') + ' Bu gün ofisteyim — geri al' : ICON('building') + ' Bu gün ofise geleceğim'}</button>
      </div>
    </div>
    <div class="card" id="dutyCard">
      <div class="card-h">${ICON('shield', 'h-ic big')}<div class="h-col"><h3>Günlük Nöbet Listesi</h3><small>Ofis operasyon ve destek nöbeti</small></div></div>
      <div class="duty-today">
        <div class="dt-h">${ICON('cal')} ${UI.selDate === tds ? 'Bugün' : 'Seçili gün'} (${sd.getDate()} ${MONTHS[sd.getMonth()]} ${DL[wd(sd)]})${isManual(UI.selDate) ? '<span class="manual-tag">elle girildi</span>' : ''}</div>
        ${dutyGrid(dutySel, UI.selDate)}
      </div>
      <button class="btn primary full" data-a="dutyEdit" data-v="${UI.selDate}">${ICON('shield')} ${dutySel.length ? 'Nöbetçileri Düzenle' : 'Nöbetçi Gir'} — ${sd.getDate()} ${MONTHS[sd.getMonth()]}</button>
      <div class="rows">${nextDays.map(d => {
        const ds = ymd(d), du = duty(ds);
        return `<button class="row duty-row" data-a="selDay" data-v="${ds}">${ICON('cal', 'sm')}<span class="dr-d">${d.getDate()} ${MONTHS[d.getMonth()]}<small>${DL[wd(d)]}</small></span>
          ${du.length ? `<span class="stack">${du.map(p => avatar(p, 26)).join('')}</span><span class="dr-n">${du.map(p => esc(isMe(p) ? 'Sen' : p.name)).join(', ')}</span>` : '<span class="dr-n muted">Tanımlanmadı</span>'}${ICON('chevR', 'chev')}</button>`;
      }).join('')}</div>
    </div>`;
  }
  function teamBody() {
    const groups = [...Object.keys(TEAMS), ''].map(t => ({ t, list: people().filter(p => teamOf(p) === t) })).filter(g => g.list.length);
    const tds = ymd(today()), dt = duty(tds);
    return groups.map(({ t, list }) => `
      <div class="card">
        <div class="card-h">${t ? pill(t) : '<h3>Ekip Üyeleri</h3>'}<small class="muted">${list.length} kişi</small></div>
        <div class="rows">${list.map(p0 => { const p = withPhoto(p0); return `
          <div class="row static">${avatar(p, 40)}<span class="row-main"><b>${esc(p.name)}${meTag(p)}</b>
            <small>${dt.some(x => x.id === p.id) ? '🛡️ Bugün nöbetçi' : (t ? TEAMS[t].name : 'Ekip atanmadı')}</small></span></div>`; }).join('')}
        </div>
      </div>`).join('');
  }
  function reportBody() {
    const t0 = today(), m0 = new Date(t0.getFullYear(), t0.getMonth(), 1);
    const days = new Date(t0.getFullYear(), t0.getMonth() + 1, 0).getDate();
    const ds = [...Array(days)].map((_, i) => ymd(addDays(m0, i))).filter(d => wd(parse(d)) < 5);
    const myN = ds.filter(imOffice).length;
    const byDow = [0, 1, 2, 3, 4].map(w => ds.filter(d => wd(parse(d)) === w && imOffice(d)).length);
    const maxDow = Math.max(...byDow);
    const myDuty = ds.filter(d => duty(d).some(isMe)).length;
    const weeks = [0, 1, 2, 3, 4, 5].map(k => ds.filter(d => Math.floor((parse(d).getDate() + wd(m0) - 1) / 7) === k));
    return `
      <div class="stats">
        <div class="stat"><small>Ofis günün</small><b>${myN}<span>/${ds.length}</span></b></div>
        <div class="stat"><small>Nöbet günün</small><b>${myDuty}</b></div>
        <div class="stat"><small>En sık gün</small><b>${maxDow ? DS[byDow.indexOf(maxDow)] : '—'}</b></div>
      </div>
      <div class="card"><div class="card-h"><h3>${MONTHS[t0.getMonth()]} — gün bazında ofis günlerin</h3></div>
        <div class="bars-v">${byDow.map((v, i) => `<div><span style="height:${Math.max(4, maxDow ? v / maxDow * 100 : 0)}%"><em>${v}</em></span><small>${DS[i]}</small></div>`).join('')}</div>
      </div>
      <div class="card"><div class="card-h"><h3>Haftalara göre</h3></div>
        <div class="bars">${weeks.filter(w => w.length).map((w, i) => { const n = w.filter(imOffice).length; return `<div class="bar-r"><span class="bn">${i + 1}. hafta</span><span class="bt"><i style="width:${n / w.length * 100}%;background:var(--accent)"></i></span><b>${n}/${w.length}</b></div>`; }).join('')}</div>
      </div>`;
  }

  // ---------- CHAT ----------
  function renderChat() {
    const openTasks = S.tasks.filter(t => !t.done).length;
    const tabs = [['chat', 'chat', 'Ekip Sohbeti'], ['ann', 'mega', 'Duyurular'], ['tasks', 'task', 'Görevler'], ['files', 'folder', 'Bağlantılar']];
    const body = UI.chatTab === 'chat' ? chatBody() : UI.chatTab === 'ann' ? annBody() : UI.chatTab === 'tasks' ? tasksBody() : linksBody();
    return teamHeader('Sohbet & Paylaşım', 'layers') + `</header>
      <div class="chat-page">
        <div class="ct-tabs">${tabs.map(([id, ic, l]) => `<button class="${UI.chatTab === id ? 'on' : ''}" data-a="chatTab" data-v="${id}">${ICON(ic)}<span>${l}</span>${id === 'tasks' && openTasks ? `<i class="badge purple">${openTasks}</i>` : ''}</button>`).join('')}</div>
        ${body}
      </div>`;
  }
  function chatBody() {
    const ch = CHANNELS.find(c => c.id === UI.channel) || CHANNELS[0], mem = channelMembers(ch.id);
    const q = UI.search.trim().toLocaleLowerCase('tr');
    const msgs = (S.chats[ch.id] || []).filter(m => !q || m.text.toLocaleLowerCase('tr').includes(q));
    let lastDay = '', html = '';
    for (const m of msgs) {
      const dl = relLabel(m.ts).includes(':') ? 'Bugün' : relLabel(m.ts);
      if (dl !== lastDay) { html += `<div class="day-sep"><span>${dl}</span></div>`; lastDay = dl; }
      html += `<div class="msg mine"><div class="bubble">${linkify(m.text)}</div><small>${hhmm(m.ts)} ${ICON('dchk')}</small></div>`;
    }
    if (!html) html = `<div class="empty-chat">${q ? 'Eşleşen mesaj yok.' : 'Henüz mesaj yok. İlk mesajı sen yaz! 👋'}</div>`;
    const ann = S.announcements[0];
    return `
      <div class="chat-head-row">
        <h2>Sohbet</h2>
        <div>${UI.searchOpen ? `<input id="chatSearch" class="inp sm" placeholder="Mesajlarda ara…" value="${esc(UI.search)}">` : ''}
        <button class="icon-btn dark" data-a="toggleSearch">${ICON(UI.searchOpen ? 'x' : 'search')}</button></div>
      </div>
      <div class="chat-split">
        <aside class="ch-list">
          <div class="ch-list-h"><b>Kanallar (${CHANNELS.length})</b></div>
          ${CHANNELS.map(c => `<button class="ch-item ${c.id === ch.id ? 'on' : ''}" data-a="openChannel" data-v="${c.id}">
            <span class="ch-ic solid" style="background:${c.color}">${ICON('users')}</span>
            <span class="row-main"><b>${c.name}</b><small>${channelMembers(c.id).length ? channelMembers(c.id).length + ' kişi' : 'Üye yok'}</small></span><i class="gdot"></i></button>`).join('')}
        </aside>
        <section class="conv">
          <div class="conv-h"><span class="ch-ic solid" style="background:${ch.color}">${ICON('users')}</span>
            <div><b>${ch.name}</b><small>${mem.length} üye • Ekip kanalı</small></div>
            <button class="icon-btn dark sm" data-a="members">${ICON('users')}</button></div>
          ${ann ? `<button class="pinned" data-a="chatTab" data-v="ann">📌 <span><b>Duyuru:</b> ${esc(ann.text)}</span>${ICON('chevR')}</button>` : ''}
          <div class="msgs" id="msgs">${html}</div>
          <form class="composer" data-form="send">
            <button type="button" class="icon-btn dark sm" data-a="quickEmoji">${ICON('plus')}</button>
            <input id="msgInput" class="inp" placeholder="Mesaj yazın…" autocomplete="off" maxlength="500">
            <button type="submit" class="send" aria-label="Gönder">${ICON('send')}</button>
          </form>
        </section>
      </div>`;
  }
  function linkify(text) {
    return esc(text).replace(/https?:\/\/[^\s<]+/g, u => `<a href="${u}" target="_blank" rel="noopener">${u}</a>`);
  }
  function afterChat() {
    const box = $('#msgs'); if (box) box.scrollTop = box.scrollHeight;
    const s = $('#chatSearch');
    if (s) s.addEventListener('input', () => { UI.search = s.value; const pos = s.selectionStart; render(); const n = $('#chatSearch'); n.focus(); n.setSelectionRange(pos, pos); });
  }
  function annBody() {
    return `<div class="pad0">
      <form class="add-row" data-form="ann"><input id="annInput" class="inp" placeholder="Yeni duyuru yaz…" maxlength="200"><button class="btn primary">Paylaş</button></form>
      ${S.announcements.map((a, i) => `<div class="card ann">${avatar(me(), 38)}<div style="flex:1"><div class="msg-h"><b>${esc(U.name)}</b><small>${relLabel(a.ts)}</small></div><p>📢 ${esc(a.text)}</p></div><button class="icon-btn dark sm" data-a="delAnn" data-v="${i}" aria-label="Sil">${ICON('trash')}</button></div>`).join('') || '<p class="muted center">Henüz duyuru yok.</p>'}
    </div>`;
  }
  function tasksBody() {
    return `<div class="pad0">
      <form class="add-row" data-form="task"><input id="taskInput" class="inp" placeholder="Yeni görev ekle…" maxlength="120"><button class="btn primary">Ekle</button></form>
      ${S.tasks.length ? `<div class="card"><div class="rows">${S.tasks.map(t => `<button class="row task ${t.done ? 'done' : ''}" data-a="toggleTask" data-v="${t.id}"><span class="cb">${t.done ? ICON('check') : ''}</span><span class="row-main"><b>${esc(t.text)}</b></span></button>`).join('')}</div></div>` : '<p class="muted center">Henüz görev yok.</p>'}
      ${S.tasks.some(t => t.done) ? '<button class="link" data-a="clearTasks">Tamamlananları temizle</button>' : ''}
    </div>`;
  }
  function linksBody() {
    const links = [];
    for (const c of CHANNELS) for (const m of S.chats[c.id] || []) for (const u of m.text.match(/https?:\/\/[^\s<]+/g) || []) links.push({ u, ch: c.name, ts: m.ts });
    return `<div class="pad0">${links.length ? `<div class="card"><div class="rows">${links.reverse().map(l => `<a class="row" href="${esc(l.u)}" target="_blank" rel="noopener">
      <span class="fi">🔗</span><span class="row-main"><b>${esc(l.u)}</b><small>#${l.ch}</small></span><span class="row-meta"><small>${relLabel(l.ts)}</small></span></a>`).join('')}</div></div>`
      : '<p class="muted center">Sohbette paylaşılan https:// bağlantıları burada listelenir.</p>'}</div>`;
  }
  function sendMessage(text) {
    S.chats[UI.channel].push({ from: U.id, text, ts: Date.now() }); save(); render();
    const i = $('#msgInput'); i && i.focus();
  }

  // ---------- GAMES ----------
  function renderGames() {
    const games = [
      { id: 'chess', icon: '♞', name: 'Satranç', desc: 'Bilgisayara karşı veya arkadaşınla', color: '#1e3a8a', bg: '#e8eefc' },
      { id: 'sudoku', icon: '🔢', name: 'Sudoku', desc: 'Kolay, orta ve zor bulmacalar', color: '#047857', bg: '#e6f7f0' },
      { id: 'memory', icon: '🃏', name: 'Hafıza Kartları', desc: 'Eşleri bul, rekorunu kır', color: '#7c3aed', bg: '#f1ecff' },
      { id: 'xox', icon: '⭕', name: 'XOX', desc: 'Bilgisayara karşı veya 2 kişi', color: '#b45309', bg: '#fff4e0' },
    ];
    return `<header class="ph"><div class="ph-row"><span class="ph-ic">${ICON('game')}</span><div class="ph-t"><h2>Oyunlar</h2><p>Mola zamanı! Kısa bir oyun oyna</p></div></div></header>
      <div class="pad">
        <div class="games">${games.map(g => `<button class="game" data-a="openGame" data-v="${g.id}" style="background:${g.bg}">
          <span class="g-ic" style="color:${g.color}">${g.icon}</span><b>${g.name}</b><small>${g.desc}</small><span class="play">Oyna ${ICON('arrowR')}</span></button>`).join('')}</div>
      </div>`;
  }

  // ---------- modallar ----------
  function settingsModal() {
    const u = me();
    openModal(`
      <div class="sm-h"><h3>Profil & Ayarlar</h3><button class="icon-btn dark" data-a="closeModal">${ICON('x')}</button></div>
      <div class="sm-av">${avatar(u, 84)}<div><b class="sm-name">${esc(u.name)}</b><small class="muted">${teamLabel(u)}</small>
        <div class="sm-btns"><button class="btn ghost" data-a="photo">${ICON('camera')} Fotoğraf seç</button>${u.photo ? `<button class="link danger" data-a="removePhoto">Fotoğrafı kaldır</button>` : ''}</div></div></div>
      <label class="lbl">Ekibim</label>
      <div class="chips">${Object.keys(TEAMS).map(t => `<button class="chip ${u.team === t ? 'on' : ''}" data-a="setTeam" data-v="${t}">${TEAMS[t].name}</button>`).join('')}</div>
      <hr>
      <button class="btn ghost big" data-a="logout">${ICON('logout')} Çıkış Yap</button>
      <button class="btn danger-ghost big" data-a="wipe">${ICON('trash')} Bu cihazdaki verilerimi sil</button>`);
  }
  function notifModal() {
    const tds = ymd(today()), items = [];
    if (duty(tds).some(isMe)) items.push(['🛡️', 'Bugün nöbetçisin!', 'Ofis operasyon ve destek nöbeti', 'goDuty']);
    const tm = ymd(addDays(today(), 1));
    if (duty(tm).some(isMe)) items.push(['🛡️', 'Yarın nöbetçisin', 'Hatırlatma', 'goDuty']);
    if (imOffice(tds)) items.push(['🏢', 'Bugün ofis günün', 'Takvimde işaretli', 'goCal']);
    const open = S.tasks.filter(t => !t.done).length; if (open) items.push(['✅', `${open} açık görev`, 'Görevler sekmesine git', 'goTasks']);
    openModal(`<div class="sm-h"><h3>Bildirimler</h3><button class="icon-btn dark" data-a="closeModal">${ICON('x')}</button></div>
      <div class="rows">${items.map(([e, t, d, a]) => `<button class="row" data-a="${a}"><span class="emo">${e}</span><span class="row-main"><b>${esc(t)}</b><small>${esc(d)}</small></span>${ICON('chevR', 'chev')}</button>`).join('') || '<p class="muted">Yeni bildirim yok 🎉</p>'}</div>`);
  }
  function membersModal() {
    const ch = CHANNELS.find(c => c.id === UI.channel);
    const list = channelMembers(ch.id);
    openModal(`<div class="sm-h"><h3>#${ch.name} üyeleri</h3><button class="icon-btn dark" data-a="closeModal">${ICON('x')}</button></div>
      <div class="rows">${list.map(p0 => { const p = withPhoto(p0); return `<div class="row static">${avatar(p, 36)}<span class="row-main"><b>${esc(p.name)}${meTag(p)}</b></span>${pill(teamOf(p))}</div>`; }).join('') || '<p class="muted">Bu kanala henüz üye atanmadı.</p>'}</div>`);
  }

  function dutyModal(ds) {
    const d = parse(ds), cur = duty(ds).map(p => p.name);
    const known = new Set(CFG.users.map(u => normName(u.name)));
    const extra = cur.filter(n => !known.has(normName(n)));
    openModal(`<div class="sm-h"><h3>Nöbetçi Gir</h3><button class="icon-btn dark" data-a="closeModal">${ICON('x')}</button></div>
      <p class="muted">${longDate(d)} için nöbetçileri seç.</p>
      <div class="pick-list" id="dutyPick">${CFG.users.map(u0 => { const u = withPhoto(isMe(u0) ? me() : u0); const on = cur.some(n => normName(n) === normName(u.name)); return `
        <label class="pick ${on ? 'on' : ''}"><input type="checkbox" value="${esc(u.name)}" ${on ? 'checked' : ''}>${avatar(u, 32)}<span>${esc(u.name)}${meTag(u)}</span>${pill(teamOf(u))}</label>`; }).join('')}</div>
      <label class="lbl" for="dutyExtra">Listede olmayan isim (virgülle ayır)</label>
      <input id="dutyExtra" class="inp" maxlength="120" placeholder="Ad Soyad, Ad Soyad" value="${esc(extra.join(', '))}">
      <label class="pick repeat"><input type="checkbox" id="dutyRepeat"><span>Aynı haftanın iş günlerine de uygula</span></label>
      <button class="btn primary big" data-a="dutySave" data-v="${ds}">Kaydet</button>
      ${isManual(ds) ? `<button class="btn danger-ghost big" data-a="dutyClear" data-v="${ds}">${ICON('trash')} Elle girişi kaldır</button>` : ''}`);
    $('#dutyPick').addEventListener('change', e => { const l = e.target.closest('.pick'); l && l.classList.toggle('on', e.target.checked); });
  }

  function handlePhoto(file) {
    if (!file || !U) return;
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => {
      const s = 256, c = document.createElement('canvas'); c.width = c.height = s;
      const k = Math.max(s / img.width, s / img.height), w = img.width * k, h = img.height * k;
      c.getContext('2d').drawImage(img, (s - w) / 2, (s - h) / 2, w, h);
      S.photo = c.toDataURL('image/jpeg', 0.82); save(); URL.revokeObjectURL(url);
      toast('Profil fotoğrafı güncellendi'); if (!$('#modal').classList.contains('hidden')) settingsModal(); render();
    };
    img.onerror = () => toast('Fotoğraf okunamadı');
    img.src = url;
  }

  // ---------- olaylar ----------
  const actions = {
    tab: v => { if (v === 'games') UI.gameOpen = false; go(v); },
    togglePw: () => { const p = $('#lgPass'); p.type = p.type === 'password' ? 'text' : 'password'; p.focus(); },
    goCal: () => { closeModal(); UI.calTab = 'cal'; go('cal'); },
    goDuty: () => { closeModal(); UI.calTab = 'cal'; UI.selDate = ymd(today()); UI.calMonth = null; go('cal'); setTimeout(() => { const d = $('#dutyCard'); d && d.scrollIntoView({ behavior: 'smooth' }); }, 50); },
    goChat: () => { UI.chatTab = 'chat'; go('chat'); },
    goTasks: () => { closeModal(); UI.chatTab = 'tasks'; go('chat'); },
    openChannel: v => { closeModal(); UI.channel = v; UI.chatTab = 'chat'; UI.search = ''; go('chat'); },
    openDay: v => { UI.selDate = v; const d = parse(v); UI.calMonth = new Date(d.getFullYear(), d.getMonth(), 1); UI.calTab = 'cal'; go('cal'); },
    week: v => { UI.weekOffset += +v; render(); },
    month: v => { const m = UI.calMonth; UI.calMonth = new Date(m.getFullYear(), m.getMonth() + +v, 1); render(); },
    selDay: v => { UI.selDate = v; const d = parse(v); UI.calMonth = new Date(d.getFullYear(), d.getMonth(), 1); const st = $('#view').scrollTop; render(); $('#view').scrollTop = st; },
    toggleAtt: () => { const st = $('#view').scrollTop; if (S.attendance[UI.selDate]) delete S.attendance[UI.selDate]; else S.attendance[UI.selDate] = true; save(); render(); $('#view').scrollTop = st; toast(S.attendance[UI.selDate] ? 'Ofis günün kaydedildi 🏢' : 'Ofis günü kaldırıldı'); },
    calTab: v => { UI.calTab = v; render(); },
    chatTab: v => { UI.chatTab = v; render(); },
    toggleSearch: () => { UI.searchOpen = !UI.searchOpen; UI.search = ''; render(); const s = $('#chatSearch'); s && s.focus(); },
    quickEmoji: () => { const i = $('#msgInput'); i.value += ['👍', '🙌', '✅', '😊', '🎉', '💪'][Math.floor(Math.random() * 6)]; i.focus(); },
    members: () => membersModal(),
    delAnn: v => { S.announcements.splice(+v, 1); save(); render(); },
    toggleTask: v => { const t = S.tasks.find(x => x.id === +v); if (t) { t.done = !t.done; save(); render(); } },
    clearTasks: () => { S.tasks = S.tasks.filter(t => !t.done); save(); render(); },
    openGame: v => { UI.gameOpen = v || 'chess'; render(); $('#view').scrollTop = 0; },
    closeGame: () => { UI.gameOpen = false; render(); },
    notifs: () => notifModal(),
    settings: () => settingsModal(),
    closeModal: () => closeModal(),
    photo: () => $('#photoInput').click(),
    removePhoto: () => { S.photo = null; save(); settingsModal(); render(); },
    logout: () => logout(),
    setTeam: v => { S.team = S.team === v ? '' : v; save(); settingsModal(); render(); toast(S.team ? `Ekibin: ${TEAMS[S.team].name}` : 'Ekip seçimi kaldırıldı'); },
    dutyEdit: v => dutyModal(v || UI.selDate || ymd(today())),
    dutySave: v => {
      const names = [...document.querySelectorAll('#dutyPick input:checked')].map(i => i.value)
        .concat($('#dutyExtra').value.split(',').map(x => x.trim().replace(/\s+/g, ' ')).filter(Boolean));
      const uniq = [...new Map(names.map(n => [normName(n), n])).values()];
      const d = parse(v), days = $('#dutyRepeat').checked && wd(d) < 5 ? [0, 1, 2, 3, 4].map(i => ymd(addDays(d, i - wd(d)))) : [v];
      for (const ds of days) S.dutyManual[ds] = uniq;
      save(); closeModal(); render();
      toast(uniq.length ? `Nöbetçiler kaydedildi (${days.length} gün)` : 'Bu gün için nöbetçi yok olarak kaydedildi');
    },
    dutyClear: v => { delete S.dutyManual[v]; save(); closeModal(); render(); toast('Elle giriş kaldırıldı'); },
    wipe: () => {
      if (!confirm('Bu cihazdaki ofis günlerin, mesajların, duyuruların, görevlerin ve fotoğrafın silinecek. Emin misin?')) return;
      lsDel(dataKey(U.id)); logout(); toast('Veriler silindi');
    },
  };

  document.addEventListener('click', e => {
    const a = e.target.closest('[data-a]');
    if (a && actions[a.dataset.a]) { e.preventDefault(); actions[a.dataset.a](a.dataset.v, a); return; }
    if (e.target.id === 'modal') closeModal();
  });
  document.addEventListener('submit', e => {
    const f = e.target.closest('[data-form]'); if (!f) return;
    e.preventDefault();
    const k = f.dataset.form;
    if (k === 'login') { doLogin(); return; }
    if (!U) return;
    if (k === 'send') { const t = $('#msgInput').value.trim(); if (t) sendMessage(t); }
    if (k === 'ann') { const t = $('#annInput').value.trim(); if (t) { S.announcements.unshift({ text: t, ts: Date.now() }); save(); render(); toast('Duyuru paylaşıldı 📢'); } }
    if (k === 'task') { const t = $('#taskInput').value.trim(); if (t) { S.tasks.unshift({ id: Date.now(), text: t, done: false }); save(); render(); $('#taskInput').focus(); } }
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });
  $('#photoInput').addEventListener('change', e => { handlePhoto(e.target.files[0]); e.target.value = ''; });

  // Eski demo sürümün örnek verilerini temizle
  lsDel('coin_app_v1');
  const sid = lsGet(SESSION_KEY), su = sid && CFG.users.find(u => u.id === sid);
  if (su) startSession(su); else { lsDel(SESSION_KEY); renderLogin(); }
})();
