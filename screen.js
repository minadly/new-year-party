/* ألعاب الشاشة: التلفزيون هو الملعب، والموبايل هو الدراع. مبنية على ROOM في rooms.js */
GAMES.push(
  { id: 'race', n: 'سباق الموبايلات', c: '#ffcf3f', meta: 'دوس أسرع توصل أول', svg: `<path d="M4 16h56M4 32h56M4 48h56" stroke="${W}" stroke-width="3"/><circle cx="42" cy="16" r="8" fill="${W}"/><circle cx="24" cy="32" r="8" fill="#c22a45"/><circle cx="33" cy="48" r="8" fill="#0f6e63"/><path d="M55 6v52" stroke="${I}" stroke-width="5" stroke-dasharray="6 5"/>` },
  { id: 'tug', n: 'شد الحبل', c: '#ff8a65', meta: 'فريقين، ١٥ ثانية', svg: `<path d="M3 32h58" stroke="${W}" stroke-width="6"/><path d="M27 22h10v26l-5-6-5 6z" fill="${I}"/><circle cx="10" cy="22" r="6" fill="${W}"/><circle cx="54" cy="22" r="6" fill="#c22a45"/>` },
  { id: 'light', n: 'نور أحمر، نور أخضر', c: '#35c9b5', meta: 'اتحرك في الأخضر بس', svg: `<rect x="18" y="4" width="28" height="56" rx="10" fill="${W}"/><circle cx="32" cy="20" r="9" fill="#ff4d5e"/><circle cx="32" cy="44" r="9" fill="#45d483"/>` },
  { id: 'draw', n: 'ارسم وخمّن', c: '#ffb3c7', meta: 'الرسمة على التلفزيون', svg: `<rect x="5" y="8" width="54" height="40" rx="5" fill="${I}"/><path d="M13 38c6-16 12-16 16-6s9 6 13-8" stroke="#c22a45" stroke-width="4.500" fill="none" stroke-linecap="round"/><path d="M40 54L56 30l6 4-16 24-8 3z" fill="${W}"/>` },
  { id: 'letters', n: 'اكتشف الجملة', c: '#9ad7ff', meta: 'الحروف بتظهر واحدة واحدة', svg: [0, 1, 2].map(r => [0, 1, 2].map(c => `<rect x="${5 + c * 19}" y="${5 + r * 19}" width="16" height="16" rx="3" fill="${(r * 3 + c) % 4 === 1 ? I : W}"/>`).join('')).join('') },
);
GAMES.push(
  { id: 'voice', n: 'امشي ورا الصوت', c: '#ffcf3f', meta: 'الصوت بيعلى لما تقرّب', svg: `<path d="M6 25h12l15-13v40L18 39H6z" fill="${W}"/><path d="M40 24a11 11 0 0 1 0 16M47 16a22 22 0 0 1 0 32" fill="none" stroke="${W}" stroke-width="5" stroke-linecap="round"/><circle cx="24" cy="32" r="4" fill="${I}"/>` },
  { id: 'class', n: 'الحصة', c: '#35c9b5', meta: 'سبورة، نظري وعملي', svg: `<rect x="4" y="8" width="56" height="38" rx="4" fill="${W}"/><rect x="9" y="13" width="46" height="28" fill="#1c5a43"/><path d="M16 22h18M16 30h28" stroke="${I}" stroke-width="3.500" stroke-linecap="round"/><path d="M18 46l-6 12M46 46l6 12" stroke="${W}" stroke-width="5" stroke-linecap="round"/>` },
  { id: 'dictee', n: 'إملاء', c: '#fff1e4', meta: 'مين همزته صح؟', svg: `<rect x="8" y="5" width="40" height="54" rx="4" fill="${W}"/><path d="M15 18h26M15 28h26M15 38h16" stroke="${I}" stroke-width="3" stroke-linecap="round"/><path d="M36 50l20-26 6 5-20 25-8 3z" fill="#c22a45"/>` },
);
SETS.unshift(['screen', 'على شاشة التلفزيون', 'افتحوا «شاشة التلفزيون» الأول. اللعبة بتظهر عليها كبيرة، وكل واحد يلعب من موبايله.', ['voice', 'class', 'dictee', 'draw', 'letters', 'race', 'tug', 'light']]);

