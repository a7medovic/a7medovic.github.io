'use strict';
/* Ultrasound Signs: flashcards + quiz (sign recognition mixed with clinical cases). Works offline as a PWA. */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const app = $('#app');
const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

/* الأقسام زي «Master Collection — Fetal Medicine Funny Shapes»: [المعرف، الاسم، الإيموجي] */
const CATS = [
  ['head', 'الرأس والمخ والجمجمة', '🧠'],
  ['face', 'الوجه', '👶'],
  ['heart', 'القلب والأوعية الكبيرة', '❤️'],
  ['abd', 'البطن والجهاز الهضمي', '🫃'],
  ['uro', 'المسالك البولية', '🚽'],
  ['spine', 'العمود الفقري وعيوب الأنبوب العصبي', '🦴'],
  ['limbs', 'الهيكل العظمي والأطراف', '🦵'],
  ['placenta', 'المشيمة والحبل السري وبداية الحمل', '🧬'],
];
/* قوة التسمية: 1 علامة كلاسيكية موثقة، 2 مظهر وصفي يتعرف عليه، 3 محتاجة تعريف وتأكيد قبل استخدامها */
const TIERS = {
  1: { name: 'كلاسيكية', long: 'علامة كلاسيكية موثقة', desc: 'علامات معروفة ومسمّاة في المراجع، زي <bdi>Lemon</bdi>، <bdi>Banana</bdi>، <bdi>Double-bubble</bdi>، <bdi>Mermaid</bdi>.' },
  2: { name: 'وصفية', long: 'مظهر وصفي', desc: 'مظاهر بتتعرف بالشكل بس مش تشخيص لوحدها، زي <bdi>Club foot</bdi>، <bdi>Placental lake</bdi>.' },
  3: { name: 'للتأكيد', long: 'محتاجة تأكيد', desc: 'تسمية محتاجة تعريف وسياق واضح قبل ما تتستخدم كعلامة، زي <bdi>Hourglass</bdi>.' },
};
const tierTag = c => (c.tier ? `<span class="tier t${c.tier}">${TIERS[c.tier].name}</span>` : '');
const inCat = (c, k) => k === 'all' || c.cat === k || (c.also || []).includes(k);
const catName = id => (CATS.find(c => c[0] === id) || [])[1] || '';
/* أسماء قصيرة للأزرار (الصف بيتسحب أفقي) */
const SHORT = { head: 'الرأس والمخ', face: 'الوجه', heart: 'القلب', abd: 'البطن', uro: 'المسالك البولية', spine: 'العمود الفقري', limbs: 'العظام والأطراف', placenta: 'المشيمة والحمل' };
const catPill = c => `${c[2]} ${SHORT[c[0]] || c[1]}`;
const I = {
  prev: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>',
  next: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>',
  flip: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 0 1 13.7-5.6L20 9M20 4v5h-5M20 12a8 8 0 0 1-13.7 5.6L4 15M4 20v-5h5"/></svg>',
  search: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4-4"/></svg>',
  close: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  chev: '<svg class="chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>',
  mcq: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 7l2 2 3-3M5 15l2 2 3-3M13 8h6M13 16h6"/></svg>',
  cards: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="7" y="3.5" width="12" height="15" rx="2.5"/><path d="M5 7v11a2.5 2.5 0 0 0 2.5 2.5H15"/></svg>',
};
const CIRC = 94.25; // محيط دايرة نص قطرها 15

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
  const known = CARDS.filter(c => status[c.id] === 'known').length;
  $('#statNum').textContent = known + '/' + CARDS.length;
  $('#statRing').style.strokeDashoffset = String(CIRC * (1 - (CARDS.length ? known / CARDS.length : 0)));
}
const scrollTop = () => app.scrollTo(0, 0);
/* يوسّط العنصر جوه شريطه الأفقي بس. scrollIntoView كان بيحرّك الصفحة كلها ناحية اليمين ويسيب جزء فاضي
   (مثلًا لما تروح من أول كارت لآخر كارت مرة واحدة) */
