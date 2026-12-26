/* الحالة، الحفظ، والصفحات */

const CAIRO = 2 * 3600e3;                                   // توقيت القاهرة شتا (UTC+2)
const DAY0 = Date.UTC(2026, 11, 31) - CAIRO;                // أول يوم ٣١ ديسمبر بالقاهرة
const MIDNIGHT = DAY0 + 1440 * 60e3;
const SANTA_OPEN = DAY0 + 21 * 3600e3;                      // مع بداية الحفلة
const LOCK = 1430;                                          // العد التنازلي ما بيتحركش
const today = () => new Date(Date.now() + CAIRO).toISOString().slice(0, 10);   // تاريخ القاهرة
const nowMin = () => (Date.now() - DAY0) / 60e3;
const fam = id => FAMS.find(f => f.id === id) || FAMS[0];
const nameOf = id => PEOPLE.find(p => p.id === id)?.n || id;
const clan = id => PEOPLE.filter(p => p.fam === id).map(p => p.n).join(' و');
const $ = s => document.querySelector(s);
const DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
const dayName = d => { const [y, m, n] = d.split('-').map(Number); return ar(`${DAYS[new Date(Date.UTC(y, m - 1, n)).getUTCDay()]} ${n}${m === 12 ? ' ديسمبر' : '/' + m}`); };
const clock = m => { const h = Math.floor(m / 60) % 24, x = String(m % 60).padStart(2, '0'); return { t: ar(`${h % 12 || 12}:${x}`), p: h < 12 ? 'ص' : 'م' }; };
const clockText = m => { const c = clock(m); return `${c.t} ${c.p}`; };
const toInput = m => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
const fromInput = v => { const [h, m] = v.split(':').map(Number); return h * 60 + m + (h < 12 ? 1440 : 0); };

/* ===== الحفظ =====
   الأساس في data.js ، وكل تعديل مستند صغير فوقه.
   لو التطبيق منشور والمستخدم داخل بحسابه: قاعدة بيانات مشتركة. غير كده: على الجهاز بس. */
const COLS = ['tasks', 'program', 'meta', 'expenses', 'scores', 'wishes', 'santa'];
const Store = {
  api: null, token: '', me: '', rev: 0, santa: { givers: [], dup: [], pairs: null }, busy: false,
  db: null, mode: 'local', remote: {}, local: {}, ready: new Set(), queue: [], chain: {},
  init() {
    for (const c of COLS) { this.remote[c] = {}; this.local[c] = {}; }
    try { const s = JSON.parse(localStorage.getItem('nye27') || '{}'); for (const c of COLS) Object.assign(this.local[c], s[c] || {}); } catch {}
  },
  /* ----- نسخة الموقع: دخول بالاسم والباسورد ----- */
  startApi() {
    if (window.claude?.use || !window.PARTY_API?.url) return;
    this.api = window.PARTY_API; this.mode = 'wait'; this.queue = [];
    for (const c of COLS) this.local[c] = {};
    try { const s = JSON.parse(localStorage.getItem('nye27-site') || '{}'); if (s.token) { this.token = s.token; this.me = s.me; this.rev = s.rev || 0; for (const c of COLS) this.remote[c] = s.remote?.[c] || {}; for (const [c, id, p] of s.queue || []) this.hold(c, id, p); } } catch {}
    setInterval(() => { if (!document.hidden) this.sync(); }, 5000);
    setInterval(() => { if (!document.hidden && stage?.live) this.sync(); }, 1500);   // أسرع وقت الألعاب المشتركة
    document.addEventListener('visibilitychange', () => { if (!document.hidden) this.sync(); });
    addEventListener('online', () => this.sync());
    this.sync();
  },
  async rpc(fn, args) {
    const r = await fetch(`${this.api.url}/rest/v1/rpc/${fn}`, { method: 'POST', headers: { 'content-type': 'application/json', apikey: this.api.key }, body: JSON.stringify(args) });
    if (!r.ok) throw new Error('http ' + r.status);
    const t = await r.text(); return t ? JSON.parse(t) : null;
  },
  async login(name, pass) {
    const r = await this.rpc('party_login', { p_name: name, p_pass: pass });
    if (r.err) return r.err;
    this.token = r.token; this.me = r.me; this.rev = 0; UI.fam = me().fam; this.keep(); await this.sync(); return '';
  },
  logout(quiet) {
    if (!quiet && this.token) this.rpc('party_logout', { p_token: this.token }).catch(() => {});
    this.token = this.me = ''; this.rev = 0; this.queue = []; this.santa = { givers: [], dup: [], pairs: null };
    for (const c of COLS) { this.remote[c] = {}; this.local[c] = {}; }
    this.keep(); $('#sheet').open && $('#sheet').close(); $('#stage').open && $('#stage').close(); render();
  },
  hold(c, id, patch) { this.local[c][id] = { ...this.get(c, id), ...patch, by: this.me, t: Math.max(Date.now(), (this.remote[c][id]?.t || 0) + 1) }; this.queue.push([c, id, patch]); },
  async sync() {
    if (!this.token || this.busy) return; this.busy = true;
    const token = this.token; let diff = false;
    try {
      while (this.queue.length) {
        const [c, id, patch] = this.queue[0], r = await this.rpc('party_put', { p_token: token, p_col: c, p_id: id, p_patch: patch });
        if (token !== this.token) return;
        if (r.err === 'auth') return this.expired();
        this.queue.shift(); if (r.err) toast('التعديل ده ما اتقبلش'); else this.remote[c][id] = r.data;
        if (!this.queue.some(q => q[0] === c && q[1] === id)) delete this.local[c][id];
        diff = true;
      }
      const r = await this.rpc('party_sync', { p_token: token, p_since: this.rev });
      if (token !== this.token) return;
      if (r.err) return this.expired();
      for (const [c, id, x] of r.docs) if (this.remote[c] && (this.remote[c][id]?.t || 0) < x.t) { this.remote[c][id] = x; diff = true; }
      this.rev = r.rev;
      if (JSON.stringify(r.santa) !== JSON.stringify(this.santa)) { this.santa = r.santa; diff = true; }
      if (this.mode !== 'shared') { this.mode = 'shared'; diff = true; }
    } catch { if (this.mode !== 'off') { this.mode = 'off'; diff = true; } }
    finally { this.busy = false; if (diff) { this.keep(); changed(); } }
    if (this.queue.length && this.mode === 'shared') this.sync();
  },
  expired() { this.logout(true); toast('ادخل تاني باسمك والباسورد'); },

  async connect() {
    if (!window.claude?.use) return;
    this.mode = 'wait';
    const slow = setTimeout(() => { if (this.mode === 'wait') { this.mode = 'local'; render(); } }, 10000);
    let db = null; try { db = await claude.use('db'); } catch {}
    if (!db) { clearTimeout(slow); this.mode = 'local'; this.queue = []; return render(); }
    this.db = db;
    for (const c of COLS) db.collection(c).onSnapshot(s => {
      const m = {}; for (const d of s.docs) m[d.id] = d.data(); this.remote[c] = m;
      if (!s.metadata.fromCache && !this.ready.has(c)) { this.ready.add(c); if (this.mode !== 'read') this.mode = 'shared'; clearTimeout(slow); this.flush(c); }
      changed();
    }, () => { this.mode = 'local'; render(); });
  },
  get(c, id) { const r = this.remote[c][id], l = this.local[c][id]; return (l && (!r || (l.t || 0) >= (r.t || 0)) ? l : r) || {}; },
  list(c) { return [...new Set([...Object.keys(this.remote[c]), ...Object.keys(this.local[c])])].map(id => ({ id, ...this.get(c, id) })).filter(d => !d.del); },
  put(c, id, patch) {
    if (this.api) { this.hold(c, id, patch); this.keep(); changed(); this.sync(); return; }
    this.local[c][id] = { ...this.get(c, id), ...patch, t: Math.max(Date.now(), (this.remote[c][id]?.t || 0) + 1) }; this.keep();
    if (this.db && this.ready.has(c) && this.mode !== 'read') this.send(c, id, patch);
    else if (window.claude?.use && this.mode !== 'read') this.queue.push([c, id, patch]);
    changed();
  },
  flush(c) { const q = this.queue.filter(x => x[0] === c); this.queue = this.queue.filter(x => x[0] !== c); for (const [, id, p] of q) this.send(c, id, p); },
  send(c, id, patch) {
    const k = c + '/' + id;
    this.chain[k] = (this.chain[k] || Promise.resolve()).then(async () => {
      const doc = { ...(this.remote[c][id] || {}), ...patch, t: Date.now() };
      for (let n = 0; ; n++) try {
        await this.db.doc(k).set(doc); this.remote[c][id] = doc;
        if ((this.local[c][id]?.t || 0) <= doc.t) { delete this.local[c][id]; this.keep(); }
        return;
      } catch (e) {
        if (e?.code === 'unavailable' && n < 1) { await new Promise(r => setTimeout(r, 900 + Math.random() * 900)); continue; }
        if (e?.code === 'invalid_argument') { this.mode = 'read'; toast('اتحفظ على جهازك بس. صلاحيتك هنا مشاهدة'); render(); }
        else toast('الحفظ المشترك ما اشتغلش، التعديل متسجل على جهازك');
        return;
      }
    });
  },
  keep() { try { if (this.api) localStorage.setItem('nye27-site', JSON.stringify(this.token ? { token: this.token, me: this.me, rev: this.rev, remote: this.remote, queue: this.queue } : {})); else localStorage.setItem('nye27', JSON.stringify(this.local)); } catch {} },
};

