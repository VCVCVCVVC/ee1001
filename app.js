{
const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const LAT = /[A-Za-z0-9](?:[A-Za-z0-9 .,:'"&+/=×÷%Ω₁₂₃-]*[A-Za-z0-9%Ω₁₂₃?])?/g;
const ar = (s) => { let o = '', i = 0; for (const m of s.matchAll(LAT)) { o += esc(s.slice(i, m.index)) + `<bdi>${esc(m[0])}</bdi>`; i = m.index + m[0].length; } return o + esc(s.slice(i)); };
const Q = new Map(DATA.q.map((q) => [q.id, q])), CH = new Map(DATA.ch.map((c) => [c.id, c])), UI = DATA.ui;
const KEY = 'ee1001-study-v1'; // same key and shape as the first design, so old results still load

const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
// ---------- what is remembered: last result per question, starred questions, the open quiz, the last step read ----------
let S = { a: {}, star: [], run: null, tr: true, at: {}, flat: false };
try { S = { ...S, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch {}
S.at ||= {}; if (S.run && S.run.v !== DATA.v && Array.isArray(S.run.ids) && !S.run.done && S.run.ids.every((i) => Q.has(i))) S.run = fresh(S.run.t, S.run.ids, S.run.mode); // a quiz left open before the options changed starts again
S.run = S.run && Array.isArray(S.run.ids) && S.run.ids.length && S.run.ids.every((i) => Q.has(i)) ? S.run : null;
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };
function fresh(t, ids, mode) { return { v: DATA.v, t, ids, mode, i: 0, ans: {}, ord: Object.fromEntries(ids.map((i) => [i, order(Q.get(i))])), done: false }; }
// Options are mixed on every start, except True/False and lists with "all", "both" or "none".
function order(q) { const l = q.o.map((_, i) => i); return q.o[0] === 'True' || q.o.some((o) => /\b(both|above|a and b|all answers|all of them)\b|A&B/i.test(o)) ? l : shuffle(l); }
const wrongIds = () => DATA.q.filter((q) => S.a[q.id] === 0).map((q) => q.id);
const known = (ids) => ids.filter((i) => S.a[i] === 1).length;
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

// ---------- pages. A chapter shows one step: #civil-water ----------
const PAGES = ['home', ...CH.keys(), 'exam', 'quiz', 'review'];
let page = '', here = '';
function show(first) {
  const h = location.hash.slice(1), [a, b] = h.split('-'), p = PAGES.includes(a) ? a : 'home', c = CH.get(p);
  if (p === 'quiz' && !S.run) { location.replace('#exam'); return; }
  const at = c ? (c.steps.includes(b) ? b : c.steps.includes(S.at[p]) ? S.at[p] : c.steps[0]) : '', now = p + '-' + at, moved = now !== here, same = p === page;
  page = p; here = now; for (const n of PAGES) $('#p-' + n).hidden = n !== p;
  for (const l of $$('.rail a,.dock a')) l.getAttribute('href') === '#' + p ? l.setAttribute('aria-current', 'page') : l.removeAttribute('aria-current');
  $('.dock [data-act=parts]').classList.toggle('on', !!c);
  document.title = p === 'home' ? 'مقدمة في الهندسة' : c ? c.ar + ' - مقدمة في الهندسة' : 'أسئلة مقدمة في الهندسة';
  if (c) { S.at[p] = at; save(); drawStep(c, at); }
  if (p === 'quiz') drawQuiz(); if (p === 'review') drawReview(); drawProgress();
  if (!moved || first) return;
  if (c && S.flat && same) $(`#s-${p}-${at}`).scrollIntoView({ behavior: calm ? 'auto' : 'smooth' });
  else if (c && same) { const y = $(`#p-${p} .strip`).getBoundingClientRect().top + scrollY; if (scrollY > y) scrollTo(0, y); } // turning a page keeps the strip in view
  else scrollTo(0, 0);
}
function drawStep(c, at) {
  const root = $('#p-' + c.id);
  for (const s of $$('.step', root)) { s.hidden = !S.flat && s.dataset.step !== at; if (!s.hidden) pictures(s); }
  for (const l of $$('.strip a', root)) { const k = l.dataset.chip.split('/')[1], on = k === at, ids = DATA.q.filter((q) => q.ch === c.id && q.s === k).map((q) => q.id); on ? l.setAttribute('aria-current', 'step') : l.removeAttribute('aria-current'); l.classList.toggle('done', ids.length > 0 && known(ids) === ids.length); if (on) { const w = l.parentElement; w.scrollLeft += l.getBoundingClientRect().left - w.getBoundingClientRect().left - (w.clientWidth - l.offsetWidth) / 2; } }
  for (const b of $$('[data-act=flat]')) b.setAttribute('aria-pressed', String(S.flat));
}
const pictures = (el) => { for (const b of $$('[data-slide]', el)) { const i = $('img', b); if (i && !i.getAttribute('src')) { slideTo(i, b.dataset.slide); i.alt = slideName(b.dataset.slide); } } };
addEventListener('hashchange', () => { $('#parts').close(); show(); });
const go = (p) => (location.hash === '#' + p ? show() : (location.hash = p));

function drawProgress() {
  for (const c of CH.values()) { const n = known(c.ids); document.documentElement.style.setProperty('--p-' + c.id, (n / c.ids.length).toFixed(3));
    for (const e of $$(`[data-done=${c.id}]`)) e.textContent = n ? `${n} من ${c.ids.length} صح` : `${c.ids.length} سؤال`;
    for (const m of $$(`[data-meter=${c.id}] i`)) m.style.width = (n / c.ids.length) * 100 + '%'; }
  const n = known(DATA.q.map((q) => q.id)), all = DATA.q.length; $('[data-total]').textContent = n === all ? 'السيارة مركّبة بالكامل.' : n ? `جاوبت صح على ${n} من ${all} سؤال.` : `${all} سؤال، منها ${DATA.q.filter((q) => q.f).length} جاءت في الفاينل.`;
  const open = S.run && !S.run.done; for (const b of $$('[data-act=resume]')) { b.hidden = !open; if (open) b.textContent = `كمّل: ${S.run.t}`; }
}

// ---------- quiz ----------
function start(t, ids, mode = 'learn') {
  if (!ids.length) return;
  S.run = fresh(t, ids, mode); save(); go('quiz'); scrollTo(0, 0);
}
const take = (id, n) => shuffle(CH.get(id).ids).slice(0, n);
const STARTS = {
  full: () => start('اختبار كامل', [...take('intro', 10), ...take('mechanical', 11), ...take('civil', 11), ...take('mechatronics', 11), ...take('electrical', 11)], 'exam'),
  final: () => start('أسئلة الفاينل', DATA.q.filter((q) => q.f).map((q) => q.id)),
  short: () => start('اختبار قصير', shuffle([...CH.keys()].flatMap((c) => take(c, 4))), 'exam'),
  all: () => start('كل الأسئلة', DATA.q.map((q) => q.id)), extra: () => start('مو موجودة في السلايدات', DATA.q.filter((q) => !q.slide).map((q) => q.id)),
  wrong: () => start('أخطائي', shuffle(wrongIds())), star: () => start('المحفوظة', S.star.filter((i) => Q.has(i))),
  again: () => start(S.run.t, S.run.mode === 'exam' ? shuffle(S.run.ids) : S.run.ids, S.run.mode), missed: () => start('اللي غلطت فيها', S.run.ids.filter((i) => S.run.ans[i] !== Q.get(i).c)),
};
const LET = ['A', 'B', 'C', 'D', 'E'], BLOCK = 50;
const slideName = (s) => { const [d, n] = s.split('-'), two = d === 'civil' || d === 'intro'; return `ملف ${DATA.deck[d]}، صفحة ${two ? Math.ceil(n / 2) : n}`; };
const small = () => $('#t-car').innerHTML;

function answer(k) {
  const R = S.run, id = R.ids[R.i], q = Q.get(id); if (R.done || (R.mode === 'learn' && id in R.ans) || k >= q.o.length) return;
  R.ans[id] = R.ord[id][k]; if (R.mode === 'learn') S.a[id] = R.ans[id] === q.c ? 1 : 0; save(); drawQuiz(); drawProgress();
}
function finish() { const R = S.run; R.done = true; if (R.mode === 'exam') for (const i of R.ids) S.a[i] = R.ans[i] === Q.get(i).c ? 1 : 0; save(); drawQuiz(); requestAnimationFrame(drawProgress); scrollTo(0, 0); }
function step(d) { const R = S.run; if (d > 0 && R.i === R.ids.length - 1) { if (R.mode === 'learn') finish(); return; } R.i = Math.max(0, Math.min(R.ids.length - 1, R.i + d)); save(); drawQuiz(); const y = $('.qbody').getBoundingClientRect().top; if (y < 0) scrollBy(0, y - 12); }

function drawQuiz() {
  const R = S.run, el = $('#p-quiz'); if (R.done) { el.dataset.run = ''; el.innerHTML = result(R); return; }
  const id = R.ids[R.i], q = Q.get(id), learn = R.mode === 'learn', a = R.ans[id], shown = learn && a !== undefined, good = a === q.c, left = R.ids.length - Object.keys(R.ans).length;
  const opts = R.ord[id].map((o, k) => {
    const c = shown ? (o === q.c ? 'ok' : o === a ? 'no' : '') : o === a ? 'sel' : '';
    return `<button class="${c}" data-k="${k}" ${shown ? 'disabled' : ''} ${!learn ? `aria-pressed="${o === a}"` : ''}><i>${c === 'ok' ? UI.ok : c === 'no' ? UI.no : LET[k]}</i><span>${esc(q.o[o])}</span>${c === 'ok' ? '<em>صح</em>' : c === 'no' ? '<em>اخترتها</em>' : ''}</button>`;
  }).join('');
  if (el.dataset.run !== R.t) { el.dataset.run = R.t; el.innerHTML = `<header class="cover quizh"><div class="wrap"><div class="ttl"><h1>${ar(R.t)}</h1><p class="where"></p></div>${small()}</div></header><div class="wrap qwrap"><div class="qbody"></div><aside class="map"></aside></div>`; } // the car stays, so its part can be seen moving
  $('.where', el).innerHTML = `سؤال <b>${R.i + 1}</b> من ${R.ids.length}، ${CH.get(q.ch).ar}`;
  $('.qbody', el).innerHTML = `${q.f || q.n > 1 ? `<p class="rep">${q.f ? '<strong class="fin">FINAL</strong> جاء في الفاينل بهذا النص' : ''}${q.n > 1 ? `<strong>${q.n}×</strong> جاءت الفكرة ${q.n === 2 ? 'مرتين' : q.n + ' مرات'}` : ''}</p>` : ''}
  <p class="stem" data-q="${id}">${esc(q.en)}</p>${S.tr ? `<p class="tr">${ar(q.ar)}</p>` : ''}${q.fig ? `<div class="fig">${DATA.fig[q.fig]}</div>` : ''}
  <div class="opts">${opts}</div>
  ${shown ? `<div class="why ${good ? 'ok' : 'no'}" role="status"><b>${good ? 'إجابة صحيحة' : `الإجابة الصحيحة: <bdi>${LET[R.ord[id].indexOf(q.c)]}</bdi>`}</b><p>${ar(q.why)}</p>${q.note ? `<p class="small">${ar(q.note)}</p>` : ''}<p class="small">جاء في: ${ar(q.from)}</p>${q.slide ? `<button class="txt" data-slide="${q.slide}">شوف السلايد</button>` : '<p class="small">هذي المعلومة مو موجودة في سلايداتك، احفظها من هنا.</p>'}</div>` : ''}
  <div class="turn">${R.i ? `<button class="btn line" data-act="prev">${UI.prev}السابق</button>` : '<span></span>'}${R.i < R.ids.length - 1 ? `<button class="btn" data-act="next">التالي${UI.next}</button>` : learn ? `<button class="btn" data-act="finish">شوف النتيجة${UI.next}</button>` : ''}</div>`;
  const star = S.star.includes(id), b0 = Math.floor(R.i / BLOCK) * BLOCK;
  $('.map', el).innerHTML = `<button class="sw" data-act="tr" aria-pressed="${S.tr}"><i></i>ترجمة السؤال</button><button class="sw" data-act="star" aria-pressed="${star}"><i></i>احفظ السؤال للمراجعة</button>
  <h2>${left ? `باقي ${left}` : 'جاوبت على الكل'}</h2>${R.ids.length > BLOCK ? `<div class="blocks">${R.ids.map((_, n) => n).filter((n) => n % BLOCK === 0).map((n) => `<button data-n="${n}" ${n === b0 ? 'aria-current="true"' : ''}>${n + 1}-${Math.min(n + BLOCK, R.ids.length)}</button>`).join('')}</div>` : ''}<div class="cells">${R.ids.slice(b0, b0 + BLOCK).map((i, k) => { const n = b0 + k, x = R.ans[i], c = x === undefined ? '' : learn ? (x === Q.get(i).c ? 'ok' : 'no') : 'sel'; return `<button class="${c}" data-n="${n}" aria-label="سؤال ${n + 1}${c === 'ok' ? '، صح' : c === 'no' ? '، خطأ' : ''}" ${n === R.i ? 'aria-current="true"' : ''}>${n + 1}</button>`; }).join('')}</div>
  <button class="btn ${learn ? 'line' : ''}" data-act="${learn ? 'finish' : 'submit'}">${learn ? 'إنهاء وعرض النتيجة' : 'سلّم الاختبار'}</button>`;
}
const row = (id, chosen) => { const q = Q.get(id); return `<li>${q.f ? '<strong class="fin">FINAL</strong>' : ''}<p class="e">${esc(q.en)}</p><p class="tr">${ar(q.ar)}</p><p class="key2">${UI.ok}<b dir="ltr">${esc(q.o[q.c])}</b></p>${chosen !== undefined && chosen !== q.c ? `<p class="key2 bad">${UI.no}<span dir="ltr">${esc(q.o[chosen])}</span></p>` : ''}<p>${ar(q.why)}</p>${q.slide ? `<button class="txt" data-slide="${q.slide}">شوف السلايد</button>` : ''}</li>`; };
function result(R) {
  const did = R.mode === 'exam' ? R.ids : R.ids.filter((i) => i in R.ans), ok = did.filter((i) => R.ans[i] === Q.get(i).c), miss = did.filter((i) => R.ans[i] !== Q.get(i).c), p = did.length ? ok.length / did.length : 0;
  const parts = [...CH.values()].map((c) => { const m = did.filter((i) => Q.get(i).ch === c.id); return m.length ? [c.ar, m.filter((i) => R.ans[i] === Q.get(i).c).length, m.length] : null; }).filter(Boolean);
  return `<header class="cover res"><div class="wrap"><div class="ttl"><h1>${ar(R.t)}</h1><div class="score">${ok.length}<small>/${did.length}</small></div><p>${!did.length ? 'ما جاوبت على أي سؤال.' : p === 1 ? 'كلها صح.' : p >= 0.8 ? 'ممتاز. راجع اللي تحت وتكون جاهز.' : 'راجع اللي غلطت فيها، وبعدها أعدها لوحدها.'}</p><div class="go">${miss.length ? `<button class="btn" data-start="missed">أعد اللي غلطت فيها (${miss.length})</button>` : ''}<button class="btn line" data-start="again">أعد الاختبار</button><a class="btn line" href="#exam">اختبار ثاني</a></div></div>${small()}</div></header>
  <div class="wrap page">${parts.length ? `<div class="partsum">${parts.map(([n, a, b]) => `<div><b>${n}</b><span class="meter"><i style="width:${(a / b) * 100}%"></i></span><strong dir="ltr">${a}/${b}</strong></div>`).join('')}</div>` : ''}${miss.length ? `<h2>اللي غلطت فيها</h2><ul class="rev">${miss.map((i) => row(i, R.ans[i])).join('')}</ul>` : ''}</div>`;
}
function drawReview() {
  const w = wrongIds(), st = S.star.filter((i) => Q.has(i));
  $('#p-review').innerHTML = `<div class="wrap page">${w.length || st.length ? `<h1>أخطائي والمحفوظة</h1>
  ${w.length ? `<h2>أخطائي (${w.length})</h2><p class="sub">السؤال يختفي من هنا إذا جاوبته صح.</p><button class="btn" data-start="wrong">اختبرني فيها</button><ul class="rev">${w.map((i) => row(i)).join('')}</ul>` : ''}
  ${st.length ? `<h2>المحفوظة (${st.length})</h2><button class="btn" data-start="star">اختبرني فيها</button><ul class="rev">${st.map((i) => row(i)).join('')}</ul>` : ''}`
    : `<div class="empty"><svg viewBox="0 0 200 84" aria-hidden="true"><rect x="3" y="3" width="194" height="78" rx="4"/><path d="M68 3v78M132 3v78M3 42h194"/></svg><h1>الصندوق فاضي</h1><p>أي سؤال تغلط فيه أو تحفظه يجي هنا عشان تراجعه.</p><a class="btn" href="#exam">ابدأ اختبار</a></div>`}</div>`;
}

// ---------- slides ----------
const dlg = $('#slide'); let group = [], at = 0;
function openSlide(s, list) { group = list; at = Math.max(0, list.indexOf(s)); drawSlide(); if (!dlg.open) { dlg.showModal(); dlg.focus(); } }
function drawSlide() { const s = group[at]; slideTo($('img', dlg), s); $('img', dlg).alt = slideName(s); $('.bar span', dlg).innerHTML = ar(slideName(s)); for (const b of $$('[data-turn]', dlg)) b.hidden = group.length < 2; }

// ---------- sorting games ----------
for (const el of $$('.sort')) {
  const g = JSON.parse(el.dataset.g); let q, n, res, busy;
  const draw = () => {
    const end = n === q.length; $('.item', el).textContent = end ? `${res.filter(Boolean).length} / ${q.length}` : q[n][0];
    $('.dots', el).innerHTML = q.map((_, i) => `<i class="${i < res.length ? (res[i] ? 'g' : 'r') : ''}"></i>`).join('');
    $('.bins', el).hidden = end; $('.re', el).hidden = !end; for (const b of $$('.bins button', el)) b.className = '';
  };
  const begin = () => { q = shuffle(g.items); n = 0; res = []; busy = false; draw(); };
  $$('.bins button', el).forEach((b, k, all) => b.addEventListener('click', () => {
    if (busy) return; busy = true; const ok = q[n][1] === k; res.push(ok); all[q[n][1]].classList.add('good'); if (!ok) b.classList.add('bad');
    setTimeout(() => { n++; busy = false; draw(); }, ok ? 550 : 1300);
  }));
  $('.re', el).addEventListener('click', begin); begin();
}

// ---------- Ohm's law, series and parallel ----------
const num = (x) => String(+x.toFixed(x < 1 ? 3 : 2));
{
  const el = $('#lab-ohm'), V = $('#ohm-v'), R = $('#ohm-r');
  const draw = () => {
    const v = +V.value, r = +R.value, i = v / r; $('#ohm-vo').textContent = v + ' V'; $('#ohm-ro').textContent = r + ' Ω';
    $('.out', el).textContent = `I = ${num(i)} A`; $('.how', el).textContent = `I = V / R = ${v} / ${r}`; $('.vt', el).textContent = v + ' V'; $('.rt', el).textContent = r + ' Ω';
    $('.glow', el).style.opacity = Math.min(1, 0.05 + i / 4.2); $('.rays', el).style.opacity = Math.min(1, i / 4);
  };
  for (const x of [V, R]) x.addEventListener('input', draw); draw();
}
{
  const el = $('#lab-series'), A = $('#ser-a'), B = $('#ser-b'); let par = false;
  const draw = () => {
    const a = +A.value, b = +B.value, t = par ? 1 / (1 / a + 1 / b) : a + b; $('#ser-ao').textContent = a + ' Ω'; $('#ser-bo').textContent = b + ' Ω';
    $('.out', el).textContent = `R = ${num(t)} Ω`; $('.how', el).textContent = par ? `1/R = 1/${a} + 1/${b}` : `R = ${a} + ${b}`;
    $('.same', el).textContent = par ? 'التوازي: نفس الجهد على كل فرع، والتيار يتوزع.' : 'التوالي: نفس التيار في كل الدائرة، والجهد يتوزع.';
    $('.ds', el).toggleAttribute('hidden', par); $('.dp', el).toggleAttribute('hidden', !par); $$('.seg button', el).forEach((x, i) => x.setAttribute('aria-pressed', String(!!i === par)));
  };
  $$('.seg button', el).forEach((x, i) => x.addEventListener('click', () => { par = !!i; draw(); })); for (const x of [A, B]) x.addEventListener('input', draw); draw();
}

// ---------- recall mode ----------
let recall = false;
function setRecall(on) {
  recall = on; document.body.classList.toggle('recall', on); for (const b of $$('[data-act=recall]')) b.setAttribute('aria-pressed', String(on));
  for (const c of $$('.cov')) { c.classList.remove('open'); if (on) { c.tabIndex = 0; c.setAttribute('role', 'button'); c.setAttribute('aria-label', 'اكشف الشرح'); } else for (const n of ['tabindex', 'role', 'aria-label']) c.removeAttribute(n); }
}
const reveal = (c) => { c.classList.add('open'); c.removeAttribute('aria-label'); c.removeAttribute('role'); };

// ---------- clicks and keys ----------
const box = $('#ask'); let yes = null;
function ask(t, b, f) { $('p', box).textContent = t; $('[data-yes]', box).textContent = b; yes = f; box.showModal(); }
const ACT = {
  tr: () => { S.tr = !S.tr; save(); drawQuiz(); }, prev: () => step(-1), next: () => step(1), finish,
  star: () => { const id = S.run.ids[S.run.i]; S.star = S.star.includes(id) ? S.star.filter((x) => x !== id) : [...S.star, id]; save(); drawQuiz(); },
  submit: () => { const left = S.run.ids.length - Object.keys(S.run.ans).length; left ? ask(`باقي ${left} سؤال بدون جواب. تسلّم الاختبار؟`, 'سلّم الاختبار', finish) : finish(); },
  flat: () => { S.flat = !S.flat; save(); const c = CH.get(page); drawStep(c, S.at[page]); },
  resume: () => go('quiz'), recall: () => setRecall(!recall), close: () => dlg.close(), parts: () => $('#parts').showModal(), closeparts: () => $('#parts').close(),
  reset: () => ask('بتنحذف كل نتائجك وأخطائك والأسئلة المحفوظة، وما تقدر ترجعها.', 'احذف نتائجي', () => { S = { a: {}, star: [], run: null, tr: S.tr, at: {}, flat: S.flat }; save(); go('home'); drawProgress(); }),
};
document.addEventListener('click', (e) => {
  const t = e.target.closest('[data-act],[data-start],[data-k],[data-n],[data-slide],[data-turn],[data-sec],[data-hot],[data-fin],[data-yes],[data-no],[data-go],.cov'); if (!t) { if (e.target.tagName === 'DIALOG') e.target.close(); return; }
  const d = t.dataset;
  if (d.act) ACT[d.act](); else if (d.start) STARTS[d.start](); else if (d.k) answer(+d.k); else if (d.n) { S.run.i = +d.n; save(); drawQuiz(); }
  else if (d.slide) openSlide(d.slide, t.closest('.slides') ? $$('button', t.closest('.slides')).map((b) => b.dataset.slide) : [d.slide]);
  else if (d.turn) { at = (at + +d.turn + group.length) % group.length; drawSlide(); }
  else if (d.sec) { const [c, s] = d.sec.split('/'); start(s ? CH.get(c).secs[s] : CH.get(c).ar, DATA.q.filter((q) => q.ch === c && (!s || q.s === s)).map((q) => q.id)); }
  else if (d.fin) start(`${CH.get(d.fin).ar}: الفاينل`, DATA.q.filter((q) => q.ch === d.fin && q.f).map((q) => q.id)); else if (d.hot) start(d.t, d.hot.split(' ')); else if ('yes' in d) { box.close(); yes(); } else if ('no' in d) box.close();
  else if (d.go) go(d.go); else if (recall && t.classList.contains('cov')) reveal(t);
});
addEventListener('keydown', (e) => {
  const lr = e.key === 'ArrowLeft' ? 1 : e.key === 'ArrowRight' ? -1 : 0;
  if (dlg.open) { if (lr) { at = (at + lr + group.length) % group.length; drawSlide(); } return; }
  if (recall && e.target.classList?.contains('cov') && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); reveal(e.target); return; }
  if (document.querySelector('dialog[open]') || e.ctrlKey || e.metaKey || e.altKey || e.target.matches?.('input')) return;
  if (CH.has(page) && lr && !S.flat) { const c = CH.get(page), n = c.steps[c.steps.indexOf(S.at[page]) + lr]; if (n) go(page + '-' + n); return; }
  if (page !== 'quiz' || !S.run || S.run.done) return;
  const k = '12345'.indexOf(e.key) >= 0 ? '12345'.indexOf(e.key) : 'abcde'.indexOf(e.key.toLowerCase());
  if (e.key.length === 1 && k >= 0) answer(k); else if (lr) step(lr); else if (e.key === 'Enter' && e.target === document.body) step(1);
});
save(); show(true);
}
