// Pedidos (órdenes de trabajo) y tablero de diseño/producción. Datos en localStorage (prototipo).
const LS_PED = 'imagenunik.pedidos.v1', LS_PF = 'imagenunik.pfolio.v1', LS_USR = 'imagenunik.usuario.v1';
const estadoDe = id => ESTADOS.find(e => e.id === id);
const addDias = (iso, n) => { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
const fechaCorta = iso => iso ? new Date(iso + 'T12:00:00').toLocaleDateString('es-MX', { day: 'numeric', month: 'short' }) : '—';
let USUARIO = localStorage.getItem(LS_USR); if (!USUARIOS.includes(USUARIO)) USUARIO = USUARIOS[0];
const FILTRO = { q: '', estado: '' }, TB = { vista: 'todo', equipo: '' };

function nuevoFolioPed() {
  const n = (+localStorage.getItem(LS_PF) || 0) + 1; localStorage.setItem(LS_PF, n); return 'PED-' + String(n).padStart(4, '0');
}
function semilla() {
  const mk = (cliente, tel, lineas, estado, prioridad, dias, asignado, equipo, archivo) => ({
    folio: nuevoFolioPed(), cotFolio: '—', fecha: hoy(), cliente, empresa: '', telefono: tel, conIva: false, notas: '',
    lineas, estado, prioridad, compromiso: addDias(hoy(), dias), asignado, equipo,
    archivo: { nombre: archivo, enviadoA: 'Cliente (WhatsApp)', fecha: hoy() },
    bitacora: [{ ts: new Date().toISOString(), usuario: 'Sistema', texto: 'Pedido de ejemplo (demo)' }] });
  const L = (id, o) => Object.assign(nuevaLinea(id), o);
  return [
    mk('Taquería El Güero', '8991112233', [L('lona', { ancho: 3, alto: 1, acabados: ['bastilla', 'ojillos'] })], 'produccion', 'urgente', -1, 'Producción', 'Impresora', 'fachada-guero.pdf'),
    mk('Dra. Martínez', '8992223344', [L('microperforado', { ancho: 1.2, alto: 2, acabados: ['laminado', 'instalacion'] })], 'aprobacion', 'normal', 3, 'Diseño 1', '', 'consultorio.ai'),
    mk('Gimnasio Fit Reynosa', '8993334455', [L('letras-3d', { cant: 12, nota: 'FIT REYNOSA, Montserrat Bold, 25 cm', acabados: ['instalacion', 'adhesivo'] })], 'diseno', 'normal', 5, 'Diseño 2', '', 'logo-fit.png'),
    mk('Escuela Benito Juárez', '8994445566', [L('dtf', { largo: 3, nota: 'Logo escuela, 40 playeras tallas S-XL' })], 'confirmado', 'urgente', 2, '', 'DTF', 'logo-escuela.png'),
    mk('Inmobiliaria Sol', '8995556677', [L('volantes', { cant: 2 }), L('tarjetas', { cant: 1 })], 'terminado', 'normal', 0, 'Producción', 'Mesa de acabados', 'volante-sol.pdf'),
    mk('Refaccionaria Pérez', '8996667788', [L('vinil-corte', { largo: 4, acabados: ['transfer', 'instalacion'] })], 'entregado', 'normal', -4, 'Producción', 'Plotter de corte', 'rotulo.cdr')
  ];
}
function cargarPedidos() {
  try { const p = JSON.parse(localStorage.getItem(LS_PED)); if (Array.isArray(p)) return p; } catch (e) {}
  const s = semilla(); localStorage.setItem(LS_PED, JSON.stringify(s)); return s;
}
let PEDIDOS = cargarPedidos();
const guardarPed = () => localStorage.setItem(LS_PED, JSON.stringify(PEDIDOS));
const log = (p, texto) => p.bitacora.unshift({ ts: new Date().toISOString(), usuario: USUARIO, texto });
const atrasado = p => p.compromiso < hoy() && !['terminado', 'entregado'].includes(p.estado);
const ordenar = (a, b) => (b.prioridad === 'urgente') - (a.prioridad === 'urgente') || a.compromiso.localeCompare(b.compromiso);
const totalPed = p => calcCotizacion({ lineas: p.lineas, conIva: p.conIva }).total;
function resumen(p) {
  const t = p.lineas.map(l => getProducto(l.prodId).nombre);
  return t.slice(0, 2).join(', ') + (t.length > 2 ? ` +${t.length - 2}` : '');
}

/* ---- ficha técnica obligatoria ---- */
function faltantes(p) {
  const f = [];
  if (!p.cliente.trim()) f.push('Nombre del cliente (en la cotización)');
  if ((p.telefono || '').replace(/\D/g, '').length < 10) f.push('WhatsApp del cliente, 10 dígitos (en la cotización)');
  if (!p.lineas.length) f.push('Al menos una partida');
  p.lineas.forEach(l => {
    const pr = getProducto(l.prodId);
    if (medidaLinea(l) <= 0) f.push(`Medidas o cantidad de "${pr.nombre}"`);
    if (NOTA_OBLIGATORIA[l.prodId] && !l.nota.trim()) f.push(`Nota de "${pr.nombre}": ${NOTA_OBLIGATORIA[l.prodId]}`);
  });
  if (!p.compromiso) f.push('Fecha compromiso de entrega');
  const disenoNuestro = p.lineas.length && p.lineas.every(l => l.acabados.includes('diseno'));
  if (!disenoNuestro) {
    if (!p.archivo.nombre.trim()) f.push('Nombre del archivo de diseño (o agrega el acabado "Diseño" si lo hacemos nosotros)');
    if (!p.archivo.enviadoA.trim()) f.push('A quién se envió el archivo');
  }
  return f;
}

/* ---- diálogo ---- */
const dlg = () => document.querySelector('#dlg');
function abrirDlg(html) { dlg().innerHTML = html; if (!dlg().open) dlg().showModal(); dlg().querySelectorAll('[data-cerrar]').forEach(b => b.onclick = () => dlg().close()); }
function refrescarVistas() {
  if (!$('#vista-pedidos').hidden) renderPedidos();
  if (!$('#vista-tablero').hidden) renderTablero();
}
const optsSel = (arr, sel, vacio) => (vacio !== undefined ? `<option value="">${vacio}</option>` : '') + arr.map(x => { const v = x.id || x, n = x.nombre || x; return `<option value="${esc(v)}" ${v === sel ? 'selected' : ''}>${esc(n)}</option>`; }).join('');

/* ---- convertir cotización en pedido ---- */
let DRAFT = null;
function abrirConversion() {
  if (Q.pedido) { const p = PEDIDOS.find(x => x.folio === Q.pedido); if (p) return abrirPedido(p.folio); }
  DRAFT = { folio: '', cotFolio: Q.folio, fecha: hoy(), cliente: Q.cliente, empresa: Q.empresa, telefono: Q.telefono, conIva: Q.conIva,
    notas: Q.notas, lineas: JSON.parse(JSON.stringify(Q.lineas)), estado: 'confirmado', prioridad: 'normal', compromiso: addDias(hoy(), 3),
    asignado: '', equipo: '', archivo: { nombre: '', enviadoA: '', fecha: hoy() }, bitacora: [] };
  const d = DRAFT;
  abrirDlg(`<div class="dlg-head"><h3>Convertir ${esc(Q.folio)} en pedido</h3><button class="btn sec peq" data-cerrar>✕</button></div>
    <p class="small">${esc(d.cliente) || 'Sin cliente'} · ${d.lineas.length} partida(s) · ${fmt(totalPed(d))}. La ficha debe estar completa para pasar a diseño/producción.</p>
    <div class="fila">
      <div><label>Fecha compromiso<input type="date" data-d="compromiso" value="${d.compromiso}"></label></div>
      <div><label>Prioridad<select data-d="prioridad">${optsSel(['normal', 'urgente'], 'normal')}</select></label></div></div>
    <div class="fila" style="margin-top:8px">
      <div><label>Archivo de diseño (nombre)<input data-a="nombre" placeholder="ej. fachada.pdf"></label></div>
      <div><label>Enviado a<input data-a="enviadoA" placeholder="ej. Diseño 1 por WhatsApp"></label></div>
      <div><label>Fecha de envío<input type="date" data-a="fecha" value="${d.archivo.fecha}"></label></div></div>
    <div id="falt" class="falt"></div>
    <div class="acciones" style="margin-top:12px"><button class="btn mag" id="crear">Crear pedido</button><button class="btn sec" data-cerrar>Cancelar</button></div>`);
  const pintar = () => { const f = faltantes(DRAFT);
    $('#falt').innerHTML = f.length ? '<b>Falta para completar la ficha:</b><ul>' + f.map(x => `<li>${esc(x)}</li>`).join('') + '</ul>' : '<span class="ok">✓ Ficha técnica completa</span>';
    $('#crear').disabled = f.length > 0; };
  dlg().querySelectorAll('[data-d]').forEach(el => el.oninput = () => { DRAFT[el.dataset.d] = el.value; pintar(); });
  dlg().querySelectorAll('[data-a]').forEach(el => el.oninput = () => { DRAFT.archivo[el.dataset.a] = el.value; pintar(); });
  $('#crear').onclick = () => {
    DRAFT.folio = nuevoFolioPed(); log(DRAFT, `Pedido creado desde ${DRAFT.cotFolio}`);
    PEDIDOS.push(DRAFT); guardarPed(); Q.pedido = DRAFT.folio; guardar(); dlg().close(); renderEditor(); ir('tablero');
  };
  pintar();
}

/* ---- detalle del pedido ---- */
function cambiar(p, campo, valor, etiqueta) {
  if (p[campo] === valor) return;
  const fmtV = v => campo === 'estado' ? estadoDe(v).nombre : campo === 'compromiso' ? fechaCorta(v) : (v || '—');
  log(p, `${etiqueta}: ${fmtV(p[campo])} → ${fmtV(valor)}`); p[campo] = valor; guardarPed();
}
function mover(p, dir) {
  const i = ESTADOS.findIndex(e => e.id === p.estado), n = ESTADOS[i + dir]; if (n) cambiar(p, 'estado', n.id, 'Estado');
}
function abrirPedido(folio) {
  const p = PEDIDOS.find(x => x.folio === folio); if (!p) return;
  const e = estadoDe(p.estado), i = ESTADOS.indexOf(e), sig = ESTADOS[i + 1];
  const partidas = p.lineas.map(l => { const pr = getProducto(l.prodId), r = calcLinea(l);
    const med = pr.unidad === 'm2' ? `${num(l.ancho)} × ${num(l.alto)} m × ${num(l.cant)} pza (${num(r.medida)} m²)` : pr.unidad === 'ml' ? `${num(l.largo)} m × ${num(l.cant)} pza (${num(r.medida)} m lin)` : `${num(l.cant)} ${l.cant == 1 ? UNIDADES[pr.unidad].nombre : UNIDADES[pr.unidad].plural}`;
    return `<tr><td><b>${esc(pr.nombre)}</b><div class="small">${med}</div></td><td>${r.acabados.map(a => esc(a.nombre)).join(', ') || '—'}</td><td>${esc(l.nota) || '—'}</td></tr>`; }).join('');
  const wa = encodeURIComponent(`Hola ${p.cliente}, tu pedido ${p.folio} está: ${e.nombre}. Fecha compromiso: ${fechaCorta(p.compromiso)}. — Imagen Unik`);
  const tel = (p.telefono || '').replace(/\D/g, '');
  abrirDlg(`<div class="dlg-head"><div><h3>${esc(p.folio)} · ${esc(p.cliente)}</h3>
      <div class="small">Cotización ${esc(p.cotFolio)} · Total ${fmt(totalPed(p))} · Tel ${esc(p.telefono)}</div></div><button class="btn sec peq" data-cerrar>✕</button></div>
    <div class="estado-barra">${ESTADOS.map((x, k) => `<span class="paso ${k <= i ? 'on' : ''}" style="${k <= i ? 'background:' + x.color : ''}" title="${x.nombre}"></span>`).join('')}</div>
    <div class="fila">
      <div><label>Estado<select data-c="estado">${optsSel(ESTADOS, p.estado)}</select></label></div>
      <div><label>Prioridad<select data-c="prioridad">${optsSel(['normal', 'urgente'], p.prioridad)}</select></label></div>
      <div><label>Fecha compromiso<input type="date" data-c="compromiso" value="${p.compromiso}"></label></div>
      <div><label>Asignado a<select data-c="asignado">${optsSel(PERSONAL, p.asignado, '— sin asignar —')}</select></label></div>
      <div><label>Equipo<select data-c="equipo">${optsSel(EQUIPOS, p.equipo, '— ninguno —')}</select></label></div></div>
    <div class="acciones" style="margin:10px 0">${sig ? `<button class="btn cian" data-av>Pasar a: ${sig.nombre} ▶</button>` : ''}
      <button class="btn sec" data-print>Imprimir orden de trabajo</button>
      <a class="btn wa" style="text-decoration:none" target="_blank" href="https://wa.me/${tel.length === 10 ? '52' + tel : tel}?text=${wa}">Avisar al cliente</a></div>
    <h4>Ficha técnica</h4>
    <table class="ficha"><tr><th>Partida</th><th>Acabados</th><th>Notas</th></tr>${partidas}</table>
    ${p.notas ? `<p class="small"><b>Notas del cliente:</b> ${esc(p.notas)}</p>` : ''}
    <h4>Archivo de diseño (solo referencia; el archivo va por WhatsApp)</h4>
    <div class="fila"><div><label>Nombre<input data-ar="nombre" value="${esc(p.archivo.nombre)}"></label></div>
      <div><label>Enviado a<input data-ar="enviadoA" value="${esc(p.archivo.enviadoA)}"></label></div>
      <div><label>Fecha<input type="date" data-ar="fecha" value="${esc(p.archivo.fecha)}"></label></div></div>
    <h4>Bitácora</h4><ul class="bit">${p.bitacora.map(b => `<li><span class="small">${new Date(b.ts).toLocaleString('es-MX', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })} · ${esc(b.usuario)}</span><br>${esc(b.texto)}</li>`).join('')}</ul>`);
  const d = dlg(), re = () => { abrirPedido(folio); refrescarVistas(); };
  d.querySelectorAll('[data-c]').forEach(el => el.onchange = () => {
    const k = el.dataset.c; cambiar(p, k, el.value, { estado: 'Estado', prioridad: 'Prioridad', compromiso: 'Fecha compromiso', asignado: 'Asignado', equipo: 'Equipo' }[k]); re(); });
  d.querySelectorAll('[data-ar]').forEach(el => el.onchange = () => { p.archivo[el.dataset.ar] = el.value; log(p, `Archivo actualizado: ${p.archivo.nombre || '—'} → ${p.archivo.enviadoA || '—'}`); guardarPed(); re(); });
  const av = d.querySelector('[data-av]'); if (av) av.onclick = () => { mover(p, 1); re(); };
  d.querySelector('[data-print]').onclick = () => imprimirOrden(p);
}

