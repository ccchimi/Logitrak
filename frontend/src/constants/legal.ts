// Términos y condiciones, política de privacidad y derecho de arrepentimiento.
//
// Los textos describen lo que hace el sistema hoy (ver docs/politica-de-datos.md).
// Logitrak todavía no está constituido como sociedad: el responsable es el
// equipo del proyecto y el contacto, Soporte dentro de la app. Antes de operar
// comercialmente hay que completar RESPONSABLE con los datos de quien preste el
// servicio y hacer revisar los textos por un asesor legal (docs/legal.md). Si
// cambia el contenido, subir VERSION_LEGAL: el registro guarda qué versión
// aceptó cada persona.

export const VERSION_LEGAL = "2026-12-22";

// Quién presta el servicio y es responsable de la base de datos. Sin sociedad
// constituida, no hay razón social ni CUIT que mostrar (ver arriba).
export const RESPONSABLE = {
  marca: "Logitrak",
  descripcion: "un proyecto en etapa de prueba, desarrollado por su equipo y todavía sin sociedad constituida",
  contacto: "Soporte, dentro de la app",
};

// Reclamos de consumo (Ventanilla Única Federal) y órgano de control de datos.
export const URL_RECLAMOS_CONSUMO = "https://www.argentina.gob.ar/produccion/defensadelconsumidor/formulario";
export const URL_AAIP = "https://www.argentina.gob.ar/aaip/datospersonales";

export type SeccionLegal = { titulo: string; parrafos: string[] };
export type DocumentoLegal = { titulo: string; resumen: string; secciones: SeccionLegal[] };
export type ClaveDocumento = "terminos" | "privacidad" | "eliminar-cuenta";

const quienes = `${RESPONSABLE.marca} es ${RESPONSABLE.descripcion}. Para cualquier consulta escribinos a ${RESPONSABLE.contacto}.`;

