/* ---------- Plan: salud visual (peso, entreno y dieta semanal) ---------- */
/* Módulo cargado bajo demanda desde app.js (openPlan). Guarda en sala_settings:
   plan_pesos = {"AAAA-MM-DD": kg}, plan_hecho = {"AAAA-MM-DD": {e:1,d:1}}. */

const PLAN = {
  inicio: '2026-12-07',
  inicial: 70, meta: 87,
  kcal: 3400, prot: '120-140',
  practicas: ['2026-12-09', '2026-12-10', '2026-12-11'],
  horaPracticas: '7:15',
  desayuno: '3 huevos y tostadas, o mangú',
  dias: [ // 0 = lunes
    { d: 'Lun', n: 'Lunes', ent: 'empuje', plato: 'Arroz con pollo guisado', ic: '🍗' },
    { d: 'Mar', n: 'Martes', ent: null, plato: 'Espaguetis con carne', ic: '🍝' },
    { d: 'Mié', n: 'Miércoles', ent: 'tiron', plato: 'Arroz con huevos y brócoli', ic: '🥦' },
    { d: 'Jue', n: 'Jueves', ent: 'piernas', plato: 'Pollo con arroz y plátano maduro', ic: '🍌' },
    { d: 'Vie', n: 'Viernes', ent: 'cuerpo', plato: 'Pasta con atún', ic: '🐟' },
    { d: 'Sáb', n: 'Sábado', ent: null, plato: null },
    { d: 'Dom', n: 'Domingo', ent: null, plato: null, pesaje: true }
  ],
  ent: {
    empuje: { t: 'Empuje', c: '#f83a22', e: '💥', ej: ['Flexiones · 4 × 10-15', 'Flexiones inclinadas (pies en una silla) · 3 × 10', 'Fondos de tríceps en silla · 3 × 12', 'Pike push-up (hombros) · 3 × 8', 'Plancha · 3 × 40 s'] },
    tiron: { t: 'Tirón', c: '#38bdf8', e: '🧗', ej: ['Remo invertido bajo una mesa firme · 4 × 8-12', 'Remo con mochila cargada · 3 × 12', 'Superman · 3 × 15', 'Curl con toalla (isométrico) · 3 × 30 s', 'Plancha lateral · 2 × 30 s por lado'] },
    piernas: { t: 'Piernas', c: '#34d399', e: '🦵', ej: ['Sentadillas · 4 × 15-20', 'Zancadas · 3 × 12 por pierna', 'Sentadilla búlgara con silla · 3 × 10', 'Puente de glúteos · 3 × 15', 'Elevación de gemelos · 4 × 20'] },
    cuerpo: { t: 'Cuerpo completo', c: '#fbbf24', e: '🔥', ej: ['Burpees · 3 × 10', 'Flexiones · 3 × 12', 'Sentadillas con salto · 3 × 12', 'Remo con mochila · 3 × 12', 'Plancha · 3 × 45 s'] }
  }
};

let ctx = null;
let pesos = {};
let hecho = {};
let sel = null; // fecha elegida AAAA-MM-DD
let styled = false;

const key = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const parse = k => new Date(k + 'T00:00:00');
const todayKey = () => key(new Date());
const addDays = (k, n) => { const d = parse(k); d.setDate(d.getDate() + n); return key(d); };
const dow = k => (parse(k).getDay() + 6) % 7; // 0 = lunes
const mondayOf = k => addDays(k, -dow(k));
const fmtKg = v => new Intl.NumberFormat('es-ES', { maximumFractionDigits: 1 }).format(v);
const MES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const fmtDia = k => { const d = parse(k); return d.getDate() + ' ' + MES[d.getMonth()]; };
const diffDays = (a, b) => Math.round((parse(a) - parse(b)) / 86400000);