/* ---- orden de trabajo imprimible (sin precios) ---- */
function imprimirOrden(p) {
  dlg().close();
  $('#orden-hoja').innerHTML = `
    <div class="enc"><div><img src="img/logo.png" alt="Imagen Unik"></div>
      <div class="folio"><h1>ORDEN DE TRABAJO</h1><div><b>${esc(p.folio)}</b> ${p.prioridad === 'urgente' ? '· <b style="color:#E5007E">URGENTE</b>' : ''}</div>
      <div>Entrega: <b>${fechaLarga(p.compromiso)}</b></div><div>Estado: ${estadoDe(p.estado).nombre}</div></div></div>
    <div class="cli"><div><div class="lbl">Cliente</div><b>${esc(p.cliente)}</b>${p.empresa ? '<br>' + esc(p.empresa) : ''}<br>Tel: ${esc(p.telefono)}</div>
      <div><div class="lbl">Asignación</div>Responsable: ${esc(p.asignado) || '—'}<br>Equipo: ${esc(p.equipo) || '—'}</div>
      <div><div class="lbl">Archivo de diseño</div>${esc(p.archivo.nombre) || 'Diseño por Imagen Unik'}<br>Enviado a: ${esc(p.archivo.enviadoA) || '—'} (${fechaCorta(p.archivo.fecha)})</div></div>
    <table class="part"><thead><tr><th>Producto y medidas</th><th>Acabados</th><th>Notas</th></tr></thead><tbody>${p.lineas.map(l => {
      const pr = getProducto(l.prodId), r = calcLinea(l);
      const med = pr.unidad === 'm2' ? `${num(l.ancho)} × ${num(l.alto)} m × ${num(l.cant)} pza (${num(r.medida)} m²)` : pr.unidad === 'ml' ? `${num(l.largo)} m × ${num(l.cant)} pza` : `${num(l.cant)} ${l.cant == 1 ? UNIDADES[pr.unidad].nombre : UNIDADES[pr.unidad].plural}`;
      return `<tr><td><b>${esc(pr.nombre)}</b><div class="sub">${med}</div></td><td>${r.acabados.map(a => `☐ ${esc(a.nombre)}${a.unidad ? ' (' + num(a.q) + ' ' + a.unidad + ')' : ''}`).join('<br>') || '—'}</td><td>${esc(l.nota) || '—'}</td></tr>`; }).join('')}</tbody></table>
    ${p.notas ? `<div class="notas"><p><b>Notas:</b> ${esc(p.notas)}</p></div>` : ''}
    <div class="firmas"><div>Diseño aprobado por cliente: ______________</div><div>Producción terminada por: ______________</div><div>Recibe conforme: ______________</div></div>`;
  document.body.dataset.print = 'orden';
  setTimeout(() => { window.print(); delete document.body.dataset.print; }, 50);
}

