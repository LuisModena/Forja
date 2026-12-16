'use strict';
/* Forja v2 — diário de treino simples. JS puro, sem servidor, dados só no aparelho.
   Estado: localStorage 'forja.v2' (fotos em IndexedDB). Formato antigo 'forja.v1' é migrado sozinho. */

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
const fmtD = s => { const d = parseD(s); return `${d.getDate()} ${MON[d.getMonth()]}`; };
const fmtDY = s => { const d = parseD(s); return `${d.getDate()} ${MON[d.getMonth()]} ${String(d.getFullYear()).slice(2)}`; };
const relD = s => { const n = daysBetween(s, today()); return n === 0 ? 'hoje' : n === 1 ? 'ontem' : n < 7 ? `há ${n} dias` : fmtD(s); };
const norm = s => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const monday = s => addDays(s, -((parseD(s).getDay() + 6) % 7));
const IS_IOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const STANDALONE = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;

CATS.push({ id: 'outro', name: 'Outros', color: '#8890A6' });

/* ---------- dados ---------- */
const KEY = 'forja.v2', FMT = 2, APP_VER = '2.0';
let S;
const blank = () => ({
  v: 2, fmt: FMT, id: uid(),
  profile: { nome: '', sexo: 'M', nasc: '', altura: '' },
  personal: { nome: '', cref: '' },
  logs: [],      // {id, ex, d, t, w, r, ph?, u}
  body: [],      // avaliações {id, d, wt, c:{}, s:{}, u}
  fotos: [],     // fotos de evolução {id, d, u}
  plan: [],      // treinos {id, name, ex:[ids], u}
  rest: {},      // último descanso (s) por exercício
  customEx: [],
  anam: null,    // ficha {objetivo, lesoes, medicamentos, sono, rotina, parq:[bool|null x7], u}
  consent: null, // {on, at, ver, com, off?}
  del: [],       // exclusões {id, u} (para sincronização futura)
  lastBackup: null, ui: {},
});
function migrate(o) { // formato v1 (forja.v1) -> v2, sem perder nada
  const n = blank(), s = o.settings || {}, now = Date.now();
  n.profile = { nome: '', sexo: s.sex || 'M', nasc: s.birth || '', altura: s.height || '' };
  n.logs = (o.logs || []).map(l => ({ id: l.id || uid(), ex: l.ex, d: l.d, t: l.t || now, w: l.w, r: l.r, u: l.t || now }));
  n.body = (o.body || []).map(b => ({ id: b.id || uid(), d: b.d, wt: b.wt ?? null, c: b.c || {}, s: b.s || {}, u: now }));
  n.plan = (o.splits || []).filter(x => x.ex && x.ex.length).map(x => ({ id: x.id || uid(), name: x.name, ex: x.ex, u: now }));
  n.customEx = o.customEx || [];
  return n;
}
function load() {
  try { const d = JSON.parse(localStorage.getItem(KEY)); if (d && d.v === 2) return { ...blank(), ...d }; } catch (e) { }
  try { const o = JSON.parse(localStorage.getItem('forja.v1')); if (o && o.v) return migrate(o); } catch (e) { } // o v1 fica intacto
  return blank();
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast('⚠️ Não foi possível salvar'); } }
const touch = o => { o.u = Date.now(); return o; };
const tomb = id => S.del.push({ id, u: Date.now() });

/* fotos em IndexedDB (fora do localStorage para não estourar o limite) */
const idb = () => new Promise((ok, no) => { const r = indexedDB.open('forja', 1); r.onupgradeneeded = () => r.result.createObjectStore('ph'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const phCache = new Map();
async function phPut(id, data) { try { const db = await idb(); await new Promise((ok, no) => { const t = db.transaction('ph', 'readwrite'); t.objectStore('ph').put(data, id); t.oncomplete = ok; t.onerror = no; }); phCache.set(id, data); return true; } catch (e) { toast('⚠️ Sem espaço para a foto'); return false; } }
async function phGet(id) { if (phCache.has(id)) return phCache.get(id); try { const db = await idb(); const v = await new Promise((ok, no) => { const r = db.transaction('ph').objectStore('ph').get(id); r.onsuccess = () => ok(r.result); r.onerror = no; }); if (v) phCache.set(id, v); return v; } catch (e) { return null; } }
async function phDel(id) { phCache.delete(id); try { const db = await idb(); db.transaction('ph', 'readwrite').objectStore('ph').delete(id); } catch (e) { } }
async function phAll() { const out = {}; try { const db = await idb(); const st = db.transaction('ph').objectStore('ph'); await new Promise(ok => { const c = st.openCursor(); c.onsuccess = () => { const x = c.result; if (x) { out[x.key] = x.value; x.continue(); } else ok(); }; c.onerror = ok; }); } catch (e) { } return out; }
function hydrate(root = document) { $$('img[data-ph]', root).forEach(async i => { const v = await phGet(i.dataset.ph); if (v) i.src = v; }); }
function shrink(file, max = 1000) { // limita o tamanho (armazenamento do iPhone): JPEG ~100 KB
  return new Promise((ok, no) => {
    const url = URL.createObjectURL(file), img = new Image();
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement('canvas');
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url); ok(c.toDataURL('image/jpeg', .72));
    };
    img.onerror = () => { URL.revokeObjectURL(url); no(); }; img.src = url;
  });
}

/* ---------- exercícios e cálculos ---------- */
let EXMAP = {};
const allEx = () => EXERCISES.concat(S.customEx);
function rebuildEx() { EXMAP = {}; for (const e of allEx()) EXMAP[e.id] = e; }
const getEx = id => EXMAP[id];
const cat = id => CATS.find(c => c.id === id) || { id, name: id, color: '#888' };
const e1rm = (w, r) => !w ? 0 : r <= 1 ? w : w * (1 + r / 30); // Epley
const score = (l, kind) => kind === 'reps' ? (l.w > 0 ? e1rm(l.w, l.r) : l.r) : l.w;
function setLabel(l, kind) {
  if (kind === 'cardio') return `${fmtN(l.w)} min${l.r ? ` · ${fmtN(l.r)} km` : ''}`;
  if (kind === 'time') return `${fmtN(l.w, 0)} s`;
  return l.w ? `${fmtN(l.w)} kg × ${l.r}` : `${l.r} reps`;
}
const logsOf = id => S.logs.filter(l => l.ex === id).sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : a.t - b.t);
function sessionsOf(id) {
  const m = new Map();
  for (const l of logsOf(id)) { if (!m.has(l.d)) m.set(l.d, []); m.get(l.d).push(l); }
  return [...m.entries()].map(([d, sets]) => ({ d, sets }));
}
function bestOf(id) {
  const ex = getEx(id); let b = null;
  for (const l of S.logs) if (l.ex === id) { const sc = score(l, ex.kind); if (!b || sc > b.sc) b = { sc, l }; }
  return b ? b.l : null;
}
function isPR(l) {
  const ex = getEx(l.ex); if (!ex) return false;
  const sc = score(l, ex.kind), prev = S.logs.filter(x => x.ex === l.ex && x.id !== l.id && (x.d < l.d || (x.d === l.d && x.t < l.t)));
  return prev.length > 0 && sc > 0 && sc > Math.max(...prev.map(x => score(x, ex.kind))) + 1e-9;
}
function metricsFor(ex, ss) {
  if (ex.kind === 'cardio') return [
    { id: 'min', label: 'Tempo', unit: 'min', f: s => s.sets.reduce((a, l) => a + l.w, 0) },
    { id: 'km', label: 'Distância', unit: 'km', f: s => s.sets.reduce((a, l) => a + (l.r || 0), 0) }];
  if (ex.kind === 'time') return [{ id: 'sec', label: 'Tempo', unit: 's', f: s => Math.max(...s.sets.map(l => l.w)) }];
  if (!ss.some(s => s.sets.some(l => l.w > 0))) return [
    { id: 'reps', label: 'Reps', unit: 'reps', f: s => Math.max(...s.sets.map(l => l.r)) },
    { id: 'treps', label: 'Reps totais', unit: 'reps', f: s => s.sets.reduce((a, l) => a + l.r, 0) }];
  return [
    { id: 'maxw', label: 'Carga', unit: 'kg', f: s => Math.max(...s.sets.map(l => l.w)) },
    { id: 'e1rm', label: '1RM', unit: 'kg', f: s => Math.max(...s.sets.map(l => e1rm(l.w, l.r))) },
    { id: 'vol', label: 'Volume', unit: 'kg', f: s => s.sets.reduce((a, l) => a + l.w * l.r, 0) }];
}

