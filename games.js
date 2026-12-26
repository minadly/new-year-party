/* الصوت والألعاب. كل لعبة ليها mount(el) بترسم نفسها جوه المسرح وبترجّع دالة تنضيف. */

const ar = s => String(s).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const rnd = n => Math.floor(Math.random() * n);
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/* كوتشينة: ما بتكررش الكارت لحد ما الكل يخلص */
const decks = {};
const draw = (key, all) => { if (!decks[key]?.length) decks[key] = shuffle(all); return decks[key].pop(); };

/* ===== صوت ===== */
const Snd = {
  ctx: null, song: null,
  wake() {
    try { this.ctx ??= new (window.AudioContext || window.webkitAudioContext)(); if (this.ctx.state === 'suspended') this.ctx.resume(); } catch { this.ctx = null; }
    return this.ctx;
  },
  tone(f, at, len, type = 'triangle', vol = .2, out) {
    const c = this.ctx; if (!c) return;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.value = f;
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol, at + .012); g.gain.exponentialRampToValueAtTime(.001, at + len);
    o.connect(g).connect(out || c.destination); o.start(at); o.stop(at + len + .03);
  },
  beep(f = 880, len = .16, type, vol) { if (this.wake()) this.tone(f, this.ctx.currentTime, len, type, vol); },
  boom() {
    const c = this.wake(); if (!c) return;
    const b = c.createBuffer(1, c.sampleRate, c.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3;
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    f.type = 'lowpass'; f.frequency.value = 900; g.gain.value = .8; s.buffer = b; s.connect(f).connect(g).connect(c.destination); s.start();
  },
  /* جينجل بيلز: لحن تراثي متاح للجميع، معزوف بالمتصفح */
  play() {
    this.stop(); const c = this.wake(); if (!c) return;
    const E = 659.26, F = 698.46, GG = 783.99, C = 523.25, D = 587.33, b = .27;
    const N = [[E, 1], [E, 1], [E, 2], [E, 1], [E, 1], [E, 2], [E, 1], [GG, 1], [C, 1.5], [D, .5], [E, 4], [F, 1], [F, 1], [F, 1.5], [F, .5], [F, 1], [E, 1], [E, 1], [E, 1], [E, 1], [D, 1], [D, 1], [E, 1], [D, 2], [GG, 2],
      [E, 1], [E, 1], [E, 2], [E, 1], [E, 1], [E, 2], [E, 1], [GG, 1], [C, 1.5], [D, .5], [E, 4], [F, 1], [F, 1], [F, 1.5], [F, .5], [F, 1], [E, 1], [E, 1], [E, 1], [GG, 1], [GG, 1], [F, 1], [D, 1], [C, 4]];
    const bass = [C, C, C, C, F, C, D, GG, C, C, C, C, F, C, GG, C];
    const out = c.createGain(); out.gain.value = 1; out.connect(c.destination);
    const s = this.song = { out, timer: 0 };
    const loop = at => {
      let t = at;
      for (const [f, n] of N) { this.tone(f, t, n * b * .95, 'square', .07, out); this.tone(f * 2, t, n * b * .5, 'sine', .05, out); t += n * b; }
      bass.forEach((f, i) => { const m = at + i * 4 * b; this.tone(f / 4, m, b * 1.5, 'triangle', .28, out); this.tone(f / 2, m + b, b * .5, 'triangle', .09, out); this.tone(f / 4 * 1.5, m + 2 * b, b * 1.5, 'triangle', .24, out); this.tone(f / 2, m + 3 * b, b * .5, 'triangle', .09, out); });
      s.timer = setTimeout(() => loop(t), Math.max(0, (t - c.currentTime - .3) * 1000));
    };
    loop(c.currentTime + .06);
  },
  stop() { if (!this.song) return; clearTimeout(this.song.timer); try { this.song.out.gain.value = 0; this.song.out.disconnect(); } catch {} this.song = null; },
};

/* ===== ألعاب نارية ===== */
function fireworks(cv) {
  const x = cv.getContext('2d'), C = ['#ffcf3f', '#35c9b5', '#ffb3c7', '#ff8a65', '#fff1e4'];
  let P = [], raf = 0, last = 0, next = 0;
  const size = () => { const r = Math.min(devicePixelRatio || 1, 2); cv.width = innerWidth * r; cv.height = innerHeight * r; x.setTransform(r, 0, 0, r, 0, 0); };
  const burst = () => {
    const bx = innerWidth * (.12 + Math.random() * .76), by = innerHeight * (.1 + Math.random() * .4), c = C[rnd(5)], n = 54, v = 150 + Math.random() * 150;
    for (let i = 0; i < n; i++) { const a = i / n * 6.283, s = v * (.55 + Math.random() * .45); P.push({ x: bx, y: by, vx: Math.cos(a) * s, vy: Math.sin(a) * s, l: 1.5, c }); }
  };
  const paint = dt => {
    x.clearRect(0, 0, innerWidth, innerHeight); x.lineWidth = 3; x.lineCap = 'round';
    P = P.filter(p => (p.l -= dt) > 0);
    for (const p of P) { p.vx *= 1 - 1.3 * dt; p.vy = p.vy * (1 - 1.3 * dt) + 70 * dt; p.x += p.vx * dt; p.y += p.vy * dt; x.globalAlpha = Math.min(1, p.l); x.strokeStyle = p.c; x.beginPath(); x.moveTo(p.x, p.y); x.lineTo(p.x - p.vx * .13, p.y - p.vy * .13); x.stroke(); }
    x.globalAlpha = 1;
  };
  size(); addEventListener('resize', size);
  if (calm()) { for (let i = 0; i < 5; i++) burst(); for (let i = 0; i < 14; i++) paint(.03); }
  else { const tick = t => { const dt = Math.min(.04, (t - last) / 1000 || .016); last = t; if (t > next) { burst(); next = t + 380 + Math.random() * 520; } paint(dt); raf = requestAnimationFrame(tick); }; raf = requestAnimationFrame(tick); }
  return () => { cancelAnimationFrame(raf); removeEventListener('resize', size); };
}