function css() {
  if (styled) return; styled = true;
  const s = document.createElement('style');
  s.textContent = `
.pl-hero{display:flex;gap:16px;align-items:center;background:linear-gradient(135deg,rgba(124,135,248,.18),rgba(52,211,153,.10));border:1px solid var(--line);border-radius:22px;padding:18px;margin-bottom:12px}
.pl-ring{position:relative;width:118px;height:118px;flex:none}
.pl-ring svg{transform:rotate(-90deg)}
.pl-ring .mid{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;line-height:1.1}
.pl-ring .mid b{font-size:26px;font-weight:800}
.pl-ring .mid span{font-size:11px;color:var(--mut);margin-top:2px}
.pl-hero h2{font-size:21px;font-weight:800;margin:0 0 4px}
.pl-hero .sub2{color:var(--mut);font-size:13.5px;margin-bottom:10px}
.pl-chips{display:flex;flex-wrap:wrap;gap:6px}
.pl-chip{font-size:12.5px;font-weight:700;padding:5px 10px;border-radius:99px;background:rgba(255,255,255,.08);white-space:nowrap}
.pl-banner{background:var(--warn-soft);border:1px solid rgba(251,191,36,.3);color:var(--warn);border-radius:14px;padding:10px 14px;font-size:13.5px;font-weight:600;margin-bottom:12px}
.pl-week{display:grid;grid-template-columns:repeat(7,1fr);gap:6px;margin-bottom:12px}
.pl-day{border:1px solid var(--line);background:var(--surface);border-radius:14px;padding:8px 0 7px;text-align:center;color:var(--txt);font:inherit;cursor:pointer;position:relative}
.pl-day .dn{font-size:11px;font-weight:700;color:var(--mut);text-transform:uppercase;letter-spacing:.04em}
.pl-day .dd{font-size:17px;font-weight:800;margin:1px 0 3px}
.pl-day .dt{font-size:15px;height:20px;line-height:20px}
.pl-day.on{border-color:var(--acc);background:var(--acc-soft)}
.pl-day.hoy .dd{color:var(--acc)}
.pl-day.ok::after{content:"";position:absolute;top:5px;right:6px;width:7px;height:7px;border-radius:50%;background:var(--ok)}
.pl-day.pre{opacity:.5}
.pl-card{border-radius:20px;padding:16px;margin-bottom:12px;background:var(--surface);border:1px solid var(--line)}
.pl-card .hd{display:flex;align-items:center;gap:10px;margin-bottom:10px}
.pl-card .bub{width:42px;height:42px;border-radius:14px;display:flex;align-items:center;justify-content:center;font-size:22px;flex:none}
.pl-card h3{font-size:17px;font-weight:800;margin:0}
.pl-card .s{font-size:12.5px;color:var(--mut)}
.pl-ex{list-style:none;margin:0;padding:0}
.pl-ex li{display:flex;gap:10px;align-items:center;padding:9px 0;border-top:1px solid var(--line);font-size:14.5px}
.pl-ex li i{font-style:normal;width:22px;height:22px;border-radius:50%;background:rgba(255,255,255,.08);display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:800;flex:none}
.pl-time{display:inline-block;font-size:12.5px;font-weight:800;padding:3px 9px;border-radius:99px;background:var(--acc-soft);color:var(--acc);margin-left:6px}
.pl-btn{width:100%;margin-top:12px;padding:12px;border-radius:14px;border:1px solid var(--line);background:var(--surface2);color:var(--txt);font:inherit;font-weight:700;font-size:14.5px;cursor:pointer}
.pl-btn.done{background:var(--ok-soft);border-color:rgba(52,211,153,.4);color:var(--ok)}
.pl-meal{display:flex;align-items:center;gap:12px;padding:11px 0;border-top:1px solid var(--line)}
.pl-meal:first-of-type{border-top:0}
.pl-meal .em{font-size:26px;width:36px;text-align:center}
.pl-meal b{display:block;font-size:15px}
.pl-meal span{font-size:12.5px;color:var(--mut)}
.pl-macros{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px}
.pl-mac{background:var(--surface2);border-radius:14px;padding:10px 12px}
.pl-mac b{font-size:18px;display:block}
.pl-mac span{font-size:12px;color:var(--mut)}
.pl-rest{text-align:center;padding:10px 0 4px;color:var(--mut);font-size:14px}
.pl-rest .big{font-size:34px;display:block;margin-bottom:4px}
.pl-in{display:flex;gap:8px;margin-top:12px}
.pl-in input{flex:1;min-width:0;padding:12px;border-radius:14px;border:1px solid var(--line);background:var(--surface2);color:var(--txt);font:inherit;font-size:16px}
.pl-in button{padding:0 18px;border-radius:14px;border:0;background:var(--acc);color:#fff;font:inherit;font-weight:800}
.pl-log{margin-top:10px;font-size:13.5px}
.pl-log div{display:flex;justify-content:space-between;padding:7px 0;border-top:1px solid var(--line)}
.pl-rules{display:flex;flex-wrap:wrap;gap:6px;margin-top:2px}
`;
  document.head.appendChild(s);
}

