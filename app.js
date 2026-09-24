'use strict';
/* =========================================================
   FORJA — diário de treino e composição corporal
   Dados: localStorage (fica só no celular). Backup em JSON.
   ========================================================= */

/* ---------- utilidades ---------- */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const pad = n => String(n).padStart(2, '0');
const dstr = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const today = () => dstr(new Date());
const parseD = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (s, n) => { const d = parseD(s); d.setDate(d.getDate() + n); return dstr(d); };
const daysBetween = (a, b) => Math.round((parseD(b) - parseD(a)) / 864e5);
const num = s => { if (s === '' || s == null) return NaN; return parseFloat(String(s).replace(',', '.')); };
const round = (n, d = 1) => Math.round(n * 10 ** d) / 10 ** d;
const fmtN = (n, dec = 1) => (n == null || isNaN(n)) ? '—' : Number(n).toLocaleString('pt-BR', { maximumFractionDigits: dec });
const inVal = n => (n == null || isNaN(n)) ? '' : String(round(n, 2)).replace('.', ',');
const MON = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const MONL = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const DOWL = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const fmtD = s => { const d = parseD(s); return `${d.getDate()} ${MON[d.getMonth()]}`; };
const fmtDY = s => { const d = parseD(s); return `${d.getDate()} ${MON[d.getMonth()]} ${String(d.getFullYear()).slice(2)}`; };
const fmtDLong = s => { const d = parseD(s); return `${DOWL[d.getDay()]}, ${d.getDate()} de ${MONL[d.getMonth()]}`; };
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
const relD = s => { const n = daysBetween(s, today()); return n === 0 ? 'hoje' : n === 1 ? 'ontem' : n < 7 ? `há ${n} dias` : fmtD(s); };
const fmtVol = v => v >= 10000 ? fmtN(v / 1000, 1) + 't' : fmtN(v, 0);
const buzz = p => { try { navigator.vibrate && navigator.vibrate(p); } catch (e) { } };

const IC = {
  today: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11"/></svg>',
  list: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M8 6h13M8 12h13M8 18h13"/><circle cx="3.5" cy="6" r="1.2" fill="currentColor"/><circle cx="3.5" cy="12" r="1.2" fill="currentColor"/><circle cx="3.5" cy="18" r="1.2" fill="currentColor"/></svg>',
  chart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 17l5.5-5.5 4 4L21 7"/><path d="M15 7h6v6"/></svg>',
  body: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="4.5" r="2.2"/><path d="M5 9h14M12 9v5M9 22l3-8 3 8"/></svg>',
  gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  timer: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M9 2h6"/></svg>',
};

/* ---------- dados ---------- */
const KEY = 'forja.v1';
const DEFAULT_SETTINGS = { sex: 'M', birth: 1990, height: 175, stepW: 2.5, rest: 90, protocol: 'jp7' };
let S;

function findEx(name) { const e = EXERCISES.find(x => x.name === name); return e ? e.id : null; }
function seed() {
  const ids = names => names.map(findEx).filter(Boolean);
  return {
    v: 1,
    settings: { ...DEFAULT_SETTINGS },
    customEx: [], favs: [],
    splits: [
      { id: uid(), name: 'A · Peito/Tríceps', ex: ids(['Supino reto (barra)', 'Supino inclinado (halteres)', 'Crucifixo máquina (peck deck)', 'Tríceps corda', 'Tríceps testa (barra W)']) },
      { id: uid(), name: 'B · Costas/Bíceps', ex: ids(['Puxada frontal aberta', 'Remada curvada (barra)', 'Remada baixa (triângulo)', 'Rosca direta (barra W)', 'Rosca martelo']) },
      { id: uid(), name: 'C · Pernas/Ombros', ex: ids(['Agachamento livre (barra)', 'Leg press 45°', 'Cadeira extensora', 'Mesa flexora', 'Desenvolvimento (halteres)', 'Elevação lateral (halteres)', 'Panturrilha em pé (máquina)']) },
    ],
    logs: [], body: [],
    ui: { split: null, splitDay: null, evoEx: null, evoM: null, bodyM: 'wt' },
  };
}
function load() {
  try {
    const d = JSON.parse(localStorage.getItem(KEY));
    if (d && d.v) { d.settings = { ...DEFAULT_SETTINGS, ...d.settings }; d.ui = { ...seed().ui, ...d.ui }; return d; }
  } catch (e) { }
  return null;
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(S)); }
  catch (e) { toast('⚠️ Não foi possível salvar'); }
}

let EXMAP = {};
function rebuildEx() { EXMAP = {}; for (const e of allEx()) EXMAP[e.id] = e; }
const allEx = () => EXERCISES.concat(S.customEx);
const getEx = id => EXMAP[id];
const cat = id => CATS.find(c => c.id === id) || { id, name: id, color: '#888' };
const catColor = id => cat(id).color;

/* ---------- tipos de exercício ---------- */
function kindCfg(kind) {
  if (kind === 'cardio') return { a: { label: 'Tempo', unit: 'min', step: 1, big: 5 }, b: { label: 'Distância', unit: 'km', step: 0.5, big: null } };
  if (kind === 'time') return { a: { label: 'Tempo', unit: 'segundos', step: 5, big: 15 }, b: null };
  return { a: { label: 'Carga', unit: 'kg', step: S.settings.stepW, big: 5 }, b: { label: 'Repetições', unit: '', step: 1, big: null } };
}
const e1rm = (w, r) => !w ? 0 : r <= 1 ? w : w * (1 + r / 30); // Epley
function score(l, kind) { if (kind === 'reps') return l.w > 0 ? e1rm(l.w, l.r) : l.r; return l.w; }
function setLabel(l, kind) {
  if (kind === 'cardio') return `${fmtN(l.w)} min${l.r ? ` · ${fmtN(l.r)} km` : ''}`;
  if (kind === 'time') return `${fmtN(l.w, 0)} s`;
  return l.w ? `${fmtN(l.w)} kg × ${l.r}` : `${l.r} reps`;
}
function setShort(l, kind) {
  if (kind === 'cardio') return `${fmtN(l.w)}′${l.r ? ' ' + fmtN(l.r) + 'km' : ''}`;
  if (kind === 'time') return `${fmtN(l.w, 0)}s`;
  return l.w ? `${fmtN(l.w)}×${l.r}` : `${l.r} reps`;
}

/* ---------- consultas ---------- */
const logsOf = id => S.logs.filter(l => l.ex === id).sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : a.t - b.t);
function sessionsOf(id) {
  const m = new Map();
  for (const l of logsOf(id)) { if (!m.has(l.d)) m.set(l.d, []); m.get(l.d).push(l); }
  return [...m.entries()].map(([d, sets]) => ({ d, sets }));
}
function topSet(sets, kind) { return sets.reduce((a, b) => score(b, kind) > score(a, kind) ? b : a); }
function lastSession(id, beforeD) { const ss = sessionsOf(id).filter(s => s.d < beforeD); return ss.length ? ss[ss.length - 1] : null; }
function bestOf(id, excludeLogId) {
  const ex = getEx(id); let best = null;
  for (const l of S.logs) if (l.ex === id && l.id !== excludeLogId) { const sc = score(l, ex.kind); if (!best || sc > best.sc) best = { sc, l }; }
  return best;
}
function isPR(l) {
  const ex = getEx(l.ex); if (!ex) return false;
  const sc = score(l, ex.kind);
  const prev = S.logs.filter(x => x.ex === l.ex && (x.d < l.d || (x.d === l.d && x.t < l.t)));
  if (!prev.length || sc <= 0) return false;
  return sc > Math.max(...prev.map(x => score(x, ex.kind))) + 1e-9;
}
function suggestedSplit() {
  if (!S.splits.length) return null;
  const t = today();
  const past = S.logs.filter(l => l.sp && l.d < t && S.splits.some(s => s.id === l.sp)).sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : a.t - b.t);
  if (!past.length) return S.splits[0].id;
  const i = S.splits.findIndex(s => s.id === past[past.length - 1].sp);
  return S.splits[(i + 1) % S.splits.length].id;
}
function ensureSplitForToday() {
  const t = today();
  if (S.ui.splitDay === t && (S.ui.split === null || S.splits.some(s => s.id === S.ui.split))) return;
  const tl = S.logs.filter(l => l.d === t && l.sp);
  S.ui.split = tl.length ? tl[tl.length - 1].sp : suggestedSplit();
  S.ui.splitDay = t; save();
}
const trainedDays = () => new Set(S.logs.map(l => l.d));

