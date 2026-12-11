// Comportamiento del header: menú lateral en móvil, búsqueda desplegable y
// header que se esconde al bajar y reaparece al subir.

// ---------- Menú lateral (móvil) ----------
const drawer = document.querySelector('[data-drawer]');
const openButton = document.querySelector('[data-menu-open]');

function setMenu(open) {
  document.body.classList.toggle('menu-open', open); // el CSS muestra panel y fondo oscuro
  openButton.setAttribute('aria-expanded', String(open));
  if (open) {
    drawer.querySelector('a, button')?.focus(); // el foco entra al menú (teclado y lectores)
  } else {
    openButton.focus(); // al cerrar, el foco vuelve al botón que lo abrió
  }
}

openButton?.addEventListener('click', () => setMenu(true));
document.querySelectorAll('[data-menu-close]').forEach(element => {
  element.addEventListener('click', () => setMenu(false));
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && document.body.classList.contains('menu-open')) setMenu(false);
});

// ---------- Búsqueda desplegable (móvil) ----------
const searchToggle = document.querySelector('[data-search-toggle]');
const searchForm = document.getElementById('site-search');

searchToggle?.addEventListener('click', () => {
  const open = searchForm.classList.toggle('is-open');
  searchToggle.setAttribute('aria-expanded', String(open));
  if (open) searchForm.querySelector('input').focus();
});

// ---------- Header que se esconde al bajar ----------
// Al bajar se oculta (deja ver más contenido); al subir aparece (el usuario busca el menú).
const header = document.querySelector('[data-site-header]');
let lastScroll = window.scrollY;
let ticking = false;

function onScroll() {
  const current = window.scrollY;
  const goingDown = current > lastScroll;
  // No se esconde cerca del inicio de la página, ni si hay un menú abierto
  const keepVisible = current < 120 || header.matches(':focus-within');
  header.classList.toggle('is-hidden', goingDown && !keepVisible);
  header.classList.toggle('is-scrolled', current > 0); // sombra cuando hay contenido debajo
  lastScroll = current;
  ticking = false;
}

// requestAnimationFrame: calcula como máximo una vez por cuadro de pantalla,
// en vez de cientos de veces por segundo mientras se hace scroll
window.addEventListener('scroll', () => {
  if (!ticking) {
    window.requestAnimationFrame(onScroll);
    ticking = true;
  }
}, { passive: true });
