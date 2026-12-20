// Lógica de precios, sin acceso al DOM.
const redondea = n => Math.round((n + Number.EPSILON) * 100) / 100;
const getProducto = id => PRODUCTOS.find(p => p.id === id);
const getAcabado = id => ACABADOS.find(a => a.id === id);
const acabadosDe = prodId => ACABADOS.filter(a => a.aplica[prodId]);

// línea: { prodId, ancho, alto, largo, cant, acabados: [ids], nota }
function medidaLinea(l) {
  const p = getProducto(l.prodId); const cant = +l.cant || 0;
  if (p.unidad === 'm2') return (+l.ancho || 0) * (+l.alto || 0) * cant;
  if (p.unidad === 'ml') return (+l.largo || 0) * cant;
  return cant;
}
function perimetroLinea(l) {            // metros por pieza × piezas (solo productos por m²)
  return 2 * ((+l.ancho || 0) + (+l.alto || 0)) * (+l.cant || 0);
}
function precioPorUnidad(p, medida) {
  let precio = p.precios[0].precio;
  for (const t of p.precios) if (medida >= t.desde) precio = t.precio;
  return precio;
}
function calcLinea(l) {
  const p = getProducto(l.prodId); const cant = +l.cant || 0;
  const medida = medidaLinea(l);
  const pu = precioPorUnidad(p, medida);
  const bruto = medida * pu;
  const base = medida > 0 ? Math.max(bruto, p.minimo) : 0;
  const minimoAplicado = medida > 0 && bruto < p.minimo;
  const acabados = [];
  for (const id of l.acabados) {
    const a = getAcabado(id); const r = a && a.aplica[l.prodId]; if (!r) continue;
    let q = 1, u = '';
    if (r.modo === 'medida') { q = medida; u = UNIDADES[p.unidad].corto; }
    else if (r.modo === 'perimetro') { q = perimetroLinea(l); u = 'm de perímetro'; }
    else if (r.modo === 'ojillos') { q = Math.max(4, Math.ceil(2 * ((+l.ancho || 0) + (+l.alto || 0)) / 0.5)) * cant; u = 'ojillos'; }
    else if (r.modo === 'pieza') { q = cant; u = 'pza'; }
    else { q = 1; u = ''; }
    acabados.push({ id, nombre: a.nombre, q: redondea(q), unidad: u, costo: r.costo, importe: redondea(q * r.costo) });
  }
  const totalAcab = acabados.reduce((s, a) => s + a.importe, 0);
  return { medida: redondea(medida), pu, base: redondea(base), minimoAplicado, acabados, total: redondea(base + totalAcab) };
}
function calcCotizacion(q) {
  const lineas = q.lineas.map(l => ({ l, c: calcLinea(l) }));
  const subtotal = redondea(lineas.reduce((s, x) => s + x.c.total, 0));
  const iva = q.conIva ? redondea(subtotal * NEGOCIO.iva) : 0;
  const total = redondea(subtotal + iva);
  return { lineas, subtotal, iva, total, anticipo: redondea(total * NEGOCIO.anticipo) };
}
const MXN = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' });
const fmt = n => MXN.format(n || 0);
const num = n => new Intl.NumberFormat('es-MX', { maximumFractionDigits: 2 }).format(n || 0);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