async function load() {
  const rd = async k => { try { const { data } = await ctx.sb.from('sala_settings').select('value').eq('key', k).maybeSingle(); return data && data.value ? JSON.parse(data.value) : {}; } catch (e) { return {}; } };
  pesos = await rd('plan_pesos');
  hecho = await rd('plan_hecho');
}
async function save(k, v) {
  const { error } = await ctx.sb.from('sala_settings').upsert({ key: k, value: JSON.stringify(v) }, { onConflict: 'key' });
  if (error) { console.error(error); if (ctx.notify) ctx.notify('No se ha podido guardar. Inténtalo de nuevo.'); }
}

const pesoActual = () => {
  const ks = Object.keys(pesos).sort();
  return ks.length ? { kg: Number(pesos[ks[ks.length - 1]]), k: ks[ks.length - 1] } : { kg: PLAN.inicial, k: null };
};

function ring() {
  const p = pesoActual().kg;
  const pct = Math.max(0, Math.min(1, (p - PLAN.inicial) / (PLAN.meta - PLAN.inicial)));
  const R = 50, C = 2 * Math.PI * R;
  return `<div class="pl-ring"><svg width="118" height="118" viewBox="0 0 118 118">
    <defs><linearGradient id="plg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7c87f8"/><stop offset="1" stop-color="#34d399"/></linearGradient></defs>
    <circle cx="59" cy="59" r="${R}" fill="none" stroke="rgba(255,255,255,.09)" stroke-width="11"/>
    <circle cx="59" cy="59" r="${R}" fill="none" stroke="url(#plg)" stroke-width="11" stroke-linecap="round" stroke-dasharray="${(C * pct).toFixed(1)} ${C.toFixed(1)}"/></svg>
    <div class="mid"><b>${fmtKg(p)}</b><span>kg ahora</span></div></div>`;
}

function hero() {
  const hoy = todayKey();
  const falta = PLAN.meta - pesoActual().kg;
  const antes = diffDays(PLAN.inicio, hoy);
  const sem = antes > 0 ? 0 : Math.floor(-antes / 7) + 1;
  return `<div class="pl-hero rise">${ring()}
    <div><h2>${fmtKg(PLAN.inicial)} → ${PLAN.meta} kg</h2>
    <div class="sub2">${falta > 0 ? 'Te faltan ' + fmtKg(falta) + ' kg para la meta' : '¡Meta conseguida!'}</div>
    <div class="pl-chips"><span class="pl-chip">🔥 ${new Intl.NumberFormat('es-ES').format(PLAN.kcal)} kcal/día</span><span class="pl-chip">🥩 ${PLAN.prot} g proteína</span>${sem ? `<span class="pl-chip">Semana ${sem}</span>` : ''}</div></div></div>`
    + (antes > 0 ? `<div class="pl-banner">Empieza el lunes 7 dic${antes === 1 ? ' (mañana)' : ' (en ' + antes + ' días)'}. Hasta entonces, mira el plan.</div>` : '');
}

function weekStrip() {
  const hoy = todayKey();
  const lun = mondayOf(sel);
  return `<div class="pl-week">${PLAN.dias.map((d, i) => {
    const k = addDays(lun, i);
    const e = d.ent ? PLAN.ent[d.ent] : null;
    const h = hecho[k] || {};
    return `<button class="pl-day ${k === sel ? 'on' : ''} ${k === hoy ? 'hoy' : ''} ${h.e ? 'ok' : ''} ${k < PLAN.inicio ? 'pre' : ''}" data-pl-day="${k}" type="button"><div class="dn">${d.d}</div><div class="dd">${parse(k).getDate()}</div><div class="dt">${e ? e.e : d.pesaje ? '⚖️' : '·'}</div></button>`;
  }).join('')}</div>`;
}

