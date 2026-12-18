import React,{ useState, useEffect } from "react";
import './login.scss';

import TextField from '@mui/material/TextField';
import FormGroup from '@mui/material/FormGroup';

import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import * as Yup from "yup";
import Recuperar from './Recuperar';

import axios from 'axios';
import {useAuthContext} from '../../../context/authContext';
import { useNavigate, Link } from "react-router-dom";
import MarcoAuth from './../../../components/auth/Marco/MarcoAuth';
import { motion, alToque } from './../../../components/ultil/Motion/Motion';
import { API_URL } from '../../../config';
import { useVerClave } from '../../../components/ultil/VerClave';
import { esNativo } from '../../../nativo';
import IngresoNativo from './IngresoNativo';

const IcoError = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
       strokeLinecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7.6v5M12 16.2v.2"/></svg>
);

const LoginPage = (props) => {

  const verClave = useVerClave();  
  let navigate = useNavigate();
  const { handleUpdateToken, removeLocalstorage } = useAuthContext();

  const [bodyFields,setBodyFields] = useState({
    lfcorreo:'',
    lfpassword:''
  });
      
  /**
 * Deja el usuario como esta guardado en la base.
 *
 * Los telefonos se guardan con el 51 adelante, y nadie escribe su celular
 * asi: la busqueda es por igualdad exacta, de modo que "987654321" no
 * encontraba a nadie. El correo se deja tal cual, que la base no distingue
 * mayusculas.
 */
const normalizarUsuario = (valor) => {
  const v = (valor || '').trim();
  if (v.includes('@')) return v;
  const digitos = v.replace(/\D/g, '');
  if (digitos.length === 9 && digitos.startsWith('9')) return `51${digitos}`;
  return digitos || v;
};

/* El celular vale con 9 digitos, o con el 51 delante, o tal como lo tenga
   guardado quien lo dio de alta. Antes solo se aceptaban 9: los motorizados
   estan cargados con 10 y 11 digitos, asi que el formulario ni siquiera los
   dejaba apretar "entrar". */
const pareceCelular = (digitos) =>
  (digitos.length === 9 && digitos.startsWith('9'))
  || (digitos.length === 10 && digitos.startsWith('9'))
  || (digitos.length === 11 && digitos.startsWith('51'));

const validationSchema = Yup.object().shape({

    /* Correo O celular. El servidor autentica por cualquiera de los dos desde
       siempre; era esta validacion la que obligaba al correo. Hay clientes que
       no quieren dar su correo, y otros que dieron uno equivocado al migrar:
       para ellos el celular es el unico dato que si es suyo. */
    lfcorreo: Yup.string()
      .required('Escribe tu celular.')
      .test('celular', 'Escribe tu celular de 9 dígitos.',
        (valor) => {
          const v = (valor || '').trim();
          if (v.includes('@')) return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v);
          return pareceCelular(v.replace(/\D/g, ''));
        }),
    lfpassword: Yup.string()
    .required('Ingrese un telefono valido por favor.')
    .min(3,'Ingrese un telefono valido por favor.')
  });

  const handleFieldChange = (e) => {
    setBodyFields({
        ...bodyFields,
        [e.target.name]:e.target.value
    })
  }

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
      mode: "all",
      shouldUnregister: true,
      resolver: yupResolver(validationSchema),
  });

  const [errorAxios,setErrorAxios] = useState(false);
  // Sin esto el boton no daba ninguna senal entre el toque y la respuesta, y
  // el cliente lo pulsaba tres veces creyendo que no habia pasado nada.
  const [enviando,setEnviando] = useState(false);
  // 'entrar' o 'recuperar'. Misma ruta: quien olvido su clave no deberia
  // perder de vista donde estaba.
  const [modo,setModo] = useState('entrar');

  const sendData = () =>{
    setEnviando(true);
    setErrorAxios(false);
    axios.post(`${API_URL}auth/login`,
        {
          username: normalizarUsuario(bodyFields.lfcorreo),
          password:bodyFields.lfpassword
        }).then((resp)=>{
          if(resp.status === 200){

            let userDate = resp.data.data;

            userDate.log = normalizarUsuario(bodyFields.lfcorreo);
            handleUpdateToken(resp.data.data.token,userDate);

            /* Cada rol a su casa. Un motorizado no tiene plan, asi que al
               mandarlo a '/' el panel del cliente no encontraba ninguno y lo
               rebotaba a comprar uno: parecia que su cuenta no servia. */
            if (userDate.role === 'DELIVERY') {
              navigate('/motorizado');
            } else if (userDate.mustChangePassword) {
              /* Entro con la clave que le pusimos en la carga masiva: elige la
                 suya antes de ver nada. */
              navigate('/cambiar-clave');
            } else {
              /* Si venia de un link (renovar su plan), vuelve a donde iba. */
              let destino = '/';
              try {
                destino = window.localStorage.getItem('alIngresar') || '/';
                window.localStorage.removeItem('alIngresar');
              } catch (e) { /* sin almacenamiento: al inicio */ }
              navigate(destino);
            }
          }
          
        }).catch((error) =>{
          console.log(error)
          setEnviando(false);
          /* El servidor distingue "clave incorrecta" de "cuenta sin verificar",
             y aqui se mostraba siempre lo mismo: "revisa tu contraseña". Quien
             tenia la cuenta sin verificar volvia a escribir la clave una y otra
             vez —nunca iba a entrar asi— y terminaba escribiendo a soporte
             convencido de que la plataforma estaba caida. */
          setErrorAxios(error?.response?.data?.message || true);
        })
  }
  
  const onSubmitHandler = (data) => {
    sendData(data)
  };

  useEffect(()=>{
    removeLocalstorage();
  },[])

  /* Cuantas veces se intento entrar con algo mal: el ingreso del app hace
     temblar los campos con cada intento fallido. */
  const [intento,setIntento] = useState(0);
  useEffect(()=>{
    if (errorAxios) setIntento((i) => i + 1);
  },[errorAxios])

  const vencida = typeof window !== 'undefined' && window.location.search.includes('sesion=vencida');

  if (esNativo) {
    const errorTexto = errorAxios
      ? (typeof errorAxios === 'string'
          ? errorAxios
          : 'Los datos no coinciden. Revisa tu celular y tu contraseña.')
      : intento > 0 && (errors.lfcorreo?.message
          || (errors.lfpassword ? 'Escribe tu contraseña.' : ''));
    return (
      <IngresoNativo
        campos={bodyFields}
        registrarCelular={register("lfcorreo", { onChange: handleFieldChange })}
        registrarClave={register("lfpassword", { onChange: handleFieldChange })}
        verClave={verClave}
        alEnviar={handleSubmit(onSubmitHandler, () => setIntento((i) => i + 1))}
        enviando={enviando}
        errorTexto={errorTexto || ''}
        intento={intento}
        modo={modo}
        setModo={setModo}
        vencida={vencida}
      />
    );
  }


  return (
    <MarcoAuth>
      <h1 className="afAuth__titular">
        <span className="t1">Hola de nuevo,</span>
        entra a tu plan
      </h1>
      <p className="afAuth__bajada">
        Aquí ves tus almuerzos de la semana, tu plan y tus entregas.
      </p>

      {/* Se llega aqui desde una sesion vencida. Sin este aviso, el cliente
          cree que el app lo boto y vuelve a escribir por WhatsApp. */}
      {typeof window !== 'undefined' && window.location.search.includes('sesion=vencida') &&
        <div className="afAuth__aviso">
          Por seguridad cerramos tu sesión. Vuelve a entrar con tu celular y tu contraseña.
        </div>
      }

      {modo === 'recuperar' ? (
        <Recuperar
          volver={() => setModo('entrar')}
          telefonoInicial={bodyFields ? bodyFields.lfcorreo : ''}
        />
      ) : (
      <form onSubmit={handleSubmit(onSubmitHandler)}
            className={enviando ? 'afAuth__ocupado' : undefined}>
        <div className="afCampo">
          <TextField 
            label="Celular" 
            variant="filled"
            id="lfcorreo" 
            name="lfcorreo" 
            type="text"
            inputMode="numeric"
            autoComplete="username"
            value={bodyFields ? bodyFields.lfcorreo : ''}
            error={errors.lfcorreo ? true : false}
            {...register("lfcorreo", { onChange: handleFieldChange })}
          />
        </div>
        <div className="afCampo">
          <TextField 
            label="Contraseña" 
            variant="filled"
            id="lfpassword" 
            name="lfpassword" 
            type={verClave.type}
            InputProps={verClave.InputProps}
            autoComplete="current-password"
            value={bodyFields ? bodyFields.lfpassword : ''}
            error={errors.lfpassword ? true : false}
            {...register("lfpassword", { onChange: handleFieldChange })}
          />
        </div>

        {errorAxios &&
          <div className="afAuth__error">
            <IcoError />
            {typeof errorAxios === 'string'
              ? errorAxios
              : 'Los datos no coinciden. Revisa tu correo o celular y tu contraseña.'}
          </div>
        }

        <div className="afLogin__opts">
          <FormGroup>
            {/* Era una casilla sin estado ni efecto: la sesion dura 30 dias
                siempre, marcara lo que marcara. Peor aun, quien la dejaba sin
                marcar creia que por eso lo sacaba el sistema. Ahora lo dice. */}
            <span className="afLogin__dura">Tu sesión dura 30 días</span>
          </FormGroup>
          {/* Antes esto abria un chat de WhatsApp y alguien tenia que cambiar
              la clave a mano en la base. Ahora el cliente lo resuelve solo. */}
          <button type="button" className="afEnlace" onClick={() => setModo('recuperar')}>
            Olvidé mi contraseña
          </button>
        </div>

        <motion.button type="submit" className="afBtn afBtn--mint"
          disabled={enviando} {...alToque}>
          {enviando ? 'Entrando…' : 'Ingresar'}
        </motion.button>
      </form>
      )}

      {/* No existia ninguna puerta de ingreso a registro: quien llegaba aqui
          sin cuenta se quedaba encerrado en esta pantalla. */}
      <p className="afAuth__pie">
        ¿Es tu primera vez? <Link to="/empezar">Ver mi plan</Link>
      </p>

      {/* Quien entra por la web tiene que saber que existe el app. Las dos
          tiendas ya estan publicadas: App Store desde el 06/11 y Google Play
          desde diciembre. */}
      <div className="afTiendas">
        <p className="afTiendas__t">Lleva Allpa Food en tu celular</p>
        <div className="afTiendas__fila">
          <a className="afTienda" href="https://apps.apple.com/pe/app/allpa-food-comida-saludable/id6828184246"
             target="_blank" rel="noopener noreferrer" aria-label="Descargar en el App Store">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M16.4 12.7c0-2.3 1.9-3.4 2-3.5-1.1-1.6-2.8-1.8-3.4-1.8-1.4-.1-2.8.9-3.5.9-.7 0-1.8-.9-3-.8-1.5 0-2.9.9-3.7 2.3-1.6 2.7-.4 6.8 1.1 9 .8 1.1 1.7 2.3 2.9 2.3 1.2 0 1.6-.7 3-.7s1.8.7 3 .7c1.3 0 2.1-1.1 2.8-2.2.9-1.3 1.3-2.5 1.3-2.6 0 0-2.5-1-2.5-3.6zM14.2 5.1c.6-.8 1-1.9.9-3-.9 0-2 .6-2.7 1.4-.6.7-1.1 1.8-.9 2.9 1 .1 2-.5 2.7-1.3z"/></svg>
            <span><small>Descárgalo en</small><b>App Store</b></span>
          </a>
          <a className="afTienda" href="https://play.google.com/store/apps/details?id=com.allpafood.app"
             target="_blank" rel="noopener noreferrer" aria-label="Descargar en Google Play">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M3.6 2.3c-.3.3-.5.8-.5 1.4v16.6c0 .6.2 1.1.5 1.4l.1.1 9.3-9.3v-.2L3.6 2.3z"/><path fill="currentColor" opacity=".6" d="M16.2 15.6l-3.1-3.1v-.2l3.1-3.1.1.1 3.7 2.1c1.1.6 1.1 1.6 0 2.2l-3.8 2z"/><path fill="#3CFB9F" d="M16.3 15.5l-3.2-3.2-9.5 9.4c.4.4 1 .4 1.7.1l11-6.3"/><path fill="#3CFB9F" opacity=".6" d="M16.3 8.9L5.3 2.7c-.7-.4-1.3-.3-1.7.1l9.5 9.4 3.2-3.3z"/></svg>
            <span><small>Disponible en</small><b>Google Play</b></span>
          </a>
        </div>
      </div>
    </MarcoAuth>
  )
};

export default LoginPage;