/* ينزل للعنصر جوه المحتوى بس (رأسي، من غير ما يحرّك الصفحة يمين أو شمال) */
function scrollToEl(el, smooth) {
  if (!el) return;
  app.scrollBy({ top: el.getBoundingClientRect().top - app.getBoundingClientRect().top - 8, behavior: smooth && !reduce ? 'smooth' : 'auto' });
}
function centerInStrip(el) {
  const strip = el && el.parentElement; if (!strip) return;
  const a = strip.getBoundingClientRect(), b = el.getBoundingClientRect();
  strip.scrollBy({ left: (b.left + b.width / 2) - (a.left + a.width / 2), behavior: reduce ? 'auto' : 'smooth' });
}

/* ---------- state ---------- */
let view = 'learn', idx = 0, flipped = false, weakOnly = false, catFilter = 'all', T = null;
let setup = { cat: 'all', n: 10 };

const list = () => CARDS.filter(c => inCat(c, catFilter) && (!weakOnly || status[c.id] !== 'known'));
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const sameGroup = (a, b) => a.group && a.group === b.group;
const preload = c => { if (!c) return; [img(c, 'front'), img(c, 'back')].forEach(u => { const i = new Image(); i.src = u; }); };

/* ================= LEARN ================= */
function renderLearn() {
  view = 'learn';
  app.classList.add('fill');
  const review = CARDS.filter(c => status[c.id] !== 'known').length;
  app.innerHTML = `<section class="learn">
    <div class="pills" id="catPills" role="group" aria-label="القسم">
      <button class="pill review" id="weakOnly" aria-pressed="${weakOnly}" title="العلامات اللي لسه ما حفظتهاش"><span class="dot again"></span>للمراجعة <span class="n">${review}</span></button>
      ${[['all', 'الكل'], ...CATS.map(c => [c[0], catPill(c)])].map(([k, n]) => `<button class="pill" data-cat="${k}" aria-pressed="${catFilter === k}">${n}</button>`).join('')}
    </div>
    <div class="chips" id="chips" aria-label="العلامات"></div>
    <div class="stage"><div class="card" id="card" role="button" tabindex="0" aria-label="اقلب الكارت"><div class="inner"><div class="face" id="ff"></div><div class="face back" id="fb"></div></div></div></div>
    <div class="dock">
      <button class="btn icon ghost" id="prev" aria-label="السابق" title="السابق">${I.prev}</button>
      <div class="center" id="dockMid">
        <button class="btn primary" id="flipBtn">${I.flip}<span>اقلب الكارت</span></button>
        <button class="btn bad" id="gAgain" hidden>لسه بذاكرها</button>
        <button class="btn good" id="gKnown" hidden>حفظتها</button>
      </div>
      <button class="btn icon ghost" id="next" aria-label="التالي" title="التالي">${I.next}</button>
    </div>
    <div class="meta-row"><span class="count" id="count"></span><span id="tierNow"></span><p class="hint" id="hint">اضغط على الكارت تقلبه، واسحب للتالي</p></div>
    <p class="note" id="noteNow" hidden></p>
  </section>`;
  $('#flipBtn').addEventListener('click', toggleFlip);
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
  $$('#catPills [data-cat]').forEach(b => b.addEventListener('click', () => {
    catFilter = b.dataset.cat;
    $$('#catPills [data-cat]').forEach(x => x.setAttribute('aria-pressed', x === b));
    if (!list().length) setWeak(false);
    idx = 0; flipped = false; fill(); meta(); applyFlip();
    centerInStrip(b);
  }));
  $('#weakOnly').addEventListener('click', () => {
    setWeak(!weakOnly);
    if (!list().length) { setWeak(false); toast('كل العلامات في القسم ده محفوظة. جرّب الاختبار.'); return; }
    idx = 0; flipped = false; fill(); meta(); applyFlip();
  });
  if (!list().length) { weakOnly = false; catFilter = 'all'; }
  idx = Math.min(idx, list().length - 1);
  flipped = false; fill(); meta(); applyFlip();
}
function setWeak(on) {
  weakOnly = on;
  const b = $('#weakOnly'); if (b) b.setAttribute('aria-pressed', on);
}
function fill() {
  const L = list(), c = L[idx]; if (!c) return;
  $('#ff').innerHTML = `<img src="${img(c, 'front')}" alt="${c.name}" draggable="false">`;
  $('#fb').innerHTML = `<img src="${img(c, 'back')}" alt="${c.name}: النقاط المهمة" draggable="false">`;
  preload(L[(idx + 1) % L.length]);
}
function applyFlip() {
  $('#card').classList.toggle('flipped', flipped);
  $('#flipBtn').hidden = flipped;
  $('#gAgain').hidden = !flipped;
  $('#gKnown').hidden = !flipped;
  $('#hint').textContent = flipped ? 'قيّم نفسك، أو اضغط على الكارت ترجّعه' : 'اضغط على الكارت تقلبه، واسحب للتالي';
  // تنبيه العلامة (زي «Keyhole ≠ PUV») بعد ما الكارت يتقلب
  const c = list()[idx], n = $('#noteNow');
  if (n) { n.hidden = !(flipped && c && c.note); n.textContent = c && c.note ? '⚠️ ' + c.note : ''; }
}
function meta() {
  const L = list();
  $('#count').textContent = (idx + 1) + ' / ' + L.length;
  const cur = L[idx]; $('#tierNow').innerHTML = cur ? tierTag(cur) : '';
  $('#chips').innerHTML = L.map((c, i) => `<button class="chip ${status[c.id] || ''} ${i === idx ? 'on' : ''}" data-i="${i}"><img src="${icon(c)}" alt="" loading="lazy"><span class="dot"></span>${c.short}</button>`).join('');
  const rv = $('#weakOnly .n'); if (rv) rv.textContent = CARDS.filter(c => status[c.id] !== 'known').length;
  $$('.chip').forEach(b => b.addEventListener('click', () => moveTo(() => idx = +b.dataset.i)));
  centerInStrip($('.chip.on'));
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
    moveTo(() => { if (!list().length) { setWeak(false); idx = 0; toast('خلصت كل اللي محتاج مراجعة. برافو!'); } else idx = idx % list().length; });
  } else moveTo(() => idx = (idx + 1) % list().length);
}
function openCard(id) {
  catFilter = 'all'; weakOnly = false;
  idx = CARDS.findIndex(c => c.id === id);
  show('learn');
}

