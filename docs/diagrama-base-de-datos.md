# Base de datos de ReeadNi

Diagrama entidad-relación de las 12 tablas que crean las migraciones de
[`src/database/migrations/`](../src/database/migrations/). GitHub dibuja el diagrama
automáticamente a partir del bloque `mermaid`; si cambias una migración, actualiza también este archivo.

```mermaid
erDiagram
    categories ||--o{ products : "clasifica"
    brands     ||--o{ products : "fabrica"
    products   ||--o{ product_sizes : "tiene stock en"
    sizes      ||--o{ product_sizes : "aparece en"
    users      ||--o{ orders : "hace"
    orders     ||--|{ order_items : "contiene"
    products   |o--o{ order_items : "se vendió en"
    users      ||--o{ favorites : "marca"
    products   ||--o{ favorites : "le gusta a"
    products   ||--o{ product_images : "tiene fotos"
    products   ||--o{ product_sports : "sirve para"
    sports     ||--o{ product_sports : "agrupa"

    categories {
        INT_UNSIGNED id PK
        VARCHAR_50 name
        VARCHAR_50 slug UK
        VARCHAR_255 image "opcional"
        DATETIME created_at
        DATETIME updated_at
    }

    brands {
        INT_UNSIGNED id PK
        VARCHAR_50 name
        VARCHAR_50 slug UK
        VARCHAR_255 logo "opcional"
        DATETIME created_at
        DATETIME updated_at
    }

    sizes {
        INT_UNSIGNED id PK
        TINYINT_UNSIGNED value UK "talla 25 a 44"
    }

    products {
        INT_UNSIGNED id PK
        VARCHAR_100 name
        TEXT description
        VARCHAR_30 color
        VARCHAR_40 style_code "código de modelo; opcional"
        INT_UNSIGNED price "precio actual (COP)"
        INT_UNSIGNED compare_at_price "precio antes; opcional, mayor que price"
        TINYINT_UNSIGNED rating "1 a 5"
        VARCHAR_255 image
        TINYINT_UNSIGNED spin_rows "filas del 360: 1 = solo horizontal"
        INT_UNSIGNED category_id FK
        INT_UNSIGNED brand_id FK
        DATETIME created_at
        DATETIME updated_at
    }

    product_sizes {
        INT_UNSIGNED product_id PK, FK
        INT_UNSIGNED size_id PK, FK
        INT_UNSIGNED stock "pares disponibles"
    }

    users {
        INT_UNSIGNED id PK
        VARCHAR_100 name
        VARCHAR_100 email UK
        CHAR_60 password "hash bcrypt"
        VARCHAR_20 cellphone
        VARCHAR_100 address
        VARCHAR_255 image "opcional"
        ENUM role "customer | admin"
        DATETIME created_at
        DATETIME updated_at
    }

    orders {
        INT_UNSIGNED id PK
        INT_UNSIGNED user_id FK
        ENUM status "pending | paid | shipped | delivered | cancelled"
        ENUM payment_method "cash_on_delivery | bank_transfer"
        INT_UNSIGNED total
        VARCHAR_100 shipping_name
        VARCHAR_150 shipping_address
        VARCHAR_20 shipping_phone
        DATETIME created_at
        DATETIME updated_at
    }

    order_items {
        INT_UNSIGNED id PK
        INT_UNSIGNED order_id FK
        INT_UNSIGNED product_id FK "opcional"
        VARCHAR_100 product_name "copia del momento de la compra"
        VARCHAR_255 product_image "copia"
        TINYINT_UNSIGNED size_value "copia"
        INT_UNSIGNED unit_price "copia del precio"
        SMALLINT_UNSIGNED quantity "mayor que 0"
    }

    favorites {
        INT_UNSIGNED user_id PK, FK
        INT_UNSIGNED product_id PK, FK
        DATETIME created_at "orden: el más reciente primero"
    }

    product_images {
        INT_UNSIGNED id PK
        INT_UNSIGNED product_id FK
        ENUM kind "gallery | spin"
        VARCHAR_255 url
        SMALLINT_UNSIGNED position "orden de la toma o del cuadro 360"
        DATETIME created_at
    }

    sports {
        INT_UNSIGNED id PK
        VARCHAR_50 name "Baloncesto, Running, Voleibol"
        VARCHAR_50 slug UK
        VARCHAR_255 image "foto de la tarjeta del inicio"
        TINYINT_UNSIGNED position "orden en menús"
        DATETIME created_at
        DATETIME updated_at
    }

    product_sports {
        INT_UNSIGNED product_id PK, FK
        INT_UNSIGNED sport_id PK, FK
    }
```

