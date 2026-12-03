/* ---------- Dinero: control de autónomo (modelos 130/303) y ahorro ---------- */
/* Módulo cargado bajo demanda desde app.js (openDinero). */

const fmtE = v => new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(v);
const quarterOf = d => Math.floor(new Date(d + 'T00:00:00').getMonth() / 3) + 1;
const yearOf = d => new Date(d + 'T00:00:00').getFullYear();
const todayKey = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const monthKeyOf = d => d.slice(0, 7);

let ctx = null;
let entries = [];
let goal = null; // objetivo de ahorro mensual (sala_settings)
let ui = { kind: 'ingreso', iva: true, showAll: false, openGroups: {}, ajOpen: {}, pagoOpen: {}, addCuenta: false, varMes: null, cat: 'Otros', catTouched: false };

/* ---------- Cuentas personales (Banco A, Banco B, efectivo...) y pagos (4.4, 1-dic-2026).
   Registro personal: NADA de aquí cuenta en Neto 4T ni modelo 130/303 (esas
   cuentas salen solo de fin_entries sin categoría). Los pagos llegan por dos vías:
   manual (botón Anotar pago) y el atajo de Apple Pay del iPhone, que hace POST a la
   tabla dinero_push y aquí se consolidan en dinero_pagos (mismo patrón que salud_push).
   Las cuentas viven en sala_settings (clave dinero_cuentas), nunca en el repo.
   Si las tablas aún no existen, todo lo demás sigue funcionando y se avisa suave. */
let cuentas = null;      // null = clave aún no creada
let pagos = [];
let dineroTablaOk = true;  // dinero_pagos existe
let pushTablaOk = true;    // dinero_push existe

async function loadCuentas() {
  try {
    const { data } = await ctx.sb.from('sala_settings').select('value').eq('key', 'dinero_cuentas').maybeSingle();
    cuentas = data && data.value ? JSON.parse(data.value) : null;
  } catch (e) { cuentas = null; }
}
const saveCuentas = () => ctx.sb.from('sala_settings').upsert({ key: 'dinero_cuentas', value: JSON.stringify(cuentas) });

async function loadPagos() {
  dineroTablaOk = true;
  try {
    const { data, error } = await ctx.sb.from('dinero_pagos').select('*').order('created_at', { ascending: false }).limit(120);
    if (error) { dineroTablaOk = false; pagos = []; return; }
    pagos = data || [];
  } catch (e) { dineroTablaOk = false; pagos = []; }
}

