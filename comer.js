/* ---------- Comer hoy + Lista de la compra (ejemplo genérico, sustituye por tus datos) ---------- */
/* Guarda solo en este dispositivo (localStorage). */
const G = (n, g, l) => [n, g, l || (g + ' g')];
const RAC = { com: 'Ración de ejemplo', cen: 'Ración de ejemplo' };
/* EJEMPLO GENÉRICO: sustituye estos platos por los tuyos. Cada plato: id único, nombre n, kcal, g (gramos de ración), ing (ingredientes con G(nombre, gramos, texto)) y steps. */
const MEALS = {
  des: [
    { id: 'd1', n: 'Desayuno de ejemplo', kcal: 300, g: 250,
      ing: [G('Ingrediente A', 100), G('Ingrediente B', 50)],
      steps: ['Paso 1 de ejemplo.', 'Paso 2 de ejemplo.'] }
  ],
  com: [
    { id: 'c1', n: 'Comida de ejemplo', kcal: 600, g: 500,
      ing: [G('Ingrediente A', 150), G('Ingrediente B', 125), G('Ingrediente C', 100)],
      steps: ['Paso 1 de ejemplo.', 'Paso 2 de ejemplo.'] }
  ],
  cen: [
    { id: 'n1', n: 'Cena de ejemplo', kcal: 500, g: 450,
      ing: [G('Ingrediente A', 150), G('Ingrediente B', 100)],
      steps: ['Paso 1 de ejemplo.', 'Paso 2 de ejemplo.'] }
  ],
  fru: [{ id: 'f1', n: 'Una pieza de fruta', kcal: 70, g: 150, ing: [G('Fruta', 150, '1 pieza (150 g)')], steps: ['Lávala y listo.'] }]
};
const LABEL = { des: 'Desayuno', com: 'Comida', cen: 'Cena', fru: 'Fruta' };
const ORDER = ['com', 'cen'];
const BANNED = /(?!)/; // palabras que no quieres ver en los platos (regex); vacío por defecto

const todayKey = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const monthKey = () => todayKey().slice(0, 7);
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };

let hoy = null, lista = null, openRec = {}, cook = false, ext = null;
const stateExt = () => { if (ext) return ext; ext = load('sei_comer_ext_v1', {}); return ext; };
function stateHoy() {
  if (hoy) { if (hoy.date !== todayKey()) hoy = null; else return hoy; }
  const s = load('sei_comer_v1', null);
  const d = new Date();   if (s && s.date === todayKey()) hoy = s;
  else hoy = { date: todayKey(), pick: { com: 'c1', cen: 'n1', fru: 'f1' }, eaten: {} };
  /* rotación sugerida: la comida y la cena cambian de plato cada día; el primer día arranca con los dos precargados */
  if (!s || s.date !== todayKey()) {
    const prev = s && s.pick ? s.pick : null;
    if (prev) { const nx = (l, id) => { const i = l.findIndex(x => x.id === id); return l[(i + 1) % l.length].id; }; hoy.pick.com = nx(MEALS.com, prev.com); hoy.pick.cen = nx(MEALS.cen, prev.cen); }
  }
  save('sei_comer_v1', hoy); return hoy;
}
const meal = (k) => { const id = stateHoy().pick[k]; return MEALS[k].find(x => x.id === id) || stateExt()[id] || MEALS[k][0]; };

/* 4.5.2: comida y cena salen de los tapers ya cocinados (Despensa > Terminar y descontar). Estado en sala_settings, clave "tapers" (solo suyo). */
let TP = null, tpSb = null, selOpen = {};
const tpEmpty = () => ({ v: 1, lotes: [], sel: {} });
export async function cargar(sb) {
  tpSb = sb || tpSb;
  try { const r = await tpSb.from('sala_settings').select('value').eq('key', 'tapers').maybeSingle(); TP = r.data && r.data.value ? JSON.parse(r.data.value) : tpEmpty(); } catch (e) { TP = TP || tpEmpty(); }
  if (!Array.isArray(TP.lotes)) TP.lotes = []; if (!TP.sel) TP.sel = {};
}
const tp = () => { if (!TP) TP = tpEmpty(); return TP; };
async function tpSave() { try { const r = await tpSb.from('sala_settings').upsert({ key: 'tapers', value: JSON.stringify(tp()) }, { onConflict: 'key' }); return !r.error; } catch (e) { return false; } }
const selId = s => { const x = tp().sel; return x && x.d === todayKey() ? (x[s] || null) : null; };
const loteOf = id => tp().lotes.find(l => l.id === id);
const mealOf = s => { const l = selId(s) && loteOf(selId(s)); return l ? (allMeals().find(m => m.id === l.mid) || null) : null; };
const sobran = () => tp().lotes.filter(l => l.rest > 0);
function quitar(s) { const l = selId(s) && loteOf(selId(s)); if (l) l.rest += 1; if (tp().sel.d === todayKey()) tp().sel[s] = null; const h = stateHoy(); h.eaten[s] = false; }
function poner(s, id) { const T = tp(); const l = loteOf(id); if (!l || l.rest < 1) return false; quitar(s); if (T.sel.d !== todayKey()) T.sel = { d: todayKey() }; l.rest -= 1; T.sel[s] = id; stateHoy().eaten[s] = false; return true; }

