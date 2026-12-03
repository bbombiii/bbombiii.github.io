/* ---------- Despensa: inventario de lo comprado, descuento al cocinar y receta paso a paso ---------- */
/* Los datos viven en la cuenta del usuario (sala_settings, clave "despensa"); aqui no hay cantidades personales. */

const KEY = 'despensa';
let D = null;            // { v, items: [{id,n,q,u}], log: [...] }
let ui = { sel: null, tap: 4, step: -1, msg: '' };

/* Palabras del ingrediente de una receta -> producto del inventario. Lo que no encaja (AOVE, huevos, verdura fresca suelta...) se da por "de casa". */
const MAP = [
  /* [regex del ingrediente, id del producto en el inventario]. Vacío: añade los tuyos. */
];
const invId = n => { for (const [re, id] of MAP) if (re.test(n)) return id; return null; };
const itemOf = id => D && D.items.find(i => i.id === id);
const fmt = v => new Intl.NumberFormat('es-ES', { maximumFractionDigits: 0 }).format(Math.round(v));
const qtxt = i => i.u === 'ud' ? fmt(i.q) + (i.q === 1 ? ' ud' : ' uds') : fmt(i.q) + ' ' + i.u;

export async function load(ctx) {
  try {
    const { data } = await ctx.sb.from('sala_settings').select('value').eq('key', KEY).maybeSingle();
    D = data && data.value ? JSON.parse(data.value) : null;
  } catch (e) { D = null; }
  if (D && !Array.isArray(D.items)) D = null;
}
async function save(ctx) {
  try { await ctx.sb.from('sala_settings').upsert({ key: KEY, value: JSON.stringify(D) }, { onConflict: 'key' }); return true; } catch (e) { return false; }
}

/* Ingredientes de una receta para n tápers: [{n, g, id, label}] (g = gramos/ml por táper x n). */
function need(m, n) {
  return m.ing.map(x => ({ n: x[0], g: x[1] == null ? null : x[1] * n, id: x[1] == null ? null : invId(x[0]), label: x[2] }));
}
function maxTapers(m) {
  let mx = 99, falta = [];
  for (const x of m.ing) {
    if (x[1] == null) continue; const id = invId(x[0]); if (!id) continue;
    const it = itemOf(id); const have = it ? it.q : 0; const k = Math.floor(have / x[1] + 1e-9);
    if (k < mx) mx = k; if (k < 1) falta.push(x[0]);
  }
  return { mx: mx === 99 ? 0 : mx, falta };
}

export function view(ctx, meals) {
  const { esc } = ctx;
  if (!D) return `<div class="card rise"><b>Despensa</b><div class="mut small" style="margin-top:6px">Todavía no hay inventario guardado. Dime qué compraste y lo apunto.</div></div>`;
  const hay = D.items.filter(i => i.q > 0), sin = D.items.filter(i => !(i.q > 0));
  const tienes = `<div class="card rise"><b>Te queda</b><div class="mut small" style="margin:2px 0 6px">Toca la cantidad para corregirla.</div>
    ${hay.map(i => `<div class="row cm-li" style="align-items:center"><span class="grow">${esc(i.n)}</span>
      <input class="cm-q" data-ds-q="${i.id}" value="${esc(String(Math.round(i.q)))}" inputmode="numeric" aria-label="Cantidad de ${esc(i.n)}" style="max-width:84px"><span class="mut small" style="min-width:26px">${i.u}</span></div>`).join('')}
    ${sin.length ? `<div class="mut small" style="margin-top:8px">Agotado: ${sin.map(i => esc(i.n)).join(', ')}.</div>` : ''}</div>`;
  /* Receta elegida: pasos */
  if (ui.sel) {
    const m = meals.find(x => x.id === ui.sel); if (m) return vCook(ctx, m);
  }
  const rows = meals.filter(m => /^[cn]\d/.test(m.id)).map(m => ({ m, ...maxTapers(m) }));
  const ok = rows.filter(r => r.mx >= 1).sort((a, b) => b.mx - a.mx);
  const no = rows.filter(r => r.mx < 1);
  const sug = `<div class="card rise"><b>Puedes cocinar</b><div class="mut small" style="margin:2px 0 6px">Solo con lo que te queda de la compra.</div>
    ${ok.length ? ok.map(r => `<div class="row clickable cm-li" data-ds-sel="${r.m.id}" style="align-items:center"><span class="grow">${esc(r.m.n)}</span><span class="pill acc">${r.mx >= 12 ? '12+' : r.mx} táper${r.mx === 1 ? '' : 's'}</span></div>`).join('') : '<div class="mut small">Nada completo. Mira lo que falta debajo.</div>'}
    ${ui.msg ? `<div class="mut small" style="margin-top:8px">${esc(ui.msg)}</div>` : ''}</div>
    <div class="card rise"><b>Te falta algo</b><div class="mut small" style="margin:2px 0 6px">Hasta la próxima compra, o adáptala.</div>
    ${no.map(r => `<div class="cm-li" style="padding:6px 0"><div>${esc(r.m.n)}</div><div class="mut small">Falta: ${esc(r.falta.join(', '))}</div></div>`).join('') || '<div class="mut small">Todo cubierto.</div>'}</div>`;
  return sug + tienes;
}

