/* Ahorro: la mitad nueva de Economia (peticion del usuario, 26-nov-2026), inspirada
   en la app de un amigo: flujo del mes (de donde viene y a donde va), proyeccion de
   los proximos 12 meses y proyeccion del ahorro.
   Las cifras viven SOLO en Supabase (sala_settings, clave 'economia_cfg', RLS solo
   propietario); nunca en el repo. Sin cifra guardada, el apartado solo muestra el
   formulario para empezar. */

const fmtE = v => new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(v);
const fmtK = v => v >= 1000 ? (v / 1000).toLocaleString('es-ES', { maximumFractionDigits: 1 }) + 'k' : String(Math.round(v));
const MESES_CORTO = ['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'];
const CFG_KEY = 'economia_cfg';
const todayKey = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const monthKeyOf = d => d.slice(0, 7);

let ctx = null;
let cfg = null;
let entries = []; /* movimientos personales (fin_entries), visibles aqui porque Dinero esta oculto */
let ui = { edit: false, nuevos: [], gSel: 0, openGroups: {}, showAll: false, openFijo: false, openVar: false };
/* Copia de trabajo de los gastos mientras el editor está abierto: los cambios
   solo pasan a cfg (y a Supabase) al pulsar Guardar. */
let editGastos = null;
/* IVA e IRPF de SU configuración de facturas: con ellos se calculan bruto y neto
   al escribir el teórico (petición del usuario, 26-nov-2026). */
let rates = { iva: 21, irpf: 7 };

/* Estilos del editor emergente (petición del usuario, 26-nov-2026): al dar a Editar,
   el formulario abre encima de la pantalla, no al final de la página. */
function ensureStyle() {
  if (document.getElementById('ah-style')) return;
  const s = document.createElement('style');
  s.id = 'ah-style';
  s.textContent = '.ah-modal{position:fixed;inset:0;background:rgba(6,10,24,.74);backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px);z-index:300;display:flex;align-items:flex-end;justify-content:center;padding:0 10px calc(92px + env(safe-area-inset-bottom,0px))}'
    + '.ah-sheet{width:100%;max-width:560px;max-height:100%;overflow:auto;margin:0;border-radius:20px;padding:14px 16px}'
    + '.ah-sheet .ah-hint{font-size:12px;line-height:1.4;color:var(--mut);margin:4px 0 8px}'
    + '.ah-sheet .ah-fl{font-size:11px;font-weight:600;color:var(--mut);margin:0 0 3px}'
    + '.ah-sheet .ah-trio>div{min-width:0;margin-right:6px!important}'
    + '.ah-sheet .ah-trio>div:last-child{margin-right:0!important}'
    + '.ah-sheet input{padding:7px 8px;font-size:14px;min-width:0}'
    + '.ah-sheet .ah-row{margin-bottom:6px!important}'
    + '.ah-sheet .btn.primary.block{margin-top:4px}'
    + '.ah-sheet select{padding:7px 8px;font-size:14px;min-width:0;margin-bottom:0}'
    + '@media(min-width:700px){.ah-modal{align-items:center;padding:16px}.ah-sheet{max-height:calc(100vh - 32px)}}'
    /* Look con brillo estilo la captura de referencia de el usuario (27-nov-2026): anillo de %, barras
       con degradado cian-morado, filas con iconos redondos y tarjetas con resplandor. */
    + '.ah-glow{border-color:rgba(139,92,246,.4)!important;box-shadow:0 0 26px rgba(124,58,237,.22)}'
    + '.ah-sec-ic{width:26px;height:26px;border-radius:9px;display:inline-flex;align-items:center;justify-content:center;background:linear-gradient(135deg,#7c3aed,#22d3ee);box-shadow:0 0 14px rgba(124,58,237,.55);color:#fff;flex:none}'
    + '.ah-ic{width:28px;height:28px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;flex:none}'
    + '.ah-icfijo{background:rgba(248,113,113,.15);border:1px solid rgba(248,113,113,.5);color:#f87171;box-shadow:0 0 10px rgba(248,113,113,.3)}'
    + '.ah-icvar{background:rgba(251,191,36,.13);border:1px solid rgba(251,191,36,.45);color:#fbbf24;box-shadow:0 0 10px rgba(251,191,36,.3)}'
    + '.ah-pm{width:24px;height:24px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;font-weight:800;font-size:15px;flex:none;line-height:1}'
    + '.ah-pm.gas{background:rgba(248,113,113,.14);border:1px solid rgba(248,113,113,.45);color:#f87171}'
    + '.ah-pm.ing{background:rgba(52,211,153,.13);border:1px solid rgba(52,211,153,.45);color:#34d399}'
    + '.ah-big{text-shadow:0 0 22px rgba(34,211,238,.45)}'
    + '.ah-bar-grad i{background:linear-gradient(90deg,#22d3ee,#a855f7)!important;box-shadow:0 0 10px rgba(34,211,238,.5)}';
  document.head.appendChild(s);
}