/* Avaliação: Jackson & Pollock (7 ou 3 dobras, conforme o que foi preenchido) + Siri */
const SKF = { peitoral: 'Peitoral', axilar: 'Axilar média', triceps: 'Tríceps', subescapular: 'Subescapular', abdominal: 'Abdominal', suprailiaca: 'Suprailíaca', coxa: 'Coxa' };
const CIRC = { cintura: 'Cintura', abdomen: 'Abdômen', quadril: 'Quadril', torax: 'Tórax', braco: 'Braço relaxado', bracoc: 'Braço contraído', coxa: 'Coxa', panturrilha: 'Panturrilha' };
const age = d => S.profile.nasc ? parseD(d).getFullYear() - Number(S.profile.nasc) : 30;
function calcBF(e) {
  const sex = S.profile.sexo, has = k => !isNaN(num(e.s?.[k]));
  const j7 = Object.keys(SKF), j3 = sex === 'F' ? ['triceps', 'suprailiaca', 'coxa'] : ['peitoral', 'abdominal', 'coxa'];
  const p = j7.every(has) ? 'jp7' : j3.every(has) ? 'jp3' : null; if (!p) return null;
  const sum = (p === 'jp7' ? j7 : j3).reduce((a, k) => a + num(e.s[k]), 0), a = age(e.d);
  let D;
  if (p === 'jp3') D = sex === 'F' ? 1.0994921 - 0.0009929 * sum + 0.0000023 * sum * sum - 0.0001392 * a : 1.10938 - 0.0008267 * sum + 0.0000016 * sum * sum - 0.0002574 * a;
  else D = sex === 'F' ? 1.097 - 0.00046971 * sum + 0.00000056 * sum * sum - 0.00012828 * a : 1.112 - 0.00043499 * sum + 0.00000055 * sum * sum - 0.00028826 * a;
  return { p, sum, D, bf: 495 / D - 450 };
}
function evalMetrics(e) {
  const wt = num(e.wt), r = calcBF(e), h = num(S.profile.altura) / 100, cint = num(e.c?.cintura);
  const o = { wt: isNaN(wt) ? null : wt, bf: r ? r.bf : null, sum: r ? r.sum : null, D: r ? r.D : null, p: r ? r.p : null, cintura: isNaN(cint) ? null : cint };
  o.fm = (o.wt != null && o.bf != null) ? o.wt * o.bf / 100 : null;
  o.lm = (o.wt != null && o.fm != null) ? o.wt - o.fm : null;
  o.imc = (o.wt != null && h) ? o.wt / (h * h) : null;
  return o;
}
const bodySorted = () => S.body.slice().sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : 0);

/* ---------- toast, sheet, descanso, tela acesa ---------- */
let toastT;
function toast(msg, cls = '') { const t = $('#toast'); t.innerHTML = msg; t.className = 'show ' + cls; clearTimeout(toastT); toastT = setTimeout(() => t.className = '', 2600); }

let SH = null;
function sheet(fn, o = {}) { SH = { fn, o }; paintSheet(true); document.body.classList.add('lock'); }
function paintSheet(top) {
  const el = $('#sheet'), old = $('.sh', el), y = old ? old.scrollTop : 0;
  el.innerHTML = `<div class="bk" data-act="close"></div><div class="sh">${SH.fn(SH.o)}</div>`; el.hidden = false;
  if (!top) $('.sh', el).scrollTop = y; hydrate(el);
}
function closeSheet() { SH = null; $('#sheet').hidden = true; document.body.classList.remove('lock'); }

let actx = null, restEnd = 0, restTimer = null, restTotal = 0, wl = null;
function unlockAudio() { try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume(); } catch (e) { } }
function beep() {
  if (!actx) return;
  for (let i = 0; i < 3; i++) {
    const t = actx.currentTime + i * .28, o = actx.createOscillator(), g = actx.createGain();
    o.frequency.value = i === 2 ? 1175 : 880; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.4, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + .22);
    o.connect(g); g.connect(actx.destination); o.start(t); o.stop(t + .25);
  }
}
async function keepAwake() { try { if ('wakeLock' in navigator && !wl) { wl = await navigator.wakeLock.request('screen'); wl.addEventListener('release', () => wl = null); } } catch (e) { } }
function startRest(sec) {
  if (!(sec >= 1)) return;
  restTotal = sec; restEnd = Date.now() + sec * 1000; clearInterval(restTimer); restTimer = setInterval(tickRest, 250); tickRest();
}
function stopRest() { clearInterval(restTimer); restTimer = null; const el = $('#rest'); el.className = ''; el.innerHTML = ''; }
function tickRest() {
  const el = $('#rest'), left = Math.ceil((restEnd - Date.now()) / 1000);
  if (left <= 0) {
    clearInterval(restTimer); restTimer = null; beep();
    el.className = 'on done'; el.innerHTML = '<b>Acabou o descanso — bora!</b><span>toque para fechar</span>';
    setTimeout(() => { if (el.classList.contains('done')) stopRest(); }, 8000); return;
  }
  el.className = 'on';
  el.innerHTML = `<i style="width:${(1 - left / restTotal) * 100}%"></i><b>${Math.floor(left / 60)}:${pad(left % 60)}</b><span>descanso · toque para pular</span>`;
}

/* ---------- gráfico ---------- */
function lineChart(pts, { color = '#FF6A3D', color2 = '#FF2E7E', unit = '', dec = 1, h = 190 } = {}) {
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
  const last = P[P.length - 1], lx = last[0] > W - 60 ? 'end' : 'middle';
  const dots = P.map((p, i) => `<circle cx="${p[0]}" cy="${p[1]}" r="${i === P.length - 1 ? 5.5 : 3}" fill="${color}" stroke="#16161F" stroke-width="2"/>`).join('');
  const xl = [0, pts.length - 1].filter((v, i, a) => a.indexOf(v) === i).map(i => `<text x="${P[i][0]}" y="${H - 6}" fill="#9090A6" font-size="10.5" font-weight="700" text-anchor="${i === 0 ? 'start' : 'end'}">${fmtDY(pts[i].d)}</text>`).join('');
  return `<div class="chart"><svg viewBox="0 0 ${W} ${H}" role="img">
    <defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${color}" stop-opacity=".45"/><stop offset="1" stop-color="${color2}" stop-opacity="0"/></linearGradient>
    <linearGradient id="${gid}l" x1="0" x2="1"><stop offset="0" stop-color="${color}"/><stop offset="1" stop-color="${color2}"/></linearGradient></defs>
    ${grid}${pts.length > 1 ? `<path d="${area}" fill="url(#${gid})"/><path d="${line}" fill="none" stroke="url(#${gid}l)" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>` : ''}
    ${dots}<text x="${last[0]}" y="${last[1] - 12}" fill="#F5F5FA" font-size="14" font-weight="900" text-anchor="${lx}">${fmtN(pts[pts.length - 1].v, dec)}${unit ? ' ' + unit : ''}</text>${xl}</svg></div>`;
}
function delta(a, b, goodUp, dec = 1, unit = '') {
  if (a == null || b == null) return '<span class="d flat">—</span>';
  const d = b - a; if (Math.abs(d) < 1e-9) return '<span class="d flat">= igual</span>';
  return `<span class="d ${(goodUp ? d > 0 : d < 0) ? 'up' : 'down'}">${d > 0 ? '▲ +' : '▼ '}${fmtN(d, dec)}${unit}</span>`;
}

/* =========================================================
   TELAS
   ========================================================= */
