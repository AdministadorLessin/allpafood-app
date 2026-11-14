import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { esNativo, vibrar } from '../../nativo';

/* Pasar de una pestaña a la de al lado deslizando el dedo, como en
   cualquier app. Solo en las cinco pestañas (no en pantallas hijas, donde
   deslizar desde el borde es "volver") y solo en el app instalado.

   No compite con lo que ya se desliza de lado: si el dedo empieza sobre algo
   que se puede mover horizontalmente (la semana, los carruseles, las fotos),
   o sobre una hoja abierta, un campo de texto o el borde de la pantalla (que
   en iPhone es el gesto de volver), no hace nada. Tiene que ser un gesto
   claramente horizontal y decidido. */
export const PESTANAS = ['/', '/menu', '/progreso', '/bienestar', '/perfil'];

const BORDE = 24;

function seMueveDeLado(el) {
  for (let n = el; n && n !== document.body; n = n.parentElement) {
    if (n.dataset?.sinDeslizar !== undefined) return true;
    if (n.matches?.('input, textarea, select, [role="dialog"], [role="slider"], .nHoja, .afCentro')) return true;
    if (n.scrollWidth > n.clientWidth + 2) {
      const ox = getComputedStyle(n).overflowX;
      if (ox === 'auto' || ox === 'scroll') return true;
    }
  }
  return false;
}

export default function useDeslizarPestanas() {
  const { pathname } = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const i = PESTANAS.indexOf(pathname);
    if (!esNativo || i < 0) return undefined;
    let inicio = null;

    const empieza = (e) => {
      if (e.touches.length !== 1) { inicio = null; return; }
      const t = e.touches[0];
      const w = window.innerWidth;
      if (t.clientX < BORDE || t.clientX > w - BORDE || seMueveDeLado(e.target)) { inicio = null; return; }
      inicio = { x: t.clientX, y: t.clientY, cuando: Date.now() };
    };
    const termina = (e) => {
      if (!inicio) return;
      const t = e.changedTouches[0];
      const dx = t.clientX - inicio.x;
      const dy = t.clientY - inicio.y;
      const ms = Date.now() - inicio.cuando;
      inicio = null;
      const decidido = Math.abs(dx) > 120 || (Math.abs(dx) > 70 && ms < 450);
      if (!decidido || Math.abs(dx) < Math.abs(dy) * 1.8) return;
      const destino = PESTANAS[i + (dx < 0 ? 1 : -1)];
      if (!destino) return;
      vibrar.toque();
      navigate(destino, { state: { desliz: dx < 0 ? 'izq' : 'der' } });
    };

    window.addEventListener('touchstart', empieza, { passive: true });
    window.addEventListener('touchend', termina, { passive: true });
    window.addEventListener('touchcancel', () => { inicio = null; }, { passive: true });
    return () => {
      window.removeEventListener('touchstart', empieza);
      window.removeEventListener('touchend', termina);
    };
  }, [pathname, navigate]);
}
