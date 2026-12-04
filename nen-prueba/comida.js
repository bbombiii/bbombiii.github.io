/* ---------- Comida: ideas y recetas ---------- */
/* Módulo cargado bajo demanda desde app.js (openComida). */

const KINDS = [['curro', 'Para llevar al curro'], ['casa', 'En casa'], ['rapido', 'Rápida']];
const kindLabel = k => k === 'plan' ? 'Del plan' : (KINDS.find(x => x[0] === k) || [k, k])[1];

let DS = null;
let ctx = null;
let items = [];
let ui = { filter: 'todas', pick: null, kind: 'curro', openRec: null, tab: 'hoy' };
let CM = null;
const TABS = [['hoy', 'Comer hoy'], ['lista', 'Lista de la compra'], ['despensa', 'Despensa'], ['ideas', 'Recetas']];

async function loadComida() {
  const { data } = await ctx.sb.from('food_items').select('*').order('fav', { ascending: false }).order('name');
  items = data || [];
}

function tabsHtml() { return `<div class="chips cm-tabs">${TABS.map(([k, l]) => `<div class="chip ${ui.tab === k ? 'on' : ''}" data-cm-tab="${k}">${l}</div>`).join('')}</div>`; }
function vComida() {
  const { ic, esc } = ctx;
  if (ui.tab !== 'ideas' && CM) return `<header class="top rise"><div class="grow"><h1 class="small-h">Comida</h1><div class="sub">Plan del día y compra</div></div></header>` + tabsHtml() + (ui.tab === 'hoy' ? CM.viewHoy(ctx) : ui.tab === 'despensa' ? (DS ? DS.view(ctx, CM.allMeals()) : '<div class="card">Despensa no disponible sin conexión.</div>') : CM.viewLista(ctx));
  /* 4.4.18 (el usuario 21:54): Recetas = TODO plan de comidas (los platos del plan de
     comer.js + las ideas de la base), cada una con su ficha y botones de asignar. */
  const mealItems = CM ? CM.allMeals().map(m => ({ id: 'meal-' + m.id, name: m.n, kind: 'plan', kcal: m.kcal, grams: m.g, note: null, fav: false, mine: false, recipe: { ing: m.ing.map(x => [x[0], x[2]]), steps: m.steps } })) : [];
  const filters = [['todas', 'Todas'], ['fav', '★ Favoritas'], ['plan', 'Del plan'], ...KINDS];
  let list;
  if (ui.filter === 'fav') list = items.filter(i => i.fav);
  else if (ui.filter === 'plan') list = mealItems;
  else if (ui.filter !== 'todas') list = items.filter(i => i.kind === ui.filter);
  else list = [...mealItems, ...items];

  const cards = list.map((f, i) => `
    <div class="card rise ${ui.pick === f.id ? 'fd-pick' : ''}" style="animation-delay:${Math.min(.05 + i * .02, .3)}s">
      <div class="row fd-row" style="align-items:flex-start">
        ${f.id.indexOf('meal-') !== 0 ? `<button class="icon-btn fd-star ${f.fav ? 'on' : ''}" data-fd-fav="${f.id}" title="${f.fav ? 'Quitar de favoritas' : 'Marcar favorita'}">${f.fav ? '★' : '☆'}</button>` : ''}
        <div class="grow"><b style="font-size:14px">${esc(f.name)}</b>
        ${(f.kcal || f.grams) ? `<div class="mut small">≈ ${f.kcal ? f.kcal + ' kcal' : ''}${f.kcal && f.grams ? ' · ' : ''}${f.grams ? f.grams + ' g de ración' : ''} (aprox)</div>` : ''}
        ${f.note ? `<div class="mut small">${esc(f.note)}</div>` : ''}</div>
        <span class="pill">${kindLabel(f.kind)}</span>
        ${f.recipe ? `<button class="icon-btn fd-chev ${ui.openRec === f.id ? 'open' : ''}" data-fd-rec="${f.id}" title="${ui.openRec === f.id ? 'Cerrar receta' : 'Ver receta'}">${ic('chev', 15)}</button>` : ''}
        ${f.mine ? `<button class="icon-btn" data-fd-del="${f.id}" title="Borrar">${ic('trash', 15)}</button>` : ''}
      </div>
      ${ui.openRec === f.id && f.recipe ? `<div class="fd-rec">
        <div class="fd-rec-sec"><b>Ingredientes</b>
          <ul>${(f.recipe.ing || []).map(x => `<li><span>${esc(x[0])}</span><span class="fd-qty">${esc(x[1])}</span></li>`).join('')}</ul>
        </div>
        ${(f.recipe.steps && f.recipe.steps.length) ? `<div class="fd-rec-sec"><b>Pasos</b>
          <ol>${f.recipe.steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol>
        </div>` : ''}
        
      </div>` : ''}
    </div>`).join('');

  return `
  <header class="top rise"><div class="grow"><h1 class="small-h">Comida</h1><div class="sub">Tus ideas y recetas</div></div></header>

  ${tabsHtml()}
  <button class="btn primary block rise" style="animation-delay:.04s" id="fd-pick">${ic('sparkle', 16, 2.2)} ¿Qué como hoy?</button>
  ${ui.pick ? (() => { const f = items.find(x => x.id === ui.pick); return f ? `<div class="card rise fd-pick" style="animation-delay:.05s"><div class="kicker">Toca:</div><b style="font-size:16px">${esc(f.name)}</b>${(f.kcal || f.grams) ? `<div class="mut small" style="margin-top:4px">≈ ${f.kcal ? f.kcal + ' kcal' : ''}${f.kcal && f.grams ? ' · ' : ''}${f.grams ? f.grams + ' g de ración' : ''} (aprox)</div>` : ''}${f.note ? `<div class="mut small" style="margin-top:4px">${esc(f.note)}</div>` : ''}</div>` : ''; })() : ''}

  <div class="chips rise" style="animation-delay:.07s;margin-top:12px" id="fd-filters">
    ${filters.map(([k, lab]) => `<div class="chip ${ui.filter === k ? 'on' : ''}" data-fd-filter="${k}">${lab}</div>`).join('')}
  </div>
  ${cards || `<div class="empty">${ic('sparkle', 26)}<div>Nada por aquí. Cambia de filtro o añade una idea tuya.</div></div>`}

  <div class="sec rise" style="animation-delay:.12s"><h2>Añadir idea mía</h2></div>
  <div class="add-box rise" style="animation-delay:.13s">
    <input id="fd-name" placeholder="Nombre del plato">
    <div class="chips" id="fd-kinds" style="margin-top:8px">
      ${KINDS.map(([k, lab]) => `<div class="chip ${ui.kind === k ? 'on' : ''}" data-fd-kind="${k}">${lab}</div>`).join('')}
    </div>
    <div class="row" style="margin-top:8px;gap:8px">
      <input id="fd-kcal" type="number" min="0" placeholder="kcal aprox (opcional)" style="flex:1">
      <input id="fd-grams" type="number" min="0" placeholder="gramos (opcional)" style="flex:1">
    </div>
    <input id="fd-note" placeholder="Nota (opcional): dónde la compras, cómo la haces...">
    <button class="btn primary block mt" id="fd-save">${ic('plus', 16, 2.2)} Añadir</button>
    <div class="mut small" id="fd-msg" style="margin-top:8px"></div>
  </div>`;
}

