// Configuración de Express: motor de vistas, middlewares globales y rutas.
// No arranca el servidor (eso lo hace server.js), así la app se puede reutilizar en tests.
const path = require('path');
const express = require('express');
const session = require('express-session');
const SequelizeStore = require('connect-session-sequelize')(session.Store);
const methodOverride = require('method-override');
const logger = require('morgan');
const compression = require('compression');

const routes = require('./routes');
const loadLocals = require('./middlewares/locals');
const { notFound, errorHandler } = require('./middlewares/errorHandlers');
const { formatPrice } = require('./utils/format');
const site = require('./config/site');
const { sequelize } = require('./database/models');

if (!process.env.SESSION_SECRET) {
  throw new Error('Falta SESSION_SECRET en el archivo .env');
}

const app = express();
const isProduction = process.env.NODE_ENV === 'production';

// En Render (y casi todo hosting) la app está detrás de un "proxy": el visitante habla HTTPS con
// el proxy, y el proxy le pasa la petición a Express por HTTP. Sin esto Express cree que la
// conexión NO es segura y, como la cookie es `secure`, nunca la envía: el login no funcionaría.
// 1 = confiar solo en el primer proxy (el de Render), no en cabeceras que invente un visitante.
if (isProduction) app.set('trust proxy', 1);

// ---------- Vistas ----------
app.set('views', path.join(__dirname, 'views'));
app.set('view engine', 'ejs');

// Funciones disponibles en TODAS las vistas
app.locals.formatPrice = formatPrice;
app.locals.site = site; // nombre, anuncio, redes y logos en todas las vistas

// ---------- Middlewares globales (el orden importa) ----------
app.use(logger(isProduction ? 'combined' : 'dev'));        // log de cada petición

// Comprime con gzip el HTML, CSS, JS y JSON antes de enviarlos (suelen bajar a la cuarta parte).
// Las imágenes (WebP, JPG, PNG) ya vienen comprimidas: compression las deja pasar tal cual
app.use(compression());

// Archivos estáticos con CACHÉ: el navegador los guarda y no los vuelve a pedir en cada página.
//  - Imágenes: 30 días (las subidas tienen nombre único; si cambian, cambia el nombre).
//  - CSS y JS: 1 día en producción; en desarrollo sin caché, para ver los cambios al guardar.
const ONE_DAY = 60 * 60 * 24;
app.use(express.static(path.join(__dirname, '..', 'public'), {
  setHeaders(res, filePath) {
    if (/\.(webp|jpe?g|png|gif|svg|ico)$/i.test(filePath)) {
      res.setHeader('Cache-Control', `public, max-age=${ONE_DAY * 30}`);
    } else {
      res.setHeader('Cache-Control', isProduction ? `public, max-age=${ONE_DAY}` : 'no-cache');
    }
  }
}));
app.use(express.urlencoded({ extended: false }));           // lee formularios HTML
app.use(express.json());                                    // lee JSON (para la API)
app.use(methodOverride('_method'));                         // permite PUT/DELETE desde formularios

// Las sesiones se guardan en MySQL (tabla `sessions`, creada por una migración), no en la
// memoria del servidor: así un reinicio no cierra la sesión de nadie ni le vacía el carrito.
const SESSION_MAX_AGE = 1000 * 60 * 60 * 24; // 1 día
const sessionStore = new SequelizeStore({
  db: sequelize,
  table: 'Session',                           // usa nuestro modelo (src/database/models/Session.js)
  expiration: SESSION_MAX_AGE,
  checkExpirationInterval: 1000 * 60 * 15     // cada 15 min borra las sesiones vencidas
});

app.use(session({
  secret: process.env.SESSION_SECRET,
  store: sessionStore,
  resave: false,
  saveUninitialized: false,   // no crea sesiones vacías para visitantes anónimos
  cookie: {
    httpOnly: true,           // JavaScript del navegador no puede leer la cookie
    sameSite: 'lax',          // protección básica contra CSRF
    secure: isProduction,     // en producción solo viaja por HTTPS
    maxAge: SESSION_MAX_AGE
  }
}));

// Guardar la sesión ANTES de redirigir.
// express-session guarda los cambios al terminar la respuesta, pero el navegador sigue un
// redirect apenas recibe la cabecera, sin esperar. Con la sesión en MySQL (unos ms, más si la
// base está lejos) el navegador pedía la página siguiente ANTES de que terminara el guardado:
// el carrito salía sin el producto recién agregado. Aquí envolvemos res.redirect para que
// primero guarde y luego redirija. Solo si la sesión tiene datos (no crea sesiones vacías).
app.use((req, res, next) => {
  const redirect = res.redirect.bind(res);
  res.redirect = (...args) => {
    const hasData = req.session && Object.keys(req.session).some(key => key !== 'cookie');
    if (!hasData) return redirect(...args);
    req.session.save(error => (error ? next(error) : redirect(...args)));
  };
  next();
});

app.use(loadLocals); // usuario logueado, errores y valores por defecto para las vistas

// ---------- Rutas ----------
app.use(routes);

// ---------- Errores (siempre al final) ----------
app.use(notFound);
app.use(errorHandler);

module.exports = app;
