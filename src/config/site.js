// Datos generales de la tienda que se muestran en todas las páginas.
// Están aquí (y no escritos en las vistas) para cambiarlos en UN solo lugar.
module.exports = {
  name: 'ReeadNi',
  tagline: 'Tenis originales Reebok, Adidas y Nike con envío a toda Colombia.',

  // Barra de anuncio sobre el header. Pon null para ocultarla
  announcement: 'Envío gratis a toda Colombia · Cambios hasta 30 días',

  // Beneficios de comprar en la tienda: se muestran en el home y en el detalle de producto
  perks: [
    { icon: 'fa-truck-fast', title: 'Envío gratis', text: 'A toda Colombia' },
    { icon: 'fa-rotate-left', title: 'Cambios fáciles', text: 'Hasta 30 días' },
    { icon: 'fa-money-bill-wave', title: 'Contra entrega', text: 'Paga al recibir' },
    { icon: 'fa-certificate', title: '100% originales', text: 'Reebok, Adidas y Nike' }
  ],

  // EJEMPLO: todavía no hay cuentas reales. Reemplaza cada url por la de la cuenta real
  // (ej: 'https://instagram.com/reeadni') o borra la red que no uses.
  socials: [
    { name: 'Instagram', icon: 'fa-instagram', url: '#' },
    { name: 'Facebook', icon: 'fa-facebook-f', url: '#' },
    { name: 'TikTok', icon: 'fa-tiktok', url: '#' }
  ],

  // Foto y frase de las páginas de iniciar sesión y crear cuenta
  auth: {
    image: '/images/site/hl6kx4y1-2.webp',
    quote: 'Tu próxima jugada empieza aquí'
  },

  logos: {
    light: '/images/site/7ybjjncj-logo-negro.webp', // logo blanco (para fondos negros)
    dark: '/images/site/yxqy1x1f-logo.webp'         // logo negro (para fondos blancos)
  }
};
