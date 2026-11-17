import { Capacitor, registerPlugin } from '@capacitor/core';
import { App } from '@capacitor/app';
import { SplashScreen } from '@capacitor/splash-screen';
import { StatusBar, Style } from '@capacitor/status-bar';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';
import { iniciarAvisos } from './avisos';

/**
 * Lo que hace que el app instalado se sienta app y no una pagina web.
 *
 * Todo esto solo corre dentro del app de Android (y despues de iPhone). En el
 * navegador no hace nada, asi que app.allpafood.com sigue igual que siempre.
 */
/* Solo al programar (npm start): abrir cualquier pantalla con ?nativo deja ver
   en el navegador lo que solo sale en el app instalado. En el app publicado y
   en la web esto no existe. */
const verComoApp = (() => {
  if (process.env.NODE_ENV === 'production') return false;
  try {
    if (window.location.search.includes('nativo')) sessionStorage.setItem('af_ver_nativo', '1');
    return sessionStorage.getItem('af_ver_nativo') === '1';
  } catch (e) { return false; }
})();
export const esNativo = Capacitor.isNativePlatform() || verComoApp;

/* Las pantallas nuevas (Inicio, Yo y sus hijas) son las mismas en el app y en
   la web. Antes la web seguia con las pantallas antiguas pintadas con los
   colores nuevos, y en una laptop se veian estiradas y a medias. esNativo
   queda solo para lo que es del telefono: vibrar, avisos, barras. */
export const pantallasApp = true;

const Barras = registerPlugin('Barras');

/* La vibracion suave que da el telefono al elegir algo: es de lo que mas
   delata a un app de verdad frente a una pagina. Un toque al elegir una
   opcion; otro distinto cuando algo sale bien (el pago, la cuenta lista). En
   la web no hace nada. */
export const vibrar = {
  toque: () => { if (esNativo) Haptics.impact({ style: ImpactStyle.Light }).catch(() => {}); },
  exito: () => { if (esNativo) Haptics.notification({ type: NotificationType.Success }).catch(() => {}); },
};
const esIphone = Capacitor.getPlatform() === 'ios';

/* Android pinta las dos franjas del color que se le pide (el plugin Barras,
   propio). En el iPhone la pantalla llega hasta arriba y la hora va encima de
   ella: ahi solo se elige si la hora va en blanco (fondo oscuro) o en negro
   (fondo claro). Sin esto salia negra sobre la foto oscura del ingreso. */
const aplicarBarras = (colores) => {
  if (esIphone) {
    StatusBar.setStyle({ style: colores.oscuro ? Style.Dark : Style.Light }).catch(() => {});
    return;
  }
  Barras.colores(colores).catch(() => {});
};

/* Los colores de las franjas del telefono (la de la hora y la de abajo).
   Las pantallas de ingreso y registro son blancas; el panel lleva el mismo
   degradado de marfil a menta que el body en global.scss. */
/* Con la identidad nueva todas las pantallas empiezan en menta y terminan en
   el fondo crema, las del registro y las del panel. */
const BLANCO = { arriba: '#3CFB9F', abajo: '#F6F6F1' };
const PANEL = { arriba: '#3CFB9F', abajo: '#F6F6F1' };
/* El ingreso es oscuro; con la hoja abierta, la franja de abajo toma el
   blanco de la hoja. */
/* La apertura va sobre el fondo claro del app. */
const APERTURA = { arriba: '#F6F6F1', abajo: '#F6F6F1' };
const INGRESO = { arriba: '#0E1713', abajo: '#0E1713', oscuro: true };
const INGRESO_HOJA = { arriba: '#0E1713', abajo: '#FFFFFF', oscuro: true };

/* La pantalla de arranque (el logo sobre verde tinta) se queda hasta que hay algo
   que leer. Antes se iba apenas cargaba el codigo y el cliente miraba una
   pantalla vacia varios segundos mientras llegaban sus datos. Con tope de 10
   segundos, para que una red lenta nunca deje a nadie mirando el logo. */
let arranqueVisible = true;
const quitarArranque = () => {
  if (!arranqueVisible) return;
  arranqueVisible = false;
  SplashScreen.hide({ fadeOutDuration: 250 }).catch(() => {});
};
const hayContenido = () =>
  (document.getElementById('root')?.innerText || '').trim().length > 0;

