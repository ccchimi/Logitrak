import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTema } from '../hooks/useTema';
import { DISENO as D, RADIOS } from '../theme/diseno';
import MejorasWeb from '../components/MejorasWeb';
import Boton from '../components/Boton';
import BoxyMark from '../components/BoxyMark';
import { GuiaIdentidad, Vencimiento } from '../components/postulacion/GuiaIdentidad';
import EscanerIdentidad from '../components/EscanerIdentidad';
import { abrirTraspaso, enviarResultadoTraspaso, type ResultadoTraspaso } from '../services/traspasoIdentidadService';

type Datos = { nombreCompleto: string; dni: string; expiraEn?: string };
type Estado =
    | { fase: 'cargando' }
    | { fase: 'listo'; datos: Datos; error?: string; pendiente?: ResultadoTraspaso }
    | { fase: 'enviando' }
    | { fase: 'terminado'; mensaje: string }
    | { fase: 'error'; mensaje: string };

const codigoInvalido = (mensaje: string) => /venció|ya se usó|código inválido/i.test(mensaje);
const errorRed = (mensaje: string) => /conectar|conexión|tardó demasiado/i.test(mensaje);

export default function EscaneoEnTelefonoScreen({ codigo }: { codigo: string }) {
    return <SesionTelefono key={codigo} codigo={codigo} />;
}

function SesionTelefono({ codigo }: { codigo: string }) {
    const { estilo, colores } = useTema();
    const [estado, setEstado] = useState<Estado>({ fase: 'cargando' });
    const [escaner, setEscaner] = useState(false);
    const [intento, setIntento] = useState(0);
    const enviando = useRef(false);

    useEffect(() => {
        let vivo = true;
        void abrirTraspaso(codigo).then((r) => {
            if (!vivo) return;
            setEstado(r.exito ? { fase: 'listo', datos: r } : { fase: 'error', mensaje: r.error });
        });
        return () => { vivo = false; };
    }, [codigo, intento]);

    const enviar = async ({ dniEscaneado, selfieBase64, dniFrenteBase64, livenessOk }: ResultadoTraspaso) => {
        if (estado.fase !== 'listo' || enviando.current) return;
        enviando.current = true;
        setEscaner(false);
        setEstado({ fase: 'enviando' });
        const capturas = { dniEscaneado, selfieBase64, dniFrenteBase64, livenessOk };
        const r = await enviarResultadoTraspaso(codigo, capturas);
        if (r.exito) setEstado({ fase: 'terminado', mensaje: r.mensaje });
        else if (codigoInvalido(r.error)) setEstado({ fase: 'error', mensaje: r.error });
        else {
            setEstado({ fase: 'listo', datos: estado.datos, error: r.error,
                pendiente: errorRed(r.error) ? capturas : undefined });
            enviando.current = false;
        }
    };

    const completo = estado.fase === 'terminado';
    return (
        <SafeAreaView style={estilo(s.pantalla)}>
            <MejorasWeb />
            <ScrollView contentContainerStyle={s.contenido}>
                <View style={estilo(s.tarjeta)}>
                    <View style={s.marca}>
                        <Text accessibilityLabel="Logitrak" style={estilo(s.logo)}>
                            logitrak<Text style={{ color: colores.acento }}>.</Text>
                        </Text>
                        <BoxyMark size={56} expresion={completo ? 'sonriente' : 'pensando'} />
                    </View>
                    <Text accessibilityRole="header" style={estilo(s.titulo)}>
                        {completo ? 'Capturas enviadas' : 'Verificación de identidad'}
                    </Text>
                    {(estado.fase === 'cargando' || estado.fase === 'enviando') && (
                        <>
                            <ActivityIndicator color={colores.acento} />
                            <Text accessibilityLiveRegion="polite" style={estilo(s.texto)}>
                                {estado.fase === 'cargando' ? 'Abriendo el enlace…' : 'Enviando las capturas. Mantené esta pantalla abierta…'}
                            </Text>
                        </>
                    )}
                    {estado.fase === 'error' && (
                        <>
                            <Text accessibilityRole="alert" style={[s.texto, { color: colores.error }]}>{estado.mensaje}</Text>
                            {!codigoInvalido(estado.mensaje) && (
                                <Boton texto="Reintentar conexión" onPress={() => {
                                    setEstado({ fase: 'cargando' });
                                    setIntento(n => n + 1);
                                }} />
                            )}
                        </>
                    )}
                    {completo && (
                        <Text accessibilityLiveRegion="polite" style={[s.texto, { color: colores.exito }]}>{estado.mensaje}</Text>
                    )}
                    {estado.fase === 'listo' && (
                        <>
                            <Text style={estilo(s.texto)}>Para la postulación de {estado.datos.nombreCompleto}.</Text>
                            {estado.error ? (
                                <>
                                    <Text accessibilityRole="alert" style={[s.texto, { color: colores.error }]}>{estado.error}</Text>
                                    {estado.pendiente && (
                                        <Text style={estilo(s.texto)}>Revisá si la computadora recibió las capturas antes de reenviarlas.</Text>
                                    )}
                                </>
                            ) : <GuiaIdentidad />}
                            <Vencimiento fecha={estado.datos.expiraEn} />
                            {estado.pendiente && (
                                <Boton texto="Reintentar envío" icono="send" onPress={() => {
                                    if (estado.pendiente) void enviar(estado.pendiente);
                                }} />
                            )}
                            <Boton texto={estado.error ? 'Empezar de nuevo' : 'Empezar'} icono="camara"
                                secundario={!!estado.pendiente} onPress={() => {
                                    setEstado({ fase: 'listo', datos: estado.datos });
                                    setEscaner(true);
                                }} />
                            <Text style={estilo(s.texto)}>Permití el acceso a la cámara. Al terminar, las capturas se enviarán a la computadora.</Text>
                            <EscanerIdentidad visible={escaner} nombreCompleto={estado.datos.nombreCompleto}
                                dni={estado.datos.dni} expiraEn={estado.datos.expiraEn}
                                onCancelar={() => setEscaner(false)} onCompletar={enviar} />
                        </>
                    )}
                </View>
            </ScrollView>
        </SafeAreaView>
    );
}

const s = StyleSheet.create({
    pantalla: { flex: 1, backgroundColor: D.fondo },
    contenido: { flexGrow: 1, justifyContent: 'center', padding: 16 },
    tarjeta: {
        backgroundColor: D.superficie, borderRadius: RADIOS.tarjeta, borderWidth: 1, borderColor: D.borde,
        padding: 20, gap: 16, width: '100%', maxWidth: 500, alignSelf: 'center',
        boxShadow: '0 8px 28px rgba(0,0,0,0.10)',
    },
    marca: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' },
    logo: { fontFamily: 'DMSans_700Bold', fontSize: 30, color: D.texto, flexShrink: 1 },
    titulo: { color: D.texto, fontSize: 23, fontFamily: D.titulo },
    texto: { color: D.secundario, fontSize: 16, lineHeight: 23, fontFamily: 'DMSans_400Regular' },
});
