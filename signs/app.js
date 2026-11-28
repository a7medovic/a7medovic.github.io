'use strict';
/* Ultrasound Signs: flashcards + quiz (sign recognition mixed with clinical cases). Works offline as a PWA. */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const app = $('#app');
const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

const CATS = [
  ['head', 'الرأس والمخ والوجه'],
  ['msk', 'العمود الفقري والأطراف'],
  ['abd', 'البطن والمسالك البولية'],
  ['heart', 'القلب والأوعية'],
  ['preg', 'الحمل والمشيمة وعنق الرحم'],
];
const catName = id => (CATS.find(c => c[0] === id) || [])[1] || '';

let CARDS = [], CASES = [];
const byId = id => CARDS.find(c => c.id === id);
const img = (c, kind) => `img/cards/${c.id}-${kind}.webp`;
const icon = c => `img/icons/${c.id}.webp`;

/* ---------- progress (this device only) ---------- */
const KEY = 'usSigns.v2';
let status = {};
try { status = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { status = {}; }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(status)); } catch (e) {} };
function updateStat() {
  $('#statNum').textContent = CARDS.filter(c => status[c.id] === 'known').length + '/' + CARDS.length;
}

/* ---------- state ---------- */
let view = 'learn', idx = 0, flipped = false, weakOnly = false, catFilter = 'all', T = null;
let setup = { cat: 'all', n: 10 };

const list = () => CARDS.filter(c => (catFilter === 'all' || c.cat === catFilter) && (!weakOnly || status[c.id] !== 'known'));
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const sameGroup = (a, b) => a.group && a.group === b.group;
const preload = c => { if (!c) return; [img(c, 'front'), img(c, 'back')].forEach(u => { const i = new Image(); i.src = u; }); };