/* أسئلة الحصة من عندنا. العملي مالوش إجابة واحدة: الفصل يحكم */
const SCHOOL = {
  'عربي': [['جمع «مرآة» إيه؟', 'مرايا'], ['مفرد «أفئدة» إيه؟', 'فؤاد'], ['اسم «كان» مرفوع ولا منصوب؟', 'مرفوع'], ['اسم «إنّ» مرفوع ولا منصوب؟', 'منصوب'], ['المفعول به مرفوع ولا منصوب؟', 'منصوب'], ['مين أمير الشعراء؟', 'أحمد شوقي'], ['مين شاعر النيل؟', 'حافظ إبراهيم'], ['مين قال «الخيل والليل والبيداء تعرفني»؟', 'المتنبي'], ['«الـ» في كلمة «الشمس» شمسية ولا قمرية؟', 'شمسية']],
  'علوم': [['النبات بيعمل أكله بعملية اسمها إيه؟', 'البناء الضوئي'], ['المياه بتغلي عند كام درجة؟', '١٠٠ مئوية'], ['القلب فيه كام حجرة؟', '٤'], ['الإنسان البالغ عنده كام سنة في بقه؟', '٣٢'], ['الرمز الكيميائي للمياه؟', 'H₂O'], ['أكبر عضو في جسم الإنسان؟', 'الجلد'], ['مين بينقل الأكسجين في الدم؟', 'كرات الدم الحمرا'], ['مين أسرع: الصوت ولا الضوء؟', 'الضوء'], ['القمر بينوّر من نفسه؟', 'لأ، بيعكس ضوء الشمس']],
  'دراسات': [['مين الملك اللي وحّد القطرين؟', 'الملك مينا (نارمر)'], ['مين زعيم ثورة ١٩١٩؟', 'سعد زغلول'], ['قناة السويس اتأممت سنة كام؟', '١٩٥٦'], ['مين بيحد مصر من الغرب؟', 'ليبيا'], ['خط عرض صفر اسمه إيه؟', 'خط الاستواء'], ['مين قائد معركة حطين؟', 'صلاح الدين الأيوبي'], ['أعلى جبل في مصر؟', 'جبل سانت كاترين'], ['أطول نهر في أوروبا؟', 'الفولجا'], ['حرب أكتوبر كانت سنة كام؟', '١٩٧٣']],
  'حساب': [['٧ × ٨ بكام؟', '٥٦'], ['١٢ × ١٢ بكام؟', '١٤٤'], ['الجذر التربيعي لـ ٨١؟', '٩'], ['مجموع زوايا المثلث كام؟', '١٨٠ درجة'], ['مساحة المستطيل إزاي؟', 'الطول × العرض'], ['«ط» بكام تقريبًا؟', '٣٫١٤ أو ٢٢ على ٧'], ['نص ربع الـ ١٠٠ كام؟', '١٢ ونص'], ['١٥٪ من ٢٠٠ كام؟', '٣٠'], ['٩ × ٦ + ٤ بكام؟', '٥٨']],
  'إنجليزي': [['ماضي go إيه؟', 'went'], ['جمع child إيه؟', 'children'], ['جمع mouse إيه؟', 'mice'], ['عكس cheap إيه؟', 'expensive'], ['a ولا an قبل hour؟', 'an'], ['التصريف التالت لـ write؟', 'written'], ['اتهجّى beautiful', 'b-e-a-u-t-i-f-u-l'], ['يعني إيه eagle؟', 'نسر'], ['اتهجّى Wednesday', 'W-e-d-n-e-s-d-a-y']],
  'عملي': [['قول جدول ٧ كله من غير ولا غلطة', 'الفصل يحكم'], ['ارسم خريطة مصر من الذاكرة على ورقة', 'الفصل يحكم'], ['قود طابور الصباح وتمرين الصباح للفصل', 'الفصل يحكم'], ['قلّد مدرّس كان بيدّيلك لحد ما نعرف مادته', 'الفصل يحكم'], ['قول أحسن عذر عشان ما عملتش الواجب', 'الفصل يحكم'], ['قول ٥ عواصم في ١٠ ثواني', 'الفصل يعد عليه'], ['ارسم دايرة مظبوطة بإيدك التانية', 'الفصل يحكم'], ['قول «أنا جعان وعايز أروّح» بالفصحى زي المذيعين', 'الفصل يحكم'], ['عدّ من ١٠٠ لتحت سبعة سبعة، ٥ مرات', '٩٣، ٨٦، ٧٩، ٧٢، ٦٥'], ['اشرح للفصل ليه السما زرقا في نص دقيقة', 'ضوء الشمس بيتبعتر في الهوا، والأزرق بيتبعتر أكتر']],
};
const num = a => (typeof a?.v === 'number' ? a.v : 0);
/* الدوسات بتتجمع على الموبايل وتتبعت كل شوية */
const flush = c => { const { L } = c; if (L.n != null && L.n !== L.sent && Date.now() - (L.at || 0) > 600) { L.sent = L.n; L.at = Date.now(); c.say(L.n); } };
const waiting = R => Store.now() < R.go;
const padBtn = (t, cls = '') => `<button class="buzz ${cls}" data-g="tap">${t}</button><p class="digits sm" id="mine"></p>`;
const lanes = R => `<ul class="lanes">${byId(R.ids).map(p => `<li style="--c:${p.c}"><span>${p.n}</span><div><i data-lane="${p.id}"></i></div></li>`).join('')}</ul>`;
const paintLanes = (el, R, A, goal) => { for (const e of el.querySelectorAll('[data-lane]')) { const w = Math.min(100, num(A.find(a => a.p.id === e.dataset.lane)) / goal * 100) + '%'; if (e.style.width !== w) e.style.width = w; } };
const podium = (A, goal) => { const l = [...A].sort((a, b) => num(b) - num(a) || a.t - b.t); return `<ol class="top">${l.slice(0, 5).map(a => `<li><span>${a.p.n}</span><b>${ar(Math.round(num(a) / goal * 100))}٪</b></li>`).join('')}</ol>`; };
const firstIn = (A, goal) => A.filter(a => num(a) >= goal).sort((a, b) => a.t - b.t)[0];