/* ================= LIBRARY ================= */
let libTier = 0;
function renderLib() {
  view = 'lib';
  const known = CARDS.filter(c => status[c.id] === 'known').length;
  const again = CARDS.filter(c => status[c.id] === 'again').length;
  const pct = n => (CARDS.length ? n / CARDS.length * 100 : 0);
  app.innerHTML = `<section class="lib">
    <div class="libtop">
      <label class="search">${I.search}<input id="q" type="search" placeholder="ابحث باسم العلامة أو اللي بتدل عليه" aria-label="بحث" autocomplete="off"></label>
      <div class="pills" id="tierPills" role="group" aria-label="قوة التسمية">${[[0, 'كل العلامات'], [1, '🟢 ' + TIERS[1].name], [2, '🟡 ' + TIERS[2].name], [3, '🔴 ' + TIERS[3].name]].map(([k, n]) => `<button class="pill" data-tier="${k}" aria-pressed="${libTier === k}">${n} <span class="n">${k ? CARDS.filter(c => c.tier === k).length : CARDS.length}</span></button>`).join('')}</div>
    </div>
    <div class="summary">
      <span class="big">${known}<small>/${CARDS.length}</small></span>
      <div class="meta"><b>العلامات اللي حفظتها</b>
        <div class="legend"><span><i class="dot known"></i>حفظتها ${known}</span><span><i class="dot again"></i>للمراجعة ${again}</span><span><i class="dot"></i>لسه ${CARDS.length - known - again}</span></div>
        <div class="progress"><i class="k" style="width:${pct(known)}%"></i><i class="a" style="width:${pct(again)}%"></i></div>
      </div>
    </div>
    <details class="tiers"><summary>تصنيف العلامات حسب قوة التسمية</summary>
      <ul>${[1, 2, 3].map(t => `<li><span class="tier t${t}">${TIERS[t].long}</span><span>${TIERS[t].desc}</span></li>`).join('')}</ul>
    </details>
    <div id="libList"></div>
  </section>`;
  const draw = () => {
    const t = ($('#q').value || '').trim().toLowerCase();
    const match = c => (!libTier || c.tier === libTier) && (!t || [c.name, c.short, c.means, c.note].some(x => (x || '').toLowerCase().includes(t)));
    const html = CATS.map(([k, n, e]) => {
      const all = CARDS.filter(c => inCat(c, k)), shown = all.filter(match);
      if (!shown.length) return '';
      const done = all.filter(c => status[c.id] === 'known').length;
      return `<div class="sec"><h2><span class="emo" aria-hidden="true">${e}</span>${n}</h2><span>${done}/${all.length}</span></div><div class="grid">${shown.map(c => `<button class="tile ${status[c.id] || ''}" data-id="${c.id}"><span class="dot"></span>${c.note ? '<span class="warn" title="فيها تنبيه">⚠️</span>' : ''}<img src="${icon(c)}" alt="" loading="lazy"><span class="nm">${c.short}</span>${tierTag(c)}</button>`).join('')}</div>`;
    }).join('');
    $('#libList').innerHTML = html || '<p class="empty">مفيش علامة بالاسم ده.</p>';
    $$('.tile').forEach(b => b.addEventListener('click', () => openCard(b.dataset.id)));
  };
  draw();
  $('#q').addEventListener('input', draw);
  $$('#tierPills [data-tier]').forEach(b => b.addEventListener('click', () => {
    libTier = +b.dataset.tier;
    $$('#tierPills [data-tier]').forEach(x => x.setAttribute('aria-pressed', x === b));
    draw();
  }));
}

