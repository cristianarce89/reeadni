// Trae al proyecto las imágenes alojadas afuera (postimg) y las optimiza.
//
// Por qué: postimg tardaba de 0,5 a 6 segundos POR IMAGEN (aunque pesara 8 KB); servidas desde
// nuestro propio servidor tardan milisegundos. Además las convertimos a WebP y al tamaño en que
// realmente se muestran: un PNG de 300 KB para una tarjeta pequeña queda en unos 20-40 KB.
//
// Uso (desde la raíz del proyecto, con MySQL encendido):
//   node tools/optimize-images.js
// Resultado:
//   public/images/site/*.webp                 las imágenes optimizadas
//   src/database/seeders/data/local-images.json  tabla "URL externa -> ruta local" (la usa el seeder 07)
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
const { sequelize } = require('../src/database/models');

const ROOT = path.join(__dirname, '..');
const OUT_DIR = path.join(ROOT, 'public', 'images', 'site');
const MAP_FILE = path.join(ROOT, 'src', 'database', 'seeders', 'data', 'local-images.json');
const EXTERNAL = /https:\/\/i\.postimg\.cc\/[^'"\s)]+/g;

// Ancho máximo según el uso: no tiene sentido guardar más píxeles de los que se muestran
// (el doble del tamaño en pantalla, para que se vea nítido en pantallas de alta densidad)
const WIDTHS = { product: 900, logo: 500, photo: 1600 };

// Todos los archivos .js/.ejs de src (configuración, vistas y seeders)
function sourceFiles(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return sourceFiles(full);
    return /\.(js|ejs)$/.test(entry.name) ? [full] : [];
  });
}

async function collectUrls() {
  const kinds = new Map(); // url -> 'product' | 'logo' | 'photo'
  const query = async sql => (await sequelize.query(sql))[0];

  for (const { url } of await query('SELECT image AS url FROM products')) kinds.set(url, 'product');
  for (const { url } of await query('SELECT url FROM product_images')) kinds.set(url, 'product');
  for (const { url } of await query('SELECT logo AS url FROM brands')) kinds.set(url, 'logo');
  for (const { url } of await query('SELECT image AS url FROM categories')) kinds.set(url, 'photo');
  for (const { url } of await query('SELECT image AS url FROM sports')) kinds.set(url, 'photo');

  for (const file of sourceFiles(path.join(ROOT, 'src'))) {
    const text = fs.readFileSync(file, 'utf8');
    for (const [url] of text.matchAll(EXTERNAL)) {
      if (!kinds.has(url)) kinds.set(url, /logo/i.test(url) ? 'logo' : 'photo');
    }
  }
  return [...kinds].filter(([url]) => url && EXTERNAL.test(url) && (EXTERNAL.lastIndex = 0, true));
}

// "https://i.postimg.cc/HL6kx4Y1/2.jpg" -> "hl6kx4y1-2.webp" (el código de la carpeta evita choques de nombre)
function localName(url) {
  const [, folder, file] = new URL(url).pathname.split('/');
  return `${folder}-${path.parse(file).name}`.toLowerCase().replace(/[^a-z0-9-]/g, '-') + '.webp';
}

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  fs.mkdirSync(path.dirname(MAP_FILE), { recursive: true });
  const map = fs.existsSync(MAP_FILE) ? JSON.parse(fs.readFileSync(MAP_FILE, 'utf8')) : {};
  let before = 0;
  let after = 0;

  for (const [url, kind] of await collectUrls()) {
    const name = localName(url);
    const target = path.join(OUT_DIR, name);
    const response = await fetch(url);
    if (!response.ok) { console.warn(`✖ ${url}: ${response.status}`); continue; }
    const original = Buffer.from(await response.arrayBuffer());

    // rotate() respeta la orientación de las fotos de celular; withoutEnlargement no agranda las pequeñas
    await sharp(original)
      .rotate()
      .resize({ width: WIDTHS[kind], withoutEnlargement: true })
      .webp({ quality: kind === 'photo' ? 78 : 82, alphaQuality: 90 })
      .toFile(target);

    const size = fs.statSync(target).size;
    before += original.length;
    after += size;
    map[url] = `/images/site/${name}`;
    console.log(`✔ ${(original.length / 1024).toFixed(0).padStart(4)} KB → ${(size / 1024).toFixed(0).padStart(3)} KB  ${kind.padEnd(7)} ${name}`);
  }

  fs.writeFileSync(MAP_FILE, JSON.stringify(map, null, 2) + '\n');
  console.log(`\nTotal: ${(before / 1024).toFixed(0)} KB → ${(after / 1024).toFixed(0)} KB (${Math.round((1 - after / before) * 100)} % menos)`);
  await sequelize.close();
}

main().catch(error => { console.error(error); process.exit(1); });