/* ---------- composição corporal ---------- */
const SKF = { peitoral: 'Peitoral', axilar: 'Axilar média', triceps: 'Tríceps', subescapular: 'Subescapular', abdominal: 'Abdominal', suprailiaca: 'Suprailíaca', coxa: 'Coxa' };
const CIRC = { cintura: 'Cintura', abdomen: 'Abdômen', quadril: 'Quadril', torax: 'Tórax', braco: 'Braço relaxado', bracoc: 'Braço contraído', coxa: 'Coxa', panturrilha: 'Panturrilha' };
function protoSites(p, sex) {
  if (p === 'jp3') return sex === 'F' ? ['triceps', 'suprailiaca', 'coxa'] : ['peitoral', 'abdominal', 'coxa'];
  if (p === 'jp7') return Object.keys(SKF);
  return [];
}
const protoName = p => p === 'jp3' ? 'Jackson & Pollock 3 dobras' : p === 'jp7' ? 'Jackson & Pollock 7 dobras' : 'Sem dobras';
function ageAt(d) { const y = S.settings.birth; return y ? parseD(d).getFullYear() - y : 30; }
function calcBF(e) {
  const sex = S.settings.sex, sites = protoSites(e.p, sex);
  if (!sites.length) return null;
  const v = sites.map(k => num(e.s?.[k]));
  if (v.some(x => isNaN(x))) return null;
  const s = v.reduce((a, b) => a + b, 0), a = ageAt(e.d);
  let D;
  if (e.p === 'jp3') D = sex === 'F' ? 1.0994921 - 0.0009929 * s + 0.0000023 * s * s - 0.0001392 * a
                                     : 1.10938 - 0.0008267 * s + 0.0000016 * s * s - 0.0002574 * a;
  else D = sex === 'F' ? 1.097 - 0.00046971 * s + 0.00000056 * s * s - 0.00012828 * a
                       : 1.112 - 0.00043499 * s + 0.00000055 * s * s - 0.00028826 * a;
  const bf = 495 / D - 450; // Siri
  return { sum: s, D, bf };
}
function evalMetrics(e) {
  const wt = num(e.wt), r = calcBF(e), h = S.settings.height / 100;
  const cint = num(e.c?.cintura), quad = num(e.c?.quadril);
  const o = { wt: isNaN(wt) ? null : wt, bf: r ? r.bf : null, sum: r ? r.sum : null, D: r ? r.D : null, cintura: isNaN(cint) ? null : cint };
  o.fm = (o.wt != null && o.bf != null) ? o.wt * o.bf / 100 : null;
  o.lm = (o.wt != null && o.fm != null) ? o.wt - o.fm : null;
  o.imc = (o.wt != null && h) ? o.wt / (h * h) : null;
  o.rcq = (!isNaN(cint) && !isNaN(quad) && quad) ? cint / quad : null;
  o.rce = (!isNaN(cint) && h) ? cint / (h * 100) : null;
  return o;
}
const bodySorted = () => S.body.slice().sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : 0);

/* ---------- toast / timer de descanso ---------- */
let toastT;
function toast(msg, cls = '') {
  const t = $('#toast'); t.className = cls; t.innerHTML = msg;
  requestAnimationFrame(() => t.classList.add('show'));
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), cls === 'pr' ? 3200 : 2000);
}
let restEnd = 0, restTimer = null;
function startRest() {
  const sec = S.settings.rest; if (!sec) return;
  restEnd = Date.now() + sec * 1000; tickRest();
  clearInterval(restTimer); restTimer = setInterval(tickRest, 250);
}
function tickRest() {
  const el = $('#rest'), left = Math.ceil((restEnd - Date.now()) / 1000);
  if (left <= 0) {
    clearInterval(restTimer); restTimer = null;
    el.className = 'on end'; el.innerHTML = `${IC.timer} Bora! <small>próxima série</small>`;
    buzz([250, 120, 250]); setTimeout(() => { if (!restTimer) el.className = ''; }, 6000);
    return;
  }
  el.className = 'on';
  el.innerHTML = `${IC.timer} ${Math.floor(left / 60)}:${pad(left % 60)} <small>descanso</small>`;
}
function stopRest() { clearInterval(restTimer); restTimer = null; $('#rest').className = ''; }

/* ---------- sheets (painéis deslizantes) ---------- */
const sheets = []; let histPushed = false, ignorePop = false;
function openSheet(render, opts = {}) {
  if (!histPushed) { history.pushState({ sheet: 1 }, ''); histPushed = true; }
  const el = document.createElement('div'); el.className = 'sheet-wrap';
  el.innerHTML = '<div class="sheet-bg"></div><div class="sheet"><div class="grab"></div><div class="sheet-body"></div></div>';
  document.body.appendChild(el); document.body.classList.add('lock');
  const o = { el, body: el.querySelector('.sheet-body'), render, onClose: opts.onClose, ...opts.state };
  o.refresh = () => { const sc = el.querySelector('.sheet').scrollTop; o.body.innerHTML = render(o); el.querySelector('.sheet').scrollTop = sc; };
  sheets.push(o); o.refresh();
  el.querySelector('.sheet-bg').addEventListener('click', () => closeSheet());
  requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('open')));
  return o;
}
function _closeTop() {
  const o = sheets.pop(); if (!o) return;
  o.el.classList.remove('open'); setTimeout(() => o.el.remove(), 320);
  if (!sheets.length) document.body.classList.remove('lock');
  o.onClose && o.onClose(o);
}
function closeSheet() {
  _closeTop();
  if (!sheets.length && histPushed) { histPushed = false; ignorePop = true; history.back(); }
}
function swapSheet(fn) { _closeTop(); fn(); } // fecha o atual e abre outro sem mexer no histórico
window.addEventListener('popstate', () => {
  if (ignorePop) { ignorePop = false; return; }
  histPushed = false;
  if (sheets.length) { _closeTop(); if (sheets.length) { history.pushState({ sheet: 1 }, ''); histPushed = true; } }
});
const topSheet = () => sheets[sheets.length - 1];

/* ---------- navegação ---------- */
let tab = 'hoje';
const TABS = [['hoje', 'Hoje', 'today'], ['treinos', 'Treinos', 'list'], ['evolucao', 'Evolução', 'chart'], ['corpo', 'Corpo', 'body']];
function render() {
  const V = { hoje: renderHoje, treinos: renderLib, evolucao: renderEvo, corpo: renderCorpo };
  $('#app').innerHTML = V[tab]();
  $('#tabs').innerHTML = `<div class="tabbar-in">${TABS.map(([id, l, ic]) => `<button class="tab ${tab === id ? 'on' : ''}" data-act="tab" data-id="${id}">${IC[ic]}${l}</button>`).join('')}</div>`;
}
function go(t) { tab = t; render(); window.scrollTo(0, 0); }

/* =========================================================
   TELA: HOJE
   ========================================================= */