function dayView() {
  const i = dow(sel), d = PLAN.dias[i], h = hecho[sel] || {};
  const e = d.ent ? PLAN.ent[d.ent] : null;
  const prac = PLAN.practicas.includes(sel);
  let out = '';
  if (e) {
    out += `<div class="pl-card rise"><div class="hd"><div class="bub" style="background:${e.c}33">${e.e}</div>
      <div><h3>${e.t}${prac ? `<span class="pl-time">⏰ ${PLAN.horaPracticas}</span>` : ''}</h3><div class="s">45 min · en casa, sin material${prac ? ' · día de prácticas' : ''}</div></div></div>
      <ul class="pl-ex">${e.ej.map((x, n) => `<li><i>${n + 1}</i>${x}</li>`).join('')}</ul>
      <div class="s" style="margin-top:8px">Ejercicios sugeridos por tu asistente. Cámbialos a tu gusto.</div>
      <button class="pl-btn ${h.e ? 'done' : ''}" data-pl-hecho="e" type="button">${h.e ? '✓ Entreno hecho' : 'Marcar entreno como hecho'}</button></div>`;
  } else if (d.pesaje) {
    const w = pesos[sel];
    out += `<div class="pl-card rise"><div class="hd"><div class="bub" style="background:#7c87f833">⚖️</div><div><h3>Día de pesarse</h3><div class="s">Hoy, en ayunas, antes de desayunar</div></div></div>
      <div class="pl-in"><input id="pl-kg" type="number" inputmode="decimal" step="0.1" min="30" max="200" placeholder="kg" value="${w ? w : ''}"><button id="pl-kg-ok" type="button">Guardar</button></div></div>`;
  } else {
    out += `<div class="pl-card rise"><div class="pl-rest"><span class="big">😴</span>Hoy no toca entreno. Descansa y come bien.</div></div>`;
  }
  out += `<div class="pl-card rise"><div class="hd"><div class="bub" style="background:#ff753733">🍽️</div><div><h3>Comida de ${d.n.toLowerCase()}</h3><div class="s">Objetivo del día: ${new Intl.NumberFormat('es-ES').format(PLAN.kcal)} kcal</div></div></div>
    <div class="pl-meal"><div class="em">🍳</div><div><b>Desayuno</b><span>${PLAN.desayuno}</span></div></div>
    ${d.plato ? `<div class="pl-meal"><div class="em">${d.ic}</div><div><b>${d.plato}</b><span>Plato principal del día</span></div></div>` : `<div class="pl-meal"><div class="em">📝</div><div><b>Sin plato fijo</b><span>Come libre, sin garbanzos y con proteína</span></div></div>`}
    <div class="pl-macros"><div class="pl-mac"><b>${new Intl.NumberFormat('es-ES').format(PLAN.kcal)}</b><span>kcal</span></div><div class="pl-mac"><b>${PLAN.prot} g</b><span>proteína</span></div></div>
    <button class="pl-btn ${h.d ? 'done' : ''}" data-pl-hecho="d" type="button">${h.d ? '✓ Dieta cumplida' : 'Marcar dieta como cumplida'}</button></div>`;
  return out;
}