/* ===== قراءات ===== */
const merged = (base, col) => { const ids = new Set(base.map(b => b.id)); return [...base.map(b => ({ ...b, ...Store.get(col, b.id) })), ...Store.list(col).filter(d => !ids.has(d.id))].filter(x => !x.del && x.title); };
const menu = () => Store.get('meta', 'menu').v === 's' ? 's' : 'f';
const L = t => t && typeof t === 'object' ? t[menu()] : t;
const tasks = () => merged(TASKS, 'tasks').map(t => ({ ...t, title: L(t.title) })).sort((a, b) => !!a.done - !!b.done || (a.due || '9').localeCompare(b.due || '9'));
const shifts = () => Store.get('meta', 'shift').list || [];
const items = () => { const S = shifts(); return merged(PROGRAM, 'program').map(p => { let m = p.m; if (!p.fix) for (const s of S.slice(p.ab || 0)) if (m >= s.from && (m < LOCK || s.from >= 1440)) m += s.add; return { ...p, at: m }; }).sort((a, b) => a.at - b.at || !!b.fix - !!a.fix); };
const prog = id => { const a = tasks().filter(t => t.fam === id); return { all: a.length, done: a.filter(t => t.done).length }; };
const points = id => Store.list('scores').filter(s => s.f === id).reduce((n, s) => n + (+s.p || 0), 0) + leadPoints(id);
const ranking = () => FAMS.map(f => ({ f, p: points(f.id) })).sort((a, b) => b.p - a.p);
const wishes = () => Store.list('wishes').sort((a, b) => (a.at || 0) - (b.at || 0));
const guests = id => Store.get('meta', 'g-' + id);
const role = r => Store.get('meta', 'r-' + r.id).who || r.who;
const me = () => PEOPLE.find(p => p.id === Store.me);
const late = t => !t.done && t.due && t.due < today();
const current = () => { const n = nowMin(), a = items(); if (!a.length || n < a[0].at || n > a[a.length - 1].at + 60) return null; let i = 0; while (a[i + 1] && a[i + 1].at <= n) i++; return { now: a[i], next: a[i + 1] }; };

/* ===== قطع مشتركة ===== */
const PEN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.800" stroke-linejoin="round"><path d="M4 20l1-4L16 5l3 3L8 19z"/></svg>';
const OK = '<svg viewBox="0 0 24 24" fill="none" stroke-width="3.500" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.500l5 5L19 7.500"/></svg>';
const tick = (act, id, done, label) => `<button class="tick" id="k-${esc(id)}" role="checkbox" aria-checked="${!!done}" aria-label="${esc(label)}" data-act="${act}" data-id="${esc(id)}"><i>${OK}</i></button>`;
const chip = id => `<span class="chip" style="--c:${fam(id).c}">عيلة ${fam(id).n}</span>`;
const taskRow = (t, who) => `<li class="${t.done ? 'done' : ''}">${tick('done', t.id, t.done, t.title)}<div class="t"><strong>${esc(t.title)}</strong>${who ? chip(t.fam) : ''}${t.due && !t.done ? `<small class="${late(t) ? 'late' : ''}">${late(t) ? 'متأخرة، كانت' : t.due === today() ? 'النهارده،' : 'لحد'} ${dayName(t.due)}</small>` : ''}${t.done && t.by ? `<small>خلّصها ${esc(nameOf(t.by))}</small>` : ''}${t.note && !t.done ? `<small>${esc(t.note)}</small>` : ''}</div><button class="icon" data-act="edit" data-k="task" data-id="${esc(t.id)}" aria-label="تعديل ${esc(t.title)}">${PEN}</button></li>`;
/* قايمة مجمّعة: المهمة المشتركة بين العائلات تظهر مرة واحدة ومعاها العائلات اللي فاضلة */
const grouped = (a, max) => {
  const g = new Map(); for (const t of a) { const k = t.title + '|' + t.due; g.set(k, [...(g.get(k) || []), t]); }
  return [...g.values()].slice(0, max).map(l => l.length === 1 ? taskRow(l[0], 1) : `<li><div class="t"><strong>${esc(l[0].title)}</strong><small class="${late(l[0]) ? 'late' : ''}">${late(l[0]) ? 'متأخرة، كانت' : l[0].due === today() ? 'النهارده،' : 'لحد'} ${dayName(l[0].due)}. فاضل دول، دوس على اللي خلّص:</small><div class="who">${l.map(t => `<button id="k-${esc(t.id)}" data-act="done" data-id="${esc(t.id)}" aria-label="عيلة ${fam(t.fam).n} خلّصت"><span class="chip" style="--c:${fam(t.fam).c}">${fam(t.fam).n}</span></button>`).join('')}</div></div></li>`).join('');
};
const sync = () => { const m = Store.mode; return `<span class="sync ${m === 'shared' ? 'on' : ''}"><i></i>${m === 'shared' ? 'التعديلات بتظهر لكل اللي داخلين' : m === 'wait' ? 'بنجيب آخر التعديلات' : m === 'read' ? 'مشاهدة بس، تعديلاتك على جهازك' : m === 'off' ? 'مفيش نت، تعديلاتك هتتبعت أول ما يرجع' : 'محفوظ على الجهاز ده بس'}</span>`; };
const boardRows = r => { const max = Math.max(1, ...r.map(x => x.p)); return r.map(x => `<li style="--c:${x.f.c}"><span>${x.f.n}</span><span class="bar"><i style="width:${x.p / max * 100}%"></i></span><b>${ar(x.p)}</b></li>`).join(''); };