/* ---- lista de pedidos ---- */
function chipEstado(p) { const e = estadoDe(p.estado); return `<span class="estado" style="background:${e.color}">${e.nombre}</span>`; }
function renderPedidos() {
  const q = FILTRO.q.toLowerCase();
  const lista = PEDIDOS.filter(p => (!FILTRO.estado || p.estado === FILTRO.estado) && (!q || (p.cliente + p.folio + p.cotFolio).toLowerCase().includes(q))).sort(ordenar);
  $('#vista-pedidos').innerHTML = `<h2>Pedidos</h2>
    <div class="filtros"><input id="fq" placeholder="Buscar cliente o folio" value="${esc(FILTRO.q)}"><select id="fe">${optsSel(ESTADOS, FILTRO.estado, 'Todos los estados')}</select></div>
    <div class="grid" id="lped">${lista.map(p => `<div class="card pcard ${p.prioridad === 'urgente' ? 'urg' : ''}" data-ped="${p.folio}">
      <div class="card-head"><div><h3>${esc(p.cliente)}</h3><div class="small">${p.folio} · ${esc(resumen(p))}</div></div></div>
      ${chipEstado(p)} ${p.prioridad === 'urgente' ? '<span class="estado" style="background:#E5007E">URGENTE</span>' : ''}
      <div class="meta"><span class="${atrasado(p) ? 'tarde' : ''}">Entrega: ${fechaCorta(p.compromiso)}${atrasado(p) ? ' · ATRASADO' : ''}</span><b>${fmt(totalPed(p))}</b></div></div>`).join('') || '<div class="vacio">Sin pedidos. Crea uno desde una cotización.</div>'}</div>
    <p><button class="btn sec peq" id="reset">Restablecer datos de ejemplo</button></p>`;
  $('#fq').oninput = e => { FILTRO.q = e.target.value; const pos = e.target.selectionStart; renderPedidos(); const n = $('#fq'); n.focus(); n.setSelectionRange(pos, pos); };
  $('#fe').onchange = e => { FILTRO.estado = e.target.value; renderPedidos(); };
  document.querySelectorAll('[data-ped]').forEach(c => c.onclick = () => abrirPedido(c.dataset.ped));
  $('#reset').onclick = reiniciarDemo;
}
function reiniciarDemo() {
  if (!confirm('Se borrarán los pedidos actuales y se cargarán los de ejemplo. ¿Continuar?')) return;
  localStorage.setItem(LS_PF, 0); PEDIDOS = semilla(); guardarPed(); delete Q.pedido; guardar(); refrescarVistas();
}

