import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import axios from 'axios';
import { useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import { useAuthContext } from '../../../context/authContext';
import { API_URL } from '../../../config';
import './AvisoZonaSinReparto.scss';

/**
 * Aviso para quien tenía su dirección en el Centro histórico o Barrios Altos.
 *
 * Desde el 17/12/2026 ya no repartimos ahí. Los clientes que ya estaban
 * terminan su plan con normalidad, sin aviso; solo cuando el plan TERMINA
 * (se acabaron las entregas o venció) se les pide cambiar la dirección para
 * poder renovar. El servidor dice si la dirección cae en esa zona
 * (`direccionSinReparto` en /dashboard/plan); aquí solo se decide cuándo.
 *
 * Se cierra con la X y vuelve a salir la próxima vez que abra el app, porque
 * mientras no cambie la dirección no puede recibir.
 */
const CLAVE = 'af_aviso_zona_visto';

export function planTerminado(plan, hoy = new Date()) {
  if (!plan) return false;
  const pedidos = plan.consumption?.orders;
  if (pedidos && Number(pedidos.total) > 0 && Number(pedidos.consumed) >= Number(pedidos.total)) return true;
  const v = plan.expirationDate;
  if (!v) return false;
  const vence = Array.isArray(v) ? new Date(v[0], v[1] - 1, v[2]) : new Date(`${String(v).slice(0, 10)}T00:00:00`);
  const dia = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate());
  return vence < dia;
}

export default function AvisoZonaSinReparto() {
  const { token } = useAuthContext();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const quieto = useReducedMotion();
  const [ver, setVer] = useState(false);

  useEffect(() => {
    if (!token) return;
    try { if (sessionStorage.getItem(CLAVE)) return; } catch (e) { /* sin almacenamiento */ }
    let vivo = true;
    axios.get(`${API_URL}dashboard/plan`, { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => {
        const plan = r.data?.data;
        if (vivo && plan?.direccionSinReparto && planTerminado(plan)) setVer(true);
      })
      .catch(() => {});
    return () => { vivo = false; };
  }, [token]);

  const cerrar = () => {
    setVer(false);
    try { sessionStorage.setItem(CLAVE, '1'); } catch (e) { /* sin almacenamiento */ }
  };

  const cambiar = () => {
    cerrar();
    navigate('/ubicaciones');
  };

  if (pathname.startsWith('/ubicaciones') || pathname.startsWith('/motorizado')) return null;

  return createPortal(
    <AnimatePresence>
      {ver && (
        <motion.div className="afZona" role="dialog" aria-modal="true" aria-labelledby="afZonaTitulo"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <motion.div className="afZona__hoja"
            initial={quieto ? false : { y: 60, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 60, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 380, damping: 34 }}>
            <button className="afZona__x" onClick={cerrar} aria-label="Cerrar">
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg>
            </button>
            <div className="afZona__pin" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="#16211B" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21z" /><circle cx="12" cy="9.5" r="2.5" /></svg>
            </div>
            <h2 id="afZonaTitulo">Ya no llegamos<br />a tu dirección</h2>
            <p>Dejamos de repartir en el Centro de Lima y Barrios Altos. Para renovar tu plan, cambia tu dirección de entrega por una dentro de nuestra zona.</p>
            <button className="afZona__btn" onClick={cambiar}>Cambiar dirección</button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
