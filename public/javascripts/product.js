// Detalle de producto: colores, aviso de últimas unidades, guía de tallas, barra fija en móvil
// y mini carrito.
//
// IMPORTANTE: al elegir otro color, el contenido de <main> se REEMPLAZA por el del otro producto.
// Un listener pegado a un elemento (input.addEventListener) se pierde cuando ese elemento se borra.
// Por eso casi todo usa DELEGACIÓN: los listeners van en `document`, que nunca cambia, y
// revisan en qué elemento ocurrió el evento (event.target.closest(...)).

const miniCart = document.querySelector('[data-mini-cart]');   // fuera de <main>: no se reemplaza
const guide = document.querySelector('[data-size-guide]');     // fuera de <main>: no se reemplaza
const $ = selector => document.querySelector(selector);         // atajo: busca siempre en la página ACTUAL

// ---------- ¡Últimas unidades! ----------
// Cada talla trae su stock en data-stock. Al elegirla, si quedan pocas, mostramos el aviso.
// aria-live en el párrafo hace que el lector de pantalla lo lea.
document.addEventListener('change', event => {
  const input = event.target.closest('input[name="sizeId"]');
  if (!input) return;
  const lowStock = $('[data-low-stock]');
  const threshold = Number(lowStock.dataset.threshold || 3);
  const stock = Number(input.dataset.stock);
  lowStock.textContent = stock <= threshold
    ? `¡${stock === 1 ? 'Última unidad' : `Últimas ${stock} unidades`} en talla ${input.dataset.size}!`
    : '';
});

// ---------- Guía de tallas (<dialog>) ----------
// showModal() abre la ventana encima de todo, bloquea el fondo y la cierra con Escape
document.addEventListener('click', event => {
  if (event.target.closest('[data-size-guide-open]')) guide.showModal();
});
$('[data-size-guide-close]')?.addEventListener('click', () => guide.close());
guide?.addEventListener('click', event => {
  if (event.target === guide) guide.close(); // clic en el fondo oscuro
});

// ---------- Barra fija en móvil ----------
// IntersectionObserver avisa cuando un elemento entra o sale de la pantalla, sin calcular
// posiciones en cada scroll. Si el botón principal ya pasó (quedó arriba), mostramos la barra.
// Se vuelve a llamar después de cambiar de color (el botón y la barra son nuevos).
let buyBarObserver;
function setupBuyBar() {
  buyBarObserver?.disconnect();
  const bar = $('[data-buy-bar]');
  const addButton = $('[data-add-button]');
  if (!bar || !addButton) return;

  buyBarObserver = new IntersectionObserver(([entry]) => {
    const passed = !entry.isIntersecting && entry.boundingClientRect.top < 0;
    bar.classList.toggle('is-visible', passed);
    bar.setAttribute('aria-hidden', String(!passed));
    bar.querySelector('button').tabIndex = passed ? 0 : -1;
  });
  buyBarObserver.observe(addButton);
}
setupBuyBar();

// ---------- Mini carrito ----------
// Intercepta "Agregar al carrito": en vez de navegar a /cart, envía el formulario con fetch
// pidiendo JSON y muestra lo agregado en un panel. Sin JavaScript, el formulario funciona normal.
function updateHeaderBadge(count) {
  document.querySelectorAll('a[href="/cart"].icon-btn').forEach(link => {
    let badge = link.querySelector('.cart-badge');
    if (!badge) {
      badge = document.createElement('span');
      badge.className = 'cart-badge';
      link.append(badge);
    }
    badge.textContent = count;
    link.setAttribute('aria-label', `Carrito (${count} productos)`);
    badge.animate([{ transform: 'scale(1.5)' }, { transform: 'scale(1)' }], { duration: 300 }); // "salta"
  });
}

function fillMiniCart({ item, cartCount }) {
  const set = (selector, text) => { miniCart.querySelector(selector).textContent = text; };
  miniCart.querySelector('[data-mini-image]').src = item.image;
  set('[data-mini-name]', item.name);
  set('[data-mini-brand]', item.brand);
  set('[data-mini-size]', item.size);
  set('[data-mini-price]', item.price);
  set('[data-mini-count]', cartCount);
}

document.addEventListener('submit', async event => {
  const form = event.target;
  if (form.id !== 'purchase-form' || !miniCart) return;
  event.preventDefault();

  const button = form.querySelector('[data-add-button]');
  button.disabled = true;
  button.textContent = 'Agregando…';

  try {
    const response = await fetch(form.action, {
      method: 'POST',
      headers: { Accept: 'application/json' }, // así el servidor responde JSON y no redirige
      body: new URLSearchParams(new FormData(form))
    });
    const data = await response.json();

    if (!response.ok) {
      $('[data-low-stock]').textContent = data.error; // ej: "Solo quedan 2 unidades en talla 42"
      return;
    }
    fillMiniCart(data);
    updateHeaderBadge(data.cartCount);
    miniCart.showModal();
  } catch {
    form.submit(); // si algo falla (sin conexión, error del servidor), envío normal
  } finally {
    button.disabled = false;
    button.textContent = 'Agregar al carrito';
  }
});

