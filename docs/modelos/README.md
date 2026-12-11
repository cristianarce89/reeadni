# Modelos 3D de productos

Modelos `.glb` usados para generar las fotos de la galería y el giro 360° de algunos productos.

| Modelo | Producto | Origen |
|---|---|---|
| `nike-air-jordan-rojo.glb` | Nike Air Jordan Rojo | Generado con IA (TRELLIS, demo gratuita en Hugging Face) a partir de la foto principal. La parte que no se ve en la foto es inventada por la IA. |

## Cómo repetirlo con otro producto

1. Entra a la demo de TRELLIS en Hugging Face, sube la foto principal del producto y descarga el `.glb`.
   Guárdalo aquí, por ejemplo `docs/modelos/adidas-zx-negro.glb`.
2. Genera las fotos (desde la raíz del proyecto, con Microsoft Edge instalado):

```bash
# 360° en 2 direcciones: 5 filas (alturas de cámara) x 36 cuadros (uno cada 10°) = 180 fotos de 700x700
# Filas: 15° (desde arriba), 45°, 75° (de lado, coincide con la foto principal), 115° y 160° (suela)
SPIN=$(node -e "const phis=[15,45,75,115,160];const p=n=>String(n).padStart(2,'0');console.log(phis.flatMap((phi,r)=>Array.from({length:36},(_,i)=>'giro-f'+(r+1)+'-'+p(i+1)+':'+(180-i*10)+':'+phi)).join(','))")
DPR=0.7 node tools/render-360/render.mjs docs/modelos/adidas-zx-negro.glb public/images/products/adidas-zx-negro "$SPIN"

# 4 tomas para la galería, 1400x1400
DPR=1.4 node tools/render-360/render.mjs docs/modelos/adidas-zx-negro.glb public/images/products/adidas-zx-negro "toma-1-lado:0:78,toma-2-frente:130:68,toma-3-talon:270:78,toma-4-arriba:180:12,toma-5-suela:180:165"
```

3. Revisa las fotos. **La suela**: como la parte de abajo del modelo se recorta (ver abajo), `viewer.html`
   la tapa con un plano del color de la suela, recortado con la silueta del tenis y con un dibujo de
   tracción en espiga. Cambia el color con `?sole=%23hex` en la URL del visor (por defecto rojo `#b3141d`).
   Revisa también las fotos. Si el tenis queda cortado o muy pequeño, ajusta el zoom en `render.mjs` (`1.12`).
   Si el modelo trae una "plancha" debajo (la sombra de la foto convertida en 3D), `viewer.html`
   la recorta con un plano de corte: ajusta `?cut=` (por defecto 0.035 = 3,5 % de la altura).
4. Súbelas desde Admin → Editar producto ("Más fotos" y "Giro 360°", con **Filas = 5**), o asígnalas
   por código con `productService.update(id, { spinRows: 5, gallery: [...], spin: [...] })`.
   Ojo: quitar fotos de la galería BORRA sus archivos; no reutilices el mismo nombre de archivo.

> La primera vista del 360° (theta 180) coincide con el ángulo de la foto principal.
