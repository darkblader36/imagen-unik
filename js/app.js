// Prototipo navegable: catálogo + cotización con PDF (imprimir a PDF del navegador).
const LS = 'imagenunik.cotizacion.v1', LS_FOLIO = 'imagenunik.folio.v1';
const $ = s => document.querySelector(s);
const hoy = () => new Date().toISOString().slice(0, 10);

function nuevaLinea(prodId) {
  const p = getProducto(prodId);
  return { prodId, ancho: p.unidad === 'm2' ? 2 : 0, alto: p.unidad === 'm2' ? 1 : 0, largo: p.unidad === 'ml' ? 1 : 0,
           cant: 1, acabados: [], nota: '' };
}
function nuevaCotizacion() {
  const n = (+localStorage.getItem(LS_FOLIO) || 0) + 1; localStorage.setItem(LS_FOLIO, n);
  return { folio: 'COT-' + String(n).padStart(4, '0'), fecha: hoy(), cliente: '', empresa: '', telefono: '',
           conIva: false, notas: '', lineas: [] };
}
function ejemplo() {
  const q = nuevaCotizacion();
  q.cliente = 'Cliente de ejemplo'; q.telefono = '8990000000';
  q.lineas = [Object.assign(nuevaLinea('lona'), { acabados: ['bastilla', 'ojillos'] }),
              Object.assign(nuevaLinea('tarjetas'), { cant: 1, acabados: ['diseno'] })];
  return q;
}
let Q;
try { Q = JSON.parse(localStorage.getItem(LS)); } catch (e) {}
if (!Q || !Q.lineas) Q = ejemplo();
const guardar = () => localStorage.setItem(LS, JSON.stringify(Q));

/* ---------- navegación ---------- */
function ir(v) {
  document.querySelectorAll('.tab').forEach(t => t.classList.toggle('active', t.dataset.vista === v));
  $('#vista-catalogo').hidden = v !== 'catalogo';
  $('#vista-cotizacion').hidden = v !== 'cotizacion';
  $('#vista-pedidos').hidden = v !== 'pedidos';
  $('#vista-tablero').hidden = v !== 'tablero';
  if (v === 'cotizacion') { renderEditor(); renderHoja(); }
  if (v === 'pedidos') renderPedidos();
  if (v === 'tablero') renderTablero();
  window.scrollTo(0, 0);
}
document.querySelectorAll('.tab').forEach(t => t.onclick = () => ir(t.dataset.vista));

/* ---------- catálogo ---------- */
function renderCatalogo() {
  $('#vista-catalogo').innerHTML = '<h2>Catálogo de productos</h2><div class="grid">' + PRODUCTOS.map(p => {
    const u = UNIDADES[p.unidad];
    const filas = p.precios.map((t, i) => {
      const sig = p.precios[i + 1];
      const disc = p.unidad === 'm2' || p.unidad === 'ml';
      const lo = t.desde || (disc ? 0 : 1), hi = sig ? sig.desde - (disc ? 0.01 : 1) : null;
      const rango = sig && lo === hi ? `${num(lo)}` : sig ? `${num(t.desde || (p.unidad === 'm2' || p.unidad === 'ml' ? 0 : 1))} a ${num(sig.desde - (p.unidad === 'm2' || p.unidad === 'ml' ? 0.01 : 1))}` : `${num(t.desde)}+`;
      return `<tr><td>${rango} ${u.corto}</td><td>${fmt(t.precio)} / ${u.corto}</td></tr>`;
    }).join('');
    const acs = acabadosDe(p.id).map(a => {
      const r = a.aplica[p.id];
      const txt = { medida: `/${u.corto}`, perimetro: '/m perímetro', ojillos: '/ojillo', pieza: '/pza', fijo: ' fijo' }[r.modo];
      return `<span class="chip">${esc(a.nombre)} <b>${fmt(r.costo)}${txt}</b></span>`;
    }).join('') || '<span class="small">Sin acabados</span>';
    return `<div class="card">
      <div class="card-head"><span class="ico">${p.icono}</span><div><h3>${esc(p.nombre)}</h3><span class="unidad">se vende por ${u.nombre}</span></div></div>
      <p class="desc">${esc(p.desc)}</p>
      <table class="tiers"><tr><th>Cantidad</th><th>Precio</th></tr>${filas}</table>
      ${p.minimo ? `<div class="small">Cobro mínimo: ${fmt(p.minimo)}</div>` : ''}
      <div class="chips">${acs}</div>
      <button class="btn cian" data-agregar="${p.id}">Agregar a cotización</button></div>`;
  }).join('') + '</div>';
  document.querySelectorAll('[data-agregar]').forEach(b => b.onclick = () => {
    Q.lineas.push(nuevaLinea(b.dataset.agregar)); guardar(); ir('cotizacion');
  });
}