miniCart?.querySelectorAll('[data-mini-close]').forEach(element => {
  element.addEventListener('click', () => miniCart.close());
});
miniCart?.addEventListener('click', event => {
  if (event.target === miniCart) miniCart.close();
});

// ---------- Colores ----------
// Cada miniatura es un enlace a la página del otro color. Con JavaScript:
//  1. Al pasar el mouse: la foto grande y el nombre del color se previsualizan.
//  2. Al hacer clic: descargamos esa página con fetch y cambiamos SOLO el producto
//     (galería, nombre, precio, tallas...) sin recargar. La URL cambia con history.pushState,
//     así se puede compartir el enlace y el botón "atrás" del navegador funciona.
const pageCache = new Map(); // url -> HTML ya descargado (el clic tras el hover es instantáneo)

function fetchPage(url) {
  if (!pageCache.has(url)) {
    const request = fetch(url).then(response => {
      if (!response.ok) throw new Error(response.status);
      return response.text();
    });
    request.catch(() => pageCache.delete(url)); // si falla, que se pueda reintentar
    pageCache.set(url, request);
  }
  return pageCache.get(url);
}

// Previsualización (solo con mouse: en celular no existe "pasar por encima")
document.addEventListener('pointerover', event => {
  const link = event.target.closest('[data-color-link]');
  if (!link || event.pointerType !== 'mouse') return;
  previewPhoto(link.dataset.image);
  $('[data-color-name]').textContent = link.dataset.color;
  fetchPage(link.href); // la descargamos de una vez, por si hace clic
});

document.addEventListener('pointerout', event => {
  const link = event.target.closest('[data-color-link]');
  if (!link || link.contains(event.relatedTarget)) return; // sigue dentro de la miniatura
  restoreView();
  $('[data-color-name]').textContent = $('.swatch.is-active')?.dataset.color || '';
});

// Reemplaza el producto actual por el de `url`
async function showColor(url, { push = true } = {}) {
  const html = await fetchPage(url);
  // DOMParser convierte el texto HTML en un documento que podemos recorrer con querySelector
  const nextPage = new DOMParser().parseFromString(html, 'text/html');

  const swap = () => {
    $('main').replaceWith(nextPage.querySelector('main'));
    const oldBar = $('[data-buy-bar]');
    const newBar = nextPage.querySelector('[data-buy-bar]');
    if (oldBar && newBar) oldBar.replaceWith(newBar);
    else if (oldBar) oldBar.remove();                 // el nuevo color está agotado: sin barra
    else if (newBar) $('main').after(newBar);
    document.title = nextPage.title;
    setupBuyBar();
    initSpin(); // el visor del otro color llega con su propia fila y columna iniciales
  };

  // View Transitions: el navegador hace un fundido suave entre el antes y el después.
  // Si el navegador no lo soporta, cambiamos directamente.
  if (document.startViewTransition) document.startViewTransition(swap);
  else swap();

  if (push) history.pushState({ productUrl: url }, '', url);
}

document.addEventListener('click', async event => {
  const link = event.target.closest('[data-color-link]');
  // Ctrl/Cmd + clic = abrir en otra pestaña: dejamos que el navegador lo haga normal
  if (!link || event.ctrlKey || event.metaKey || event.shiftKey) return;
  event.preventDefault();
  if (link.classList.contains('is-active')) return;
  try {
    await showColor(link.href);
  } catch {
    location.href = link.href; // si algo falla, navegación normal
  }
});

// Botón "atrás" / "adelante" del navegador: mostramos el producto de esa URL
history.replaceState({ productUrl: location.href }, '');
window.addEventListener('popstate', event => {
  if (event.state?.productUrl) {
    showColor(event.state.productUrl, { push: false }).catch(() => location.reload());
  }
});

// ---------- Galería: vistas, flechas y miniaturas ----------
// La "vista actual" se guarda en el HTML (data-current en [data-gallery]). Así, cuando <main>
// se reemplaza al cambiar de color, el estado nuevo viene limpio y no hay variables viejas.
const gallery = () => $('[data-gallery]');
const thumbs = () => [...document.querySelectorAll('[data-gallery-thumb]')];