function ring(p) {
  const r = 32, c = 2 * Math.PI * r;
  return `<div class="ring"><svg viewBox="0 0 78 78"><circle cx="39" cy="39" r="${r}" stroke="rgba(255,255,255,.25)" stroke-width="8" fill="none"/>
    <circle cx="39" cy="39" r="${r}" stroke="#fff" stroke-width="8" fill="none" stroke-linecap="round" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - p)}" style="transition:stroke-dashoffset .6s"/></svg>
    <span>${Math.round(p * 100)}%</span></div>`;
}
function weekDots() {
  const t = today(), d = parseD(t), dow = (d.getDay() + 6) % 7, mon = addDays(t, -dow), td = trainedDays();
  const L = ['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom'];
  return `<div class="week">${L.map((l, i) => { const ds = addDays(mon, i); return `<div class="wd ${td.has(ds) ? 'on' : ''} ${ds === t ? 'today' : ''}"><i>${parseD(ds).getDate()}</i>${l}</div>`; }).join('')}</div>`;
}
function exCard(id, tl) {
  const ex = getEx(id); if (!ex) return '';
  const sets = tl.filter(l => l.ex === id).sort((a, b) => a.t - b.t);
  const last = lastSession(id, today());
  const sub = last ? `Última (${relD(last.d)}): ${esc(setLabel(topSet(last.sets, ex.kind), ex.kind))} · ${last.sets.length} ${last.sets.length > 1 ? 'séries' : 'série'}` : 'Primeira vez — bora!';
  return `<button class="ex-card ${sets.length ? 'done' : ''}" data-act="log" data-ex="${id}" style="--c:${catColor(ex.cat)}">
    <span class="ex-bar"></span>
    <span class="ex-main"><span class="ex-name">${esc(ex.name)}</span><span class="ex-sub">${sub}</span>
      ${sets.length ? `<span class="pills">${sets.map(l => `<span class="pill ${isPR(l) ? 'pr' : ''}">${isPR(l) ? '🏆 ' : ''}${esc(setShort(l, ex.kind))}</span>`).join('')}</span>` : ''}</span>
    <span class="ex-n">${sets.length ? `<b>${sets.length}</b><small>séries</small>` : IC.plus}</span></button>`;
}
function renderHoje() {
  ensureSplitForToday();
  const t = today(), tl = S.logs.filter(l => l.d === t);
  const sp = S.splits.find(s => s.id === S.ui.split);
  const sug = suggestedSplit();
  const ids = sp ? sp.ex.filter(getEx) : [];
  const extra = [...new Set(tl.map(l => l.ex))].filter(id => !ids.includes(id) && getEx(id));
  const done = ids.filter(id => tl.some(l => l.ex === id)).length;
  const vol = tl.reduce((a, l) => a + (getEx(l.ex)?.kind === 'reps' ? l.w * l.r : 0), 0);
  const pct = ids.length ? done / ids.length : (tl.length ? 1 : 0);
  return `
  <header class="top"><div><div class="sub">${cap(fmtDLong(t))}</div><h1>Bora treinar</h1></div><button class="icon-btn" data-act="settings" aria-label="Ajustes">${IC.gear}</button></header>
  <section class="hero">${ring(pct)}
    <div class="hero-txt"><div class="hero-k">${sp ? esc(sp.name) : 'Treino livre'}</div>
      <div class="hero-stats"><div><b>${tl.length}</b><span>séries</span></div><div><b>${fmtVol(vol)}</b><span>volume kg</span></div><div><b>${done}/${ids.length}</b><span>exercícios</span></div></div>
    </div></section>
  ${weekDots()}
  <div class="chips scroll">
    ${S.splits.map(s => `<button class="chip ${s.id === S.ui.split ? 'on' : ''}" data-act="split" data-id="${s.id}">${esc(s.name)}${s.id === sug && s.id !== S.ui.split ? '<span class="sug"></span>' : ''}</button>`).join('')}
    <button class="chip ${S.ui.split === null ? 'on' : ''}" data-act="split" data-id="">Livre</button>
    <button class="chip ghost" data-act="newsplit">+ Nova divisão</button>
  </div>
  <div class="list">${ids.map(id => exCard(id, tl)).join('') || (sp ? `<div class="empty">Essa divisão ainda não tem exercícios.<br><button class="link" data-act="editsplit" data-id="${sp.id}">Adicionar exercícios</button></div>` : '')}</div>
  ${extra.length ? `<h3 class="sec">${sp ? 'Extras de hoje' : 'Feitos hoje'}</h3><div class="list">${extra.map(id => exCard(id, tl)).join('')}</div>` : ''}
  <button class="btn ghost mt" data-act="addavulso">${IC.plus.replace('<svg', '<svg width="18" height="18"')} Registrar outro exercício</button>
  ${sp ? `<button class="link" data-act="editsplit" data-id="${sp.id}">Editar “${esc(sp.name)}”</button>` : ''}`;
}

/* ---------- registrar série ---------- */
function prefill(id) {
  const ex = getEx(id), t = today();
  const tl = logsOf(id).filter(l => l.d === t);
  if (tl.length) { const l = tl[tl.length - 1]; return { w: l.w, r: l.r }; }
  const last = lastSession(id, t);
  if (last) { const l = topSet(last.sets, ex.kind); return { w: l.w, r: l.r }; }
  return ex.kind === 'cardio' ? { w: 20, r: 0 } : ex.kind === 'time' ? { w: 30, r: 1 } : { w: ex.eq === 'peso' ? 0 : 20, r: 10 };
}
function openLogger(id) {
  const p = prefill(id);
  openSheet(loggerHTML, { state: { ex: id, w: p.w, r: p.r } });
}
function stepper(f, cfg, val) {
  const big = cfg.big ? `<button class="sb s" data-act="adj" data-f="${f}" data-v="${-cfg.big}">−${fmtN(cfg.big)}</button>` : '';
  const bigp = cfg.big ? `<button class="sb s" data-act="adj" data-f="${f}" data-v="${cfg.big}">+${fmtN(cfg.big)}</button>` : '';
  return `<div class="stp"><div class="stp-l">${cfg.label}${cfg.unit ? ` <span style="opacity:.6">(${cfg.unit})</span>` : ''}</div>
    <div class="stp-r">${big}<button class="sb" data-act="adj" data-f="${f}" data-v="${-cfg.step}">−</button>
    <input class="sv" data-in="lg" data-f="${f}" inputmode="decimal" enterkeyhint="done" value="${inVal(val)}" autocomplete="off">
    <button class="sb" data-act="adj" data-f="${f}" data-v="${cfg.step}">+</button>${bigp}</div></div>`;
}
function loggerHTML(o) {
  const ex = getEx(o.ex), k = kindCfg(ex.kind), c = cat(ex.cat), t = today();
  const sets = logsOf(o.ex).filter(l => l.d === t);
  const best = bestOf(o.ex);
  let prl = '';
  if (best) {
    prl = ex.kind === 'reps' && best.l.w > 0 ? `Recorde: <b>${esc(setLabel(best.l, ex.kind))}</b> · 1RM est. ${fmtN(best.sc, 0)} kg` : `Recorde: <b>${esc(setLabel(best.l, ex.kind))}</b>`;
  }
  const hist = sessionsOf(o.ex).filter(s => s.d < t).slice(-4).reverse();
  return `
  <div class="sh-head"><div><span class="tag" style="--c:${c.color}">${c.name}</span><h2>${esc(ex.name)}</h2><div class="prline">${prl || 'Sem registros ainda'}</div></div>
    <button class="x" data-act="close">✕</button></div>
  ${stepper('w', k.a, o.w)}
  ${k.b ? stepper('r', k.b, o.r) : ''}
  <button class="btn primary" data-act="addset">Registrar série ${sets.length + 1}</button>
  ${sets.length ? `<h3 class="sec">Hoje</h3><div class="setrows">${sets.map((l, i) => {
    const pr = isPR(l);
    return `<div class="setrow ${pr ? 'pr' : ''}"><span class="n">${pr ? '🏆' : i + 1}</span><span class="m">${esc(setLabel(l, ex.kind))}</span>
      ${ex.kind === 'reps' && l.w > 0 ? `<span class="e">1RM ${fmtN(e1rm(l.w, l.r), 0)}</span>` : ''}<button class="del" data-act="delset" data-id="${l.id}" aria-label="Apagar">✕</button></div>`;
  }).join('')}</div>` : ''}
  ${hist.length ? `<h3 class="sec">Sessões anteriores</h3><div class="hist">${hist.map(s => `<div><span>${relD(s.d)}</span><span>${s.sets.map(l => esc(setShort(l, ex.kind))).join(' · ')}</span></div>`).join('')}</div>` : ''}
  <button class="link" data-act="goevo" data-ex="${o.ex}">Ver gráfico de evolução →</button>`;
}
function addSet(o) {
  const ex = getEx(o.ex), k = kindCfg(ex.kind);
  const w = num(o.w), r = k.b ? num(o.r) : 1;
  if (isNaN(w) || w < 0 || (k.b && (isNaN(r) || r < 0)) || (ex.kind === 'reps' && r < 1) || (ex.kind !== 'reps' && w <= 0)) { toast('Confira os valores'); return; }
  const sp = S.splits.find(s => s.id === S.ui.split);
  const l = { id: uid(), d: today(), t: Date.now(), ex: o.ex, w: round(w, 2), r: round(r, 2), sp: sp && sp.ex.includes(o.ex) ? sp.id : null };
  S.logs.push(l); save();
  if (isPR(l)) { toast(`🏆 Novo recorde! ${esc(setLabel(l, ex.kind))}`, 'pr'); buzz([60, 60, 120]); }
  else { toast(`✓ Série ${S.logs.filter(x => x.ex === o.ex && x.d === l.d).length} registrada`); buzz(35); }
  o.refresh(); render(); startRest();
}