/* ---------- editor de cotización ---------- */
function campoMedida(l, i, p) {
  const f = (k, lbl, step) => `<div><label>${lbl}<input type="number" min="0" step="${step}" inputmode="decimal" data-i="${i}" data-k="${k}" value="${l[k]}"></label></div>`;
  let h = '';
  if (p.unidad === 'm2') h = f('ancho', 'Ancho (m)', 0.01) + f('alto', 'Alto (m)', 0.01) + f('cant', 'Piezas', 1);
  else if (p.unidad === 'ml') h = f('largo', 'Largo (m)', 0.1) + f('cant', 'Piezas', 1);
  else h = f('cant', 'Cantidad (' + UNIDADES[p.unidad].plural + ')', p.unidad === 'millar' ? 0.5 : 1);
  return `<div class="fila">${h}</div>`;
}
function renderEditor() {
  const opts = PRODUCTOS.map(p => `<option value="${p.id}">${esc(p.nombre)}</option>`).join('');
  $('#editor').innerHTML = `
  <div class="panel"><h3>Cliente · ${esc(Q.folio)}</h3>
    <div class="fila">
      <div><label>Nombre<input data-q="cliente" value="${esc(Q.cliente)}"></label></div>
      <div><label>Empresa<input data-q="empresa" value="${esc(Q.empresa)}"></label></div>
      <div><label>WhatsApp<input data-q="telefono" inputmode="tel" value="${esc(Q.telefono)}"></label></div>
      <div><label>Fecha<input type="date" data-q="fecha" value="${esc(Q.fecha)}"></label></div>
    </div></div>
  <div class="panel"><h3>Partidas</h3>
    ${Q.lineas.map((l, i) => {
      const p = getProducto(l.prodId);
      const acs = acabadosDe(p.id).map(a => {
        const r = a.aplica[p.id];
        return `<label><input type="checkbox" data-i="${i}" data-ac="${a.id}" ${l.acabados.includes(a.id) ? 'checked' : ''}>${esc(a.nombre)}<span class="costo">${fmt(r.costo)}</span></label>`;
      }).join('');
      return `<div class="linea"><div class="linea-head">
          <select data-i="${i}" data-prod>${opts.replace(`value="${l.prodId}"`, `value="${l.prodId}" selected`)}</select>
          <button class="btn rojo peq" data-del="${i}" aria-label="Quitar partida">✕</button></div>
        ${campoMedida(l, i, p)}
        <label style="margin-top:8px">Nota de la partida<input data-i="${i}" data-k="nota" value="${esc(l.nota)}" placeholder="Ej. lona para fachada"></label>
        <div class="checks">${acs || '<span class="small">Sin acabados</span>'}</div>
        <div class="linea-total"><span>Importe</span><span data-sub="${i}"></span></div></div>`;
    }).join('') || '<div class="vacio">Sin partidas. Agrega un producto.</div>'}
    <div class="acciones"><select id="nuevo-prod" style="width:auto;margin:0">${opts}</select><button class="btn cian" id="add">+ Agregar partida</button></div>
  </div>
  <div class="panel"><h3>Condiciones</h3>
    <label style="display:flex;gap:8px;align-items:center;font-weight:500"><input type="checkbox" data-q="conIva" style="width:auto;margin:0" ${Q.conIva ? 'checked' : ''}>Agregar IVA (${NEGOCIO.iva * 100}%)</label>
    <label style="margin-top:8px">Notas para el cliente<textarea rows="2" data-q="notas">${esc(Q.notas)}</textarea></label></div>
  <div class="acciones">
    <button class="btn mag" id="pdf">Descargar PDF / Imprimir</button>
    <button class="btn wa" id="wa">Enviar por WhatsApp</button>
    <button class="btn cian" id="aPedido">${Q.pedido ? 'Ver pedido ' + esc(Q.pedido) : 'Convertir en pedido'}</button>
    <button class="btn sec" id="nueva">Nueva cotización</button></div>`;
  enlazarEditor(); actualizarSubtotales();
}
function actualizarSubtotales() {
  const c = calcCotizacion(Q);
  c.lineas.forEach((x, i) => { const el = document.querySelector(`[data-sub="${i}"]`); if (el) el.textContent = fmt(x.c.total); });
}
function enlazarEditor() {
  const ed = $('#editor');
  const refrescar = () => { guardar(); actualizarSubtotales(); renderHoja(); };
  ed.querySelectorAll('[data-q]').forEach(el => el.oninput = () => {
    Q[el.dataset.q] = el.type === 'checkbox' ? el.checked : el.value; refrescar(); });
  ed.querySelectorAll('[data-k]').forEach(el => el.oninput = () => {
    const k = el.dataset.k; Q.lineas[el.dataset.i][k] = k === 'nota' ? el.value : Math.max(0, parseFloat(el.value) || 0); refrescar(); });
  ed.querySelectorAll('[data-ac]').forEach(el => el.onchange = () => {
    const l = Q.lineas[el.dataset.i], id = el.dataset.ac;
    l.acabados = el.checked ? [...l.acabados, id] : l.acabados.filter(x => x !== id); refrescar(); });
  ed.querySelectorAll('[data-prod]').forEach(el => el.onchange = () => {
    const nota = Q.lineas[el.dataset.i].nota; Q.lineas[el.dataset.i] = Object.assign(nuevaLinea(el.value), { nota });
    guardar(); renderEditor(); renderHoja(); });
  ed.querySelectorAll('[data-del]').forEach(el => el.onclick = () => { Q.lineas.splice(el.dataset.del, 1); guardar(); renderEditor(); renderHoja(); });
  $('#add').onclick = () => { Q.lineas.push(nuevaLinea($('#nuevo-prod').value)); guardar(); renderEditor(); renderHoja(); };
  $('#pdf').onclick = () => window.print();
  $('#aPedido').onclick = () => abrirConversion();
  $('#nueva').onclick = () => { if (confirm('¿Empezar una cotización nueva? Se pierde la actual.')) { Q = nuevaCotizacion(); guardar(); renderEditor(); renderHoja(); } };
  $('#wa').onclick = () => {
    const c = calcCotizacion(Q);
    const txt = `Hola ${Q.cliente || ''}, te comparto la cotización ${Q.folio} de Imagen Unik por ${fmt(c.total)}${Q.conIva ? ' (IVA incluido)' : ''}. Vigencia: ${NEGOCIO.vigenciaDias} días. Cualquier duda, con gusto te atendemos.`;
    const tel = (Q.telefono || '').replace(/\D/g, '');
    window.open(`https://wa.me/${tel ? (tel.length === 10 ? '52' + tel : tel) : ''}?text=${encodeURIComponent(txt)}`, '_blank');
  };
}

