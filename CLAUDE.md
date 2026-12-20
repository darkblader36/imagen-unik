# Imagen Unik – Sistema administrativo (cotizaciones, pedidos y producción)

Documento de arranque para cualquier chat que trabaje en este proyecto. Léelo completo antes de tocar código.

## El negocio
- Agencia de publicidad e impresión en Reynosa, Tamaulipas. Col. Rodríguez, Calle Oaxaca #105 (casi esq. Av. Herón Ramírez). Lunes a viernes de 8:00 a 6:00.
- WhatsApp: 899 436 6033 y 899 468 9102.
- Servicios: lonas, viniles impresos, microperforados, viniles de corte, tarjetas de presentación, volantes, figuras en coroplast, letras 3D, cajones luminosos, neón flex, letreros luminosos 2D y 3D, DTF textil (playeras personalizadas).
- Equipo: 3 computadoras con Windows (1: ventas y diseño; 2: diseño; 3: impresión, vinil de corte y algo de diseño). El dueño revisa desde su celular.
- Logo: `img/logo.png`. Colores de marca: cian `#009FE3`, magenta `#E5007E`, amarillo `#FFED00`, negro `#111111`.

## Problema actual
- La nota del pedido se hace a mano y pasa a producción sin orden ni prioridad; las notas se pierden.
- Las notas no traen los datos completos (medidas, acabados, cantidades, archivo, fecha de entrega).
- Los archivos se comparten por WhatsApp Web. **Se mantiene así**: el sistema solo guarda una referencia (nombre del archivo, a quién se envió, fecha), no los archivos pesados.

## Preferencias y forma de trabajo
- Responder siempre en español. La persona usuaria trabaja desde iPhone 15 Pro Max.
- Ahorrar créditos sin sacrificar calidad: respuestas concisas, sin subagentes salvo que se pidan.
- Modelo recomendado: Haiku (textos, precios, colores), Sonnet (pantallas, reglas de negocio), Opus (backend, tiempo real, seguridad, cobros).
- Cada avance: commit y push. Antes de un cambio grande, avisar.
- Ramas `feature/<modulo>`; se integran a `main` cuando funcionan y se probaron.
- Nunca guardar claves secretas en el repositorio.

## Stack propuesto (mismo enfoque probado en La Barbacheria)
- **Frontend:** HTML, CSS y JavaScript sin frameworks, sin compilación. Se abre en el navegador (Chrome/Edge) de las 3 PC y en el celular del dueño. Instalable como app (PWA).
- **Servidor:** Supabase (Postgres + Realtime + RLS), proyecto nuevo y separado. Plan gratuito suficiente para empezar.
- **Publicación:** GitHub Pages.
- **PDF de cotizaciones y notas:** generado en el navegador (imprimir a PDF con plantilla de la marca), sin servicios de pago.
- **Archivos de diseño:** siguen por WhatsApp; opcionalmente, una miniatura ligera de referencia por pedido.

## Módulos planeados
1. **Usuarios y roles:** dueño, ventas, diseño, producción (impresión/corte/instalación). Cada quien con su usuario; toda acción queda con fecha, hora y usuario (bitácora).
2. **Clientes:** nombre, teléfono/WhatsApp, empresa, RFC y datos fiscales opcionales, historial de cotizaciones, pedidos y saldo.
3. **Catálogo de productos:** unidad de venta por producto: pieza, m², metro lineal, paquete/millar, juego. Precio por rango de cantidad o de medida, mínimos de cobro, acabados con costo (bastilla, ojillos, laminado, bastidor, instalación, diseño).
4. **Cotizaciones:** partidas con medidas y acabados (ej.: 1 lona 2×1 m con bastilla y ojillos → calcula m² y precio), vigencia, notas, PDF con logo, envío por WhatsApp (enlace `wa.me` con texto). Convertir cotización en pedido con un clic.
5. **Pedidos (órdenes de trabajo):** estados: cotizado → confirmado → en diseño → esperando aprobación del cliente → en producción → terminado → entregado/instalado. Prioridad (normal, urgente) y fecha compromiso. Ficha técnica obligatoria por tipo de producto para que nada falte.
6. **Tablero de diseño y de producción:** columnas por estado, ordenado por prioridad y fecha de entrega, asignación a persona y equipo (impresora, plotter de corte, DTF). Se actualiza en tiempo real en las 3 PC.
7. **Cobros:** anticipo y liquidación, pagos parciales, métodos (efectivo, transferencia, tarjeta, depósito), saldo pendiente, recibo en PDF.
8. **Inventario:** materiales (rollos de lona, vinil, microperforado, coroplast, tinta, playeras), entradas, salidas por pedido, alerta de mínimo.
9. **Vista del dueño (celular):** pedidos en tiempo real, atrasados, ventas y cobros del día, saldo por cobrar.
10. **Después:** corte de caja, reportes por producto/cliente/vendedor, facturación (PAC), recordatorios de entrega por WhatsApp.

## Datos que faltan de la agencia
- Lista de precios actual por producto y acabado (y si cambian por volumen).
- Nombres de las personas y rol de cada una.
- Materiales y medidas de rollo que manejan (anchos de lona y vinil).
- Si cobran anticipo (qué porcentaje) y si facturan.
- Si usan algún formato de nota o folio actual (para respetar numeración).

## Terminado
- Repositorio creado, logo y flyer guardados, plan inicial (este archivo).
- Prototipo v0.1 (`index.html`, `js/`, `css/`): catálogo con 7 productos, unidades, escalones de precio, mínimos y acabados con costo; cotización en pantalla con cálculo, IVA opcional, PDF (imprimir a PDF) con logo y envío por WhatsApp. Datos de ejemplo en `js/data.js`; lógica en `js/calc.js`. Se abre con doble clic en `index.html`.
- Prototipo v0.2 (`js/pedidos.js`): convertir cotización en pedido con ficha técnica obligatoria (medidas, notas de letras 3D/DTF, fecha compromiso, referencia del archivo); lista de pedidos; tablero por estado (filtro diseño/producción/equipo, urgentes primero, atrasados en rojo, mover con ◀ ▶); detalle con asignado, equipo, prioridad, bitácora con usuario (selector de usuario de ejemplo) y orden de trabajo imprimible sin precios. Pedidos de ejemplo en `semilla()`; todo se guarda en localStorage (sin servidor).

## Pendiente, en orden
1. Validar el prototipo con la agencia: precios reales en `js/data.js`, personal y equipos reales (`USUARIOS`, `PERSONAL`, `EQUIPOS`), reglas de la ficha técnica.
2. Servidor Supabase con usuarios, roles, bitácora y tiempo real.
3. Cobros e inventario.
4. Vista del dueño y reportes.