/* عدّاد عام: بيرجّع دالة إيقاف */
function timer(sec, onTick, onEnd) {
  const end = Date.now() + sec * 1000; let shown = -1;
  const id = setInterval(() => { const left = Math.max(0, Math.ceil((end - Date.now()) / 1000)); if (left !== shown) { shown = left; onTick(left); if (left <= 5 && left > 0) Snd.beep(700, .1); } if (!left) { clearInterval(id); onEnd(); } }, 100);
  onTick(sec);
  return () => clearInterval(id);
}
const chips = (names, cur) => `<div class="pick">${names.map(n => `<button data-g="cat" data-v="${esc(n)}" aria-pressed="${n === cur}">${esc(n)}</button>`).join('')}</div>`;
const btn = (g, t, cls = '') => `<button class="btn ${cls}" data-g="${g}" id="g-${g}">${t}</button>`;
/* on(el, {فعل: دالة}) */
const on = (el, map) => { el.onclick = e => { const b = e.target.closest('[data-g]'); if (b && map[b.dataset.g]) { Snd.wake(); map[b.dataset.g](b.dataset.v, b); } }; };

/* ألعاب الحركة: خطوات + عدّاد */
const physical = (steps, sec) => el => {
  let stop = () => {};
  const show = () => { el.innerHTML = `<ol class="steps">${steps.map(s => `<li>${s}</li>`).join('')}</ol>${btn('go', `ابدأ ${ar(sec)} ثانية`, 'big')}`; };
  on(el, {
    go() { stop(); el.innerHTML = `<div class="digits" id="dg"></div><p class="hint">${steps[steps.length - 1]}</p>${btn('back', 'رجوع للخطوات', 'line')}`; stop = timer(sec, n => { dg.textContent = ar(n); }, () => { Snd.beep(330, .8, 'square', .15); dg.textContent = 'خلاص'; }); },
    back() { stop(); show(); },
  });
  const dg = { set textContent(v) { const d = el.querySelector('#dg'); if (d) { d.textContent = v; d.style.fontSize = v === 'خلاص' ? 'clamp(70px,18vw,190px)' : ''; } } };
  show();
  return () => stop();
};
/* ألعاب الكروت: جملة كبيرة وزرار اللي بعده */
const prompts = (key, hint, next = 'اللي بعده') => el => {
  const show = () => { el.innerHTML = `<p class="huge">${esc(draw(key, G[key]))}</p><p class="hint">${hint}</p>${btn('next', next, 'big')}`; };
  on(el, { next: show }); show();
};

