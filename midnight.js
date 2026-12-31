/* نص الليل: العد بالصوت، والألعاب النارية، والاحتفال */

/* ===== الصوت =====
   sound/midnight.mp3 شريط واحد: أول ١٠ ثواني العد (رقم كل ثانية)، وعند الثانية ١٠ نص الليل، ومن ١٤ للآخر مزيكا بتلف.
   sound/fire.mp3 أصوات الصواريخ. لو الملفات ما نزلتش بنرجع للأصوات اللي المتصفح بيعزفها. */
const Show = {
  ZERO: 10, LOOP: 14, tape: null, fire: null, loading: null, src: null, out: null, quiet: false,
  load() {
    const c = Snd.wake(); if (!c) return Promise.resolve(false);
    const get = async f => { const r = await fetch(f); if (!r.ok) throw new Error(f); const b = await r.arrayBuffer(); return new Promise((ok, no) => { const p = c.decodeAudioData(b, ok, no); p?.catch?.(no); }); };
    return this.loading ??= Promise.all([get('sound/midnight.mp3?v=1'), get('sound/fire.mp3?v=1')]).then(([a, b]) => { this.tape = a; this.fire = b; return true; }, () => { this.loading = null; return false; });
  },
  on: () => Snd.ctx?.state === 'running',
  gain() { const c = Snd.ctx; if (!this.out) { this.out = c.createGain(); this.out.gain.value = this.quiet ? 0 : 1; this.out.connect(c.destination); } return this.out; },
  /* يبدأ الشريط من المكان المظبوط، حتى لو الصوت اتفتح متأخر */
  start(at) {
    if (this.src || !this.tape || !this.on()) return !!this.src;
    const s = Snd.ctx.createBufferSource(), end = this.tape.duration, span = end - this.LOOP;
    s.buffer = this.tape; s.loop = true; s.loopStart = this.LOOP; s.loopEnd = end;
    s.connect(this.gain()); s.start(0, Math.max(0, at < end ? at : this.LOOP + (at - this.LOOP) % span)); this.src = s; return true;
  },
  mute(q) { this.quiet = q; if (this.out) this.out.gain.setTargetAtTime(q ? 0 : 1, Snd.ctx.currentTime, .05); },
  stop() { try { this.src?.stop(); } catch {} this.src = null; if (this.out) { this.out.disconnect(); this.out = null; } },
  /* [بداية، طول] في ملف الصواريخ */
  CUTS: { up: [0, .9], boom: [1, 2.4], crack: [4, 2.6], spark: [7, 1.8] },
  pop(k, pan = 0, vol = .5) {
    if (!this.fire || !this.on() || !this.out || this.quiet) return;
    const c = Snd.ctx, s = c.createBufferSource(), g = c.createGain(), [a, d] = this.CUTS[k]; s.buffer = this.fire; s.playbackRate.value = .82 + Math.random() * .4; g.gain.value = vol;
    let last = g; if (c.createStereoPanner) { last = c.createStereoPanner(); last.pan.value = Math.max(-1, Math.min(1, pan)); g.connect(last); }
    s.connect(g); last.connect(this.out); s.start(0, a, d);
  },
};