/* ---------- hoja de cotización (pantalla y PDF) ---------- */
function fechaLarga(iso, dias = 0) {
  const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + dias);
  return d.toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' });
}
function descMedida(l, p) {
  if (p.unidad === 'm2') return `${num(l.ancho)} × ${num(l.alto)} m · ${num(l.cant)} pza`;
  if (p.unidad === 'ml') return `${num(l.largo)} m · ${num(l.cant)} pza`;
  return '';
}
function renderHoja() {
  const c = calcCotizacion(Q);
  const filas = c.lineas.map(({ l, c: r }, i) => {
    const p = getProducto(l.prodId), u = UNIDADES[p.unidad];
    const cantTxt = p.unidad === 'm2' || p.unidad === 'ml' ? `${num(r.medida)} ${u.corto}` : `${num(l.cant)} ${l.cant == 1 ? u.nombre : u.plural}`;
    const acs = r.acabados.map(a => `<tr class="ac"><td colspan="2">+ ${esc(a.nombre)}${a.unidad ? ` (${num(a.q)} ${a.unidad})` : ''}</td><td class="r">${a.unidad ? fmt(a.costo) : ''}</td><td class="r">${fmt(a.importe)}</td></tr>`).join('');
    return `<tr><td><b>${esc(p.nombre)}</b>${descMedida(l, p) ? `<div class="sub">${descMedida(l, p)}</div>` : ''}${l.nota ? `<div class="sub">${esc(l.nota)}</div>` : ''}</td>
      <td class="r">${cantTxt}</td><td class="r">${r.minimoAplicado ? 'mínimo' : fmt(r.pu) + '/' + u.corto}</td><td class="r">${fmt(r.base)}</td></tr>${acs}
      <tr class="fin"><td colspan="3" class="r small">Importe partida ${i + 1}</td><td class="r"><b>${fmt(r.total)}</b></td></tr>`;
  }).join('') || '<tr><td colspan="4" class="vacio">Sin partidas</td></tr>';
  $('#hoja').innerHTML = `
    <div class="enc"><div><img src="img/logo.png" alt="Imagen Unik"><div class="neg">${NEGOCIO.direccion}<br>${NEGOCIO.horario}<br>WhatsApp: ${NEGOCIO.whatsapp.join(' · ')}</div></div>
      <div class="folio"><h1>COTIZACIÓN</h1><div><b>${esc(Q.folio)}</b></div><div>Fecha: ${fechaLarga(Q.fecha)}</div><div>Vigencia: ${fechaLarga(Q.fecha, NEGOCIO.vigenciaDias)}</div></div></div>
    <div class="cli"><div><div class="lbl">Cliente</div><b>${esc(Q.cliente) || '—'}</b>${Q.empresa ? '<br>' + esc(Q.empresa) : ''}${Q.telefono ? '<br>Tel: ' + esc(Q.telefono) : ''}</div></div>
    <table class="part"><thead><tr><th>Concepto</th><th class="r">Cantidad</th><th class="r">Precio</th><th class="r">Importe</th></tr></thead><tbody>${filas}</tbody></table>
    <div class="tot"><div><span>Subtotal</span><span>${fmt(c.subtotal)}</span></div>
      ${Q.conIva ? `<div><span>IVA ${NEGOCIO.iva * 100}%</span><span>${fmt(c.iva)}</span></div>` : ''}
      <div class="gran"><span>Total</span><span>${fmt(c.total)}</span></div>
      <div class="small"><span>Anticipo sugerido ${NEGOCIO.anticipo * 100}%</span><span>${fmt(c.anticipo)}</span></div></div>
    <div class="notas">${Q.notas ? `<p><b>Notas:</b> ${esc(Q.notas)}</p>` : ''}
      <p>Precios en pesos mexicanos${Q.conIva ? ', IVA incluido' : ', más IVA si requiere factura'}. Cotización válida por ${NEGOCIO.vigenciaDias} días.</p>
      <p>Para iniciar se requiere anticipo del ${NEGOCIO.anticipo * 100}%. Tiempo de entrega a confirmar al aprobar el diseño.</p></div>
    <div class="pie">Imagen Unik · Reynosa, Tamaulipas · Precios de ejemplo (prototipo)</div>`;
}

renderCatalogo();