/* ===== سباق ===== */
{ const GOAL = 100, MAX = 60000, over = (R, A) => R.ph === 'play' && (!!firstIn(A, GOAL) || Store.now() > R.go + MAX), how = 'كل ما تدوس أسرع، اللي باسمك على التلفزيون يجري أسرع. أول واحد يوصل ياخد نقطتين.';
  const done = (R, A) => { const f = firstIn(A, GOAL); return `<p class="huge">${f ? `${f.p.n} وصل الأول!` : 'الوقت خلص، ومحدش وصل'}</p>${podium(A, GOAL)}`; };
  ROOM('race', { view(c) { const { R, A, me } = c; if (!R || R.ph === 'lobby') return lobby(c, 2, how); if (over(R, A)) return `${done(R, A)}${btn('room', 'سباق جديد، الكل يدخل', 'big')}${btn('again', 'نفس اللاعيبة تاني', 'line')}`; if (waiting(R)) return `<p class="mid">استعد</p>${clockTag(R.go)}`; return R.ids.includes(me) ? `<p class="hint">بص على التلفزيون ودوس!</p>${padBtn('دوس!', 'hot')}` : `<p class="hint">السباق شغّال. ادخل اللي بعده.</p>${lanes(R)}`; },
    paint(el, c) { const e = el.querySelector('#mine'); if (e) e.textContent = ar(Math.min(100, c.L.n || 0)) + '٪'; if (c.R?.ids) paintLanes(el, c.R, c.A, GOAL); },
    auto(c) { const { R, A, me, L } = c; if (R?.ph !== 'play') return; flush(c); const f = firstIn(A, GOAL); if (f?.p.id === me && !L.paid && sureOf(L, 'w' + R.n)) { L.paid = 1; point('race', R.r, me, 2, '-' + R.n); } if (R.n !== L.round) { L.round = R.n; L.n = 0; L.sent = 0; L.paid = 0; } },
    do: { ...lobbyDo, begin: c => c.set({ ph: 'play', n: 1, ids: c.A.map(a => a.p.id), go: Store.now() + 5000 }), again: c => { if (over(c.R, c.A)) c.set({ n: c.R.n + 1, go: Store.now() + 5000 }); },
      tap: c => { if (waiting(c.R) || c.L.n >= GOAL) return; c.L.n = (c.L.n || 0) + 1; if (c.L.n === GOAL) c.L.at = 0; } },
    tv: (R, A) => R.ph === 'lobby' ? lobbyTv(R, A, 2) : over(R, A) ? done(R, A) : `${waiting(R) ? clockTag(R.go) : '<p class="mid">دوسوا!</p>'}${lanes(R)}`,
  }); }

/* ===== شد الحبل ===== */
{ const how = 'الموقع بيقسمكم فريقين. ١٥ ثانية دوس، والفريق الأقوى يشد الحبل. كل واحد في الفريق الكسبان ياخد نقطة.', MS = 15000;
  const sum = (A, t) => A.filter(a => t.includes(a.p.id)).reduce((n, a) => n + num(a), 0) / Math.max(1, t.length), over = R => Store.now() > R.go + MS + 1800;
  const teams = R => `<div class="teams"><p style="--c:var(--sun)">${names(byId(R.t1))}</p><p style="--c:var(--teal)">${names(byId(R.t2))}</p></div>`;
  const rope = R => `<div class="rope"><i data-rope></i></div>${teams(R)}`;
  const res = (R, A) => { const a = sum(A, R.t1), b = sum(A, R.t2); return `<p class="huge">${a === b ? 'تعادل!' : 'كسبوا: ' + names(byId(a > b ? R.t1 : R.t2))}</p>`; };
  ROOM('tug', { view(c) { const { R, A, me } = c; if (!R || R.ph === 'lobby') return lobby(c, 2, how); if (over(R)) return `${res(R, A)}${btn('room', 'دور جديد، الكل يدخل', 'big')}${btn('begin2', 'نفس اللاعيبة تاني', 'line')}`; if (waiting(R)) return `<p class="mid">${R.t1.includes(me) ? 'انت مع: ' + names(byId(R.t1)) : R.t2.includes(me) ? 'انت مع: ' + names(byId(R.t2)) : 'اتفرج'}</p>${clockTag(R.go)}`; if (Store.now() > R.go + MS) return '<p class="huge">وقفوا!</p>'; return [...R.t1, ...R.t2].includes(me) ? `${clockTag(R.go + MS)}<button class="buzz ${R.t1.includes(me) ? 'sunny' : 'tealy'}" data-g="tap">شد!</button>` : rope(R); },
    paint(el, c) { const e = el.querySelector('[data-rope]'); if (!e || !c.R?.t1) return; const a = sum(c.A, c.R.t1), b = sum(c.A, c.R.t2), x = Math.max(-46, Math.min(46, (b - a) / Math.max(8, a + b) * 160)); e.style.insetInlineStart = `${50 + x}%`; },
    auto(c) { const { R, A, me, L } = c; if (R?.ph !== 'play') return; if (R.n !== L.round) { L.round = R.n; L.n = 0; L.sent = 0; L.paid = 0; } flush(c); if (over(R) && !L.paid) { L.paid = 1; const a = sum(A, R.t1), b = sum(A, R.t2), w = a === b ? [] : a > b ? R.t1 : R.t2; if (w.includes(me) && Store.now() < R.go + MS + 60000) point('tug', R.r, me, 1, `-${R.n}-${me}`); } },
    do: { ...lobbyDo, begin: c => { const l = shuffle(c.A.map(a => a.p.id)), h = Math.ceil(l.length / 2); c.set({ ph: 'play', n: 1, t1: l.slice(0, h), t2: l.slice(h), go: Store.now() + 6000 }); }, begin2: c => { const l = shuffle([...c.R.t1, ...c.R.t2]), h = Math.ceil(l.length / 2); if (over(c.R)) c.set({ n: c.R.n + 1, t1: l.slice(0, h), t2: l.slice(h), go: Store.now() + 6000 }); },
      tap: c => { const t = Store.now(); if (t >= c.R.go && t <= c.R.go + MS) c.L.n = (c.L.n || 0) + 1; } },
    tv: (R, A) => R.ph === 'lobby' ? lobbyTv(R, A, 2) : over(R) ? `${res(R, A)}${rope(R)}` : `${waiting(R) ? clockTag(R.go) : Store.now() > R.go + MS ? '<p class="digits sm">وقفوا!</p>' : clockTag(R.go + MS)}${rope(R)}`,
  }); }

