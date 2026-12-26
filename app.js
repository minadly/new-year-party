/* الحالة، الحفظ، والصفحات */

const CAIRO = 2 * 3600e3;                                   // توقيت القاهرة شتا (UTC+2)
const DAY0 = Date.UTC(2026, 11, 31) - CAIRO;                // أول يوم ٣١ ديسمبر بالقاهرة
const MIDNIGHT = DAY0 + 1440 * 60e3;
const SANTA_OPEN = DAY0 + 21 * 3600e3;                      // مع بداية الحفلة
const HOLD = 1425;                                          // دقيقة الشكر: اللي قبلها بس بيتأخر
const LOCK = 1430;                                          // العد التنازلي ما بيتحركش
const today = () => new Date(Date.now() + CAIRO).toISOString().slice(0, 10);   // تاريخ القاهرة
const nowMin = () => (Date.now() - DAY0) / 60e3;
const person = id => PEOPLE.find(p => p.id === id);
const nameOf = id => person(id)?.n || id;
/* في نسخة الموقع سارة بس اللي بتوزّع. في النسخة اللي من غير دخول الكل يقدر */
const boss = () => !Store.api || Store.me === BOSS;
const planner = () => !Store.api || PLANNERS.includes(Store.me);
const canTick = t => boss() || t.who === Store.me;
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
  skew: 0, now() { return Date.now() + this.skew; },          // ساعة السيرفر، عشان العدّادات تبقى واحدة عند الكل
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
    setInterval(() => { if (!document.hidden && (stage?.live || Store.me === 'tv')) this.sync(); }, 900);   // أسرع وقت الألعاب المشتركة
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
    this.token = r.token; this.me = r.me; this.rev = 0; this.keep(); await this.sync(); startFilter(); return '';
  },
  logout(quiet) {
    if (!quiet && this.token) this.rpc('party_logout', { p_token: this.token }).catch(() => {});
    this.token = this.me = ''; this.rev = 0; verseSeen = false; this.queue = []; this.santa = { givers: [], dup: [], pairs: null };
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
        this.queue.shift(); if (r.err) toast(r.err === 'perm' ? c === 'program' || id === 'shift' ? 'البرنامج عند شريف وساندي بس' : 'توزيع المهام عند سارة بس' : 'التعديل ده ما اتقبلش'); else this.remote[c][id] = r.data;
        if (!this.queue.some(q => q[0] === c && q[1] === id)) delete this.local[c][id];
        diff = true;
      }
      const t0 = Date.now(), r = await this.rpc('party_sync', { p_token: token, p_since: this.rev });
      if (r.now) { const s = r.now - (t0 + Date.now()) / 2; if (!this.skew || Math.abs(s - this.skew) > 400) this.skew = Math.round(s); }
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
const tasks = () => merged(TASKS, 'tasks').sort((a, b) => !!a.done - !!b.done || (a.due || '9').localeCompare(b.due || '9'));
const shifts = () => Store.get('meta', 'shift').list || [];
const items = () => { const S = shifts(); return merged(PROGRAM, 'program').map(p => { let m = p.m; if (!p.fix) for (const s of S.slice(p.ab || 0)) if (m >= s.from && (p.m < HOLD || s.from >= 1440)) m += s.add; return { ...p, raw: m, at: !p.fix && p.m < HOLD ? Math.min(m, HOLD - 5) : m }; }).sort((a, b) => a.at - b.at || !!b.fix - !!a.fix); };
const prog = id => { const a = tasks().filter(t => t.who === id); return { all: a.length, done: a.filter(t => t.done).length }; };
const points = id => Store.list('scores').filter(s => s.f === id).reduce((n, s) => n + (+s.p || 0), 0) + leadPoints(id);
const ranking = () => PEOPLE.map(f => ({ f, p: points(f.id) })).sort((a, b) => b.p - a.p);
const moment = id => Store.get('wishes', id);
const momentHtml = x => (x.g ? `<p class="mid">${esc(x.g)}</p>` : '') + (x.text ? `<p class="hint"><strong>الأمنية:</strong> ${esc(x.text)}</p>` : '');
const songs = id => { const s = Store.get('meta', 'songs-' + id); return { a: Array.isArray(s.a) ? s.a.filter(Boolean) : [], k: s.k || '' }; };
/* الفقرة الجاية لو فاضل عليها ٥ دقايق أو أقل */
const soon = () => { const n = nowMin(); return items().find(p => !p.done && p.at > n && p.at - n <= 5); };
/* جاهزين؟ كل سطر: خلص كام من كام، وفين يتكمّل */
const ready = () => {
  const a = tasks(), h = coming(), s = Santa.check(), has = f => h.filter(f).length, n = h.length, given = a.filter(t => t.who).length, due2 = a.filter(t => t.due && t.due <= today());
  return [
    ['كل المهام ليها صاحب', given, a.length, 'pf', 'none'],
    ['المطلوب لحد النهارده خلص', due2.filter(t => t.done).length, due2.length, 'pf', ''],
    ['أدوار الليلة متحددة', ROLES.filter(r => role(r)).length, ROLES.length, 'org', 's-roles'],
    ['كله مسجّل في سيكريت سانتا', s.dup.length ? Math.min(s.in.length, PEOPLE.length - 1) : s.in.length, PEOPLE.length, 'org', 's-santa'],
    ['كله كتب لحظة وأمنية', has(p => moment(p.id).text || moment(p.id).g), n, 'org', 's-share'],
    ['كله طلب أغانيه', has(p => songs(p.id).a.length || songs(p.id).k), n, 'org', 's-share'],
    ['البروفة على التلفزيون', a.find(t => t.id === 't6')?.done ? 1 : 0, 1, 'pf', a.find(t => t.id === 't6')?.who || 'none'],
  ].map(([t, x, of, act, id]) => ({ t, x, of, act, id, ok: x >= of }));
};
const coming = () => PEOPLE.filter(p => Store.get('meta', 'in-' + p.id).v !== false);
const loose = () => tasks().filter(t => !t.who);
const role = r => Store.get('meta', 'r-' + r.id).who ?? r.who;
const me = () => PEOPLE.find(p => p.id === Store.me);
const late = t => !t.done && t.due && t.due < today();
const current = () => { const n = nowMin(), a = items(); if (!a.length || n < a[0].at || n > a[a.length - 1].at + 60) return null; let i = 0; while (a[i + 1] && a[i + 1].at <= n) i++; return { now: a[i], next: a[i + 1] }; };

/* ===== قطع مشتركة ===== */
const BIN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.800" stroke-linecap="round" stroke-linejoin="round"><path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13M10.500 11v5M13.500 11v5"/></svg>';
const PEN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.800" stroke-linejoin="round"><path d="M4 20l1-4L16 5l3 3L8 19z"/></svg>';
const OK = '<svg viewBox="0 0 24 24" fill="none" stroke-width="3.500" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.500l5 5L19 7.500"/></svg>';
const tick = (act, id, done, label, ok = true) => `<button class="tick" ${ok ? '' : 'disabled'} id="k-${esc(id)}" role="checkbox" aria-checked="${!!done}" aria-label="${esc(label)}" data-act="${act}" data-id="${esc(id)}"><i>${OK}</i></button>`;
const chip = id => id ? `<span class="chip" style="--c:${person(id)?.c}">${esc(nameOf(id))}</span>` : '<span class="chip none">لسه من غير صاحب</span>';
const people = (v, n) => PEOPLE.map(p => `<option value="${p.id}" ${v === p.id ? 'selected' : ''}>${p.n}${n ? ` (${ar(n[p.id])})` : ''}</option>`).join('');
/* كام مهمة على كل واحد، ومعاها المسودة المقترحة لو مفتوحة */
const loads = (weigh) => { const n = Object.fromEntries(PEOPLE.map(p => [p.id, 0])); for (const t of tasks()) { const w = t.own ? '' : t.who || UI.plan?.[t.id]; if (w in n) n[w] += weigh ? WEIGHT[t.id] || 1 : 1; } return n; };
function suggest() {
  UI.plan = null; const load = loads(true), here = coming().map(p => p.id), plan = {}, all = tasks(), free = all.filter(t => !t.who && !t.done);
  const give = (id, who, w) => { plan[id] = who; load[who] += w; }, least = l => shuffle(l).sort((a, b) => load[a] - load[b])[0];
  const w = t => WEIGHT[t.id] || 1;
  const hosts = here.filter(p => HOSTS.includes(p)), home = t => AT_HOME.includes(t.id) && hosts.length;
  for (const t of shuffle(free).sort((a, b) => !!home(b) - !!home(a) || w(b) - w(a))) {
    const who = least(home(t) ? hosts : here);
    if (!who) return toast('مفيش حد متعلّم إنه جاي');
    give(t.id, who, w(t));
  }
  UI.plan = plan; UI.pf = 'none'; render();
}
const due = t => t.due && !t.done ? `<small class="${late(t) ? 'late' : ''}">${late(t) ? 'متأخرة، كانت' : t.due === today() ? 'النهارده،' : 'لحد'} ${dayName(t.due)}</small>` : '';
const taskRow = (t, who) => `<li class="${t.done ? 'done' : ''}">${tick('done', t.id, t.done, t.title, canTick(t))}<div class="t"><strong>${esc(t.title)}</strong>${boss() && !t.own && !t.done ? `<select class="as ${t.who ? '' : UI.plan?.[t.id] ? 'plan' : 'todo'}" id="as-${esc(t.id)}" data-assign="${esc(t.id)}" aria-label="مين هياخد: ${esc(t.title)}"><option value="">مين هياخدها؟</option>${people(t.who || UI.plan?.[t.id], loads())}</select>` : who || !t.who ? chip(t.who) : ''}${due(t)}${t.done && t.by && t.by !== t.who ? `<small>علّم عليها ${esc(nameOf(t.by))}</small>` : ''}${t.note && !t.done ? `<small>${esc(t.note)}</small>` : ''}</div>${boss() && !t.own ? `<button class="icon" data-act="edit" data-k="task" data-id="${esc(t.id)}" aria-label="تعديل ${esc(t.title)}">${PEN}</button>` : ''}${boss() ? `<button class="icon" data-act="delTask" data-id="${esc(t.id)}" aria-label="امسح ${esc(t.title)}">${BIN}</button>` : ''}</li>`;
/* المهام الممسوحة، سارة تقدر ترجّعها */
const binned = () => { const base = Object.fromEntries(TASKS.map(t => [t.id, t])), g = new Map(); for (const id of new Set([...Object.keys(Store.remote.tasks), ...Object.keys(Store.local.tasks)])) { const x = { ...base[id], ...Store.get('tasks', id), id }; if (x.del && x.title) { const k = x.own ? x.title : id; g.set(k, [...(g.get(k) || []), x]); } } return [...g.values()]; };
/* قايمة مجمّعة: الحاجة اللي على كل الناس تظهر مرة واحدة ومعاها أسماء اللي فاضلين */
const grouped = (a, max) => {
  const g = new Map(); for (const t of a) { const k = t.own ? t.title : t.id; g.set(k, [...(g.get(k) || []), t]); }
  return [...g.values()].slice(0, max).map(l => l.length === 1 ? taskRow(l[0], 1) : `<li><div class="t"><strong>${esc(l[0].title)}</strong>${due(l[0])}<small>${boss() ? 'فاضل دول، دوس على اللي خلّص:' : 'فاضل دول:'}</small><div class="who">${l.map(t => `<button id="k-${esc(t.id)}" data-act="done" data-id="${esc(t.id)}" ${canTick(t) ? '' : 'disabled'} aria-label="${nameOf(t.who)} خلص"><span class="chip" style="--c:${person(t.who)?.c}">${nameOf(t.who)}</span></button>`).join('')}</div></div></li>`).join('');
};
const helper = () => { const n = loads(); return `<div class="helper"><p>${UI.plan ? 'ده اقتراح لسه ما اتسجلش. غيّر اللي تحبه، وبعدين اعتمده.' : 'وزّع بنفسك، أو خد اقتراح بيقسّم المجهود بالعدل وعدّل عليه.'}</p><ul class="loads">${PEOPLE.map(p => `<li><span class="chip" style="--c:${p.c}">${p.n}</span><b>${ar(n[p.id])}</b></li>`).join('')}</ul>${UI.plan ? '' : '<button class="btn" data-act="suggest">اقترح توزيع</button>'}</div>`; };
const sync = () => { const m = Store.mode; return `<span class="sync ${m === 'shared' ? 'on' : ''}"><i></i>${m === 'shared' ? 'التعديلات بتظهر لكل اللي داخلين' : m === 'wait' ? 'بنجيب آخر التعديلات' : m === 'read' ? 'مشاهدة بس، تعديلاتك على جهازك' : m === 'off' ? 'مفيش نت، تعديلاتك هتتبعت أول ما يرجع' : 'محفوظ على الجهاز ده بس'}</span>`; };
const boardRows = r => { const max = Math.max(1, ...r.map(x => x.p)); return r.map(x => `<li style="--c:${x.f.c}"><span>${x.f.n}</span><span class="bar"><i style="width:${x.p / max * 100}%"></i></span><b>${ar(x.p)}</b></li>`).join(''); };