/* ---- tablero ---- */
function renderTablero() {
  const hoyIso = hoy();
  const cols = ESTADOS.filter(e => TB.vista === 'todo' || e.area === TB.vista);
  const filtra = p => !TB.equipo || p.equipo === TB.equipo;
  const nAtr = PEDIDOS.filter(p => atrasado(p) && filtra(p)).length;
  $('#vista-tablero').innerHTML = `<h2>Tablero</h2>
    <div class="filtros">
      <select id="tv"><option value="todo">Todo</option><option value="diseno">Diseño</option><option value="produccion">Producción</option></select>
      <select id="te">${optsSel(EQUIPOS, TB.equipo, 'Todos los equipos')}</select>
      ${nAtr ? `<span class="estado" style="background:#b00020">${nAtr} atrasado(s)</span>` : ''}</div>
    <div class="tablero">${cols.map(c => { const ps = PEDIDOS.filter(p => p.estado === c.id && filtra(p)).sort(ordenar);
      return `<div class="col"><div class="col-h" style="border-color:${c.color}">${c.nombre} <span>${ps.length}</span></div>
      ${ps.map(p => { const i = ESTADOS.findIndex(x => x.id === p.estado);
        return `<div class="tarjeta ${p.prioridad === 'urgente' ? 'urg' : ''}" data-ped="${p.folio}">
          <div class="t1"><b>${esc(p.cliente)}</b>${p.prioridad === 'urgente' ? '<span class="estado" style="background:#E5007E">URGENTE</span>' : ''}</div>
          <div class="small">${p.folio} · ${esc(resumen(p))}</div>
          <div class="meta"><span class="${atrasado(p) ? 'tarde' : p.compromiso === hoyIso ? 'hoy' : ''}">${p.compromiso === hoyIso ? 'Hoy' : fechaCorta(p.compromiso)}${atrasado(p) ? ' · atrasado' : ''}</span>
            <span class="small">${esc(p.asignado) || 'sin asignar'}${p.equipo ? ' · ' + esc(p.equipo) : ''}</span></div>
          <div class="mov"><button class="btn sec peq" data-mv="-1" data-f="${p.folio}" ${i === 0 ? 'disabled' : ''}>◀</button><button class="btn cian peq" data-mv="1" data-f="${p.folio}" ${i === ESTADOS.length - 1 ? 'disabled' : ''}>▶</button></div></div>`; }).join('') || '<div class="vacio small">—</div>'}</div>`; }).join('')}</div>`;
  $('#tv').value = TB.vista;
  $('#tv').onchange = e => { TB.vista = e.target.value; renderTablero(); };
  $('#te').onchange = e => { TB.equipo = e.target.value; renderTablero(); };
  document.querySelectorAll('.tarjeta').forEach(t => t.onclick = () => abrirPedido(t.dataset.ped));
  document.querySelectorAll('[data-mv]').forEach(b => b.onclick = ev => {
    ev.stopPropagation(); mover(PEDIDOS.find(p => p.folio === b.dataset.f), +b.dataset.mv); renderTablero(); });
}

/* ---- usuario actual (bitácora) ---- */
document.querySelector('#usuario').innerHTML = optsSel(USUARIOS, USUARIO);
document.querySelector('#usuario').onchange = e => { USUARIO = e.target.value; localStorage.setItem(LS_USR, USUARIO); };