const normTxt = s => (s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim();
/* 4.4.9/4.4.10: categorías existentes de Pagos variables (Otros la última) y
   sugerencia por concepto. A nivel de módulo: las usan vDinero y bindDinero. */
const esVariable = e => e.note && e.note !== 'Fijos';
const catsExistentes = () => { const c = [...new Set(entries.filter(esVariable).map(e => e.note))].sort((a, b) => a === 'Otros' ? 1 : b === 'Otros' ? -1 : a.localeCompare(b, 'es')); if (!c.includes('Otros')) c.push('Otros'); return c; };
const sugerirCat = (concepto, cats, actual) => { const c = normTxt(concepto); if (!c) return actual; const hit = cats.find(k => k !== 'Otros' && c.includes(normTxt(k))); return hit || 'Otros'; };
/* La tarjeta que manda Wallet ('Banco A', 'Banco B', 'Tarjeta de dÃ©bito'...) se casa con una
   cuenta por nombre aproximado; si no hay pareja, se guarda el texto tal cual. */
const cuentaDeTarjeta = t => {
  const n = normTxt(t);
  if (!n || !cuentas) return t || '';
  const hit = cuentas.find(c => n.includes(normTxt(c.nombre)) || normTxt(c.nombre).includes(n));
  return hit ? hit.id : t;
};
const cuentaNombre = id => { const c = (cuentas || []).find(x => x.id === id); return c ? c.nombre : (id || '—'); };

/* Consolidar dinero_push -> dinero_pagos con dedupe (mismo importe, comercio y cuenta
   en una ventana de Â±2 min, para no duplicar si el atajo dispara dos veces). */
async function dineroPushConsolidar() {
  let rows = [];
  try {
    const { data, error } = await ctx.sb.from('dinero_push').select('*').order('created_at', { ascending: true });
    if (error) { pushTablaOk = false; return false; }
    pushTablaOk = true; rows = data || [];
  } catch (e) { pushTablaOk = false; return false; }
  if (!rows.length) return false;
  let changed = false;
  const done = [];
  for (const r of rows) {
    const imp = Number(r.importe);
    if (!(imp > 0)) { done.push(r.id); continue; }
    const comercio = (r.comercio || 'Pago').slice(0, 80);
    const cuenta = cuentaDeTarjeta(r.tarjeta);
    const ts = new Date(r.created_at || Date.now()).getTime();
    const dup = pagos.some(p => Math.abs(Number(p.importe) - imp) < 0.005 && normTxt(p.comercio) === normTxt(comercio) && p.cuenta === cuenta && Math.abs(new Date(p.created_at).getTime() - ts) < 120000);
    if (!dup) {
      const { data, error } = await ctx.sb.from('dinero_pagos').insert({ fecha: todayKey(), importe: imp, comercio, cuenta, origen: 'applepay' }).select().single();
      if (!error && data) { pagos.unshift(data); changed = true; }
    }
    done.push(r.id);
  }
  try { await ctx.sb.from('dinero_push').delete().in('id', done); } catch (e) {}
  return changed;
}

const saldoCuenta = c => {
  const base = Number(c.saldo_base) || 0;
  const desde = c.desde ? new Date(c.desde).getTime() : 0;
  const gastado = pagos.filter(p => p.cuenta === c.id && new Date(p.created_at).getTime() >= desde).reduce((s, p) => s + Number(p.importe), 0);
  return base - gastado;
};

async function loadDinero() {
  try {
    const [e, g] = await Promise.all([
      ctx.sb.from('fin_entries').select('*').order('day', { ascending: false }).order('created_at', { ascending: false }),
      ctx.sb.from('sala_settings').select('*').eq('key', 'savings_goal'),
    ]);
    entries = e.data || [];
    goal = (g.data && g.data[0] && parseFloat(g.data[0].value)) || null;
  } catch (e2) { entries = []; goal = null; }
}

function sums(list) {
  let ing = 0, gas = 0, ivaRep = 0, ivaSop = 0;
  for (const e of list) {
    const base = Number(e.amount);
    if (e.kind === 'ingreso') { ing += base; if (e.iva) ivaRep += base * 0.21; }
    else { gas += base; if (e.iva) ivaSop += base * 0.21; }
  }
  return { ing, gas, net: ing - gas, ivaRep, ivaSop, m303: ivaRep - ivaSop, m130: Math.max(0, (ing - gas) * 0.20) };
}

function vDinero() {
  const { ic, esc } = ctx;
  const nowQ = quarterOf(todayKey()), nowY = yearOf(todayKey()), nowM = monthKeyOf(todayKey());
  /* Los movimientos con categoría (note) son gasto personal: quedan apuntados
     en la lista pero no cuentan en el Neto del trimestre ni en la estimación
     de Hacienda (petición del usuario, 27-nov-2026: no declara esos gastos).
     Los gastos de autónomo se apuntan sin categoría y sí cuentan. */
  const qList = entries.filter(e => quarterOf(e.day) === nowQ && yearOf(e.day) === nowY && !e.note);
  const mList = entries.filter(e => monthKeyOf(e.day) === nowM);
  const q = sums(qList), m = sums(mList);
  const QN = ['', '1T', '2T', '3T', '4T'][nowQ];

  /* 4.4.11 (1-dic, el usuario 19:32, audio): los pagos individuales dentro de una
     categoría son "subpagos" — barras finas y compactas, sangradas bajo su
     categoría, con tipo pequeña. No ocupan como las tarjetas de categoría.
     Aplica a las categorías de Pagos variables y a los pagos de Fijos. */
  const rowMov = (e, inner) => inner ? `
    <div class="rise" style="display:flex;align-items:center;gap:9px;padding:5px 10px;margin:0 0 4px ${inner}px;background:var(--surface);border:1px solid var(--line);border-radius:10px">
      <span class="mz-dot" style="width:7px;height:7px;background:${e.kind === 'ingreso' ? 'var(--ok)' : 'var(--danger)'}"></span>
      <div class="grow" style="font-size:13px;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap"><b style="font-weight:600">${e.kind === 'ingreso' ? '+' : '−'}${fmtE(Number(e.amount))}</b> <span class="mut">${esc(e.concept)}</span></div>
      <span class="mut" style="font-size:11.5px;flex:none">${new Date(e.day + 'T00:00:00').toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })}</span>
      <button class="icon-btn" data-fin-del="${e.id}" title="Borrar" style="width:24px;height:24px;padding:0;flex:none">${ic('trash', 13)}</button>
    </div>` : `
    <div class="card task rise">
      <span class="mz-dot" style="background:${e.kind === 'ingreso' ? 'var(--ok)' : 'var(--danger)'}"></span>
      <div class="grow txt"><b>${e.kind === 'ingreso' ? '+' : '−'}${fmtE(Number(e.amount))}</b> <span class="mut">${esc(e.concept)}</span>
      <div class="mut small">${new Date(e.day + 'T00:00:00').toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })}${e.note ? ' · ' + esc(e.note) : ''}</div></div>
      <button class="icon-btn" data-fin-del="${e.id}" title="Borrar">${ic('trash', 16)}</button>
    </div>`;

  /* Movimientos en dos carpetas (petición del usuario, 1-dic-2026, audio 17:05):
     "Fijos" por un lado y "Pagos variables" por otro, con las categorías (Café,
     Peajes, Super...) dentro de variables. Los movimientos sin categoría van
     sueltos debajo, como siempre. */
  const groups = [];
  const gIdx = {};
  const singles = [];
  for (const e of entries) {
    if (e.note) {
      if (gIdx[e.note] === undefined) { gIdx[e.note] = groups.length; groups.push({ name: e.note, items: [] }); }
      groups[gIdx[e.note]].items.push(e);
    } else singles.push(e);
  }
  const netOf = items => items.reduce((s, e) => s + (e.kind === 'ingreso' ? Number(e.amount) : -Number(e.amount)), 0);
  const groupRow = (g, indent) => {
    const net = netOf(g.items);
    const open = !!ui.openGroups[g.name];
    return `<div class="card task rise clickable" data-fin-group="${esc(g.name)}"${indent ? ` style="margin-left:${indent}px"` : ''}>
      <span class="mz-dot" style="background:${net >= 0 ? 'var(--ok)' : 'var(--danger)'}"></span>
      <div class="grow txt"><b>${net >= 0 ? '+' : '−'}${fmtE(Math.abs(net))}</b> <span class="mut">${esc(g.name)}</span>
      <div class="mut small">${g.items.length} pago${g.items.length > 1 ? 's' : ''}</div></div>
      <span class="icon-btn" style="transform:rotate(${open ? 90 : 0}deg);transition:transform .2s">${ic('chev', 16)}</span>
    </div>
    ${open ? g.items.map(e => rowMov(e, (indent || 0) + 18)).join('') : ''}`;
  };
  /* 4.4.8 (1-dic, el usuario 19:12): las dos carpetas principales de Movimientos,
     como 2 widgets estilo Inicio (semitransparentes): el NOMBRE es el titular
     grande y el importe con el nº de pagos queda debajo, secundario. Cada una
     con su color (Fijos azul, Pagos variables naranja), con tinte y borde al
     tono. Las categorías de dentro siguen con el formato fila. */
  const folderCard = (titulo, net, sub, color, dataAttr, open) => `
    <div class="tile rise clickable" ${dataAttr} style="position:relative;margin-bottom:10px;cursor:pointer;border:1px solid ${color}44;background:linear-gradient(160deg, ${color}24, transparent 60%), var(--surface)">
      <div class="big" style="color:${color};font-size:24px;margin-top:0">${titulo}</div>
      <div class="mut small" style="margin-top:4px">${net > 0 ? '+' : net < 0 ? '−' : ''}${fmtE(Math.abs(net))} · ${sub}</div>
      <span class="tile-go" style="transform:rotate(${open ? 90 : 0}deg);transition:transform .2s">${ic('chev', 14)}</span>
    </div>`;
  /* 4.4.9 (1-dic, el usuario 19:17/19:18): Pagos variables va MES A MES — el widget
     enseña el mes elegido (por defecto el actual, aunque sea 0,00 €) y debajo
     hay chips para abrir meses anteriores. La media mensual es la media de
     gasto de los meses YA CERRADOS con pagos variables (ahora solo noviembre
     2026 = 172,45 €). Todo sigue siendo registro personal: no alimenta el
     Neto 4T ni los modelos 130/303. */
  const MES_NOMBRES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  const mesNombre = k => { const [y, m] = k.split('-').map(Number); return MES_NOMBRES[m - 1] + (y === Number(nowM.slice(0, 4)) ? '' : ' ' + y); };
  const varMes = ui.varMes || nowM;
  const varMeses = [...new Set(entries.filter(esVariable).map(e => monthKeyOf(e.day)))].sort().reverse();
  if (!varMeses.includes(nowM)) varMeses.unshift(nowM);
  const varEntriesMes = entries.filter(e => esVariable(e) && monthKeyOf(e.day) === varMes);
  const varGroupsMes = [];
  const vgIdx = {};
  for (const e of varEntriesMes) {
    if (vgIdx[e.note] === undefined) { vgIdx[e.note] = varGroupsMes.length; varGroupsMes.push({ name: e.note, items: [] }); }
    varGroupsMes[vgIdx[e.note]].items.push(e);
  }
  const cerrados = {};
  for (const e of entries) {
    const k = monthKeyOf(e.day);
    if (k < nowM && esVariable(e) && e.kind !== 'ingreso') cerrados[k] = (cerrados[k] || 0) + Number(e.amount);
  }
  const cerradosTot = Object.values(cerrados);
  const mediaMensual = cerradosTot.length ? cerradosTot.reduce((a, b) => a + b, 0) / cerradosTot.length : 0;
  const gFijos = groups.find(g => g.name === 'Fijos');
  let list = '';
  if (gFijos) {
    const openF = !!ui.openGroups[gFijos.name];
    list += folderCard('Fijos', netOf(gFijos.items), `${gFijos.items.length} pago${gFijos.items.length > 1 ? 's' : ''}`, '#7aa2ff', `data-fin-group="${esc(gFijos.name)}"`, openF)
      + (openF ? gFijos.items.map(e => rowMov(e, 18)).join('') : '');
  }
  {
    const netV = netOf(varEntriesMes);
    const openV = !!ui.openVar;
    list += folderCard('Pagos variables', netV, `${mesNombre(varMes)} · ${varEntriesMes.length} pago${varEntriesMes.length !== 1 ? 's' : ''} · ${varGroupsMes.length} categoría${varGroupsMes.length !== 1 ? 's' : ''}`, '#fdba74', 'data-fin-var="1"', openV)
      + (openV ? varGroupsMes.map(g => groupRow(g, 18)).join('') : '')
      + `<div class="chips rise" style="animation-delay:.18s;margin:2px 2px 10px">${varMeses.map(k => `<div class="chip ${k === varMes ? 'on' : ''}" data-fin-mes="${k}">${mesNombre(k)}</div>`).join('')}</div>`
      + (mediaMensual > 0 ? `<div class="mut small rise" style="animation-delay:.19s;margin:0 4px 10px">Media mensual de pagos variables (meses cerrados): <b>${fmtE(mediaMensual)}</b></div>` : '');
  }
  list += singles.slice(0, ui.showAll ? singles.length : 10).map(e => rowMov(e)).join('');

  /* Gasto variable del mes: total de los grupos que no son Fijos, para saber
     cuánto gasta al mes por encima de los fijos (petición del usuario, 27-nov-2026). */
  const varMonth = entries.filter(e => monthKeyOf(e.day) === nowM && e.kind !== 'ingreso' && e.note && e.note !== 'Fijos').reduce((s, e) => s + Number(e.amount), 0);

  /* Cuentas personales y pagos: registro personal, fuera del Neto 4T y del 130. */
  const nowMpagos = monthKeyOf(todayKey());
  const fijosMes = entries.filter(e => monthKeyOf(e.day) === nowMpagos && e.kind !== 'ingreso' && e.note === 'Fijos');
  const fijosTot = fijosMes.reduce((s, e) => s + Number(e.amount), 0);
  const gastoMesCuenta = id => pagos.filter(p => p.cuenta === id && monthKeyOf(p.fecha || String(p.created_at).slice(0, 10)) === nowMpagos).reduce((s, p) => s + Number(p.importe), 0);

  const cuentaCard = c => {
    const saldo = saldoCuenta(c), gasto = gastoMesCuenta(c.id);
    const ajOn = !!ui.ajOpen[c.id], pgOn = !!ui.pagoOpen[c.id];
    return `<div class="card rise" style="animation-delay:.05s">
      <div class="row"><b class="grow" style="font-size:17px">${esc(c.nombre)}</b><b style="font-size:22px;${saldo < 0 ? 'color:var(--danger)' : ''}" data-count="${Math.round(saldo)}" data-count-suffix=" €">${fmtE(saldo)}</b></div>
      <div class="mut small">Gastado este mes: ${fmtE(gasto)}${c.desde ? ' · saldo ajustado el ' + new Date(c.desde).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' }) : ''}</div>
      <div class="row cm-btns" style="margin-top:10px">
        <button class="btn" data-din-pago="${esc(c.id)}">${ic('plus', 15, 2)} Anotar pago</button>
        <button class="btn ghost" data-din-aj="${esc(c.id)}">Ajustar saldo</button>
      </div>
      ${ajOn ? `<div class="row" style="margin-top:8px"><input class="grow" type="number" inputmode="decimal" step="0.01" id="din-aj-val-${esc(c.id)}" placeholder="Saldo real ahora (€)"><button class="btn primary" data-din-aj-save="${esc(c.id)}">Guardar</button></div>` : ''}
      ${pgOn ? `<div style="margin-top:8px">
        <div class="row"><input class="grow" type="number" inputmode="decimal" min="0" step="0.01" id="din-pg-imp-${esc(c.id)}" placeholder="Importe (€)"><input class="grow" id="din-pg-com-${esc(c.id)}" placeholder="Comercio" style="max-width:150px"></div>
        <button class="btn primary block" style="margin-top:8px" data-din-pg-save="${esc(c.id)}">Guardar pago</button>
        <div class="mut small" id="din-pg-msg-${esc(c.id)}" style="margin-top:6px"></div></div>` : ''}
    </div>`;
  };

  const cuentasHTML = (cuentas && cuentas.length)
    ? cuentas.map(cuentaCard).join('')
    : `<div class="card rise" style="animation-delay:.05s">
        <b>Sin cuentas todavía</b>
        <div class="mut small" style="margin:4px 0 8px">Crea tus cuentas (Banco A, Banco B, efectivo...) y ajusta el saldo de cada una. Solo se guardan en tu Supabase.</div>
        ${ui.addCuenta ? `<div class="row"><input class="grow" id="din-nc-nom" placeholder="Nombre (Banco A, Banco B, Efectivo...)"><input id="din-nc-sal" type="number" inputmode="decimal" step="0.01" placeholder="Saldo (€)" style="max-width:120px"></div>
        <button class="btn primary block" style="margin-top:8px" id="din-nc-save">Crear cuenta</button>` : `<button class="btn primary block" id="din-add">Añadir cuenta</button>`}
      </div>`;

  const avisoTablas = (!dineroTablaOk || !pushTablaOk) ? `<div class="notice rise" style="animation-delay:.06s">Falta un paso de configuración en Supabase (las tablas de cuentas y pagos). En cuanto se creen, los pagos con Apple Pay y los saldos funcionan solos; el resto de SEI no se ve afectado.</div>` : '';

  const pagosHTML = pagos.length ? `<div class="sec rise" style="animation-delay:.15s"><h2>Pagos registrados</h2></div>
    ${pagos.slice(0, 15).map(p => `<div class="card task rise">
      <span class="mz-dot" style="background:var(--danger)"></span>
      <div class="grow txt"><b>−${fmtE(Number(p.importe))}</b> <span class="mut">${esc(p.comercio)}</span>
      <div class="mut small">${esc(cuentaNombre(p.cuenta))} · ${new Date(p.created_at).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })}${p.origen === 'applepay' ? ' · Apple Pay' : ''}</div></div>
      <button class="icon-btn" data-din-del="${p.id}" title="Borrar">${ic('trash', 16)}</button>
    </div>`).join('')}` : '';

  /* 4.4.1: Dinero es un apartado de Economía; la cabecera y el selector de
     apartados (Facturas / Ahorro / Dinero) llegan en ctx.topHtml desde app.js. */
  /* 4.4.6 (1-dic, el usuario 18:53): "quita esto de momento solo pa movimientos" —
     se oculta el bloque Mis cuentas (saldos Banco A/Banco B/Efectivo). Reversible:
     poner MOSTRAR_CUENTAS = true. Los datos, el atajo de Apple Pay (dinero_push)
     y las cuentas siguen funcionando igual; solo cambia lo que se ve. */
  const MOSTRAR_CUENTAS = false;
  /* 4.4.6 (1-dic, el usuario 18:55, "quitalo"): también se oculta el bloque Autónomo
     (Neto 4T, Ahorro este mes, Estimación Hacienda). Reversible: MOSTRAR_AUTONOMO = true.
     Los cálculos siguen igual; solo cambia lo que se ve. */
  const MOSTRAR_AUTONOMO = false;
  /* 4.4.12 (1-dic, el usuario 19:38): el bloque "Objetivo de ahorro mensual" se
     oculta de Dinero. El dato (sala_settings.savings_goal) no se borra y el
     resumen de Ahorro lo sigue usando. Reversible: MOSTRAR_OBJETIVO = true. */
  const MOSTRAR_OBJETIVO = false;
  const objetivoBloque = MOSTRAR_OBJETIVO ? `
  <div class="card rise" style="animation-delay:.13s">
    <div class="row"><b class="grow" style="font-size:14px">Objetivo de ahorro mensual</b></div>
    <div class="row" style="margin-top:8px">
      <input id="fin-goal" class="grow" type="number" inputmode="decimal" min="0" step="10" placeholder="Ej.: 510" value="${goal ?? ''}">
      <button class="btn" id="fin-goal-save">Guardar</button>
    </div>
  </div>` : '';
  const autonomoBloque = MOSTRAR_AUTONOMO ? `
  <div class="sec rise" style="animation-delay:.16s"><h2>Autónomo</h2></div>

  <div class="tiles rise" style="animation-delay:.17s">
    <div class="tile"><div class="lab">${ic('plus', 13)} Neto ${QN} ${nowY}</div>
      <div class="big">${fmtE(q.net)}</div>
      <div class="mut small">${fmtE(q.ing)} ingresos · ${fmtE(q.gas)} gastos</div></div>
    <div class="tile"><div class="lab">${ic('target', 13)} Ahorro este mes</div>
      <div class="big">${fmtE(m.net)}</div>
      <div class="mut small">${goal ? `objetivo ${fmtE(goal)} · ${m.net >= goal ? '¡conseguido! 🎉' : 'a ' + fmtE(goal - m.net) + ' de tu meta'}` : 'sin objetivo'}</div></div>
  </div>

  <div class="card rise" style="animation-delay:.07s">
    <div class="row"><b class="grow">Estimación Hacienda ${QN}</b><span class="pill acc">orientativa</span></div>
    <div class="mz-minis" style="margin-top:10px">
      <div class="mz-mini"><span>Modelo 130 (20% IRPF)</span><b>${fmtE(q.m130)}</b></div>
      <div class="mz-mini"><span>Modelo 303 (IVA)</span><b>${fmtE(q.m303)}</b></div>
      <div class="mz-mini"><span>Total aprox.</span><b>${fmtE(q.m130 + q.m303)}</b></div>
    </div>
    <div class="mut small" style="margin-top:8px">Sin contar retenciones, pagos fraccionados de otros trimestres ni la minoración de 100 €. Tu gestoría tiene la última palabra.</div>
  </div>` : '';
  const cuentasBloque = MOSTRAR_CUENTAS ? `
  <div class="sec rise" style="animation-delay:.04s"><h2>Mis cuentas</h2>${(cuentas && cuentas.length) ? `<button class="link" id="din-add">Añadir cuenta</button>` : ''}</div>
  <div class="mut small rise" style="animation-delay:.045s;margin:0 2px 4px">Registro personal: no cuenta en el Neto del trimestre ni en los modelos 130/303.</div>
  ${avisoTablas}
  ${cuentasHTML}
  ${(cuentas && cuentas.length && ui.addCuenta) ? `<div class="card rise"><div class="row"><input class="grow" id="din-nc-nom" placeholder="Nombre (Banco A, Banco B, Efectivo...)"><input id="din-nc-sal" type="number" inputmode="decimal" step="0.01" placeholder="Saldo (€)" style="max-width:120px"></div>
    <button class="btn primary block" style="margin-top:8px" id="din-nc-save">Crear cuenta</button></div>` : ''}` : '';

  /* 4.4.7 (1-dic, el usuario 19:02): "pon primero los movimientos" — la sección
     Movimientos (Fijos / Pagos variables / sueltos) va ahora la primera,
     por encima de Apuntar movimiento y del Objetivo de ahorro. */
  /* 4.4.9 (el usuario 19:19): lo apuntado entra en una categoría EXISTENTE de Pagos
     variables; se sugiere una por el concepto (café → Café; si no encaja, Otros)
     y se puede cambiar. Sin IVA en el formulario: registro personal. */
  const cats = catsExistentes();
  if (!cats.includes(ui.cat)) ui.cat = 'Otros';

  return `
  ${ctx.topHtml || ''}

  ${cuentasBloque}

  <div class="sec rise" style="animation-delay:.1s"><h2>Movimientos</h2>${singles.length > 10 ? `<button class="link" id="fin-more">${ui.showAll ? 'Ver menos' : 'Ver todos'}</button>` : ''}</div>
  ${varMonth > 0 ? `<div class="card rise" style="animation-delay:.11s"><div class="row"><div class="grow"><b>Gasto variable del mes</b><div class="mut small">todo lo que va por encima de tus fijos</div></div><b style="font-size:18px">−${fmtE(varMonth)}</b></div></div>` : ''}
  ${list || `<div class="empty">${ic('target', 26)}<div>Sin movimientos todavía. Apunta el primero abajo.</div></div>`}

  ${fijosMes.length ? `<div class="card rise" style="animation-delay:.08s"><div class="row"><div class="grow"><b>Pagos fijos del mes</b><div class="mut small">${fijosMes.length} pago${fijosMes.length > 1 ? 's' : ''} (se apuntan desde Economía)</div></div><b style="font-size:18px">−${fmtE(fijosTot)}</b></div></div>` : ''}
  ${pagosHTML}

  ${autonomoBloque}

  <div class="sec rise" style="animation-delay:.13s"><h2>Apuntar movimiento</h2></div>
  <div class="add-box rise" style="animation-delay:.11s">
    <input id="fin-concept" placeholder="Concepto: bolos, Motocrossity, gasolina...">
    <div class="row" style="margin-top:8px">
      <input id="fin-amount" class="grow" type="number" inputmode="decimal" min="0" step="0.01" placeholder="Importe (€)">
      <input id="fin-day" type="date" value="${todayKey()}" style="max-width:150px">
    </div>
    <div class="mut small" style="margin:8px 2px 4px">Categoría (Pagos variables):</div>
    <div class="chips" id="fin-cat">
      ${cats.map(c => `<div class="chip ${ui.cat === c ? 'on' : ''}" data-fin-cat="${esc(c)}">${esc(c)}</div>`).join('')}
    </div>
    <button class="btn primary block" id="fin-save" style="margin-top:10px">${ic('plus', 16, 2.2)} Guardar</button>
    <div class="mut small" id="fin-msg" style="margin-top:8px"></div>
  </div>

  ${objetivoBloque}
`;
}

