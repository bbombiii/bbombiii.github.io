/* ---------- Deporte: registro de cinta y actividad ---------- */
/* Módulo cargado bajo demanda desde app.js (openDeporte). */

const todayKey = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const addDays = (key, n) => { const d = new Date(key + 'T00:00:00'); d.setDate(d.getDate() + n); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const fmtKm = v => new Intl.NumberFormat('es-ES', { maximumFractionDigits: 1 }).format(v);

let ctx = null;
let sessions = [];
let hoySalud = null;
let semanaSalud = {};
let perfil = null; // salud_perfil: peso/altura para estimar kcal (privado, solo en Supabase)
let flexHoy = 0; // flexiones de hoy
let sentHoy = 0; // sentadillas de hoy
let abdHoy = 0;  // series de abdominales de hoy
/* 4.4.29: tope por ejercicio y kcal por repeticion (estimacion con el peso del perfil, tu peso => ~0,36 flexion, ~0,33 sentadilla, ~3 por serie de 20 abdominales). */
const EJ_MAX = { flex: 40, sent: 40, abd: 2 };
const ejKcal = () => { const kg = perfil && perfil.peso_kg ? Number(perfil.peso_kg) : 70; return flexHoy * 0.0045 * kg + sentHoy * 0.0042 * kg + abdHoy * 20 * 0.0019 * kg; };
let ui = { showAll: false, metric: 'pasos' };
let saludWaitTimer = null;

const fmtInt = v => new Intl.NumberFormat('es-ES').format(v);

async function loadDeporte() {
  const { data } = await ctx.sb.from('sport_sessions').select('*').order('day', { ascending: false }).order('created_at', { ascending: false });
  sessions = data || [];
  /* Resumen diario de Apple Salud (lo escribe la app al abrir el enlace del atajo de iPhone). */
  try {
    const { data: hs } = await ctx.sb.from('sala_settings').select('value').eq('key', 'salud_' + todayKey()).maybeSingle();
    hoySalud = hs && hs.value ? JSON.parse(hs.value) : null;
  } catch(e) { hoySalud = null; }
  /* Resumenes de los ultimos 30 dias (una clave salud_FECHA por dia importado): la grafica de
     pasos usa los ultimos 7 y la racha de entreno mira hasta 30 para no cortarse en una semana. */
  try {
    const keys = [...Array(30)].map((_, i) => 'salud_' + addDays(todayKey(), i - 29));
    const { data: ss } = await ctx.sb.from('sala_settings').select('key,value').in('key', keys);
    semanaSalud = {};
    for (const row of ss || []) { try { semanaSalud[row.key.slice(6)] = JSON.parse(row.value); } catch(e) {} }
  } catch(e) { semanaSalud = {}; }
  /* Perfil (peso/altura) para estimar las kcal de los pasos. Peticion de el usuario (24-nov-2026):
     las kcal del atajo solo cubren el entreno; el total del dia = estimacion de pasos + entreno. */
  try {
    const { data: pf } = await ctx.sb.from('sala_settings').select('value').eq('key', 'salud_perfil').maybeSingle();
    perfil = pf && pf.value ? JSON.parse(pf.value) : null;
  } catch(e) { perfil = null; }
  /* 4.4.28: contador de flexiones del dia (clave flex_FECHA en sala_settings; cada dia empieza en 0). */
  try {
    const { data: fx } = await ctx.sb.from('sala_settings').select('value').eq('key', 'flex_' + todayKey()).maybeSingle();
    const j = fx && fx.value ? JSON.parse(fx.value) : null;
    const lim = (v, m) => Number.isFinite(+v) ? Math.max(0, Math.min(m, +v)) : 0;
    flexHoy = j ? lim(j.n, EJ_MAX.flex) : 0;
    sentHoy = j ? lim(j.s, EJ_MAX.sent) : 0;
    abdHoy = j ? lim(j.a, EJ_MAX.abd) : 0;
  } catch(e) { flexHoy = 0; sentHoy = 0; abdHoy = 0; }
  checkNotifsPasos();
}

/* Avisos de pasos (SEI 3.2, peticion del usuario): al pasar los 10.000, empujoncito si falta
   poco por la tarde, y racha en peligro por la noche. Una vez al dia cada uno. */
async function checkNotifsPasos() {
  try {
    if (!ctx.notify) return;
    const hora = new Date().getHours();
    const pasos = hoySalud && hoySalud.pasos != null ? Number(hoySalud.pasos) : null;
    if (pasos != null && pasos > 10000) {
      await ctx.notify('pasos-10k', 'SEI 🔥', `¡Muy bien! Has pasado los 10.000 pasos de hoy (${fmtInt(pasos)}). Racha +1.`);
      return;
    }
    if (pasos != null && pasos >= 8500 && hora >= 17) {
      await ctx.notify('pasos-cerca', 'SEI · Deporte', `${10000 - pasos === 1 ? 'Te falta 1 paso' : 'Te faltan ' + fmtInt(10000 - pasos) + ' pasos'} para los 10.000 de hoy. ¡Un paseíto y lo tienes!`);
      return;
    }
    if (hora >= 20) {
      let rachaAyer = 0, d = addDays(todayKey(), -1);
      while (true) { const s = semanaSalud[d]; if (s && s.pasos > 10000) { rachaAyer++; d = addDays(d, -1); } else break; }
      if (rachaAyer >= 2 && (pasos == null || pasos < 10000)) {
        await ctx.notify('racha-peligro', 'SEI · Deporte', `Tu racha de ${rachaAyer} día${rachaAyer === 1 ? '' : 's'} está en peligro${pasos != null ? `: ${10000 - pasos === 1 ? 'te falta 1 paso' : 'te faltan ' + fmtInt(10000 - pasos) + ' pasos'} para los 10.000` : ''}.`);
      }
    }
  } catch(_) {}
}

/* kcal quemadas del dia (25-nov-2026, calibracion de el usuario con PitPat): coeficiente propio
   sacado de su captura (9.070 pasos = 6.349 m = 377,8 kcal): 59,505 kcal por km o, si faltan
   los km, 0,041654 kcal por paso. Se aplica a los km/pasos totales de Salud; la cinta ya va
   incluida en ellos, asi que NO se suma nada aparte. Si el perfil no tuviera los coeficientes,
   se usa la estimacion clasica 0,53 kcal x kg x km. Sin datos, la tarjeta no muestra kcal. */
/* kcal de UN día cualquiera con la misma regla calibrada (PitPat) que la tarjeta de hoy. */
function kcalDia(s) {
  if (!s) return null;
  const coefKm = perfil && perfil.kcal_por_km ? Number(perfil.kcal_por_km) : null;
  const coefPas = perfil && perfil.kcal_por_paso ? Number(perfil.kcal_por_paso) : null;
  if (coefKm && s.km != null) return Math.round(coefKm * Number(s.km));
  if (coefPas && s.pasos != null) return Math.round(coefPas * Number(s.pasos));
  const peso = perfil && perfil.peso_kg ? Number(perfil.peso_kg) : null;
  const pasoM = perfil && perfil.altura_cm ? (perfil.altura_cm * 0.415) / 100000 : 0.00075;
  const kmTot = s.km != null ? Number(s.km) : (s.pasos != null ? s.pasos * pasoM : null);
  if (peso && kmTot != null) return Math.round(0.53 * peso * kmTot);
  return null;
}

function kcalQuemadas() {
  const r = kcalBase(), ej = Math.round(ejKcal());
  if (ej <= 0) return r;
  return { kt: (r.kt || 0) + ej, nota: r.nota + ` Incluye ${ej} kcal estimadas de flexiones, sentadillas y abdominales de hoy.` };
}
function kcalBase() {
  if (!hoySalud) return { kt: null, nota: '' };
  const coefKm = perfil && perfil.kcal_por_km ? Number(perfil.kcal_por_km) : null;
  const coefPas = perfil && perfil.kcal_por_paso ? Number(perfil.kcal_por_paso) : null;
  if (coefKm && hoySalud.km != null) {
    return { kt: Math.round(coefKm * Number(hoySalud.km)),
             nota: ' Calibradas con tu PitPat a partir de los km de hoy; la cinta ya va incluida, no se suma aparte.' };
  }
  if (coefPas && hoySalud.pasos != null) {
    return { kt: Math.round(coefPas * Number(hoySalud.pasos)),
             nota: ' Calibradas con tu PitPat a partir de los pasos de hoy; la cinta ya va incluida, no se suma aparte.' };
  }
  const peso = perfil && perfil.peso_kg ? Number(perfil.peso_kg) : null;
  const pasoM = perfil && perfil.altura_cm ? (perfil.altura_cm * 0.415) / 100000 : 0.00075; // zancada ~41,5% de la altura
  const kmTot = hoySalud.km != null ? Number(hoySalud.km) : (hoySalud.pasos != null ? hoySalud.pasos * pasoM : null);
  if (peso && kmTot != null) {
    return { kt: Math.round(0.53 * peso * kmTot),
             nota: ' Estimadas con tu peso a partir de los km de hoy; la cinta ya va incluida en esos km, no se suma aparte.' };
  }
  return { kt: null, nota: '' };
}

function weekStats() {
  const t = todayKey(), from = addDays(t, -6);
  const w = sessions.filter(s => s.day >= from && s.day <= t);
  return {
    n: w.length,
    min: w.reduce((a, s) => a + (s.minutes || 0), 0),
    km: w.reduce((a, s) => a + Number(s.km || 0), 0),
  };
}

function streak() {
  /* Racha de entreno (peticion del usuario, 25-nov-2026): cuenta un dia si sus pasos totales de
     Apple Salud pasan de 10.000. Si hoy aun no llega, la racha cuenta desde ayer:
     el dia en curso no la rompe; si hoy los pasa, sube en el momento. */
  const days = new Set();
  for (const d in semanaSalud) { const s = semanaSalud[d]; if (s && s.pasos > 10000) days.add(d); }
  let d = todayKey();
  if (!days.has(d)) d = addDays(d, -1);
  let n = 0;
  while (days.has(d)) { n++; d = addDays(d, -1); }
  return n;
}

/* Grafica semanal: pasos de cada dia segun Apple Salud (peticion del usuario, 24-nov-2026).
   Solo hay datos en los dias en que se ejecuto el atajo; los demas quedan vacios, sin inventar. */
const fmtPasosK = v => v >= 10000 ? Math.round(v / 1000) + 'k' : (Math.round(v / 100) / 10).toString().replace('.', ',') + 'k';

/* Grafica semanal con desplegable: pasos, km o kcal de cada dia segun Apple Salud
   (peticion del usuario, 26-nov-2026). Solo hay datos en los dias en que se ejecuto
   el atajo; los demas quedan vacios, sin inventar. */
const METRICAS = {
  pasos: { lab: 'Pasos por día', fmt: v => fmtPasosK(v), get: s => s && s.pasos > 0 ? Number(s.pasos) : null, min: 4000 },
  km:    { lab: 'Km por día',    fmt: v => fmtKm(v),    get: s => s && s.km > 0 ? Number(s.km) : null,       min: 3 },
  kcal:  { lab: 'kcal por día',  fmt: v => fmtInt(v),   get: s => { const k = kcalDia(s); return k > 0 ? k : null; }, min: 300 },
};

function barsSVG() {
  const met = METRICAS[ui.metric] || METRICAS.pasos;
  const t = todayKey();
  const days = [...Array(7)].map((_, i) => addDays(t, i - 6));
  const vals = days.map(d => met.get(semanaSalud[d]) || 0);
  const max = Math.max(met.min, ...vals);
  const W = 640, H = 170, bw = 52, gap = (W - 7 * bw) / 8;
  const bars = days.map((d, i) => {
    const v = vals[i];
    const h = Math.max(v ? 8 : 3, v / max * (H - 40));
    const x = gap + i * (bw + gap), y = H - 22 - h;
    const lab = new Date(d + 'T00:00:00').toLocaleDateString('es-ES', { weekday: 'narrow' });
    return `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${bw}" height="${h.toFixed(1)}" rx="8" fill="${v ? 'var(--acc)' : 'var(--surface2)'}"/>
      <text x="${(x + bw / 2).toFixed(1)}" y="${H - 6}" text-anchor="middle" fill="var(--mut)" font-size="15">${lab}</text>
      ${v ? `<text x="${(x + bw / 2).toFixed(1)}" y="${(y - 7).toFixed(1)}" text-anchor="middle" fill="var(--txt)" font-size="14" font-weight="700">${met.fmt(v)}</text>` : ''}`;
  }).join('');
  return `<svg viewBox="0 0 ${W} ${H}" class="mz-chart">${bars}</svg>`;
}

function ejCard(id, nombre, val, paso, delay, unidad) {
  const max = EJ_MAX[id], ic = ctx.ic;
  return `<div class="card rise" style="animation-delay:${delay}" id="dp-${id}">
    <div class="row" style="align-items:center;gap:10px">
      <span class="link-ic">${ic('dumbbell', 17)}</span>
      <b class="grow" style="font-size:16px;white-space:nowrap">${nombre}</b>
      <b style="font-size:24px;white-space:nowrap">${val}<small style="font-size:13px;opacity:.6">/${max}</small></b>
    </div>
    <div class="bar" style="margin-top:12px"><i style="width:${Math.round(val * 100 / max)}%"></i></div>
    <div class="row" style="gap:10px;margin-top:12px">
      <button class="btn" style="flex:1" data-ej="${id}" data-d="-${paso}" aria-label="Quitar ${paso}" ${val <= 0 ? 'disabled' : ''}>−${paso}</button>
      <button class="btn primary" style="flex:1" data-ej="${id}" data-d="${paso}" aria-label="Sumar ${paso}" ${val >= max ? 'disabled' : ''}>+${paso}</button>
    </div>
  </div>`;
}

function vDeporte() {
  const { ic, esc } = ctx;
  const racha = streak();
  const list = sessions.slice(0, ui.showAll ? sessions.length : 8).map(s => `
    <div class="card task rise">
      <span class="mz-dot" style="background:var(--acc)"></span>
      <div class="grow txt"><b>${s.minutes} min</b>${s.km ? ` · ${fmtKm(Number(s.km))} km` : ''}
      <div class="mut small">${new Date(s.day + 'T00:00:00').toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short' })}${s.note ? ' · ' + esc(s.note) : ''}</div></div>
      <button class="icon-btn" data-dp-del="${s.id}" title="Borrar">${ic('trash', 16)}</button>
    </div>`).join('');

  return `
  <header class="top rise"><div class="grow"><h1 class="small-h">Deporte</h1><div class="sub">Tu cinta y tu actividad, sesión a sesión</div></div></header>

  <div class="tiles rise" style="animation-delay:.04s;grid-template-columns:1fr">
    <div class="tile"><span class="wm wm-amber wm-txt wm-mini">🔥</span>
      <div class="tile-main"><div class="grow"><div class="big">${racha} <small>día${racha === 1 ? '' : 's'}</small></div>
      <div class="lab">Racha de entreno</div></div></div>
      <div class="bar"><i class="warn" style="width:${Math.max(4, Math.min(100, racha * 10))}%"></i></div>
    </div>
  </div>

  <div class="sec rise" style="animation-delay:.055s"><h2>Apple Salud</h2><a class="btn ghost dp-refresh" href="shortcuts://run-shortcut?name=Salud%20Sala">${ic('refresh', 14)} Actualizar datos</a></div>
  ${ui.waiting ? `<div class="mut small rise" style="animation-delay:.058s;margin:0 2px">Buscando datos nuevos del atajo… tarda unos segundos.</div>` : ''}
  ${!ui.waiting && ui.waitMsg ? `<div class="mut small rise" style="animation-delay:.058s;margin:0 2px">${esc(ui.waitMsg)}</div>` : ''}
  ${hoySalud ? `
  <div class="tiles tres rise" style="animation-delay:.06s">
    ${hoySalud.pasos != null ? `<div class="tile"><div class="lab">${ic('dumbbell', 13)} Pasos</div><div class="big">${fmtInt(hoySalud.pasos)}</div></div>` : ''}
    ${hoySalud.km != null ? `<div class="tile"><div class="lab">${ic('target', 13)} Distancia</div><div class="big">${fmtKm(hoySalud.km)} <small>km</small></div></div>` : ''}
  ${(() => { const k = kcalQuemadas();
    return k.kt != null ? `<div class="tile"><div class="lab">${ic('food', 13)} kcal quemadas</div><div class="big">${fmtInt(k.kt)}</div></div>` : ''; })()}
  </div>
  <div class="mut small rise" style="animation-delay:.065s;margin:2px 2px 0">Actualizado ${hoySalud.ts || ''} · Los datos llegan cuando ejecutas el atajo en tu iPhone.${kcalQuemadas().nota}</div>` : `
  <div class="mut small rise" style="animation-delay:.06s;margin:0 2px">Hoy aún no hay datos. Pulsa «Actualizar datos» para ejecutar el atajo del iPhone: pasos, distancia y kcal se importan solos.</div>`}

  <details class="card rise" style="animation-delay:.066s"${ui.manualOpen ? ' open' : ''} id="dp-manual">
    <summary style="cursor:pointer;font-weight:600">Apuntar pasos a mano</summary>
    <div class="mut small" style="margin:6px 0 8px">Por si el atajo falla. Se guarda igual que el atajo y cuenta para la racha (más de 10.000 pasos). Lo que dejes vacío no se toca.</div>
    <div class="row">
      <input id="dm-pasos" class="grow" type="number" inputmode="numeric" min="0" max="200000" step="1" placeholder="Pasos">
      <input id="dm-km" class="grow" type="number" inputmode="decimal" min="0" max="500" step="0.01" placeholder="Km">
    </div>
    <div class="row" style="margin-top:8px">
      <input id="dm-kcal" class="grow" type="number" inputmode="numeric" min="0" max="20000" step="1" placeholder="kcal quemadas">
      <input id="dm-day" type="date" value="${todayKey()}" max="${todayKey()}" style="max-width:140px">
    </div>
    <button class="btn primary block mt" id="dm-save">${ic('check', 16, 2.2)} Guardar día</button>
    <div class="mut small" id="dm-msg" style="margin-top:8px"></div>
  </details>

  <div class="card rise" style="animation-delay:.07s">
    <div class="row" style="margin-bottom:8px"><b class="grow" style="font-size:14px;white-space:nowrap">${(METRICAS[ui.metric] || METRICAS.pasos).lab}</b>
    <select id="dp-metric" style="flex:none;width:auto;margin-bottom:0;background:var(--surface2);color:var(--txt);border:1px solid var(--line);border-radius:10px;padding:6px 10px;font:inherit">
      <option value="pasos"${ui.metric === 'pasos' ? ' selected' : ''}>Pasos</option>
      <option value="km"${ui.metric === 'km' ? ' selected' : ''}>Km</option>
      <option value="kcal"${ui.metric === 'kcal' ? ' selected' : ''}>kcal</option>
    </select></div>
    ${barsSVG()}
  </div>

${ejCard('flex', 'Flexiones', flexHoy, 10, '.1s')}
  ${ejCard('sent', 'Sentadillas', sentHoy, 10, '.12s')}
  ${ejCard('abd', 'Abdominales', abdHoy, 1, '.14s', 'series')}`;
}

function bindDeporte() {
  const { sb, app } = ctx;
  const q = s => app.querySelector(s);
  const qa = s => [...app.querySelectorAll(s)];
  const rerender = () => {
    const m = ctx.app.querySelector('main');
    const y = m ? m.scrollTop : 0;
    ctx.app.innerHTML = ctx.shell((ctx.topHtml || '') + vDeporte());
    ctx.bindNav(); bindDeporte();
    const m2 = ctx.app.querySelector('main');
    if (m2) m2.scrollTop = y;
    ctx.app.querySelectorAll('.rise').forEach(e => { e.style.animation = 'none'; });
  };

  /* Al pulsar «Actualizar datos» el enlace abre el atajo del iPhone; mientras, SEI espera el
     envio directo del atajo a Supabase (tabla salud_push) y refresca solo al llegar
     (peticion del usuario, 27-nov-2026: actualizar sin abrir la web en el navegador). */
  const startSaludWait = () => {
    if (!ctx.saludPush) return;
    if (saludWaitTimer) { clearInterval(saludWaitTimer); saludWaitTimer = null; }
    ui.waiting = true; ui.waitMsg = '';
    rerender();
    let tries = 0;
    saludWaitTimer = setInterval(async () => {
      tries++;
      let got = false;
      try { got = await ctx.saludPush(); } catch(e) {}
      if (got) {
        clearInterval(saludWaitTimer); saludWaitTimer = null;
        ui.waiting = false; ui.waitMsg = '';
        try { await loadDeporte(); } catch(e) {}
        rerender();
      } else if (tries >= 30) {
        clearInterval(saludWaitTimer); saludWaitTimer = null;
        ui.waiting = false;
        ui.waitMsg = 'No llegaron datos nuevos. Ejecuta el atajo hasta el final y vuelve a pulsar «Actualizar datos».';
        rerender();
      }
    }, 4000);
  };
  const ref = q('.dp-refresh');
  if (ref) ref.addEventListener('click', () => startSaludWait());

  const man = q('#dp-manual');
  if (man) man.addEventListener('toggle', () => { ui.manualOpen = man.open; });
  const dmSave = q('#dm-save');
  if (dmSave) dmSave.onclick = async () => {
    const msg = q('#dm-msg');
    const num = (id, max) => { const v = parseFloat((q(id).value || '').replace(',', '.')); return (isFinite(v) && v >= 0 && v <= max) ? v : null; };
    const pasos = num('#dm-pasos', 200000), km = num('#dm-km', 500), kcal = num('#dm-kcal', 20000);
    const dia = q('#dm-day').value || todayKey();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dia) || dia > todayKey()) { msg.textContent = 'Elige un día válido (hoy o anterior).'; return; }
    if (pasos === null && km === null && kcal === null) { msg.textContent = 'Pon al menos pasos, km o kcal.'; return; }
    dmSave.disabled = true; msg.textContent = 'Guardando...';
    try {
      /* Mismo registro que el atajo (sala_settings salud_FECHA): se mezcla con lo que ya hubiera ese día. */
      const { data: ex } = await sb.from('sala_settings').select('value').eq('key', 'salud_' + dia).maybeSingle();
      let d = {}; try { d = ex && ex.value ? JSON.parse(ex.value) : {}; } catch(e) { d = {}; }
      if (pasos !== null) d.pasos = Math.round(pasos);
      if (km !== null) d.km = km;
      if (kcal !== null) d.ekcal = Math.round(kcal);
      const n = new Date();
      d.ts = String(n.getHours()).padStart(2, '0') + ':' + String(n.getMinutes()).padStart(2, '0');
      const { error } = await sb.from('sala_settings').upsert({ key: 'salud_' + dia, value: JSON.stringify(d) }, { onConflict: 'key' });
      if (error) throw error;
      ui.manualOpen = true;
      await loadDeporte();
      rerender();
      const m2 = ctx.app.querySelector('#dm-msg'); if (m2) m2.textContent = 'Guardado ' + dia + '.';
    } catch(e) { dmSave.disabled = false; msg.textContent = 'No se pudo guardar. Inténtalo de nuevo.'; }
  };

  /* Ejercicios del dia (flexiones, sentadillas, abdominales): una sola clave flex_FECHA = {n, s, a}. */
  const ejSet = async (id, delta) => {
    const cur = { flex: flexHoy, sent: sentHoy, abd: abdHoy };
    const nuevo = Math.max(0, Math.min(EJ_MAX[id], cur[id] + delta));
    if (nuevo === cur[id]) return;
    const prev = { flexHoy, sentHoy, abdHoy };
    if (id === 'flex') flexHoy = nuevo; else if (id === 'sent') sentHoy = nuevo; else abdHoy = nuevo;
    rerender();
    try {
      const { error } = await ctx.sb.from('sala_settings').upsert({ key: 'flex_' + todayKey(), value: JSON.stringify({ n: flexHoy, s: sentHoy, a: abdHoy }) }, { onConflict: 'key' });
      if (error) throw error;
    } catch(e) { flexHoy = prev.flexHoy; sentHoy = prev.sentHoy; abdHoy = prev.abdHoy; rerender(); }
  };
  qa('[data-ej]').forEach(b => b.onclick = () => ejSet(b.dataset.ej, parseInt(b.dataset.d, 10)));

  const more = q('#dp-more');
  if (more) more.onclick = () => { ui.showAll = !ui.showAll; rerender(); };

  const met = q('#dp-metric');
  if (met) met.onchange = () => { ui.metric = met.value; rerender(); };

  qa('[data-dp-del]').forEach(b => b.onclick = async () => {
    if (!confirm('¿Borrar esta sesión?')) return;
    await sb.from('sport_sessions').delete().eq('id', b.dataset.dpDel);
    sessions = sessions.filter(x => x.id !== b.dataset.dpDel);
    rerender();
  });
}

export async function openDeporte(c) {
  ctx = c;
  ctx.app.innerHTML = ctx.shell(`<div class="mut center" style="padding:60px 0">Cargando deporte...</div>`);
  ctx.bindNav();
  /* Si el atajo envio datos directos a Supabase con SEI ya abierta, se recogen aqui. */
  if (ctx.saludPush) { try { await ctx.saludPush(); } catch(e) {} }
  await loadDeporte();
  ctx.app.innerHTML = ctx.shell((ctx.topHtml || '') + vDeporte());
  ctx.bindNav();
  bindDeporte();
}
