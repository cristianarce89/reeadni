# ReeadNi

Ecommerce de tenis de las marcas Reebok, Adidas y Nike. Proyecto integrador del bootcamp Full Stack

**Stack:** Node.js · Express 5 · EJS · MySQL 8 · Sequelize · express-session (sesiones en MySQL) · Multer · sharp · express-validator

## Requisitos

- Node.js 20 o superior
- Docker Desktop (para MySQL), o un MySQL 8 instalado localmente

## Puesta en marcha

```bash
npm install                 # instalar dependencias
cp .env.example .env        # crear el .env y llenar los valores (incluye ADMIN_EMAIL y ADMIN_PASSWORD)
npm run db:up               # encender MySQL en Docker
npm run db:migrate          # crear las tablas (migraciones)
npm run db:seed             # cargar catálogo, productos de ejemplo y el primer administrador
npm run dev                 # arrancar la app con recarga automática
```

La app queda en http://localhost:3000.

| Script | Qué hace |
|---|---|
| `npm run dev` | Desarrollo con nodemon (reinicia al guardar) |
| `npm start` | Producción |
| `npm run db:up` / `db:down` | Enciende / apaga el contenedor de MySQL |
| `npm run db:migrate` | Aplica las migraciones pendientes |
| `npm run db:seed` | Carga los datos iniciales (solo los seeders que no se hayan ejecutado) |
| `npm run db:deploy` | Migraciones + seeders pendientes (lo corre Render en cada despliegue) |
| `npm run db:reset` | ⚠️ Borra todo y reconstruye la base desde cero |

## Estructura

```
src/
├── server.js        Punto de entrada: verifica MySQL y arranca el servidor
├── app.js           Configuración de Express y middlewares globales
├── routes/          URLs → controladores
├── middlewares/     Autenticación, subida de imágenes, errores, datos para vistas
├── validations/     Reglas de express-validator
├── controllers/     Reciben la petición y deciden la respuesta
├── services/        Único acceso a datos (MySQL)
├── utils/           Funciones de ayuda
├── database/        Configuración de Sequelize, modelos, migraciones y seeders
└── views/           Plantillas EJS (main, products, users, admin, partials)
public/              CSS, JavaScript del navegador e imágenes
docs/                Retrospectivas, diagrama de la base de datos y modelos 3D (docs/modelos)
tools/render-360/    Genera las fotos de galería y del giro 360° a partir de un modelo 3D
tools/optimize-images.js  Trae a public/images/site las imágenes externas, en WebP y al tamaño justo
```

## Imágenes

Toda foto que se sube (productos desde el admin y fotos de perfil) se convierte sola a **WebP** con [sharp](https://sharp.pixelplumbing.com/) en `src/middlewares/upload.js` (`optimizeImages`): se endereza según la orientación del celular, se le quitan los metadatos (ej. ubicación GPS) y se achica a 1600 px (fotos de producto), 1200 px (cuadros del 360°) o 400×400 (perfil). sharp es software libre y corre en el propio servidor: no usa servicios externos ni tiene costo.

**Dónde se guardan** (`src/services/imageStorage.js`): si existe `CLOUDINARY_URL` (producción) se suben a **Cloudinary** (plan gratis), porque el disco de Render se borra en cada despliegue; si no existe (tu PC), se guardan en `public/images/products` y `public/images/users`. Las fotos que vienen con el proyecto (`public/images/site`, el 360° del Jordan) viajan con el código y no usan Cloudinary.

## Base de datos

```
categories ──1:N──► products ◄──N:1── brands
sports ──N:M──► products  (product_sports: Baloncesto, Running, Voleibol)
                       │
                       N:M  (product_sizes: product_id, size_id, stock)
                       │
                     sizes

users ──1:N──► orders ──1:N──► order_items ──N:1──► products
users ──N:M──► products  (favorites: "Me gusta")
sessions  (sesiones de express-session: login y carrito sobreviven a reinicios)
(role: customer | admin)
```

- Diagrama completo con columnas, tipos y reglas: [docs/diagrama-base-de-datos.md](docs/diagrama-base-de-datos.md) (también en [PDF](docs/diagrama-base-de-datos.pdf)).
- La estructura se crea con **migraciones** (`src/database/migrations`) y los datos iniciales con **seeders** (`src/database/seeders`).
- **Fotos:** `products.image` es la principal; `product_images` guarda otras tomas (galería con miniaturas y zoom que sigue al mouse) y los cuadros del giro 360° (`kind = spin`), que el admin sube nombrados en orden.
- **Colores:** cada color es un producto; los que comparten `style_code` (código de modelo) se muestran juntos en "Colores" y el detalle cambia de color sin recargar la página.
- El % de descuento no se guarda: se calcula a partir de `price` y `compare_at_price`.
- El **carrito** vive en la sesión (solo ids y cantidades); los **pedidos** en `orders` + `order_items`, que guardan una copia del nombre, la talla y el precio del momento de la compra.
- El checkout descuenta el stock dentro de una transacción con `SELECT ... FOR UPDATE`: dos compras simultáneas no pueden vender la misma unidad.
- Las contraseñas se guardan como hash de bcrypt y ninguna consulta las trae, salvo la del login.
- MySQL valida con `CHECK` que la calificación esté entre 1 y 5 y que el precio anterior sea mayor al actual.

## Rutas principales

| Ruta | Descripción |
|---|---|
| `GET /` | Inicio: destacados, ofertas y novedades desde la base de datos |
| `GET /products` | Catálogo (filtros: `?category=hombre`, `?sport=running`, `?brand=nike`, `?q=texto`; orden: `?sort=price_asc`, `price_desc`, `rating`; página: `?page=2`) |
| `GET /products/:id` | Detalle de producto |
| `GET /cart` | Carrito (no requiere cuenta) |
| `GET /cart/checkout` | Finalizar compra (requiere sesión) |
| `GET /users/profile` · `/users/profile/edit` | Mi cuenta: resumen, mis datos y cambio de contraseña |
| `GET /orders` · `/orders/:id` | Mis pedidos y detalle (el cliente puede cancelar si está pendiente) |
| `GET /favorites` · `POST /favorites/:id` | "Me gusta": lista y corazón para marcar/desmarcar (con o sin cuenta; al iniciar sesión pasa a MySQL) |
| `GET /users/register` · `/users/login` | Registro e inicio de sesión |
| `GET /admin` | Panel de administración: resumen, productos, pedidos y usuarios (solo rol **admin**) |
| `GET /api/products` · `/api/products/:id` | API REST en JSON (lectura pública; acepta los mismos filtros, `sort` y `page`) |
| `POST /api/products` · `DELETE /api/products/:id` | Escritura en la API (solo admin: responde 401/403) |

## Creador

Cristian
