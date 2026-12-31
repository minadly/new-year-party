/* الألعاب الجماعية: كل لعبة غرفة مشتركة، وكل موبايل بيشوف الجزء بتاعه.
   حالة الغرفة في meta/live-<اللعبة> ، وردّ كل لاعب في meta/a-<اللعبة>-<الشخص>.
   R.r = رقم الجولة ، R.n = رقم الخطوة جواها (كل خطوة ليها ردود جديدة) */
const ROOMS = [];
const seal = o => Santa.pack(o), unseal = s => Santa.open(s || '') || {};      // عشان السر ما يبانش بالصدفة
const point = (g, r, who, p = 1, tag = '') => Store.put('scores', `l-${g}-${r}${tag}`, { f: who, p, g, at: Date.now() });
/* استنى لحظة قبل ما تاخد النقطة: يمكن حد سبقك وردّه لسه في السكة */
const sureOf = (L, k) => { L[k] ??= Date.now(); return Date.now() - L[k] > 1800; };
const byId = ids => (ids || []).map(id => person(id)).filter(Boolean);
const clockTag = end => `<p class="digits sm" data-end="${end}"></p>`;
const leftText = end => { const s = Math.max(0, Math.ceil((end - Store.now()) / 1000)); return ar(s > 90 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : s); };
const paintClocks = el => el.querySelectorAll('[data-end]').forEach(e => { const t = leftText(+e.dataset.end); if (e.textContent !== t) e.textContent = t; });

/* لعبة وقفت من أكتر من ٢٠ دقيقة (من البروفة مثلًا) تتحسب خلصانة */
const fresh = R => R.r && Store.now() - (R.t || 0) < 20 * 60e3;
function ROOM(id, o) {
  const g = GAMES.find(x => x.id === id);
  Object.assign(g, { live: 1, pts: o.pts || 0, room: o }, o.n ? { n: o.n } : {}, o.meta ? { meta: o.meta } : {});
  const doc = () => { const R = Store.get('meta', 'live-' + id); return fresh(R) ? R : {}; }, step = R => `${R.r}.${R.n || 0}`;
  g.state = () => { const R = doc(); return { R: R.r ? R : null, A: R.r ? liveAnswers(id, step(R)) : [] }; };
  g.mount = el => {
    let html = null, L = {}, round = '';
    const ctx = () => { const s = g.state(), me = myId(); return { ...s, me, L, mine: s.A.find(a => a.p.id === me),
      set: p => Store.put('meta', 'live-' + id, p),
      open: p => { L = {}; Store.put('meta', 'live-' + id, { ph: 'open', n: 0, host: me, ...p, r: Date.now().toString(36) + rnd(36).toString(36) }); },
      say: v => { const R = doc(); if (R.r) Store.put('meta', `a-${id}-${me}`, { r: step(R), v }); }, redraw: () => draw(1) }; };
    const draw = force => {
      if (!myId()) { if (html !== 'who') { html = 'who'; pickMe(el, () => { html = null; draw(1); }); } return; }
      let c = ctx(); if (c.R && c.R.r !== round) { round = c.R.r; L = {}; c = ctx(); }
      o.auto?.(c);
      const h = o.view(c);
      if (force || h !== html) { html = h; el.innerHTML = h; hostOnly(el, HOST); on(el, Object.fromEntries(Object.entries(o.do).map(([k, f]) => [k, v => { if (HOST.includes(k) && !starter()) return; const c = ctx(); /* لو لسه ناس ما دخلتش: دوسة تانية للتأكيد */ if (k === 'begin' && !L.sure && lobbyLeft(c).length) { L.sure = 1; setTimeout(() => { L.sure = 0; }, 5000); return draw(); } f(c, v); draw(); }]))); }
      paintClocks(el); o.paint?.(el, ctx());
    };
    el.refresh = () => draw(); draw(1);
    const t = setInterval(() => draw(), 250);
    return () => { clearInterval(t); el.refresh = null; };
  };
  ROOMS.push(g);
}
/* صالة الانتظار: كل واحد يدخل من موبايله */
const lobbyLeft = c => coming().filter(p => !c.A.some(a => a.p.id === p.id));
const lobby = (c, min, how) => {
  const inn = c.A.map(a => a.p);
  return !c.R || c.R.ph !== 'lobby' ? `<p class="hint">${how}</p>${btn('room', 'افتح اللعبة للكل', 'big')}`
    : `<p class="hint">${how}</p><p class="mid">${inn.length ? names(inn) : 'مستنيين اللاعيبة'}</p>${c.mine ? '<p class="hint">انت معانا. كل واحد يدخل من موبايله.</p>' : btn('join', 'أنا هلعب', 'big')}${lobbyLeft(c).length ? `<p class="hint">لسه ما دخلوش: ${names(lobbyLeft(c))}</p>` : '<p class="hint">الكل دخل!</p>'}${inn.length >= min ? btn('begin', c.L.sure ? `متأكد؟ ابدأ بـ ${ar(inn.length)} بس` : lobbyLeft(c).length ? `ابدأ بـ ${ar(inn.length)}` : 'الكل جاهز، ابدأ!', !lobbyLeft(c).length || c.L.sure ? 'big' : 'line') : `<p class="hint">محتاجين ${ar(min)} على الأقل</p>`}`;
};
const lobbyDo = { room: c => c.open({ ph: 'lobby' }), join: c => c.say('in') };
const lobbyTv = (R, A, min) => `<p class="huge">مين هيلعب؟</p><p class="mid">${A.length ? names(A.map(a => a.p)) : 'ادخلوا من موبايلاتكم'}</p><p class="hint">${A.length ? `دخل ${ar(A.length)} من ${ar(coming().length)}. ` : ''}البداية من عند ${nameOf(STARTER)} لما الكل يجهز</p>`;
const pickFrom = ids => `<div class="opts three">${byId(ids).map(p => `<button data-g="pick" data-v="${p.id}">${p.n}</button>`).join('')}</div>`;
const tally = (A, ids) => ids.map(id => ({ id, t: nameOf(id), n: A.filter(a => a.v === id).length, who: names(A.filter(a => a.v === id).map(a => a.p)) })).filter(x => x.n).sort((a, b) => b.n - a.n);

