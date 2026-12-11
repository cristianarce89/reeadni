// Dónde se guardan las imágenes subidas (productos y fotos de perfil).
//  - Con CLOUDINARY_URL (producción): en Cloudinary. El disco de Render se borra en cada deploy
//    o reinicio; Cloudinary guarda las fotos para siempre y las sirve desde su CDN.
//  - Sin CLOUDINARY_URL (tu PC): en public/images/<carpeta>, como siempre. No gasta créditos.
// El resto de la app solo usa save() y remove(): no le importa dónde quedó cada foto.
const path = require('path');
const fs = require('fs/promises');
const cloudinary = require('cloudinary').v2; // lee CLOUDINARY_URL del entorno por sí solo

const useCloud = Boolean(process.env.CLOUDINARY_URL);
const CLOUD_ROOT = 'reeadni'; // carpeta raíz en Cloudinary: reeadni/products, reeadni/users
const PUBLIC_DIR = path.join(__dirname, '..', '..', 'public');

/**
 * Guarda una imagen ya optimizada (WebP) y devuelve la URL con la que se mostrará.
 * folder: 'products' | 'users'. name: nombre sin extensión (único).
 */
async function save(buffer, folder, name) {
  if (!useCloud) {
    const dir = path.join(PUBLIC_DIR, 'images', folder);
    await fs.mkdir(dir, { recursive: true }); // por si la carpeta no existe (repo recién clonado)
    await fs.writeFile(path.join(dir, `${name}.webp`), buffer);
    return `/images/${folder}/${name}.webp`;
  }

  // upload_stream recibe los bytes directamente (no hace falta un archivo en disco)
  const result = await new Promise((resolve, reject) => {
    cloudinary.uploader
      .upload_stream({ folder: `${CLOUD_ROOT}/${folder}`, public_id: name, resource_type: 'image' },
        (error, uploaded) => (error ? reject(error) : resolve(uploaded)))
      .end(buffer);
  });
  return result.secure_url; // https://res.cloudinary.com/<cuenta>/image/upload/v123/reeadni/products/<name>.webp
}

// De una URL de Cloudinary saca el "public_id" (reeadni/products/<name>), que es lo que pide destroy()
function cloudPublicId(url, folder) {
  const match = url.match(new RegExp(`/image/upload/(?:v\\d+/)?(${CLOUD_ROOT}/${folder}/[^.]+)\\.\\w+$`));
  return match?.[1];
}

/**
 * Borra una imagen subida. Solo toca lo que esta app subió a esa carpeta:
 * nunca las fotos del catálogo inicial (/images/site/...) ni enlaces externos.
 * Si falla, solo lo avisa en la consola: un archivo que sobra no debe romper la página.
 */
async function remove(url, folder) {
  if (!url) return;
  try {
    if (url.startsWith(`/images/${folder}/`)) {
      await fs.rm(path.join(PUBLIC_DIR, url), { force: true });
      return;
    }
    const publicId = useCloud && url.includes('res.cloudinary.com') && cloudPublicId(url, folder);
    if (publicId) await cloudinary.uploader.destroy(publicId, { resource_type: 'image' });
  } catch (error) {
    console.warn(`No se pudo borrar ${url}: ${error.code || error.message}`);
  }
}

module.exports = { save, remove, useCloud };
