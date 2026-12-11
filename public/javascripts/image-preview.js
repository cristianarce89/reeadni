// Selector de imagen con vista previa, reutilizable en cualquier formulario.
// Uso en el HTML:
//   <input type="file" id="image" hidden>
//   <button type="button" data-image-picker="image">Agregar imagen</button>
// El botón abre el selector de archivos y luego muestra la imagen elegida dentro de él.

document.querySelectorAll('[data-image-picker]').forEach(button => {
  const input = document.getElementById(button.dataset.imagePicker);
  if (!input) return;

  button.addEventListener('click', () => input.click());

  input.addEventListener('change', () => {
    const [file] = input.files;
    if (!file) return;

    const preview = document.createElement('img');
    preview.src = URL.createObjectURL(file);
    preview.alt = 'Vista previa de la imagen seleccionada';
    // Liberar memoria cuando la imagen termine de cargar
    preview.onload = () => URL.revokeObjectURL(preview.src);

    button.replaceChildren(preview);
  });
});
