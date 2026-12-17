
import '../src/assets/css/global.scss';
import '../src/assets/css/escritorio.scss';
import '../src/assets/css/identidad.scss';
import React from 'react'

import { BrowserRouter, Route, Routes, Navigate } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import DashboadHome from './pages/dashboard/home/index.js';
import DashboardMotorizado from './pages/dashboard/motorizado/motorizado';
import PerfilPage from './pages/dashboard/perfil/perfil.js';
import FacturacionPage from './pages/dashboard/facturacion/facturacion';
import BeneficiosPage from './pages/dashboard/beneficios/beneficios';
import BlogPage from './pages/dashboard/blog/blog';
import DetallePage from './pages/dashboard/blog/detalle';
import PreguntasFrecuentesPage from './pages/dashboard/preguntas-frecuentes/preguntas-frecuentes';
import UbicacionesPage from './pages/dashboard/ubicaciones/ubicaciones';
import LoginPage from './pages/autenticacion/login/login';
import RegistroPage from './pages/autenticacion/registro/registro';
import EmpezarPage from './pages/autenticacion/empezar/empezar';
import { VisitaInicio, VisitaCuenta } from './pages/visita/Visita';
import InvitaPage from './pages/dashboard/invita/Invita';
import InvitacionPage from './pages/invitacion/Invitacion';
import RenovarPage from './pages/renovar/Renovar';
import ProgresoPage from './pages/dashboard/progreso/Progreso';
import BienestarPage from './pages/dashboard/bienestar/Bienestar';
import RodrigoPage from './pages/dashboard/rodrigo/Rodrigo';
import PlanesPage from './pages/dashboard/planes/planes';
import CheckoutPage from './pages/dashboard/checkout/checkout';
import MenuPage from './pages/dashboard/menu/menu';
import MiPlanPage from './pages/dashboard/miplan/miplan';

import AuthContextProvider from './context/authContext';
import RegistroPageProfile from './pages/autenticacion/registro/profile';
import RegistroDireccionPage from './pages/autenticacion/registro/direccion';
import RegistroCocinaPage from './pages/autenticacion/registro/Cocina';
import CambiarClavePage from './pages/autenticacion/clave/cambiar';

import ProtectedRoutes from './components/ultil/ProtectedRoutes/ProtectedRoutes';
import { CentroProvider } from './components/Centro/CentroContext';

import PantallaError from './components/ultil/PantallaError';
import AperturaNativa from './components/ultil/AperturaNativa/AperturaNativa';
import { esNativo } from './nativo';
import DescargaIphone from './components/DescargaIphone/DescargaIphone';
import AvisoZonaSinReparto from './components/dashboard/AvisoZonaSinReparto/AvisoZonaSinReparto';

/* Solo al programar: ?apertura en la direccion muestra la apertura en el
   navegador. En el app publicado esto vale siempre false. */
const verApertura = process.env.NODE_ENV !== 'production' && window.location.search.includes('apertura');

function App() {

 
  return (
      <PantallaError>
      {/* Solo en el app instalado: el logo se dibuja al abrir. */}
      {(esNativo || verApertura) && <AperturaNativa />}
      <AuthContextProvider>
        <HelmetProvider>
            <BrowserRouter >
              <CentroProvider>
                {/* En la web desde un iPhone: obligatorio pasar al app (30/11). */}
                <DescargaIphone />
                {/* Al terminar el plan, si su dirección quedó donde ya no repartimos (17/12). */}
                <AvisoZonaSinReparto />
                <Routes>
                  <Route path='' element={<ProtectedRoutes />}>
                    <Route path='/' element={<DashboadHome />} />
                    <Route path='/motorizado' element={<DashboardMotorizado />} />
                    <Route path='/perfil' element={<PerfilPage />} />
                    <Route path='/facturacion' element={ <FacturacionPage /> } />
                    <Route path='/beneficios' element={ <BeneficiosPage /> } />
                    <Route path='/salud-y-bienestar' element={ <BlogPage /> } />
                    <Route path='/salud-y-bienestar/detalle' element={ <DetallePage /> } />
                    <Route path='/preguntas-frecuentes' element={ <PreguntasFrecuentesPage /> } />
                    <Route path='/ubicaciones' element={ <UbicacionesPage /> } />
                    <Route path='/planes' element={ <PlanesPage /> } />
                    <Route path='/checkout' element={ <CheckoutPage /> } />
                    {/* Pantalla propia para elegir el menu, la tarea semanal del
                        cliente. Antes solo existia dentro del panel. */}
                    <Route path='/menu' element={ <MenuPage /> } />
                    {/* Pantalla propia del plan: envios restantes, vencimiento,
                        creditos y compras. Antes no existia en ningun lado. */}
                    <Route path='/mi-plan' element={ <MiPlanPage /> } />
                    {/* Invita y come gratis: el codigo del cliente y su escalera. */}
                    <Route path='/invita' element={ <InvitaPage /> } />
                    {/* Rodrigo, el asistente: conversa, muestra en que trabaja y
                        pide confirmar con un boton antes de cambiar nada. */}
                    <Route path='/progreso' element={ <ProgresoPage /> } />
                    <Route path='/bienestar' element={ <BienestarPage /> } />
                    <Route path='/rodrigo' element={ <RodrigoPage /> } />
                    <Route path='/registro/perfil' element={ <RegistroPageProfile /> } />
                    <Route path='/registro/direccion' element={ <RegistroDireccionPage /> } />
                    <Route path='/registro/cocina' element={ <RegistroCocinaPage /> } />
                    <Route path='/cambiar-clave' element={ <CambiarClavePage /> } />
                  </Route>
                  { 
                    // Rutas Publicas
                  }
                  <Route path='/ingresar' element={ <LoginPage /> } />
                  <Route path='/registro' element={ <RegistroPage /> } />
                  {/* Cobertura, tres preguntas y el plan con su precio, antes
                      de pedir un solo dato de cuenta. Va fuera del area
                      protegida: quien todavia no existe tiene que poder verla. */}
                  <Route path='/empezar' element={ <EmpezarPage /> } />

                  {/* El app por dentro para quien todavia no es cliente: mira
                      el menu, elige su avatar y prueba su direccion sin crear
                      una cuenta. La direccion usa la pantalla del registro. */}
                  {/* El enlace de una invitacion: muestra el codigo y lleva a
                      la tienda del telefono que lo abre. */}
                  <Route path='/i/:codigo' element={ <InvitacionPage /> } />
                  {/* El flujo de renovacion: a donde llegan el WhatsApp y los
                      avisos de "te quedan pocos almuerzos". Abre sin sesion. */}
                  <Route path='/renovar/:codigo' element={ <RenovarPage /> } />
                  <Route path='/visita' element={ <VisitaInicio /> } />
                  <Route path='/visita/cuenta' element={ <VisitaCuenta /> } />
                  <Route path='/visita/direccion' element={ <RegistroDireccionPage visita /> } />

                  {/* Cualquier otra direccion. Sin esto, una URL que no existe
                      —un enlace de WhatsApp que llego con un caracter de mas,
                      un marcador viejo— no coincidia con ninguna ruta y React
                      no dibujaba nada: el cliente veia una pantalla en blanco,
                      sin un boton ni un mensaje, y ahi se acababa su visita. */}
                  <Route path='*' element={ <Navigate to="/" replace /> } />
                </Routes>
              </CentroProvider>
            </BrowserRouter>
          
        </HelmetProvider>
      </AuthContextProvider>
      </PantallaError>
  );
}

export default App;