/* ===== نور أحمر، نور أخضر: مواعيد النور متحددة من الأول، فبتتغيّر عند الكل في نفس اللحظة ===== */
{ const GOAL = 50, MAX = 90000, over = (R, A) => R.ph === 'play' && (!!firstIn(A, GOAL) || Store.now() > R.go + MAX), how = 'دوس في النور الأخضر عشان تتقدم. لو دست والنور أحمر، ترجع ورا كتير. أول واحد يوصل ياخد نقطتين.';
  /* 1 = أخضر ، 0 = أحمر */
  const lamp = R => { let t = R.go, g = 1; const n = Store.now(); for (const d of R.sw) { t += d * 100; if (n < t) return { g, since: t - d * 100 }; g = 1 - g; } return { g: 1, since: t }; };
  const done = A => { const f = firstIn(A, GOAL); return `<p class="huge">${f ? `${f.p.n} وصل الأول!` : 'الوقت خلص، ومحدش وصل'}</p>${podium(A, GOAL)}`; };
  const sched = () => Array.from({ length: 40 }, (_, i) => i % 2 ? 14 + rnd(16) : 18 + rnd(26));
  ROOM('light', { view(c) { const { R, A, me } = c; if (!R || R.ph === 'lobby') return lobby(c, 2, how); if (over(R, A)) return `${done(A)}${btn('room', 'دور جديد، الكل يدخل', 'big')}${btn('again', 'نفس اللاعيبة تاني', 'line')}`; if (waiting(R)) return `<p class="mid">استعد</p>${clockTag(R.go)}`; if (!R.ids.includes(me)) return lanes(R); return lamp(R).g ? padBtn('امشي!', 'go') : padBtn('اقف!'); },
    paint(el, c) { const e = el.querySelector('#mine'); if (e) e.textContent = ar(Math.round((c.L.n || 0) / GOAL * 100)) + '٪'; if (c.R?.ids) paintLanes(el, c.R, c.A, GOAL); },
    auto(c) { const { R, A, me, L } = c; if (R?.ph !== 'play') return; if (R.n !== L.round) { L.round = R.n; L.n = 0; L.sent = 0; L.paid = 0; } flush(c); if (firstIn(A, GOAL)?.p.id === me && !L.paid && sureOf(L, 'w' + R.n)) { L.paid = 1; point('light', R.r, me, 2, '-' + R.n); } },
    do: { ...lobbyDo, begin: c => c.set({ ph: 'play', n: 1, ids: c.A.map(a => a.p.id), go: Store.now() + 5000, sw: sched() }), again: c => { if (over(c.R, c.A)) c.set({ n: c.R.n + 1, go: Store.now() + 5000, sw: sched() }); },
      tap: c => { const { R, L } = c; if (waiting(R) || L.n >= GOAL) return; const l = lamp(R); if (l.g) { L.n = (L.n || 0) + 1; if (L.n === GOAL) L.at = 0; } else if (Store.now() - l.since > 450) { L.n = Math.max(0, (L.n || 0) - 10); Snd.beep(180, .2, 'square', .15); } } },
    tv: (R, A) => R.ph === 'lobby' ? lobbyTv(R, A, 2) : over(R, A) ? done(A) : waiting(R) ? `${clockTag(R.go)}${lanes(R)}` : `<div class="lamp ${lamp(R).g ? 'g' : 'r'}">${lamp(R).g ? 'امشوا!' : 'اقفوا!'}</div>${lanes(R)}`,
  }); }