/* 4.4.18 (el usuario 21:54): cualquier receta de la pestana Recetas se puede asignar
   a la comida o a la cena de hoy. Las del plan (MEALS) van por id; las ideas de
   la base de datos se guardan como plato externo en este dispositivo. */
export function allMeals() { return ['com', 'cen', 'des', 'fru'].flatMap(s => MEALS[s]); }
export function assignMeal(slot, id) {
  const h = stateHoy();
  if (MEALS[slot] && MEALS[slot].some(x => x.id === id)) { h.pick[slot] = id; h.eaten[slot] = false; sv.hoy(); }
}
export function assignExternal(slot, item) {
  if (!item || !item.recipe || (slot !== 'com' && slot !== 'cen')) return;
  const h = stateHoy(); const id = 'x_' + item.id;
  const e = stateExt();
  e[id] = { id, n: item.name, kcal: item.kcal || 0, g: item.grams || 0, ing: (item.recipe.ing || []).map(x => [x[0], null, x[1]]), steps: item.recipe.steps || [], ext: true };
  ext = e; try { localStorage.setItem('sei_comer_ext_v1', JSON.stringify(e)); } catch (e2) {}
  h.pick[slot] = id; h.eaten[slot] = false; sv.hoy();
}

const LISTA = [
  /* EJEMPLO GENÉRICO: [id, nombre, cantidad]. Sustituye por tu compra. */
  ['Sección de ejemplo', [
    ['ej1', 'Producto de ejemplo 1', '1 kg'], ['ej2', 'Producto de ejemplo 2', '2 envases']]]
];
function stateLista() {
  if (lista) return lista;
  const s = load('sei_lista_v1', null);
  lista = s && s.month === monthKey() && s.v === 2 ? s : { month: monthKey(), v: 2, checked: {}, qty: {}, open: {} };
  return lista;
}
/* 4.4.33: la lista se copia tambien a Supabase (sala_settings lista_AAAA-MM) para tener copia y poder adaptar recetas; las lineas con 0 g se ocultan. */
let sbRef = null, syncT = null;
const syncLista = () => {
  if (!sbRef) return; clearTimeout(syncT);
  syncT = setTimeout(async () => { try { const L = stateLista(); await sbRef.from('sala_settings').upsert({ key: 'lista_' + L.month, value: JSON.stringify({ month: L.month, qty: L.qty, checked: L.checked }) }, { onConflict: 'key' }); } catch (e) {} }, 800);
};
const qtyCero = v => /^\s*0+([.,]0+)?\s*(g|gr|kg|ml|l|u)?\s*$/i.test(String(v == null ? '' : v));
const visibles = (items, L) => items.filter(i => !qtyCero(L.qty[i[0]] != null ? L.qty[i[0]] : i[2]));
const sv = { hoy: () => save('sei_comer_v1', stateHoy()), lista: () => { save('sei_lista_v1', stateLista()); syncLista(); } };
const fmt = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');

function sumDay(onlyEaten) {
  const h = stateHoy(); let k = 0, g = 0;
  ORDER.forEach(s => { if (onlyEaten && !h.eaten[s]) return; const m = mealOf(s); if (!m) return; k += m.kcal; g += m.g; });
  return [k, g];
}

/* 4.4.21: resumen del plan de hoy para la fila «Comer hoy» del Inicio. */
export function resumenHoy() { const [k, g] = sumDay(false); return { com: mealOf('com'), cen: mealOf('cen'), k, g }; }