/* ===== ألعاب نارية ===== */
const FIRE = ['#ffcf3f', '#35c9b5', '#ff8fb0', '#ff8a65', '#fff1e4', '#9ad7ff', '#ff4d5e', '#b58cff'];
const glowOf = {};
const glow = c => glowOf[c] ??= (() => { const s = document.createElement('canvas'); s.width = s.height = 32; const x = s.getContext('2d'), g = x.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, '#fff'); g.addColorStop(.09, c); g.addColorStop(.22, c); g.addColorStop(.5, c + '30'); g.addColorStop(1, c + '00'); x.fillStyle = g; x.fillRect(0, 0, 32, 32); return s; })();
/* أشكال الانفجار: كل شكل بيرجّع سرعات */
const SHAPES = {
  ball: n => Array.from({ length: n }, (_, i) => { const a = i * 2.39996, r = Math.sqrt((i + .5) / n); return [Math.cos(a) * r, Math.sin(a) * r]; }),
  ring: n => Array.from({ length: n }, (_, i) => { const a = i / n * 6.283; return [Math.cos(a), Math.sin(a) * .55]; }),
  heart: n => Array.from({ length: n }, (_, i) => { const t = i / n * 6.283; return [Math.sin(t) ** 3 * .95, -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 16]; }),
  star: n => Array.from({ length: n }, (_, i) => { const u = i / n * 10, k = Math.floor(u), f = u - k, p = j => { const a = j * Math.PI / 5 - Math.PI / 2, r = j % 2 ? .42 : 1; return [Math.cos(a) * r, Math.sin(a) * r]; }, [a, b] = [p(k), p(k + 1)]; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; }),
};
/* show: يبدأ بعاصفة وبعدين يهدى ، sfx: صوت مع كل صاروخ */
function fireworks(cv, { show = false, sfx = false, confetti = false } = {}) {
  const x = cv.getContext('2d'); let W0 = 0, H0 = 0, R = 1, P = [], K = [], C = [], raf = 0, last = 0, next = 0, t0 = 0, slow = 0; const weak = Store.me === 'tv', MAX = weak ? 800 : 1700; let load = weak ? .65 : 1;
  const size = () => { R = weak ? Math.min(1, 1280 / innerWidth) : Math.min(devicePixelRatio || 1, 1.5); W0 = innerWidth; H0 = innerHeight; cv.width = W0 * R; cv.height = H0 * R; x.setTransform(R, 0, 0, R, 0, 0); };
  const unit = () => Math.min(W0, H0 * 1.2);
  const spark = (x1, y1, vx, vy, l, c, s, g = 60, o) => { if (P.length < MAX) P.push({ x: x1, y: y1, vx, vy, l, m: l, c, s, g, ...o }); };
  const burst = (bx, by, kind, big = 1) => {
    const c = FIRE[rnd(FIRE.length)], c2 = FIRE[rnd(FIRE.length)], v = unit() * (.3 + Math.random() * .16) * big, pan = bx / W0 * 2 - 1;
    spark(bx, by, 0, 0, .14, c, unit() * .11, 0);
    if (kind === 'willow') for (const [a, b] of SHAPES.ball(80 * load | 0)) spark(bx, by, a * v * .85, b * v * .85, 2.4 + Math.random() * .8, '#ffcf3f', 7, 95, { tw: 1 });
    else if (kind === 'crackle') for (const [a, b] of SHAPES.ball(70 * load | 0)) spark(bx, by, a * v, b * v, 1 + Math.random() * .5, c, 9, 60, { pop: 1 });
    else {
      const f = SHAPES[kind] || SHAPES.ball, n = (kind === 'ball' ? 110 : 80) * load | 0, k = kind === 'ball' ? 1 : .8, tilt = kind === 'ring' ? Math.random() * 1.2 - .6 : 0;
      for (const [a, b] of f(n)) spark(bx, by, (a * Math.cos(tilt) - b * Math.sin(tilt)) * v * k, (a * Math.sin(tilt) + b * Math.cos(tilt)) * v * k, 1.5 + Math.random() * .5, c, 10, 55);
      if (kind !== 'heart' && kind !== 'star') for (const [a, b] of SHAPES.ball(36 * load | 0)) spark(bx, by, a * v * .45, b * v * .45, 1.3, c2, 9, 55);
    }
    if (sfx) { const q = sinceVol(); Show.pop(kind === 'crackle' || kind === 'willow' ? 'crack' : 'boom', pan, .5 * q); }
  };
  const since = () => (performance.now() - t0) / 1000, sinceVol = () => since() < 25 ? 1 : since() < 90 ? .55 : .3;
  const KINDS = ['ball', 'ball', 'willow', 'ring', 'heart', 'star', 'crackle'];
  const rocket = (tx = W0 * (.1 + Math.random() * .8), ty = H0 * (.1 + Math.random() * .32), kind = KINDS[rnd(KINDS.length)]) => { K.push({ x: tx + (Math.random() - .5) * W0 * .12, y: H0 + 10, tx, ty, t: 0, d: .75 + Math.random() * .3, kind, c: FIRE[rnd(4)] }); if (sfx && Math.random() < .55) Show.pop('up', tx / W0 * 2 - 1, .16 * sinceVol()); };
  const paper = n => { for (let i = 0; i < n; i++) C.push({ x: Math.random() * W0, y: -20 - Math.random() * H0 * .8, vy: 70 + Math.random() * 110, a: Math.random() * 6, w: 5 + Math.random() * 7, h: 9 + Math.random() * 9, s: 2 + Math.random() * 5, c: FIRE[rnd(FIRE.length)], d: Math.random() * 6 }); };
  const step = dt => {
    /* الأثر: اللي اترسم قبل كده بيبهت بالراحة بدل ما يتمسح */
    x.globalCompositeOperation = 'destination-out'; x.globalAlpha = 1; x.fillStyle = `rgba(0,0,0,${Math.min(.9, 1 - .0009 ** dt)})`; x.fillRect(0, 0, W0, H0);
    x.globalCompositeOperation = 'lighter';
    K = K.filter(k => { k.t += dt / k.d; const e = 1 - (1 - Math.min(1, k.t)) ** 2, px = k.x + (k.tx - k.x) * e, py = H0 + 10 + (k.ty - H0 - 10) * e; x.globalAlpha = 1; x.drawImage(glow(k.c), px - 9, py - 9, 18, 18); if (Math.random() < .6) spark(px, py, (Math.random() - .5) * 30, 40, .4, '#ffcf3f', 5, 80); if (k.t >= 1) { burst(k.tx, k.ty, k.kind, show && since() < 6 ? 1.15 : 1); return false; } return true; });
    const drag = Math.exp(-1.7 * dt), born = [];
    P = P.filter(p => { p.l -= dt; if (p.l <= 0) { if (p.pop && Math.random() < .6) born.push(p); return false; } p.vx *= drag; p.vy = p.vy * drag + p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; const k = p.l / p.m, s = p.s * (p.g ? .5 + k * .7 : 1); x.globalAlpha = Math.min(1, k * 1.6) * (p.tw && Math.random() < .35 ? .25 : 1); x.drawImage(glow(p.c), p.x - s, p.y - s, s * 2, s * 2); return true; });
    for (const p of born) for (let i = 0; i < 4; i++) spark(p.x, p.y, (Math.random() - .5) * 160, (Math.random() - .5) * 160, .3, '#fff1e4', 6, 30);
    if (C.length) { x.globalCompositeOperation = 'source-over'; C = C.filter(c => { c.y += c.vy * dt; c.a += c.s * dt; if (c.y > H0 + 20) return false; x.globalAlpha = .95; x.fillStyle = c.c; x.save(); x.translate(c.x + Math.sin(c.a * .7 + c.d) * 18, c.y); x.rotate(c.a * .5); x.scale(1, Math.cos(c.a)); x.fillRect(-c.w / 2, -c.h / 2, c.w, c.h); x.restore(); return true; }); }
    x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
  };
  const plan = () => {
    const s = since(); if (!show) { rocket(); return 420 + Math.random() * 520; }
    if (s < 12) { rocket(); if (Math.random() < .55) rocket(); return 260 + Math.random() * 260; }
    if (s < 60) { rocket(); if (Math.random() < .2) for (let i = 0; i < 4; i++) rocket(W0 * (.14 + i * .24), H0 * .2, 'willow'); return 520 + Math.random() * 600; }
    rocket(); return 1100 + Math.random() * 1200;
  };
  size(); addEventListener('resize', size); t0 = performance.now();
  if (calm()) { for (const [a, b, k] of [[.2, .22, 'ball'], [.8, .2, 'star'], [.5, .12, 'ring'], [.14, .5, 'heart'], [.86, .52, 'ball']]) burst(W0 * a, H0 * b, k); for (let i = 0; i < 14; i++) step(.03); return () => removeEventListener('resize', size); }
  if (show) { [[.5, .3, 'ball', 1.7], [.2, .28, 'ring', 1.2], [.8, .28, 'ring', 1.2]].forEach(b => burst(W0 * b[0], H0 * b[1], b[2], b[3])); }
  if (confetti) paper(weak ? 70 : 130);
  const tick = t => {
    const raw = (t - last) / 1000 || .016, dt = Math.min(.04, raw); last = t;
    /* جهاز بطيء؟ نقلل عدد الشرر بدل ما الصورة تقطّع */
    slow = slow * .95 + raw * .05; if (slow > .034 && load > .4) load -= .01;
    if (t > next) next = t + plan() / Math.max(.6, load); if (confetti && since() < 40 && C.length < (weak ? 35 : 60)) paper(15);
    step(dt); raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);
  return () => { cancelAnimationFrame(raf); removeEventListener('resize', size); };
}