/* ===== امشي ورا الصوت: الكل عارف المطلوب إلا اللاعب، والصوت بيوجّهه ===== */
{ const how = 'واحد يطلع بره الأوضة، والباقي يشوف المطلوب منه على موبايله. لما يرجع، كله يعمل «أووووه» بصوته: تعلى كل ما يقرّب من المطلوب، وتوطى لما يبعد. لو عملها في أول دقيقة ياخد نقطتين، وبعدها نقطة.', MS = 120000, KEEP = 12000;
  const H = ['بعيد', 'بيقرّب', 'قريب قوي', 'أيوه كده!'], word = R => unseal(R.sec).w, over = R => R.ph === 'play' && Store.now() >= R.end;
  /* رأي كل واحد بيعيش ١٢ ثانية، عشان الصوت يمشي مع اللحظة */
  const hot = a => num(a) && Store.now() - a.t < KEEP ? num(a) : 0;
  const level = (R, A) => { const l = A.filter(a => a.p.id !== R.host).map(hot).filter(Boolean); return l.length ? l.reduce((n, x) => n + x, 0) / l.length / 4 : 0; };
  const meter = '<div class="heat"><i data-heat></i></div>';
  const res = R => `<p class="hint">المطلوب كان</p>${Q(word(R))}<p class="mid">${R.p ? `${nameOf(R.host)} عملها، ومعاه ${R.p === 2 ? 'نقطتين' : 'نقطة'}!` : 'الوقت خلص، والصوت ما وصّلوش'}</p>`;
  ROOM('voice', { view(c) { const { R, me, L } = c; if (!R) return `<p class="hint">${how}</p>${btn('take', 'أنا اللي هطلع بره', 'big')}`; const mine = R.host === me;
      if (R.ph === 'done' || over(R)) return `${res(R)}${btn('take', mine ? 'أنا تاني' : 'أنا اللي هطلع بعده', 'big')}`;
      if (R.ph === 'open') return mine ? `<p class="huge">اطلع بره الأوضة</p><p class="hint">هما بيشوفوا المطلوب منك. ارجع لما ينادوك، وامشي ورا صوتهم.</p>${btn('drop', 'إلغي الدور', 'line')}`
        : `<p class="hint">المطلوب من ${nameOf(R.host)}. ما تقولوش بصوت عالي.</p>${Q(word(R))}${btn('go', 'جاهزين، ينادوه', 'big')}<div class="row">${btn('swap', 'غيّرها', 'line')}${btn('drop', 'إلغي الدور', 'line')}</div><p class="hint">أو اكتبوا حاجة من عندكم:</p>${guessBox.replace('خمّن', 'خلّيها دي').replace('تخمينك', 'المطلوب').replace('maxlength="50"', 'maxlength="70"')}`;
      if (mine) return `<p class="huge">اسمع ودوّر</p><p class="hint">الصوت بيعلى؟ انت ماشي صح. بيوطى؟ جرّب حاجة تانية.</p>${meter}${clockTag(R.end)}`;
      const my = c.mine ? hot(c.mine) : 0;
      return `<p class="hint">المطلوب من ${nameOf(R.host)}</p><p class="mid">${esc(word(R))}</p><div class="opts heats">${H.map((t, i) => `<button data-g="heat" data-v="${i + 1}" class="h${i + 1}" aria-pressed="${my === i + 1}">${t}</button>`).join('')}</div>${meter}<p class="hint">أووووه بصوتكم، ودوسوا هنا عشان التلفزيون يعلى معاكم.</p><div class="row">${btn('did', L.sure ? 'متأكد؟ دوس تاني' : 'عملها!', L.sure ? 'big' : 'big line')}<p class="mid" data-end="${R.end}"></p></div>`; },
    paint(el, c) { const { R, A, me } = c, e = el.querySelector('[data-heat]'); if (R?.ph === 'open') bindGuess(el); if (!e || !R) return; const v = level(R, A), w = Math.round(v * 100) + '%'; if (e.style.width !== w) e.style.width = w; if (me === 'tv' && UI.tvOn && !stage) Snd.hum(v); },
    do: { take: c => { const { R } = c; if (R && (R.ph === 'open' || (R.ph === 'play' && !over(R)))) return; c.open({ sec: seal({ w: draw('voice', G.voice) }), end: 0, p: 0 }); }, swap: c => { if (c.R.ph === 'open') c.set({ sec: seal({ w: draw('voice', G.voice) }) }); },
      guess: c => { const s = document.querySelector('#play #gs')?.value.trim(); if (s && c.R.ph === 'open') c.set({ sec: seal({ w: s.slice(0, 70) }) }); }, drop: c => { if (c.R.ph === 'open') c.set({ r: '' }); },
      go: c => { if (c.R.ph === 'open') c.set({ ph: 'play', end: Store.now() + MS }); }, heat: (c, v) => { c.L.sure = 0; if (!over(c.R)) c.say(+v); },
      did: c => { const { R, L } = c; if (R.ph !== 'play' || over(R)) return; if (!L.sure) { L.sure = 1; return; } const p = Store.now() < R.end - MS / 2 ? 2 : 1; point('voice', R.r, R.host, p); c.set({ ph: 'done', p }); Snd.beep(1047, .3); } },
    tv: R => R.ph === 'done' || over(R) ? res(R) : R.ph === 'open' ? `<p class="huge">الدور على ${nameOf(R.host)}، بره الأوضة!</p><p class="mid">الباقي: المطلوب منه على موبايلاتكم</p>` : `<p class="huge">${nameOf(R.host)} بيدوّر</p>${meter}${clockTag(R.end)}<p class="hint">أووووه! علّوا كل ما يقرّب</p>`,
  }); }

/* ===== التخمين بالكتابة: أول إجابة صح بتتحسب لوحدها ===== */
const plain = s => Santa.norm(s).replace(/[^\u0621-\u064A0-9 ]/g, '').split(' ').map(w => w.replace(/^ال(?=..)/, '')).join('');
const guessBox = '<div class="row guess"><input id="gs" maxlength="50" autocomplete="off" enterkeyhint="send" aria-label="تخمينك"><button class="btn" data-g="guess">خمّن</button></div>';
const bindGuess = el => { const i = el.querySelector('#gs'); if (i && !i.dataset.b) { i.dataset.b = 1; i.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); el.querySelector('[data-g=guess]').click(); } }; } };
const winner = A => A.filter(a => a.v?.ok).sort((a, b) => a.t - b.t)[0];
const tries = A => `<ul class="claims" data-tries>${A.filter(a => a.v?.s && !a.v.ok).map(a => `<li>${a.p.n}: ${esc(a.v.s)}</li>`).join('')}</ul>`;
const takeGuess = (c, el, word, p = 1) => { const i = document.querySelector('#play #gs'), s = i?.value.trim(); if (!s) return; const ok = plain(s) === plain(word); c.say({ s: s.slice(0, 50), ok, p }); if (!ok) { i.value = ''; i.focus(); toast('لأ، جرّب تاني'); } else Snd.beep(1047, .3); };