function gastoTotal(c) { return c.gastos.reduce((a, g) => a + g.importe, 0) + c.ahorro; }
function balanceMes(c) { return c.neto - gastoTotal(c); }

async function loadAhorro() {
  const [s, f, fe] = await Promise.all([
    ctx.sb.from('sala_settings').select('value').eq('key', CFG_KEY).maybeSingle(),
    ctx.sb.from('facturas_config').select('payload').eq('id', true).maybeSingle(),
    ctx.sb.from('fin_entries').select('*').order('day', { ascending: false }).order('created_at', { ascending: false }),
  ]);
  entries = fe.data || [];
  if (f.data && f.data.payload) {
    rates = { iva: Number(f.data.payload.iva_pct) || 0, irpf: Number(f.data.payload.irpf_pct) || 0 };
  }
  const data = s.data;
  if (data && data.value) {
    try {
      const c = JSON.parse(data.value);
      cfg = {
        bruto: Number(c.bruto) || 0,
        teorico: Number(c.teorico) || 0,
        neto: Number(c.neto) || 0,
        ahorro: Number(c.ahorro) || 0,
        gastos: Array.isArray(c.gastos) ? c.gastos.map(g => ({ nombre: String(g.nombre || ''), importe: Number(g.importe) || 0 })).filter(g => g.nombre && g.importe > 0) : [],
      };
    } catch (_) { cfg = null; }
  } else cfg = null;
}

async function saveCfg(c) {
  const { error } = await ctx.sb.from('sala_settings').upsert({ key: CFG_KEY, value: JSON.stringify(c) }, { onConflict: 'key' });
  if (!error) cfg = c;
  return !error;
}

/* Anillo de porcentaje con degradado y brillo (estilo de la captura del usuario, 27-nov-2026). */
function ringSVG(pct) {
  const p = Math.max(0, Math.min(100, pct));
  const r = 44, c = 2 * Math.PI * r;
  const off = c * (1 - p / 100);
  return `<svg width="104" height="104" viewBox="0 0 110 110" style="flex:none">
    <defs><linearGradient id="ahrg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#22d3ee"/><stop offset="1" stop-color="#a855f7"/></linearGradient></defs>
    <circle cx="55" cy="55" r="${r}" stroke="rgba(255,255,255,.08)" stroke-width="10" fill="none"/>
    <circle cx="55" cy="55" r="${r}" stroke="url(#ahrg)" stroke-width="10" fill="none" stroke-linecap="round" stroke-dasharray="${c.toFixed(1)}" stroke-dashoffset="${off.toFixed(1)}" transform="rotate(-90 55 55)" style="filter:drop-shadow(0 0 6px rgba(168,85,247,.65))"/>
    <text x="55" y="61" text-anchor="middle" fill="#fff" font-size="22" font-weight="800">${p}%</text>
  </svg>`;
}

/* Barras acumuladas de los proximos 12 meses (balance del mes x n), estilo de un amigo.
   Con color 'grad', degradado cian->morado barra a barra (captura del usuario, 27-nov-2026). */