/* ===== رسمة العمارة ===== */
function building() {
  const COL = ['#ffcf3f', '#35c9b5', '#ffb3c7', '#ff8a65'];
  const burst = (x, y, r, c) => `<g stroke="${c}" stroke-width="2.600" stroke-linecap="round">${Array.from({ length: 14 }, (_, i) => { const a = i / 14 * 6.283, k = i % 2 ? .72 : 1; return `<path d="M${(x + Math.cos(a) * r * .35).toFixed(1)} ${(y + Math.sin(a) * r * .35).toFixed(1)}L${(x + Math.cos(a) * r * k).toFixed(1)} ${(y + Math.sin(a) * r * k).toFixed(1)}"/>`; }).join('')}</g>`;
  const bulbs = (x1, y1, x2, y2, sag, n) => { const mx = (x1 + x2) / 2, my = Math.max(y1, y2) + sag; return `<path d="M${x1} ${y1}Q${mx} ${my} ${x2} ${y2}" fill="none" stroke="#33061a" stroke-width="1.600"/>` + Array.from({ length: n }, (_, i) => { const t = (i + .5) / n, u = 1 - t; return `<circle class="tw" cx="${(u * u * x1 + 2 * u * t * mx + t * t * x2).toFixed(1)}" cy="${(u * u * y1 + 2 * u * t * my + t * t * y2 + 3).toFixed(1)}" r="3.400" fill="${COL[i % 4]}"/>`; }).join(''); };
  const person = (x, y, h, hat) => `<path d="M${x - 9} ${y}v-${h * .5}a9 9 0 0 1 18 0v${h * .5}z" fill="#5a1029"/><circle cx="${x}" cy="${y - h * .5 - 14}" r="7" fill="#5a1029"/><path d="M${x - 6} ${y - h * .5 - 19}l6-14 6 14z" fill="${hat}"/>`;
  const flat = (id, x, y, w) => {
    const f = fam(id), p = prog(id), r = p.all ? p.done / p.all : 0, full = r === 1, dw = w * (w > 200 ? .62 : .54), dx = x + (w - dw) / 2, sw = w > 200 ? 34 : 24;
    const louv = sx => `<rect x="${sx}" y="${y}" width="${sw}" height="62" fill="#1f9c8c"/><path d="M${sx + 4} ${y + 10}h${sw - 8}M${sx + 4} ${y + 19}h${sw - 8}M${sx + 4} ${y + 28}h${sw - 8}M${sx + 4} ${y + 37}h${sw - 8}M${sx + 4} ${y + 46}h${sw - 8}" stroke="#0f6e63" stroke-width="3"/>`;
    return `<g data-act="fam" data-id="${id}" role="button" tabindex="0" aria-label="عيلة ${f.n}: ${ar(p.done)} من ${ar(p.all)} مهام خلصت">
      <rect x="${dx}" y="${y}" width="${dw}" height="64" fill="#33061a"/><rect class="lit" x="${dx}" y="${y}" width="${dw}" height="64" fill="url(#lit)" opacity="${(.1 + r * .9).toFixed(2)}"/>
      ${id === 'sherif' ? `<path d="M${x + w / 2} ${y + 6}l17 21h-9l14 19h-44l14-19h-9z" fill="#1c6b47"/><path d="M${x + w / 2} ${y + 6}l17 21h-9l14 19h-22z" fill="#134f34"/><circle cx="${x + w / 2}" cy="${y + 6}" r="4" fill="#ffcf3f"/><circle class="tw" cx="${x + w / 2 - 6}" cy="${y + 24}" r="2.600" fill="#ffb3c7"/><circle class="tw" cx="${x + w / 2 + 7}" cy="${y + 36}" r="2.600" fill="#ffcf3f"/><circle class="tw" cx="${x + w / 2 - 10}" cy="${y + 40}" r="2.600" fill="#fff1e4"/>` : ''}
      ${full ? person(dx + 15, y + 62, 40, '#ff8a65') + person(dx + dw - 15, y + 62, 34, '#35c9b5') : ''}
      <path d="M${x + w / 2} ${y}v64" stroke="#33061a" stroke-width="${id === 'sherif' ? 0 : 3}"/>
      ${louv(dx - sw)}${louv(dx + dw)}
      <rect class="sill" x="${x - 4}" y="${y + 54}" width="${w + 8}" height="36" rx="3" fill="#ffe3cf"/><path d="M${x - 4} ${y + 82}h${w + 8}v5a3 3 0 0 1-3 3h-${w + 2}a3 3 0 0 1-3-3z" fill="#d99a86"/>
      <text x="${x + w - 6}" y="${y + 76}" font-size="${w > 200 ? 24 : 21}" fill="#3a0616" text-anchor="start" direction="rtl">${w > 200 ? 'بيت شريف' : 'عيلة ' + f.n}</text><text x="${x + 6}" y="${y + 76}" font-size="19" fill="${full ? '#0f6e63' : '#8f1436'}" text-anchor="end" direction="rtl">${full ? 'تمام' : ar(`${p.done} من ${p.all}`)}</text></g>`;
  };
  return `<svg class="house" viewBox="0 0 400 468" role="group" aria-label="عمارة فيها خمس بلكونات، كل بلكونة بتنوّر لما العيلة تخلّص مهامها">
    <defs><linearGradient id="lit" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff0a8"/><stop offset="1" stop-color="#ffb52e"/></linearGradient></defs>
    ${burst(52, 42, 38, '#ffcf3f')}${burst(352, 62, 30, '#35c9b5')}${burst(210, 22, 22, '#ffb3c7')}
    <g fill="#8a1c3c"><path d="M-400 468V300h70v-40h60v70h54v-96h64v62h58v-34h56v206zM1100 468V418h-80v-22h-66v34h-90v-24h-60v-20h-74v36h-70v-28h-64v18h-90v-34h-76v-26h-60v116z"/><path d="M-62 300l5-130c-10-3-12-14-9-22h32c3 8 1 19-9 22l5 130zM-52 148v-24h4v24z"/></g>
    <path d="M30 98h340v370H30z" fill="#d9806c"/><path d="M326 98h44v370h-44z" fill="#b05a55"/>
    <path d="M22 88h356v14H22z" fill="#f0a990"/><path d="M326 88h52v14h-52z" fill="#c9756a"/>
    <path d="M58 88V60h42v28z" fill="#8f1436"/><path d="M58 60h42v7H58z" fill="#b52a40"/>
    <path d="M268 88l8-22" stroke="#33061a" stroke-width="4"/><path d="M256 48c0 17 12 27 27 25z" fill="#fff1e4"/><path d="M270 61l14-13" stroke="#33061a" stroke-width="2.600"/>
    <path d="M304 88l6-16" stroke="#33061a" stroke-width="3"/><path d="M299 58c0 12 9 20 20 18z" fill="#f3c3b8"/>
    ${flat('magdy', 46, 122, 142)}${flat('tony', 212, 122, 142)}${flat('wagdy', 46, 232, 142)}${flat('mina', 212, 232, 142)}
    ${bulbs(40, 330, 360, 330, 26, 13)}
    ${flat('sherif', 46, 358, 308)}
    <path d="M-600 456h1600v14H-600z" fill="#33061a"/>
  </svg>`;
}

/* ===== الصفحات ===== */
const left = () => { const s = Math.max(0, Math.floor((MIDNIGHT - Date.now()) / 1000)); return [[Math.floor(s / 86400), 'يوم'], [Math.floor(s / 3600) % 24, 'ساعة'], [Math.floor(s / 60) % 60, 'دقيقة'], [s % 60, 'ثانية']]; };
const clockHtml = () => Date.now() >= MIDNIGHT ? '<h2>كل سنة وانتم طيبين</h2>' : `<div class="clock" id="clock" aria-label="فاضل على السنة الجديدة">${left().map(([n, u]) => `<span><b>${ar(n)}</b>${u}</span>`).join('')}</div>`;

