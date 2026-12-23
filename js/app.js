/* ===== INTERFAZ ===== */
let S, tab = 'pagos', pv = 'pend', sim = null;
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ic = (n, c = '') => `<span class="material-symbols-outlined ${c}">${n}</span>`;
const save = () => DataService.save(S);
const toast = (t, ms = 2400) => { const e = $('#toast'); e.textContent = t; e.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('show'), ms); };
const TABS = [['pagos','Pagos','check_circle'],['gastos','Gastos','donut_large'],['metas','Metas','flag'],['proyeccion','Proyección','trending_up'],['libreta','Libreta','sticky_note_2'],['ajustes','Ajustes','tune']];

let gp = 'mes', goff = 0, gcat = null, qa = null, openRow = null, collapsed = {};
const isCol = (k, n) => k in collapsed ? collapsed[k] : (k === 'paid' || (k === 'later' && n > 3));
const ICONS = [['label','Etiqueta'],['restaurant','Comida'],['shopping_cart','Compras'],['directions_bus','Transporte'],['home','Hogar'],['favorite','Salud'],['sports_esports','Ocio'],['checkroom','Ropa'],['school','Estudio'],['pets','Mascotas'],['local_gas_station','Gasolina'],['redeem','Regalos'],['more_horiz','Otros']];
const catInfo = id => id === 'pagos' ? { name: 'Pagos', icon: 'receipt_long', color: '#0f7b5f' } : id === 'ingreso' ? { name: 'Ingreso', icon: 'payments', color: '#2f9e44' } : S.categories.find(c => c.id === id) || { name: 'Otros', icon: 'more_horiz', color: '#868e96' };
function evalExpr(t) { t = String(t).replace(/[+\-*/.]+$/, '').replace(/(^|[+\-*/])0+(?=\d)/g, '$1'); if (!t || !/^[\d+\-*/.]+$/.test(t)) return NaN;
  try { const v = Function('"use strict";return (' + t + ')')(); return isFinite(v) ? v : NaN; } catch { return NaN; } }
const hexRgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const tint = (h, al) => `rgba(${hexRgb(h).join(',')},${al})`;
const shade = (h, f) => `rgb(${hexRgb(h).map(v => Math.round(v * (1 - f))).join(',')})`;
function gRange(off = goff) { const t = today(); let a, b, label;
  if (gp === 'dia') { a = b = add(t, off); label = off === 0 ? 'Hoy' : off === -1 ? 'Ayer' : dlabel(iso(a)); }
  else if (gp === 'semana') { a = add(t, -((t.getDay() + 6) % 7) + 7 * off); b = add(a, 6); label = `${dshort(iso(a))} – ${dshort(iso(b))}`; }
  else { a = new Date(t.getFullYear(), t.getMonth() + off, 1); b = new Date(t.getFullYear(), t.getMonth() + off + 1, 0); label = cap(MONTHS[a.getMonth()]) + ' ' + a.getFullYear(); }
  return [iso(a), iso(b), label]; }
function gItems(from, to) { const inr = d => d >= from && d <= to;
  const tx = S.transactions.filter(x => inr(x.date)).map(x => ({ kind: 'tx', id: x.id, date: x.date, type: x.type, amount: x.amount, cat: x.cat, note: x.note }));
  const pays = S.payments.filter(p => p.status === 'paid' && p.paidAt && inr(p.paidAt)).map(p => ({ kind: 'pay', id: p.id, date: p.paidAt, type: 'expense', amount: p.amount, cat: 'pagos', note: p.name }));
  return tx.concat(pays).sort((a, b) => b.date.localeCompare(a.date)); }
const rowTx = i => { const c = catInfo(i.cat), inc = i.type === 'income', ed = i.kind === 'tx';
  return `<div class="mvr" ${ed ? `data-act="edittx" data-id="${i.id}" style="cursor:pointer"` : ''}><div class="ci" style="background:${c.color}">${ic(c.icon)}</div><div style="flex:1;min-width:0"><b>${esc(i.note || c.name)}</b><div class="sub">${esc(c.name)}${i.kind === 'pay' ? ' · pago' : ''}</div></div>
  <b class="${inc ? 'pos' : 'neg'}">${inc ? '+' : '-'}${money(i.amount)}</b>${ed ? ic('chevron_right') : ''}</div>`; };
