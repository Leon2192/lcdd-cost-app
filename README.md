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

### Miniatura al compartir el enlace

El HTML compilado incluye la URL pública de la calculadora en Vercel y el [logo PNG](public/icons/lcdd-512.png) como miniatura Open Graph. Si cambia la dirección de producción, definí `PUBLIC_APP_URL` con la URL HTTPS completa en el entorno de compilación o en `.env.production.local` antes de ejecutar `npm run build`. Incluí el subdirectorio si corresponde.

## Uso

1. Indicá la cantidad y completá los importes de cada costo. Elegí **Por unidad** o **Por pedido** en cada fila. Usá coma para decimales y punto para miles. Un importe vacío representa un costo pendiente. Ingresá cero cuando corresponda.
2. Elegí la **Modalidad comercial**. Un cálculo nuevo empieza con **Venta minorista** y **Según política**, que aplica el margen objetivo oficial. **Margen personalizado** usa el porcentaje ingresado y **Precio manual** usa el importe por unidad. Cambiar la modalidad actualiza las referencias oficiales y conserva los valores que hayas ingresado.
3. Podés agregar un descuento sobre la venta bruta. Revisá el total neto, la ganancia estimada, el estado comercial, el anticipo y el saldo. **Copiar presupuesto** prepara el texto para WhatsApp. Las referencias y el estado comercial son de uso interno. **Nuevo cálculo** restablece el formulario.

## Política de márgenes comerciales

**FIN-POL-01 V1.0** es provisional, con un período de evaluación informativo de 60 días. La evaluación compara el margen efectivo después del descuento con las referencias oficiales de la modalidad elegida.

- **Margen objetivo alcanzado.** El margen iguala o supera el objetivo.
- **Negociación comercial.** El margen alcanza el mínimo y queda por debajo del objetivo. Requiere justificación comercial.
- **Excepción financiera.** El margen queda por debajo del mínimo. Requiere autorización de Dirección General. La calculadora permite simular y copiar el presupuesto.
- **Estado neutro.** Una venta neta de cero o datos pendientes o inválidos impiden evaluar el margen.

El motor usa Decimal.js. Los importes finales siguen usando HALF_UP. Los precios sugeridos y mínimos se redondean hacia arriba al centavo por unidad y se multiplican por la cantidad para calcular sus totales comerciales. Con un costo de $ 100.000,00 y una unidad, esa regla suma un centavo frente a la tabla convencional en ambos precios mayoristas, el mínimo de servicios digitales y el objetivo de trabajo especial a medida. El descuento máximo es una referencia matemática calculada con los precios oficiales antes de redondearlos. El estado se determina con el margen de la venta neta efectiva, antes de redondear el porcentaje para mostrarlo. El saldo se obtiene restando el anticipo redondeado del total neto monetario.

Para incorporar una versión futura, actualizá la versión y los valores oficiales en `src/features/economics/commercialMarginPolicy.js`, conservá los identificadores de las modalidades vigentes y actualizá las expectativas de Finanzas en `tests/commercialMarginPolicy.test.js`. Ejecutá `npm test` y `npm run build`.

## Instalar y usar sin conexión

Abrí la compilación desde localhost o HTTPS y esperá que termine la primera carga. En un navegador compatible elegí **Instalar aplicación** o **Agregar a pantalla de inicio** en el menú del navegador. Después de que el service worker finalice la caché, podés volver a abrir la aplicación sin conexión. La caché contiene recursos estáticos. Cuando hay una versión nueva, el aviso te permite elegir cuándo recargar el cálculo abierto.

## Logo y tipografía

El logo transparente original de LCDD está en `public/brand/lcdd-logo.webp`. El componente `src/components/Brand.jsx` muestra el nombre de la marca si el archivo no carga. Para reemplazarlo, conservá esa ruta o actualizá el componente. Las variantes para instalación están en `public/icons/` y se declaran en `vite.config.js`. Si cambia el logo, generá de nuevo los iconos de 192 px, 512 px y 512 px con área segura para máscaras. DM Sans se incluye localmente y su licencia está en `public/licenses/DM-Sans-OFL.txt`.
