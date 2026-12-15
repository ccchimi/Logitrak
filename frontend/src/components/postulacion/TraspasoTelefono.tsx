import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Image, Modal, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useTema } from '../../hooks/useTema';
import { useMovimientoReducido } from '../../hooks/useMovimientoReducido';
import { DISENO as D, RADIOS } from '../../theme/diseno';
import { Vencimiento } from './GuiaIdentidad';
import Icono from '../Icono';
import Boton from '../Boton';
import type { ResultadoEscaneo } from '../EscanerIdentidad';
import {
    cancelarTraspaso,
    consultarTraspaso,
    crearTraspaso,
    escucharTraspaso,
    type EstadoTraspaso,
    type TraspasoNuevo,
} from '../../services/traspasoIdentidadService';
import { escaneoDesdeTraspaso, textoDelEstado } from '../../helpers/traspasoIdentidad';

const MS_CONSULTA = 3000;
const ACTIVOS: EstadoTraspaso[] = ['pendiente', 'abierto'];

type Props = {
    visible: boolean;
    nombreCompleto: string;
    dni: string;
    /** Dirección de la Web App en la que está la computadora. */
    urlBase: string;
    onCancelar: () => void;
    onCompletar: (resultado: ResultadoEscaneo) => void;
};

/** El QR; si el servidor no pudo dibujarlo, el enlace para copiar. */
function contenidoDelQr(creando: boolean, traspaso: TraspasoNuevo | null) {
    if (creando) return <ActivityIndicator color={D.fondo} accessibilityLabel="Generando el código" />;
    if (!traspaso) return null;
    if (!traspaso.qr) {
        return (
            <Text selectable style={estilos.enlace}>
                {traspaso.enlace}
            </Text>
        );
    }
    return (
        <Image
            resizeMode="contain"
            source={{ uri: traspaso.qr }}
            style={estilos.qrImagen}
            accessibilityLabel="Código QR para abrir la verificación en el teléfono"
        />
    );
}

export default function TraspasoTelefono(props: Props) {
    const [intento, setIntento] = useState(0);
    if (!props.visible) return null;
    return <SesionQr key={intento} {...props} regenerar={() => setIntento(n => n + 1)} />;
}