export function viewHoy(ctx) {
  const { esc, ic } = ctx; const h = stateHoy(); const [k, g] = sumDay(false); const [ke, ge] = sumDay(true);
  const d = new Date().toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' });
  const cards = ORDER.map(s => {
    const m = mealOf(s);
    if (!m) {
      const abierto = !!selOpen[s]; const L = sobran();
      return `<div class="card rise cm-card"><div class="kicker">${LABEL[s]}</div><b style="font-size:15px">Sin elegir</b>
      ${abierto ? (L.length ? `<div style="margin-top:8px">${L.map(l => `<div class="row clickable cm-li" data-cm-lote="${s}|${l.id}" style="align-items:center"><span class="grow">${esc(l.n)}</span><span class="pill acc">${l.rest} ${l.rest === 1 ? 'táper' : 'tápers'}</span></div>`).join('')}</div>
        <div class="row cm-btns" style="margin-top:8px"><button class="btn" data-cm-rand="${s}">Aleatorio</button><button class="btn" data-cm-cancel="${s}">Cancelar</button></div>`
        : `<div class="mut small" style="margin-top:6px">No te queda ningún táper hecho. Cocina una receta en Despensa y aparecerá aquí.</div><div class="row cm-btns" style="margin-top:8px"><button class="btn" data-cm-cancel="${s}">Cerrar</button></div>`)
      : `<div class="row cm-btns" style="margin-top:8px"><button class="btn primary" data-cm-pick="${s}">Seleccionar</button></div>`}</div>`;
    }
    const done = !!h.eaten[s]; const open = !!openRec[s]; const l = loteOf(selId(s));
    return `<div class="card rise cm-card ${done ? 'cm-done' : ''}">
      <div class="row" style="align-items:flex-start;gap:10px"><div class="grow"><div class="kicker">${LABEL[s]}</div><b style="font-size:15px">${esc(m.n)}</b>
      <div class="mut small">≈ ${m.kcal} kcal · ${m.g} g (estimadas)</div>${m.mac ? `<div class="mut small">P ${m.mac.p} g · HC ${m.mac.c} g · G ${m.mac.f} g por táper (estimado)</div>` : ''}${l ? `<div class="mut small" style="white-space:nowrap">${l.rest === 1 ? 'Queda 1' : 'Quedan ' + l.rest} de ${l.tot} tápers</div>` : ''}</div>
      <button class="icon-btn cm-chev ${open ? 'open' : ''}" data-cm-rec="${s}" title="${open ? 'Cerrar receta' : 'Ver receta'}">${ic('chev', 15)}</button></div>
      <ul class="cm-ing">${m.ing.map(x => `<li><span>${esc(x[0])}</span><span class="fd-qty">${esc(x[2])}</span></li>`).join('')}</ul>
      ${open ? `<div class="fd-rec-sec"><b>Pasos</b><ol>${m.steps.map(t => `<li>${esc(t)}</li>`).join('')}</ol></div>` : ''}
      <div class="row cm-btns"><button class="btn ${done ? '' : 'primary'}" data-cm-eat="${s}">${done ? '✓ Comido (deshacer)' : 'Comido'}</button>
      ${done ? '' : `<button class="btn" data-cm-swap="${s}">Cambiar</button><button class="btn" data-cm-quit="${s}">Quitar</button>`}</div></div>`;
  }).join('');
  const hechos = sobran();
  const tapersCard = `<div class="card rise"><b>Tápers hechos</b>${hechos.length ? hechos.map(l => `<div class="row cm-li"><span class="grow">${esc(l.n)}</span><span class="mut small" style="white-space:nowrap">${l.rest === 1 ? 'queda 1' : 'quedan ' + l.rest} de ${l.tot}</span></div>`).join('') : '<div class="mut small" style="margin-top:4px">Ninguno. Cocina en Despensa y aparecen aquí.</div>'}</div>`;
  let cookHtml = '';
  if (cook) {
    const tot = {}; const lab = [];
    ORDER.forEach(s => mealOf(s) && mealOf(s).ing.forEach(x => { if (x[1] != null) tot[x[0]] = (tot[x[0]] || 0) + x[1]; else lab.push([x[0], x[2]]); }));
    cookHtml = `<div class="card rise cm-cook"><b>Cocinar hoy</b><div class="mut small" style="margin:4px 0 8px">Ingredientes totales del día</div>
      <ul class="cm-ing">${Object.keys(tot).map(n => `<li><span>${esc(n)}</span><span class="fd-qty">${tot[n]} g</span></li>`).join('')}${lab.map(x => `<li><span>${esc(x[0])}</span><span class="fd-qty">${esc(x[1])}</span></li>`).join('')}</ul>
      ${ORDER.filter(s => mealOf(s)).map(s => `<div class="fd-rec-sec"><b>${LABEL[s]}: ${esc(mealOf(s).n)}</b><ol>${mealOf(s).steps.map(t => `<li>${esc(t)}</li>`).join('')}</ol></div>`).join('')}</div>`;
  }
  return `<div class="card rise cm-head"><div class="kicker" style="text-transform:none;letter-spacing:.02em">${esc(d.charAt(0).toUpperCase()+d.slice(1))}</div>
    <div class="row" style="align-items:baseline;gap:10px;flex-wrap:wrap"><b style="font-size:26px">≈ ${fmt(k)} kcal</b><span class="mut">${fmt(g)} g · estimadas</span></div>
    <div class="mut small" style="margin-top:2px">Comido hasta ahora: ≈ ${fmt(ke)} kcal · ${fmt(ge)} g</div>
    <div class="mut small" style="margin-top:8px">Objetivo diario (Mantenimiento, solo comida y cena): 1,5 lácteo · 11 proteína · 9 hidratos · 2 verdura · 2 fruta · 4,5 grasa (raciones)</div></div>
    ${cards}
    ${tapersCard}
    <button class="btn primary block rise" data-cm-cook>${cook ? 'Ocultar' : 'Cocinar hoy'}</button>
    ${cookHtml}
    <div class="mut small rise" style="margin:14px 2px 0;line-height:1.5">Las cantidades se pueden editar.</div>`;
}