function vCook(ctx, m) {
  const { esc } = ctx; const n = ui.tap;
  const ing = need(m, n);
  const falta = ing.filter(x => x.id && !(itemOf(x.id) && itemOf(x.id).q >= x.g - 1e-6));
  const lista = ing.map(x => `<div class="row cm-li"><span class="grow">${esc(x.n)}</span><b>${x.g == null ? esc(x.label || '') : fmt(x.g) + ' ' + ((itemOf(x.id) || {}).u || 'g')}</b></div>`).join('');
  const head = `<div class="card rise"><div class="row" style="align-items:center"><b class="grow" style="font-size:16px">${esc(m.n)}</b><button class="btn" data-ds-back>Salir</button></div>`;
  if (ui.step < 0) {
    return head + `<div class="row" style="gap:10px;margin-top:10px;align-items:center"><span class="grow mut small">Tápers</span>
        <button class="btn" data-ds-tap="-1" ${n <= 1 ? 'disabled' : ''}>−</button><b style="font-size:22px;min-width:34px;text-align:center">${n}</b><button class="btn primary" data-ds-tap="1" ${n >= 12 ? 'disabled' : ''}>+</button></div>
      <div style="margin-top:10px">${lista}</div>
      ${falta.length ? `<div class="notice" style="margin-top:10px">No llega: ${falta.map(x => esc(x.n)).join(', ')}. Baja los tápers o adáptala.</div>` : ''}
      <button class="btn primary block" style="margin-top:12px" data-ds-go ${falta.length ? 'disabled' : ''}>Empezar paso a paso</button></div>`;
  }
  const st = m.steps[ui.step]; const low = st.toLowerCase();
  const kw = x => { const w = x.n.toLowerCase().replace(/[^a-záéíóúñ ]/g, '').split(' ').filter(t => t.length > 3 && !['pata', 'tiras', 'mezcla', 'arroz'].includes(t))[0]; return w ? w.slice(0, 5) : null; };
  const usa = ing.filter(x => x.g != null && kw(x) && low.includes(kw(x)));
  const ult = ui.step === m.steps.length - 1;
  return head + `<div class="mut small" style="margin-top:10px">Paso ${ui.step + 1} de ${m.steps.length} · ${n} táper${n === 1 ? '' : 's'}</div>
    <div style="font-size:18px;line-height:1.4;margin:8px 0">${esc(st)}</div>
    ${usa.length ? `<div class="mut small">Usa: ${usa.map(x => esc(x.n) + ' ' + fmt(x.g) + ' ' + ((itemOf(x.id) || {}).u || 'g')).join(' · ')}</div>` : ''}
    <div class="row" style="gap:10px;margin-top:14px"><button class="btn" style="flex:1" data-ds-step="-1">Atrás</button>
      ${ult ? `<button class="btn primary" style="flex:1" data-ds-done>Terminar y descontar</button>` : `<button class="btn primary" style="flex:1" data-ds-step="1">Siguiente</button>`}</div></div>`;
}

export function bind(ctx, app, rerender, meals) {
  const qa = s => [...app.querySelectorAll(s)];
  qa('[data-ds-sel]').forEach(b => b.onclick = () => { const m = meals.find(x => x.id === b.dataset.dsSel); ui.sel = m.id; ui.step = -1; ui.msg = ''; ui.tap = Math.max(1, Math.min(4, maxTapers(m).mx)); rerender(); });
  qa('[data-ds-back]').forEach(b => b.onclick = () => { ui.sel = null; ui.step = -1; rerender(); });
  qa('[data-ds-tap]').forEach(b => b.onclick = () => { ui.tap = Math.max(1, Math.min(12, ui.tap + parseInt(b.dataset.dsTap, 10))); rerender(); });
  qa('[data-ds-go]').forEach(b => b.onclick = () => { ui.step = 0; rerender(); });
  qa('[data-ds-step]').forEach(b => b.onclick = () => { const m = meals.find(x => x.id === ui.sel); ui.step = Math.max(-1, Math.min(m.steps.length - 1, ui.step + parseInt(b.dataset.dsStep, 10))); rerender(); });
  qa('[data-ds-q]').forEach(b => b.onchange = async () => { const it = itemOf(b.dataset.dsQ); const v = parseFloat(String(b.value).replace(',', '.')); if (it && isFinite(v) && v >= 0) { it.q = v; await save(ctx); } rerender(); });
  qa('[data-ds-done]').forEach(b => b.onclick = async () => {
    const m = meals.find(x => x.id === ui.sel); if (!m) return; b.disabled = true;
    const used = {};
    for (const x of need(m, ui.tap)) { if (!x.id || x.g == null) continue; const it = itemOf(x.id); if (!it) continue; const d = Math.min(it.q, x.g); it.q = Math.round((it.q - d) * 10) / 10; used[x.id] = (used[x.id] || 0) + d; }
    D.log = (D.log || []).concat([{ ts: new Date().toISOString(), receta: m.n, tapers: ui.tap, usado: used }]).slice(-60);
    let ok = await save(ctx);
    try {
      const r = await ctx.sb.from('sala_settings').select('value').eq('key', 'tapers').maybeSingle();
      const T = r.data && r.data.value ? JSON.parse(r.data.value) : { v: 1, lotes: [], sel: {} };
      T.lotes = (T.lotes || []).filter(l => l.rest > 0 || (T.sel && Object.values(T.sel).includes(l.id))).concat([{ id: 'l' + Date.now().toString(36), mid: m.id, n: m.n, tot: ui.tap, rest: ui.tap, ts: new Date().toISOString() }]);
      const w = await ctx.sb.from('sala_settings').upsert({ key: 'tapers', value: JSON.stringify(T) }, { onConflict: 'key' }); if (w.error) ok = false;
    } catch (e) { ok = false; }
    ui.msg = ok ? `Descontado: ${m.n}, ${ui.tap} tápers. Ya puedes elegirlos en Comer hoy.` : 'No se pudo guardar. Revisa la conexión y reintenta.';
    ui.sel = null; ui.step = -1; rerender();
  });
}