function bindComida() {
  const { sb, app } = ctx;
  const q = s => app.querySelector(s);
  const qa = s => [...app.querySelectorAll(s)];
  const rerender = (keep) => {
    const m = ctx.app.querySelector('main');
    const y = keep && m ? m.scrollTop : 0;
    ctx.app.innerHTML = ctx.shell((ctx.topHtml || '') + vComida());
    ctx.bindNav(); bindComida();
    if (keep) {
      const m2 = ctx.app.querySelector('main');
      if (m2) m2.scrollTop = y;
      ctx.app.querySelectorAll('.rise').forEach(e => { e.style.animation = 'none'; });
    }
  };

  qa('[data-cm-tab]').forEach(c => c.onclick = async () => { ui.tab = c.dataset.cmTab; if (ui.tab === 'hoy' && CM) { try { await CM.cargar(ctx.sb); } catch(e) {} } if (ui.tab === 'despensa') { try { DS = DS || await import('./despensa.js?v=2'); await DS.load(ctx); } catch(e) { DS = null; } } rerender(); });
  if (ui.tab === 'despensa' && DS) { DS.bind(ctx, app, rerender, CM.allMeals()); return; }
  if (ui.tab !== 'ideas' && CM) { CM.bindHoyLista(ctx, app, rerender); return; }
  qa('[data-fd-filter]').forEach(c => c.onclick = () => { ui.filter = c.dataset.fdFilter; ui.pick = null; rerender(); });
  qa('[data-fd-kind]').forEach(c => c.onclick = () => { ui.kind = c.dataset.fdKind; rerender(); });

  qa('[data-fd-rec]').forEach(b => b.onclick = () => {
    ui.openRec = ui.openRec === b.dataset.fdRec ? null : b.dataset.fdRec;
    rerender(true);
  });
  qa('[data-fd-assign]').forEach(b => b.onclick = () => {
    if (!CM) return;
    const parts = b.dataset.fdAssign.split('|');
    const slot = parts[0], id = parts.slice(1).join('|');
    if (id.indexOf('meal-') === 0) CM.assignMeal(slot, id.slice(5));
    else { const it = items.find(x => x.id === id); if (it) CM.assignExternal(slot, it); }
    ui.tab = 'hoy'; rerender();
  });
  qa('[data-fd-fav]').forEach(b => b.onclick = async () => {
    const f = items.find(x => x.id === b.dataset.fdFav);
    f.fav = !f.fav; rerender(true);
    await sb.from('food_items').update({ fav: f.fav }).eq('id', f.id);
  });
  qa('[data-fd-del]').forEach(b => b.onclick = async () => {
    if (!confirm('¿Borrar esta idea?')) return;
    await sb.from('food_items').delete().eq('id', b.dataset.fdDel);
    items = items.filter(x => x.id !== b.dataset.fdDel);
    if (ui.pick === b.dataset.fdDel) ui.pick = null;
    rerender(true);
  });

  q('#fd-pick').onclick = () => {
    /* El azar sigue sobre las ideas de la base (su ficha se muestra abajo). */
    let pool = (ui.filter === 'fav') ? items.filter(i => i.fav)
      : (ui.filter !== 'todas' && ui.filter !== 'plan') ? items.filter(i => i.kind === ui.filter)
      : items;
    if (!pool.length) return;
    ui.pick = pool[Math.floor(Math.random() * pool.length)].id;
    rerender();
  };

  q('#fd-save').onclick = async () => {
    const msg = q('#fd-msg');
    const name = q('#fd-name').value.trim();
    if (!name) { msg.textContent = 'Pon el nombre del plato.'; return; }
    const kcal = parseInt(q('#fd-kcal').value, 10);
    const grams = parseInt(q('#fd-grams').value, 10);
    const row = { name, kind: ui.kind, note: q('#fd-note').value.trim() || null, kcal: kcal > 0 ? kcal : null, grams: grams > 0 ? grams : null, fav: false, mine: true };
    const btn = q('#fd-save');
    btn.disabled = true; msg.textContent = 'Guardando...';
    const { data, error } = await sb.from('food_items').insert(row).select().single();
    btn.disabled = false;
    if (error || !data) { msg.textContent = 'No se pudo guardar. Inténtalo de nuevo.'; return; }
    items.push(data);
    rerender();
  };
}

export async function openComida(c) {
  ctx = c;
  ctx.app.innerHTML = ctx.shell(`<div class="mut center" style="padding:60px 0">Cargando comida...</div>`);
  ctx.bindNav();
  try { CM = await import('./comer.js?v=13'); } catch (e) { CM = null; ui.tab = 'ideas'; }
  if (CM) await CM.cargar(ctx.sb);
  await loadComida();
  ctx.app.innerHTML = ctx.shell((ctx.topHtml || '') + vComida());
  ctx.bindNav();
  bindComida();
}