/* ---------- escolher exercícios (picker) ---------- */
function openPicker({ title, multi, selected = [], onPick, onDone }) {
  openSheet(o => {
    const q = (o.q || '').trim().toLowerCase(), cf = o.cat || 'all';
    const norm = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
    let list = allEx().filter(e => (cf === 'all' || (cf === 'fav' ? S.favs.includes(e.id) : e.cat === cf)) && (!q || norm(e.name).includes(norm(q))));
    return `<div class="sh-head"><div><h2>${title}</h2></div><button class="x" data-act="close">✕</button></div>
      <input class="search" data-in="pq" placeholder="Buscar exercício…" value="${esc(o.q || '')}" autocomplete="off">
      <div class="chips scroll">${[['all', 'Todos', '#fff'], ['fav', '★ Favoritos', '#FFC93C'], ...CATS.map(c => [c.id, c.name, c.color])].map(([id, n, col]) => `<button class="chip sm cat ${cf === id ? 'on' : ''}" style="--c:${col}" data-act="pcat" data-id="${id}">${n}</button>`).join('')}</div>
      <div class="rows" id="plist">${pickerRows(list, o)}</div>
      ${multi ? `<div style="position:sticky;bottom:0;padding-top:12px;background:linear-gradient(transparent,var(--bg2) 30%)"><button class="btn primary" data-act="close">Pronto (${o.sel.length})</button></div>` : ''}`;
  }, { state: { multi, sel: selected.slice(), onPick, q: '', cat: 'all' }, onClose: o => onDone && onDone(o.sel) });
}
function pickerRows(list, o) {
  if (!list.length) return '<div class="row muted">Nada encontrado. Crie um exercício personalizado na aba Treinos.</div>';
  return list.slice(0, 250).map(e => `<div class="row" data-act="pick" data-ex="${e.id}">
      ${o.multi ? `<span class="check ${o.sel.includes(e.id) ? 'on' : ''}">✓</span>` : `<span class="dot" style="--c:${catColor(e.cat)}"></span>`}
      <div class="row-main"><div>${esc(e.name)}</div><div class="small muted">${cat(e.cat).name} · ${EQUIP[e.eq] || ''}</div></div></div>`).join('');
}

/* =========================================================
   TELA: TREINOS (divisões + biblioteca)
   ========================================================= */
const lib = { q: '', cat: 'all' };
function libList() {
  const norm = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const q = norm(lib.q.trim());
  const cnt = {}; for (const l of S.logs) cnt[l.ex] = (cnt[l.ex] || 0) + 1;
  const list = allEx().filter(e => (lib.cat === 'all' || (lib.cat === 'fav' ? S.favs.includes(e.id) : lib.cat === 'custom' ? e.custom : e.cat === lib.cat)) && (!q || norm(e.name).includes(q)));
  if (!list.length) return '<div class="row muted">Nenhum exercício aqui ainda.</div>';
  const row = e => `<div class="row" data-act="exinfo" data-ex="${e.id}">
      <button class="star ${S.favs.includes(e.id) ? 'on' : ''}" data-act="fav" data-ex="${e.id}" aria-label="Favorito">★</button>
      <div class="row-main"><div>${esc(e.name)}</div><div class="small muted">${EQUIP[e.eq] || ''}${cnt[e.id] ? ` · ${cnt[e.id]} séries registradas` : ''}${e.custom ? ' · personalizado' : ''}</div></div>
      <span class="dot" style="--c:${catColor(e.cat)}"></span></div>`;
  if (q || lib.cat !== 'all') return list.map(row).join('');
  return CATS.map(c => { const g = list.filter(e => e.cat === c.id); return g.length ? `<div class="grp" style="--c:${c.color}">${c.name} · ${g.length}</div>${g.map(row).join('')}` : ''; }).join('');
}
function renderLib() {
  return `
  <header class="top"><div><div class="sub">${allEx().length} exercícios</div><h1>Treinos</h1></div><button class="icon-btn" data-act="settings">${IC.gear}</button></header>
  <h3 class="sec">Minhas divisões <small>toque para editar</small></h3>
  <div class="splits">
    ${S.splits.map(s => `<button class="split-card" data-act="editsplit" data-id="${s.id}"><b>${esc(s.name)}</b>
      <div><div class="small muted">${s.ex.length} exercícios</div><div class="dots">${s.ex.map(getEx).filter(Boolean).map(e => `<i style="--c:${catColor(e.cat)}"></i>`).join('')}</div></div></button>`).join('')}
    <button class="split-card add" data-act="newsplit">+ Nova divisão</button>
  </div>
  <h3 class="sec">Biblioteca</h3>
  <input class="search" data-in="libq" placeholder="Buscar exercício…" value="${esc(lib.q)}" autocomplete="off">
  <div class="chips scroll">${[['all', 'Todos', '#fff'], ['fav', '★ Favoritos', '#FFC93C'], ['custom', 'Meus', '#fff'], ...CATS.map(c => [c.id, c.name, c.color])].map(([id, n, col]) => `<button class="chip sm cat ${lib.cat === id ? 'on' : ''}" style="--c:${col}" data-act="libcat" data-id="${id}">${n}</button>`).join('')}</div>
  <div class="rows" id="liblist">${libList()}</div>
  <button class="btn ghost mt" data-act="newex">+ Criar exercício personalizado</button>`;
}
function openExInfo(id) {
  openSheet(o => {
    const ex = getEx(o.ex); if (!ex) return '';
    const c = cat(ex.cat), ss = sessionsOf(o.ex), best = bestOf(o.ex);
    return `<div class="sh-head"><div><span class="tag" style="--c:${c.color}">${c.name}</span> <span class="tag o">${EQUIP[ex.eq] || ''}</span><h2>${esc(ex.name)}</h2>
      <div class="prline">${ss.length ? `${ss.length} sessões · última ${relD(ss[ss.length - 1].d)}${best ? ` · recorde <b>${esc(setLabel(best.l, ex.kind))}</b>` : ''}` : 'Ainda sem registros'}</div></div>
      <button class="x" data-act="close">✕</button></div>
      <button class="btn primary" data-act="logfrominfo" data-ex="${o.ex}">Registrar agora</button>
      <h3 class="sec">Incluir nas divisões</h3>
      <div class="chips">${S.splits.map(s => `<button class="chip ${s.ex.includes(o.ex) ? 'on' : ''}" data-act="togsplit" data-id="${s.id}" data-ex="${o.ex}">${s.ex.includes(o.ex) ? '✓ ' : ''}${esc(s.name)}</button>`).join('') || '<span class="muted small">Crie uma divisão primeiro.</span>'}</div>
      <div class="row-btns mt"><button class="btn" data-act="fav" data-ex="${o.ex}">${S.favs.includes(o.ex) ? '★ Favorito' : '☆ Favoritar'}</button>
      ${ss.length ? `<button class="btn" data-act="goevo" data-ex="${o.ex}">Ver evolução</button>` : ''}</div>
      ${ex.custom ? `<button class="btn danger mt" data-act="delex" data-ex="${o.ex}">Excluir exercício personalizado</button>` : ''}`;
  }, { state: { ex: id } });
}
function openSplitEditor(id) {
  openSheet(o => {
    const sp = S.splits.find(s => s.id === o.id); if (!sp) return '';
    return `<div class="sh-head"><div><h2>Editar divisão</h2></div><button class="x" data-act="close">✕</button></div>
      <div class="field"><label>Nome</label><input class="inp" data-in="spname" value="${esc(sp.name)}" placeholder="Ex.: A · Peito/Tríceps"></div>
      <div class="flabel">Exercícios (na ordem do treino)</div>
      <div class="rows">${sp.ex.map(getEx).filter(Boolean).map((e, i, arr) => `<div class="row" style="cursor:default">
        <span class="dot" style="--c:${catColor(e.cat)}"></span><div class="row-main"><div>${esc(e.name)}</div></div>
        <button class="x" data-act="mv" data-i="${i}" data-d="-1" ${i === 0 ? 'style="opacity:.3"' : ''}>↑</button>
        <button class="x" data-act="mv" data-i="${i}" data-d="1" ${i === arr.length - 1 ? 'style="opacity:.3"' : ''}>↓</button>
        <button class="x" data-act="rmex" data-ex="${e.id}">✕</button></div>`).join('') || '<div class="row muted">Nenhum exercício ainda.</div>'}</div>
      <button class="btn mt" data-act="spadd">${IC.plus.replace('<svg', '<svg width="18" height="18"')} Adicionar exercícios</button>
      <button class="btn primary mt" data-act="close">Salvar</button>
      <button class="btn danger mt" data-act="delsplit">Excluir divisão</button>`;
  }, { state: { id }, onClose: () => render() });
}
function openNewEx() {
  openSheet(o => `<div class="sh-head"><div><h2>Novo exercício</h2></div><button class="x" data-act="close">✕</button></div>
    <div class="field"><label>Nome</label><input class="inp" data-in="nx" data-k="name" value="${esc(o.n.name)}" placeholder="Ex.: Remada máquina Hammer"></div>
    <div class="field"><label>Grupo muscular</label><select class="select" data-in="nx" data-k="cat">${CATS.map(c => `<option value="${c.id}" ${o.n.cat === c.id ? 'selected' : ''}>${c.name}</option>`).join('')}</select></div>
    <div class="field"><label>Equipamento</label><select class="select" data-in="nx" data-k="eq">${Object.entries(EQUIP).map(([k, v]) => `<option value="${k}" ${o.n.eq === k ? 'selected' : ''}>${v}</option>`).join('')}</select></div>
    <div class="field"><label>Como registrar</label><div class="seg">${[['reps', 'Carga × reps'], ['time', 'Tempo (s)'], ['cardio', 'Cardio (min/km)']].map(([k, v]) => `<button class="${o.n.kind === k ? 'on' : ''}" data-act="nxkind" data-k="${k}">${v}</button>`).join('')}</div></div>
    <button class="btn primary mt" data-act="savenx">Criar exercício</button>`,
    { state: { n: { name: '', cat: 'peito', eq: 'maquina', kind: 'reps' } } });
}

