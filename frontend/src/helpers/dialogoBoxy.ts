import { CATEGORIAS_CARGA } from '../services/botLogistica/conocimiento';
import { analizarCarga, esAfirmacion, esNegacion, extraerSolicitud, interpretarRespuesta, normalizar } from '../services/botLogistica';
import { cotizarSync } from '../services/botLogistica/tarifas';
import { validarCarga } from '../services/botLogistica/coherencia';
import { datosSolicitud } from '../services/solicitudEnvioService';
import { CHAT_STEPS, type CampoEnvio, type EnvioData } from './pasosSolicitudEnvio';

export const editar = ['Cambiar origen', 'Cambiar destino', 'Cambiar descripción', 'Cambiar peso', 'Cambiar bultos', 'Cambiar medidas'];
export const revisar = ['Confirmar y cotizar', 'Editar información', 'Cancelar'];
export const aceptar = ['Sí, exactamente', 'No, es otra cosa'];
export const medidas = ['Cambiar largo', 'Cambiar ancho', 'Cambiar alto'];
export type Propuesta = {
    datos: Partial<EnvioData>;
    zonas: Partial<Pick<EnvioData, 'origen' | 'destino'>>;
    pregunta: string;
    ambiguo: boolean;
    unitario?: number;
};

function proponerRuta(solicitud: ReturnType<typeof extraerSolicitud>, actuales: EnvioData, datos: Partial<EnvioData>) {
    const zonas: Propuesta['zonas'] = {};
    for (const lado of ['origen', 'destino'] as const) {
        const lugar = solicitud[lado];
        if (!lugar || actuales[lado]) continue;
        const direccion = interpretarRespuesta(lado, lugar);
        if (direccion.resultado === 'aceptado') datos[lado] = direccion.valorNormalizado;
        else zonas[lado] = lugar;
    }
    return zonas;
}

export function proponer(texto: string, campo: CampoEnvio, actuales: EnvioData): Propuesta | null {
    if (actuales.descripcion || !['origen', 'destino', 'descripcion'].includes(campo)) return null;
    const s = extraerSolicitud(texto);
    if (!s.origen && !s.bultos && !s.pesos.length) return null;
    if (!analizarCarga(s.descripcion).apta || texto.includes('|')) return null;
    if (s.peso && interpretarRespuesta('peso', s.peso + ' kg').resultado !== 'aceptado') return null;
    if (s.bultos && interpretarRespuesta('bultos', String(s.bultos)).resultado !== 'aceptado') return null;
    const datos: Partial<EnvioData> = { descripcion: s.descripcion };
    const zonas = proponerRuta(s, actuales, datos);
    if (s.bultos && !actuales.bultos) datos.bultos = String(s.bultos);
    if (s.peso && !actuales.peso) datos.peso = String(s.peso);
    return { datos, zonas, pregunta: preguntaPropuesta(s, datos, actuales), ambiguo: s.ambiguo, unitario: s.unitario };
}

function preguntaPropuesta(s: ReturnType<typeof extraerSolicitud>, datos: Partial<EnvioData>, actuales: EnvioData) {
    const detalles = [
        datos.descripcion, datos.peso && datos.peso + ' kg en total',
        s.unitario && s.unitario + ' kg por bulto',
        s.origen && !actuales.origen && 'desde ' + s.origen,
        s.destino && !actuales.destino && 'hasta ' + s.destino,
    ].filter(Boolean);
    return 'Entendí ' + detalles.join(', ') + '. ¿Es correcto?';
}

export function resumen(datos: EnvioData) {
    const carga = analizarCarga(datos.descripcion);
    const filas = CHAT_STEPS.slice(0, 5).map(({ field }, i) => {
        const nombre = ['Retiro', 'Entrega', 'Carga', 'Peso total', 'Bultos'][i];
        const sufijo = field === 'peso' ? ' kg' : '';
        return nombre + ' · ' + (datos[field] ? datos[field] + sufijo : 'pendiente');
    });
    const lados = [datos.largo, datos.ancho, datos.alto].map(v => v || '—');
    filas.push('Largo × ancho × alto · ' + lados.join(' × ') + ' cm');
    if (carga.apta) {
        const categorias = [...new Set(carga.objetos.map(o => o.ficha.categoria))];
        const nombres = CATEGORIAS_CARGA.filter(c => categorias.includes(c.id)).map(c => c.etiqueta);
        filas.push(nombres.join(' · '), ...carga.perfil.requisitos);
    }
    if (lados.includes('—')) filas.push('Sin las tres medidas no se calcula el peso volumétrico.');
    return filas.join('\n');
}

export function revisarDatos(datos: EnvioData, completo: boolean) {
    if (!datos.descripcion || !datos.peso) return;
    const solicitud = datosSolicitud(datos);
    if (completo) {
        const resultado = cotizarSync(solicitud);
        if (!resultado.exito) return resultado.problemas[0];
        return;
    }
    const parcial = validarCarga(solicitud);
    if ('codigo' in parcial && (datos.bultos || parcial.codigo !== 'bultos_invalido')) return parcial;
}

export function resolverAclaracion(anterior: string, respuesta: string) {
    if (!anterior) return respuesta;
    const n = normalizar(respuesta);
    if (['temperatura ambiente', 'refrigerado', 'congelado', 'con vidrio', 'sin vidrio', 'vacia'].includes(n)) {
        return anterior + ' ' + respuesta;
    }
    if (analizarCarga(anterior).opciones?.includes('Con vidrio')) {
        if (esAfirmacion(n)) return anterior + ' con vidrio';
        if (esNegacion(n)) return anterior + ' sin vidrio';
    }
    const pendiente = extraerSolicitud(anterior);
    if (/^(?:son )?(?:\w+ )?(?:cajas?|regalos?|paquetes?|bultos?)$/.test(normalizar(pendiente.descripcion))) {
        if (/^vaci[oa]s?$/.test(n)) return anterior + ' ' + respuesta;
        return anterior + ' con ' + respuesta;
    }
    return respuesta;
}

export function siguiente(datos: EnvioData, saltados: CampoEnvio[]) {
    const indice = CHAT_STEPS.findIndex(p => !datos[p.field] && !saltados.includes(p.field));
    return indice === -1 ? CHAT_STEPS.length : indice;
}

export function camposParaEditar(comando: string) {
    if (comando.includes('direccion')) return editar.slice(0, 2);
    if (comando.includes('medida')) return medidas;
    return editar;
}

export function corregirBultos(descripcion: string, valor: string) {
    return descripcion.replace(/^(?:\d+|un|una|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez) (caja|paquete|bulto)s?\b/i, (_, unidad) =>
        valor + ' ' + unidad + (valor === '1' ? '' : 's'));
}

export function opcionesProblema(codigo: string, descripcion: string) {
    const opciones = ['Cambiar descripción', 'Hablar con soporte'];
    if (codigo === 'peso_incoherente') {
        if (/^(?:una? )?heladera$/i.test(descripcion)) opciones.unshift('Es una heladera portátil');
        return ['Cambiar peso', 'Es una miniatura', ...opciones];
    }
    if (codigo === 'dimensiones_incoherentes') return ['Cambiar medidas', 'Es una miniatura', ...opciones];
    return [...editar, 'Hablar con soporte'];
}