let ultimo = '';
const pintarBarras = () => {
  if (document.querySelector('.afApertura:not(.afApertura--sale)')) {
    const clave = 'apertura';
    if (clave !== ultimo) { ultimo = clave; aplicarBarras(APERTURA); }
    return;
  }
  const ingreso = document.querySelector('.afIngreso');
  const colores = ingreso
    ? (ingreso.classList.contains('afIngreso--hoja') ? INGRESO_HOJA : INGRESO)
    : (document.querySelector('.afAuth') ? BLANCO : PANEL);
  const clave = colores.arriba + colores.abajo;
  if (clave === ultimo) return;
  const anterior = ultimo;
  ultimo = clave;
  clearTimeout(barrasDiferidas);
  /* Abrir o cerrar la hoja de ingreso: los colores cambian cuando la hoja ya
     llego. Cambiarlos obliga a Android a repintar la ventana entera, y hacerlo
     en el primer cuadro de la animacion la hacia arrancar a tirones. */
  const esLaHoja = (c) => c === INGRESO.arriba + INGRESO.abajo || c === INGRESO_HOJA.arriba + INGRESO_HOJA.abajo;
  if (esLaHoja(anterior) && esLaHoja(clave)) {
    barrasDiferidas = setTimeout(() => aplicarBarras(colores), 520);
    return;
  }
  aplicarBarras(colores);
};
let barrasDiferidas = null;

export const iniciarNativo = () => {
  if (!esNativo) return;

  document.documentElement.classList.add('es-nativo');
  iniciarAvisos();

  /* Solo en las versiones de prueba (REACT_APP_DEMO=1): anota en la consola
     que elemento recibio cada toque, para encontrar lo que se come los toques
     en el iPhone. Nunca va en Play ni en el App Store. */
  if (process.env.REACT_APP_DEMO === '1') {
    document.addEventListener('touchend', (e) => {
      const t = e.changedTouches[0];
      const el = document.elementFromPoint(t.clientX, t.clientY);
      const quien = (x) => x ? `${x.tagName.toLowerCase()}.${String(x.className || '').split(' ').slice(0, 2).join('.')}` : '-';
      // eslint-disable-next-line no-console
      console.log('[toque]', Math.round(t.clientX), Math.round(t.clientY), window.location.pathname,
        quien(el), '<', quien(el?.parentElement), '<', quien(el?.parentElement?.parentElement));
    }, true);

    /* Y cada 4 segundos, cuantas capas con desenfoque hay en pantalla (lo que
       hacia temblar el encabezado al hacer scroll). */
    setInterval(() => {
      const con = [...document.querySelectorAll('body *')].filter((x) => {
        const c = getComputedStyle(x);
        const f = c.webkitBackdropFilter || c.backdropFilter;
        return f && f !== 'none' && c.visibility !== 'hidden' && c.display !== 'none';
      }).map((x) => `${x.tagName.toLowerCase()}.${String(x.className || '').split(' ')[0]}`);
      // eslint-disable-next-line no-console
      console.log('[desenfoques]', window.location.pathname, con.length, con.join(' '));
    }, 4000);
  }

  /* Sin zoom con dos dedos dentro del app: un pellizco dejaba la pantalla
     ampliada y movida, y ningun app se comporta asi. Tambien evita que el
     iPhone haga zoom solo al tocar un campo de texto. En la web el zoom se
     queda: ahi le sirve a quien ve con dificultad. */
  document.querySelector('meta[name="viewport"]')?.setAttribute('content',
    'width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover');

  /* Cada cambio de pantalla cambia el contenido de #root; se revisa una vez
     por cuadro, no en cada nodo que React toca. */
  let pendiente = false;
  new MutationObserver(() => {
    if (pendiente) return;
    pendiente = true;
    requestAnimationFrame(() => {
      pendiente = false;
      pintarBarras();
      if (arranqueVisible && hayContenido()) quitarArranque();
    });
  }).observe(document.getElementById('root'), {
    childList: true, subtree: true, attributes: true, attributeFilter: ['class'],
  });
  pintarBarras();
  setTimeout(quitarArranque, 10000);

  /* El boton atras de Android. Sin esto cerraba el app desde cualquier
     pantalla: el cliente estaba eligiendo platos, tocaba atras y se iba. */
  App.addListener('backButton', ({ canGoBack }) => {
    /* Una pantalla con algo abierto encima (la hoja de ingreso) lo cierra
       primero; solo si nadie lo atiende se navega. */
    const aviso = new CustomEvent('af-atras', { cancelable: true });
    window.dispatchEvent(aviso);
    if (aviso.defaultPrevented) return;
    const enInicio = ['/', '/ingresar'].includes(window.location.pathname);
    if (canGoBack && !enInicio) window.history.back();
    else App.minimizeApp();
  });
};
