// Escaneo del DNI desde el teléfono, del lado de la computadora (pendiente #3):
// muestra el QR, sigue el estado por Realtime (y consultando cada pocos
// segundos, por si Realtime no está) y entrega el resultado a la postulación.
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Image, Modal, StyleSheet, Text, View } from 'react-native';
import { useTema } from '../../hooks/useTema';
import { useMovimientoReducido } from '../../hooks/useMovimientoReducido';
import { DISENO as D } from '../../theme/diseno';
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
const ACTIVOS: EstadoTraspaso[] = ['pendiente', 'abierto', 'completado'];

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
            source={{ uri: traspaso.qr }}
            style={estilos.qrImagen}
            accessibilityLabel="Código QR para abrir la verificación en el teléfono"
        />
    );
}

export default function TraspasoTelefono({ visible, nombreCompleto, dni, urlBase, onCancelar, onCompletar }: Props) {
    const tema = useTema();
    const reducido = useMovimientoReducido();
    const [traspaso, setTraspaso] = useState<TraspasoNuevo | null>(null);
    const [estado, setEstado] = useState<EstadoTraspaso>('pendiente');
    const [error, setError] = useState('');
    // Cada pedido de código tiene un número: "creando" mientras el último no
    // volvió. Abrir el diálogo o tocar "Generar otro código" pide uno nuevo.
    const [pedido, setPedido] = useState(0);
    const [respondido, setRespondido] = useState(-1);
    const creando = visible && respondido !== pedido;
    const terminado = useRef(false);

    useEffect(() => {
        if (!visible) return;
        let vivo = true;
        terminado.current = false;
        void crearTraspaso({ nombreCompleto, dni }, urlBase).then((r) => {
            if (!vivo) return;
            setRespondido(pedido);
            setError(r.exito ? '' : r.error);
            setTraspaso(r.exito ? r.traspaso : null);
            setEstado('pendiente');
        });
        return () => {
            vivo = false;
        };
    }, [visible, pedido, nombreCompleto, dni, urlBase]);

    const generar = () => {
        setError('');
        setPedido((n) => n + 1);
    };

    const revisar = useCallback(async (id: number) => {
        if (terminado.current) return;
        const r = await consultarTraspaso(id);
        if (!r.exito || terminado.current) return;
        if (r.estado === 'completado' && r.resultado) {
            terminado.current = true;
            const escaneo = escaneoDesdeTraspaso(r.resultado);
            if (!escaneo) {
                setEstado('cancelado');
                setError('No pudimos leer el DNI que mandó el teléfono. Generá otro código y probá de nuevo.');
                return;
            }
            setEstado('usado');
            onCompletar(escaneo);
            return;
        }
        setEstado(r.estado);
    }, [onCompletar]);

    const id = traspaso?.id;
    const activo = ACTIVOS.includes(estado);
    useEffect(() => {
        if (!id || !activo) return;
        let suscripcion: { cerrar: () => void } | null = null;
        let vivo = true;
        void escucharTraspaso(id, () => void revisar(id)).then((s) => {
            if (vivo) suscripcion = s;
            else s?.cerrar();
        });
        const consulta = setInterval(() => void revisar(id), MS_CONSULTA);
        return () => {
            vivo = false;
            clearInterval(consulta);
            suscripcion?.cerrar();
        };
    }, [id, activo, revisar]);

    const cerrar = () => {
        if (id && activo && !terminado.current) void cancelarTraspaso(id);
        // La próxima vez que se abra, un código nuevo y sin el error de ahora.
        setTraspaso(null);
        setError('');
        setPedido((n) => n + 1);
        onCancelar();
    };

    const hora = traspaso ? new Date(traspaso.expiraEn).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', hour12: false }) : '';

    return (
        <Modal visible={visible} transparent animationType={reducido ? 'none' : 'fade'} onRequestClose={cerrar}>
            <View style={estilos.overlay}>
                <View style={tema.estilo(estilos.dialogo)} accessibilityViewIsModal>
                    <Text accessibilityRole="header" style={tema.estilo(estilos.titulo)}>
                        Seguí con el teléfono
                    </Text>
                    <Text style={tema.estilo(estilos.texto)}>
                        Escaneá este código con la cámara del teléfono. Se abre Logitrak en el navegador para leer el DNI y
                        sacarte la selfie; cuando termines, la postulación sigue acá sola.
                    </Text>

                    <View style={estilos.qr}>{contenidoDelQr(creando, traspaso)}</View>

                    {traspaso ? (
                        <Text accessibilityLiveRegion="polite" style={tema.estilo(estilos.estado)}>
                            {textoDelEstado(estado)}
                            {activo ? ` El código vence a las ${hora}.` : ''}
                        </Text>
                    ) : null}
                    {error ? (
                        <Text accessibilityRole="alert" style={tema.estilo(estilos.error)}>
                            {error}
                        </Text>
                    ) : null}

                    <View style={estilos.botones}>
                        <Boton texto="Cancelar" secundario onPress={cerrar} />
                        {!activo || error ? <Boton texto="Generar otro código" ocupado={creando} onPress={generar} /> : null}
                    </View>
                </View>
            </View>
        </Modal>
    );
}

const estilos = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.7)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    dialogo: {
        width: '100%',
        maxWidth: 440,
        backgroundColor: '#141414',
        borderRadius: 14,
        borderWidth: 1,
        borderColor: 'rgba(255,214,0,0.3)',
        padding: 22,
    },
    titulo: { color: '#FFFFFF', fontSize: 18, fontWeight: '700', marginBottom: 10 },
    texto: { color: 'rgba(255,255,255,0.78)', fontSize: 14, lineHeight: 20, marginBottom: 16 },
    qr: {
        alignSelf: 'center',
        minWidth: 240,
        minHeight: 240,
        backgroundColor: '#FFFFFF',
        borderRadius: 12,
        padding: 10,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 14,
    },
    qrImagen: { width: 220, height: 220 },
    enlace: { color: D.fondo, fontSize: 12, textAlign: 'center' },
    estado: { color: '#FFFFFF', fontSize: 14, lineHeight: 20, textAlign: 'center', marginBottom: 10 },
    error: { color: '#FF8A8A', fontSize: 13, marginBottom: 10 },
    botones: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 6 },
});