const W = '#3a0616', I = '#fff1e4';
const GAMES = [
  { id: 'tombola', n: 'تمبولا', who: 'all', meta: 'الكل، ٢٥ دقيقة', pts: 5, c: '#ffcf3f', keep: 1,
    svg: `<circle cx="32" cy="32" r="28" fill="${W}"/><circle cx="32" cy="32" r="18" fill="${I}"/><text x="32" y="41" text-anchor="middle" font-size="24" font-family="Rakkas" fill="${W}">٩٠</text>`,
    mount(el) {
      let sure = false;
      const N = () => Store.get('meta', 'tombola').nums || [];
      const show = () => {
        const a = N(), last = a[a.length - 1];
        el.innerHTML = `${a.length ? `<div class="balls" aria-live="polite">${a.slice(-5).reverse().map(n => `<b>${ar(n)}</b>`).join('')}</div>` : `<p class="hint">كل واحد يفتح «كارت تمبولا» من موبايله، أو العبوا بطقم تمبولا عادي. جايزة لأول صف كامل، وجايزة للكارت كله.</p>`}
          <div class="row">${btn('draw', a.length ? 'اسحب رقم' : 'اسحب أول رقم', 'big')}${a.length ? btn('reset', sure ? 'متأكد؟ دوس تاني' : 'دور جديد', 'line') : ''}</div>
          <div class="t90">${Array.from({ length: 90 }, (_, i) => `<span class="${a.includes(i + 1) ? 'on' : ''}${i + 1 === last ? ' last' : ''}">${ar(i + 1)}</span>`).join('')}</div>
          <p class="hint">طلع ${ar(a.length)} من ٩٠</p>`;
      };
      on(el, {
        draw() { const a = N(), left = Array.from({ length: 90 }, (_, i) => i + 1).filter(n => !a.includes(n)); sure = false; if (!left.length) return; Snd.beep(520, .1); setTimeout(() => Snd.beep(780, .2), 110); Store.put('meta', 'tombola', { nums: [...a, left[rnd(left.length)]] }); show(); el.querySelector('#g-draw')?.focus(); },
        reset() { if (!sure) { sure = true; show(); el.querySelector('#g-reset')?.focus(); return; } sure = false; Store.put('meta', 'tombola', { nums: [] }); show(); },
      });
      el.refresh = show; show();
      return () => { el.refresh = null; };
    } },

  { id: 'card', n: 'كارت تمبولا', who: 'all', meta: 'كارت لكل موبايل', pts: 0, c: '#fff1e4',
    svg: `<rect x="3" y="14" width="58" height="36" rx="5" fill="${W}"/>${[0, 1, 2].map(r => [0, 1, 2, 3, 4].map(c => `<rect x="${7 + c * 10.300}" y="${18 + r * 9.700}" width="8.500" height="8" rx="1.500" fill="${(r + c) % 2 ? '#35c9b5' : I}"/>`).join('')).join('')}`,
    mount(el) {
      const key = 'nye27-card'; let c, sure = false;
      const make = () => {
        let rows; do rows = [0, 1, 2].map(() => shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8]).slice(0, 5)); while (new Set(rows.flat()).size < 9);
        const g = [0, 1, 2].map(() => Array(9).fill(0));
        for (let k = 0; k < 9; k++) { const at = [0, 1, 2].filter(r => rows[r].includes(k)), lo = k ? k * 10 : 1, hi = k === 8 ? 90 : k * 10 + 9; const nums = shuffle(Array.from({ length: hi - lo + 1 }, (_, i) => lo + i)).slice(0, at.length).sort((a, b) => a - b); at.forEach((r, i) => { g[r][k] = nums[i]; }); }
        return { g, m: [] };
      };
      try { c = JSON.parse(localStorage.getItem(key)); } catch {} if (!c?.g) c = make();
      const save = () => { try { localStorage.setItem(key, JSON.stringify(c)); } catch {} };
      const show = () => {
        const full = c.g.filter(r => r.filter(Boolean).every(n => c.m.includes(n))).length;
        el.innerHTML = `<p class="mid">${full === 3 ? 'تمبولا! الكارت كله' : full ? `${full === 1 ? 'صف كامل' : 'صفين كاملين'}، نادي عليهم!` : 'علّم على الرقم لما يطلع'}</p>
          <div class="card">${c.g.map(r => r.map(n => n ? `<button data-g="hit" data-v="${n}" aria-pressed="${c.m.includes(n)}">${ar(n)}</button>` : '<span></span>').join('')).join('')}</div>
          ${btn('new', sure ? 'متأكد؟ دوس تاني' : 'كارت جديد', 'line')}<p class="hint">الكارت محفوظ على الموبايل ده بس.</p>`;
      };
      on(el, {
        hit(v) { v = +v; c.m = c.m.includes(v) ? c.m.filter(n => n !== v) : [...c.m, v]; sure = false; save(); show(); el.querySelector(`[data-v="${v}"]`)?.focus(); },
        new() { if (!sure && c.m.length) { sure = true; return show(); } sure = false; c = make(); save(); show(); },
      });
      save(); show();
    } },

  { id: 'charades', n: 'بدون كلام', who: 'all', meta: 'فرق، ٣٠ دقيقة', pts: 1, c: '#ff8a65',
    svg: `<circle cx="32" cy="32" r="27" fill="${W}"/><circle cx="23" cy="26" r="4" fill="${I}"/><circle cx="41" cy="26" r="4" fill="${I}"/><path d="M20 43h24" stroke="${I}" stroke-width="4" stroke-linecap="round"/><path d="M24 38v10M32 38v10M40 38v10" stroke="${I}" stroke-width="3" stroke-linecap="round"/>`,
    mount(el) {
      let cat = 'أفلام', word = '', stop = () => {};
      const start = () => { stop(); el.innerHTML = `${chips(Object.keys(G.charades), cat)}<p class="hint">فرد من العيلة ياخد الموبايل لوحده ويشوف الكلمة. ممنوع الكلام والصوت، وعيلته معاها دقيقة تعرفها.</p>${btn('word', 'ورّيني الكلمة', 'big')}`; };
      const show = () => { el.innerHTML = `<p class="hint">${esc(cat)}، ليك انت بس</p><p class="huge">${esc(word)}</p><div class="row">${btn('go', 'خبّيها وابدأ الدقيقة', 'big')}${btn('word', 'غيّرها', 'line')}</div>`; };
      on(el, {
        cat(v) { cat = v; start(); },
        word() { stop(); word = draw('ch-' + cat, G.charades[cat]); show(); },
        go() {
          stop(); el.innerHTML = `<div class="digits" id="dg">٦٠</div><div class="row">${btn('got', 'عرفوها')}${btn('word', 'كلمة تانية', 'line')}</div>`;
          stop = timer(60, n => { const d = el.querySelector('#dg'); if (d) d.textContent = ar(n); }, () => { Snd.beep(300, .8, 'square', .15); reveal('الوقت خلص'); });
        },
        got() { stop(); Snd.beep(880, .15); setTimeout(() => Snd.beep(1175, .3), 140); reveal('برافو! ادّوهم نقطة من تحت'); },
        again: start,
      });
      const reveal = t => { el.innerHTML = `<p class="mid">${t}</p><p class="huge">${esc(word)}</p>${btn('again', 'العيلة اللي بعدها', 'big')}`; };
      start();
      return () => stop();
    } },

  { id: 'chairs', n: 'كراسي موسيقية', who: 'kids', meta: 'أطفال، ١٥ دقيقة', pts: 5, c: '#35c9b5',
    svg: `<path d="M16 8v48M16 34h26v22M42 34V30H16" fill="none" stroke="${W}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><path d="M46 24V8l10-3v15" fill="none" stroke="${I}" stroke-width="4" stroke-linejoin="round"/><circle cx="42" cy="24" r="5" fill="${I}"/><circle cx="52" cy="20" r="5" fill="${I}"/>`,
    mount(el) {
      let t = 0, round = 0;
      const start = () => { el.innerHTML = `<p class="hint">حطّوا كراسي أقل من عدد اللاعيبة بواحد. المزيكا هتقف لوحدها فجأة، واللي ما لحقش كرسي يطلع. شيلوا كرسي بعد كل دور.</p>${btn('go', round ? `الدور ${ar(round + 1)}` : 'شغّل المزيكا', 'big')}`; };
      on(el, { go() { round++; Snd.play(); el.innerHTML = `<p class="huge">لفّوا…</p><p class="hint">الدور ${ar(round)}. وطّي أي مزيكا تانية وعلّي صوت الجهاز.</p>`; clearTimeout(t); t = setTimeout(() => { Snd.stop(); Snd.beep(220, .5, 'square', .15); el.innerHTML = `<p class="digits" style="font-size:clamp(80px,22vw,240px)">اقعدوا!</p>${btn('back', 'شيل كرسي وكمّل', 'big')}`; }, 7000 + rnd(16000)); }, back: start });
      start();
      return () => { clearTimeout(t); Snd.stop(); };
    } },

  { id: 'trivia', n: 'فوازير', who: 'all', meta: 'أسئلة وفوازير', pts: 1, c: '#9ad7ff',
    svg: `<circle cx="32" cy="32" r="28" fill="${W}"/><path d="M41 25a9.500 9.500 0 1 0-18 4c1.500 3 9 4 9 10" fill="none" stroke="${I}" stroke-width="5.500" stroke-linecap="round"/><circle cx="32" cy="48" r="3.600" fill="${I}"/>`,
    mount(el) {
      let cat = 'عام', q;
      const show = a => { el.innerHTML = `${chips(Object.keys(G.trivia), cat)}<p class="huge" style="max-width:22ch;font-size:clamp(34px,7vw,88px)">${esc(q[0])}</p>${a ? `<p class="mid">${esc(q[1])}</p>${btn('next', 'سؤال تاني', 'big')}` : btn('ans', 'ورّيني الإجابة', 'big')}`; };
      const next = () => { q = draw('tr-' + cat, G.trivia[cat]); show(); };
      on(el, { cat(v) { cat = v; next(); }, ans: () => show(1), next }); next();
    } },

  { id: 'proverbs', n: 'كمّل المثل', who: 'adults', meta: 'كبار، ١٠ دقايق', pts: 1, c: '#ffb3c7',
    svg: `<path d="M6 10h52v34H34L20 57V44H6z" fill="${W}"/><circle cx="20" cy="27" r="4" fill="${I}"/><circle cx="32" cy="27" r="4" fill="${I}"/><circle cx="44" cy="27" r="4" fill="${I}"/>`,
    mount(el) {
      let p;
      const next = () => { p = draw('prov', G.proverbs); el.innerHTML = `<p class="huge">${esc(p[0])}…</p><p class="hint">أول واحد يكمّلها صح ياخد نقطة لعيلته.</p>${btn('ans', 'كمّله', 'big')}`; };
      on(el, { next, ans() { el.innerHTML = `<p class="huge">${esc(p[0])}…</p><p class="mid">${esc(p[1])}</p>${btn('next', 'مثل تاني', 'big')}`; } }); next();
    } },

  { id: 'most', n: 'مين أكتر واحد؟', who: 'all', meta: 'قعدة، ١٥ دقيقة', pts: 1, c: '#ffcf3f',
    svg: `<path d="M8 28h30a6 6 0 0 1 0 12H26M26 40h8a5 5 0 0 1 0 10H22a14 14 0 0 1-14-14z" fill="${W}"/><path d="M38 28h16a6 6 0 0 1 0 12H36" fill="${W}"/>`,
    mount: el => { const m = () => { el.innerHTML = `<p class="hint">مين أكتر واحد…</p><p class="huge">${esc(draw('most', G.most))}</p><p class="hint">عدّوا لحد تلاتة وكله يشاور في نفس اللحظة. اللي عليه أصابع أكتر ياخد نقطة لعيلته.</p>${btn('next', 'اللي بعده', 'big')}`; }; on(el, { next: m }); m(); } },

  { id: 'bomb', n: 'القنبلة', who: 'all', meta: 'سريعة، ١٠ دقايق', pts: 1, c: '#ff8a65',
    svg: `<circle cx="29" cy="38" r="21" fill="${W}"/><path d="M42 21l6-7M48 14c4-5 8-3 9 0" fill="none" stroke="${W}" stroke-width="5" stroke-linecap="round"/><path d="M57 5v5M62 12h-4" stroke="${I}" stroke-width="3.500" stroke-linecap="round"/><path d="M16 36a13 13 0 0 1 9-11" fill="none" stroke="${I}" stroke-width="3.500" stroke-linecap="round"/>`,
    mount(el) {
      let t = 0, k = 0, cat = '';
      const clear = () => { clearTimeout(t); clearTimeout(k); };
      const start = () => { clear(); el.classList.remove('boom'); cat = draw('bomb', G.bomb); el.innerHTML = `<p class="hint">كل واحد يقول حاجة من النوع ده ويدّي الموبايل للي بعده. ممنوع التكرار.</p><p class="huge">${esc(cat)}</p><div class="row">${btn('go', 'ولّع الفتيل', 'big')}${btn('next', 'غيّر', 'line')}</div>`; };
      on(el, { next: start, go() {
        const len = 15000 + rnd(30000), t0 = Date.now();
        el.innerHTML = `<p class="huge">${esc(cat)}</p><p class="mid">بسرعة…</p>`;
        const tick = () => { const p = (Date.now() - t0) / len; Snd.beep(420 + p * 300, .05, 'square', .1); k = setTimeout(tick, 900 - 700 * p); }; tick();
        t = setTimeout(() => { clear(); Snd.boom(); el.classList.add('boom'); el.innerHTML = `<p class="digits">بوم!</p><p class="hint">اللي الموبايل في إيده طلع. أو عليه حكم من «احكي ولا نفّذ».</p>${btn('next', 'قنبلة تانية', 'line')}`; el.querySelector('button').style.color = W; }, len);
      } });
      start();
      return () => { clear(); el.classList.remove('boom'); };
    } },

  { id: 'hunt', n: 'هات حالًا', who: 'kids', meta: 'جري، ١٠ دقايق', pts: 1, c: '#35c9b5',
    svg: `<circle cx="27" cy="27" r="18" fill="none" stroke="${W}" stroke-width="7"/><path d="M41 41l16 16" stroke="${W}" stroke-width="9" stroke-linecap="round"/><path d="M18 27a9 9 0 0 1 9-9" fill="none" stroke="${I}" stroke-width="4" stroke-linecap="round"/>`,
    mount: el => { const m = () => { Snd.beep(660, .15); el.innerHTML = `<p class="hint">أول عيلة تجيب…</p><p class="huge">${esc(draw('hunt', G.hunt))}</p>${btn('next', 'الحاجة اللي بعدها', 'big')}<p class="hint">من غير ما حد يفتح دولاب أو أوضة مقفولة عند شريف.</p>`; }; on(el, { next: m }); m(); } },

  { id: 'tell', n: 'احكي ولا نفّذ', who: 'all', meta: 'أحكام، ١٥ دقيقة', pts: 1, c: '#ffb3c7',
    svg: `<path d="M10 8h32l12 12v36H10z" fill="${W}"/><path d="M19 26h24M19 35h24M19 44h14" stroke="${I}" stroke-width="4.500" stroke-linecap="round"/>`,
    mount(el) {
      const start = () => { el.innerHTML = `<p class="mid">تختار إيه؟</p><div class="row">${btn('tell', 'أحكي', 'big')}${btn('dare', 'أنفّذ', 'big wa')}</div><p class="hint">اللي ما يعملش الحكم ياخد حكم تاني من أصغر واحد في القعدة.</p>`; };
      const show = k => { el.innerHTML = `<p class="hint">${k === 'tell' ? 'احكيلنا' : 'نفّذ'}</p><p class="huge">${esc(draw(k, G[k]))}</p>${btn('back', 'اللي عليه الدور', 'big')}`; };
      on(el, { tell: () => show('tell'), dare: () => show('dare'), back: start }); start();
    } },

  { id: 'wheel', n: 'عجلة العائلات', who: 'all', meta: 'مين عليه الدور؟', pts: 0, c: '#9ad7ff',
    svg: `<circle cx="32" cy="32" r="28" fill="${W}"/><path d="M32 32V4a28 28 0 0 1 26.600 19.300zM32 32L48.500 54.700a28 28 0 0 1-33 0z" fill="${I}"/><circle cx="32" cy="32" r="5" fill="#ff8a65"/>`,
    mount(el) {
      let rot = 0, t = 0;
      const P = (a, r) => { a = (a - 90) * Math.PI / 180; return `${(100 + r * Math.cos(a)).toFixed(2)} ${(100 + r * Math.sin(a)).toFixed(2)}`; };
      el.innerHTML = `<div class="wheel"><svg viewBox="0 0 200 200" role="img" aria-label="عجلة فيها العائلات الخمسة">${FAMS.map((f, i) => `<path d="M100 100L${P(i * 72, 98)}A98 98 0 0 1 ${P(i * 72 + 72, 98)}Z" fill="${f.c}" stroke="#33061a" stroke-width="2"/><text transform="rotate(${i * 72 + 36} 100 100)" x="100" y="42" text-anchor="middle" font-family="Rakkas" font-size="25" fill="${W}">${f.n}</text>`).join('')}<circle cx="100" cy="100" r="13" fill="#33061a"/></svg></div><p class="mid" aria-live="polite" id="wres">تختار مين يبدأ أو مين عليه الحكم</p>${btn('spin', 'لفّ', 'big')}`;
      on(el, { spin(_, b) {
        const i = rnd(5), want = 360 - (i * 72 + 36) + (Math.random() - .5) * 50;
        rot += 360 * 5 + ((want - rot % 360) + 360) % 360; b.disabled = true;
        el.querySelector('.wheel svg').style.transform = `rotate(${rot}deg)`; el.querySelector('#wres').textContent = '…';
        clearTimeout(t); t = setTimeout(() => { el.querySelector('#wres').textContent = 'عيلة ' + FAMS[i].n; b.disabled = false; Snd.beep(784, .15); setTimeout(() => Snd.beep(1047, .35), 150); }, calm() ? 60 : 4300);
      } });
      return () => clearTimeout(t);
    } },

  { id: 'mummy', n: 'لفّ المومياء', who: 'kids', meta: 'ورق تواليت، ٥ دقايق', pts: 5, c: '#fff1e4',
    svg: `<path d="M32 4c13 0 17 10 17 20 0 14-5 36-17 36S15 38 15 24C15 14 19 4 32 4z" fill="${W}"/><path d="M17 16l30 6M15 30l33 4M19 44l25 3M22 53l17-6" stroke="${I}" stroke-width="4"/><circle cx="26" cy="26" r="2.600" fill="#ffcf3f"/><circle cx="38" cy="27.500" r="2.600" fill="#ffcf3f"/>`,
    mount: physical(['كل عيلة تختار مومياء، ومعاها بكرة ورق تواليت.', 'سيبوا الوش مكشوف خالص.', 'اللفّة الأكمل والأشيك لما الوقت يخلص تكسب.'], 90) },

  { id: 'spoon', n: 'الليمونة والمعلقة', who: 'kids', meta: 'سباق، ٥ دقايق', pts: 5, c: '#ffcf3f',
    svg: `<ellipse cx="22" cy="24" rx="17" ry="13" fill="${I}"/><path d="M4 28c4 12 32 12 36 0z" fill="${W}"/><path d="M38 31l20 25" stroke="${W}" stroke-width="7" stroke-linecap="round"/>`,
    mount: physical(['المعلقة في البق والليمونة عليها، والإيدين ورا الضهر.', 'من أول الصالة لآخرها ورجوع، وبعدين تسليم للي بعده من العيلة.', 'اللي ليمونته تقع يرجع من الأول. أكتر عيلة تلحق أدوار تكسب.'], 120) },

  { id: 'balloon', n: 'البالونة ما تقعش', who: 'kids', meta: 'حركة، ٥ دقايق', pts: 5, c: '#ff8a65',
    svg: `<ellipse cx="32" cy="25" rx="19" ry="22" fill="${W}"/><path d="M28 47h8l-4-4z" fill="${W}"/><path d="M32 47c-6 6 6 8 0 15" fill="none" stroke="${W}" stroke-width="3"/><path d="M22 21a11 11 0 0 1 8-9" fill="none" stroke="${I}" stroke-width="4" stroke-linecap="round"/>`,
    mount: physical(['بالونة لكل عيلة، وكل فرد يحط إيد ورا ضهره.', 'كل ٣٠ ثانية زوّدوا بالونة.', 'اللي بالونته تلمس الأرض يطلع. آخر عيلة فاضلة تكسب.'], 120) },
];