/* ===== ارسم وخمّن ===== */
{ const PENS = ['#3a0616', '#e23b4e', '#1b7fd1', '#1c8a55', '#f0a400'], how = 'واحد يرسم الكلمة على موبايله، والرسمة تظهر على التلفزيون. الباقي يكتب تخمينه، وأول واحد يعرفها ياخد نقطة، واللي رسم كمان.', MS = 90000;
  /* الخط: رقم اللون، وبعدين كل نقطة ٤ حروف (س ص من ٠ لـ ٩٩٩) */
  const enc = v => Math.max(0, Math.min(999, Math.round(v * 999))).toString(36).padStart(2, '0'), text = st => st.map(s => s.c + s.p.map(([x, y]) => enc(x) + enc(y)).join('')).join(',');
  const load = r => { let s = ''; for (let k = 0; k < 8; k++) { const d = Store.get('meta', 'draw' + k); if (d.r !== r || !d.s) break; s += d.s; } return s; };
  const parse = s => s ? s.split(',').map(x => ({ c: +x[0] || 0, p: (x.slice(1).match(/.{4}/g) || []).map(q => [parseInt(q.slice(0, 2), 36) / 999, parseInt(q.slice(2), 36) / 999]) })) : [];
  const render2 = (cv, st) => { const w = cv.clientWidth * Math.min(2, devicePixelRatio || 1) | 0; if (!w) return; if (cv.width !== w) { cv.width = w; cv.height = w * .75; } const x = cv.getContext('2d'), W1 = cv.width, H1 = cv.height; x.clearRect(0, 0, W1, H1); x.lineWidth = W1 * .013; x.lineCap = x.lineJoin = 'round';
    for (const { c, p } of st) { if (!p.length) continue; x.strokeStyle = PENS[c] || PENS[0]; x.beginPath(); x.moveTo(p[0][0] * W1, p[0][1] * H1); if (p.length === 1) x.lineTo(p[0][0] * W1 + .1, p[0][1] * H1); for (let i = 1; i < p.length; i++) { const a = p[i - 1], b = p[i]; x.quadraticCurveTo(a[0] * W1, a[1] * H1, (a[0] + b[0]) / 2 * W1, (a[1] + b[1]) / 2 * H1); } const e = p[p.length - 1]; x.lineTo(e[0] * W1, e[1] * H1); x.stroke(); } };
  const over = (R, A) => R.ph === 'play' && (!!winner(A) || Store.now() >= R.end), word = R => unseal(R.sec).w;
  const res = (R, A) => { const w = winner(A); return `<canvas class="sketch" data-see></canvas>${Q(word(R))}<p class="mid">${w ? `${w.p.n} عرفها! نقطة ليه ونقطة لـ ${nameOf(R.host)}` : 'محدش عرفها'}</p>`; };
  const send = (c, all) => { const { R, L } = c, s = text(L.st || []); if (s === L.out || (!all && Date.now() - (L.at || 0) < 700)) return; L.at = Date.now(); L.out = s; L.chunk ??= []; for (let k = 0; k < 8; k++) { const part = s.slice(k * 3600, k * 3600 + 3600); if ((L.chunk[k] ?? '') !== part) { L.chunk[k] = part; Store.put('meta', 'draw' + k, { r: R.r, s: part }); } } };
  ROOM('draw', { view(c) { const { R, A, me, L } = c; if (!R) return `<p class="hint">${how}</p>${btn('take', 'أنا هرسم', 'big')}`; const mine = R.host === me;
      if (over(R, A)) return `${res(R, A)}${btn('take', 'أنا هرسم اللي بعدها', 'big')}`;
      if (R.ph === 'open') return mine ? `<p class="hint">ليك انت بس. ممنوع حروف وأرقام.</p>${Q(word(R))}<div class="row">${btn('go', 'ابدأ الرسم', 'big')}${btn('swap', 'غيّرها', 'line')}</div>` : `<p class="mid">${nameOf(R.host)} هيرسم. استعدوا</p>${btn('take', 'لأ، أنا هرسم', 'line')}`;
      return mine ? `<div class="row"><p class="mid">${esc(word(R))}</p><p class="mid" data-end="${R.end}"></p></div><canvas class="sketch" data-pen></canvas><div class="row pens">${PENS.map((p, i) => `<button data-g="pen" data-v="${i}" style="--c:${p}" aria-label="لون ${ar(i + 1)}" aria-pressed="${(L.pen || 0) === i}"></button>`).join('')}${btn('undo', 'رجّع', 'line')}${btn('wipe', 'امسح', 'line')}</div>` : `<div class="row"><p class="mid">${nameOf(R.host)} بيرسم</p><p class="mid" data-end="${R.end}"></p></div><canvas class="sketch" data-see></canvas>${guessBox}`; },
    paint(el, c) { const { R, L } = c; if (!R) return; bindGuess(el); const see = el.querySelector('[data-see]'); if (see) { const s = load(R.r), k = s + see.clientWidth; if (see.dataset.k !== k) { see.dataset.k = k; render2(see, parse(s)); } }
      const pen = el.querySelector('[data-pen]'); if (pen && !pen.dataset.b) { pen.dataset.b = 1; L.st ??= []; render2(pen, L.st); let cur = null; const at = e => { const r = pen.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; };
        pen.onpointerdown = e => { e.preventDefault(); try { pen.setPointerCapture(e.pointerId); } catch {} cur = { c: L.pen || 0, p: [at(e)] }; L.st.push(cur); render2(pen, L.st); }; pen.onpointermove = e => { if (!cur) return; const p = at(e), q = cur.p[cur.p.length - 1]; if (Math.hypot(p[0] - q[0], p[1] - q[1]) > .012) { cur.p.push(p); render2(pen, L.st); } }; pen.onpointerup = pen.onpointercancel = () => { cur = null; }; } else if (pen && L.dirty) { L.dirty = 0; render2(pen, L.st); } },
    auto(c) { const { R, A, me, L } = c; if (R?.ph !== 'play') return; if (R.host === me && Store.now() < R.end + 1500) send(c); const w = winner(A); if (w && w.p.id === me && !L.paid && sureOf(L, 'w')) { L.paid = 1; point('draw', R.r, me); point('draw', R.r, R.host, 1, '-h'); } },
    do: { take: c => { const { R, A } = c; if (R && R.ph === 'play' && !over(R, A)) return; c.open({ sec: seal({ w: draw('sketch', G.sketch) }), end: 0 }); }, swap: c => c.set({ sec: seal({ w: draw('sketch', G.sketch) }) }), go: c => c.set({ ph: 'play', end: Store.now() + MS }),
      pen: (c, v) => { c.L.pen = +v; }, undo: c => { c.L.st?.pop(); c.L.dirty = 1; }, wipe: c => { if (c.L.st) c.L.st.length = 0; c.L.dirty = 1; }, guess: c => { if (!over(c.R, c.A)) takeGuess(c, 0, word(c.R)); } },
    tv: (R, A) => over(R, A) ? res(R, A) : R.ph === 'open' ? `<p class="huge">${nameOf(R.host)} هيرسم</p><p class="hint">جهّزوا موبايلاتكم تكتبوا التخمين</p>` : `<div class="tvsplit sketchtv"><canvas class="sketch" data-see></canvas><div class="tvmid"><p class="mid">${nameOf(R.host)} بيرسم</p>${clockTag(R.end)}${tries(A)}</div></div>`,
  }); }