/* ================= TEST ================= */
function renderTestStart() {
  view = 'test'; T = null;
  app.innerHTML = `<section class="tstart">
    <div class="hero"><h2>اختبر نفسك</h2>
      <p class="lead">هتشوف صورة السونار من غير اسم العلامة. وفي الاختيار من متعدد بتظهر حالات Cases وسط الأسئلة كل 3 أسئلة تقريبًا.</p></div>
    <span class="lbl">القسم</span>
    <div class="pills" id="catPills" role="group" aria-label="القسم">${[['all', 'الكل'], ...CATS.map(c => [c[0], catPill(c)])].map(([k, n]) => `<button class="pill" data-cat="${k}" aria-pressed="${setup.cat === k}">${n}</button>`).join('')}</div>
    <span class="lbl">عدد الأسئلة</span>
    <div class="seg" id="nPills" role="group" aria-label="عدد الأسئلة">${[[10, '10'], [20, '20'], [0, 'الكل']].map(([k, n]) => `<button data-n="${k}" aria-pressed="${setup.n === k}">${n}</button>`).join('')}</div>
    <div class="modes">
      <button class="mode" data-mode="mcq"><span class="ic">${I.mcq}</span><span class="tx"><b>اختيار من متعدد + حالات</b><span>اختار اسم العلامة، وحل حالات سريرية بينهم</span></span>${I.chev}</button>
      <button class="mode" data-mode="recall"><span class="ic pk">${I.cards}</span><span class="tx"><b>فلاش كارد</b><span>فكّر الأول، اكشف الإجابة، وقيّم نفسك</span></span>${I.chev}</button>
    </div></section>`;
  $$('#catPills .pill').forEach(b => b.addEventListener('click', () => { setup.cat = b.dataset.cat; $$('#catPills .pill').forEach(x => x.setAttribute('aria-pressed', x === b)); }));
  $$('#nPills button').forEach(b => b.addEventListener('click', () => { setup.n = +b.dataset.n; $$('#nPills button').forEach(x => x.setAttribute('aria-pressed', x === b)); }));
  $$('.mode').forEach(b => b.addEventListener('click', () => startTest(b.dataset.mode)));
}
function buildQuestions(mode) {
  const pool = CARDS.filter(c => inCat(c, setup.cat));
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
const answerHTML = c => `<div class="answer"><div class="ans-head"><b>${c.name}</b><span>${c.means}</span>${tierTag(c)}</div>${c.note ? `<p class="note">⚠️ ${c.note}</p>` : ''}<div class="facebox"><img src="${img(c, 'back')}" alt="${c.name}"></div></div>`;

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
      return `<button class="opt ${cls}" data-n="${n}" ${T.phase === 'a' ? 'disabled' : ''}><span class="k">${'ABCDEF'[n]}</span><span>${x.t}</span></button>`;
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
    <div class="tbar"><button class="btn icon ghost" id="quit" aria-label="خروج من الاختبار" title="خروج">${I.close}</button><div class="bar"><i style="width:${T.i / T.qs.length * 100}%"></i></div><span class="num">${T.i + 1} / ${T.qs.length}</span></div>
    ${prompt}${qtext}${body}</section>`;
  $('#quit').addEventListener('click', renderTestStart);
  const next = () => { T.i++; T.phase = 'q'; T.picked = null; renderQ(); scrollTop(); };
  if ($('#reveal')) $('#reveal').addEventListener('click', () => { T.phase = 'a'; renderQ(); scrollToEl($('#res')); });
  if ($('#rYes')) $('#rYes').addEventListener('click', () => { record(q, true); next(); });
  if ($('#rNo')) $('#rNo').addEventListener('click', () => { record(q, false); next(); });
  if ($('#nextQ')) $('#nextQ').addEventListener('click', next);
  $$('.opt').forEach(b => b.addEventListener('click', () => {
    T.picked = +b.dataset.n; T.phase = 'a'; const ok = q.opts[T.picked].ok; record(q, ok);
    try { navigator.vibrate && navigator.vibrate(ok ? 15 : [30, 40, 30]); } catch (e) {}
    renderQ(); scrollToEl($('#res'), true);
  }));
  $$('[data-open]').forEach(b => b.addEventListener('click', () => openCard(b.dataset.open)));
}
function renderResult() {
  const total = T.qs.length, ok = T.log.filter(Boolean).length;
  const missed = T.qs.map((q, i) => ({ q, i })).filter(x => !T.log[x.i]);
  const msg = ok === total ? 'ممتاز، كله صح' : ok >= total * 0.6 ? 'كويس، راجع اللي فاتك' : 'محتاج مراجعة تانية، ابدأ بالكروت اللي تحت';
  const label = q => q.type === 'sign' ? byId(q.id).name : 'Case: ' + CASES.find(x => x.id === q.id).cards.map(id => byId(id).short).join(' / ');
  const first = q => q.type === 'sign' ? q.id : CASES.find(x => x.id === q.id).cards[0];
  const off = CIRC * (1 - (total ? ok / total : 0));
  app.innerHTML = `<section class="tres">
    <div class="score"><div class="ringbig"><svg viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="15"/><circle class="val" cx="18" cy="18" r="15" style="stroke-dashoffset:${off}"/></svg><b>${ok}/${total}</b></div>
      <div><h2>${msg}</h2><p>${missed.length ? `فاتك ${missed.length} — افتح الكارت وراجعه` : 'مفيش حاجة تتراجع'}</p></div></div>
    ${missed.length ? `<ul class="missed">${missed.map(x => `<li><span class="nm">${label(x.q)}</span><button class="btn ghost" data-open="${first(x.q)}">افتح الكارت</button></li>`).join('')}</ul>` : ''}
    <div class="row" style="margin-top:14px"><button class="btn primary" id="again">اختبار تاني</button><button class="btn ghost" id="toLearn">ارجع للمذاكرة</button></div></section>`;
  $('#again').addEventListener('click', () => startTest(T.mode));
  $('#toLearn').addEventListener('click', () => show('learn'));
  $$('[data-open]').forEach(b => b.addEventListener('click', () => openCard(b.dataset.open)));
}

/* ================= shell ================= */
const TABS = { learn: '#tabLearn', lib: '#tabLib', test: '#tabTest' };
function show(v) {
  Object.entries(TABS).forEach(([k, s]) => $(s).setAttribute('aria-selected', k === v));
  if (location.hash !== '#' + v) { try { location.hash = v; } catch (e) {} }
  app.classList.remove('fill');
  if (v === 'learn') renderLearn(); else if (v === 'lib') renderLib(); else renderTestStart();
  scrollTop();
}
Object.entries(TABS).forEach(([k, s]) => $(s).addEventListener('click', () => { if (view !== k) show(k); }));
window.addEventListener('hashchange', () => {
  const v = ['learn', 'lib', 'test'].includes(location.hash.slice(1)) ? location.hash.slice(1) : 'learn';
  if (v !== view && CARDS.length) show(v);
});
document.addEventListener('keydown', e => {
  if (view !== 'learn' || !$('#next') || e.target.closest('select,input')) return;
  if (e.key === ' ' && !e.target.closest('button')) { e.preventDefault(); toggleFlip(); return; }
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