export function bindHoyLista(ctx, app, rerender) {
  const qa = s => [...app.querySelectorAll(s)];
  qa('[data-cm-rec]').forEach(b => b.onclick = () => { openRec[b.dataset.cmRec] = !openRec[b.dataset.cmRec]; rerender(true); });
  qa('[data-cm-eat]').forEach(b => b.onclick = () => { const h = stateHoy(); const s = b.dataset.cmEat; h.eaten[s] = !h.eaten[s]; sv.hoy(); rerender(true); });
  const go = async fn => { fn(); sv.hoy(); const ok = await tpSave(); if (!ok) alert('No se pudo guardar. Revisa la conexión.'); rerender(true); };
  qa('[data-cm-pick]').forEach(b => b.onclick = async () => { await cargar(); selOpen[b.dataset.cmPick] = true; rerender(true); });
  qa('[data-cm-cancel]').forEach(b => b.onclick = () => { selOpen[b.dataset.cmCancel] = false; rerender(true); });
  qa('[data-cm-lote]').forEach(b => b.onclick = () => { const [s, id] = b.dataset.cmLote.split('|'); selOpen[s] = false; go(() => poner(s, id)); });
  qa('[data-cm-rand]').forEach(b => b.onclick = () => { const s = b.dataset.cmRand; const L = sobran(); if (!L.length) return; const l = L[Math.floor(Math.random() * L.length)]; selOpen[s] = false; go(() => poner(s, l.id)); });
  qa('[data-cm-quit]').forEach(b => b.onclick = () => go(() => quitar(b.dataset.cmQuit)));
  qa('[data-cm-swap]').forEach(b => b.onclick = () => { const s = b.dataset.cmSwap; go(() => quitar(s)); selOpen[s] = true; });
  qa('[data-cm-cook]').forEach(b => b.onclick = () => { cook = !cook; rerender(true); });
  qa('[data-ls-open]').forEach(b => b.onclick = () => { const L = stateLista(); const i = b.dataset.lsOpen; L.open[i] = L.open[i] === false; sv.lista(); rerender(true); });
  qa('[data-ls-chk]').forEach(b => b.onchange = () => { const L = stateLista(); L.checked[b.dataset.lsChk] = b.checked; sv.lista(); rerender(true); });
  qa('[data-ls-qty]').forEach(b => b.onchange = () => { const L = stateLista(); const v = b.value.trim(); if (BANNED.test(v)) { b.value = ''; return; } L.qty[b.dataset.lsQty] = v; sv.lista(); });
  qa('[data-ls-all]').forEach(b => b.onclick = () => { const L = stateLista(); const all = LISTA.every(s => visibles(s[1], L).every(i => L.checked[i[0]])); LISTA.forEach(s => visibles(s[1], L).forEach(i => { L.checked[i[0]] = !all; })); sv.lista(); rerender(true); });
  qa('[data-ls-reset]').forEach(b => b.onclick = () => { if (!confirm('¿Reiniciar la lista del mes? Se desmarcan todos los productos y vuelven las cantidades originales.')) return; lista = { month: monthKey(), v: 2, checked: {}, qty: {}, open: {} }; sv.lista(); rerender(true); });
  qa('[data-ls-copy]').forEach(b => b.onclick = async () => {
    const L = stateLista();
    const txt = LISTA.map(([t, it]) => t + '\n' + visibles(it, L).filter(i => !L.checked[i[0]]).map(i => '- ' + i[1] + ' ' + (L.qty[i[0]] != null ? L.qty[i[0]] : i[2])).join('\n')).join('\n\n') + '\n\nAparte: omega 3';
    const m = app.querySelector('#ls-msg');
    try { await navigator.clipboard.writeText(txt); m.textContent = 'Lista copiada (solo lo que falta).'; } catch (e) { m.textContent = 'No se pudo copiar en este navegador.'; }
  });
}