/* ===== شجرة الكريسماس: كورة لكل واحد ===== */
function tree() {
  const COL = ['#ffcf3f', '#35c9b5', '#ffb3c7', '#ff8a65'];
  const burst = (x, y, r, c) => `<g stroke="${c}" stroke-width="2.600" stroke-linecap="round">${Array.from({ length: 14 }, (_, i) => { const a = i / 14 * 6.283, k = i % 2 ? .72 : 1; return `<path d="M${(x + Math.cos(a) * r * .35).toFixed(1)} ${(y + Math.sin(a) * r * .35).toFixed(1)}L${(x + Math.cos(a) * r * k).toFixed(1)} ${(y + Math.sin(a) * r * k).toFixed(1)}"/>`; }).join('')}</g>`;
  const bulbs = (x1, y1, x2, y2, sag, n) => { const mx = (x1 + x2) / 2, my = Math.max(y1, y2) + sag; return `<path d="M${x1} ${y1}Q${mx} ${my} ${x2} ${y2}" fill="none" stroke="#0c3a26" stroke-width="2"/>` + Array.from({ length: n }, (_, i) => { const t = (i + .5) / n, u = 1 - t; return `<circle class="tw" cx="${(u * u * x1 + 2 * u * t * mx + t * t * x2).toFixed(1)}" cy="${(u * u * y1 + 2 * u * t * my + t * t * y2 + 2).toFixed(1)}" r="3.400" fill="${COL[i % 4]}"/>`; }).join(''); };
  const tier = (top, w, bottom) => { const l = 200 - w / 2, r = 200 + w / 2; return `<path d="M200 ${top}C${200 - w * .12} ${top + (bottom - top) * .6} ${l + w * .1} ${bottom - 18} ${l} ${bottom - 6}Q${l + w * .25} ${bottom + 14} 200 ${bottom + 10}Q${r - w * .25} ${bottom + 14} ${r} ${bottom - 6}C${r - w * .1} ${bottom - 18} ${200 + w * .12} ${top + (bottom - top) * .6} 200 ${top}z" fill="#1c6b47"/><path d="M200 ${top}C${200 + w * .12} ${top + (bottom - top) * .6} ${r - w * .1} ${bottom - 18} ${r} ${bottom - 6}Q${r - w * .25} ${bottom + 14} 200 ${bottom + 10}C${200 + w * .16} ${bottom - 20} ${200 + w * .1} ${top + (bottom - top) * .5} 200 ${top}z" fill="#14523a"/>`; };
  const AT = [[166, 143], [234, 143], [122, 222], [200, 226], [278, 222], [94, 304], [200, 310], [306, 304], [58, 392], [152, 398], [248, 398], [342, 392]];
  const ball = (p, i) => {
    const [x, y] = AT[i], g = prog(p.id), r = g.all ? g.done / g.all : 0, full = r === 1, C = 2 * Math.PI * 31;
    return `<g data-act="pf" data-id="${p.id}" role="button" tabindex="0" aria-label="${p.n}: ${ar(g.done)} من ${ar(g.all)} خلصوا"><path d="M${x - 6} ${y - 34}h12v8h-12z" fill="#e5ad1c"/><circle class="sill" cx="${x}" cy="${y}" r="31" fill="#3a0616"/>${full ? `<circle cx="${x}" cy="${y}" r="42" fill="${p.c}" opacity=".22"/>` : ''}<circle class="lit" cx="${x}" cy="${y}" r="28" fill="${p.c}" opacity="${full ? 1 : (r * .4).toFixed(2)}"/><circle cx="${x}" cy="${y}" r="31" fill="none" stroke="${p.c}" stroke-width="4.500" stroke-linecap="round" stroke-dasharray="${(C * r).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 ${x} ${y})"/>${full ? `<path d="M${x - 18} ${y - 10}a20 20 0 0 1 12-11" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".8"/>` : ''}<text x="${x}" y="${y + 7}" font-size="21" text-anchor="middle" fill="${full ? '#3a0616' : '#fff1e4'}">${p.n}</text></g>`;
  };
  const gift = (x, w, h, c, s, r) => `<path d="M${x} ${462 - h}h${w}v${h}h-${w}z" fill="${c}"/><path d="M${x + w * .6} ${462 - h}h${w * .4}v${h}h-${w * .4}z" fill="${s}"/><path d="M${x + w / 2 - 4} ${462 - h}h8v${h}h-8z" fill="${r}"/><path d="M${x + w / 2} ${462 - h}c-14-2-20-12-12-16s12 6 12 16c0-10 4-20 12-16s2 14-12 16z" fill="${r}"/>`;
  const star = Array.from({ length: 10 }, (_, i) => { const a = i * Math.PI / 5 - Math.PI / 2, k = i % 2 ? 11 : 26; return `${(200 + Math.cos(a) * k).toFixed(1)} ${(44 + Math.sin(a) * k).toFixed(1)}`; }).join('L');
  return `<svg class="house" viewBox="0 0 400 468" role="group" aria-label="شجرة كريسماس فيها كورة لكل واحد، بتنوّر لما يخلّص اللي عليه">
    ${burst(62, 62, 38, '#ffcf3f')}${burst(344, 74, 32, '#35c9b5')}${burst(300, 20, 18, '#ffb3c7')}
    <g fill="#8a1c3c"><path d="M-600 468V418h80v-22h66v34h90v-24h60v-20h74v36h70v-28h64v18h90v-34h76v-26h60v30h70v24h80v-40h64v28h56v-18h60v34h74v-20h60v24h90v-34h66v22h80v-30h90v18h120v-26h80v40h200v70z"/><path d="M-62 360l5-150c-10-3-12-14-9-22h32c3 8 1 19-9 22l5 150zM-52 188v-24h4v24z"/></g>
    <path d="M182 420h36v44h-36z" fill="#7a3b22"/><path d="M204 420h14v44h-14z" fill="#5c2a18"/>
    ${tier(268, 380, 430)}${tier(182, 306, 338)}${tier(108, 232, 254)}${tier(46, 156, 172)}
    ${bulbs(134, 172, 262, 178, 12, 6)}${bulbs(100, 254, 300, 258, 16, 9)}${bulbs(62, 336, 338, 340, 18, 12)}
    <path d="M${star}z" fill="#ffcf3f"/>
    ${gift(92, 58, 34, '#c22a45', '#8f1436', '#ffcf3f')}${gift(246, 70, 28, '#35c9b5', '#1f9c8c', '#fff1e4')}
    ${PEOPLE.map(ball).join('')}
    <path d="M-600 460h1700v14H-600z" fill="#33061a"/>
  </svg>`;
}

/* ===== الصفحات ===== */
const left = () => { const s = Math.max(0, Math.floor((MIDNIGHT - Date.now()) / 1000)); return [[Math.floor(s / 86400), 'يوم'], [Math.floor(s / 3600) % 24, 'ساعة'], [Math.floor(s / 60) % 60, 'دقيقة'], [s % 60, 'ثانية']]; };
const clockHtml = () => Date.now() >= MIDNIGHT ? '<h2>كل سنة وانتم طيبين</h2>' : `<div class="clock" id="clock" aria-label="فاضل على السنة الجديدة">${left().map(([n, u]) => `<span><b>${ar(n)}</b>${u}</span>`).join('')}</div>`;