const PAGES = {
  login() {
    return `<section class="hero enter"><div class="wrap"><form id="login" class="txt"><h1>سهرة راس السنة</h1><p class="when">الخميس ٣١ ديسمبر، ${startAt()}، بيت شريف</p>
      <fieldset><legend>انت مين؟</legend>${FAMS.map(f => `<div class="clan" style="--c:${f.c}">${PEOPLE.filter(p => p.fam === f.id).map(p => `<label><input type="radio" name="who" id="u-${p.id}" value="${p.id}" ${UI.who1 === p.id ? 'checked' : ''} required><span>${p.n}</span></label>`).join('')}</div>`).join('')}</fieldset>
      <label class="pass" for="l-pass">الباسورد<input id="l-pass" name="pass" type="password" inputmode="numeric" autocomplete="current-password" required></label>
      <button class="btn big" id="l-go">ادخل السهرة</button><p id="l-err" role="alert"></p></form>${building()}</div></section>`;
  },

  tonight() {
    const a = tasks(), todo = a.filter(t => !t.done), done = a.length - todo.length, cur = current(), s = Santa.count(), u = me(), mine = u ? todo.filter(t => t.fam === u.fam) : todo, st = items().find(p => p.id === 'p2')?.at ?? 1260, w = wishes();
    return `<section class="hero"><div class="wrap"><div class="txt">${u ? `<p class="hello">أهلًا ${u.n} <button data-act="logout">خروج</button></p>` : ''}<h1>سهرة راس السنة</h1><p class="when">الخميس ٣١ ديسمبر، ${clockText(st)}، بيت شريف</p>${clockHtml()}
      <p>${todo.length ? `خلص ${ar(done)} من ${ar(a.length)} مهمة. كل ما عيلة تخلّص، بلكونتها تنوّر.` : 'كل المهام خلصت والعمارة كلها منوّرة.'}</p>
      <div class="row"><button class="btn" data-act="play" data-id="countdown">شاشة العد التنازلي</button><button class="btn line" data-act="invite">ابعت الدعوة</button></div></div>${building()}</div></section>
    ${cur ? `<section class="band deep"><div class="wrap nowbox"><div><p class="soft">دلوقتي، من ${clockText(cur.now.at)}</p><h2>${esc(cur.now.title)}</h2><p>${esc(cur.now.note)}</p>${cur.now.game ? `<p style="margin-top:14px"><button class="btn" data-act="play" data-id="${esc(cur.now.game)}">شغّلها على الشاشة</button></p>` : ''}</div>${cur.next ? `<div><p class="soft">بعدها ${clockText(cur.next.at)}</p><h3>${esc(cur.next.title)}</h3>${chip(cur.next.fam)}</div>` : ''}</div></section>` : ''}
    ${mine.length ? `<section class="band"><div class="wrap"><h2>${u ? 'اللي على عيلتكم' : 'أقرب حاجات مطلوبة'}</h2><ul class="list" style="max-width:860px;margin-top:10px">${grouped(mine, u ? 6 : 5)}</ul><p style="margin-top:12px"><a class="btn line" href="#tasks">كل المهام</a></p></div></section>` : u ? `<section class="band"><div class="wrap"><h2>عيلتكم خلّصت كل اللي عليها</h2><p style="margin-top:8px">تسلم إيديكم. بلكونتكم منوّرة.</p></div></section>` : ''}
    <section class="band deep"><div class="wrap santa"><div style="display:grid;gap:12px;justify-items:start"><h2>سيكريت سانتا</h2><p>طلعلك مين في هاش درو؟ سجّله وسجّل هديتك. مين لمين مستخبي لحد فقرة الكشف في آخر السهرة.</p><p class="soft">${u && Store.santa.givers.includes(u.id) ? 'انت مسجّل. ' : ''}${s ? `سجّل ${ar(s)} من ${ar(PEOPLE.length)}` : 'لسه محدش سجّل'}</p><div class="row"><button class="btn" data-act="form" data-k="santa">سجّل هديتك</button><button class="btn line" data-act="play" data-id="santa">فقرة الكشف</button></div></div>${GIFT}</div></section>
    <section class="band wishes"><div class="wrap"><div class="row" style="justify-content:space-between"><h2>أمنيات ٢٠٢٧</h2><button class="btn" data-act="form" data-k="wish">اكتب أمنية</button></div>${w.length ? `<ul>${w.map(x => `<li><span>${esc(x.text)}<small>${esc(x.name)}</small></span><button class="icon" data-act="del" data-c="wishes" data-id="${esc(x.id)}" aria-label="امسح الأمنية"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M7 7l10 10M17 7L7 17"/></svg></button></li>`).join('')}</ul>` : '<p style="margin-top:8px">الأمنيات بتظهر على التلفزيون بعد ما الساعة تدق ١٢.</p>'}</div></section>`;
  },

  program() {
    const a = items(), cur = current()?.now?.id, n = shifts().length, clash = a.filter((p, i) => !p.fix && p.at < LOCK && !p.done && p.at + 10 > LOCK);
    return `<div class="wrap"><header class="head"><h1>برنامج السهرة</h1><div class="row"><button class="btn" data-act="shift">أخّر الباقي ١٥ دقيقة</button>${n ? '<button class="btn line" data-act="unshift">رجّع آخر تأخير</button>' : ''}<button class="btn line" data-act="form" data-k="item">ضيف فقرة</button><button class="btn wa" data-act="sendProgram">ابعت البرنامج</button></div>${sync()}</header>
    ${clash.length ? `<p class="warn">«${esc(clash[0].title)}» داخلة في وقت العد التنازلي. اختصر فقرة أو الغيها.</p>` : ''}
    <ol class="time">${a.map(p => { const c = clock(p.at); return `<li class="${p.done ? 'done' : ''} ${p.id === cur ? 'now' : ''}" style="--c:${fam(p.fam).c}"><div class="h">${c.t} <small>${c.p}</small></div><div class="d"></div><div class="b"><strong>${esc(p.title)}</strong>${p.note ? `<p>${esc(p.note)}</p>` : ''}${chip(p.fam)}${p.game ? `<button class="btn line" data-act="play" data-id="${esc(p.game)}">${p.game === 'countdown' ? 'افتح شاشة العد' : p.game === 'scores' ? 'اعلن النتيجة' : 'شغّل الفقرة'}</button>` : ''}</div><div>${tick('itemDone', p.id, p.done, 'خلصت: ' + p.title)}<button class="icon" data-act="edit" data-k="item" data-id="${esc(p.id)}" aria-label="تعديل ${esc(p.title)}">${PEN}</button></div></li>`; }).join('')}</ol></div>`;
  },

  tasks() {
    const f = UI.fam, only = UI.todo, a = tasks(), own = me()?.fam, show = f ? [fam(f)] : [...FAMS].sort((x, y) => (y.id === own) - (x.id === own));
    return `<div class="wrap"><header class="head"><h1>مين عليه إيه</h1><div class="row"><button class="btn" data-act="form" data-k="task">ضيف مهمة</button><button class="btn wa" data-act="sendAll">ابعت الموقف للجروب</button></div>${sync()}</header>
    <div class="pick"><button data-act="fam" data-id="" aria-pressed="${!f}">الكل</button>${[...FAMS].sort((x, y) => (y.id === own) - (x.id === own)).map(x => { const p = prog(x.id); return `<button data-act="fam" data-id="${x.id}" aria-pressed="${f === x.id}"><span class="chip" style="--c:${x.c};color:inherit">${x.n}</span> ${ar(p.done)} من ${ar(p.all)}</button>`; }).join('')}<button data-act="todo" aria-pressed="${only}">اللي لسه بس</button></div>
    <div class="fams ${f ? 'one' : ''}">${show.map(x => { const p = prog(x.id), l = a.filter(t => t.fam === x.id && !(only && t.done)); return `<section class="fam" style="--c:${x.c}"><div class="famhead"><div><h2>عيلة ${x.n}</h2><small class="soft">${clan(x.id)}. خلص ${ar(p.done)} من ${ar(p.all)}</small></div><button class="btn wa" data-act="sendFam" data-id="${x.id}">${p.done === p.all ? 'اشكرهم' : 'فكّرهم'}</button><div class="meter"><i style="width:${p.all ? p.done / p.all * 100 : 0}%"></i></div></div>${l.length ? `<ul class="list">${l.map(t => taskRow(t)).join('')}</ul>` : '<p class="soft">مفيش حاجة باقية هنا.</p>'}</section>`; }).join('')}</div></div>`;
  },

  games() {
    const k = UI.who, r = ranking(), any = r[0].p > 0, last = Store.list('scores').length;
    const SETS = [['live', 'الكل من موبايله', 'كل واحد يفتح اللعبة من موبايله، والإجابات بتظهر عند الكل.'], ['solo', 'تحديات فردية', 'العبوا في أي وقت. صاحب أحسن رقم في كل تحدي ياخد ٣ نقط لعيلته.'], ['pass', 'موبايل واحد أو التلفزيون', 'موبايل يلف على الناس، أو شاشة قدام الكل.']];
    const tile = g => { const t = g.fmt && tops(g)[0]; return `<button data-act="play" data-id="${g.id}" style="--c:${g.c}"><svg viewBox="0 0 64 64" aria-hidden="true">${g.svg}</svg><strong>${g.n}</strong><small>${t ? `الأول ${t.p.n}، ${g.fmt(t.v)}` : g.meta}</small></button>`; };
    return `<div class="wrap"><header class="head"><h1>ألعاب السهرة</h1><p>${ar(GAMES.length)} لعبة، والنقط بتتجمع لكل عيلة.</p></header>
    <div class="pick">${[['', 'الكل'], ...SETS].map(([v, n]) => `<button data-act="who" data-id="${v}" aria-pressed="${k === v}">${n}</button>`).join('')}</div>
    ${SETS.filter(([v]) => !k || v === k).map(([v, n, x]) => `<section class="gset"><h2>${n}</h2><p class="soft">${x}</p><div class="games">${GAMES.filter(g => g.who === v).map(tile).join('')}</div></section>`).join('')}
    <section class="band"><div class="row" style="justify-content:space-between;max-width:760px;margin-bottom:14px"><h2>النقط</h2><div class="row">${last ? '<button class="btn line" data-act="undo">الغي آخر نقطة</button>' : ''}<button class="btn" data-act="play" data-id="scores">اعلن النتيجة</button></div></div>${any ? `<ul class="board">${boardRows(r)}</ul><p style="margin-top:14px"><button class="btn ${UI.sure === 'scores' ? '' : 'line'}" data-act="zero">${UI.sure === 'scores' ? 'متأكد؟ صفّر النقط والتحديات' : 'صفّر النقط'}</button></p>` : '<p class="soft">لسه مفيش نقط. أول لعبة هتملا المكان ده.</p>'}</section></div>`;
  },

  organizer() {
    const t = tasks(), l = t.filter(late), soon = t.filter(x => !x.done && !late(x) && x.due && x.due <= new Date(Date.now() + CAIRO + 864e5).toISOString().slice(0, 10)), miss = FAMS.filter(f => guests(f.id).a == null);
    const A = FAMS.reduce((n, f) => n + (guests(f.id).a || 0), 0), K = FAMS.reduce((n, f) => n + (guests(f.id).k || 0), 0), eg = !(A + K), ca = eg ? PEOPLE.length : A, ck = eg ? 0 : K;
    const qty = q => { const v = q.q * (ca + ck * (q.same ? 1 : .5)); return q.r ? Math.ceil(v) : Math.ceil(v * 2) / 2; };
    const S = settle(), sc = Santa.check(), ex = Store.list('expenses').sort((a, b) => (a.at || 0) - (b.at || 0)), m = menu();
    const step = (f, k, n) => `<span class="step"><button id="${k}-${f}" data-act="guest" data-id="${f}" data-k="${k}" data-v="1" aria-label="زوّد ${n}">+</button><b>${guests(f)[k] == null ? '؟' : ar(guests(f)[k])}</b><button id="${k}m-${f}" data-act="guest" data-id="${f}" data-k="${k}" data-v="-1" aria-label="قلّل ${n}">−</button></span>`;
    return `<div class="wrap"><header class="head"><h1>لوحة المنظّم</h1>${sync()}<div class="pick">${[['s-follow', 'المتابعة'], ['s-roles', 'الأدوار'], ['s-guests', 'العدد والكميات'], ['s-santa', 'سيكريت سانتا'], ['s-money', 'الحساب'], ['s-planb', 'لو حصل كده']].map(([i, n]) => `<button data-act="jump" data-id="${i}">${n}</button>`).join('')}</div></header>
    <section class="sec" id="s-follow" style="border-top:0;padding-top:0"><h2>محتاج متابعة</h2>${l.length + soon.length ? `<ul class="list">${grouped([...l, ...soon], 12)}</ul>` : '<p class="soft">مفيش حاجة متأخرة ولا مطلوبة النهارده أو بكرة.</p>'}<div class="row">${FAMS.filter(f => prog(f.id).done < prog(f.id).all).map(f => `<button class="btn wa" data-act="sendFam" data-id="${f.id}">فكّر عيلة ${f.n}</button>`).join('')}</div></section>
    <section class="sec" id="s-roles"><h2>أدوار الليلة</h2><p class="soft">توزيع مقترح، غيّره زي ما تحب.</p><ul class="roles">${ROLES.map(r => `<li><div><strong>${r.n}</strong><small>${r.d}</small></div><select id="role-${r.id}" data-role="${r.id}" aria-label="${r.n}">${PEOPLE.map(p => `<option value="${p.id}" ${role(r) === p.id ? 'selected' : ''}>${p.n}</option>`).join('')}</select></li>`).join('')}</ul></section>
    <section class="sec" id="s-guests"><h2>جايين كام؟</h2><table><thead><tr><th>العيلة</th><th>كبار</th><th>أطفال</th></tr></thead><tbody>${FAMS.map(f => `<tr><td>${f.n}</td><td>${step(f.id, 'a', 'كبار عيلة ' + f.n)}</td><td>${step(f.id, 'k', 'أطفال عيلة ' + f.n)}</td></tr>`).join('')}</tbody></table>
      <p>${eg ? `لسه محدش رد، فالكميات تحت محسوبة على الـ ${ar(PEOPLE.length)} اسم اللي في القايمة، كلهم كبار.` : `المجموع ${ar(A)} كبير و${ar(K)} طفل.${miss.length ? ` فاضل رد: ${miss.map(f => f.n).join('، ')}.` : ''}`}</p>
      <h3 style="margin-top:14px">المنيو والكميات</h3><div class="seg" role="group" aria-label="نوع المنيو"><button data-act="menu" data-id="f" aria-pressed="${m === 'f'}">فطاري</button><button data-act="menu" data-id="s" aria-pressed="${m === 's'}">صيامي</button></div><p class="soft">٣١ ديسمبر جوه صيام الميلاد، فلو فيكم صايمين حوّلها صيامي والأصناف والمهام تتغيّر لوحدها.</p>
      <table class="two-t"><thead><tr><th>الصنف</th><th>الكمية تقريبًا</th><th>على مين</th></tr></thead><tbody>${QTY.map(q => `<tr><td>${L(q.n)}</td><td class="num">${ar(qty(q))} ${q.u}</td><td>${fam(q.fam).n}</td></tr>`).join('')}</tbody></table></section>
    <section class="sec" id="s-santa"><h2>سيكريت سانتا</h2><p>هنا بيظهر مين سجّل بس، من غير لمين.</p>${sc.in.length ? `<ul class="names">${sc.in.map(n => `<li>${esc(n)}</li>`).join('')}</ul>${sc.miss.length ? `<p class="soft">لسه ما سجّلوش:</p><ul class="names">${sc.miss.map(n => `<li class="miss">${esc(n)}</li>`).join('')}</ul>` : ''}${sc.dup.length ? `<p class="warn">فيه أكتر من واحد كاتب إنه جايب لـ ${sc.dup.map(esc).join(' و')}. راجعوا هاش درو.</p>` : ''}${!sc.miss.length && !sc.dup.length ? '<p>كل الأسماء راكبة على بعض، وجاهزين للكشف.</p>' : ''}` : '<p class="soft">لسه محدش سجّل.</p>'}<div class="row"><button class="btn" data-act="form" data-k="santa">${Store.api ? 'سجّل هديتك' : 'سجّل حد'}</button>${Store.api ? '' : '<button class="btn line" data-act="form" data-k="code">ضيف كود من واتساب</button>'}<button class="btn wa" data-act="sendSanta">ابعت الطريقة للجروب</button></div></section>
    <section class="sec" id="s-money"><h2>الحساب</h2><p class="soft">كل عيلة تكتب اللي دفعته، والتطبيق يقول مين يدفع لمين.</p><div class="seg" role="group" aria-label="طريقة القسمة"><button data-act="split" data-id="fam" aria-pressed="${S.by === 'fam'}">بالتساوي</button><button data-act="split" data-id="head" aria-pressed="${S.by === 'head'}">حسب العدد</button></div>${S.by === 'head' && eg ? '<p class="soft">اكتب عدد الجايين الأول. لحد ساعتها القسمة بالتساوي.</p>' : ''}
      ${ex.length ? `<ul class="list">${ex.map(e => `<li><div class="t"><strong>${esc(e.what)}</strong>${chip(e.fam)}</div><b class="num" style="padding-top:8px">${ar(Math.round(e.amount))} ج</b><button class="icon" data-act="edit" data-k="exp" data-id="${esc(e.id)}" aria-label="تعديل ${esc(e.what)}">${PEN}</button></li>`).join('')}</ul><p><strong>المجموع ${ar(Math.round(S.total))} جنيه.</strong></p>${S.moves.length ? `<ul class="owe">${S.moves.map(x => `<li>عيلة ${fam(x.from).n} تدفع لعيلة ${fam(x.to).n} ${ar(x.n)} جنيه</li>`).join('')}</ul>` : '<p>الحساب خالص بين الكل.</p>'}` : ''}<div class="row"><button class="btn" data-act="form" data-k="exp">ضيف مصروف</button>${ex.length ? '<button class="btn wa" data-act="sendMoney">ابعت الحساب</button>' : ''}</div></section>
    <section class="sec" id="s-planb"><h2>لو حصل كده</h2><ul class="plan two">${PLANB.map(([a, b]) => `<li><strong>${a}</strong><small>${b}</small></li>`).join('')}</ul></section></div>`;
  },
};

