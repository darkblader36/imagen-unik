// Datos de EJEMPLO (no son precios reales). Se reemplazarán con la lista de precios de la agencia.
// unidad: 'pieza' | 'm2' | 'ml' | 'millar'
// precios: escalones por cantidad total de la partida (en la unidad de venta); gana el último con desde <= cantidad.
// minimo: cobro mínimo por partida (antes de acabados).
const UNIDADES = {
  pieza:  { nombre: 'pieza',         corto: 'pza',  plural: 'piezas' },
  m2:     { nombre: 'metro cuadrado', corto: 'm²',   plural: 'm²' },
  ml:     { nombre: 'metro lineal',   corto: 'm lin', plural: 'm lineales' },
  millar: { nombre: 'millar',         corto: 'millar', plural: 'millares' }
};

const PRODUCTOS = [
  { id: 'lona', nombre: 'Lona impresa', unidad: 'm2', icono: '🖼️', minimo: 150,
    desc: 'Lona front 13 oz, impresión a color.',
    precios: [{ desde: 0, precio: 160 }, { desde: 5, precio: 140 }, { desde: 20, precio: 120 }] },
  { id: 'vinil-corte', nombre: 'Vinil de corte', unidad: 'ml', icono: '✂️', minimo: 80,
    desc: 'Rollo de 60 cm, un color, cortado en plotter.',
    precios: [{ desde: 0, precio: 160 }, { desde: 10, precio: 140 }, { desde: 30, precio: 120 }] },
  { id: 'microperforado', nombre: 'Microperforado', unidad: 'm2', icono: '🪟', minimo: 250,
    desc: 'Vinil microperforado impreso para vidrio.',
    precios: [{ desde: 0, precio: 320 }, { desde: 5, precio: 290 }, { desde: 20, precio: 260 }] },
  { id: 'tarjetas', nombre: 'Tarjetas de presentación', unidad: 'millar', icono: '💳', minimo: 0,
    desc: 'Couché 300 g, 2 caras, tamaño estándar.',
    precios: [{ desde: 0, precio: 650 }, { desde: 2, precio: 580 }, { desde: 5, precio: 520 }] },
  { id: 'volantes', nombre: 'Volantes', unidad: 'millar', icono: '📄', minimo: 0,
    desc: 'Media carta, couché 150 g, 1 cara.',
    precios: [{ desde: 0, precio: 1100 }, { desde: 3, precio: 950 }, { desde: 10, precio: 850 }] },
  { id: 'letras-3d', nombre: 'Letras 3D', unidad: 'pieza', icono: '🔠', minimo: 300,
    desc: 'Letra individual en PVC 10 mm, hasta 30 cm de alto.',
    precios: [{ desde: 0, precio: 90 }, { desde: 10, precio: 80 }, { desde: 30, precio: 70 }] },
  { id: 'dtf', nombre: 'DTF textil', unidad: 'ml', icono: '👕', minimo: 120,
    desc: 'Película DTF de 58 cm de ancho, lista para planchar.',
    precios: [{ desde: 0, precio: 240 }, { desde: 5, precio: 210 }, { desde: 20, precio: 180 }] }
];

// modo de cobro:
//  medida     = costo × medida de la partida (m² o m lineales, ya con piezas)
//  perimetro  = costo × metros de perímetro (por pieza × piezas)
//  ojillos    = costo × cantidad de ojillos (1 cada 50 cm de perímetro, mínimo 4 por pieza)
//  pieza      = costo × piezas/cantidad
//  fijo       = costo único por partida
const ACABADOS = [
  { id: 'bastilla', nombre: 'Bastilla (dobladillo)', aplica: { lona: { modo: 'perimetro', costo: 8 } } },
  { id: 'ojillos', nombre: 'Ojillos', aplica: { lona: { modo: 'ojillos', costo: 5 } } },
  { id: 'bastidor', nombre: 'Bastidor de madera', aplica: { lona: { modo: 'perimetro', costo: 110 } } },
  { id: 'laminado', nombre: 'Laminado mate/brillante', aplica: { microperforado: { modo: 'medida', costo: 60 }, 'vinil-corte': { modo: 'medida', costo: 40 } } },
  { id: 'transfer', nombre: 'Cinta de transferencia', aplica: { 'vinil-corte': { modo: 'medida', costo: 25 } } },
  { id: 'instalacion', nombre: 'Instalación', aplica: {
      lona: { modo: 'medida', costo: 70 }, microperforado: { modo: 'medida', costo: 90 },
      'vinil-corte': { modo: 'medida', costo: 120 }, 'letras-3d': { modo: 'pieza', costo: 40 } } },
  { id: 'diseno', nombre: 'Diseño', aplica: {
      lona: { modo: 'fijo', costo: 250 }, microperforado: { modo: 'fijo', costo: 250 }, 'vinil-corte': { modo: 'fijo', costo: 200 },
      tarjetas: { modo: 'fijo', costo: 200 }, volantes: { modo: 'fijo', costo: 250 }, 'letras-3d': { modo: 'fijo', costo: 300 }, dtf: { modo: 'fijo', costo: 150 } } },
  { id: 'corte-redondeado', nombre: 'Esquinas redondeadas', aplica: { tarjetas: { modo: 'fijo', costo: 120 } } },
  { id: 'doblez', nombre: 'Doblez', aplica: { volantes: { modo: 'fijo', costo: 150 } } },
  { id: 'adhesivo', nombre: 'Adhesivo posterior', aplica: { 'letras-3d': { modo: 'pieza', costo: 5 } } }
];

const NEGOCIO = {
  nombre: 'Imagen Unik',
  lema: 'Agencia de publicidad e impresión',
  direccion: 'Calle Oaxaca #105, Col. Rodríguez, Reynosa, Tamaulipas',
  horario: 'Lunes a viernes de 8:00 a 18:00',
  whatsapp: ['899 436 6033', '899 468 9102'],
  iva: 0.16,
  vigenciaDias: 15,
  anticipo: 0.5
};

// ---- Pedidos y producción (nombres de ejemplo; se reemplazarán con el personal real) ----
const ESTADOS = [
  { id: 'confirmado', nombre: 'Confirmado', area: 'diseno', color: '#6b7580' },
  { id: 'diseno', nombre: 'En diseño', area: 'diseno', color: '#E5007E' },
  { id: 'aprobacion', nombre: 'Esperando aprobación', area: 'diseno', color: '#c98a00' },
  { id: 'produccion', nombre: 'En producción', area: 'produccion', color: '#009FE3' },
  { id: 'terminado', nombre: 'Terminado', area: 'produccion', color: '#1a9d55' },
  { id: 'entregado', nombre: 'Entregado / instalado', area: 'produccion', color: '#111111' }
];
const USUARIOS = ['Dueño', 'Ventas', 'Diseño 1', 'Diseño 2', 'Producción'];
const PERSONAL = ['Ventas', 'Diseño 1', 'Diseño 2', 'Producción'];
const EQUIPOS = ['Impresora', 'Plotter de corte', 'DTF', 'Instalación', 'Mesa de acabados'];
// Productos cuya nota es obligatoria en la ficha técnica y qué debe decir
const NOTA_OBLIGATORIA = { 'letras-3d': 'texto, tipografía y alto de las letras', dtf: 'diseño y tallas/cantidades por talla' };
