/* ألعاب الأسئلة المشتركة والتحديات الفردية. باقي الألعاب الجماعية في rooms.js */

/* مين بيلعب: صاحب الحساب، أو اختيار على الجهاز في النسخة اللي من غير دخول */
let guest = ''; try { guest = localStorage.getItem('nye27-who') || ''; } catch {}
const myId = () => Store.me || guest;
function pickMe(el, then) {
  el.innerHTML = `<p class="mid">انت مين؟</p><div class="row">${PEOPLE.map(p => `<button class="btn line" data-g="me" data-v="${p.id}">${p.n}</button>`).join('')}</div>`;
  on(el, { me(v) { guest = v; try { localStorage.setItem('nye27-who', v); } catch {} then(); } });
}
const names = a => a.map(p => p.n).join('، ');
const dec = (n, d = 2) => ar(n.toFixed(d)).replace('.', '٫');

/* ===== ١. الكل من موبايله ===== */
const liveAnswers = (id, r) => PEOPLE.map(p => { const a = Store.get('meta', `a-${id}-${p.id}`); return { p, r: a.r, v: a.v, t: a.t || 0 }; }).filter(a => a.r === r && a.v != null).sort((a, b) => a.t - b.t);
const liveCount = A => A.length ? `جاوب ${ar(A.length)}: ${names(A.map(a => a.p))}` : 'لسه محدش جاوب';
/* البداية والكشف عند مينا بس: الزرار ما بيظهرش عند الباقي */
const HOST = ['room', 'begin', 'again', 'begin2', 'tovote', 'reveal', 'night', 'morning', 'count', 'start', 'next'];
function hostOnly(el, keys) {
  if (starter()) return; let cut = 0;
  for (const b of el.querySelectorAll('[data-g]')) if (keys.includes(b.dataset.g)) { b.remove(); cut = 1; }
  if (cut && !el.querySelector('.waitHost')) el.insertAdjacentHTML('beforeend', `<p class="hint waitHost">البداية من عند ${nameOf(STARTER)} لما الكل يجهز.</p>`);
}
function LIVE(o) {
  return { ...o, who: 'live', live: 1, pts: o.pts || 0, mount(el) {
    let key = null, was = {}, composing = false;
    const room = () => { const R = Store.get('meta', 'live-' + o.id); return fresh(R) ? R : {}; };
    const answers = r => liveAnswers(o.id, r);
    const submit = v => { const R = room(); if (R.r) Store.put('meta', `a-${o.id}-${myId()}`, { r: R.r, v }); };
    const open = q => { composing = false; Store.put('meta', 'live-' + o.id, { r: Date.now().toString(36), ph: 'open', q, host: myId() }); render(1); };
    const render = force => {
      if (!myId()) return pickMe(el, () => full(1));
      const R = room(), A = answers(R.r), mine = A.find(a => a.p.id === myId());
      if (composing && !force) return;
      /* حد قفل الجولة وانا لسه بكتب: ابعت اللي اتكتب */
      if (o.grab && R.r === was.r && was.ph === 'open' && R.ph === 'show' && !mine) { const v = o.grab(el, 1); if (v != null) { was = { r: R.r, ph: 'show' }; submit(v); return; } }
      const k = JSON.stringify([R.r, R.ph, !!mine, R.ph === 'show' ? A.map(a => [a.p.id, a.v]) : 0]);
      if (!force && k === key) { const c = el.querySelector('#cnt'); if (c) c.textContent = count(A); return; }
      key = k; was = { r: R.r, ph: R.ph };
      if (!R.r) el.innerHTML = `<p class="hint">${o.how}</p><p class="hint">كل واحد يفتح اللعبة دي من موبايله، وواحد بس يدوس ابدأ.</p>${btn('start', 'ابدأ', 'big')}`;
      else if (R.ph === 'open') el.innerHTML = `${o.ask(R.q, R)}${mine ? `<p class="mid">اتسجلت</p>` : o.skip?.(R, myId()) ? `<p class="mid">${o.skip(R, myId())}</p>` : o.input(R.q)}<p class="hint" id="cnt" aria-live="polite">${count(A)}</p>${btn('show', o.stop || 'اكشف', 'line')}`;
      else el.innerHTML = `${o.show(R.q, A, R)}<div class="row">${btn('start', o.next || 'اللي بعده', 'big')}</div>`;
      hostOnly(el, o.compose ? [] : o.id === 'bus' ? ['start'] : ['start', 'show']);
      if (force || R.ph === 'show') el.scrollTop = 0;
    };
    const count = liveCount;
    const bind = () => on(el, {
      start() { if (o.compose) { composing = true; el.innerHTML = o.compose(); el.scrollTop = 0; } else open(o.make()); },
      compose() { const q = o.read(el); if (q) open(q); },
      ans(v) { Snd.beep(620, .08); submit(v); },
      send() { const v = o.grab(el); if (v != null) { document.activeElement?.blur(); submit(v); } },
      /* الكسبان بيتسجل مرة واحدة مع الكشف، والكل بيعرض نفس الاسم اللي خد النقطة */
      show() { const R = room(); if (R.ph !== 'open') return; const w = [o.win?.(R.q, answers(R.r)) || []].flat().map(x => x.p.id); w.forEach(f => Store.put('scores', `l-${o.id}-${R.r}-${f}`, { f, p: 1, g: o.id, at: Date.now() })); Store.put('meta', 'live-' + o.id, { ph: 'show', w: { r: R.r, ids: w } }); },
    });
    const full = force => { render(force); if (myId()) bind(); };
    el.refresh = () => full(); full(1);
    return () => { el.refresh = null; };
  } };
}
const choices = (a, val = (x, i) => i) => `<div class="opts">${a.map((x, i) => `<button data-g="ans" data-v="${esc(val(x, i))}">${esc(x)}</button>`).join('')}</div>`;
const bars = rows => { const m = Math.max(1, ...rows.map(r => r.n)); return `<ul class="poll${rows.length > 6 ? ' cols' : ''}">${rows.map(r => `<li class="${r.on ? 'on' : ''}"><span>${esc(r.t)}</span><b>${ar(r.n)}</b><i style="width:${r.n / m * 100}%"></i>${r.who ? `<small>${esc(r.who)}</small>` : ''}</li>`).join('')}</ul>`; };
const Q = (t, small) => `<p class="huge q">${esc(t)}</p>${small ? `<p class="hint">${small}</p>` : ''}`;
/* مين خد النقطة: المتسجل مع الجولة، ولو موبايل بنسخة قديمة هو اللي كشف نحسبها من الردود */
const wonIds = (R, w) => R.w?.r === R.r ? R.w.ids : [w || []].flat().map(x => x.p.id);
/* تعادل كبير: العدد يكفي بدل سطر طويل من الأسامي */
const top1 = a => a.length > 4 ? `تعادل بين ${ar(a.length)}` : a.join(' و');
const won = (R, w) => wonIds(R, w).map(nameOf).join(' و');
const whoSaid = (A, v) => names(A.filter(a => String(a.v) === String(v)).map(a => a.p));

