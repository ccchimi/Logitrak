// Todo lo que la Web App carga después de la portada sale de este único
// paquete (ver App.tsx). Si el escaneo del DNI tuviera su propio paquete,
// Expo armaría otro "común" con lo que comparte con la navegación (Supabase,
// la cámara, React Navigation) y lo descargaría siempre, junto con la portada.
export { default as AppNavigator } from "./AppNavigator";
export { default as EscaneoEnTelefonoScreen } from "../screens/EscaneoEnTelefonoScreen";
export { olvidarCredencialRealtime } from "../services/realtimeSoporte";
export { DocumentoLegal } from "../screens/DocumentoLegalScreen";
export { Arrepentimiento } from "../screens/ArrepentimientoScreen";
