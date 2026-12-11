// Catálogo: panel de filtros en móvil y botón "Cargar más".

// ---------- Panel de filtros (móvil) ----------
const openFilters = document.querySelector('[data-filters-open]');

function setFilters(open) {
  document.body.classList.toggle('filters-open', open);
  openFilters?.setAttribute('aria-expanded', String(open));
  if (!open) openFilters?.focus();
}

openFilters?.addEventListener('click', () => setFilters(true));
document.querySelectorAll('[data-filters-close]').forEach(element => {
  element.addEventListener('click', () => setFilters(false));
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && document.body.classList.contains('filters-open')) setFilters(false);
});

// ---------- Cargar más ----------
// Pide la página siguiente COMPLETA (la misma que vería sin JavaScript), saca de ella
// las tarjetas y las agrega a la grilla. Así no hace falta una ruta especial en el servidor.
// Delegación de eventos: escuchamos en el documento y no en la caja, porque la caja se
// REEMPLAZA en cada carga (un escuchador pegado a la caja vieja dejaría de funcionar)
const grid = document.querySelector('[data-product-grid]');

document.addEventListener('click', async event => {
  const link = event.target.closest('[data-load-more]');
  if (!link) return;
  const box = link.closest('[data-load-more-box]');
  event.preventDefault(); // con JavaScript no navegamos: traemos los productos

  link.setAttribute('aria-busy', 'true');
  link.textContent = 'Cargando…';

  try {
    const response = await fetch(link.href);
    if (!response.ok) throw new Error(response.statusText);
    // DOMParser convierte el texto HTML en un documento que podemos recorrer con querySelector
    const page = new DOMParser().parseFromString(await response.text(), 'text/html');

    const newItems = page.querySelectorAll('[data-product-grid] > li');
    newItems.forEach(item => grid.append(item));
    newItems[0]?.querySelector('a')?.focus({ preventScroll: true }); // teclado: sigue donde llegó lo nuevo

    // La página nueva trae su propio contador y su propio enlace "Cargar más" (o ninguno)
    box.replaceWith(page.querySelector('[data-load-more-box]'));
  } catch {
    // Si falla la petición, navegamos de forma normal a la página siguiente
    window.location.href = link.href;
  }
});
