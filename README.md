# LCDD — Calculadora de costos y precios

Aplicación interna e independiente de La Casa del Detalle. Calcula precios, ganancias estimadas y presupuestos en pesos argentinos. Los datos del cálculo se mantienen en memoria hasta reiniciar, recargar o cerrar la pantalla.

## Ejecución local

Usá Node.js 22 o 24 con npm.

```bash
npm ci
npm run dev
```

Abrí la dirección local indicada por Vite.

```bash
npm run lint
npm test
npm run build
npm run preview
```

El build queda en `dist/`. La vista previa sirve esa compilación en localhost y permite comprobar la PWA.

## Uso

1. Indicá la cantidad y completá los importes de cada costo. Elegí **Por unidad** o **Por pedido** en cada fila. Usá coma para decimales y punto para miles. Un importe vacío representa un costo pendiente. Ingresá cero cuando corresponda.
2. Elegí **Precio sugerido** e ingresá el margen objetivo, o elegí **Precio manual** e ingresá el precio por unidad. Podés agregar un descuento sobre la venta bruta.
3. Revisá el total neto, la ganancia estimada, el anticipo y el saldo. **Copiar presupuesto** prepara el texto comercial para pegarlo en WhatsApp. **Nuevo cálculo** restablece el formulario.

El motor en `src/features/economics/` utiliza Decimal.js. Aplica HALF_UP a los importes finales, redondea el precio sugerido hacia arriba al centavo y resta el anticipo redondeado del total neto monetario para determinar el saldo.

## Instalar y usar sin conexión

Abrí la compilación desde localhost o HTTPS y esperá que termine la primera carga. En un navegador compatible elegí **Instalar aplicación** o **Agregar a pantalla de inicio** en el menú del navegador. Después de que el service worker finalice la caché, podés volver a abrir la aplicación sin conexión. La caché contiene recursos estáticos. Cuando hay una versión nueva, el aviso te permite elegir cuándo recargar el cálculo abierto.

## Logo y tipografía

El logo transparente original de LCDD está en `public/brand/lcdd-logo.webp`. El componente `src/components/Brand.jsx` muestra el nombre de la marca si el archivo no carga. Para reemplazarlo, conservá esa ruta o actualizá el componente. Las variantes para instalación están en `public/icons/` y se declaran en `vite.config.js`. Si cambia el logo, generá de nuevo los iconos de 192 px, 512 px y 512 px con área segura para máscaras. DM Sans se incluye localmente y su licencia está en `public/licenses/DM-Sans-OFL.txt`.