/* ================= LEARN ================= */
function renderLearn() {
  view = 'learn';
  app.innerHTML = `<section class="learn">
    <div class="filters">
      <select class="sel" id="catSel" aria-label="القسم"><option value="all">كل الأقسام</option>${CATS.map(c => `<option value="${c[0]}">${c[1]}</option>`).join('')}</select>
      <label class="weak"><input type="checkbox" id="weakOnly"> <span>للمراجعة بس</span></label>
    </div>
    <div class="chips" id="chips" aria-label="العلامات"></div>
    <div class="stage"><div class="card" id="card" role="button" tabindex="0" aria-label="اقلب الكارت"><div class="inner"><div class="face" id="ff"></div><div class="face back" id="fb"></div></div></div></div>
    <div class="slot"><p class="hint" id="hint">اضغط على الكارت عشان تقلبه، واسحب يمين أو شمال للتالي</p>
      <div class="grade" id="grade"><button class="btn bad" id="gAgain">لسه محتاج أراجع</button><button class="btn good" id="gKnown">حفظتها</button></div></div>
    <div class="nav"><button class="btn ghost" id="prev">→ السابق</button><span class="count" id="count"></span><button class="btn ghost" id="next">التالي ←</button></div>
  </section>`;
  $('#catSel').value = catFilter;
  $('#weakOnly').checked = weakOnly;
  $('#card').addEventListener('click', () => { if (!window.__swipedGuard) toggleFlip(); });
  $('#card').addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggleFlip(); } });
  let sx = 0, sy = 0, swiped = false;
  const cardEl = $('#card');
  cardEl.addEventListener('pointerdown', e => { sx = e.clientX; sy = e.clientY; swiped = false; });
  cardEl.addEventListener('pointerup', e => {
    const dx = e.clientX - sx, dy = e.clientY - sy;
    if (Math.abs(dx) > 50 && Math.abs(dy) < 60) { window.__swipedGuard = true; setTimeout(() => window.__swipedGuard = false, 350); $(dx < 0 ? '#next' : '#prev').click(); }
  });
  cardEl.addEventListener('click', () => { window.__swipedGuard = false; });
  $('#prev').addEventListener('click', () => moveTo(() => idx = (idx - 1 + list().length) % list().length));
  $('#next').addEventListener('click', () => moveTo(() => idx = (idx + 1) % list().length));
  $('#gAgain').addEventListener('click', () => grade('again'));
  $('#gKnown').addEventListener('click', () => grade('known'));
  $('#catSel').addEventListener('change', e => {
    catFilter = e.target.value;
    if (!list().length) { weakOnly = false; $('#weakOnly').checked = false; }
    idx = 0; flipped = false; fill(); meta(); applyFlip();
  });
  $('#weakOnly').addEventListener('change', e => {
    weakOnly = e.target.checked;
    if (!list().length) { weakOnly = false; e.target.checked = false; toast('كل العلامات في القسم ده محفوظة. جرّب الاختبار.'); return; }
    idx = 0; flipped = false; fill(); meta(); applyFlip();
  });
  if (!list().length) { weakOnly = false; catFilter = 'all'; }
  idx = Math.min(idx, list().length - 1);
  flipped = false; fill(); meta(); applyFlip();
}
function fill() {
  const L = list(), c = L[idx]; if (!c) return;
  $('#ff').innerHTML = `<img src="${img(c, 'front')}" alt="${c.name}" draggable="false">`;
  $('#fb').innerHTML = `<img src="${img(c, 'back')}" alt="${c.name}: النقاط المهمة" draggable="false">`;
  preload(L[(idx + 1) % L.length]);
}
function applyFlip() {
  $('#card').classList.toggle('flipped', flipped);
  $('#grade').classList.toggle('show', flipped);
  $('#hint').hidden = flipped;
}
function meta() {
  const L = list();
  $('#count').textContent = (idx + 1) + ' / ' + L.length;
  $('#chips').innerHTML = L.map((c, i) => `<button class="chip ${status[c.id] || ''} ${i === idx ? 'on' : ''}" data-i="${i}"><img src="${icon(c)}" alt="" loading="lazy"><i></i>${c.short}</button>`).join('');
  $$('.chip').forEach(b => b.addEventListener('click', () => moveTo(() => idx = +b.dataset.i)));
  const on = $('.chip.on'); if (on) on.scrollIntoView({ block: 'nearest', inline: 'center', behavior: reduce ? 'auto' : 'smooth' });
}
function toggleFlip() { flipped = !flipped; applyFlip(); }
function moveTo(setter) {
  const was = flipped; flipped = false; applyFlip();
  const run = () => { setter(); fill(); meta(); applyFlip(); };
  if (was && !reduce) setTimeout(run, 330); else run();
}
function grade(s) {
  const c = list()[idx]; status[c.id] = s; save(); updateStat();
  if (weakOnly && s === 'known') {
    moveTo(() => { if (!list().length) { weakOnly = false; $('#weakOnly').checked = false; idx = 0; toast('خلصت كل اللي محتاج مراجعة. برافو!'); } else idx = idx % list().length; });
  } else moveTo(() => idx = (idx + 1) % list().length);
}
function openCard(id) {
  catFilter = 'all'; weakOnly = false;
  idx = CARDS.findIndex(c => c.id === id);
  show('learn');
}

/* ================= LIBRARY ================= */
function renderLib() {
  view = 'lib';
  app.innerHTML = `<section class="lib">${CATS.map(([k, n]) => `<h2>${n}</h2><div class="grid">${CARDS.filter(c => c.cat === k).map(c => `<button class="tile ${status[c.id] || ''}" data-id="${c.id}"><img src="${icon(c)}" alt="" loading="lazy"><span>${c.short}</span></button>`).join('')}</div>`).join('')}</section>`;
  $$('.tile').forEach(b => b.addEventListener('click', () => openCard(b.dataset.id)));
}