function settle() {
  const by = Store.get('meta', 'split').v || 'fam', ex = Store.list('expenses'), total = ex.reduce((n, e) => n + (+e.amount || 0), 0);
  let w = FAMS.map(f => by === 'head' ? (guests(f.id).a || 0) + (guests(f.id).k || 0) / 2 : 1); if (!w.some(Boolean)) w = FAMS.map(() => 1);
  const sum = w.reduce((a, b) => a + b, 0), bal = FAMS.map((f, i) => ({ id: f.id, b: ex.filter(e => e.fam === f.id).reduce((n, e) => n + (+e.amount || 0), 0) - total * w[i] / sum })), moves = [];
  for (let n = 0; n < 9; n++) { bal.sort((a, b) => a.b - b.b); const d = bal[0], c = bal[4], x = Math.min(-d.b, c.b); if (x < 1) break; moves.push({ from: d.id, to: c.id, n: Math.round(x) }); d.b += x; c.b -= x; }
  return { by, total, moves };
}

/* ===== رسم وتنقل ===== */
const UI = { page: 'tonight', fam: '', todo: false, who: '', sure: '' };
let stage = null, dirty = false;
function render() {
  const m = $('#main'), f = document.activeElement;
  if (m.contains(f) && /^(SELECT|INPUT|TEXTAREA)$/.test(f.tagName)) { dirty = true; return; }
  dirty = false;
  const id = m.contains(f) ? f.id : '', px = [...m.querySelectorAll('.pick')].map(e => e.scrollLeft);
  const out = Store.api && !Store.token; document.body.classList.toggle('out', out);
  if (out && $('#login')) return;
  m.innerHTML = PAGES[out ? 'login' : UI.page]();
  [...m.querySelectorAll('.pick')].forEach((e, i) => { if (px[i]) e.scrollLeft = px[i]; });
  if (id) document.getElementById(id)?.focus({ preventScroll: true });
  for (const a of document.querySelectorAll('nav a')) a.hash === '#' + UI.page ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current');
}
let queued = false;
function changed() { if (queued) return; queued = true; queueMicrotask(() => { queued = false; render(); if (stage) { give(); $('#play').refresh?.(); } }); }
function go() {
  const h = location.hash.slice(1);
  if (h === 'countdown' && !(Store.api && !Store.token)) { render(); return play('countdown'); }
  UI.page = PAGES[h] && h !== 'login' ? h : 'tonight'; UI.sure = ''; render(); scrollTo(0, 0);
}

