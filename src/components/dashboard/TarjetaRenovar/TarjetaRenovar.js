import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import moment from 'moment';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { API_URL } from '../../../config';
import { vibrar } from '../../../nativo';
import './TarjetaRenovar.scss';

/**
 * La tarjeta de renovar con regalo del Inicio.
 *
 * Alterna sola entre dos caras, para que no se lea como una tarjeta mas:
 *  - el contador: cuantos almuerzos le quedan y el de regalo que se suma;
 *  - el antojo: un plato de verdad de la carta que viene, con su foto.
 * El boton no se mueve: siempre esta en el mismo sitio, con el mismo texto.
 * Con "reducir movimiento" se queda quieta en el contador.
 */
const CADA = 4800;
const FLECHA = 'M5 12h14M13 6l6 6-6 6';

/* Platos con foto de los proximos dias, para la cara del antojo. */
function usePlatosQueVienen() {
  const [platos, setPlatos] = useState([]);
  useEffect(() => {
    const desde = moment().add(1, 'day');
    const hasta = moment().add(8, 'day');
    axios.get(`${API_URL}public/menu/schedule?startDate=${desde.format('YYYY-MM-DD')}&endDate=${hasta.format('YYYY-MM-DD')}`)
      .then((r) => {
        const lista = [];
        (r.data?.data ?? []).forEach((d) => {
          const almuerzos = (d.menuTypeGroups || []).find((g) => g.type === 'lunch')?.menuTypes ?? [];
          almuerzos.forEach((m) => {
            if (m?.menu?.imageUrl && m.menu.name) lista.push({ dia: d.localDate, nombre: m.menu.name, foto: m.menu.imageUrl });
          });
        });
        /* Uno por dia, para que la rotacion muestre variedad. */
        const porDia = [];
        const vistos = new Set();
        lista.forEach((p) => { if (!vistos.has(p.dia)) { vistos.add(p.dia); porDia.push(p); } });
        setPlatos(porDia.slice(0, 4));
      })
      .catch(() => setPlatos([]));
  }, []);
  return platos;
}

export default function TarjetaRenovar({ restantes, a, vence }) {
  const quieto = useReducedMotion();
  const platos = usePlatosQueVienen();
  const [cara, setCara] = useState(0);      // 0 contador, 1 plato
  const [nPlato, setNPlato] = useState(0);
  const caras = platos.length ? 2 : 1;

  /* Pasar a la otra cara. Al volver del plato al contador, el siguiente
     plato queda listo para la proxima vuelta. */
  const avanzar = () => {
    if (caras < 2) return;
    if (cara === 1) setNPlato((n) => (n + 1) % platos.length);
    setCara((c) => (c + 1) % 2);
  };

  useEffect(() => {
    if (quieto || caras < 2) return undefined;
    const t = setTimeout(avanzar, CADA);
    return () => clearTimeout(t);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quieto, caras, cara, nPlato]);

  const plato = platos[nPlato];
  const dia = (iso) => { const d = moment(iso); return d.format('dddd D').replace(/^./, (x) => x.toUpperCase()); };
  const fichas = Math.min(restantes, 5);

  return (
    <motion.section className="trR" layout
      initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ type: 'spring', stiffness: 260, damping: 28 }}>
      {caras > 1 &&
        <div className="trR__pasos" aria-hidden="true">
          {[0, 1].map((i) => (
            <span key={i}><motion.i key={`${i}-${cara}-${nPlato}`}
              initial={{ scaleX: i < cara ? 1 : 0 }}
              animate={{ scaleX: i === cara ? 1 : i < cara ? 1 : 0 }}
              transition={i === cara ? { duration: CADA / 1000, ease: 'linear' } : { duration: 0 }} /></span>
          ))}
        </div>}

      <div className="trR__escena" onClick={avanzar}>
        <AnimatePresence mode="popLayout" initial={false}>
          {cara === 0 &&
            <motion.div key="contador" className="trR__cara trR__cara--contador"
              initial={{ opacity: 0, x: -40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -40 }}
              transition={{ type: 'spring', stiffness: 240, damping: 28 }}>
              <div className="trR__top">
                <motion.span className="trR__num" key={restantes}
                  initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 300, damping: 18, delay: 0.05 }}>
                  {restantes}
                </motion.span>
                <span className="trR__lab">{restantes === 1 ? 'almuerzo te queda' : 'almuerzos te quedan'}
                  {vence && <small>Tu plan vence el {moment(vence).format('D [de] MMMM')}</small>}
                </span>
              </div>
              <div className="trR__fichas">
                {Array.from({ length: fichas }).map((_, i) => (
                  <motion.span key={i} className="trR__ficha"
                    initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
                    transition={{ type: 'spring', stiffness: 380, damping: 20, delay: 0.12 + i * 0.07 }}><i /></motion.span>
                ))}
                <motion.span className="trR__ficha trR__ficha--regalo"
                  initial={{ scale: 0.4, rotate: -18, opacity: 0 }} animate={{ scale: 1, rotate: 0, opacity: 1 }}
                  transition={{ type: 'spring', stiffness: 320, damping: 12, delay: 0.2 + fichas * 0.07 }}>
                  <i /><em>REGALO</em>
                </motion.span>
              </div>
              <p className="trR__p">Renueva antes de tu último almuerzo y <b>te sumamos 1 de regalo</b>, más los que te sobren.</p>
            </motion.div>}

          {cara === 1 && plato &&
            <motion.div key={`plato-${nPlato}`} className="trR__cara trR__cara--plato"
              initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 40 }}
              transition={{ type: 'spring', stiffness: 240, damping: 28 }}>
              <div className="trR__foto">
                <motion.img src={plato.foto} alt="" initial={{ scale: 1.12 }} animate={{ scale: 1 }}
                  transition={{ duration: CADA / 1000, ease: 'easeOut' }} />
                <motion.span className="trR__chip" initial={{ y: -10, opacity: 0 }} animate={{ y: 0, opacity: 1 }}
                  transition={{ type: 'spring', stiffness: 320, damping: 20, delay: 0.25 }}>+1 almuerzo de regalo</motion.span>
              </div>
              <b className="trR__h">Tu próxima semana ya viene así de rica</b>
              <span className="trR__plato">{dia(plato.dia)} · <span>{plato.nombre}</span></span>
            </motion.div>}
        </AnimatePresence>
      </div>

      <motion.div whileTap={{ scale: 0.97 }}>
        <Link to={a} className="trR__btn" onClick={() => vibrar.toque()}>
          Renovar con mi regalo
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={FLECHA} /></svg>
        </Link>
      </motion.div>
    </motion.section>
  );
}