/* =========================================================
   TELA: EVOLUÇÃO
   ========================================================= */
function metricsFor(ex, sessions) {
  if (ex.kind === 'cardio') return [
    { id: 'min', label: 'Tempo', unit: 'min', f: s => s.sets.reduce((a, l) => a + l.w, 0) },
    { id: 'km', label: 'Distância', unit: 'km', f: s => s.sets.reduce((a, l) => a + (l.r || 0), 0) }];
  if (ex.kind === 'time') return [{ id: 'sec', label: 'Tempo máx.', unit: 's', f: s => Math.max(...s.sets.map(l => l.w)) }];
  const anyW = sessions.some(s => s.sets.some(l => l.w > 0));
  const m = [
    { id: 'e1rm', label: '1RM estimado', unit: 'kg', f: s => Math.max(...s.sets.map(l => e1rm(l.w, l.r))) },
    { id: 'maxw', label: 'Carga máx.', unit: 'kg', f: s => Math.max(...s.sets.map(l => l.w)) },
    { id: 'reps', label: 'Reps máx.', unit: 'reps', f: s => Math.max(...s.sets.map(l => l.r)) },
    { id: 'vol', label: 'Volume', unit: 'kg', f: s => s.sets.reduce((a, l) => a + l.w * l.r, 0) }];
  return anyW ? m : [m[2], { id: 'treps', label: 'Reps totais', unit: 'reps', f: s => s.sets.reduce((a, l) => a + l.r, 0) }];
}
function lineChart(pts, { color = '#FF6A3D', color2 = '#FF2E7E', unit = '', dec = 1, h = 200, hiMax = true } = {}) {
  if (!pts.length) return '<div class="empty">Sem dados ainda</div>';
  const W = 340, H = h, pl = 36, pr = 10, pt = 30, pb = 24, gid = 'g' + uid();
  const xs = pts.map(p => parseD(p.d).getTime()), ys = pts.map(p => p.v);
  let x0 = Math.min(...xs), x1 = Math.max(...xs); if (x0 === x1) { x0 -= 864e5 * 3; x1 += 864e5 * 3; }
  let y0 = Math.min(...ys), y1 = Math.max(...ys); const py = (y1 - y0) * 0.3 || Math.max(1, Math.abs(y1) * 0.06); y0 -= py; y1 += py;
  const X = x => pl + (x - x0) / (x1 - x0) * (W - pl - pr), Y = y => pt + (1 - (y - y0) / (y1 - y0)) * (H - pt - pb);
  const P = pts.map((p, i) => [X(xs[i]), Y(ys[i])]);
  const line = 'M' + P.map(p => p.map(v => v.toFixed(1)).join(',')).join('L');
  const area = `${line}L${P[P.length - 1][0].toFixed(1)},${H - pb}L${P[0][0].toFixed(1)},${H - pb}Z`;
  const grid = [0.2, 0.5, 0.8].map(k => { const v = y0 + (y1 - y0) * k, y = Y(v); return `<line x1="${pl}" x2="${W - pr}" y1="${y}" y2="${y}" stroke="#272734" stroke-dasharray="3 5"/><text x="${pl - 6}" y="${y + 3.5}" fill="#5C5C70" font-size="10" font-weight="700" text-anchor="end">${fmtN(v, dec)}</text>`; }).join('');
  const maxI = ys.indexOf(Math.max(...ys)), last = P[P.length - 1];
  const lx = last[0] > W - 60 ? 'end' : 'middle';
  const dots = P.map((p, i) => `<circle cx="${p[0]}" cy="${p[1]}" r="${i === P.length - 1 ? 5.5 : 3}" fill="${hiMax && i === maxI ? '#B6FF3B' : color}" stroke="#16161F" stroke-width="2"/>`).join('');
  const xl = [0, pts.length - 1].filter((v, i, a) => a.indexOf(v) === i).map(i => `<text x="${P[i][0]}" y="${H - 6}" fill="#9090A6" font-size="10.5" font-weight="700" text-anchor="${i === 0 ? 'start' : 'end'}">${fmtDY(pts[i].d)}</text>`).join('');
  return `<div class="chart"><svg viewBox="0 0 ${W} ${H}" role="img">
    <defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${color}" stop-opacity=".45"/><stop offset="1" stop-color="${color2}" stop-opacity="0"/></linearGradient>
    <linearGradient id="${gid}l" x1="0" x2="1"><stop offset="0" stop-color="${color}"/><stop offset="1" stop-color="${color2}"/></linearGradient></defs>
    ${grid}${pts.length > 1 ? `<path d="${area}" fill="url(#${gid})"/><path d="${line}" fill="none" stroke="url(#${gid}l)" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>` : ''}
    ${dots}<text x="${last[0]}" y="${P.length > 1 && P[P.length - 2][1] < last[1] - 4 && last[1] < H - pb - 16 ? last[1] + 22 : last[1] - 12}" fill="#F5F5FA" font-size="14" font-weight="900" text-anchor="${lx}">${fmtN(pts[pts.length - 1].v, dec)}${unit ? ' ' + unit : ''}</text>${xl}</svg></div>`;
}
function delta(a, b, goodUp = true, dec = 1, unit = '') {
  if (a == null || b == null) return '<div class="d flat">—</div>';
  const d = b - a; if (Math.abs(d) < 1e-9) return `<div class="d flat">= estável</div>`;
  const good = goodUp ? d > 0 : d < 0;
  return `<div class="d ${good ? 'up' : 'down'}">${d > 0 ? '▲ +' : '▼ '}${fmtN(d, dec)}${unit}</div>`;
}
function renderEvo() {
  const t = today(), td = trainedDays();
  const d30 = [...td].filter(d => daysBetween(d, t) < 30).length;
  const s7 = S.logs.filter(l => daysBetween(l.d, t) < 7).length;
  const monday = s => addDays(s, -((parseD(s).getDay() + 6) % 7));
  const wk = monday(t);
  const volW = (w0, n = 7) => S.logs.filter(l => l.d >= w0 && l.d < addDays(w0, n) && getEx(l.ex)?.kind === 'reps').reduce((a, l) => a + l.w * l.r, 0);
  const nd = daysBetween(wk, t) + 1; // compara com os mesmos dias da semana passada
  const vThis = volW(wk), vPrev = volW(addDays(wk, -7), nd);
  const vd = vPrev ? (vThis - vPrev) / vPrev * 100 : null;

  // heatmap: 17 semanas
  const start = addDays(wk, -16 * 7); const cnt = {}; for (const l of S.logs) cnt[l.d] = (cnt[l.d] || 0) + 1;
  let cells = ''; for (let i = 0; i < 17 * 7; i++) { const d = addDays(start, i), n = cnt[d] || 0; cells += `<i class="${d > t ? 'fut' : n >= 20 ? 'l3' : n >= 10 ? 'l2' : n > 0 ? 'l1' : ''}" title="${fmtD(d)}: ${n} séries"></i>`; }

  // exercícios com registro
  const used = [...new Set(S.logs.map(l => l.ex))].map(getEx).filter(Boolean);
  let exBlock = '<div class="empty">Registre seu primeiro treino na aba <b>Hoje</b> e os gráficos aparecem aqui. 💪</div>';
  if (used.length) {
    if (!S.ui.evoEx || !used.some(e => e.id === S.ui.evoEx)) { const lastL = S.logs.reduce((a, b) => (b.t > a.t ? b : a)); S.ui.evoEx = lastL.ex; }
    const ex = getEx(S.ui.evoEx), ss = sessionsOf(ex.id), ms = metricsFor(ex, ss);
    const m = ms.find(x => x.id === S.ui.evoM) || ms[0];
    const pts = ss.map(s => ({ d: s.d, v: m.f(s) }));
    const first = pts[0].v, cur = pts[pts.length - 1].v, mx = Math.max(...pts.map(p => p.v));
    const pct = first ? (cur - first) / first * 100 : null;
    const opts = CATS.map(c => { const g = used.filter(e => e.cat === c.id); return g.length ? `<optgroup label="${c.name}">${g.map(e => `<option value="${e.id}" ${e.id === ex.id ? 'selected' : ''}>${esc(e.name)}</option>`).join('')}</optgroup>` : ''; }).join('');
    exBlock = `<select class="select" data-in="evoex">${opts}</select>
      <div class="chips">${ms.map(x => `<button class="chip sm ${x.id === m.id ? 'on' : ''}" data-act="evom" data-id="${x.id}">${x.label}</button>`).join('')}</div>
      <div class="card" style="margin-top:10px;padding:12px 10px 6px">${lineChart(pts, { unit: m.unit === 'reps' ? '' : m.unit, dec: m.id === 'vol' ? 0 : 1 })}</div>
      <div class="stats" style="margin-top:10px">
        <div class="stat"><div class="k">Início</div><div class="v">${fmtN(first, 0)}<small>${m.unit}</small></div><div class="d flat">${fmtD(pts[0].d)}</div></div>
        <div class="stat"><div class="k">Atual</div><div class="v">${fmtN(cur, 0)}<small>${m.unit}</small></div><div class="d ${pct > 0 ? 'up' : pct < 0 ? 'down' : 'flat'}">${pct == null ? '—' : (pct > 0 ? '▲ +' : pct < 0 ? '▼ ' : '') + fmtN(pct, 1) + '%'}</div></div>
        <div class="stat"><div class="k">Recorde</div><div class="v" style="color:var(--lime)">${fmtN(mx, 0)}<small>${m.unit}</small></div><div class="d flat">${ss.length} sessões</div></div>
      </div>`;
  }

  // volume semanal (8 semanas)
  const weeks = []; for (let i = 7; i >= 0; i--) { const w0 = addDays(wk, -7 * i); weeks.push({ w0, v: volW(w0) }); }
  const vmax = Math.max(1, ...weeks.map(w => w.v));
  // séries por grupo (7 dias)
  const g = {}; for (const l of S.logs) if (daysBetween(l.d, t) < 7) { const e = getEx(l.ex); if (e) g[e.cat] = (g[e.cat] || 0) + 1; }
  const gl = CATS.filter(c => g[c.id]).sort((a, b) => g[b.id] - g[a.id]); const gmax = Math.max(1, ...Object.values(g));

  return `
  <header class="top"><div><div class="sub">seu progresso</div><h1>Evolução</h1></div><button class="icon-btn" data-act="settings">${IC.gear}</button></header>
  <div class="stats">
    <div class="stat"><div class="k">Treinos</div><div class="v">${d30}</div><div class="d flat">últimos 30 dias</div></div>
    <div class="stat"><div class="k">Séries</div><div class="v">${s7}</div><div class="d flat">últimos 7 dias</div></div>
    <div class="stat"><div class="k">Volume sem.</div><div class="v">${fmtVol(vThis)}<small>kg</small></div><div class="d ${vd == null ? 'flat' : vd >= 0 ? 'up' : 'down'}">${vd == null ? 'vs sem. passada' : (vd >= 0 ? '▲ +' : '▼ ') + fmtN(vd, 0) + '% vs pass.'}</div></div>
  </div>
  <h3 class="sec">Por exercício</h3>${exBlock}
  <h3 class="sec">Frequência <small>17 semanas</small></h3>
  <div class="card"><div class="heat">${cells}</div><div class="heat-leg"><span>${fmtD(start)}</span><span>menos ▢ mais</span><span>hoje</span></div></div>
  <h3 class="sec">Volume semanal <small>carga × reps</small></h3>
  <div class="card"><div class="vbars">${weeks.map((w, i) => `<div class="vb ${i === 7 ? 'cur' : ''}"><em>${w.v ? fmtVol(w.v) : ''}</em><i style="height:${Math.max(3, w.v / vmax * 100)}%"></i><span>${fmtD(w.w0).split(' ')[0]}/${pad(parseD(w.w0).getMonth() + 1)}</span></div>`).join('')}</div></div>
  <h3 class="sec">Séries por grupo <small>últimos 7 dias</small></h3>
  <div class="card">${gl.length ? `<div class="hbars">${gl.map(c => `<div class="hbar"><span>${c.name}</span><span class="t"><i style="width:${g[c.id] / gmax * 100}%;--c:${c.color}"></i></span><span>${g[c.id]}</span></div>`).join('')}</div>` : '<div class="muted small">Nenhuma série nos últimos 7 dias.</div>'}</div>`;
}

