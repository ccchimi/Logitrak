export const DISENO = {
  fondo: "#202020",
  superficie: "#2C2C2C",
  tarjeta: "#353535",
  profundo: "#171717",
  amarillo: "#FFDE00",
  amarilloOscuro: "#D8B600",
  texto: "#FFFFFF",
  secundario: "#BDBDBD",
  borde: "rgba(255,255,255,0.14)",
  titulo: "Poppins_600SemiBold",
  cuerpo: "Poppins_400Regular",
  medio: "Poppins_500Medium",
  negrita: "Poppins_700Bold",
  campoOscuro: "#242424",
  seleccion: "#393526",
  campo: "#494949",
};

// Radios decorativos compartidos por web, Android e iOS.
const esquina = 0;
export const RADIOS = {
  tarjeta: esquina,
  boton: esquina,
  input: esquina,
  modal: esquina,
  contenedor: esquina,
  navegacion: esquina,
  etiqueta: esquina,
  imagen: esquina,
  flotante: esquina,
  mensaje: esquina,
  progreso: esquina,
} as const;

// Formas funcionales independientes de las esquinas decorativas.
export const FORMA = {
  punto: 999, // Disponibilidad, estado de pedidos y seguimiento en vivo.
  selector: 999, // Selección única y piezas móviles del interruptor.
  guiaFacial: 999, // Óvalo de encuadre de la cámara.
  marcadorGPS: 18, // Posición del vehículo en el mapa nativo.
} as const;
