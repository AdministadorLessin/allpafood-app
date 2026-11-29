import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { API_URL } from '../../config';
import { motion, useReducedMotion } from 'motion/react';
import Isotipo from '../../components/ultil/Isotipo';
import { cascada, sube, resorte } from '../../movimiento';
import './Renovar.scss';

/**
 * A donde llegan los toques del flujo de renovacion
 * (app.allpafood.com/renovar/CODIGO): el WhatsApp, el aviso al celular y la
 * tarjeta del inicio.
 *
 * Abre sin sesion a proposito: llega desde un WhatsApp, en cualquier celular.
 * Tres caminos con motivos reales, porque son los que de verdad aprieta la
 * gente: renovar con el regalo, los platos no lo convencieron, o ahora no
 * (y elige cuando le escribimos). Lo que toca queda guardado.
 */

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const fechaLarga = (iso) => {
  const [a, m, d] = String(iso).split('-').map(Number);
  const f = new Date(a, m - 1, d);
  return `el ${DIAS[f.getDay()]} ${d} de ${MESES[m - 1]}`;
};

const conSesion = () => {
  try { return Boolean(window.localStorage.getItem('aftkn')); } catch (e) { return false; }
};

export default function RenovarPage() {
  const { codigo } = useParams();
  const navigate = useNavigate();
  const quieto = useReducedMotion();
  const [dato, setDato] = useState(null);     // null: cargando; false: link que no sirve
  const [vista, setVista] = useState('inicio'); // inicio | platos | despues | listo
  const [fechaElegida, setFechaElegida] = useState(null);
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    axios.get(`${API_URL}public/renovacion/${encodeURIComponent(codigo || '')}`)
      .then((r) => setDato(r.data?.data ?? r.data ?? false))
      .catch(() => setDato(false));
  }, [codigo]);

  const responder = (opcion, fecha) =>
    axios.post(`${API_URL}public/renovacion/${encodeURIComponent(codigo)}/respuesta`, { opcion, fecha })
      .catch(() => {}); /* La respuesta es para medir: si no se guardo, igual seguimos. */

  /* Con su plan ya elegido: la pantalla de planes lo pone en el carrito y
     pasa directo al pago. Sin sesion, primero ingresa y vuelve aqui. */
  const renovar = async () => {
    setEnviando(true);
    await responder('volver');
    const destino = `/planes?renovar=${dato.planId || ''}`;
    if (conSesion()) navigate(destino);
    else {
      try { window.localStorage.setItem('alIngresar', destino); } catch (e) { /* sin espacio */ }
      /* Un cliente antiguo que no esta en el sistema crea su cuenta: el
         regalo se le suma solo si compra con el celular al que le llego. */
      navigate(dato.externo ? '/registro' : '/ingresar');
    }
  };

  const platos = async () => { setVista('platos'); responder('platos'); };

  const despues = async (fecha) => {
    setFechaElegida(fecha);
    setEnviando(true);
    await responder('despues', fecha);
    setEnviando(false);
    setVista('listo');
  };

  const toque = quieto ? {} : { whileTap: { scale: 0.97 }, transition: resorte.toque };
  const nombre = dato?.nombre ? `, ${dato.nombre}` : '';
  /* Cuantos almuerzos regala: 1 por renovar a tiempo, 2 por el rescate. */
  const cuantos = Number(dato?.regaloAlmuerzos) || 1;
  const regaloTexto = cuantos === 1 ? '1 almuerzo' : `${cuantos} almuerzos`;

  let titulo = null;
  let bajada = null;
  if (dato) {
    if (!dato.terminado && dato.saldo > 0) {
      titulo = dato.saldo === 1 ? <>Te queda 1 almuerzo{nombre}</> : <>Te quedan {dato.saldo} almuerzos{nombre}</>;
      bajada = dato.regalo
        ? <>Renueva antes de tu último almuerzo y te regalamos <b>1 almuerzo más</b>. Tu semana sigue sin cortes.</>
        : <>Renueva y tu semana sigue sin cortes.</>;
    } else if (dato.regalo) {
      titulo = cuantos === 1 ? <>Tu almuerzo de regalo sigue esperándote{nombre}</> : <>Te guardamos {regaloTexto} de regalo{nombre}</>;
      bajada = <>Cada semana tienes 15 platos para elegir y el delivery va por nuestra cuenta. Vuelve ahora y te sumamos <b>{regaloTexto} extra</b> a tu plan.</>;
    } else {
      titulo = <>Te extrañamos en el almuerzo{nombre}</>;
      bajada = <>Cada semana tienes 15 platos para elegir y el delivery va por nuestra cuenta.</>;
    }
  }

  return (
    <main className="nPant renP">
      <span className="nMenta renP__menta" aria-hidden="true" />
      <motion.div className="renP__col" key={`${dato === null ? 'espera' : 'listo'}-${vista}`}
        variants={cascada(quieto ? 0 : 0.06)} initial="oculto" animate="visible">
        <motion.p className="renP__marca" variants={sube}><Isotipo size={20} />Allpa Food</motion.p>

        {dato === null && <motion.p className="renP__espera" variants={sube}>Un momento…</motion.p>}

        {dato === false &&
          <>
            <motion.h1 className="renP__h" variants={sube}>Este link ya no sirve</motion.h1>
            <motion.p className="renP__bajada" variants={sube}>Entra a tu cuenta para ver tu plan y renovarlo.</motion.p>
            <motion.button type="button" className="renP__btn" variants={sube} {...toque} onClick={() => navigate('/ingresar')}>Ingresar</motion.button>
          </>}

        {dato && vista === 'inicio' &&
          <>
            <motion.h1 className="renP__h" variants={sube}>{titulo}</motion.h1>
            <motion.p className="renP__bajada" variants={sube}>{bajada}</motion.p>
            {dato.regalo &&
              <motion.div className="renP__regalo" variants={sube}>
                <span>+{cuantos}</span>
                <div><b>{cuantos === 1 ? 'Almuerzo de regalo' : 'Almuerzos de regalo'}</b><small>{dato.externo
                  ? `Crea tu cuenta con este mismo celular y compra tu plan${dato.regaloHasta ? ` hasta ${fechaLarga(dato.regaloHasta)}` : ''}: se suman solos.`
                  : `Se suma solo a tu plan cuando renuevas${dato.regaloHasta ? `, hasta ${fechaLarga(dato.regaloHasta)}` : ''}.`}</small></div>
              </motion.div>}
            <motion.div className="renP__botones" variants={sube}>
              <motion.button type="button" className="renP__btn" disabled={enviando} {...toque} onClick={renovar}>
                {dato.externo ? 'Volver con mi regalo' : dato.regalo ? 'Renovar con mi regalo' : 'Renovar mi plan'}
              </motion.button>
              <motion.button type="button" className="renP__btn renP__btn--claro" {...toque} onClick={platos}>Los platos no me convencieron</motion.button>
              {(dato.fechasDespues || []).length > 0 &&
                <motion.button type="button" className="renP__btn renP__btn--claro" {...toque} onClick={() => setVista('despues')}>Ahora no, escríbanme después</motion.button>}
            </motion.div>
          </>}

        {dato && vista === 'platos' &&
          <>
            <motion.h1 className="renP__h" variants={sube}>Gracias por contarnos</motion.h1>
            <motion.p className="renP__bajada" variants={sube}>
              Cada semana cambian los platos y tú eliges entre 3 opciones por día. Mira lo que viene: si algo te provoca, tu almuerzo de regalo sigue en pie.
            </motion.p>
            <motion.div className="renP__botones" variants={sube}>
              <motion.button type="button" className="renP__btn" {...toque} onClick={() => navigate(conSesion() ? '/menu' : '/visita')}>Ver el menú de la próxima semana</motion.button>
              {conSesion() &&
                <motion.button type="button" className="renP__btn renP__btn--claro" {...toque} onClick={() => navigate('/rodrigo')}>Que Rodrigo me recomiende platos</motion.button>}
              <motion.button type="button" className="renP__btn renP__btn--claro" disabled={enviando} {...toque} onClick={renovar}>Renovar con mi regalo</motion.button>
            </motion.div>
          </>}

        {dato && vista === 'despues' &&
          <>
            <motion.h1 className="renP__h" variants={sube}>¿Cuándo te escribimos?</motion.h1>
            <motion.p className="renP__bajada" variants={sube}>Tu almuerzo de regalo te lo guardamos hasta esa fecha.</motion.p>
            <motion.div className="renP__botones" variants={sube}>
              {(dato.fechasDespues || []).map((f) => (
                <motion.button key={f} type="button" className="renP__btn renP__btn--claro" disabled={enviando} {...toque} onClick={() => despues(f)}>
                  {fechaLarga(f).replace(/^el /, '').replace(/^./, (c) => c.toUpperCase())}
                </motion.button>
              ))}
              <motion.button type="button" className="renP__volver" {...toque} onClick={() => setVista('inicio')}>Volver</motion.button>
            </motion.div>
          </>}

        {dato && vista === 'listo' &&
          <>
            <motion.h1 className="renP__h" variants={sube}>Listo, te escribimos {fechaElegida ? fechaLarga(fechaElegida) : 'pronto'}</motion.h1>
            <motion.p className="renP__bajada" variants={sube}>Tu almuerzo de regalo te espera hasta ese día. Si quieres volver antes, es un toque.</motion.p>
            <motion.div className="renP__botones" variants={sube}>
              <motion.button type="button" className="renP__btn renP__btn--claro" disabled={enviando} {...toque} onClick={renovar}>Renovar ahora</motion.button>
            </motion.div>
          </>}
      </motion.div>
    </main>
  );
}