/* كل إيموجي في خانة لوحده عشان السطر يلف على الشاشة الضيقة */
const emo = s => { const l = [...new Intl.Segmenter('ar', { granularity: 'grapheme' }).segment(s)].map(x => x.segment); return `<p class="emo ${l.length > 4 ? 'long' : ''}">${l.map(x => `<span>${x}</span>`).join('')}</p>`; };
/* ===== زرار السرعة: فوازير، أمثال، أفلام ===== */
function BUZZ(id, how, starts, make, front, back, label = 'عندي الإجابة!') {
  const line = c => c.A.filter(a => !(c.R.out || []).includes(a.p.id));
  const show = (R, A) => `${front(R.q)}<p class="mid">${esc(back(R.q))}</p><p class="hint">${R.win ? `${nameOf(R.win)} جابها، ومعاه النقطة!` : 'محدش جابها'}</p>`;
  const nextBtns = c => starts.map(([v, t]) => `<button class="btn ${starts.length > 1 && c.R?.cat !== v ? 'line' : 'big'}" data-g="start" data-v="${v}">${c.R ? (starts.length > 1 ? t : 'اللي بعده') : starts.length > 1 ? t : 'ابدأ'}</button>`).join('');
  ROOM(id, {
    view(c) {
      const { R, me } = c; if (!R) return `<p class="hint">${how}</p><div class="row">${nextBtns(c)}</div>`;
      if (R.ph === 'show') return `${show(R, c.A)}<div class="row">${nextBtns(c)}</div>`;
      const l = line(c), out = (R.out || []).includes(me);
      return `${front(R.q)}${l.length ? `<p class="mid">${l[0].p.id === me ? 'انت الأول! قول الإجابة' : `${l[0].p.n} ضغط الأول`}</p>${l.length > 1 ? `<p class="hint">وراه: ${names(l.slice(1).map(a => a.p))}</p>` : ''}<div class="row">${btn('right', 'إجابته صح')}${btn('wrong', 'غلط، اللي بعده', 'line')}</div>` : ''}
        ${out ? '<p class="hint">خلصت محاولتك في السؤال ده.</p>' : c.mine ? '' : `<button class="buzz" data-g="buzz">${label}</button>`}${btn('give', 'محدش عارف، ورّينا', 'line')}`;
    },
    do: { start: (c, v) => c.open({ q: make(v), cat: v, out: [], win: '' }), buzz: c => { if (!c.mine) c.say(1); },
      right: c => { const w = line(c)[0]; if (!w) return; point(id, c.R.r, w.p.id); c.set({ ph: 'show', win: w.p.id }); },
      wrong: c => { const w = line(c)[0]; if (w) c.set({ out: [...(c.R.out || []), w.p.id] }); }, give: c => c.set({ ph: 'show', win: '' }) },
    tv: (R, A) => { if (R.ph === 'show') return show(R, A); const l = A.filter(a => !(R.out || []).includes(a.p.id)); return `${front(R.q)}<p class="mid">${l.length ? `${l[0].p.n} ضغط الأول` : 'مين عنده الإجابة؟'}</p>`; },
  });
}
BUZZ('trivia', 'السؤال بيظهر عند الكل. أول واحد يدوس الزرار يجاوب بصوته، ولو صح ياخد النقطة.', [['عام', 'سؤال عام'], ['فوازير', 'فزورة']], v => draw('tr-' + v, G.trivia[v]), q => Q(q[0]), q => q[1]);
BUZZ('proverbs', 'نص المثل بيظهر عند الكل. أول واحد يدوس يكمّله.', [['x', '']], () => draw('prov', G.proverbs), q => Q(q[0] + '…'), q => q[1]);
BUZZ('emoji', 'الإيموجي بيظهر عند الكل. أول واحد يدوس يقول اسم الفيلم.', [['x', '']], () => draw('emoji', G.emoji), q => emo(q[0]), q => q[1]);
BUZZ('ayat', 'آية مكتوبة بالإيموجي بتظهر عند الكل. أول واحد يدوس يقولها، ولو صح ياخد النقطة.', [['x', '']], () => draw('ayat', G.ayat), q => emo(q[0]), q => `«${q[1]}» (${q[2]})`);

/* ===== مين أكتر واحد؟ تصويت من كل موبايل ===== */
{ const old = GAMES.find(g => g.id === 'most'), top = A => tally(A, PEOPLE.map(p => p.id));
  const g = LIVE({ ...old, pts: 0, meta: 'تصويت من كل موبايل', how: 'جملة، وكل واحد يختار من موبايله مين أكتر واحد فينا كده. اللي عليه أصوات أكتر ياخد نقطة، ولو تعادل كلهم ياخدوا.', next: 'اللي بعده',
    make: () => ({ q: draw('most', G.most) }), ask: q => `<p class="hint">مين أكتر واحد…</p>${Q(q.q)}`, input: () => choices(PEOPLE.map(p => p.n), (x, i) => PEOPLE[i].id).replace('opts', 'opts three'),
    win: (q, A) => { const t = top(A); return t.filter(x => x.n === t[0].n).map(x => ({ p: person(x.id) })); },
    show(q, A, R) { const r = top(A), w = wonIds(R, this.win(q, A)); return `${Q(q.q)}${r.length ? `<p class="mid">${top1(w.map(nameOf))}!</p>${bars(r.map(x => ({ ...x, on: w.includes(x.id) })))}` : '<p class="hint">محدش صوّت</p>'}`; } });
  Object.assign(old, g); LIVES.push(old); }