const LIVES = [
  LIVE({ id: 'quiz', n: 'سباق الأسئلة', meta: 'أول إجابة صح تكسب', c: '#ffcf3f', how: 'سؤال و٤ اختيارات. أول واحد يجاوب صح ياخد النقطة لوحدها.',
    svg: `<rect x="5" y="8" width="54" height="16" rx="5" fill="${W}"/><rect x="5" y="30" width="25" height="11" rx="4" fill="${W}"/><rect x="34" y="30" width="25" height="11" rx="4" fill="${I}"/><rect x="5" y="46" width="25" height="11" rx="4" fill="${W}"/><rect x="34" y="46" width="25" height="11" rx="4" fill="${W}"/>`,
    make() { const [q, ...a] = draw('quiz', G.quiz), o = shuffle(a); return { q, o, ok: o.indexOf(a[0]) }; }, ask: q => Q(q.q), input: q => choices(q.o),
    win: (q, A) => A.find(a => +a.v === q.ok),
    show(q, A, R) { const w = won(R, this.win(q, A)); return `${Q(q.q)}<p class="mid">${w ? `${w} الأسرع، ومعاه النقطة!` : 'محدش جابها'}</p>${bars(q.o.map((t, i) => ({ t, n: A.filter(a => +a.v === i).length, on: i === q.ok, who: whoSaid(A, i) })))}`; } }),

  LIVE({ id: 'closest', n: 'أقرب رقم', meta: 'خمّن الرقم', c: '#35c9b5', how: 'سؤال إجابته رقم. ابعت تخمينك قبل الكشف: الأقرب ياخد النقطة، ولو اتنين زي بعض فالأسرع.',
    svg: `<circle cx="32" cy="32" r="27" fill="${W}"/><circle cx="32" cy="32" r="17" fill="${I}"/><circle cx="32" cy="32" r="8" fill="${W}"/><path d="M32 32L56 8" stroke="#ffcf3f" stroke-width="5" stroke-linecap="round"/>`,
    make() { const [q, n] = draw('closest', G.closest); return { q, n }; }, ask: q => Q(q.q),
    input: () => `<div class="row"><input id="num" type="number" inputmode="numeric" aria-label="تخمينك" class="bigin">${btn('send', 'ابعت')}</div>`,
    grab(el, late) { const s = el.querySelector('#num')?.value; if (late) return null; if (!s || !Number.isFinite(+s)) { toast('اكتب رقم'); return null; } return +s; },
    win: (q, A) => [...A].sort((a, b) => Math.abs(a.v - q.n) - Math.abs(b.v - q.n) || a.t - b.t)[0],
    show(q, A, R) { const w = won(R, this.win(q, A)), s = [...A].sort((a, b) => Math.abs(a.v - q.n) - Math.abs(b.v - q.n) || a.t - b.t); return `${Q(q.q)}<p class="digits sm">${ar(q.n)}</p>${w ? `<p class="mid">${w} الأقرب، ومعاه النقطة!</p>` : ''}<ul class="pairs${s.length > 6 ? ' cols' : ''}">${s.map(a => `<li><b>${a.p.n}</b> قال ${ar(a.v)}</li>`).join('')}</ul>`; } }),

  LIVE({ id: 'bus', n: 'أتوبيس كومبليه', meta: 'حرف و٥ خانات', pts: 1, c: '#ff8a65', stop: 'أتوبيس كومبليه! وقّف الكل', next: 'حرف جديد', how: 'حرف واحد، واكتب بيه اسم وحيوان ونبات وجماد وبلد. اللي يخلّص الأول يدوس «وقّف الكل» والباقي يقف مكانه.',
    svg: `<rect x="4" y="14" width="56" height="34" rx="8" fill="${W}"/><rect x="10" y="20" width="12" height="11" rx="2" fill="${I}"/><rect x="26" y="20" width="12" height="11" rx="2" fill="${I}"/><rect x="42" y="20" width="12" height="11" rx="2" fill="${I}"/><circle cx="18" cy="49" r="7" fill="${W}"/><circle cx="46" cy="49" r="7" fill="${W}"/><circle cx="18" cy="49" r="3" fill="${I}"/><circle cx="46" cy="49" r="3" fill="${I}"/>`,
    make: () => ({ l: draw('letters', [...'ابتجحخدرزسشصعفقكلمنهوي']) }), ask: q => `<p class="digits sm">${q.l}</p>`,
    input: () => `<div class="bus">${G.bus.map((n, i) => `<label>${n}<input id="b${i}" maxlength="24" autocomplete="off"></label>`).join('')}</div>${btn('send', 'سلّم ورقتي')}`,
    grab(el, late) { const i = [...el.querySelectorAll('.bus input')], v = i.map(x => x.value.trim()); if (!i.length) return null; if (!late && !v.some(Boolean)) { toast('اكتب حاجة الأول'); return null; } return v; },
    show: (q, A) => `<p class="mid">حرف ${q.l}</p><p class="hint">${planner() ? 'راجعوا سوا، ودوس من تحت على كل واحد ليه نقطة.' : `راجعوا سوا، و${planners()} يسجّلوا النقط.`}</p><ul class="pairs wide">${G.bus.map((n, i) => `<li><b>${n}</b><br>${A.map(a => a.v?.[i] ? `${a.p.n}: ${esc(a.v[i])}` : '').filter(Boolean).join('، ') || 'محدش'}</li>`).join('')}</ul>` }),

  LIVE({ id: 'lies', n: 'كدبتين وحقيقة', meta: 'مين هيكشفك؟', pts: 1, c: '#ffb3c7', next: 'اللي عليه الدور يكتب', how: 'اكتب ٣ حاجات عن نفسك: اتنين كدب وواحدة حقيقة. الباقي يخمّنوا الحقيقة من موبايلاتهم.',
    svg: `<path d="M6 10h52v12H6zM6 27h52v12H6z" fill="${W}"/><path d="M6 44h52v12H6z" fill="${I}"/><path d="M14 50l4 4 8-8" stroke="${W}" stroke-width="4" fill="none" stroke-linecap="round"/>`,
    compose: () => `<p class="hint">علّم على الحقيقة. الباقي كدب.</p><div class="bus">${[0, 1, 2].map(i => `<label class="tr"><input type="radio" name="tr" value="${i}" aria-label="دي الحقيقة" ${i ? '' : 'checked'}><input id="l${i}" maxlength="90" autocomplete="off" aria-label="جملة ${ar(i + 1)}"></label>`).join('')}</div>${btn('compose', 'ابعتها للكل', 'big')}`,
    read(el) { const s = [0, 1, 2].map(i => el.querySelector('#l' + i).value.trim()); if (s.some(x => !x)) { toast('اكتب التلات جمل'); return null; } return { s, ok: +el.querySelector('[name=tr]:checked').value }; },
    skip: (R, me) => R.host === me ? 'مستنيين الباقي يخمّنوا' : '', ask: (q, R) => `<p class="mid">أنهي حاجة حقيقة عن ${esc(nameOf(R.host))}؟</p>${R.host === myId() ? `<ul class="pairs">${q.s.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}`, input: q => choices(q.s),
    show: (q, A, R) => `<p class="mid">الحقيقة عن ${esc(nameOf(R.host))}</p>${bars(q.s.map((t, i) => ({ t, n: A.filter(a => +a.v === i).length, on: i === q.ok, who: whoSaid(A, i) })))}` }),

  LIVE({ id: 'vote', n: 'تصويت سرّي', meta: 'مين فينا…؟', c: '#9ad7ff', how: 'سؤال عن الموجودين، وكل واحد يصوّت في السر من موبايله. النتيجة بتظهر من غير ما حد يعرف مين صوّت لمين.',
    svg: `<path d="M8 26h48v32H8z" fill="${W}"/><path d="M20 26h24v5H20z" fill="${I}"/><path d="M22 6h20v22H22z" fill="${I}"/><path d="M27 15l4 4 7-8" stroke="${W}" stroke-width="4" fill="none" stroke-linecap="round"/>`,
    make: () => ({ q: draw('vote', G.vote) }), ask: q => Q(q.q), input: () => choices(PEOPLE.map(p => p.n), (x, i) => PEOPLE[i].id).replace('opts', 'opts three'),
    show: (q, A) => { const r = PEOPLE.map(p => ({ t: p.n, n: A.filter(a => a.v === p.id).length })).filter(x => x.n).sort((a, b) => b.n - a.n); return `${Q(q.q)}${r.length ? `<p class="mid">${esc(top1(r.filter(x => x.n === r[0].n).map(x => x.t)))}</p>${bars(r.map(x => ({ ...x, on: x.n === r[0].n })))}` : '<p class="hint">محدش صوّت</p>'}`; } }),

  LIVE({ id: 'either', n: 'تختار إيه؟', meta: 'الأغلبية تكسب', c: '#fff1e4', how: 'اختيارين، وكل واحد يختار من موبايله. اللي مع الأقلية عليهم حكم من «احكي ولا نفّذ».',
    svg: `<path d="M5 10h25v44H5z" fill="${W}"/><path d="M34 10h25v44H34z" fill="#c22a45"/><circle cx="32" cy="32" r="11" fill="${I}"/><path d="M28 29a4 4 0 1 1 6 3.500c-1.500 1-2 1.500-2 3" stroke="${W}" stroke-width="2.800" fill="none" stroke-linecap="round"/><circle cx="32" cy="39.500" r="1.800" fill="${W}"/>`,
    make: () => ({ o: draw('either', G.either) }), ask: () => '<p class="mid">تختار إيه؟</p>', input: q => choices(q.o),
    show: (q, A) => { const n = [0, 1].map(i => A.filter(a => +a.v === i).length), few = n[0] === n[1] ? -1 : n[0] < n[1] ? 0 : 1; return `${bars(q.o.map((t, i) => ({ t, n: n[i], on: few >= 0 && i !== few, who: whoSaid(A, i) })))}<p class="mid">${few < 0 ? 'تعادل!' : n[few] ? `الحكم على ${whoSaid(A, few)}` : 'كلكم زي بعض!'}</p>`; } }),
];

/* ===== ٢. تحديات فردية: كل واحد وأحسن رقم ليه ===== */
const SOLOS = [];
const tops = g => PEOPLE.map(p => { const d = Store.get('meta', `top-${g.id}-${p.id}`); return { p, v: d.v, t: d.t || 0 }; }).filter(x => x.v != null).sort((a, b) => (g.min ? a.v - b.v : b.v - a.v) || a.t - b.t);
const leadPoints = f => SOLOS.reduce((n, g) => n + (tops(g)[0]?.p.id === f ? 3 : 0), 0);
function SOLO(o) {
  const g = { ...o, who: 'solo', pts: 0, mount(el) {
    let stop = null, playing = false, bt = 0;
    const board = () => { const t = tops(g); return t.length ? `<ol class="top">${t.map(x => `<li class="${x.p.id === myId() ? 'me' : ''}"><span>${x.p.n}</span><b>${o.fmt(x.v)}</b></li>`).join('')}</ol>` : '<p class="hint">لسه محدش لعب. حط أول رقم.</p>'; };
    const home = () => { if (!myId()) return pickMe(el, home); playing = false; el.innerHTML = `<p class="hint">${o.how}</p>${btn('go', 'ابدأ', 'big')}${board()}<p class="hint">صاحب أحسن رقم لحد آخر السهرة ياخد ٣ نقط.</p>`; bind(); };
    const done = v => {
      stop?.(); stop = null; playing = false; el.onclick = null;
      const id = `top-${g.id}-${myId()}`, old = Store.get('meta', id).v, best = v != null && (old == null || (g.min ? v < old : v > old));
      if (best) { Store.put('meta', id, { v }); Snd.beep(784, .12); setTimeout(() => Snd.beep(1047, .3), 130); } else Snd.beep(300, .3, 'square', .12);
      el.innerHTML = `<p class="hint">${v == null ? 'ما اتحسبتش' : best ? 'أحسن رقم ليك!' : `أحسن رقم ليك ${o.fmt(old)}`}</p><p class="digits sm">${v == null ? '؟' : o.fmt(v)}</p>${btn('go', 'العب تاني', 'big')}${board()}`;
      bt = setTimeout(bind, 450);
    };
    const bind = () => on(el, { go() { playing = true; el.onclick = null; el.innerHTML = ''; stop = o.play(el, done) || null; } });
    el.refresh = () => { if (!playing) { const b = el.querySelector('.top'); if (b) b.outerHTML = board(); } };
    home();
    return () => { stop?.(); clearTimeout(bt); el.refresh = null; };
  } };
  SOLOS.push(g); return g;
}
const pad = (el, html, down) => { el.innerHTML = `<button class="pad">${html}</button>`; const p = el.firstChild; p.onpointerdown = e => { e.preventDefault(); Snd.wake(); down(p); }; p.onkeydown = e => { if (!e.repeat && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); down(p); } }; p.focus(); return p; };
const COLS5 = [['أصفر', '#ffcf3f'], ['أحمر', '#ff4d5e'], ['أزرق', '#5db4ff'], ['أخضر', '#45d483'], ['أبيض', '#fff1e4']];

/* سباق ٣٠ ثانية: سؤال ورا سؤال */
const rush = make => (el, done) => {
  let n = 0, cur;
  el.innerHTML = '<p class="hint"><span id="sec"></span> ثانية، النقط <b id="pts">٠</b></p><div id="qq" class="qq"></div>';
  const next = () => { cur = make(); el.querySelector('#qq').innerHTML = `${cur.h}<div class="opts">${cur.o.map((x, i) => `<button data-g="a" data-v="${i}">${x}</button>`).join('')}</div>`; };
  on(el, { a(v) { const ok = +v === cur.ok; n = Math.max(0, n + (ok ? 1 : -1)); Snd.beep(ok ? 820 : 200, .07, ok ? 'triangle' : 'square', .12); el.querySelector('#pts').textContent = ar(n); next(); } });
  next();
  return timer(30, s => { const e = el.querySelector('#sec'); if (e) e.textContent = ar(s); }, () => done(n));
};

const SOLO_GAMES = [
  SOLO({ id: 'react', n: 'أسرع إيد', meta: 'سرعة رد الفعل', c: '#35c9b5', min: 1, fmt: v => `${ar(v)} مللي`, how: 'استنى الشاشة تنوّر ودوس فورًا. ٥ محاولات ونحسب المتوسط، والرقم بالمللي ثانية.',
    svg: `<path d="M36 4L12 36h16l-6 24 28-34H33z" fill="${W}"/>`,
    play(el, done) {
      const a = []; let t = 0, at = 0;
      const p = pad(el, 'استنى…', () => { if (at) { a.push(performance.now() - at); at = 0; p.className = 'pad'; if (a.length === 5) return done(Math.round(a.reduce((x, y) => x + y) / 5)); p.textContent = `${ar(Math.round(a[a.length - 1]))} مللي. استنى…`; arm(); } else { clearTimeout(t); p.textContent = 'بدري! استنى…'; arm(); } });
      const arm = () => { t = setTimeout(() => requestAnimationFrame(() => { p.className = 'pad hot'; p.textContent = 'دوس!'; at = performance.now(); }), 1200 + rnd(2400)); };
      arm(); return () => clearTimeout(t);
    } }),
  SOLO({ id: 'taps', n: 'دوس دوس', meta: '١٠ ثواني دوس', c: '#ff8a65', fmt: v => `${ar(v)} دوسة`, how: 'دوس على الشاشة أكتر عدد تقدر عليه في ١٠ ثواني. العدّاد يبدأ من أول دوسة.',
    svg: `<circle cx="32" cy="40" r="19" fill="${W}"/><circle cx="32" cy="40" r="9" fill="${I}"/><path d="M32 4v10M10 12l7 8M54 12l-7 8" stroke="${W}" stroke-width="5" stroke-linecap="round"/>`,
    play(el, done) { let n = 0, stop = null; const p = pad(el, 'دوس!', () => { if (!stop) stop = timer(10, s => { p.dataset.s = ar(s); }, () => done(n)); n++; p.textContent = ar(n); p.classList.toggle('hot', n % 2); }); return () => stop?.(); } }),
  SOLO({ id: 'stop10', n: 'وقّفها على ١٠', meta: 'إحساسك بالوقت', c: '#ffcf3f', min: 1, fmt: v => `فرق ${dec(v / 100)} ث`, how: 'الساعة هتختفي بعد ٣ ثواني. دوس لما تحس إنها وصلت ١٠ بالظبط.',
    svg: `<circle cx="32" cy="36" r="24" fill="${W}"/><circle cx="32" cy="36" r="16" fill="${I}"/><path d="M32 36V26M32 36l7 5" stroke="${W}" stroke-width="4" stroke-linecap="round"/><path d="M26 4h12v7H26z" fill="${W}"/>`,
    play(el, done) { const t0 = performance.now(); let end = false; const p = pad(el, '٠٫٠٠', () => { const s = (performance.now() - t0) / 1000; if (end || s < 3) return; end = true; clearInterval(id); p.textContent = dec(s); setTimeout(() => done(Math.round(Math.abs(s - 10) * 100)), 1100); }); const id = setInterval(() => { const s = (performance.now() - t0) / 1000; p.textContent = s < 3 ? dec(s) : 'دوس لما توصل ١٠'; if (s > 25) { clearInterval(id); end = true; done(null); } }, 50); return () => { end = true; clearInterval(id); }; } }),
  SOLO({ id: 'memory', n: 'الذاكرة', meta: '٨ أزواج أكل مصري', c: '#ffb3c7', min: 1, fmt: v => `${ar(v)} ث`, how: '١٦ كارت فيهم ٨ أكلات، كل أكلة مرتين. اقلب كارتين كارتين ولاقي الأزواج في أقل وقت.',
    svg: `<rect x="5" y="6" width="25" height="24" rx="4" fill="${W}"/><rect x="34" y="6" width="25" height="24" rx="4" fill="${I}"/><rect x="5" y="34" width="25" height="24" rx="4" fill="${I}"/><rect x="34" y="34" width="25" height="24" rx="4" fill="${W}"/><circle cx="46.500" cy="18" r="6" fill="#c22a45"/><circle cx="17.500" cy="46" r="6" fill="#c22a45"/>`,
    play(el, done) {
      const c = shuffle([...G.food.slice(0, 8), ...G.food.slice(0, 8)]), up = [], ok = new Set(), t0 = Date.now(); let t = 0;
      el.innerHTML = `<div class="mem">${c.map((_, i) => `<button data-g="f" data-v="${i}" aria-label="كارت ${ar(i + 1)}"></button>`).join('')}</div>`; const b = [...el.querySelectorAll('.mem button')];
      const paint = () => b.forEach((x, i) => { const s = up.includes(i) || ok.has(i); x.textContent = s ? c[i] : ''; x.className = ok.has(i) ? 'ok' : s ? 'up' : ''; });
      on(el, { f(v) { v = +v; if (ok.has(v) || up.includes(v)) return; if (up.length === 2) { clearTimeout(t); up.length = 0; } up.push(v); if (up.length === 2) { if (c[up[0]] === c[up[1]]) { up.forEach(i => ok.add(i)); up.length = 0; Snd.beep(700, .1); } else t = setTimeout(() => { up.length = 0; paint(); }, 750); } paint(); if (ok.size === 16) { const s = Math.round((Date.now() - t0) / 1000); t = setTimeout(() => done(s), 500); } } });
      paint(); return () => clearTimeout(t);
    } }),
  SOLO({ id: 'simon', n: 'كرّر النغمة', meta: 'ألوان ونغمات', c: '#9ad7ff', fmt: v => `${ar(v)} نغمة`, how: 'اتفرج على الألوان وهي بتنوّر واسمع النغمة، وبعدين كرّرها بنفس الترتيب. كل مرة بتطول واحدة.',
    svg: `<path d="M30 6A26 26 0 0 0 6 30h16a10 10 0 0 1 8-8z" fill="${W}"/><path d="M34 6a26 26 0 0 1 24 24H42a10 10 0 0 0-8-8z" fill="#c22a45"/><path d="M30 58A26 26 0 0 1 6 34h16a10 10 0 0 0 8 8z" fill="${I}"/><path d="M34 58a26 26 0 0 0 24-24H42a10 10 0 0 1-8 8z" fill="#0f6e63"/>`,
    play(el, done) {
      const seq = [], F = [392, 494, 587, 784]; let at = -1, T = [];
      el.innerHTML = `<p class="hint" id="sm" aria-live="polite">اتفرج</p><div class="simon">${[0, 1, 2, 3].map(i => `<button data-g="p" data-v="${i}" style="--c:${COLS5[i][1]}" aria-label="${COLS5[i][0]}"></button>`).join('')}</div>`; const b = [...el.querySelectorAll('.simon button')], msg = el.querySelector('#sm');
      const lit = i => { b[i].classList.add('on'); Snd.beep(F[i], .28); T.push(setTimeout(() => b[i].classList.remove('on'), 260)); };
      const turn = () => { at = -1; seq.push(rnd(4)); msg.textContent = 'اتفرج'; seq.forEach((s, i) => T.push(setTimeout(() => lit(s), 600 + i * 480))); T.push(setTimeout(() => { at = 0; msg.textContent = 'دورك'; }, 600 + seq.length * 480)); };
      on(el, { p(v) { if (at < 0) return; v = +v; lit(v); if (v !== seq[at]) { at = -1; T.push(setTimeout(() => done(seq.length - 1), 500)); return; } if (++at === seq.length) turn(); } });
      turn(); return () => T.forEach(clearTimeout);
    } }),
  SOLO({ id: 'math', n: 'حسبة سريعة', meta: '٣٠ ثانية حساب', c: '#fff1e4', fmt: v => `${ar(v)} صح`, how: 'أكتر عدد إجابات صح في ٣٠ ثانية. الغلطة بتنقّص واحدة.',
    svg: `<rect x="10" y="5" width="44" height="54" rx="6" fill="${W}"/><rect x="16" y="11" width="32" height="12" rx="2" fill="${I}"/>${[0, 1, 2].map(r => [0, 1, 2].map(c => `<rect x="${16 + c * 12}" y="${28 + r * 9.500}" width="8" height="6.500" rx="1.500" fill="#ff8a65"/>`).join('')).join('')}`,
    play: rush(() => { const k = rnd(3); let a, b, r, s; if (k === 0) { a = 12 + rnd(60); b = 7 + rnd(40); r = a + b; s = '+'; } else if (k === 1) { a = 30 + rnd(60); b = 6 + rnd(24); r = a - b; s = '−'; } else { a = 3 + rnd(9); b = 3 + rnd(9); r = a * b; s = '×'; } const o = new Set([r]); while (o.size < 4) { const x = r + [-10, -3, -2, -1, 1, 2, 3, 10][rnd(8)]; if (x > 0) o.add(x); } const l = shuffle([...o]); return { h: `<p class="huge q" dir="ltr">${ar(a)} ${s} ${ar(b)}</p>`, o: l.map(ar), ok: l.indexOf(r) }; }) }),
  SOLO({ id: 'stroop', n: 'لون ولا كلمة؟', meta: '٣٠ ثانية تركيز', c: '#ffcf3f', fmt: v => `${ar(v)} صح`, how: 'الكلمة مكتوبة بلون غير معناها. اختار لون الكتابة نفسه، مش الكلمة.',
    svg: `<path d="M4 40c0-20 14-34 30-34 15 0 26 9 26 21 0 10-9 13-16 12-6-1-8 3-6 8 2 6-1 11-9 11C14 58 4 52 4 40z" fill="${W}"/><circle cx="20" cy="26" r="5" fill="#ff8a65"/><circle cx="34" cy="18" r="5" fill="#ffb3c7"/><circle cx="48" cy="26" r="5" fill="#35c9b5"/><circle cx="17" cy="42" r="5" fill="${I}"/>`,
    play: rush(() => { const i = rnd(5); let w; do w = rnd(5); while (w === i); const l = shuffle([0, 1, 2, 3, 4].filter(x => x !== i && x !== w)).slice(0, 2).concat(i, w), o = shuffle(l); return { h: `<p class="huge q" style="color:${COLS5[i][1]}">${COLS5[w][0]}</p>`, o: o.map(x => COLS5[x][0]), ok: o.indexOf(i) }; }) }),
  SOLO({ id: 'merge', n: '٢٠٤٨', meta: 'اجمع المربعات', c: '#ff8a65', fmt: v => `${ar(v)} نقطة`, how: 'اسحب في أي اتجاه، والرقمين اللي زي بعض بيتجمعوا. لما تزهق دوس «كفاية» والنقط تتسجل.',
    svg: `<rect x="5" y="5" width="54" height="54" rx="7" fill="${W}"/><rect x="11" y="11" width="19" height="19" rx="3" fill="#ffcf3f"/><rect x="34" y="11" width="19" height="19" rx="3" fill="${I}"/><rect x="11" y="34" width="19" height="19" rx="3" fill="${I}"/><rect x="34" y="34" width="19" height="19" rx="3" fill="#c22a45"/>`,
    play(el, done) {
      let b = Array(16).fill(0), n = 0, x0 = null, y0, over = false;
      el.innerHTML = `<p class="hint">النقط <b id="pts">٠</b></p><div class="g48" tabindex="0" aria-label="لوحة ٢٠٤٨، استخدم الأسهم"></div>${btn('end', 'كفاية', 'line')}`; const box = el.querySelector('.g48');
      const add = () => { const e = b.flatMap((v, i) => v ? [] : [i]); if (e.length) b[e[rnd(e.length)]] = Math.random() < .9 ? 2 : 4; };
      const paint = () => { box.innerHTML = b.map(v => `<span data-n="${Math.min(v, 2048)}">${v ? ar(v) : ''}</span>`).join(''); el.querySelector('#pts').textContent = ar(n); };
      const line = (d, i) => [0, 1, 2, 3].map(j => d === 'l' ? i * 4 + j : d === 'r' ? i * 4 + 3 - j : d === 'u' ? j * 4 + i : (3 - j) * 4 + i);
      const slide = (a, d) => { const o = [...a]; let g = 0; for (let i = 0; i < 4; i++) { const L = line(d, i), v = L.map(k => a[k]).filter(Boolean), r = []; for (let j = 0; j < v.length; j++) if (v[j] === v[j + 1]) { r.push(v[j] * 2); g += v[j] * 2; j++; } else r.push(v[j]); L.forEach((k, j) => { o[k] = r[j] || 0; }); } return { o, g, moved: o.some((v, i) => v !== a[i]) }; };
      const move = d => { if (over) return; const s = slide(b, d); if (!s.moved) return; b = s.o; n += s.g; if (s.g) Snd.beep(420 + Math.min(600, s.g), .07); add(); paint(); if (!['l', 'r', 'u', 'd'].some(k => slide(b, k).moved)) { over = true; setTimeout(() => done(n), 900); } };
      box.onpointerdown = e => { x0 = e.clientX; y0 = e.clientY; try { box.setPointerCapture(e.pointerId); } catch {} };
      box.onpointerup = e => { if (x0 == null) return; const dx = e.clientX - x0, dy = e.clientY - y0; x0 = null; if (Math.max(Math.abs(dx), Math.abs(dy)) < 22) return; move(Math.abs(dx) > Math.abs(dy) ? dx > 0 ? 'r' : 'l' : dy > 0 ? 'd' : 'u'); };
      box.onkeydown = e => { const d = { ArrowLeft: 'l', ArrowRight: 'r', ArrowUp: 'u', ArrowDown: 'd' }[e.key]; if (d) { e.preventDefault(); move(d); } };
      on(el, { end: () => done(n || null) }); add(); add(); paint(); box.focus(); return () => { over = true; };
    } }),
];

/* ===== ٣. ألعاب الغرف: الاسم والرسمة هنا، واللعب نفسه في rooms.js ===== */
const PASS = [
  { id: 'spy', n: 'الجاسوس', who: 'pass', meta: 'مكان سرّي وجاسوس', pts: 1, c: '#ffb3c7',
    svg: `<path d="M10 26h44l-7-18H17z" fill="${W}"/><rect x="3" y="25" width="58" height="7" rx="3" fill="${W}"/><circle cx="21" cy="43" r="9" fill="none" stroke="${W}" stroke-width="5"/><circle cx="43" cy="43" r="9" fill="none" stroke="${W}" stroke-width="5"/><path d="M30 43h4" stroke="${W}" stroke-width="4"/>` },
  { id: 'mafia', n: 'مافيا', who: 'pass', meta: 'توزيع أدوار وراوي', pts: 1, c: '#9ad7ff',
    svg: `<path d="M14 24h36l-5-17H19z" fill="${W}"/><rect x="4" y="23" width="56" height="7" rx="3" fill="${W}"/><path d="M16 34h32v10c0 9-8 16-16 16s-16-7-16-16z" fill="${I}"/><path d="M20 40h9M35 40h9" stroke="${W}" stroke-width="4" stroke-linecap="round"/><path d="M25 51c4-3 10-3 14 0" stroke="${W}" stroke-width="3.500" fill="none" stroke-linecap="round"/>` },
  { id: 'taboo', n: 'ممنوع تقول', who: 'pass', meta: 'اشرح من غير الكلمات دي', pts: 1, c: '#ff8a65',
    svg: `<circle cx="32" cy="32" r="26" fill="${I}"/><circle cx="32" cy="32" r="24" fill="none" stroke="${W}" stroke-width="7"/><path d="M16 16l32 32" stroke="${W}" stroke-width="7"/>` },
  { id: 'heads', n: 'مين أنا؟', who: 'pass', meta: 'الموبايل على راسك', pts: 1, c: '#35c9b5',
    svg: `<circle cx="32" cy="42" r="17" fill="${W}"/><rect x="12" y="8" width="40" height="20" rx="4" fill="${I}"/><path d="M27 15a5 5 0 1 1 7 4.500c-1.500 1-2 1.500-2 3" stroke="${W}" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="26" cy="42" r="2.500" fill="${I}"/><circle cx="38" cy="42" r="2.500" fill="${I}"/>` },
  { id: 'emoji', n: 'فيلم إيه ده؟', who: 'pass', meta: 'أفلام بالإيموجي', pts: 1, c: '#ffcf3f',
    svg: `<path d="M6 24h52v34H6z" fill="${W}"/><path d="M6 12l50-8 2 9-50 9z" fill="${W}"/><path d="M16 10l6 9M30 8l6 9M44 6l6 9" stroke="${I}" stroke-width="4"/><path d="M27 33v16l14-8z" fill="${I}"/>` },
  { id: 'four', n: 'أربعة في صف', who: 'pass', meta: 'اتنين على موبايل', pts: 1, c: '#9ad7ff',
    svg: `<rect x="4" y="8" width="56" height="48" rx="7" fill="${W}"/>${[0, 1, 2].map(r => [0, 1, 2, 3].map(c => `<circle cx="${13 + c * 12.700}" cy="${18 + r * 14}" r="5" fill="${r + c === 3 || (r === 2 && c === 0) ? '#ffcf3f' : (r === 2 ? '#ff8a65' : '#83294a')}"/>`).join('')).join('')}` },
  { id: 'ayat', n: 'اعرف الآية', who: 'pass', meta: 'آيات بالإيموجي', c: '#fff1e4',
    svg: `<path d="M32 14C24 8 14 7 5 9v43c9-2 19-1 27 5z" fill="${W}"/><path d="M32 14c8-6 18-7 27-5v43c-9-2-19-1-27 5z" fill="#c22a45"/><path d="M45 20v18M39 26h12" stroke="${I}" stroke-width="4" stroke-linecap="round"/><circle cx="18" cy="30" r="8" fill="#ffcf3f"/><circle cx="15.500" cy="28.500" r="1.300" fill="${W}"/><circle cx="20.500" cy="28.500" r="1.300" fill="${W}"/><path d="M14.500 32.500c2 2.500 5 2.500 7 0" stroke="${W}" stroke-width="1.600" fill="none" stroke-linecap="round"/>` },
];
GAMES.push(...LIVES, ...SOLO_GAMES, ...PASS);
