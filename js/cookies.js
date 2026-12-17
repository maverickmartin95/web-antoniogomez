// ─────────────────────────────────────────────
// Consentimiento de cookies
// Google Analytics solo se carga si el usuario acepta.
// Uso: <script src="js/cookies.js" data-politica="pages/cookies.html"></script>
// ─────────────────────────────────────────────
(function () {
  const GA_ID = 'G-WHWX365FH4';
  const CLAVE = 'consentimiento-cookies'; // valores: 'aceptado' | 'rechazado'
  const script = document.currentScript;
  const urlPolitica = (script && script.dataset.politica) || 'cookies.html';
  let gaCargado = false;

  function leerConsentimiento() {
    try { return localStorage.getItem(CLAVE); } catch (e) { return null; }
  }

  function guardarConsentimiento(valor) {
    try { localStorage.setItem(CLAVE, valor); } catch (e) { /* sin almacenamiento */ }
  }

  function cargarAnalytics() {
    if (gaCargado) return;
    gaCargado = true;
    const s = document.createElement('script');
    s.async = true;
    s.src = `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`;
    document.head.appendChild(s);
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', GA_ID);
  }

  // Borra las cookies de Google Analytics (_ga, _ga_XXXX) si se retira el consentimiento
  function borrarCookiesAnalytics() {
    const partes = location.hostname.split('.');
    const dominios = [''];
    for (let i = 0; i < partes.length - 1; i++) {
      dominios.push('.' + partes.slice(i).join('.'));
    }
    document.cookie.split(';').forEach(function (c) {
      const nombre = c.split('=')[0].trim();
      if (nombre === '_ga' || nombre.indexOf('_ga_') === 0 || nombre === '_gid') {
        dominios.forEach(function (d) {
          document.cookie = `${nombre}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/;${d ? ' domain=' + d + ';' : ''}`;
        });
      }
    });
  }

  function cerrarBanner() {
    const banner = document.getElementById('cookie-banner');
    if (banner) banner.remove();
  }

  function decidir(valor) {
    guardarConsentimiento(valor);
    cerrarBanner();
    if (valor === 'aceptado') {
      cargarAnalytics();
    } else {
      borrarCookiesAnalytics();
      // Si Analytics ya estaba cargado en esta página, recargar para detenerlo
      if (gaCargado) location.reload();
    }
  }

  function mostrarBanner() {
    if (document.getElementById('cookie-banner')) return;
    const banner = document.createElement('div');
    banner.id = 'cookie-banner';
    banner.className = 'cookie-banner';
    banner.setAttribute('role', 'dialog');
    banner.setAttribute('aria-label', 'Aviso de cookies');
    banner.innerHTML = `
      <p class="cookie-banner-titulo">Uso de cookies</p>
      <p class="cookie-banner-texto">
        Utilizo cookies propias de funcionamiento y, solo si las aceptas, cookies de analítica de Google Analytics
        para saber cómo se usa la web y mejorarla. Puedes aceptarlas o rechazarlas y cambiar de opinión cuando quieras.
        <a href="${urlPolitica}">Más información en la política de cookies</a>.
      </p>
      <div class="cookie-banner-acciones">
        <button type="button" class="cookie-btn" data-decision="rechazado">Rechazar</button>
        <button type="button" class="cookie-btn" data-decision="aceptado">Aceptar</button>
      </div>
    `;
    banner.querySelectorAll('[data-decision]').forEach(function (btn) {
      btn.addEventListener('click', function () { decidir(btn.dataset.decision); });
    });
    document.body.appendChild(banner);
  }

  // Permite volver a abrir el banner (enlace "Configurar cookies")
  window.abrirConfigCookies = function () {
    mostrarBanner();
  };

  const consentimiento = leerConsentimiento();
  if (consentimiento === 'aceptado') {
    cargarAnalytics();
  } else if (consentimiento !== 'rechazado') {
    if (document.body) {
      mostrarBanner();
    } else {
      document.addEventListener('DOMContentLoaded', mostrarBanner);
    }
  }
})();