function projSVG(bal, color) {
  const grad = color === 'grad';
  color = grad ? "var(--acc)" : (color || "var(--acc)");
  const lerp = (a, b, t) => Math.round(a + (b - a) * t);
  const gradFill = i => { const t = i / 11; return `rgb(${lerp(34,168,t)},${lerp(211,85,t)},${lerp(238,247,t)})`; };
  const now = new Date();
  const meses = [...Array(12)].map((_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() + i + 1, 1);
    return { lab: MESES_CORTO[d.getMonth()], v: bal * (i + 1) };
  });
  const max = Math.max(1, ...meses.map(m => m.v));
  /* En el móvil la gráfica usa un lienzo más estrecho para que, al ocupar todo el
     ancho, las barras y los números se vean grandes (petición del usuario, 26-nov-2026). */
  const mob = window.innerWidth < 700;
  const W = mob ? 400 : 640, H = mob ? 210 : 190, bw = mob ? 22 : 34, gap = (W - 12 * bw) / 13;
  const fLab = mob ? 14 : 13, fVal = mob ? 11 : 12;
  const bars = meses.map((m, i) => {
    const h = Math.max(6, m.v / max * (H - 42));
    const x = gap + i * (bw + gap), y = H - 22 - h;
    return `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${bw}" height="${h.toFixed(1)}" rx="7" fill="${grad ? gradFill(i) : color}"/>
      <text x="${(x + bw / 2).toFixed(1)}" y="${H - 6}" text-anchor="middle" fill="var(--mut)" font-size="${fLab}">${m.lab}</text>
      <text x="${(x + bw / 2).toFixed(1)}" y="${(y - 6).toFixed(1)}" text-anchor="middle" fill="var(--txt)" font-size="${fVal}" font-weight="700">${fmtK(m.v)}</text>`;
  }).join('');
  return `<svg viewBox="0 0 ${W} ${H}" class="mz-chart">${bars}</svg>`;
}