let tab = 'hoje';
const TABS = [['hoje', 'Hoje', '<path d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11"/>'],
['evolucao', 'Evolução', '<path d="M3 17l5.5-5.5 4 4L21 7"/><path d="M15 7h6v6"/>'],
['avaliacao', 'Avaliação', '<path d="M9 3h6v3H9zM6 5h12v16H6zM9 12h6M9 16h4"/>']];
function render() {
  $('#app').innerHTML = tab === 'hoje' ? renderHoje() : tab === 'evolucao' ? renderEvo() : renderAval();
  $('#tabs').innerHTML = TABS.map(([id, l, p]) => `<button class="${tab === id ? 'on' : ''}" data-act="tab" data-id="${id}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${p}</svg>${l}</button>`).join('');
  hydrate($('#app'));
}
const menuBtn = '<button class="icon-btn" data-act="menu" aria-label="Menu"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg></button>';
const head = (sub, h) => `<header class="top"><div><div class="sub">${sub}</div><h1>${h}</h1></div>${menuBtn}</header>`;

/* ---- HOJE ---- */
function exRow(id, t) {
  const ex = getEx(id); if (!ex) return '';
  const done = S.logs.filter(l => l.ex === id && l.d === t).length, last = logsOf(id).filter(l => l.d < t).pop();
  return `<button class="row" data-act="open" data-ex="${id}"><span class="dot" style="background:${cat(ex.cat).color}"></span>
    <span class="rm"><b>${esc(ex.name)}</b><small>${last ? 'última: ' + setLabel(last, ex.kind) : 'primeira vez'}</small></span>${done ? `<span class="badge">${done}✓</span>` : ''}</button>`;
}
function renderHoje() {
  const t = today(), brand = S.personal.nome ? `<div class="brand">com <b>${esc(S.personal.nome)}</b>${S.personal.cref ? ' · CREF ' + esc(S.personal.cref) : ''}</div>` : '';
  const pl = S.plan.find(p => p.id === S.ui.pl) || S.plan[0];
  const todays = S.logs.filter(l => l.d === t), nEx = new Set(todays.map(l => l.ex)).size;
  const recents = [...new Set(S.logs.slice().sort((a, b) => b.t - a.t).map(l => l.ex))].filter(id => getEx(id) && !(pl && pl.ex.includes(id))).slice(0, 6);
  const days = S.lastBackup ? daysBetween(dstr(new Date(S.lastBackup)), t) : 999;
  const bk = S.logs.length > 20 && days > 14 ? `<div class="note warn" data-act="backup">💾 Faça um backup dos seus dados (toque aqui).</div>` : '';
  const ios = IS_IOS && !STANDALONE && !S.ui.iosOk ? `<div class="note" data-act="ioshelp">📲 iPhone: toque aqui para ver como instalar o Forja na Tela de Início.</div>` : '';
  return `${head(new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }), 'Forja')}${brand}${ios}${bk}
  ${todays.length ? `<div class="hero"><b>${todays.length}</b> séries · <b>${nEx}</b> exercícios hoje</div>` : ''}
  ${pl ? `<div class="chips">${S.plan.map(p => `<button class="chip ${p.id === pl.id ? 'on' : ''}" data-act="plsel" data-id="${p.id}">${esc(p.name)}</button>`).join('')}</div>
    <div class="rows">${pl.ex.map(id => exRow(id, t)).join('') || '<div class="empty">Treino vazio. Toque em “Editar treinos”.</div>'}</div>` : ''}
  <button class="btn primary mt" data-act="picker">＋ Escolher exercício</button>
  ${recents.length ? `<h3 class="sec">Recentes</h3><div class="rows">${recents.map(id => exRow(id, t)).join('')}</div>` : ''}
  <button class="btn ghost mt2" data-act="planedit">${S.plan.length ? 'Editar treinos / enviar por link' : 'Montar treino A/B/C (personal)'}</button>`;
}

/* seletor de exercício */
function pickList(o) {
  const q = norm(o.q || ''), c = o.cat || 'all';
  let list = allEx().filter(e => (c === 'all' || e.cat === c) && (!q || norm(e.name).includes(q)));
  if (!q && c === 'all') { const r = [...new Set(S.logs.slice().sort((a, b) => b.t - a.t).map(l => l.ex))].filter(getEx); list = r.map(getEx).concat(list.filter(e => !r.includes(e.id))); }
  const plan = o.mode === 'plan' ? S.plan.find(p => p.id === o.pid) : null;
  let h = list.slice(0, 80).map(e => `<button class="row" data-act="pick" data-ex="${e.id}"><span class="dot" style="background:${cat(e.cat).color}"></span><span class="rm"><b>${esc(e.name)}</b><small>${cat(e.cat).name} · ${EQUIP[e.eq] || ''}</small></span>${plan && plan.ex.includes(e.id) ? '<span class="badge">✓</span>' : ''}</button>`).join('');
  if (q.trim().length > 1 && !allEx().some(e => norm(e.name) === q.trim())) h += `<button class="row" data-act="mkex"><span class="rm"><b>＋ Criar «${esc(o.q.trim())}»</b><small>${c === 'all' ? 'em Outros' : 'em ' + cat(c).name}</small></span></button>`;
  return h || '<div class="empty">Nada encontrado.</div>';
}
function pickerHTML(o) {
  return `<div class="sh-head"><h2>${o.mode === 'plan' ? 'Adicionar ao treino' : 'Escolher exercício'}</h2><button class="x" data-act="${o.mode === 'plan' ? 'planedit' : 'close'}">${o.mode === 'plan' ? 'Pronto' : '✕'}</button></div>
  <input class="inp" data-in="pq" placeholder="Buscar…" autocomplete="off" value="${esc(o.q || '')}">
  <select class="inp mt" data-in="pcat"><option value="all">Todos os grupos</option>${CATS.map(c => `<option value="${c.id}" ${o.cat === c.id ? 'selected' : ''}>${c.name}</option>`).join('')}</select>
  <div class="rows mt" id="plist">${pickList(o)}</div>`;
}

/* registrar série */
function openLogger(id) {
  const ex = getEx(id), last = logsOf(id).pop();
  sheet(loggerHTML, { ex: id, w: last ? inVal(last.w) : '', r: last ? (ex.kind === 'reps' ? String(last.r) : inVal(last.r)) : '', rest: S.rest[id] ?? 90, ph: null });
  keepAwake();
}
function loggerHTML(o) {
  const ex = getEx(o.ex), t = today(), last = logsOf(o.ex).filter(l => l.d < t).pop() || logsOf(o.ex).pop(), best = bestOf(o.ex);
  const lab = ex.kind === 'cardio' ? ['Tempo (min)', 'Distância (km)'] : ex.kind === 'time' ? ['Tempo (s)', null] : ['Carga (kg)', 'Repetições'];
  const step = (f, d) => `<button class="st" data-act="step" data-f="${f}" data-d="${d}">${d > 0 ? '＋' : '−'}</button>`;
  const todays = S.logs.filter(l => l.ex === o.ex && l.d === t).sort((a, b) => a.t - b.t);
  return `<div class="sh-head"><div><h2>${esc(ex.name)}</h2><div class="prline">${last ? `última: ${setLabel(last, ex.kind)} · ${relD(last.d)}` : 'primeira vez'}${best && last ? ` · recorde: ${setLabel(best, ex.kind)}` : ''}</div></div><button class="x" data-act="close">✕</button></div>
  <div class="grid2"><div class="fld"><label>${lab[0]}</label><div class="stp">${step('w', -1)}<input data-in="lg" data-k="w" inputmode="decimal" value="${esc(o.w)}">${step('w', 1)}</div></div>
  ${lab[1] ? `<div class="fld"><label>${lab[1]}</label><div class="stp">${step('r', -1)}<input data-in="lg" data-k="r" inputmode="decimal" value="${esc(o.r)}">${step('r', 1)}</div></div>` : '<div></div>'}</div>
  ${ex.kind !== 'cardio' ? `<div class="fld mt"><label>Descanso (segundos) — o app lembra o último</label><input class="inp" data-in="lg" data-k="rest" inputmode="numeric" value="${esc(o.rest)}"></div>` : ''}
  <label class="btn mt ${o.ph ? 'on' : ''}">📷 ${o.ph ? 'Foto anexada ✓' : 'Anexar foto'}<input type="file" accept="image/*" hidden data-in="lgph"></label>
  <button class="btn primary mt" data-act="addset">Registrar série</button>
  ${todays.length ? `<h3 class="sec">Hoje</h3><div class="rows">${todays.map((l, i) => `<div class="row"><span class="rm"><b>${i + 1}ª · ${esc(setLabel(l, ex.kind))}</b></span>${l.ph ? `<img class="th" data-ph="${l.ph}" data-act="view" data-id="${l.ph}">` : ''}<button class="x" data-act="dellog" data-id="${l.id}">✕</button></div>`).join('')}</div>` : ''}`;
}
function addSet(o) {
  const ex = getEx(o.ex), w = num(o.w), r = ex.kind === 'time' ? 1 : ex.kind === 'cardio' ? (isNaN(num(o.r)) ? 0 : num(o.r)) : num(o.r);
  if (isNaN(w) || w < 0 || isNaN(r) || r < 0 || (ex.kind === 'reps' && r < 1) || (ex.kind !== 'reps' && w <= 0)) { toast('Confira os valores'); return; }
  const l = touch({ id: uid(), ex: o.ex, d: today(), t: Date.now(), w: round(w, 2), r: round(r, 2) });
  if (o.ph) { l.ph = 'l' + l.id; phPut(l.ph, o.ph); }
  S.logs.push(l);
  const rest = Math.round(num(o.rest)); if (ex.kind !== 'cardio' && rest > 0) S.rest[o.ex] = rest;
  save(); o.ph = null;
  if (isPR(l)) toast(`🏆 Recorde! ${esc(setLabel(l, ex.kind))}`, 'pr'); else toast('✓ Série registrada');
  if (ex.kind !== 'cardio' && rest > 0) startRest(rest);
  paintSheet(); render();
}