/* =========================================================
   TELA: CORPO
   ========================================================= */
const BODY_M = [
  { id: 'wt', label: 'Peso', unit: 'kg', up: false },
  { id: 'bf', label: '% Gordura', unit: '%', up: false },
  { id: 'lm', label: 'Massa magra', unit: 'kg', up: true },
  { id: 'fm', label: 'Massa gorda', unit: 'kg', up: false },
  { id: 'cintura', label: 'Cintura', unit: 'cm', up: false },
  { id: 'sum', label: 'Σ dobras', unit: 'mm', up: false },
];
function renderCorpo() {
  const ev = bodySorted().map(e => ({ e, m: evalMetrics(e) }));
  const series = id => ev.filter(x => x.m[id] != null).map(x => ({ d: x.e.d, v: x.m[id] }));
  const card = (id, label, unit, up) => {
    const s = series(id); const cur = s.length ? s[s.length - 1].v : null, prev = s.length > 1 ? s[s.length - 2].v : null, first = s.length > 1 ? s[0].v : null;
    return `<div class="stat"><div class="k">${label}</div><div class="v">${fmtN(cur, 1)}<small>${cur != null ? unit : ''}</small></div>
      ${delta(prev, cur, up, 1, ' ' + unit)}${first != null && s.length > 2 ? `<div class="muted" style="margin-top:2px;font-size:11.5px">desde o início: ${cur - first > 0 ? '+' : ''}${fmtN(cur - first, 1)} ${unit}</div>` : ''}</div>`;
  };
  const m = BODY_M.find(x => x.id === S.ui.bodyM) || BODY_M[0];
  const s = series(m.id);
  const colors = { wt: ['#38E1FF', '#3D7BFF'], bf: ['#FF6A3D', '#FF2E7E'], lm: ['#B6FF3B', '#2EE6A8'], fm: ['#FFB020', '#FF6A3D'], cintura: ['#B46BFF', '#FF6BD5'], sum: ['#FF6BD5', '#FF2E7E'] }[m.id];
  return `
  <header class="top"><div><div class="sub">${ev.length} avaliações</div><h1>Corpo</h1></div><button class="icon-btn" data-act="settings">${IC.gear}</button></header>
  <button class="btn primary" data-act="neweval">${IC.plus.replace('<svg', '<svg width="20" height="20"')} Nova avaliação</button>
  <div class="stats two" style="margin-top:14px">
    ${card('wt', 'Peso', 'kg', false)}${card('bf', '% Gordura', '%', false)}${card('lm', 'Massa magra', 'kg', true)}${card('cintura', 'Cintura', 'cm', false)}
  </div>
  <h3 class="sec">Gráfico</h3>
  <div class="chips scroll">${BODY_M.map(x => `<button class="chip sm ${x.id === m.id ? 'on' : ''}" data-act="bodym" data-id="${x.id}">${x.label}</button>`).join('')}</div>
  <div class="card" style="margin-top:10px;padding:12px 10px 6px">${s.length ? lineChart(s, { color: colors[0], color2: colors[1], unit: m.unit, hiMax: m.up }) : `<div class="empty">Sem dados de ${m.label.toLowerCase()} ainda.${m.id === 'bf' || m.id === 'lm' || m.id === 'fm' || m.id === 'sum' ? '<br>Registre peso + dobras cutâneas.' : ''}</div>`}</div>
  <h3 class="sec">Histórico</h3>
  ${ev.length ? `<div class="rows">${ev.slice().reverse().map(({ e, m }) => `<div class="row" data-act="editeval" data-id="${e.id}"><div class="row-main">
      <div class="evrow"><b>${fmtDLong(e.d)}</b><span class="small muted">${fmtN(parseD(e.d).getFullYear(), 0).replace('.', '')}</span></div>
      <div class="kv">${m.wt != null ? `<span><b>${fmtN(m.wt)}</b> kg</span>` : ''}${m.bf != null ? `<span><b>${fmtN(m.bf)}</b>% G</span>` : ''}${m.lm != null ? `<span>MM <b>${fmtN(m.lm)}</b></span>` : ''}${m.cintura != null ? `<span>cintura <b>${fmtN(m.cintura)}</b></span>` : ''}</div>
    </div></div>`).join('')}</div>` : '<div class="empty">Nenhuma avaliação ainda.<br>Pese-se, meça a cintura e as dobras e registre aqui.</div>'}`;
}
function openEval(id) {
  const ex = id ? S.body.find(b => b.id === id) : null;
  const last = bodySorted().slice(-1)[0];
  const e = ex ? JSON.parse(JSON.stringify(ex)) : { id: uid(), d: today(), wt: '', c: {}, s: {}, p: S.settings.protocol };
  openSheet(evalHTML, { state: { e, isNew: !ex, last } });
}
function evalRes(o) {
  const m = evalMetrics(o.e), st = (k, v, u, d = 1) => `<div class="stat"><div class="k">${k}</div><div class="v">${fmtN(v, d)}<small>${v != null ? u : ''}</small></div></div>`;
  return `<div class="stats">${st('% Gordura', m.bf, '%')}${st('Massa gorda', m.fm, 'kg')}${st('Massa magra', m.lm, 'kg')}${st('Σ dobras', m.sum, 'mm', 0)}${st('IMC', m.imc, '')}${st('RCE', m.rce, '', 2)}</div>
    <div class="note">${o.e.p === 'none' ? 'Sem protocolo de dobras.' : `${protoName(o.e.p)} · densidade ${m.D ? fmtN(m.D, 4) : '—'} · %G por Siri (1961) · idade ${ageAt(o.e.d)} anos · sexo ${S.settings.sex === 'F' ? 'F' : 'M'}`}${m.rcq ? ` · RCQ ${fmtN(m.rcq, 2)}` : ''}</div>`;
}
function evalHTML(o) {
  const e = o.e, L = o.last && !o.isNew ? null : o.last, sites = protoSites(e.p, S.settings.sex);
  const mf = (g, k, label, unit) => { const v = g ? e[g][k] : e[k]; const ph = L ? (g ? L[g]?.[k] : L[k]) : ''; return `<div class="mfield"><label>${label} <span class="u">${unit}</span></label><input data-in="ev" data-g="${g || ''}" data-k="${k}" inputmode="decimal" value="${esc(v ?? '')}" placeholder="${esc(ph ?? '') || '—'}" autocomplete="off"></div>`; };
  return `<div class="sh-head"><div><h2>${o.isNew ? 'Nova avaliação' : 'Editar avaliação'}</h2><div class="prline">${L ? 'Em cinza: valores da última avaliação' : 'Preencha só o que mediu'}</div></div><button class="x" data-act="close">✕</button></div>
    <div class="grid2"><div class="mfield"><label>Data</label><input type="date" data-in="ev" data-g="" data-k="d" value="${e.d}" style="font-size:17px"></div>${mf('', 'wt', 'Peso', 'kg')}</div>
    <h3 class="sec">Circunferências <small>cm</small></h3>
    <div class="grid2">${Object.entries(CIRC).map(([k, l]) => mf('c', k, l, '')).join('')}</div>
    <h3 class="sec">Dobras cutâneas <small>mm</small></h3>
    <div class="seg" style="margin-bottom:10px">${[['jp7', 'J&P 7 dobras'], ['jp3', 'J&P 3 dobras'], ['none', 'Sem dobras']].map(([k, l]) => `<button class="${e.p === k ? 'on' : ''}" data-act="evp" data-p="${k}">${l}</button>`).join('')}</div>
    ${sites.length ? `<div class="grid2">${sites.map(k => mf('s', k, SKF[k], '')).join('')}</div>` : ''}
    <div class="res" id="evres">${evalRes(o)}</div>
    <button class="btn primary" data-act="saveeval">Salvar avaliação</button>
    ${!o.isNew ? '<button class="btn danger mt" data-act="deleval">Excluir avaliação</button>' : ''}`;
}