/* ===== المسرح ===== */
function play(id) {
  const g = GAMES.find(x => x.id === id) || (SHOWS[id] && { id, ...SHOWS[id] }); if (!g) return;
  stageEnd(); stage = g; $('#stageT').textContent = g.n;
  const p = $('#play'); p.className = ''; p.innerHTML = ''; p.scrollTop = 0;
  if (!$('#stage').open) $('#stage').showModal();
  g.stop = g.mount(p); give();
}
function stageEnd() { if (!stage) return; const p = $('#play'); try { stage.stop?.(); } catch {} p.onclick = null; p.refresh = null; p.innerHTML = ''; stage = null; }
function give() {
  const e = $('#give'); e.hidden = !stage?.pts; if (e.hidden) return;
  e.innerHTML = `<p><span>مين كسب؟ دوس على العيلة تاخد ${stage.pts === 1 ? 'نقطة' : ar(stage.pts) + ' نقط'}</span>${Store.list('scores').length ? '<button data-act="undo">الغي آخر نقطة</button>' : ''}</p><div>${FAMS.map(f => `<button id="pt-${f.id}" data-act="point" data-id="${f.id}" style="--c:${f.c}">${f.n}<b>${ar(points(f.id))}</b></button>`).join('')}</div>`;
}

/* ===== النماذج ===== */
const famSelect = v => `<label>على مين<select id="f-fam" name="fam">${FAMS.map(f => `<option value="${f.id}" ${v === f.id ? 'selected' : ''}>عيلة ${f.n}</option>`).join('')}</select></label>`;
const input = (n, label, v, x = '') => `<label>${label}<input id="f-${n}" name="${n}" value="${esc(v ?? '')}" ${x}></label>`;
const uid = p => p + Date.now().toString(36) + rnd(1296).toString(36);
let openNow = null;
const FORMS = {
  task: { col: 'tasks', t: 'مهمة', get: id => tasks().find(x => x.id === id) || { fam: UI.fam || 'sherif', due: '2026-12-31' },
    html: v => input('title', 'المطلوب', v.title, 'required maxlength="120"') + famSelect(v.fam) + input('due', 'لحد يوم', v.due, 'type="date" min="2026-12-20" max="2027-01-05"') + input('note', 'ملحوظة', v.note, 'maxlength="200"'),
    save(id, d) { Store.put('tasks', id || uid('x'), d); } },
  item: { col: 'program', t: 'فقرة', get: id => { const p = items().find(x => x.id === id); return p ? { ...p, time: toInput(p.at) } : { fam: 'mina', time: '22:00' }; },
    html: v => input('title', 'اسم الفقرة', v.title, 'required maxlength="80"') + input('time', v.fix ? 'الميعاد (ثابت)' : 'الميعاد', v.time, `type="time" required ${v.fix ? 'readonly' : ''}`) + famSelect(v.fam) + input('note', 'التفاصيل', v.note, 'maxlength="240"'),
    save(id, { time, ...d }) { const old = items().find(x => x.id === id); if (!old || toInput(old.at) !== time) Object.assign(d, { m: fromInput(time), ab: shifts().length }); Store.put('program', id || uid('y'), d); } },
  exp: { col: 'expenses', t: 'مصروف', get: id => Store.list('expenses').find(x => x.id === id) || { fam: me()?.fam || 'mina' },
    html: v => input('what', 'اتصرف على إيه', v.what, 'required maxlength="80"') + input('amount', 'المبلغ بالجنيه', v.amount, 'type="number" inputmode="decimal" min="1" step="any" required') + famSelect(v.fam).replace('على مين', 'مين دفع'),
    save(id, d) { Store.put('expenses', id || uid('e'), { ...d, amount: +d.amount, ...(id ? {} : { at: Date.now() }) }); } },
  wish: { t: 'أمنية لـ ٢٠٢٧', get: () => ({}), html: () => input('name', 'اسمك', me()?.n, 'maxlength="40" autocomplete="off"') + '<label>أمنيتك<textarea id="f-text" name="text" required maxlength="140"></textarea></label>',
    save(_, d) { Store.put('wishes', uid('w'), { ...d, at: Date.now() }); } },
  santa: { t: 'سجّل هديتك', get: () => ({}), html() {
      const u = me(), opt = p => `<option value="${p.id}">${p.n}</option>`, pick = (n, l, a) => `<label>${l}<select id="f-${n}" name="${n}" required><option value="">اختار الاسم</option>${a.map(opt).join('')}</select></label>`;
      return `<p class="soft">زي ما طلعلك في هاش درو. مين لمين مش هيظهر لحد قبل فقرة الكشف.</p>${u ? '' : pick('g', 'انت مين', PEOPLE)}${pick('r', 'هتجيب هدية لمين', PEOPLE.filter(p => p !== u))}${input('w', 'جبتله إيه؟ (ممكن تكتبها بعدين)', '', 'maxlength="80" autocomplete="off"')}<p class="soft">${u && Store.santa.givers.includes(u.id) ? 'انت مسجّل قبل كده. لو سجّلت تاني، الجديد هيمسح القديم.' : 'لو غيّرت رأيك سجّل تاني، والجديد هيمسح القديم.'}</p>`;
    },
    async save(_, d) {
      if (d.g === d.r) { toast('مينفعش تجيب هدية لنفسك'); return false; }
      if (Store.api) {
        const r = await Store.rpc('party_santa', { p_token: Store.token, p_receiver: d.r, p_gift: d.w });
        if (r.err === 'auth') { Store.expired(); return false; }
        if (r.err) { toast('راجع الاسم وجرّب تاني'); return false; }
        await Store.sync(); return true;
      }
      const g = nameOf(d.g), r = nameOf(d.r); Santa.save({ g, r, w: d.w });
      if (Store.mode === 'shared') return true;
      openMsg('ابعت الكود للمنظّم', `سجّلت في سيكريت سانتا 🎁 ده الكود بتاعي، من غير ما حد يعرف مين لمين:\n${Santa.code(g, r, d.w)}`, 'هديتك متسجلة على الموبايل ده بس. عشان تظهر في الكشف ابعت الكود ده للمنظّم، والأسماء جواه مستخبية.');
      return true;
    } },
  code: { t: 'ضيف كود من واتساب', get: () => ({}), html: () => '<p class="soft">الصق الرسالة زي ما هي، أو كذا رسالة مع بعض.</p><label>الأكواد<textarea id="f-text" name="text" required></textarea></label>',
    save(_, d) { const a = Santa.read(d.text); if (!a.length) { toast('مفيش كود صحيح في الرسالة'); return false; } a.forEach(o => Santa.save(o)); toast(`اتضاف: ${a.map(o => o.g).join('، ')}`); } },
};
function sheet(title, body, foot = '') {
  const s = $('#sheet'); s.innerHTML = `<form novalidate><h2>${esc(title)}</h2>${body}<div class="row">${foot}<button type="button" class="btn line" data-act="sheetClose">${foot ? 'رجوع' : 'تمام'}</button></div></form>`;
  if (!s.open) s.showModal(); s.scrollTop = 0; return s;
}
function openForm(kind, id = '', vals) {
  const F = FORMS[kind], v = { ...F.get(id), ...vals }; openNow = { kind, id };
  const s = sheet(id ? `تعديل ${F.t}` : F.col ? `${F.t} ${kind === 'exp' ? 'جديد' : 'جديدة'}` : F.t, F.html(v), `<button class="btn">احفظ</button>${id && F.col && !v.fix ? `<button type="button" class="btn line" data-act="del" data-c="${F.col}" data-id="${esc(id)}">امسح</button>` : ''}`);
  if (vals) for (const [k, x] of Object.entries(vals)) if (s.querySelector(`[name="${k}"]`)) s.querySelector(`[name="${k}"]`).value = x;
  s.querySelector('form').onsubmit = async e => {
    e.preventDefault(); const f = e.target, go = f.querySelector('.btn:not([type])'); if (!f.reportValidity()) return;
    const d = Object.fromEntries([...new FormData(f)].map(([k, x]) => [k, String(x).trim()]));
    if ([...f.querySelectorAll('[required]')].some(i => !i.value.trim())) return toast('كمّل الخانات المطلوبة');
    let r; go.disabled = true;
    try { r = await F.save(id, d); } catch { toast('الحفظ ما اشتغلش. اتأكد من النت وجرّب تاني'); r = false; }
    go.disabled = false; if (r === false) return;
    if (s.contains(f)) { s.close(); if (kind !== 'code') toast('اتحفظ'); }
  };
}
function openMsg(title, text, hint = 'راجع الرسالة وعدّلها، وبعدين ابعتها.') {
  openNow = null;
  const s = sheet(title, `<p class="soft">${esc(hint)}</p><textarea class="msg" id="f-msg" aria-label="نص الرسالة"></textarea>`, '<a class="btn wa" id="wa" target="_blank" rel="noopener">افتح واتساب</a><button type="button" class="btn" data-act="copy">انسخ</button>');
  const t = s.querySelector('#f-msg'), a = s.querySelector('#wa'); t.value = text;
  const link = () => { a.href = 'https://wa.me/?text=' + encodeURIComponent(t.value); }; t.oninput = link; link();
  s.querySelector('form').onsubmit = e => e.preventDefault();
}
let tt = 0;
function toast(t) { const e = $('#toast'); e.textContent = t; try { e.hidePopover(); e.showPopover(); } catch {} requestAnimationFrame(() => e.classList.add('on')); clearTimeout(tt); tt = setTimeout(() => { e.classList.remove('on'); setTimeout(() => { try { e.hidePopover(); } catch {} }, 220); }, 2800); }