function SesionQr({ nombreCompleto, dni, urlBase, onCancelar, onCompletar, regenerar }: Props & { regenerar: () => void }) {
    const { estilo, colores } = useTema();
    const reducido = useMovimientoReducido();
    const [traspaso, setTraspaso] = useState<TraspasoNuevo | null>(null);
    const [estado, setEstado] = useState<EstadoTraspaso>('pendiente');
    const [error, setError] = useState('');
    const [aviso, setAviso] = useState('');
    const cancelar = useRef<() => void>(() => {});
    const completar = useRef(onCompletar);
    useEffect(() => { completar.current = onCompletar; }, [onCompletar]);

    useEffect(() => {
        let vigente = true;
        let consultando = false;
        let id: number | undefined;
        let intervalo: ReturnType<typeof setInterval> | undefined;
        let canal: { cerrar: () => void } | null = null;

        function detener() {
            vigente = false;
            clearInterval(intervalo);
            canal?.cerrar();
            canal = null;
        }

        async function revisar() {
            if (!vigente || !id || consultando) return;
            consultando = true;
            const r = await consultarTraspaso(id);
            consultando = false;
            if (!vigente) return;
            if (!r.exito) {
                if (r.error.includes('No existe ese código')) {
                    detener();
                    setEstado('cancelado');
                    setError(r.error);
                } else {
                    setAviso(r.error + ' Vamos a volver a consultar automáticamente.');
                }
                return;
            }
            setAviso('');
            if (!ACTIVOS.includes(r.estado)) detener();
            if (r.estado === 'completado' || r.estado === 'usado') {
                const escaneo = r.estado === 'completado' && r.resultado && escaneoDesdeTraspaso(r.resultado);
                if (!escaneo) {
                    setEstado('cancelado');
                    setError(r.estado === 'usado'
                        ? 'El código ya se usó. No recibimos las capturas en esta ventana.'
                        : 'No pudimos procesar el DNI recibido. Generá otro código y repetí las capturas.');
                    return;
                }
                setEstado('completado');
                completar.current(escaneo);
                return;
            }
            setEstado(r.estado);
        }

        async function iniciar() {
            const r = await crearTraspaso({ nombreCompleto, dni }, urlBase);
            if (!vigente) {
                if (r.exito) void cancelarTraspaso(r.traspaso.id);
                return;
            }
            if (!r.exito) {
                setError(r.error);
                return;
            }
            id = r.traspaso.id;
            setTraspaso(r.traspaso);
            intervalo = setInterval(() => void revisar(), MS_CONSULTA);
            const suscripcion = await escucharTraspaso(id, revisar).catch(() => null);
            if (vigente) canal = suscripcion;
            else suscripcion?.cerrar();
        }
        void iniciar();
        cancelar.current = () => {
            if (vigente && id) void cancelarTraspaso(id);
            detener();
        };
        return cancelar.current;
    }, [nombreCompleto, dni, urlBase]);

    const cerrar = () => {
        cancelar.current();
        onCancelar();
    };
    const activo = ACTIVOS.includes(estado);
    const abierto = estado === 'abierto';
    const mostrarQr = estado === 'pendiente' && !error;
    let mensaje = textoDelEstado(estado);
    if (!traspaso) mensaje = 'Generando el código…';
    else if (mostrarQr && !traspaso.qr) mensaje = 'Copiá este enlace y abrilo en tu teléfono.';
    return (
        <Modal supportedOrientations={["portrait", "portrait-upside-down", "landscape-left", "landscape-right"]}
          transparent animationType={reducido ? 'none' : 'fade'} onRequestClose={cerrar}>
            <ScrollView style={estilos.overlay} contentContainerStyle={estilos.centro}>
                <View style={estilo(estilos.dialogo)} accessibilityViewIsModal>
                    <Icono nombre={abierto ? 'check' : 'phone'} color={abierto ? colores.exito : colores.acento} size={30} />
                    <Text accessibilityRole="header" style={estilo(estilos.titulo)}>
                        {abierto ? 'Enlace abierto en el teléfono' : 'Seguí con el teléfono'}
                    </Text>
                    {mostrarQr && (
                        <View style={estilos.qr}>{contenidoDelQr(!traspaso, traspaso)}</View>
                    )}
                    {!error && (
                        <Text accessibilityLiveRegion="polite" style={estilo(estilos.estado)}>
                            {mensaje}
                        </Text>
                    )}
                    {activo && traspaso && (
                        <>
                            <Text style={estilo(estilos.texto)}>
                                {abierto ? 'Esperando las capturas. Dejá esta ventana abierta. Si generás otro código, el enlace anterior dejará de funcionar.'
                                    : 'Esperando que abras el enlace. Permití el acceso a la cámara en el teléfono y dejá esta ventana abierta. No compartas el código.'}
                            </Text>
                            <Vencimiento fecha={traspaso.expiraEn} />
                        </>
                    )}
                    {!!(error || aviso) && (
                        <Text accessibilityRole="alert" style={[estilos.texto, { color: colores.error }]}>{error || aviso}</Text>
                    )}
                    {(abierto || !!error || !!aviso || estado === 'vencido' || estado === 'cancelado') && (
                        <Boton texto="Generar otro código" secundario={abierto} onPress={regenerar} />
                    )}
                    <Boton texto="Cancelar" secundario onPress={cerrar} />
                </View>
            </ScrollView>
        </Modal>
    );
}

const estilos = StyleSheet.create({
    overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)' },
    centro: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', padding: 16 },
    dialogo: {
        width: '100%', maxWidth: 460, backgroundColor: D.superficie, gap: 14,
        borderRadius: RADIOS.modal, borderWidth: 1, borderColor: D.borde, padding: 22,
    },
    titulo: { color: D.texto, fontSize: 22, fontFamily: D.titulo },
    texto: { color: D.secundario, fontSize: 16, lineHeight: 23, fontFamily: 'DMSans_400Regular' },
    qr: {
        alignSelf: 'center', width: '100%', maxWidth: 252, minHeight: 90,
        backgroundColor: '#FFFFFF', borderRadius: RADIOS.imagen, padding: 14, justifyContent: 'center',
    },
    qrImagen: { width: '100%', aspectRatio: 1 },
    enlace: { color: D.fondo, fontSize: 14, textAlign: 'center' },
    estado: { color: D.texto, fontFamily: D.medio, fontSize: 15, lineHeight: 22 },
});
