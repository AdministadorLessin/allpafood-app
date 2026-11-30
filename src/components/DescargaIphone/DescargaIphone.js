import React from 'react';
import { useLocation } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import { esNativo } from '../../nativo';
import Isotipo from '../ultil/Isotipo';
import { cascada, sube } from '../../movimiento';
import './DescargaIphone.scss';

/**
 * En la web desde un iPhone: pantalla completa que manda al App Store
 * (Aron, 30/11). Con el app, los avisos llegan al celular y no se paga un
 * WhatsApp por cada uno.
 *
 * Es obligatoria, salvo en las paginas donde alguien esta comprando o
 * entrando: pagar, renovar, registrarse, ingresar, la invitacion y la visita.
 * Ahi bloquear seria perder la venta.
 */
const APP_STORE = 'https://apps.apple.com/pe/app/allpa-food-comida-saludable/id6828184246';
const AYUDA = 'https://wa.me/51993406240?text=' + encodeURIComponent('Hola, no puedo instalar el app de Allpa en mi iPhone');
const LIBRES = ['/checkout', '/planes', '/renovar', '/registro', '/ingresar', '/i/', '/visita', '/empezar', '/recuperar', '/pago', '/politica', '/terminos'];

const esIphone = () => {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  /* iPadOS se presenta como Mac: se reconoce porque tiene pantalla tactil. */
  return /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
};

const conSesion = () => {
  try { return Boolean(window.localStorage.getItem('aftkn')); } catch (e) { return false; }
};

const BENEFICIOS = [
  ['Te avisa al instante', 'cuando tu almuerzo sale y cuando llega.'],
  ['Eliges tu semana en dos toques', 'y nunca más te cae un plato que no querías.'],
  ['Rodrigo te responde ahí mismo:', 'pedidos, cambios y dudas.'],
];

export default function DescargaIphone() {
  const { pathname } = useLocation();
  const quieto = useReducedMotion();
  if (esNativo || !esIphone() || !conSesion()) return null;
  if (LIBRES.some((r) => pathname.startsWith(r))) return null;

  return (
    <div className="dIph" role="dialog" aria-modal="true" aria-labelledby="dIph-t">
      <span className="dIph__menta" aria-hidden="true" />
      <motion.div className="dIph__col" variants={cascada(quieto ? 0 : 0.07)} initial="oculto" animate="visible">
        <motion.p className="dIph__marca" variants={sube}><Isotipo size={22} />Allpa Food</motion.p>
        <motion.h1 id="dIph-t" className="dIph__h" variants={sube}>Allpa ahora vive en el app</motion.h1>
        <motion.p className="dIph__p" variants={sube}>Descárgala gratis y entra con tu misma cuenta. Tu plan y tus almuerzos ya están ahí.</motion.p>
        <motion.ul className="dIph__lista" variants={sube}>
          {BENEFICIOS.map(([b, t]) => <li key={b}><i aria-hidden="true" /><span><b>{b}</b> {t}</span></li>)}
        </motion.ul>
        <motion.a className="dIph__btn" href={APP_STORE} variants={sube} whileTap={quieto ? undefined : { scale: 0.97 }}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M16.4 12.6c0-2.4 2-3.6 2.1-3.6-1.1-1.7-2.9-1.9-3.5-1.9-1.5-.2-2.9.9-3.7.9-.8 0-1.9-.9-3.2-.8-1.6 0-3.1 1-4 2.4-1.7 3-.4 7.4 1.2 9.8.8 1.2 1.8 2.5 3 2.4 1.2 0 1.7-.8 3.1-.8 1.5 0 1.9.8 3.2.8 1.3 0 2.2-1.2 3-2.4.9-1.4 1.3-2.7 1.3-2.8 0 0-2.5-1-2.5-4zM14 5.6c.7-.8 1.1-1.9 1-3-1 0-2.1.7-2.8 1.5-.6.7-1.2 1.8-1 2.9 1 .1 2.1-.6 2.8-1.4z"/></svg>
          Descargar en el App Store
        </motion.a>
        <motion.a className="dIph__ayuda" href={AYUDA} variants={sube}>¿No puedes instalarla? Escríbenos</motion.a>
      </motion.div>
    </div>
  );
}