/* ===== اكتشف الجملة ===== */
{ const how = 'جملة حروفها مستخبية، وكل ٣ ثواني بيظهر حرف. اكتب الجملة من موبايلك: أول واحد ياخد نقطة، ولو قبل نص الحروف ياخد نقطتين.', EVERY = 3000;
  const shown = (R, t = Store.now()) => Math.max(0, Math.min(R.ord.length, Math.floor((t - R.go) / EVERY) + 1)), text = R => unseal(R.sec).w;
  const over = (R, A) => !!winner(A) || Store.now() > R.go + (R.ord.length + 2) * EVERY;
  const boxes = (R, all) => `<div class="tiles" ${all ? '' : 'data-tiles'}>${text(R).split(' ').map(w => `<span>${[...w].map(x => `<i class="${all ? 'on' : ''}">${all ? x : ''}</i>`).join('')}</span>`).join('')}</div>`;
  const res = (R, A) => { const w = winner(A); return `<p class="hint">${esc(R.cat)}</p>${boxes(R, 1)}<p class="mid">${w ? `${w.p.n} عرفها، ومعاه ${w.v.p === 2 ? 'نقطتين' : 'نقطة'}!` : 'محدش عرفها'}</p>`; };
  ROOM('letters', { view(c) { const { R, A } = c; if (!R) return `<p class="hint">${how}</p>${btn('next', 'ابدأ', 'big')}`; if (over(R, A)) return `${res(R, A)}${btn('next', 'جملة تانية', 'big')}`; return `<p class="hint">${esc(R.cat)}</p>${boxes(R)}${guessBox}`; },
    paint(el, c) { const { R } = c; bindGuess(el); const t = el.querySelector('[data-tiles]'); if (!t || !R) return; const l = [...text(R).replace(/ /g, '')], on1 = new Set(R.ord.slice(0, shown(R))); t.querySelectorAll('i').forEach((e, i) => { const x = on1.has(i) ? l[i] : ''; if (e.textContent !== x) { e.textContent = x; e.classList.toggle('on', !!x); } }); },
    auto(c) { const { R, A, me, L } = c, w = R && winner(A); if (w?.p.id === me && !L.paid && sureOf(L, 'w')) { L.paid = 1; point('letters', R.r, me, w.v.p === 2 ? 2 : 1); } },
    do: { next: c => { if (c.R && !over(c.R, c.A)) return; const [cat, w] = draw('phrases', G.phrases), n = w.replace(/ /g, '').length; c.open({ cat, sec: seal({ w }), ord: shuffle(Array.from({ length: n }, (_, i) => i)), go: Store.now() + 2000 }); },
      guess: c => { const { R, A } = c; if (!over(R, A)) takeGuess(c, 0, text(R), shown(R) * 2 <= R.ord.length ? 2 : 1); } },
    tv: (R, A) => over(R, A) ? res(R, A) : `<p class="mid">${esc(R.cat)}</p>${boxes(R)}${tries(A)}`,
  }); }

/* ===== الحصة: سبورة على التلفزيون، وترفع إيدك من الموبايل ===== */
BUZZ('class', 'المدرّس يختار المادة والسؤال ينزل على السبورة. ارفع إيدك من موبايلك، والأول يجاوب. في «العملي» تقوم تنفّذ قدام الفصل، والفصل يحكم.', Object.keys(G.school = SCHOOL).map(k => [k, k]),
  k => [...draw('sc-' + k, G.school[k]), k], q => `<div class="slate"><small>${esc(q[2])}</small><p>${esc(q[0])}</p></div>`, q => q[1], 'أرفع إيدي!');

/* ===== إملاء ===== */
{ const how = 'واحد يبقى المدرّس ويقرا الكلمة بصوت عالي مرتين. الباقي يكتبها من موبايله، والموقع يصحّح بالهمزة. كل إجابة صح بنقطة.';
  const bare = s => String(s || '').trim().replace(/[\u064B-\u0652ـ]/g, ''), word = R => unseal(R.sec).w, good = (R, s) => word(R).split('|').includes(bare(s));
  const marks = (R, A) => `<div class="slate"><small>الكلمة الصح</small><p>${esc(word(R).split('|')[0])}</p></div><ul class="copies">${A.map(a => `<li class="${good(R, a.v) ? 'ok' : ''}"><small>${a.p.n}</small><b>${esc(a.v)}</b></li>`).join('') || '<li><b>محدش سلّم كراسته</b></li>'}</ul>`;
  const fresh = c => c.open({ sec: seal({ w: draw('dictee', G.dictee) }) });
  ROOM('dictee', { view(c) { const { R, A, me } = c; if (!R) return `<p class="hint">${how}</p>${btn('take', 'أنا المدرّس', 'big')}`; const mine = R.host === me;
      if (R.ph === 'show') return `${marks(R, A)}<div class="row">${mine ? btn('take', 'كلمة تانية', 'big') : btn('take', 'أنا المدرّس', 'line')}</div>`;
      return mine ? `<p class="hint">اقراها بصوت عالي مرتين، وما تتهجّاهاش.</p>${Q(word(R).split('|')[0])}<p class="hint">${liveCount(A)}</p>${btn('mark', 'لمّ الكراريس وصحّح', 'big')}` : c.mine ? `<p class="mid">سلّمت كراستك</p><p class="hint">${liveCount(A)}</p>${btn('mark', 'المدرّس مشي؟ صحّح انت', 'line')}` : `<p class="mid">${nameOf(R.host)} بيملّي. اكتب الكلمة</p>${guessBox.replace('خمّن', 'سلّم').replace('تخمينك', 'الكلمة').replace('<input', '<input autocorrect="off" spellcheck="false"')}`; },
    paint: el => bindGuess(el),
    do: { take: fresh, guess: c => { const s = document.querySelector('#play #gs')?.value.trim(); if (s && c.R.ph === 'open') c.say(s.slice(0, 40)); }, mark: c => { if (c.R.ph !== 'open') return; c.A.filter(a => good(c.R, a.v)).forEach(a => point('dictee', c.R.r, a.p.id, 1, '-' + a.p.id)); c.set({ ph: 'show' }); } },
    tv: (R, A) => R.ph === 'show' ? marks(R, A) : `<div class="slate"><small>إملاء</small><p>${nameOf(R.host)} بيملّي، اسمعوا كويس</p></div><p class="hint">${liveCount(A)}</p>`,
  }); }