function showView(index) {
  const items = thumbs();
  if (items.length === 0) return;
  const next = (index + items.length) % items.length; // % hace que después de la última vuelva a la primera
  const thumb = items[next];
  gallery().dataset.current = next;

  const isSpin = thumb.dataset.type === 'spin';
  $('[data-gallery-photo]').hidden = isSpin;
  if ($('[data-spin]')) $('[data-spin]').hidden = !isSpin;
  if (!isSpin) setPhoto(thumb.getAttribute('href'));

  items.forEach(item => item.setAttribute('aria-current', String(item === thumb)));
  // Desplaza SOLO la fila de miniaturas para que la activa se vea.
  // (scrollIntoView también movería la página entera hacia arriba o abajo)
  const row = thumb.closest('.gallery__thumbs');
  const left = thumb.offsetLeft - row.offsetLeft;
  if (left < row.scrollLeft || left + thumb.offsetWidth > row.scrollLeft + row.clientWidth) {
    row.scrollTo({ left: left - row.clientWidth / 2 + thumb.offsetWidth / 2, behavior: 'smooth' });
  }
}

function setPhoto(url) {
  const photo = $('[data-gallery-photo]');
  const img = photo.querySelector('img');
  if (img.getAttribute('src') === url) return;
  // Reemplazamos la <img> por una nueva: así se repite la animación de aparición
  const fresh = img.cloneNode();
  fresh.src = url;
  fresh.style.transformOrigin = '';
  img.replaceWith(fresh);
  photo.classList.remove('is-zooming');
}

const currentView = () => Number(gallery()?.dataset.current || 0);

// Usados por la previsualización de colores (más arriba)
function previewPhoto(url) {
  $('[data-gallery-photo]').hidden = false;
  if ($('[data-spin]')) $('[data-spin]').hidden = true;
  setPhoto(url);
}
function restoreView() {
  if (thumbs().length > 0) showView(currentView());
  else setPhoto(JSON.parse(gallery().dataset.photos)[0]);
}

document.addEventListener('click', event => {
  const thumb = event.target.closest('[data-gallery-thumb]');
  if (thumb) {
    event.preventDefault(); // sin JavaScript el enlace abre la foto; con JavaScript la mostramos aquí
    showView(Number(thumb.dataset.galleryThumb));
    return;
  }
  const arrow = event.target.closest('[data-gallery-step]');
  if (arrow) showView(currentView() + Number(arrow.dataset.galleryStep));
});

// ---------- Giro 360° (horizontal y, si hay varias filas, también vertical) ----------
// Los cuadros son una "rejilla": cada FILA es una altura de cámara (de arriba hasta la suela)
// y cada COLUMNA un ángulo alrededor del tenis. Vienen fila por fila en data-frames:
//   cuadro = fila * columnas + columna
// Al arrastrar: lo horizontal cambia la columna (gira) y lo vertical la fila (se inclina).
// Pointer Events (pointerdown/move/up) sirven igual para mouse, dedo y lápiz.
// El estado (fila y columna actuales) vive en el propio elemento (dataset): al cambiar de
// color, el visor nuevo llega con sus valores iniciales.
const drag = { active: false, startX: 0, startY: 0, startRow: 0, startCol: 0 };
const preloaded = new Set();

function spinInfo(spin) {
  const frames = JSON.parse(spin.dataset.frames);
  const rows = Number(spin.dataset.rows || 1);
  return {
    frames,
    rows,
    cols: frames.length / rows,
    row: Number(spin.dataset.row ?? spin.dataset.startRow ?? 0),
    col: Number(spin.dataset.col || 0)
  };
}

// Descarga los cuadros por adelantado (primero la fila actual): si no, el giro "parpadea"
function preloadFrames(spin) {
  if (preloaded.has(spin)) return;
  preloaded.add(spin);
  const { frames, cols, row } = spinInfo(spin);
  const currentRow = frames.slice(row * cols, (row + 1) * cols);
  [...currentRow, ...frames.filter(url => !currentRow.includes(url))].forEach(url => { new Image().src = url; });
}

function setFrame(spin, row, col) {
  const info = spinInfo(spin);
  const nextRow = Math.min(info.rows - 1, Math.max(0, row));      // la fila NO da la vuelta: se detiene
  const nextCol = ((col % info.cols) + info.cols) % info.cols;    // la columna sí da la vuelta (también con negativos)
  spin.dataset.row = nextRow;
  spin.dataset.col = nextCol;
  spin.querySelector('[data-spin-frame]').src = info.frames[nextRow * info.cols + nextCol];
  // Deshabilita ▲ en la fila de arriba y ▼ en la de abajo
  spin.querySelectorAll('[data-spin-tilt]').forEach(button => {
    const step = Number(button.dataset.spinTilt);
    button.disabled = (step < 0 && nextRow === 0) || (step > 0 && nextRow === info.rows - 1);
  });
}

document.addEventListener('pointerover', event => {
  const spin = event.target.closest('[data-spin]');
  if (spin) preloadFrames(spin);
});