## Cómo leer las relaciones

| Símbolo | Significa |
|---|---|
| `\|\|--o{` | uno a **cero o muchos** (una marca puede no tener productos todavía) |
| `\|\|--\|{` | uno a **uno o muchos** (un pedido siempre tiene al menos una línea) |
| `\|o--o{` | **cero o uno** a muchos (una línea puede quedar sin producto si este se borra) |

## Qué pasa al borrar (reglas de las llaves foráneas)

| Si borras... | Regla | Resultado |
|---|---|---|
| una categoría o marca con productos | `RESTRICT` | MySQL lo impide |
| un producto | `CASCADE` en `product_sizes` | se borra su stock por talla |
| un producto que ya se vendió | `SET NULL` en `order_items` | el pedido se conserva con la copia del nombre, foto y precio |
| una talla en uso | `RESTRICT` | MySQL lo impide |
| un usuario con pedidos | `RESTRICT` | MySQL lo impide (el historial de ventas no se pierde) |
| un pedido | `CASCADE` en `order_items` | se borran sus líneas |
| un producto con deportes | `CASCADE` en `product_sports` | se borran sus tipos |
| un deporte con tenis | `RESTRICT` | MySQL lo impide |
| un producto con fotos extra | `CASCADE` en `product_images` | se borran sus filas (la app borra también los archivos) |
| un usuario o un producto que está en "Me gusta" | `CASCADE` en `favorites` | desaparece de la lista |

## Decisiones de diseño

- **`product_sizes`** es una tabla intermedia (muchos a muchos): un producto tiene varias tallas y una
  talla está en varios productos. Su clave primaria es compuesta `(product_id, size_id)` y guarda el stock.
- **`favorites`** es otra tabla muchos a muchos (usuarios ↔ productos) con clave compuesta: un producto
  no puede estar dos veces en la lista de la misma persona. Los visitantes sin cuenta guardan sus favoritos
  en la sesión y pasan a esta tabla al iniciar sesión.
- **Colores con `style_code`**: cada color de un tenis es un producto propio (foto, precio y stock por
  talla). Los productos con el mismo `style_code` son colores del mismo modelo y aparecen juntos en la
  sección "Colores" del detalle. Tiene índice porque se consulta en cada página de producto.
- **`product_images`** guarda las fotos extra (uno a muchos). `products.image` sigue siendo la principal
  (tarjetas, carrito, pedidos). `kind` separa las tomas de la galería (`gallery`) de los cuadros del giro
  360° (`spin`), y `position` guarda el orden: en el 360° es lo que hace que el tenis gire bien. Con `products.spin_rows`
  mayor que 1 los cuadros forman una rejilla (fila = altura de cámara, columna = ángulo): el tenis
  también se inclina en vertical, desde arriba hasta la suela.
- **`sports` + `product_sports`** (muchos a muchos): un tenis puede servir para varios deportes. El catálogo
  filtra con una subconsulta (`id IN (SELECT product_id ...)`) para que cada producto siga trayendo TODOS sus
  deportes, no solo los que coinciden con el filtro.
- **`order_items` copia** nombre, imagen, talla y precio en vez de solo apuntar al producto: si mañana el
  precio cambia o el producto se borra, el pedido debe seguir mostrando lo que se pagó.
- **Precios en enteros** (`INT`): en pesos colombianos no hay centavos, y los enteros evitan errores de
  redondeo de los decimales.
- **Restricciones `CHECK`** en MySQL: `rating` entre 1 y 5, `compare_at_price` mayor que `price`
  y `quantity` mayor que 0. Protegen los datos aunque falle la validación de la app.
- **Tablas internas de Sequelize** (no aparecen en el diagrama): `SequelizeMeta` registra las migraciones
  ejecutadas y `SequelizeData` los seeders.