function vAhorro() {
  const { ic, esc } = ctx;
  if (!cfg) {
    return `
    <div class="card rise" style="animation-delay:.05s">
      <b>Tus números de ahorro</b>
      <div class="mut small" style="margin-top:6px">Aún no hay cifras guardadas. Ponlas una vez y se guardan solo en tu base privada.</div>
      <button class="btn primary block mt" id="ah-new">${ic('plus', 16, 2.2)} Poner mis números</button>
    </div>
    ${ui.edit ? vEdit() : ''}`;
  }

  const gt = gastoTotal(cfg);
  const bal = balanceMes(cfg);
  const pctLibre = cfg.neto > 0 ? Math.max(0, Math.min(100, Math.round(bal / cfg.neto * 100))) : 0;

  /* Movimientos del mes en dos desplegables (peticion del usuario, 27-nov-2026, audio 19:54):
     "Gasto fijo" con su total y los pagos fijos dentro, y "Gasto variable" con su total,
     las categorias dentro y cada categoria con sus pagos. Sustituye a la tarjeta de gasto
     variable. Los movimientos sin categoria (autonomo) van sueltos debajo. */
  const rowMov = (e, indent) => `
    <div class="card task rise"${indent ? ` style="margin-left:${indent}px"` : ''}>
      <span class="ah-pm ${e.kind === 'ingreso' ? 'ing' : 'gas'}">${e.kind === 'ingreso' ? '+' : '−'}</span>
      <div class="grow txt"><b>${e.kind === 'ingreso' ? '+' : '−'}${fmtE(Number(e.amount))}</b> <span class="mut">${esc(e.concept)}</span>
      <div class="mut small">${new Date(e.day + 'T00:00:00').toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })}${e.iva ? ' · IVA 21%' : ' · sin IVA'}${!indent && e.note ? ' · ' + esc(e.note) : ''}</div></div>
      <button class="icon-btn" data-ah-fin-del="${e.id}" title="Borrar">${ic('trash', 16)}</button>
    </div>`;
  /* Fijo y variable con aspecto distinto (petición del usuario, 27-nov-2026): fijo = icono rojo de
     recibo, variable = icono ámbar de moneda; las categorías llevan el círculo de menos. */
  const headRow = (key, name, net, n, open, indent, mes) => {
    const icono = key === 'fijo' ? `<span class="ah-ic ah-icfijo">${ic('receipt', 15, 2)}</span>`
      : key === 'var' ? `<span class="ah-ic ah-icvar">${ic('coin', 15, 2)}</span>`
      : `<span class="ah-pm ${net >= 0 ? 'ing' : 'gas'}">${net >= 0 ? '+' : '−'}</span>`;
    return `<div class="card task rise clickable${!indent ? ' ah-glow' : ''}" data-ah-fin-tog="${esc(key)}"${indent ? ` style="margin-left:${indent}px"` : ''}>
      ${icono}
      <div class="grow txt"><b>${net >= 0 ? '+' : '−'}${fmtE(Math.abs(net))}</b> <span class="mut">${esc(name)}</span>
      <div class="mut small">${n} pago${n === 1 ? '' : 's'}${mes ? ' · este mes' : ''}</div></div>
      <span class="icon-btn" style="transform:rotate(${open ? 90 : 0}deg);transition:transform .2s">${ic('chev', 16)}</span>
    </div>`;
  };
  const nowM = monthKeyOf(todayKey());
  const mEntries = entries.filter(e => monthKeyOf(e.day) === nowM);
  const netOf = list => list.reduce((s, e) => s + (e.kind === 'ingreso' ? Number(e.amount) : -Number(e.amount)), 0);
  const fijos = mEntries.filter(e => e.note === 'Fijos');
  const varEntries = mEntries.filter(e => e.note && e.note !== 'Fijos');
  const singles = entries.filter(e => !e.note);
  const cats = [];
  const cIdx = {};
  for (const e of varEntries) {
    if (cIdx[e.note] === undefined) { cIdx[e.note] = cats.length; cats.push({ name: e.note, items: [] }); }
    cats[cIdx[e.note]].items.push(e);
  }
  let listMov = '';
  if (fijos.length) {
    listMov += headRow('fijo', 'Gasto fijo', netOf(fijos), fijos.length, !!ui.openFijo, 0, true);
    if (ui.openFijo) listMov += fijos.map(e => rowMov(e, 18)).join('');
  }
  if (varEntries.length) {
    listMov += headRow('var', 'Gasto variable', netOf(varEntries), varEntries.length, !!ui.openVar, 0, true);
    if (ui.openVar) listMov += cats.map(c =>
      headRow('cat:' + c.name, c.name, netOf(c.items), c.items.length, !!ui.openGroups[c.name], 18, false)
      + (ui.openGroups[c.name] ? c.items.map(e => rowMov(e, 36)).join('') : '')
    ).join('');
  }
  listMov += singles.slice(0, ui.showAll ? singles.length : 10).map(e => rowMov(e)).join('');

  return `
  <div class="card rise ah-glow" style="animation-delay:.05s">
    <div class="row"><div class="grow"><b style="font-size:15px">Tu mes</b>
      <div class="mut small">${cfg.bruto ? `De ${fmtE(cfg.bruto)} brutos te quedan ${fmtE(cfg.neto)} netos` : `Ingreso neto ${fmtE(cfg.neto)}`}</div></div>
      <button class="btn ghost" id="ah-edit">${ic('settings', 15, 2)} Editar</button></div>
    <div class="row" style="margin-top:10px;align-items:center">
      <div class="grow"><div class="big ah-big" style="font-size:30px">${fmtE(bal)}</div><div class="mut small">libres cada mes</div>
      <div class="bar ah-bar-grad" style="margin-top:8px;max-width:180px"><i style="width:${pctLibre}%"></i></div></div>
      ${ringSVG(pctLibre)}</div>
    <div class="mut small" style="margin-top:6px">Es lo que te queda después de los ${fmtE(gt)} de gasto fijo (ahorro incluido).</div>
  </div>

  <div class="sec rise" style="animation-delay:.06s"><h2><span class="ah-sec-ic">${ic('euro', 14, 2)}</span>De dónde viene y a dónde va</h2></div>
  <div class="card rise" style="animation-delay:.07s">
    <div class="row" style="padding:7px 0;border-bottom:1px solid var(--line)"><div class="grow"><b>Ingreso neto</b></div><b style="color:var(--ok,#42d692)">+${fmtE(cfg.neto)}</b></div>
    ${cfg.gastos.map(g => `<div class="row" style="padding:7px 0;border-bottom:1px solid var(--line)"><div class="grow mut">${esc(g.nombre)}</div><span>-${fmtE(g.importe)}</span></div>`).join('')}
    ${cfg.ahorro ? `<div class="row" style="padding:7px 0;border-bottom:1px solid var(--line)"><div class="grow mut">Ahorro extra</div><span>-${fmtE(cfg.ahorro)}</span></div>` : ''}
    <div class="row" style="padding:7px 0"><div class="grow"><b>Balance del mes</b></div><b>${fmtE(bal)}</b></div>
  </div>

  <div class="sec rise" style="animation-delay:.08s"><h2><span class="ah-sec-ic">${ic('target', 14, 2)}</span>Los próximos 12 meses</h2></div>
  <div class="card rise" style="animation-delay:.09s">
    <div class="mut small" style="margin-bottom:8px">Si cada mes queda igual, el balance se acumula así: ${fmtE(bal * 12)} en un año y ${fmtE(bal * 60)} en cinco.</div>
    ${projSVG(bal, 'grad')}
  </div>

  <div class="sec rise" style="animation-delay:.1s"><h2><span class="ah-sec-ic">${ic('coin', 14, 2)}</span>Tu ahorro</h2></div>
  <div class="card rise" style="animation-delay:.11s">
    <div class="row"><div class="grow"><b>${fmtE(cfg.ahorro)} al mes</b><div class="mut small">se apartan antes de gastar</div></div></div>
    <div class="row" style="margin-top:8px"><div class="grow mut small">En un año</div><b>${fmtE(cfg.ahorro * 12)}</b></div>
    <div class="row" style="margin-top:4px"><div class="grow mut small">En cinco años</div><b>${fmtE(cfg.ahorro * 60)}</b></div>
    <div class="mut small" style="margin-top:8px">Sin contar el balance libre de cada mes, que va por su lado.</div>
    ${cfg.ahorro > 0 ? `<div class="mut small" style="margin:12px 0 8px">Mes a mes, tu ahorro se va sumando así:</div>${projSVG(cfg.ahorro, '#a855f7')}` : ''}
  </div>

  <div class="sec rise" style="animation-delay:.12s"><h2><span class="ah-sec-ic">${ic('receipt', 14, 2)}</span>Movimientos</h2>${singles.length > 10 ? `<button class="link" id="ah-fin-more">${ui.showAll ? 'Ver menos' : 'Ver todos'}</button>` : ''}</div>
  ${listMov || `<div class="mut small rise" style="animation-delay:.14s;margin:0 2px">Aún no hay movimientos apuntados este mes.</div>`}
  ${ui.edit ? vEdit() : ''}`;
}

