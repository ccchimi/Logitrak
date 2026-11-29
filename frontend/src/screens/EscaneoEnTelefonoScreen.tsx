// Escaneo del DNI desde el teléfono, del lado del teléfono (pendiente #3). Se
// abre desde el QR de la computadora (…?escanear=código), sin iniciar sesión:
// el código de un solo uso es la autorización. Usa el mismo escáner que la
// postulación y manda el resultado a la computadora.
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTema } from '../hooks/useTema';
import { DISENO as D } from '../theme/diseno';
import Boton from '../components/Boton';
import EscanerIdentidad, { type ResultadoEscaneo } from '../components/EscanerIdentidad';
import { abrirTraspaso, enviarResultadoTraspaso } from '../services/traspasoIdentidadService';

type Estado =
    | { fase: 'cargando' }
    | { fase: 'listo'; nombreCompleto: string; dni: string }
    | { fase: 'enviando'; nombreCompleto: string; dni: string }
    | { fase: 'terminado'; mensaje: string }
    | { fase: 'error'; mensaje: string };

export default function EscaneoEnTelefonoScreen({ codigo }: { codigo: string }) {
    const tema = useTema();
    const [estado, setEstado] = useState<Estado>({ fase: 'cargando' });
    const [escaner, setEscaner] = useState(false);
    const [errorEnvio, setErrorEnvio] = useState('');

    useEffect(() => {
        let vivo = true;
        void abrirTraspaso(codigo).then((r) => {
            if (!vivo) return;
            setEstado(r.exito ? { fase: 'listo', nombreCompleto: r.nombreCompleto, dni: r.dni } : { fase: 'error', mensaje: r.error });
        });
        return () => {
            vivo = false;
        };
    }, [codigo]);

    const enviar = async (resultado: ResultadoEscaneo) => {
        if (estado.fase !== 'listo') return;
        setEscaner(false);
        setErrorEnvio('');
        setEstado({ ...estado, fase: 'enviando' });
        const r = await enviarResultadoTraspaso(codigo, {
            dniEscaneado: resultado.dniEscaneado,
            selfieBase64: resultado.selfieBase64,
            dniFrenteBase64: resultado.dniFrenteBase64,
            livenessOk: resultado.livenessOk,
        });
        if (r.exito) setEstado({ fase: 'terminado', mensaje: r.mensaje });
        else {
            setErrorEnvio(r.error);
            setEstado({ ...estado, fase: 'listo' });
        }
    };

    return (
        <SafeAreaView style={tema.estilo(estilos.pantalla)}>
            <View style={tema.estilo(estilos.tarjeta)}>
                <Text accessibilityRole="header" style={tema.estilo(estilos.titulo)}>
                    Verificación de identidad
                </Text>

                {estado.fase === 'cargando' ? <ActivityIndicator color={tema.color(D.amarillo)} accessibilityLabel="Cargando" /> : null}

                {estado.fase === 'error' || estado.fase === 'terminado' ? (
                    <Text
                        accessibilityRole={estado.fase === 'error' ? 'alert' : undefined}
                        accessibilityLiveRegion="polite"
                        style={tema.estilo(estilos.texto)}
                    >
                        {estado.mensaje}
                    </Text>
                ) : null}

                {estado.fase === 'listo' || estado.fase === 'enviando' ? (
                    <>
                        <Text style={tema.estilo(estilos.texto)}>
                            Para la postulación de {estado.nombreCompleto}. Vas a escanear el código del dorso del DNI,
                            sacarle una foto al frente y sacarte una selfie. Cuando termines, la postulación sigue en la
                            computadora.
                        </Text>
                        {errorEnvio ? (
                            <Text accessibilityRole="alert" style={tema.estilo(estilos.error)}>
                                {errorEnvio}
                            </Text>
                        ) : null}
                        <Boton
                            texto={estado.fase === 'enviando' ? 'Enviando a la computadora…' : 'Empezar'}
                            icono="card"
                            ocupado={estado.fase === 'enviando'}
                            onPress={() => setEscaner(true)}
                        />
                        <EscanerIdentidad
                            visible={escaner}
                            nombreCompleto={estado.nombreCompleto}
                            dni={estado.dni}
                            onCancelar={() => setEscaner(false)}
                            onCompletar={(r) => void enviar(r)}
                        />
                    </>
                ) : null}
            </View>
        </SafeAreaView>
    );
}

const estilos = StyleSheet.create({
    pantalla: { flex: 1, backgroundColor: D.fondo, justifyContent: 'center', padding: 20 },
    tarjeta: {
        backgroundColor: D.superficie,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: D.borde,
        padding: 22,
        gap: 14,
        width: '100%',
        maxWidth: 480,
        alignSelf: 'center',
    },
    titulo: { color: D.texto, fontSize: 20, fontFamily: D.titulo },
    texto: { color: D.texto, fontSize: 15, lineHeight: 22, fontFamily: D.cuerpo },
    error: { color: '#FF8A8A', fontSize: 14, lineHeight: 20 },
});