/* ================= TEST ================= */
function renderTestStart() {
  view = 'test'; T = null;
  app.innerHTML = `<section class="tstart">
    <h2>اختبر نفسك</h2>
    <p class="lead">هتشوف صورة السونار من غير اسم العلامة. في الاختيار من متعدد بتظهر وسط الأسئلة حالات Cases كل 3 أسئلة تقريبًا.</p>
    <div class="lbl">القسم</div>
    <div class="opt-row" id="catPills">${[['all', 'الكل'], ...CATS].map(([k, n]) => `<button class="pill" data-cat="${k}" aria-pressed="${setup.cat === k}">${n}</button>`).join('')}</div>
    <div class="lbl">عدد الأسئلة</div>
    <div class="opt-row" id="nPills">${[[10, '10'], [20, '20'], [0, 'الكل']].map(([k, n]) => `<button class="pill" data-n="${k}" aria-pressed="${setup.n === k}">${n}</button>`).join('')}</div>
    <div class="modes">
      <button class="mode" data-mode="mcq"><b>اختيار من متعدد + حالات</b><span>اختار اسم العلامة، وحل حالات سريرية بينهم</span></button>
      <button class="mode" data-mode="recall"><b>فلاش كارد</b><span>فكّر الأول، اكشف الإجابة، وقيّم نفسك</span></button>
    </div></section>`;
  $$('#catPills .pill').forEach(b => b.addEventListener('click', () => { setup.cat = b.dataset.cat; $$('#catPills .pill').forEach(x => x.setAttribute('aria-pressed', x === b)); }));
  $$('#nPills .pill').forEach(b => b.addEventListener('click', () => { setup.n = +b.dataset.n; $$('#nPills .pill').forEach(x => x.setAttribute('aria-pressed', x === b)); }));
  $$('.mode').forEach(b => b.addEventListener('click', () => startTest(b.dataset.mode)));
}
function buildQuestions(mode) {
  const pool = CARDS.filter(c => setup.cat === 'all' || c.cat === setup.cat);
  const n = setup.n || pool.length + Math.floor(pool.length / 2);
  if (mode === 'recall') return shuffle(pool).slice(0, setup.n || pool.length).map(c => ({ type: 'sign', id: c.id }));
  const ids = new Set(pool.map(c => c.id));
  const cases = shuffle(CASES.filter(k => k.cards.some(id => ids.has(id))));
  const nCase = Math.min(cases.length, Math.floor(n / 3));
  const signs = shuffle(pool).slice(0, n - nCase);
  const out = []; let s = 0, k = 0;
  while (s < signs.length || k < nCase) {
    if (out.length % 3 === 2 && k < nCase) out.push({ type: 'case', id: cases[k++].id });
    else if (s < signs.length) out.push({ type: 'sign', id: signs[s++].id });
    else out.push({ type: 'case', id: cases[k++].id });
  }
  return out;
}
function prepare(q) {
  if (q.type === 'sign') {
    const c = byId(q.id);
    q.opts = shuffle([c, ...shuffle(CARDS.filter(x => x.id !== c.id && !sameGroup(x, c))).slice(0, 3)]).map(x => ({ id: x.id, t: x.name, ok: x.id === c.id }));
  } else {
    const k = CASES.find(x => x.id === q.id);
    q.opts = shuffle(k.options.map((t, i) => ({ t, ok: i === 0 })));
  }
  return q;
}
function startTest(mode) {
  const qs = buildQuestions(mode).map(prepare);
  if (!qs.length) { toast('مفيش أسئلة في القسم ده.'); return; }
  T = { mode, qs, i: 0, phase: 'q', picked: null, log: [] };
  renderQ();
}
function record(q, ok) {
  T.log[T.i] = ok;
  const ids = q.type === 'sign' ? [q.id] : CASES.find(x => x.id === q.id).cards;
  if (q.type === 'sign') status[q.id] = ok ? 'known' : 'again';
  else if (!ok) ids.forEach(id => status[id] = 'again');
  save(); updateStat();
}
const answerHTML = c => `<div class="answer"><div class="ans-head"><b>${c.name}</b><span>${c.means}</span></div><div class="facebox"><img src="${img(c, 'back')}" alt="${c.name}"></div></div>`;