/* =========================================================
   AJUSTES / BACKUP
   ========================================================= */
let installEvt = null;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; });
function openSettings() {
  openSheet(o => {
    const st = S.settings;
    const seg = (k, opts) => `<div class="seg">${opts.map(([v, l]) => `<button class="${st[k] == v ? 'on' : ''}" data-act="set" data-k="${k}" data-v="${v}">${l}</button>`).join('')}</div>`;
    return `<div class="sh-head"><div><h2>Ajustes</h2><div class="prline">Usados nos cálculos de composição corporal</div></div><button class="x" data-act="close">✕</button></div>
      ${installEvt ? '<button class="btn primary" data-act="install" style="margin-bottom:14px">📲 Instalar app na tela inicial</button>' : ''}
      <div class="field"><label>Sexo (fórmulas J&P)</label>${seg('sex', [['M', 'Masculino'], ['F', 'Feminino']])}</div>
      <div class="grid2"><div class="field"><label>Ano de nascimento</label><input class="inp" data-in="setn" data-k="birth" inputmode="numeric" value="${st.birth || ''}"></div>
      <div class="field"><label>Altura (cm)</label><input class="inp" data-in="setn" data-k="height" inputmode="numeric" value="${st.height || ''}"></div></div>
      <div class="field"><label>Incremento de carga (kg)</label>${seg('stepW', [[1, '1'], [2, '2'], [2.5, '2,5'], [5, '5']])}</div>
      <div class="field"><label>Timer de descanso</label>${seg('rest', [[0, 'Off'], [60, '60s'], [90, '90s'], [120, '2min'], [180, '3min']])}</div>
      <div class="field"><label>Protocolo de dobras padrão</label>${seg('protocol', [['jp7', 'J&P 7'], ['jp3', 'J&P 3'], ['none', 'Nenhum']])}</div>
      <h3 class="sec">Backup</h3>
      <div class="note" style="margin:-4px 2px 10px">Os dados ficam só neste celular. Exporte um backup de vez em quando (ex.: salve no Drive).</div>
      <div class="row-btns"><button class="btn" data-act="export">⬇ Exportar</button><button class="btn" data-act="import">⬆ Importar</button></div>
      <input type="file" id="impfile" accept="application/json,.json" hidden>
      <button class="btn danger mt" data-act="wipe">Apagar todos os dados</button>
      <div class="note" style="text-align:center;margin-top:16px">Forja v1 · ${S.logs.length} séries · ${S.body.length} avaliações</div>`;
  });
}
function exportData() {
  const blob = new Blob([JSON.stringify(S, null, 1)], { type: 'application/json' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `forja-backup-${today()}.json`;
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  toast('✓ Backup exportado');
}
function importData(file) {
  const r = new FileReader();
  r.onload = () => {
    try {
      const d = JSON.parse(r.result);
      if (!d || !Array.isArray(d.logs) || !Array.isArray(d.splits)) throw 0;
      if (!confirm(`Importar backup com ${d.logs.length} séries e ${(d.body || []).length} avaliações? Os dados atuais serão substituídos.`)) return;
      S = { ...seed(), ...d, settings: { ...DEFAULT_SETTINGS, ...d.settings }, ui: { ...seed().ui, ...d.ui } };
      save(); rebuildEx(); closeSheet(); render(); toast('✓ Backup importado');
    } catch (e) { toast('Arquivo inválido'); }
  };
  r.readAsText(file);
}

/* =========================================================
   EVENTOS
   ========================================================= */
const ACT = {
  tab: el => go(el.dataset.id),
  close: () => closeSheet(),
  settings: () => openSettings(),
  split: el => { S.ui.split = el.dataset.id || null; S.ui.splitDay = today(); save(); render(); },
  log: el => openLogger(el.dataset.ex),
  addavulso: () => openPicker({ title: 'Qual exercício?', multi: false, onPick: id => swapSheet(() => openLogger(id)) }),
  adj: el => {
    const o = topSheet(), f = el.dataset.f, v = parseFloat(el.dataset.v);
    let cur = num(o[f]); if (isNaN(cur)) cur = 0;
    o[f] = Math.max(0, round(cur + v, 2));
    const inp = $(`[data-in="lg"][data-f="${f}"]`, o.body); if (inp) { inp.value = inVal(o[f]); inp.classList.remove('pop'); void inp.offsetWidth; inp.classList.add('pop'); }
    buzz(10);
  },
  addset: () => { const o = topSheet(); document.activeElement?.blur(); addSet(o); },
  delset: el => { S.logs = S.logs.filter(l => l.id !== el.dataset.id); save(); topSheet().refresh(); render(); toast('Série apagada'); },
  goevo: el => { S.ui.evoEx = el.dataset.ex; S.ui.evoM = null; save(); while (sheets.length) closeSheet(); go('evolucao'); },
  // picker
  pcat: el => { const o = topSheet(); o.cat = el.dataset.id; o.refresh(); },
  pick: el => {
    const o = topSheet(), id = el.dataset.ex;
    if (!o.multi) { o.onPick(id); return; }
    const i = o.sel.indexOf(id); i >= 0 ? o.sel.splice(i, 1) : o.sel.push(id);
    const c = $('.check', el); c && c.classList.toggle('on', i < 0);
    const b = $('.btn.primary', o.body); if (b) b.textContent = `Pronto (${o.sel.length})`;
  },
  // biblioteca
  libcat: el => { lib.cat = el.dataset.id; render(); },
  fav: (el, ev) => {
    ev.stopPropagation(); const id = el.dataset.ex, i = S.favs.indexOf(id);
    i >= 0 ? S.favs.splice(i, 1) : S.favs.push(id); save();
    if (sheets.length) topSheet().refresh(); render();
  },
  exinfo: el => openExInfo(el.dataset.ex),
  logfrominfo: el => swapSheet(() => openLogger(el.dataset.ex)),
  togsplit: el => {
    const sp = S.splits.find(s => s.id === el.dataset.id), id = el.dataset.ex;
    const i = sp.ex.indexOf(id); i >= 0 ? sp.ex.splice(i, 1) : sp.ex.push(id); save(); topSheet().refresh(); render();
  },
  newex: () => openNewEx(),
  nxkind: el => { const o = topSheet(); o.n.kind = el.dataset.k; o.refresh(); },
  savenx: () => {
    const o = topSheet(), n = o.n; if (!n.name.trim()) { toast('Dê um nome ao exercício'); return; }
    S.customEx.push({ id: 'custom-' + uid(), name: n.name.trim(), cat: n.cat, eq: n.eq, kind: n.kind, custom: true });
    save(); rebuildEx(); closeSheet(); lib.cat = 'custom'; go('treinos'); toast('✓ Exercício criado');
  },
  delex: el => {
    const id = el.dataset.ex, n = S.logs.filter(l => l.ex === id).length;
    if (!confirm(`Excluir este exercício${n ? ` e suas ${n} séries registradas` : ''}?`)) return;
    S.customEx = S.customEx.filter(e => e.id !== id); S.logs = S.logs.filter(l => l.ex !== id);
    S.splits.forEach(s => s.ex = s.ex.filter(x => x !== id)); S.favs = S.favs.filter(x => x !== id);
    save(); rebuildEx(); closeSheet(); render();
  },
  // divisões
  newsplit: () => {
    const letter = String.fromCharCode(65 + S.splits.length);
    const sp = { id: uid(), name: `${letter} · Novo treino`, ex: [] }; S.splits.push(sp); save(); render(); openSplitEditor(sp.id);
  },
  editsplit: el => openSplitEditor(el.dataset.id),
  mv: el => {
    const o = topSheet(), sp = S.splits.find(s => s.id === o.id); sp.ex = sp.ex.filter(getEx);
    const i = +el.dataset.i, j = i + +el.dataset.d; if (j < 0 || j >= sp.ex.length) return;
    [sp.ex[i], sp.ex[j]] = [sp.ex[j], sp.ex[i]]; save(); o.refresh();
  },
  rmex: el => { const o = topSheet(), sp = S.splits.find(s => s.id === o.id); sp.ex = sp.ex.filter(x => x !== el.dataset.ex); save(); o.refresh(); },
  spadd: () => {
    const o = topSheet(), sp = S.splits.find(s => s.id === o.id);
    openPicker({ title: 'Adicionar exercícios', multi: true, selected: sp.ex, onDone: sel => { sp.ex = sel; save(); o.refresh(); render(); } });
  },
  delsplit: () => {
    const o = topSheet(), sp = S.splits.find(s => s.id === o.id);
    if (!confirm(`Excluir a divisão “${sp.name}”? (os registros de séries são mantidos)`)) return;
    S.splits = S.splits.filter(s => s.id !== o.id); if (S.ui.split === o.id) S.ui.splitDay = null; save(); closeSheet();
  },
  // evolução
  evom: el => { S.ui.evoM = el.dataset.id; save(); render(); },
  // corpo
  bodym: el => { S.ui.bodyM = el.dataset.id; save(); render(); },
  neweval: () => openEval(null),
  editeval: el => openEval(el.dataset.id),
  evp: el => { const o = topSheet(); o.e.p = el.dataset.p; o.refresh(); },
  saveeval: () => {
    const o = topSheet(), e = o.e;
    const clean = obj => Object.fromEntries(Object.entries(obj || {}).filter(([, v]) => v !== '' && !isNaN(num(v))).map(([k, v]) => [k, num(v)]));
    const rec = { id: e.id, d: e.d || today(), wt: isNaN(num(e.wt)) ? null : num(e.wt), c: clean(e.c), s: clean(e.s), p: e.p };
    if (rec.wt == null && !Object.keys(rec.c).length && !Object.keys(rec.s).length) { toast('Preencha ao menos uma medida'); return; }
    const i = S.body.findIndex(b => b.id === e.id); i >= 0 ? S.body[i] = rec : S.body.push(rec);
    save(); closeSheet(); render(); toast('✓ Avaliação salva');
  },
  deleval: () => { const o = topSheet(); if (!confirm('Excluir esta avaliação?')) return; S.body = S.body.filter(b => b.id !== o.e.id); save(); closeSheet(); render(); },
  // ajustes
  set: el => {
    const k = el.dataset.k, v = el.dataset.v; S.settings[k] = isNaN(+v) ? v : +v; save(); topSheet().refresh();
  },
  install: async () => { if (!installEvt) return; installEvt.prompt(); await installEvt.userChoice; installEvt = null; topSheet().refresh(); },
  export: () => exportData(),
  import: () => $('#impfile', topSheet().body).click(),
  wipe: () => {
    if (!confirm('Apagar TODOS os dados (treinos, avaliações, divisões)? Isso não pode ser desfeito.')) return;
    if (!confirm('Tem certeza mesmo? Considere exportar um backup antes.')) return;
    S = seed(); save(); rebuildEx(); closeSheet(); go('hoje'); toast('Dados apagados');
  },
};

document.addEventListener('click', ev => {
  const el = ev.target.closest('[data-act]'); if (!el) return;
  const fn = ACT[el.dataset.act]; if (fn) { fn(el, ev); }
});
document.addEventListener('input', ev => {
  const el = ev.target, k = el.dataset.in; if (!k) return;
  const o = topSheet();
  if (k === 'lg') o[el.dataset.f] = el.value;
  else if (k === 'libq') { lib.q = el.value; $('#liblist').innerHTML = libList(); }
  else if (k === 'pq') {
    o.q = el.value; const norm = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(), q = norm(o.q.trim()), cf = o.cat;
    const list = allEx().filter(e => (cf === 'all' || (cf === 'fav' ? S.favs.includes(e.id) : e.cat === cf)) && (!q || norm(e.name).includes(q)));
    $('#plist', o.body).innerHTML = pickerRows(list, o);
  }
  else if (k === 'spname') { const sp = S.splits.find(s => s.id === o.id); sp.name = el.value; save(); }
  else if (k === 'nx') o.n[el.dataset.k] = el.value;
  else if (k === 'ev') { const g = el.dataset.g; if (g) o.e[g][el.dataset.k] = el.value; else o.e[el.dataset.k] = el.value; $('#evres', o.body).innerHTML = evalRes(o); }
  else if (k === 'setn') { const v = parseInt(el.value, 10); if (!isNaN(v)) { S.settings[el.dataset.k] = v; save(); } }
});
document.addEventListener('change', ev => {
  const el = ev.target;
  if (el.dataset.in === 'evoex') { S.ui.evoEx = el.value; S.ui.evoM = null; save(); render(); }
  if (el.dataset.in === 'nx') topSheet().n[el.dataset.k] = el.value;
  if (el.id === 'impfile' && el.files[0]) importData(el.files[0]);
});
document.addEventListener('keydown', ev => {
  if (ev.key === 'Enter' && ev.target.dataset?.in === 'lg') ev.target.blur();
});
document.addEventListener('focusin', ev => { if (ev.target.dataset?.in === 'lg') setTimeout(() => ev.target.select(), 0); });
$('#rest').addEventListener('click', stopRest);

/* ---------- início ---------- */
S = load() || seed();
rebuildEx(); save(); render();
// volta pra "Hoje" com o dia certo se o app ficar aberto de um dia pro outro
document.addEventListener('visibilitychange', () => { if (!document.hidden && !sheets.length) render(); });
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => { });
if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => { });
