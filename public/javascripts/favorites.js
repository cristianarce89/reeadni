// Corazón de "Me gusta" en tarjetas y detalle.
// Sin JavaScript cada corazón es un formulario normal (marca y recarga la página).
// Con JavaScript lo enviamos con fetch: el corazón cambia al instante y la página no salta.
//
// Delegación de eventos: UN solo listener en el documento atiende a todos los corazones,
// incluso a los de productos que llegan después con "Cargar más".

function setLiked(form, liked) {
  const button = form.querySelector('button');
  const name = button.getAttribute('aria-label').split(': ').slice(1).join(': ');
  form.classList.toggle('is-on', liked);
  button.setAttribute('aria-pressed', String(liked));
  button.setAttribute('aria-label', `${liked ? 'Quitar de' : 'Agregar a'} Me gusta: ${name}`);
}

function updateCount(count) {
  const badge = document.querySelector('[data-fav-count]');
  if (!badge) return;
  badge.textContent = count;
  badge.hidden = count === 0;
  document.querySelector('[data-fav-link]')?.setAttribute('aria-label', `Me gusta (${count} productos)`);
  badge.animate([{ transform: 'scale(1.5)' }, { transform: 'scale(1)' }], { duration: 300 }); // "salta"
}

// En la página "Me gusta": al desmarcar, la tarjeta se desvanece y sale de la lista
function removeFromList(form) {
  const list = form.closest('[data-fav-list]');
  if (!list) return;
  const item = form.closest('li');
  item.animate([{ opacity: 1, transform: 'scale(1)' }, { opacity: 0, transform: 'scale(0.95)' }], { duration: 250 })
    .finished.then(() => {
      item.remove();
      const left = list.children.length;
      const summary = document.querySelector('[data-fav-summary]');
      if (summary) summary.textContent = `${left} ${left === 1 ? 'producto' : 'productos'}`;
      if (left === 0) {
        list.remove();
        document.querySelector('[data-fav-notice]')?.remove();
        document.querySelector('[data-fav-empty]').hidden = false;
      }
    });
}

document.addEventListener('submit', async event => {
  const form = event.target.closest('[data-fav]');
  if (!form) return;
  event.preventDefault();

  // Respuesta optimista: cambiamos el corazón YA y, si el servidor falla, lo revertimos
  const wasLiked = form.classList.contains('is-on');
  const sameProduct = document.querySelectorAll(`[data-fav-id="${form.dataset.favId}"]`);
  sameProduct.forEach(other => setLiked(other, !wasLiked)); // ej: tarjeta del home y del carrusel

  try {
    const response = await fetch(form.action, {
      method: 'POST',
      headers: { Accept: 'application/json' }
    });
    if (!response.ok) throw new Error(response.status);
    const { liked, count } = await response.json();
    sameProduct.forEach(other => setLiked(other, liked));
    updateCount(count);
    if (!liked) removeFromList(form);
  } catch {
    sameProduct.forEach(other => setLiked(other, wasLiked));
  }
});