Object.assign(G, {
  voice: ['نام على الأرض وغطّي نفسك', 'اقعد على كرسي حد تاني', 'المس شجرة الكريسماس', 'حط مخدة على راسك', 'البس جزمة حد غيرك', 'سلّم على كل اللي في الأوضة بالإيد', 'اقف على رجل واحدة وغمّض عينيك', 'اطفي النور وولّعه', 'افتح الشباك وقول «هابي نيو يير»', 'صوّر سيلفي مع واحد من القاعدين', 'اقلع الشراب وحطه في جيبك', 'اقعد تحت الترابيزة', 'لفّ حوالين نفسك ٣ مرات', 'صبّ مية وناولها لصاحب البيت', 'سرّح شعر حد', 'احضن مخدة وارقص بيها سلو', 'امشي لورا لحد الباب', 'خد ريموت التلفزيون وغنّي فيه', 'اعمل ضغط ٣ مرات', 'اقعد على الأرض وربّع', 'البس نضارة حد من القاعدين', 'حط منديل على كتفك زي الجرسون', 'سقّف وانت بتلف حوالين الكنبة', 'رتّب المخدات فوق بعض', 'اقف ورا الستارة', 'بوس راس حد من القاعدين', 'اعمل نفسك تمثال جنب الباب', 'البس الجاكت بالمقلوب', 'عدّ القاعدين وانت بتلمس راس كل واحد', 'حط الموبايل على الأرض ونطّ من فوقه', 'اقعد في نص الكنبة بين اتنين', 'قلّد أبو الهول على الأرض'],
  /* الهمزة ليها أكتر من كتابة مقبولة: مفصولة بـ | */
  dictee: ['مسؤولية|مسئولية', 'لؤلؤة', 'طمأنينة', 'مئذنة', 'بيئة', 'شاطئ', 'يتلألأ', 'هادئ', 'مبادئ', 'رؤوس|رءوس', 'سماوات', 'أولئك', 'مفاجأة', 'تفاؤل', 'كفء', 'مستشفى', 'مستوى', 'هيئة', 'بطيء', 'عبء', 'تثاؤب', 'انطفأ', 'مئة|مائة', 'قراءة', 'ملجأ', 'منشأة', 'تباطؤ', 'ذئاب', 'رائحة', 'شؤون|شئون', 'استثناء', 'اجتماع', 'أصدقاؤنا', 'ابتداء'],
  sketch: ['شجرة كريسماس', 'هرم', 'جمل', 'فانوس', 'عربية', 'بيتزا', 'سمكة', 'مظلة', 'طيارة', 'نضارة', 'مركب', 'قطة', 'ساعة', 'موبايل', 'كنبة', 'تلاجة', 'مروحة', 'آيس كريم', 'بالونة', 'بيت', 'نخلة', 'قطر', 'مفتاح', 'شمعة', 'تورتة', 'عجلة', 'كورة', 'جزمة', 'بابا نويل', 'رجل تلج', 'زرافة', 'فيل', 'قوس قزح', 'كرسي', 'مقص', 'هدية', 'سلم', 'قلب', 'صاروخ', 'توك توك', 'أبو الهول', 'شنطة سفر'],
  phrases: [['مثل', 'القرد في عين امه غزال'], ['مثل', 'باب النجار مخلع'], ['مثل', 'ابن الوز عوام'], ['مثل', 'الجار قبل الدار'], ['مثل', 'ايد لوحدها ما تسقفش'], ['مثل', 'رجعت ريمة لعادتها القديمة'], ['مثل', 'لقمة هنية تكفي مية'], ['مثل', 'العين بصيرة والايد قصيرة'], ['فيلم', 'الارهاب والكباب'], ['فيلم', 'صعيدي في الجامعة الامريكية'], ['فيلم', 'اشاعة حب'], ['فيلم', 'باب الحديد'], ['فيلم', 'همام في امستردام'], ['فيلم', 'غزل البنات'], ['فيلم', 'سمك لبن تمر هندي'], ['مسرحية', 'مدرسة المشاغبين'], ['مسرحية', 'العيال كبرت'], ['مسرحية', 'شاهد ما شافش حاجة'], ['مسلسل', 'ليالي الحلمية'], ['مسلسل', 'لن اعيش في جلباب ابي'], ['مسلسل', 'رافت الهجان'], ['مسلسل', 'المال والبنون'], ['مكان', 'خان الخليلي'], ['مكان', 'مكتبة الاسكندرية'], ['مكان', 'برج القاهرة'], ['مكان', 'قناة السويس'], ['جملة بنقولها', 'كل سنة وانتم طيبين'], ['جملة بنقولها', 'انا في السكة'], ['جملة بنقولها', 'الدايت من بكرة'], ['جملة بنقولها', 'يلا مع السلامة']],
});