function bindDinero() {
  const { sb, app } = ctx;
  const q = s => app.querySelector(s);
  const qa = s => [...app.querySelectorAll(s)];
  const rerender = () => {
    const m = ctx.app.querySelector('main');
    const y = m ? m.scrollTop : 0;
    ctx.app.innerHTML = ctx.shell(vDinero());
    ctx.bindNav(); bindDinero();
    const m2 = ctx.app.querySelector('main');
    if (m2) m2.scrollTop = y;
    ctx.app.querySelectorAll('.rise').forEach(e => { e.style.animation = 'none'; });
  };

  qa('[data-fin-group]').forEach(b => b.onclick = () => { const n = b.dataset.finGroup; ui.openGroups[n] = !ui.openGroups[n]; rerender(); });
  qa('[data-fin-var]').forEach(b => b.onclick = () => { ui.openVar = !ui.openVar; rerender(); });
  qa('[data-fin-cat]').forEach(c => c.onclick = () => { ui.cat = c.dataset.finCat; ui.catTouched = true; qa('[data-fin-cat]').forEach(x => x.classList.toggle('on', x === c)); });
  const fc = q('#fin-concept');
  if (fc) fc.oninput = () => { if (ui.catTouched) return; const sug = sugerirCat(fc.value, catsExistentes(), ui.cat); if (sug !== ui.cat) { ui.cat = sug; qa('[data-fin-cat]').forEach(x => x.classList.toggle('on', x.dataset.finCat === sug)); } };
  qa('[data-fin-mes]').forEach(c => c.onclick = () => { ui.varMes = c.dataset.finMes; rerender(); });
  const more = q('#fin-more');
  if (more) more.onclick = () => { ui.showAll = !ui.showAll; rerender(); };

  qa('[data-fin-del]').forEach(b => b.onclick = async () => {
    if (!confirm('¿Borrar este movimiento?')) return;
    await sb.from('fin_entries').delete().eq('id', b.dataset.finDel);
    entries = entries.filter(x => x.id !== b.dataset.finDel);
    rerender();
  });

  q('#fin-save').onclick = async () => {
    const msg = q('#fin-msg');
    const concept = q('#fin-concept').value.trim();
    const amount = parseFloat(q('#fin-amount').value.replace(',', '.'));
    if (!concept) { msg.textContent = 'Pon el concepto.'; return; }
    if (!(amount > 0)) { msg.textContent = 'Pon el importe.'; return; }
    const row = { day: q('#fin-day').value || todayKey(), kind: 'gasto', concept, amount, iva: false, note: ui.cat };
    const btn = q('#fin-save');
    btn.disabled = true; msg.textContent = 'Guardando...';
    const { data, error } = await sb.from('fin_entries').insert(row).select().single();
    btn.disabled = false;
    if (error || !data) { msg.textContent = 'No se pudo guardar. Inténtalo de nuevo.'; return; }
    entries.unshift(data);
    ui.catTouched = false;
    rerender();
  };

  /* Cuentas y pagos personales (4.4). */
  const addBtn = q('#din-add');
  if (addBtn) addBtn.onclick = () => { ui.addCuenta = true; rerender(); };
  const ncSave = q('#din-nc-save');
  if (ncSave) ncSave.onclick = async () => {
    const nom = (q('#din-nc-nom').value || '').trim();
    const sal = parseFloat((q('#din-nc-sal').value || '').replace(',', '.')) || 0;
    if (!nom) return;
    const slug = 'c-' + (normTxt(nom).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || Date.now());
    cuentas = (cuentas || []).concat([{ id: slug, nombre: nom, saldo_base: sal, desde: new Date().toISOString() }]);
    ui.addCuenta = false;
    await saveCuentas();
    rerender();
  };
  qa('[data-din-aj]').forEach(b => b.onclick = () => { ui.ajOpen[b.dataset.dinAj] = !ui.ajOpen[b.dataset.dinAj]; rerender(); });
  qa('[data-din-aj-save]').forEach(b => b.onclick = async () => {
    const id = b.dataset.dinAjSave;
    const v = parseFloat((q('#din-aj-val-' + id).value || '').replace(',', '.'));
    if (isNaN(v)) return;
    const c = (cuentas || []).find(x => x.id === id);
    if (!c) return;
    c.saldo_base = v; c.desde = new Date().toISOString();
    ui.ajOpen[id] = false;
    await saveCuentas();
    rerender();
  });
  qa('[data-din-pago]').forEach(b => b.onclick = () => { ui.pagoOpen[b.dataset.dinPago] = !ui.pagoOpen[b.dataset.dinPago]; rerender(); });
  qa('[data-din-pg-save]').forEach(b => b.onclick = async () => {
    const id = b.dataset.dinPgSave;
    const msg = q('#din-pg-msg-' + id);
    const imp = parseFloat((q('#din-pg-imp-' + id).value || '').replace(',', '.'));
    const com = (q('#din-pg-com-' + id).value || '').trim();
    if (!(imp > 0)) { msg.textContent = 'Pon el importe.'; return; }
    if (!com) { msg.textContent = 'Pon el comercio.'; return; }
    b.disabled = true; msg.textContent = 'Guardando...';
    const { data, error } = await sb.from('dinero_pagos').insert({ fecha: todayKey(), importe: imp, comercio: com.slice(0, 80), cuenta: id, origen: 'manual' }).select().single();
    b.disabled = false;
    if (error || !data) { dineroTablaOk = false; rerender(); return; }
    pagos.unshift(data);
    ui.pagoOpen[id] = false;
    rerender();
  });
  qa('[data-din-del]').forEach(b => b.onclick = async () => {
    if (!confirm('¿Borrar este pago?')) return;
    await sb.from('dinero_pagos').delete().eq('id', b.dataset.dinDel);
    pagos = pagos.filter(x => x.id !== b.dataset.dinDel);
    rerender();
  });

  const goalSaveBtn = q('#fin-goal-save');
  if (goalSaveBtn) goalSaveBtn.onclick = async () => {
    const v = parseFloat(q('#fin-goal').value.replace(',', '.'));
    if (!(v >= 0)) return;
    await sb.from('sala_settings').upsert({ key: 'savings_goal', value: String(v) });
    goal = v;
    rerender();
  };
}

export async function openDinero(c) {
  ctx = c;
  ctx.app.innerHTML = ctx.shell(`<div class="mut center" style="padding:60px 0">Cargando dinero...</div>`);
  ctx.bindNav();
  await Promise.all([loadDinero(), loadCuentas(), loadPagos()]);
  try { await dineroPushConsolidar(); } catch (e) {}
  ctx.app.innerHTML = ctx.shell(vDinero());
  ctx.bindNav();
  bindDinero();
}