/* شاشات مش ألعاب، بس بتشتغل على نفس المسرح */
const SHOWS = {
  countdown: { n: 'العد التنازلي', pts: 0, mount(el) {
    let zero = MIDNIGHT, test = false, id = 0, stopFx = null, last = null, w = 0, lock = null;
    try { navigator.wakeLock?.request('screen').then(l => { lock = l; }, () => {}); } catch {}
    const two = n => String(n).padStart(2, '0');
    const party = () => {
      clearInterval(id); Snd.boom(); setTimeout(() => Snd.play(), 700);
      el.innerHTML = `<canvas id="sky"></canvas><p class="digits">٢٠٢٧</p><p class="huge">كل سنة وانتم طيبين</p><p class="mid" id="wish" style="min-height:2.500em"></p><div class="row">${btn('mute', 'وقّف المزيكا', 'line')}${test ? btn('back', 'رجوع للعد الحقيقي', 'line') : ''}</div>`;
      stopFx = fireworks(el.querySelector('#sky'));
      const list = wishes(); let i = 0;
      const show = () => { const p = el.querySelector('#wish'); if (p && list.length) { const x = list[i++ % list.length]; p.textContent = `«${x.text}» ${x.name || ''}`; } };
      show(); w = setInterval(show, 6000);
    };
    const tick = () => {
      const s = Math.max(0, Math.ceil((zero - Date.now()) / 1000)); if (s === last) return; last = s;
      if (!s) return party();
      if (s <= 60) { if (s <= 10) Snd.beep(s <= 3 ? 990 : 740, .22, 'triangle', .3); el.innerHTML = `<p class="digits" style="font-size:min(70vh,64vw)">${ar(s)}</p>`; return; }
      const d = Math.floor(s / 86400), h = Math.floor(s / 3600) % 24;
      if (!el.querySelector('#left')) el.innerHTML = `<p class="mid">فاضل على ٢٠٢٧</p><p class="digits" id="left" dir="ltr" style="font-size:clamp(68px,19vw,250px)"></p><p class="hint" id="days"></p><div class="row">${btn('test', 'جرّب آخر ١٠ ثواني')}</div><p class="hint">افتحها على التلفزيون بملء الشاشة قبل ١٢ بشوية، ودوس أي زرار مرة عشان الصوت يشتغل.</p>`;
      el.querySelector('#left').textContent = ar(`${two(h)}:${two(Math.floor(s / 60) % 60)}:${two(s % 60)}`);
      el.querySelector('#days').textContent = d ? `و ${ar(d)} ${d > 2 && d < 11 ? 'أيام' : 'يوم'}` : '';
    };
    const run = () => { clearInterval(id); clearInterval(w); stopFx?.(); stopFx = null; Snd.stop(); last = null; el.innerHTML = ''; if (Date.now() >= zero) return party(); tick(); id = setInterval(tick, 100); };
    on(el, { test() { test = true; zero = Date.now() + 10000; run(); }, back() { test = false; zero = MIDNIGHT; run(); }, mute(_, b) { if (Snd.song) { Snd.stop(); b.textContent = 'شغّل المزيكا'; } else { Snd.play(); b.textContent = 'وقّف المزيكا'; } } });
    run();
    return () => { clearInterval(id); clearInterval(w); stopFx?.(); Snd.stop(); lock?.release?.(); };
  } },
  scores: { n: 'النتيجة النهائية', pts: 0, mount(el) {
    const r = ranking(), top = r[0].p, win = r.filter(x => x.p === top);
    if (!top) { el.innerHTML = '<p class="huge">لسه مفيش نقط</p><p class="hint">كل لعبة تحتها أسماء العائلات. دوس على العيلة الكسبانة والنقطة تتسجل.</p>'; return; }
    el.innerHTML = `<p class="hint">${win.length > 1 ? 'تعادل! العبوا سؤال فاصل من الفوازير' : 'العيلة الكسبانة'}</p>${btn('open', 'اعلن النتيجة', 'big')}`;
    let stop = null;
    on(el, { open() { Snd.play(); el.innerHTML = `<canvas id="sky"></canvas><p class="mid">${win.length > 1 ? 'تعادل بين' : 'مبروك لعيلة'}</p><p class="digits" style="font-size:clamp(76px,20vw,220px)">${win.map(x => x.f.n).join(' و')}</p><ul class="board" style="width:min(100%,560px)">${boardRows(r)}</ul>`; stop = fireworks(el.querySelector('#sky')); } });
    return () => { stop?.(); Snd.stop(); };
  } },
};

