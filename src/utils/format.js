// Formatea un número como precio en pesos colombianos: 1450000 -> "$ 1.450.000"
const priceFormatter = new Intl.NumberFormat('es-CO', {
  style: 'currency',
  currency: 'COP',
  maximumFractionDigits: 0
});

function formatPrice(value) {
  return priceFormatter.format(Number(value) || 0);
}

module.exports = { formatPrice };