/* montar treino (personal) */
function planHTML() {
  return `<div class="sh-head"><h2>Treinos</h2><button class="x" data-act="close">✕</button></div>
  <div class="grid2"><div class="fld"><label>Seu nome (aparece no link)</label><input class="inp" data-in="per" data-k="nome" value="${esc(S.personal.nome)}"></div><div class="fld"><label>CREF</label><input class="inp" data-in="per" data-k="cref" value="${esc(S.personal.cref)}"></div></div>
  ${S.plan.map(p => `<div class="card mt"><input class="inp" data-in="pn" data-id="${p.id}" value="${esc(p.name)}">
    ${p.ex.map(id => getEx(id) ? `<div class="row"><span class="rm"><b>${esc(getEx(id).name)}</b></span><button class="x" data-act="plrm" data-id="${p.id}" data-ex="${id}">✕</button></div>` : '').join('')}
    <div class="row-btns mt"><button class="btn" data-act="pladd" data-id="${p.id}">＋ Exercício</button><button class="btn danger" data-act="pldel" data-id="${p.id}">Excluir</button></div></div>`).join('')}
  <button class="btn mt" data-act="plnew">＋ Novo treino</button>
  ${S.plan.length ? '<button class="btn primary mt" data-act="plsend">Enviar por link (WhatsApp)</button><div class="note">O aluno abre o link e o treino entra no app dele. Os dados vão dentro do link, sem servidor.</div>' : ''}`;
}
const b64e = s => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const b64d = s => decodeURIComponent(escape(atob(s.replace(/-/g, '+').replace(/_/g, '/'))));
function planLink() {
  const used = new Set(S.plan.flatMap(p => p.ex));
  const d = { v: 1, n: S.personal.nome, c: S.personal.cref, p: S.plan.map(p => ({ n: p.name, e: p.ex })), x: S.customEx.filter(e => used.has(e.id)).map(e => ({ id: e.id, name: e.name, cat: e.cat, eq: e.eq, kind: e.kind })) };
  return location.origin + location.pathname + '#t=' + b64e(JSON.stringify(d));
}
function incomingPlan() {
  const m = location.hash.match(/^#t=(.+)$/); if (!m) return;
  try {
    const d = JSON.parse(b64d(m[1])); if (!d.p || !d.p.length) throw 0;
    history.replaceState(null, '', location.pathname);
    sheet(() => `<div class="sh-head"><h2>Receber treino</h2><button class="x" data-act="close">✕</button></div>
      <p>${d.n ? `<b>${esc(d.n)}</b>${d.c ? ' (CREF ' + esc(d.c) + ')' : ''} enviou` : 'Você recebeu'} ${d.p.length} treino(s): ${d.p.map(p => esc(p.n)).join(', ')}.</p>
      <div class="note">Seus treinos atuais no app serão substituídos. Seu histórico de cargas não muda.</div>
      <button class="btn primary mt" data-act="placcept">Aceitar treino</button>`, d);
  } catch (e) { toast('Link de treino inválido'); }
}

/* ---- EVOLUÇÃO ---- */
function renderEvo() {
  const t = today(), wk = monday(t), days = new Set(S.logs.map(l => l.d));
  const wdots = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'].map((l, i) => { const d = addDays(wk, i); return `<div class="wd ${days.has(d) ? 'on' : ''} ${d === t ? 'today' : ''}"><i>${days.has(d) ? '✓' : ''}</i>${l}</div>`; }).join('');
  const d30 = [...days].filter(d => daysBetween(d, t) < 30 && daysBetween(d, t) >= 0).length;
  const used = [...new Set(S.logs.map(l => l.ex))].map(getEx).filter(Boolean);
  let exBlock = '<div class="empty">Registre um treino na aba <b>Hoje</b> e os gráficos aparecem aqui. 💪</div>';
  if (used.length) {
    if (!S.ui.evoEx || !used.some(e => e.id === S.ui.evoEx)) S.ui.evoEx = S.logs.reduce((a, b) => b.t > a.t ? b : a).ex;
    const ex = getEx(S.ui.evoEx), ss = sessionsOf(ex.id), ms = metricsFor(ex, ss), m = ms.find(x => x.id === S.ui.evoM) || ms[0];
    const pts = ss.map(s => ({ d: s.d, v: m.f(s) })), first = pts[0].v, cur = pts[pts.length - 1].v, mx = Math.max(...pts.map(p => p.v)), pct = first ? (cur - first) / first * 100 : null;
    const opts = CATS.map(c => { const g = used.filter(e => e.cat === c.id); return g.length ? `<optgroup label="${c.name}">${g.map(e => `<option value="${e.id}" ${e.id === ex.id ? 'selected' : ''}>${esc(e.name)}</option>`).join('')}</optgroup>` : ''; }).join('');
    exBlock = `<select class="inp" data-in="evoex">${opts}</select>
      <div class="chips">${ms.map(x => `<button class="chip sm ${x.id === m.id ? 'on' : ''}" data-act="evom" data-id="${x.id}">${x.label}</button>`).join('')}</div>
      <div class="card chartc">${lineChart(pts, { unit: m.unit === 'reps' ? '' : m.unit, dec: m.id === 'vol' ? 0 : 1 })}</div>
      <div class="stats"><div class="stat"><div class="k">Início</div><div class="v">${fmtN(first, 0)}<small>${m.unit}</small></div></div>
        <div class="stat"><div class="k">Atual</div><div class="v">${fmtN(cur, 0)}<small>${m.unit}</small></div><div class="d ${pct > 0 ? 'up' : pct < 0 ? 'down' : 'flat'}">${pct == null ? '—' : (pct > 0 ? '▲ +' : pct < 0 ? '▼ ' : '') + fmtN(pct, 0) + '%'}</div></div>
        <div class="stat"><div class="k">Melhor</div><div class="v lime">${fmtN(mx, 0)}<small>${m.unit}</small></div></div></div>`;
  }
  const ev = bodySorted().map(e => ({ e, m: evalMetrics(e) })), bm = S.ui.bodyM === 'bf' ? 'bf' : 'wt';
  const bs = ev.filter(x => x.m[bm] != null).map(x => ({ d: x.e.d, v: x.m[bm] }));
  const bodyBlock = ev.length ? `<div class="chips"><button class="chip sm ${bm === 'wt' ? 'on' : ''}" data-act="bodym" data-id="wt">Peso</button><button class="chip sm ${bm === 'bf' ? 'on' : ''}" data-act="bodym" data-id="bf">% Gordura</button></div>
    <div class="card chartc">${bs.length ? lineChart(bs, bm === 'wt' ? { color: '#38E1FF', color2: '#3D7BFF', unit: 'kg' } : { unit: '%' }) : '<div class="empty">Sem % de gordura (preencha as dobras na Avaliação).</div>'}</div>` : '<div class="empty">Faça sua primeira avaliação na aba <b>Avaliação</b>.</div>';
  const fs = S.fotos.slice().sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : a.u - b.u), fa = fs.find(f => f.id === S.ui.fa) || fs[0], fb = fs.find(f => f.id === S.ui.fb) || fs[fs.length - 1];
  const fopts = sel => fs.map(f => `<option value="${f.id}" ${sel.id === f.id ? 'selected' : ''}>${fmtDY(f.d)}</option>`).join('');
  const fotoBlock = `<label class="btn">📷 Nova foto<input type="file" accept="image/*" hidden data-in="foto"></label>
    ${fs.length >= 2 ? `<div class="grid2 mt"><div><div class="k">Antes</div><select class="inp" data-in="fa">${fopts(fa)}</select></div><div><div class="k">Depois</div><select class="inp" data-in="fb">${fopts(fb)}</select></div></div>
      <div class="grid2 mt"><img class="cmp" data-ph="f${fa.id}" data-act="fdel" data-id="${fa.id}"><img class="cmp" data-ph="f${fb.id}" data-act="fdel" data-id="${fb.id}"></div><div class="muted small mt">Toque numa foto para excluir.</div>`
      : fs.length ? `<img class="cmp one mt" data-ph="f${fs[0].id}" data-act="fdel" data-id="${fs[0].id}"><div class="muted small mt">Adicione outra foto depois para comparar.</div>` : '<div class="empty mt">Tire uma foto agora para comparar com as próximas.</div>'}`;
  return `${head('seu progresso', 'Evolução')}
  <div class="card"><div class="week">${wdots}</div><div class="muted small ac">${d30} dias treinados nos últimos 30 dias</div></div>
  <h3 class="sec">Por exercício</h3>${exBlock}
  <h3 class="sec">Peso e % gordura</h3>${bodyBlock}
  <h3 class="sec">Fotos antes e depois</h3>${fotoBlock}
  <div class="row-btns mt2"><button class="btn" data-act="shareimg">🖼️ Compartilhar resumo</button><button class="btn primary" data-act="sendpers">📤 Enviar ao personal</button></div>`;
}