const TERMINOS: DocumentoLegal = {
  titulo: "Términos y condiciones",
  resumen:
    "Las reglas para usar Logitrak como cliente o como chofer: cómo se cotiza, se paga, se cancela y qué se puede enviar.",
  secciones: [
    { titulo: "1. Quiénes somos", parrafos: [quienes] },
    {
      titulo: "2. Qué es Logitrak",
      parrafos: [
        "Logitrak conecta a quien necesita enviar cargas o paquetes dentro de Argentina con choferes verificados que hacen el retiro y la entrega. Desde la app o la web se cotiza, se paga, se sigue el envío en el mapa y se habla con el chofer y con soporte.",
        "Al crear una cuenta aceptás estos términos y la política de privacidad. Si no estás de acuerdo, no uses el servicio.",
      ],
    },
    {
      titulo: "3. Tu cuenta",
      parrafos: [
        "Tenés que ser mayor de 18 años y cargar datos verdaderos. La cuenta es personal: cuidá tu contraseña y no la compartas. Lo que se haga con tu cuenta se considera hecho por vos, salvo que nos avises que alguien entró sin permiso.",
        "Podés descargar una copia de tus datos o eliminar tu cuenta cuando quieras desde Mi perfil. Podemos suspender una cuenta que incumpla estos términos o se use para fraude, y te avisamos el motivo.",
      ],
    },
    {
      titulo: "4. Cotización y precio",
      parrafos: [
        "El precio sale de la distancia, el peso, el volumen, la cantidad de bultos y el tipo de servicio que elegís. La cotización se muestra antes de pagar, con impuestos incluidos, y se respeta si los datos del envío coinciden con lo declarado.",
        "Si al retirar la carga el peso, el tamaño o la cantidad de bultos no coinciden con lo declarado, el chofer puede no llevarla. En ese caso te avisamos y podés corregir el pedido o cancelarlo.",
      ],
    },
    {
      titulo: "5. Pagos y cupones",
      parrafos: [
        "Los pagos se hacen con los medios que muestra la app (por ejemplo, Mercado Pago). Logitrak no guarda el número de tu tarjeta: lo procesa el proveedor de pagos.",
        "Si un envío no cumple el plazo comprometido, te damos un cupón de descuento automáticamente. Los cupones tienen fecha de vencimiento, no se canjean por dinero y se usan en un solo envío.",
      ],
    },
    {
      titulo: "6. Cancelaciones y devoluciones",
      parrafos: [
        "Podés cancelar un envío desde la app mientras ningún chofer lo haya aceptado. Si ya estaba pagado, te devolvemos el importe por el mismo medio de pago. Los plazos de acreditación dependen del proveedor de pagos y de tu banco.",
        "Si un chofer ya lo aceptó, escribinos a Soporte y lo resolvemos según el estado del viaje.",
      ],
    },
    {
      titulo: "7. Derecho de arrepentimiento",
      parrafos: [
        "Tenés derecho a revocar la contratación dentro de los 10 días corridos desde que la hiciste, sin dar explicaciones (artículo 34 de la Ley 24.240 de Defensa del Consumidor). Lo pedís con el botón \"Botón de arrepentimiento\" que está al pie de la página de inicio, sin necesidad de iniciar sesión.",
        "Al enviarlo te damos un código de seguimiento en el momento. El equipo te contacta por el medio que indiques y la devolución se hace por el mismo medio de pago, sin costo para vos.",
      ],
    },
    {
      titulo: "8. Qué no se puede enviar",
      parrafos: [
        "No transportamos: armas, municiones o explosivos; drogas o sustancias prohibidas; materiales inflamables, tóxicos o peligrosos; animales vivos; dinero en efectivo, títulos o joyas; mercadería robada o de contrabando; ni nada cuyo transporte prohíba la ley.",
        "Quien envía es responsable de que el contenido sea legal y esté bien embalado. El chofer puede rechazar una carga que parezca incumplir estas reglas.",
      ],
    },
    {
      titulo: "9. Daños, pérdidas y reclamos",
      parrafos: [
        "Si tu envío llega dañado o no llega, hacé el reclamo desde Soporte, en el detalle del envío, dentro de las 72 horas de la entrega o de la fecha prevista. Para revisarlo usamos la foto de entrega, el chat del envío y el recorrido del viaje.",
        "Nada de estos términos limita los derechos que te da la Ley 24.240 de Defensa del Consumidor.",
      ],
    },
    {
      titulo: "10. Choferes",
      parrafos: [
        "Para trabajar como chofer hay que postularse desde la app y pasar la verificación de identidad (DNI y selfie). Los datos del vehículo tienen que ser verdaderos.",
        "Además, el chofer carga y mantiene vigente esta documentación: licencia de conducir con la categoría que corresponde al vehículo (A para moto; B1 o superior para utilitario y furgón; C o E para camión); cédula del vehículo (verde o azul) con patente, marca, modelo y año; seguro con responsabilidad civil que cubra el uso comercial o el transporte de mercadería; VTV o RTO vigente, salvo un vehículo nuevo que todavía no la deba; certificado de antecedentes penales del Registro Nacional de Reincidencia emitido hace menos de 90 días, que se renueva cada año; y constancia de inscripción en ARCA (monotributo o responsable inscripto), porque factura su trabajo como independiente.",
        "El equipo de Logitrak revisa cada documento. Mientras falte alguno, esté vencido o haya sido rechazado, el chofer no recibe envíos nuevos. La app le avisa 30 y 7 días antes de cada vencimiento y el día que vence.",
        "El chofer se compromete a retirar y entregar en los horarios acordados, cuidar la carga, usar el PIN de entrega y no contactar al cliente por fuera de la app para otros fines.",
        "Por cada viaje entregado, al chofer le corresponde la tarifa del envío menos la comisión de Logitrak. Logitrak se lo transfiere a la cuenta bancaria o virtual (CBU o CVU) que cargue en la sección Cobros, a su nombre, 72 horas después de la entrega, que es el plazo que tiene el cliente para reclamar. Si hay un reclamo abierto por ese envío, el pago puede demorarse hasta resolverlo.",
      ],
    },
    {
      titulo: "11. Uso correcto",
      parrafos: [
        "No se permite usar Logitrak para fraude, acoso o insultos en los chats, ni intentar acceder a cuentas o datos ajenos, ni interferir con el funcionamiento del servicio.",
      ],
    },
    {
      titulo: "12. Cambios a estos términos",
      parrafos: [
        "Si cambiamos estos términos te avisamos en la app antes de que entren en vigencia. Los cambios no se aplican a envíos ya contratados.",
      ],
    },
    {
      titulo: "13. Ley aplicable y reclamos",
      parrafos: [
        "Estos términos se rigen por las leyes de la República Argentina. Si sos consumidor, podés reclamar ante los tribunales de tu domicilio o en la Ventanilla Única Federal de Defensa del Consumidor, con el enlace \"Defensa de las y los consumidores\" del pie de la página de inicio.",
      ],
    },
  ],
};