const PAGES = {
  login() {
    return `<section class="hero enter"><div class="wrap"><form id="login" class="txt"><h1>سهرة راس السنة</h1><p class="when">الخميس ٣١ ديسمبر، ${startAt()}، بيت شريف</p>
      <fieldset><legend>انت مين؟</legend><div class="clan">${PEOPLE.map(p => `<label style="--c:${p.c}"><input type="radio" name="who" id="u-${p.id}" value="${p.id}" ${UI.who1 === p.id ? 'checked' : ''} required><span>${p.n}</span></label>`).join('')}</div><div class="clan tvpick"><label style="--c:#fff1e4"><input type="radio" name="who" id="u-tv" value="tv" ${UI.who1 === 'tv' ? 'checked' : ''} required><span>شاشة التلفزيون</span></label></div></fieldset>
      <label class="pass" for="l-pass">الباسورد<input id="l-pass" name="pass" type="password" inputmode="numeric" autocomplete="current-password" required></label>
      <button class="btn big" id="l-go">ادخل السهرة</button><p id="l-err" role="alert"></p></form>${tree()}</div></section>`;
  },

  tonight() {
    const a = tasks(), todo = a.filter(t => !t.done), done = a.length - todo.length, cur = current(), s = Santa.count(), u = me(), mine = u ? todo.filter(t => t.who === u.id) : todo.filter(t => t.who), un = todo.filter(t => !t.who).length, st = items().find(p => p.id === 'p2')?.at ?? 1260, mm = u ? moment(u.id) : {}, sg = u ? songs(u.id) : { a: [] };
    return `<section class="hero"><div class="wrap"><div class="txt">${u ? `<p class="hello">أهلًا ${u.n} <button data-act="form" data-k="pass">غيّر الباسورد</button><button data-act="logout">خروج</button></p>` : ''}<h1>سهرة راس السنة</h1><p class="when">الخميس ٣١ ديسمبر، ${clockText(st)}، بيت شريف</p>${clockHtml()}
      <p>${todo.length ? `خلص ${ar(done)} من ${ar(a.length)} مهمة. كل ما حد يخلّص اللي عليه، كورته على الشجرة تنوّر.` : 'كل المهام خلصت والشجرة كلها منوّرة.'}</p>
      <div class="row"><button class="btn" data-act="play" data-id="countdown">شاشة العد التنازلي</button><button class="btn line" data-act="invite">ابعت الدعوة</button></div></div>${tree()}</div></section>
    ${verse() ? `<section class="band versecard"><div class="wrap"><p>آيتك للسنة الجديدة</p><blockquote>${esc(verse()[0])}</blockquote><cite>${verse()[1]}</cite></div></section>` : ''}
    ${cur ? `<section class="band deep"><div class="wrap nowbox"><div><p class="soft">دلوقتي، من ${clockText(cur.now.at)}</p><h2>${esc(cur.now.title)}</h2><p>${esc(cur.now.note)}</p>${cur.now.game ? `<p style="margin-top:14px"><button class="btn" data-act="play" data-id="${esc(cur.now.game)}">شغّلها على الشاشة</button></p>` : ''}</div>${cur.next ? `<div><p class="soft">بعدها ${clockText(cur.next.at)}</p><h3>${esc(cur.next.title)}</h3>${cur.next.who ? chip(cur.next.who) : ''}</div>` : ''}</div></section>` : ''}
    ${un && boss() ? `<section class="band give"><div class="wrap"><h2>${ar(un)} مهمة مستنية التوزيع</h2><p>اختار لكل مهمة صاحبها، وهتظهرله على طول في صفحته.</p><p style="margin-top:14px"><button class="btn" data-act="pf" data-id="none">وزّع المهام</button></p></div></section>` : ''}
    ${u && PLANNERS.includes(u.id) ? `<section class="band give"><div class="wrap"><h2>برنامج الليلة عندكم</h2><p>انت و${PLANNERS.filter(x => x !== u.id).map(nameOf).join(' و')} بتعملوا برنامج اليوم: تضيفوا وتمسحوا وتغيّروا المواعيد، والكل يشوفه على طول.</p><p style="margin-top:14px"><a class="btn" href="#program">اعمل البرنامج</a></p></div></section>` : ''}
    <section class="band"><div class="wrap"><h2>${u ? mine.length ? 'اللي عليك' : 'خلّصت كل اللي عليك' : 'أقرب حاجات مطلوبة'}</h2>${mine.length ? `<ul class="list" style="max-width:860px;margin-top:10px">${grouped(mine, u ? 8 : 5)}</ul>` : '<p style="margin-top:8px">تسلم إيدك.</p>'}${un && !boss() ? '<p class="soft" style="margin-top:10px">سارة لسه بتوزّع باقي المهام، فممكن يزيد عليك حاجة.</p>' : ''}<div class="row" style="margin-top:14px">${u ? '<button class="btn" data-act="cal">فكّرني بمواعيدي</button>' : ''}<a class="btn line" href="#tasks">كل المهام</a></div></div></section>
    <section class="band deep"><div class="wrap santa"><div style="display:grid;gap:12px;justify-items:start"><h2>سيكريت سانتا</h2><p>طلعلك مين في هاش درو؟ سجّله وسجّل هديتك. مين لمين مستخبي لحد فقرة الكشف في آخر السهرة.</p><p class="soft">${u && Store.santa.givers.includes(u.id) ? 'انت مسجّل. ' : ''}${s ? `سجّل ${ar(s)} من ${ar(PEOPLE.length)}` : 'لسه محدش سجّل'}</p><div class="row"><button class="btn" data-act="form" data-k="santa">سجّل هديتك</button><button class="btn line" data-act="play" data-id="santa">فقرة الكشف</button></div></div>${GIFT}</div></section>
    <section class="band wishes"><div class="wrap share"><div><h2>لحظة امتنان وأمنية</h2><p>اكتب لحظة ممتن ليها من السنة اللي فاتت، وحاجة تتمناها في السنة الجاية. هنشاركهم بعد نص الليل.</p>${mm.g || mm.text ? '<p><strong>اتكتبت، وتقدر تعدّلها.</strong></p>' : ''}<button class="btn" data-act="form" data-k="wish">${mm.g || mm.text ? 'عدّل اللي كتبته' : 'اكتب لحظتك وأمنيتك'}</button></div><div><h2>أغاني السهرة</h2><p>٣ أغاني تحب تسمعهم، وأغنية تغنّيها في الكاريوكي لو ليك فيها.</p>${sg.a.length || sg.k ? `<p><strong>${esc([...sg.a, sg.k && 'كاريوكي: ' + sg.k].filter(Boolean).join('، '))}</strong></p>` : ''}<button class="btn" data-act="form" data-k="songs">${sg.a.length || sg.k ? 'غيّر أغانيك' : 'اختار أغانيك'}</button></div></div></section>`;
  },

  /* شاشة عرض بس: بتتبع اللي بيحصل على الموبايلات لوحدها */
  tv() {
    const v = tvNow(), r = ranking(), board = `<ul class="board">${boardRows(r)}</ul>`, bar = `<div class="tvbar"><button data-act="tvGo">${UI.tvOn ? 'ملء الشاشة' : 'شغّل الصوت وملء الشاشة'}</button><button data-act="logout">خروج</button></div>`;
    let h;
    if (v.k === 'live') { const { g, R } = v, A = liveAnswers(g.id, R.r), o = R.q.o || R.q.s; h = `<div class="tvmid"><h1>${g.n}</h1>${R.ph === 'open' ? `${g.ask(R.q, R)}${o ? `<ul class="tvopts">${o.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : g.id === 'bus' ? `<ul class="tvopts">${G.bus.map(x => `<li>${x}</li>`).join('')}</ul>` : ''}<p class="hint">${liveCount(A)}</p>` : g.show(R.q, A, R)}</div>`; }
    else if (v.k === 'room') h = `<div class="tvmid"><h1>${v.g.n}</h1>${v.g.room.tv(v.R, v.A)}</div>`;
    else if (v.k === 'tombola') { const a = v.a, l = a[a.length - 1]; h = `<div class="tvsplit"><div class="tvmid"><h1>تمبولا</h1><div class="balls">${a.slice(-5).reverse().map(n => `<b>${ar(n)}</b>`).join('')}</div><p class="hint">طلع ${ar(a.length)} من ٩٠</p>${Tomb.html()}</div><div class="t90">${Array.from({ length: 90 }, (_, i) => `<span class="${a.includes(i + 1) ? 'on' : ''}${i + 1 === l ? ' last' : ''}">${ar(i + 1)}</span>`).join('')}</div></div>`; }
    else if (v.k === 'santa') { const x = v.a[0]; h = `<div class="tvsplit"><div class="tvmid"><h1>سيكريت سانتا</h1><p class="hint">سانتا ${esc(x.r)} هو</p><p class="digits">${esc(x.g)}</p>${x.w ? `<p class="mid">جاب ${esc(x.w)}</p>` : ''}</div><ul class="pairs">${v.a.map(o => `<li><b>${esc(o.g)}</b> جاب لـ <b>${esc(o.r)}</b>${o.w ? `: ${esc(o.w)}` : ''}</li>`).join('')}</ul></div>`; }
    else if (v.k === 'scores') { const w = r.filter(x => x.p === r[0].p); h = `<canvas id="sky"></canvas><div class="tvsplit"><div class="tvmid"><p class="mid">${w.length > 1 ? 'تعادل بين' : 'مبروك'}</p><p class="digits">${w.map(x => x.f.n).join(' و')}</p></div>${board}</div>`; }
    else if (v.k === 'sing') h = `<div class="tvmid"><h1>كاريوكي</h1><p class="hint">على المايك دلوقتي</p><p class="digits">${v.p.n}</p><p class="mid">${esc(songs(v.p.id).k)}</p></div>`;
    else if (v.k === 'thanks') h = `<div class="tvmid"><h1>لحظة امتنان وأمنية</h1><p class="digits">${v.p.n}</p>${momentHtml(moment(v.p.id))}</div>`;
    else if (v.k === 'now') { const c = v.c; h = `<div class="tvsplit"><div class="tvtext"><p class="hint">دلوقتي</p><h1>${esc(c.now.title)}</h1><p class="note">${esc(c.now.note)}</p>${c.next ? `<p class="nextup">بعدها ${clockText(c.next.at)}: ${esc(c.next.title)}</p>` : ''}${Date.now() < MIDNIGHT ? clockHtml() : ''}</div><div><h2>النقط</h2>${board}</div></div>`; }
    else h = `<div class="tvsplit"><div class="tvtext"><h1>سهرة راس السنة</h1><p class="note">الخميس ٣١ ديسمبر، ${startAt()}، بيت شريف</p>${clockHtml()}<p class="nextup">ادخلوا من موبايلاتكم: ${esc((location.host + location.pathname).replace(/\/$/, ''))}</p></div>${tree()}</div>`;
    return `<section class="tvwrap">${h}${bar}</section>`;
  },

  program() {
    const a = items(), cur = current()?.now?.id, n = shifts().length, clash = a.filter((p, i) => !p.fix && p.m < HOLD && !p.done && p.raw + 10 > HOLD);
    return `<div class="wrap"><header class="head"><h1>برنامج السهرة</h1>${planner() ? '<p>ضيف فقرة، أو دوس على القلم تعدّلها أو تمسحها. الترتيب بيمشي بالميعاد لوحده.</p>' : '<p>شريف وساندي بيعملوا البرنامج، وأي تعديل بيظهر هنا على طول.</p>'}<div class="row">${planner() ? `<button class="btn" data-act="form" data-k="item">ضيف فقرة</button><button class="btn line" data-act="shift">أخّر الباقي ١٥ دقيقة</button>${n ? '<button class="btn line" data-act="unshift">رجّع آخر تعديل</button>' : ''}` : ''}<button class="btn wa" data-act="sendProgram">ابعت البرنامج</button></div>${sync()}</header>
    ${clash.length ? `<div class="warn"><p>الوقت ضاق قبل دقيقة الشكر. ${planner() ? 'شيلوا فقرة، والباقي يرجع لميعاده:' : 'شريف أو ساندي يشيلوا فقرة.'}</p><div class="row">${!planner() ? '' : a.filter(p => p.game && !p.fix && !p.done && p.m < HOLD && p.at + 5 > nowMin()).slice(-3).map(p => `<button data-act="skip" data-id="${esc(p.id)}">شيل ${esc(p.title)}</button>`).join('')}</div></div>` : ''}
    <ol class="time">${a.map(p => { const c = clock(p.at); return `<li class="${p.done ? 'done' : ''} ${p.id === cur ? 'now' : ''}" style="--c:${person(p.who)?.c || '#f3c3b8'}"><div class="h">${c.t} <small>${c.p}</small></div><div class="d"></div><div class="b"><strong>${esc(p.title)}</strong>${p.note ? `<p>${esc(p.note)}</p>` : ''}${p.who ? chip(p.who) : ''}${p.game ? `<button class="btn line" data-act="play" data-id="${esc(p.game)}">${p.game === 'countdown' ? 'افتح شاشة العد' : p.game === 'scores' ? 'اعلن النتيجة' : 'شغّل الفقرة'}</button>` : ''}</div><div>${tick('itemDone', p.id, p.done, 'خلصت: ' + p.title, planner())}${planner() ? `<button class="icon" data-act="edit" data-k="item" data-id="${esc(p.id)}" aria-label="تعديل ${esc(p.title)}">${PEN}</button>` : ''}</div></li>`; }).join('')}</ol>${planner() ? `<section class="band"><h2>تبدأوا من الأول؟</h2><div class="row" style="margin-top:12px"><button class="btn ${UI.sure === 'empty' ? '' : 'line'}" data-act="planReset" data-id="empty">${UI.sure === 'empty' ? 'متأكد؟ فضّي البرنامج' : 'ابدأ ببرنامج فاضي'}</button><button class="btn ${UI.sure === 'base' ? '' : 'line'}" data-act="planReset" data-id="base">${UI.sure === 'base' ? 'متأكد؟ رجّع المقترح' : 'رجّع البرنامج المقترح'}</button></div></section>` : ''}</div>`;
  },

  tasks() {
    const f = UI.pf, only = UI.todo, a = tasks().filter(t => !(only && t.done)), free = loose().filter(t => !(only && t.done)), mineFirst = [...PEOPLE].sort((x, y) => (y.id === Store.me) - (x.id === Store.me));
    const show = f === 'none' ? [] : f ? [person(f)] : mineFirst;
    return `<div class="wrap"><header class="head"><h1>مين عليه إيه</h1>${boss() ? '' : '<p>سارة بتوزّع المهام، وانت علّم على اللي خلّصته.</p>'}<div class="row">${boss() ? '<button class="btn" data-act="form" data-k="task">ضيف مهمة</button>' : ''}<button class="btn wa" data-act="sendAll">ابعت الموقف للجروب</button></div>${sync()}</header>
    <div class="pick"><button data-act="pf" data-id="" aria-pressed="${!f}">الكل</button><button data-act="pf" data-id="none" aria-pressed="${f === 'none'}">من غير صاحب ${ar(loose().length)}</button>${mineFirst.map(x => { const p = prog(x.id); return `<button data-act="pf" data-id="${x.id}" aria-pressed="${f === x.id}"><span class="chip" style="--c:${x.c};color:inherit">${x.n}</span> ${ar(p.done)} من ${ar(p.all)}</button>`; }).join('')}<button data-act="todo" aria-pressed="${only}">اللي لسه بس</button></div>
    ${f === 'none' || (!f && free.length) ? `<section class="fam free"><h2>${free.length ? 'مستنية التوزيع' : 'كل المهام اتوزّعت'}</h2>${boss() && free.length ? helper() : ''}${free.length ? `<div class="fams">${[...Object.entries(CATS), ['', 'حاجات تانية']].map(([c, n]) => { const l = free.filter(t => (CATS[t.cat] ? t.cat : '') === c); return l.length ? `<div><h3>${n}</h3><ul class="list">${l.map(t => taskRow(t)).join('')}</ul></div>` : ''; }).join('')}</div>` : '<p class="soft">مفيش مهمة من غير صاحب.</p>'}${UI.plan && boss() ? `<div class="planbar"><button class="btn" data-act="planOk">اعتمد التوزيع</button><button class="btn line" data-act="suggest">اقتراح تاني</button><button class="btn line" data-act="planNo">الغي</button></div>` : ''}</section>` : ''}
    ${boss() && binned().length ? `<details class="bin"><summary>المهام الممسوحة (${ar(binned().length)})</summary><ul class="list">${binned().map(l => `<li><div class="t"><strong>${esc(l[0].title)}</strong>${l[0].own ? `<small>من عند: ${names(l.map(x => person(x.who)).filter(Boolean))}</small>` : ''}</div><button class="btn line" data-act="backTask" data-id="${esc(l.map(x => x.id).join(' '))}">رجّعها</button></li>`).join('')}</ul></details>` : ''}
    <div class="fams ${f ? 'one' : ''}">${show.map(x => { const p = prog(x.id), l = a.filter(t => t.who === x.id); return `<section class="fam" style="--c:${x.c}"><div class="famhead"><div><h2>${x.n}</h2><small class="soft">خلص ${ar(p.done)} من ${ar(p.all)}</small></div><button class="btn wa" data-act="sendWho" data-id="${x.id}">${p.done === p.all ? 'رسالة شكر' : 'رسالة تذكير'}</button><div class="meter"><i style="width:${p.all ? p.done / p.all * 100 : 0}%"></i></div></div>${l.length ? `<ul class="list">${l.map(t => taskRow(t)).join('')}</ul>` : '<p class="soft">مفيش حاجة باقية هنا.</p>'}</section>`; }).join('')}</div></div>`;
  },

  games() {
    const k = UI.who, r = ranking(), any = r[0].p > 0, last = Store.list('scores').length;
    const tile = g => { const t = g.fmt && tops(g)[0]; return `<button data-act="play" data-id="${g.id}" style="--c:${g.c}"><svg viewBox="0 0 64 64" aria-hidden="true">${g.svg}</svg><strong>${g.n}</strong><small>${t ? `الأول ${t.p.n}، ${g.fmt(t.v)}` : g.meta}</small></button>`; };
    return `<div class="wrap"><header class="head"><h1>ألعاب السهرة</h1><p>${ar(GAMES.length)} لعبة. الجماعية بتتلعب من كل الموبايلات مع بعض، وبتظهر على التلفزيون.</p></header>
    <div class="pick">${[['', 'الكل'], ...SETS].map(([v, n]) => `<button data-act="who" data-id="${v}" aria-pressed="${k === v}">${n}</button>`).join('')}</div>
    ${SETS.filter(([v]) => !k || v === k).map(([v, n, x, ids]) => `<section class="gset"><h2>${n}</h2><p class="soft">${x}</p><div class="games">${ids.map(id => GAMES.find(g => g.id === id)).map(tile).join('')}</div></section>`).join('')}
    <section class="band"><div class="row" style="justify-content:space-between;max-width:760px;margin-bottom:14px"><h2>النقط</h2><div class="row">${last ? '<button class="btn line" data-act="undo">الغي آخر نقطة</button>' : ''}<button class="btn" data-act="play" data-id="scores">اعلن النتيجة</button></div></div>${any ? `<ul class="board">${boardRows(r)}</ul><p style="margin-top:14px"><button class="btn ${UI.sure === 'scores' ? '' : 'line'}" data-act="zero">${UI.sure === 'scores' ? 'متأكد؟ صفّر النقط والتحديات' : 'صفّر النقط'}</button></p>` : '<p class="soft">لسه مفيش نقط. أول لعبة هتملا المكان ده.</p>'}</section></div>`;
  },

  organizer() {
    const t = tasks(), l = t.filter(late), soon = t.filter(x => !x.done && !late(x) && x.due && x.due <= new Date(Date.now() + CAIRO + 864e5).toISOString().slice(0, 10));
    const here = coming(), un = loose().length;
    const S = settle(), sc = Santa.check(), ex = Store.list('expenses').sort((a, b) => (a.at || 0) - (b.at || 0));
    return `<div class="wrap"><header class="head"><h1>لوحة المنظّم</h1>${sync()}<div class="pick">${[['s-ready', 'جاهزين؟'], ['s-follow', 'المتابعة'], ['s-roles', 'الأدوار'], ['s-guests', 'الحضور'], ['s-santa', 'سيكريت سانتا'], ['s-share', 'الأغاني والأمنيات'], ['s-money', 'الحساب'], ['s-planb', 'لو حصل كده']].map(([i, n]) => `<button data-act="jump" data-id="${i}">${n}</button>`).join('')}</div></header>
    ${(() => { const r = ready(), k = r.filter(x => x.ok).length; return `<section class="sec" id="s-ready" style="border-top:0;padding-top:0"><h2>${k === r.length ? 'جاهزين لليلة!' : `جاهزين ${ar(k)} من ${ar(r.length)}`}</h2><ul class="ready">${r.map(x => `<li class="${x.ok ? 'ok' : ''}"><i>${x.ok ? OK : ''}</i><span>${x.t}</span><b>${x.of ? `${ar(x.x)} من ${ar(x.of)}` : ''}</b>${x.ok ? '' : `<button data-act="${x.act === 'pf' ? 'pf' : 'jump'}" data-id="${x.id}">شوف الناقص</button>`}</li>`).join('')}</ul></section>`; })()}
    <section class="sec" id="s-follow"><h2>محتاج متابعة</h2>${un ? `<p class="warn">${ar(un)} مهمة لسه من غير صاحب. ${boss() ? '' : 'سارة بتوزّعهم.'}</p>${boss() ? '<p><button class="btn" data-act="pf" data-id="none">وزّع المهام</button></p>' : ''}` : ''}${l.length + soon.length ? `<ul class="list">${grouped([...l, ...soon], 12)}</ul>` : '<p class="soft">مفيش حاجة متأخرة ولا مطلوبة النهارده أو بكرة.</p>'}<div class="row">${PEOPLE.filter(p => prog(p.id).done < prog(p.id).all).map(p => `<button class="btn wa" data-act="sendWho" data-id="${p.id}">فكّر ${p.n}</button>`).join('')}</div></section>
    <section class="sec" id="s-roles"><h2>أدوار الليلة</h2>${boss() ? '' : '<p class="soft">سارة بتختار الأدوار.</p>'}<ul class="roles">${ROLES.map(r => `<li><div><strong>${r.n}</strong><small>${r.d}</small></div>${boss() ? `<select id="role-${r.id}" data-role="${r.id}" aria-label="${r.n}"><option value="">لسه</option>${people(role(r))}</select>` : chip(role(r)).replace('لسه من غير صاحب', 'لسه')}</li>`).join('')}</ul></section>
    <section class="sec" id="s-guests"><h2>مين جاي؟</h2><p>جايين ${ar(here.length)} من ${ar(PEOPLE.length)}. دوس على اللي معتذر. توزيع المهام والمصاريف بيمشوا على اللي جايين بس.</p><div class="row">${PEOPLE.map(p => `<button class="tog" id="in-${p.id}" data-act="coming" data-id="${p.id}" aria-pressed="${here.includes(p)}">${p.n}</button>`).join('')}</div></section>
    <section class="sec" id="s-santa"><h2>سيكريت سانتا</h2><p>هنا بيظهر مين سجّل بس، من غير لمين.</p>${sc.in.length ? `<ul class="names">${sc.in.map(n => `<li>${esc(n)}</li>`).join('')}</ul>${sc.miss.length ? `<p class="soft">لسه ما سجّلوش:</p><ul class="names">${sc.miss.map(n => `<li class="miss">${esc(n)}</li>`).join('')}</ul>` : ''}${sc.dup.length ? `<p class="warn">فيه أكتر من واحد كاتب إنه جايب لـ ${sc.dup.map(esc).join(' و')}. راجعوا هاش درو.</p>` : ''}${!sc.miss.length && !sc.dup.length ? '<p>كل الأسماء راكبة على بعض، وجاهزين للكشف.</p>' : ''}` : '<p class="soft">لسه محدش سجّل.</p>'}<div class="row"><button class="btn" data-act="form" data-k="santa">${Store.api ? 'سجّل هديتك' : 'سجّل حد'}</button>${Store.api ? '' : '<button class="btn line" data-act="form" data-k="code">ضيف كود من واتساب</button>'}<button class="btn wa" data-act="sendSanta">ابعت الطريقة للجروب</button></div></section>
    <section class="sec" id="s-share"><h2>الأغاني والأمنيات</h2>${(() => { const h = coming(), ls = h.filter(p => songs(p.id).a.length || songs(p.id).k), ns = h.filter(p => !ls.includes(p)), nw = h.filter(p => !moment(p.id).g && !moment(p.id).text); return `${ls.length ? `<ul class="plan">${ls.map(p => `<li><strong>${p.n}</strong><small>${esc(songs(p.id).a.join('، '))}${songs(p.id).k ? `${songs(p.id).a.length ? '. ' : ''}كاريوكي: ${esc(songs(p.id).k)}` : ''}</small></li>`).join('')}</ul>` : '<p class="soft">لسه محدش طلب أغاني.</p>'}${ns.length && ls.length ? `<p class="soft">لسه ما طلبوش أغاني: ${names(ns)}</p>` : ''}<p class="soft">${nw.length ? `لسه ما كتبوش لحظة وأمنية: ${names(nw)}` : 'كله كتب لحظته وأمنيته.'}</p><div class="row">${ls.length ? '<button class="btn" data-act="sendSongs">قايمة الأغاني</button>' : ''}<button class="btn wa" data-act="sendShare">فكّر الجروب يكتبوا</button></div>`; })()}</section>
    <section class="sec" id="s-money"><h2>الحساب</h2><p class="soft">كل واحد يكتب اللي دفعه، والمجموع يتقسم بالتساوي على اللي جايين.</p>
      ${ex.length ? `<ul class="list">${ex.map(e => `<li><div class="t"><strong>${esc(e.what)}</strong>${chip(e.who)}</div><b class="num" style="padding-top:8px">${ar(Math.round(e.amount))} ج</b><button class="icon" data-act="edit" data-k="exp" data-id="${esc(e.id)}" aria-label="تعديل ${esc(e.what)}">${PEN}</button></li>`).join('')}</ul><p><strong>المجموع ${ar(Math.round(S.total))} جنيه، على كل واحد ${ar(Math.round(S.share))}.</strong></p>${S.moves.length ? `<ul class="owe">${S.moves.map(x => `<li>من ${nameOf(x.from)} لـ ${nameOf(x.to)}: ${ar(x.n)} جنيه</li>`).join('')}</ul>` : '<p>الحساب خالص بين الكل.</p>'}` : ''}<div class="row"><button class="btn" data-act="form" data-k="exp">ضيف مصروف</button>${ex.length ? '<button class="btn wa" data-act="sendMoney">ابعت الحساب</button>' : ''}</div></section>
    ${Store.api && boss() ? '<section class="sec"><h2>حد نسي الباسورد؟</h2><p class="soft">يرجع للباسورد الأول بتاع الكل، وبعدين يغيّره تاني.</p><div class="row"><button class="btn line" data-act="form" data-k="reset">رجّع باسورد حد</button></div></section>' : ''}<section class="sec" id="s-planb"><h2>لو حصل كده</h2><ul class="plan two">${PLANB.map(([a, b]) => `<li><strong>${a}</strong><small>${b}</small></li>`).join('')}</ul></section></div>`;
  },
};

/* التلفزيون يعرض إيه دلوقتي: آخر حاجة اتحركت على الموبايلات، وبعد شوية هدوء يرجع للبرنامج */
function tvNow() {
  const age = d => (Store.now() - (d.t || 0)) / 60e3, L = [liveNow()].filter(Boolean);
  const s = Store.get('meta', 'santa'), all = Santa.all(), a = (s.seen || []).map(id => all.find(o => o.id === id)).filter(Boolean).reverse(); if (a.length && age(s) < 10) L.push({ k: 'santa', t: s.t, a });
  const w = Store.get('meta', 'tv'); if (w.s === 'scores' && age(w) < 4) L.push({ k: 'scores', t: w.t });
  if ((w.s === 'sing' || w.s === 'thanks') && person(w.who) && age(w) < (w.s === 'sing' ? 7 : 5)) L.push({ k: w.s, t: w.t, p: person(w.who) });
  const c = current(); return L.sort((x, y) => y.t - x.t)[0] || (c ? { k: 'now', c, t: c.now.id } : { k: 'idle', t: 0 });
}
let tvKey = '', tvFx = null, tvHtml = '';
function tvPaint() { const m = $('#main'); paintClocks(m); const v = tvNow(); if (v.k === 'room') v.g.room.paint?.(m, { R: v.R, A: v.A, me: 'tv', L: {} }); }
setInterval(() => { if (Store.me === 'tv') tvTick(); }, 250);
function tvTick() {
  if (Store.me !== 'tv') return;
  const n = nowMin(), count = n >= LOCK && n < 1450;
  if (count && !stage) play('countdown'); else if (!count && stage?.id === 'countdown') $('#stage').close();
  const v = tvNow(), k = v.k + v.t + (v.k === 'room' ? v.g.room.tv(v.R, v.A).replace(/data-end/g, '') : ''); if (k !== tvKey) { if (tvKey && UI.tvOn && v.k !== 'now' && !k.startsWith(tvKey.slice(0, 18))) Snd.beep(660, .25); tvKey = k; render(); }
  tvPaint();
}

function settle() {
  const ex = Store.list('expenses'), total = ex.reduce((n, e) => n + (+e.amount || 0), 0), here = coming(), share = here.length ? total / here.length : 0, moves = [];
  const bal = PEOPLE.map(p => ({ id: p.id, b: ex.filter(e => e.who === p.id).reduce((n, e) => n + (+e.amount || 0), 0) - (here.includes(p) ? share : 0) }));
  for (let n = 0; n < 24; n++) { bal.sort((a, b) => a.b - b.b); const d = bal[0], c = bal[bal.length - 1], x = Math.min(-d.b, c.b); if (x < 1) break; moves.push({ from: d.id, to: c.id, n: Math.round(x) }); d.b += x; c.b -= x; }
  return { total, share, moves };
}

/* ===== رسم وتنقل ===== */
const UI = { page: 'tonight', pf: '', plan: null, todo: false, who: '', sure: '' };
let stage = null, dirty = false;
/* كل واحد يفتح على مهامه، وسارة تفتح على اللي محتاج توزيع */
const startFilter = () => { UI.pf = !Store.me ? '' : Store.me === BOSS && loose().length ? 'none' : Store.me; };
function render() {
  const m = $('#main'), f = document.activeElement;
  if (m.contains(f) && /^(SELECT|INPUT|TEXTAREA)$/.test(f.tagName)) { dirty = true; return; }
  dirty = false;
  const id = m.contains(f) ? f.id : '', px = [...m.querySelectorAll('.pick')].map(e => e.scrollLeft);
  const out = Store.api && !Store.token; document.body.classList.toggle('out', out);
  const tv = !out && Store.me === 'tv'; document.body.classList.toggle('tv', tv); if (tv) UI.page = 'tv'; else if (UI.page === 'tv') UI.page = 'tonight'; if (!tv) { tvFx?.(); tvFx = null; }
  if (out && $('#login')) return;
  const html = PAGES[out ? 'login' : UI.page]();
  if (tv && html === tvHtml && m.firstChild) return tvPaint();          // نفس الشاشة: نحرّك بس، من غير إعادة رسم
  tvHtml = tv ? html : ''; m.innerHTML = html;
  if (tv) { tvFx?.(); tvFx = null; tvPaint(); }
  if (tv && $('#main #sky')) tvFx = fireworks($('#main #sky'));
  [...m.querySelectorAll('.pick')].forEach((e, i) => { if (px[i]) e.scrollLeft = px[i]; });
  if (id) document.getElementById(id)?.focus({ preventScroll: true });
  for (const a of document.querySelectorAll('nav a')) a.hash === '#' + UI.page ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current');
}
let queued = false;
function changed() { if (queued) return; queued = true; queueMicrotask(() => { queued = false; render(); if (stage) { give(); $('#play').refresh?.(); } }); }
function go() {
  const h = location.hash.slice(1);
  if (h === 'countdown' && !(Store.api && !Store.token)) { render(); return play('countdown'); }
  UI.page = PAGES[h] && h !== 'login' && h !== 'tv' ? h : 'tonight'; UI.sure = ''; render(); scrollTo(0, 0);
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
  e.innerHTML = `<p><span>مين كسب؟ دوس على اسمه ياخد ${stage.pts === 1 ? 'نقطة' : ar(stage.pts) + ' نقط'}</span>${Store.list('scores').length ? '<button data-act="undo">الغي آخر نقطة</button>' : ''}</p><div>${PEOPLE.map(f => `<button id="pt-${f.id}" data-act="point" data-id="${f.id}" style="--c:${f.c}">${f.n}<b>${ar(points(f.id))}</b></button>`).join('')}</div>`;
}

/* ===== النماذج ===== */
const whoSelect = (v, label = 'على مين', blank = 'لسه من غير صاحب') => `<label>${label}<select id="f-who" name="who">${blank ? `<option value="">${blank}</option>` : ''}${people(v)}</select></label>`;
const input = (n, label, v, x = '') => `<label>${label}<input id="f-${n}" name="${n}" value="${esc(v ?? '')}" ${x}></label>`;
const uid = p => p + Date.now().toString(36) + rnd(1296).toString(36);
let openNow = null;
const FORMS = {
  task: { col: 'tasks', t: 'مهمة', get: id => tasks().find(x => x.id === id) || { who: person(UI.pf) ? UI.pf : '', due: '2026-12-31' },
    html: v => input('title', 'المطلوب', v.title, 'required maxlength="120"') + (id => id ? whoSelect(v.who) : whoSelect(v.who).replace('</select>', '<option value="all">كل واحد لوحده (على الـ ' + ar(PEOPLE.length) + ')</option></select>'))(v.id) + input('due', 'لحد يوم', v.due, 'type="date" min="2026-12-20" max="2027-01-05"') + input('note', 'ملحوظة', v.note, 'maxlength="200"'),
    save(id, d) { if (d.who === 'all') { const k = uid('x'); for (const p of PEOPLE) Store.put('tasks', `${k}-${p.id}`, { ...d, who: p.id, own: true }); } else Store.put('tasks', id || uid('x'), d); } },
  item: { col: 'program', t: 'فقرة', get: id => { const p = items().find(x => x.id === id); return p ? { ...p, time: toInput(p.at) } : { who: '', time: '22:00' }; },
    html: v => input('title', 'اسم الفقرة', v.title, 'required maxlength="80"') + input('time', v.lock ? 'الميعاد (ثابت)' : 'الميعاد', v.time, `type="time" required ${v.lock ? 'readonly' : ''}`) + input('note', 'التفاصيل', v.note, 'maxlength="240"') + input('prep', 'يتجهّز إيه قبلها؟ (بيظهر في التنبيه قبل ٥ دقايق)', v.prep, 'maxlength="120"') + `<label>لعبة أو شاشة تتفتح من الفقرة<select id="f-game" name="game"><option value="">من غير</option>${[['countdown', 'شاشة العد التنازلي'], ['sing', 'كاريوكي'], ['thanks', 'لحظة امتنان وأمنية'], ['scores', 'إعلان الكسبان'], ...GAMES.map(g => [g.id, g.n])].map(([i, n]) => `<option value="${i}" ${v.game === i ? 'selected' : ''}>${n}</option>`).join('')}</select></label>` + whoSelect(v.who, 'مين مسؤول عنها', 'من غير'),
    save(id, { time, ...d }) { const old = items().find(x => x.id === id); if (!old || toInput(old.at) !== time) Object.assign(d, { m: fromInput(time), ab: shifts().length }); Store.put('program', id || uid('y'), d); } },
  exp: { col: 'expenses', t: 'مصروف', get: id => Store.list('expenses').find(x => x.id === id) || { who: Store.me || PEOPLE[0].id },
    html: v => input('what', 'اتصرف على إيه', v.what, 'required maxlength="80"') + input('amount', 'المبلغ بالجنيه', v.amount, 'type="number" inputmode="decimal" min="1" step="any" required') + whoSelect(v.who, 'مين دفع', ''),
    save(id, d) { Store.put('expenses', id || uid('e'), { ...d, amount: +d.amount, ...(id ? {} : { at: Date.now() }) }); } },
  wish: { t: 'لحظة امتنان وأمنية', get: () => moment(Store.me), html: v => `${Store.api ? '' : whoSelect('', 'انت مين', '')}<label>لحظة ممتن ليها من السنة اللي فاتت<textarea id="f-g" name="g" maxlength="200">${esc(v.g)}</textarea></label><label>حاجة تتمناها في السنة الجاية<textarea id="f-text" name="text" maxlength="200">${esc(v.text)}</textarea></label><p class="soft">بيظهروا على التلفزيون لما ييجي دورك بعد نص الليل.</p>`,
    save(_, { who, ...d }) { if (!d.g && !d.text) { toast('اكتب حاجة واحدة على الأقل'); return false; } Store.put('wishes', Store.me || who, d); } },
  songs: { t: 'أغانيك للسهرة', get: () => { const s = songs(Store.me); return { a1: s.a[0], a2: s.a[1], a3: s.a[2], k: s.k }; }, html: v => (Store.api ? '' : whoSelect('', 'انت مين', '')) + [1, 2, 3].map(i => input('a' + i, `أغنية ${ar(i)}`, v['a' + i], 'maxlength="60" autocomplete="off"')).join('') + input('k', 'هتغنّي إيه في الكاريوكي؟ (اختياري)', v.k, 'maxlength="60" autocomplete="off"'),
    save(_, d) { const a = [d.a1, d.a2, d.a3].filter(Boolean); if (!a.length && !d.k) { toast('اكتب أغنية واحدة على الأقل'); return false; } Store.put('meta', 'songs-' + (Store.me || d.who), { a, k: d.k }); } },
  pass: { t: 'غيّر الباسورد', get: () => ({}), html: () => { const p = (n, l, c) => `<label>${l}<input id="f-${n}" name="${n}" type="password" required minlength="4" maxlength="40" autocomplete="${c}"></label>`; return p('old', 'الباسورد الحالي', 'current-password') + p('nw', 'الباسورد الجديد (٤ حروف أو أرقام على الأقل)', 'new-password') + p('nw2', 'الجديد مرة تانية', 'new-password') + '<p class="soft">أي موبايل تاني داخل باسمك هيخرج. لو نسيته، سارة تقدر ترجّعه للأول.</p>'; },
    async save(_, d) {
      if (d.nw !== d.nw2) { toast('الباسورد الجديد مش زي بعضه'); return false; }
      const r = await Store.rpc('party_pass', { p_token: Store.token, p_old: d.old, p_new: d.nw });
      if (r.err) { if (r.err === 'auth') Store.expired(); else toast({ bad: 'الباسورد الحالي مش مظبوط', slow: 'محاولات كتير غلط. استنى دقيقتين', input: 'الباسورد لازم ٤ على الأقل' }[r.err] || 'جرّب تاني'); return false; }
    } },
  reset: { t: 'رجّع باسورد حد', get: () => ({}), html: () => whoSelect('', 'مين نسي الباسورد', 'اختار الاسم').replace('name="who"', 'name="who" required'),
    async save(_, d) { const r = await Store.rpc('party_reset', { p_token: Store.token, p_person: d.who }); if (r.err) { toast('ما اتغيّرش. جرّب تاني'); return false; } } },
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
  const s = sheet(id ? `تعديل ${F.t}` : F.col ? `${F.t} ${kind === 'exp' ? 'جديد' : 'جديدة'}` : F.t, F.html(v), `<button class="btn">احفظ</button>${id && F.col && !v.lock ? `<button type="button" class="btn line" data-act="del" data-c="${F.col}" data-id="${esc(id)}">امسح</button>` : ''}`);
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
/* تذكير: ملف تقويم بكل المواعيد، أو حدث حدث في جوجل كالندر. ١١ الصبح بتوقيت القاهرة = ٠٩:٠٠ UTC */
const calEvents = () => [...tasks().filter(t => t.who === Store.me && !t.done && t.due >= today()).map(t => ({ id: t.id, title: t.title, note: t.note || '', a: t.due.replace(/-/g, '') + 'T090000Z', b: t.due.replace(/-/g, '') + 'T093000Z', alarm: ['-PT15H', 'PT0S'] })),
  { id: 'party', title: 'سهرة راس السنة', note: 'هات هدية سيكريت سانتا، وموبايلك مشحون.', place: 'بيت شريف', a: utc(DAY0 + (items().find(p => p.id === 'p2')?.at ?? 1260) * 60e3), b: utc(DAY0 + 1530 * 60e3), alarm: ['-PT3H'] }];
const utc = ms => new Date(ms).toISOString().replace(/[-:]|\.\d+/g, '');
function icsText(ev) {
  const x = s => String(s).replace(/\\/g, '\\\\').replace(/([,;])/g, '\\$1').replace(/\r?\n/g, '\\n');
  const fold = l => { let o = '', n = 0; for (const c of l) { const k = new TextEncoder().encode(c).length; if (n + k > 73) { o += '\r\n '; n = 1; } o += c; n += k; } return o; };
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//nye party//AR', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', ...ev.flatMap(e => ['BEGIN:VEVENT', `UID:${e.id}-${Store.me || 'x'}@nye-party-2027`, `DTSTAMP:${utc(Date.now())}`, `DTSTART:${e.a}`, `DTEND:${e.b}`, `SUMMARY:${x(e.title)}`, ...(e.note ? [`DESCRIPTION:${x(e.note)}`] : []), ...(e.place ? [`LOCATION:${x(e.place)}`] : []), ...e.alarm.flatMap(a => ['BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${x(e.title)}`, `TRIGGER:${a}`, 'END:VALARM']), 'END:VEVENT']), 'END:VCALENDAR', ''].map(fold).join('\r\n');
}
let calUrl = '';
function openCal() {
  openNow = null; const ev = calEvents(), file = !window.claude?.use;
  const g = e => 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent(e.title) + '&dates=' + e.a + '/' + e.b + '&details=' + encodeURIComponent(e.note) + (e.place ? '&location=' + encodeURIComponent(e.place) : '');
  if (calUrl) URL.revokeObjectURL(calUrl); if (file) calUrl = URL.createObjectURL(new Blob([icsText(ev)], { type: 'text/calendar;charset=utf-8' }));
  sheet('فكّرني بمواعيدي', `<p class="soft">${file ? 'الملف فيه كل مواعيدك وميعاد السهرة. افتحه بعد ما ينزل ووافق على الإضافة، والموبايل هيفكّرك الليلة اللي قبلها ويوم الميعاد.' : 'ضيف كل ميعاد لوحده.'}</p>${file ? `<a class="btn big" download="party-2027.ics" href="${calUrl}">نزّل كل المواعيد</a><p class="soft">الملف ما اتفتحش؟ ضيفهم واحد واحد على جوجل كالندر:</p>` : ''}<ul class="callist">${ev.map(e => `<li><span>${esc(e.title)}</span><a href="${esc(g(e))}" target="_blank" rel="noopener" aria-label="ضيف ${esc(e.title)} على جوجل كالندر">ضيف</a></li>`).join('')}</ul><p class="soft">لو سارة زوّدت عليك مهمة بعد كده، تعالى هنا تاني.</p>`);
}
/* آية السنة الجديدة: من ١١ بليل يوم ٣١، وبتفضل موجودة في الصفحة الأولى */
const VERSE_AT = DAY0 + 1380 * 60e3;
const verse = () => { const i = PEOPLE.findIndex(p => p.id === myId()); return Date.now() >= VERSE_AT && i >= 0 ? VERSES[i] : null; };
let verseSeen = false;
function showVerse() {
  const v = verse(); if (!v) return; verseSeen = true; try { localStorage.setItem('nye27-verse', myId()); } catch {}
  openNow = null; const s = $('#sheet');
  s.innerHTML = `<form class="verse"><p>${esc(nameOf(myId()))}، دي آيتك للسنة الجديدة</p><blockquote>${esc(v[0])}</blockquote><cite>${v[1]}</cite><div class="row"><button type="button" class="btn big" data-act="sheetClose">آمين</button><a class="btn line" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(`${v[0]}\n(${v[1]})`)}">شاركها</a></div></form>`;
  s.querySelector('form').onsubmit = e => e.preventDefault(); if (!s.open) s.showModal();
}
function verseTick() {
  if (verseSeen || stage || $('#sheet').open || Store.me === 'tv' || !verse()) return;
  let old = ''; try { old = localStorage.getItem('nye27-verse'); } catch {}
  if (old === myId()) { verseSeen = true; return; }
  showVerse(); if (!$('#sheet').open) return; render();
}
let tt = 0;
function toast(t) { const e = $('#toast'); e.textContent = t; try { e.hidePopover(); e.showPopover(); } catch {} requestAnimationFrame(() => e.classList.add('on')); clearTimeout(tt); tt = setTimeout(() => { e.classList.remove('on'); setTimeout(() => { try { e.hidePopover(); } catch {} }, 220); }, 2800); }