const VIEWS = {
  pagos() {
    const seg = `<div class="seg2 s1">${[['pend', 'Pendientes'], ['fijos', 'Fijos']].map(([k, t]) => `<button class="${k === pv ? 'on' : ''}" data-act="pvset" data-v="${k}">${t}</button>`).join('')}</div>`;
    if (pv === 'fijos') return seg + VIEWS.fijos();
    const pend = pending(), ni = incomeOn(S) ? nextIncome() : null, due = ni ? pend.filter(p => p.due < iso(ni)) : pend, avail = S.balance - sum(due);
    const paid = S.payments.filter(p => p.status === 'paid' && p.month === ym(today())).sort((a, b) => b.paidAt.localeCompare(a.paidAt));
    const g = { late: [], week: [], later: [] }; pend.forEach(p => { const n = daysTo(p.due); (n < 0 ? g.late : n <= 7 ? g.week : g.later).push(p); });
    const rw = p => { const [c, , t] = chip(p.due), late = c === 'late';
      return `<div class="li2"><div class="lr" data-act="rowtog" data-id="${p.id}"><div class="ico ${late ? 'err' : ''}">${ic(iconFor(p.name))}</div>
        <div class="mid"><b class="n">${esc(p.name)}${p.instOf ? ' <small class="sub">' + p.inst + '/' + p.instOf + '</small>' : ''}${p.templateId ? ' <span title="Pago fijo">' + ic('autorenew') + '</span>' : ''}</b><div class="sub"><span class="${tone(p.due)}">${late ? 'hace ' + (-daysTo(p.due)) + ' d' : t}</span> · ${dshort(p.due)}</div></div>
        <b class="amt">${money(p.amount)}</b><button class="chk" data-act="pay" data-id="${p.id}" aria-label="Marcar ${esc(p.name)} como pagado">${ic('check')}</button></div>
        ${openRow === p.id ? `<div class="rx"><button class="soft" data-act="editpay" data-id="${p.id}">${ic('edit')} Editar</button>${p.templateId ? '' : ` <button class="soft" data-act="delpay" data-id="${p.id}">${ic('delete')} Eliminar</button>`}</div>` : ''}</div>`; };
    const sec = (k, title, list, row) => { if (!list.length) return ''; const col = isCol(k, list.length);
      return `<button class="gh" data-act="coltog" data-k="${k}" data-n="${list.length}" aria-expanded="${!col}"><b>${title}</b><span class="sub">${list.length} · ${money(sum(list))}</span>${ic(col ? 'expand_more' : 'expand_less')}</button>${col ? '' : `<div class="card lst">${list.map(row).join('')}</div>`}`; };
    const prow = p => `<div class="li2"><div class="lr"><div class="ico ok">${ic('check_circle')}</div><div class="mid"><b class="n paid-n">${esc(p.name)}</b><div class="sub">Pagado el ${dshort(p.paidAt)}${p.templateId ? ' · fijo' : ''}</div></div><b class="amt">${money(p.amount)}</b>
      <button class="chk" data-act="undo" data-id="${p.id}" aria-label="Deshacer pago de ${esc(p.name)}">${ic('undo')}</button></div></div>`;
    const gm = (() => { const g = S.goals.map(x => [x, goalInfo(x)]).filter(([, i]) => i.state !== 'done').sort((a, b) => a[0].deadline.localeCompare(b[0].deadline))[0]; if (!g) return ''; const [x, i] = g;
      return `<div class="card gm"><div class="top"><b>${esc(x.name)}</b><span class="sub">${Math.round(i.pct)}% · ${money(i.saved)} de ${money(x.target)}</span></div><div class="gbar"><i style="width:${i.pct}%"></i><u style="left:${i.idealPct}%"></u></div>
        <div class="top" style="margin-top:10px"><span class="sub">Cuota de la semana: <b>${money(i.quota)}</b></span><button class="go" style="padding:8px 16px" data-act="gap" data-id="${x.id}">${ic('savings')}Apartar</button></div></div>`; })();
    return seg + `<div class="hero"><div class="top"><p>Disponible hasta tu próximo cobro</p><span class="pill ${avail < 0 ? 'bad' : ''}">${avail < 0 ? 'Déficit' : 'Al día'}</span></div>
      <div class="big ${avail < 0 ? 'neg' : ''}">${money(avail)}</div><p>Saldo <b>${money(S.balance)}</b>, menos <b class="warn">${money(sum(due))}</b> por pagar${ni ? ' antes del ' + dlabel(iso(ni)).toLowerCase() : ''}</p>
      ${incomeBtn()}</div>
      ${daysCard()}
      ${gm}
      ${pend.length ? sec('late', '⚠️ Vencidos', g.late, rw) + sec('week', 'Próximos 7 días', g.week, rw) + sec('later', 'Más adelante', g.later, rw) : '<div class="card dim sub" style="margin-top:16px">No tienes pagos pendientes. ¡Todo al día!</div>'}
      ${paid.length ? sec('paid', 'Pagados este mes', paid, prow) : ''}`;
  },
  proyeccion() {
    let bal = S.balance, min = bal, negMsg = ''; const t = today(), ev = {}, pend = pending();
    const push = (d, x) => (ev[d] = ev[d] || []).push(x);
    pend.forEach(p => push(p.due < iso(t) ? iso(t) : p.due, { t: p.name, v: -p.amount, k: p.templateId ? 'Gasto fijo' : 'Pago único' }));
    const horizon = Math.min(70, Math.max(35, ...pend.map(p => daysTo(p.due))));
    if (incomeOn(S)) for (let i = 1; i <= horizon; i++) { const d = add(t, i); if (d.getDay() === S.income.weekday) push(iso(d), { t: isDaily(S) ? 'Pago de la semana' : 'Ingreso semanal', v: incomeAt(S, d), inc: true }); }
    if (sim) push(sim.date, { t: 'Pago simulado', v: -sim.amount, sim: true });
    const cards = Object.keys(ev).sort().map(d => { const before = bal; ev[d].forEach(x => bal += x.v); min = Math.min(min, bal);
      const neg = bal < 0, hasInc = ev[d].some(x => x.inc), hasSim = ev[d].some(x => x.sim);
      if (neg && !negMsg) { const c = ev[d].filter(x => x.v < 0).pop(); negMsg = `El <b>${dlabel(d)}</b> tras pagar <b>${esc(c ? c.t : 'un pago')}</b>, el saldo proyectado bajaría a <b>${money(bal)}</b>${sim && hasSim ? ' con la simulación' : ''}.`; }
      return `<div class="card ${neg ? 'neg' : hasInc ? 'in' : ''}"><div class="hd"><div><span class="l">${dlabel(d)}</span>${hasInc ? '<span class="badge">Día de cobro</span>' : ''}${hasSim ? '<span class="badge s">Simulación</span>' : ''}</div>
        <div class="res"><small>Saldo resultante</small><b class="${neg ? 'neg' : hasInc ? 'pos' : ''}">${money(bal)}</b></div></div>
        ${ev[d].map(x => `<div class="mv ${x.inc ? 'in' : x.sim ? 'sim' : ''}">${ic(x.inc ? 'add_circle' : 'remove_circle')}<span>${esc(x.t)}${x.k ? `<small class="sub"> · ${x.k}</small>` : ''}</span><span class="v">${x.v > 0 ? '+' : '-'}${money(Math.abs(x.v))}</span></div>`).join('')}</div>`; }).join('');
    return `<div class="hero"><div class="top"><p class="eyebrow" style="color:#c9d6d0">Proyección de liquidez</p><span class="pill ${min < 0 ? 'bad' : ''}">${min < 0 ? 'Déficit proyectado' : 'Flujo al día'}</span></div>
      <p style="margin-top:14px">Saldo disponible hoy</p><div class="big">${money(S.balance)}</div></div>
      ${negMsg ? `<div class="alert"><div class="ico">${ic('warning')}</div><div><b>Alerta de saldo proyectado</b><p>${negMsg}</p></div></div>` : ''}
      <div class="top" style="margin:22px 4px 10px"><div><h3 style="margin:0">Línea de tiempo</h3><span class="sub">Saldo tras cada movimiento</span></div>${sim ? '<button class="soft" data-act="hidesim">Ocultar simulación</button>' : ''}</div>
      <div class="tl">${cards || '<div class="card dim sub">No hay movimientos por proyectar.</div>'}</div>
      <form class="sim-box" data-form="sim"><b>${ic('tune')} Simular nuevo gasto</b><div class="f"><input name="amount" type="number" min="1" step="any" inputmode="decimal" placeholder="Ej: 150000" required><input name="date" type="date" value="${iso(add(t, 1))}" required></div>
      <button class="go" style="margin-top:10px;width:100%;justify-content:center">${ic('add')}Proyectar</button></form>`;
  },
  gastos() {
    const [from, to, label] = gRange(), [pf, pt, plabel] = gRange(goff - 1);
    const items = gItems(from, to), prev = gItems(pf, pt);
    const exp = items.filter(i => i.type === 'expense'), inc = items.filter(i => i.type === 'income'), total = sum(exp), totalPrev = sum(prev.filter(i => i.type === 'expense'));
    const by = {}, byPrev = {}; exp.forEach(i => by[i.cat] = (by[i.cat] || 0) + i.amount); prev.filter(i => i.type === 'expense').forEach(i => byPrev[i.cat] = (byPrev[i.cat] || 0) + i.amount);
    const parts = Object.entries(by).sort((a, b) => b[1] - a[1]);
    const delta = (cur, old, light) => { if (!(old > 0)) return `<span class="dl ${light ? 'lt' : ''}">nuevo</span>`; const p = Math.round((cur - old) / old * 100);
      if (!p) return `<span class="dl ${light ? 'lt' : ''}">igual</span>`; return `<span class="dl ${p > 0 ? 'up' : 'down'} ${light ? 'lt' : ''}">${ic(p > 0 ? 'arrow_upward' : 'arrow_downward')}${Math.abs(p)}%</span>`; };
    const card = ([c, v], big) => { const k = catInfo(c), pct = Math.round(v / total * 100);
      return `<button class="ccard ${big ? 'big' : ''} ${gcat === c ? 'sel' : ''}" style="${big ? `background:linear-gradient(135deg,${k.color},${shade(k.color, .35)});color:#fff` : `background:${tint(k.color, .13)}`}" data-act="gcatset" data-c="${c}" aria-pressed="${gcat === c}" aria-label="${esc(k.name)}, ${money(v)}">
        <span class="ctop"><span class="cic" style="background:${big ? 'rgba(255,255,255,.22)' : k.color}">${ic(k.icon)}</span>${delta(v, byPrev[c], big)}</span>
        <b class="cn">${esc(k.name)}</b><b class="cv">${money(v)}</b><span class="cm">${pct}% del total</span><i class="cb"><u style="width:${pct}%;background:${big ? '#fff' : k.color}"></u></i></button>`; };
    const cmpTxt = totalPrev > 0 ? `${Math.abs(Math.round((total - totalPrev) / totalPrev * 100))}% ${total >= totalPrev ? 'más' : 'menos'} que ${plabel.toLowerCase()}` : `Sin gastos en ${plabel.toLowerCase()} para comparar`;
    const left = sum(inc) - total;
    let acc = 0; const segs = parts.map(([c, v]) => { const p = v / total * 100, x = `<circle cx="18" cy="18" r="15.9155" fill="none" stroke="${catInfo(c).color}" stroke-width="5" stroke-dasharray="${p} ${100 - p}" stroke-dashoffset="${25 - acc}"/>`; acc += p; return x; }).join('');
    const shown = items.filter(i => !gcat || i.cat === gcat), dayTot = {}; shown.filter(i => i.type === 'expense').forEach(i => dayTot[i.date] = (dayTot[i.date] || 0) + i.amount);
    let last = ''; const list = shown.map(i => { let h = ''; if (i.date !== last) { last = i.date; h = `<div class="top" style="margin:16px 4px 8px"><b>${dlabel(i.date)}</b><span class="sub">${dayTot[i.date] ? '-' + money(dayTot[i.date]) : ''}</span></div>`; } return h + rowTx(i); }).join('');
    return `<div class="seg2">${[['dia','Día'],['semana','Semana'],['mes','Mes']].map(([k, t]) => `<button class="${k === gp ? 'on' : ''}" data-act="gper" data-p="${k}">${t}</button>`).join('')}</div>
      <div class="top" style="margin:12px 4px"><button class="soft" data-act="gnav" data-n="-1" aria-label="Anterior">${ic('chevron_left')}</button><b>${label}</b><button class="soft" data-act="gnav" data-n="1" ${goff >= 0 ? 'disabled style="opacity:.35"' : ''} aria-label="Siguiente">${ic('chevron_right')}</button></div>
      <div class="hero"><div class="top"><p>Gastado</p>${totalPrev > 0 ? `<span class="pill ${total > totalPrev ? 'bad' : ''}">${total > totalPrev ? '▲' : '▼'} ${Math.abs(Math.round((total - totalPrev) / totalPrev * 100))}%</span>` : ''}</div>
        <div class="big">${money(total)}</div><p>${cmpTxt}</p>
        <div class="hrow"><div><small>Ingresos</small><b>${money(sum(inc))}</b></div><div><small>Te queda</small><b class="${left < 0 ? 'neg' : ''}">${money(left)}</b></div></div></div>
      ${parts.length ? `<h3 style="margin-top:20px">Por categoría</h3><div class="cgrid">${parts.map((p, i) => card(p, i === 0)).join('')}</div>
        <details class="card" style="margin-top:12px"><summary>Ver gráfica circular</summary><div class="dwrap" style="margin-top:12px"><svg viewBox="-1 -1 38 38" class="donut" role="img" aria-label="Gastos por categoría"><circle cx="18" cy="18" r="15.9155" fill="none" stroke="#ebefed" stroke-width="5"/>${segs}</svg><div class="dc"><small>Gastos</small><b>${money(total)}</b></div></div></details>`
        : '<div class="card dim sub" style="margin-top:14px">Sin gastos en este período.</div>'}
      <div class="top" style="margin:22px 4px 4px"><h3 style="margin:0">Movimientos</h3>${gcat ? `<button class="soft" data-act="gcatset" data-c="${gcat}">${esc(catInfo(gcat).name)} ${ic('close')}</button>` : ''}</div>
      ${list || '<div class="card dim sub">Aún no hay movimientos en este período.</div>'}`;
  },
  libreta() { return `<h1>Libreta</h1>` + libretaHTML(); },
  metas() {
    const lab = { done: ['¡Meta lograda!', 'ok'], ahead: ['Vas adelantado', 'ok'], ok: ['Vas al día', 'ok'], behind: ['Vas atrasado', 'warn'], late: ['Fecha vencida', 'bad'] };
    const cards = S.goals.map(g => { const i = goalInfo(g), [t, k] = lab[i.state];
      return `<div class="card"><div class="top"><div><b style="font-size:1.15rem">${esc(g.name)}</b><div class="sub">${dlabel(g.deadline)} · ${i.days >= 0 ? 'faltan ' + i.days + ' días' : 'venció hace ' + (-i.days) + ' días'}</div></div><span class="gb ${k}">${t}</span></div>
        <div class="gnum"><b>${money(i.saved)}</b><span class="sub"> de ${money(g.target)} · ${Math.round(i.pct)}%</span></div>
        <div class="gbar" role="img" aria-label="Llevas ${Math.round(i.pct)}% de la meta"><i style="width:${i.pct}%"></i>${i.state !== 'done' ? `<u style="left:${i.idealPct}%" title="Dónde deberías ir hoy"></u>` : ''}</div>
        ${i.state === 'done' ? '<p class="sub">🎉 ¡Lo lograste! Puedes retirar el dinero o crear otra meta.</p>' : `<p class="sub" style="margin:10px 0 0">Te faltan <b>${money(i.left)}</b>. Cuota sugerida: <b class="pos">${money(i.quota)}</b> por semana (${i.weeks} ${i.weeks === 1 ? 'semana' : 'semanas'}).${i.diff < -1 ? ` Vas ${money(-i.diff)} por debajo del ritmo ideal.` : i.diff > 1 ? ` Vas ${money(i.diff)} por encima del ritmo ideal.` : ''}</p>`}
        <div class="acts2"><button class="go" data-act="gap" data-id="${g.id}">${ic('savings')}Apartar</button><button class="soft" data-act="gret" data-id="${g.id}">Retirar</button><button class="soft" data-act="gdel" data-id="${g.id}" aria-label="Eliminar meta">${ic('delete')}</button></div>
        ${g.contribs.length ? `<details class="gh2"><summary>Movimientos (${g.contribs.length})</summary>${g.contribs.slice().reverse().slice(0, 10).map(c => `<div class="mv"><span>${c.type === 'in' ? 'Apartado' : 'Retirado'} · ${dshort(c.date)}</span><span class="v ${c.type === 'in' ? 'pos' : 'neg'}">${c.type === 'in' ? '+' : '-'}${money(c.amount)}</span></div>`).join('')}</details>` : ''}</div>`; }).join('');
    return `<h1>Metas de ahorro</h1><p class="sub" style="margin:-6px 4px 12px">El dinero que apartas sale de tu saldo.</p>${cards || '<div class="card dim sub">Aún no tienes metas. Crea la primera: por ejemplo, "Ahorro diciembre" con $2.000.000.</div>'}
      <button class="big-btn" style="margin-top:6px" data-act="gnew">${ic('add')}Nueva meta</button>`;
  },
  fijos() {
    const act = S.templates.filter(x => x.active && !tplDone(S, x)), total = sum(act), mi = weeklyIncome(S) * 52 / 12, pct = mi > 0 ? Math.min(100, total / mi * 100) : 0;
    return `<div class="card"><span class="sub">${ic('lock_clock')} Total mensual comprometido</span><div class="top"><div style="font-size:2rem;font-weight:700">${money(total)}<small class="sub"> al mes</small></div><span class="badge">${act.length} activos</span></div>
      ${mi > 0 ? `<div class="bar" role="img" aria-label="${Math.round(pct)}% de tu ingreso mensual estimado"><i style="width:${pct}%"></i></div><div class="sub" style="margin-top:6px">${Math.round(pct)}% de tu ingreso mensual estimado</div>` : ''}</div>
      <div class="top" style="margin:20px 4px 10px"><b>Tus suscripciones y servicios</b><span class="sub">${S.templates.length} registros</span></div>
      ${S.templates.map(x => `<div class="card fx" style="${x.active ? '' : 'opacity:.75'}"><div class="ico">${ic(iconFor(x.name))}</div><div><b class="n" style="font-size:1.1rem">${esc(x.name)}</b><span class="badge ${x.active && !tplDone(S, x) ? '' : 'pause'}">${tplDone(S, x) ? 'Terminado' : x.active ? 'Activo' : 'En pausa'}</span><div class="sub">${ic('event_repeat')} Día ${x.day} de cada mes${x.installments > 0 ? ' · ' + tplPaid(S, x) + ' de ' + x.installments + ' cuotas pagadas' : ''}</div></div><div class="amt">${money(x.amount)}<div class="sub">mensual</div></div>
      <div class="acts">${x.active ? `<button data-act="tedit" data-id="${x.id}">${ic('edit')}Editar</button><button data-act="ttoggle" data-id="${x.id}">${ic('pause_circle')}Pausar</button>` : `<button style="color:var(--p)" data-act="ttoggle" data-id="${x.id}">${ic('play_circle')}Reanudar</button>`}<button class="x" data-act="tdel" data-id="${x.id}">${ic('delete')}Eliminar</button></div></div>`).join('') || '<div class="card dim sub">Aún no tienes pagos fijos. Añade el primero.</div>'}
      <button class="big-btn" style="margin:14px 0" data-act="addf">${ic('add')}Añadir fijo</button>`;
  },
  ajustes() {
    const order = [[1,'L'],[2,'M'],[3,'M'],[4,'J'],[5,'V'],[6,'S'],[0,'D']];
    const d = isDaily(S);
    return `<div class="sec">${ic('payments')}Ingreso semanal <em>Activo</em></div><form class="card" data-form="income">
      <div class="seg2 s1">${[['fixed', 'Monto fijo'], ['daily', 'Por día trabajado']].map(([m, t]) => `<button type="button" class="${(d ? 'daily' : 'fixed') === m ? 'on' : ''}" data-act="incmode" data-m="${m}">${t}</button>`).join('')}</div>
      ${d ? `<div class="lbl">Cuánto te pagan por día</div><div class="field">$<input name="daily" type="number" min="0" step="any" inputmode="decimal" value="${S.income.daily || ''}" placeholder="0" aria-label="Pago por día"></div>
      <div class="lbl">Días que trabajas normalmente por semana</div><div class="field sm"><input name="usual" type="number" min="1" max="7" inputmode="numeric" value="${S.income.usual || 6}" aria-label="Días habituales"></div>
      <p class="sub" style="margin:-4px 0 14px">Se usa para la proyección. Los días reales los marcas en Pagos.</p>`
      : `<div class="lbl">Monto regular esperado</div><div class="field">$<input name="amount" type="number" min="0" step="any" inputmode="decimal" value="${S.income.amount || ''}" placeholder="0" aria-label="Monto de ingreso"></div>`}
      <div class="top"><span class="lbl">Día habitual de cobro</span><b class="sub" style="color:var(--p)">${cap(DAYS[S.income.weekday])}</b></div>
      <div class="seg" style="margin:10px 0 18px">${order.map(([i, l]) => `<button type="button" class="${i === S.income.weekday ? 'on' : ''}" data-act="wd" data-i="${i}" aria-label="${DAYS[i]}">${l}</button>`).join('')}</div>
      <button class="big-btn">${ic('save')}Guardar cambios</button></form>
      <div class="sec">${ic('account_balance_wallet')}Saldo real actual</div><form class="card" data-form="balance"><div class="lbl">Tu saldo en cuenta ahora mismo</div><div class="field">$<input name="b" type="number" step="any" inputmode="decimal" value="${S.balance}" aria-label="Saldo real"></div>
      <p class="sub" style="margin:0 0 12px">Actualízalo cuando no coincida con tu dinero real.</p><button class="big-btn dark">${ic('sync')}Actualizar saldo</button></form>
      ${catSection()}${syncSection()}${remSection()}${quickSection()}${backupSection()}<div class="sec">${ic('shield')}Copia de seguridad y privacidad</div><div class="card"><p class="sub" style="margin:0">Tus datos viven solo en este dispositivo. Puedes exportarlos o restaurarlos cuando quieras.</p>
      <button class="li" data-act="export"><span class="ico">${ic('download')}</span><div><b>Exportar datos</b><small>Descarga JSON local</small></div>${ic('chevron_right')}</button>
      <label class="li" style="cursor:pointer"><span class="ico">${ic('upload')}</span><div><b>Importar respaldo</b><small>Restaurar historial previo</small></div>${ic('chevron_right')}<input type="file" id="imp" accept=".json" hidden></label>
      <button class="li danger" data-act="reset"><span class="ico">${ic('delete_forever')}</span><div><b>Borrar todos los datos</b><small style="color:var(--err)">Reiniciar base local de Alcanza</small></div>${ic('warning')}</button></div>
      <p class="sub" style="text-align:center;margin-top:22px">Alcanza v1.0</p>`;
  }
};
const NOTE_KINDS = { me: ['Me deben', 'arrow_downward', '#2f9e44'], yo: ['Debo', 'arrow_upward', '#e03131'], nota: ['Nota', 'sticky_note_2', '#868e96'] };
function libretaHTML() {
  const open = S.notes.filter(n => !n.done), fin = S.notes.filter(n => n.done);
  const me = sum(open.filter(n => n.kind === 'me' && n.amount > 0)), yo = sum(open.filter(n => n.kind === 'yo' && n.amount > 0));
  const row = n => { const k = NOTE_KINDS[n.kind];
    return `<div class="nrow ${n.done ? 'fin' : ''}"><div class="ci sm" style="background:${k[2]}">${ic(k[1])}</div><div class="mid"><b class="n">${esc(n.who)}</b><div class="sub">${esc(n.note || k[0])}</div></div>${n.amount > 0 ? `<b class="amt">${money(n.amount)}</b>` : ''}
      ${n.done ? '' : `<button class="chk sm" data-act="ndone" data-id="${n.id}" aria-label="Marcar como hecho">${ic('check')}</button>`}<button class="chk sm" data-act="ndel" data-id="${n.id}" aria-label="Eliminar">${ic('close')}</button></div>`; };
  return `${me || yo ? `<div class="grid2" style="margin-bottom:12px"><div class="card" style="margin:0"><span class="sub">Me deben</span><b class="pos" style="display:block;font-size:1.15rem">${money(me)}</b></div><div class="card" style="margin:0"><span class="sub">Debo</span><b class="neg" style="display:block;font-size:1.15rem">${money(yo)}</b></div></div>` : ''}
    <form class="nform" data-form="note"><select name="kind" aria-label="Tipo">${Object.entries(NOTE_KINDS).map(([k, v]) => `<option value="${k}">${v[0]}</option>`).join('')}</select><input name="who" placeholder="¿Quién o qué?" required maxlength="40">
      <div style="display:flex;gap:8px"><input name="amount" type="number" min="0" step="any" inputmode="decimal" placeholder="Monto (opcional)"><input name="note" placeholder="Nota" maxlength="60"></div><button class="go" style="justify-content:center">${ic('add')}Anotar</button></form>
    <div>${open.map(row).join('') || '<p class="sub">Anota aquí quién te debe, lo que debes u otras cosas.</p>'}</div>
    ${fin.length ? `<details class="gh2"><summary>Hechas (${fin.length})</summary>${fin.map(row).join('')}</details>` : ''}`;
}
function catSection() {
  return `<div class="sec">${ic('category')}Categorías de gasto</div><div class="card">${S.categories.map(c => `<div class="mvr" style="background:var(--low)"><div class="ci" style="background:${c.color}">${ic(c.icon)}</div><b style="flex:1">${esc(c.name)}</b>
    <button class="soft" data-act="catren" data-id="${c.id}" aria-label="Renombrar">${ic('edit')}</button><button class="soft" data-act="catdel" data-id="${c.id}" aria-label="Eliminar">${ic('delete')}</button></div>`).join('')}
    <form data-form="newcat"><div class="lbl" style="margin-top:14px">Nueva categoría</div><div class="field sm"><input name="name" placeholder="Ej: Mascotas" required maxlength="20" aria-label="Nombre"></div>
    <div style="display:flex;gap:10px;align-items:center"><select name="icon" aria-label="Icono">${ICONS.map(([k, n]) => `<option value="${k}">${n}</option>`).join('')}</select><input type="color" name="color" value="#1c7ed6" aria-label="Color" style="width:56px;height:46px;border:0;padding:0;background:none"></div>
    <button class="big-btn" style="margin-top:12px">${ic('add')}Agregar categoría</button></form></div>`;
}
function remSection() {
  const c = SyncConfig.get(), r = S.reminders;
  if (!c) return `<div class="sec">${ic('notifications')}Recordatorios</div><div class="card"><p class="sub" style="margin:0">Conecta la sincronización con Google para recibir avisos de tus pagos en el calendario de tu iPhone.</p></div>`;
  return `<div class="sec">${ic('notifications')}Recordatorios <em>${r.on ? 'Activos' : 'Apagados'}</em></div><form class="card" data-form="rem" style="display:grid;gap:10px">
    <label class="opt"><input type="checkbox" name="on" ${r.on ? 'checked' : ''}><span>Avisarme de mis pagos pendientes<small>Se crean en tu Google Calendar</small></span></label>
    <div class="lbl">Hora del aviso</div><div class="field sm" style="margin:0"><input type="time" name="time" value="${r.time}" required aria-label="Hora del aviso"></div>
    <label class="opt"><input type="checkbox" name="before" ${r.before ? 'checked' : ''}><span>Un día antes</span></label><label class="opt"><input type="checkbox" name="same" ${r.same ? 'checked' : ''}><span>El mismo día</span></label>
    ${c.info ? `<p class="sub" style="margin:0">${esc(c.info)}</p>` : ''}
    <button class="big-btn">${ic('save')}Guardar recordatorios</button>
    <button type="button" class="li" data-act="remtest"><span class="ico">${ic('notification_important')}</span><div><b>Enviar aviso de prueba</b><small>Debe llegar a tu iPhone en unos 3 minutos</small></div></button></form>`;
}
function incomeBtn() {
  const c = claimable(S);
  if (c) return `<button class="btn-w" data-act="income">${ic('add_circle')}Recibí mi pago (${c.days} ${c.days === 1 ? 'día' : 'días'} · ${money(c.amount)})</button>`;
  if (!incomeOn(S)) return `<button class="btn-w" data-go="ajustes">${ic('tune')}Configura tu ingreso</button>`;
  return isDaily(S) ? '' : `<button class="btn-w" data-act="income">${ic('add_circle')}Recibí mi ingreso (${money(S.income.amount)})</button>`;
}
function daysCard() {
  if (!isDaily(S) || !(S.income.daily > 0)) return '';
  const t = today(); let e = payEnd(S, t); if (iso(e) <= (S.income.lastPaid || '')) e = payEnd(S, add(t, 1));
  const n = workedIn(S, e);
  return `<div class="card"><div class="top"><b>Días trabajados</b><span class="sub">pago el ${dlabel(iso(e)).toLowerCase()}</span></div>
    <div class="wk">${periodDays(e).map(d => `<button class="wd ${S.worked[iso(d)] ? 'on' : ''} ${iso(d) === iso(t) ? 'today' : ''}" data-act="work" data-d="${iso(d)}" aria-pressed="${!!S.worked[iso(d)]}" aria-label="${DAYS[d.getDay()]} ${d.getDate()}"><small>${DAYS[d.getDay()][0].toUpperCase()}</small><b>${d.getDate()}</b></button>`).join('')}</div>
    <div class="top" style="margin-top:12px"><span class="sub">${n} ${n === 1 ? 'día' : 'días'} × ${money(S.income.daily)}</span><b>${money(n * S.income.daily)}</b></div></div>`;
}
function backupSection() {
  const list = BackupService.list(), when = t => new Date(t).toLocaleString('es-CO', { dateStyle: 'medium', timeStyle: 'short' });
  const lx = +localStorage.getItem('alcanza-export') || 0, days = lx ? Math.floor((Date.now() - lx) / 864e5) : null;
  return `<div class="sec">${ic('history')}Copias automáticas</div><div class="card"><p class="sub" style="margin:0 0 6px">Se guardan solas una vez al día y antes de reemplazar o borrar datos. Si algo sale mal, restaura una desde aquí.</p>
    ${list.map(b => `<div class="mvr" style="background:var(--low);margin-top:8px"><div style="flex:1;min-width:0"><b>${esc(b.reason)}</b><div class="sub">${when(b.at)}</div><div class="sub">${describeState(b.state)}</div></div><button class="soft" data-act="restore" data-id="${b.id}">Restaurar</button></div>`).join('') || '<p class="sub">Aún no hay copias; se crearán solas.</p>'}
    <p class="sub" style="margin:12px 0 0">Última copia exportada a un archivo: ${days === null ? 'nunca' : days === 0 ? 'hoy' : 'hace ' + days + ' días'}.${days === null || days > 14 ? ' Conviene exportar una de vez en cuando.' : ''}</p></div>`;
}
function quickSection() {
  if (!SyncConfig.get()) return '';
  return `<div class="sec">${ic('bolt')}Gasto rápido (Atajos)</div><div class="card"><p class="sub" style="margin:0 0 6px">Registra gastos desde el Centro de control sin abrir Alcanza. Copia estos datos para armar el atajo en la app Atajos del iPhone.</p>
    <button class="li" data-act="copy" data-k="url"><span class="ico">${ic('link')}</span><div><b>Copiar URL del script</b></div></button>
    <button class="li" data-act="copy" data-k="token"><span class="ico">${ic('key')}</span><div><b>Copiar clave</b></div></button>
    <button class="li" data-act="copy" data-k="cats"><span class="ico">${ic('category')}</span><div><b>Copiar categorías</b><small>Una por línea</small></div></button></div>`;
}
function syncSection() {
  const c = SyncConfig.get(), hora = c && c.lastSync ? new Date(c.lastSync).toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' }) : '';
  return `<div class="sec">${ic('cloud_sync')}Sincronización <em>${c ? 'Conectado' : 'Sin conectar'}</em></div><form class="card" data-form="sync">
    <div class="note">${ic('cloud')}Guarda tus datos en tu propia hoja de Google para ver lo mismo en el PC y en el celular.</div>
    <div class="lbl">URL de la aplicación web</div><div class="field sm"><input name="url" value="${esc(c ? c.url : '')}" placeholder="https://script.google.com/macros/s/…/exec" required aria-label="URL" autocapitalize="off" autocomplete="off" autocorrect="off" spellcheck="false"></div>
    <div class="lbl">Clave <span class="sub">(idéntica a la de Code.gs, con mayúsculas)</span></div><div class="field sm"><input name="token" type="text" value="${esc(c ? c.token : '')}" required aria-label="Clave" autocapitalize="off" autocomplete="off" autocorrect="off" spellcheck="false"></div>
    ${c ? `<p class="sub" style="margin:0 0 12px">${c.lastError ? '⚠️ ' + esc(c.lastError) : hora ? 'Última sincronización: ' + hora : 'Sincronizando…'}</p>` : ''}
    <button class="big-btn">${ic('sync')}${c ? 'Guardar y sincronizar' : 'Conectar y sincronizar'}</button>
    ${c ? `<button type="button" class="li danger" data-act="syncoff"><span class="ico">${ic('cloud_off')}</span><div><b>Desconectar</b><small style="color:var(--err)">Tus datos locales se conservan</small></div></button>` : ''}</form>`;
}
let pendingConn = null;
async function connect(url, token) {
  if (!/^https:\/\/script\.google\.com\/.+\/exec$/.test(url)) return toast('La URL debe terminar en /exec');
  const cfg = { url, token }; toast('Conectando…');
  try {
    const r = await GoogleSheetsService.pull(cfg);
    if (hasData(r) && hasData(S)) { pendingConn = { cfg, remote: r }; return openChoose(); }   // hay datos en los dos lados: elige el usuario
    SyncConfig.set(cfg); if (hasData(r)) S = { ...DEFAULT_STATE(), ...r };
    ensureMonths(S); await done('Sincronización conectada'); pullInbox();
  } catch (e) { toast('No se pudo conectar: ' + e.message); render(); }
}
async function pullInbox() { // gastos rápidos que llegaron desde el atajo del iPhone
  if (!SyncConfig.get() || pullInbox.busy || !S) return; pullInbox.busy = true;
  try {
    const items = await GoogleSheetsService.call('inbox'); if (!items || !items.length) return;
    let n = 0;
    items.forEach(q => { if (S.transactions.some(t => t.qid === q.id)) return;   // ya aplicado antes
      const c = S.categories.find(x => x.name.toLowerCase() === String(q.cat || '').toLowerCase()) || S.categories.find(x => x.name === 'Otros') || S.categories[0];
      S.transactions.push({ id: uid(), qid: q.id, type: 'expense', amount: q.amount, cat: c ? c.id : 'otros', date: q.date, note: q.note || '' }); S.balance -= q.amount; n++; });
    if (n) { await save(); render(); toast(`${n} gasto${n > 1 ? 's' : ''} rápido${n > 1 ? 's' : ''} agregado${n > 1 ? 's' : ''}`); }
    await GoogleSheetsService.call('ack', items.map(q => q.id));
  } catch (e) { console.warn('Bandeja:', e); } finally { pullInbox.busy = false; }
}
function openChoose() {
  const { remote } = pendingConn, when = t => t ? new Date(t).toLocaleString('es-CO', { dateStyle: 'medium', timeStyle: 'short' }) : 'sin fecha';
  const hojaNueva = (remote.updatedAt || 0) > (S.updatedAt || 0), tag = '<span class="badge" style="margin-left:6px">Más reciente</span>';
  $('#sheet').innerHTML = `<div class="panel" role="dialog" aria-label="Elegir datos"><div class="top" style="margin-bottom:6px"><h2>¿Qué datos conservas?</h2><button class="soft" data-act="cancelconn" aria-label="Cancelar">${ic('close')}</button></div>
    <p class="sub" style="margin:0 0 12px">Hay datos distintos en los dos lugares. Elige cuáles usar; los otros se guardan como copia en Ajustes por si te arrepientes.</p>
    <div class="card"><b>${ic('smartphone')} Este dispositivo</b>${hojaNueva ? '' : tag}<div class="sub">${describeState(S)}</div><div class="sub">Última modificación: ${when(S.updatedAt)}</div>
      <button class="big-btn dark" style="margin-top:10px" data-act="usephone">Usar los de este dispositivo</button></div>
    <div class="card"><b>${ic('cloud')} Hoja de Google</b>${hojaNueva ? tag : ''}<div class="sub">${describeState(remote)}</div><div class="sub">Última modificación: ${when(remote.updatedAt)}</div>
      <button class="big-btn" style="margin-top:10px" data-act="usehoja">Usar los de la hoja</button></div>
    <button class="soft" style="width:100%" data-act="cancelconn">Cancelar, no cambiar nada</button></div>`;
  $('#sheet').classList.add('open');
}
function render() {
  const wide = matchMedia('(min-width:1100px)').matches; if (wide && tab === 'libreta') tab = 'pagos';
  const t = TABS.find(x => x[0] === tab);
  $('#sect').textContent = t[1];
  $('#tabs').innerHTML = TABS.filter(x => !(wide && x[0] === 'libreta')).map(x => `<button data-go="${x[0]}" class="${x[0] === tab ? 'on' : ''}">${ic(x[2])}${x[1]}</button>`).join('');
  $('#fab').style.display = (tab === 'pagos' && pv === 'pend') || tab === 'gastos' ? 'flex' : 'none';
  $('#libreta').innerHTML = wide ? '<h2>Libreta</h2>' + libretaHTML() : '';
  $('#view').innerHTML = VIEWS[tab]();
}
function openAdd(mode, fijo) {
  const pago = mode === 'pago', inc = mode === 'ingreso';
  if (!pago) qa = { type: inc ? 'income' : 'expense', expr: '', cat: (S.categories[0] || {}).id || 'otros' };
  const seg = fijo ? '' : `<div class="seg2" style="margin:0 0 12px">${[['gasto', 'Gasto'], ['ingreso', 'Ingreso'], ['pago', 'Por vencer']].map(([m, t]) => `<button type="button" class="${m === mode ? 'on' : ''}" data-act="addm" data-m="${m}">${t}</button>`).join('')}</div>`;
  const body = pago ? `<p class="sub" style="margin:0 0 10px">${fijo ? 'Se creará solo cada mes.' : 'Para algo que aún no pagas y vence en una fecha.'}</p>
    <form data-form="newpay"><label>Nombre<input name="name" required maxlength="40" autofocus></label><label>Monto<input name="amount" type="number" min="1" step="any" inputmode="decimal" required></label>
    <label>${fijo ? 'Primer vencimiento' : 'Fecha de vencimiento'}<input name="due" type="date" value="${iso(today())}" required></label>
    ${fijo ? '<input type="hidden" name="repeat" value="on">' : '<label class="opt"><input type="checkbox" name="repeat"><span>Se repite cada mes<small>Pago fijo: aparece solo cada mes</small></span></label>'}
    <label id="instbox" ${fijo ? '' : 'hidden'}>Número de cuotas <span class="sub">(opcional; vacío = sin fin)</span><input name="inst" type="number" min="2" max="120" inputmode="numeric" placeholder="Ej: 12"></label>
    <button class="big-btn">${ic('check')}Guardar</button></form>`
  : `<div class="qd" id="qdisp">0</div><div class="qs" id="qres"></div>
    ${inc ? '' : `<div class="cg" style="margin-top:10px">${S.categories.map(c => `<button type="button" class="qc ${c.id === qa.cat ? 'on' : ''}" data-act="qcat" data-id="${c.id}"><span class="ci" style="background:${c.color}">${ic(c.icon)}</span>${esc(c.name)}</button>`).join('')}</div>`}
    <div class="kp">${['7','8','9','/','4','5','6','*','1','2','3','-','.','0','bk','+'].map(k => `<button type="button" class="${'+-*/'.includes(k) ? 'op' : ''}" data-act="key" data-k="${k}" aria-label="${k === 'bk' ? 'Borrar' : k}">${k === 'bk' ? ic('backspace') : k === '/' ? '÷' : k === '*' ? '×' : k === '-' ? '−' : k === '.' ? ',' : k}</button>`).join('')}</div>
    <div style="display:flex;gap:10px"><input id="qnote" placeholder="Nota (opcional)" maxlength="40" style="flex:1"><input id="qdate" type="date" value="${iso(today())}" style="width:auto"></div>
    <button class="big-btn" style="margin-top:12px" data-act="qsave">${ic('check')}Guardar</button>`;
  $('#sheet').innerHTML = `<div class="panel" role="dialog" aria-label="Registrar"><div class="top" style="margin-bottom:10px"><h2>${fijo ? 'Añadir pago fijo' : 'Registrar'}</h2><button class="soft" data-act="close" aria-label="Cerrar">${ic('close')}</button></div>${seg}${body}</div>`;
  $('#sheet').classList.add('open'); if (!pago) updQA();
}
function openEdit(kind, id) {
  let title, body;
  if (kind === 'tx') { const x = S.transactions.find(t => t.id === id), inc = x.type === 'income'; title = inc ? 'Editar ingreso' : 'Editar gasto';
    body = `<form data-form="edittx" data-id="${id}"><label>Monto<input name="amount" type="number" min="1" step="any" inputmode="decimal" value="${x.amount}" required></label>
      ${inc ? '' : `<label>Categoría<select name="cat">${S.categories.map(c => `<option value="${c.id}" ${c.id === x.cat ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label>`}
      <label>Fecha<input name="date" type="date" value="${x.date}" required></label><label>Nota<input name="note" maxlength="40" value="${esc(x.note || '')}"></label>
      <button class="big-btn">${ic('check')}Guardar cambios</button>
      <button type="button" class="li danger" data-act="deltx" data-id="${id}"><span class="ico">${ic('delete')}</span><div><b>Eliminar</b><small style="color:var(--err)">El saldo se ajustará</small></div></button></form>`;
  } else if (kind === 'pay') { const p = byId(id); title = 'Editar pago';
    body = `<p class="sub" style="margin:0 0 10px">${p.templateId ? 'Solo cambia este pago. Para cambiar todos los meses, usa Fijos → Editar.' : 'Cambia los datos de este pago.'}</p>
      <form data-form="editpay" data-id="${id}"><label>Nombre<input name="name" required maxlength="40" value="${esc(p.name)}"></label><label>Monto<input name="amount" type="number" min="1" step="any" inputmode="decimal" value="${p.amount}" required></label>
      <label>Fecha de vencimiento<input name="due" type="date" value="${p.due}" required></label><button class="big-btn">${ic('check')}Guardar cambios</button></form>`;
  } else { const x = tpl(id); title = 'Editar pago fijo';
    body = `<p class="sub" style="margin:0 0 10px">Los pagos pendientes de este fijo se actualizan; los ya pagados no cambian.</p>
      <form data-form="edittpl" data-id="${id}"><label>Nombre<input name="name" required maxlength="40" value="${esc(x.name)}"></label><label>Monto mensual<input name="amount" type="number" min="1" step="any" inputmode="decimal" value="${x.amount}" required></label>
      <label>Día del mes<input name="day" type="number" min="1" max="31" inputmode="numeric" value="${x.day}" required></label><button class="big-btn">${ic('check')}Guardar cambios</button></form>`; }
  $('#sheet').innerHTML = `<div class="panel" role="dialog" aria-label="${title}"><div class="top" style="margin-bottom:10px"><h2>${title}</h2><button class="soft" data-act="close" aria-label="Cerrar">${ic('close')}</button></div>${body}</div>`;
  $('#sheet').classList.add('open');
}
function updQA() { const e = qa.expr, v = evalExpr(e);
  $('#qdisp').textContent = e.replace(/\*/g, '×').replace(/\//g, '÷').replace(/-/g, '−') || '0'; $('#qres').textContent = e && isFinite(v) ? '= ' + money(v) : ''; }
function openGoalSheet() { const dec = `${today().getFullYear()}-12-31`, tomorrow = iso(add(today(), 1));
  $('#sheet').innerHTML = `<div class="panel" role="dialog" aria-label="Nueva meta"><div class="top" style="margin-bottom:12px"><h2>Nueva meta</h2><button class="soft" data-act="close" aria-label="Cerrar">${ic('close')}</button></div>
    <form data-form="newgoal"><label>Nombre<input name="name" required maxlength="40" placeholder="Ahorro diciembre"></label><label>Monto que quieres lograr<input name="target" type="number" min="1" step="any" inputmode="decimal" required placeholder="2000000"></label>
    <label>Fecha límite<input name="deadline" type="date" value="${dec >= tomorrow ? dec : iso(add(today(), 90))}" min="${tomorrow}" required></label>
    <label>Ya llevo ahorrado (opcional; no se descuenta del saldo)<input name="start" type="number" min="0" step="any" inputmode="decimal" placeholder="0"></label><button class="big-btn">${ic('flag')}Crear meta</button></form></div>`;
  $('#sheet').classList.add('open'); }
function openContrib(id, mode) { const g = S.goals.find(x => x.id === id), i = goalInfo(g), inn = mode === 'in', def = inn ? Math.max(0, Math.min(Math.ceil(i.quota), Math.floor(S.balance))) : '';
  $('#sheet').innerHTML = `<div class="panel" role="dialog" aria-label="${inn ? 'Apartar' : 'Retirar'}"><div class="top" style="margin-bottom:6px"><h2>${inn ? 'Apartar a' : 'Retirar de'} ${esc(g.name)}</h2><button class="soft" data-act="close" aria-label="Cerrar">${ic('close')}</button></div>
    <p class="sub">${inn ? `Saldo disponible: ${money(S.balance)}. Cuota sugerida: ${money(i.quota)}.` : `En la meta: ${money(i.saved)}. Al retirar, vuelve a tu saldo.`}</p>
    <form data-form="contrib" data-gid="${id}" data-mode="${mode}"><label>Monto<input name="amount" type="number" min="1" step="any" inputmode="decimal" value="${def || ''}" required autofocus></label><button class="big-btn">${ic('check')}${inn ? 'Apartar' : 'Retirar'}</button></form></div>`;
  $('#sheet').classList.add('open'); }
const closeSheet = () => $('#sheet').classList.remove('open');
const byId = id => S.payments.find(p => p.id === id), tpl = id => S.templates.find(x => x.id === id);
const done = async msg => { await save(); if (msg) toast(msg); render(); };
const actions = {
  pay: d => { const p = byId(d.id); p.status = 'paid'; p.paidAt = iso(today()); S.balance -= p.amount; done('Pago registrado'); },
  undo: d => { const p = byId(d.id); p.status = 'pending'; p.paidAt = null; S.balance += p.amount; done('Pago deshecho'); },
  delpay: d => { if (confirm('¿Eliminar este pago?')) { S.payments = S.payments.filter(p => p.id !== d.id); done(); } },
  income: () => { const c = claimable(S);
    if (c) { S.balance += c.amount; S.transactions.push({ id: uid(), type: 'income', amount: c.amount, cat: 'ingreso', date: iso(today()), note: `Pago semana (${c.days} ${c.days === 1 ? 'día' : 'días'})` }); S.income.lastPaid = iso(c.end); done('Pago sumado al saldo'); return; }
    if (isDaily(S)) return toast('Aún no hay días marcados para cobrar');
    S.balance += S.income.amount; S.transactions.push({ id: uid(), type: 'income', amount: S.income.amount, cat: 'ingreso', date: iso(today()), note: 'Ingreso semanal' }); done('Ingreso sumado al saldo'); },
  work: d => { if (S.worked[d.d]) delete S.worked[d.d]; else S.worked[d.d] = true; done(); },
  incmode: d => { S.income.mode = d.m; done(); },
  close: closeSheet, hidesim: () => { sim = null; render(); },
  wd: d => { // conserva lo que estaba escrito en el formulario antes de redibujarlo
    const q = n => document.querySelector(`[data-form=income] [name=${n}]`);
    if (isDaily(S)) { if (q('daily')) S.income.daily = parseFloat(q('daily').value) || 0; if (q('usual')) S.income.usual = Math.min(7, Math.max(1, parseInt(q('usual').value) || 6)); }
    else if (q('amount')) S.income.amount = parseFloat(q('amount').value) || 0;
    S.income.weekday = +d.i; done(); },
  tedit: d => openEdit('tpl', d.id), editpay: d => openEdit('pay', d.id), edittx: d => openEdit('tx', d.id),
  ttoggle: d => { const x = tpl(d.id); x.active = !x.active; if (x.active) ensureMonths(S); done(); },
  tdel: d => { const x = tpl(d.id); if (!confirm(`¿Eliminar "${x.name}" y sus pagos pendientes? Los ya pagados se conservan.`)) return; S.templates = S.templates.filter(t => t !== x); S.payments = S.payments.filter(p => !(p.templateId === x.id && p.status === 'pending')); done(); },
  export: () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(S, null, 2)], { type: 'application/json' })); a.download = 'alcanza-' + iso(today()) + '.json'; a.click(); try { localStorage.setItem('alcanza-export', String(Date.now())); } catch {} render(); },
  add: () => openAdd(tab === 'gastos' ? 'gasto' : 'pago'), addm: d => openAdd(d.m), addf: () => openAdd('pago', true), pvset: d => { pv = d.v; render(); },
  qcat: d => { qa.cat = d.id; document.querySelectorAll('.qc').forEach(b => b.classList.toggle('on', b.dataset.id === d.id)); },
  key: d => { let e = qa.expr; const k = d.k;
    if (k === 'bk') e = e.slice(0, -1);
    else if ('+-*/'.includes(k)) { if (!e) return; e = /[+\-*/]$/.test(e) ? e.slice(0, -1) + k : e + k; }
    else if (k === '.') { const l = e.split(/[+\-*/]/).pop(); if (l.includes('.')) return; e += l ? '.' : '0.'; }
    else e += k;
    qa.expr = e.slice(0, 40); updQA(); },
  qsave: () => { const v = evalExpr(qa.expr); if (!(v > 0)) return toast('Ingresa un monto');
    const amount = Math.round(v * 100) / 100, inc = qa.type === 'income';
    S.transactions.push({ id: uid(), type: qa.type, amount, cat: inc ? 'ingreso' : qa.cat, date: $('#qdate').value || iso(today()), note: $('#qnote').value.trim() });
    S.balance += inc ? amount : -amount; closeSheet(); done(inc ? 'Ingreso registrado' : 'Gasto registrado'); },
  deltx: d => { const x = S.transactions.find(t => t.id === d.id); if (!confirm('¿Eliminar este movimiento? El saldo se ajustará.')) return;
    S.balance += x.type === 'income' ? -x.amount : x.amount; S.transactions = S.transactions.filter(t => t !== x); closeSheet(); done(); },
  gcatset: d => { gcat = gcat === d.c ? null : d.c; render(); },
  gper: d => { gp = d.p; goff = 0; render(); }, gnav: d => { goff = Math.min(0, goff + +d.n); render(); },
  catren: d => { const c = S.categories.find(x => x.id === d.id), n = prompt('Nuevo nombre', c.name); if (n && n.trim()) { c.name = n.trim(); done(); } },
  catdel: d => { const c = S.categories.find(x => x.id === d.id); if (confirm(`¿Eliminar la categoría "${c.name}"? Sus movimientos pasarán a "Otros".`)) { S.categories = S.categories.filter(x => x !== c); done(); } },
  rowtog: d => { openRow = openRow === d.id ? null : d.id; render(); },
  coltog: d => { collapsed[d.k] = !isCol(d.k, +d.n); render(); },
  gnew: () => openGoalSheet(), gap: d => openContrib(d.id, 'in'), gret: d => openContrib(d.id, 'out'),
  gdel: d => { const g = S.goals.find(x => x.id === d.id), net = goalNet(g);
    if (!confirm(`¿Eliminar la meta "${g.name}"?` + (net > 0 ? ` Los ${money(net)} que apartaste volverán a tu saldo.` : ''))) return;
    if (net > 0) S.balance += net; S.goals = S.goals.filter(x => x !== g); done('Meta eliminada'); },
  ndone: d => { const n = S.notes.find(x => x.id === d.id); n.done = true;
    if (n.amount > 0 && n.kind === 'me' && confirm(`¿Sumar ${money(n.amount)} a tu saldo?`)) { S.balance += n.amount; S.transactions.push({ id: uid(), type: 'income', amount: n.amount, cat: 'ingreso', date: iso(today()), note: 'Cobro: ' + n.who }); }
    else if (n.amount > 0 && n.kind === 'yo' && confirm(`¿Descontar ${money(n.amount)} de tu saldo?`)) { S.balance -= n.amount; S.transactions.push({ id: uid(), type: 'expense', amount: n.amount, cat: (S.categories.find(c => c.name === 'Otros') || S.categories[0] || {}).id || 'otros', date: iso(today()), note: 'Pago: ' + n.who }); }
    done('Listo'); },
  ndel: d => { if (confirm('¿Eliminar esta anotación?')) { S.notes = S.notes.filter(x => x.id !== d.id); done(); } },
  remtest: async () => { try { toast('Creando aviso de prueba…'); toast(await GoogleSheetsService.test(Intl.DateTimeFormat().resolvedOptions().timeZone), 7000); } catch (e) { toast('No se pudo: ' + e.message, 6000); } },
  usehoja: () => { const { cfg, remote } = pendingConn; BackupService.add(S, 'Datos de este dispositivo antes de usar los de la hoja'); S = { ...DEFAULT_STATE(), ...remote };
    SyncConfig.set(cfg); pendingConn = null; ensureMonths(S); closeSheet(); done('Datos de la hoja cargados'); pullInbox(); },
  usephone: () => { const { cfg, remote } = pendingConn; BackupService.add(remote, 'Datos de la hoja antes de reemplazarlos');
    SyncConfig.set(cfg); pendingConn = null; ensureMonths(S); closeSheet(); done('La hoja se actualizó con los datos de este dispositivo'); pullInbox(); },
  cancelconn: () => { pendingConn = null; closeSheet(); toast('Conexión cancelada. No se cambió nada.'); },
  restore: d => { const b = BackupService.list().find(x => x.id === d.id);
    if (!b || !confirm(`¿Restaurar la copia del ${new Date(b.at).toLocaleString('es-CO')}? Tus datos actuales se guardarán como copia antes de reemplazarlos.`)) return;
    BackupService.add(S, 'Antes de restaurar una copia'); S = { ...DEFAULT_STATE(), ...JSON.parse(JSON.stringify(b.state)) }; ensureMonths(S); done('Copia restaurada'); },
  copy: async d => { const c = SyncConfig.get(), txt = d.k === 'url' ? c.url : d.k === 'token' ? c.token : S.categories.map(x => x.name).join('\n');
    try { await navigator.clipboard.writeText(txt); toast('Copiado'); } catch { toast('No se pudo copiar'); } },
  syncoff: () => { SyncConfig.clear(); render(); toast('Desconectado'); },
  reset: () => { if (confirm('Se borrará todo' + (SyncConfig.get() ? ', también en tu hoja de Google' : '') + '. ¿Continuar?')) { BackupService.add(S, 'Antes de borrar todos los datos'); S = DEFAULT_STATE(); done('Datos borrados (queda una copia en Ajustes)'); } }
};
document.addEventListener('click', e => {
  const g = e.target.closest('[data-go]'); if (g) { location.hash = g.dataset.go; return; }
  const b = e.target.closest('[data-act]'); if (b) actions[b.dataset.act](b.dataset); else if (e.target.id === 'sheet') closeSheet();
});
document.addEventListener('change', async e => { if (e.target.id !== 'imp') return;
  try { const imp = JSON.parse(await e.target.files[0].text()); BackupService.add(S, 'Antes de importar un archivo'); S = { ...DEFAULT_STATE(), ...imp }; ensureMonths(S); done('Copia importada'); } catch { toast('Archivo no válido'); } });
document.addEventListener('submit', e => {
  e.preventDefault(); const v = Object.fromEntries(new FormData(e.target)), k = e.target.dataset.form;
  if (k === 'newpay') { const amount = parseFloat(v.amount), d = parse(v.due), name = v.name.trim(); closeSheet();
    if (v.repeat) { S.templates.push({ id: uid(), name, amount, day: d.getDate(), startMonth: ym(d), active: true, installments: parseInt(v.inst) > 0 ? parseInt(v.inst) : 0 }); ensureMonths(S); }
    else S.payments.push({ id: uid(), templateId: null, name, amount, month: ym(d), due: v.due, status: 'pending', paidAt: null });
    done('Pago agregado'); }
  else if (k === 'income') { if (isDaily(S)) { S.income.daily = parseFloat(v.daily) || 0; S.income.usual = Math.min(7, Math.max(1, parseInt(v.usual) || 6)); } else S.income.amount = parseFloat(v.amount) || 0; done('Ingreso guardado'); }
  else if (k === 'newcat') { S.categories.push({ id: 'c' + uid(), name: v.name.trim(), icon: v.icon, color: v.color }); done('Categoría agregada'); }
  else if (k === 'newgoal') { S.goals.push({ id: uid(), name: v.name.trim(), target: parseFloat(v.target), deadline: v.deadline, start: iso(today()), startSaved: parseFloat(v.start) || 0, contribs: [] }); closeSheet(); done('Meta creada'); }
  else if (k === 'contrib') { const g = S.goals.find(x => x.id === e.target.dataset.gid), inn = e.target.dataset.mode === 'in', a = parseFloat(v.amount); if (!(a > 0)) return;
    if (inn && a > S.balance) return toast('No tienes saldo suficiente'); if (!inn && a > goalSaved(g)) return toast('La meta no tiene tanto dinero');
    g.contribs.push({ id: uid(), type: inn ? 'in' : 'out', amount: a, date: iso(today()) }); S.balance += inn ? -a : a; closeSheet();
    done(inn && goalSaved(g) >= g.target ? '🎉 ¡Meta lograda!' : inn ? 'Dinero apartado' : 'Dinero retirado'); }
  else if (k === 'note') { S.notes.push({ id: uid(), kind: v.kind, who: v.who.trim(), amount: parseFloat(v.amount) || 0, note: (v.note || '').trim(), date: iso(today()), done: false }); done('Anotado'); }
  else if (k === 'edittx') { const x = S.transactions.find(t => t.id === e.target.dataset.id), n = parseFloat(v.amount); if (!(n > 0)) return toast('Monto no válido');
    S.balance += x.type === 'income' ? n - x.amount : x.amount - n; x.amount = n; x.date = v.date; x.note = (v.note || '').trim(); if (x.type === 'expense') x.cat = v.cat; closeSheet(); done('Movimiento actualizado'); }
  else if (k === 'editpay') { const p = byId(e.target.dataset.id); p.name = v.name.trim(); p.amount = parseFloat(v.amount); p.due = v.due; if (!p.templateId) p.month = v.due.slice(0, 7); closeSheet(); done('Pago actualizado'); }
  else if (k === 'edittpl') { const x = tpl(e.target.dataset.id), n = parseFloat(v.amount), day = Math.min(31, Math.max(1, parseInt(v.day) || x.day));
    x.name = v.name.trim(); x.amount = n; x.day = day;
    S.payments.filter(p => p.templateId === x.id && p.status === 'pending').forEach(p => { const [yy, mm] = p.month.split('-').map(Number); p.name = x.name; p.amount = n; p.due = iso(clampDay(yy, mm - 1, day)); });
    closeSheet(); done('Pago fijo actualizado'); }
  else if (k === 'rem') { S.reminders = { ...S.reminders, on: v.on === 'on', time: v.time, before: v.before === 'on', same: v.same === 'on' }; done('Recordatorios guardados'); }
  else if (k === 'sync') connect(v.url.trim(), v.token.trim());
  else if (k === 'balance') { S.balance = parseFloat(v.b) || 0; done('Saldo actualizado'); }
  else if (k === 'sim') { sim = { amount: parseFloat(v.amount), date: v.date < iso(today()) ? iso(today()) : v.date }; render(); }
});
document.addEventListener('change', e => { if (e.target.name === 'repeat' && e.target.type === 'checkbox') { const b = $('#instbox'); if (b) b.hidden = !e.target.checked; } });
window.addEventListener('hashchange', () => { const h = location.hash.slice(1); if (h === 'fijos') { pv = 'fijos'; tab = 'pagos'; } else tab = TABS.some(t => t[0] === h) ? h : 'pagos'; scrollTo(0, 0); render(); });
matchMedia('(min-width:1100px)').addEventListener('change', () => { if (S) render(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeSheet(); });
document.addEventListener('visibilitychange', async () => { if (document.hidden || !S) return;
  const r = await DataService.pullIfNewer(S); if (r) S = r;
  const n = S.payments.length; ensureMonths(S); if (S.payments.length !== n) await save(); render(); pullInbox(); });
window.onerror = (m, u, l) => { $('#view').innerHTML = `<p style="color:#ba1a1a">Error: ${m} (línea ${l})</p>`; };
(async () => { S = await DataService.load(); BackupService.daily(S); pullInbox(); setInterval(() => { if (!document.hidden) pullInbox(); }, 30000); const n0 = S.payments.length; ensureMonths(S); if (S.payments.length !== n0) await save();
  DataService.onStatus = () => { if (tab === 'ajustes' && !document.activeElement.matches('input')) render(); }; window.dispatchEvent(new Event('hashchange')); })();