/* ===== سيكريت سانتا =====
   المسجّل: g = اسم اللي جاب (ظاهر) ، x = لمين وإيه (متلخبط عشان محدش يلمحه بالصدفة، مش تشفير) */
const Santa = {
  norm: s => String(s || '').trim().replace(/[\u064B-\u0652ـ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/\s+/g, ' ').toLowerCase(),
  id(name) { let h = 5381; for (const c of this.norm(name)) h = (h * 33 ^ c.codePointAt(0)) >>> 0; return 'g' + h.toString(36); },
  mix: b => b.map((v, i) => v ^ (91 + i * 37) & 255),
  pack(o) { return btoa(String.fromCharCode(...this.mix(new TextEncoder().encode(JSON.stringify(o))))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); },
  open(s) { try { const o = JSON.parse(new TextDecoder().decode(this.mix(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0))))); return o && typeof o === 'object' ? o : null; } catch { return null; } },
  code: (g, r, w) => 'SANTA27.' + Santa.pack({ g, r, w }),
  read(text) { return [...String(text).matchAll(/SANTA27\.([\w-]+)/g)].map(m => this.open(m[1])).filter(o => o?.g && o?.r); },
  save(o) { Store.put('santa', this.id(o.g), { g: String(o.g).trim(), x: this.pack({ r: String(o.r).trim(), w: String(o.w || '').trim() }), del: false }); },
  /* على الموقع: السيرفر ما بيبعتش مين لمين قبل ميعاد الكشف */
  all() { if (Store.api) return (Store.santa.pairs || []).map(p => ({ id: p.g, g: nameOf(p.g), r: nameOf(p.r), w: p.w })); return Store.list('santa').map(d => ({ id: d.id, g: d.g, ...(this.open(d.x || '') || {}) })).filter(o => o.g && o.r); },
  locked: () => Store.api ? !Store.santa.pairs : Date.now() < SANTA_OPEN,
  count() { return this.check().in.length; },
  check() {
    if (Store.api) { const s = Store.santa; return { in: s.givers.map(nameOf), miss: PEOPLE.filter(p => !s.givers.includes(p.id)).map(p => p.n), dup: s.dup.map(nameOf) }; }
    const a = this.all(), g = new Set(a.map(o => this.norm(o.g))), r = a.map(o => this.norm(o.r));
    return { in: a.map(o => o.g), miss: PEOPLE.filter(p => !g.has(this.norm(p.n))).map(p => p.n), dup: [...new Set(a.filter(o => r.filter(x => x === this.norm(o.r)).length > 1).map(o => o.r))] };
  },
};
const GIFT = `<svg viewBox="0 0 200 190" aria-hidden="true"><path d="M22 82h156v96H22z" fill="#c22a45"/><path d="M128 82h50v96h-50z" fill="#8f1436"/><path d="M12 54h176v34H12z" fill="#e0633f"/><path d="M128 54h60v34h-60z" fill="#b8442f"/><path d="M86 54h28v124H86z" fill="#ffcf3f"/><path d="M104 54h10v124h-10z" fill="#e5ad1c"/><path d="M100 54C70 58 40 44 46 24S88 16 100 54z" fill="#ffcf3f"/><path d="M100 54c30 4 60-10 54-30s-42-8-54 30z" fill="#e5ad1c"/><path d="M97 50C82 46 62 40 63 31s25 0 34 19z" fill="#4a0a20"/><path d="M103 50c15-4 35-10 34-19s-25 0-34 19z" fill="#4a0a20"/><circle cx="100" cy="53" r="11" fill="#fff1e4"/><path d="M12 88h176v7H22z" fill="#33061a" opacity=".35"/></svg>`;