/* ===== رسايل واتساب ===== */
const startAt = () => clockText(items().find(p => p.id === 'p2')?.at ?? 1260);
const link = () => Store.api ? `\n\nالتطبيق: ${location.origin + location.pathname}\nاختار اسمك واكتب الباسورد اللي معاك.` : '';
const MSG = {
  invite: () => `كل سنة وانتم طيبين 🎉\nمعزومين على سهرة راس السنة\n\nالخميس ٣١ ديسمبر ٢٠٢٦، ${startAt()}\nبيت شريف\n${PEOPLE.map(p => p.n).join('، ')}\n\nاللي معتذر يقول بدري عشان نظبط العدد.${link()}`,
  who(id) {
    const n = nameOf(id), a = tasks().filter(t => t.who === id), todo = a.filter(t => !t.done);
    if (!todo.length) return `${n}، تسلم إيدك! كل اللي عليك لسهرة راس السنة خلص ✅\nمستنيينك الخميس ${startAt()} في بيت شريف 🎉`;
    return `سهرة راس السنة 🎉 الخميس ٣١ ديسمبر، ${startAt()}، بيت شريف\n\n${n}، ده اللي فاضل عليك:\n${todo.map(t => `⬜ ${t.title}${t.due ? ` (لحد ${dayName(t.due)})` : ''}`).join('\n')}${a.length > todo.length ? `\n\nوده خلص:\n${a.filter(t => t.done).map(t => `✅ ${t.title}`).join('\n')}` : ''}\n\n${Store.api ? 'أي حاجة تخلص علّم عليها في التطبيق.' + link() : 'أي حاجة تخلص ابعت «تم» واسمها.'}`;
  },
  all() { const a = tasks(), un = loose().length; return `موقف سهرة راس السنة 🎉\n\n${PEOPLE.map(f => { const p = prog(f.id), l = a.filter(t => t.who === f.id && late(t)).length; return `${p.done === p.all ? '✅' : '⬜'} ${f.n}: ${ar(p.done)} من ${ar(p.all)}${l ? `، منهم ${ar(l)} متأخر` : ''}`; }).join('\n')}${un ? `\n\nلسه ${ar(un)} مهمة من غير صاحب.` : ''}\n\nالميعاد الخميس ${startAt()} في بيت شريف.`; },
  program: () => `برنامج سهرة راس السنة 🎉\nالخميس ٣١ ديسمبر، بيت شريف\n\n${items().map(p => `${clockText(p.at)}  ${p.title}${p.who ? ` (${nameOf(p.who)})` : ''}`).join('\n')}`,
  money() { const S = settle(); return `حساب سهرة راس السنة\nالمجموع ${ar(Math.round(S.total))} جنيه\n\n${S.moves.map(x => `من ${nameOf(x.from)} لـ ${nameOf(x.to)}: ${ar(x.n)} جنيه`).join('\n') || 'الحساب خالص بين الكل'}`; },
  santa: () => 'سيكريت سانتا 🎁\n\n١. هات هدية للي طلعلك في هاش درو، ولفّها، واكتب عليها اسمه هو بس.\n٢. افتح تطبيق السهرة، ودوس «سجّل هديتك»، واختار اسمه واكتب جبتله إيه.\n' + (Store.api ? '٣' : '٣. لو ظهرلك كود ابعته للمنظّم. الأسماء جواه مستخبية.\n٤') + '. حط الهدية في الركن أول ما توصل، وما تقولش لحد!\n\nالكشف في آخر السهرة 🤫' + link(),
};

