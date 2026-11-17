// Navegacion de escritorio.
//
// En el telefono la navegacion es la barra de abajo con cinco secciones. En
// la computadora son las MISMAS cinco, con su nombre, en una columna oscura a
// la izquierda: quien usa el app en el celular y la web en la laptop
// encuentra todo en el mismo lugar. Antes la web tenia su propio menu, con
// otro orden y otras secciones, y parecia otro producto.
//
// Debajo, Rodrigo y los avisos, que en el telefono flotan sobre la pantalla.

import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { motion } from 'motion/react';

import './NavLateral.scss';
import { useCentro } from '../Centro/CentroContext';
import { TABS, HIJAS, TRAZOS } from '../TabBar/TabBar';
import Isotipo from '../ultil/Isotipo';
import RodrigoCara from '../ultil/RodrigoCara/RodrigoCara';
import { resorte } from '../../movimiento';

const Icono = ({ nombre }) => (
  <svg className="afNav__ic" viewBox="0 0 24 24" fill="none" stroke="currentColor"
       strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {TRAZOS[nombre].map((d) => <path key={d} d={d} />)}
  </svg>
);

const CAMPANA = ['M18 9.500a6 6 0 1 0-12 0c0 4.200-1.300 5.600-1.900 6.200a.800.800 0 0 0 .600 1.300h14.600a.800.800 0 0 0 .600-1.300c-.600-.600-1.900-2-1.900-6.200z', 'M10.200 20.100a2.100 2.100 0 0 0 3.600 0'];

const NavLateral = () => {
  const { pathname } = useLocation();
  const { abrir, sinLeer } = useCentro();

  /* Mi plan o Mis pagos siguen marcando "Yo", igual que en el telefono. */
  const madre = Object.keys(HIJAS).find((r) => pathname.startsWith(r));
  const ruta = madre ? HIJAS[madre] : pathname;
  const activa = TABS.findIndex((t) => (t.a === '/' ? ruta === '/' : ruta.startsWith(t.a)));

  return (
    <aside className="afNav" aria-label="Navegación">
      <NavLink to="/" className="afNav__marca" aria-label="Allpa Food, inicio">
        <Isotipo size={30} hojas="#3CFB9F" sonrisa="#fff" />
        <span>Allpa Food</span>
      </NavLink>

      <nav className="afNav__menu">
        {TABS.map((t, i) => (
          <NavLink key={t.a} to={t.a} className={`afNav__item${i === activa ? ' is-on' : ''}`}
            aria-current={i === activa ? 'page' : undefined}>
            {i === activa &&
              <motion.span layoutId="afNavPildora" className="afNav__pildora" transition={resorte.toque} aria-hidden="true" />}
            <Icono nombre={t.icono} />
            <span>{t.texto === 'Yo' ? 'Mi cuenta' : t.texto}</span>
          </NavLink>
        ))}
      </nav>

      <div className="afNav__pie">
        <button type="button" className="afNav__avisos" onClick={() => abrir()}>
          <svg className="afNav__ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.9}
               strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            {CAMPANA.map((d) => <path key={d} d={d} />)}
          </svg>
          <span>Avisos y ayuda</span>
          {sinLeer > 0 && <i className="afNav__punto">{sinLeer}</i>}
        </button>

        {/* Rodrigo: en el telefono flota sobre la barra; aqui tiene su lugar. */}
        <NavLink to="/rodrigo" className="afNav__rodrigo">
          <RodrigoCara size={44} />
          <span>
            <b>Pregúntale a Rodrigo</b>
            <small>Tu asistente, al toque</small>
          </span>
        </NavLink>
      </div>
    </aside>
  );
};

export default NavLateral;