GAMES.unshift({ id: 'santa', n: 'سيكريت سانتا', who: 'all', meta: 'الكشف، آخر السهرة', pts: 1, c: '#35c9b5',
  svg: `<path d="M8 28h48v30H8z" fill="${W}"/><path d="M4 18h56v13H4z" fill="${W}"/><path d="M27 18h10v40H27z" fill="#ffcf3f"/><path d="M32 18C20 18 13 12 17 6s14 1 15 12zM32 18c12 0 19-6 15-12s-14 1-15 12z" fill="#ffcf3f"/>`,
  mount(el) {
    const DEMO = [['هدى', 'سامي', 'كوفية صوف'], ['سامي', 'ليلى', 'مج عليه صورتها'], ['ليلى', 'هدى', 'كتاب طبخ']].map(([g, r, w], i) => ({ id: 'd' + i, g, r, w }));
    let demo = false, seen = [], cur = null, t = 0;
    const list = () => demo ? DEMO : Santa.all();
    const opened = () => demo ? seen : (Store.get('meta', 'santa').seen || []);
    const mark = id => { if (demo) seen = [...seen, id]; else Store.put('meta', 'santa', { seen: [...new Set([...opened(), id])] }); };
    const locked = Santa.locked;
    const start = () => {
      clearTimeout(t); cur = null;
      const a = list(), left = a.filter(o => !opened().includes(o.id));
      if (!demo && locked()) { el.innerHTML = `<div style="width:min(190px,46vw)">${GIFT}</div><p class="mid">الكشف مقفول لحد ليلة ٣١</p><p class="hint">سجّل ${ar(Santa.count())} لحد دلوقتي. مين لمين مستخبي لحد ساعتها.</p><div class="row">${btn('join', 'سجّل هديتك', 'big')}${btn('demo', 'جرّبها بأسماء وهمية', 'line')}</div>`; return; }
      if (!a.length) { el.innerHTML = `<div style="width:min(190px,46vw)">${GIFT}</div><p class="mid">لسه محدش سجّل</p><p class="hint">كل واحد يختار اللي طلعله في هاش درو، ويكتب جابله إيه.</p>${btn('join', 'سجّل هديتك', 'big')}`; return; }
      if (!left.length) return end();
      el.innerHTML = `<div style="width:min(190px,46vw)">${GIFT}</div><p class="mid">${opened().length && a.length > left.length ? `فاضل ${ar(left.length)} من ${ar(a.length)}` : `${ar(a.length)} هدايا في الركن`}</p><p class="hint">${demo ? 'دي أسماء وهمية للتجربة.' : 'صاحب الهدية يفتحها ويخمّن مين اللي جابها، وبعدين نكشف.'}</p>${btn('next', left.length === a.length ? 'أول هدية' : 'كمّل', 'big')}`;
    };
    const next = after => {
      const left = list().filter(o => !opened().includes(o.id)); if (!left.length) return end();
      /* الدور يروح لهدية اللي اتكشف حالًا، ولو خدها قبل كده نختار حد تاني */
      cur = (after && left.find(o => Santa.norm(o.r) === Santa.norm(after.g))) || left[rnd(left.length)];
      el.innerHTML = `<p class="hint">الهدية دي لـ</p><p class="digits" style="font-size:clamp(64px,17vw,190px)">${esc(cur.r)}</p><p class="hint">افتحها، وقول مين اللي جابها. لو خمّنت صح من أول مرة عيلتك تاخد نقطة.</p>${btn('show', 'اكشف السانتا', 'big')}`;
    };
    const end = () => {
      const a = list(); Snd.play();
      el.innerHTML = `<p class="mid">مين جاب إيه لمين</p><ul class="pairs">${a.map(o => `<li><b>${esc(o.g)}</b> جاب لـ <b>${esc(o.r)}</b>${o.w ? `: ${esc(o.w)}` : ''}</li>`).join('')}</ul><div class="row">${demo ? btn('undemo', 'رجوع', 'line') : `${btn('send', 'ابعتها للجروب', 'wa')}${btn('again', 'اكشف من الأول', 'line')}`}</div>`;
      el.scrollTop = 0;
    };
    on(el, {
      join: () => openForm('santa'), demo() { demo = true; seen = []; start(); }, undemo() { Snd.stop(); demo = false; start(); },
      next: () => next(cur),
      show() {
        el.innerHTML = `<p class="hint">اللي جاب هدية ${esc(cur.r)} هو…</p><p class="digits">؟</p>`;
        for (let i = 0; i < 14; i++) setTimeout(() => Snd.beep(150 + i * 12, .07, 'square', .1), i * 110);
        clearTimeout(t); t = setTimeout(() => { mark(cur.id); Snd.beep(784, .15); setTimeout(() => Snd.beep(1047, .4), 150); el.innerHTML = `<p class="hint">سانتا ${esc(cur.r)} هو</p><p class="digits" style="font-size:clamp(64px,17vw,190px)">${esc(cur.g)}</p>${cur.w ? `<p class="mid">جاب ${esc(cur.w)}</p>` : ''}${btn('next', list().every(o => opened().includes(o.id)) ? 'ورّينا القايمة كلها' : 'الهدية اللي بعدها', 'big')}`; }, 1700);
      },
      again() { Snd.stop(); Store.put('meta', 'santa', { seen: [] }); start(); },
      send: () => openMsg('سيكريت سانتا', ['سيكريت سانتا ٢٠٢٧ 🎁 مين جاب إيه لمين:', '', ...list().map(o => `${o.g} ← ${o.r}${o.w ? ` (${o.w})` : ''}`)].join('\n')),
    });
    el.refresh = () => { if (!cur && !opened().length) start(); };
    start();
    return () => { clearTimeout(t); Snd.stop(); el.refresh = null; };
  } });