/* ===== الأوامر ===== */
MSG.songs = () => { const l = coming().filter(p => songs(p.id).a.length || songs(p.id).k); return `قايمة أغاني السهرة 🎶\n\n${l.flatMap(p => songs(p.id).a.map(s => `${s} (${p.n})`)).join('\n')}\n\nالكاريوكي 🎤\n${l.filter(p => songs(p.id).k).map(p => `${p.n}: ${songs(p.id).k}`).join('\n') || 'لسه محدش اختار'}`; };
MSG.share = () => 'قبل سهرة راس السنة، دقيقتين من وقتك على التطبيق ✨\n\n١. لحظة ممتن ليها من السنة اللي فاتت، وحاجة تتمناها في السنة الجاية.\n٢. ٣ أغاني تحب تسمعهم، وأغنية تغنّيها في الكاريوكي.\n٣. هديتك في سيكريت سانتا.' + link();
const ACT = {
  sendSongs: () => openMsg('قايمة الأغاني', MSG.songs()), sendShare: () => openMsg('رسالة للجروب', MSG.share()),
  suggest, planNo: () => { UI.plan = null; render(); },
  planOk: () => { const p = UI.plan; UI.plan = null; let n = 0; const open = new Set(loose().map(t => t.id)); for (const [id, who] of Object.entries(p)) if (who && open.has(id)) { Store.put('tasks', id, { who }); n++; } render(); toast(`اتوزّعت ${ar(n)} مهمة`); },
  cal: () => openCal(),
  logout: () => Store.logout(),
  tvGo: () => { Snd.wake(); Snd.beep(520, .15); UI.tvOn = true; try { document.documentElement.requestFullscreen?.().catch(() => {}); } catch {} try { navigator.wakeLock?.request('screen').catch(() => {}); } catch {} render(); },
  done: ({ id }) => { const t = tasks().find(x => x.id === id); if (!t || !canTick(t)) return; Store.put('tasks', id, { done: !t.done }); const p = prog(t.who); if (!t.done && t.who && p.done === p.all) toast(t.who === Store.me ? 'خلّصت كل اللي عليك!' : `كل اللي على ${nameOf(t.who)} خلص`); },
  itemDone: ({ id }) => { const p = items().find(x => x.id === id); if (p) Store.put('program', id, { done: !p.done }); },
  pf: ({ id }) => { UI.pf = id; if (UI.page !== 'tasks') location.hash = 'tasks'; else render(); },
  todo: () => { UI.todo = !UI.todo; render(); }, who: ({ id }) => { UI.who = id; render(); },
  edit: ({ k, id }) => openForm(k, id), form: ({ k }) => openForm(k),
  delTask: ({ id }) => {
    const t = tasks().find(x => x.id === id); if (!t || !boss()) return;
    const same = t.own ? tasks().filter(x => x.own && x.title === t.title) : [];
    if (same.length > 1) { openNow = null; return sheet(`امسح «${t.title}»؟`, `<p class="soft">دي حاجة متكررة على ${ar(same.length)}.</p>`, `<button type="button" class="btn" data-act="wipe" data-id="${esc(id)}">من عند ${esc(nameOf(t.who))} بس</button><button type="button" class="btn" data-act="wipe" data-id="${esc(same.map(x => x.id).join(' '))}">من عند الكل</button>`); }
    ACT.wipe({ id });
  },
  wipe: ({ id }) => { for (const x of id.split(' ')) Store.put('tasks', x, { del: true }); if ($('#sheet').open) $('#sheet').close(); toast('اتمسحت. لو غيّرت رأيك هتلاقيها في «المهام الممسوحة»'); },
  backTask: ({ id }) => { for (const x of id.split(' ')) Store.put('tasks', x, { del: false }); toast('رجعت'); },
  planReset: ({ id }) => {
    const wipe = id === 'empty';
    if (UI.sure !== id) { UI.sure = id; render(); return; }
    UI.sure = ''; Store.put('meta', 'shift', { list: [] });
    const base = Object.fromEntries(PROGRAM.map(p => [p.id, p]));
    for (const p of items()) if (!base[p.id] || (wipe && !p.lock)) Store.put('program', p.id, { del: true });
    if (!wipe) for (const p of PROGRAM) { const o = Store.get('program', p.id); if (o.t) Store.put('program', p.id, { del: false, done: false, title: p.title, m: p.m, ab: 0, note: p.note || '', prep: p.prep || '', game: p.game || '', who: '' }); }
    toast(wipe ? 'البرنامج فضي، وفاضل العد التنازلي و١٢ بالظبط' : 'رجع البرنامج المقترح');
  },
  del: ({ c, id }) => { Store.put(c, id, { del: true }); if ($('#sheet').open) $('#sheet').close(); toast('اتمسح'); },
  play: ({ id }) => { Snd.wake(); play(id); },
  stageClose: () => $('#stage').close(), sheetClose: () => $('#sheet').close(),
  full: () => { const f = document.fullscreenElement ? document.exitFullscreen() : $('#stage').requestFullscreen?.(); f?.catch?.(() => toast('ملء الشاشة مش متاح هنا. افتح التطبيق في المتصفح')); if (!f && !document.fullscreenElement) toast('ملء الشاشة مش متاح على الجهاز ده'); },
  point: ({ id }) => { Snd.beep(880, .12); Store.put('scores', uid('s'), { f: id, p: stage?.pts || 1, g: stage?.id || '', at: Date.now() }); toast(`${stage?.pts === 1 ? 'نقطة' : ar(stage?.pts || 1) + ' نقط'} لـ ${nameOf(id)}`); },
  undo: () => { const l = Store.list('scores').sort((a, b) => b.at - a.at)[0]; if (l) { Store.put('scores', l.id, { del: true }); toast(`اتلغت آخر نقطة لـ ${nameOf(l.f)}`); } },
  zero: () => { if (UI.sure !== 'scores') { UI.sure = 'scores'; return render(); } UI.sure = ''; for (const s of Store.list('scores')) Store.put('scores', s.id, { del: true }); for (const g of SOLOS) for (const t of tops(g)) Store.put('meta', `top-${g.id}-${t.p.id}`, { v: null }); },
  shift: () => { const from = Math.max(0, Math.floor(nowMin())); Store.put('meta', 'shift', { list: [...shifts(), { from, add: 15 }] }); toast('الفقرات الجاية اتأخرت ربع ساعة، والعد التنازلي في ميعاده'); },
  unshift: () => { const l = shifts(), x = l[l.length - 1]; if (x?.skip) Store.put('program', x.skip, { del: false }); Store.put('meta', 'shift', { list: l.slice(0, -1) }); },
  skip: ({ id }) => { const a = items(), i = a.findIndex(p => p.id === id), p = a[i], n = a[i + 1]; if (!p || !n) return; const over = shifts().reduce((s, x) => s + x.add, 0); Store.put('meta', 'shift', { list: [...shifts(), { from: p.raw, add: -Math.min(Math.max(0, n.raw - p.raw), Math.max(0, over)), skip: id }] }); Store.put('program', id, { del: true }); toast(`اتشالت: ${p.title}`); },
  coming: ({ id }) => Store.put('meta', 'in-' + id, { v: Store.get('meta', 'in-' + id).v === false }),
  
  jump: ({ id }) => document.getElementById(id).scrollIntoView({ behavior: calm() ? 'auto' : 'smooth' }),
  invite: () => openMsg('الدعوة', MSG.invite()), sendWho: ({ id }) => openMsg(`رسالة لـ ${nameOf(id)}`, MSG.who(id)), sendAll: () => openMsg('الموقف للجروب', MSG.all()),
  sendProgram: () => openMsg('البرنامج للجروب', MSG.program()), sendMoney: () => openMsg('الحساب للجروب', MSG.money()), sendSanta: () => openMsg('طريقة سيكريت سانتا', MSG.santa()),
  copy: async () => { const t = $('#f-msg'); try { await navigator.clipboard.writeText(t.value); } catch { t.select(); try { document.execCommand('copy'); } catch { return toast('حدّد النص وانسخه بإيدك'); } } toast('اتنسخت'); },
};
document.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b && ACT[b.dataset.act]) ACT[b.dataset.act](b.dataset, b); });
document.addEventListener('keydown', e => { const b = e.target.closest?.('g[data-act]'); if (b && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); ACT[b.dataset.act](b.dataset, b); } });
document.addEventListener('change', e => { const r = e.target.dataset?.role; if (r) { const v = e.target.value; e.target.blur(); Store.put('meta', 'r-' + r, { who: v }); }
  const a = e.target.dataset?.assign; if (a && UI.plan && !tasks().find(t => t.id === a)?.who) { UI.plan[a] = e.target.value; e.target.blur(); render(); return; }
  if (a) { const v = e.target.value; e.target.blur(); Store.put('tasks', a, { who: v }); toast(v ? `اتسجلت على ${nameOf(v)}` : 'رجعت من غير صاحب'); } });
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