function chart() {
  const pts = Object.keys(pesos).sort().map(k => ({ k, v: Number(pesos[k]) }));
  pts.unshift({ k: PLAN.inicio, v: PLAN.inicial, ini: true });
  const W = 320, H = 150, L = 30, R = 10, T = 12, B = 22;
  const lo = 66, hi = 90;
  const y = v => T + (H - T - B) * (1 - (v - lo) / (hi - lo));
  const t0 = parse(PLAN.inicio).getTime();
  const span = Math.max(7, ...pts.map(p => (parse(p.k).getTime() - t0) / 86400000)) + 3;
  const x = k => L + (W - L - R) * ((parse(k).getTime() - t0) / 86400000) / span;
  const line = pts.map(p => x(p.k).toFixed(1) + ',' + y(p.v).toFixed(1)).join(' ');
  const grid = [70, 75, 80, 85].map(v => `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" stroke="rgba(255,255,255,.07)"/><text x="${L - 5}" y="${y(v) + 4}" text-anchor="end" font-size="10" fill="#949db1">${v}</text>`).join('');
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" style="display:block">${grid}
    <line x1="${L}" x2="${W - R}" y1="${y(PLAN.meta)}" y2="${y(PLAN.meta)}" stroke="#34d399" stroke-dasharray="5 4"/><text x="${W - R}" y="${y(PLAN.meta) - 4}" text-anchor="end" font-size="10" fill="#34d399" font-weight="700">Meta ${PLAN.meta} kg</text>
    ${pts.length > 1 ? `<polyline points="${line}" fill="none" stroke="#7c87f8" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>` : ''}
    ${pts.map(p => `<circle cx="${x(p.k).toFixed(1)}" cy="${y(p.v).toFixed(1)}" r="4.5" fill="${p.ini ? '#949db1' : '#7c87f8'}" stroke="#14171f" stroke-width="2"/>`).join('')}
    <text x="${L}" y="${H - 6}" font-size="10" fill="#949db1">${fmtDia(PLAN.inicio)}</text></svg>`;
}

function pesoCard() {
  const ks = Object.keys(pesos).sort().reverse();
  return `<div class="pl-card rise"><div class="hd"><div class="bub" style="background:#34d39933">📈</div><div><h3>Tu peso</h3><div class="s">Una vez por semana, el domingo en ayunas</div></div></div>
    ${chart()}
    <div class="pl-in"><input id="pl-kg2" type="number" inputmode="decimal" step="0.1" min="30" max="200" placeholder="Peso de hoy (kg)"><button id="pl-kg2-ok" type="button">Añadir</button></div>
    <div class="pl-log"><div><span>${fmtDia(PLAN.inicio)} · inicio</span><b>${fmtKg(PLAN.inicial)} kg</b></div>${ks.map(k => `<div><span>${fmtDia(k)}</span><b>${fmtKg(pesos[k])} kg</b></div>`).join('')}</div></div>`;
}

function view() {
  return `<header class="top rise"><div class="grow"><h1 class="small-h">Plan</h1><div class="sub">Peso, entreno y comida de la semana</div></div></header>`
    + hero() + weekStrip() + dayView() + pesoCard()
    + `<div class="pl-card rise"><div class="hd"><div class="bub" style="background:#f8717133">🚫</div><div><h3>Reglas rápidas</h3></div></div><div class="pl-rules"><span class="pl-chip">Sin garbanzos</span><span class="pl-chip">Arroz y pasta cada semana</span><span class="pl-chip">Pesarse domingo en ayunas</span><span class="pl-chip">Entreno 45 min</span></div></div>`;
}

function draw() {
  ctx.app.innerHTML = ctx.shell((ctx.topHtml || '') + view());
  ctx.bindNav();
  bind();
}

function bind() {
  const root = ctx.app;
  root.querySelectorAll('[data-pl-day]').forEach(b => b.addEventListener('click', () => { sel = b.dataset.plDay; draw(); }));
  root.querySelectorAll('[data-pl-hecho]').forEach(b => b.addEventListener('click', async () => {
    const f = b.dataset.plHecho; const cur = Object.assign({}, hecho[sel] || {});
    if (cur[f]) delete cur[f]; else cur[f] = 1;
    hecho[sel] = cur; if (!cur.e && !cur.d) delete hecho[sel];
    draw(); await save('plan_hecho', hecho);
  }));
  const add = async id => {
    const inp = root.querySelector(id); const v = parseFloat(String(inp.value).replace(',', '.'));
    if (!(v >= 30 && v <= 200)) { inp.focus(); return; }
    pesos[id === '#pl-kg2' ? todayKey() : sel] = Math.round(v * 10) / 10;
    draw(); await save('plan_pesos', pesos);
  };
  const a = root.querySelector('#pl-kg-ok'); if (a) a.addEventListener('click', () => add('#pl-kg'));
  const b2 = root.querySelector('#pl-kg2-ok'); if (b2) b2.addEventListener('click', () => add('#pl-kg2'));
}

export async function openPlan(c) {
  ctx = c; css();
  ctx.app.innerHTML = ctx.shell(`<div class="mut center" style="padding:60px 0">Cargando plan...</div>`);
  ctx.bindNav();
  await load();
  const hoy = todayKey();
  if (!sel) sel = hoy < PLAN.inicio ? PLAN.inicio : hoy;
  draw();
}
