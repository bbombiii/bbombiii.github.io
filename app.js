import { createClient } from './supabase.js?v=1';
try { window.seiStage && window.seiStage('Preparando tus datos\u2026'); } catch(e) {}
import { UNITS as JP_UNITS } from './jp-content.js?v=3';

const CFG = window.SALA_CONFIG || {};
/* Ajustes de Configuración guardados en este dispositivo: nombre visible y apartados visibles. */
try { const n = localStorage.getItem('sala_name'); if (n) CFG.OWNER_NAME = n; } catch(e) {}
const userHiddenTabs = () => { try { const a = JSON.parse(localStorage.getItem('sala_hidden_tabs') || '[]'); return Array.isArray(a) ? a : []; } catch(e) { return []; } };
const THEME_OP = CFG.THEME === 'onepiece';
if (THEME_OP) document.body.classList.add('theme-onepiece');
const app = document.getElementById('app');
const offlineStatusEl = document.getElementById('offline-bar');
// Lazy modules replace app content directly; preserve the status element across renders.
new MutationObserver(() => {
  const main = app.querySelector('main');
  if (main && offlineStatusEl && offlineStatusEl.parentElement !== main) main.prepend(offlineStatusEl);
}).observe(app, { childList: true, subtree: true });

/* Auto-actualizacion de la app (23-nov-2026): cuando una version nueva del service
   worker toma el control, recarga una sola vez para servir el codigo nuevo; y al
   volver a la app (en iPhone reabrir la PWA no recarga la pagina) busca si hay
   version nueva. */
let swReloading = false;
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (swReloading) return;
    swReloading = true;
    location.reload();
  });
  const buscarNuevaVersion = () => { navigator.serviceWorker.getRegistration().then(r => { if (r) r.update(); }).catch(() => {}); };
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') buscarNuevaVersion(); });
  window.addEventListener('focus', buscarNuevaVersion);
}
let sb = null, session = null, tab = 'hoy';
/* Estudios tiene dos vertientes: Temario y Tests (peticion del usuario, 22-nov-2026). */
let estudiosSub = 'temario';
let cache = { tasks: [], notes: [], topics: [], lessons: [], resources: [], results: [], testAttempts: [], pers: [], testStates: [], hidden: [], hiddenCals: [] };
let persSigned = {};
let jpHoy = null; // recomendación diaria de japonés (japanese.js jpToday)
const SHOW_HOY_NOTES = false; // Apuntes recientes en Hoy: ocultos por petición del usuario (22-nov-2026). true para reactivar.

/* Bloqueo de zoom por doble toque y pellizco (petición del usuario, PWA iPhone 21-nov-2026).
   No afecta al scroll ni al visor de PDFs (va en su propio iframe). */
document.addEventListener('gesturestart', e => e.preventDefault());
document.addEventListener('gesturechange', e => e.preventDefault());
document.addEventListener('gestureend', e => e.preventDefault());
let salaLastTap = 0;
document.addEventListener('touchend', e => {
  const now = Date.now();
  if (now - salaLastTap < 350) e.preventDefault();
  salaLastTap = now;
}, { passive: false });

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/* Animacion de entrada (4.3): render() abre una ventana de 2 s al cambiar de pestana;
   el primer h() dentro de ella marca <main> con view-enter y la consume. */
let enterAnimUntil = 0;
let lastPaintedHtml = '';
const h = html => { if (html === lastPaintedHtml) return; lastPaintedHtml = html; const bar = document.getElementById('offline-bar'); if (bar) bar.remove(); app.innerHTML = html; if (bar) (app.querySelector('main') || app).prepend(bar); if (Date.now() < enterAnimUntil) { enterAnimUntil = 0; const m = app.querySelector('main'); if (m) { m.classList.add('view-enter'); setTimeout(() => { if (m.isConnected) { m.querySelectorAll(':scope > .rise').forEach(e => { e.style.animation = 'none'; }); m.classList.remove('view-enter'); } }, 900); } } };

/* ---------- Iconos SVG (trazo, estilo consistente) ---------- */
const IC = {
  home:'<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M9.5 21v-6h5v6"/>',
  check:'<path d="M4 12.5 9.5 18 20 6.5"/>',
  squareCheck:'<rect x="3.5" y="3.5" width="17" height="17" rx="5"/><path d="m8.5 12.2 2.6 2.6 5-5.4"/>',
  note:'<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
  musica:'<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
  book:'<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V4H6.5A2.5 2.5 0 0 0 4 6.5v13Z"/><path d="M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5"/>',
  globe:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3a14.5 14.5 0 0 1 0 18 14.5 14.5 0 0 1 0-18Z"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',
  trash:'<path d="M4 7h16"/><path d="M9 7V5a1.5 1.5 0 0 1 1.5-1.5h3A1.5 1.5 0 0 1 15 5v2"/><path d="M6.5 7 7.5 20a1.6 1.6 0 0 0 1.6 1.5h5.8a1.6 1.6 0 0 0 1.6-1.5L17.5 7"/>',
  chev:'<path d="m9 5 7 7-7 7"/>',
  back:'<path d="M19 12H5"/><path d="m11 18-6-6 6-6"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
  calendar:'<rect x="3.5" y="5" width="17" height="16" rx="4"/><path d="M8 3v4M16 3v4M3.5 10h17"/>',
  play:'<path d="M7 4.5v15l12-7.5Z"/>',
  pause:'<path d="M8 5v14M16 5v14"/>',
  search:'<circle cx="11" cy="11" r="7"/><path d="m20 20-3.8-3.8"/>',
  refresh:'<path d="M3 12a9 9 0 0 1 15-6.7L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-15 6.7L3 16"/><path d="M3 21v-5h5"/>',
  logout:'<path d="M9 21H6.5A2.5 2.5 0 0 1 4 18.5v-13A2.5 2.5 0 0 1 6.5 3H9"/><path d="m15 16 4-4-4-4"/><path d="M19 12H9"/>',
  cap:'<path d="m2.5 9 9.5-4.5L21.5 9 12 13.5 2.5 9Z"/><path d="M6.5 11.5V16c0 1.7 2.5 3 5.5 3s5.5-1.3 5.5-3v-4.5"/><path d="M21.5 9v5"/>',
  sparkle:'<path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.9 2.9M15.5 15.5l2.9 2.9M18.4 5.6l-2.9 2.9M8.5 15.5l-2.9 2.9"/>',
  video:'<rect x="3" y="6" width="13" height="12" rx="3"/><path d="m16 10.5 5-3v9l-5-3"/>',
  link:'<path d="M10 14a5 5 0 0 0 7.1 0l2-2a5 5 0 0 0-7.1-7.1l-1.1 1.1"/><path d="M14 10a5 5 0 0 0-7.1 0l-2 2a5 5 0 0 0 7.1 7.1l1.1-1.1"/>',
  target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/>',
  settings:'<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/>',
  refresh:'<path d="M21 12a9 9 0 1 1-2.64-6.36"/><path d="M21 3v6h-6"/>',
  download:'<path d="M12 3v11"/><path d="m6.5 10.5 5.5 5.5 5.5-5.5"/><path d="M4.5 20h15"/>',
  receipt:'<path d="M5 3h14v18l-2.3-1.5L14.5 21l-2.2-1.5L12 21l-2.4-1.5L7 21l-2-1.4Z"/><path d="M9 8h6M9 12h6"/>',
  euro:'<text x="12" y="17.5" text-anchor="middle" font-size="18" font-weight="700" fill="currentColor" stroke="none" font-family="inherit">€</text>',
  send:'<path d="M22 2 11 13"/><path d="m22 2-7 20-4-9-9-4Z"/>',
  mic:'<rect x="9" y="2.5" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0"/><path d="M12 18v3.5"/>',
  x:'<path d="M6 6l12 12M18 6L6 18"/>',
  coin:'<circle cx="12" cy="12" r="9"/><path d="M15.2 8.8a4 4 0 1 0 0 6.4"/><path d="M7.5 10.8h6M7.5 13.2h6"/>',
  food:'<path d="M7 3v6a2 2 0 0 0 2 2 2 2 0 0 0 2-2V3"/><path d="M9 11v10"/><path d="M16 3c-1.5 2-2 4-2 6 0 2 .8 3 2 3v9"/>',
  dumbbell:'<path d="M6.5 6.5v11M3.5 9v6M17.5 6.5v11M20.5 9v6M6.5 12h11"/>',
  moon:'<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z"/>',
  heart:'<path d="M12 20.5C7 16.5 3 13 3 9.3 3 6.4 5.2 4.5 7.7 4.5c1.7 0 3.3.9 4.3 2.4 1-1.5 2.6-2.4 4.3-2.4 2.5 0 4.7 1.9 4.7 4.8 0 3.7-4 7.2-9 11.2Z"/>'
};
const HAT = (w,cls) => `<svg class="${cls}" width="${w}" height="${Math.round(w*0.69)}" viewBox="0 0 64 44"><ellipse cx="32" cy="32" rx="30" ry="9" fill="#e6c15c" stroke="#a8812f" stroke-width="2"/><path d="M13 30 Q13 6 32 6 Q51 6 51 30 Q32 22 13 30 Z" fill="#e6c15c" stroke="#a8812f" stroke-width="2"/><path d="M14 27 Q32 19 50 27 L50 31 Q32 23 14 31 Z" fill="#d64545"/></svg>`;
const LOGPOSE = s => `<svg width="${s}" height="${s}" viewBox="0 0 64 64"><circle cx="32" cy="32" r="26" fill="#0f1420" stroke="#e6c15c" stroke-width="2.5"/><circle cx="32" cy="32" r="20" fill="none" stroke="#2b3350" stroke-width="1.5"/><circle cx="32" cy="32" r="14" fill="none" stroke="#2b3350" stroke-width="1"/><path d="M32 32 L44 18 L34 34 Z" fill="#d64545"/><path d="M32 32 L20 46 L30 30 Z" fill="#7c87f8"/><circle cx="32" cy="32" r="3" fill="#e6c15c"/><text x="32" y="13" text-anchor="middle" fill="#e6c15c" font-size="8" font-weight="700">N</text></svg>`;
const ROSETA = s => `<svg class="roseta" width="${s}" height="${s}" viewBox="0 0 64 64"><circle cx="32" cy="32" r="24" fill="none" stroke="#e6c15c" stroke-width="3"/><path d="M32 12 L37 32 L32 52 L27 32 Z" fill="#e6c15c"/><path d="M12 32 L32 27 L52 32 L32 37 Z" fill="#e6c15c" opacity=".7"/></svg>`;
const ic = (n, s=20, sw=1.8) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round">${IC[n]||''}</svg>`;

const ALL_TABS = [['hoy','home','Inicio'],['agenda','calendar','Agenda'],['tareas','squareCheck','Tareas'],['apuntes','note','Apuntes'],['estudios','cap','Estudios'],['tests','target','Tests'],['idiomas','globe','Idiomas'],['musica','musica','Música'],['facturas','euro','Economía'],['salud','heart','Salud']];
/* Pestañas ocultas por petición del usuario (21-nov-2026): solo se quitan de la barra; datos y código siguen intactos. Para reactivarlas, quitar el id de HIDDEN_TABS en config.js. */
const tabsVisibles = () => ALL_TABS.filter(([id]) => !(CFG.HIDDEN_TABS || []).includes(id) && !userHiddenTabs().includes(id));
const AREA_DOT = {personal:'area-personal',trabajo:'area-trabajo',estudios:'area-estudios'};

function shell(content) {
  const lp = langProgress();
  const pct = lp.total ? Math.round(lp.hechas/lp.total*100) : 0;
  const jsSide = jpStats();
  const sideProg = lp.total
    ? `<div class="bar"><i style="width:${pct}%"></i></div><small>Idiomas · ${lp.hechas}/${lp.total} sesiones</small>`
    : (jsSide.sessions || jsSide.mastered)
      ? `<div class="bar"><i style="width:${jsSide.total?Math.round(jsSide.mastered/jsSide.total*100):0}%"></i></div><small>Japonés · ${jsSide.mastered}/${jsSide.total} unidades · ${jsSide.sessions} sesiones</small>`
      : `<small>Tu progreso aparecerá aquí</small>`;
  return `<main>${content}</main><nav class="tabbar">` +
    [...tabsVisibles(), ['cuenta','settings','Configuración']].map(([id,icn,label]) => `<button class="${tab===id?'on':''}" data-tab="${id}" aria-label="${label}" title="${label}"><span class="ic-wrap">${ic(icn)}${THEME_OP&&(id==='hoy'||id==='idiomas')?HAT(15,'hat-mini'):''}</span><span class="tab-lab">${label}</span></button>`).join('') +
    `<div class="side-card clickable" data-japanese><span class="sc-emo">🌸</span><b>¡Sigue aprendiendo!</b>` +
    sideProg +
    `<div class="sc-link">Sesiones de japonés ${ic('chev',14)}</div></div></nav>`;
}
function bindNav() {
  app.querySelectorAll('[data-tab]').forEach(b => b.onclick = async () => {
    /* 5.0.5: el botón Agenda abre siempre la semana actual (salvo el atajo del widget de tarea importante). */
    if (b.dataset.tab === 'agenda' && cal.weekOff !== 0) {
      cal.weekOff = 0; cal.plan = null; cal.focus = null;
      if (cal.connected === true) { try { await agendaLoad(false); } catch (e) {} }
    }
    tab = b.dataset.tab; render();
  });
  /* Boton camuflado (el usuario, 1-dic 16:44): el logo 整 de la barra lateral (solo Mac;
     en movil no hay logo) actualiza la app, igual que el boton de Configuracion y
     el comando "Actualizar app" de la paleta. Sin cambio visual. El logo es un
     ::before del nav: los clics sobre el llegan con target = el propio nav. */
  const navEl = app.querySelector('.tabbar');
  if (navEl) navEl.addEventListener('click', e => {
    if (e.target !== navEl) return;
    if (!window.matchMedia('(min-width:960px)').matches) return;
    const r = navEl.getBoundingClientRect();
    if (e.clientY - r.top <= 88) actualizarAppCompleta();
  });
}
const header = (title, sub, extra='') =>
  `<header class="top rise"><div class="grow"><h1 class="small-h">${title}</h1>${sub?`<div class="sub">${sub}</div>`:''}</div>${extra}</header>`;

/* Consultas de lectura de la app. loadAll las lanza en paralelo; la descarga offline
   las recorre una a una con progreso. Mismas URLs => misma cache del service worker. */
const dataQueryMakers = [
  () => sb.from('tasks').select('*').order('created_at',{ascending:false}),
  () => sb.from('notes').select('*').order('updated_at',{ascending:false}),
  () => sb.from('topics').select('*').order('ord'),
  () => sb.from('lessons').select('*').order('day'),
  () => sb.from('resources').select('*').order('ord'),
  () => sb.from('quiz_results').select('*'),
  () => sb.from('test_attempts').select('*').order('created_at',{ascending:false}),
  () => sb.from('kana_stats').select('*'),
  () => sb.from('test_question_state').select('*'),
  () => sb.from('agenda_hidden').select('*'),
  () => sb.from('agenda_cal_hidden').select('*'),
  () => sb.from('test_summaries').select('*').order('created_at',{ascending:false}),
  () => sb.from('personalizacion').select('*').order('created_at',{ascending:false}),
  () => sb.from('jp_learning').select('payload').maybeSingle(),
];

let bootSnap = false, srvDown = false, bootSyncing = false;
function setSrvDown(v) { srvDown = v; try { updateOfflineBar(); } catch(e) {} }
let instinctUso = null;
let seiEspacio = null;
/* Tareas importantes (4.3, petición del usuario 1-dic 16:06): fechas clave con cuenta
   atrás, gestionadas desde la Agenda (menú junto al botón +). Viven en Supabase
   (sala_settings, clave tareas_importantes) con copia local para offline.
   Migración: la primera vez se siembran desde CFG.EXAM y CFG.EXAM2 SIN borrarlos. */
let tareasImp = null;
try { tareasImp = JSON.parse(localStorage.getItem('sala_ti') || 'null'); } catch(e) { tareasImp = null; }
const tiDias = t => Math.ceil((new Date(t.fecha + 'T00:00:00') - new Date()) / 86400000);
const tiProx = () => (tareasImp || []).filter(t => tiDias(t) >= 0).sort((a, b) => a.fecha < b.fecha ? -1 : 1)[0] || null;
function tiMirror() { try { localStorage.setItem('sala_ti', JSON.stringify(tareasImp)); } catch(e) {} }
function tiSeed() {
  tareasImp = [];
  if (CFG.EXAM && CFG.EXAM.date) tareasImp.push({ id: 'examen-' + CFG.EXAM.date, titulo: CFG.EXAM.title || 'Exámenes', fecha: CFG.EXAM.date, nota: [CFG.EXAM.when, CFG.EXAM.detail].filter(Boolean).join(' · ') });
  if (CFG.EXAM2 && CFG.EXAM2.date) tareasImp.push({ id: 'otro-' + CFG.EXAM2.date, titulo: CFG.EXAM2.title || 'Otro', fecha: CFG.EXAM2.date, nota: CFG.EXAM2.when || '' });
  tiMirror();
  try { sb.from('sala_settings').upsert({ key: 'tareas_importantes', value: JSON.stringify(tareasImp) }, { onConflict: 'key' }); } catch(e) {}
}
const tiSave = async () => { tiMirror(); try { await sb.from('sala_settings').upsert({ key: 'tareas_importantes', value: JSON.stringify(tareasImp) }, { onConflict: 'key' }); } catch(e) {} };

async function loadAll() {
  /* Todo en paralelo (antes: 14 consultas, luego ajustes, luego conteo de bancos, luego japones... en cadena). */
  const getSet = async k => { try { const { data } = await sb.from('sala_settings').select('value').eq('key', k).maybeSingle(); return data && data.value ? data.value : null; } catch(e) { return null; } };
  const bankP = Promise.race([fetchBankCounts(), new Promise((_, rej) => setTimeout(() => rej(new Error('lento')), 6000))]).catch(() => null);
  /* Con foto local, la tarjeta de japones ya esta pintada: se refresca despues (jp-content pesa 105 KB). */
  const jpP = (bootSnap && jpHoy) ? Promise.resolve(jpHoy) : import('./japanese.js?v=11').then(jm => jm.jpToday(sb)).catch(() => null);
  const [rowsAll, [feedV, usoV, espV, tiV, ovV, trV], tcNew, jpNew] = await Promise.all([
    Promise.all(dataQueryMakers.map(f => f())),
    Promise.all([getSet('diario_feed_url'), getSet('instinct_uso'), getSet('sei_espacio'), getSet('tareas_importantes'), getSet('opt_overrides'), getSet('test_best_reset')]),
    bankP, jpP]);
  if (bootSnap && rowsAll.slice(0, 7).some(x => x && x.error)) throw new Error('servidor lento o bloqueado');
  const [t,n,tp,l,r,res,ta,ks,tqs,hh,hc,tsm,persRes,jpRes] = rowsAll;
  if (ovV) { try { optOvr = JSON.parse(ovV); } catch(e) {} }
  if (trV) { try { testBestReset = JSON.parse(trV) || {}; } catch(e) { testBestReset = {}; } }
  if (feedV) CFG.DIARIO_FEED_URL = feedV;
  try { instinctUso = usoV ? JSON.parse(usoV) : null; } catch(e) { instinctUso = null; }
  try { seiEspacio = espV ? JSON.parse(espV) : null; } catch(e) { seiEspacio = null; }
  /* Tareas importantes: servidor > copia local > semilla desde la config (solo 1ª vez). */
  if (tiV) { try { tareasImp = JSON.parse(tiV); } catch(e) { tareasImp = []; } tiMirror(); }
  else {
    let local = null;
    try { local = JSON.parse(localStorage.getItem('sala_ti') || 'null'); } catch(e2) {}
    if (local) tareasImp = local; else tiSeed();
  }
  const persRows = persRes.data;
  /* Totales por banco, paginados (PostgREST corta en 1000 filas y el conteo simple
     dejaba bancos sin total, apagando el verde de completado). Con copia local
     para que sigan disponibles sin conexion. */
  let tc = tcNew;
  if (tc) { try { localStorage.setItem('sala_test_counts', JSON.stringify(tc)); } catch(e) {} }
  else { try { tc = JSON.parse(localStorage.getItem('sala_test_counts') || 'null'); } catch(e2) {} }
  cache = { tasks:t.data||[], notes:n.data||[], topics:tp.data||[], lessons:l.data||[], resources:r.data||[], results:res.data||[], testAttempts:ta.data||[], pers:persRows||[], testStates:tqs.data||[], hidden:hh.data||[], hiddenCals:(typeof hc!=='undefined'?hc.data:null)||[], testSummaries:(typeof tsm!=='undefined'?tsm.data:null)||[], kanaRows:ks.data||[], jp:jpRes.data?.payload||null, testCounts:tc||{} };
  jpHoy = jpNew || null;
  kanaStats = {};
  (ks.data||[]).forEach(row => { kanaStats[row.kana] = { ok:row.ok, fail:row.fail, last_fail:row.last_fail, streak:row.streak||0, due:row.due||null }; });
  persSigned = {};
  const imgs = cache.pers.filter(r=>r.tipo==='imagen' && r.imagen_path).map(r=>r.imagen_path);
  if (imgs.length) {
    const { data: urls } = await sb.storage.from('personalizacion').createSignedUrls(imgs, 3600);
    (urls||[]).forEach(u => { if (u && u.path && u.signedUrl) persSigned[u.path] = u.signedUrl; });
  }
}

/* Arranque instantaneo: foto local de los datos de la ultima sesion. Se pinta al momento y Supabase sincroniza detras. */
const BOOT_KEY = 'sala_boot_v1';
function saveBootCache() {
  try {
    if (!session || !session.user) return;
    const c = Object.assign({}, cache); delete c.testStates;
    const txt = JSON.stringify({ u: session.user.id, ts: Date.now(), cache: c, jpHoy, instinctUso, seiEspacio, feed: CFG.DIARIO_FEED_URL || '' });
    if (txt.length < 3500000) localStorage.setItem(BOOT_KEY, txt); else localStorage.removeItem(BOOT_KEY);
  } catch(e) { try { localStorage.removeItem(BOOT_KEY); } catch(e2) {} }
}
function applyBootCache() {
  try {
    const o = JSON.parse(localStorage.getItem(BOOT_KEY) || 'null');
    if (!o || !session || !session.user || o.u !== session.user.id || !o.cache || !Array.isArray(o.cache.topics)) return false;
    cache = Object.assign({ testStates: [] }, cache, o.cache);
    jpHoy = o.jpHoy || null; instinctUso = o.instinctUso || null; seiEspacio = o.seiEspacio || null;
    if (o.feed) CFG.DIARIO_FEED_URL = o.feed;
    kanaStats = {};
    (cache.kanaRows || []).forEach(row => { kanaStats[row.kana] = { ok:row.ok, fail:row.fail, last_fail:row.last_fail, streak:row.streak||0, due:row.due||null }; });
    return true;
  } catch(e) { return false; }
}

/* Descarga bajo demanda: rellena la cache offline con todos los datos, con progreso.
   No guarda contrasenas ni tokens: solo respuestas de lectura (el SW excluye /auth/ y /storage/). */
let dlToastTimer = null;
function dlToast(msg, done) {
  let el = document.getElementById('dl-toast');
  if (!el) { el = document.createElement('div'); el.id = 'dl-toast'; el.setAttribute('role','status'); document.body.appendChild(el); }
  el.textContent = msg;
  el.classList.add('show');
  el.classList.toggle('ok', !!done);
  if (dlToastTimer) clearTimeout(dlToastTimer);
  if (done) dlToastTimer = setTimeout(() => el.classList.remove('show'), 4200);
}
async function prefetchOffline(btn) {
  if (!navigator.onLine || !session) { syncOnline(); return; }
  if (btn) btn.disabled = true;
  const simSubs = [...new Set(BANKS.map(b=>b.subject))];
  const total = dataQueryMakers.length + simSubs.length + (CFG.DIARIO_FEED_URL ? 1 : 0);
  let done = 0;
  dlToast('Descargando para uso sin conexión… 0/' + total);
  try {
    for (const make of dataQueryMakers) {
      const r = await make();
      if (r && r.error) throw r.error;
      done++;
      dlToast('Descargando para uso sin conexión… ' + done + '/' + total);
    }
    for (const s2 of simSubs) {
      await fetchAllQuestions(BANKS.filter(b=>b.subject===s2).map(b=>b.bank));
      done++;
      dlToast('Descargando para uso sin conexión… ' + done + '/' + total);
    }
    if (CFG.DIARIO_FEED_URL) {
      dlToast('Descargando para uso sin conexión… diario en audio');
      try {
        const eps = await fetchDiario() || [];
        const ac = await caches.open('sala-audio-v1');
        for (const ep of eps.slice(0, 10)) {
          try { const ar = await fetch(ep.url, { mode: 'no-cors' }); await ac.put(ep.url, ar); } catch(_) {}
        }
      } catch(_) {}
      done++;
    }
    dlToast('Listo · ya disponible sin conexión ✓', true);
  } catch(e) {
    dlToast('No se pudo completar la descarga', true);
  }
  if (btn) btn.disabled = !navigator.onLine;
}

/* ---------- Diario en audio (podcast privado de Instinct, 22-nov-2026) ----------
   Feed RSS privado: se lee de Supabase (sala_settings.diario_feed_url) tras el login. Reproductor simple dentro
   de SEI + opción de abrir en Apple Podcasts. Los audios se precargan con el
   botón de descarga offline (caché sala-audio-v1). En el repo solo va el URL del
   feed, nunca audios. No forma parte de la plantilla pública (es personal). */
let diarioItems = null, diarioIdx = 0;
function fmtFechaAudio(d) { try { return new Date(d).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' }); } catch(e) { return ''; } }
function parseFeed(xml) {
  const doc = new DOMParser().parseFromString(xml, 'text/xml');
  return [...doc.querySelectorAll('item')].map(it => ({
    title: (it.querySelector('title') && it.querySelector('title').textContent || '').trim() || 'Episodio',
    date: it.querySelector('pubDate') ? it.querySelector('pubDate').textContent : '',
    url: it.querySelector('enclosure') ? (it.querySelector('enclosure').getAttribute('url') || '') : '',
    dur: it.querySelector('duration') ? (it.querySelector('duration').textContent || '').trim() : ''
  })).filter(e => e.url);
}
async function fetchDiario() {
  if (!CFG.DIARIO_FEED_URL) return null;
  try {
    const r = await fetch(CFG.DIARIO_FEED_URL, { cache: 'no-store' });
    if (!r.ok) throw new Error('feed');
    const items = parseFeed(await r.text());
    try { localStorage.setItem('sala_diario_cache', JSON.stringify({ items, at: Date.now() })); } catch(e) {}
    return items;
  } catch(e) {
    try { const c = JSON.parse(localStorage.getItem('sala_diario_cache') || 'null'); return c && c.items ? c.items : null; } catch(e2) { return null; }
  }
}
async function openDiario() {
  let ov = document.getElementById('diario-ov');
  if (!ov) {
    ov = document.createElement('div');
    ov.id = 'diario-ov'; ov.className = 'diario-ov';
    document.body.appendChild(ov);
    ov.addEventListener('click', e => { if (e.target === ov) closeDiario(); });
  }
  ov.innerHTML = `<div class="diario"><div class="diario-head"><h3>Tu diario en audio</h3><button class="icon-btn" id="diario-x" aria-label="Cerrar">${ic('x',18)}</button></div><div class="diario-body"><div class="mut small" style="padding:12px 0">Cargando…</div></div></div>`;
  ov.style.display = 'flex';
  ov.querySelector('#diario-x').onclick = closeDiario;
  const body = ov.querySelector('.diario-body');
  if (!CFG.DIARIO_FEED_URL) {
    body.innerHTML = `<div class="empty">${ic('mic',26)}<div>Tu diario aún no está listo. En cuanto tenga su feed, aquí podrás escucharlo — también sin conexión si lo descargas.</div></div>`;
    return;
  }
  const items = await fetchDiario();
  if (!items || !items.length) { body.innerHTML = `<div class="empty">${ic('mic',26)}<div>No hay episodios todavía.</div></div>`; return; }
  diarioItems = items; diarioIdx = 0;
  paintDiario(body);
}
function paintDiario(body) {
  const it = diarioItems[diarioIdx];
  const pcast = 'pcast://' + String(CFG.DIARIO_FEED_URL).replace(/^https?:\/\//, '');
  body.innerHTML = `
    <div class="diario-now">
      <div class="kicker">${fmtFechaAudio(it.date)}${it.dur ? ' · ' + esc(it.dur) : ''}</div>
      <div class="diario-title">${esc(it.title)}</div>
      <audio id="diario-audio" controls preload="none" src="${esc(it.url)}"></audio>
    </div>
    <div class="diario-list">${diarioItems.map((e, i) => `<button class="diario-ep ${i === diarioIdx ? 'on' : ''}" data-ep="${i}"><span class="mut small">${fmtFechaAudio(e.date)}</span> · ${esc(e.title)}</button>`).join('')}</div>
    <div class="diario-foot">
      <a class="btn cta-ghost" href="${pcast}">${ic('mic',16)} Abrir en Apple Podcasts</a>
      <button class="link" id="diario-copy">Copiar enlace del feed</button>
    </div>`;
  body.querySelectorAll('[data-ep]').forEach(b => b.onclick = () => {
    diarioIdx = +b.dataset.ep; paintDiario(body);
    const a = body.querySelector('#diario-audio'); if (a) a.play().catch(() => {});
  });
  const cp = body.querySelector('#diario-copy');
  if (cp) cp.onclick = async () => { try { await navigator.clipboard.writeText(CFG.DIARIO_FEED_URL); cp.textContent = 'Copiado ✓'; } catch(e) { cp.textContent = CFG.DIARIO_FEED_URL; } };
}
function closeDiario() {
  const ov = document.getElementById('diario-ov');
  if (ov) { const a = ov.querySelector('audio'); if (a) a.pause(); ov.style.display = 'none'; }
}

const examInfo = (cfg = CFG.EXAM) => {
  const fecha = (cfg && cfg.date) ? new Date(cfg.date) : null;
  const dias = fecha ? Math.ceil((fecha - new Date())/86400000) : null;
  return { fecha, dias };
};
const langProgress = () => {
  const total = cache.lessons.length;
  const hechas = cache.lessons.filter(l => cache.results.some(r => r.lesson_id===l.id)).length;
  return { total, hechas };
};

/* ---------- Vistas ---------- */


/* ---------- Agenda (Google Calendar via RPC proxy en Postgres) ---------- */
const GCAL_CID = '767769165702-btgifgeq5iirc8gct7mm5r9mmpm978u1.apps.googleusercontent.com'; // tu Client ID de Google Cloud (ver README)
const GCAL_SCOPES = 'https://www.googleapis.com/auth/calendar.events https://www.googleapis.com/auth/calendar.calendarlist.readonly';
const oauthUrl = () => {
  const st = crypto.randomUUID();
  localStorage.setItem('salaCalState', st);
  return 'https://accounts.google.com/o/oauth2/v2/auth?client_id=' + GCAL_CID +
    '&redirect_uri=' + encodeURIComponent(location.origin + '/oauth-callback.html') +
    '&response_type=code&scope=' + encodeURIComponent(GCAL_SCOPES) +
    '&access_type=offline&prompt=consent&state=' + encodeURIComponent(st);
};
let cal = { connected: null, calendars: [], sel: JSON.parse(localStorage.getItem('salaCalSel') || 'null'), weekOff: 0, events: [], busy: false, detail: null, form: null };

async function calApi(action, payload = {}) {
  const { data, error } = await sb.rpc('calendar_api', { action, payload });
  if (error) return { error: error.message };
  if (data && data.error) return data;
  return (data && data.data !== undefined) ? data.data : data;
}
function calStart(off = 0) { const d = new Date(); d.setDate(d.getDate() + off * 7); d.setHours(0,0,0,0); return d; }
const calDayKey = d => d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0') + '-' + String(d.getDate()).padStart(2,'0');
const DOW = ['lunes','martes','miércoles','jueves','viernes','sábado','domingo'];
const evStart = ev => ev.start.dateTime ? new Date(ev.start.dateTime) : new Date(ev.start.date + 'T00:00:00');

async function agendaLoad(withCalendars) {
  if (cal.busy) return; cal.busy = true;
  /* 4.4.9 (1-dic, el usuario 19:13, "como que carga 2 veces"): al entrar en Agenda sin
     datos se pintaba dos veces (esqueleto "Cargando…" y, ~medio segundo después,
     la semana completa) y encima un scroll suave hasta hoy que se notaba como
     una tercera carga; y si la carga acababa estando en OTRA pestaña, también la
     repintaba. Ahora: busy se libera siempre (finally), el repintado solo toca la
     vista si estás en Agenda o Inicio, y el salto a hoy es instantáneo y solo
     estando en Agenda. */
  try {
    if (withCalendars || cal.connected === null) {
      const r = await calApi('list_calendars');
      if (r.error === 'calendar_no_conectado') { cal.connected = false; }
      else if (r.error) { cal.connected = 'error'; cal.errMsg = r.error; }
      else {
        cal.connected = true;
        cal.calendars = (r.items || []).map(c => ({ id: c.id, name: c.summary, color: c.backgroundColor || 'var(--t-acc2)', primary: !!c.primary }));
        /* Los 8 calendarios quedan fijos y siempre activos (petición del usuario,
           26-nov-2026): solo esos 8 se cargan y ya no se pueden ocultar. */
        cal.calendars = cal.calendars.filter(c => AG_CAL_FIJOS.includes((c.name || '').trim().toUpperCase()));
        cal.calendars.sort(calArcoiris);
        cal.sel = cal.calendars.map(c => c.id);
        localStorage.setItem('salaCalSel', JSON.stringify(cal.sel));
      }
    }
    if (cal.connected === true) {
      const m = calStart(cal.weekOff), e = new Date(m); e.setDate(e.getDate() + 7);
      const selCals = cal.calendars.filter(c => cal.sel.includes(c.id));
      const res = await Promise.all(selCals.map(async c => {
        const r = await calApi('list_events', { calendarId: c.id, timeMin: m.toISOString(), timeMax: e.toISOString() });
        return (r.items || []).map(ev => ({ ...ev, _cal: c }));
      }));
      cal.events = res.flat().sort((a,b) => (a.start.dateTime || a.start.date) > (b.start.dateTime || b.start.date) ? 1 : -1);
    }
  } catch (e) {
    if (cal.connected === null) { cal.connected = 'error'; cal.errMsg = 'sin conexión'; }
  } finally {
    cal.busy = false;
  }
  if (tab === 'agenda' || tab === 'hoy') render();
  if (tab === 'agenda' && cal.weekOff === 0 && !cal.focus) requestAnimationFrame(() => { const t = document.querySelector('.ag-today'); if (t) t.scrollIntoView({ block: 'start', behavior: 'auto' }); });
}

const hiddenSet = () => new Set(cache.hidden.map(r => r.event_key));

/* Los 8 calendarios de la Agenda, fijos (petición del usuario, 26-nov-2026); se muestran
   en orden arcoiris por su color (30-nov-2026). Cualquier otro calendario de su cuenta no se muestra. */
/* Orden arcoiris (petición del usuario, 30-nov-2026): rojo, naranja, amarillo, verde, azul, violeta, rosa,
   según el matiz (HSL) del color de cada calendario; los grises van al final. Empata por nombre. */
function calHue(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || '').trim()); if (!m) return 999;
  const n = parseInt(m[1], 16), r = (n >> 16 & 255) / 255, g = (n >> 8 & 255) / 255, b = (n & 255) / 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
  if (d < 0.08) return 999;
  let hh = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  hh *= 60; if (hh < 0) hh += 360;
  return hh;
}
const calArcoiris = (a, b) => (calHue(a.color) - calHue(b.color)) || String(a.name || '').localeCompare(String(b.name || ''), 'es');
const AG_CAL_FIJOS = ['AGENDA', 'DEPORTE', 'MÉDICOS', 'TAREAS', 'TRABAJO', 'VIAJES', 'COMIDAS', 'CLASE'];

/* Optimizar día (petición del usuario, 26-nov-2026): reparte las tareas pendientes
   en los huecos libres del día, entre el despertar y los eventos del calendario.
   Cada tarea ocupa un bloque de 25 min con 5 de descanso; lo que no cabe queda
   para otro hueco. Los bloques se pueden volcar al calendario AGENDA, con los
   títulos en mayúsculas como siempre. */
const OPT_CINTA_MIN = 120; /* MEJORA-02 (30-nov-2026): cinta estándar de 2 h; para volver a 1 h pon 60 */
const OPT_BLOQUE = 25, OPT_DESCANSO = 5, OPT_CAP = 22.5 * 60;
const optFmt = m => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
const optFmt2 = m => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

/* Ajustes SOLO de un día (sala_settings.opt_overrides, p. ej. {"AAAA-MM-DD":{"coche":"10:15","cocheMin":40}}):
   Coche fijo a esa hora, antes de Tapers. No cambia la rutina por defecto de los demás días. */
let optOvr = {};
function optPlan(dayOff, rot = 0) {
  const now = new Date();
  const nowM = now.getHours() * 60 + now.getMinutes();
  const day = new Date(); day.setDate(day.getDate() + dayOff);
  const k = calDayKey(day);
  const mins = d => d.getHours() * 60 + d.getMinutes();
  const dayBegin = new Date(day); dayBegin.setHours(0, 0, 0, 0);
  const dayEnd = new Date(dayBegin); dayEnd.setDate(dayEnd.getDate() + 1);
  /* Petición de el usuario (1-dic-2026): los eventos de todo el día (start.date sin hora,
     ej. SIMULACROS) son solo una marca del día, no ocupan 24 h: se ignoran al
     calcular huecos y se puede planificar encima. Solo bloquean los eventos con
     hora de inicio y fin (start.dateTime). */
  const evs = cal.events
    .filter(ev => ev.status !== 'cancelled' && ev.start && ev.end && ev.start.dateTime)
    .map(ev => {
      const from = new Date(ev.start.dateTime);
      const to = new Date(ev.end.dateTime || ev.end.date + 'T00:00:00');
      if (!(from < dayEnd && to > dayBegin)) return null;
      return { t: ev.summary || '(sin título)', s: Math.max(0, (from - dayBegin) / 60000),
        e: Math.min(1440, (to - dayBegin) / 60000), c: (ev._cal && ev._cal.name || '').toUpperCase() };
    })
    .filter(x => x && x.e > x.s)
    .sort((a, b) => a.s - b.s);
  const wake = evs.find(x => x.t.toUpperCase().includes('DESPERTAR'));
  let start;
  const rows = [];
  const extraBusy = [];
  const warnings = [];
  /* 5.0.8: de madrugada (hoy, antes de DESPERTARSE) el plan es el del día completo desde el despertar, no desde la hora actual. */
  const preWake = dayOff === 0 && !!wake && nowM < wake.s;
  const fullDay = dayOff !== 0 || preWake;
  start = !fullDay ? Math.ceil(nowM / 5) * 5 : (wake ? wake.e : 8 * 60);
  if (fullDay && wake) rows.push({ t1: wake.s, t2: wake.e, label: 'Despertar', tag: 'de Sueño', fix: true });
  // Reserve travel before placing routines, without moving any existing event.
  const curro = evs.find(x => x.c === 'TRABAJO');
  const ov = optOvr && optOvr[k] && optOvr[k].coche ? optOvr[k] : null;
  if (ov) {
    const [oh, om] = String(ov.coche).split(':').map(Number);
    const os = oh * 60 + om, oe = os + (Number(ov.cocheMin) || 40);
    if (os >= start) {
      if (evs.some(x => x.s < oe && x.e > os)) warnings.push('Coche a las ' + ov.coche + ' coincide con un evento de tu calendario.');
      rows.push({ t1: os, t2: oe, label: 'Coche', tag: 'solo este día · ' + (Number(ov.cocheMin) || 40) + ' min de trayecto', rutina: true, calName: 'AGENDA' });
      extraBusy.push([os, oe]);
    }
  }
  const hasTravel = !!ov || evs.some(x => /SALIR DE CASA|^\s*COCHE\s*$/i.test(x.t));
  if (curro && !hasTravel && curro.s - 90 >= start) {
    const ts = curro.s - 90, te = curro.s;
    if (!evs.some(x => x.s < te && x.e > ts)) {
      rows.push({ t1: ts, t2: te, label: 'Coche', tag: '1 h 30 antes del curro', rutina: true, calName: 'AGENDA' });
      extraBusy.push([ts, te]);
    } else warnings.push('El desplazamiento de 1 h 30 coincide con un evento: no se añade automáticamente.');
  }
  const firstGap = (from, dur, cap) => {
    let cursor = from;
    const occupied = evs.map(x => [x.s, x.e]).concat(extraBusy).sort((a,b) => a[0]-b[0]);
    for (const [bs, be] of occupied) {
      if (be <= cursor) continue;
      if (cursor + dur <= bs && cursor + dur <= cap) return cursor;
      cursor = Math.max(cursor, be);
    }
    return cursor + dur <= cap ? cursor : null;
  };
  /* Día con Coche fijo: se mantiene Cinta, Café, Tapers y solo la Cinta se acorta lo justo para que todo quepa antes de salir. */
  let cintaMin = OPT_CINTA_MIN, cintaNota = null;
  if (ov && fullDay) {
    const [oh2, om2] = String(ov.coche).split(':').map(Number);
    const need = Math.min(OPT_CINTA_MIN, (oh2 * 60 + om2) - start - 40);
    if (need < OPT_CINTA_MIN && need >= 30) { cintaMin = need; cintaNota = 'acortada a ' + need + ' min solo este día'; }
  }
  const routine = !fullDay ? [['Cinta', OPT_CINTA_MIN, 'DEPORTE', /CINTA/i]] : [
    ['Cinta', cintaMin, 'DEPORTE', /CINTA/i],
    ['Café', 10, 'COMIDAS', /CAF[EÉ]/i],
    ['Tapers', 30, 'COMIDAS', /PREPARAR LA COMIDA|T[AÁ]PER|T[AÁ]PPER/i]
  ];
  let routineCursor = start;
  for (const [label, dur, calName, pattern] of routine) {
    const existing = evs.find(x => pattern.test(x.t));
    if (existing) { routineCursor = Math.max(routineCursor, existing.e); continue; }
    const rs = firstGap(routineCursor, dur, label === 'Cinta' ? 21 * 60 : OPT_CAP);
    if (rs === null) { warnings.push(label === 'Cinta' ? 'No hay un hueco de 2 h para la cinta antes de las 21:00. No se recorta ni se añade.' : 'No cabe ' + label.toLowerCase() + ' sin pisar tus eventos.'); continue; }
    rows.push({ t1: rs, t2: rs + dur, label, tag: label === 'Cinta' && cintaNota ? cintaNota : 'rutina', rutina: true, calName });
    extraBusy.push([rs, rs + dur]);
    routineCursor = rs + dur;
  }
  const busy = evs.filter(x => x.e > start && x.s < OPT_CAP)
    .concat(extraBusy.map(([s, e]) => ({ s, e, t: null })))
    .sort((a, b) => a.s - b.s);
  const gaps = [];
  let cur = start;
  for (const x of busy) { if (x.s > cur) gaps.push([cur, Math.min(x.s, OPT_CAP)]); cur = Math.max(cur, x.e); }
  if (cur < OPT_CAP) gaps.push([cur, OPT_CAP]);
  const tareas = cache.tasks.filter(t => !t.done);
  const n = tareas.length;
  const orden = n ? rot % n : 0;
  const pend = orden ? tareas.slice(orden).concat(tareas.slice(0, orden)) : tareas;
  let ti = 0, placed = 0, libre = 0;
  for (const [ga, gb] of gaps) {
    libre += gb - ga;
    let c2 = ga;
    while (ti < pend.length && c2 + OPT_BLOQUE <= gb) {
      const t = pend[ti++];
      rows.push({ t1: c2, t2: c2 + OPT_BLOQUE, label: t.title, tag: t.area[0].toUpperCase() + t.area.slice(1), taskId: t.id, area: t.area });
      c2 += OPT_BLOQUE + OPT_DESCANSO;
      placed++;
    }
    if (gb - c2 >= 20) rows.push({ t1: c2, t2: gb, label: 'Libre', tag: 'margen', fix: true });
  }
  for (const x of busy) { if (x.t) rows.push({ t1: x.s, t2: x.e, label: x.t, tag: 'de tu calendario', fix: true }); }
  rows.sort((a, b) => a.t1 - b.t1 || (a.fix ? 1 : 0) - (b.fix ? 1 : 0));
  if (n > 0 && placed === 0 && !rows.some(r => r.rutina) && !warnings.length) return null;
  const diaLbl = dayOff === 0 ? 'hoy' : 'mañana ' + day.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'short' });
  const lh = Math.floor(libre / 60), lm = libre % 60;
  const libreTxt = lh && lm ? `${lh} h ${String(lm).padStart(2, '0')}` : (lh ? `${lh} h` : `${lm} min`);
  const libreW = (lh ? lh : lm) === 1 ? 'libre' : 'libres';
  const title = dayOff === 0 ? 'Tu plan para hoy' : 'Tu plan para mañana';
  const sub = n === 0
    ? `No tienes tareas pendientes: ${diaLbl} tienes ${libreTxt} ${libreW} entre tus eventos.`
    : `${diaLbl[0].toUpperCase() + diaLbl.slice(1)} tienes ${libreTxt} ${libreW} entre tus eventos. Esta propuesta coloca ${placed} de ${n === 1 ? 'tu única tarea pendiente' : 'tus ' + n + ' tareas pendientes'} con sus horas:`;
  return { dayOff, dayKey: k, rot, title, sub, rows, warnings, placed, unplaced: n - placed, noTasks: n === 0, creatable: rows.some(r => r.taskId || r.rutina), created: false, msg: '' };
}

function vOptPlan() {
  const p = cal.plan;
  const row = r => `<div style="display:flex;align-items:baseline;gap:10px;padding:8px 0;border-bottom:1px solid var(--line)">
    <div style="flex:none;width:86px;font-size:12.5px;font-weight:700;color:${r.fix ? 'var(--mut)' : 'var(--acc)'}">${r.fix ? optFmt(r.t1) : optFmt(r.t1) + '–' + optFmt(r.t2)}</div>
    <div style="font-size:14px;line-height:1.35">${esc(r.label)}${r.tag ? ` <span style="font-size:11px;color:var(--mut)">${esc(r.tag)}</span>` : ''}</div></div>`;
  return `<div class="card rise" id="ag-opt-card" style="margin-bottom:10px">
    <b>${esc(p.title)}</b>
    <div class="mut small" style="margin:4px 0 8px;line-height:1.45">${esc(p.sub)}</div>
    ${(p.warnings || []).map(w => `<div class="notice">${esc(w)}</div>`).join('')}
    ${p.unverified ? `<div class="notice">Una creación no pudo confirmarse. No repitas Aceptar. Puedes deshacer los bloques confirmados; el bloque incierto requiere comprobar el calendario.</div>` : ''}
    ${p.rows.map(row).join('')}
    ${p.unplaced ? `<div class="mut small" style="margin-top:6px">No han cabido ${p.unplaced} tarea${p.unplaced === 1 ? '' : 's'}; se quedan en tu lista para otro hueco.</div>` : ''}
    <div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap">
      <button class="btn primary grow" id="ag-opt-add" ${p.created || p.unverified || !p.creatable ? 'disabled' : ''}>${p.created ? ic('check', 15, 2) + ' Aceptado' : ic('check', 15, 2) + ' Aceptar'}</button>
      <button class="btn ghost" id="ag-opt-again" ${p.unverified ? 'disabled' : ''}>Otra propuesta</button>
      <button class="btn ghost" id="ag-opt-close" ${p.unverified ? 'disabled' : ''}>Cerrar</button>
    </div>
    ${!p.creatable ? `<div class="mut small" style="margin-top:8px">Hoy no hay bloques que volcar. Cuando el plan lleve tareas o rutina, Aceptar los crea de verdad en tu Google Calendar, cada tarea en el calendario de su categoría (Trabajo, Clase o Tareas) y Salir de casa en Agenda, y salen también aquí en la Agenda.</div>` : ''}
    ${p.creados && p.creados.length ? `<button class="btn ghost block" id="ag-opt-undo" style="margin-top:8px">Deshacer (quita los ${p.creados.length} bloques del calendario)</button>` : ''}
    ${p.undone ? `<div class="mut small" style="margin-top:8px">Deshecho: los bloques creados ya no están en tu calendario.</div>` : ''}
    <div class="mut small" id="ag-opt-msg" style="margin-top:6px"></div>
  </div>`;
}

/* Cada tarea va al calendario de su categoría (petición del usuario, 26-nov-2026):
   trabajo → TRABAJO, estudios → CLASE, personal → TAREAS; si falta alguno, AGENDA. */
/* Reglas de el usuario (30-nov-2026): categoría elegida por él (trabajo → TRABAJO, estudios → CLASE, personal → TAREAS, que es un sitio o una actividad concreta); AGENDA = organización, desplazamientos (salir de casa) y transiciones entre unas cosas y otras. */
const OPT_AREA_CAL = { trabajo: 'TRABAJO', estudios: 'CLASE', personal: 'TAREAS' };
function optCalFor(area) {
  const byName = n => cal.calendars.find(c => (c.name || '').trim().toUpperCase() === n);
  return byName(OPT_AREA_CAL[area] || '') || byName('AGENDA') || cal.calendars.find(c => c.primary) || cal.calendars[0];
}

const optRecoveryKey = () => 'sei_opt_recovery:' + (session && session.user ? session.user.id : 'anon');
function optStoreRecovery(p) {
  try { localStorage.setItem(optRecoveryKey(), JSON.stringify(p)); } catch (e) {}
}
function optClearRecovery() { try { localStorage.removeItem(optRecoveryKey()); } catch (e) {} }
function optLoadRecovery() {
  try { const p = JSON.parse(localStorage.getItem(optRecoveryKey()) || 'null'); return p && p.rows && p.unverified ? p : null; } catch(e) { return null; }
}

async function optAddToCalendar(btn) {
  const p = cal.plan;
  if (!p || p.created || !p.creatable) return;
  if (p.unverified) { const m = document.getElementById('ag-opt-msg'); if (m) m.textContent = 'Una creación quedó sin confirmar. Comprueba el calendario antes de generar o aceptar otro plan.'; return; }
  const say = (t, ok) => { const m = document.getElementById('ag-opt-msg'); if (m) { m.textContent = t; m.style.color = ok === false ? 'var(--danger)' : 'var(--ok)'; } };
  if (!cal.calendars.length) { say('No se encontraron tus calendarios.', false); return; }
  btn.disabled = true;
  const day = new Date(); day.setDate(day.getDate() + p.dayOff);
  const k = p.dayKey || calDayKey(day);
  if (k < calDayKey(new Date())) { say('Este plan ya es de un día pasado. Genera otro antes de aceptarlo.', false); btn.disabled = false; return; }
  const bloques = p.rows.filter(r => r.taskId || r.rutina);
  say('Creando los bloques en tu Google Calendar…', true);
  const usados = new Set();
  const creados = p.creados || (p.creados = []);
  p.undone = false;
  for (let rowIndex = 0; rowIndex < bloques.length; rowIndex++) {
    const r = bloques[rowIndex];
    if (creados.some(x => x.rowIndex === rowIndex)) continue;
    const destino = r.rutina
      ? (cal.calendars.find(c => (c.name || '').trim().toUpperCase() === (r.calName || 'AGENDA')) || cal.calendars.find(c => (c.name || '').trim().toUpperCase() === 'AGENDA') || cal.calendars.find(c => c.primary) || cal.calendars[0])
      : optCalFor(r.area);
    usados.add(destino.name);
    const ev = { summary: r.label.toUpperCase(),
      start: { dateTime: k + 'T' + optFmt2(r.t1) + ':00', timeZone: 'Europe/Madrid' },
      end:   { dateTime: k + 'T' + optFmt2(r.t2) + ':00', timeZone: 'Europe/Madrid' } };
    p.unverified = true; optStoreRecovery(p);
    let res;
    try { res = await calApi('create_event', { calendarId: destino.id, event: ev }); }
    catch (e) { p.unverified = true; }
    if (!res || res.error || !res.id) {
      // A missing response is not proof that Google did not create the event.
      p.unverified = true;
      render();
      say('No se pudo confirmar «' + r.label + '». Se conservan ' + creados.length + ' bloques confirmados para Deshacer. No vuelvas a aceptar sin revisar el calendario.', false);
      return;
    }
    creados.push({ calendarId: destino.id, eventId: res.id, rowIndex });
    optStoreRecovery(p);
  }
  if (creados.length !== bloques.length) { say('Se crearon los bloques, pero no pude anotar sus referencias: Deshacer no estará disponible esta vez.', false); }
  p.created = true;
  p.unverified = false;
  optClearRecovery();
  p.undone = false;
  p.creados = creados;
  say(`Listo: ${bloques.length} bloque${bloques.length === 1 ? '' : 's'} en ${[...usados].join(', ')}; los ves aquí en la Agenda y en tu Google Calendar.`, true);
  btn.innerHTML = ic('check', 15, 2) + ' Aceptado';
  try { await agendaLoad(false); } catch (e) {}
}

/* Deshacer (petición del usuario, 26-nov-2026): cancela en Google Calendar los
   bloques que creó Aceptar; al cancelarse allí desaparecen también de SEI. */
async function optUndo(btn) {
  const p = cal.plan;
  if (!p || !p.creados || !p.creados.length) return;
  const say = (t, ok) => { const m = document.getElementById('ag-opt-msg'); if (m) { m.textContent = t; m.style.color = ok === false ? 'var(--danger)' : 'var(--ok)'; } };
  btn.disabled = true;
  say('Quitando los bloques de tu Google Calendar…', true);
  const remaining = [];
  for (const c of p.creados) {
    try {
      const res = await calApi('update_event', { calendarId: c.calendarId, eventId: c.eventId, event: { status: 'cancelled' } });
      if (!res || res.error) remaining.push(c);
    } catch (e) { remaining.push(c); }
  }
  p.creados = remaining;
  p.created = false;
  p.undone = remaining.length === 0;
  // Un Deshacer limpio también resuelve la incertidumbre: solo queda
  // recuperación pendiente si algún bloque no se pudo cancelar.
  p.unverified = remaining.length > 0;
  if (p.unverified) optStoreRecovery(p); else optClearRecovery();
  if (remaining.length) {
    render(); say((remaining.length === 1 ? 'Queda 1 bloque' : 'Quedan ' + remaining.length + ' bloques') + ' sin confirmar como borrado' + (remaining.length === 1 ? '' : 's') + '. Deshacer vuelve a intentar solo esos.', false); return;
  }

  try { await agendaLoad(false); } catch (e) {}
  render();
}

function vAgenda() {
  if (!cal.plan) cal.plan = optLoadRecovery();
  if (cal.connected === null) { agendaLoad(true); return header('Agenda', 'Tu Google Calendar') + `<div class="card rise"><div class="sub">Cargando…</div></div>`; }
  if (cal.connected === 'error') return header('Agenda', 'Tu Google Calendar') +
    `<div class="card rise"><h3>Error</h3><div class="sub">${esc(cal.errMsg || 'desconocido')}</div>
     <button class="btn block" id="ag-retry" style="margin-top:12px">Reintentar</button></div>`;
  if (cal.connected === false) return header('Agenda', 'Tu Google Calendar') +
    `<div class="card rise"><h3>Conecta tu calendario</h3>
     <div class="sub">Ve y gestiona los eventos de tus calendarios de Google sin salir de SEI. Solo tú ves esto.</div>
     <button class="btn primary block" id="ag-connect" style="margin-top:14px">Conectar Google Calendar</button></div>`;

  const m = calStart(cal.weekOff);
  const days = Array.from({length: 7}, (_, i) => { const d = new Date(m); d.setDate(d.getDate() + i); return d; });
  const range = days[0].toLocaleDateString('es-ES', { day: 'numeric', month: 'short' }) + ' - ' + days[6].toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
  /* Los chips no se pueden quitar; pulsarlos lleva al próximo evento de ese
     calendario. */
  const chipStyle = c => `background:linear-gradient(100deg,${esc(c.color)}e0,${esc(c.color)}59);border-color:${esc(c.color)};color:#fff;text-shadow:0 1px 3px rgba(0,0,0,.4)`;
  const calsOrdenados = [...cal.calendars].sort(calArcoiris);
  const chips = calsOrdenados.map(c =>
    `<button class="chip ag-chip on" data-calchip="${esc(c.id)}" style="${chipStyle(c)}">${esc(c.name)}</button>`).join('');
  let out = header('Agenda', range,
    `<button class="icon-btn" id="ag-imp" title="Tareas importantes">${ic('target')}</button>` +
    `<button class="icon-btn" id="ag-new" title="Nuevo evento">${ic('plus')}</button>`);
  out += `<div class="ag-weeknav rise">
      <button class="icon-btn" id="ag-prev"${cal.weekOff === 0 ? ' disabled style="opacity:.35"' : ''}>${ic('back')}</button>
      <button class="btn ghost" id="ag-today">Hoy</button>
      <button class="icon-btn" id="ag-next" style="transform:scaleX(-1)">${ic('back')}</button>
      <button class="btn ghost" id="ag-disc" style="margin-left:auto">Desconectar</button>
    </div>`;
  out += `<div class="rise" style="display:flex;gap:8px;margin-bottom:8px"><button class="btn primary grow" id="ag-opt-man">${ic('sparkle', 16, 1.8)} Optimizar mañana</button><button class="btn ghost grow" id="ag-opt">${ic('sparkle', 16, 1.8)} Optimizar hoy</button></div>`;
  if (cal.plan) out += vOptPlan();
  out += `<div class="chips ag-chips rise">${chips}</div>`;
  const hkeys = hiddenSet();
  if (cache.hidden.length) out += `<button class="btn ghost block rise" id="ag-hidden-toggle" style="margin-bottom:8px">${cal.showHidden ? 'Volver a ocultarlos' : `Ver eventos ocultos en SEI (${cache.hidden.length})`}</button>`;
  const todayK = calDayKey(new Date());
  for (const d of days) {
    const k = calDayKey(d);
    const evs = cal.events.filter(ev => calDayKey(evStart(ev)) === k && (cal.showHidden || !hkeys.has(ev._cal.id + '|' + ev.id)));
    if (!evs.length && k !== todayK && !(cal.focus && cal.focus.k === k)) continue;
    out += `<div class="ag-day rise ${k === todayK ? 'ag-today' : ''}" data-day="${k}">
      <div class="ag-dayhead">${DOW[(d.getDay()+6)%7]} <span>${d.getDate()}</span>${k === todayK ? ' <span class="ag-hoypill">hoy</span>' : ''}</div>
      ${evs.length ? evs.map(ev => {
        const time = ev.start.dateTime
          ? new Date(ev.start.dateTime).toLocaleTimeString('es-ES',{hour:'2-digit',minute:'2-digit'}) +
            ' - ' + new Date(ev.end.dateTime).toLocaleTimeString('es-ES',{hour:'2-digit',minute:'2-digit'})
          : 'Todo el día';
        return `<button class="ag-ev ag-ev-cal ${hkeys.has(ev._cal.id + '|' + ev.id) ? 'ag-ev-off' : ''}" data-ev="${esc(ev._cal.id)}|${esc(ev.id)}"
          style="background:linear-gradient(100deg,${esc(ev._cal.color)}4d,${esc(ev._cal.color)}1f 68%,${esc(ev._cal.color)}0a);border-color:${esc(ev._cal.color)}73">
          <span class="ag-ev-main"><b>${esc(ev.summary || '(sin título)')}</b><small>${time} · ${esc(ev._cal.name)}</small></span>
          ${ic('chev', 16)}</button>`;
      }).join('') : '<div class="sub" style="padding:2px 4px 8px">Sin eventos</div>'}
    </div>`;
  }
  if (cal.detail) out += vAgendaDetail();
  if (cal.form) out += vAgendaForm();
  if (cal.showImp) out += vTareasImp();
  return out;
}

function vAgendaDetail() {
  const ev = cal.detail;
  const when = ev.start.dateTime
    ? evStart(ev).toLocaleDateString('es-ES',{weekday:'long',day:'numeric',month:'long'}) + ', ' +
      new Date(ev.start.dateTime).toLocaleTimeString('es-ES',{hour:'2-digit',minute:'2-digit'}) + ' - ' +
      new Date(ev.end.dateTime).toLocaleTimeString('es-ES',{hour:'2-digit',minute:'2-digit'})
    : evStart(ev).toLocaleDateString('es-ES',{weekday:'long',day:'numeric',month:'long'}) + ' (todo el día)';
  return `<div class="ag-overlay" id="ag-overlay"><div class="card ag-panel rise">
    <h3>${esc(ev.summary || '(sin título)')}</h3>
    <div class="sub">${when}</div>
    <div class="sub" style="margin-top:6px"><span class="ag-calpill" style="background:linear-gradient(100deg,${esc(ev._cal.color)}d9,${esc(ev._cal.color)}4d);border:1px solid ${esc(ev._cal.color)}">${esc(ev._cal.name)}</span></div>
    ${ev.location ? `<div class="sub" style="margin-top:4px">${esc(ev.location)}</div>` : ''}
    ${ev.description ? `<div class="ag-desc">${esc(ev.description)}</div>` : ''}
    <div class="ag-actions">
      <button class="btn" id="ag-edit">Editar</button>
      <button class="btn ghost" id="ag-toimp" title="Cuenta atrás en Tareas importantes">${ic('target',15,2)} A importante</button>
      ${hiddenSet().has(ev._cal.id + '|' + ev.id)
        ? `<button class="btn" id="ag-unhide">Mostrar de nuevo</button>`
        : `<button class="btn ghost" id="ag-hide">Ocultar en SEI</button>`}
      <button class="btn ghost" id="ag-close">Cerrar</button>
    </div>
    <div class="mut small" style="margin-top:8px">Ocultar solo afecta a SEI; tu Google Calendar no cambia.</div></div></div>`;
}

/* Menú "Tareas importantes" (4.3): lista con cuenta atrás, añadir y quitar. */
function vTareasImp() {
  const lista = [...(tareasImp || [])].sort((a, b) => a.fecha < b.fecha ? -1 : 1);
  return `<div class="ag-overlay" id="ag-overlay"><div class="card ag-panel rise">
    <h3>Tareas importantes</h3>
    <div class="sub">Fechas clave con cuenta atrás. La más próxima sale también en el Inicio.</div>
    ${lista.length ? lista.map(t => { const d = tiDias(t); return `<div class="card task" style="margin-top:8px">
      <span class="mz-dot" style="background:${d < 0 ? 'var(--mut)' : d <= 7 ? 'var(--danger)' : d <= 30 ? '#fdba74' : 'var(--acc)'}"></span>
      <div class="grow txt"><b>${esc(t.titulo)}</b>
      <div class="mut small">${new Date(t.fecha + 'T00:00:00').toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' })}${t.nota ? ' · ' + esc(t.nota) : ''}</div></div>
      <span class="pill ${d < 0 ? '' : 'warn'}">${d < 0 ? 'pasada' : d === 0 ? '¡hoy!' : d === 1 ? '1 día' : d + ' días'}</span>
      <button class="icon-btn" data-ti-del="${esc(t.id)}" title="Quitar">${ic('trash', 15)}</button>
    </div>`; }).join('') : '<div class="empty" style="margin-top:8px">Ninguna todavía.</div>'}
    <div class="lab" style="margin:14px 0 6px">Añadir</div>
    <input id="ti-titulo" placeholder="Nombre (ej.: Examen de Marketing)" style="margin-bottom:8px">
    <input id="ti-fecha" type="date" style="margin-bottom:10px">
    <button class="btn primary block" id="ti-add">${ic('plus', 15, 2)} Añadir tarea importante</button>
    <button class="btn ghost block" id="ti-close" style="margin-top:8px">Cerrar</button>
  </div></div>`;
}

function vAgendaForm() {
  const f = cal.form;
  const opts = cal.calendars.map(c => `<option value="${esc(c.id)}" ${c.id===f.calendarId?'selected':''}>${esc(c.name)}</option>`).join('');
  return `<div class="ag-overlay" id="ag-overlay"><div class="card ag-panel rise">
    <h3>${f.id ? 'Editar evento' : 'Nuevo evento'}</h3>
    <input class="inp" id="agf-title" placeholder="Título" value="${esc(f.summary || '')}">
    <select class="inp" id="agf-cal">${opts}</select>
    <input class="inp" id="agf-date" type="date" value="${esc(f.date)}">
    <label class="ag-allday"><input type="checkbox" id="agf-allday" ${f.allDay ? 'checked' : ''}> Todo el día</label>
    <div class="ag-times ${f.allDay ? 'ag-hidden' : ''}" id="agf-times">
      <input class="inp" id="agf-start" type="time" value="${esc(f.start || '09:00')}">
      <input class="inp" id="agf-end" type="time" value="${esc(f.end || '10:00')}">
    </div>
    <textarea class="inp" id="agf-desc" placeholder="Descripción (opcional)">${esc(f.description || '')}</textarea>
    <div class="ag-actions">
      <button class="btn primary" id="ag-save">${f.id ? 'Guardar cambios' : 'Crear evento'}</button>
      <button class="btn ghost" id="ag-close">Cancelar</button>
    </div></div></div>`;
}

function bindAgenda() {
  const retry = document.getElementById('ag-retry');
  if (retry) retry.onclick = () => { cal.connected = null; render(); };
  const conn = document.getElementById('ag-connect');
  if (conn) conn.onclick = () => { location.href = oauthUrl(); };
  /* Los chips ya no quitan calendarios: llevan al próximo evento de esa
     categoría dentro de la semana visible (petición del usuario, 26-nov-2026). */
  /* 5.0.5: llegada desde el widget de tarea importante de Inicio: baja al día de la
     tarea y resalta su evento (con su hora) si hay uno con ese nombre; si no, el día. */
  if (cal.focus && !cal.busy && cal.connected === true) {
    const f = cal.focus; cal.focus = null;
    const nz = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();
    const words = nz(f.titulo).split(/[^A-Z0-9]+/).filter(w => w.length >= 4);
    const dayEl = app.querySelector('[data-day="' + f.k + '"]');
    const evEl = dayEl && [...dayEl.querySelectorAll('[data-ev]')].find(b => { const s = nz(b.querySelector('b') && b.querySelector('b').textContent); return words.some(w => s.includes(w)); });
    const el = evEl || (dayEl && dayEl.querySelector('.ag-dayhead'));
    if (el) {
      el.scrollIntoView({ block: 'center', behavior: 'auto' });
      el.style.outline = '2px solid var(--acc)'; el.style.borderRadius = '12px';
      setTimeout(() => { el.style.outline = ''; }, 3200);
    }
  }
  app.querySelectorAll('[data-calchip]').forEach(b => b.onclick = () => {
    const id = b.dataset.calchip;
    const el = [...app.querySelectorAll('[data-ev]')].find(e => (e.dataset.ev || '').startsWith(id + '|'));
    if (el) {
      el.scrollIntoView({ block: 'center', behavior: 'smooth' });
      el.style.outline = '2px solid var(--acc)';
      el.style.borderRadius = '12px';
      setTimeout(() => { el.style.outline = ''; }, 1600);
    } else {
      b.style.opacity = '.45';
      setTimeout(() => { b.style.opacity = ''; }, 500);
    }
  });
  const prev = document.getElementById('ag-prev'), next = document.getElementById('ag-next'), today = document.getElementById('ag-today');
  if (prev) prev.onclick = () => { cal.weekOff = Math.max(0, cal.weekOff - 1); cal.plan = null; agendaLoad(false); };
  if (next) next.onclick = () => { cal.weekOff++; cal.plan = null; agendaLoad(false); };
  if (today) today.onclick = () => { cal.weekOff = 0; cal.plan = null; agendaLoad(false); };
  /* Optimizar día: dos opciones, hoy y mañana (petición del usuario, 30-nov-2026). Trae antes los
     eventos del día elegido por si no están en la semana que se ve en pantalla. */
  const optRun = async (dayOff, btn) => {
    if (!cal.plan) cal.plan = optLoadRecovery();
    if (cal.plan && cal.plan.unverified) { const m = document.getElementById('ag-opt-msg'); if (m) m.textContent = 'Primero hay que comprobar la creación pendiente en el calendario.'; return; }
    const txt = btn.innerHTML; btn.disabled = true; btn.textContent = 'Mirando tus huecos…';
    try {
      const d0 = new Date(); d0.setDate(d0.getDate() + dayOff); d0.setHours(0, 0, 0, 0);
      const d1 = new Date(d0); d1.setDate(d1.getDate() + 1);
      const res = await Promise.all(cal.calendars.map(async c => {
        const r = await calApi('list_events', { calendarId: c.id, timeMin: d0.toISOString(), timeMax: d1.toISOString() });
        if (!r || r.error || (r.items != null && !Array.isArray(r.items))) throw new Error('No se pudo comprobar el calendario');
        return (r.items || []).map(ev => ({ ...ev, _cal: c }));
      }));
      const dayKey = calDayKey(d0);
      cal.events = cal.events.filter(ev => calDayKey(evStart(ev)) !== dayKey).concat(res.flat());
    } catch (e) {
      btn.textContent = 'No se pudo comprobar el día. Reintentar'; btn.disabled = false; return;
    }
    const p = optPlan(dayOff, 0);
    if (!p) { btn.textContent = dayOff ? 'Mañana no hay huecos' : 'Hoy no hay huecos'; setTimeout(() => { btn.innerHTML = txt; btn.disabled = false; }, 2500); return; }
    cal.plan = p; btn.innerHTML = txt; btn.disabled = false; render();
  };
  const opt = document.getElementById('ag-opt');
  if (opt) opt.onclick = () => optRun(0, opt);
  const optMan = document.getElementById('ag-opt-man');
  if (optMan) optMan.onclick = () => optRun(1, optMan);
  const optAdd = document.getElementById('ag-opt-add');
  if (optAdd) optAdd.onclick = () => optAddToCalendar(optAdd);
  const optAgain = document.getElementById('ag-opt-again');
  if (optAgain) optAgain.onclick = () => { const p = cal.plan; cal.plan = optPlan(p.dayOff, (p.rot || 0) + 1) || p; render(); };
  const optClose = document.getElementById('ag-opt-close');
  if (optClose) optClose.onclick = () => { cal.plan = null; render(); };
  const optUndoBtn = document.getElementById('ag-opt-undo');
  if (optUndoBtn) optUndoBtn.onclick = () => optUndo(optUndoBtn);
  const disc = document.getElementById('ag-disc');
  if (disc) disc.onclick = async () => {
    if (!confirm('¿Desconectar Google Calendar? Se borrará el token guardado y SEI dejará de acceder a tu calendario. Tus eventos no se tocan.')) return;
    const r = await calApi('disconnect');
    if (r && r.error) { alert('Error: ' + r.error); return; }
    cal.connected = false; cal.calendars = []; cal.sel = null; cal.events = []; cal.weekOff = 0;
    localStorage.removeItem('salaCalSel');
    render();
  };
  const imp = document.getElementById('ag-imp');
  if (imp) imp.onclick = () => { if (tareasImp === null) tareasImp = []; cal.showImp = true; render(); };
  const tiC = document.getElementById('ti-close');
  if (tiC) tiC.onclick = () => { cal.showImp = false; render(); };
  const tiA = document.getElementById('ti-add');
  if (tiA) tiA.onclick = async () => {
    const t = (document.getElementById('ti-titulo').value || '').trim();
    const f = document.getElementById('ti-fecha').value;
    if (!t || !f) { alert('Ponle nombre y fecha.'); return; }
    if (tareasImp === null) tareasImp = [];
    if (tareasImp.some(x => x.fecha === f && x.titulo.toLowerCase() === t.toLowerCase())) { alert('Esa ya está apuntada.'); return; }
    tareasImp.push({ id: 'ti-' + Date.now().toString(36), titulo: t, fecha: f });
    tiA.disabled = true; await tiSave(); render();
  };
  app.querySelectorAll('[data-ti-del]').forEach(b => b.onclick = async () => {
    tareasImp = (tareasImp || []).filter(x => x.id !== b.dataset.tiDel);
    b.disabled = true; await tiSave(); render();
  });
  const toimp = document.getElementById('ag-toimp');
  if (toimp) toimp.onclick = async () => {
    const ev = cal.detail; if (!ev) return;
    if (tareasImp === null) tareasImp = [];
    const f = calDayKey(evStart(ev)), t = ev.summary || '(sin título)';
    if (!tareasImp.some(x => x.fecha === f && x.titulo === t)) {
      tareasImp.push({ id: 'ti-' + Date.now().toString(36), titulo: t, fecha: f });
      await tiSave();
    }
    cal.detail = null; cal.showImp = true; render();
  };
  const nw = document.getElementById('ag-new');
  if (nw) nw.onclick = () => {
    cal.detail = null;
    cal.form = { id: null, summary: '', calendarId: (cal.calendars.find(c=>c.primary)||cal.calendars[0]||{}).id,
      date: calDayKey(new Date()), start: '09:00', end: '10:00', allDay: false, description: '' };
    render();
  };
  app.querySelectorAll('[data-ev]').forEach(b => b.onclick = () => {
    const [cid, eid] = b.dataset.ev.split('|');
    cal.detail = cal.events.find(ev => ev.id === eid && ev._cal.id === cid) || null;
    cal.form = null; render();
  });
  const close = document.getElementById('ag-close');
  if (close) close.onclick = () => { cal.detail = null; cal.form = null; render(); };
  const ov = document.getElementById('ag-overlay');
  if (ov) ov.onclick = e => { if (e.target === ov) { cal.detail = null; cal.form = null; cal.showImp = false; render(); } };
  const hide = document.getElementById('ag-hide');
  if (hide) hide.onclick = async () => {
    const ev = cal.detail;
    const key = ev._cal.id + '|' + ev.id;
    hide.disabled = true;
    const { error } = await sb.from('agenda_hidden').insert({ event_key: key, title: ev.summary || '' });
    if (error) { hide.disabled = false; alert('Error: ' + error.message); return; }
    cache.hidden.push({ event_key: key, title: ev.summary || '' });
    cal.detail = null; render();
  };
  const unhide = document.getElementById('ag-unhide');
  if (unhide) unhide.onclick = async () => {
    const ev = cal.detail;
    const key = ev._cal.id + '|' + ev.id;
    unhide.disabled = true;
    const { error } = await sb.from('agenda_hidden').delete().eq('event_key', key);
    if (error) { unhide.disabled = false; alert('Error: ' + error.message); return; }
    cache.hidden = cache.hidden.filter(r => r.event_key !== key);
    cal.detail = null; render();
  };
  const ht = document.getElementById('ag-hidden-toggle');
  if (ht) ht.onclick = () => { cal.showHidden = !cal.showHidden; render(); };
  const allday = document.getElementById('agf-allday');
  if (allday) allday.onchange = () => document.getElementById('agf-times').classList.toggle('ag-hidden', allday.checked);
  const edit = document.getElementById('ag-edit');
  if (edit) edit.onclick = () => {
    const ev = cal.detail;
    cal.form = { id: ev.id, calendarId: ev._cal.id, summary: ev.summary || '',
      date: calDayKey(evStart(ev)),
      start: ev.start.dateTime ? new Date(ev.start.dateTime).toLocaleTimeString('es-ES',{hour:'2-digit',minute:'2-digit',hour12:false}) : '09:00',
      end: ev.end.dateTime ? new Date(ev.end.dateTime).toLocaleTimeString('es-ES',{hour:'2-digit',minute:'2-digit',hour12:false}) : '10:00',
      allDay: !ev.start.dateTime, description: ev.description || '' };
    cal.detail = null; render();
  };
  const save = document.getElementById('ag-save');
  if (save) save.onclick = async () => {
    const summary = document.getElementById('agf-title').value.trim();
    if (!summary) { document.getElementById('agf-title').focus(); return; }
    const calendarId = document.getElementById('agf-cal').value;
    const date = document.getElementById('agf-date').value;
    const ad = document.getElementById('agf-allday').checked;
    const description = document.getElementById('agf-desc').value.trim();
    const event = { summary };
    if (description) event.description = description;
    if (ad) {
      const endD = new Date(date + 'T00:00:00'); endD.setDate(endD.getDate() + 1);
      event.start = { date }; event.end = { date: calDayKey(endD) };
    } else {
      event.start = { dateTime: date + 'T' + document.getElementById('agf-start').value + ':00', timeZone: 'Europe/Madrid' };
      event.end = { dateTime: date + 'T' + document.getElementById('agf-end').value + ':00', timeZone: 'Europe/Madrid' };
    }
    save.disabled = true; save.textContent = 'Guardando…';
    const f = cal.form;
    const r = f.id
      ? await calApi('update_event', { calendarId, eventId: f.id, event })
      : await calApi('create_event', { calendarId, event });
    if (r && r.error) { save.disabled = false; save.textContent = f.id ? 'Guardar cambios' : 'Crear evento'; alert('Error: ' + r.error); return; }
    cal.form = null; agendaLoad(false);
  };
}

/* ---------- Kana (práctica de hiragana con registro de fallos) ---------- */
const KANA_GROUPS = [
  {id:'v', name:'Vocales', items:[['あ','a'],['い','i'],['う','u'],['え','e'],['お','o']]},
  {id:'k', name:'か K', items:[['か','ka'],['き','ki'],['く','ku'],['け','ke'],['こ','ko']]},
  {id:'s', name:'さ S', items:[['さ','sa'],['し','shi'],['す','su'],['せ','se'],['そ','so']]},
  {id:'t', name:'た T', items:[['た','ta'],['ち','chi'],['つ','tsu'],['て','te'],['と','to']]},
  {id:'n', name:'な N', items:[['な','na'],['に','ni'],['ぬ','nu'],['ね','ne'],['の','no']]},
  {id:'h', name:'は H', items:[['は','ha'],['ひ','hi'],['ふ','fu'],['へ','he'],['ほ','ho']]},
  {id:'m', name:'ま M', items:[['ま','ma'],['み','mi'],['む','mu'],['め','me'],['も','mo']]},
  {id:'y', name:'や Y', items:[['や','ya'],['ゆ','yu'],['よ','yo']]},
  {id:'r', name:'ら R', items:[['ら','ra'],['り','ri'],['る','ru'],['れ','re'],['ろ','ro']]},
  {id:'w', name:'わ W', items:[['わ','wa'],['を','wo'],['ん','n']]},
  {id:'d', name:'Dakuten がざだばぱ', items:[['が','ga'],['ぎ','gi'],['ぐ','gu'],['げ','ge'],['ご','go'],['ざ','za'],['じ','ji'],['ず','zu'],['ぜ','ze'],['ぞ','zo'],['だ','da'],['で','de'],['ど','do'],['ば','ba'],['び','bi'],['ぶ','bu'],['べ','be'],['ぼ','bo'],['ぱ','pa'],['ぴ','pi'],['ぷ','pu'],['ぺ','pe'],['ぽ','po']]},
  {id:'c', name:'Combos きゃしゃちゃ', items:[['きゃ','kya'],['きゅ','kyu'],['きょ','kyo'],['しゃ','sha'],['しゅ','shu'],['しょ','sho'],['ちゃ','cha'],['ちゅ','chu'],['ちょ','cho'],['にゃ','nya'],['にゅ','nyu'],['にょ','nyo'],['ひゃ','hya'],['ひゅ','hyu'],['ひょ','hyo'],['みゃ','mya'],['みゅ','myu'],['みょ','myo'],['りゃ','rya'],['りゅ','ryu'],['りょ','ryo'],['ぎゃ','gya'],['ぎゅ','gyu'],['ぎょ','gyo'],['じゃ','ja'],['じゅ','ju'],['じょ','jo'],['びゃ','bya'],['びゅ','byu'],['びょ','byo'],['ぴゃ','pya'],['ぴゅ','pyu'],['ぴょ','pyo']]}
];
const KATA_GROUPS = [
  {id:'v', name:'Vocales', items:[['ア','a'],['イ','i'],['ウ','u'],['エ','e'],['オ','o']]},
  {id:'k', name:'カ K', items:[['カ','ka'],['キ','ki'],['ク','ku'],['ケ','ke'],['コ','ko']]},
  {id:'s', name:'サ S', items:[['サ','sa'],['シ','shi'],['ス','su'],['セ','se'],['ソ','so']]},
  {id:'t', name:'タ T', items:[['タ','ta'],['チ','chi'],['ツ','tsu'],['テ','te'],['ト','to']]},
  {id:'n', name:'ナ N', items:[['ナ','na'],['ニ','ni'],['ヌ','nu'],['ネ','ne'],['ノ','no']]},
  {id:'h', name:'ハ H', items:[['ハ','ha'],['ヒ','hi'],['フ','fu'],['ヘ','he'],['ホ','ho']]},
  {id:'m', name:'マ M', items:[['マ','ma'],['ミ','mi'],['ム','mu'],['メ','me'],['モ','mo']]},
  {id:'y', name:'ヤ Y', items:[['ヤ','ya'],['ユ','yu'],['ヨ','yo']]},
  {id:'r', name:'ラ R', items:[['ラ','ra'],['リ','ri'],['ル','ru'],['レ','re'],['ロ','ro']]},
  {id:'w', name:'ワ W', items:[['ワ','wa'],['ヲ','wo'],['ン','n']]}
];
const KANA_READ = {}; [...KANA_GROUPS, ...KATA_GROUPS].forEach(g => g.items.forEach(([k,r]) => KANA_READ[k] = r));
const kanaGroups = () => (kz && kz.script === 'kata') ? KATA_GROUPS : KANA_GROUPS;
const KANA_ALIAS = { si:'shi', ti:'chi', tu:'tsu', hu:'fu', zi:'ji', di:'ji', du:'zu', o:'wo' };
let kanaStats = {};
let kz = null;
const kzShuffle = a => { for (let i=a.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; };

/* ---------- V1.2.0: repaso espaciado + voz ---------- */
const dayStr = (dt=new Date()) => `${dt.getFullYear()}-${String(dt.getMonth()+1).padStart(2,'0')}-${String(dt.getDate()).padStart(2,'0')}`;
const SRS_DAYS = [1, 3, 7, 16, 35];
const srsNext = streak => { const d = new Date(); d.setDate(d.getDate() + SRS_DAYS[Math.min(Math.max(streak,1), SRS_DAYS.length) - 1]); return dayStr(d); };
const srsFailDue = () => { const d = new Date(); d.setDate(d.getDate() + 1); return dayStr(d); };
const isDue = s => !!(s && s.due && s.due <= dayStr());
function speakText(txt, lang) {
  try {
    const u = new SpeechSynthesisUtterance(txt); u.lang = lang; u.rate = 0.85;
    const v = speechSynthesis.getVoices().find(x => x.lang && x.lang.toLowerCase().startsWith(lang.slice(0,2)));
    if (v) u.voice = v;
    speechSynthesis.cancel(); speechSynthesis.speak(u);
    return true;
  } catch(e) { return false; }
}
const voiceFor = pre => { try { return speechSynthesis.getVoices().find(x => x.lang && x.lang.toLowerCase().startsWith(pre)) || null; } catch(e) { return null; } };
if (typeof speechSynthesis !== 'undefined') { try { speechSynthesis.getVoices(); } catch(e) {} }

function kanaHit(k, okAns) {
  const cur = kanaStats[k] || { ok:0, fail:0, last_fail:null, streak:0, due:null };
  const streak = okAns ? (cur.streak||0)+1 : 0;
  const row = { kana:k, ok:cur.ok+(okAns?1:0), fail:cur.fail+(okAns?0:1),
    last_fail: okAns ? cur.last_fail : new Date().toISOString(),
    streak, due: okAns ? srsNext(streak) : srsFailDue(),
    updated_at:new Date().toISOString() };
  kanaStats[k] = { ok:row.ok, fail:row.fail, last_fail:row.last_fail, streak:row.streak, due:row.due };
  sb.from('kana_stats').upsert(row).then(()=>{});
}

function openKana() {
  let sel = null, mode = 'read', script = 'hira';
  try {
    sel = JSON.parse(localStorage.getItem('salaKanaSel')||'null');
    mode = localStorage.getItem('salaKanaMode') || 'read';
    script = localStorage.getItem('salaKanaScript') || 'hira';
  } catch(e) {}
  kz = { phase:'setup', sel: (sel && sel.length ? sel : KANA_GROUPS.filter(g=>g.id!=='d'&&g.id!=='c').map(g=>g.id)),
         script, mode, strokes:[], showGuide:true,
         deck:[], pos:0, total:0, cleared:0, firstTryOk:0, wrongs:[], fb:null, exp:0 };
  renderKana();
}
function renderKana() {
  h(shell(vKana())); bindNav(); bindKana();
  app.querySelector('[data-back]').onclick = async () => { await refreshLang(); tab='idiomas'; render(); };
}

function vKana() {
  const head = `<header class="top rise"><button class="icon-btn" data-back>${ic('back',18)}</button>
    <div class="grow"><h1 class="small-h">Práctica de kana</h1><div class="sub">${kz.script==='kata'?'Katakana':'Hiragana'} · ${kz.mode==='trace'?'traza sobre la guía con orden y dirección':kz.mode==='listen'?'escucha y elige el kana que oyes':'escribe la lectura en romaji'}</div></div></header>`;
  if (kz.phase === 'setup') {
    const total = kanaGroups().filter(g => kz.sel.includes(g.id)).reduce((n,g) => n + g.items.length, 0);
    const dueKana = Object.entries(kanaStats).filter(([k,st]) => isDue(st) && KANA_READ[k]);
    const fails = Object.entries(kanaStats).filter(([k,s]) => s.fail > 0)
      .sort((a,b) => b[1].fail - a[1].fail || new Date(b[1].last_fail||0) - new Date(a[1].last_fail||0)).slice(0,8);
    return head + `
    <div class="card rise"><b>Elige qué practicar</b>
      <div class="chips" style="margin-top:12px">
        <div class="chip ${kz.mode==='read'?'on':''}" data-kmode="read">Leer</div>
        <div class="chip ${kz.mode==='trace'?'on':''}" data-kmode="trace">Trazar</div>
        <div class="chip ${kz.mode==='listen'?'on':''}" data-kmode="listen">Dictado</div>
      </div>
      <div class="chips">
        <div class="chip ${kz.script==='hira'?'on':''}" data-kscript="hira">Hiragana あ</div>
        <div class="chip ${kz.script==='kata'?'on':''}" data-kscript="kata">Katakana ア</div>
      </div>
      <div class="chips" style="flex-wrap:wrap">${kanaGroups().map(g => `<div class="chip ${kz.sel.includes(g.id)?'on':''}" data-kg="${g.id}">${esc(g.name)}</div>`).join('')}</div>
      <button class="btn primary block" id="kz-start" style="margin-top:16px" ${total?'':'disabled'}>${kz.mode==='trace'?'Empezar a trazar':kz.mode==='listen'?'Empezar el dictado':'Empezar'} · ${total} kana</button>
      ${kz.mode==='listen' ? `<div class="mut small" style="margin-top:6px">Oirás cada kana con la voz del dispositivo y eliges cuál era. Usa la voz japonesa de tu navegador o sistema.</div>` : ''}
      ${kz.noVoice && kz.mode==='listen' ? `<div class="notice" style="margin-top:8px">Este navegador no tiene una voz japonesa instalada; sin ella el dictado no puede sonar. En el móvil suele venir con el sistema.</div>` : ''}
      ${dueKana.length ? `<button class="btn block" id="kz-review" style="margin-top:8px">${ic('sparkle',16,1.8)} Repasar hoy · ${dueKana.length} kana tocan</button>` : ''}
    </div>
    ${fails.length ? `<div class="sec rise"><h2>Dónde fallas</h2></div>
    <div class="card rise">${fails.map(([k,s]) => `<div class="kz-failrow"><span class="kz-k">${k}</span><span class="grow mut">${esc(KANA_READ[k]||'')}</span><span class="pill no">${s.fail}✗</span></div>`).join('')}</div>` : ''}`;
  }
  if (kz.phase === 'quiz') {
    const item = kz.deck[kz.pos];
    return head + `
    <div class="card rise">
      <div class="mut small">${kz.cleared}/${kz.total} · a la primera ${kz.firstTryOk}</div>
      <div class="bar" style="margin-top:8px"><i style="width:${kz.total?Math.round(kz.cleared/kz.total*100):0}%"></i></div>
      <div class="kz-big">${item[0]}</div>
      ${kz.fb
        ? `<div class="kz-fb ${kz.fb.ok?'ok':'no'}">${kz.fb.ok?'✓ Correcto':'✗ Era <b>'+esc(item[1])+'</b>'}</div>
           <button class="btn primary block" id="kz-next">Siguiente</button>`
        : `<input class="inp kz-inp" id="kz-ans" placeholder="romaji…" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false">
           <button class="btn primary block" id="kz-check" style="margin-top:12px">Comprobar</button>`}
    </div>`;
  }
  if (kz.phase === 'listen') {
    const q = kz.deck[kz.pos];
    return head + `
    <div class="card rise" style="text-align:center">
      <div class="mut small">${kz.cleared}/${kz.total} · a la primera ${kz.firstTryOk}</div>
      <div class="bar" style="margin-top:8px"><i style="width:${kz.total?Math.round(kz.cleared/kz.total*100):0}%"></i></div>
      <div style="margin:18px 0 6px"><button class="btn primary" id="kz-replay">${ic('play',16,2)} Escuchar de nuevo</button></div>
      <div class="mut small">¿Qué kana has oído?</div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:12px">${q.opts.map(o => `<button class="btn" style="font-size:34px;padding:12px 0" data-kopt="${o}" ${kz.fb?'disabled':''}>${o}</button>`).join('')}</div>
      ${kz.fb ? `<div class="kz-fb ${kz.fb.ok?'ok':'no'}">${kz.fb.ok?'✓ Correcto':'✗ Era <b>'+q[0]+'</b> ('+esc(q[1])+')'}</div>
      <button class="btn primary block" id="kz-next">Siguiente</button>` : ''}
    </div>`;
  }
  if (kz.phase === 'trace') {
    const item = kz.deck[kz.pos];
    return head + `
    <div class="card rise" style="text-align:center">
      <div class="mut small">${kz.pos+1}/${kz.deck.length} · ${esc(item[1])}</div>
      <div class="bar" style="margin-top:8px"><i style="width:${Math.round(kz.pos/kz.deck.length*100)}%"></i></div>
      <canvas id="kz-canvas" class="kz-canvas" width="640" height="640"></canvas>
      <div class="row" style="margin-top:12px">
        <button class="btn grow" id="kz-clear">Borrar</button>
        <button class="btn grow" id="kz-guide">${kz.showGuide===false?'Mostrar guía':'Ocultar guía'}</button>
      </div>
      <div class="row" style="margin-top:10px">
        <button class="btn ghost grow" id="kz-prev" ${kz.pos===0?'disabled':''}>Anterior</button>
        <button class="btn primary grow" id="kz-next-t">${kz.pos+1<kz.deck.length?'Siguiente':'Terminar'}</button>
      </div>
      <div id="kz-msg" class="mut small" style="margin-top:12px;min-height:18px">Traza en orden: la guía comprueba inicio, dirección y orden de cada trazo (no la forma).</div>
      <div class="mut small" style="font-size:10px;opacity:.6;margin-top:4px">Orden de trazos: datos KanjiVG (CC BY-SA 3.0)</div>
    </div>`;
  }
  const uniq = [];
  kz.wrongs.forEach(it => { if (!uniq.some(u => u[0]===it[0])) uniq.push(it); });
  return head + `
  <div class="card rise" style="text-align:center">
    <div class="kz-score">${kz.firstTryOk}/${kz.total}</div>
    <div class="mut">aciertos a la primera</div>
  </div>
  ${uniq.length ? `<div class="sec rise"><h2>Fallados en esta ronda</h2></div>
  <div class="card rise">${uniq.map(([k,r]) => `<div class="kz-failrow"><span class="kz-k">${k}</span><span class="grow mut">${esc(r)}</span></div>`).join('')}</div>
  <button class="btn primary block" id="kz-retry" style="margin-top:12px">Repetir fallados (${uniq.length})</button>`
  : `<div class="card rise" style="text-align:center"><b>Sin fallos. Muy bien.</b></div>`}
  <button class="btn ghost block" id="kz-again" style="margin-top:10px">Elegir kana</button>`;
}

function bindKana() {
  app.querySelectorAll('[data-kmode]').forEach(c => c.onclick = () => { kz.mode = c.dataset.kmode; kz.noVoice = false; localStorage.setItem('salaKanaMode', kz.mode); renderKana(); });
  app.querySelectorAll('[data-kscript]').forEach(c => c.onclick = () => { kz.script = c.dataset.kscript; localStorage.setItem('salaKanaScript', kz.script); renderKana(); });
  app.querySelectorAll('[data-kg]').forEach(c => c.onclick = () => {
    const id = c.dataset.kg;
    kz.sel = kz.sel.includes(id) ? kz.sel.filter(x => x!==id) : [...kz.sel, id];
    localStorage.setItem('salaKanaSel', JSON.stringify(kz.sel));
    renderKana();
  });
  const start = document.getElementById('kz-start');
  if (start) start.onclick = () => {
    const items = kanaGroups().filter(g => kz.sel.includes(g.id)).flatMap(g => g.items);
    if (!items.length) return;
    if (kz.mode === 'trace') {
      kz.deck = items.map(it => [...it]);
      kz.pos = 0; kz.strokes = []; kz.showGuide = true; kz.exp = 0;
      kz.phase = 'trace'; renderKana(); return;
    }
    if (kz.mode === 'listen') {
      if (!voiceFor('ja')) { kz.noVoice = true; renderKana(); return; }
      const pool = items.map(it => it[0]);
      kz.deck = kzShuffle(items.map(it => [...it]));
      kz.deck.forEach(it => { it.opts = kzShuffle([it[0], ...kzShuffle(pool.filter(x => x !== it[0])).slice(0,3)]); });
      kz.pos = 0; kz.total = kz.deck.length; kz.cleared = 0; kz.firstTryOk = 0; kz.wrongs = []; kz.fb = null;
      kz.phase = 'listen'; renderKana(); return;
    }
    kz.deck = kzShuffle(items.map(it => [...it]));
    kz.pos = 0; kz.total = kz.deck.length; kz.cleared = 0; kz.firstTryOk = 0; kz.wrongs = []; kz.fb = null;
    kz.phase = 'quiz'; renderKana();
  };
  const rev = document.getElementById('kz-review');
  if (rev) rev.onclick = () => {
    const due = Object.keys(kanaStats).filter(k => isDue(kanaStats[k]) && KANA_READ[k]);
    if (!due.length) return;
    kz.deck = kzShuffle(due.map(k => [k, KANA_READ[k]]));
    kz.pos = 0; kz.total = kz.deck.length; kz.cleared = 0; kz.firstTryOk = 0; kz.wrongs = []; kz.fb = null;
    kz.phase = 'quiz'; renderKana();
  };
  const replay = document.getElementById('kz-replay');
  if (replay) {
    speakText(kz.deck[kz.pos][0], 'ja-JP');
    replay.onclick = () => speakText(kz.deck[kz.pos][0], 'ja-JP');
    app.querySelectorAll('[data-kopt]').forEach(b => b.onclick = () => {
      if (kz.fb) return;
      const q = kz.deck[kz.pos];
      const ok = b.dataset.kopt === q[0];
      if (!q._t) { q._t = true; if (ok) kz.firstTryOk++; else kz.wrongs.push(q); }
      kanaHit(q[0], ok);
      if (ok) kz.cleared++; else kz.deck.push(q);
      kz.fb = { ok, sel: b.dataset.kopt }; renderKana();
    });
  }
  const check = document.getElementById('kz-check');
  const ans = document.getElementById('kz-ans');
  if (ans) { ans.focus(); ans.onkeydown = e => { if (e.key==='Enter' && check) check.click(); }; }
  if (check) check.onclick = () => {
    const item = kz.deck[kz.pos];
    const a = (ans.value||'').trim().toLowerCase();
    if (!a) { ans.focus(); return; }
    const ok = a === item[1] || KANA_ALIAS[a] === item[1];
    if (!item._t) { item._t = true; if (ok) kz.firstTryOk++; else kz.wrongs.push(item); }
    kanaHit(item[0], ok);
    if (ok) kz.cleared++; else kz.deck.push(item);
    kz.fb = { ok }; renderKana();
  };
  const next = document.getElementById('kz-next');
  if (next) { next.focus(); next.onkeydown = e => { if (e.key==='Enter') next.click(); }; next.onclick = () => {
    kz.pos++; kz.fb = null;
    kz.phase = kz.pos >= kz.deck.length ? 'results' : (kz.mode === 'listen' ? 'listen' : 'quiz');
    renderKana();
  }; }
  const retry = document.getElementById('kz-retry');
  if (retry) retry.onclick = () => {
    const uniq = [];
    kz.wrongs.forEach(it => { if (!uniq.some(u => u[0]===it[0])) uniq.push(it); });
    kz.deck = kzShuffle(uniq.map(it => [it[0], it[1]]));
    kz.pos = 0; kz.total = kz.deck.length; kz.cleared = 0; kz.firstTryOk = 0; kz.wrongs = []; kz.fb = null;
    kz.phase = 'quiz'; renderKana();
  };
  const again = document.getElementById('kz-again');
  if (again) again.onclick = () => { kz.phase = 'setup'; renderKana(); };
  const canvas = document.getElementById('kz-canvas');
  if (canvas) {
    const item = kz.deck[kz.pos];
    const ctx = canvas.getContext('2d');
    const redraw = () => {
      ctx.clearRect(0, 0, 640, 640);
      if (kz.showGuide !== false) {
        if (!drawKanaOrder(ctx, item[0])) {
          ctx.font = '400px "Hiragino Sans","Noto Sans JP","Yu Gothic",sans-serif';
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillStyle = 'rgba(255,255,255,.12)';
          ctx.fillText(item[0], 320, 350);
        }
      }
      const lay0 = kanaOrderLayout(item[0]);
      if (lay0 && kz.exp > 0) {
        for (let i = 0; i < Math.min(kz.exp, lay0.length); i++) {
          const sp = kanaPath(lay0[i].d);
          const p1 = sp.getPointAtLength(sp.getTotalLength());
          const x = lay0[i].ox + p1.x*lay0[i].sc, y = lay0[i].oy + p1.y*lay0[i].sc;
          ctx.beginPath(); ctx.arc(x, y, 13, 0, 7);
          ctx.fillStyle = 'rgba(46,204,113,.95)'; ctx.fill();
          ctx.strokeStyle = '#0b0f1a'; ctx.lineWidth = 3.2; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(x-6, y); ctx.lineTo(x-1.5, y+5); ctx.lineTo(x+7, y-5); ctx.stroke();
        }
      }
      ctx.lineWidth = 24; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.strokeStyle = 'rgba(240,240,246,.92)';
      (kz.strokes || []).forEach(st => { if (!st.length) return; ctx.beginPath(); st.forEach((pt, i) => i ? ctx.lineTo(pt[0], pt[1]) : ctx.moveTo(pt[0], pt[1])); ctx.stroke(); });
    };
    const posOf = e => { const r = canvas.getBoundingClientRect(); return [(e.clientX - r.left) * 640 / r.width, (e.clientY - r.top) * 640 / r.height]; };
    let drawing = false;
    canvas.addEventListener('pointerdown', e => { e.preventDefault(); drawing = true; kz.strokes = kz.strokes || []; kz.strokes.push([posOf(e)]); try { canvas.setPointerCapture(e.pointerId); } catch(_) {} redraw(); });
    canvas.addEventListener('pointermove', e => { if (!drawing) return; e.preventDefault(); kz.strokes[kz.strokes.length-1].push(posOf(e)); redraw(); });
    canvas.addEventListener('pointerup', () => {
      drawing = false;
      const lay = kanaOrderLayout(item[0]);
      if (!lay || kz.exp >= lay.length) return;
      const st = kz.strokes[kz.strokes.length-1];
      if (!st || st.length < 2) { if (st) kz.strokes.pop(); redraw(); return; }
      const e = lay[kz.exp];
      const sp = kanaPath(e.d);
      const p0 = sp.getPointAtLength(0), p1 = sp.getPointAtLength(sp.getTotalLength());
      const x0 = e.ox + p0.x*e.sc, y0 = e.oy + p0.y*e.sc;
      const x1 = e.ox + p1.x*e.sc, y1 = e.oy + p1.y*e.sc;
      const s0 = st[0], s1 = st[st.length-1];
      const T = 78;
      const ok = Math.hypot(s0[0]-x0, s0[1]-y0) < T && Math.hypot(s1[0]-x1, s1[1]-y1) < T;
      const msg = document.getElementById('kz-msg');
      if (ok) {
        kz.exp++;
        if (msg) msg.innerHTML = kz.exp >= lay.length
          ? '🎉 <b>Kana completo</b>: todos los trazos en orden y dirección'
          : `✓ Trazo ${kz.exp} bien. Ahora el ${kz.exp+1}.`;
        if (kz.exp >= lay.length) kanaHit(item[0], true);
      } else {
        kz.strokes.pop();
        if (msg) msg.innerHTML = `✗ Ese no era el trazo ${kz.exp+1}: mira el número y la flecha de la guía.`;
      }
      redraw();
    });
    ['pointercancel','pointerleave'].forEach(ev => canvas.addEventListener(ev, () => { drawing = false; }));
    redraw();
    const clr = document.getElementById('kz-clear');
    if (clr) clr.onclick = () => { kz.strokes = []; kz.exp = 0; const m = document.getElementById('kz-msg'); if (m) m.innerHTML = 'Traza en orden: la guía comprueba inicio, dirección y orden de cada trazo (no la forma).'; redraw(); };
    const gd = document.getElementById('kz-guide');
    if (gd) gd.onclick = () => { kz.showGuide = !(kz.showGuide !== false); gd.textContent = kz.showGuide === false ? 'Mostrar guía' : 'Ocultar guía'; redraw(); };
    const pv = document.getElementById('kz-prev');
    if (pv) pv.onclick = () => { if (kz.pos > 0) { kz.pos--; kz.strokes = []; kz.exp = 0; renderKana(); } };
    const nt = document.getElementById('kz-next-t');
    if (nt) nt.onclick = () => { if (kz.pos + 1 < kz.deck.length) { kz.pos++; kz.strokes = []; kz.exp = 0; renderKana(); } else { kz.phase = 'setup'; renderKana(); } };
  }
}

const kanaPathCache = new Map();
function kanaPath(d) {
  let p = kanaPathCache.get(d);
  if (!p) {
    p = document.createElementNS('http://www.w3.org/2000/svg','path');
    p.setAttribute('d', d);
    kanaPathCache.set(d, p);
  }
  return p;
}
function kanaOrderLayout(str) {
  const KS = window.KANA_STROKES; if (!KS) return null;
  const chars = [...str];
  if (!chars.every(ch => KS[ch])) return null;
  const layouts = chars.length === 1
    ? [{ ox: 55, oy: 55, sc: 530/109 }]
    : [{ ox: 40, oy: 40, sc: 340/109 }, { ox: 330, oy: 330, sc: 250/109 }];
  const out = [];
  chars.forEach((ch, ci) => KS[ch].forEach(d => out.push({ d, ox: layouts[ci].ox, oy: layouts[ci].oy, sc: layouts[ci].sc })));
  return out;
}
function drawKanaOrder(ctx, str) {
  const entries = kanaOrderLayout(str);
  if (!entries) return false;
  let n = 0;
  {
    entries.forEach(({ d, ox, oy, sc }) => {
      const L = { ox, oy, sc };
      n++;
      const sp = kanaPath(d);
      const len = sp.getTotalLength();
      const path = new Path2D(d);
      ctx.save(); ctx.translate(L.ox, L.oy); ctx.scale(L.sc, L.sc);
      ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.strokeStyle = 'rgba(255,255,255,.10)';
      ctx.stroke(path);
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = 'rgba(139,148,255,.5)';
      ctx.stroke(path);
      ctx.restore();
      const p0 = sp.getPointAtLength(0);
      const x0 = L.ox + p0.x*L.sc, y0 = L.oy + p0.y*L.sc;
      ctx.beginPath(); ctx.arc(x0, y0, 14, 0, 7);
      ctx.fillStyle = 'rgba(139,148,255,.95)'; ctx.fill();
      ctx.fillStyle = '#0b0f1a'; ctx.font = 'bold 17px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(String(n), x0, y0+1);
      const p1 = sp.getPointAtLength(len), p9 = sp.getPointAtLength(Math.max(0, len-2));
      const x1 = L.ox + p1.x*L.sc, y1 = L.oy + p1.y*L.sc;
      const ang = Math.atan2(p1.y-p9.y, p1.x-p9.x);
      ctx.save(); ctx.translate(x1, y1); ctx.rotate(ang);
      ctx.beginPath(); ctx.moveTo(0,0); ctx.lineTo(-18,-9); ctx.lineTo(-18,9); ctx.closePath();
      ctx.fillStyle = 'rgba(139,148,255,.95)'; ctx.fill(); ctx.restore();
    });
  }
  return true;
}

/* Mini gráficas SVG para las tarjetas de Inicio (siempre con datos reales). */
const sparkSVG = (pts, color, w=80, h=36) => {
  if(!pts.length) return '';
  const min = Math.min(...pts), max = Math.max(...pts), span = (max-min)||1;
  const X = i => 3 + (w-6) * i/(pts.length-1 || 1);
  const Y = v => h-5 - (h-12)*(v-min)/span;
  let d = `M${X(0).toFixed(1)},${Y(pts[0]).toFixed(1)}`;
  for(let i=0;i<pts.length-1;i++){
    const p0 = pts[Math.max(0,i-1)], p1 = pts[i], p2 = pts[i+1], p3 = pts[Math.min(pts.length-1,i+2)];
    const c1x = X(i) + (X(i+1)-X(Math.max(0,i-1)))/6, c1y = Y(p1) + (Y(p2)-Y(p0))/6;
    const c2x = X(i+1) - (X(Math.min(pts.length-1,i+2))-X(i))/6, c2y = Y(p2) - (Y(p3)-Y(p1))/6;
    d += `C${c1x.toFixed(1)},${c1y.toFixed(1)} ${c2x.toFixed(1)},${c2y.toFixed(1)} ${X(i+1).toFixed(1)},${Y(p2).toFixed(1)}`;
  }
  const gid = 'sg'+color.replace(/[^a-z0-9]/gi,'');
  return `<svg class="spark" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" fill="none"><defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${color}" stop-opacity=".35"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></linearGradient></defs><path d="${d} L${X(pts.length-1).toFixed(1)},${h-2} L${X(0).toFixed(1)},${h-2} Z" fill="url(#${gid})"/><path d="${d}" stroke="${color}" stroke-width="2.4" stroke-linecap="round" pathLength="100" class="spark-line"/><circle cx="${X(pts.length-1).toFixed(1)}" cy="${Y(pts[pts.length-1]).toFixed(1)}" r="3" fill="${color}"/></svg>`;
};
const barsSVG = (vals, colors, w=80, h=38) => {
  const n = vals.length, gap = 3, bw = (w - gap*(n-1)) / n, max = Math.max(...vals)||1;
  return `<svg class="spark" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${vals.map((v,i)=>{const bh=Math.max(4,(h-6)*v/max);const x=(i*(bw+gap)).toFixed(1);const y=(h-bh).toFixed(1);const c=colors[i%colors.length];return `<rect class="bar-up" style="animation-delay:${(i*45)}ms" x="${x}" y="${y}" width="${bw.toFixed(1)}" height="${bh.toFixed(1)}" rx="${(bw/2).toFixed(1)}" fill="${c}" opacity="${(0.55+0.45*v/max).toFixed(2)}"/>`;}).join('')}</svg>`;
};

/* Widget del día: arco de 00:00 a 24:00 con el sol moviéndose según la hora real
   (luna al atardecer) y los eventos del día como segmentos de color sobre el arco
   (petición del usuario, 1-dic-2026; referencia visual de la app de Michael, diseño propio de SEI). */
/* Widget del día compacto (4.2.1, decisión final de el usuario 16:05 tras probar el arco):
   SIN óvalo. Fecha centrada y grande; debajo "ahora: TAREA · queda X" con el color de
   su calendario (vacío si no hay nada en curso, se actualiza solo cada minuto);
   los eventos de todo el día son puntos de color bajo la fecha.
   La primera idea (arco con sol/luna) quedó descartada por el propietario. */
/* Evento en curso para la línea "ahora: TAREA · queda X". */
function arcAhora(evs, nowM) {
  const kHoy = calDayKey(new Date());
  let best = null;
  for (const ev of evs) {
    if (!ev.start.dateTime) continue;
    const s = evStart(ev); const e = (ev.end && ev.end.dateTime) ? new Date(ev.end.dateTime) : new Date(s.getTime() + 30 * 60000);
    const m1 = Math.max(0, Math.min(1436, s.getHours() * 60 + s.getMinutes()));
    const m2 = Math.min(1440, Math.max(m1 + 4, (calDayKey(e) > kHoy ? 1440 : e.getHours() * 60 + e.getMinutes())));
    if (m1 <= nowM && nowM < m2 && (!best || m2 < best.m2)) best = { t: ev.summary || '', color: (ev._cal && ev._cal.color) || '#7c87f8', m2 };
  }
  return best;
}
/* 4.4.32: concordancia queda/quedan: singular solo si la cantidad principal (h, o min si no hay horas) es 1. */
const arcQueda = q => ((q >= 60 ? Math.floor(q / 60) : q) === 1 ? 'queda ' : 'quedan ') + arcFmtQ(q);
const arcFmtQ = q => q >= 60 ? Math.floor(q / 60) + ' h' + (q % 60 ? ' ' + (q % 60) + ' min' : '') : q + ' min';
/* 4.4.27: minutos hasta el siguiente evento con hora de hoy (para "LIBRE · queda X hasta la siguiente"). */
function arcSiguiente(evs, nowM) {
  let best = null;
  for (const ev of evs || []) {
    if (!ev.start || !ev.start.dateTime) continue;
    const s = evStart(ev); const m1 = s.getHours() * 60 + s.getMinutes();
    if (m1 > nowM && (best === null || m1 < best)) best = m1;
  }
  return best === null ? null : best - nowM;
}
const arcAhoraHTML = (a, nowM) => {
  if (!a) {
    const nx = arcSiguiente(window._arcEvs, nowM);
    return `<div class="arc-now-task">ahora: <b style="color:var(--mut)">LIBRE</b>${nx !== null ? ' · ' + arcQueda(nx) + ' hasta la siguiente' : ' · resto del día'}</div>`;
  }
  const q = a.m2 - nowM;
  return `<div class="arc-now-task">ahora: <b style="color:${esc(a.color)}">${esc(a.t)}</b> · ${arcQueda(q)}</div>`;
};
function sunArcSVG(evs, fechaTxt) {
  const now = new Date(); const nowM = now.getHours() * 60 + now.getMinutes();
  window._arcEvs = evs;
  const allDay = evs.filter(ev => !ev.start.dateTime);
  const ahora = arcAhora(evs, nowM);
  return `<div class="arc-wrap">
  <div class="arc-date">${esc(fechaTxt)}</div>
  ${arcAhoraHTML(ahora, nowM)}
</div>`;
}

/* Pedir a Instinct: desactivado de momento (el share de audio falla en iOS). Ponlo a true para reactivarlo. */
const SHOW_PEDIR_INSTINCT = false;

function vHoy() {
  const nextLesson = cache.lessons.find(l => !cache.results.some(r => r.lesson_id===l.id));
  const ex = examInfo();
  const lp = langProgress();
  const notas = cache.notes.slice(0,2);
  const jsHoy = jpStats();
  const langTile = lp.total ? {lab:'Sesiones idiomas', x:lp.hechas, y:lp.total}
    : {lab:'Japonés · unidades', x:jsHoy.mastered, y:jsHoy.total};
  const temPct = cache.topics.length ? Math.round(cache.topics.filter(t => t.done).length/cache.topics.length*100) : 0;
  const jpPct = jsHoy.total ? Math.round(jsHoy.mastered/jsHoy.total*100) : 0;
  /* Tests: % de bancos en verde (completados) o dorado (100/100). */
  const tqPct = (() => {
    const banks = BANKS.filter(b => ((cache.testCounts || {})[b.bank] || 0) > 0);
    if (!banks.length) return 0;
    const ok = banks.filter(b => {
      const pr = bankProgress(b.bank);
      const tot = (cache.testCounts || {})[b.bank] || 0;
      const done = !!(pr && tot > 0 && pr.vistas >= tot);
      const perfect = cache.testAttempts.some(a => a.bank === b.bank && a.kind === 'full' && a.score === a.total && afterReset(a));
      return done || perfect;
    }).length;
    return Math.round(ok / banks.length * 100);
  })();
  const genPct = Math.round((temPct + jpPct + tqPct)/3);
  const fechaStr = new Date().toLocaleDateString('es-ES',{weekday:'long',day:'numeric',month:'long'});
  const fechaCap = fechaStr.charAt(0).toUpperCase() + fechaStr.slice(1);
  const fechaHoyCard = fechaCap;
  /* La tarjeta del dia empieza plegada cada vez que abre la app (peticion del usuario, 24-nov-2026): el la despliega si quiere. */
  const hoyCollapsed = true;
  const lpct = lp.total ? Math.round(lp.hechas/lp.total*100) : genPct;
  const RING_C = (2*Math.PI*44).toFixed(1);
  /* Series reales: semanas que quedan hasta el examen y sesiones de japonés acumuladas por día. */
  const exSeries = ex.dias!==null ? [0,1,2,3,4,5,6,7].map(w => Math.max(0, ex.dias - w*7)) : [];
  const jpByDay = {};
  jsHoy.hist.forEach(x => { if (x.kind === 'lesson' && x.at) { const d = String(x.at).slice(0,10); jpByDay[d] = (jpByDay[d] || 0) + 1; } });
  let cum = 0;
  const jpSeries = Object.keys(jpByDay).sort().map(d => cum += jpByDay[d]);

  /* Idea 1: Hoy de un vistazo (turno, tareas, repaso, japones). */
  let evsHoy = [];
  if (cal.connected === true) {
    const hkeys = hiddenSet();
    const kHoy = calDayKey(new Date());
    evsHoy = cal.events.filter(ev => calDayKey(evStart(ev)) === kHoy && !hkeys.has(ev._cal.id + '|' + ev.id))
      .sort((a, b) => evStart(a) - evStart(b));
  }
  const pendHoy = cache.tasks.filter(t => !t.done);
  /* 4.4.24: Tareas del Inicio = eventos de hoy del calendario TAREAS de Google Calendar. */
  const evsTareas = evsHoy.filter(ev => ((ev._cal && ev._cal.name) || '').trim().toUpperCase() === 'TAREAS');
  /* 4.4.21 (el usuario 1-dic, 23:24): eventos de manana, misma logica que los de hoy. */
  let evsMan = [];
  if (cal.connected === true) {
    const hkeys = hiddenSet();
    const man = new Date(); man.setDate(man.getDate() + 1);
    const kMan = calDayKey(man);
    evsMan = cal.events.filter(ev => calDayKey(evStart(ev)) === kMan && !hkeys.has(ev._cal.id + '|' + ev.id))
      .sort((a, b) => evStart(a) - evStart(b));
  }
  const dueHoy = cache.testStates.filter(isDue).length;
  const failHoy = cache.testStates.filter(x => x.fail > 0 && !x.last_correct).length;
  const racha = rachaEstudio();
  /* Idea 4: preguntas al dia para llegar al examen. */
  const totalQ = Object.values(cache.testCounts || {}).reduce((a, x) => a + x, 0);
  const dominadasQ = cache.testStates.filter(x => x.last_correct).length;
  const porDia = (ex.dias !== null && ex.dias > 0 && totalQ > dominadasQ) ? Math.ceil((totalQ - dominadasQ) / ex.dias) : null;

  return `<div class="hoy-fill">
  <header class="top rise hoy-top" style="animation-delay:.02s">
    <div class="grow"><h1>${(window.seiSaludo?window.seiSaludo():'Hola')}${CFG.OWNER_NAME?', <span class="hgrad">'+esc(CFG.OWNER_NAME)+'</span>':''}</h1></div>
  </header>
  ${THEME_OP?'<div class="ship-space" aria-hidden="true"></div>':''}

  <div class="card rise" style="animation-delay:.06s;--now-c:${arcAhora(evsHoy, (new Date()).getHours()*60+(new Date()).getMinutes()) ? esc(arcAhora(evsHoy, (new Date()).getHours()*60+(new Date()).getMinutes()).color) : 'transparent'}" id="hoy-vista">
    <div class="arc-toggle clickable" id="hoy-vista-toggle">${sunArcSVG(evsHoy, fechaHoyCard)}<span id="hoy-vista-chev" class="arc-chev" style="${hoyCollapsed?'':'transform:rotate(90deg)'}">${ic('chev',18)}</span></div>
    <div id="hoy-vista-body" style="${hoyCollapsed?'display:none;':''}margin-top:10px;border-top:1px solid var(--line)">
    <div class="lesson-row clickable" id="btn-diario-row" style="padding:12px 0 10px;border-bottom:1px solid var(--line)">
      <span class="link-ic">${ic('mic',17)}</span>
      <div class="grow"><b>Escuchar diario</b><div class="meta">Tu diario en audio</div></div>
      ${ic('chev',16)}
    </div>
    <div class="lesson-row clickable" data-go="agenda" style="padding:10px 0;border-bottom:1px solid var(--line)">
      <span class="link-ic">${ic('calendar',17)}</span>
      <div class="grow"><b>Tu día</b><div class="meta">${evsHoy.length ? evsHoy.slice(0,2).map(ev => (ev.start.dateTime ? evStart(ev).toLocaleTimeString('es-ES',{hour:'2-digit',minute:'2-digit'}) + ' ' : '') + (ev.summary || '(sin título)')).join(' · ') + (evsHoy.length > 2 ? ` · +${evsHoy.length - 2}` : '') : 'Nada en la agenda'}</div></div>
      ${ic('chev',16)}
    </div>
    <div class="lesson-row clickable" data-go="tareas" style="padding:10px 0;border-bottom:1px solid var(--line)">
      <span class="link-ic">${ic('check',17)}</span>
      <div class="grow"><b>Tareas</b><div class="meta">${evsTareas.length ? evsTareas.slice(0,3).map(ev => (ev.start.dateTime ? evStart(ev).toLocaleTimeString('es-ES',{hour:'2-digit',minute:'2-digit'}) + ' ' : '') + (ev.summary || '(sin título)')).join(' · ') + (evsTareas.length > 3 ? ` · +${evsTareas.length - 3}` : '') : (pendHoy.length ? `${pendHoy.length} pendiente${pendHoy.length===1?'':'s'} · ${esc(pendHoy[0].title)}${pendHoy.length>1 ? '…' : ''}` : 'Nada pendiente')}</div></div>
      ${ic('chev',16)}
    </div>
    <div id="hoy-extra"></div>
    <div class="lesson-row clickable" data-go="sueno" style="padding:10px 0 2px">
      <span class="link-ic">${ic('moon',17)}</span>
      <div class="grow"><b>Sueño</b><div class="meta">${(() => { const m = (+sueno.hora.slice(0,2))*60 + (+sueno.hora.slice(3)); return sueno.modo==='dormir' ? `Dormir ${sueno.hora} → despierta ${suFmt(m+15+450)}` : `Despertar ${sueno.hora} → duerme ${suFmt(m-15-450)}`; })()}</div></div>
      ${ic('chev',16)}
    </div>
    </div>
  </div>

  <div class="hoy-row rise" style="animation-delay:.08s">
    ${tiProx() ? `<div class="tile clickable" data-ti-go="${esc(tiProx().id)}">
      <span class="wm wm-amber wm-mini">${ic('book',36)}</span>
      <div class="tile-main">
        <div class="grow"><div class="big"><span data-count="${tiDias(tiProx())}">${tiDias(tiProx())}</span> <small>días</small></div>
        <div class="lab">${esc(tiProx().titulo)}</div></div>
        ${sparkSVG(exSeries,'#fdba74',64,32)}
      </div>
      <div class="bar"><i class="warn" style="width:${Math.max(4,Math.min(100,100-tiDias(tiProx())/2))}%"></i></div>
    </div>` : ''}
    <div class="tile hero-mini clickable" data-go="idiomas">
      <span class="wm wm-txt wm-mini wm-onp">あ</span>
      <span class="tile-go">${ic('chev',16)}</span>
      <div class="kicker">Japonés</div>
      <div class="big"><span data-count="${jsHoy.mastered}">${jsHoy.mastered}</span><small>/${jsHoy.total}</small></div>
      <div class="lab">Unidades</div>
      <div class="bar"><i style="width:${jpPct}%"></i></div>
    </div>
    <div class="tile clickable" data-go="estudios">
      <span class="wm wm-blue wm-mini">${ic('target',36)}</span>
      <div class="tile-main">
        <div class="grow"><div class="big"><span data-count="${genPct}">${genPct}</span><small>%</small></div>
        <div class="lab">Progreso general</div></div>
        ${barsSVG([18,30,26,48,62,80,100].map(v=>Math.max(6,Math.round(v*genPct/100))),['var(--t-acc2)','var(--t-acc)','var(--t-acc)'])}
      </div>
      <div class="bar"><i style="width:${genPct}%"></i></div>
    </div>
    <div class="tile clickable" data-go="estudios">
      <span class="wm wm-amber wm-txt wm-mini">🔥</span>
      <div class="tile-main">
        <div class="grow"><div class="big"><span data-count="${racha}">${racha}</span> <small>día${racha===1?'':'s'}</small></div>
        <div class="lab">Racha de estudio</div></div>
      </div>
      <div class="bar"><i class="warn" style="width:${Math.max(4, Math.min(100, racha*10))}%"></i></div>
    </div>
  </div>

  <div class="sec rise" style="animation-delay:.18s"><h2>${THEME_OP?ROSETA(16):''} Agenda de hoy</h2><button class="link" data-go="agenda">Ver agenda</button></div>
  <div class="hoy-cols">
  <div class="hoy-left">
  <div class="ag-panel rise" style="animation-delay:.22s">
  ${hoyAgendaHTML()}
  </div>
  </div>
  <div class="card prog-card rise" style="animation-delay:.24s">
    <div class="row"><h2 class="grow">Tu progreso</h2><button class="link" data-go="estudios">Ver detalles ${ic('chev',13)}</button></div>
    <div class="ring-wrap"><svg viewBox="0 0 110 110" width="126" height="126">
      <defs><linearGradient id="rg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="var(--t-acc)"/><stop offset="1" stop-color="var(--t-acc3)"/></linearGradient></defs>
      <circle cx="55" cy="55" r="44" fill="none" stroke="rgba(150,180,255,.15)" stroke-width="11"/>
      <circle cx="55" cy="55" r="44" fill="none" stroke="url(#rg)" stroke-width="11" stroke-linecap="round" stroke-dasharray="${RING_C}" stroke-dashoffset="${(RING_C*(1-lpct/100)).toFixed(1)}" transform="rotate(-90 55 55)" class="ring-fg" style="--c:${RING_C};--off:${(RING_C*(1-lpct/100)).toFixed(1)}"/>
      <text x="55" y="52" text-anchor="middle" fill="#fff" font-size="21" font-weight="800" data-count="${lpct}" data-count-suffix="%">${lpct}%</text>
      <text x="55" y="69" text-anchor="middle" fill="rgba(220,230,255,.6)" font-size="9.5">Completado</text>
    </svg></div>
    ${jpSeries.length ? `<div class="prog-chart">${sparkSVG(jpSeries,'var(--t-acc)',190,42)}<div class="mut small">Sesiones de japonés acumuladas</div></div>` : ''}
    <div class="prog-bars">
      <div class="pb-row"><span>Temario</span><div class="bar grow"><i style="width:${temPct}%;background:linear-gradient(90deg,var(--t-acc),var(--t-acc2))"></i></div><b data-count="${temPct}" data-count-suffix="%">${temPct}%</b></div>
      <div class="pb-row"><span>Japonés</span><div class="bar grow"><i style="width:${jpPct}%;background:linear-gradient(90deg,var(--t-acc2),var(--t-acc))"></i></div><b data-count="${jpPct}" data-count-suffix="%">${jpPct}%</b></div>
      <div class="pb-row"><span>Tests</span><div class="bar grow"><i style="width:${tqPct}%;background:linear-gradient(90deg,var(--t-acc2),var(--t-acc3))"></i></div><b data-count="${tqPct}" data-count-suffix="%">${tqPct}%</b></div>
    </div>
    <div class="prog-msg">🐱🌸 <b>¡Vas genial${CFG.OWNER_NAME?', '+esc(CFG.OWNER_NAME):''}!</b><div class="prog-sub">Estás más cerca de tus metas.</div></div>
  </div>
  </div>

  ${SHOW_HOY_NOTES ? `
  <div class="sec rise" style="animation-delay:.26s"><h2>${THEME_OP?ROSETA(16):''} Apuntes recientes</h2><button class="link" data-go="apuntes">Todos</button></div>
  <div class="rise" style="animation-delay:.3s">
  ${notas.length ? notas.map(n=>`
    <div class="card note-card clickable" data-note="${n.id}"><b>${esc(n.title)||'Sin título'}</b>
      <div class="prev">${(esc(n.body)||'').slice(0,110)}</div>
      <div class="foot">${new Date(n.updated_at).toLocaleDateString('es-ES',{day:'numeric',month:'short'})}${n.tags?` · <span class="tag">${esc(n.tags)}</span>`:''}</div></div>`).join('')
    : `<div class="empty">${ic('note',26)}<div>Sin apuntes todavía. Empieza uno desde Apuntes.</div></div>`}
  </div>` : ''}
  ${SHOW_PEDIR_INSTINCT ? `
  <div class="card rise" style="animation-delay:.32s" id="pi-card">
    <div class="row"><h2 class="grow" style="font-size:17px">Pedir a Instinct</h2>${ic('send',18)}</div>
    <div class="mut small" style="margin:-2px 0 10px">Escríbele o grábale un audio: se abre WhatsApp con todo listo y solo tienes que darle a enviar.</div>
    <textarea id="pi-text" rows="3" placeholder="Escribe tu mensaje..." style="min-height:0"></textarea>
    <div class="row" style="margin-top:2px;gap:8px;flex-wrap:wrap">
      <button class="btn cta-ghost" id="pi-rec">${ic('mic',15)} Grabar audio</button>
      <button class="btn cta-ghost" id="pi-save" style="display:none">${ic('download',15)} Guardar audio</button>
      <button class="btn cta-ghost" id="pi-del" style="display:none">${ic('trash',15)} Quitar</button>
      <button class="btn primary grow" id="pi-send">${ic('send',15,2)} Enviar por WhatsApp</button>
    </div>
    <div id="pi-audio" style="margin-top:8px"></div>
    <div id="pi-msg" class="mut small" style="margin-top:6px"></div>
    <div class="mut small" style="margin-top:4px;text-align:right;opacity:.5">v1324</div>
  </div>` : ''}
  </div>`;
}
/* 4.4.3 (1-dic, el usuario 18:01): el pie "SEI versión / Privacidad" sale de Inicio y de la
   Agenda (no le aporta información); la versión y el enlace de Privacidad viven en
   Configuración > Info. */

/* Agenda de hoy en la página principal: solo los eventos de hoy de sus calendarios visibles. */
function hoyAgendaHTML() {
  if (cal.connected === null) return `<div class="empty">${ic('calendar',26)}<div>Cargando tu agenda...</div></div>`;
  if (cal.connected === false) return `<div class="empty">${ic('calendar',26)}<div>Conecta tu Google Calendar desde Agenda para ver aquí tu día.</div></div>`;
  if (cal.connected === 'error') return `<div class="empty">${ic('calendar',26)}<div>No se pudo cargar la agenda.</div></div>`;
  const hkeys = hiddenSet();
  const k = calDayKey(new Date());
  const evs = cal.events.filter(ev => calDayKey(evStart(ev)) === k && !hkeys.has(ev._cal.id + '|' + ev.id));
  if (!evs.length) return `<div class="empty">${ic('sparkle',26)}<div>Hoy no tienes nada en la agenda.</div></div>`;
  return evs.map(ev => {
    const time = ev.start.dateTime ? evStart(ev).toLocaleTimeString('es-ES',{hour:'2-digit',minute:'2-digit'}) : 'Todo el día';
    const mins = (ev.start.dateTime && ev.end && ev.end.dateTime) ? Math.round((new Date(ev.end.dateTime) - evStart(ev))/60000) : 0;
    const dur = mins > 0 ? (mins >= 90 ? ' · ' + Math.floor(mins/60) + ' h' + (mins%60 ? ' ' + (mins%60) + ' min' : '') : ' · ' + mins + ' min') : '';
    return `<button class="ag-ev ag-ev-cal" data-go="agenda"
      style="width:100%;background:linear-gradient(100deg,${esc(ev._cal.color)}4d,${esc(ev._cal.color)}1f 68%,${esc(ev._cal.color)}0a);border-color:${esc(ev._cal.color)}73">
      <span class="ag-ev-main"><b>${esc(ev.summary || '(sin título)')}</b><small>${time} · ${esc(ev._cal.name)}${dur}</small></span>
    </button>`;
  }).join('');
}

function vTareas() {
  const areas = ['personal','trabajo','estudios'];
  const nPend = cache.tasks.filter(t=>!t.done).length;
  return `${header('Tareas',`${nPend} pendiente${nPend===1?'':'s'}`)}
  <div class="add-box rise" style="animation-delay:.05s">
    <input id="nt-title" placeholder="Nueva tarea...">
    <div class="chips" id="nt-chips">${areas.map((a,i)=>`<div class="chip ${i===0?'on':''}" data-area="${a}">${a[0].toUpperCase()+a.slice(1)}</div>`).join('')}</div>
    <button class="btn primary block" id="nt-add">${ic('plus',17,2.2)} Añadir tarea</button>
  </div>
  ${areas.map((a,ai)=>{
    const list = cache.tasks.filter(t=>t.area===a);
    if(!list.length) return '';
    return `<div class="sec rise" style="animation-delay:${.1+ai*.05}s"><h2><span class="area-dot ${AREA_DOT[a]}"></span>${a[0].toUpperCase()+a.slice(1)}</h2><span class="count">${list.filter(t=>!t.done).length}</span></div>` +
      list.map((t,i)=>`
      <div class="card task rise" style="animation-delay:${.12+ai*.05+i*.03}s"><button class="chk ${t.done?'done':''}" data-task="${t.id}">${ic('check',14,3)}</button>
      <div class="grow txt ${t.done?'done':''}">${esc(t.title)}</div>
      <button class="icon-btn" data-del-task="${t.id}" title="Borrar">${ic('trash',16)}</button></div>`).join('');
  }).join('') || `<div class="empty rise" style="animation-delay:.1s">${ic('squareCheck',26)}<div>Sin tareas todavía. Añade la primera arriba.</div></div>`}`;
}

function vApuntes() {
  return `${header('Apuntes','Tus notas, ordenadas por etiquetas')}
  <button class="btn primary block rise" style="animation-delay:.05s" id="note-new">${ic('plus',17,2.2)} Apunte nuevo</button>
  <div class="mt"></div>
  ${cache.notes.map((n,i)=>`
    <div class="card note-card clickable rise" style="animation-delay:${.08+i*.04}s" data-note="${n.id}"><b>${esc(n.title)||'Sin título'}</b>
    <div class="prev">${(esc(n.body)||'').slice(0,140)}</div>
    <div class="foot">${new Date(n.updated_at).toLocaleDateString('es-ES',{day:'numeric',month:'short'})}${n.tags?` · <span class="tag">${esc(n.tags)}</span>`:''}</div></div>`).join('')
    || `<div class="empty rise" style="animation-delay:.08s">${ic('note',26)}<div>Todavía no hay apuntes. El primero cuesta, luego fluye.</div></div>`}`;
}

function vApunte(n) {
  return `<header class="top rise"><button class="icon-btn" data-back>${ic('back',18)}</button><div class="grow"><h1 class="small-h">${n.id?'Editar apunte':'Apunte nuevo'}</h1></div></header>
  <div class="card rise" style="animation-delay:.05s">
    <label>Título</label><input id="ed-title" value="${esc(n.title||'')}" placeholder="¿De qué va?">
    <label>Etiquetas</label><input id="ed-tags" value="${esc(n.tags||'')}" placeholder="estudios, japonés, inglés, trabajo...">
    <label>Contenido</label><textarea id="ed-body" placeholder="Escribe aquí...">${esc(n.body||'')}</textarea>
    <div class="row mt"><button class="btn primary grow" id="ed-save">Guardar</button>
    ${n.id ? `<button class="icon-btn" id="ed-del" title="Borrar">${ic('trash',17)}</button>` : ''}</div>
  </div>`;
}

/* Subapartados como tarjetitas con icono y esquinita de color (peticion del usuario, 24-nov-2026). */
const subCard = (on, attr, id, icn, label, color) =>
  `<button class="subcard ${on?'on':''}" ${attr}="${id}" type="button" style="--corner:${color}">
    <span class="subcard-ic" style="background:${color}">${ic(icn,16)}</span>
    <span class="subcard-lab">${label}</span></button>`;
const estudiosSel = () => `<div class="subcards rise" id="est-sub" style="animation-delay:.03s">
  ${subCard(estudiosSub==='temario','data-est','temario','book','Temario','var(--t-acc2)')}
  ${subCard(estudiosSub==='tests','data-est','tests','note','Tests','#42d692')}
  ${subCard(estudiosSub==='simulacros','data-est','simulacros','target','Simulacros','#ff9f43')}</div>`;

/* Unidad desplegable (mismo diseno que las unidades de Japones): cabecera con
   titulo y recuento, filas numeradas con estado. El abierto/cerrado se recuerda. */
/* Estado de una unidad segun sus filas: todas doradas = dorada; todas verdes o doradas = verde; si no, neutra. */
const unState = st => (st.length && st.every(x => x === 'perfect')) ? 'perfect' : (st.length && st.every(x => x === 'perfect' || x === 'done')) ? 'done' : '';
const unOpenGet = k => { try { const v = sessionStorage.getItem('sala_un_' + k); return v === null ? null : v === '1'; } catch(e) { return null; } };
document.addEventListener('toggle', e => { const d = e.target; if (d && d.dataset && d.dataset.unKey) { try { sessionStorage.setItem('sala_un_' + d.dataset.unKey, d.open ? '1' : '0'); } catch(_) {} } }, true);
function unDetails(key, title, sub, defOpen, rowsHtml, state) {
  const st = unOpenGet(key); const open = st === null ? defOpen : st;
  return `<details class="card un-unidad${state === 'perfect' ? ' un-gold' : state === 'done' ? ' un-ok' : ''}" data-un-key="${esc(key)}"${open ? ' open' : ''}><summary><div class="grow"><b>${title}</b><div class="un-mini">${sub}</div></div><span class="un-chev">›</span></summary>${rowsHtml}</details>`;
}

function vEstudios() {
  if (estudiosSub === 'tests') return `${header('Estudios','Tu grado, tema a tema. Temario y tests.')}${estudiosSel()}${vTests(true)}`;
  if (estudiosSub === 'simulacros') return `${header('Estudios','Tu grado, tema a tema. Temario, tests y simulacros.')}${estudiosSel()}${vSimulacros()}`;
  if (!AUD.loaded && !AUD.loading) audLoad();
  const mods = [...new Set(cache.topics.map(t=>t.module))];
  const mord = CFG.MODULE_ORDER || [];
  mods.sort((x,y)=>{const ix=mord.indexOf(x), iy=mord.indexOf(y); return (ix<0?99:ix)-(iy<0?99:iy);});
  /* Las cuentas atrás (exámenes, Otro...) ya no salen aquí: viven en
     Agenda > Tareas importantes (4.3, petición del usuario). */
  return `${header('Estudios','Tu grado, tema a tema. Temario y tests.')}
  ${estudiosSel()}
  ${(() => { const firstOpen = mods.find(m => cache.topics.some(t => t.module===m && !t.done)); return mods.map((m,mi)=>{
    const ts = cache.topics.filter(t=>t.module===m);
    const done = ts.filter(t=>t.done).length;
    const temSt = t => { const tb = topicBank(t); return tb && bankPerfecto(tb) ? 'perfect' : (tb && bankDominado(tb) ? 'done' : ''); };
    return unDetails('tem:'+m, esc(m), `${done}/${ts.length} hechos`, m===firstOpen, ts.map((t,i)=>`<div class="un-lesson${t.done?(temSt(t)==='perfect'?' test-perfect':' test-done'):''}"><div class="un-row"><span class="un-num">${String(i+1).padStart(2,'0')}</span><div class="grow"><b>${esc(t.title)}</b><div class="un-mini">${t.done?'Hecho':'Pendiente'}</div></div>
      ${t.url?`<a class="icon-btn" href="${esc(t.url)}" target="_blank" rel="noopener" title="Abrir">${ic('link',16)}</a>`:''}
      ${audEpsOf(t).length?`<button class="icon-btn" data-au-open="${t.id}" title="Escuchar" style="${AUD.open[t.id]?'color:var(--acc)':''}">${ic('play',16)}</button>`:''}
      <button class="chk ${t.done?'done':''}" data-topic="${t.id}">${ic('check',14,3)}</button></div>${audPanel(t)}</div>`).join(''), unState(ts.map(temSt)));
  }).join(''); })()}
  ${(()=>{const rs=cache.resources.filter(r=>r.section==='estudios');return rs.length?`<div class="sec rise" style="animation-delay:.2s"><h2>Recursos</h2></div>
  ${rs.map((r,i)=>`
    <a class="card link-row clickable rise" style="animation-delay:${.22+i*.04}s" href="${esc(r.url)}" target="_blank" rel="noopener">
    <span class="link-ic">${ic('link',18)}</span><span class="grow"><b>${esc(r.title)}</b><span>${esc(r.note||'')}</span></span>${ic('chev',16)}</a>`).join('')}`:''})()}`;
}

/* 5.0: la flecha de cada unidad de Estudios abre sus audios (podcast por unidad) en lugar del PDF.
   El manifest (lista de episodios con su URL) vive en la cuenta del usuario (sala_settings, clave audio_manifest, {url}); los MP3 no estan en este repo.
   Un unico <audio> fuera del DOM sigue sonando aunque la pantalla se repinte. */
const AUD = { a: new Audio(), eps: [], loaded: false, cur: null, open: {}, rate: 1 };
AUD.a.preload = 'none';
const audFmt = sec => { sec = Math.max(0, Math.floor(sec || 0)); const m = Math.floor(sec / 60), r = sec % 60; return m + ':' + String(r).padStart(2, '0'); };
const audNum = t => { const m = /Unidad\s+(\d+)/i.exec(t.title || ''); return m ? Number(m[1]) : t.ord; };
const audEpsOf = t => AUD.eps.filter(e => e.asignatura === t.module && Number(e.unidad) === audNum(t)).sort((x, y) => (x.parte || 1) - (y.parte || 1) || (x.orden || 0) - (y.orden || 0));
async function audLoad() {
  AUD.loading = true;
  try {
    const { data } = await sb.from('sala_settings').select('value').eq('key', 'audio_manifest').maybeSingle();
    const cfg = data && data.value ? JSON.parse(data.value) : null;
    if (!cfg || !cfg.url) { AUD.loaded = true; return; }
    const r = await fetch(cfg.url, { cache: 'no-store' }); const j = await r.json();
    AUD.eps = (Array.isArray(j) ? j : (j.episodes || [])).filter(e => e && e.mp3_url);
  } catch (e) { AUD.eps = []; }
  AUD.loaded = true; if (tab === 'estudios') render();
}
function audEpHtml(e, n) {
  const on = AUD.cur === e.id, playing = on && !AUD.a.paused, dur = Number(e.duracion_seg) || 0;
  return `<div class="au-ep" data-au-ep="${esc(e.id)}"><button class="icon-btn au-pl" data-au-play="${esc(e.id)}" title="${playing ? 'Pausar' : 'Escuchar'}">${ic(playing ? 'pause' : 'play', 15)}</button>
    <div class="grow"><div class="au-t">${esc((e.titulo || ('Parte ' + (e.parte || n))).replace(/^Unidad\s+\d+,\s*/i, '').replace(/^./, c => c.toUpperCase()))}</div><input type="range" class="au-r" data-au-seek="${esc(e.id)}" min="0" max="1000" value="${on && AUD.a.duration ? Math.round(AUD.a.currentTime / AUD.a.duration * 1000) : 0}"></div>
    <span class="au-time">${on ? audFmt(AUD.a.currentTime) + ' / ' : ''}${audFmt(on && AUD.a.duration ? AUD.a.duration : dur)}</span></div>`;
}
function audPanel(t) {
  const eps = audEpsOf(t); if (!eps.length || !AUD.open[t.id]) return '';
  return `<div class="au-panel">${eps.map(audEpHtml).join('')}<div class="au-bar"><button class="btn au-rate" data-au-rate>${AUD.rate}x</button></div></div>`;
}
function audSync() {
  const e = AUD.eps.find(x => x.id === AUD.cur); if (!e) return;
  const el = document.querySelector(`[data-au-ep="${CSS.escape(e.id)}"]`); if (!el) return;
  const r = el.querySelector('.au-r'); if (r && !r.matches(':active') && AUD.a.duration) r.value = Math.round(AUD.a.currentTime / AUD.a.duration * 1000);
  const tm = el.querySelector('.au-time'); if (tm) tm.textContent = audFmt(AUD.a.currentTime) + ' / ' + audFmt(AUD.a.duration || e.duracion_seg);
  const b = el.querySelector('.au-pl'); if (b) b.innerHTML = ic(AUD.a.paused ? 'play' : 'pause', 15);
}
AUD.a.addEventListener('timeupdate', audSync); AUD.a.addEventListener('play', audSync); AUD.a.addEventListener('pause', audSync); AUD.a.addEventListener('loadedmetadata', audSync);
AUD.a.addEventListener('ended', () => {
  const i = AUD.eps.findIndex(x => x.id === AUD.cur); const cur = AUD.eps[i]; if (!cur) return;
  const nx = AUD.eps.filter(x => x.asignatura === cur.asignatura && Number(x.unidad) === Number(cur.unidad)).sort((p, q) => (p.parte || 1) - (q.parte || 1) || (p.orden || 0) - (q.orden || 0));
  const k = nx.findIndex(x => x.id === cur.id); if (nx[k + 1]) audPlay(nx[k + 1].id); else audSync();
});
function audPlay(id) {
  const e = AUD.eps.find(x => x.id === id); if (!e) return;
  if (AUD.cur === id) { if (AUD.a.paused) AUD.a.play().catch(() => {}); else AUD.a.pause(); return; }
  AUD.cur = id; AUD.a.src = e.mp3_url; AUD.a.playbackRate = AUD.rate; AUD.a.play().catch(() => {});
  try { if ('mediaSession' in navigator) navigator.mediaSession.metadata = new MediaMetadata({ title: e.titulo || 'Estudio', artist: e.asignatura || 'SEI' }); } catch (x) {}
  if (tab === 'estudios') render();
}

const nextFor = lang => {
  const ls = cache.lessons.filter(l => l.lang === lang).sort((a, b) => a.day - b.day);
  const undone = ls.find(l => !cache.results.some(r => r.lesson_id === l.id));
  if (!undone) return null;
  const idx = ls.indexOf(undone);
  const prev = idx > 0 ? ls[idx - 1] : null;
  let repaso = false;
  if (prev) {
    const best = Math.max(-1, ...cache.results.filter(r => r.lesson_id === prev.id).map(r => r.score));
    repaso = best >= 0 && best < (prev.quiz || []).length;
  }
  return { lesson: undone, repaso };
};
const nextCard = lang => {
  if (!cache.lessons.some(l => l.lang === lang)) return '';
  const nx = nextFor(lang);
  const badge = lang === 'ja' ? 'あ' : 'EN';
  const name = lang === 'ja' ? 'Japonés' : 'Inglés';
  if (!nx) return `<div class="card rise" style="animation-delay:.06s"><div class="lesson-row">
    <span class="lang-badge ${lang}">${badge}</span>
    <div class="grow"><b>${name}: tanda completada</b>
    <div class="meta">Has terminado todas las sesiones de esta tanda. Tu asistente prepara la siguiente y aparecerá aquí cuando esté lista.</div></div></div></div>`;
  return `<div class="card clickable rise" style="animation-delay:.06s" data-lesson="${nx.lesson.id}"><div class="lesson-row">
    <span class="lang-badge ${lang}">${badge}</span>
    <div class="grow"><b>Siguiente: ${esc(nx.lesson.title)}</b>
    <div class="meta">${nx.repaso ? 'La sesión anterior te salió floja: repásala si quieres antes' : name + ' · sesión ' + nx.lesson.day}</div></div>
    ${ic('chev',16)}</div></div>`;
};

/* Recarga japonés/kana/lecciones tras practicar, para que Idiomas y la tarjeta lateral
   reflejen el progreso real al volver, sin recargar la app (petición del usuario, 22-nov-2026). */
async function refreshLang() {
  try {
    const [jpR, kR, lR, rR] = await Promise.all([
      sb.from('jp_learning').select('payload').maybeSingle(),
      sb.from('kana_stats').select('*'),
      sb.from('lessons').select('*').order('day'),
      sb.from('quiz_results').select('*'),
    ]);
    cache.jp = jpR.data?.payload || null;
    cache.kanaRows = kR.data || [];
    cache.lessons = lR.data || [];
    cache.results = rR.data || [];
    try { const jm = await import('./japanese.js?v=11'); jpHoy = await jm.jpToday(sb); } catch(e) {}
  } catch(e) { /* conserva lo que hubiera en caché */ }
}
const jpStats = () => {
  const jp = cache.jp || null;
  const hist = (jp && jp.history) || [];
  return {
    jp, hist,
    sessions: hist.filter(x => x.kind === 'lesson').length,
    mastered: jp ? Object.values(jp.progress || {}).filter(p => p && p.mastered).length : 0,
    total: JP_UNITS.length,
    placement: hist.find(x => x.kind === 'placement') || null,
  };
};
const jpUnitTitle = id => JP_UNITS.find(u => u.id === id)?.title || String(id || '');
const fmtSessionDay = iso => new Date(iso).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' }) +
  ' · ' + new Date(iso).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });

function vIdiomas() {
  const lp = langProgress();
  const js = jpStats();
  const kRows = cache.kanaRows || [];
  const kanaOk = kRows.reduce((a, r) => a + (r.ok || 0), 0);
  /* Home de Idiomas con widgets al estilo del Inicio (peticion del usuario, 26-nov-2026):
     proxima actividad en hero, tiles con datos reales y anillo de progreso. */
  const jpPct = js.total ? Math.round(js.mastered/js.total*100) : 0;
  const jpByDay = {};
  js.hist.forEach(x => { if (x.kind === 'lesson' && x.at) { const d = String(x.at).slice(0,10); jpByDay[d] = (jpByDay[d] || 0) + 1; } });
  let cum = 0;
  const jpSeries = Object.keys(jpByDay).sort().map(d => cum += jpByDay[d]);
  const RING_C = (2*Math.PI*44).toFixed(1);
  const nextTitle = jpHoy ? (jpHoy.started ? (jpHoy.review ? 'Repaso: ' : '') + esc(jpHoy.title) : 'Prueba de nivel') : 'Todo al día ✓';
  const planPct = lp.total ? Math.round(lp.hechas/lp.total*100) : 0;
  const kanaPct = Math.min(100, Math.round(kRows.length/104*100));
  return `${header('Idiomas','Japonés e inglés en sesiones cortas.')}
  <div class="hoy-row rise" style="animation-delay:.04s">
    <div class="tile hero-mini clickable" data-japanese>
      <span class="wm wm-txt wm-mini wm-onp">あ</span>
      <span class="tile-go">${ic('chev',16)}</span>
      <div class="kicker">Japonés</div>
      <div class="big">${js.mastered}<small>/${js.total}</small></div>
      <div class="lab">Unidades</div>
      <div class="bar"><i style="width:${jpPct}%"></i></div>
    </div>
    <div class="tile clickable" data-kana>
      <span class="wm wm-blue wm-txt wm-mini">ア</span>
      <span class="tile-go">${ic('chev',16)}</span>
      <div class="tile-main">
        <div class="grow"><div class="big">${kRows.length}</div>
        <div class="lab">Kana practicado · ${kanaOk} aciertos</div></div>
      </div>
      <div class="bar"><i style="width:${kanaPct}%"></i></div>
    </div>
    <div class="tile clickable" data-japanese>
      <span class="wm wm-mini" style="color:var(--t-acc)">${ic('play',36)}</span>
      <span class="tile-go">${ic('chev',16)}</span>
      <div class="tile-main">
        <div class="grow"><div class="big">${js.sessions}</div>
        <div class="lab">Sesiones de japonés</div></div>
        ${jpSeries.length>1 ? sparkSVG(jpSeries,'var(--t-acc)',64,32) : ''}
      </div>
      <div class="bar"><i style="width:${Math.min(100, js.sessions*3)}%"></i></div>
    </div>
  </div>

  <div class="card prog-card rise" style="animation-delay:.08s">
    <div class="row"><h2 class="grow">Tu progreso</h2></div>
    <div class="mut small" style="margin:-2px 0 8px">Se actualiza solo cada vez que practicas</div>
    <div class="ring-wrap"><svg viewBox="0 0 110 110" width="126" height="126">
      <defs><linearGradient id="rg-idi" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="var(--t-acc)"/><stop offset="1" stop-color="var(--t-acc3)"/></linearGradient></defs>
      <circle cx="55" cy="55" r="44" fill="none" stroke="rgba(150,180,255,.15)" stroke-width="11"/>
      <circle cx="55" cy="55" r="44" fill="none" stroke="url(#rg-idi)" stroke-width="11" stroke-linecap="round" stroke-dasharray="${RING_C}" stroke-dashoffset="${(RING_C*(1-jpPct/100)).toFixed(1)}" transform="rotate(-90 55 55)"/>
      <text x="55" y="52" text-anchor="middle" fill="#fff" font-size="21" font-weight="800">${jpPct}%</text>
      <text x="55" y="69" text-anchor="middle" fill="rgba(220,230,255,.6)" font-size="9.5">Japonés</text>
    </svg></div>
    <div class="prog-bars">
      <div class="pb-row"><span>Japonés</span><div class="bar grow"><i style="width:${jpPct}%;background:linear-gradient(90deg,var(--t-acc2),var(--t-acc))"></i></div><b>${js.mastered}/${js.total}</b></div>
      ${lp.total ? `<div class="pb-row"><span>Plan</span><div class="bar grow"><i style="width:${planPct}%;background:linear-gradient(90deg,var(--t-acc),var(--t-acc2))"></i></div><b>${lp.hechas}/${lp.total}</b></div>` : ''}
      <div class="pb-row"><span>Kana</span><div class="bar grow"><i style="width:${kanaPct}%;background:linear-gradient(90deg,var(--t-acc2),var(--t-acc3))"></i></div><b>${kRows.length}</b></div>
    </div>
    <div class="prog-msg">🌸 <b>${js.placement ? `Prueba de nivel: ${js.placement.score}/${js.placement.total}` : 'Sin prueba de nivel todavía'}</b><div class="prog-sub">${js.sessions===1 ? '1 sesión' : js.sessions + ' sesiones'} de japonés completada${js.sessions===1?'':'s'}.</div></div>
  </div>
  ${cache.lessons.length ? `<div class="sec rise" style="animation-delay:.1s"><h2>Continúa por aquí</h2></div>
  ${['ja','en'].map(nextCard).join('')}` : ''}
  ${cache.lessons.length ? cache.lessons.map((l,i)=>{
    const rs = cache.results.filter(r=>r.lesson_id===l.id);
    const best = rs.length ? Math.max(...rs.map(r=>r.score)) : -1;
    const tot = rs.length ? rs[0].total : (l.quiz||[]).length;
    const perf = best >= 0 && tot > 0 && best === tot;
    return `<div class="card clickable rise${perf?' test-perfect':rs.length?' test-done':''}" style="animation-delay:${.12+i*.04}s" data-lesson="${l.id}"><div class="lesson-row">
    <span class="lang-badge ${l.lang==='ja'?'ja':'en'}">${l.lang==='ja'?'あ':'EN'}</span>
    <div class="grow"><b>${esc(l.title)}</b><div class="meta">${l.lang==='ja'?'Japonés':'Inglés'} · sesión ${l.day}</div></div>
    ${rs.length?`<span class="pill ${perf?'gold':'ok'}">${best}/${tot}</span>`:'<span class="pill">pendiente</span>'}</div></div>`;
  }).join('') : ''}
  ${(()=>{const rs=cache.resources.filter(r=>r.section==='idiomas');return rs.length?`<div class="sec rise" style="animation-delay:.2s"><h2>Recursos</h2></div>
  ${rs.map((r,i)=>`
    <a class="card link-row clickable rise" style="animation-delay:${.22+i*.04}s" href="${esc(r.url)}" target="_blank" rel="noopener">
    <span class="link-ic">${ic(r.url.includes('youtube')?'video':'link',18)}</span><span class="grow"><b>${esc(r.title)}</b><span>${esc(r.note||'')}</span></span>${ic('chev',16)}</a>`).join('')}`:''})()}`;
}
function vLesson(l) {
  const res = cache.results.find(r=>r.lesson_id===l.id);
  const quiz = l.quiz || [];
  return `<header class="top rise"><button class="icon-btn" data-back>${ic('back',18)}</button>
    <div class="grow"><h1 class="small-h">${esc(l.title)}</h1><div class="sub">${l.lang==='ja'?'Japonés':'Inglés'} · sesión ${l.day}</div></div></header>
  <div class="card lesson-body rise" style="animation-delay:.05s">${l.body||''}</div>
  ${l.video_url?`<a class="card link-row clickable rise" style="animation-delay:.08s" href="${esc(l.video_url)}" target="_blank" rel="noopener"><span class="link-ic">${ic('video',18)}</span><span class="grow"><b>Vídeo de la sesión</b><span>YouTube</span></span>${ic('chev',16)}</a>`:''}
  ${(l.body||'').includes('class="jp"') ? `<button class="btn block rise" style="animation-delay:.09s;margin-top:10px" id="les-listen">${ic('play',16,2)} Escuchar la lectura en voz alta</button><div id="les-listen-note" class="mut small" style="margin-top:6px"></div>` : ''}
  ${quiz.length?`<div class="sec rise" style="animation-delay:.1s"><h2>Mini-test</h2><span class="count">${quiz.length} preguntas</span></div><div id="quiz">${quiz.map((q,i)=>`
    <div class="card rise" style="animation-delay:${.12+i*.04}s" data-q="${i}"><b>${esc(q.q)}</b><div class="mt">
    ${q.opts.map((o,j)=>`<button class="quiz-opt" data-opt="${j}">${esc(o)}</button>`).join('')}</div></div>`).join('')}
    <button class="btn primary block" id="quiz-send">Corregir</button></div>
    <div id="quiz-out"></div>`:''}
  ${res?`<div class="card mt rise"><div class="row"><span class="link-ic" style="color:var(--ok)">${ic('check',20)}</span><div class="grow"><b>Ya la completaste: ${res.score}/${res.total}</b></div></div></div>`:''}`;
}

/* ---------- Tests ---------- */
const BANKS = CFG.TEST_BANKS || [];
/* Número de unidad del banco (p.ej. "Marketing Digital U07" -> "7"); si no hay, siglas de la asignatura. */
const bankBadge = (bank, subject) => { const m = /U(\d+)/.exec(bank); return m ? String(parseInt(m[1], 10)) : subject.slice(0,3).toUpperCase(); };
/* Mejor nota a cero tras reescribir un banco: test_best_reset = {banco: fecha ISO}; el historial no se borra, solo no cuenta para la mejor nota ni el dorado. */
let testBestReset = {};
const afterReset = a => !testBestReset[a.bank] || new Date(a.created_at) >= new Date(testBestReset[a.bank]);
const bankStats = bank => {
  const l = cache.testAttempts.filter(a => a.bank===bank);
  if (!l.length) return null;
  const fulls = l.filter(a => a.kind === 'full' && afterReset(a));
  return { n:l.length, best: fulls.length ? Math.max(...fulls.map(a=>Math.round(100*a.score/a.total))) : null, last:l[0] };
};
const stateByQid = () => { const m = {}; cache.testStates.forEach(s => { m[s.question_id] = s; }); return m; };

/* Racha de estudio: dias seguidos (hasta hoy o ayer) con alguna actividad de estudio. */
function rachaEstudio() {
  const days = new Set();
  (cache.results || []).forEach(r => { if (r.created_at) days.add(String(r.created_at).slice(0, 10)); });
  (cache.testAttempts || []).forEach(a => { if (a.created_at) days.add(String(a.created_at).slice(0, 10)); });
  ((cache.jp && cache.jp.history) || []).forEach(x => { if (x.at) days.add(String(x.at).slice(0, 10)); });
  const key = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const d = new Date();
  if (!days.has(key(d))) d.setDate(d.getDate() - 1);
  let n = 0;
  while (days.has(key(d))) { n++; d.setDate(d.getDate() - 1); }
  return n;
}

/* Bancos en orden de unidad (U01, U02...), peticion del usuario 22-nov-2026. */
const unitNum = b => { const m = String(b.bank).match(/(\d+)/); return m ? +m[1] : 999; };
const bankProgress = bank => {
  const rows = cache.testStates.filter(s => s.bank === bank);
  if (!rows.length) return null;
  return { vistas: rows.length, dominadas: rows.filter(s => s.last_correct).length };
};
/* Verde solo cuando TODAS las preguntas del banco estan dominadas (peticion del usuario, 29-nov-2026). */
const bankDominado = bank => { const tot = (cache.testCounts||{})[bank]||0; const pr = bankProgress(bank); return !!(pr && tot > 0 && pr.dominadas >= tot); };
const bankPerfecto = bank => cache.testAttempts.some(a => a.bank===bank && a.kind==='full' && a.score===a.total && afterReset(a));
const topicBank = t => { const m = /(\d+)/.exec(String(t.title||'')); if (!m) return null; const n = parseInt(m[1],10);
  const b = BANKS.find(x => x.subject === t.module && (/U(\d+)/.exec(x.bank)||[])[1] && parseInt(/U(\d+)/.exec(x.bank)[1],10) === n); return b ? b.bank : null; };
const bankCardMeta = (bank, st) => {
  const parts = [];
  if (st) parts.push(`${st.n} intento${st.n===1?'':'s'}${st.best!=null ? ` · mejor nota ${st.best}%` : ''}`);
  const pr = bankProgress(bank);
  if (pr) parts.push(`${pr.vistas} vistas · ${pr.dominadas} dominadas`);
  return parts.length ? parts.join(' · ') : 'Sin intentos todavía';
};

function vTests(inner = false) {
  const subs = [...new Set(BANKS.map(b=>b.subject))];
  const dueTests = cache.testStates.filter(isDue);
  const errTests = cache.testStates.filter(x => x.fail > 0).sort((a,b) => (b.fail-a.fail) || String(b.updated_at||'').localeCompare(String(a.updated_at||'')));
  const savedRun = loadSavedRun();
  return `${inner ? '' : header('Tests','Bancos de tus PDF de estudio')}
  ${savedRun ? `<div class="card rise" style="animation-delay:.03s"><div class="lesson-row">
    <span class="lang-badge ja">▶</span>
    <div class="grow"><b>Test a medias: ${esc(savedRun.bank.bank)}</b>
    <div class="meta">Pregunta ${(savedRun.i||0)+1} de ${savedRun.list.length}${savedRun.sim ? ' · simulacro en curso' : ''} · se retoma donde lo dejaste</div></div></div>
    <div class="row" style="margin-top:10px">
      <button class="btn primary grow" id="ts-resume">Continuar</button>
      <button class="btn ghost grow" id="ts-discard">Descartar</button>
    </div></div>` : ''}
  ${dueTests.length ? `<div class="card clickable rise" style="animation-delay:.04s" id="ts-review"><div class="lesson-row">
    <span class="lang-badge en">🔁</span>
    <div class="grow"><b>Repasar hoy · ${dueTests.length} pregunta${dueTests.length===1?'':'s'}</b>
    <div class="meta">Repaso espaciado: tocan según cuándo las fallaste o las viste por última vez</div></div>
    ${ic('chev',16)}</div></div>` : ''}
  ${errTests.length ? `<div class="card clickable rise" style="animation-delay:.045s" id="ts-errors"><div class="lesson-row">
    <span class="lang-badge ja">✗</span>
    <div class="grow"><b>Repaso de errores · ${errTests.length} pregunta${errTests.length===1?'':'s'}</b>
    <div class="meta">Test automático con las que has fallado alguna vez, de todos los temas · primero las que más fallas</div></div>
    ${ic('chev',16)}</div></div>` : ''}
  ${(() => { const firstOpenS = subs.find(sj => BANKS.filter(b=>b.subject===sj).some(b => !bankDominado(b.bank))); return subs.map((sj,si) => {
    const bs = BANKS.filter(b=>b.subject===sj).slice().sort((a,b2)=>unitNum(a)-unitNum(b2) || a.bank.localeCompare(b2.bank));
    const okN = bs.filter(b => bankDominado(b.bank)).length;
    return unDetails('tst:'+sj, esc(sj), `${okN}/${bs.length} dominados`, sj===firstOpenS, bs.map((b,i) => {
      const st = bankStats(b.bank);
      const pr2 = bankProgress(b.bank);
      const total2 = (cache.testCounts||{})[b.bank]||0;
      const done2 = bankDominado(b.bank);
      return `<button class="un-lesson clickable${bankPerfecto(b.bank)?' test-perfect':(done2?' test-done':'')}" data-bank="${esc(b.bank)}"><div class="un-row"><span class="un-num">${String(i+1).padStart(2,'0')}</span>
      <div class="grow"><b>${esc(b.bank)}</b>${b.comp?' <span class="pill warn">Complementario</span>':''}
      <div class="un-mini">${bankCardMeta(b.bank, st)}</div></div><span class="un-go">›</span></div></button>`;
    }).join(''), unState(bs.map(b => bankPerfecto(b.bank) ? 'perfect' : bankDominado(b.bank) ? 'done' : '')));
  }).join(''); })()}
  <div class="mut small center mt">Las preguntas y respuestas vienen de tus PDF de estudio, tal cual.</div>`;
}

function vTestBank(b) {
  const ats = cache.testAttempts.filter(a=>a.bank===b.bank);
  const st = bankStats(b.bank);
  const pr = bankProgress(b.bank);
  const failedEver = cache.testStates.filter(s => s.bank === b.bank && s.fail > 0 && !s.last_correct).length;
  const totalQ = (cache.testCounts||{})[b.bank]||0;
  return `<header class="top rise"><button class="icon-btn" data-back>${ic('back',18)}</button>
  <div class="grow"><h1 class="small-h">${esc(b.bank)}</h1>
  <div class="sub">${esc(b.subject)}${b.comp?' · banco complementario':''}</div></div></header>
  ${THEME_OP?'<div class="ship-space" aria-hidden="true"></div>':''}
  <div class="tiles rise" style="animation-delay:.05s">
    <div class="tile"><div class="lab">${ic('target',14)} Intentos</div><div class="big">${st?st.n:0}</div></div>
    <div class="tile"><div class="lab">${ic('check',14)} Mejor nota</div><div class="big">${st && st.best!=null ? st.best+'<small>%</small>':'—'}</div></div>
  </div>
  ${pr ? `<div class="card rise" style="animation-delay:.06s">
    <div class="row" style="justify-content:space-between"><b>Progreso del banco</b><span class="mut small">${pr.dominadas} dominadas · ${pr.vistas} vistas</span></div>
    <div class="bar" style="margin-top:8px"><i style="width:${Math.min(100, pr.dominadas)}%"></i></div>
  </div>` : ''}
  ${THEME_OP && st && st.best!=null ? `<div class="wanted rise" style="animation-delay:.07s">
    ${HAT(44,'w-hat')}
    <div style="height:22px"></div>
    <div class="w-title">WANTED</div>
    <div class="w-sub">MEJOR MARCA</div>
    <div class="w-score">${st.best}%</div>
    <div class="w-label">${esc(b.bank)} · tu mejor marca hasta ahora</div>
  </div>` : ''}
  <div class="card rise" style="animation-delay:.08s">
    <b>Test del tema</b>
    <div class="mut small" style="margin:4px 0 10px">${totalQ?totalQ+' preguntas':'Todas las preguntas del tema'} en orden aleatorio, con la corrección al momento: respondes y ves enseguida si acertaste.</div>
    <button class="btn primary block" id="bt-start" style="margin-top:6px">${ic('play',17,2)} Empezar test${totalQ?' · '+totalQ+' preguntas':''}</button>
  </div>
  ${failedEver>0 ? `<button class="btn block rise" style="animation-delay:.11s" id="bt-failed">${ic('sparkle',17,1.8)} Repasar las que te cuestan (${failedEver})</button>` : ''}
  ${(() => { const sums = (cache.testSummaries||[]).filter(x => x.bank === b.bank && x.estado === 'lista');
    return sums.length ? `<div class="sec rise" style="animation-delay:.13s"><h2>Resúmenes del tema</h2><span class="count">${sums.length}</span></div>` +
    sums.slice(0,5).map((sm,i) => `<div class="card clickable rise" style="animation-delay:${.14+i*.04}s" data-sum="${sm.id}"><div class="lesson-row">
      <span class="link-ic">${ic('note',18)}</span>
      <div class="grow"><b>Resumen del ${new Date(sm.created_at).toLocaleDateString('es-ES',{day:'numeric',month:'short'})}</b><div class="meta">Tema completo, con énfasis en lo que fallaste</div></div>
      ${ic('chev',16)}</div></div>`).join('') : ''; })()}
  <div class="sec rise" style="animation-delay:.14s"><h2>Historial</h2><span class="count">${ats.length}</span></div>
  ${ats.length ? ats.slice(0,10).map((a,i)=>{
      const pct = Math.round(100*a.score/a.total);
      return `<div class="card hist-row rise" style="animation-delay:${.16+i*.04}s"><div class="grow"><b>${a.score}/${a.total}</b><span class="mut small"> · ${new Date(a.created_at).toLocaleDateString('es-ES',{day:'numeric',month:'short'})} ${new Date(a.created_at).toLocaleTimeString('es-ES',{hour:'2-digit',minute:'2-digit'})}</span></div><span class="pill ${pct>=80?'ok':pct>=50?'acc':'warn'}">${pct}%</span></div>`;
    }).join('') : '<div class="empty">Aún no hay intentos. El primero empieza arriba.</div>'}`;
}

/* Todas las preguntas de varios bancos, paginando de 1000 en 1000 (tope de PostgREST).
   Cada pagina es un GET cacheable por el service worker: sirve tambien sin conexion. */
async function fetchAllQuestions(bankNames) {
  const out = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await sb.from('test_questions').select('*').in('bank', bankNames).order('ord').range(from, from + 999);
    if (error) throw error;
    out.push(...(data || []));
    if (!data || data.length < 1000) break;
  }
  return out;
}

/* Recuento de preguntas por banco, paginado para no quedarse en las primeras 1000 filas. */
async function fetchBankCounts() {
  const m = {};
  for (let from = 0; ; from += 1000) {
    const { data, error } = await sb.from('test_questions').select('bank').range(from, from + 999);
    if (error) throw error;
    (data || []).forEach(q => { m[q.bank] = (m[q.bank]||0)+1; });
    if (!data || data.length < 1000) break;
  }
  return m;
}

/* Vuelta atras desde un intento: los simulacros vuelven a su apartado, no a un banco. */
const runBack = () => {
  if (trun && trun.bank && trun.bank.simulacro) { tab='estudios'; estudiosSub='simulacros'; render(); }
  else openBank(trun.bank);
};

function vSimulacros() {
  const subs = [...new Set(BANKS.map(b=>b.subject))];
  const savedRun = loadSavedRun();
  const simAts = cache.testAttempts.filter(a => a.kind === 'simulacro');
  return `${savedRun && savedRun.bank && savedRun.bank.simulacro ? `<div class="card rise" style="animation-delay:.03s"><div class="lesson-row">
    <span class="lang-badge ja">▶</span>
    <div class="grow"><b>Simulacro a medias: ${esc(savedRun.bank.bank.replace('Simulacro · ',''))}</b>
    <div class="meta">El reloj sigue corriendo · se retoma donde lo dejaste</div></div></div>
    <div class="row" style="margin-top:10px">
      <button class="btn primary grow" id="ts-resume">Continuar</button>
      <button class="btn ghost grow" id="ts-discard">Descartar</button>
    </div></div>` : ''}
  <div class="card rise" style="animation-delay:.04s"><b>Simulacros de examen</b>
    <div class="mut small" style="margin-top:4px">40 preguntas aleatorias de todas las unidades de la asignatura, 50 minutos y corrección automática al final, con nota y fallos. Puedes hacerlos cuantas veces quieras: cada uno mezcla distinto.${navigator.onLine ? '' : ' Estás sin conexión: solo se pueden empezar si descargaste los datos antes (botón de descarga en Inicio).'}</div></div>
  ${subs.map((s2,si) => {
    const ats = simAts.filter(a => a.bank === 'Simulacro · ' + s2);
    const nBanks = BANKS.filter(b=>b.subject===s2).length;
    const best = ats.length ? Math.max(...ats.map(a=>Math.round(100*a.score/a.total))) : null;
    return `<div class="mod-head rise" style="animation-delay:${.06+si*.05}s"><h2>${esc(s2)}</h2><span class="count">${nBanks} unidades</span></div>
    <div class="card rise${ats.length?(best===100?' test-perfect':' test-done'):''}" style="animation-delay:${.07+si*.05}s">
      <div class="row"><span class="link-ic">${ic('target',18)}</span>
      <div class="grow"><b>Simulacro de ${esc(s2)}</b><div class="meta">40 preguntas · 50 minutos${best!=null ? ' · mejor nota ' + best + '%' : ''}</div></div></div>
      <button class="btn primary block" style="margin-top:10px" data-sim="${esc(s2)}">${ic('play',17,2)} Nuevo simulacro</button>
    </div>` +
    (ats.length ? ats.slice(0,5).map((a,i)=>{ const pct=Math.round(100*a.score/a.total);
      return `<div class="card hist-row rise${pct===100?' test-perfect':pct>=80?' test-done':''}" style="animation-delay:${.09+si*.05+i*.03}s"><div class="grow"><b>${a.score}/${a.total}</b> · nota ${(10*a.score/a.total).toFixed(1).replace('.',',')}<span class="mut small"> · ${new Date(a.created_at).toLocaleDateString('es-ES',{day:'numeric',month:'short'})} ${new Date(a.created_at).toLocaleTimeString('es-ES',{hour:'2-digit',minute:'2-digit'})}</span></div><span class="pill ${pct===100?'gold':pct>=80?'ok':pct>=50?'acc':'warn'}">${pct}%</span></div>`;
    }).join('') : `<div class="mut small rise" style="animation-delay:.09s;margin:0 2px">Sin simulacros todavía.</div>`);
  }).join('')}
  <div class="mut small center mt">Las preguntas salen del mismo banco de tus tests, sin tocarlo: los simulacros no cambian tus vistas ni dominadas.</div>`;
}

async function startSimulacro(subject) {
  const banks = BANKS.filter(b => b.subject === subject).map(b => b.bank);
  if (!banks.length) return;
  const prev = loadSavedRun();
  if (prev && prev.bank && prev.bank.bank && (prev.i > 0 || (prev.answers||[]).length || Object.keys(prev.resp||{}).length)) {
    if (!confirm(`Tienes un test a medias (${prev.bank.bank}, pregunta ${(prev.i||0)+1} de ${prev.list.length}). ¿Descartarlo y empezar este?`)) return;
    clearSavedRun();
  }
  h(shell(`<header class="top rise"><button class="icon-btn" data-back>${ic('back',18)}</button><div class="grow"><h1 class="small-h">Simulacro · ${esc(subject)}</h1><div class="sub">Cargando preguntas...</div></div></header>`)); bindNav();
  app.querySelector('[data-back]').onclick = () => { tab='estudios'; estudiosSub='simulacros'; render(); };
  let data = null;
  try { data = await fetchAllQuestions(banks); } catch(e) { data = null; }
  if (!data || !data.length) {
    dlToast(navigator.onLine ? 'No se pudieron cargar las preguntas. Inténtalo de nuevo.' : 'Sin conexión: descarga antes los datos con el botón de Inicio', true);
    tab='estudios'; estudiosSub='simulacros'; render(); return;
  }
  const list = kzShuffle([...data]).slice(0, 40);
  finishingRun = false;
  trun = { bank:{ bank:'Simulacro · ' + subject, subject, simulacro:true }, list, i:0, answers:[], locked:false, corr:'end', resp:{},
           sim:{ total: 50*60, deadline: Date.now() + 50*60*1000 } };
  saveRun();
  renderRun();
}

let trun = null;

/* V1.2.0: el intento activo sobrevive a recargas y a irse a background */
const runKey = () => 'salaTestRun:' + (session && session.user && session.user.id ? session.user.id : 'anon');
function saveRun() {
  try {
    if (!trun) return;
    localStorage.setItem(runKey(), JSON.stringify({ v:1, ts: Date.now(), bank: trun.bank,
      list: trun.list, i: trun.i, answers: trun.answers || [], resp: trun.resp || {},
      corr: trun.corr, sim: trun.sim || null, full: !!trun.full, review: !!trun.review }));
  } catch(e) {}
}
function loadSavedRun() {
  try {
    const r = JSON.parse(localStorage.getItem(runKey()) || 'null');
    if (!r || r.v !== 1 || !r.list || !r.list.length) return null;
    return r;
  } catch(e) { return null; }
}
function clearSavedRun() { try { localStorage.removeItem(runKey()); } catch(e) {} }
function restoreRun(r) {
  finishingRun = false;
  trun = { bank: r.bank, list: r.list, i: r.i || 0, answers: r.answers || [], resp: r.resp || {},
           locked: false, corr: r.corr || 'now', sim: r.sim || null, full: !!r.full, review: !!r.review };
  if (trun.corr !== 'end') {
    while (trun.i < trun.list.length && trun.answers.some(a => a.question_id === trun.list[trun.i].id)) trun.i++;
    if (trun.i >= trun.list.length) { finishRun(); return; }
  }
  if (trun.sim && trun.sim.deadline && Date.now() > trun.sim.deadline) { finishRun(); return; }
  renderRun();
}

async function startTestRun(b, opts = {}) {
  const prev = loadSavedRun();
  if (prev && prev.bank && prev.bank.bank && (prev.i > 0 || (prev.answers||[]).length || Object.keys(prev.resp||{}).length)) {
    if (!confirm(`Tienes un test a medias (${prev.bank.bank}, pregunta ${(prev.i||0)+1} de ${prev.list.length}). ¿Descartarlo y empezar este?`)) return;
    clearSavedRun();
  }
  h(shell(`<header class="top rise"><button class="icon-btn" data-back>${ic('back',18)}</button><div class="grow"><h1 class="small-h">${esc(b.bank)}</h1><div class="sub">Cargando preguntas...</div></div></header>`)); bindNav();
  app.querySelector('[data-back]').onclick = () => openBank(b);
  const { data } = await sb.from('test_questions').select('*').eq('bank', b.bank).order('ord');
  let list = data || [];
  if (!list.length) return openBank(b);
  if (opts.mode === 'failed') {
    const m = stateByQid();
    list = list.filter(q => { const s = m[q.id]; return s && s.fail > 0 && !s.last_correct; });
    if (!list.length) return openBank(b);
  }
  if (opts.mode === 'lastFailed') {
    const last = (cache.testAttempts.find(a=>a.bank===b.bank));
    if (!last) return openBank(b);
    const { data:ans } = await sb.from('test_answers').select('question_id').eq('attempt_id', last.id).eq('correct', false);
    const ids = new Set((ans||[]).map(x=>x.question_id));
    list = list.filter(q=>ids.has(q.id));
    if (!list.length) return openBank(b);
  }
  const coversAll = !opts.mode && (!opts.count || opts.count >= list.length);
  list = kzShuffle([...list]);
  if (opts.count && list.length > opts.count) list = list.slice(0, opts.count);
  finishingRun = false;
  trun = { bank:b, list, i:0, answers:[], locked:false, corr: opts.sim ? 'end' : (opts.corr || 'now'), resp: {},
           full: coversAll, review: opts.mode === 'failed' || opts.mode === 'lastFailed' };
  if (opts.sim) trun.sim = { total: list.length * 45, deadline: Date.now() + list.length * 45000 };
  saveRun();
  renderRun();
}

function renderRun() {
  if (trun.corr === 'end') return renderRunEnd();
  const q = trun.list[trun.i];
  const n = trun.list.length;
  const num = trun.i + 1;
  h(shell(`
  <header class="top rise"><button class="icon-btn" data-back>${ic('back',18)}</button>
    <div class="grow"><h1 class="small-h">${esc(trun.bank.bank)}</h1>
    <div class="sub">Pregunta ${num} de ${n}</div></div>
    <button class="btn ghost" id="run-end">Terminar y corregir</button></header>
  <div class="bar rise" style="animation-delay:.02s;margin:6px 0 16px"><i style="width:${Math.round(100*(num-1)/n)}%"></i></div>
  <div class="card rise" style="animation-delay:.04s">
    <div class="qnum">${esc(trun.bank.bank)} · ${q.qid ? `<span class="mut small">${esc(q.qid)}</span>` : ''}</div>
    <div class="qtext">${esc(q.question)}</div>
    <div class="mt" id="opts">
      ${q.options.map((o,j)=>`<button class="quiz-opt opt" data-opt="${j}"><span class="opt-letter">${'ABCD'[j]}</span><span>${esc(o)}</span></button>`).join('')}
    </div>
    <div id="expl"></div>
  </div>
  <button class="btn ghost block" id="run-save-exit" style="margin-top:10px">Guardar y salir</button>`)); bindNav();
  app.querySelector('[data-back]').onclick = runBack;
  document.getElementById('run-end').onclick = () => {
    if (!trun.answers.length) return runBack();
    if (confirm(`¿Corregir ya con las ${trun.answers.length} respondidas?`)) finishRun();
  };
  document.getElementById('run-save-exit').onclick = () => {
    if (trun.sim && !confirm('El reloj del simulacro sigue corriendo aunque salgas: si llega a cero, se corregirá solo con lo que lleves respondido. ¿Guardar y salir?')) return;
    saveRun(); runBack();
  };
  app.querySelectorAll('#opts .quiz-opt').forEach(btn => btn.onclick = () => {
    if (trun.locked) return;
    trun.locked = true;
    const chosen = +btn.dataset.opt;
    const ok = chosen === q.correct;
    trun.answers.push({ question_id:q.id, chosen, correct:ok });
    saveRun();
    app.querySelectorAll('#opts .quiz-opt').forEach((b,j)=>{
      b.disabled = true;
      if (j===q.correct) b.classList.add('right');
      else if (b===btn) b.classList.add('wrong');
    });
    document.getElementById('expl').innerHTML =
      `<div class="expl-box ${ok?'ok':'bad'}"><b>${ok?'¡Correcta!':'No es esa.'}</b> ${esc(q.explanation||'')}</div>
       <button class="btn primary block" id="run-next">${trun.i+1<trun.list.length?'Siguiente':'Ver resultado'}</button>`;
    document.getElementById('run-next').onclick = () => {
      trun.i++; trun.locked = false;
      saveRun();
      if (trun.i < trun.list.length) renderRun(); else finishRun();
    };
    const main = app.querySelector('main');
    if (main) main.scrollTop = main.scrollHeight;
  });
}

function renderRunEnd() {
  const q = trun.list[trun.i];
  const n = trun.list.length;
  const num = trun.i + 1;
  const answered = Object.keys(trun.resp).length;
  h(shell(`
  <header class="top rise"><button class="icon-btn" data-back>${ic('back',18)}</button>
    <div class="grow"><h1 class="small-h">${esc(trun.bank.bank)}</h1>
    <div class="sub">Pregunta ${num} de ${n} · ${answered} respondida${answered===1?'':'s'}</div></div>
    <button class="btn ghost" id="run-end">Corregir</button></header>
  <div class="bar rise" style="animation-delay:.02s;margin:6px 0 16px"><i style="width:${Math.round(100*answered/n)}%"></i></div>
  ${trun.sim ? `<div class="card rise" style="animation-delay:.03s;padding:10px 14px;margin-bottom:12px"><div class="row" style="justify-content:space-between"><span class="mut small">⏱ Tiempo restante</span><b id="sim-clock" style="font-size:18px"></b></div></div>` : ''}
  <div class="card rise" style="animation-delay:.04s">
    <div class="qnum">${esc(trun.bank.bank)}${q.qid ? ` · <span class="mut small">${esc(q.qid)}</span>` : ''}</div>
    <div class="qtext">${esc(q.question)}</div>
    <div class="mt" id="opts">
      ${q.options.map((o,j)=>`<button class="quiz-opt opt ${trun.resp[q.id]===j?'picked':''}" data-opt="${j}"><span class="opt-letter">${'ABCD'[j]}</span><span>${esc(o)}</span></button>`).join('')}
    </div>
    <div class="row" style="margin-top:14px">
      <button class="btn ghost grow" id="run-prev" ${trun.i===0?'disabled':''}>Anterior</button>
      <button class="btn grow" id="run-next2">${trun.i+1<n?'Siguiente':'Corregir'}</button>
    </div>
    <div class="mut small" style="margin-top:10px">Toca una opción para marcarla; tócala de nuevo para dejarla en blanco.</div>
  </div>
  <button class="btn ghost block" id="run-save-exit2" style="margin-top:10px">Guardar y salir</button>`)); bindNav();
  app.querySelector('[data-back]').onclick = runBack;
  const se2 = document.getElementById('run-save-exit2');
  if (se2) se2.onclick = () => {
    if (trun.sim && !confirm('El reloj del simulacro sigue corriendo aunque salgas: si llega a cero, se corregirá solo con lo que lleves respondido. ¿Guardar y salir?')) return;
    saveRun(); runBack();
  };
  document.getElementById('run-end').onclick = () => {
    const blank = n - Object.keys(trun.resp).length;
    if (!Object.keys(trun.resp).length) return runBack();
    if (blank > 0 && !confirm(`${blank === 1 ? 'Queda 1 sin responder. Cuenta como fallada.' : 'Quedan ' + blank + ' sin responder. Cuentan como falladas.'} ¿Corregir ya?`)) return;
    finishRun();
  };
  app.querySelectorAll('#opts .quiz-opt').forEach(btn => btn.onclick = () => {
    const chosen = +btn.dataset.opt;
    if (trun.resp[q.id] === chosen) delete trun.resp[q.id]; else trun.resp[q.id] = chosen;
    saveRun();
    app.querySelectorAll('#opts .quiz-opt').forEach((b,j) => b.classList.toggle('picked', trun.resp[q.id] === j));
  });
  const pv = document.getElementById('run-prev');
  if (pv) pv.onclick = () => { if (trun.i > 0) { trun.i--; saveRun(); renderRunEnd(); } };
  document.getElementById('run-next2').onclick = () => {
    if (trun.i + 1 < n) { trun.i++; saveRun(); renderRunEnd(); }
    else document.getElementById('run-end').click();
  };
  if (trun.sim) {
    if (!trun.sim.deadline) trun.sim.deadline = Date.now() + trun.sim.total * 1000;
    clearInterval(runTimer);
    const tick = () => {
      const el = document.getElementById('sim-clock');
      if (!el) { clearInterval(runTimer); runTimer = null; return; }
      const left = Math.max(0, Math.round((trun.sim.deadline - Date.now()) / 1000));
      el.textContent = `${Math.floor(left/60)}:${String(left%60).padStart(2,'0')}`;
      if (left < 60) el.style.color = 'var(--warn, #e0a030)';
      if (left <= 0) { clearInterval(runTimer); runTimer = null; finishRun(); }
    };
    tick();
    runTimer = setInterval(tick, 1000);
  }
}

let runTimer = null;
let finishingRun = false;
async function finishRun() {
  if (!trun || finishingRun) return;
  finishingRun = true;
  clearInterval(runTimer); runTimer = null;
  if (trun) clearInterval(trun.timerId);
  saveRun();
  if (trun.corr === 'end') {
    trun.answers = trun.list.map(q => ({ question_id: q.id,
      chosen: (trun.resp[q.id] !== undefined ? trun.resp[q.id] : null),
      correct: trun.resp[q.id] === q.correct }));
  }
  const total = trun.answers.length;
  const score = trun.answers.filter(a=>a.correct).length;
  /* 4.4.5 (1-dic, el usuario 18:40): un test solo iniciado y no completado (0 respondidas)
     no se guarda en el historial. Solo se registra lo realmente terminado/corregido. */
  const respondidas = trun.answers.filter(a => a.chosen !== null && a.chosen !== undefined).length;
  if (!respondidas) {
    clearSavedRun();
    const bk = trun.bank;
    trun = null; finishingRun = false;
    h(shell(`<header class="top rise"><button class="icon-btn" data-back>${ic('back',18)}</button><div class="grow"><h1 class="small-h">${esc(bk.bank)}</h1><div class="sub">Sin respuestas: no se ha guardado en el historial.</div></div></header>`)); bindNav();
    app.querySelector('[data-back]').onclick = () => openBank(bk);
    setTimeout(() => openBank(bk), 1400);
    return;
  }
  h(shell(`<header class="top rise"><div class="grow"><h1 class="small-h">${esc(trun.bank.bank)}</h1><div class="sub">Guardando resultado...</div></div></header>`)); bindNav();
  let att = null;
  const kind = trun.bank.simulacro ? 'simulacro' : ((trun.bank.bank === 'Repaso de hoy' || trun.review) ? 'review' : (trun.full ? 'full' : 'custom'));
  // CAMBIO-09: sin conexión la escritura queda encolada (outbox) y no es un fallo:
  // se distingue encolado de guardado remoto confirmado y de fallo real.
  const attRes = await sb.from('test_attempts').insert({ bank:trun.bank.bank, total, score, kind }).select().single();
  att = attRes && attRes.data;
  const queued = !att && !!(attRes && attRes._queued);
  if (att || queued) clearSavedRun();
  else finishingRun = false;
  // CAMBIO-08: si una escritura secundaria falla, el resultado se muestra con aviso
  // en vez de perderse en silencio (las respuestas o el progreso por pregunta).
  let secFail = false;
  if (att) {
    const rows = trun.answers.map(a=>({ attempt_id:att.id, question_id:a.question_id, chosen:a.chosen, correct:a.correct }));
    if (rows.length) { const { error: eAns } = await sb.from('test_answers').insert(rows); if (eAns) secFail = true; }
    cache.testAttempts.unshift(att);
    if (trun.bank.simulacro) { await renderResult(score, total, att, secFail); return; }
    const m = stateByQid();
    const srows = trun.answers.map(a => {
      const cur = m[a.question_id] || {};
      const streak = a.correct ? (cur.streak||0) + 1 : 0;
      return { question_id: a.question_id, bank: (trun.list.find(q => q.id === a.question_id)||{}).bank || cur.bank || trun.bank.bank,
        seen: (cur.seen||0) + 1, ok: (cur.ok||0) + (a.correct ? 1 : 0), fail: (cur.fail||0) + (a.correct ? 0 : 1),
        last_correct: a.correct, streak, due: a.correct ? srsNext(streak) : srsFailDue(),
        updated_at: new Date().toISOString() };
    });
    if (srows.length) {
      const { error: eSt } = await sb.from('test_question_state').upsert(srows, { onConflict: 'question_id' });
      if (eSt) secFail = true;
      srows.forEach(r => {
        const i = cache.testStates.findIndex(s => s.question_id === r.question_id);
        if (i >= 0) cache.testStates[i] = r; else cache.testStates.push(r);
      });
    }
  }
  if (att) {
    const { data: srow } = await sb.from('test_summaries').insert({ attempt_id: att.id, bank: trun.bank.bank, estado: 'pendiente' }).select().single();
    if (srow) cache.testSummaries.unshift(srow);
  }
  await renderResult(score, total, att, secFail, queued);
}

async function renderResult(score, total, att, secFail, queued) {
  const saved = !!att;
  const pct = total ? Math.round(100*score/total) : 0;
  const byId = Object.fromEntries(trun.list.map(q=>[q.id,q]));
  const fails = trun.answers.filter(a=>!a.correct);
  const blanks = trun.answers.filter(a => a.chosen === null || a.chosen === undefined).length;
  h(shell(`
  <header class="top rise"><div class="grow"><h1 class="small-h">${esc(trun.bank.bank)}</h1>
  <div class="sub">Resultado del test</div></div></header>
  <div class="card center rise" style="animation-delay:.04s">
    <div style="font-size:38px;font-weight:800">${score}/${total}</div>
    <div class="mt"><span class="pill ${pct>=80?'ok':pct>=50?'acc':'warn'}">${pct}%</span></div>
    <div class="mut small mt">${score} correcta${score===1?'':'s'} · ${fails.length - blanks} fallada${(fails.length-blanks)===1?'':'s'}${blanks ? ' · ' + blanks + ' en blanco' : ''}</div>
    ${trun.bank.simulacro ? `<div class="mt"><span class="pill ${10*score/total>=5?'ok':'warn'}" style="font-size:15px">Nota: ${(10*score/total).toFixed(1).replace('.',',')} / 10</span></div>` : ''}
    <div class="mut small mt">${saved ? (secFail ? 'Guardado en tu historial, pero no se pudo guardar el detalle por pregunta. El progreso puede tardar en actualizarse.' : 'Guardado en tu historial') : (queued ? 'Sin conexión: el resultado se subirá a tu historial al volver la red (sin el detalle por pregunta)' : 'No se pudo guardar en el historial')}</div>
  </div>
  ${att && !trun.bank.simulacro ? `<div class="sec rise" style="animation-delay:.06s"><h2>Resumen del tema</h2></div>
  <div class="card rise" id="resumen-box" style="animation-delay:.07s"><div class="mut small">La solicitud queda guardada como pendiente. La generación de resúmenes todavía no está activada en SEI; instalar esta versión no genera resúmenes ni envía avisos.</div></div>` : ''}
  ${fails.length ? `<div class="sec rise" style="animation-delay:.08s"><h2>Falladas${blanks ? ' y en blanco' : ''} (${fails.length})</h2></div>` +
    fails.map((a,i)=>{ const q = byId[a.question_id]; if(!q) return ''; return `
    <div class="card fail-q rise" style="animation-delay:${.1+i*.03}s">
      <div class="qtext small-q">${esc(q.question)}</div>
      <div class="fail-line bad">${(a.chosen===null||a.chosen===undefined) ? 'Tu respuesta: en blanco' : 'Tu respuesta: ' + esc(q.options[a.chosen])}</div>
      <div class="fail-line good">Correcta: ${esc(q.options[q.correct])}</div>
      ${q.explanation?`<div class="mut small mt">${esc(q.explanation)}</div>`:''}
    </div>`;}).join('') : `<div class="card center rise" style="animation-delay:.08s"><b>¡Pleno!</b><div class="mut small mt">Ningún fallo en este test 🎉</div></div>`}
  ${(() => { const m = {}; cache.testStates.forEach(st => { const x = m[st.bank] = m[st.bank] || { f:0 }; if (st.fail > 0 && !st.last_correct) x.f++; });
    const weak = Object.entries(m).filter(([,x]) => x.f > 0).sort((a,b) => b[1].f - a[1].f).slice(0,3);
    return weak.length ? `<div class="sec rise" style="animation-delay:.12s"><h2>Temas que peor llevas</h2></div>
    <div class="card rise" style="animation-delay:.14s">${weak.map(([b,x]) => `<div class="kz-failrow"><span class="grow">${esc(b)}</span><span class="pill no">${x.f} por dominar</span></div>`).join('')}</div>` : ''; })()}
  <div class="row mt">
    ${trun.bank.simulacro ? `<button class="btn grow" id="res-newsim">${ic('refresh',16,2)} Nuevo simulacro</button>` : (fails.length ? `<button class="btn grow" id="res-failed">Repetir ${blanks ? 'falladas y en blanco' : 'falladas'}</button>` : '')}
    <button class="btn primary grow" id="res-back">Volver</button>
  </div>`)); bindNav();
  document.getElementById('res-back').onclick = runBack;
  const rn = document.getElementById('res-newsim');
  if (rn) rn.onclick = () => startSimulacro(trun.bank.subject);
  const rf = document.getElementById('res-failed');
  if (rf) rf.onclick = () => startTestRun(trun.bank, { mode: 'lastFailed', corr: 'now' });
  if (att) {
    const { data:sums } = await sb.from('test_summaries').select('*').eq('attempt_id', att.id).order('created_at', { ascending:false }).limit(1);
    const sm = sums && sums[0];
    const box = document.getElementById('resumen-box');
    if (box && sm && sm.estado === 'lista') box.innerHTML = `<div class="lesson-body">${sm.body}</div>`;
  }
}

async function startReviewRun() {
  const ids = cache.testStates.filter(isDue).map(st => st.question_id);
  if (!ids.length) { tab='estudios'; estudiosSub='tests'; render(); return; }
  h(shell(`<header class="top rise"><button class="icon-btn" data-back>${ic('back',18)}</button><div class="grow"><h1 class="small-h">Repasar hoy</h1><div class="sub">Cargando preguntas...</div></div></header>`)); bindNav();
  app.querySelector('[data-back]').onclick = () => { tab='estudios'; estudiosSub='tests'; render(); };
  const { data } = await sb.from('test_questions').select('*').in('id', ids);
  if (!data || !data.length) { tab='estudios'; estudiosSub='tests'; render(); return; }
  finishingRun = false;
  trun = { bank:{ bank:'Repaso de hoy', subject:'Repaso' }, list: kzShuffle(data), i:0, answers:[], locked:false, corr:'now', resp:{} };
  saveRun();
  renderRun();
}

/* Repaso de errores: test automatico con todas las falladas y no dominadas, de todos los bancos. */
async function startErrorReview() {
  const ids = cache.testStates.filter(x => x.fail > 0).sort((a,b) => (b.fail-a.fail) || String(b.updated_at||'').localeCompare(String(a.updated_at||''))).map(st => st.question_id);
  if (!ids.length) { tab='estudios'; estudiosSub='tests'; render(); return; }
  h(shell(`<header class="top rise"><button class="icon-btn" data-back>${ic('back',18)}</button><div class="grow"><h1 class="small-h">Repaso de errores</h1><div class="sub">Cargando preguntas...</div></div></header>`)); bindNav();
  app.querySelector('[data-back]').onclick = () => { tab='estudios'; estudiosSub='tests'; render(); };
  const all = [];
  for (let i = 0; i < ids.length; i += 200) {
    const { data } = await sb.from('test_questions').select('*').in('id', ids.slice(i, i + 200));
    if (data) all.push(...data);
  }
  if (!all.length) { tab='estudios'; estudiosSub='tests'; render(); return; }
  finishingRun = false;
  trun = { bank:{ bank:'Repaso de errores', subject:'Repaso' }, list: kzShuffle(all), i:0, answers:[], locked:false, corr:'now', resp:{}, review:true };
  saveRun();
  renderRun();
}

function openBank(b) {
  h(shell(vTestBank(b))); bindNav();
  app.querySelector('[data-back]').onclick = () => { tab='estudios'; estudiosSub='tests'; render(); };
  document.getElementById('bt-start').onclick = () => startTestRun(b, { corr: 'now' });
  const bf = document.getElementById('bt-failed');
  if (bf) bf.onclick = () => startTestRun(b, { mode: 'failed', corr: 'now' });
  app.querySelectorAll('[data-sum]').forEach(x => x.onclick = () => openSummary(+x.dataset.sum, b));
}

function openSummary(id, b) {
  const sm = (cache.testSummaries||[]).find(x => x.id === id);
  if (!sm) return;
  h(shell(`<header class="top rise"><button class="icon-btn" data-back>${ic('back',18)}</button>
    <div class="grow"><h1 class="small-h">Resumen del tema</h1>
    <div class="sub">${esc(sm.bank)} · ${new Date(sm.created_at).toLocaleDateString('es-ES',{day:'numeric',month:'short',year:'numeric'})}</div></div></header>
  <div class="card lesson-body rise" style="animation-delay:.05s">${sm.body}</div>`)); bindNav();
  app.querySelector('[data-back]').onclick = () => { if (b) openBank(b); else { tab='estudios'; estudiosSub='tests'; render(); } };
}

/* ---------- Cuenta / Personalización ---------- */
const PERS_ESTADO = { pendiente:['Pendiente','warn'], en_proceso:['En proceso','acc'], aplicada:['Aplicada','ok'], descartada:['Descartada',''] };

/* Version de SEI y su historial. Regla (el usuario, 24-nov-2026): subir el ultimo numero con cada
   cambio notable (3.0.1, 3.0.2...), el del medio para un cambio grande (3.1.x) y el primero
   para uno muy grande (4.0). El historial se muestra en Configuracion, sin datos personales. */
const SEI_VERSION = '5.0.12';
/* MEJORA-01 (30-nov-2026, ver REGISTRO_MEJORAS.md): la tecla Esc cierra la ventana abierta de la Agenda,
   la búsqueda o el Diario (útil en Mac). Para quitarla, borra este bloque. */
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  const ov = [...document.querySelectorAll('.ag-overlay,.sbp-overlay,.diario-ov,.ah-modal')].reverse().find(x => getComputedStyle(x).display !== 'none');
  if (!ov) return;
  const c = [...ov.querySelectorAll('button')].find(b => /cerrar|cancelar|volver/i.test(b.textContent));
  if (c) c.click(); else ov.click();
});

/* 4.5.2: orden del historial: mas reciente arriba en todos los niveles. */
/* 4.4.4 (1-dic, el usuario 18:14): historial anidado por niveles. V4 se abre a V4.1, V4.2...;
   cada V4.x se abre a V4.x.y; y cada versión muestra su información al expandirse.
   Solo se ven los nombres hasta que se expanden. */
function seiHistorialAnidado() {
  const root = { hijos: {}, info: null, nombre: '' };
  for (const [v0, f, t] of [...SEI_HISTORY].reverse()) {
    let nodo = root, clave = '';
    /* 4.4.36: la primera versión de cada grupo x.y se muestra como x.y.0 (solo en el historial visible). */
    const v = String(v0).split('.').length === 2 ? v0 + '.0' : v0;
    for (const parte of String(v).split('.')) {
      clave = clave ? clave + '.' + parte : parte;
      if (!nodo.hijos[parte]) nodo.hijos[parte] = { hijos: {}, info: null, nombre: 'V' + clave };
      nodo = nodo.hijos[parte];
    }
    nodo.info = (nodo.info ? nodo.info + '<br>' : '') + `${f}: ${t}`;
  }
  const pintar = (hijos, nivel = 0) => Object.keys(hijos).sort((a, b) => Number(b) - Number(a)).map(k => {
    const n = hijos[k];
    const nietos = Object.keys(n.hijos).length ? `<div style="margin-left:14px">${pintar(n.hijos, nivel + 1)}</div>` : '';
    const info = n.info ? `<div class="mut small" style="margin-top:4px;padding-left:2px">${n.info}</div>` : '';
    return `<details style="margin-top:6px"><summary class="mut small" style="cursor:pointer;font-weight:700;color:#b9bfcc">${n.nombre}</summary>${info}${nietos}</details>`;
  }).join('');
  return pintar(root.hijos);
}

const SEI_HISTORY = [
  ['5.0.12', '3 dic 2026', 'Tests: la mejor nota de los temas con preguntas nuevas vuelve a cero (el historial de intentos se conserva) y quitado el texto explicativo sobre qué tests cuentan para la mejor nota.'],
  ['5.0.11', '3 dic 2026', 'Tests: el test del tema usa ya el número real de preguntas de cada unidad (ya no hacen falta 100 fijas): la mejor nota, el verde de dominado y el dorado de pleno se calculan sobre ese total. Los simulacros siguen siendo de 40 preguntas y 50 minutos.'],
  ['5.0.10', '3 dic 2026', 'Comida: cambios en el módulo de comida (plan del día, recetas, lista de la compra y despensa).'],
  ['5.0.9', '3 dic 2026', 'Comida: cambios en el módulo de comida (plan del día, recetas, lista de la compra y despensa).'],
  ['5.0.8', '3 dic 2026', 'Optimizar hoy: si lo pulsas de madrugada, antes de DESPERTARSE, el plan es el del día completo (Despertar, Cinta, Café, Tapers, Coche) y no coloca la Cinta a las 0:25.'],
  ['5.0.7', '2 dic 2026', 'Agenda: arreglada la reconexión con Google Calendar (daba redirect_uri_mismatch al conectar desde la web de vercel).'],
  ['5.0.6', '2 dic 2026', 'Optimizar el día: ajuste solo para un día (un día concreto): Coche fijo a las 10:15 (40 min de trayecto), después de Tapers; el orden Cinta, Café, Tapers se mantiene y la Cinta se acorta solo ese día lo justo para que quepa. La estructura estándar de los demás días no cambia. La rutina por defecto de los demás días no cambia.'],
  ['5.0.5', '2 dic 2026', 'Inicio: el widget de la próxima tarea importante (ej. «quedan 12 días») se puede pulsar y te lleva a su día en la Agenda, resaltando el evento con su hora si lo hay. Y el botón Agenda abre siempre la semana actual.'],
  ['5.0.4', '2 dic 2026', 'Comida: cambios en el módulo de comida (plan del día, recetas, lista de la compra y despensa).'],
  ['5.0.3', '2 dic 2026', 'Salud > Deporte: quitada la sección Sesiones (los datos siguen guardados). Simulacros: el simulacro que ya has hecho aparece en verde (dorado si sacas 100%).'],
  ['5.0.2', '2 dic 2026', 'Fuera el cometa de todo SEI: logo e iconos (app, iPhone, favicon, notificaciones) quedan solo con el kanji 整, y los fondos de noche y madrugada se han retocado para quitar el cometa del cielo.'],
  ['5.0.1', '2 dic 2026', 'Estudios: los títulos de las partes de audio ya no repiten «Unidad N», para que ocupen menos líneas.'],
  ['5.0.0', '2 dic 2026', 'Versión 5. Estudios: la flecha de cada unidad ya no abre el PDF, abre sus audios (podcast por unidad) con play, barra de avance, velocidad y paso automático a la siguiente parte. Sigue sonando al repintar la pantalla.'],
  ['4.5.2', '2 dic 2026', 'Comida: cambios en el módulo de comida (plan del día, recetas, lista de la compra y despensa).'],
  ['4.5.1', '2 dic 2026', 'Historial de versiones: la primera entrada de cada grupo se llama x.y.0 (V4.4.0, V4.3.0...) y dentro de cada grupo las versiones salen en orden cronológico.'],
  ['4.5.0', '2 dic 2026', 'Comida: cambios en el módulo de comida (plan del día, recetas, lista de la compra y despensa).'],
  ['4.4.35', '2 dic 2026', 'Comida: cambios en el módulo de comida (plan del día, recetas, lista de la compra y despensa).'],
  ['4.4.34', '2 dic 2026', 'Comida: cambios en el módulo de comida (plan del día, recetas, lista de la compra y despensa).'],
  ['4.4.33', '2 dic 2026', 'Comida: cambios en el módulo de comida (plan del día, recetas, lista de la compra y despensa).'],
  ['4.4.32', '2 dic 2026', 'Gramática de los restos de tiempo: «queda 1 min», «quedan 5 min», «queda 1 h 30 min», «quedan 2 h», «queda 1 día», «quedan 2 días». Singular solo si la cantidad principal es 1. Aplicado en Inicio (ahora y LIBRE), avisos de estudios, plan del día, exámenes y avisos de pasos y racha.'],
  ['4.4.31', '2 dic 2026', 'Arreglo urgente: Salud > Deporte no abría («No se ha podido abrir deporte») desde la 4.4.29. Ya abre con los contadores de Flexiones, Sentadillas y Abdominales.'],
  ['4.4.30', '2 dic 2026', 'Deporte: las series de abdominales cuentan como 20 repeticiones (crunches y laterales) en la estimación de kcal quemadas.'],
  ['4.4.29', '2 dic 2026', 'Deporte: Flexiones sube a un máximo de 40 (de 10 en 10); nuevas Sentadillas (máx. 40, de 10 en 10) y Abdominales por series (de 1 en 1, máx. 2). Todo se reinicia cada día. Quitado el formulario de apuntar sesiones a mano. Las kcal quemadas del día suman ahora una estimación de estos ejercicios según tu peso.'],
  ['4.4.28', '2 dic 2026', 'Deporte: nuevo contador de Flexiones encima de Sesiones, de 10 en 10 (0 a 100) con botón para quitar 10 si te pasas. Se guarda por día en tu cuenta y vuelve a 0 al día siguiente.'],
  ['4.4.27', '2 dic 2026', 'Inicio: quitado el punto verde bajo "ahora:" (era el aviso de evento de todo el día). Cuando estás LIBRE dice cuánto falta hasta la siguiente tarea ("LIBRE · queda 7 h hasta la siguiente") y, si no hay más eventos hoy, "LIBRE · resto del día". Saludo: Buenas noches hasta las 6:30 y Buenos días desde las 6:30 (antes dependía del amanecer y a las 7:22 decía Buenas noches); se recalcula al abrir la app.'],
  ['4.4.26', '2 dic 2026', 'Saludo corregido: "Buenos días" desde las 6:00 (antes dependía del amanecer y en invierno decía "Buenas noches" a las 7:22). Después: buenas tardes desde las 16:30 y buenas noches desde la puesta de sol.'],
  ['4.4.25', '2 dic 2026', 'Inicio: la fila Comer hoy usa nombres cortos de los platos (p. ej. Pasta de legumbres · Pavo salteado) para que no ocupe más de dos líneas.'],
  ['4.4.24', '2 dic 2026', 'Inicio: la fila Tareas muestra las tareas de hoy del calendario TAREAS de Google Calendar (p. ej. un evento de oficina). Quitadas las filas Repaso de examen, Japonés y Mañana; se quedan Comer hoy y Sueño.'],
  ['4.4.23', '2 dic 2026', 'Configuración: el botón Actualizar vuelve a funcionar. Unos enganches de una interfaz que ya no existe (peticiones antiguas) fallaban en silencio y dejaban muertos los botones que venían detrás, incluido Actualizar. Encontrado en la auditoría nocturna.'],
  ['4.4.22', '1 dic 2026', 'Barra inferior y pantalla siempre a la vez: si cambias de pestaña mientras una pantalla espera sus datos (Economía, Salud, Música), el pintado viejo se descarta del todo y ya no puede tapar la vista nueva. Además, los km de la fila Deporte del Inicio salen redondeados (9,4 km, no una cifra larga).'],
  ['4.4.21', '1 dic 2026', 'Inicio más útil: la lista desplegable de Hoy suma filas con tu día a día real: Comer hoy (comida y cena del plan, con kcal aprox), Deporte (pasos de hoy si el atajo los ha enviado), Sueño (tu hora y la ideal para levantarte) y Mañana (primeros eventos de mañana). Solo aparecen cuando hay datos, nada vacío.'],
  ['4.4.20', '1 dic 2026', 'Barra inferior siempre acertada: si cambias de pestaña mientras una pantalla grande carga (Economía, Salud, Música), la carga vieja se cancela y ya no te lleva a la pantalla anterior ni deja marcado el icono equivocado (el "pulso Salud y me lleva a Economía").'],
  ['4.4.19', '1 dic 2026', 'Recetas: los platos del plan ya no muestran la estrella de favorita (solo la tienen las ideas guardadas en la base, que es donde se guardan las favoritas).'],
  ['4.4.18', '1 dic 2026', 'Comida: cambios en el módulo de comida (plan del día, recetas, lista de la compra y despensa).'],
  ['4.4.17', '1 dic 2026', 'Inicio: cuando no hay ninguna tarea en curso en el calendario, la línea del día dice "ahora: LIBRE" en vez de quedarse vacía (petición del usuario).'],
  ['4.4.16', '1 dic 2026', 'Recetas legibles en el móvil: los pasos de "Comer hoy" y "Cocinar hoy" van con letra pequeña y los números dentro de la tarjeta (antes se salían). Y todas las ideas de comida rápida traen ya ingredientes con cantidades y pasos.'],
  ['4.4.15', '1 dic 2026', 'Fin de la doble carga de verdad: al entrar en una pestaña las tarjetas ya no vuelven a aparecer a los ~900 ms (era un reinicio de animación al quitar la clase de entrada, no un repintado). Encontrado reproduciéndolo en un iPhone simulado.'],
  ['4.4.14', '1 dic 2026', 'Entrada a pestañas sin doble carga: si un repintado produce exactamente lo que ya se ve, se ignora (se acabó el parpadeo), y el aviso "Cargando" de Economía/Salud/Música solo aparece si la carga tarda de verdad.'],
  ['4.4.13', '1 dic 2026', 'Comida: cambios en el módulo de comida (plan del día, recetas, lista de la compra y despensa).'],
  ['4.4.12', '1 dic 2026', 'Dinero: Apuntar movimiento ya no tiene selector Ingreso/Gasto (todo se guarda como gasto) y se oculta el bloque "Objetivo de ahorro mensual" (el dato se conserva y Ahorro lo sigue usando).'],
  ['4.4.11', '1 dic 2026', 'Dinero: los pagos individuales dentro de cada categoría ahora son barras finas y compactas, sangradas bajo su categoría (subpagos), en Pagos variables y en Fijos.'],
  ['4.4.10', '1 dic 2026', 'Dinero: arreglada la sugerencia de categoría al escribir el concepto (café → Café; lo que no encaja → Otros) y el cero del mes actual se muestra como 0,00 € sin signo.'],
  ['4.4.9', '1 dic 2026', 'Arreglo del "carga dos veces" al entrar en Agenda u otra pestaña: la Agenda se precarga al abrir la app, el repintado al llegar los datos ya no toca otras pestañas y el salto a hoy es instantáneo; antes se veía un "Cargando…", otro repintado y un scroll. Dinero mes a mes: Pagos variables enseña el mes elegido (chips para meses anteriores), con media mensual de meses cerrados; al apuntar un movimiento eliges categoría existente (sugerida por el concepto) y se quita el IVA del formulario.'],
  ['4.4.8', '1 dic 2026', 'Dinero: Fijos y Pagos variables pasan a ser dos widgets estilo Inicio (semitransparentes), cada uno con su color (Fijos azul, Pagos variables naranja) y el nombre como titular grande; el importe y el nº de pagos quedan debajo, secundarios.'],
  ['4.4.7', '1 dic 2026', 'Dinero: Movimientos pasa a ser lo primero que se ve (Fijos, Pagos variables y sueltos), por encima de Apuntar movimiento y del Objetivo de ahorro. Mismo contenido, otro orden.'],
  ['4.4.6', '1 dic 2026', 'Dinero se queda solo en Movimientos: se ocultan los bloques Mis cuentas (saldos) y Autónomo (Neto 4T, Ahorro del mes, Estimación Hacienda). Es reversible y no toca datos: cuentas, cálculos y el atajo de Apple Pay siguen funcionando y todo vuelve cuando quiera.'],
  ['4.4.5', '1 dic 2026', 'Los tests solo iniciados y no terminados ya no se guardan: si un simulacro se abandona sin responder ninguna pregunta (o el reloj llega a cero sin respuestas), no se registra el intento en el historial. Solo se guarda lo realmente terminado y corregido.'],
  ['4.4.4', '1 dic 2026', 'Franja de medianoche movida: ahora es el previo al amanecer, de las 4:00 hasta el amanecer; la noche va desde la puesta de sol hasta las 4:00. Nuevo fondo de medianoche elegido por el usuario (cometa nocturno anime, fuente real 8K 7680x4320) a pantalla completa, con variante ligera en el móvil. Historial de versiones anidado por niveles: V4 se abre a V4.1, V4.2...; cada uno a sus subversiones; y cada versión muestra su información al expandirse.'],
  ['4.4.3', '1 dic 2026', 'El pie "SEI versión / Privacidad" sale de Inicio y de la Agenda en móvil y ordenador; la versión y el enlace de Privacidad siguen en Configuración › Info. El historial de versiones pasa a ser una lista de desplegables: solo se ven los nombres (V4.4.3, V4.4.2...) y cada uno se abre con su información.'],
  ['4.4.2', '1 dic 2026', 'Inicio (el usuario): la tarjeta del día desplegada ya no corta las filas de abajo en el Mac (Repaso de examen y Japonés se ven enteras; el Inicio a altura fija la aplastaba). Y nuevo fondo de atardecer elegido por el usuario, con el acento de esa franja pasando de melocotón al rosa del resplandor de la imagen.'],
  ['4.4.1', '1 dic 2026', 'Economía (el usuario): Dinero deja de ser una pestaña propia y pasa a ser el tercer apartado de Economía, junto a Facturas y Ahorro, con las mismas tarjetas de acceso. En Ahorro se quita el bloque Movimientos, que estaba duplicado con el de Economía > Dinero (no se borra ningún dato, solo la vista). Y en Movimientos ahora hay dos carpetas: Fijos por un lado y Pagos variables por otro, con las categorías (Café, Peajes, Super...) dentro de variables.'],
  ['4.4', '1 dic 2026', 'Dinero estrena Mis cuentas: tus cuentas (Banco A, Banco B, efectivo...) con saldo y lo gastado este mes, pagos que llegan solos desde Apple Pay con un atajo del iPhone (o se anotan a mano) y la lista de pagos registrados. Es un registro personal: nada de ahí cuenta en el Neto del trimestre ni en los modelos 130/303. Los nombres y saldos viven solo en tu Supabase.'],
  ['4.3.1', '1 dic 2026', 'Botón camuflado (el usuario): el logo 整 de la barra lateral en Mac actualiza la app (limpia la caché y recarga con la última versión), igual que el botón Actualizar de Configuración y el comando de la paleta. Sin cambio visual. Móvil: el saludo queda centrado de verdad (una rejilla vieja lo echaba a la izquierda). Y las tarjetas ya no se quedan transparentes al recargar: la animación de entrada dejaba retenido su estado y el cristal esmerilado a veces no se pintaba; ahora la animación se limpia sola al terminar.'],
  ['4.3', '1 dic 2026', 'Agenda: nueva sección Tareas importantes (botón con diana junto a +): fechas clave con cuenta atrás, con alta y borrado; los exámenes de enero migran ahí solos (sin borrar nada) y salen de Estudios; cada evento puede pasarse a tarea importante y la tarjeta de cuenta atrás del Inicio muestra la más próxima. Animaciones en toda la app: entrada en cascada al cambiar de sección, paneles con pop y respuesta al pulsar botones, con reducción de movimiento respetada. Paleta de comandos centrada, con "Actualizar app" (Ctrl/Cmd+Mayús+U). Incluye todo lo de 4.2.1 y 4.2.2.'],
  ['4.2.2', '1 dic 2026', 'Inicio: el degradado de la tarea en curso nace del borde inferior de la tarjeta y sube, a todo lo ancho y muy ligero, hasta la altura de la fecha (respetando las esquinas). Se quitan los 4 botones de arriba del Inicio (actualizar, descargar, cuenta y salir): el saludo queda centrado y esos botones pasan a Configuración, arriba del todo (Actualizar, Descargar y Salir).'],
  ['4.2.1', '1 dic 2026', 'Inicio: la tarjeta del día queda compacta y sin el óvalo (decisión de el usuario tras probarlo): "Martes, 1 de diciembre" centrado y grande, debajo "ahora: TAREA · queda X" con el color de su calendario (se actualiza solo cada minuto; vacío si no hay nada) y un degradado muy ligero que sube desde abajo con el color del calendario de la tarea en curso. Temario: al marcar el check de un tema, toda la fila se pone verde (como la cabecera de asignatura completa), no solo el check.'],
  ['4.2', '1 dic 2026', 'Inicio: la tarjeta del día es ahora un arco de 00:00 a 00:00 con el sol moviéndose según la hora real (se convierte en luna al atardecer) y los eventos del día como segmentos de color sobre el arco, con la fecha centrada dentro. Animaciones tipo panel: los números cuentan hacia arriba al cargar, el anillo y las barras de progreso se dibujan y las gráficas se trazan, con transiciones suaves y respetando la reducción de movimiento.'],
  ['4.1.6', '1 dic 2026', 'Optimizar día: las tareas de todo el día (como SIMULACROS) son solo una marca del día y ya no tapan los huecos; solo bloquean los eventos con hora de inicio y fin.'],
  ['4.1.5', '1 dic 2026', 'iPhone: la barra de estado (hora y batería) queda negra en todas las franjas, fundida con el degradado de arriba: el theme-color de la app instalada es siempre negro. Lista de la compra: yogur/kéfir y leche se quedan (decisión de el usuario) y se quita el presupuesto estimado hasta tener precios reales.'],
  ['4.1.4', '1 dic 2026', 'Comida: cambios en el módulo de comida (plan del día, recetas, lista de la compra y despensa).'],
  ['4.1.3', '1 dic 2026', 'iPhone: la parte de arriba se funde de forma progresiva hacia negro desde la barra de estado, igual en todos los fondos, sin corte duro.'],
  ['4.1.2', '1 dic 2026', 'Comida: cambios en el módulo de comida (plan del día, recetas, lista de la compra y despensa).'],
  ['4.1.1', '1 dic 2026', 'Comida: cambios en el módulo de comida (plan del día, recetas, lista de la compra y despensa).'],
  ['4.1', '1 dic 2026', 'Comida: cambios en el módulo de comida (plan del día, recetas, lista de la compra y despensa).'],
  ['4.0', '1 dic 2026', 'Auditoría: Optimizar conserva los bloques ya confirmados si falla una creación y permite deshacerlos. Ante una respuesta incierta evita repetir la creación. Deshacer solo reintenta cancelaciones pendientes.'],
  ['4.0', '30 nov 2026', 'Auditoría: Optimizar conserva las citas actualizadas, no duplica rutinas y reserva la cinta completa sin solapamientos. Esc también cierra el editor de Ahorro. El estado de conexión ocupa su propio espacio; una sincronización en curso ya no se anuncia como caída del servidor.'],
  ['4.0', '26 nov 2026', 'Comida: cambios en el módulo de comida (plan del día, recetas, lista de la compra y despensa).'],
    ['3.3.0', '26 nov 2026', 'Japonés por unidades: las 16 lecciones de siempre son la Unidad 1 y llegan las unidades 2, 3 y 4 con 12 lecciones nuevas, cada vez más avanzadas. Tu progreso se mantiene.'],
    ['3.2.30', '26 nov 2026', 'Economía: el icono del menú pasa a ser el símbolo del euro (€).'],
    ['3.2.29', '26 nov 2026', 'Idiomas: las flechitas de los widgets se ven con más claridad.'],
    ['3.2.28', '26 nov 2026', 'Inicio: la tarjeta ¡Sigue aprendiendo! tiene flecha y abre directamente las sesiones de japonés.'],
    ['3.2.27', '26 nov 2026', 'Inicio: más aire y una línea entre el título del día y Escuchar diario.'],
    ['3.2.26', '26 nov 2026', 'Economía: nueva gráfica morada en Tu ahorro que muestra cómo se suma mes a mes.'],
    ['3.2.25', '26 nov 2026', 'Economía: la gráfica de los próximos 12 meses se ve más grande y legible en el móvil.'],
    ['3.2.24', '26 nov 2026', 'Idiomas: cada widget lleva ahora una flechita que muestra que se puede entrar.'],
    ['3.2.23', '26 nov 2026', 'Ahorro: el editor de cifras cabe entero en pantalla, sin deslizar, tanto en el móvil como en el ordenador.'],
  ['3.2.22', '26 nov 2026', 'Ahorro: el editor de cifras se lee bien en el móvil: texto corto sin mayúsculas y los tres campos de ingresos en vertical.'],
  ['3.2.21', '26 nov 2026', 'Regla general: una fila de widgets nunca deja huecos; si hay número impar, el último ocupa todo el ancho en el móvil (Idiomas incluido).'],
  ['3.2.20', '26 nov 2026', 'Ahorro: al escribir bruto, teórico o neto se calculan los otros dos con tu IVA e IRPF de Facturas.'],
  ['3.2.19', '26 nov 2026', 'Ahorro: los campos de ingresos llevan etiqueta fija (Bruto, Teórico, Neto); antes solo se veía el nombre con el campo vacío.'],
  ['3.2.18', '26 nov 2026', 'Idiomas: «Tu progreso» ya no se parte en dos líneas en móvil.'],
  ['3.2.17', '26 nov 2026', 'Economía: los apartados Facturas/Ahorro ocupan todo el ancho y Editar abre una ventana emergente centrada en vez de ir al final de la página.'],
  ['3.2.16', '26 nov 2026', 'Idiomas: portada nueva con widgets como el Inicio: próxima actividad, kana, sesiones con su gráfica y anillo de progreso.'],
  ['3.2.15', '26 nov 2026', 'Japonés: el widget de repaso tiene color y dos botones: «Hacer repaso» (directo a las preguntas) y «Ver repaso» (lee la explicación antes).'],
  ['3.2.14', '26 nov 2026', 'Facturas pasa a ser «Economía», con dos apartados: Facturas (el de siempre) y Ahorro, nuevo: tu mes en números, de dónde viene y a dónde va, los próximos 12 meses y tu ahorro.'],
  ['3.2.13', '26 nov 2026', 'Salud: el desplegable de la gráfica ocupa solo su sitio, sin pisar el título.'],
  ['3.2.12', '26 nov 2026', 'Salud: arreglo visual del desplegable de la gráfica. Idiomas: quitada la mención a Recursos que ya no existe.'],
  ['3.2.11', '26 nov 2026', 'Salud: la gráfica semanal tiene desplegable para ver pasos, km o kcal de cada día.'],
  ['3.2.10', '26 nov 2026', 'Japonés: quitada la tarjeta informativa «Punto de partida».'],
  ['3.2.9', '26 nov 2026', 'Japonés: lo principal al entrar es tu siguiente lección nueva; el repaso pendiente va en su propio apartado debajo.'],
  ['3.2.8', '26 nov 2026', 'Los menús de estudio ya no muestran el apartado Recursos cuando está vacío.'],
  ['3.2.7', '26 nov 2026', 'Idiomas: quitada la lista «Tus últimas sesiones».'],
  ['3.2.6', '26 nov 2026', 'Japonés carga al instante al entrar (antes parecía que el botón no iba en conexiones lentas) y ya no se queda bloqueado si falla un guardado; el buscador encuentra japonés, kana, tareas y apuntes.'],
  ['3.2.5', '26 nov 2026', 'Simulacros: cada intento sale en dorado si fue pleno (100 %) y en verde si llegó al 80 %, como el resto de Estudios e Idiomas.'],
  ['3.2.4', '26 nov 2026', 'Estado a la vista en Estudios e Idiomas: verde si la lección o el tema está acabado y dorado si lo tienes perfecto (100 %), igual en los dos sitios.'],
  ['3.2.3', '26 nov 2026', 'Corregido un fallo que impedía abrir Configuración.'],
  ['3.2.2', '25 nov 2026', 'La racha ya no se pone a 0 durante el día: si ayer pasaste los 10.000 pasos, sigue contando, y sube en cuanto hoy los pases.'],
  ['3.2.1', '25 nov 2026', 'Salud: kcal calibradas con tu PitPat (9.070 pasos = 377,8 kcal); coeficiente propio por km y por paso.'],
  ['3.2.0', '24 nov 2026', 'Notificaciones de SEI: te avisa al pasar los 10.000 pasos, si te faltan pocos, si tu racha peligra, de tus exámenes (30/14/7 días), de tests y japonés pendientes, de récords en tu música y de la factura del mes.'],
  ['3.1.3', '24 nov 2026', 'Deporte: la racha de entreno cuenta los días con más de 10.000 pasos; si hoy aún no llegas, marca 0 hasta que los pases.'],
  ['3.1.2', '24 nov 2026', 'Salud: las kcal del día se estiman solo con los km totales de Apple Salud (0,53 × tu peso × km); la cinta ya va incluida y no se suma aparte.'],
  ['3.1.1', '24 nov 2026', 'Inicio: la tarjeta del día empieza plegada al abrir la app; la despliegas tú si quieres verla.'],
  ['3.1.0', '24 nov 2026', 'Revisión general página a página: correcciones de textos y pulido de detalles en toda la app.'],
  ['3.0.2', '24 nov 2026', 'Deporte: la racha de entreno ya cuenta los días con entreno en Apple Salud, aunque no apuntes la sesión a mano.'],
  ['3.0.1', '24 nov 2026', 'Salud suma móvil + cinta en el total del día; kcal sin duplicar, estimadas con tu peso.'],
  ['3.0.0', '24 nov 2026', 'Comida: cambios en el módulo de comida (plan del día, recetas, lista de la compra y despensa).'],
];
function vCuenta() {
  const email = session?.user?.email || '';
  const ocultos = userHiddenTabs();
  const cfgTabs = ALL_TABS.filter(([id]) => id !== 'hoy' && !(CFG.HIDDEN_TABS || []).includes(id));
  return `<header class="top rise"><button class="icon-btn" data-back>${ic('back',18)}</button>
  <div class="grow"><h1 class="small-h">Configuración</h1><div class="sub">${esc(email)}</div></div></header>

  <div class="card rise" style="animation-delay:.01s">
    <div class="row" style="gap:8px">
      <button class="btn grow" id="btn-refresh">${ic('refresh',16,2)} Actualizar</button>
      <button class="btn grow" id="btn-offline">${ic('download',16,2)} Descargar</button>
      <button class="btn grow" id="btn-out">${ic('logout',16,2)} Salir</button>
    </div>
  </div>

  <div class="sec rise" style="animation-delay:.02s"><h2>Tu SEI</h2></div>
  <div class="card rise" style="animation-delay:.03s">
    ${instinctUso && typeof instinctUso.pct === 'number' ? `
    <div class="row"><b class="grow">Uso de Instinct</b><b style="font-size:18px">${instinctUso.pct}<small class="mut" style="font-size:12px;font-weight:600">/100</small></b></div>
    <div class="bar" style="margin-top:8px"><i style="width:${Math.max(0, Math.min(100, instinctUso.pct))}%"></i></div>
    ${/* CAMBIO-10: la lectura puede ser de otro día; fecha completa, nunca "hoy" */''}
    <div class="mut small" style="margin-top:6px">${(() => { const u = instinctUso.updated_at; const d = u ? new Date(u) : null; return (!d || isNaN(d)) ? 'Dato sin actualizar' : 'Última lectura: ' + d.toLocaleDateString('es-ES',{day:'numeric',month:'short'}) + ', ' + d.toLocaleTimeString('es-ES',{hour:'2-digit',minute:'2-digit'}); })()}</div>` : `
    <div class="row"><b class="grow">Uso de Instinct</b><span class="mut small">Sin datos todavía</span></div>
    <div class="mut small" style="margin-top:6px">Cuando tu asistente apunte el primer dato, aquí verás la barra de 0 a 100.</div>`}
  </div>
  <div class="card rise" style="animation-delay:.035s">
    <div class="row"><b class="grow">Espacio y límites (plan gratis)</b></div>
    ${seiEspacio && (typeof seiEspacio.app_mb === 'number' || typeof seiEspacio.storage_mb === 'number' || typeof seiEspacio.device_mb === 'number') ? `
    ${typeof seiEspacio.app_mb === 'number' ? `
    <div class="row" style="margin-top:10px"><span class="grow">App (Vercel)</span><b>${seiEspacio.app_mb} MB</b></div>
    <div class="mut small" style="margin-top:2px">El plan gratis no limita el peso total (máx. 25 MB por archivo).</div>` : ''}
    ${typeof seiEspacio.storage_mb === 'number' ? `
    <div class="row" style="margin-top:12px"><span class="grow">Archivos (Supabase)</span><b>${seiEspacio.storage_mb}<small class="mut" style="font-size:12px;font-weight:600"> / 1024 MB</small></b></div>
    <div class="bar" style="margin-top:8px"><i style="width:${Math.max(0, Math.min(100, seiEspacio.storage_mb / 1024 * 100))}%"></i></div>
    <div class="mut small" style="margin-top:2px">${(seiEspacio.storage_mb / 1024 * 100).toFixed(1)}% usado</div>` : ''}
    <div class="row" style="margin-top:12px"><span class="grow">Base de datos (Supabase)</span><span class="mut small">${typeof seiEspacio.db_mb === 'number' ? seiEspacio.db_mb + ' MB / 500 MB' : 'sin dato · límite 500 MB'}</span></div>
    ${typeof seiEspacio.device_mb === 'number' ? `
    <div class="row" style="margin-top:12px"><span class="grow">En este dispositivo</span><b>${seiEspacio.device_mb} MB</b></div>
    <div class="mut small" style="margin-top:2px">Caché de la app y contenido descargado.</div>` : ''}
    <div class="mut small" style="margin-top:10px">Última medición: ${new Date(seiEspacio.updated_at).toLocaleDateString('es-ES',{day:'numeric',month:'short'})}, ${new Date(seiEspacio.updated_at).toLocaleTimeString('es-ES',{hour:'2-digit',minute:'2-digit'})} · Pulsa «Actualizar» para medir de nuevo</div>` : `
    <div class="mut small" style="margin-top:6px">Sin datos todavía. Pulsa «Actualizar» más abajo y el espacio se mide en el momento.</div>`}
  </div>
  <div class="card rise" style="animation-delay:.04s">
    <div class="lab" style="margin-bottom:8px">Nombre visible</div>
    <div style="display:flex;gap:8px">
      <input id="cfg-name" class="grow" placeholder="Tu nombre" value="${esc(CFG.OWNER_NAME || '')}">
      <button class="btn primary" id="cfg-name-save">${ic('check',16,2.2)} Guardar</button>
    </div>
    <div class="mut small" style="margin-top:8px">Aparece en el saludo de Inicio. Se guarda en este dispositivo.</div>
  </div>
  <div class="card rise" style="animation-delay:.06s">
    <div class="lab" style="margin-bottom:8px">Apartados visibles</div>
    <div class="chips">${cfgTabs.map(([id,,label]) => `<div class="chip ${ocultos.includes(id) ? '' : 'on'}" data-cfg-tab="${id}">${label}</div>`).join('')}</div>
    <div class="mut small" style="margin-top:8px">Toca un apartado para mostrarlo u ocultarlo en la barra. Se guarda en este dispositivo.</div>
  </div>

  <div class="sec rise" style="animation-delay:.08s"><h2>Notificaciones</h2></div>
  <div class="card rise" style="animation-delay:.09s">
    <div class="mut small" style="margin-bottom:10px">Avisos de SEI: recordatorios de estudio, exámenes y novedades. En iPhone hace falta tener la app instalada en pantalla de inicio (Safari → Compartir → Añadir a pantalla de inicio) y abrirla desde el icono.</div>
    <div class="row"><button class="btn primary grow" id="push-enable">Activar notificaciones</button>
    <button class="btn" id="push-test" style="display:none">Probar</button></div>
    <div id="push-msg" class="mut small" style="margin-top:6px"></div>
  </div>

  <div class="sec rise" style="animation-delay:.09s"><h2>Actualización</h2></div>
  <div class="card rise" style="animation-delay:.1s">
    <div class="mut small" style="margin-bottom:10px">¿No ves los últimos cambios? Limpia la caché y recarga la app con la última versión. Tu sesión y tus datos no se borran.</div>
    <button class="btn primary block" id="btn-actualizar">${ic('refresh',16,2.2)} Actualizar</button>
    <div id="upd-msg" class="mut small" style="margin-top:6px"></div>
  </div>

  <div class="sec rise" style="animation-delay:.1s"><h2>Info</h2></div>
  <div class="card rise" style="animation-delay:.12s">
    <div class="row"><b class="grow" style="font-size:14px">SEI</b><span class="pill acc">V${SEI_VERSION}</span></div>
    <div class="mut small" style="margin-top:6px">Tus peticiones e imágenes son privadas: las ves tú y el asistente que tú autorices, y solo se usan para personalizar SEI.</div>
    <div style="margin-top:8px"><a href="/privacy.html" style="color:var(--acc);text-decoration:none;font-size:13px">Privacidad</a></div>
    <details style="margin-top:10px"><summary class="mut small" style="cursor:pointer;font-weight:700;letter-spacing:.05em;color:#b9bfcc">HISTORIAL DE VERSIONES</summary>
    ${seiHistorialAnidado()}
    </details>
  </div>`;
}

/* ---------- Notificaciones push ---------- */
const b64ToUint8 = b64 => { const pad='='.repeat((4-b64.length%4)%4); const raw=atob((b64+pad).replace(/-/g,'+').replace(/_/g,'/')); return Uint8Array.from([...raw].map(c=>c.charCodeAt(0))); };

async function pushState() {
  if (!('Notification' in window)) return { ok:false, reason:'Este navegador no admite notificaciones.' };
  if (!('serviceWorker' in navigator) || !('PushManager' in window)) return { ok:false, reason:'En iPhone las notificaciones solo llegan con la app instalada en pantalla de inicio. Ábrela desde su icono (si no la tienes: Safari → Compartir → Añadir a pantalla de inicio).' };
  if (Notification.permission==='denied') return { ok:false, reason:'Tienes las notificaciones bloqueadas para esta app. Actívalas en Ajustes del dispositivo y vuelve aquí.' };
  let sub=null;
  try { const reg=await navigator.serviceWorker.getRegistration(); sub=reg && await reg.pushManager.getSubscription(); } catch(_){}
  return { ok:true, granted: Notification.permission==='granted', sub };
}

async function enablePush(msgEl) {
  const st = await pushState();
  if (!st.ok) { msgEl.textContent = st.reason; return false; }
  msgEl.textContent = 'Activando...';
  const perm = await Notification.requestPermission();
  if (perm!=='granted') { msgEl.textContent='Sin el permiso no puedo avisarte. Si lo denegaste, cámbialo en Ajustes y vuelve.'; return false; }
  try {
    const reg = await navigator.serviceWorker.register('sw.js');
    await navigator.serviceWorker.ready;
    let sub = await reg.pushManager.getSubscription();
    if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly:true, applicationServerKey: b64ToUint8(CFG.VAPID_PUBLIC) });
    const j = sub.toJSON();
    const { error } = await sb.from('push_subscriptions').upsert(
      { endpoint:j.endpoint, p256dh:j.keys.p256dh, auth:j.keys.auth, user_agent:navigator.userAgent.slice(0,200) },
      { onConflict:'endpoint' });
    if (error) { msgEl.textContent='No se pudo guardar la suscripción. Inténtalo de nuevo.'; return false; }
    msgEl.textContent='Listo: notificaciones activadas en este dispositivo.';
    return true;
  } catch(e) {
    console.error('push', e);
    msgEl.textContent='No se pudo activar. En iPhone, asegúrate de abrir SEI desde el icono instalado en pantalla de inicio.';
    return false;
  }
}

/* ---------- Avisos de SEI (3.2): notificaciones al abrir la app o importar datos.
   Las muestra el service worker con el permiso ya concedido; sin servidor ni coste.
   Cada aviso sale como mucho una vez al dia (marcas en localStorage sala_notifs). ---------- */
const hoyKeyLocal = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const esHoyLocal = iso => { if (!iso) return false; const d = new Date(iso); const t = new Date(); return d.getFullYear() === t.getFullYear() && d.getMonth() === t.getMonth() && d.getDate() === t.getDate(); };
async function seiNotify(title, body, tag) {
  try {
    if (!('Notification' in window) || Notification.permission !== 'granted') return false;
    const reg = await navigator.serviceWorker.getRegistration();
    if (!reg || !reg.showNotification) return false;
    await reg.showNotification(title, { body, icon: 'icon-192.png', badge: 'icon-192.png', tag: tag || 'sala', data: { url: './' } });
    return true;
  } catch(_) { return false; }
}
async function seiNotifyOnce(key, title, body) {
  try {
    const hoy = hoyKeyLocal();
    const m = JSON.parse(localStorage.getItem('sala_notifs') || '{}');
    if (m[key] === hoy) return false;
    const ok = await seiNotify(title, body, key);
    if (ok) { m[key] = hoy; try { localStorage.setItem('sala_notifs', JSON.stringify(m)); } catch(_) {} }
    return ok;
  } catch(_) { return false; }
}
function jpHechoHoy() {
  try {
    const hist = (cache.jp && cache.jp.history) || [];
    return hist.some(x => esHoyLocal(x && x.at));
  } catch(_) { return false; }
}
/* Avisos que dependen de datos ya cargados en loadAll: examenes, tests y japones. */
async function checkNotifsDia() {
  try {
    const hora = new Date().getHours();
    for (const [id, cfgx] of [['exam1', CFG.EXAM], ['exam2', CFG.EXAM2]]) {
      const { dias } = examInfo(cfgx);
      if (dias === null || dias < 0) continue;
      const t = (cfgx && cfgx.title) || 'Exámenes';
      if (dias <= 7) await seiNotifyOnce(id + '-7', 'SEI · Estudios', `${dias === 1 ? 'Queda' : 'Quedan'} ${dias} día${dias === 1 ? '' : 's'} para ${t}. Última semana: un repaso al día y listo.`);
      else if (dias <= 14) await seiNotifyOnce(id + '-14', 'SEI · Estudios', `Quedan ${dias} días para ${t}. Dos semanas: buen momento para apretar.`);
      else if (dias <= 30) await seiNotifyOnce(id + '-30', 'SEI · Estudios', `Quedan ${dias} días para ${t}. Empieza suave y llegas sobrado.`);
    }
    if (hora >= 19 && !(cache.testAttempts || []).some(a => esHoyLocal(a.created_at)))
      await seiNotifyOnce('test-dia', 'SEI · Estudios', 'Hoy aún no has hecho ningún test. ¿Un repaso rápido de 5 minutos?');
    if (hora >= 18 && jpHoy && !jpHechoHoy())
      await seiNotifyOnce('jp-dia', 'SEI · Japonés', jpHoy.review ? `Repaso de japonés pendiente: ${jpHoy.title}.` : `Tu japonés de hoy sigue pendiente: ${jpHoy.title}.`);
  } catch(_) {}
}

function openCuenta() {
  h(shell(vCuenta())); bindNav();
  app.querySelector('[data-back]').onclick = () => { tab='hoy'; render(); };
  const cfgName = document.getElementById('cfg-name');
  document.getElementById('cfg-name-save').onclick = () => {
    const v = (cfgName.value || '').trim();
    try { if (v) localStorage.setItem('sala_name', v); else localStorage.removeItem('sala_name'); } catch(e) {}
    CFG.OWNER_NAME = v || (window.SALA_CONFIG || {}).OWNER_NAME;
    render();
  };
  app.querySelectorAll('[data-cfg-tab]').forEach(c => c.onclick = () => {
    const id = c.dataset.cfgTab;
    let a = userHiddenTabs();
    a = a.includes(id) ? a.filter(x => x !== id) : [...a, id];
    try { localStorage.setItem('sala_hidden_tabs', JSON.stringify(a)); } catch(e) {}
    openCuenta();
  });
  const pushMsg = document.getElementById('push-msg');
  const pushBtn = document.getElementById('push-enable');
  const pushTest = document.getElementById('push-test');
  (async () => {
    const st = await pushState();
    if (!st.ok) { pushMsg.textContent = st.reason; }
    else if (st.sub) { pushMsg.textContent = 'Activadas en este dispositivo.'; pushBtn.textContent='Reactivar'; pushTest.style.display=''; }
  })();
  pushBtn.onclick = async () => { pushBtn.disabled=true; const ok=await enablePush(pushMsg); pushBtn.disabled=false; if (ok) pushTest.style.display=''; };
  pushTest.onclick = async () => {
    pushTest.disabled=true; pushMsg.textContent='Enviando prueba...';
    try {
      const { error } = await sb.functions.invoke('push-send', { body:{ title:'SEI', body:'¡Funciona! Ya te llegan las notificaciones.' } });
      pushMsg.textContent = error ? 'Falló el envío. Inténtalo de nuevo.' : 'Enviada. Te debería llegar en unos segundos.';
    } catch(_) { pushMsg.textContent='Falló el envío. Inténtalo de nuevo.'; }
    pushTest.disabled=false;
  };
  /* 4.4.23: la interfaz de peticiones (pers-*) salió de vCuenta pero estos binds
     seguían lanzando sobre null y dejaban muerto todo lo que venía detrás,
     incluido el botón Actualizar. Ahora se saltan si no existen. */
  const persSend = document.getElementById('pers-send');
  if (persSend) persSend.onclick = async () => {
    const ta = document.getElementById('pers-text');
    const texto = ta.value.trim();
    if (!texto) return;
    const msg = document.getElementById('pers-upmsg');
    const { data, error } = await sb.from('personalizacion').insert({ tipo:'prompt', texto }).select().single();
    if (error || !data) { msg.textContent = 'No se pudo guardar la petición. Inténtalo de nuevo.'; return; }
    cache.pers.unshift(data); ta.value=''; msg.textContent=''; openCuenta();
  };
  const fileInp = document.getElementById('pers-file');
  const persImgBtn = document.getElementById('pers-img-btn');
  if (persImgBtn && fileInp) {
  persImgBtn.onclick = () => fileInp.click();
  fileInp.onchange = async () => {
    const f = fileInp.files && fileInp.files[0];
    if (!f) return;
    const msg = document.getElementById('pers-upmsg');
    if (!['image/png','image/jpeg','image/webp','image/gif'].includes(f.type)) { msg.textContent = 'Solo se admiten imágenes PNG, JPG, WebP o GIF.'; fileInp.value=''; return; }
    if (f.size > 5*1024*1024) { msg.textContent = 'La imagen pesa más de 5 MB. Prueba con una más ligera.'; fileInp.value=''; return; }
    msg.textContent = 'Subiendo imagen...';
    const safe = f.name.replace(/[^a-zA-Z0-9._-]/g,'_').slice(-60);
    const path = session.user.id + '/' + Date.now() + '-' + safe;
    const { error: upErr } = await sb.storage.from('personalizacion').upload(path, f, { cacheControl:'3600', upsert:false });
    if (upErr) { msg.textContent = 'No se pudo subir la imagen.'; fileInp.value=''; return; }
    const { data, error: insErr } = await sb.from('personalizacion').insert({ tipo:'imagen', imagen_path:path, texto:f.name }).select().single();
    if (insErr || !data) {
      const { error: rmErr } = await sb.storage.from('personalizacion').remove([path]);
      msg.textContent = rmErr
        ? 'No se pudo registrar la imagen y tampoco limpiar el archivo subido. Avisa a tu asistente para revisarlo.'
        : 'No se pudo registrar la imagen. Inténtalo de nuevo.';
      fileInp.value=''; return;
    }
    cache.pers.unshift(data);
    const { data: su } = await sb.storage.from('personalizacion').createSignedUrl(path, 3600);
    if (su && su.signedUrl) persSigned[path] = su.signedUrl;
    msg.textContent = ''; fileInp.value='';
    openCuenta();
  };
  }
  const updBtn = document.getElementById('btn-actualizar');
  if (updBtn) updBtn.onclick = async () => {
    const msg = document.getElementById('upd-msg');
    updBtn.disabled = true;
    if (msg) msg.textContent = 'Midiendo el espacio en vivo...';
    await actualizarAppCompleta();
  };
  app.querySelectorAll('[data-pers-activa]').forEach(b => b.onclick = async () => {
    const id = b.dataset.persActiva;
    const { error: e1 } = await sb.from('personalizacion').update({ activa:false, updated_at:new Date().toISOString() }).eq('activa', true);
    const { error: e2 } = await sb.from('personalizacion').update({ activa:true, updated_at:new Date().toISOString() }).eq('id', id);
    if (e1 || e2) { alert('No se pudo marcar la referencia. Inténtalo de nuevo.'); return; }
    cache.pers.forEach(p => p.activa = (p.id===id));
    openCuenta();
  });
  app.querySelectorAll('[data-pers-del]').forEach(b => b.onclick = async () => {
    if (!confirm('¿Borrar esta petición?')) return;
    const id = b.dataset.persDel;
    const p = cache.pers.find(x=>x.id===id);
    if (p && p.imagen_path) {
      const { error: rmErr } = await sb.storage.from('personalizacion').remove([p.imagen_path]);
      if (rmErr) { alert('No se pudo borrar la imagen del almacenamiento; la petición sigue ahí para reintentar.'); return; }
    }
    const { error: delErr } = await sb.from('personalizacion').delete().eq('id', id);
    if (delErr) { alert('No se pudo borrar la petición. Inténtalo de nuevo.'); return; }
    cache.pers = cache.pers.filter(x=>x.id!==id);
    delete persSigned[p && p.imagen_path];
    openCuenta();
  });
}

/* ---------- Lógica ---------- */

/* 4.4.22: los módulos pintan con ctx.app.innerHTML después de sus propias esperas
   (datos de Supabase). Si cambias de pestaña durante esa espera, el módulo viejo
   pintaba encima de la vista nueva. Este guard descarta esos pintados. */
const guardApp = stale => new Proxy(app, {
  get(t, k) { const v = Reflect.get(t, k); return typeof v === 'function' ? v.bind(t) : v; },
  set(t, k, v) { if (k === 'innerHTML' && stale()) return true; return Reflect.set(t, k, v); }
});

function lazyModule(file, exportName, label, ver) {
  return async function () {
    const seq = navSeq;
    const stale = () => seq !== navSeq;
    const spin = setTimeout(() => { if (stale()) return; h(shell(`<div class="mut center" style="padding:60px 0">Cargando ${label}...</div>`)); bindNav(); }, 180);
    try {
      const mod = await import(`./${file}?v=${ver || 5}`);
      clearTimeout(spin);
      if (stale()) return;
      await mod[exportName]({ sb, app: guardApp(stale), session, shell, bindNav, ic, esc, notify: seiNotifyOnce });
    } catch (e) {
      clearTimeout(spin); if (stale()) return; console.error(label + ' module could not open', e);
      h(shell(`<div class="empty" style="margin-top:40px">${ic('sparkle',26)}<div>No se ha podido abrir ${label}. Revisa tu conexión e inténtalo de nuevo.</div></div>`));
      bindNav();
    }
  };
}
const openComida = lazyModule('comida.js', 'openComida', 'comida');
const openDeporte = lazyModule('deporte.js', 'openDeporte', 'deporte');

/* ---------- Salud: Deporte, Comida y Sueno bajo una sola pestana (peticion del usuario, 24-nov-2026).
   Subapartados con pestañas internas como Temario/Tests en Estudios. ---------- */
let saludSub = (() => { try { const s = localStorage.getItem('sala_salud_sub'); if (['deporte','comida','sueno'].includes(s)) return s; } catch(e) {} return 'deporte'; })();
const saveSalud = () => { try { localStorage.setItem('sala_salud_sub', saludSub); } catch(e) {} };
const saludSel = () => `<div class="subcards rise" id="sal-sub" style="animation-delay:.03s">
  ${subCard(saludSub==='deporte','data-sal','deporte','dumbbell','Deporte','#f83a22')}
  ${subCard(saludSub==='comida','data-sal','comida','food','Comida','#ff7537')}
  ${subCard(saludSub==='sueno','data-sal','sueno','moon','Sueño','var(--t-acc)')}</div>`;
const saludTop = () => header('Salud','Deporte, comida y sueño, en un solo sitio.') + saludSel();
const openSaludModulo = (file, exportName, label, ver) => async function () {
  const seq = navSeq;
  const stale = () => seq !== navSeq;
  const spin = setTimeout(() => { if (stale()) return; h(shell(`<div class="mut center" style="padding:60px 0">Cargando ${label}...</div>`)); bindNav(); }, 180);
  try {
    const mod = await import(`./${file}?v=${ver || 6}`);
    clearTimeout(spin);
    if (stale()) return;
    await mod[exportName]({ sb, app: guardApp(stale), session, shell, bindNav, ic, esc, topHtml: saludTop(), notify: seiNotifyOnce, saludPush: saludPushCheck });
  } catch (e) {
    clearTimeout(spin); if (stale()) return; console.error(label + ' module could not open', e);
    h(shell(`<div class="empty" style="margin-top:40px">${ic('sparkle',26)}<div>No se ha podido abrir ${label}. Revisa tu conexión e inténtalo de nuevo.</div></div>`));
    bindNav();
  }
};
const openSalud = () => saludSub === 'comida' ? openSaludModulo('comida.js', 'openComida', 'comida', 21)() : openSaludModulo('deporte.js', 'openDeporte', 'deporte', 32)();
/* Los chips de Salud viven dentro del HTML de los modulos (que re-renderizan por su
   cuenta): delegacion global para no depender de cada re-render. */
document.addEventListener('click', e => {
  const b = e.target.closest('[data-sal]');
  if (!b) return;
  saludSub = b.dataset.sal; saveSalud(); tab = 'salud'; render();
});

/* ---------- Economia: Facturas y Ahorro bajo una sola pestana (peticion del usuario,
   26-nov-2026), con el mismo patron de subapartados que Salud. ---------- */
/* 4.4.1 (1-dic, el usuario 16:59): Dinero deja de ser pestaña y pasa a ser un apartado
   más de Economía, junto a Facturas y Ahorro. */
let ecoSub = (() => { try { const s = localStorage.getItem('sala_eco_sub'); if (['facturas','ahorro','dinero'].includes(s)) return s; } catch(e) {} return 'facturas'; })();
const saveEco = () => { try { localStorage.setItem('sala_eco_sub', ecoSub); } catch(e) {} };
const ecoSel = () => `<div class="subcards rise" id="eco-sub" style="animation-delay:.03s">
  ${subCard(ecoSub==='facturas','data-eco','facturas','receipt','Facturas','var(--t-acc)')}
  ${subCard(ecoSub==='ahorro','data-eco','ahorro','coin','Ahorro','#42d692')}
  ${subCard(ecoSub==='dinero','data-eco','dinero','euro','Dinero','#fdba74')}</div>`;
const ecoTop = () => header('Economía','Tu facturación, tu ahorro y tus cuentas, en un solo sitio.') + ecoSel();
const openEconomiaModulo = (file, exportName, label, ver) => async function () {
  const seq = navSeq;
  const stale = () => seq !== navSeq;
  const spin = setTimeout(() => { if (stale()) return; h(shell(`<div class="mut center" style="padding:60px 0">Cargando ${label}...</div>`)); bindNav(); }, 180);
  try {
    const mod = await import(`./${file}?v=${ver || 1}`);
    clearTimeout(spin);
    if (stale()) return;
    await mod[exportName]({ sb, app: guardApp(stale), session, shell, bindNav, ic, esc, topHtml: ecoTop(), notify: seiNotifyOnce });
  } catch (e) {
    clearTimeout(spin); if (stale()) return; console.error(label + ' module could not open', e);
    h(shell(`<div class="empty" style="margin-top:40px">${ic('sparkle',26)}<div>No se ha podido abrir ${label}. Revisa tu conexión e inténtalo de nuevo.</div></div>`));
    bindNav();
  }
};
const openEconomia = () => ecoSub === 'ahorro' ? openEconomiaModulo('ahorro.js', 'openAhorro', 'ahorro', 14)() : ecoSub === 'dinero' ? openEconomiaModulo('dinero.js', 'openDinero', 'dinero', 18)() : openEconomiaModulo('facturas.js', 'openFacturas', 'facturas', 16)();
document.addEventListener('click', e => {
  const b = e.target.closest('[data-eco]');
  if (!b) return;
  ecoSub = b.dataset.eco; saveEco(); tab = 'facturas'; render();
});

async function openMusica() {
  h(shell(`<div class="mut center" style="padding:60px 0">Cargando música...</div>`));
  bindNav();
  try {
    const { openMusic } = await import('./music.js?v=8');
    await openMusic({ sb, app: guardApp(() => tab !== 'musica'), session, shell, bindNav, ic, esc, notify: seiNotifyOnce });
  } catch (e) {
    console.error('Music module could not open', e);
    h(shell(`<div class="empty" style="margin-top:40px">${ic('mic',26)}<div>No se ha podido abrir Música. Revisa tu conexión e inténtalo de nuevo.</div></div>`));
    bindNav();
  }
}

let lastRenderTab = null;
/* 4.4.20 (el usuario 23:22): si el usuario cambia de pestaña mientras un módulo perezoso
   (Economía/Salud/Música) sigue cargando, la carga vieja se descarta y ya no pisa
   la vista nueva (antes: pulsabas Salud y te aparecía Economía, o la barra marcaba
   el corazón estando en Economía). */
let navSeq = 0;
async function render() {
  document.body.classList.add('logged-in');
  if (tab==='lesson') return;
  navSeq++;
  const sameTab = (lastRenderTab === tab);
  lastRenderTab = tab;
  enterAnimUntil = sameTab ? 0 : Date.now() + 2000;
  const prevMain = app.querySelector('main');
  const keepY = sameTab && prevMain ? prevMain.scrollTop : 0;
  if (tab==='hoy' && cal.connected===null && !cal.busy) agendaLoad(true);
  let content = '';
  if (tab==='hoy') content = vHoy();
  else if (tab==='agenda') content = vAgenda();
  else if (tab==='tareas') content = vTareas();
  else if (tab==='apuntes') content = vApuntes();
  else if (tab==='estudios') content = vEstudios();
  else if (tab==='tests') { tab='estudios'; estudiosSub='tests'; content = vEstudios(); }
  else if (tab==='idiomas') content = vIdiomas();
  else if (tab==='musica') return openMusica();
  else if (tab==='facturas') return openEconomia();
  else if (tab==='comida') { tab='salud'; saludSub='comida'; saveSalud(); return openSalud(); }
  else if (tab==='deporte') { tab='salud'; saludSub='deporte'; saveSalud(); return openSalud(); }
  else if (tab==='sueno') { tab='salud'; saludSub='sueno'; saveSalud(); content = saludTop() + vSueno(true); }
  else if (tab==='salud') {
    if (saludSub === 'sueno') content = saludTop() + vSueno(true);
    else return openSalud();
  }
  else if (tab==='cuenta') return openCuenta();
  h(shell(content)); bindNav(); bindActions(); bindAgenda();
  if (tab==='hoy') hoyExtras();
  const nm = app.querySelector('main');
  if (nm) nm.scrollTop = keepY;
  if (sameTab) app.querySelectorAll('.rise').forEach(e => { e.style.animation = 'none'; });
}

/* 4.4.21 (el usuario 1-dic, 23:24): filas utiles del Inicio con datos reales de hoy.
   Comida y cena del plan (con kcal) y pasos de hoy, solo si existen datos.
   Van en un hueco async para no frenar el render y se descartan si cambias de pestana. */
async function hoyExtras() {
  const box = document.getElementById('hoy-extra');
  if (!box) return;
  const seq = navSeq;
  const kHoy = calDayKey(new Date());
  const rows = [];
  /* 4.4.25: nombres cortos (hasta " con ", " y " o coma) para que la fila quepa en 2 lineas. */
  const corto = n => String(n || '').split(/ con | y |, /)[0].trim();
  try {
    const CM = await import('./comer.js?v=15');
    await CM.cargar(sb);
    if (seq !== navSeq) return;
    const r = CM.resumenHoy();
    if (r) {
      rows.push(`<div class="lesson-row clickable" data-sal="comida" style="padding:10px 0;border-bottom:1px solid var(--line)">
        <span class="link-ic">${ic('food',17)}</span>
        <div class="grow"><b>Comer hoy</b><div class="meta">Comida: ${r.com ? esc(corto(r.com.n)) : 'Sin elegir'} · Cena: ${r.cen ? esc(corto(r.cen.n)) : 'Sin elegir'}${r.k ? ' · ≈ ' + r.k + ' kcal' : ''}</div></div>
        ${ic('chev',16)}
      </div>`);
    }
  } catch(e) {}
  try {
    const { data: hs } = await sb.from('sala_settings').select('value').eq('key', 'salud_' + kHoy).maybeSingle();
    if (seq !== navSeq) return;
    const h = hs && hs.value ? JSON.parse(hs.value) : null;
    if (h && h.pasos != null) {
      rows.push(`<div class="lesson-row clickable" data-sal="deporte" style="padding:10px 0;border-bottom:1px solid var(--line)">
        <span class="link-ic">${ic('dumbbell',17)}</span>
        <div class="grow"><b>Deporte</b><div class="meta">${new Intl.NumberFormat('es-ES').format(h.pasos)} pasos${h.km != null && h.km !== '' ? ' · ' + (Math.round(Number(h.km)*10)/10) + ' km' : ''}</div></div>
        ${ic('chev',16)}
      </div>`);
    }
  } catch(e) {}
  if (seq !== navSeq) return;
  const box2 = document.getElementById('hoy-extra');
  if (box2) box2.innerHTML = rows.join('');
}

/* Pedir a Instinct: mensaje o audio directo al WhatsApp de Instinct.
   Nada se guarda: ni el texto ni el audio salen del dispositivo salvo al compartir. */
function bindPedirInstinct() {
  const card = document.getElementById('pi-card');
  if (!card) return;
  const WA = 'TU_NUMERO_WHATSAPP';
  const txt = document.getElementById('pi-text');
  const recBtn = document.getElementById('pi-rec');
  const saveBtn = document.getElementById('pi-save');
  const delBtn = document.getElementById('pi-del');
  const audioBox = document.getElementById('pi-audio');
  const msgEl = document.getElementById('pi-msg');
  let blob = null, rec = null, chunks = [];
  const setMsg = t => { msgEl.textContent = t; };
  recBtn.onclick = async () => {
    if (rec && rec.state === 'recording') { rec.stop(); return; }
    if (!navigator.mediaDevices || !window.MediaRecorder) { setMsg('Este navegador no permite grabar audio.'); return; }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      chunks = [];
      rec = new MediaRecorder(stream);
      rec.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); };
      const t0 = Date.now();
      rec.onstop = () => {
        stream.getTracks().forEach(t => t.stop());
        const segs = Math.max(1, Math.round((Date.now() - t0) / 1000));
        blob = new Blob(chunks, { type: rec.mimeType || 'audio/webm' });
        audioBox.innerHTML = '<div class="mut small">' + ic('mic',14) + ' Audio listo (' + segs + ' s)</div>';
        saveBtn.style.display = '';
        delBtn.style.display = '';
        recBtn.innerHTML = ic('mic',15) + ' Grabar de nuevo';
        setMsg('Pulsa Enviar y elige WhatsApp.');
      };
      rec.start();
      recBtn.innerHTML = '\u25A0 Parar';
      setMsg('Grabando... pulsa Parar cuando termines.');
    } catch (e) { setMsg('No se pudo acceder al micrófono. Revisa los permisos.'); }
  };
  const nombreAudio = () => 'audio-sei.' + ((blob.type.indexOf('mp4') >= 0 || blob.type.indexOf('aac') >= 0) ? 'm4a' : (blob.type.indexOf('ogg') >= 0 ? 'ogg' : 'webm'));
  const descargarAudio = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = nombreAudio(); a.click();
  };
  saveBtn.onclick = () => { if (!blob) return; descargarAudio(); setMsg('Audio guardado como ' + nombreAudio() + ': adjúntalo en el chat de WhatsApp.'); };
  delBtn.onclick = () => { blob = null; audioBox.innerHTML = ''; saveBtn.style.display = 'none'; delBtn.style.display = 'none'; setMsg(''); };
  document.getElementById('pi-send').onclick = async () => {
    const text = txt.value.trim();
    if (blob) {
      const variantes = [
        { ext: 'm4a', type: 'audio/mp4' },
        { ext: 'mp4', type: 'audio/mp4' },
        { ext: 'aac', type: 'audio/aac' },
      ];
      if (navigator.canShare) {
        for (const v of variantes) {
          const file = new File([blob], 'audio-sei.' + v.ext, { type: v.type });
          let ok = false;
          try { ok = navigator.canShare({ files: [file] }); } catch (e) { ok = false; }
          if (!ok) continue;
          try {
            await navigator.share(text ? { files: [file], text } : { files: [file] });
            setMsg(''); return;
          } catch (e) { if (e && e.name === 'AbortError') return; /* otra variante */ }
        }
      }
      descargarAudio();
      window.open('https://wa.me/' + WA + (text ? '?text=' + encodeURIComponent(text) : ''), '_blank');
      setMsg('Audio guardado como ' + nombreAudio() + ': adjúntalo en el chat de WhatsApp que se acaba de abrir.');
      return;
    }
    if (!text) { setMsg('Escribe un mensaje o graba un audio primero.'); return; }
    window.open('https://wa.me/' + WA + '?text=' + encodeURIComponent(text), '_blank');
  };
}

/* Medicion en vivo al pulsar Actualizar (peticion del propietario 22-nov-2026):
   mide lo medible en el momento (peso de la app cacheada, uso del dispositivo y,
   si los permisos lo permiten, los archivos en Supabase Storage) y lo guarda en
   sala_settings.sei_espacio conservando lo no medible (p.ej. db_mb). */
async function medirEspacioEnVivo() {
  const med = {};
  try {
    let shellBytes = 0;
    const c = await caches.open('sala-shell-v2');
    const rs = await c.matchAll();
    for (const r of rs) { try { shellBytes += (await r.clone().blob()).size; } catch(e) {} }
    if (shellBytes > 0) med.app_mb = +(shellBytes / 1048576).toFixed(1);
  } catch(e) {}
  try {
    if (navigator.storage && navigator.storage.estimate) {
      const est = await navigator.storage.estimate();
      if (est && typeof est.usage === 'number') med.device_mb = +(est.usage / 1048576).toFixed(1);
    }
  } catch(e) {}
  try {
    let total = 0;
    for (const b of ['personalizacion', 'music', 'pdfs']) {
      const walk = async (prefix) => {
        const { data, error } = await sb.storage.from(b).list(prefix, { limit: 1000, sortBy: { column: 'name', order: 'asc' } });
        if (error) throw error;
        for (const it of (data || [])) {
          if (it.id) total += ((it.metadata || {}).size) || 0;
          else await walk(prefix ? prefix + '/' + it.name : it.name);
        }
      };
      await walk('');
    }
    med.storage_mb = +(total / 1048576).toFixed(1);
  } catch(e) {}
  if (!Object.keys(med).length) return;
  const prev = (seiEspacio && typeof seiEspacio === 'object') ? seiEspacio : {};
  const val = Object.assign({}, prev, med, { updated_at: new Date().toISOString() });
  try {
    const { error } = await sb.from('sala_settings').upsert({ key: 'sei_espacio', value: JSON.stringify(val) }, { onConflict: 'key' });
    if (!error) seiEspacio = val;
  } catch(e) {}
}

/* Actualizacion completa compartida (peticion del usuario 23-nov-2026): la flecha de
   Inicio y el boton Actualizar de Configuracion hacen EXACTAMENTE lo mismo:
   medir el espacio en vivo, desregistrar el service worker, borrar las caches y
   recargar. En iPhone hace falta desregistrar el SW: un reload simple puede
   seguir sirviendo la version vieja desde la cache del shell. */
async function actualizarAppCompleta() {
  try { await medirEspacioEnVivo(); } catch(e) {}
  const limpiar = (async () => {
    try {
      if ('serviceWorker' in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map(r => r.unregister()));
      }
      if ('caches' in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map(k => caches.delete(k)));
      }
    } catch (e) { /* aunque falle la limpieza, recargamos igual */ }
  })();
  await Promise.race([limpiar, new Promise(r => setTimeout(r, 2500))]);
  location.reload();
}

/* ---------- Sueno: calculadora de ciclos REM (peticion del usuario, 24-nov-2026) ----------
   Metodo: ciclos de 90 minutos y ~15 minutos para quedarse dormido; despertar al
   final de un ciclo (fase ligera REM) cuesta menos. Solo calcula: no guarda nada en
   Supabase; la ultima hora usada queda en este dispositivo. */
let sueno = (() => { try { const s = JSON.parse(localStorage.getItem('sala_sueno') || 'null'); if (s && (s.modo==='dormir'||s.modo==='despertar') && /^\d{2}:\d{2}$/.test(s.hora||'')) return s; } catch(e) {} return { modo:'dormir', hora:'23:00' }; })();
const saveSueno = () => { try { localStorage.setItem('sala_sueno', JSON.stringify(sueno)); } catch(e) {} };
const suParse = hhmm => { const p = hhmm.split(':'); return (+p[0])*60 + (+p[1]); };
/* Atajo de iOS de el usuario (24-nov-2026): "Despertar x3" crea 3 alarmas a partir del
   evento "Despertarse" de Agenda. Solo funciona en su iPhone; en otros dispositivos
   el enlace no hace nada. */
const SU_ATAJO = 'shortcuts://run-shortcut?name=Despertar%20x3';
const suAtajoUrl = hora => SU_ATAJO + '&input=text&text=' + encodeURIComponent(hora);
/* Al pulsar Aceptar se lanza siempre el atajo con la hora de despertar (HH:MM) como
   texto, sin depender de que el evento haya sincronizado con el iPhone (24-nov-2026). */
const suFmt = m => { m = ((m % 1440) + 1440) % 1440; return `${Math.floor(m/60)}:${String(m%60).padStart(2,'0')}`; };

function vSueno(embed) {
  const t = suParse(sueno.hora);
  const dormir = sueno.modo === 'dormir';
  /* Todas las opciones con el mismo estilo de tarjeta (peticion del usuario, 24-nov-2026):
     Ideal primero y el resto en el mismo formato, cada una con su nombre. */
  const OPC = [
    { n:5, tag:'Ideal', cls:'ideal', badge:'Recomendada' },
    { n:4, tag:'Aceptable', cls:'ok' },
    { n:2, tag:'Muy poco', cls:'poco' },
    { n:1, tag:'Indispensable', cls:'min' },
    { n:6, tag:'Demasiado para el día a día', cls:'mucho' },
  ];
  const horas = n => { const min = n*90, hh = Math.floor(min/60), mm = min%60; return mm ? `${hh} h ${String(mm).padStart(2,'0')}` : `${hh} h`; };
  const horaYDia = n => {
    const min = dormir ? t + 15 + n*90 : t - 15 - n*90;
    const dia = dormir ? (min >= 1440 ? 'mañana' : 'hoy') : (min < 0 ? 'la noche anterior' : '');
    return { min, dia };
  };
  const cardOpt = o => {
    const { min, dia } = horaYDia(o.n);
    return `<div class="su-opt ${o.cls}">
      <div class="su-t">${suFmt(min)}${dia ? `<span class="su-dia">${dia}</span>` : ''}</div>
      <div class="su-d"><div class="su-tag">${o.tag}</div>
      <div class="su-nota">${o.n} ciclo${o.n>1?'s':''} · ${horas(o.n)} de sueño</div></div>
      ${o.badge ? `<span class="su-badge">${o.badge}</span>` : ''}
      <button class="btn primary su-aceptar" data-su-aceptar="${o.n}" type="button">Aceptar</button>
    </div>`;
  };
  const opts = OPC.map(cardOpt).join('');
  return `${embed ? '' : header('Sueño','Duerme en ciclos de 90 minutos y despierta en fase ligera.')}
  <div class="card rise">
    <div class="su-modo">
      <button class="${dormir?'on':''}" data-su-modo="dormir" type="button">Me voy a dormir a las…</button>
      <button class="${!dormir?'on':''}" data-su-modo="despertar" type="button">Quiero despertar a las…</button>
    </div>
    <div class="su-timerow">
      <input type="time" id="su-time" value="${esc(sueno.hora)}" aria-label="Hora">
      <button class="btn primary" id="su-now" type="button">Ahora</button>
    </div>
    <div class="mut small" style="margin-top:8px">${dormir
      ? 'Contando unos 15 minutos en quedarte dormido, despierta a una de estas horas:'
      : 'Para despertar a esa hora, acuéstate a una de estas horas (cuentan ~15 min en dormirte):'}</div>
  </div>
  ${opts}
  <div id="su-msg" class="mut small" style="margin:2px 2px 10px"></div>
  <div class="card rise mut small" style="line-height:1.55">Cada ciclo de sueño dura unos 90 minutos y al terminar hay una fase ligera (REM): despertar ahí cuesta menos. «Ideal» son 5 ciclos (7 h 30) y «Aceptable» 4 (6 h). «Muy poco» (2 ciclos) e «Indispensable» (1 ciclo) son solo para días críticos, y 6 ciclos (9 h) es demasiado para el día a día.</div>`;
}

/* Aceptar una opcion de sueno: crea «Dormir» y «Despertarse» (10 min) en el
   calendario AGENDA de Google (peticion del usuario, 24-nov-2026). El calendario se
   busca por nombre en su cuenta; si no existe, usa el principal. Sin claves en el
   codigo: la escritura pasa por el mismo proxy RPC que Agenda. */
let suCreando = false;
async function suAceptar(n, btn) {
  /* El mensaje se re-busca en cada escritura: agendaLoad re-renderiza la vista y
     el nodo antiguo queda fuera del DOM. */
  const say = (t, ok) => { const m = document.getElementById('su-msg'); if (m) { m.textContent = t; m.style.color = ok === false ? 'var(--danger)' : 'var(--ok)'; } };
  if (suCreando) return;
  suCreando = true;
  app.querySelectorAll('[data-su-aceptar]').forEach(b => b.disabled = true);
  try {
    if (!session) { say('Inicia sesión para crear los eventos.', false); return; }
    if (!cal.calendars.length) {
      say('Conectando con tu calendario…', true);
      /* Carga directa sin agendaLoad: este re-renderiza y además se salta si hay
         otra carga en curso, y aquí necesitamos la lista sí o sí. */
      const r = await calApi('list_calendars');
      if (r && r.error === 'calendar_no_conectado') { cal.connected = false; say('Conecta tu Google Calendar desde el apartado Agenda y vuelve a intentarlo.', false); return; }
      if (r && r.error) { say('No se pudo leer tu calendario: ' + r.error, false); return; }
      cal.connected = true;
      cal.calendars = (r.items || []).map(c => ({ id: c.id, name: c.summary, color: c.backgroundColor || 'var(--t-acc2)', primary: !!c.primary }));
      if (!cal.sel) cal.sel = cal.calendars.map(c => c.id);
    }
    if (!cal.calendars.length) { say('Conecta tu Google Calendar desde el apartado Agenda y vuelve a intentarlo.', false); return; }
    const calAgenda = cal.calendars.find(c => (c.name || '').trim().toUpperCase() === 'AGENDA') || cal.calendars.find(c => c.primary) || cal.calendars[0];
    const t = suParse(sueno.hora), nMins = 15 + n*90;
    const now = new Date(), nowMins = now.getHours()*60 + now.getMinutes();
    let dDormir, mDormir, dDesp, mDesp;
    if (sueno.modo === 'dormir') {
      dDormir = t <= nowMins ? 1 : 0; mDormir = t;
      const w = t + nMins; dDesp = dDormir + Math.floor(w/1440); mDesp = ((w % 1440) + 1440) % 1440;
    } else {
      dDesp = t <= nowMins ? 1 : 0; mDesp = t;
      const b = t - nMins; dDormir = dDesp + Math.floor(b/1440); mDormir = ((b % 1440) + 1440) % 1440;
    }
    const keyFor = off => { const d = new Date(); d.setDate(d.getDate() + off); return calDayKey(d); };
    const hhmm = m => `${String(Math.floor(m/60)).padStart(2,'0')}:${String(m%60).padStart(2,'0')}`;
    const mk = (summary, off, m) => {
      const end = m + 10, endOff = off + Math.floor(end/1440), endM = ((end % 1440) + 1440) % 1440;
      return { summary,
        start: { dateTime: keyFor(off) + 'T' + hhmm(m) + ':00', timeZone: 'Europe/Madrid' },
        end:   { dateTime: keyFor(endOff) + 'T' + hhmm(endM) + ':00', timeZone: 'Europe/Madrid' },
        extendedProperties: { private: { sei: 'sueno' } } };
    };
    /* Antes de crear: borra los DORMIR/DESPERTARSE que SEI creo para esa misma
       noche (±12 h del nuevo horario), para no dejar dos dormires ni dos despertares.
       Solo cuentan los marcados por SEI o, los antiguos, con titulo exacto y 10 min. */
    say('Revisando eventos anteriores de esa noche…', true);
    const when = ev => new Date(keyFor(ev.off) + 'T' + hhmm(ev.m) + ':00');
    const nuevos = { 'DORMIR': when({ off: dDormir, m: mDormir }), 'DESPERTARSE': when({ off: dDesp, m: mDesp }) };
    const lo = new Date(Math.min(nuevos.DORMIR, nuevos.DESPERTARSE) - 13*3600e3), hi = new Date(Math.max(nuevos.DORMIR, nuevos.DESPERTARSE) + 13*3600e3);
    const rl = await calApi('list_events', { calendarId: calAgenda.id, timeMin: lo.toISOString(), timeMax: hi.toISOString() });
    if (rl && rl.error) { say('No se pudo revisar tu calendario: ' + rl.error, false); return; }
    let borrados = 0;
    for (const ev of (rl.items || [])) {
      const tit = (ev.summary || '').trim();
      if (!nuevos[tit] || !ev.start || !ev.start.dateTime || ev.status === 'cancelled') continue;
      const ini = new Date(ev.start.dateTime), fin = ev.end && ev.end.dateTime ? new Date(ev.end.dateTime) : null;
      const marcado = ev.extendedProperties && ev.extendedProperties.private && ev.extendedProperties.private.sei === 'sueno';
      const antiguo = fin && (fin - ini) === 10*60000;
      if (!marcado && !antiguo) continue;
      if (Math.abs(ini - nuevos[tit]) > 12*3600e3) continue;
      const rd = await calApi('update_event', { calendarId: calAgenda.id, eventId: ev.id, event: { status: 'cancelled' } });
      if (rd && rd.error) { say('No se pudo borrar un evento anterior: ' + rd.error, false); return; }
      borrados++;
    }
    say('Creando los eventos en tu calendario Agenda…', true);
    const r1 = await calApi('create_event', { calendarId: calAgenda.id, event: mk('DORMIR', dDormir, mDormir) });
    if (r1 && r1.error) { say('No se pudo crear «DORMIR»: ' + r1.error, false); return; }
    const r2 = await calApi('create_event', { calendarId: calAgenda.id, event: mk('DESPERTARSE', dDesp, mDesp) });
    if (r2 && r2.error) { say('«DORMIR» creado, pero falló «DESPERTARSE»: ' + r2.error, false); return; }
    try { await agendaLoad(false); } catch(e) {}
    say(`Listo: «DORMIR» a las ${suFmt(mDormir)} y «DESPERTARSE» a las ${suFmt(mDesp)}, creados en tu calendario Agenda.${borrados ? ' Quitados ' + borrados + ' anterior' + (borrados === 1 ? '' : 'es') + ' de esa noche.' : ''}`, true);
    window.location.href = suAtajoUrl(hhmm(mDesp));
  } finally {
    suCreando = false;
    app.querySelectorAll('[data-su-aceptar]').forEach(b => b.disabled = false);
  }
}

/* Animaciones tipo panel (petición del usuario, 1-dic-2026): números que cuentan hacia
   arriba al cargar y el sol/luna del arco siguiendo la hora real. Respeta reduced-motion. */
function seiAnimateHome() {
  const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!reduce) document.querySelectorAll('[data-count]').forEach(el => {
    const target = parseFloat(el.dataset.count); if (!isFinite(target)) return;
    const suf = el.dataset.countSuffix || '';
    const t0 = performance.now(), dur = 750;
    const step = t => { const p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(target * e) + suf; if (p < 1) requestAnimationFrame(step); };
    el.textContent = '0' + suf; requestAnimationFrame(step);
  });
  /* La línea "ahora:" se actualiza sola cada minuto (empieza/termina una tarea). */
  const tick = () => {
    const d = new Date(), m = d.getHours() * 60 + d.getMinutes();
    const a = arcAhora(window._arcEvs || [], m);
    const vista = document.getElementById('hoy-vista');
    if (vista) vista.style.setProperty('--now-c', a ? a.color : 'transparent');
    const taskEl = document.querySelector('.arc-now-task');
    const html = arcAhoraHTML(a, m);
    if ((taskEl ? taskEl.outerHTML : '') !== html) {
      if (taskEl) taskEl.outerHTML = html;
      else if (html) {
        const dots = document.querySelector('.arc-allday');
        if (dots) dots.insertAdjacentHTML('beforebegin', html);
        else { const dt = document.querySelector('.arc-date'); if (dt) dt.insertAdjacentHTML('afterend', html); }
      }
    }
  };
  if (window._arcInt) clearInterval(window._arcInt);
  window._arcInt = setInterval(tick, 60000);
}

function bindActions() {
  app.querySelectorAll('[data-go]').forEach(b => b.onclick = () => { tab=b.dataset.go; render(); });
  app.querySelectorAll('[data-ti-go]').forEach(b => b.onclick = async () => {
    const t = (tareasImp || []).find(x => x.id === b.dataset.tiGo); if (!t) { tab = 'agenda'; render(); return; }
    const d0 = new Date(); d0.setHours(0,0,0,0);
    const diff = Math.round((new Date(t.fecha + 'T00:00:00') - d0) / 86400000);
    cal.weekOff = Math.max(0, Math.floor(diff / 7)); cal.plan = null;
    cal.focus = { k: t.fecha, titulo: t.titulo || '' };
    if (cal.connected === true) { try { await agendaLoad(false); } catch (e) {} }
    tab = 'agenda'; render();
  });
  const ref = document.getElementById('btn-refresh');
  if (ref) { ref.disabled = !navigator.onLine; ref.onclick = async () => {
    if (!navigator.onLine) { syncOnline(); return; }
    ref.disabled = true;
    await actualizarAppCompleta();
  }; }
  /* Sueno: modo, hora manual y atajo "Ahora" (redondea a 5 min). */
  app.querySelectorAll('[data-su-modo]').forEach(b => b.onclick = () => { sueno.modo = b.dataset.suModo; saveSueno(); render(); });
  const suT = document.getElementById('su-time');
  if (suT) suT.onchange = () => { if (suT.value) { sueno.hora = suT.value; saveSueno(); render(); } };
  app.querySelectorAll('[data-su-aceptar]').forEach(b => b.onclick = () => suAceptar(+b.dataset.suAceptar, b));
  const suNow = document.getElementById('su-now');
  if (suNow) suNow.onclick = () => { const d = new Date(); const m5 = (Math.round((d.getHours()*60 + d.getMinutes())/5)*5) % 1440; sueno.hora = suFmt(m5); saveSueno(); render(); };
  const dlb = document.getElementById('btn-offline');
  if (dlb) { dlb.disabled = !navigator.onLine; dlb.onclick = () => prefetchOffline(dlb); }
  const diaR = document.getElementById('btn-diario-row');
  if (diaR) diaR.onclick = () => openDiario();
  seiAnimateHome();
  const hvt = document.getElementById('hoy-vista-toggle');
  if (hvt) hvt.onclick = () => {
    const body = document.getElementById('hoy-vista-body');
    const collapsed = body.style.display === 'none';
    body.style.display = collapsed ? '' : 'none';
    const ch = document.getElementById('hoy-vista-chev');
    if (ch) ch.style.transform = collapsed ? 'rotate(90deg)' : '';
  };
  bindPedirInstinct();
  const out = document.getElementById('btn-out');
  if (out) out.onclick = async () => { try { localStorage.removeItem(OFFUSER_KEY); } catch(e) {} await sb.auth.signOut(); };
  const cta = document.getElementById('btn-cuenta');
  if (cta) cta.onclick = () => { tab='cuenta'; render(); };
  app.querySelectorAll('[data-cuenta]').forEach(b => b.onclick = () => { tab='cuenta'; render(); });
  app.querySelectorAll('[data-task]').forEach(b => b.onclick = async () => {
    const t = cache.tasks.find(x=>x.id===b.dataset.task);
    t.done=!t.done; render();
    await sb.from('tasks').update({done:t.done}).eq('id',t.id);
  });
  app.querySelectorAll('[data-del-task]').forEach(b => b.onclick = async () => {
    await sb.from('tasks').delete().eq('id',b.dataset.delTask);
    cache.tasks = cache.tasks.filter(x=>x.id!==b.dataset.delTask); render();
  });
  app.querySelectorAll('[data-topic]').forEach(b => b.onclick = async () => {
    const t = cache.topics.find(x=>x.id===b.dataset.topic);
    t.done=!t.done; render();
    await sb.from('topics').update({done:t.done}).eq('id',t.id);
  });
  app.querySelectorAll('[data-au-open]').forEach(b => b.onclick = () => { const id = b.dataset.auOpen; AUD.open[id] = !AUD.open[id]; render(); });
  app.querySelectorAll('[data-au-play]').forEach(b => b.onclick = () => audPlay(b.dataset.auPlay));
  app.querySelectorAll('[data-au-seek]').forEach(r => r.oninput = () => { if (AUD.cur === r.dataset.auSeek && AUD.a.duration) AUD.a.currentTime = AUD.a.duration * r.value / 1000; else { audPlay(r.dataset.auSeek); } });
  app.querySelectorAll('[data-au-rate]').forEach(b => b.onclick = () => { const o = [1, 1.25, 1.5, 1.75, 2, 0.75]; AUD.rate = o[(o.indexOf(AUD.rate) + 1) % o.length]; AUD.a.playbackRate = AUD.rate; app.querySelectorAll('[data-au-rate]').forEach(x => { x.textContent = AUD.rate + 'x'; }); });
  app.querySelectorAll('[data-est]').forEach(c => c.onclick = () => {
    if (estudiosSub !== c.dataset.est) { estudiosSub = c.dataset.est; render(); }
  });
  app.querySelectorAll('#nt-chips .chip').forEach(c => c.onclick = () => {
    app.querySelectorAll('#nt-chips .chip').forEach(x=>x.classList.remove('on'));
    c.classList.add('on');
  });
  const addBtn = document.getElementById('nt-add');
  if (addBtn) addBtn.onclick = async () => {
    const title = document.getElementById('nt-title').value.trim();
    if (!title) return;
    const area = (app.querySelector('#nt-chips .chip.on')||{}).dataset?.area || 'personal';
    const { data } = await sb.from('tasks').insert({title,area}).select().single();
    if (data) cache.tasks.unshift(data); render();
  };
  const ntInput = document.getElementById('nt-title');
  if (ntInput) ntInput.onkeydown = e => { if(e.key==='Enter') addBtn.click(); };
  const newNote = document.getElementById('note-new');
  if (newNote) newNote.onclick = () => openNote(null);
  app.querySelectorAll('[data-note]').forEach(b => b.onclick = () => openNote(cache.notes.find(x=>x.id===b.dataset.note)));
  app.querySelectorAll('[data-lesson]').forEach(b => b.onclick = () => openLesson(cache.lessons.find(x=>x.id===b.dataset.lesson)));
  app.querySelectorAll('[data-kana]').forEach(b => b.onclick = openKana);
  app.querySelectorAll('[data-japanese]').forEach(b => b.onclick = async () => {
    b.disabled = true;
    try {
      const { openJapanese } = await import('./japanese.js?v=11');
      await openJapanese({sb,app,shell,bindNav,onBack:async()=>{ await refreshLang(); tab='idiomas'; render(); }});
    } catch (e) {
      console.error('Japanese module could not open', e);
      alert('No se ha podido abrir japonés. Revisa tu conexión e inténtalo de nuevo.');
      b.disabled = false;
    }
  });
  app.querySelectorAll('[data-bank]').forEach(b => b.onclick = () => openBank(BANKS.find(x=>x.bank===b.dataset.bank)));
  app.querySelectorAll('[data-sim]').forEach(b => b.onclick = () => startSimulacro(b.dataset.sim));
  const tsr = document.getElementById('ts-review');
  if (tsr) tsr.onclick = () => startReviewRun();
  const tse = document.getElementById('ts-errors');
  if (tse) tse.onclick = () => startErrorReview();
  const tsResume = document.getElementById('ts-resume');
  if (tsResume) tsResume.onclick = () => { const r = loadSavedRun(); if (r) restoreRun(r); };
  const tsDiscard = document.getElementById('ts-discard');
  if (tsDiscard) tsDiscard.onclick = () => { if (confirm('¿Descartar el test a medias? Se perderán las respuestas no corregidas.')) { clearSavedRun(); render(); } };
}

function openNote(n) {
  const isNew = !n;
  n = n || {id:null,title:'',body:'',tags:''};
  h(shell(vApunte(n))); bindNav();
  app.querySelector('[data-back]').onclick = render;
  document.getElementById('ed-save').onclick = async () => {
    const row = { title: document.getElementById('ed-title').value.trim(),
                  tags: document.getElementById('ed-tags').value.trim(),
                  body: document.getElementById('ed-body').value,
                  updated_at: new Date().toISOString() };
    if (isNew) { const {data} = await sb.from('notes').insert(row).select().single(); if(data) cache.notes.unshift(data); }
    else { await sb.from('notes').update(row).eq('id',n.id); Object.assign(n,row);
           cache.notes.sort((a,b)=>new Date(b.updated_at)-new Date(a.updated_at)); }
    tab='apuntes'; render();
  };
  const del = document.getElementById('ed-del');
  if (del) del.onclick = async () => {
    if (!confirm('¿Borrar este apunte?')) return;
    await sb.from('notes').delete().eq('id',n.id);
    cache.notes = cache.notes.filter(x=>x.id!==n.id); tab='apuntes'; render();
  };
}

function openLesson(l) {
  h(shell(vLesson(l))); bindNav();
  app.querySelector('[data-back]').onclick = () => { tab='idiomas'; render(); };
  const listen = document.getElementById('les-listen');
  if (listen) listen.onclick = () => {
    const lang = l.lang === 'ja' ? 'ja-JP' : 'en-US';
    const note = document.getElementById('les-listen-note');
    if (!voiceFor(lang.slice(0,2))) {
      if (note) note.textContent = 'Este navegador no tiene voz ' + (l.lang==='ja'?'japonesa':'inglesa') + ' instalada; sin ella no puede sonar. Suele venir con el sistema del móvil.';
      return;
    }
    const parts = [...app.querySelectorAll('.lesson-body .jp')].map(x => x.textContent.trim()).filter(Boolean);
    if (!parts.length) return;
    listen.disabled = true;
    speakText(parts.join('. '), lang);
    setTimeout(() => { listen.disabled = false; }, 2500);
  };
  const send = document.getElementById('quiz-send');
  if (!send) return;
  send.onclick = async () => {
    const quiz = l.quiz||[]; let score = 0;
    quiz.forEach((q,i)=>{
      const card = app.querySelector(`[data-q="${i}"]`);
      const sel = card.querySelector('.quiz-opt.picked');
      card.querySelectorAll('.quiz-opt').forEach((b,j)=>{
        if (j===q.a) b.classList.add('right');
        else if (b.classList.contains('picked')) b.classList.add('wrong');
        b.disabled = true;
      });
      if (sel && +sel.dataset.opt===q.a) score++;
    });
    send.disabled = true;
    await sb.from('quiz_results').insert({lesson_id:l.id, score, total:quiz.length});
    cache.results.push({lesson_id:l.id, score, total:quiz.length});
    const nx = nextFor(l.lang);
    document.getElementById('quiz-out').innerHTML =
      `<div class="card center mt"><div style="font-size:30px;font-weight:800">${score}/${quiz.length}</div><div class="mut small">${score===quiz.length?'¡Perfecto! 🎉':'Repasa los fallos arriba y mañana seguimos 💪'}</div></div>` +
      (nx ? `<button class="btn primary block" id="quiz-next" style="margin-top:10px">Siguiente sesión: ${esc(nx.lesson.title)}</button>`
          : `<div class="card center mt"><div class="mut small">Tanda completada. Tu asistente prepara la siguiente tanda y aparecerá aquí cuando esté lista.</div></div>`);
    const qn = document.getElementById('quiz-next');
    if (qn) qn.onclick = () => openLesson(nx.lesson);
  };
  app.querySelectorAll('.quiz-opt').forEach(b => b.onclick = () => {
    b.parentElement.querySelectorAll('.quiz-opt').forEach(x=>x.classList.remove('picked'));
    b.classList.add('picked');
  });
}

function renderLogin(msg) {
  document.body.classList.remove('logged-in');
  h(`<main><div class="login-wrap">
  <div class="logo-mark"><svg width="34" height="34" viewBox="0 0 64 64" fill="none"><path d="M19.244324324324328 40.770810810810815V47.01513513513513H13.205405405405408V51.0H50.79459459459459V47.01513513513513H34.28V44.92H44.92V41.34594594594595H34.28V39.41513513513514H48.20648648648648V35.51243243243243H15.670270270270272V39.41513513513514H29.432432432432435V47.01513513513513H23.968648648648653V40.770810810810815ZM37.03243243243243 13.041081081081082C36.08756756756757 16.532972972972974 34.32108108108108 19.77837837837838 31.97945945945946 22.078918918918923V19.819459459459463H25.201081081081085V18.422702702702704H32.5545945945946V15.095135135135138H25.201081081081085V13.0H20.92864864864865V15.095135135135138H13.534054054054057V18.422702702702704H20.92864864864865V19.819459459459463H14.478918918918922V27.78918918918919H19.244324324324328C17.436756756756758 29.391351351351354 14.889729729729734 30.952432432432435 12.712432432432436 31.815135135135137C13.575135135135138 32.5545945945946 14.848648648648652 33.910270270270274 15.464864864864868 34.855135135135136C17.231351351351353 33.910270270270274 19.244324324324328 32.43135135135135 20.92864864864865 30.78810810810811V34.69081081081082H25.201081081081085V30.3772972972973C26.803243243243244 31.486486486486488 28.651891891891893 32.760000000000005 29.63783783783784 33.58162162162162L31.240000000000002 31.486486486486488C32.1027027027027 32.30810810810811 33.458378378378384 34.0745945945946 33.95135135135135 34.97837837837838C36.86810810810811 33.95135135135135 39.37405405405406 32.67783783783784 41.469189189189194 30.993513513513516C43.44108108108108 32.63675675675676 45.7827027027027 34.0745945945946 48.57621621621622 35.01945945945946C49.15135135135135 33.86918918918919 50.383783783783784 32.061621621621626 51.28756756756757 31.15783783783784C48.57621621621622 30.45945945945946 46.31675675675676 29.350270270270272 44.42702702702703 27.953513513513517C45.905945945945945 26.063783783783787 47.056216216216214 23.763243243243245 47.836756756756756 21.051891891891895H50.58918918918919V17.231351351351353H40.31891891891892C40.729729729729726 16.20432432432433 41.09945945945946 15.13621621621622 41.428108108108106 14.068108108108113ZM18.299459459459463 22.69513513513514H20.92864864864865V24.913513513513514H18.299459459459463ZM25.201081081081085 22.69513513513514H27.953513513513514V24.913513513513514H25.201081081081085ZM26.803243243243244 27.78918918918919H31.97945945945946V23.64C32.84216216216217 24.502702702702706 33.82810810810811 25.652972972972975 34.32108108108108 26.26918918918919C34.9372972972973 25.694054054054057 35.553513513513515 25.03675675675676 36.12864864864865 24.33837837837838C36.78594594594595 25.570810810810812 37.60756756756757 26.762162162162163 38.55243243243243 27.953513513513517C36.62162162162162 29.473513513513517 34.19783783783784 30.623783783783786 31.322162162162165 31.404324324324325L32.02054054054054 30.50054054054054ZM43.19459459459459 21.051891891891895C42.7427027027027 22.571891891891894 42.08540540540541 23.88648648648649 41.26378378378378 25.07783783783784C40.1545945945946 23.804324324324327 39.25081081081081 22.40756756756757 38.593513513513514 21.051891891891895Z" fill="#ffffff" fill-rule="evenodd"/></svg></div>
  <h1>SEI</h1>
  <div class="sub">El corazón de tu organización.</div>
  <div class="login-card">
    <label>Email</label><input id="li-email" type="email" autocomplete="email" placeholder="tu@gmail.com">
    <label>Contraseña</label><input id="li-pass" type="password" autocomplete="current-password" placeholder="••••••••">
    <button class="btn primary block mt" id="li-in">Entrar</button>
    ${msg?`<div class="notice">${esc(msg)}</div>`:''}
  </div>
  <div class="footnote">Acceso privado</div></div></main>`);
  const doIn = async () => {
    const email = document.getElementById('li-email').value.trim();
    const password = document.getElementById('li-pass').value;
    const btn = document.getElementById('li-in');
    btn.disabled = true; btn.textContent = 'Entrando...';
    const { error } = await sb.auth.signInWithPassword({email,password});
    if (error) { btn.disabled = false; btn.textContent = 'Entrar'; renderLogin(isNetErr(error) ? 'Sin conexión: para entrar de nuevo necesitas internet un momento.' : 'No cuadra: revisa email y contraseña.'); }
  };
  document.getElementById('li-in').onclick = doIn;
  document.getElementById('li-pass').onkeydown = e => { if(e.key==='Enter') doIn(); };
  document.getElementById('li-email').onkeydown = e => { if(e.key==='Enter') document.getElementById('li-pass').focus(); };
}

/* ---------- Sesión persistente sin conexión (petición del usuario, 22-nov-2026):
   abrir SEI sin internet con la última sesión y los datos cacheados (los sirve
   el service worker), sin pedir login a la fuerza. Los cambios hechos offline se
   encolan en localStorage y se suben solos al volver la red. ---------- */
const OFFUSER_KEY = 'sala_offline_user';
const OUTBOX_KEY = 'sala_outbox';
function saveOfflineUser(s) { try { if (s && s.user && !s._offline) localStorage.setItem(OFFUSER_KEY, JSON.stringify({ id: s.user.id, email: s.user.email, at: Date.now() })); } catch(e) {} }
function loadOfflineUser() { try { return JSON.parse(localStorage.getItem(OFFUSER_KEY) || 'null'); } catch(e) { return null; } }
function outboxList() { try { return JSON.parse(localStorage.getItem(OUTBOX_KEY) || '[]'); } catch(e) { return []; } }
function saveOutbox(l) { try { localStorage.setItem(OUTBOX_KEY, JSON.stringify(l)); } catch(e) {} updateOfflineBar(); }
function isNetErr(e) { const m = String((e && (e.message || e.error_description)) || e || ''); return !navigator.onLine || /failed to fetch|network|fetch failed|load failed|ERR_INTERNET|ERR_NETWORK/i.test(m); }

let sbRawFrom = null; /* acceso sin envolver, para reintentar la cola sin re-encolar */
function installOfflineWrites() {
  sbRawFrom = sb.from.bind(sb);
  sb.from = (table) => new Proxy(sbRawFrom(table), {
    get(t, prop) {
      if (['insert','update','upsert','delete'].includes(prop)) {
        return (...args) => wrapWriteBuilder(t[prop](...args), { table, op: prop, args, chain: [] });
      }
      const v = t[prop];
      return typeof v === 'function' ? v.bind(t) : v;
    }
  });
}
function wrapWriteBuilder(b, rec) {
  return new Proxy(b, {
    get(t, prop) {
      if (prop === 'then') {
        return (res, rej) => Promise.resolve(t.then(r => r, e => e)).then(r => {
          if (r && r.error && isNetErr(r.error)) { queueWrite(rec); const o = { data: null, error: null, _queued: true }; return res ? res(o) : o; }
          return res ? res(r) : r;
        }, e => {
          if (isNetErr(e)) { queueWrite(rec); const o = { data: null, error: null, _queued: true }; return res ? res(o) : o; }
          if (rej) return rej(e); throw e;
        });
      }
      const v = t[prop];
      if (typeof v === 'function') {
        return (...a) => {
          const out = v.apply(t, a);
          if (out && typeof out === 'object' && typeof out.then === 'function') {
            rec.chain.push({ m: String(prop), args: a });
            return wrapWriteBuilder(out, rec);
          }
          return out;
        };
      }
      return v;
    }
  });
}
function queueWrite(rec) {
  const l = outboxList(); l.push({ table: rec.table, op: rec.op, args: rec.args, chain: rec.chain, at: Date.now() });
  saveOutbox(l);
}
async function flushOutbox() {
  const l = outboxList();
  if (!l.length || !navigator.onLine || !session || session._offline || !sbRawFrom) return 0;
  const left = [];
  let sent = 0;
  for (const w of l) {
    try {
      let q = sbRawFrom(w.table)[w.op](...w.args);
      (w.chain || []).forEach(c => { if (q && typeof q[c.m] === 'function') q = q[c.m](...c.args); });
      const r = await q;
      if (r && r.error) { left.push(w); if (isNetErr(r.error)) break; }
      else sent++;
    } catch(e) { left.push(w); if (isNetErr(e)) break; }
  }
  saveOutbox(left);
  return sent;
}
function updateOfflineBar() {
  const bar = offlineStatusEl;
  const n = outboxList().length;
  if (bar) {
    if (bootSyncing && navigator.onLine && !srvDown && !n) {
      bar.textContent = 'Actualizando tus datos…';
    } else if (navigator.onLine && !srvDown && n) {
      /* Hay red y solo queda algo por subir (p.ej. un fallo suelto al cambiar de app): no es "sin conexión". */
      bar.textContent = 'Subiendo ' + n + (n === 1 ? ' cambio' : ' cambios') + '…';
    } else {
      const base = (srvDown && navigator.onLine) ? 'Sin respuesta del servidor · mostrando datos guardados · reintentando' : 'Sin conexión · estás viendo tus últimos datos guardados';
      bar.textContent = n ? base + ' · ' + n + (n === 1 ? ' cambio se subirá' : ' cambios se subirán') + ' al volver la red' : base;
    }
  }
  document.body.classList.toggle('offline', !navigator.onLine || n > 0 || srvDown || bootSyncing);
}
function enterOfflineSession() {
  const u = loadOfflineUser();
  if (!u) { renderLogin(); return; }
  session = { user: { id: u.id, email: u.email }, _offline: true };
  (async () => { try { await loadAll(); } catch(e) {} tab = 'hoy'; render(); updateOfflineBar(); })();
}

/* Estado de conexion: aviso claro sin conexion, boton Actualizar desactivado y resincronizacion al volver la red. */
const syncOnline = () => {
  updateOfflineBar();
  const r = document.getElementById('btn-refresh'); if (r) r.disabled = !navigator.onLine;
  const d = document.getElementById('btn-offline'); if (d) d.disabled = !navigator.onLine;
};
window.addEventListener('offline', syncOnline);
/* Reintento de la cola con red: antes solo se vaciaba al volver de "sin conexión". Un fallo suelto estando
   online (p.ej. al saltar al atajo y volver) dejaba el aviso y el cambio atascados. Idempotente y silencioso. */
const retryOutbox = () => {
  try { if (session && !session._offline && navigator.onLine && outboxList().length) flushOutbox().then(() => updateOfflineBar()).catch(() => {}); } catch(e) {}
};
setInterval(retryOutbox, 15000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) setTimeout(retryOutbox, 800); });
setTimeout(retryOutbox, 4000);
window.addEventListener('online', async () => {
  syncOnline();
  if (session && session._offline) {
    try { const { data } = await sb.auth.refreshSession(); if (data && data.session) session = data.session; } catch(e) {}
    if (session && session._offline) { session = null; renderLogin('Ya hay conexión: entra de nuevo para sincronizar.'); return; }
  }
  try { await flushOutbox(); } catch(e) {}
  if (session) { try { await loadAll(); render(); } catch(e) {} }
});

/* ---------- Importacion desde Apple Salud via atajo de iPhone (peticion del usuario, 24-nov-2026).
   El atajo abre la Sala con ?importar-salud=1&fecha=YYYY-MM-DD&pasos=&km=&kcal=&cmin=&ckm=&ckcal=&ekcal=
   (ekcal = Energia activa total del dia de Apple Salud, dato real; si llega, la tarjeta de kcal
   quemadas usa ese y no la estimacion por peso). Tambien vale el formato antiguo #importar-salud?fecha=...) y aqui se escribe en Supabase con la
   sesion del usuario. Sin claves en la URL. Si no hay sesion (p.ej. la primera vez en Chrome), la
   importacion queda guardada SOLO en este dispositivo (localStorage) y se aplica al iniciar sesion.
   Idempotente por dia: el resumen se sobrescribe y la sesion de cinta del dia se actualiza si ya existe.
   Valores no numericos o variables sin reemplazar (p.ej. "[Pasos]") se ignoran sin romper nada;
   si la fecha no es valida se usa la de hoy; si no llega ningun dato util, no se escribe nada. ---------- */
const SALUD_PENDING_KEY = 'sala_salud_pending';
function saludImportParams() {
  const hs = location.hash || '';
  if (hs.startsWith('#importar-salud')) { const i = hs.indexOf('?'); return i >= 0 ? hs.slice(i + 1) : ''; }
  const sp = new URLSearchParams(location.search);
  if (sp.has('importar-salud')) { sp.delete('importar-salud'); return sp.toString(); }
  return null;
}
function saludImportCapture() {
  const qs = saludImportParams();
  if (qs === null) return;
  try { history.replaceState(null, '', location.pathname); } catch(e) {}
  try { localStorage.setItem(SALUD_PENDING_KEY, qs); } catch(e) {}
}
async function saludImportApply(qs) {
  const q = new URLSearchParams(qs);
  const now = new Date();
  const hoy = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0') + '-' + String(now.getDate()).padStart(2, '0');
  const fechaRaw = q.get('fecha') || '';
  const fecha = /^\d{4}-\d{2}-\d{2}$/.test(fechaRaw) ? fechaRaw : hoy;
  const num = (k, max) => { const v = parseFloat((q.get(k) || '').replace(',', '.')); return (isFinite(v) && v >= 0 && v <= max) ? v : null; };
  const d = {
    pasos: num('pasos', 200000) !== null ? Math.round(num('pasos', 200000)) : null,
    km: num('km', 500),
    kcal: num('kcal', 20000) !== null ? Math.round(num('kcal', 20000)) : null,
    ekcal: num('ekcal', 20000) !== null ? Math.round(num('ekcal', 20000)) : null,
    ts: String(now.getHours()).padStart(2,'0') + ':' + String(now.getMinutes()).padStart(2,'0'),
  };
  const cmin = num('cmin', 1440), ckm = num('ckm', 500), ckcal = num('ckcal', 20000);
  if (d.pasos === null && d.km === null && d.kcal === null && d.ekcal === null && cmin === null) return false; /* nada util que importar */
  try {
    await sb.from('sala_settings').upsert({ key: 'salud_' + fecha, value: JSON.stringify(d) }, { onConflict: 'key' });
    if (cmin > 0) {
      const nota = 'Cinta · Apple Salud' + (ckcal ? ` (${Math.round(ckcal)} kcal)` : '');
      const { data: ex } = await sb.from('sport_sessions').select('id').eq('day', fecha).like('note', 'Cinta · Apple Salud%');
      if (ex && ex.length) await sb.from('sport_sessions').update({ minutes: Math.round(cmin), km: ckm, note: nota }).eq('id', ex[0].id);
      else await sb.from('sport_sessions').insert({ day: fecha, minutes: Math.round(cmin), km: ckm, note: nota });
    }
  } catch(e) {}
  tab = 'salud'; saludSub = 'deporte'; saveSalud();
  /* Si el service worker toma el control justo ahora (primera visita o nueva version), la pagina se
     recarga sola: esta marca hace que la siguiente carga vuelva a Deporte en vez de a Inicio. */
  try { localStorage.setItem('sala_salud_goto', String(Date.now())); } catch(e) {}
  return true;
}
/* Recepcion silenciosa del atajo (peticion del usuario, 27-nov-2026): el atajo puede mandar los
   datos con un POST directo a la tabla salud_push (protegida con una clave que solo el conoce)
   en vez de abrir la web en el navegador. Aqui se recogen las filas pendientes, se aplican con
   la misma logica de siempre y se borran. Si la tabla aun no existe, no pasa nada: devuelve false. */
async function saludPushCheck() {
  if (!session) return false;
  let rows = [];
  try {
    const { data, error } = await sb.from('salud_push').select('id,fecha,pasos,km,kcal,cinta_min,cinta_km,cinta_kcal,ekcal').order('created_at', { ascending: true });
    if (error) return false;
    rows = data || [];
  } catch(e) { return false; }
  if (!rows.length) return false;
  let applied = false;
  const done = [];
  for (const r of rows) {
    const p = new URLSearchParams();
    /* Columnas de la tabla -> parametros que entiende saludImportApply (cmin/ckm/ckcal no
       valen como nombre de columna en Postgres: chocan con columnas del sistema). */
    const mapa = { fecha: 'fecha', pasos: 'pasos', km: 'km', kcal: 'kcal', cinta_min: 'cmin', cinta_km: 'ckm', cinta_kcal: 'ckcal', ekcal: 'ekcal' };
    for (const col in mapa) {
      if (r[col] !== null && r[col] !== undefined && r[col] !== '') p.set(mapa[col], String(r[col]));
    }
    try { if (await saludImportApply(p.toString())) applied = true; } catch(e) {}
    done.push(r.id);
  }
  try { await sb.from('salud_push').delete().in('id', done); } catch(e) {}
  return applied;
}
async function saludImportBoot() {
  if (!session) return false;
  let applied = false;
  let pend = null;
  try { pend = localStorage.getItem(SALUD_PENDING_KEY); } catch(e) {}
  if (pend) {
    try { localStorage.removeItem(SALUD_PENDING_KEY); } catch(e) {}
    try { if (await saludImportApply(pend)) applied = true; } catch(e) {}
  }
  try { if (await saludPushCheck()) applied = true; } catch(e) {}
  return applied;
}

/* Splash de arranque: barra por hitos reales + mensajes rotatorios. */
let splashTimer = null, splashMsgIdx = 0;
const SPLASH_MSGS = ['Abriendo tu sala\u2026','Contando los d\u00edas para tus ex\u00e1menes\u2026','Preparando tu agenda\u2026','Afinando los kanjis\u2026','Poniendo tus n\u00fameros en orden\u2026'];
function splashStart() {
  try { clearInterval(splashTimer); } catch(e) {}
  splashMsgIdx = 0;
  splashTimer = setInterval(() => {
    const msg = document.getElementById('splash-msg');
    if (!document.getElementById('sei-splash') || !msg) { clearInterval(splashTimer); return; }
    splashMsgIdx = (splashMsgIdx + 1) % SPLASH_MSGS.length;
    msg.textContent = SPLASH_MSGS[splashMsgIdx];
  }, 1700);
}
function splashStep(pct, msg) {
  const fill = document.getElementById('splash-fill'); if (fill) fill.style.width = pct + '%';
  if (msg) { const m = document.getElementById('splash-msg'); if (m) m.textContent = msg; }
}

async function boot() {
  if (!CFG.SUPABASE_URL || !CFG.SUPABASE_ANON_KEY) {
    h(`<main><div class="login-wrap"><div class="logo-mark"><svg width="34" height="34" viewBox="0 0 64 64" fill="none"><path d="M19.244324324324328 40.770810810810815V47.01513513513513H13.205405405405408V51.0H50.79459459459459V47.01513513513513H34.28V44.92H44.92V41.34594594594595H34.28V39.41513513513514H48.20648648648648V35.51243243243243H15.670270270270272V39.41513513513514H29.432432432432435V47.01513513513513H23.968648648648653V40.770810810810815ZM37.03243243243243 13.041081081081082C36.08756756756757 16.532972972972974 34.32108108108108 19.77837837837838 31.97945945945946 22.078918918918923V19.819459459459463H25.201081081081085V18.422702702702704H32.5545945945946V15.095135135135138H25.201081081081085V13.0H20.92864864864865V15.095135135135138H13.534054054054057V18.422702702702704H20.92864864864865V19.819459459459463H14.478918918918922V27.78918918918919H19.244324324324328C17.436756756756758 29.391351351351354 14.889729729729734 30.952432432432435 12.712432432432436 31.815135135135137C13.575135135135138 32.5545945945946 14.848648648648652 33.910270270270274 15.464864864864868 34.855135135135136C17.231351351351353 33.910270270270274 19.244324324324328 32.43135135135135 20.92864864864865 30.78810810810811V34.69081081081082H25.201081081081085V30.3772972972973C26.803243243243244 31.486486486486488 28.651891891891893 32.760000000000005 29.63783783783784 33.58162162162162L31.240000000000002 31.486486486486488C32.1027027027027 32.30810810810811 33.458378378378384 34.0745945945946 33.95135135135135 34.97837837837838C36.86810810810811 33.95135135135135 39.37405405405406 32.67783783783784 41.469189189189194 30.993513513513516C43.44108108108108 32.63675675675676 45.7827027027027 34.0745945945946 48.57621621621622 35.01945945945946C49.15135135135135 33.86918918918919 50.383783783783784 32.061621621621626 51.28756756756757 31.15783783783784C48.57621621621622 30.45945945945946 46.31675675675676 29.350270270270272 44.42702702702703 27.953513513513517C45.905945945945945 26.063783783783787 47.056216216216214 23.763243243243245 47.836756756756756 21.051891891891895H50.58918918918919V17.231351351351353H40.31891891891892C40.729729729729726 16.20432432432433 41.09945945945946 15.13621621621622 41.428108108108106 14.068108108108113ZM18.299459459459463 22.69513513513514H20.92864864864865V24.913513513513514H18.299459459459463ZM25.201081081081085 22.69513513513514H27.953513513513514V24.913513513513514H25.201081081081085ZM26.803243243243244 27.78918918918919H31.97945945945946V23.64C32.84216216216217 24.502702702702706 33.82810810810811 25.652972972972975 34.32108108108108 26.26918918918919C34.9372972972973 25.694054054054057 35.553513513513515 25.03675675675676 36.12864864864865 24.33837837837838C36.78594594594595 25.570810810810812 37.60756756756757 26.762162162162163 38.55243243243243 27.953513513513517C36.62162162162162 29.473513513513517 34.19783783783784 30.623783783783786 31.322162162162165 31.404324324324325L32.02054054054054 30.50054054054054ZM43.19459459459459 21.051891891891895C42.7427027027027 22.571891891891894 42.08540540540541 23.88648648648649 41.26378378378378 25.07783783783784C40.1545945945946 23.804324324324327 39.25081081081081 22.40756756756757 38.593513513513514 21.051891891891895Z" fill="#ffffff" fill-rule="evenodd"/></svg></div><h1>SEI</h1>
    <div class="notice">Falta config.js o está incompleto. Revisa el README.</div></div></main>`);
    return;
  }
  h(`<main class="splash-main"><div class="splash" id="sei-splash">
    <div class="splash-kanji">\u6574</div>
    <div class="splash-sei">SEI</div>
    <div class="splash-bar"><i id="splash-fill"></i></div>
    <div class="splash-msg" id="splash-msg">Abriendo tu sala\u2026</div>
  </div></main>`);
  splashStart();
  const timedFetch = (u, o = {}) => {
    const s = String(u && u.url || u), isAuth = s.indexOf('/auth/') > -1, get = !o.method || o.method === 'GET' || o.method === 'HEAD';
    if (!isAuth && !get) return fetch(u, o);
    const c = new AbortController(), t = setTimeout(() => c.abort(), isAuth ? 8000 : 10000);
    if (o.signal) o.signal.addEventListener('abort', () => c.abort());
    return fetch(u, Object.assign({}, o, { signal: c.signal })).finally(() => clearTimeout(t));
  };
  sb = createClient(CFG.SUPABASE_URL, CFG.SUPABASE_ANON_KEY, { global: { fetch: timedFetch } });
  installOfflineWrites();
  saludImportCapture(); /* si la URL trae importacion del atajo, se guarda en este dispositivo aunque no haya sesion */
  let authBootDone = false;
  sb.auth.onAuthStateChange(async (_e, s) => {
    session = s;
    if (session) {
      if (authBootDone) return; /* eventos posteriores (refresco de token, etc.) no reordenan la vista ni tapan una importacion recien aplicada */
      authBootDone = true;
      saveOfflineUser(session);
      const post = async fresh => {
        splashStep(85, 'Casi lista\u2026'); checkNotifsDia();
        const imported = await Promise.race([saludImportBoot().catch(() => false), new Promise(r => setTimeout(() => r(false), 4000))]);
        let gotoDeporte = false;
        try { const g = Number(localStorage.getItem('sala_salud_goto') || 0); if (g && Date.now() - g < 120000) gotoDeporte = true; localStorage.removeItem('sala_salud_goto'); } catch(e) {}
        if (imported || gotoDeporte) { tab = 'salud'; saludSub = 'deporte'; saveSalud(); render(); }
        else if (fresh) { const sr = loadSavedRun(); splashStep(100); if (sr) { if (!trun) restoreRun(sr); } else { tab='hoy'; render(); } }
        else if (tab === 'hoy' && !trun) render();
      };
      if (applyBootCache()) {
        /* Arranque instantaneo con los datos de la ultima vez; Supabase se sincroniza detras y repinta. */
        splashStep(100);
        const sr0 = loadSavedRun(); if (sr0) { if (!trun) restoreRun(sr0); } else { tab = 'hoy'; render(); }
        /* 4.4.9: precargar la Agenda nada más arrancar (con o sin render de Inicio),
           para que entrar en Agenda la encuentre lista y pinte una sola vez. */
        if (navigator.onLine && cal.connected === null && !cal.busy) agendaLoad(true);
        bootSnap = true;
        bootSyncing = true; updateOfflineBar();
        const retry = () => loadAll().then(() => { bootSyncing = false; setSrvDown(false); saveBootCache(); return post(false); }).catch(() => { bootSyncing = false; setSrvDown(true); setTimeout(retry, 20000); });
        retry();
        setTimeout(() => import('./japanese.js?v=11').then(jm => jm.jpToday(sb)).then(v => { if (v) { jpHoy = v; saveBootCache(); if (tab === 'hoy' && !trun) render(); } }).catch(() => {}), 5000);
      } else {
        splashStep(45, 'Descargando tus datos\u2026');
        /* Sin foto local: se entra a los 3,5 s como mucho; los datos llegan por detras y repintan. */
        let late = false;
        const lp = loadAll().then(() => { saveBootCache(); if (late) { try { if (!trun) render(); } catch(e) {} } }).catch(() => { setSrvDown(true); });
        await Promise.race([lp, new Promise(r => setTimeout(r, 3500))]);
        late = true;
        await post(true);
        if (navigator.onLine && cal.connected === null && !cal.busy) agendaLoad(true); /* 4.4.9: misma precarga sin foto local */
        lp.catch(() => {});
      }
    }
    else { authBootDone = false; trun = null; clearInterval(runTimer); runTimer = null; if (!navigator.onLine && loadOfflineUser()) enterOfflineSession(); else renderLogin(); }
  });
  let sess = null;
  try { const { data } = await Promise.race([sb.auth.getSession(), new Promise((_, j) => setTimeout(() => j(new Error('lento')), 4000))]); sess = data && data.session; } catch(e) { if (loadOfflineUser()) { setSrvDown(true); enterOfflineSession(); return; } }
  if (!sess && !navigator.onLine && loadOfflineUser()) { enterOfflineSession(); return; }
  if (!sess) renderLogin();
}

/* ---------- Buscador SEI (Cmd/Ctrl+K): filtra datos ya cargados en el cliente ---------- */
let sbpEl = null, sbpSel = 0, sbpItems = [];
function sbpIndex() {
  const ix = [];
  tabsVisibles().forEach(([id,icn,label]) => ix.push({t:label, s:'Sección', ic:icn, go:id}));
  if (!tabsVisibles().some(([id]) => id === 'tests')) ix.push({t:'Tests', s:'Sección · Estudios', ic:'target', go:'estudios', sub:'tests'});
  /* Comandos (el usuario, 1-dic-2026): actualizar la app desde la paleta, como el botón de Configuración. */
  ix.push({t:'Actualizar app', s:'Comando · limpia la caché y recarga con la última versión (Ctrl/Cmd+Mayús+U)', ic:'refresh', cmd:'actualizar'});
  (cache.topics||[]).forEach(t => ix.push({t:t.title, s:'Estudios' + (t.module ? ' · '+t.module : ''), ic:'cap', go:'estudios'}));
  (cache.lessons||[]).forEach(l => ix.push({t:l.title, s:(l.lang==='ja'?'Japonés':'Inglés')+' · sesión '+l.day, ic:'globe', go:'idiomas'}));
  ix.push({t:'Japonés: tu recorrido', s:'Idiomas', ic:'globe', go:'idiomas'});
  ix.push({t:'Práctica de kana', s:'Japonés · Idiomas', ic:'globe', go:'idiomas'});
  JP_UNITS.forEach(u => ix.push({t:u.title, s:'Japonés · Idiomas', ic:'globe', go:'idiomas'}));
  (cache.tasks||[]).filter(t=>!t.done).forEach(t => ix.push({t:t.title, s:'Tareas', ic:'squareCheck', go:'tareas'}));
  (cache.notes||[]).forEach(n => ix.push({t:n.title||'Apunte', s:'Apuntes', ic:'note', go:'apuntes'}));
  const ayer = new Date(Date.now()-864e5);
  (cal.events||[]).filter(ev => { try { return evStart(ev) >= ayer; } catch(e){ return false; } }).slice(0,40)
    .forEach(ev => ix.push({t:ev.summary||'(sin título)', s:'Agenda · '+evStart(ev).toLocaleDateString('es-ES',{day:'numeric',month:'short'}), ic:'calendar', go:'agenda'}));
  return ix;
}
function openSearch() {
  if (!session) return;
  if (!sbpEl) {
    sbpEl = document.createElement('div');
    sbpEl.className = 'sbp-overlay';
    sbpEl.style.display = 'none';
    sbpEl.innerHTML = `<div class="sbp"><input id="sbp-in" placeholder="Buscar en SEI..." autocomplete="off"><div class="sbp-list"></div></div>`;
    document.body.appendChild(sbpEl);
    sbpEl.addEventListener('click', e => { if (e.target === sbpEl) closeSearch(); });
    const inp = sbpEl.querySelector('#sbp-in');
    inp.addEventListener('input', () => sbpRender(inp.value));
    inp.addEventListener('keydown', e => {
      if (e.key === 'ArrowDown') { e.preventDefault(); sbpSel = Math.min(sbpSel+1, sbpItems.length-1); sbpPaint(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); sbpSel = Math.max(sbpSel-1, 0); sbpPaint(); }
      else if (e.key === 'Enter') { e.preventDefault(); sbpGo(sbpSel); }
    });
  }
  sbpEl.style.display = 'flex';
  const inp = sbpEl.querySelector('#sbp-in');
  inp.value = ''; sbpRender('');
  setTimeout(() => inp.focus(), 30);
}
function closeSearch() { if (sbpEl) sbpEl.style.display = 'none'; }
function sbpRender(q) {
  q = (q||'').trim().toLowerCase();
  const ix = sbpIndex();
  sbpItems = (q ? ix.filter(x => (x.t+' '+x.s).toLowerCase().includes(q)) : ix).slice(0,12);
  sbpSel = 0; sbpPaint();
}
function sbpPaint() {
  const list = sbpEl.querySelector('.sbp-list');
  list.innerHTML = sbpItems.length
    ? sbpItems.map((x,i) => `<button class="sbp-item${i===sbpSel?' sel':''}" data-sbp="${i}"><span class="sic">${ic(x.ic,16)}</span><span class="grow"><b>${esc(x.t)}</b><small>${esc(x.s)}</small></span></button>`).join('')
    : `<div class="sbp-empty">Sin resultados</div>`;
  list.querySelectorAll('[data-sbp]').forEach(b => b.onclick = () => sbpGo(+b.dataset.sbp));
}
function sbpGo(i) {
  const x = sbpItems[i]; if (!x) return;
  if (x.cmd === 'actualizar') { closeSearch(); actualizarAppCompleta(); return; }
  closeSearch(); tab = x.go; if (x.sub) estudiosSub = x.sub; render();
}
document.addEventListener('keydown', e => {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openSearch(); }
  else if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === 'u') { e.preventDefault(); if (session) actualizarAppCompleta(); }
  else if (e.key === 'Escape') closeSearch();
});

const sbs = document.getElementById('sb-search');
if (sbs) sbs.onclick = openSearch;

boot();

/* 4.4.26: el saludo se recalcula al volver a la app y cada minuto, sin esperar a otro repintado. */
(() => {
  const upd = () => {
    try {
      if (!window.seiSaludo) return;
      const h1 = document.querySelector('.hoy-top h1');
      if (!h1 || !h1.firstChild || h1.firstChild.nodeType !== 3) return;
      const g = window.seiSaludo();
      if (h1.firstChild.textContent !== g) h1.firstChild.textContent = g;
    } catch (e) {}
  };
  document.addEventListener('visibilitychange', () => { if (!document.hidden) upd(); });
  setInterval(upd, 60000);
})();
