// Carruseles de producto (CSS scroll-snap) + pestañas accesibles.
// Sin JavaScript igual funcionan: el carrusel se desliza y se ve la primera pestaña.

// ---------- Flechas ← → ----------
// Mueven el carrusel VISIBLE casi una "pantalla" de tarjetas
function visibleRail(section) {
  return section.querySelector('.tab-panel:not([hidden]) [data-rail]') || section.querySelector('[data-rail]');
}

// Desactiva la flecha cuando ya no hay más hacia ese lado
function updateButtons(section) {
  const rail = visibleRail(section);
  const prev = section.querySelector('[data-rail-prev]');
  const next = section.querySelector('[data-rail-next]');
  if (!rail || !prev || !next) return;
  prev.disabled = rail.scrollLeft <= 1;
  next.disabled = rail.scrollLeft + rail.clientWidth >= rail.scrollWidth - 1;
}

document.querySelectorAll('[data-tabs]').forEach(section => {
  section.querySelector('[data-rail-prev]')?.addEventListener('click', () => {
    const rail = visibleRail(section);
    rail.scrollBy({ left: -rail.clientWidth * 0.9, behavior: 'smooth' });
  });
  section.querySelector('[data-rail-next]')?.addEventListener('click', () => {
    const rail = visibleRail(section);
    rail.scrollBy({ left: rail.clientWidth * 0.9, behavior: 'smooth' });
  });
  section.querySelectorAll('[data-rail]').forEach(rail => {
    rail.addEventListener('scroll', () => updateButtons(section), { passive: true });
  });
  updateButtons(section);

  // ---------- Pestañas ----------
  const tabs = [...section.querySelectorAll('[role="tab"]')];

  function select(tab) {
    tabs.forEach(other => {
      const selected = other === tab;
      other.setAttribute('aria-selected', String(selected));
      other.tabIndex = selected ? 0 : -1; // solo la pestaña activa recibe Tab
      document.getElementById(other.getAttribute('aria-controls')).hidden = !selected;
    });
    tab.focus();
    updateButtons(section);
  }

  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => select(tab));
    // Patrón accesible: con ← → se cambia de pestaña desde el teclado
    tab.addEventListener('keydown', event => {
      if (event.key === 'ArrowRight') select(tabs[(i + 1) % tabs.length]);
      if (event.key === 'ArrowLeft') select(tabs[(i - 1 + tabs.length) % tabs.length]);
    });
  });
});