document.addEventListener('pointerdown', event => {
  const spin = event.target.closest('[data-spin]');
  if (!spin || event.target.closest('button')) return; // los botones ▲▼ no inician arrastre
  preloadFrames(spin);
  const { row, col } = spinInfo(spin);
  Object.assign(drag, { active: true, startX: event.clientX, startY: event.clientY, startRow: row, startCol: col });
  spin.setPointerCapture(event.pointerId); // seguimos recibiendo el movimiento aunque salga del cuadro
  spin.classList.add('is-dragging', 'was-used');
});

document.addEventListener('pointermove', event => {
  const spin = event.target.closest('[data-spin]');
  if (!drag.active || !spin) return;
  const { cols, rows } = spinInfo(spin);
  // Arrastrar el ancho completo = una vuelta entera; el alto completo = de arriba a la suela
  const pixelsPerCol = spin.clientWidth / cols;
  const pixelsPerRow = spin.clientHeight / (rows + 1);
  const movedCols = Math.round((event.clientX - drag.startX) / pixelsPerCol);
  const movedRows = Math.round((event.clientY - drag.startY) / pixelsPerRow);
  // Arrastrar a la derecha gira hacia la derecha; arrastrar hacia abajo muestra la parte de ARRIBA
  setFrame(spin, drag.startRow - movedRows, drag.startCol - movedCols);
});

document.addEventListener('pointerup', () => {
  drag.active = false;
  $('[data-spin]')?.classList.remove('is-dragging');
});

// Botones ▲▼ (sobre todo para celular: ahí deslizar en vertical hace scroll de la página)
document.addEventListener('click', event => {
  const button = event.target.closest('[data-spin-tilt]');
  if (!button) return;
  const spin = button.closest('[data-spin]');
  const { row, col } = spinInfo(spin);
  preloadFrames(spin);
  spin.classList.add('was-used');
  setFrame(spin, row + Number(button.dataset.spinTilt), col);
});

// Teclado: con el visor enfocado, ← → giran y ↑ ↓ inclinan
document.addEventListener('keydown', event => {
  const spin = event.target.closest?.('[data-spin]');
  const moves = { ArrowLeft: [0, 1], ArrowRight: [0, -1], ArrowUp: [-1, 0], ArrowDown: [1, 0] };
  if (!spin || !moves[event.key]) return;
  event.preventDefault(); // que las flechas no hagan scroll de la página
  const { row, col } = spinInfo(spin);
  const [dRow, dCol] = moves[event.key];
  spin.classList.add('was-used');
  setFrame(spin, row + dRow, col + dCol);
});

// Estado inicial de los botones ▲▼ (y de nuevo cada vez que llega un visor nuevo al cambiar de color)
function initSpin() {
  const spin = $('[data-spin]');
  if (spin) { const { row, col } = spinInfo(spin); setFrame(spin, row, col); }
}
initSpin();

// ---------- Zoom en la misma foto ----------
// Con el MOUSE: al entrar en la foto se acerca 2.4x y, mientras lo mueves, el acercamiento va
// hacia esa zona (cambiamos transform-origin: el punto desde donde "crece" la imagen).
// Con el DEDO (celular): un toque acerca en ese punto, arrastrar recorre la foto, otro toque aleja.
function zoomOrigin(zone, event) {
  const box = zone.getBoundingClientRect();
  // Posición del puntero dentro de la foto en % (0% = borde izquierdo / arriba, 100% = derecho / abajo)
  const x = Math.min(100, Math.max(0, ((event.clientX - box.left) / box.width) * 100));
  const y = Math.min(100, Math.max(0, ((event.clientY - box.top) / box.height) * 100));
  zone.querySelector('img').style.transformOrigin = `${x}% ${y}%`;
}

function stopZoom(zone) {
  zone.classList.remove('is-zooming');
}

document.addEventListener('pointermove', event => {
  const zone = event.target.closest('[data-zoom]');
  if (!zone) return;
  if (event.pointerType === 'mouse') {
    zone.classList.add('is-zooming');
    zoomOrigin(zone, event);
  } else if (zone.classList.contains('is-zooming')) {
    zoomOrigin(zone, event); // dedo con zoom activo: recorrer la foto
  }
});

// pointerout + relatedTarget: el mouse salió de la foto (no solo pasó a un elemento hijo)
document.addEventListener('pointerout', event => {
  const zone = event.target.closest('[data-zoom]');
  if (zone && event.pointerType === 'mouse' && !zone.contains(event.relatedTarget)) stopZoom(zone);
});

document.addEventListener('pointerup', event => {
  const zone = event.target.closest('[data-zoom]');
  if (!zone || event.pointerType === 'mouse') return;
  zoomOrigin(zone, event);
  zone.classList.toggle('is-zooming'); // toque: acercar / alejar
});
