/* Facturas: la factura mensual de autónomo, lista para subir a Infoautónomos.
   Módulo cargado bajo demanda desde app.js (openFacturas).
   Datos fiscales (NIF, domicilios, IBAN) solo en Supabase (facturas_config y facturas,
   RLS solo propietario); nunca en el repo. */

const MESES = ['ENERO','FEBRERO','MARZO','ABRIL','MAYO','JUNIO','JULIO','AGOSTO','SEPTIEMBRE','OCTUBRE','NOVIEMBRE','DICIEMBRE'];
const fmtN = v => new Intl.NumberFormat('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(v);

let ctx = null;
let cfg = null;
let facturas = [];

/* Día de emisión: el configurado (25), o el hábil anterior si cae en fin de semana. */
function fechaEmision(y, m0, dia) {
  const d = new Date(y, m0, dia);
  while (d.getDay() === 0 || d.getDay() === 6) d.setDate(d.getDate() - 1);
  return d;
}
const fmtFecha = d => String(d.getDate()).padStart(2,'0') + '/' + String(d.getMonth()+1).padStart(2,'0') + '/' + d.getFullYear();
const mesKey = d => d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0');

function propuesta() {
  const now = new Date();
  let y = now.getFullYear(), m = now.getMonth();
  if (facturas.some(f => f.mes === mesKey(now))) { m += 1; if (m > 11) { m = 0; y += 1; } }
  const f = fechaEmision(y, m, cfg.dia_emision || 25);
  const n = cfg.siguiente_numero || 1;
  const base = Number(cfg.precio) || 0;
  const iva = Math.round(base * (Number(cfg.iva_pct) || 0)) / 100;
  const irpf = Math.round(base * (Number(cfg.irpf_pct) || 0)) / 100;
  return {
    numero: f.getFullYear() + '/' + String(n).padStart(6,'0'), n,
    mes: mesKey(f), mesNombre: MESES[f.getMonth()], fecha: f,
    base, iva, irpf, total: base + iva - irpf,
  };
}

/* PDF con el formato de sus facturas (FactuSOL): coordenadas medidas de la 2026/000013. */
async function buildPdf(inv, draft) {
  const { jsPDF } = await import('https://cdn.jsdelivr.net/npm/jspdf@2.5.2/+esm');
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const F = 'helvetica';
  const fecha = fmtFecha(inv.fecha);

  if (draft) {
    doc.setFont(F, 'bold'); doc.setFontSize(70); doc.setTextColor(225);
    doc.text('BORRADOR', 297.6, 430, { align: 'center', angle: 45 });
    doc.setTextColor(0);
  }

  doc.setFont(F, 'normal'); doc.setFontSize(8);
  doc.text('No Veri*Factu', 545, 12, { align: 'right' });

  doc.setFont(F, 'bold'); doc.setFontSize(16);
  doc.text('FACTURA', 335, 62, { align: 'center' });

  doc.setFontSize(9);
  doc.setFont(F, 'bold');   doc.text(String(cfg.emisor_nombre), 50, 122);
  doc.setFont(F, 'normal'); doc.text('NIF: ' + String(cfg.emisor_nif), 50, 132);
  (cfg.emisor_dir || []).forEach((l, i) => doc.text(String(l), 50, 141 + i * 9));

  doc.text('Número Factura:', 50, 176);  doc.text(inv.numero, 150, 176);
  doc.text('Fecha Operación:', 50, 191); doc.text(fecha, 150, 191);
  doc.text('Fecha emisión:', 50, 206); doc.text(fecha, 150, 206); /* etiqueta exacta que pide Infoautonomos (24-nov-2026) */
  doc.text('N.I.F. Cliente:', 50, 221);  doc.text(String(cfg.cliente_nif), 150, 221);

  doc.setFont(F, 'bold'); doc.text(String(cfg.cliente_nombre), 310, 167);
  doc.setFont(F, 'normal');
  (cfg.cliente_dir || []).forEach((l, i) => doc.text(String(l), 310, 191 + i * 10));

  /* Tabla de líneas */
  const cols = [50, 310, 380, 440, 500, 545];
  doc.rect(50, 242, 495, 36);
  doc.line(50, 260, 545, 260);
  for (let i = 1; i < cols.length - 1; i++) doc.line(cols[i], 242, cols[i], 278);
  doc.setFont(F, 'bold');
  ['Descripción','Cantidad','Precio','%Dto.','Importe'].forEach((t, i) =>
    doc.text(t, (cols[i] + cols[i+1]) / 2, 256, { align: 'center' }));
  doc.setFont(F, 'normal');
  doc.text(cfg.concepto + ': ' + inv.mesNombre, 55, 274);
  doc.text('1,00', 375, 274, { align: 'right' });
  doc.text(fmtN(inv.base), 435, 274, { align: 'right' });
  doc.text(fmtN(inv.base), 540, 274, { align: 'right' });

  /* Totales */
  doc.rect(220, 612, 325, 54);
  doc.line(220, 630, 545, 630);
  doc.line(220, 648, 470, 648); // Preserve merged total cell; do not strike through amount.
  [300, 350, 400, 470].forEach(x => doc.line(x, 612, x, 666));
  doc.setFont(F, 'bold');
  ['Base','%','Tipo','Cuota'].forEach((t, i) =>
    doc.text(t, ([220,300,350,400][i] + [300,350,400,470][i]) / 2, 625, { align: 'center' }));
  doc.text('Total Factura', 507.5, 625, { align: 'center' });
  doc.setFont(F, 'normal');
  doc.text(fmtN(inv.base), 295, 644, { align: 'right' });
  doc.text(fmtN(cfg.iva_pct) + '%', 345, 644, { align: 'right' });
  doc.text('I.V.A.', 375, 644, { align: 'center' });
  doc.text(fmtN(inv.iva), 445, 644, { align: 'right' });
  doc.text(fmtN(inv.base), 295, 662, { align: 'right' });
  doc.text(fmtN(cfg.irpf_pct) + '%', 345, 662, { align: 'right' });
  doc.text('I.R.P.F.', 375, 662, { align: 'center' });
  doc.text(fmtN(inv.irpf), 445, 662, { align: 'right' });
  doc.setFont(F, 'bold');
  doc.text(fmtN(inv.total) + ' €', 507.5, 653, { align: 'center' });

  /* Forma de pago */
  doc.rect(180, 672, 365, 36);
  doc.line(180, 690, 545, 690);
  [230, 335, 505].forEach(x => doc.line(x, 672, x, 708));
  doc.setFont(F, 'bold');
  doc.text('Fecha', 185, 686); doc.text('Forma de Pago', 235, 686);
  doc.text('Cuenta Bancaria', 340, 686); doc.text('Importe', 540, 686, { align: 'right' });
  doc.setFont(F, 'normal'); doc.setFontSize(7);
  doc.text(fecha, 185, 704);
  doc.text(String(cfg.forma_pago), 235, 704);
  doc.text(String(cfg.iban), 340, 704);
  if (cfg.bic) {
    const wIban = doc.getTextWidth(String(cfg.iban));
    doc.setFontSize(5);
    doc.text(String(cfg.bic), 344 + wIban, 704);
    doc.setFontSize(7);
  }
  doc.text(fmtN(inv.total), 544, 704, { align: 'right' });
  doc.setFontSize(9);

  doc.setFontSize(8);
  doc.text('Pag. 1 de 1', 575, 828, { align: 'right' });
  return doc;
}

const nombreArchivo = inv => 'Previo Infoautonomos - Factura ' + inv.numero.replace('/', '_') + '.pdf';

async function loadFact() {
  const [c, f] = await Promise.all([
    ctx.sb.from('facturas_config').select('payload').eq('id', true).maybeSingle(),
    ctx.sb.from('facturas').select('*').order('created_at', { ascending: false }),
  ]);
  cfg = c.data ? c.data.payload : null;
  facturas = f.data || [];
  /* Aviso del dia de emision (SEI 3.2): si toca emitir la factura del mes, notifica una vez. */
  try {
    const now = new Date();
    const fEm = cfg && fechaEmision(now.getFullYear(), now.getMonth(), cfg.dia_emision || 25);
    if (cfg && !facturas.some(x => x.mes === mesKey(now)) && now >= fEm && ctx.notify) {
      await ctx.notify('factura-mes', 'SEI · Facturas', `Toca emitir la factura de ${MESES[now.getMonth()]}. El borrador te espera en Facturas.`);
    }
  } catch(_) {}
}

function vFacturas() {
  const { ic, esc } = ctx;
  if (!cfg) return `<div class="empty" style="margin-top:40px">${ic('sparkle',26)}<div>No se encontraron los datos de facturación.</div></div>`;
  const p = propuesta();
  const now = new Date();
  const fEm = fechaEmision(now.getFullYear(), now.getMonth(), cfg.dia_emision || 25);
  const sinEmitir = !facturas.some(f => f.mes === mesKey(now));
  const tocaHoy = sinEmitir && now >= fEm;
  const manana = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  const avisoManana = sinEmitir && !tocaHoy && manana.getFullYear() === fEm.getFullYear() && manana.getMonth() === fEm.getMonth() && manana.getDate() === fEm.getDate();

  return `
  ${tocaHoy ? `<div class="card rise" style="animation-delay:.02s;border-color:var(--acc)"><b>Toca emitir la factura de ${MESES[now.getMonth()]}</b><div class="mut small" style="margin-top:4px">Recordatorio del día ${cfg.dia_emision || 25} de cada mes (si cae en finde, se fecha el hábil anterior).</div></div>` : ''}
  ${avisoManana ? `<div class="card rise" style="animation-delay:.02s;border-color:var(--acc)"><b>Mañana toca emitir la factura de ${MESES[fEm.getMonth()]}</b><div class="mut small" style="margin-top:4px">El borrador ya está listo: descárgalo hoy y mañana solo tendrás que generarla y subirla a Infoautónomos.</div><button class="btn ghost block mt" id="fac-draft">${ic('download',16,2.2)} Descargar borrador (PDF)</button></div>` : ''}
  <div class="sec rise" style="animation-delay:.04s"><h2>Próxima factura</h2></div>
  <div class="card rise" style="animation-delay:.05s">
    <div class="row"><b class="grow" style="font-size:15px">${p.numero} · ${p.mesNombre}</b><span class="pill acc">${fmtN(p.total)} €</span></div>
    <div class="mut small" style="margin-top:6px">${esc(cfg.concepto)}: ${p.mesNombre} · Expedición ${fmtFecha(p.fecha)}</div>
    <div class="mut small">Base ${fmtN(p.base)} · IVA ${fmtN(cfg.iva_pct)}% (${fmtN(p.iva)}) · IRPF ${fmtN(cfg.irpf_pct)}% (-${fmtN(p.irpf)})</div>
    <button class="btn primary block mt" id="fac-gen">${ic('download',16,2.2)} Generar PDF y registrar</button>
    <div class="mut small" id="fac-msg" style="margin-top:6px"></div>
  </div>
  ${facturas.length ? `<div class="sec rise" style="animation-delay:.06s"><h2>Emitidas</h2></div>
  <div class="card rise" style="animation-delay:.07s">
    ${facturas.map(f => `<div class="row" style="padding:7px 0;border-bottom:1px solid var(--line)">
      <div class="grow"><b>${esc(f.numero)}</b> <span class="mut small">· ${esc(f.payload.mesNombre || '')} · ${esc(f.fecha)}</span></div>
      <span class="mut small" style="margin-right:8px">${fmtN(f.payload.total)} €</span>
      <button class="btn ghost" data-fac-dl="${esc(f.numero)}">${ic('download',15,2)} PDF</button>
    </div>`).join('')}
  </div>` : ''}
  <div class="sec rise" style="animation-delay:.08s"><h2>Datos de facturación</h2></div>
  <div class="card rise" style="animation-delay:.09s">
    <div class="mut small" style="margin-bottom:8px">Se guardan solo en tu base privada. El número de la próxima factura y el día de emisión se cambian aquí.</div>
    <label class="mut small">Tu nombre (emisor)</label><input id="fc-emisor_nombre" value="${esc(cfg.emisor_nombre)}">
    <label class="mut small">Tu NIF</label><input id="fc-emisor_nif" value="${esc(cfg.emisor_nif)}">
    <label class="mut small">Tu dirección (una línea por fila)</label><textarea id="fc-emisor_dir" style="min-height:64px">${esc((cfg.emisor_dir||[]).join('\n'))}</textarea>
    <label class="mut small">Cliente</label><input id="fc-cliente_nombre" value="${esc(cfg.cliente_nombre)}">
    <label class="mut small">NIF cliente</label><input id="fc-cliente_nif" value="${esc(cfg.cliente_nif)}">
    <label class="mut small">Dirección cliente (una línea por fila)</label><textarea id="fc-cliente_dir" style="min-height:80px">${esc((cfg.cliente_dir||[]).join('\n'))}</textarea>
    <div class="row">
      <input id="fc-iban" class="grow" value="${esc(cfg.iban)}" placeholder="IBAN" style="margin-right:8px">
      <input id="fc-bic" value="${esc(cfg.bic || '')}" placeholder="BIC" style="max-width:130px">
    </div>
    <div class="row">
      <input id="fc-concepto" class="grow" value="${esc(cfg.concepto)}" placeholder="Concepto" style="margin-right:8px">
      <input id="fc-precio" type="number" inputmode="decimal" min="0" step="0.01" value="${cfg.precio}" placeholder="Base €" style="max-width:110px">
    </div>
    <div class="row">
      <input id="fc-iva" type="number" inputmode="decimal" min="0" step="1" value="${cfg.iva_pct}" placeholder="IVA %" style="max-width:90px;margin-right:8px">
      <input id="fc-irpf" type="number" inputmode="decimal" min="0" step="1" value="${cfg.irpf_pct}" placeholder="IRPF %" style="max-width:90px;margin-right:8px">
      <input id="fc-dia" type="number" inputmode="numeric" min="1" max="28" value="${cfg.dia_emision}" placeholder="Día" style="max-width:80px;margin-right:8px">
      <input id="fc-num" type="number" inputmode="numeric" min="1" value="${cfg.siguiente_numero}" placeholder="Nº sig." style="max-width:90px">
    </div>
    <button class="btn primary block" id="fc-save">${ic('check',16,2.2)} Guardar datos</button>
    <div class="mut small" id="fc-msg" style="margin-top:6px"></div>
  </div>`;
}

function bindFacturas() {
  const q = s => ctx.app.querySelector(s);
  const { sb } = ctx;
  const rerender = () => { ctx.app.innerHTML = ctx.shell((ctx.topHtml || '') + vFacturas()); ctx.bindNav(); bindFacturas(); };

  const dr = q('#fac-draft');
  if (dr) dr.onclick = async () => {
    dr.disabled = true;
    const p = propuesta();
    const doc = await buildPdf(p, true);
    doc.save(nombreArchivo(p).replace(/\.pdf$/, ' BORRADOR.pdf'));
    dr.disabled = false;
  };

  const g = q('#fac-gen');
  if (g) g.onclick = async () => {
    if (!navigator.onLine) { q('#fac-msg').textContent = 'Necesitas conexión para registrar la factura.'; return; }
    g.disabled = true; q('#fac-msg').textContent = 'Generando...';
    const p = propuesta();
    const row = { numero: p.numero, mes: p.mes, fecha: fmtFecha(p.fecha).split('/').reverse().join('-'),
      payload: { mesNombre: p.mesNombre, fecha: fmtFecha(p.fecha), base: p.base, iva: p.iva, irpf: p.irpf, total: p.total } };
    const { error } = await sb.from('facturas').insert(row);
    if (error) { g.disabled = false; q('#fac-msg').textContent = 'No se pudo registrar (¿número duplicado?). No se ha descargado nada.'; return; }
    const newCfg = { ...cfg, siguiente_numero: p.n + 1 };
    await sb.from('facturas_config').upsert({ id: true, payload: newCfg });
    cfg = newCfg;
    const doc = await buildPdf(p, false);
    doc.save(nombreArchivo(p));
    facturas.unshift({ ...row, payload: row.payload });
    rerender();
  };

  ctx.app.querySelectorAll('[data-fac-dl]').forEach(b => b.onclick = async () => {
    const f = facturas.find(x => x.numero === b.dataset.facDl);
    if (!f) return;
    const inv = { numero: f.numero, mesNombre: f.payload.mesNombre,
      fecha: new Date(f.fecha + 'T00:00:00'), base: f.payload.base, iva: f.payload.iva, irpf: f.payload.irpf, total: f.payload.total };
    const doc = await buildPdf(inv, false);
    doc.save(nombreArchivo(inv));
  });

  const sv = q('#fc-save');
  if (sv) sv.onclick = async () => {
    const val = id => q(id).value.trim();
    const newCfg = {
      ...cfg,
      emisor_nombre: val('#fc-emisor_nombre'), emisor_nif: val('#fc-emisor_nif'),
      emisor_dir: val('#fc-emisor_dir').split('\n').map(s => s.trim()).filter(Boolean),
      cliente_nombre: val('#fc-cliente_nombre'), cliente_nif: val('#fc-cliente_nif'),
      cliente_dir: val('#fc-cliente_dir').split('\n').map(s => s.trim()).filter(Boolean),
      iban: val('#fc-iban'), bic: val('#fc-bic'), concepto: val('#fc-concepto'),
      precio: parseFloat(val('#fc-precio').replace(',', '.')) || 0,
      iva_pct: parseFloat(val('#fc-iva').replace(',', '.')) || 0,
      irpf_pct: parseFloat(val('#fc-irpf').replace(',', '.')) || 0,
      dia_emision: Math.min(28, Math.max(1, parseInt(val('#fc-dia'), 10) || 25)),
      siguiente_numero: Math.max(1, parseInt(val('#fc-num'), 10) || 1),
    };
    sv.disabled = true;
    const { error } = await sb.from('facturas_config').upsert({ id: true, payload: newCfg });
    sv.disabled = false;
    if (error) { q('#fc-msg').textContent = 'No se pudo guardar. Inténtalo de nuevo.'; return; }
    cfg = newCfg;
    rerender();
  };
}

export async function openFacturas(c) {
  ctx = c;
  ctx.app.innerHTML = ctx.shell(`<div class="mut center" style="padding:60px 0">Cargando facturas...</div>`);
  ctx.bindNav();
  await loadFact();
  ctx.app.innerHTML = ctx.shell((ctx.topHtml || '') + vFacturas());
  ctx.bindNav();
  bindFacturas();
}

/* Export solo para verificación visual del PDF (pruebas). */
export function __testSetCfg(c) { cfg = c; }
export { buildPdf };
