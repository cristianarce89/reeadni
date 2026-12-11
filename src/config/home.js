// Contenido editorial del home: textos, fotos y enlaces que NO son datos del catálogo.
// Los productos, categorías y marcas sí salen de MySQL.
module.exports = {
  hero: {
    // Dos versiones: horizontal para computador y vertical para celular (cambian en 768px)
    image: '/images/site/hero-desktop.webp',
    imageMobile: '/images/site/hero-movil.webp',
    title: 'Juega a tu manera',
    text: 'Tenis originales Reebok, Adidas y Nike para la cancha, la calle y el día a día.',
    // Los botones apuntan a categorías por su slug
    buttons: [
      { label: 'Comprar hombre', url: '/products?category=hombre' },
      { label: 'Comprar mujer', url: '/products?category=mujer' }
    ]
  },

  // Las tarjetas "Compra por deporte" salen de la tabla sports (foto en sports.image)

  looks: {
    title: '#LookReeadNi',
    text: 'Etiquétanos en tus fotos con @ReeadNi',
    images: [
      '/images/site/vzlbrwcb-1.webp',
      '/images/site/13zty3c2-3.webp',
      '/images/site/hpmvrdrv-6.webp',
      '/images/site/5yy0dymd-7.webp',
      '/images/site/gcqr8dvy-8.webp'
    ]
  }
};