const PRIVACIDAD: DocumentoLegal = {
  titulo: "Política de privacidad",
  resumen:
    "Qué datos pedimos, para qué, quién los ve, cuánto tiempo los guardamos y cómo ejercés tus derechos (Ley 25.326).",
  secciones: [
    {
      titulo: "1. Responsable",
      parrafos: [
        `${quienes} El equipo del proyecto es responsable de la base de datos de usuarios de ${RESPONSABLE.marca}.`,
      ],
    },
    {
      titulo: "2. Qué datos usamos y para qué",
      parrafos: [
        "Cuenta: nombre, usuario, contraseña (guardada cifrada, nadie la puede leer), email y teléfono si los cargás. Sirven para identificarte y avisarte del estado de tus envíos.",
        "Envíos: direcciones de retiro y entrega, datos de la carga, mensajes y fotos del chat, foto de comprobante de entrega y PIN de entrega. Sirven para hacer el envío y resolver reclamos.",
        "Pagos: monto, medio de pago y estado. El número de tarjeta lo procesa el proveedor de pagos; Logitrak nunca lo guarda completo.",
        "Choferes: foto del DNI, selfie y datos del documento para verificar la identidad; datos del vehículo (patente, marca, modelo y año); fotos y datos de la licencia, la cédula, el seguro, la VTV o RTO, el certificado de antecedentes y la constancia de ARCA con el CUIT, para habilitarlo a trabajar; la ubicación GPS mientras lleva un envío, para que el cliente lo vea en el mapa; y el CBU o CVU, el titular y el CUIT o CUIL de la cuenta donde cobra, para transferirle lo que le corresponde por cada viaje.",
        "Seguridad: IP y navegador de cada ingreso, para detectar accesos sospechosos.",
      ],
    },
    {
      titulo: "3. Quién ve tus datos",
      parrafos: [
        "El cliente y el chofer de un envío ven solo lo necesario para hacerlo (direcciones, nombre, chat y ubicación durante el viaje). El equipo de Logitrak accede según su función: solo los administradores ven la foto del DNI, la selfie y las fotos de la documentación del chofer, con enlaces que vencen a los 5 minutos.",
        "No vendemos ni cedemos tus datos. Los procesan, por cuenta nuestra, los proveedores que hacen funcionar el servicio: Supabase (base de datos y archivos), Render (servidor), GitHub Pages (sitio web), Mercado Pago (pagos), Google (mapas y rutas) y Expo/Firebase (notificaciones). Algunos de ellos guardan la información fuera de Argentina, con medidas de seguridad equivalentes.",
      ],
    },
    {
      titulo: "4. Cuánto tiempo los guardamos",
      parrafos: [
        "Los datos de la cuenta, mientras la cuenta exista. La ubicación del chofer: solo la última posición del viaje en curso, y se borra al terminar. Las fotos del chat: 90 días desde que termina el envío. La foto de entrega: 180 días. La IP de los ingresos se anonimiza al año.",
        "Las direcciones, los pagos y los cobros de los choferes se conservan como registro de la operación y por obligaciones contables; al eliminar tu cuenta se anonimizan y se borra la cuenta bancaria cargada. Si una postulación de chofer se rechaza, sus fotos no se guardan.",
      ],
    },
    {
      titulo: "5. Tus derechos",
      parrafos: [
        "Podés acceder a tus datos, corregirlos y pedir que se borren. Desde Mi perfil descargás una copia completa en un .zip y eliminás tu cuenta; para corregir algo que no puedas cambiar vos, escribinos a " +
          RESPONSABLE.contacto +
          ". Respondemos el pedido de acceso dentro de los 10 días corridos y el de corrección o supresión dentro de los 5 días hábiles.",
        "La Agencia de Acceso a la Información Pública, en su carácter de órgano de control de la Ley 25.326, tiene la atribución de atender las denuncias y reclamos que se presenten por incumplimiento de las normas sobre protección de datos personales.",
      ],
    },
    {
      titulo: "6. Seguridad",
      parrafos: [
        "Las fotos se guardan en un almacenamiento privado, la conexión está cifrada y cada pedido al servidor comprueba los permisos de quien lo hace. El equipo puede activar la verificación en dos pasos.",
      ],
    },
    {
      titulo: "7. Cookies y almacenamiento del navegador",
      parrafos: [
        "La web no usa cookies de publicidad ni de seguimiento. Guarda en tu navegador solo lo necesario para mantener la sesión abierta y recordar tus preferencias (como el tema claro u oscuro). Al cerrar sesión se borra la sesión guardada.",
      ],
    },
    {
      titulo: "8. Menores de edad",
      parrafos: ["Logitrak es para mayores de 18 años. No pedimos datos de menores a sabiendas."],
    },
    {
      titulo: "9. Cambios a esta política",
      parrafos: [
        "Si cambiamos esta política te avisamos en la app antes de que entre en vigencia, indicando qué cambió.",
      ],
    },
  ],
};