function vEdit() {
  const { ic, esc } = ctx;
  const c = cfg || { bruto: 0, teorico: 0, neto: 0, ahorro: 0, gastos: [] };
  const gl = editGastos || c.gastos;
  if (ui.gSel >= gl.length) ui.gSel = Math.max(0, gl.length - 1);
  return `
  <div class="ah-modal" id="ah-modal">
  <div class="card ah-sheet">
    <div class="row"><b class="grow" style="font-size:16px">Tus cifras</b><button class="btn ghost" id="ah-close" type="button">${ic('x', 15, 2)} Cerrar</button></div>
    <div class="mut small" style="margin:4px 0 6px">Se guardan solo en tu base privada; nunca en el código de la app.</div>
    <div class="ah-hint">Tus ingresos del mes (€). Escribe uno y calculo los otros dos con tu IVA (${rates.iva} %) y tu IRPF (${rates.irpf} %) de Facturas.</div>
    <div class="row ah-trio">
      <div class="grow"><div class="ah-fl">Bruto</div><input id="ah-bruto" type="number" inputmode="decimal" min="0" step="0.01" value="${c.bruto || ''}" placeholder="1254"></div>
      <div class="grow"><div class="ah-fl">Teórico</div><input id="ah-teorico" type="number" inputmode="decimal" min="0" step="0.01" value="${c.teorico || ''}" placeholder="1100"></div>
      <div class="grow"><div class="ah-fl">Neto</div><input id="ah-neto" type="number" inputmode="decimal" min="0" step="0.01" value="${c.neto || ''}" placeholder="1023"></div>
    </div>
    <div class="ah-fl" style="margin-top:4px">Ahorro que apartas cada mes (€)</div>
    <input id="ah-ahorro" type="number" inputmode="decimal" min="0" step="0.01" value="${c.ahorro || ''}" placeholder="100">
    <div class="ah-fl" style="margin-top:4px">Gastos fijos del mes</div>
    ${gl.length ? `<div class="row ah-row" style="margin-bottom:6px">
      <select id="ahg-sel" class="grow" style="margin-right:8px">${gl.map((g, i) => `<option value="${i}"${i === ui.gSel ? ' selected' : ''}>${esc(g.nombre)}</option>`).join('')}</select>
      <input id="ahg-price" type="number" inputmode="decimal" min="0" step="0.01" value="${gl[ui.gSel] ? gl[ui.gSel].importe : ''}" placeholder="€" style="max-width:110px;margin-right:8px">
      <button class="btn ghost" id="ahg-del" type="button">${ic('trash', 15, 2)}</button>
    </div>` : '<div class="mut small" style="margin-bottom:6px">Aún no hay gastos fijos; añade el primero abajo.</div>'}
    <div class="row ah-row" style="margin-bottom:6px">
      <input id="ahg-new-n" class="grow" placeholder="Nuevo gasto (ej. Coche)" style="margin-right:8px">
      <input id="ahg-new-i" type="number" inputmode="decimal" min="0" step="0.01" placeholder="€" style="max-width:110px;margin-right:8px">
      <button class="btn ghost" id="ahg-add" type="button">${ic('plus', 15, 2)}</button>
    </div>
    <button class="btn primary block" id="ah-save">${ic('check', 16, 2.2)} Guardar cifras</button>
    <div class="mut small" id="ah-msg" style="margin-top:6px"></div>
  </div>
  </div>`;
}