/* ===== احكي ولا نفّذ ===== */
ROOM('tell', { pts: 1, meta: 'الدور بيلف على الكل',
  view(c) {
    const { R, me } = c; if (!R) return `<p class="hint">الموقع يختار اللي عليه الدور، وهو يختار من موبايله: يحكي ولا ينفّذ. الكارت بيظهر عند الكل.</p>${btn('turn', 'مين عليه الدور؟', 'big')}`;
    if (R.txt) return `<p class="hint">${nameOf(R.who)}، ${R.k === 'tell' ? 'احكيلنا' : 'نفّذ'}</p>${Q(R.txt)}<div class="row">${btn('turn', 'اللي بعده', 'big')}${btn('other', 'كارت تاني', 'line')}</div>`;
    return `<p class="hint">الدور على</p><p class="huge">${nameOf(R.who)}</p>${R.who === me || c.L.force ? `<div class="row">${btn('tell', 'أحكي', 'big')}${btn('dare', 'أنفّذ', 'big wa')}</div>` : `<p class="hint">مستنيينه يختار من موبايله.</p><div class="row">${btn('force', 'اختارله انت', 'line')}${btn('turn', 'حد تاني', 'line')}</div>`}`;
  },
  do: { turn: c => { const l = coming().filter(p => p.id !== c.R?.who); c.open({ who: l[rnd(l.length)].id, txt: '', k: '' }); }, force: c => { c.L.force = 1; },
    tell: c => c.set({ k: 'tell', txt: draw('tell', G.tell) }), dare: c => c.set({ k: 'dare', txt: draw('dare', G.dare) }), other: c => c.set({ txt: draw(c.R.k, G[c.R.k]) }) },
  tv: R => R.txt ? `<p class="mid">${nameOf(R.who)}، ${R.k === 'tell' ? 'احكيلنا' : 'نفّذ'}</p>${Q(R.txt)}` : `<p class="hint">الدور على</p><p class="digits">${nameOf(R.who)}</p><p class="hint">يحكي ولا ينفّذ؟</p>`,
});

/* ===== القنبلة: بتتنقل بين الموبايلات ===== */
{ const how = 'القنبلة بتتنقل من موبايل لموبايل. لما تبقى عندك قول حاجة من النوع المطلوب ودوس «مرّرها». اللي تنفجر عنده يخسر.';
  const over = R => R.ph === 'play' && Store.now() >= R.end, holder = R => R.ids[R.i % R.ids.length];
  ROOM('bomb', { meta: 'بتلف على الموبايلات',
    view(c) {
      const { R, me, L } = c; if (!R || R.ph === 'lobby') return lobby(c, 2, how);
      const h = holder(R);
      if (over(R)) { if (L.boom !== R.r + R.n) { L.boom = R.r + R.n; Snd.boom(); } return `<p class="digits sm">بوم!</p><p class="mid">انفجرت عند ${nameOf(h)}</p><div class="row">${btn('again', 'قنبلة تانية', 'big')}${btn('room', 'لاعيبة جداد', 'line')}</div>`; }
      return `${Q(R.cat)}${h === me ? `<button class="buzz hot" data-g="pass">قلتها، مرّرها!</button>` : `<p class="mid">القنبلة عند ${nameOf(h)}</p><p class="hint">${R.ids.includes(me) ? `بعده: ${nameOf(R.ids[(R.i + 1) % R.ids.length])}` : 'اتفرج، وادخل الدور الجاي'}</p>`}`;
    },
    auto: c => { const { R, me, L } = c; if (R?.ph === 'play' && !over(R) && holder(R) === me && Date.now() - (L.beep || 0) > 600) { L.beep = Date.now(); Snd.beep(520, .05, 'square', .1); } },
    do: { ...lobbyDo, begin: c => c.set({ ph: 'play', n: 1, ids: shuffle(c.A.map(a => a.p.id)), i: 0, cat: draw('bomb', G.bomb), end: Store.now() + 25000 + rnd(30000) }),
      pass: c => { if (c.R.ph === 'play' && !over(c.R) && holder(c.R) === c.me) c.set({ i: c.R.i + 1 }); },
      again: c => { if (over(c.R)) c.set({ n: (c.R.n || 0) + 1, i: c.R.i, cat: draw('bomb', G.bomb), end: Store.now() + 25000 + rnd(30000) }); } },
    tv: (R, A) => R.ph === 'lobby' ? lobbyTv(R, A, 2) : over(R) ? `<p class="digits">بوم!</p><p class="mid">انفجرت عند ${nameOf(holder(R))}</p>` : `${Q(R.cat)}<p class="hint">القنبلة عند</p><p class="digits">${nameOf(holder(R))}</p>`,
  }); }

/* ===== الجاسوس ===== */
{ const how = 'كل واحد بيشوف المكان على موبايله، إلا الجاسوس. اسألوا بعض، وبعدين صوّتوا من الموبايلات.';
  const end = (R, A) => { const s = unseal(R.sec), t = tally(A, R.ids), caught = t[0] && (t[1]?.n || 0) < t[0].n && s.spies.includes(t[0].id); return { s, t, caught }; };
  const result = (R, A) => { const { s, t, caught } = end(R, A); return `<p class="hint">${s.spies.length > 1 ? 'الجواسيس' : 'الجاسوس'}</p><p class="huge">${names(byId(s.spies))}</p><p class="mid">المكان: ${esc(s.place)}</p><p class="hint">${caught ? 'اتمسك! كل اللي صوّت عليه ياخد نقطة.' : s.spies.length > 1 ? 'هربوا منكم، وكل واحد ياخد نقطتين.' : 'هرب منكم، وياخد نقطتين.'}</p>${bars(t.map(x => ({ ...x, on: s.spies.includes(x.id) })))}`; };
  ROOM('spy', { meta: 'ورقتك على موبايلك',
    view(c) {
      const { R, me, L, A } = c; if (!R || R.ph === 'lobby') return lobby(c, 4, how);
      const inn = R.ids.includes(me), s = unseal(R.sec);
      if (R.ph === 'end') return `${result(R, A)}${btn('room', 'دور جديد', 'big')}`;
      if (R.ph === 'vote') return `<p class="mid">مين الجاسوس؟</p>${!inn ? '<p class="hint">اللاعيبة بيصوّتوا.</p>' : c.mine ? `<p class="hint">صوّت على ${nameOf(c.mine.v)}</p>` : pickFrom(R.ids.filter(x => x !== me))}<p class="hint">${liveCount(A)}</p>${btn('reveal', 'اكشف النتيجة', 'line')}`;
      return `${clockTag(R.end)}${inn ? L.see ? (s.spies.includes(me) ? `<p class="huge hotc">انت الجاسوس</p><p class="hint">${s.spies.length > 1 ? `معاك: ${names(byId(s.spies.filter(x => x !== me)))}. ` : ''}ما تعرفش المكان. اتصرّف طبيعي.</p>` : `<p class="hint">المكان</p><p class="huge">${esc(s.place)}</p>`) + btn('see', 'خبّيها', 'line') : btn('see', 'شوف ورقتك', 'big') : '<p class="hint">اللعبة شغّالة. ادخل الدور الجاي.</p>'}<p class="hint">${nameOf(R.first)} يبدأ السؤال. بيلعب: ${names(byId(R.ids))}</p>${btn('tovote', 'ابدأ التصويت', 'line')}`;
    },
    do: { ...lobbyDo, begin: c => { const ids = c.A.map(a => a.p.id); c.set({ ph: 'play', n: 1, ids, first: ids[rnd(ids.length)], end: Store.now() + 420000, sec: seal({ place: draw('places', G.places), spies: shuffle(ids).slice(0, ids.length >= 9 ? 2 : 1) }) }); },
      see: c => { c.L.see = !c.L.see; }, tovote: c => c.set({ ph: 'vote', n: 2 }), pick: (c, v) => c.say(v),
      reveal: c => { const { s, caught, t } = end(c.R, c.A); if (caught) c.A.filter(a => a.v === t[0].id).forEach(a => point('spy', c.R.r, a.p.id, 1, '-' + a.p.id)); else s.spies.forEach(id => point('spy', c.R.r, id, 2, '-' + id)); c.set({ ph: 'end' }); } },
    tv: (R, A) => R.ph === 'lobby' ? lobbyTv(R, A, 4) : R.ph === 'end' ? result(R, A) : R.ph === 'vote' ? `<p class="huge">مين الجاسوس؟</p><p class="hint">${liveCount(A)}</p>` : `<p class="mid">الجاسوس قاعد بينكم</p>${clockTag(R.end)}<p class="hint">${nameOf(R.first)} يبدأ السؤال</p>`,
  }); }

