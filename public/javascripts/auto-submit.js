// Envía el formulario apenas cambia un campo con [data-auto-submit] (ej: el select "Ordenar por").
// Mejora progresiva: sin JavaScript la página sigue funcionando con el botón [data-no-js].
//
// Opcional: data-confirm-value + data-confirm-message piden confirmación cuando se elige
// un valor delicado (ej: "cancelled" en el estado de un pedido).
document.querySelectorAll('[data-auto-submit]').forEach(field => {
  const initialValue = field.value;

  field.addEventListener('change', () => {
    const { confirmValue, confirmMessage } = field.dataset;
    if (confirmValue === field.value && !window.confirm(confirmMessage)) {
      field.value = initialValue; // el usuario se arrepintió: volvemos al valor anterior
      return;
    }
    field.form.requestSubmit();
  });
});

document.querySelectorAll('[data-no-js]').forEach(element => {
  element.hidden = true;
});