/* ---- AVALIAÇÃO ---- */
const PARQ = ['Algum médico já disse que você tem problema de coração e que só deveria fazer atividade física supervisionada?',
  'Você sente dor no peito quando pratica atividade física?',
  'No último mês, você sentiu dor no peito quando praticou atividade física?',
  'Você apresenta desequilíbrio devido a tontura e/ou perda de consciência?',
  'Você tem algum problema ósseo ou articular que poderia piorar com a atividade física?',
  'Você toma atualmente medicamento para pressão arterial e/ou problema de coração?',
  'Sabe de alguma outra razão pela qual não deveria praticar atividade física?'];
const BODY_ROWS = [['wt', 'Peso', 'kg', false, 1], ['bf', '% Gordura', '%', false, 1], ['lm', 'Massa magra', 'kg', true, 1], ['fm', 'Massa gorda', 'kg', false, 1], ['cintura', 'Cintura', 'cm', false, 1], ['sum', 'Σ dobras', 'mm', false, 0]];
function renderAval() {
  const ev = bodySorted().map(e => ({ e, m: evalMetrics(e) })), a = S.anam, p = S.profile;
  const cur = ev[ev.length - 1], prev = ev[ev.length - 2];
  const parqYes = a ? a.parq.filter(x => x === true).length : 0;
  const cmp = cur ? `<div class="card"><div class="cmph"><b>${prev ? 'Última × anterior' : 'Última avaliação'}</b><span class="muted small">${prev ? fmtDY(prev.e.d) + ' → ' : ''}${fmtDY(cur.e.d)}</span></div>
    ${BODY_ROWS.filter(([id]) => cur.m[id] != null || (prev && prev.m[id] != null)).map(([id, l, u, up, dec]) => `<div class="cr"><span>${l}</span><span>${prev ? fmtN(prev.m[id], dec) + ' → ' : ''}<b>${fmtN(cur.m[id], dec)}</b> ${u}</span>${prev ? delta(prev.m[id], cur.m[id], up, dec, ' ' + u) : ''}</div>`).join('')}</div>` : '';
  return `${head('ficha e medidas', 'Avaliação')}
  <h3 class="sec">Ficha de saúde</h3>
  <div class="card"><div>${a ? `Ficha preenchida em <b>${fmtDY(dstr(new Date(a.u)))}</b>` : 'Objetivo, lesões, medicamentos, sono, rotina e PAR-Q.'}</div>
    ${a && parqYes ? `<div class="note warn">PAR-Q: ${parqYes} resposta(s) “sim”. Converse com seu médico antes de intensificar o treino.</div>` : ''}
    <button class="btn mt" data-act="anam">${a ? 'Editar ficha' : 'Preencher ficha'}</button></div>
  <h3 class="sec">Seus dados</h3>
  <div class="card"><div class="grid2"><div class="fld"><label>Nome</label><input class="inp" data-in="prof" data-k="nome" value="${esc(p.nome)}"></div>
    <div class="fld"><label>Sexo</label><div class="seg"><button class="${p.sexo === 'M' ? 'on' : ''}" data-act="sexo" data-v="M">Masc.</button><button class="${p.sexo === 'F' ? 'on' : ''}" data-act="sexo" data-v="F">Fem.</button></div></div>
    <div class="fld"><label>Ano de nascimento</label><input class="inp" data-in="prof" data-k="nasc" inputmode="numeric" placeholder="1990" value="${esc(p.nasc)}"></div>
    <div class="fld"><label>Altura (cm)</label><input class="inp" data-in="prof" data-k="altura" inputmode="numeric" placeholder="175" value="${esc(p.altura)}"></div></div></div>
  <h3 class="sec">Medidas <small>${ev.length} avaliação(ões)</small></h3>
  <button class="btn primary" data-act="neweval">＋ Nova avaliação</button>
  <div class="mt">${cmp}</div>
  ${ev.length ? `<h3 class="sec">Histórico</h3><div class="rows">${ev.slice().reverse().map(({ e, m }) => `<button class="row" data-act="editeval" data-id="${e.id}"><span class="rm"><b>${fmtDY(e.d)}</b><small>${[m.wt != null ? fmtN(m.wt) + ' kg' : '', m.bf != null ? fmtN(m.bf) + '% G' : '', m.cintura != null ? 'cintura ' + fmtN(m.cintura) : ''].filter(Boolean).join(' · ') || 'toque para editar'}</small></span></button>`).join('')}</div>` : ''}`;
}
function anamHTML(o) {
  const a = o.a, ta = (k, l, ph) => `<div class="fld mt"><label>${l}</label><textarea class="inp" rows="2" data-in="an" data-k="${k}" placeholder="${ph || ''}">${esc(a[k])}</textarea></div>`;
  return `<div class="sh-head"><h2>Ficha de saúde</h2><button class="x" data-act="close">✕</button></div>
  ${ta('objetivo', 'Objetivo', 'Ex.: emagrecer, ganhar massa…')}${ta('lesoes', 'Lesões / dores', '')}${ta('medicamentos', 'Medicamentos em uso', '')}${ta('sono', 'Sono', 'Ex.: 6 h por noite')}${ta('rotina', 'Rotina (trabalho, atividade, alimentação)', '')}
  <h3 class="sec">PAR-Q</h3>${PARQ.map((q, i) => `<div class="pq"><div>${i + 1}. ${q}</div><div class="seg"><button class="${a.parq[i] === true ? 'on' : ''}" data-act="parq" data-i="${i}" data-v="1">Sim</button><button class="${a.parq[i] === false ? 'on' : ''}" data-act="parq" data-i="${i}" data-v="0">Não</button></div></div>`).join('')}
  <button class="btn primary mt" data-act="saveanam">Salvar ficha</button>`;
}
function evalHTML(o) {
  const e = o.e, L = o.isNew ? o.last : null;
  const mf = (g, k, label) => { const v = g ? e[g][k] : e[k], ph = L ? (g ? L[g]?.[k] : L[k]) : ''; return `<div class="fld"><label>${label}</label><input class="inp" data-in="ev" data-g="${g}" data-k="${k}" inputmode="decimal" value="${v == null || v === '' ? '' : esc(String(v).replace('.', ','))}" placeholder="${ph != null && ph !== '' ? esc(String(ph).replace('.', ',')) : ''}"></div>`; };
  return `<div class="sh-head"><div><h2>${o.isNew ? 'Nova avaliação' : 'Editar avaliação'}</h2><div class="prline">${L ? 'Em cinza: valores da última avaliação' : 'Preencha só o que mediu'}</div></div><button class="x" data-act="close">✕</button></div>
  <div class="grid2"><div class="fld"><label>Data</label><input class="inp" type="date" data-in="ev" data-g="" data-k="d" value="${e.d}"></div>${mf('', 'wt', 'Peso (kg)')}</div>
  <h3 class="sec">Medidas <small>cm</small></h3><div class="grid2">${Object.entries(CIRC).map(([k, l]) => mf('c', k, l)).join('')}</div>
  <details class="mt"${Object.keys(e.s || {}).length ? ' open' : ''}><summary>Dobras cutâneas (Jackson &amp; Pollock) — opcional</summary>
    <div class="note">Preencha as 7 (ou só as 3 do seu sexo) para calcular % de gordura.</div><div class="grid2 mt">${Object.entries(SKF).map(([k, l]) => mf('s', k, l + ' (mm)')).join('')}</div></details>
  <div class="res" id="evres">${evalRes(o)}</div>
  <button class="btn primary" data-act="saveeval">Salvar avaliação</button>${!o.isNew ? '<button class="btn danger mt" data-act="deleval">Excluir avaliação</button>' : ''}`;
}
function evalRes(o) {
  const m = evalMetrics(o.e), st = (k, v, u, d = 1) => `<div class="stat"><div class="k">${k}</div><div class="v">${fmtN(v, d)}<small>${v != null ? u : ''}</small></div></div>`;
  if (m.bf == null && m.imc == null) return '';
  return `<div class="stats">${st('% Gordura', m.bf, '%')}${st('Massa magra', m.lm, 'kg')}${st('IMC', m.imc, '')}</div>${m.bf != null ? `<div class="note">J&amp;P ${m.p === 'jp7' ? '7' : '3'} dobras · densidade ${fmtN(m.D, 4)} · Siri · idade ${age(o.e.d)} anos</div>` : ''}`;
}