/* ===== شاشة العد التنازلي ===== */
const COUNT = ['', 'واحد', 'اتنين', 'تلاتة', 'أربعة', 'خمسة', 'ستة', 'سبعة', 'تمانية', 'تسعة', 'عشرة'];
SHOWS.countdown = { n: 'العد التنازلي', pts: 0, mount(el) {
  let zero = MIDNIGHT, test = false, id = 0, names = 0, stopFx = null, last = null, lock = null, over = false, dead = false;
  const awake = () => { if (!document.hidden) try { navigator.wakeLock?.request('screen').then(l => { if (dead) l.release(); else lock = l; }, () => {}); } catch {} };
  const two = n => String(n).padStart(2, '0'), left = () => (zero - Store.now()) / 1000;
  const wake = () => { Snd.wake(); };
  /* الشريط كله بيمشي مع ساعة السيرفر: ١٠ ثواني قبل نص الليل = أوله */
  const tape = () => { const s = left(); if (!Show.src && s <= 10) Show.start(over && s < -120 ? Show.LOOP : 10 - s); };
  const hush = () => { const e = el.querySelector('#hush'); if (e) e.hidden = Show.on(); };
  const sound = `<p id="hush" class="hush" hidden>دوس على الشاشة عشان الصوت يشتغل</p>`;
  const party = () => {
    over = true; el.className = 'yay';
    el.innerHTML = `<canvas id="sky"></canvas><i class="flash"></i><p class="digits y27" aria-label="٢٠٢٧">${[...'٢٠٢٧'].map((c, i) => `<span style="--i:${i}">${c}</span>`).join('')}</p><p class="huge hny">كل سنة وانتم طيبين</p><p class="mid nm27" id="wish" aria-hidden="true"></p>${sound}<div class="row">${btn('mute', Show.quiet ? 'شغّل الصوت' : 'اكتم الصوت', 'line')}${test ? btn('back', 'رجوع للعد الحقيقي', 'line') : ''}</div>`;
    stopFx = fireworks(el.querySelector('#sky'), { show: true, sfx: true, confetti: true });
    if (!Show.tape && Show.on() && !Show.quiet) { Snd.boom(); setTimeout(() => { if (over && !dead && !Show.src) Snd.play(); }, 700); }
    /* اسم كل واحد بيعدّي مع الاحتفال */
    const l = shuffle(coming()); let k = 0; const show = () => { const e = el.querySelector('#wish'), p = l[k++ % l.length]; if (e && p) e.innerHTML = `<b style="--c:${p.c}">${esc(p.n)}</b>`; }; show(); names = setInterval(show, 2200);
  };
  const ten = s => {
    if (!el.querySelector('.ten')) { el.className = 'final10'; el.innerHTML = `<div class="ten"><div class="rays"></div><svg viewBox="0 0 200 200" aria-hidden="true"><circle class="rail" cx="100" cy="100" r="92"/><circle class="arc" cx="100" cy="100" r="92" pathLength="10"/></svg><div id="num"></div></div>${sound}`; }
    const c = FIRE[s % 8]; el.style.setProperty('--h', c); el.style.setProperty('--k', (10 - s) / 10); el.querySelector('.arc').style.strokeDashoffset = 10 - s;
    el.querySelector('#num').innerHTML = `<i class="wave"></i><p class="digits">${ar(s)}</p><p class="word">${COUNT[s]}</p>`;
    if (!Show.src && !Show.tape && !Show.quiet && Show.on()) Snd.beep(s <= 3 ? 990 : 740, .22, 'triangle', .3);
  };
  const tick = () => {
    hush(); tape(); if (over) return;
    const s = Math.max(0, Math.ceil(left())); if (s === last) return; last = s;
    if (!s) return party();
    if (s <= 10) return ten(s);
    if (s <= 60) { if (!el.querySelector('#minute')) el.innerHTML = `<p class="mid">آخر دقيقة في ٢٠٢٦</p><p class="digits" id="minute"></p>${sound}`; el.querySelector('#minute').textContent = ar(s); return; }
    const d = Math.floor(s / 86400), h = Math.floor(s / 3600) % 24;
    if (!el.querySelector('#left')) el.innerHTML = `<p class="mid">فاضل على ٢٠٢٧</p><p class="digits" id="left" dir="ltr" style="font-size:min(24vw,58vh)"></p><p class="hint" id="days"></p><div class="row">${btn('test', 'جرّب آخر ١٠ ثواني')}</div>${sound}`;
    el.querySelector('#left').textContent = ar(`${two(h)}:${two(Math.floor(s / 60) % 60)}:${two(s % 60)}`);
    el.querySelector('#days').textContent = d ? `و ${ar(d)} ${d > 2 && d < 11 ? 'أيام' : 'يوم'}` : '';
  };
  const run = () => { clearInterval(id); clearInterval(names); stopFx?.(); stopFx = null; Snd.stop(); Show.stop(); last = null; over = false; el.className = ''; el.innerHTML = ''; tick(); id = setInterval(tick, 50); };
  on(el, {
    async test(_, b) { b.disabled = true; b.textContent = 'بنجهّز الصوت…'; await Promise.race([Show.load(), new Promise(r => setTimeout(r, 6000))]); if (dead) return; test = true; zero = Store.now() + 10900; run(); },
    back() { test = false; zero = MIDNIGHT; run(); },
    mute(_, b) { const q = !Show.quiet; Show.mute(q); if (q) Snd.stop(); else if (!Show.src && over) Snd.play(); b.textContent = q ? 'شغّل الصوت' : 'اكتم الصوت'; },
  });
  document.addEventListener('visibilitychange', awake); el.addEventListener('pointerdown', wake); awake(); Show.quiet = false; Show.load(); run();
  return () => { dead = true; clearInterval(id); clearInterval(names); stopFx?.(); Snd.stop(); Show.stop(); el.className = ''; el.removeAttribute('style'); document.removeEventListener('visibilitychange', awake); el.removeEventListener('pointerdown', wake); lock?.release?.(); };
} };