// Google Play pide una página web para pedir que se borre la cuenta, que se
// pueda abrir sin instalar la app (?pagina=eliminar-cuenta).
const ELIMINAR_CUENTA: DocumentoLegal = {
  titulo: "Eliminar tu cuenta",
  resumen: "Cómo borrar tu cuenta de Logitrak y qué pasa con tus datos.",
  secciones: [
    {
      titulo: "1. Desde la app o la web",
      parrafos: [
        "Iniciá sesión en la app o en esta página, entrá a Mi perfil y tocá \"Eliminar cuenta\". Te pedimos tu contraseña para confirmar. La cuenta se borra en el momento y se cierran todas tus sesiones.",
        "Si tenés un envío en curso, como cliente o como chofer, primero tiene que terminar o cancelarse.",
        "Antes de eliminarla podés descargar una copia de tus datos desde Mi perfil → Descargar mis datos.",
      ],
    },
    {
      titulo: "2. Si no podés entrar",
      parrafos: [
        "En la pantalla de ingreso tocá \"¿Te olvidaste la contraseña?\", dejá tu usuario y un email o teléfono, y aclará en el comentario que querés eliminar la cuenta. Soporte confirma que la cuenta es tuya y la elimina dentro de los 5 días hábiles.",
      ],
    },
    {
      titulo: "3. Qué se borra y qué se conserva",
      parrafos: [
        "Se borran: tu nombre, email y teléfono, tu contraseña, tus sesiones y teléfonos para avisos, las fotos del chat y de entrega, y, si sos chofer, la foto del DNI, la selfie, los datos del documento y tu documentación (licencia, cédula, seguro, VTV, antecedentes y constancia de ARCA, con sus fotos).",
        "Se conservan sin datos que te identifiquen: los envíos y los pagos, como registro de la operación y por obligaciones contables. Las direcciones se reemplazan por un texto genérico y de los pagos se quitan los últimos dígitos de la tarjeta.",
      ],
    },
  ],
};

export const DOCUMENTOS_LEGALES: Record<ClaveDocumento, DocumentoLegal> = {
  terminos: TERMINOS,
  privacidad: PRIVACIDAD,
  "eliminar-cuenta": ELIMINAR_CUENTA,
};

// Fecha de VERSION_LEGAL para mostrar ("15/12/2026").
export function fechaVersionLegal(version = VERSION_LEGAL): string {
  const [a, m, d] = version.split("-");
  return `${d}/${m}/${a}`;
}