/* =========================================================
   COMPARTILHAR / BACKUP
   ========================================================= */
const CONSENT_VER = '2026-12-v1'; // mude ao alterar o texto: o aluno precisa aceitar de novo
// ATENÇÃO: texto-base. A redação final deve ser revisada por quem entenda de LGPD antes do uso com alunos.
const consentBody = () => `<p><b>O que é enviado:</b> resumo dos meus treinos (exercícios, cargas, repetições e datas), peso, % de gordura e medidas. Minha ficha de saúde (anamnese/PAR-Q) só vai se eu marcar essa opção a cada envio. <b>Fotos nunca são enviadas.</b></p>
<p><b>Com quem:</b> ${S.personal.nome ? `<b>${esc(S.personal.nome)}</b>${S.personal.cref ? ' (CREF ' + esc(S.personal.cref) + ')' : ''}` : 'o profissional para quem eu escolher enviar'}.</p>
<p><b>Para quê:</b> acompanhar minha evolução e ajustar meu treino. Nenhum outro uso.</p>
<p><b>Como:</b> eu mesmo envio, pelo WhatsApp ou outro app, quando eu quiser. O Forja não envia nada sozinho e não tem servidor: meus dados ficam só neste aparelho.</p>
<p><b>Dados de saúde são dados pessoais sensíveis (LGPD, art. 11).</b> Posso desligar o compartilhamento quando quiser em Menu → Compartilhamento. O que já foi enviado fica com o destinatário: para apagar, devo pedir a ele.</p>`;
function consentHTML() {
  return `<div class="sh-head"><h2>Compartilhar com meu personal</h2><button class="x" data-act="close">✕</button></div>
  <div class="consent">${consentBody()}</div>
  ${consentOk() ? `<div class="note">Você aceitou este termo em ${fmtDY(S.consent.at.slice(0, 10))}.</div>` : `<label class="chk"><input type="checkbox" data-in="cons"> Li e concordo</label>
  <button class="btn primary mt" data-act="consentok" id="consok" disabled>Aceitar e continuar</button>`}`;
}
const consentOk = () => !!(S.consent && S.consent.on && S.consent.ver === CONSENT_VER);

/* ÚNICO PONTO de saída de dados para o personal: nada mais sai do aparelho sem passar por aqui.
   Futuro (sincronização/painel): é aqui que o envio manual vira envio automático. */
function buildShare({ ficha = false } = {}) {
  const since = addDays(today(), -90);
  return {
    fmt: FMT, kind: 'resumo', gerado: new Date().toISOString(), app: APP_VER,
    consentimento: { ver: S.consent.ver, em: S.consent.at, com: S.consent.com },
    aluno: { id: S.id, nome: S.profile.nome, sexo: S.profile.sexo, nasc: S.profile.nasc, altura: S.profile.altura },
    treinos: S.logs.filter(l => l.d >= since).map(l => ({ id: l.id, u: l.u, ex: l.ex, nome: getEx(l.ex)?.name, d: l.d, w: l.w, r: l.r })),
    avaliacoes: S.body.map(b => ({ id: b.id, u: b.u, d: b.d, wt: b.wt, c: b.c, s: b.s })),
    ficha: ficha && S.anam ? S.anam : undefined,
  };
}
function shareText(p) {
  const t = today(), tr = p.treinos.filter(l => daysBetween(l.d, t) < 30), dias = new Set(tr.map(l => l.d)).size;
  const ev = bodySorted().map(e => ({ e, m: evalMetrics(e) })), cur = ev[ev.length - 1], prev = ev[ev.length - 2];
  const prs = S.logs.filter(l => daysBetween(l.d, t) < 30 && isPR(l)).length;
  let s = `Resumo Forja${p.aluno.nome ? ' — ' + p.aluno.nome : ''}\n• ${dias} dias treinados em 30 dias (${tr.length} séries)\n• ${prs} recorde(s) no mês`;
  if (cur && cur.m.wt != null) s += `\n• Peso: ${fmtN(cur.m.wt)} kg${prev && prev.m.wt != null ? ` (${cur.m.wt - prev.m.wt > 0 ? '+' : ''}${fmtN(cur.m.wt - prev.m.wt)})` : ''}`;
  if (cur && cur.m.bf != null) s += `\n• Gordura: ${fmtN(cur.m.bf)}%`;
  return s;
}
async function shareFile(blob, name, text, title) {
  const file = new File([blob], name, { type: blob.type });
  try { if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], text, title }); return true; } }
  catch (e) { if (e.name === 'AbortError') return true; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500); toast('Arquivo salvo no aparelho'); return false;
}
async function sendToPersonal(ficha) {
  const p = buildShare({ ficha }), text = shareText(p);
  closeSheet(); await shareFile(new Blob([JSON.stringify(p)], { type: 'application/json' }), `forja-resumo-${today()}.json`, text, 'Resumo Forja');
}
function sendHTML() {
  return `<div class="sh-head"><h2>Enviar ao personal</h2><button class="x" data-act="close">✕</button></div>
  <p>Vai um resumo em texto e um arquivo com seus treinos e medidas. Você escolhe o destino (WhatsApp etc.).</p>
  ${S.anam ? '<label class="chk"><input type="checkbox" id="sendficha"> Incluir minha ficha de saúde</label>' : ''}
  <button class="btn primary mt" data-act="sendnow">Enviar</button><button class="btn mt" data-act="consentview">Ver termo de compartilhamento</button>`;
}
async function exportBackup() {
  S.lastBackup = Date.now(); save();
  const blob = new Blob([JSON.stringify({ ...S, __photos: await phAll() })], { type: 'application/json' });
  await shareFile(blob, `forja-backup-${today()}.json`, 'Backup do Forja', 'Backup Forja'); render();
}
function importBackup(file) {
  const r = new FileReader();
  r.onload = async () => {
    try {
      let d = JSON.parse(r.result); const ph = d.__photos || {}; delete d.__photos;
      if (d.v !== 2) { if (!Array.isArray(d.logs)) throw 0; d = migrate(d); }
      if (!confirm(`Restaurar backup com ${d.logs.length} séries e ${d.body.length} avaliações? Os dados atuais serão substituídos.`)) return;
      for (const [k, v] of Object.entries(ph)) await phPut(k, v);
      S = { ...blank(), ...d }; save(); rebuildEx(); closeSheet(); render(); toast('✓ Backup restaurado');
    } catch (e) { toast('Arquivo inválido'); }
  };
  r.readAsText(file);
}
function menuHTML() {
  const c = S.consent;
  return `<div class="sh-head"><h2>Menu</h2><button class="x" data-act="close">✕</button></div>
  <h3 class="sec">Backup</h3><div class="note">Seus dados ficam só neste aparelho. Salve um backup de vez em quando${IS_IOS ? ' (no iPhone: “Salvar em Arquivos” ou mande para você no WhatsApp)' : ''}.</div>
  <div class="row-btns mt"><button class="btn primary" data-act="backup">💾 Salvar backup</button><label class="btn">Restaurar<input type="file" accept="application/json,.json" hidden data-in="imp"></label></div>
  <h3 class="sec">Compartilhamento</h3><div class="card">${consentOk() ? `Ligado desde ${fmtDY(c.at.slice(0, 10))}.<button class="btn danger mt" data-act="consentoff">Desligar</button>` : 'Desligado. Liga ao enviar um resumo ao personal.'}
  <button class="btn mt" data-act="consentview">Ver termo</button></div>
  <h3 class="sec">Instalar</h3>${IS_IOS ? '<button class="btn" data-act="ioshelp">📲 Como instalar no iPhone</button>' : '<button class="btn" data-act="install">📲 Instalar no Android</button>'}
  <h3 class="sec">Personal</h3><button class="btn" data-act="planedit">Nome, CREF e treinos</button>
  <div class="muted small mt2">Forja ${APP_VER}</div>`;
}
function iosHTML() {
  return `<div class="sh-head"><h2>Instalar no iPhone</h2><button class="x" data-act="close">✕</button></div>
  <ol class="steps"><li>Abra este endereço no <b>Safari</b> (não funciona em outros navegadores).</li><li>Toque em <b>Compartilhar</b> (quadrado com seta para cima, embaixo).</li><li>Role e toque em <b>“Adicionar à Tela de Início”</b>.</li><li>Toque em <b>Adicionar</b> e abra o Forja pelo novo ícone.</li></ol>
  <div class="note">Dica: faça backup de vez em quando (Menu → Salvar backup). O iPhone pode apagar dados de sites que ficam muito tempo sem uso.</div>
  <button class="btn primary mt" data-act="iosok">Entendi, não mostrar de novo</button>`;
}