function renderQ() {
  if (T.i >= T.qs.length) { renderResult(); return; }
  const q = T.qs[T.i], isCase = q.type === 'case';
  const c = isCase ? null : byId(q.id), k = isCase ? CASES.find(x => x.id === q.id) : null;
  const prompt = isCase
    ? `<div class="casebox"><small>CASE</small><p>${k.stem}</p></div>`
    : `<div class="shot"><img src="${img(c, 'us')}" alt="صورة سونار"></div>`;
  const qtext = isCase ? `<h2 class="qtext en">${k.q}</h2>` : `<h2 class="qtext">العلامة دي اسمها إيه؟</h2>`;
  const last = T.i + 1 >= T.qs.length;
  let body = '';
  if (T.mode === 'recall') {
    body = T.phase === 'q'
      ? `<div class="nextbar"><button class="btn primary" id="reveal">اكشف الإجابة</button></div>`
      : `<div class="answer" id="res">${answerHTML(c)}</div><div class="nextbar"><button class="btn bad" id="rNo">نسيتها</button><button class="btn good" id="rYes">افتكرتها</button></div>`;
  } else {
    const o = q.opts.map((x, n) => {
      let cls = '';
      if (T.phase === 'a') { if (x.ok) cls = 'good'; else if (n === T.picked) cls = 'bad'; }
      return `<button class="opt ${cls}" data-n="${n}" ${T.phase === 'a' ? 'disabled' : ''} dir="auto">${x.t}</button>`;
    }).join('');
    let after = '';
    if (T.phase === 'a') {
      const ok = q.opts[T.picked].ok, right = q.opts.find(x => x.ok).t;
      const fb = ok ? `<div class="fb good">صح ✓</div>` : `<div class="fb bad">غلط. الإجابة الصح: <b>${right}</b></div>`;
      after = `<div id="res">${fb}` + (isCase
        ? `<p class="why">${k.why}</p><div class="rel">${k.cards.map(id => `<button class="btn ghost" data-open="${id}">راجع الكارت: ${byId(id).short}</button>`).join('')}</div>`
        : answerHTML(c)) + `</div><div class="nextbar"><button class="btn primary" id="nextQ">${last ? 'شوف النتيجة' : 'السؤال التالي'}</button></div>`;
    }
    body = `<div class="opts">${o}</div>${after}`;
  }
  app.innerHTML = `<section class="tq">
    <div class="tbar"><span>سؤال ${T.i + 1} من ${T.qs.length}</span><div class="bar"><i style="width:${T.i / T.qs.length * 100}%"></i></div><button class="link" id="quit">خروج</button></div>
    ${prompt}${qtext}${body}</section>`;
  $('#quit').addEventListener('click', renderTestStart);
  const next = () => { T.i++; T.phase = 'q'; T.picked = null; renderQ(); window.scrollTo(0, 0); };
  if ($('#reveal')) $('#reveal').addEventListener('click', () => { T.phase = 'a'; renderQ(); const r = $('#res'); if (r) r.scrollIntoView({ block: 'start' }); });
  if ($('#rYes')) $('#rYes').addEventListener('click', () => { record(q, true); next(); });
  if ($('#rNo')) $('#rNo').addEventListener('click', () => { record(q, false); next(); });
  if ($('#nextQ')) $('#nextQ').addEventListener('click', next);
  $$('.opt').forEach(b => b.addEventListener('click', () => {
    T.picked = +b.dataset.n; T.phase = 'a'; const ok = q.opts[T.picked].ok; record(q, ok);
    try { navigator.vibrate && navigator.vibrate(ok ? 15 : [30, 40, 30]); } catch (e) {}
    renderQ(); const r = $('#res'); if (r) r.scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' });
  }));
  $$('[data-open]').forEach(b => b.addEventListener('click', () => openCard(b.dataset.open)));
}
function renderResult() {
  const total = T.qs.length, ok = T.log.filter(Boolean).length;
  const missed = T.qs.map((q, i) => ({ q, i })).filter(x => !T.log[x.i]);
  const msg = ok === total ? 'ممتاز، كله صح' : ok >= total * 0.6 ? 'كويس، راجع اللي فاتك' : 'محتاج مراجعة تانية، ابدأ بالكروت اللي تحت';
  const label = q => q.type === 'sign' ? byId(q.id).name : 'Case: ' + CASES.find(x => x.id === q.id).cards.map(id => byId(id).short).join(' / ');
  const first = q => q.type === 'sign' ? q.id : CASES.find(x => x.id === q.id).cards[0];
  app.innerHTML = `<section class="tres">
    <p class="score">${ok}<span>/ ${total}</span></p><h2>${msg}</h2>
    ${missed.length ? `<ul class="missed">${missed.map(x => `<li><span class="nm">${label(x.q)}</span><button class="btn ghost" data-open="${first(x.q)}">افتح الكارت</button></li>`).join('')}</ul>` : '<p class="lead">مفيش حاجة تتراجع.</p>'}
    <div class="row"><button class="btn primary" id="again">اختبار تاني</button><button class="btn ghost" id="toLearn">ارجع للمذاكرة</button></div></section>`;
  $('#again').addEventListener('click', () => startTest(T.mode));
  $('#toLearn').addEventListener('click', () => show('learn'));
  $$('[data-open]').forEach(b => b.addEventListener('click', () => openCard(b.dataset.open)));
}