function collectCfg() {
  const q = s => ctx.app.querySelector(s);
  const num = id => parseFloat((q(id).value || '').replace(',', '.')) || 0;
  syncGasto();
  const gastos = (editGastos || []).filter(g => g.nombre && g.importe > 0);
  return { bruto: num('#ah-bruto'), teorico: num('#ah-teorico'), neto: num('#ah-neto'), ahorro: num('#ah-ahorro'), gastos };
}

/* Pasa el precio visible al gasto elegido en el desplegable. */
function syncGasto() {
  const p = ctx.app.querySelector('#ahg-price');
  if (p && editGastos && editGastos[ui.gSel]) {
    editGastos[ui.gSel].importe = parseFloat((p.value || '').replace(',', '.')) || 0;
  }
}

function bindAhorro() {
  const q = s => ctx.app.querySelector(s);
  const rerender = () => {
    const m = ctx.app.querySelector('main');
    const y = m ? m.scrollTop : 0;
    ctx.app.innerHTML = ctx.shell((ctx.topHtml || '') + vAhorro());
    ctx.bindNav(); bindAhorro();
    const m2 = ctx.app.querySelector('main');
    if (m2) m2.scrollTop = y;
    ctx.app.querySelectorAll('.rise').forEach(e => { e.style.animation = 'none'; });
  };

  /* Movimientos: desplegar fijo/variable/categorias, ver todos los sueltos y borrar. */
  ctx.app.querySelectorAll('[data-ah-fin-tog]').forEach(b => b.onclick = () => {
    const k = b.dataset.ahFinTog;
    if (k === 'fijo') ui.openFijo = !ui.openFijo;
    else if (k === 'var') ui.openVar = !ui.openVar;
    else if (k.startsWith('cat:')) { const n = k.slice(4); ui.openGroups[n] = !ui.openGroups[n]; }
    rerender();
  });
  ctx.app.querySelectorAll('[data-ah-fin-del]').forEach(b => b.onclick = async () => {
    if (!confirm('¿Borrar este movimiento?')) return;
    await ctx.sb.from('fin_entries').delete().eq('id', b.dataset.ahFinDel);
    entries = entries.filter(x => x.id !== b.dataset.ahFinDel);
    rerender();
  });
  const moreMov = q('#ah-fin-more');
  if (moreMov) moreMov.onclick = () => { ui.showAll = !ui.showAll; rerender(); };

  const openEdit = () => {
    ui.edit = true;
    ui.gSel = 0;
    editGastos = (cfg ? cfg.gastos : []).map(g => ({ nombre: g.nombre, importe: g.importe }));
    rerender();
  };
  const closeEdit = () => { ui.edit = false; editGastos = null; rerender(); };
  const nw = q('#ah-new');
  if (nw) nw.onclick = openEdit;
  const ed = q('#ah-edit');
  if (ed) ed.onclick = openEdit;
  const cls = q('#ah-close');
  if (cls) cls.onclick = closeEdit;
  const mdl = q('#ah-modal');
  if (mdl) mdl.addEventListener('click', e => { if (e.target === mdl) closeEdit(); });

  /* Autocalculo bruto/teorico/neto: bruto = teorico x (1 + IVA - IRPF),
     neto = teorico x (1 - IRPF), con los tipos de su facturacion. */
  const kB = 1 + rates.iva / 100 - rates.irpf / 100;
  const kN = 1 - rates.irpf / 100;
  const setVal = (id, v) => { const t = q(id); if (t) t.value = String(Math.round(v * 100) / 100); };
  const auto = (src, fns) => { const el = q(src); if (el) el.oninput = () => {
    const v = parseFloat((el.value || '').replace(',', '.'));
    if (!(v > 0)) return;
    fns.forEach(([tid, f]) => setVal(tid, f(v)));
  }; };
  auto('#ah-teorico', [['#ah-bruto', t => t * kB], ['#ah-neto', t => t * kN]]);
  auto('#ah-bruto', [['#ah-teorico', b => b / kB], ['#ah-neto', b => b / kB * kN]]);
  auto('#ah-neto', [['#ah-teorico', n => n / kN], ['#ah-bruto', n => n / kN * kB]]);

  /* Desplegable de gastos (petición del usuario, 26-nov-2026): una sola fila con
     el nombre y su precio; al elegir otro nombre se muestra su precio. */
  const sel = q('#ahg-sel');
  if (sel) sel.onchange = () => {
    syncGasto();
    ui.gSel = Number(sel.value) || 0;
    const p = q('#ahg-price');
    if (p && editGastos[ui.gSel]) p.value = String(editGastos[ui.gSel].importe);
  };

  const add = q('#ahg-add');
  if (add) add.onclick = () => {
    const n = q('#ahg-new-n').value.trim();
    const i = parseFloat((q('#ahg-new-i').value || '').replace(',', '.')) || 0;
    if (!n || !(i > 0)) return;
    syncGasto();
    editGastos.push({ nombre: n, importe: i });
    ui.gSel = editGastos.length - 1;
    rerender();
  };
  const del = q('#ahg-del');
  if (del) del.onclick = () => {
    editGastos.splice(ui.gSel, 1);
    ui.gSel = Math.max(0, ui.gSel - 1);
    rerender();
  };

  const sv = q('#ah-save');
  if (sv) sv.onclick = async () => {
    sv.disabled = true; q('#ah-msg').textContent = 'Guardando...';
    const ok = await saveCfg(collectCfg());
    sv.disabled = false;
    if (!ok) { q('#ah-msg').textContent = 'No se pudo guardar. Inténtalo de nuevo.'; return; }
    ui.edit = false;
    editGastos = null;
    rerender();
  };
}

export async function openAhorro(c) {
  ctx = c;
  ensureStyle();
  ctx.app.innerHTML = ctx.shell(`<div class="mut center" style="padding:60px 0">Cargando ahorro...</div>`);
  ctx.bindNav();
  await loadAhorro();
  ctx.app.innerHTML = ctx.shell((ctx.topHtml || '') + vAhorro());
  ctx.bindNav();
  bindAhorro();
}