/* imagem de resumo (Web Share) */
async function shareImage() {
  const t = today(), recent = S.logs.filter(l => daysBetween(l.d, t) < 30), days = new Set(recent.map(l => l.d)).size;
  const prs = recent.filter(isPR).length;
  const ev = bodySorted().map(e => ({ e, m: evalMetrics(e) })), cur = ev[ev.length - 1], first = ev[0];
  let best = null;
  for (const id of new Set(S.logs.map(l => l.ex))) {
    const ex = getEx(id); if (!ex || ex.kind !== 'reps') continue; const ss = sessionsOf(id); if (ss.length < 2) continue;
    const f = metricsFor(ex, ss).find(m => m.id === 'e1rm'); if (!f) continue;
    const a = f.f(ss[0]), b = f.f(ss[ss.length - 1]); if (a > 0 && (!best || (b - a) / a > best.p)) best = { n: ex.name, p: (b - a) / a, a, b };
  }
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1350; const g = c.getContext('2d');
  g.fillStyle = '#09090E'; g.fillRect(0, 0, 1080, 1350);
  const gr = g.createLinearGradient(0, 0, 1080, 0); gr.addColorStop(0, '#FF6A3D'); gr.addColorStop(1, '#FF2E7E'); g.fillStyle = gr; g.fillRect(0, 0, 1080, 14);
  g.fillStyle = '#F5F5FA'; g.font = '900 120px system-ui,sans-serif'; g.fillText('Forja', 70, 190);
  g.fillStyle = '#9090A6'; g.font = '600 40px system-ui,sans-serif'; g.fillText(S.profile.nome || 'Meu progresso', 70, 255);
  const stat = (x, y, v, l) => { g.fillStyle = '#16161F'; g.fillRect(x, y, 450, 230); g.fillStyle = gr; g.font = '900 100px system-ui,sans-serif'; g.fillText(v, x + 36, y + 130); g.fillStyle = '#9090A6'; g.font = '600 32px system-ui,sans-serif'; g.fillText(l, x + 36, y + 190); };
  stat(70, 320, String(days), 'dias treinados (30 dias)'); stat(560, 320, String(recent.length), 'séries (30 dias)'); stat(70, 580, String(prs), 'recordes no mês');
  if (cur && cur.m.wt != null) stat(560, 580, fmtN(cur.m.wt) + ' kg', first !== cur && first.m.wt != null ? `peso (${cur.m.wt - first.m.wt > 0 ? '+' : ''}${fmtN(cur.m.wt - first.m.wt)} desde o início)` : 'peso'); else stat(560, 580, '—', 'peso');
  if (best) { g.fillStyle = '#F5F5FA'; g.font = '800 46px system-ui,sans-serif'; g.fillText('Maior evolução', 70, 900); g.font = '600 40px system-ui,sans-serif'; g.fillStyle = '#B6FF3B'; g.fillText(`${best.n}: ${fmtN(best.a, 0)} → ${fmtN(best.b, 0)} kg`, 70, 965); g.fillText(`(1RM estimado, +${fmtN(best.p * 100, 0)}%)`, 70, 1020); }
  if (cur && cur.m.bf != null) { g.fillStyle = '#9090A6'; g.font = '600 40px system-ui,sans-serif'; g.fillText(`% de gordura: ${fmtN(cur.m.bf)}%`, 70, 1110); }
  if (S.personal.nome) { g.fillStyle = '#9090A6'; g.font = '600 38px system-ui,sans-serif'; g.fillText(`Acompanhamento: ${S.personal.nome}${S.personal.cref ? ' · CREF ' + S.personal.cref : ''}`, 70, 1270); }
  const blob = await new Promise(ok => c.toBlob(ok, 'image/png'));
  await shareFile(blob, `forja-${t}.png`, 'Meu progresso no Forja 💪', 'Forja');
}

/* =========================================================
   EVENTOS
   ========================================================= */