/* ===== رسايل واتساب ===== */
const startAt = () => clockText(items().find(p => p.id === 'p2')?.at ?? 1260);
const link = () => Store.api ? `\n\nالتطبيق: ${location.origin + location.pathname}\nاختار اسمك واكتب الباسورد اللي معاك.` : '';
const MSG = {
  invite: () => `كل سنة وانتم طيبين 🎉\nمعزومين على سهرة راس السنة\n\nالخميس ٣١ ديسمبر ٢٠٢٦، ${startAt()}\nبيت شريف\nعائلات مجدي وتوني ووجدي وشريف ومينا\n\nردّوا علينا: جايين كام كبير وكام طفل؟${link()}`,
  fam(id) {
    const f = fam(id), a = tasks().filter(t => t.fam === id), todo = a.filter(t => !t.done);
    if (!todo.length) return `عيلة ${f.n}، تسلم إيديكم! كل اللي عليكم لسهرة راس السنة خلص ✅\nمستنيينكم الخميس ${startAt()} في بيت شريف 🎉`;
    return `سهرة راس السنة 🎉 الخميس ٣١ ديسمبر، ${startAt()}، بيت شريف\n\nعيلة ${f.n}، ده اللي فاضل عليكم:\n${todo.map(t => `⬜ ${t.title}${t.due ? ` (لحد ${dayName(t.due)})` : ''}`).join('\n')}${a.length > todo.length ? `\n\nوده خلص:\n${a.filter(t => t.done).map(t => `✅ ${t.title}`).join('\n')}` : ''}\n\n${Store.api ? 'أي حاجة تخلص علّموا عليها في التطبيق.' + link() : 'أي حاجة تخلص ابعتولنا «تم» واسمها.'}`;
  },
  all() { const a = tasks(); return `موقف سهرة راس السنة 🎉\n\n${FAMS.map(f => { const p = prog(f.id), l = a.filter(t => t.fam === f.id && late(t)).length; return `${p.done === p.all ? '✅' : '⬜'} عيلة ${f.n}: ${ar(p.done)} من ${ar(p.all)}${l ? `، منهم ${ar(l)} متأخر` : ''}`; }).join('\n')}\n\nالميعاد الخميس ${startAt()} في بيت شريف.`; },
  program: () => `برنامج سهرة راس السنة 🎉\nالخميس ٣١ ديسمبر، بيت شريف\n\n${items().map(p => `${clockText(p.at)}  ${p.title} (${fam(p.fam).n})`).join('\n')}`,
  money() { const S = settle(); return `حساب سهرة راس السنة\nالمجموع ${ar(Math.round(S.total))} جنيه\n\n${S.moves.map(x => `عيلة ${fam(x.from).n} ← عيلة ${fam(x.to).n}: ${ar(x.n)} جنيه`).join('\n') || 'الحساب خالص بين الكل'}`; },
  santa: () => 'سيكريت سانتا 🎁\n\n١. هات هدية للي طلعلك في هاش درو، ولفّها، واكتب عليها اسمه هو بس.\n٢. افتح تطبيق السهرة، ودوس «سجّل هديتك»، واختار اسمه واكتب جبتله إيه.\n' + (Store.api ? '٣' : '٣. لو ظهرلك كود ابعته للمنظّم. الأسماء جواه مستخبية.\n٤') + '. حط الهدية في الركن أول ما توصل، وما تقولش لحد!\n\nالكشف في آخر السهرة 🤫' + link(),
};

