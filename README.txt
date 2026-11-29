# 4KINGS — tienda web inicial

Esta carpeta contiene la primera versión visual y funcional de la tienda.

## Incluye
- Página principal responsive para celular y computadora.
- Catálogo inicial con el hoodie Hunger for Glory.
- Bolsa de compra con selección de talla y cantidad.
- Formulario de pedido.
- Panel privado de administración para consultar pedidos y actualizar su estado.
- Integración opcional con Supabase para guardar pedidos en línea.

## Importante
Sin configurar Supabase, la página funciona en modo demostración y guarda los pedidos únicamente en el navegador donde se hicieron. **Eso no sirve para recibir pedidos reales de clientes desde distintos dispositivos.** Para publicar la tienda y recibir pedidos reales, completa la configuración siguiente.

## Activar pedidos reales gratis con Supabase
1. Crea un proyecto en https://supabase.com/.
2. En el proyecto, abre SQL Editor y ejecuta todo el contenido de `supabase-schema.sql`.
3. En Authentication > Users, crea manualmente el usuario administrador. No habilites el registro público.
4. En Project Settings > API, copia Project URL y la clave anon/publishable.
5. Pega ambos valores en `supabase-config.js` en `url` y `anonKey`.
6. Prueba el formulario y después entra a `tusitio/#admin` para iniciar sesión con el usuario administrador.

La clave `service_role` nunca debe colocarse en esta página.

## Publicar gratis
Puedes subir la carpeta a un hosting estático como Netlify o Cloudflare Pages. La página usa `index.html` como entrada. El archivo `supabase-config.js` debe quedar junto a `index.html`, y la carpeta `assets` debe conservarse.

## Catálogo y precios iniciales
- Hunger for Glory Hoodie: $280 MXN.
- Playeras y próximos diseños: pendientes de cargar con sus fotografías, tallas y precios definitivos.

Los precios y productos se pueden ajustar en `app.js`, dentro del objeto `products` y el contenido del catálogo en `index.html`.

## Antes de lanzar
- Sustituir o completar fotografías de producto.
- Confirmar tallas, colores, precios y disponibilidad.
- Agregar políticas de privacidad y condiciones de entrega.
- Configurar Supabase y probar un pedido real de extremo a extremo.
