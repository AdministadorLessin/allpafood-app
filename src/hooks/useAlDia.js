import { useEffect, useRef } from 'react';

/**
 * Mantiene una pantalla al dia con lo que cambian las demas.
 *
 * Refresca al volver a la pestana y cada minuto mientras se esta mirando. Con
 * la pestana de fondo no pide nada. `activo` en falso lo pausa: es para no
 * moverle el piso a alguien que esta arrastrando o guardando.
 */
const useAlDia = (refrescar, activo = true, cada = 60000) => {
  const ultimo = useRef({});
  ultimo.current = { refrescar, activo };

  useEffect(() => {
    let hecho = Date.now();
    const intentar = () => {
      if (document.visibilityState !== 'visible' || !ultimo.current.activo) return;
      /* Volver a la pestana dispara dos eventos seguidos; con uno basta. */
      if (Date.now() - hecho < 1500) return;
      hecho = Date.now();
      ultimo.current.refrescar();
    };
    const reloj = setInterval(intentar, cada);
    document.addEventListener('visibilitychange', intentar);
    window.addEventListener('focus', intentar);
    return () => {
      clearInterval(reloj);
      document.removeEventListener('visibilitychange', intentar);
      window.removeEventListener('focus', intentar);
    };
  }, [cada]);
};

export default useAlDia;