/* ===== الأوامر ===== */
const ACT = {
  logout: () => Store.logout(),
  done: ({ id }) => { const t = tasks().find(x => x.id === id); if (!t) return; Store.put('tasks', id, { done: !t.done }); const p = prog(t.fam); if (!t.done && p.done === p.all) toast(`عيلة ${fam(t.fam).n} خلّصت كل اللي عليها`); },
  itemDone: ({ id }) => { const p = items().find(x => x.id === id); if (p) Store.put('program', id, { done: !p.done }); },
  fam: ({ id }) => { UI.fam = id; if (UI.page !== 'tasks') location.hash = 'tasks'; else render(); },
  todo: () => { UI.todo = !UI.todo; render(); }, who: ({ id }) => { UI.who = id; render(); },
  edit: ({ k, id }) => openForm(k, id), form: ({ k }) => openForm(k),
  del: ({ c, id }) => { Store.put(c, id, { del: true }); if ($('#sheet').open) $('#sheet').close(); toast('اتمسح'); },
  play: ({ id }) => { Snd.wake(); play(id); },
  stageClose: () => $('#stage').close(), sheetClose: () => $('#sheet').close(),
  full: () => { const f = document.fullscreenElement ? document.exitFullscreen() : $('#stage').requestFullscreen?.(); f?.catch?.(() => toast('ملء الشاشة مش متاح هنا. افتح التطبيق في المتصفح')); if (!f && !document.fullscreenElement) toast('ملء الشاشة مش متاح على الجهاز ده'); },
  point: ({ id }) => { Snd.beep(880, .12); Store.put('scores', uid('s'), { f: id, p: stage?.pts || 1, g: stage?.id || '', at: Date.now() }); toast(`${stage?.pts === 1 ? 'نقطة' : ar(stage?.pts || 1) + ' نقط'} لعيلة ${fam(id).n}`); },
  undo: () => { const l = Store.list('scores').sort((a, b) => b.at - a.at)[0]; if (l) { Store.put('scores', l.id, { del: true }); toast(`اتلغت آخر نقطة لعيلة ${fam(l.f).n}`); } },
  zero: () => { if (UI.sure !== 'scores') { UI.sure = 'scores'; return render(); } UI.sure = ''; for (const s of Store.list('scores')) Store.put('scores', s.id, { del: true }); for (const g of SOLOS) for (const t of tops(g)) Store.put('meta', `top-${g.id}-${t.p.id}`, { v: null }); },
  shift: () => { const from = Math.max(0, Math.floor(nowMin())); Store.put('meta', 'shift', { list: [...shifts(), { from, add: 15 }] }); toast('الفقرات الجاية اتأخرت ربع ساعة، والعد التنازلي في ميعاده'); },
  unshift: () => Store.put('meta', 'shift', { list: shifts().slice(0, -1) }),
  guest: ({ id, k, v }) => { const g = guests(id); Store.put('meta', 'g-' + id, { a: g.a ?? 0, k: g.k ?? 0, [k]: Math.max(0, Math.min(40, (g[k] ?? 0) + +v)) }); if (!Store.get('tasks', 'c1-' + id).done) Store.put('tasks', 'c1-' + id, { done: true }); },
  menu: ({ id }) => Store.put('meta', 'menu', { v: id }), split: ({ id }) => Store.put('meta', 'split', { v: id }),
  jump: ({ id }) => document.getElementById(id).scrollIntoView({ behavior: calm() ? 'auto' : 'smooth' }),
  invite: () => openMsg('الدعوة', MSG.invite()), sendFam: ({ id }) => openMsg(`رسالة لعيلة ${fam(id).n}`, MSG.fam(id)), sendAll: () => openMsg('الموقف للجروب', MSG.all()),
  sendProgram: () => openMsg('البرنامج للجروب', MSG.program()), sendMoney: () => openMsg('الحساب للجروب', MSG.money()), sendSanta: () => openMsg('طريقة سيكريت سانتا', MSG.santa()),
  copy: async () => { const t = $('#f-msg'); try { await navigator.clipboard.writeText(t.value); } catch { t.select(); try { document.execCommand('copy'); } catch { return toast('حدّد النص وانسخه بإيدك'); } } toast('اتنسخت'); },
};
document.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b && ACT[b.dataset.act]) ACT[b.dataset.act](b.dataset, b); });
document.addEventListener('keydown', e => { const b = e.target.closest?.('g[data-act]'); if (b && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); ACT[b.dataset.act](b.dataset, b); } });
document.addEventListener('change', e => { const r = e.target.dataset?.role; if (r) { const v = e.target.value; e.target.blur(); Store.put('meta', 'r-' + r, { who: v }); } });
document.addEventListener('focusout', () => setTimeout(() => { if (dirty) render(); }));
$('#stage').addEventListener('close', () => { stageEnd(); if (location.hash === '#countdown') location.hash = 'tonight'; });
$('#sheet').addEventListener('close', () => { openNow = null; });
$('#sheet').addEventListener('click', e => { if (e.target === e.currentTarget) e.currentTarget.close(); });
addEventListener('hashchange', go);
document.addEventListener('submit', async e => {
  if (e.target.id !== 'login') return; e.preventDefault();
  const f = e.target, b = $('#l-go'), err = $('#l-err'); if (!f.reportValidity()) return;
  b.disabled = true; err.textContent = ''; let r;
  try { r = await Store.login(f.who.value, f.pass.value.trim()); } catch { r = 'net'; }
  b.disabled = false;
  if (r) { err.textContent = { bad: 'الباسورد مش مظبوط. جرّب تاني.', slow: 'محاولات كتير غلط. استنى دقيقتين وجرّب.' }[r] || 'مفيش اتصال. اتأكد من النت وجرّب تاني.'; f.pass.select(); }
  else { document.activeElement?.blur(); go(); }
});
document.addEventListener('change', e => { if (e.target.name === 'who') $('#l-pass').focus(); });

let minute = 0;
setInterval(() => {
  const c = $('#clock'); if (c) { if (Date.now() >= MIDNIGHT) render(); else left().forEach(([n], i) => { const b = c.children[i].firstChild, v = ar(n); if (b.textContent !== v) b.textContent = v; }); }
  const m = Math.floor(nowMin()); if (m !== minute) { if (minute && current() && !$('#sheet').open) render(); minute = m; }
}, 1000);

/* نسخة جديدة من الصفحة بتعمل إعادة تحميل: نرجّع اللي كان بيتكتب */
window.claude?.hot?.snapshot?.(() => ({ form: openNow && { ...openNow, v: Object.fromEntries(new FormData($('#sheet form'))) }, ui: UI, stage: stage?.id || '' }));
function boot(d = {}) {
  Store.init(); Store.startApi(); if (me()) UI.fam = me().fam; if (d.ui) Object.assign(UI, d.ui); go(); Store.connect();
  if (d.stage) play(d.stage); if (d.form && FORMS[d.form.kind]) openForm(d.form.kind, d.form.id, d.form.v);
}
if (window.claude?.hot?.ready) claude.hot.ready(d => boot(d || {})); else boot(window.claude?.hot?.data || {});