/* لعبة شغّالة عند الباقي: شريط يدخّلك فيها بدوسة */
function joinTick() {
  const e = $('#join'), v = !stage && Store.me !== 'tv' && !(Store.api && !Store.token) && liveNow(), show = v && (v.R?.host !== myId() || v.k === 'tombola'); e.hidden = !show; if (!show) return;
  const t = `شغّالة دلوقتي: ${v.g.n}`; if (e.dataset.id !== v.g.id || e.firstChild.textContent !== t) { e.dataset.id = v.g.id; e.innerHTML = `<span>${t}</span><b>ادخل العب</b>`; }
}
let minute = 0, rang = '';
function soonTick() {
  const e = $('#soon'), s = !(Store.api && !Store.token) && soon(); e.hidden = !s; if (!s) return;
  const m = Math.max(1, Math.ceil(s.at - nowMin())), t = `${m > 2 ? `بعد ${ar(m)} دقايق` : m === 2 ? 'بعد دقيقتين' : 'بعد دقيقة'}: ${s.title}${s.prep ? `. ${s.prep}` : ''}`;
  if (e.textContent !== t) e.textContent = t;
  if (rang !== s.id + s.at) { rang = s.id + s.at; if (stage && Store.me !== 'tv') toast(t); if (UI.tvOn || Snd.ctx) { Snd.beep(660, .18); setTimeout(() => Snd.beep(880, .3), 200); } if (navigator.userActivation?.hasBeenActive) try { navigator.vibrate?.(200); } catch {} }
}
setInterval(() => {
  soonTick(); verseTick(); joinTick();
  const c = $('#clock'); if (c) { if (Date.now() >= MIDNIGHT) render(); else left().forEach(([n], i) => { const b = c.children[i].firstChild, v = ar(n); if (b.textContent !== v) b.textContent = v; }); }
  const m = Math.floor(nowMin()); if (m !== minute) { if (minute && current() && !$('#sheet').open) render(); minute = m; }
}, 1000);

/* نسخة جديدة من الصفحة بتعمل إعادة تحميل: نرجّع اللي كان بيتكتب */
window.claude?.hot?.snapshot?.(() => ({ form: openNow && { ...openNow, v: Object.fromEntries(new FormData($('#sheet form'))) }, ui: UI, stage: stage?.id || '' }));
function boot(d = {}) {
  Store.init(); Store.startApi(); startFilter(); if (d.ui) Object.assign(UI, d.ui); go(); Store.connect();
  if (d.stage) play(d.stage); if (d.form && FORMS[d.form.kind]) openForm(d.form.kind, d.form.id, d.form.v);
}
if (window.claude?.hot?.ready) claude.hot.ready(d => boot(d || {})); else boot(window.claude?.hot?.data || {});