const nextLetter = () => String.fromCharCode(65 + Math.min(S.plan.length, 25));
let installEvt = null;
const ACT = {
  tab: el => { tab = el.dataset.id; render(); window.scrollTo(0, 0); },
  close: () => closeSheet(),
  menu: () => sheet(menuHTML),
  picker: () => sheet(pickerHTML, { mode: 'log', q: '', cat: 'all' }),
  open: el => openLogger(el.dataset.ex),
  plsel: el => { S.ui.pl = el.dataset.id; save(); render(); },
  pick: el => {
    const o = SH.o, id = el.dataset.ex;
    if (o.mode === 'plan') { const p = S.plan.find(x => x.id === o.pid), i = p.ex.indexOf(id); i >= 0 ? p.ex.splice(i, 1) : p.ex.push(id); touch(p); save(); $('#plist').innerHTML = pickList(o); render(); }
    else openLogger(id);
  },
  mkex: () => {
    const o = SH.o, e = { id: 'custom-' + uid(), name: o.q.trim(), cat: o.cat === 'all' ? 'outro' : o.cat, eq: 'outro', kind: 'reps', custom: true };
    S.customEx.push(e); rebuildEx(); save(); ACT.pick({ dataset: { ex: e.id } });
  },
  step: el => {
    const o = SH.o, f = el.dataset.f, d = +el.dataset.d, ex = getEx(o.ex);
    const st = f === 'r' ? (ex.kind === 'cardio' ? 0.5 : 1) : (ex.kind === 'cardio' ? 1 : ex.kind === 'time' ? 5 : 2.5);
    const v = num(o[f]); o[f] = inVal(Math.max(0, (isNaN(v) ? 0 : v) + d * st)); paintSheet();
  },
  addset: () => { unlockAudio(); keepAwake(); addSet(SH.o); },
  dellog: el => { const i = S.logs.findIndex(l => l.id === el.dataset.id); if (i < 0) return; const l = S.logs[i]; if (l.ph) phDel(l.ph); tomb(l.id); S.logs.splice(i, 1); save(); paintSheet(); render(); },
  view: async el => { const v = await phGet(el.dataset.id); if (v) { const w = document.createElement('div'); w.className = 'viewer'; w.innerHTML = `<img src="${v}">`; w.onclick = () => w.remove(); document.body.appendChild(w); } },
  /* treinos */
  planedit: () => sheet(planHTML),
  plnew: () => { S.plan.push(touch({ id: uid(), name: `Treino ${nextLetter()}`, ex: [] })); save(); paintSheet(); render(); },
  pladd: el => sheet(pickerHTML, { mode: 'plan', pid: el.dataset.id, q: '', cat: 'all' }),
  plrm: el => { const p = S.plan.find(x => x.id === el.dataset.id); p.ex = p.ex.filter(x => x !== el.dataset.ex); touch(p); save(); paintSheet(); render(); },
  pldel: el => { if (!confirm('Excluir este treino?')) return; tomb(el.dataset.id); S.plan = S.plan.filter(x => x.id !== el.dataset.id); save(); paintSheet(); render(); },
  plsend: async () => {
    const url = planLink(), text = `${S.personal.nome ? S.personal.nome + ' enviou' : 'Seu'} treino para o Forja. Abra o link para receber:`;
    try { if (navigator.share) { await navigator.share({ title: 'Treino Forja', text, url }); return; } } catch (e) { if (e.name === 'AbortError') return; }
    window.open('https://wa.me/?text=' + encodeURIComponent(text + '\n' + url), '_blank');
  },
  placcept: () => {
    const d = SH.o; for (const x of d.x || []) if (!getEx(x.id)) S.customEx.push({ ...x, custom: true }); rebuildEx();
    S.plan = d.p.map(p => touch({ id: uid(), name: p.n, ex: p.e.filter(getEx) })); S.ui.pl = S.plan[0].id;
    if (d.n) S.personal = { nome: d.n, cref: d.c || '' };
    save(); closeSheet(); tab = 'hoje'; render(); toast('✓ Treino recebido');
  },
  /* evolução */
  evom: el => { S.ui.evoM = el.dataset.id; save(); render(); },
  bodym: el => { S.ui.bodyM = el.dataset.id; save(); render(); },
  fdel: el => { if (!confirm('Excluir esta foto?')) return; const id = el.dataset.id; phDel('f' + id); tomb(id); S.fotos = S.fotos.filter(f => f.id !== id); save(); render(); },
  shareimg: () => shareImage(),
  sendpers: () => sheet(consentOk() ? sendHTML : consentHTML),
  consentview: () => sheet(consentHTML),
  consentok: () => { S.consent = { on: true, at: new Date().toISOString(), ver: CONSENT_VER, com: S.personal.nome ? `${S.personal.nome}${S.personal.cref ? ' CREF ' + S.personal.cref : ''}` : '' }; save(); sheet(sendHTML); },
  consentoff: () => { S.consent = { ...S.consent, on: false, off: new Date().toISOString() }; save(); paintSheet(); toast('Compartilhamento desligado'); },
  sendnow: () => sendToPersonal(!!$('#sendficha')?.checked),
  /* avaliação */
  sexo: el => { S.profile.sexo = el.dataset.v; save(); render(); },
  anam: () => sheet(anamHTML, { a: JSON.parse(JSON.stringify(S.anam || { objetivo: '', lesoes: '', medicamentos: '', sono: '', rotina: '', parq: Array(PARQ.length).fill(null) })) }),
  parq: el => { SH.o.a.parq[+el.dataset.i] = el.dataset.v === '1'; paintSheet(); },
  saveanam: () => { S.anam = touch(SH.o.a); save(); closeSheet(); render(); toast('✓ Ficha salva'); },
  neweval: () => openEval(null),
  editeval: el => openEval(el.dataset.id),
  saveeval: () => {
    const e = SH.o.e, clean = obj => Object.fromEntries(Object.entries(obj || {}).filter(([, v]) => v !== '' && !isNaN(num(v))).map(([k, v]) => [k, num(v)]));
    const rec = touch({ id: e.id, d: e.d || today(), wt: isNaN(num(e.wt)) ? null : num(e.wt), c: clean(e.c), s: clean(e.s) });
    if (rec.wt == null && !Object.keys(rec.c).length && !Object.keys(rec.s).length) { toast('Preencha ao menos uma medida'); return; }
    const i = S.body.findIndex(b => b.id === e.id); i >= 0 ? S.body[i] = rec : S.body.push(rec); save(); closeSheet(); render(); toast('✓ Avaliação salva');
  },
  deleval: () => { if (!confirm('Excluir esta avaliação?')) return; tomb(SH.o.e.id); S.body = S.body.filter(b => b.id !== SH.o.e.id); save(); closeSheet(); render(); },
  /* backup / instalar */
  backup: () => exportBackup(),
  ioshelp: () => sheet(iosHTML),
  iosok: () => { S.ui.iosOk = true; save(); closeSheet(); render(); },
  install: () => { if (installEvt) { installEvt.prompt(); installEvt = null; } else toast('No Chrome: menu ⋮ → “Instalar app”'); },
  reload: () => location.reload(),
};
function openEval(id) {
  const ex = id ? S.body.find(b => b.id === id) : null, last = bodySorted().slice(-1)[0];
  sheet(evalHTML, { e: ex ? JSON.parse(JSON.stringify(ex)) : { id: uid(), d: today(), wt: '', c: {}, s: {} }, isNew: !ex, last });
}

document.addEventListener('click', ev => {
  if (ev.target.closest('#rest')) { stopRest(); return; }
  const el = ev.target.closest('[data-act]'); if (!el) return;
  keepAwake(); const f = ACT[el.dataset.act]; if (f) f(el);
});
document.addEventListener('input', ev => { // 'input' dispara também em select, checkbox, date e arquivo
  const el = ev.target, k = el.dataset.in; if (!k) return;
  const v = el.value;
  if (k === 'lg') SH.o[el.dataset.k] = v;
  else if (k === 'lgph') { const f = el.files[0]; if (f) shrink(f).then(d => { SH.o.ph = d; paintSheet(); }).catch(() => toast('Foto inválida')); }
  else if (k === 'pq') { SH.o.q = v; $('#plist').innerHTML = pickList(SH.o); }
  else if (k === 'pcat') { SH.o.cat = v; $('#plist').innerHTML = pickList(SH.o); }
  else if (k === 'pn') { const p = S.plan.find(x => x.id === el.dataset.id); p.name = v; touch(p); save(); render(); }
  else if (k === 'per') { S.personal[el.dataset.k] = v; save(); render(); }
  else if (k === 'prof') { S.profile[el.dataset.k] = v; save(); }
  else if (k === 'an') SH.o.a[el.dataset.k] = v;
  else if (k === 'ev') { const e = SH.o.e, g = el.dataset.g; if (g) e[g][el.dataset.k] = v; else e[el.dataset.k] = v; $('#evres').innerHTML = evalRes(SH.o); }
  else if (k === 'cons') $('#consok').disabled = !el.checked;
  else if (k === 'evoex') { S.ui.evoEx = v; S.ui.evoM = null; save(); render(); }
  else if (k === 'fa') { S.ui.fa = v; save(); render(); }
  else if (k === 'fb') { S.ui.fb = v; save(); render(); }
  else if (k === 'foto') { const f = el.files[0]; if (f) shrink(f).then(async d => { const r = touch({ id: uid(), d: today() }); if (await phPut('f' + r.id, d)) { S.fotos.push(r); S.ui.fb = r.id; save(); render(); toast('✓ Foto salva'); } }).catch(() => toast('Foto inválida')); }
  else if (k === 'imp') { if (el.files[0]) importBackup(el.files[0]); }
});
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { keepAwake(); if (restTimer) tickRest(); } });
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; });

/* ---------- início ---------- */
S = load(); rebuildEx(); save(); render();
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => { });
if (location.hash.startsWith('#t=')) incomingPlan();
if ('serviceWorker' in navigator) {
  const had = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.register('sw.js').catch(() => { });
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (had) toast('Atualizado ✓ <u data-act="reload">toque para recarregar</u>'); });
}