/* ===== مافيا: من غير راوي، كل واحد بيلعب من موبايله ===== */
{ const how = 'كل واحد بياخد دور سرّي على موبايله. بالليل كله بيختار في السر، والصبح تتناقشوا وتصوّتوا.';
  const N = { m: 'مافيا', d: 'الدكتور', o: 'الظابط', c: 'مواطن' }, T = { m: 'بالليل اختاروا ضحية. بالنهار اعمل نفسك مواطن.', d: 'كل ليلة انقذ واحد، ممكن نفسك.', o: 'كل ليلة اعرف حقيقة واحد.', c: 'راقب الكلام، وصوّت صح.' };
  const roles = R => unseal(R.sec), alive = R => R.ids.filter(x => !(R.dead || []).includes(x));
  const winner = (R, dead) => { const ro = roles(R), l = R.ids.filter(x => !dead.includes(x)), m = l.filter(x => ro[x] === 'm').length; return !m ? 'c' : m * 2 >= l.length ? 'm' : ''; };
  const finish = (c, dead, p) => { const w = winner(c.R, dead), ro = roles(c.R); if (w) c.R.ids.filter(x => (ro[x] === 'm') === (w === 'm')).forEach(x => point('mafia', c.R.r, x, w === 'm' ? 3 : 1, '-' + x)); c.set({ dead, ...p, ...(w ? { ph: 'end', win: w } : {}) }); };
  const news = R => R.ev === 'kill' ? `المافيا طلّعت ${nameOf(R.x)}، وكان ${N[roles(R)[R.x]]}` : R.ev === 'save' ? 'الدكتور أنقذ الضحية، ومحدش طلع' : R.ev === 'out' ? `خرج ${nameOf(R.x)} بالتصويت، وكان ${N[roles(R)[R.x]]}` : R.ev === 'tie' ? 'الأصوات اتعادلت، ومحدش خرج' : 'محدش طلع الليلة دي';
  const finale = R => `<p class="huge">${R.win === 'm' ? 'المافيا كسبت!' : 'المدينة كسبت!'}</p><p class="hint">${news(R)}</p><ul class="pairs${R.ids.length > 6 ? ' cols' : ''}">${byId(R.ids).map(p => `<li><b>${p.n}</b>: ${N[roles(R)[p.id]]}</li>`).join('')}</ul>`;
  ROOM('mafia', { meta: 'أدوار سرّية، من غير راوي',
    view(c) {
      const { R, me, L, A, mine } = c; if (!R || R.ph === 'lobby') return lobby(c, 5, how);
      if (R.ph === 'end') return `${finale(R)}${btn('room', 'لعبة جديدة', 'big')}`;
      const ro = roles(R), my = ro[me], on1 = alive(R), live = on1.includes(me), pals = R.ids.filter(x => x !== me && ro[x] === 'm');
      const card = my ? (L.see ? `<p class="mid ${my === 'm' ? 'hotc' : ''}">دورك: ${N[my]}</p><p class="hint">${T[my]}${my === 'm' && pals.length ? ` معاك: ${names(byId(pals))}.` : ''}</p>${btn('see', 'خبّي دورك', 'line')}` : btn('see', 'شوف دورك', 'line')) : '<p class="hint">اللعبة شغّالة. ادخل اللعبة الجاية.</p>';
      if (R.ph === 'cards') return `<p class="mid">كل واحد يشوف دوره لوحده</p>${card}${btn('night', 'كله شاف دوره', 'big')}`;
      const wait = `<p class="hint">خلص ${ar(A.filter(a => on1.includes(a.p.id)).length)} من ${ar(on1.length)}</p>`;
      if (R.ph === 'night') { const ask = { m: 'اختاروا الضحية', d: 'مين تنقذه؟', o: 'مين عايز تعرف حقيقته؟', c: 'مين شاكك فيه؟' }[my];
        return `<p class="mid">الليل نزل. محدش يتكلم</p>${!live ? `<p class="hint">${my ? 'انت خرجت. اتفرج وما تكشفش حاجة.' : 'اتفرج.'}</p>` : mine ? `<p class="hint">${my === 'o' ? `${nameOf(mine.v)}: ${ro[mine.v] === 'm' ? 'مافيا!' : 'مش مافيا'}` : `اخترت ${nameOf(mine.v)}`}</p>` : `<p class="hint">${ask}</p>${pickFrom(on1.filter(x => my === 'd' || (x !== me && !(my === 'm' && ro[x] === 'm'))))}`}${wait}${btn('morning', 'الصبح طلع', 'line')}`; }
      if (R.ph === 'day') return `<p class="mid">${news(R)}</p><p class="hint">اتناقشوا، وكل واحد يصوّت من موبايله مين يخرج.</p>${!live ? `<p class="hint">${my ? 'انت خرجت، فمالكش صوت.' : 'اتفرج.'}</p>` : mine ? `<p class="hint">صوّت على ${nameOf(mine.v)}</p>` : pickFrom(on1.filter(x => x !== me))}${wait}<div class="row">${btn('count', 'عدّ الأصوات', 'line')}${btn('room', 'إلغي اللعبة', 'line')}</div>${card}`;
      return `<p class="mid">${news(R)}</p>${bars(R.votes || [])}${btn('night', 'ليلة جديدة', 'big')}`;
    },
    do: { ...lobbyDo, see: c => { c.L.see = !c.L.see; }, pick: (c, v) => c.say(v),
      begin: c => { const ids = c.A.map(a => a.p.id), m = Math.max(1, Math.round(ids.length / 4)), l = shuffle([...Array(m).fill('m'), 'd', 'o', ...Array(ids.length - m - 2).fill('c')]); c.set({ ph: 'cards', n: 1, ids, dead: [], ev: '', x: '', win: '', sec: seal(Object.fromEntries(ids.map((x, i) => [x, l[i]]))) }); },
      night: c => { if (['cards', 'dusk'].includes(c.R.ph)) c.set({ ph: 'night', n: c.R.n + 1 }); },
      morning: c => { const { R, A } = c; if (R.ph !== 'night') return; const ro = roles(R), on1 = alive(R), by = k => A.filter(a => on1.includes(a.p.id) && ro[a.p.id] === k), v = tally(by('m'), on1)[0]?.id, s = by('d')[0]?.v, dead = v && v !== s ? [...R.dead, v] : R.dead; finish(c, dead, { ph: 'day', n: R.n + 1, ev: !v ? 'none' : v === s ? 'save' : 'kill', x: v || '' }); },
      count: c => { const { R, A } = c; if (R.ph !== 'day') return; const on1 = alive(R), t = tally(A.filter(a => on1.includes(a.p.id)), on1), out = t[0] && (t[1]?.n || 0) < t[0].n ? t[0].id : ''; finish(c, out ? [...R.dead, out] : R.dead, { ph: 'dusk', n: R.n + 1, ev: out ? 'out' : 'tie', x: out, votes: t.map(x => ({ t: x.t, n: x.n, who: x.who, on: x.id === out })) }); } },
    tv: (R, A) => R.ph === 'lobby' ? lobbyTv(R, A, 5) : R.ph === 'end' ? finale(R) : R.ph === 'cards' ? '<p class="huge">كل واحد يشوف دوره على موبايله</p>' : R.ph === 'night' ? `<p class="digits">الليل نزل</p><p class="hint">كله يختار من موبايله في السر</p>` : R.ph === 'day' ? `<p class="mid">${news(R)}</p><p class="huge">مين المافيا؟</p><p class="hint">لسه في اللعبة: ${names(byId(alive(R)))}</p>` : `<p class="huge">${news(R)}</p>${bars(R.votes || [])}`,
  }); }

/* ===== أربعة في صف: كل لاعب من موبايله ===== */
{ const how = 'اتنين يلعبوا ضد بعض، كل واحد من موبايله، والباقي يتفرج. أول واحد يعمل ٤ جنب بعض يكسب نقطة.';
  const win = b => { const at = (r, c) => r >= 0 && r < 6 && c >= 0 && c < 7 ? b[r * 7 + c] : '0'; for (let r = 0; r < 6; r++) for (let c = 0; c < 7; c++) if (at(r, c) !== '0') for (const [y, x] of [[0, 1], [1, 0], [1, 1], [1, -1]]) { const l = [0, 1, 2, 3].map(i => [r + y * i, c + x * i]); if (l.every(([p, q]) => at(p, q) === at(r, c))) return l.map(([p, q]) => p * 7 + q); } return null; };
  const board = (R, tap) => { const w = win(R.b), who = w ? R.ids[+R.b[w[0]] - 1] : '', full = !R.b.includes('0'); return `<p class="mid">${w ? `${nameOf(who)} كسب!` : full ? 'تعادل!' : `دور ${nameOf(R.ids[R.tn - 1])}`}</p><div class="four">${[...R.b].map((v, i) => `<button ${tap && !w ? '' : 'disabled'} data-g="drop" data-v="${i % 7}" class="p${v}${w?.includes(i) ? ' w' : ''}" aria-label="عمود ${ar(i % 7 + 1)}"></button>`).join('')}</div><p class="hint"><span class="chip" style="--c:var(--sun)">${nameOf(R.ids[0])}</span> &nbsp; <span class="chip" style="--c:var(--teal)">${nameOf(R.ids[1])}</span></p>`; };
  ROOM('four', { meta: 'اتنين، كل واحد من موبايله',
    view(c) { const { R, me } = c; if (!R || R.ph === 'lobby') return lobby(c, 2, how); const turn = R.ids[R.tn - 1] === me; return `${board(R, turn)}${win(R.b) || !R.b.includes('0') ? btn('room', 'دور جديد', 'big') : `<p class="hint">${turn ? 'دورك: دوس على أي عمود.' : R.ids.includes(me) ? 'استنى دورك.' : 'بتتفرج.'}</p>${btn('room', 'إلغي اللعبة', 'line')}`}`; },
    do: { ...lobbyDo, begin: c => c.set({ ph: 'play', n: 1, ids: c.A.slice(0, 2).map(a => a.p.id), tn: 1, b: '0'.repeat(42) }),
      drop: (c, v) => { const { R } = c; if (R.ids[R.tn - 1] !== c.me || win(R.b)) return; for (let r = 5; r >= 0; r--) { const i = r * 7 + +v; if (R.b[i] === '0') { const b = R.b.slice(0, i) + R.tn + R.b.slice(i + 1); Snd.beep(R.tn === 1 ? 440 : 560, .08); c.set({ b, tn: 3 - R.tn }); if (win(b)) point('four', R.r, c.me); return; } } } },
    tv: (R, A) => R.ph === 'lobby' ? lobbyTv(R, A, 2) : board(R, 0),
  }); }

/* ===== واحد بيقدّم والباقي يخمّن: بدون كلام، ممنوع تقول، مين أنا ===== */
{ const over = R => R.ph === 'play' && Store.now() >= R.end;
  /* بدون كلام: كلمة واحدة في الدقيقة */
  const cats = Object.keys(G.charades), how = 'واحد ياخد الكلمة على موبايله ويمثّلها من غير كلام. الباقي يشوف الوقت على موبايله ويخمّن بصوته.';
  const ended = R => `<p class="hint">الكلمة كانت</p>${Q(unseal(R.sec).w)}<p class="mid">${R.win ? `${nameOf(R.win)} عرفها الأول، ومعاه النقطة!` : R.ph === 'got' ? 'مين عرفها الأول؟' : 'الوقت خلص'}</p>`;
  ROOM('charades', { meta: 'الكلمة عند اللي بيمثّل بس',
    view(c) {
      const { R, me } = c, mine = R?.host === me, pick = `<div class="row">${cats.map(k => `<button class="btn line" data-g="take" data-v="${esc(k)}">${esc(k)}</button>`).join('')}</div>`;
      if (!R) return `<p class="hint">${how}</p><p class="mid">أنا همثّل. نوع الكلمة؟</p>${pick}`;
      if (R.ph === 'got') return `${ended(R)}${R.win ? '' : mine ? pickFrom(coming().filter(p => p.id !== me).map(p => p.id)) : '<p class="hint">اللي مثّل يختار من موبايله.</p>'}${R.win || !mine ? `<p class="hint">أنا اللي همثّل بعده:</p>${pick}` : ''}`;
      if (over(R)) return `${ended(R)}<p class="hint">أنا اللي همثّل بعده:</p>${pick}`;
      if (R.ph === 'open') return mine ? `<p class="hint">${esc(R.cat)}، ليك انت بس</p>${Q(unseal(R.sec).w)}<div class="row">${btn('go', 'ابدأ الدقيقة', 'big')}${btn('swap', 'غيّرها', 'line')}</div>` : `<p class="mid">${nameOf(R.host)} هيمثّل: ${esc(R.cat)}</p><p class="hint">استعدوا.</p>${btn('drop', 'إلغي الدور', 'line')}`;
      return `${mine ? Q(unseal(R.sec).w) : `<p class="mid">خمّنوا! ${nameOf(R.host)} بيمثّل: ${esc(R.cat)}</p>`}${clockTag(R.end)}${mine ? btn('got', 'عرفوها!', 'big') : ''}`;
    },
    do: { take: (c, v) => c.open({ cat: v, sec: seal({ w: draw('ch-' + v, G.charades[v]) }), win: '', end: 0 }), swap: c => c.set({ sec: seal({ w: draw('ch-' + c.R.cat, G.charades[c.R.cat]) }) }), go: c => c.set({ ph: 'play', end: Store.now() + 60000 }),
      got: c => { if (!over(c.R)) c.set({ ph: 'got' }); }, pick: (c, v) => { point('charades', c.R.r, v); c.set({ win: v }); }, drop: c => c.set({ r: '' }) },
    tv: R => R.ph === 'got' || over(R) ? ended(R) : R.ph === 'open' ? `<p class="huge">${nameOf(R.host)} هيمثّل</p><p class="mid">${esc(R.cat)}</p>` : `<p class="mid">خمّنوا! ${nameOf(R.host)} بيمثّل: ${esc(R.cat)}</p>${clockTag(R.end)}`,
  });
  /* دقيقة وكلمات كتير: النقط لصاحب الدور */
  const DASH = (id, meta, how, key, card) => {
    const res = R => `<p class="hint">${nameOf(R.host)} خلّص الدقيقة</p><p class="digits sm">${ar(R.k || 0)}</p><p class="hint">${R.k ? 'واتحسبوا نقط لصاحب الدور.' : 'المرة الجاية أحسن.'}</p>`;
    ROOM(id, { meta,
      view(c) {
        const { R, me, L } = c, mine = R?.host === me; if (!R) return `<p class="hint">${how}</p>${btn('go', 'أنا اللي عليه الدور', 'big')}`;
        if (over(R)) return `${res(R)}${btn('go', 'أنا الدور الجاي', 'big')}`;
        if (!mine) return `<p class="mid">الدور على ${nameOf(R.host)}</p>${clockTag(R.end)}<p class="hint">عرفوا ${ar(R.k || 0)}</p>`;
        L.card ??= draw(key, G[key]); return `${clockTag(R.end)}<div class="qq">${card(L.card)}</div><div class="row">${btn('ok', `عرفوها (${ar(R.k || 0)})`, 'big')}${btn('no', 'فوّت', 'big line')}</div>`;
      },
      auto: c => { const { R, me, L } = c; if (R && over(R) && R.host === me && R.k && !L.done) { L.done = 1; if (!Store.get('scores', `l-${id}-${R.r}`).p) point(id, R.r, me, R.k); } },
      do: { go: c => { if (!c.R || over(c.R)) c.open({ ph: 'play', k: 0, end: Store.now() + 60000 }); }, ok: c => { if (over(c.R)) return; c.L.card = draw(key, G[key]); Snd.beep(820, .1); c.set({ k: (c.R.k || 0) + 1 }); }, no: c => { c.L.card = draw(key, G[key]); Snd.beep(240, .1); } },
      tv: R => over(R) ? res(R) : `<p class="mid">الدور على ${nameOf(R.host)}</p>${clockTag(R.end)}<p class="hint">عرفوا ${ar(R.k || 0)}</p>`,
    });
  };
  DASH('taboo', 'اشرح من غير الكلمات دي', 'الكلمة بتظهر على موبايلك انت بس. اشرحها من غير ما تقول الكلمات اللي تحتها، والباقي يخمّن. كل كلمة بنقطة ليك.', 'taboo', c => `<p class="huge q">${esc(c[0])}</p><ul class="ban">${c.slice(1).map(x => `<li>${esc(x)}</li>`).join('')}</ul>`);
  DASH('heads', 'الموبايل على راسك', 'حط موبايلك على راسك والشاشة ناحية الباقي. هما يوصفوا وانت تخمّن، وواحد منهم يدوس. كل شخصية بنقطة ليك.', 'heads', c => `<p class="huge">${esc(c)}</p>`); }

/* ===== عجلة الأسماء: بتلف عند الكل ===== */
{ const P = (a, r) => { a = (a - 90) * Math.PI / 180; return `${(100 + r * Math.cos(a)).toFixed(2)} ${(100 + r * Math.sin(a)).toFixed(2)}`; };
  const STEP = 360 / PEOPLE.length;
  const wheel = `<div class="wheel"><svg viewBox="0 0 200 200" role="img" aria-label="عجلة فيها كل الأسماء">${PEOPLE.map((f, i) => `<path d="M100 100L${P(i * STEP, 98)}A98 98 0 0 1 ${P(i * STEP + STEP, 98)}Z" fill="${f.c}" stroke="#33061a" stroke-width="2"/><text transform="rotate(${i * STEP + STEP / 2} 100 100) translate(105 46) rotate(-90)" text-anchor="middle" font-family="Rakkas" font-size="18" fill="${W}">${f.n}</text>`).join('')}<circle cx="100" cy="100" r="13" fill="#33061a"/></svg></div>`;
  const g = GAMES.find(x => x.id === 'wheel'), stop = R => 360 - (R.i * STEP + STEP / 2) + (R.j || 0);
  g.state = () => { const R = Store.get('meta', 'live-wheel'); return { R: R.r ? R : null, A: [] }; };
  g.live = 1; g.room = { tv: R => Store.now() - R.t < 4800 ? `<p class="huge">العجلة بتلف…</p>` : `<p class="hint">العجلة اختارت</p><p class="digits">${PEOPLE[R.i]?.n || ''}</p>` };
  g.mount = el => {
    let seen = Store.get('meta', 'live-wheel').r || '', rot = 0, t = 0;
    el.innerHTML = `${wheel}<p class="mid" aria-live="polite" id="wres">تختار مين يبدأ أو مين عليه الحكم</p>${btn('spin', 'لفّ', 'big')}`;
    const svg = el.querySelector('.wheel svg'), res = el.querySelector('#wres'), b = el.querySelector('#g-spin');
    el.refresh = () => { const R = Store.get('meta', 'live-wheel'); if (!R.r || R.r === seen || !PEOPLE[R.i]) return; seen = R.r; rot += 1800 + ((stop(R) - rot % 360) + 360) % 360; svg.style.transform = `rotate(${rot}deg)`; res.textContent = '…'; b.disabled = true; clearTimeout(t);
      t = setTimeout(() => { res.textContent = PEOPLE[R.i].n; b.disabled = false; Snd.beep(784, .15); setTimeout(() => Snd.beep(1047, .35), 150); }, calm() ? 60 : 4300); };
    on(el, { spin() { Store.put('meta', 'live-wheel', { r: Date.now().toString(36), i: rnd(PEOPLE.length), j: Math.round((Math.random() - .5) * 20) }); el.refresh(); } });
    return () => { clearTimeout(t); el.refresh = null; };
  };
  ROOMS.push(g); }

/* ===== تمبولا: السحب والكروت والتلفزيون على نفس الدور ===== */
const Tomb = {
  doc: () => Store.get('meta', 'tombola'), nums: () => Tomb.doc().nums || [],
  /* مين نادى: صف (1) أو الكارت كله (3) */
  claims: () => { const r = Tomb.doc().r; return r ? PEOPLE.flatMap(p => ['1', '3'].map(k => ({ p, k, d: Store.get('meta', `a-tomb${k}-${p.id}`) }))).filter(x => x.d.r === r).sort((a, b) => a.d.t - b.d.t) : []; },
  html: () => { const c = Tomb.claims(); return c.length ? `<ul class="claims">${c.map(x => `<li class="${x.k === '3' ? 'full' : ''}">${x.p.n}: ${x.k === '3' ? 'الكارت كله!' : 'صف كامل'}</li>`).join('')}</ul>` : ''; },
};
{ const g = GAMES.find(x => x.id === 'tombola'); g.pts = 0; g.live = 1; g.meta = 'السحب، موصول بالكروت';
  g.mount = el => {
    let sure = false; const N = Tomb.nums;
    const show = () => { const a = N(), last = a[a.length - 1];
      el.innerHTML = `${a.length ? `<div class="balls" aria-live="polite">${a.slice(-5).reverse().map(n => `<b>${ar(n)}</b>`).join('')}</div>` : '<p class="hint">كل واحد يفتح «كارت تمبولا» من موبايله، والأرقام بتوصله لوحدها. أول صف كامل بنقطتين، وأول كارت كامل بـ ٥.</p>'}${Tomb.html()}
        <div class="row">${btn('draw', a.length ? 'اسحب رقم' : 'اسحب أول رقم', 'big')}${a.length ? btn('reset', sure ? 'متأكد؟ دوس تاني' : 'دور جديد', 'line') : ''}</div>
        <div class="t90">${Array.from({ length: 90 }, (_, i) => `<span class="${a.includes(i + 1) ? 'on' : ''}${i + 1 === last ? ' last' : ''}">${ar(i + 1)}</span>`).join('')}</div><p class="hint">طلع ${ar(a.length)} من ٩٠</p>`; };
    on(el, {
      draw() { const a = N(), l = Array.from({ length: 90 }, (_, i) => i + 1).filter(n => !a.includes(n)); sure = false; if (!l.length) return; Snd.beep(520, .1); setTimeout(() => Snd.beep(780, .2), 110); Store.put('meta', 'tombola', { r: a.length ? Tomb.doc().r || 'x' : Date.now().toString(36), nums: [...a, l[rnd(l.length)]] }); show(); el.querySelector('#g-draw')?.focus(); },
      reset() { if (!sure) { sure = true; return show(); } sure = false; Store.put('meta', 'tombola', { nums: [], r: Date.now().toString(36) }); show(); },
    });
    let k = ''; el.refresh = () => { const n = JSON.stringify([N(), Tomb.claims().length]); if (n !== k) { k = n; show(); } }; show(); k = JSON.stringify([N(), Tomb.claims().length]);
    return () => { el.refresh = null; };
  };
  const c = GAMES.find(x => x.id === 'card'); c.live = 1; c.meta = 'كارتك، والأرقام بتوصله';
  c.mount = el => {
    const key = 'nye27-card'; let c = null, k = '';
    const make = () => {
      let rows; do rows = [0, 1, 2].map(() => shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8]).slice(0, 5)); while (new Set(rows.flat()).size < 9);
      const g = [0, 1, 2].map(() => Array(9).fill(0));
      for (let j = 0; j < 9; j++) { const at = [0, 1, 2].filter(r => rows[r].includes(j)), lo = j ? j * 10 : 1, hi = j === 8 ? 90 : j * 10 + 9, ns = shuffle(Array.from({ length: hi - lo + 1 }, (_, i) => lo + i)).slice(0, at.length).sort((a, b) => a - b); at.forEach((r, i) => { g[r][j] = ns[i]; }); }
      return { g, m: [], r: Tomb.doc().r || '' };
    };
    try { c = JSON.parse(localStorage.getItem(key)); } catch {} if (!c?.g) c = make();
    const save = () => { try { localStorage.setItem(key, JSON.stringify(c)); } catch {} };
    const show = () => {
      if (!myId()) return pickMe(el, () => { k = ''; bind(); show(); });
      const D = Tomb.doc(), N = Tomb.nums(); if ((D.r || '') !== c.r) { c.r = D.r || ''; c.m = []; save(); }
      const rows = c.g.filter(r => r.filter(Boolean).every(n => c.m.includes(n))).length, did = x => Store.get('meta', `a-tomb${x}-${myId()}`).r === D.r && D.r, all = Tomb.claims();
      const h = `${N.length ? `<div class="balls">${N.slice(-4).reverse().map(n => `<b>${ar(n)}</b>`).join('')}</div>` : '<p class="mid">مستنيين أول رقم</p>'}
        <div class="card">${c.g.map(r => r.map(n => n ? `<button data-g="hit" data-v="${n}" aria-pressed="${c.m.includes(n)}">${ar(n)}</button>` : '<span></span>').join('')).join('')}</div>
        ${rows === 3 && !did(3) ? btn('full', 'تمبولا! الكارت كله', 'big') : rows && !did(1) ? btn('row', 'نادي: صف كامل!', 'big') : `<p class="hint">${rows === 3 ? 'مبروك! الكارت كله خلص.' : 'دوس على الرقم لما يطلع.'}</p>`}${Tomb.html()}${c.m.length || !c.g ? '' : btn('new', 'كارت تاني', 'line')}`;
      if (h !== k) { k = h; el.innerHTML = h; }
    };
    const claim = x => { const r = Tomb.doc().r; Store.put('meta', `a-tomb${x}-${myId()}`, { r, v: 1 }); Snd.beep(784, .15); setTimeout(() => Snd.beep(1047, .3), 150); show(); };
    const bind = () => on(el, {
      hit(v) { v = +v; if (c.m.includes(v)) return; if (!Tomb.nums().includes(v)) return toast('الرقم ده لسه ما طلعش'); c.m = [...c.m, v]; Snd.beep(620, .06); save(); show(); },
      row: () => claim('1'), full: () => claim('3'), new() { c = make(); save(); show(); },
    });
    /* النقطة لأول واحد نادى بترتيب السيرفر */
    const L = {}, pay = () => { const r = Tomb.doc().r; for (const x of ['1', '3']) { const w = Tomb.claims().find(z => z.k === x); if (w?.p.id === myId() && !L['p' + r + x] && sureOf(L, r + x)) { L['p' + r + x] = 1; if (!Store.get('scores', `l-tomb-${r}-${x}`).p) point('tomb', r, myId(), x === '3' ? 5 : 2, '-' + x); } } };
    const t = setInterval(pay, 500);
    save(); bind(); el.refresh = show; show();
    return () => { clearInterval(t); el.refresh = null; };
  }; }

/* تقسيمة صفحة الألعاب */
const SETS = [
  ['quiz', 'أسئلة وسرعة', 'السؤال بيظهر عند الكل في نفس اللحظة، وكل واحد يجاوب من موبايله.', ['quiz', 'trivia', 'closest', 'bus', 'proverbs', 'emoji', 'ayat']],
  ['group', 'لعب جماعي', 'واحد يفتح اللعبة والباقي يدخل من موبايله.', ['tombola', 'card', 'mafia', 'spy', 'bomb', 'charades', 'taboo', 'heads', 'four']],
  ['fun', 'تصويت وأحكام', 'كله يصوّت من موبايله، والنتيجة عند الكل.', ['most', 'vote', 'either', 'lies', 'tell', 'wheel', 'santa']],
  ['solo', 'تحديات فردية', 'العبوا في أي وقت. صاحب أحسن رقم في كل تحدي ياخد ٣ نقط.', SOLOS.map(g => g.id)],
];
/* ===== اللعبة الحالية: مينا أو سارة يختاروها، والباقي يدخلها ===== */
const isGroup = id => id !== 'santa' && SETS.some(([k, , , ids]) => k !== 'solo' && ids.includes(id));
const nowGame = () => { const n = Store.get('meta', 'now'); return n.g && isGroup(n.g) && Store.now() - (n.t || 0) < 4 * 3600e3 ? n.g : ''; };
const allowed = id => !isGroup(id) || nowGame() === id || (id === 'card' && nowGame() === 'tombola');
const gameOf = id => GAMES.find(g => g.id === id);
/* شرح اللعبة من شاشتها الأولى */
const howOf = g => { if (g.how) return g.how; try { return (g.room.view({ R: null, A: [], L: {}, me: '' }).match(/<p class="hint">([\s\S]*?)<\/p>/) || [])[1] || ''; } catch { return ''; } };
/* الجولة الشغّالة في اللعبة الحالية، للتلفزيون */
function liveNow() {
  const age = d => (Store.now() - (d.t || 0)) / 60e3, g = gameOf(nowGame()); if (!g) return;
  if (g.id === 'tombola') { const t = Tomb.doc(); return t.nums?.length && age(t) < 6 ? { k: 'tombola', t: t.t, a: t.nums, g } : undefined; }
  if (LIVES.includes(g)) { const R = Store.get('meta', 'live-' + g.id); return R.r && R.q && age(R) < (R.ph === 'open' ? 8 : 3) ? { k: 'live', t: R.t, g, R } : undefined; }
  if (g.state) { const { R, A } = g.state(); return R && age(R) < (R.ph === 'lobby' ? 6 : ['spy', 'mafia', 'four', 'voice'].includes(g.id) ? 9 : 3) ? { k: 'room', t: R.t, g, R, A } : undefined; }
}
