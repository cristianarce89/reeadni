// Subida de imágenes en 2 pasos, reutilizable para productos y usuarios:
//  1. createUploader (Multer) recibe el archivo y lo deja en una carpeta TEMPORAL del sistema.
//  2. optimizeImages (sharp) lo convierte a WebP, lo achica y lo guarda donde toca con
//     imageStorage (Cloudinary en producción, public/images en tu PC). Deja la URL en file.url.
const os = require('os');
const path = require('path');
const fs = require('fs/promises');
const crypto = require('crypto');
const multer = require('multer');
const sharp = require('sharp');
const imageStorage = require('../services/imageStorage');

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const MAX_SIZE_MB = 2;

// sharp guarda en caché los archivos que abre. En Windows eso deja el archivo "en uso"
// y no se puede borrar el temporal después de convertirlo: desactivamos la caché.
sharp.cache(false);

// folder: 'products' o 'users' (subcarpeta en public/images o en Cloudinary)
function createUploader(folder) {
  const storage = multer.diskStorage({
    // Carpeta temporal: el archivo original (sin optimizar) nunca queda publicado
    destination: os.tmpdir(),
    filename: (req, file, cb) => {
      file.folder = folder; // optimizeImages lo usa para saber dónde guardar
      // Nombre único e impredecible
      cb(null, `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${path.extname(file.originalname).toLowerCase()}`);
    }
  });

  return multer({
    storage,
    limits: { fileSize: MAX_SIZE_MB * 1024 * 1024 },
    fileFilter: (req, file, cb) => {
      if (ALLOWED_TYPES.includes(file.mimetype)) return cb(null, true);
      // No lanzamos error: lo marcamos y la validación lo muestra junto a los demás
      req.fileValidationError = 'La imagen debe ser JPG, PNG, WEBP o GIF';
      cb(null, false);
    }
  });
}

/**
 * Optimiza un archivo subido y lo guarda en su destino final.
 * - rotate(): endereza las fotos de celular según su orientación (dato EXIF).
 * - resize(): solo achica, nunca agranda (withoutEnlargement).
 * - Al re-codificar se descartan los metadatos: así no se publica, por ejemplo,
 *   la ubicación GPS con la que el celular guardó la foto.
 * Deja en file.url la dirección con la que se mostrará (la que se guarda en MySQL).
 */
async function processFile(file, resize) {
  const isGif = file.mimetype === 'image/gif';
  const buffer = await sharp(file.path, { animated: isGif }) // animated: un GIF animado sigue animado
    .rotate()
    .resize({ ...resize, withoutEnlargement: true })
    .webp({ quality: 82 })
    .toBuffer();

  const name = path.parse(file.filename).name;
  file.url = await imageStorage.save(buffer, file.folder, name);
  file.mimetype = 'image/webp';
  file.size = buffer.length;
}

/**
 * Middleware que va DESPUÉS de multer: optimiza y guarda todo lo que se subió.
 * sizes: medida máxima por campo del formulario; "default" para los que no estén.
 *   optimizeImages({ default: { width: 1600 }, spin: { width: 1200 } })
 * Si una imagen no se puede leer (archivo dañado o que no es imagen aunque lo diga),
 * se descarta y se marca req.fileValidationError para que el formulario muestre el error.
 */
function optimizeImages(sizes = {}) {
  return async (req, res, next) => {
    // req.file (single) y req.files (fields) pueden apuntar al MISMO objeto: un Set evita repetir
    const files = new Set([req.file, ...Object.values(req.files || {}).flat()].filter(Boolean));

    const failed = new Set();
    const queue = [...files];
    // De a 4 a la vez: rápido sin llenar la memoria (un giro 360° puede traer 180 fotos)
    const worker = async () => {
      for (let file = queue.shift(); file; file = queue.shift()) {
        try {
          await processFile(file, sizes[file.fieldname] || sizes.default || { width: 1600 });
        } catch (error) {
          console.warn(`No se pudo procesar ${file.originalname}: ${error.message}`);
          failed.add(file);
        } finally {
          await fs.unlink(file.path).catch(() => {}); // el temporal ya no hace falta
        }
      }
    };
    await Promise.all(Array.from({ length: 4 }, worker));

    if (failed.size > 0) {
      req.fileValidationError = 'No pudimos procesar una de las imágenes. Prueba con otro archivo JPG, PNG o WEBP';
      if (failed.has(req.file)) req.file = undefined;
      for (const field of Object.keys(req.files || {})) {
        req.files[field] = req.files[field].filter(file => !failed.has(file));
      }
    }
    next();
  };
}

module.exports = { createUploader, optimizeImages, MAX_SIZE_MB };
