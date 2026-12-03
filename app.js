/* CO-IN — Ofis ekibi mini uygulaması (tamamen tarayıcıda, localStorage ile) */
(function () {
  'use strict';

  const LS = 'coin_app_v1';
  let S = null; // kalıcı durum
  const UI = { tab: 'home', weekOffset: 0, calMonth: null, selDate: null, calTab: 'cal', chatTab: 'chat', channel: 'collection', gameOpen: false, search: '', searchOpen: false, typing: {} };

  // ---------- yardımcılar ----------
  const $ = s => document.querySelector(s);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pick = (a, rng = Math.random) => a[Math.floor(rng() * a.length)];
  function hash(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function mulberry32(a) { return function () { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function save() { try { localStorage.setItem(LS, JSON.stringify(S)); } catch (e) { toast('Kayıt alanı dolu — fotoğrafı küçültmeyi deneyin'); } }
  function load() { try { S = JSON.parse(localStorage.getItem(LS)); } catch (e) { S = null; } }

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
    dice: '<rect x="3" y="3" width="18" height="18" rx="4"/><circle cx="8" cy="8" r="1.3" fill="currentColor"/><circle cx="16" cy="16" r="1.3" fill="currentColor"/><circle cx="12" cy="12" r="1.3" fill="currentColor"/><circle cx="16" cy="8" r="1.3" fill="currentColor"/><circle cx="8" cy="16" r="1.3" fill="currentColor"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>',
    pin: '<path d="M12 17v5M9 10.8V4h6v6.8l3 3.2H6z"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
    layers: '<path d="m12 2 10 5-10 5L2 7z"/><path d="m2 17 10 5 10-5M2 12l10 5 10-5"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    dchk: '<path d="M18 6 7 17l-5-5M22 10l-7.5 7.5L13 16"/>',
  };
  const ICON = (n, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${P[n] || ''}</svg>`;
  window.ICON = ICON;
  const LOGO = `<svg class="logo-mark" viewBox="0 0 50 36"><rect x="14" y="2" width="32" height="16" rx="7" fill="#e11d2e"/><rect x="4" y="15" width="32" height="17" rx="7" fill="#fff"/></svg>`;

  // ---------- veri ----------
  const M_NAMES = ['Mert', 'Emre', 'Kaan', 'Burak', 'Onur', 'Can', 'Eren', 'Mehmet', 'Arda', 'Deniz', 'Barış', 'Oğuz', 'Serkan', 'Tolga', 'Umut', 'Yiğit'];
  const F_NAMES = ['Elif', 'Ayşe', 'Derya', 'Melis', 'Selin', 'Zeynep', 'Arzu', 'Eda', 'Ece', 'Buse', 'İrem', 'Gizem', 'Ceren', 'Damla', 'Pınar', 'Sena'];
  const LAST = ['Yılmaz', 'Kaya', 'Demir', 'Arslan', 'Şahin', 'Özkan', 'Çetin', 'Toprak', 'Bulut', 'Akın', 'Güneş', 'Yıldız', 'Aydın', 'Koç', 'Dalgalı', 'Kurt', 'Polat', 'Erdem'];
  const TEAMS = {
    collection: { name: 'Collection', fg: '#6d28d9', bg: '#ede9fe' },
    dunning: { name: 'Dunning', fg: '#be123c', bg: '#ffe4e6' },
    invoicing: { name: 'Invoicing', fg: '#1d4ed8', bg: '#dbeafe' },
  };
  const CHANNELS = [
    { id: 'collection', name: 'Collection', desc: 'Collection ekibi sohbeti', color: '#7c3aed', soft: '#f1ecff' },
    { id: 'dunning', name: 'Dunning', desc: 'Dunning ekibi sohbeti', color: '#16a34a', soft: '#e7f8ee' },
    { id: 'invoicing', name: 'Invoicing', desc: 'Invoicing ekibi sohbeti', color: '#2563eb', soft: '#e6efff' },
    { id: 'all', name: 'All of Us', desc: 'Tüm operasyon ekibi', color: '#f97316', soft: '#fff1e6' },
  ];
  const AV_COLORS = ['#6366f1', '#0ea5e9', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#14b8a6', '#f97316', '#3b82f6', '#84cc16', '#a855f7'];
  const REPLIES = ['Tamamdır 👍', 'Süper, teşekkürler!', 'Hemen bakıyorum.', 'Anlaşıldı, ekibe de iletiyorum.', 'Harika 🙌', 'Toplantıda konuşalım mı?', 'Bende de aynı durum var, birlikte kontrol edelim.', 'Eline sağlık!', 'Okey, takipteyim.', 'Dosyayı birazdan paylaşırım.', 'Katılıyorum 💯', 'Bugün ofiste misin? Yüz yüze bakalım.'];

  const me = () => ({ ...S.user, id: 'me' });
  const people = () => [me(), ...S.members];
  const person = id => (id === 'me' ? me() : S.members.find(m => m.id === id)) || { id, name: 'Eski üye', team: 'collection' };
  const firstName = p => p.name.split(' ')[0];

  function randomIdentity() {
    const f = Math.random() < 0.5;
    return { name: pick(f ? F_NAMES : M_NAMES) + ' ' + pick(LAST), team: pick(Object.keys(TEAMS)) };
  }

  function createUser(name, team) {
    const rng = mulberry32((Date.now() ^ hash(name)) >>> 0);
    const used = new Set([name]);
    const quota = { collection: 5, dunning: 4, invoicing: 4 };
    quota[team]--;
    const members = []; let i = 1;
    for (const t of Object.keys(quota)) for (let k = 0; k < quota[t]; k++) {
      let n; do { n = pick(rng() < 0.5 ? F_NAMES : M_NAMES, rng) + ' ' + pick(LAST, rng); } while (used.has(n));
      used.add(n); members.push({ id: 'm' + String(i++).padStart(2, '0'), name: n, team: t });
    }
    const now = Date.now(), t0 = today();
    const attendance = {};
    for (let d = -45; d <= 60; d++) { const x = addDays(t0, d); if ([0, 2, 3].includes(wd(x))) attendance[ymd(x)] = true; }
    const by = t => members.filter(m => m.team === t);
    const c = by('collection'), dn = by('dunning'), inv = by('invoicing');
    const min = 6e4, day = 864e5;
    const chats = {
      collection: [
        { from: c[0].id, text: 'Günaydın! Bugünkü tahsilat planı güncellendi, son hali dosyalarda. 👇', ts: now - 48 * min, file: { name: 'Tahsilat_Plani_v2.xlsx', size: '128 KB' } },
        { from: (c[1] || c[0]).id, text: `Teşekkürler ${firstName(c[0])}, planı kontrol ettik, uygundur. ✅`, ts: now - 40 * min },
      ],
      dunning: [
        { from: dn[0].id, text: 'İhtar mektupları bugün gönderildi.', ts: now - day - 120 * min },
        { from: (dn[1] || dn[0]).id, text: 'Geri dönüşleri yarın sabah toplu değerlendirelim mi?', ts: now - day - 90 * min },
      ],
      invoicing: [
        { from: inv[0].id, text: 'Ay sonu fatura kesimi için listeyi hazırladım.', ts: now - day - 300 * min },
      ],
      all: [
        { from: c[0].id, text: 'Herkese günaydın ☀️ Haftalık operasyon toplantısı Çarşamba 10:00\'da.', ts: now - 3 * day },
        { from: dn[0].id, text: 'Not aldım 👍', ts: now - 3 * day + 10 * min },
        { from: inv[0].id, text: 'Toplantı odası rezerve edildi: Boğaziçi.', ts: now - 3 * day + 25 * min },
        { from: (inv[1] || inv[0]).id, text: 'Cuma günü ekip kahvaltısı var mı? 🥐', ts: now - 2 * day },
        { from: (c[2] || c[0]).id, text: 'Evet, 09:00\'da ofiste!', ts: now - 2 * day + 15 * min },
      ],
    };
    const annBase = [
      'Haftalık operasyon toplantısı Çarşamba 10:00\'da.',
      'Ay sonu kapanış raporları Cuma 17:00\'ye kadar teslim edilmeli.',
      'Ofis mutfağı Perşembe günü bakımda olacak.',
    ];
    S = {
      v: 1,
      user: { name, team, photo: null, created: now },
      members, attendance, chats, lastRead: {},
      announcements: annBase.map((t, k) => ({ text: t, by: members[k * 4].id, ts: now - (k + 1) * day })),
      tasks: [
        { id: 1, text: 'Günlük tahsilat raporunu kontrol et', done: false },
        { id: 2, text: 'Fatura itirazlarını yanıtla', done: false },
        { id: 3, text: 'Haftalık nöbet planını onayla', done: false },
        { id: 4, text: 'Müşteri listesini güncelle', done: true },
      ],
    };
    save();
  }

  function attends(p, ds) {
    if (p.id === 'me') return !!S.attendance[ds];
    const h = hash(p.id + '|' + ds) % 100;
    return wd(parse(ds)) < 5 ? h < 70 : h < 12;
  }
  const attendees = ds => people().filter(p => attends(p, ds));
  function duty(ds) {
    const d = parse(ds);
    const idx = Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
    return Object.keys(TEAMS).map((t, i) => {
      const list = people().filter(p => p.team === t).sort((a, b) => a.id.localeCompare(b.id));
      return list[(idx + i * 2) % list.length];
    }).filter(Boolean);
  }
  const channelMembers = id => (id === 'all' ? people() : people().filter(p => p.team === id));
  const unread = ch => { const lr = S.lastRead[ch] || 0; return (S.chats[ch] || []).filter(m => m.from !== 'me' && m.ts > lr).length; };
  const totalUnread = () => CHANNELS.reduce((a, c) => a + unread(c.id), 0);

  // ---------- görsel parçalar ----------
  function avatar(p, size = 40, extra = '') {
    const s = `width:${size}px;height:${size}px;`;
    if (p.photo) return `<img class="av ${extra}" style="${s}" src="${p.photo}" alt="">`;
    const ini = p.name.split(' ').map(x => x[0]).slice(0, 2).join('').toLocaleUpperCase('tr');
    const c1 = AV_COLORS[hash(p.name) % AV_COLORS.length];
    return `<div class="av ${extra}" style="${s}background:${c1};font-size:${Math.round(size * 0.38)}px">${esc(ini)}</div>`;
  }
  const pill = t => `<span class="pill" style="color:${TEAMS[t].fg};background:${TEAMS[t].bg}">${TEAMS[t].name}</span>`;
  const meTag = p => (p.id === 'me' ? ' <span class="me-tag">Sen</span>' : '');

  function toast(msg) {
    const t = $('#toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('show'), 2200);
  }
  function openModal(html) { const m = $('#modal'); m.innerHTML = `<div class="sheet-modal">${html}</div>`; m.classList.remove('hidden'); }
  function closeModal() { $('#modal').classList.add('hidden'); $('#modal').innerHTML = ''; }

  // ---------- onboarding ----------
  let ob = randomIdentity();
  function renderOnboarding() {
    $('#app').innerHTML = `
      <div class="onb">
        <div class="onb-top">${LOGO}<span class="brand">CO-IN</span></div>
        <div class="onb-card">
          <h1>Hoş geldin 👋</h1>
          <p class="muted">Başlamak için bir kullanıcı oluştur. İstersen rastgele bir kullanıcıyla hemen başlayabilirsin.</p>
          <div class="onb-preview">${avatar({ name: ob.name || '?' }, 84)}</div>
          <label class="lbl">Ad Soyad</label>
          <input id="obName" class="inp" maxlength="40" placeholder="Örn. Güney Dalgalı" value="${esc(ob.name)}">
          <label class="lbl">Ekip</label>
          <div class="chips">${Object.keys(TEAMS).map(t => `<button class="chip ${ob.team === t ? 'on' : ''}" data-a="obTeam" data-v="${t}">${TEAMS[t].name}</button>`).join('')}</div>
          <button class="btn primary big" data-a="obRandom">${ICON('dice')} Rastgele Kullanıcı Oluştur</button>
          <button class="btn ghost big" data-a="obCreate">Bu bilgilerle devam et ${ICON('arrowR')}</button>
          <p class="tiny muted">Tüm veriler sadece bu cihazda saklanır.</p>
        </div>
      </div>`;
    const inp = $('#obName');
    inp.addEventListener('input', () => { ob.name = inp.value; $('.onb-preview').innerHTML = avatar({ name: ob.name.trim() || '?' }, 84); });
  }

  // ---------- uygulama iskeleti ----------
  function renderShell() {
    $('#app').innerHTML = `
      <main id="view"></main>
      <nav class="tabbar">
        ${[['home', 'home', 'Ana Sayfa'], ['games', 'game', 'Games'], ['cal', 'cal', 'Takvim'], ['chat', 'chat', 'Chat']].map(([id, ic, l]) =>
          `<button class="tab" data-a="tab" data-v="${id}" id="tab-${id}">${ICON(ic)}<span>${l}</span><b class="tab-badge"></b></button>`).join('')}
      </nav>`;
  }

  function render() {
    if (!S) { renderOnboarding(); return; }
    if (!$('#view')) renderShell();
    document.querySelectorAll('.tab').forEach(b => b.classList.toggle('on', b.dataset.v === UI.tab));
    const n = totalUnread(); const tb = $('#tab-chat .tab-badge'); tb.textContent = n > 9 ? '9+' : n; tb.style.display = n ? '' : 'none';
    const v = $('#view');
    if (UI.tab !== 'games' || !UI.gameOpen) window.ChessUI && ChessUI.unmount();
    if (UI.tab === 'home') v.innerHTML = renderHome();
    else if (UI.tab === 'cal') v.innerHTML = renderCal();
    else if (UI.tab === 'chat') { v.innerHTML = renderChat(); afterChat(); }
    else if (UI.tab === 'games') {
      if (UI.gameOpen) { v.innerHTML = '<div id="chessRoot"></div>'; ChessUI.mount($('#chessRoot')); }
      else v.innerHTML = renderGames();
    }
  }
  function go(tab) { UI.tab = tab; render(); $('#view').scrollTop = 0; }

  // ---------- ANA SAYFA ----------
  function renderHome() {
    const u = me(), t0 = today(), tds = ymd(t0);
    const unreadAny = totalUnread() > 0 || duty(tds).some(p => p.id === 'me');
    const monday = addDays(t0, -wd(t0) + UI.weekOffset * 7);
    const total = people().length;
    const week = [...Array(7)].map((_, i) => {
      const d = addDays(monday, i), ds = ymd(d), cnt = attendees(ds).length, isT = ds === tds;
      const office = cnt >= Math.ceil(total / 2);
      return `<button class="wk ${isT ? 'today' : ''} ${i > 4 ? 'we' : ''} ${S.attendance[ds] ? 'mine' : ''}" data-a="openDay" data-v="${ds}">
        <b>${d.getDate()}</b>${ICON(office ? 'building' : 'house')}<small>${cnt}/${total}</small></button>`;
    }).join('');
    const dutyToday = duty(tds);
    const chatRows = CHANNELS.map(c => {
      const msgs = S.chats[c.id] || [], last = msgs[msgs.length - 1], un = unread(c.id);
      return `<button class="row" data-a="openChannel" data-v="${c.id}">
        <span class="ch-ic" style="background:${c.soft};color:${c.color}">${ICON('users')}</span>
        <span class="row-main"><b>${c.name}</b><small>${c.desc}</small></span>
        <span class="row-meta"><small>${last ? relLabel(last.ts) : ''}</small>${un ? `<i class="badge">${un}</i>` : ''}</span>
        ${ICON('chevR', 'chev')}</button>`;
    }).join('');
    return `
    <section class="hero">
      <div class="topbar">
        <div class="brand-row">${LOGO}<span class="brand">CO-IN</span><span class="brand-sep"></span><span class="brand-sub">CO-IN</span></div>
        <div class="top-actions">
          <button class="icon-btn" data-a="notifs" aria-label="Bildirimler">${ICON('bell')}${unreadAny ? '<i class="dot"></i>' : ''}</button>
          <button class="icon-btn" data-a="settings" aria-label="Ayarlar">${ICON('gear')}</button>
        </div>
      </div>
      <div class="profile">
        <div class="pf-av">${avatar(u, 92, 'ring')}<button class="cam" data-a="photo" aria-label="Fotoğraf">${ICON('camera')}</button></div>
        <div><h1>${esc(u.name)}</h1><p>${ICON('users')}<span class="bar"></span>${TEAMS[u.team].name}</p></div>
      </div>
    </section>
    <section class="sheet">
      <div class="quick">
        ${quick('cal', 'Ofis Katılım Takvimi', 'Ofis günlerini gör, katılımını işle', '#7c3aed', '#f4efff', 'goCal')}
        ${quick('shield', 'Nöbet Listesi', 'Günlük nöbet planı ve görevli ekip', '#16a34a', '#ecfaf1', 'goDuty')}
        ${quick('chat', 'Takım Sohbetleri', 'Ekiplerinle iletişim kur, bilgi paylaş', '#2563eb', '#ecf3ff', 'goChat')}
        ${quick('user', 'Profil Düzenle', 'Profil fotoğrafını ve bilgilerini güncelle', '#f97316', '#fff3ea', 'settings')}
      </div>
      <div class="card">
        <div class="card-h">${ICON('shield', 'h-ic')}<h3>Bugünün Nöbeti</h3><span class="chip-s">${DS[wd(t0)]}, ${t0.getDate()} ${MONTHS[t0.getMonth()]}</span></div>
        <div class="duty">${dutyToday.map(p => `<div class="duty-p">${avatar(p, 44)}<div class="dp-t"><b>${esc(firstName(p))}${meTag(p)}</b>${pill(p.team)}</div></div>`).join('')}</div>
      </div>
      <div class="card">
        <div class="card-h">${ICON('cal', 'h-ic')}<h3>Ofis Katılımı</h3>
          <div class="mini-nav"><button data-a="week" data-v="-1">${ICON('chevL')}</button><span class="chip-s">${MONTHS[addDays(monday, 3).getMonth()]} ${addDays(monday, 3).getFullYear()}</span><button data-a="week" data-v="1">${ICON('chevR')}</button></div></div>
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
  function teamHeader(sub, iconName = 'users') {
    return `<header class="ph">
      <div class="ph-row">
        <span class="ph-ic">${ICON(iconName)}</span>
        <div class="ph-t"><h2>Operasyon Ekibi</h2><p>${people().length} Kişi • ${sub}</p></div>
        <button class="icon-btn" data-a="notifs">${ICON('bell')}${totalUnread() ? '<i class="dot"></i>' : ''}</button>
        <button class="ph-me" data-a="settings">${avatar(me(), 40)}</button>
      </div>`;
  }
  function renderCal() {
    const tabs = [['cal', 'cal', 'Takvim & Nöbet'], ['team', 'users', `Ekip (${people().length})`], ['rep', 'chart', 'Raporlar']];
    let body = '';
    if (UI.calTab === 'cal') body = calBody();
    else if (UI.calTab === 'team') body = teamBody();
    else body = reportBody();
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
      const dt = new Date(m.getFullYear(), m.getMonth(), d), ds = ymd(dt), cnt = attendees(ds).length, we = wd(dt) > 4;
      cells += `<button class="cd ${we ? 'we' : ''} ${ds === UI.selDate ? 'sel' : ''} ${ds === tds ? 'today' : ''} ${S.attendance[ds] ? 'mine' : ''}" data-a="selDay" data-v="${ds}">
        <b>${d}</b>${we && cnt < 3 ? '' : `<small>${ICON('user')}${cnt}</small>`}</button>`;
    }
    const sd = parse(UI.selDate), list = attendees(UI.selDate), mine = !!S.attendance[UI.selDate];
    const dutySel = duty(UI.selDate);
    const nextDays = [1, 2, 3, 4, 5].map(i => addDays(sd, i));
    return `
    <div class="card">
      <div class="card-h">${ICON('cal', 'h-ic big')}<div class="h-col"><h3>Ofis Katılım Takvimi</h3><small>Ekibin ofise geliş planı</small></div></div>
      <div class="month-nav"><button data-a="month" data-v="-1">${ICON('chevL')}</button><span>${MONTHS[m.getMonth()]} ${m.getFullYear()}</span><button data-a="month" data-v="1">${ICON('chevR')}</button></div>
      <div class="cal-grid head">${DS.map(d => `<span>${d}</span>`).join('')}</div>
      <div class="cal-grid">${cells}</div>
      <div class="legend"><span><i class="lg mine"></i>Senin ofis günün</span><span><i class="lg today"></i>Bugün</span></div>
      <div class="daybox">
        <div class="day-h">${ICON('cal')}<b>${longDate(sd)}</b></div>
        <div class="day-s">${ICON('users')} Ofise Gelecek Arkadaşlar (${list.length})</div>
        <button class="btn ${mine ? 'success' : 'primary'} full" data-a="toggleAtt">${mine ? ICON('check') + ' Bu gün ofisteyim — geri al' : ICON('building') + ' Bu gün ofise geleceğim'}</button>
        <ol class="att-list">${list.map((p, i) => `<li><i>${i + 1}</i>${avatar(p, 28)}<span>${esc(p.name)}${meTag(p)}</span>${pill(p.team)}</li>`).join('') || '<li class="muted">Bu gün ofise gelen yok.</li>'}</ol>
      </div>
    </div>
    <div class="card" id="dutyCard">
      <div class="card-h">${ICON('building', 'h-ic big')}<div class="h-col"><h3>Günlük Nöbet Listesi</h3><small>Ofis operasyon ve destek nöbeti</small></div><span class="chip-s">Bu ay: ${days} gün</span></div>
      <div class="duty-today">
        <div class="dt-h">${ICON('cal')} ${UI.selDate === tds ? 'Bugün' : 'Seçili gün'} (${sd.getDate()} ${MONTHS[sd.getMonth()]} ${DL[wd(sd)]})</div>
        <div class="duty">${dutySel.map(p => `<div class="duty-p">${avatar(p, 42)}<div class="dp-t"><b>${esc(firstName(p))}${meTag(p)}</b>${pill(p.team)}</div></div>`).join('')}</div>
      </div>
      <div class="rows">${nextDays.map(d => {
        const ds = ymd(d), du = duty(ds);
        return `<button class="row duty-row" data-a="selDay" data-v="${ds}">${ICON('cal', 'sm')}<span class="dr-d">${d.getDate()} ${MONTHS[d.getMonth()]}<small>${DL[wd(d)]}</small></span>
          <span class="stack">${du.map(p => avatar(p, 26)).join('')}</span><span class="dr-n">${du.map(p => esc(p.id === 'me' ? 'Sen' : p.name)).join(', ')}</span>${ICON('chevR', 'chev')}</button>`;
      }).join('')}</div>
    </div>`;
  }
  function teamBody() {
    const tds = ymd(today()), dt = duty(tds).map(p => p.id);
    return Object.keys(TEAMS).map(t => `
      <div class="card">
        <div class="card-h">${pill(t)}<small class="muted">${people().filter(p => p.team === t).length} kişi</small></div>
        <div class="rows">${people().filter(p => p.team === t).map(p => `
          <div class="row static">${avatar(p, 40)}<span class="row-main"><b>${esc(p.name)}${meTag(p)}</b>
            <small>${attends(p, tds) ? '<i class="on-dot"></i>Bugün ofiste' : '<i class="off-dot"></i>Bugün uzaktan'}${dt.includes(p.id) ? ' • 🛡️ Nöbetçi' : ''}</small></span></div>`).join('')}
        </div>
      </div>`).join('');
  }
  function reportBody() {
    const t0 = today(), m0 = new Date(t0.getFullYear(), t0.getMonth(), 1);
    const days = new Date(t0.getFullYear(), t0.getMonth() + 1, 0).getDate();
    const ds = [...Array(days)].map((_, i) => ymd(addDays(m0, i))).filter(d => wd(parse(d)) < 5);
    const rows = people().map(p => ({ p, n: ds.filter(d => attends(p, d)).length })).sort((a, b) => b.n - a.n);
    const counts = ds.map(d => attendees(d).length);
    const avg = (counts.reduce((a, b) => a + b, 0) / counts.length).toFixed(1);
    const myN = rows.find(r => r.p.id === 'me').n;
    const byDow = [0, 1, 2, 3, 4].map(w => { const c = ds.filter(d => wd(parse(d)) === w).map(d => attendees(d).length); return c.length ? c.reduce((a, b) => a + b, 0) / c.length : 0; });
    const maxDow = Math.max(...byDow);
    return `
      <div class="stats">
        <div class="stat"><small>Senin ofis günün</small><b>${myN}<span>/${ds.length}</span></b></div>
        <div class="stat"><small>Günlük ortalama</small><b>${avg}<span>/${people().length}</span></b></div>
        <div class="stat"><small>En yoğun gün</small><b>${DS[byDow.indexOf(maxDow)]}</b></div>
      </div>
      <div class="card"><div class="card-h"><h3>Gün bazında ortalama katılım</h3></div>
        <div class="bars-v">${byDow.map((v, i) => `<div><span style="height:${Math.max(6, v / people().length * 100)}%"><em>${v.toFixed(1)}</em></span><small>${DS[i]}</small></div>`).join('')}</div>
      </div>
      <div class="card"><div class="card-h"><h3>${MONTHS[t0.getMonth()]} — kişi bazında ofis günleri</h3></div>
        <div class="bars">${rows.map(r => `<div class="bar-r"><span class="bn">${esc(r.p.id === 'me' ? 'Sen' : firstName(r.p))}</span><span class="bt"><i style="width:${r.n / ds.length * 100}%;${r.p.id === 'me' ? 'background:var(--accent)' : ''}"></i></span><b>${r.n}</b></div>`).join('')}</div>
      </div>`;
  }

  // ---------- CHAT ----------
  function renderChat() {
    const openTasks = S.tasks.filter(t => !t.done).length;
    const tabs = [['chat', 'chat', 'Ekip Sohbeti'], ['ann', 'mega', 'Duyurular'], ['tasks', 'task', 'Görevler'], ['files', 'folder', 'Dosyalar']];
    let body = '';
    if (UI.chatTab === 'chat') body = chatBody();
    else if (UI.chatTab === 'ann') body = annBody();
    else if (UI.chatTab === 'tasks') body = tasksBody();
    else body = filesBody();
    return `<header class="ph">
        <div class="ph-row">
          <span class="ph-ic">${ICON('layers')}</span>
          <div class="ph-t"><h2>Operasyon Ekibi</h2><p>${people().length} Kişi • Sohbet & Paylaşım</p></div>
          <button class="icon-btn" data-a="notifs">${ICON('bell')}${totalUnread() ? '<i class="dot"></i>' : ''}</button>
          <span class="online-pill"><i class="on-dot"></i>${attendees(ymd(today())).length} ofiste</span>
        </div></header>
      <div class="chat-page">
        <div class="ct-tabs">${tabs.map(([id, ic, l]) => `<button class="${UI.chatTab === id ? 'on' : ''}" data-a="chatTab" data-v="${id}">${ICON(ic)}<span>${l}</span>${id === 'tasks' && openTasks ? `<i class="badge purple">${openTasks}</i>` : ''}</button>`).join('')}</div>
        ${body}
      </div>`;
  }
  function chatBody() {
    const ch = CHANNELS.find(c => c.id === UI.channel), mem = channelMembers(ch.id);
    S.lastRead[ch.id] = Date.now(); save();
    const q = UI.search.trim().toLocaleLowerCase('tr');
    const msgs = (S.chats[ch.id] || []).filter(m => !q || m.text.toLocaleLowerCase('tr').includes(q));
    let lastDay = '', html = '';
    for (const m of msgs) {
      const dl = relLabel(m.ts).includes(':') ? 'Bugün' : relLabel(m.ts);
      if (dl !== lastDay) { html += `<div class="day-sep"><span>${dl}</span></div>`; lastDay = dl; }
      if (m.from === 'me') html += `<div class="msg mine"><div class="bubble">${esc(m.text)}</div><small>${hhmm(m.ts)} ${ICON('dchk')}</small></div>`;
      else {
        const p = person(m.from);
        html += `<div class="msg">${avatar(p, 34)}<div class="msg-b"><div class="msg-h"><b>${esc(p.name)}</b><small>${hhmm(m.ts)}</small></div>
          <div class="bubble">${esc(m.text)}${m.file ? `<button class="file" data-a="file"><span class="xl">X</span><span><b>${esc(m.file.name)}</b><small>${m.file.size}</small></span>${ICON('download')}</button>` : ''}</div></div></div>`;
      }
    }
    if (!html) html = `<div class="empty-chat">${q ? 'Eşleşen mesaj yok.' : 'Henüz mesaj yok. İlk mesajı sen yaz! 👋'}</div>`;
    const typing = UI.typing[ch.id];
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
          ${CHANNELS.map(c => { const un = unread(c.id); return `<button class="ch-item ${c.id === ch.id ? 'on' : ''}" data-a="openChannel" data-v="${c.id}">
            <span class="ch-ic solid" style="background:${c.color}">${ICON('users')}</span>
            <span class="row-main"><b>${c.name}</b><small>${channelMembers(c.id).length} kişi</small></span>${un ? `<i class="badge">${un}</i>` : '<i class="gdot"></i>'}</button>`; }).join('')}
        </aside>
        <section class="conv">
          <div class="conv-h"><span class="ch-ic solid" style="background:${ch.color}">${ICON('users')}</span>
            <div><b>${ch.name}</b><small>${mem.length} üye • Ekip kanalı</small></div>
            <button class="icon-btn dark sm" data-a="members">${ICON('users')}</button></div>
          ${ann ? `<button class="pinned" data-a="chatTab" data-v="ann">📌 <span><b>Duyuru:</b> ${esc(ann.text)}</span>${ICON('chevR')}</button>` : ''}
          <div class="msgs" id="msgs">${html}${typing ? `<div class="typing">${esc(typing)} yazıyor<span>.</span><span>.</span><span>.</span></div>` : ''}</div>
          <form class="composer" data-form="send">
            <button type="button" class="icon-btn dark sm" data-a="quickEmoji">${ICON('plus')}</button>
            <input id="msgInput" class="inp" placeholder="Mesaj yazın…" autocomplete="off" maxlength="500">
            <button type="submit" class="send" aria-label="Gönder">${ICON('send')}</button>
          </form>
        </section>
      </div>`;
  }
  function afterChat() {
    const box = $('#msgs'); if (box) box.scrollTop = box.scrollHeight;
    const s = $('#chatSearch');
    if (s) { s.addEventListener('input', () => { UI.search = s.value; const pos = s.selectionStart; render(); const n = $('#chatSearch'); n.focus(); n.setSelectionRange(pos, pos); }); }
  }
  function annBody() {
    return `<div class="pad0">
      <form class="add-row" data-form="ann"><input id="annInput" class="inp" placeholder="Yeni duyuru yaz…" maxlength="200"><button class="btn primary">Paylaş</button></form>
      ${S.announcements.map(a => { const p = person(a.by); return `<div class="card ann">${avatar(p, 38)}<div><div class="msg-h"><b>${esc(p.name)}</b><small>${relLabel(a.ts)}</small></div><p>📢 ${esc(a.text)}</p></div></div>`; }).join('')}
    </div>`;
  }
  function tasksBody() {
    return `<div class="pad0">
      <form class="add-row" data-form="task"><input id="taskInput" class="inp" placeholder="Yeni görev ekle…" maxlength="120"><button class="btn primary">Ekle</button></form>
      <div class="card"><div class="rows">${S.tasks.map(t => `<button class="row task ${t.done ? 'done' : ''}" data-a="toggleTask" data-v="${t.id}"><span class="cb">${t.done ? ICON('check') : ''}</span><span class="row-main"><b>${esc(t.text)}</b></span></button>`).join('')}</div></div>
      ${S.tasks.some(t => t.done) ? '<button class="link" data-a="clearTasks">Tamamlananları temizle</button>' : ''}
    </div>`;
  }
  function filesBody() {
    const files = [];
    for (const c of CHANNELS) for (const m of S.chats[c.id] || []) if (m.file) files.push({ ...m.file, by: person(m.from).name, ch: c.name, ts: m.ts });
    files.push({ name: 'Nobet_Cizelgesi.xlsx', size: '64 KB', by: 'Sistem', ch: 'All of Us', ts: Date.now() - 6 * 864e5 },
      { name: 'Ofis_Kurallari.pdf', size: '842 KB', by: 'İK', ch: 'All of Us', ts: Date.now() - 20 * 864e5 });
    return `<div class="pad0"><div class="card"><div class="rows">${files.map(f => `<button class="row" data-a="file">
      <span class="fi ${f.name.endsWith('.pdf') ? 'pdf' : ''}">${f.name.endsWith('.pdf') ? 'PDF' : 'X'}</span>
      <span class="row-main"><b>${esc(f.name)}</b><small>${f.size} • ${esc(f.by)} • #${f.ch}</small></span><span class="row-meta"><small>${relLabel(f.ts)}</small></span></button>`).join('')}</div></div></div>`;
  }
  function sendMessage(text) {
    const ch = UI.channel;
    S.chats[ch].push({ from: 'me', text, ts: Date.now() }); save(); render();
    $('#msgInput') && $('#msgInput').focus();
    const others = channelMembers(ch).filter(p => p.id !== 'me');
    if (!others.length) return;
    const p = pick(others);
    setTimeout(() => { UI.typing[ch] = firstName(p); if (UI.tab === 'chat' && UI.chatTab === 'chat' && UI.channel === ch) refreshChatKeepInput(); }, 700);
    setTimeout(() => {
      delete UI.typing[ch];
      S.chats[ch].push({ from: p.id, text: pick(REPLIES), ts: Date.now() }); save();
      if (UI.tab === 'chat' && UI.chatTab === 'chat' && UI.channel === ch) refreshChatKeepInput();
      else { toast(`💬 ${firstName(p)} (#${CHANNELS.find(c => c.id === ch).name}) yeni mesaj gönderdi`); render(); }
    }, 1800 + Math.random() * 1600);
  }
  function refreshChatKeepInput() {
    const i = $('#msgInput'), val = i ? i.value : '', foc = document.activeElement === i;
    render();
    const n = $('#msgInput'); if (n) { n.value = val; if (foc) n.focus(); }
  }

  // ---------- GAMES ----------
  function renderGames() {
    const games = [
      { id: 'chess', icon: '♞', name: 'Satranç', desc: 'Bilgisayara karşı veya arkadaşınla oyna', color: '#1e3a8a', bg: '#e8eefc', on: true },
      { id: 'x', icon: '⛀', name: 'Dama', desc: 'Yakında', color: '#b45309', bg: '#fff4e0' },
      { id: 'x', icon: '🔢', name: 'Sudoku', desc: 'Yakında', color: '#047857', bg: '#e6f7f0' },
      { id: 'x', icon: '❓', name: 'Bilgi Yarışması', desc: 'Yakında', color: '#7c3aed', bg: '#f1ecff' },
    ];
    return `<header class="ph"><div class="ph-row"><span class="ph-ic">${ICON('game')}</span><div class="ph-t"><h2>Oyunlar</h2><p>Mola zamanı! Kısa bir oyun oyna</p></div></div></header>
      <div class="pad">
        <div class="games">${games.map(g => `<button class="game ${g.on ? '' : 'soon'}" data-a="${g.on ? 'openGame' : 'soon'}" style="background:${g.bg}">
          <span class="g-ic" style="color:${g.color}">${g.icon}</span><b>${g.name}</b><small>${g.desc}</small>${g.on ? `<span class="play">Oyna ${ICON('arrowR')}</span>` : '<span class="soon-tag">Yakında</span>'}</button>`).join('')}</div>
      </div>`;
  }

  // ---------- modallar ----------
  function settingsModal() {
    const u = me(); let team = u.team;
    openModal(`
      <div class="sm-h"><h3>Profil Düzenle</h3><button class="icon-btn dark" data-a="closeModal">${ICON('x')}</button></div>
      <div class="sm-av">${avatar(u, 84)}<div><button class="btn ghost" data-a="photo">${ICON('camera')} Fotoğraf seç</button>${u.photo ? `<button class="link danger" data-a="removePhoto">Fotoğrafı kaldır</button>` : ''}</div></div>
      <label class="lbl">Ad Soyad</label><input id="pfName" class="inp" maxlength="40" value="${esc(u.name)}">
      <label class="lbl">Ekip</label>
      <div class="chips" id="pfTeams">${Object.keys(TEAMS).map(t => `<button class="chip ${team === t ? 'on' : ''}" data-a="pfTeam" data-v="${t}">${TEAMS[t].name}</button>`).join('')}</div>
      <button class="btn primary big" data-a="pfSave">Kaydet</button>
      <hr>
      <button class="btn danger-ghost big" data-a="reset">${ICON('logout')} Kullanıcıyı sıfırla (yeni kullanıcı oluştur)</button>`);
  }
  function notifModal() {
    const tds = ymd(today()), items = [];
    if (duty(tds).some(p => p.id === 'me')) items.push(['🛡️', 'Bugün nöbetçisin!', 'Ofis operasyon ve destek nöbeti', 'goDuty']);
    for (const c of CHANNELS) { const n = unread(c.id); if (n) items.push(['💬', `#${c.name}: ${n} okunmamış mesaj`, (S.chats[c.id].slice(-1)[0] || {}).text || '', 'openChannel', c.id]); }
    if (S.attendance[tds]) items.push(['🏢', 'Bugün ofis günün', `${attendees(tds).length} kişi ofiste olacak`, 'goCal']);
    const open = S.tasks.filter(t => !t.done).length; if (open) items.push(['✅', `${open} açık görev`, 'Görevler sekmesine git', 'goTasks']);
    openModal(`<div class="sm-h"><h3>Bildirimler</h3><button class="icon-btn dark" data-a="closeModal">${ICON('x')}</button></div>
      <div class="rows">${items.map(([e, t, d, a, v]) => `<button class="row" data-a="${a}" ${v ? `data-v="${v}"` : ''}><span class="emo">${e}</span><span class="row-main"><b>${esc(t)}</b><small>${esc(d)}</small></span>${ICON('chevR', 'chev')}</button>`).join('') || '<p class="muted">Yeni bildirim yok 🎉</p>'}</div>`);
  }
  function membersModal() {
    const ch = CHANNELS.find(c => c.id === UI.channel);
    openModal(`<div class="sm-h"><h3>#${ch.name} üyeleri</h3><button class="icon-btn dark" data-a="closeModal">${ICON('x')}</button></div>
      <div class="rows">${channelMembers(ch.id).map(p => `<div class="row static">${avatar(p, 36)}<span class="row-main"><b>${esc(p.name)}${meTag(p)}</b></span>${pill(p.team)}</div>`).join('')}</div>`);
  }

  function handlePhoto(file) {
    if (!file) return;
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => {
      const s = 256, c = document.createElement('canvas'); c.width = c.height = s;
      const k = Math.max(s / img.width, s / img.height), w = img.width * k, h = img.height * k;
      c.getContext('2d').drawImage(img, (s - w) / 2, (s - h) / 2, w, h);
      S.user.photo = c.toDataURL('image/jpeg', 0.82); save(); URL.revokeObjectURL(url);
      toast('Profil fotoğrafı güncellendi'); if (!$('#modal').classList.contains('hidden')) settingsModal(); render();
    };
    img.onerror = () => toast('Fotoğraf okunamadı');
    img.src = url;
  }

  // ---------- olaylar ----------
  let pfTeam = null;
  const actions = {
    tab: (v) => { if (v === 'games') UI.gameOpen = false; go(v); },
    obTeam: (v) => { ob.team = v; ob.name = $('#obName').value; renderOnboarding(); },
    obRandom: () => { ob = randomIdentity(); createUser(ob.name, ob.team); toast(`Hoş geldin ${firstName({ name: ob.name })}! 🎉`); UI.tab = 'home'; renderShell(); render(); },
    obCreate: () => {
      const n = $('#obName').value.trim().replace(/\s+/g, ' ');
      if (n.length < 2) { toast('Lütfen adını yaz ya da rastgele oluştur'); return; }
      createUser(n, ob.team); UI.tab = 'home'; renderShell(); render(); toast(`Hoş geldin ${n.split(' ')[0]}! 🎉`);
    },
    goCal: () => { closeModal(); UI.calTab = 'cal'; go('cal'); },
    goDuty: () => { closeModal(); UI.calTab = 'cal'; UI.selDate = ymd(today()); UI.calMonth = null; go('cal'); setTimeout(() => { const d = $('#dutyCard'); d && d.scrollIntoView({ behavior: 'smooth' }); }, 50); },
    goChat: () => { UI.chatTab = 'chat'; go('chat'); },
    goTasks: () => { closeModal(); UI.chatTab = 'tasks'; go('chat'); },
    openChannel: (v) => { closeModal(); UI.channel = v; UI.chatTab = 'chat'; UI.search = ''; go('chat'); },
    openDay: (v) => { UI.selDate = v; const d = parse(v); UI.calMonth = new Date(d.getFullYear(), d.getMonth(), 1); UI.calTab = 'cal'; go('cal'); },
    week: (v) => { UI.weekOffset += +v; render(); },
    month: (v) => { const m = UI.calMonth; UI.calMonth = new Date(m.getFullYear(), m.getMonth() + +v, 1); render(); },
    selDay: (v) => { UI.selDate = v; const d = parse(v); UI.calMonth = new Date(d.getFullYear(), d.getMonth(), 1); const st = $('#view').scrollTop; render(); $('#view').scrollTop = st; },
    toggleAtt: () => { const st = $('#view').scrollTop; if (S.attendance[UI.selDate]) delete S.attendance[UI.selDate]; else S.attendance[UI.selDate] = true; save(); render(); $('#view').scrollTop = st; toast(S.attendance[UI.selDate] ? 'Ofis günün kaydedildi 🏢' : 'Ofis günü kaldırıldı'); },
    calTab: (v) => { UI.calTab = v; render(); },
    chatTab: (v) => { UI.chatTab = v; render(); },
    toggleSearch: () => { UI.searchOpen = !UI.searchOpen; UI.search = ''; render(); const s = $('#chatSearch'); s && s.focus(); },
    quickEmoji: () => { const i = $('#msgInput'); i.value += pick(['👍', '🙌', '✅', '😊', '🎉', '💪']); i.focus(); },
    members: () => membersModal(),
    file: () => toast('Demo dosya — indirme bu sürümde yok'),
    toggleTask: (v) => { const t = S.tasks.find(x => x.id === +v); t.done = !t.done; save(); render(); },
    clearTasks: () => { S.tasks = S.tasks.filter(t => !t.done); save(); render(); },
    openGame: () => { UI.gameOpen = true; render(); },
    closeGame: () => { UI.gameOpen = false; render(); },
    soon: () => toast('Bu oyun yakında geliyor 🎮'),
    notifs: () => notifModal(),
    settings: () => { pfTeam = S.user.team; settingsModal(); },
    closeModal: () => closeModal(),
    photo: () => $('#photoInput').click(),
    removePhoto: () => { S.user.photo = null; save(); settingsModal(); render(); },
    pfTeam: (v) => { pfTeam = v; document.querySelectorAll('#pfTeams .chip').forEach(c => c.classList.toggle('on', c.dataset.v === v)); },
    pfSave: () => {
      const n = $('#pfName').value.trim().replace(/\s+/g, ' ');
      if (n.length < 2) { toast('Ad en az 2 karakter olmalı'); return; }
      S.user.name = n; S.user.team = pfTeam || S.user.team; save(); closeModal(); render(); toast('Profil kaydedildi ✓');
    },
    reset: () => {
      if (!confirm('Tüm veriler silinip yeni kullanıcı oluşturulacak. Emin misin?')) return;
      localStorage.removeItem(LS); S = null; closeModal(); ob = randomIdentity();
      Object.assign(UI, { tab: 'home', weekOffset: 0, calMonth: null, selDate: null, gameOpen: false, search: '', searchOpen: false });
      renderOnboarding();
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
    if (f.dataset.form === 'send') { const i = $('#msgInput'), t = i.value.trim(); if (t) sendMessage(t); }
    if (f.dataset.form === 'ann') { const t = $('#annInput').value.trim(); if (t) { S.announcements.unshift({ text: t, by: 'me', ts: Date.now() }); save(); render(); toast('Duyuru paylaşıldı 📢'); } }
    if (f.dataset.form === 'task') { const t = $('#taskInput').value.trim(); if (t) { S.tasks.unshift({ id: Date.now(), text: t, done: false }); save(); render(); $('#taskInput').focus(); } }
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Enter' && e.target.id === 'obName') actions.obCreate();
    if (e.key === 'Escape') closeModal();
  });
  $('#photoInput').addEventListener('change', e => { handlePhoto(e.target.files[0]); e.target.value = ''; });

  load();
  if (S && (!S.user || !S.members)) S = null;
  render();
})();