/* ================= shell ================= */
const TABS = { learn: '#tabLearn', lib: '#tabLib', test: '#tabTest' };
function show(v) {
  Object.entries(TABS).forEach(([k, s]) => $(s).setAttribute('aria-selected', k === v));
  if (location.hash !== '#' + v) { try { location.hash = v; } catch (e) {} }
  if (v === 'learn') renderLearn(); else if (v === 'lib') renderLib(); else renderTestStart();
  window.scrollTo(0, 0);
}
Object.entries(TABS).forEach(([k, s]) => $(s).addEventListener('click', () => { if (view !== k) show(k); }));
window.addEventListener('hashchange', () => {
  const v = ['learn', 'lib', 'test'].includes(location.hash.slice(1)) ? location.hash.slice(1) : 'learn';
  if (v !== view && CARDS.length) show(v);
});
document.addEventListener('keydown', e => {
  if (view !== 'learn' || !$('#next') || e.target.closest('select,input')) return;
  if (e.key === 'ArrowLeft') $('#next').click();
  else if (e.key === 'ArrowRight') $('#prev').click();
  else if (flipped && e.key === '1') grade('again');
  else if (flipped && e.key === '2') grade('known');
});
let toastT;
function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.hidden = false;
  clearTimeout(toastT); toastT = setTimeout(() => t.hidden = true, 3500);
}

/* ================= PWA ================= */
let deferred = null;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferred = e; $('#installBtn').hidden = false; });
$('#installBtn').addEventListener('click', async () => {
  if (!deferred) return; deferred.prompt(); try { await deferred.userChoice; } catch (e) {} deferred = null; $('#installBtn').hidden = true;
});
window.addEventListener('appinstalled', () => { $('#installBtn').hidden = true; });
const standalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone;
if (/iphone|ipad|ipod/i.test(navigator.userAgent) && !standalone) $('#iosNote').hidden = false;

if ('serviceWorker' in navigator) {
  const hadController = !!navigator.serviceWorker.controller;
  let refreshing = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (hadController && !refreshing) { refreshing = true; location.reload(); } });
  navigator.serviceWorker.addEventListener('message', e => {
    if (e.data && e.data.type === 'offline-ready') {
      let seen = false; try { seen = localStorage.getItem('usSigns.offline') === '1'; localStorage.setItem('usSigns.offline', '1'); } catch (x) {}
      if (!seen) toast('تمام! التطبيق جاهز يشتغل بدون نت.');
    }
  });
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}

/* ================= boot ================= */
Promise.all([fetch('data/cards.json').then(r => r.json()), fetch('data/cases.json').then(r => r.json())])
  .then(([c, k]) => {
    CARDS = c; CASES = k; updateStat();
    const h = location.hash.slice(1);
    show(['learn', 'lib', 'test'].includes(h) ? h : 'learn');
  })
  .catch(() => { app.innerHTML = '<p class="empty">مقدرش أحمّل البيانات. افتح التطبيق مرة وأنت أونلاين الأول.</p>'; });
