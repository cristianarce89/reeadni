// Pide confirmación antes de enviar cualquier formulario con el atributo data-confirm.
// Uso: <form data-confirm="¿Seguro que quieres borrar esto?"> ... </form>
document.querySelectorAll('form[data-confirm]').forEach(form => {
  form.addEventListener('submit', event => {
    if (!window.confirm(form.dataset.confirm)) {
      event.preventDefault();
    }
  });
});
