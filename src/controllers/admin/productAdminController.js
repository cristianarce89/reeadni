// CRUD de productos en el panel de administración.
const createError = require('http-errors');
const productService = require('../../services/productService');
const catalogService = require('../../services/catalogService');
const { collectErrors } = require('../../validations/helpers');

// URL de la imagen ya optimizada y guardada (Cloudinary o public/images): la deja optimizeImages
const imagePathFrom = file => file?.url ?? null;

// URLs de las fotos extra subidas. Los cuadros del 360° se ordenan por el NOMBRE del archivo
// original con "orden natural" (numeric: true): giro-2 va antes que giro-10.
// Así el admin solo tiene que nombrar las fotos en orden: giro-01.jpg, giro-02.jpg...
function extraImagesFrom(files = {}) {
  const byName = (a, b) => a.originalname.localeCompare(b.originalname, 'es', { numeric: true });
  return {
    gallery: (files.gallery || []).map(imagePathFrom),
    spin: [...(files.spin || [])].sort(byName).map(imagePathFrom)
  };
}

// Todos los archivos que llegaron en la petición (para borrarlos si el formulario tiene errores)
const allUploadedPaths = (files = {}) => Object.values(files).flat().map(imagePathFrom);

// Revisa el máximo de tomas de la galería y agrega el error a los demás
async function checkGalleryLimit(errors, productId, body, extra) {
  const total = await productService.countGalleryAfter(productId, {
    add: extra.gallery.length,
    removeIds: body.removeImageIds || []
  });
  if (total <= productService.MAX_GALLERY) return errors;
  return {
    ...errors,
    gallery: { msg: `Máximo ${productService.MAX_GALLERY} tomas extra por producto (quedarían ${total})` }
  };
}

// Los cuadros del 360° deben repartirse en filas iguales (ej: 180 cuadros / 5 filas = 36 por fila)
function checkSpinRows(errors, product, body, extra) {
  if (errors?.spinRows) return errors;
  const rows = Number(body.spinRows) || 1;
  const existing = (product?.images || []).filter(image => image.kind === 'spin').length;
  const total = extra.spin.length > 0 ? extra.spin.length : (body.removeSpin === '1' ? 0 : existing);
  if (total === 0 || total % rows === 0) return errors;
  return {
    ...errors,
    spinRows: { msg: `${total} cuadros no se reparten en ${rows} filas iguales` }
  };
}

// Datos del formulario a partir de un producto: incluye stock = { sizeId: unidades }
function formDataFrom(product) {
  const data = product.get({ plain: true });
  data.stock = Object.fromEntries(product.sizes.map(size => [size.id, size.ProductSize.stock]));
  data.sportIds = product.sports.map(sport => sport.id);
  return data;
}

// Renderiza crear/editar con las opciones de los selects (vienen de la base de datos)
async function renderForm(res, view, { status = 200, ...data }) {
  const [options, styleCodes] = await Promise.all([
    catalogService.getFormOptions(),
    productService.findStyleCodes() // sugerencias para el campo "Código de modelo"
  ]);
  res.status(status).render(`admin/products/${view}`, { ...options, styleCodes, ...data });
}

const productAdminController = {
  async index(req, res) {
    const products = await productService.findAll();
    res.render('admin/products/index', { title: 'Administrar productos | ReeadNi', products });
  },

  async showCreate(req, res) {
    await renderForm(res, 'create', { title: 'Nuevo producto | ReeadNi' });
  },

  async store(req, res) {
    const image = imagePathFrom(req.file);
    const extra = extraImagesFrom(req.files);
    const errors = checkSpinRows(await checkGalleryLimit(collectErrors(req), null, req.body, extra), null, req.body, extra);

    if (errors) {
      await Promise.all(allUploadedPaths(req.files).map(productService.removeImageFile));
      return renderForm(res, 'create', {
        status: 422, title: 'Nuevo producto | ReeadNi', errors, old: req.body
      });
    }

    // Sin casillas marcadas el campo no llega: [] = sin tipo
    await productService.create({ ...req.body, sportIds: req.body.sportIds || [], image, ...extra });
    res.redirect('/admin/products');
  },

  async showEdit(req, res) {
    const product = await productService.findById(req.params.id);
    if (!product) throw createError(404, 'Producto no encontrado');

    await renderForm(res, 'edit', {
      title: `Editar ${product.name} | ReeadNi`,
      product,
      old: formDataFrom(product) // el formulario arranca con los datos actuales
    });
  },

  async update(req, res) {
    const product = await productService.findById(req.params.id);
    if (!product) throw createError(404, 'Producto no encontrado');

    const image = imagePathFrom(req.file);
    const extra = extraImagesFrom(req.files);
    const errors = checkSpinRows(await checkGalleryLimit(collectErrors(req), product.id, req.body, extra), product, req.body, extra);

    if (errors) {
      await Promise.all(allUploadedPaths(req.files).map(productService.removeImageFile));
      return renderForm(res, 'edit', {
        status: 422, title: `Editar ${product.name} | ReeadNi`, product, errors, old: req.body
      });
    }

    // Si no se subió imagen nueva, se conserva la actual. Sin tallas marcadas = stock vacío
    await productService.update(product.id, {
      ...req.body,
      stock: req.body.stock || {},
      sportIds: req.body.sportIds || [], // sin casillas marcadas = quitarle todos los tipos
      ...(image && { image }),
      ...extra,
      removeSpin: req.body.removeSpin === '1'
    });
    res.redirect('/admin/products');
  },

  async destroy(req, res) {
    const deleted = await productService.remove(req.params.id);
    if (!deleted) throw createError(404, 'Producto no encontrado');
    res.redirect('/admin/products');
  }
};

module.exports = productAdminController;
